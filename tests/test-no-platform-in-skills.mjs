// 断言：skills/（含 references/）与 commands/ 不得出现平台名或平台路径
// 对应规则：「skills/ 正文不含任何平台路径与平台名」+「平台差异全部落在 extensions/ 与 docs/」
// 依据：AGENTS.md「项目身份」+ docs/maintainer/platforms.md「skills/ 正文不含这个路径，也没有任何平台名」
//
// 为什么用完整 token 而非裸词：短 token（DSH/agy/codex/qwen）加词边界，长 token 用精确短语，
// 避免误伤正文里的普通英文词；首日已验证 skills/+commands/ 零命中，门禁即绿。
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { discoverSkills, result, report, ROOT } from './lib.mjs';

const PLATFORM_RE = new RegExp(
  [
    'Claude Code',               // 平台显示名
    'CLAUDE_PLUGIN_ROOT',        // Claude Code hook 变量
    'claude-plugin',             // CC/atomcode 加载路径
    'Antigravity',               // Google Antigravity 显示名
    'DeepSeek Harness',          // DSH 显示名
    '\\bDSH\\b',                 // DSH 缩写（词边界；注意 \\b 才是正则词边界，'\b' 是退格符）
    'atomcode',                  // atomcode 平台名
    'pi\\.skills',               // Pi Agent package.json 字段（字面点转义）
    'pi\\.extensions',
    'OpenAI Codex',              // Codex 显示名
    '\\.codex-plugin',           // Codex 加载路径
    'Qwen Code',                 // Qwen 显示名
    'qwen-extension',            // Qwen 扩展清单
    '\\.qwen/settings',          // Qwen 配置路径
    '\\.agents/plugins',         // Codex marketplace 路径
    '\\.mcp\\.json',             // Claude Code MCP 配置路径
    'cordis\\.patch',            // DSH bundle patch 路径
    '\\bagy\\b',                 // Antigravity CLI 缩写（词边界）
    '\\bcodex\\b',               // Codex CLI（词边界）
    '\\bqwen\\b',                // Qwen CLI（词边界）
  ].join('|'),
  'gi',                          // i：大小写变体（Claude code / Dsh / Codex）也拦截
);

function scan(text, label, failures) {
  PLATFORM_RE.lastIndex = 0;
  let m;
  while ((m = PLATFORM_RE.exec(text))) {
    const line = text.slice(0, m.index).split('\n').length;
    failures.push(`${label}:${line} 含平台名/平台路径 → "${m[0]}"`);
  }
}

const results = [];

// skills/：每个 SKILL.md + 其 references/
for (const s of discoverSkills()) {
  const failures = [];
  scan(s.skillMd, `${s.name}/SKILL.md`, failures);
  for (const ref of s.refs) {
    scan(readFileSync(ref, 'utf8'), relative(ROOT, ref), failures);
  }
  results.push(result(`no-platform-in-skills / ${s.name}`, failures));
}

// commands/：全部 .md 命令文件
for (const f of readdirSync(join(ROOT, 'commands')).filter((e) => e.endsWith('.md'))) {
  const failures = [];
  scan(readFileSync(join(ROOT, 'commands', f), 'utf8'), `commands/${f}`, failures);
  results.push(result(`no-platform-in-skills / commands/${f}`, failures));
}

console.log('\n断言：skills/（含 references/）与 commands/ 无平台名/平台路径泄漏\n');
const failed = report(results);
console.log(failed === 0 ? '\n✓ 全部通过\n' : `\n✗ ${failed} 个文件未通过\n`);
process.exit(failed === 0 ? 0 : 1);
