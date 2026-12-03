# Brooks 定律提醒（并行协调成本）

## 服务的主基调原则

**系统工程主基调第 1 条：系统工程。** 总体性能 ≠ 各部分之和；协调成本随并行度超线性增长。

Brooks 在《人月神话》里的原话是"向进度落后的项目加人手，只会让它更落后"。本 reference 承接的是这条规律背后的**结构性事实**，而不是它的人事外壳：**并行单元越多，用于协调的开销增长越快，总体吞吐反而下降。** 对 AI agent 而言，"并行单元"不是"人"，而是**同时推进的 change、同时派发的 subagent、同时占用的 context window**——协调成本不因去掉"人"而消失，只是换了承载者（见下方"协调成本的四个真实来源"）。

## 规则

当用户想**扩大并行**（并行多开 subagent、同时推进多个 change、把串行的关键链强行拆开并行）来加快进度时，agent 触发本文件反思四件事（强度按表 1 的 brooks-law 行：tier-small 不强制——轻提示即可；tier-medium 提醒；tier-large 强制；表 1 见 `field-assessment/references/strength-matrix.md`）：

1. **协调成本的四个真实来源**（这是 agent 语境下"加人手会拖慢"的真实对应物）：
   - **同一 codebase 的冲突窗口**：并行 subagent 改同一仓库，改动落点重叠时合并冲突、语义冲突、重复实现的概率随并行数上升。
   - **project buffer 的抢占**：多条关键链同时抢同一个 project buffer，每条链实际可用的 buffer 被摊薄（参考同目录 `critical-buffer.md`）。
   - **review 阶段的串行化**：每个 subagent 的产出都要回到作者上下文过 `requesting-review` 的隔离闸门——**派发可以并行，review 回传与裁决是串行的**，这是并行加速的天花板，常被忽略。
   - **同时持有的相互作用**：单个 context window 无法同时持有 N 个 change 的全部相互作用，注意力被 1/N 摊薄，每个 change 都更容易半途而废（参考同目录 `wip-limit.md`）。

2. **可并行性**：这个任务真的可并行吗？还是它的关键链是串行的——强行并行只是把串行依赖伪装成并行，冲突会在汇合点爆发？（参考同目录 `critical-buffer.md`）

3. **review 串行化是否已经到顶**：即使派发并行，subagent 报告的回传 + 裁决仍串行——并行收益是否已经被这个串行段吃掉？

4. **替代方案**：扩大并行之前，是否试过"减少 WIP"、"缩小范围"、"延迟非关键决策"？（分别见 `wip-limit.md` / `delay-decision.md`）

## 触发时机

- 用户说"并行多开几个 subagent" / "多开几个 agent 一起干" / 同时推进多个 change
- `/td-apply` 时用户要求并行多个 subagent 加速
- change 的 tasks.md 里出现"并行"字样，且并行的是关键链或共享同一 codebase / buffer
- **WIP override 时被 `wip-limit` 触发**：用户对 WIP 超限显式 override 时，`wip-limit` 的 override 流程会触发本文件做强制提醒（见同目录 `wip-limit.md` 的「硬约束 + override 机制」节）。

## 触发时 agent 应做的事

1. 引用 Brooks 定律的结构性事实（并行单元↑ → 协调开销超线性↑ → 总体吞吐↓）
2. 列出四个反思问题（上面 1/2/3/4）
3. 让用户**显式确认**："我已经考虑过并行协调成本，仍要扩大并行"——才继续（各 tier 强度按表 1 的 brooks-law 行执行，见上）
4. 如果用户确认，记录到 change 的 design.md 里，作为"已知风险"

## 不做的事

- 不一刀切"禁止并行"——并行有边界条件（任务真的可并行、改动落点不重叠、review 串行段未到顶、buffer 有余量）
- 但这些边界条件需要用户显式论证，不能默认成立