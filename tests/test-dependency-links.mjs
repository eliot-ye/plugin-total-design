// 断言：每个 skill 的「## 依赖技能」条目必须解析到真实 skill 或真实 references 文件
// 对应规则：AGENTS.md「依赖图谱与分析」——依赖是真实运行时调用关系，断链 = 静默漂移
//（skill 改名、references 搬移、引用打错字都无从发现）。本断言把"人维护的依赖"变成机器检查。
// 只校验声明可解析（便宜、高价值）；architecture.md 的散文快照自动对账是另立的设计债，不在此列。
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { discoverSkills, result, report, SKILLS_DIR } from './lib.mjs';

const skills = discoverSkills();
const skillNames = new Set(skills.map((s) => s.name));

function refsDir(name) {
  try {
    return readdirSync(join(SKILLS_DIR, name, 'references')).filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }
}

const results = [];
for (const s of skills) {
  const failures = [];
  // 逐行收集「## 依赖技能」节：从标题行之后到下一个 Markdown 标题（h1/h2/h3）或文末。
  // 不用正则 lookahead 结尾——m 模式下 $ 在任何换行前都匹配，惰性捕获会在节首提前终止（已踩坑）。
  const lines = s.skillMd.split('\n');
  const start = lines.findIndex((l) => /^## 依赖技能/.test(l));
  if (start === -1) continue; // 无依赖技能节 = 合法（如 system-engineering 本身是主基调，不依赖他人）
  const bullets = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^#+\s/.test(lines[i])) break; // 下一个标题（任意级别）即节结束
    bullets.push(lines[i]);
  }
  for (const line of bullets) {
    const t = line.trim();
    if (!t.startsWith('-')) continue;
    // 变体引用形态：`属主skill` 的 `references/xxx.md`
    for (const v of t.matchAll(/`([\w-]+)`\s*的\s*`references\/([\w.-]+\.md)`/g)) {
      const [owner, ref] = [v[1], v[2]];
      if (!skillNames.has(owner)) failures.push(`${s.name} → 变体属主 \`${owner}\` 不是 skill`);
      else if (!refsDir(owner).includes(ref)) failures.push(`${s.name} → ${owner}/references/${ref} 不存在`);
    }
    // 裸逻辑名（排除上面的变体属主 token）
    for (const b of t.matchAll(/`([\w-]+)`/g)) {
      const rest = t.slice(b.index + b[0].length).trimStart();
      if (rest.startsWith('的 `references/')) continue; // 已按变体处理
      if (!skillNames.has(b[1])) failures.push(`${s.name} → \`${b[1]}\` 不是 skill`);
    }
  }
  results.push(result(`dependency-links / ${s.name}`, failures));
}

console.log('\n断言：## 依赖技能 条目全部解析到真实 skill / references 文件\n');
const failed = report(results);
console.log(failed === 0 ? '\n✓ 全部通过\n' : `\n✗ ${failed} 个 skill 未通过\n`);
process.exit(failed === 0 ? 0 : 1);
