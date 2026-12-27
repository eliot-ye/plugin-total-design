// 断言：正文里的文件引用与节锚点全部可解析（防"文件搬移后引用静默断链"）。
// 对应规则：review-standard「审核前置 · 正文自包含性」——锚点是否真实存在（grep 验证）是人工项，
// 人工项在搬移/拆分 references 时会漏；本断言把它变成机器项。
//
// 两条判据：
//   1. `references/x.md` / `skill/references/x.md` 必须指向真实文件
//   2. 「#...」形式的节锚点必须在候选集合（本文件 + 同一行引用的文件）里作为文本存在
//      ——非标题形态的「引号内容」（如 proposal「caller impact 分析」节这类工件节名）不在本断言范围
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { discoverSkills, result, report, SKILLS_DIR } from './lib.mjs';

const skills = discoverSkills();
const refText = new Map(); // skill → Map(basename → normalized text)
for (const s of skills) {
  const m = new Map();
  for (const f of s.refs) m.set(f.split('/').pop(), readFileSync(f, 'utf8').replace(/\s+/g, ' '));
  refText.set(s.name, m);
}
const skillMdText = new Map(skills.map((s) => [s.name, s.skillMd.replace(/\s+/g, ' ')]));

function resolveToken(owner, token, line, idx) {
  const m1 = token.match(/^([a-z][\w-]*)\/references\/([\w.-]+\.md)$/);
  if (m1) return refText.get(m1[1])?.has(m1[2]) ? { owner: m1[1], name: m1[2] } : null;
  const m2 = token.match(/^references\/([\w.-]+\.md)$/);
  if (m2) {
    // 属主解析：同行最近的 `` `skill` `` 提及优先（覆盖 `x` 的 `references/a.md` / `references/b.md` 分组形态），
    // 失败再回落到本 skill 自有 references。
    const pre = line.slice(0, idx);
    const named = [...pre.matchAll(/`([a-z][\w-]*)`/g)].map((m) => m[1]).reverse();
    for (const n of named) if (refText.get(n)?.has(m2[1])) return { owner: n, name: m2[1] };
    if (refText.get(owner)?.has(m2[1])) return { owner, name: m2[1] };
    return null;
  }
  const m3 = token.match(/^([\w.-]+\.md)$/);
  if (m3) {
    // 裸文件名只在本 skill 内解析：跨 skill 引用必须显式写 `` `owner` 的 `references/x.md` `` 或 `owner/references/x.md`，
    // 否则「指向不存在的本 skill ref」会静默通过（td-archive 曾把 field-assessment 的 persistence.md 写成裸路径）。
    if (refText.get(owner)?.has(m3[1])) return { owner, name: m3[1] };
    return 'skip'; // 非 skill 资产（tasks.md / design.md / todo.md / spec.md 等工件）
  }
  return 'skip';
}

function textOf(cand) {
  return cand.endsWith('/SKILL.md')
    ? skillMdText.get(cand.split('/')[0])
    : refText.get(cand.split('/')[0]).get(cand.split('/').pop());
}

const files = [];
for (const s of skills) {
  if (existsSync(join(SKILLS_DIR, s.name, 'SKILL.md'))) files.push({ owner: s.name, path: join(SKILLS_DIR, s.name, 'SKILL.md'), key: s.name + '/SKILL.md' });
  for (const f of s.refs) files.push({ owner: s.name, path: f, key: s.name + '/references/' + f.split('/').pop() });
}

const results = [];
for (const f of files) {
  const failures = [];
  const lines = readFileSync(f.path, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const toks = [...line.matchAll(/((?:[a-z][\w-]*\/)?references\/)?([\w.-]+\.md)/g)].map((m) => ({ tok: m[0], idx: m.index }));
    const cands = new Set([f.key]);
    for (const t of toks) {
      const r = resolveToken(f.owner, t.tok, line, t.idx);
      if (r === 'skip') continue;
      if (!r) { failures.push(`L${i + 1} 引用不可解析：${t.tok}`); continue; }
      cands.add(r.owner + '/references/' + r.name);
    }
    for (const a of line.matchAll(/「([^」]{2,60})」/g)) {
      const want = a[1].replace(/\s+/g, ' ').trim();
      if (!/^#{1,6}\s/.test(want)) continue; // 非标题形态：工件节名等，不在范围
      const bare = want.replace(/^#+\s*/, '');
      const hit = [...cands].some((c) => textOf(c)?.includes(bare));
      if (!hit) failures.push(`L${i + 1} 锚点「${want}」在候选集合（本文件 + 同行引用文件）中不存在`);
    }
  });
  results.push(result(`anchors / ${f.key}`, failures));
}

console.log('\n断言：正文文件引用可解析 + 「#」节锚点存在\n');
const failed = report(results);
console.log(failed === 0 ? '\n✓ 全部通过\n' : `\n✗ ${failed} 个文件未通过\n`);
process.exit(failed === 0 ? 0 : 1);