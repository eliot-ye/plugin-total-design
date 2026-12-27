// 开发态测量工具 —— 让审核报告里的每个比例/字符数都可当场重跑（review-standard 维度 1「数字可复现」）。
// 不进 skills/、不随 plugin 分发、不在使用态加载。零依赖，只用 node: 内置模块。
//
//   node scripts/measure-assets.mjs gates            # 五道预算的当前占用（含入口税）
//   node scripts/measure-assets.mjs curve            # 逐 tag 的资产曲线（Σ SKILL / Σ 满载 refs / 满载 max）
//   node scripts/measure-assets.mjs skill <name>     # 单个 skill 的满载明细（SKILL + 被引 references）
import { readFileSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { discoverSkills } from '../tests/lib.mjs';

const ENTRY_FILES = [
  'system-engineering/SKILL.md',
  'field-assessment/SKILL.md',
  'field-assessment/references/identify.md',
  'field-assessment/references/persistence.md',
  'field-assessment/references/strength-matrix.md',
  'field-assessment/references/audit-frequency.md',
];
const ENTRY_VARIANT_GROUPS = ['profile-', 'tier-'];

function entryTax(skills) {
  const fa = skills.find((s) => s.name === 'field-assessment');
  const rows = [];
  let sum = 0;
  const missing = [];
  for (const f of ENTRY_FILES) {
    const [skillName, ...rest] = f.split('/');
    const s = skills.find((x) => x.name === skillName);
    const chars = !s ? -1 : rest.length === 1 ? s.skillMd.length : (s.refChars.get(rest[1]) ?? -1);
    if (chars < 0) { missing.push(f); continue; }
    sum += chars; rows.push([f, chars]);
  }
  for (const g of ENTRY_VARIANT_GROUPS) {
    let best = -1, bestName = '';
    for (const [n, c] of fa.refChars) if (n.startsWith(g) && c > best) { best = c; bestName = n; }
    if (best < 0) missing.push(g + '*.md');
    else { sum += best; rows.push(['field-assessment/references/' + bestName + ' (max)', best]); }
  }
  return { sum, rows, missing };
}

function gates() {
  const skills = discoverSkills();
  const single = skills.map((s) => ({ name: s.name, chars: s.skillMd.length }));
  const sumSkill = single.reduce((a, r) => a + r.chars, 0);
  const sumRefs = skills.reduce((a, s) => a + (s.loadedChars - s.skillMd.length), 0);
  const maxLoaded = skills.reduce((a, s) => Math.max(a, s.loadedChars), 0);
  const maxName = skills.find((s) => s.loadedChars === maxLoaded)?.name ?? '?';
  const entry = entryTax(skills);
  console.log('单 SKILL.md max'.padEnd(22), skills.reduce((a, s) => Math.max(a, s.skillMd.length), 0));
  console.log('Σ SKILL.md'.padEnd(22), sumSkill);
  console.log('Σ 满载 refs'.padEnd(22), sumRefs);
  console.log('满载 max'.padEnd(22), maxLoaded, '(' + maxName + ')');
  console.log('入口税'.padEnd(22), entry.sum);
  console.log('');
  for (const [f, c] of entry.rows) console.log('  ' + String(c).padStart(6) + '  ' + f);
  if (entry.missing.length) console.log('  MISSING: ' + entry.missing.join(', '));
}

function sizesAt(root) {
  const skillsDir = join(root, 'skills');
  let sumSkill = 0, sumRefs = 0, maxLoaded = 0, maxName = '', n = 0;
  let names = [];
  try { names = readdirSync(skillsDir); } catch { return null; }
  for (const name of names) {
    const dir = join(skillsDir, name);
    if (!statSync(dir).isDirectory()) continue;
    const md = join(dir, 'SKILL.md');
    let body = '';
    try { body = readFileSync(md, 'utf8'); } catch { continue; }
    const refChars = new Map();
    try {
      for (const f of readdirSync(join(dir, 'references'))) {
        const p = join(dir, 'references', f);
        if (statSync(p).isFile()) refChars.set(f, readFileSync(p, 'utf8').length);
      }
    } catch {}
    const cited = [...new Set([...body.matchAll(/references\/([\w.-]+\.md)/g)].map((m) => m[1]))].filter((f) => refChars.has(f));
    const loaded = body.length + cited.reduce((a, f) => a + refChars.get(f), 0);
    sumSkill += body.length; sumRefs += loaded - body.length; n++;
    if (loaded > maxLoaded) { maxLoaded = loaded; maxName = name; }
  }
  return { n, sumSkill, sumRefs, maxLoaded, maxName };
}

function curve() {
  const tags = execFileSync('git', ['tag', '--sort=creatordate'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  const rows = [];
  for (const ref of [...tags, 'HEAD']) {
    const tmp = mkdtempSync(join(tmpdir(), 'td-curve-'));
    try {
      const tar = execFileSync('git', ['archive', ref], { maxBuffer: 1 << 28 });
      execFileSync('tar', ['-x', '-C', tmp], { input: tar, maxBuffer: 1 << 28 });
      const s = sizesAt(tmp);
      if (s) rows.push({ ref, ...s });
    } catch (e) {
      rows.push({ ref, err: String(e.message).slice(0, 60) });
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(['ref', 'skills', 'sumSkill', 'sumRefs', 'total', 'maxLoaded:skill'].join('\t'));
  for (const r of rows) {
    if (r.err) { console.log([r.ref, 'ERR', r.err].join('\t')); continue; }
    console.log([r.ref, r.n, r.sumSkill, r.sumRefs, r.sumSkill + r.sumRefs, r.maxLoaded + ':' + r.maxName].join('\t'));
  }
}

function skill(name) {
  const skills = discoverSkills();
  const s = skills.find((x) => x.name === name);
  if (!s) { console.error('no such skill: ' + name); process.exit(1); }
  const cited = [...new Set([...s.skillMd.matchAll(/references\/([\w.-]+\.md)/g)].map((m) => m[1]))].filter((f) => s.refChars.has(f));
  console.log(name, 'SKILL.md', s.skillMd.length, '→ 满载', s.loadedChars);
  for (const f of cited) console.log('  ' + String(s.refChars.get(f)).padStart(6) + '  references/' + f);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'gates') gates();
else if (cmd === 'curve') curve();
else if (cmd === 'skill' && arg) skill(arg);
else {
  console.log('usage: node scripts/measure-assets.mjs gates|curve|skill <name>');
  process.exit(cmd ? 1 : 0);
}