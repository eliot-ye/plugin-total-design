// 断言：skill 文本总量预算（五道，防总量膨胀）
// 
// 为什么测总量：单文件闸门在 v1.23.0 失效——膨胀被搬到 references/ 绕过了它
// （SKILL.md 三 skill −36%，同范围 references +284%，合计 +15.2%；全局满载口径 +6.6%）。
// 触发即全量加载的是 SKILL.md + 其满载 refs，references 搬运只是改加载时机、不减总账。故五道一起守：
//
//   1. 单 SKILL.md ≤ LIMIT            一次触发的固定成本
//   2. Σ SKILL.md ≤ TOTAL_SKILL       必载总账（description 常驻，正文触发即进）
//   3. Σ 满载 refs ≤ TOTAL_REFS       按需总账（堵"搬运到 references 即算精简"）
//   4. max(SKILL.md + 满载 refs) ≤ MAX_LOADED 最坏一次触发的上下文
//   5. 入口税 ≤ ENTRY_TAX             每次进 td-* 步骤 1 的固定读入（前四道都不守它）
//
// 阈值 = 实测基线 × 1.15，round 到整千。占用率每道都打印——膨胀在 trip 前就可见。
// 口径用字符数（wc -m）不用字节：中文文档 tokenizer 按字符/token 计。
// 基线（2026-12-10）：单文件 max 7610 / Σ SKILL.md 64048 / Σ 满载 refs 75599 / 满载 max 19643(td-propose)
// 基线（2026-12-25）：入口税 15330（现判路径最坏读入）；拆分现判流程后重定基线见下
import { join } from 'node:path';
import { discoverSkills, SKILLS_DIR } from './lib.mjs';

// 基线阈值（实测基线 × 1.15，round 到整千）
const LIMIT = 16000;        // 单文件 max 7610 → 16k
const TOTAL_SKILL = 74000;  // 基线 64048
const TOTAL_REFS = 87000;   // 基线 75599
const MAX_LOADED = 22000;   // 基线 19643（td-propose）

// 入口税清单：任何 td-* 进入步骤 1 的固定读入集合（改读取策略必须同步本清单，失配即断言失败）
const ENTRY_FILES = [
  'system-engineering/SKILL.md',
  'field-assessment/SKILL.md',
  'field-assessment/references/identify.md',
  'field-assessment/references/persistence.md',
  'field-assessment/references/strength-matrix.md',
  'field-assessment/references/audit-frequency.md',
];
const ENTRY_VARIANT_GROUPS = ['profile-', 'tier-']; // 各取最大（最坏组合）
const ENTRY_TAX = 13400;    // 基线 11688（拆分现判流程后：15330 → 11688）

const skills = discoverSkills();

function computeEntryTax() {
  const fa = skills.find((s) => s.name === 'field-assessment');
  const rows = [];
  const missing = [];
  let sum = 0;
  for (const f of ENTRY_FILES) {
    const [skillName, ...rest] = f.split('/');
    const s = skills.find((x) => x.name === skillName);
    const chars = !s ? -1 : rest.length === 1 ? s.skillMd.length : (s.refChars.get(rest[1]) ?? -1);
    if (chars < 0) { missing.push(f); continue; }
    sum += chars;
    rows.push([f, chars]);
  }
  for (const g of ENTRY_VARIANT_GROUPS) {
    let best = -1, bestName = '';
    for (const [n, c] of fa.refChars) if (n.startsWith(g) && c > best) { best = c; bestName = n; }
    if (best < 0) missing.push(g + '*.md');
    else { sum += best; rows.push(['field-assessment/references/' + bestName + ' (max)', best]); }
  }
  return { sum, rows, missing };
}

const failures = [];
const single = skills.map((s) => ({ name: s.name, chars: s.skillMd.length }));
const totalSkill = single.reduce((sum, r) => sum + r.chars, 0);
const totalRefsActual = skills.reduce((sum, s) => sum + (s.loadedChars - s.skillMd.length), 0);
const maxLoaded = skills.reduce((m, s) => Math.max(m, s.loadedChars), 0);
const entry = computeEntryTax();

// 反向核对（清单失配即断言失败）：读取策略（field-assessment/SKILL.md 正文）提及的 references 必须都列在清单里
const strategyRefs = [...new Set(
  (skills.find((s) => s.name === 'field-assessment')?.skillMd ?? '')
    .match(/references\/[\w.-]+\.md/g) ?? []
)];
const unlisted = strategyRefs.filter((f) => !ENTRY_FILES.includes('field-assessment/' + f));
if (unlisted.length) failures.push(`入口税清单失配（读取策略提及但清单未列）：${unlisted.join(', ')}`);

if (totalSkill > TOTAL_SKILL) failures.push(`Σ SKILL.md = ${totalSkill} > ${TOTAL_SKILL} (超出 ${totalSkill - TOTAL_SKILL})`);
if (totalRefsActual > TOTAL_REFS) failures.push(`Σ 满载 refs = ${totalRefsActual} > ${TOTAL_REFS} (超出 ${totalRefsActual - TOTAL_REFS})`);
if (maxLoaded > MAX_LOADED) failures.push(`满载 max = ${maxLoaded} > ${MAX_LOADED} (超出 ${maxLoaded - MAX_LOADED})`);
if (entry.missing.length) failures.push(`入口税清单失配（文件不存在，读取策略改了但清单未同步）：${entry.missing.join(', ')}`);
else if (entry.sum > ENTRY_TAX) failures.push(`入口税 = ${entry.sum} > ${ENTRY_TAX} (超出 ${entry.sum - ENTRY_TAX})`);

console.log(`\n断言：skill 文本总量预算（单文件 / Σ SKILL.md / Σ 满载 refs / 满载 max / 入口税）\n`);

const pct = (n, lim) => `${((n / lim) * 100).toFixed(1)}%`; // 一位小数：整数会让 84.8% 显示成 85% 却标 ✓
const bars = (n, lim, w = 20) => '#'.repeat(Math.round((n / lim) * w)).padEnd(w);
const mark = (n, lim) => (n > lim ? '✗' : n / lim > 0.85 ? '⚠' : '✓');

console.log(`  ${mark(totalSkill, TOTAL_SKILL)} Σ SKILL.md        ${String(totalSkill).padStart(6)} / ${TOTAL_SKILL}  [${bars(totalSkill, TOTAL_SKILL)}] ${pct(totalSkill, TOTAL_SKILL)}`);
console.log(`  ${mark(totalRefsActual, TOTAL_REFS)} Σ 满载 references ${String(totalRefsActual).padStart(6)} / ${TOTAL_REFS}  [${bars(totalRefsActual, TOTAL_REFS)}] ${pct(totalRefsActual, TOTAL_REFS)}`);
console.log(`  ${mark(maxLoaded, MAX_LOADED)} 满载 max          ${String(maxLoaded).padStart(6)} / ${MAX_LOADED}  [${bars(maxLoaded, MAX_LOADED)}] ${pct(maxLoaded, MAX_LOADED)}（${skills.find((s) => s.loadedChars === maxLoaded)?.name ?? '?'}）`);
console.log(`  ${entry.missing.length ? '✗' : mark(entry.sum, ENTRY_TAX)} 入口税            ${String(entry.sum).padStart(6)} / ${ENTRY_TAX}  [${bars(entry.sum, ENTRY_TAX)}] ${pct(entry.sum, ENTRY_TAX)}（每 td-* 步骤 1 固定读入）`);
for (const [f, c] of entry.rows) console.log(`      ${String(c).padStart(6)}  ${f}`);
for (const f of failures) console.log(`      ${f}`);

let failed = failures.length ? 1 : 0;

console.log(`\n  单 SKILL.md 明细（上限 ${LIMIT}）：`);
for (const r of [...single].sort((a, b) => b.chars - a.chars)) {
  const over = r.chars > LIMIT;
  if (over) failed++;
  console.log(`    ${over ? '✗' : '✓'} ${String(r.chars).padStart(6)} ${'#'.repeat(Math.round(r.chars / 500))} ${r.name}${over ? ` 超限 ${r.chars - LIMIT}` : ''}`);
}

console.log(failed === 0 ? '\n✓ 全部通过\n' : `\n✗ ${failed} 项超限\n`);
process.exit(failed === 0 ? 0 : 1);