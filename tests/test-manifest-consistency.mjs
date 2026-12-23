// 断言：四处清单中描述本 plugin 的字段必须一致，且 description 保持纯 ASCII
// 对应规则：「一致性硬约束」——根 plugin.json / .claude-plugin/plugin.json /
// .claude-plugin/marketplace.json 的 plugins[0] / package.json 的 name/version/description 完全相同。
// ASCII 原因：atomcode TUI plugin manager 按字节下标切截断，多字节字符会导致 panic。
// 本文件是 manifests.md「自检命令」的单源实现（docs 指向本测试，不再维护 inline node -e）。
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { result, report, ROOT } from './lib.mjs';

function readJson(rel) {
  return JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
}

const entries = {
  'plugin.json': readJson('plugin.json'),
  '.claude-plugin/plugin.json': readJson('.claude-plugin/plugin.json'),
  '.claude-plugin/marketplace.json': readJson('.claude-plugin/marketplace.json').plugins[0],
  'package.json': readJson('package.json'),
};

const failures = [];
const keys = ['name', 'version', 'description'];
for (const key of keys) {
  const raw = Object.entries(entries).map(([, entry]) => entry[key]);
  if (new Set(raw).size !== 1 || raw.some((v) => v === undefined)) {
    // 后者堵住"四处同时缺同一 key"：Set({undefined×4}).size===1 会被误判为一致
    const labeled = Object.entries(entries).map(([file, entry]) => `${file}=${entry[key]}`);
    failures.push(`${key} 不一致 → ${labeled.join(' | ')}`);
  }
}
for (const [file, entry] of Object.entries(entries)) {
  if (typeof entry.description === 'string' && /[^\x00-\x7F]/.test(entry.description)) {
    failures.push(`${file} description 含非 ASCII 字符（atomcode 会按字节截断导致 panic）`);
  }
}

console.log('\n断言：四处清单 name/version/description 一致且 description 为纯 ASCII\n');
const failed = report([result('manifest-consistency', failures)]);
console.log(failed === 0 ? '\n✓ 全部通过\n' : `\n✗ ${failed} 项未通过\n`);
process.exit(failed === 0 ? 0 : 1);
