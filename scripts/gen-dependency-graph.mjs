// 依赖图谱生成器：把 skills/ 的依赖声明渲染成 architecture.md「## 依赖图谱」节
// 开发态工具 —— 不进 skills/、不进 package.json files、不在使用态加载。
//
// 规则（唯一权威，与 tests/lib.mjs discoverSkills() 的 loadedRefs 同口径）：
//   边 X→Y 当且仅当 Y 的 skill 逻辑名出现在 X 的 SKILL.md 正文，或 X 被引用的
//   references/ 文件（被引用 = SKILL.md 里出现的 references/x.md）。自环不计。
// 这对应 AGENTS.md「依赖图谱与分析」的出边定义：引用另一个 skill 的逻辑名 = 声明运行时调用关系。
//
// 模式：
//   node scripts/gen-dependency-graph.mjs           # 默认 --write：原地重生成 architecture.md 图谱节
//   node scripts/gen-dependency-graph.mjs --check   # 比对当前图谱节，不一致则退出码 1（CI 门禁）
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, discoverSkills } from '../tests/lib.mjs';

const ARCH = join(ROOT, 'docs/explanation/architecture.md');
const GEN = 'scripts/gen-dependency-graph.mjs';

function namesIn(text, skillNames) {
  const out = new Set();
  for (const m of text.matchAll(/`([\w-]+)`/g)) if (skillNames.has(m[1])) out.add(m[1]);
  return out;
}

function computeGraph() {
  const skills = discoverSkills(); // 已按名排序，确定性
  const skillNames = new Set(skills.map((s) => s.name));
  const edges = new Map();
  for (const s of skills) {
    const out = namesIn(s.skillMd, skillNames);
    for (const refBase of s.loadedRefs) {
      const p = join(s.dir, 'references', refBase);
      if (existsSync(p)) for (const n of namesIn(readFileSync(p, 'utf8'), skillNames)) out.add(n);
    }
    out.delete(s.name); // 自环不计
    edges.set(s.name, [...out].sort());
  }
  return { skills, edges };
}

function indegrees(skills, edges) {
  const d = new Map(skills.map((s) => [s.name, 0]));
  for (const [, targets] of edges) for (const t of targets) d.set(t, d.get(t) + 1);
  return d;
}

function render(skills, edges, indeg) {
  const rows = skills
    .filter((s) => edges.get(s.name).length)
    .map((s) => `${s.name} → ${edges.get(s.name).join(', ')}`);
  const top = [...indeg.entries()]
    .filter(([, d]) => d > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en')) // 显式 locale，跨机器排序确定
    .slice(0, 5);
  const [first, ...rest] = top;
  const tail = rest.length ? `；其次 ${rest.map(([n, d]) => `\`${n}\`（${d}）`).join(' / ')}` : '';
  const hotspot = first
    ? `**热点节点**：\`${first[0]}\`（入边最多 ${first[1]}，blast radius 最大）${tail}。`
    : '**热点节点**：无。';
  return [
    '## 依赖图谱',
    '',
    `${skills.length} 个 skill 之间有真实调用关系（SKILL.md 引用另一个 skill 的逻辑名 = 运行时调用；含被引用 references/）。当前邻接表（\`引用者 → 被引用者\`，由 \`${GEN}\` 生成，勿手改）：`,
    '',
    '```text',
    ...rows,
    '```',
    '',
    hotspot,
    '',
    `> 由 \`${GEN}\` 自动生成，勿手改。改动依赖声明后运行 \`node ${GEN}\` 刷新本图谱；CI \`--check\` 会标红不一致。AGENTS.md「依赖图谱与分析」三步重算即此生成器 + 本快照。`,
  ].join('\n');
}

const { skills, edges } = computeGraph();
const indeg = indegrees(skills, edges);
const rendered = render(skills, edges, indeg);

const md = readFileSync(ARCH, 'utf8');
// 锚定到整行标题（行首+行尾）——裸 indexOf 会命中行内提及，错位后 --write 会截断删除中间内容
const startM = md.match(/^## 依赖图谱$/m);
const endM = md.match(/^## 设计原则$/m);
if (!startM || !endM || endM.index < startM.index) {
  console.error('✗ 未在 architecture.md 找到「## 依赖图谱」节或其后的「## 设计原则」标题');
  process.exit(2);
}
const start = startM.index;
const end = endM.index;
const current = md.slice(start, end).trimEnd(); // 忽略节尾空白，比对更鲁棒

const mode = process.argv.includes('--check');
if (mode) {
  if (current === rendered) {
    console.log(`✓ 依赖图谱节与依赖声明一致（${skills.length} 个 skill，${rowsEdgeCount(edges)} 条出边）`);
    process.exit(0);
  }
  console.error('✗ 依赖图谱节与依赖声明不一致——运行 `node scripts/gen-dependency-graph.mjs` 刷新后提交');
  process.exit(1);
}

// 写回：rendered（无尾随换行）+ '\n\n' 补空行，让「## 设计原则」前有空行
writeFileSync(ARCH, md.slice(0, start) + rendered + '\n\n' + md.slice(end));
console.log(`✓ 已重生成 ${ARCH} 图谱节（${skills.length} 个 skill，${rowsEdgeCount(edges)} 条出边）`);

function rowsEdgeCount(edges) {
  let n = 0;
  for (const [, ts] of edges) n += ts.length;
  return n;
}
