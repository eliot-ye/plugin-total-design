// 断言：architecture.md 的「## 依赖图谱」节必须与 skills/ 的依赖声明一致（图谱不得漂移）
// 对应规则：AGENTS.md「依赖图谱与分析」——图谱是强制产出物，必须可被另一个 agent 独立验证。
// 该节由 scripts/gen-dependency-graph.mjs 生成；本断言只调其 --check 比对模式（只读，不改文件）。
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

console.log('\n断言：依赖图谱节与依赖声明一致（无漂移）\n');
const r = spawnSync('node', [join(import.meta.dirname, '..', 'scripts', 'gen-dependency-graph.mjs'), '--check'], {
  encoding: 'utf8',
});
process.stdout.write(r.stdout ?? '');
if (r.stderr) process.stderr.write(r.stderr);
process.exit(r.status === 0 ? 0 : 1);
