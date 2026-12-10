// 断言：skill 文本总量预算（四道，防总量膨胀）
// 
// 为什么测总量：单文件闸门在 v1.23.0 失效——膨胀被搬到 references/ 绕过了它
// （SKILL.md −36% 但 references +84%，总量反涨 42%）。触发即全量加载的是 SKILL.md
// + 其满载 refs，references 搬运只是改加载时机、不减总账。故四道一起守：
//
//   1. 单 SKILL.md ≤ LIMIT            一次触发的固定成本
//   2. Σ SKILL.md ≤ TOTAL_SKILL       必载总账（description 常驻，正文触发即进）
//   3. Σ 满载 refs ≤ TOTAL_REFS       按需总账（堵"搬运到 references 即算精简"）
//   4. max(SKILL.md + 满载 refs) ≤ MAX_LOADED 最坏一次触发的上下文
//
// 阈值 = 实测基线 × 1.15，round 到整千。占用率每道都打印——膨胀在 trip 前就可见。
// 口径用字符数（wc -m）不用字节：中文文档 tokenizer 按字符/token 计。
// 基线（2026-12-10）：单文件 max 7610 / Σ SKILL.md 64048 / Σ 满载 refs 75599 / 满载 max 19643(td-propose)
import { discoverSkills } from './lib.mjs';

// 基线阈值（实测基线 × 1.15，round 到整千）
const LIMIT = 16000;        // 单文件 max 7610 → 16k
const TOTAL_SKILL = 74000;  // 基线 64048
const TOTAL_REFS = 87000;   // 基线 75599
const MAX_LOADED = 22000;   // 基线 19643（td-propose）

const skills = discoverSkills();

const failures = [];
const single = skills.map((s) => ({ name: s.name, chars: s.skillMd.length }));
const totalSkill = single.reduce((sum, r) => sum + r.chars, 0);
const totalRefsActual = skills.reduce((sum, s) => sum + (s.loadedChars - s.skillMd.length), 0);
const maxLoaded = skills.reduce((m, s) => Math.max(m, s.loadedChars), 0);

if (totalSkill > TOTAL_SKILL) failures.push(`Σ SKILL.md = ${totalSkill} > ${TOTAL_SKILL} (超出 ${totalSkill - TOTAL_SKILL})`);
if (totalRefsActual > TOTAL_REFS) failures.push(`Σ 满载 refs = ${totalRefsActual} > ${TOTAL_REFS} (超出 ${totalRefsActual - TOTAL_REFS})`);
if (maxLoaded > MAX_LOADED) failures.push(`满载 max = ${maxLoaded} > ${MAX_LOADED} (超出 ${maxLoaded - MAX_LOADED})`);

const results = [
  { name: 'skill-size / 总量预算', failures, totalSkill, totalRefsActual, maxLoaded, single },
];

console.log(`\n断言：skill 文本总量预算（单文件 / Σ SKILL.md / Σ 满载 refs / 满载 max）\n`);

let failed = 0;
const overall = results[0];
const pct = (n, lim) => `${((n / lim) * 100).toFixed(0)}%`;
const bars = (n, lim, w = 20) => '#'.repeat(Math.round((n / lim) * w)).padEnd(w);
const mark = (n, lim) => (n > lim ? '✗' : n / lim > 0.85 ? '⚠' : '✓');

console.log(`  ${mark(totalSkill, TOTAL_SKILL)} Σ SKILL.md        ${String(totalSkill).padStart(6)} / ${TOTAL_SKILL}  [${bars(totalSkill, TOTAL_SKILL)}] ${pct(totalSkill, TOTAL_SKILL)}`);
console.log(`  ${mark(totalRefsActual, TOTAL_REFS)} Σ 满载 references ${String(totalRefsActual).padStart(6)} / ${TOTAL_REFS}  [${bars(totalRefsActual, TOTAL_REFS)}] ${pct(totalRefsActual, TOTAL_REFS)}`);
console.log(`  ${mark(maxLoaded, MAX_LOADED)} 满载 max          ${String(maxLoaded).padStart(6)} / ${MAX_LOADED}  [${bars(maxLoaded, MAX_LOADED)}] ${pct(maxLoaded, MAX_LOADED)}（${skills.find((s) => s.loadedChars === maxLoaded)?.name ?? '?'}）`);
for (const f of overall.failures) console.log(`      ${f}`);

if (overall.failures.length) failed++;

console.log(`\n  单 SKILL.md 明细（上限 ${LIMIT}）：`);
for (const r of [...single].sort((a, b) => b.chars - a.chars)) {
  const over = r.chars > LIMIT;
  if (over) failed++;
  console.log(`    ${over ? '✗' : '✓'} ${String(r.chars).padStart(6)} ${'#'.repeat(Math.round(r.chars / 500))} ${r.name}${over ? ` 超限 ${r.chars - LIMIT}` : ''}`);
}

console.log(failed === 0 ? '\n✓ 全部通过\n' : `\n✗ ${failed} 项超限\n`);
process.exit(failed === 0 ? 0 : 1);