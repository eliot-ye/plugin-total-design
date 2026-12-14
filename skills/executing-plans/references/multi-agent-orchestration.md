# 多智能体编排（apply 执行期的 subagent 派发与合并）

本文件是 `executing-plans` 在 apply 执行循环里的**编排配方**：回答"哪些任务可以派给 subagent、派发时给什么、结果怎么合并回 artifact"。它不新增触发判定——是否停下等用户，仍走 `constraints` 的 `references/human-in-loop.md`；是否允许扩大并行，仍先过 `constraints` 的 `references/brooks-law.md`。

服务主基调第 2 条（总体设计部）：主上下文（root）是总体设计部，subagent 是分系统工程师——root 派活、收活、合并、对全局负责；subagent 只在自己的分系统边界内干活，不越界拍板。

## 定位：默认串行，论证后才并行

并行风险不对称：判错"可并行"→ 合并冲突 / 重复实现 / 伪造合并，**部分污染 artifact 不可恢复**；判错"不可并行"（过度保守）→ 只损失速度，**有界可恢复**。所以默认姿态是**串行推进**，仅当「可并行四条件」全部满足才派发。

扩大并行会触发协调成本约束，强度按 `field-assessment` 表 1 的 brooks-law 行取值（tier-small 不强制 / tier-medium 提醒 / tier-large 强制），表 1 见 `field-assessment` 的 `references/strength-matrix.md`。

## 可并行四条件（全部满足才派发，缺一即串行）

1. **改动落点不重叠**：待派 subagent 各自要改的文件 / 模块集合不相交（都在同一分系统边界内）。重叠 → 串行做。
2. **任务无依赖链**：目标 task 在 tasks.md 的「依赖」字段（见 `writing-plans` 的 `references/task-template.md`）里没有"必须先完成的前置 task"。有依赖链 → 强行并行只是把串行伪装成并行，冲突在汇合点爆发。
3. **review 回传段未到顶**：派发可并行，但每个 subagent 的产出要回到主上下文合并 + 过 review 闸门，**这一段是串行的**。当前还有 subagent 结果未回传完时，不再新增派发——协调成本来源见 `constraints` 的 `references/brooks-law.md` 的「review 阶段的串行化」条。
4. **buffer 有余量**：当前 change 的 project buffer 未被并行抢占摊薄（`constraints` 的 `references/critical-buffer.md`）。

这四条是 `constraints` 的 `references/brooks-law.md` 的「不做的事」节那条并行边界条件的**可操作形态**（把"任务真的可并行、改动落点不重叠、review 串行段未到顶、buffer 有余量"落成可逐项判定的检查）；并行是否值得扩大仍由 `brooks-law` 主导，本节只判"这一批 task 是否满足并行条件"。

## 写作用域隔离（并行派发的强制前置）

条件 1 只判"落点是否重叠"，本节判"重叠风险多大、隔离到哪一档"。**派发前**按写作用域分档：

- **只读勘察 / 报告产出（无文件写入）**：不需 worktree，但须声明"本 subagent 只读"。
- **单个 subagent 且写作用域独占**：不需 worktree——条件 1 已由"独占"满足。
- **多 subagent 落点不相交且已逐文件核过**：可不 worktree，但须声明各自写作用域（file 粒度清单）。
- **多 subagent 可能触到同一批文件**（共享基建 / 接口同侧 / 测试 fixture）：**必须 worktree 隔离**，各自在独立 worktree 内改、主上下文合并。
- **主上下文同时也在编辑**：**subagent 一律走 worktree**——root 的未提交改动会被 subagent 覆盖。

**可用性前置**：隔离优先用平台自带 worktree 能力（如 `create_worktree`）；平台无此工具时按下列降级序，**不得用 shell 手写 `git worktree add`**（绕过平台状态记账）：

1. **串行化**——并行改回串行，一次只跑一个 subagent（损失速度，零冲突）。
2. **单写者**——并行保留，但同一时刻只允许一个 subagent 持写权。
3. **按文件切分**——把重叠文件剥离出并行批、单独串行，其余仍并行。
4. **主线独占写**——subagent 只产 patch / 建议不落盘，由主上下文统一写入。

判错不对称：判"不需隔离"而实际并发写同一文件 → 后写覆盖先写，**部分污染不可恢复**；判"需隔离"而无冲突 → 多一步 worktree 开销，**有界可恢复**。存疑取严（走隔离档）。

## 派发配方：每个 subagent 必须给齐四项

subagent **没有父上下文**，缺一项就会自行猜测或越界：

1. **自包含任务描述**——不能只说"做 tasks.md 第 N 项"，要把该 task 的目标、输入、预期输出写进派发 prompt。
2. **明确文件落点**——该 task 的 `文件` 字段 exact paths，划定可改范围。
3. **明确验证命令**——该 task 的 `验证` 字段可机械判定项；要求 subagent 自己跑绿再回传。
4. **改动边界**——分系统边界 + "不改公共契约"（API 形状 / schema / 对外行为）。subagent 触碰公共契约或超出 change scope → 不得自行改，回传后由 root 走必停通道。

## 合并配方：结果回 artifact

1. **逐字收报告原文**——信任边界与 `requesting-review` 的「Review 上下文隔离」节同一原则："已派出"≠"已回传"。没逐字收到 subagent 报告原文，不得把任何归属给它的结论写进 artifact（防编造语义的权威在该 skill，本文件不复述）。
2. **主上下文重跑验证**——合并后由 root 亲自重跑该 task 的 `验证` 命令，不凭 subagent 自报绿就记账。合并是把多份改动拼回一个 codebase，拼起来是否仍绿只有 root 的重跑能证。
3. **命中必停即停**——任一 subagent 报告触碰公共契约 / 超 change scope / root 对合并结果置信度低 → 停下走 `human-in-loop` 必停基线，不自行合并。

## 与 `requesting-review` 的职责边界（不混用）

- 本文件的 subagent 是**分系统工程师**——承担**实施**，产的是代码。
- `requesting-review` 的 subagent 是**隔离评审员**——承担 review 的上下文隔离（fresh-context），产的是 Verdict。
- 两者不混用：实施 subagent 的产出**仍要回到主上下文过 `requesting-review` 的隔离闸门**（优先走实施进程外的隔离载体）；**不得让实施 subagent 自评自己通过**——那是既当运动员又当裁判，隔离就失去意义。

## 触发时机（在 `executing-plans` 内）

- 用户在 apply 期间要求"多开几个 agent 一起干" / "并行加速" / 派 subagent 同时推进多个 task
- tasks.md 出现显式"并行"标注的任务组
- 与 `brooks-law` 的分工：`brooks-law` 先答"要不要扩大并行"（约束反思 + 用户显式确认）；确认并行后，本文件答"怎么拆、给什么、怎么合并"（正面配方）。两者串联，不重复。