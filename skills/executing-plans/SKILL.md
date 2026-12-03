---
name: executing-plans
description: 复杂场景管理层：checkpoint 调度与失败处理。
user-invocable: false
---

# Executing Plans

## 依赖技能

- `field-assessment`（表 3 current-change 触发归属）
- `constraints` 的 `references/human-in-loop.md`（checkpoint 必停判据 + `Ruling:` 验证削减记账）
- `verification-before-completion`（验证边界核对——判"能否宣布完成"的依据）

## 触发时机

由 `td-apply` 步骤 4 在复杂场景下按需调用（关键链 checkpoint / 失败处理）。本 skill 不独立触发，不接管基本执行循环。current-change audit 随 checkpoint 内务触发，tier 分层与归属见 `field-assessment/references/audit-frequency.md` 表 3——本 skill 负责 tier-medium（每个关键链任务完成时），tier-large 由 td-apply 步骤 6.4 负责。

**checkpoint 呈现形态**：默认静默过门（内务 review/audit/记账静默完成），只在命中真必停（`human-in-loop` 必停基线 / 四类值得问 / checkpoint review 判出 critical）时才打断用户——见下方「工作方式」节 1.1 / 1.2 / 1.3。

## 工作方式

### 1. Human checkpoint

**checkpoint 的呈现形态：默认静默过门，只在命中真必停时才打断用户。**

本 skill 把 checkpoint 里性质不同的两类东西分开——**真必停**（命中 `constraints` 的 `references/human-in-loop.md` 必停基线，或四类"值得问"收敛白名单）必须停下来问用户；**agent 内务**（checkpoint review / current-change audit / 验证边界登记 / 超估时记账）默认静默完成，不打断。

在以下时机触发 checkpoint 检查：完成一个关键链任务 / 命中 `constraints` 的 `references/human-in-loop.md` 必停场景 / 任务实际耗时 >2x 估时（**估时取任务模板的 `估时` 字段**，定义见 `writing-plans/references/task-template.md`「`估时` 字段」条；省略该字段时降级为"任务实际耗时明显超出同类任务预期"，不构成硬触发）。

#### 1.1 真必停通道（显式打断，绝不静默）

命中下列任一 → **停下来问用户**（checkpoint 格式见下，含 `### 需要你拍板的` 节）：

- **必停基线**：公共契约变更 / 不可逆决策 / 生产环境影响 / 超出当前 change scope / agent 置信度低（判据见 `constraints` 的 `references/human-in-loop.md`「必须停下来等用户拍板的场景」节第 1–5 类）
- **四类值得问**：不可逆/破坏性操作 / 安全敏感操作 / worktree 之外的副作用 / 计划坏到每条路都是猜（判据见同文件「默认自主裁决」节的白名单）

#### 1.2 内务通道（静默完成，不打断）

未命中真必停 → **静默完成以下内务，不打断用户**，但结果就地落账：

1. **checkpoint review**：调 `requesting-review` 做 checkpoint review（含与既有风格一致性检查）。**判出 critical → 立即升级为真必停，显式打断用户**（铁律②——critical 是阻断信号，绝不静默）；无 critical → 静默落账。
2. **current-change audit**：按表 3 的 current-change scope 频率触发 `/td-system-audit current-change`（归属与分层见 `field-assessment/references/audit-frequency.md` 表 3——tier-medium 每个关键链任务完成时）。audit 判出"局部最优但全局失调"等严重问题 → 升级为真必停显式打断；否则静默落账。
3. **验证边界登记**：把"已验证且绿 / 未验证待跑 / 被削减"三类边界记录到 tasks.md 对应任务验证证据附注（`Ruling:` 记账形态，见 `constraints` 的 `references/human-in-loop.md`），**不打断**。

#### 1.3 超估时（>2x 估时）

任务实际耗时 >2x 估时 → 就地留一行 `Ruling:` 记账（什么任务、估时多少、实际多少、为什么超），**不单独停车**；在**下一次真必停**（或收尾 6.3）时一并呈报用户。**不得**把 >2x 估时当作独立停车理由——它是信号不是门（可能是任务比想象复杂，也可能是估时不准，两者都值得用户知道但都不需要立即打断）。

checkpoint 格式（真必停时使用）：

```
## Checkpoint <N>
### 完成的任务
- [x] <task> — 验证：<test output>
### 验证边界
- 已验证且绿：<…>
- 未验证 / 待跑：<…>
- 被削减（如有）：<砍了什么 — 为什么 — 补跑条件>（`Ruling:` 记账，见 `constraints` 的 `references/human-in-loop.md`）
### 下一步 / 需要你拍板的
- <task> / <decision>
继续吗？
```

**验证边界核对**：checkpoint 必须显式区分"已验证且绿 / 未验证待跑 / 被削减"三类——这条边界是 `verification-before-completion` 判"能否宣布完成"的依据。实施中若因上下文压力或工作量把原定验证范围砍成子集，属**范围变更**：就地留 `Ruling:` 记账 + 走 `td-apply` 步骤 5 的 apply 全局必停通道上报用户裁决，不得静默降级成"最小子集"了事。长任务（多任务 / 接近 compaction）此项必做，短任务可略。

### 2. 失败处理

1. 触发 `systematic-debugging`：4-phase root cause
2. root cause 在 plan 之外 → 停下来问用户
3. 不"硬刚"——失败次数阈值分两个层面、各自持有：**同一任务失败 2 次 → 触发 `systematic-debugging`（阈值归该 skill 的「触发时机」节）；3 次 → 反思 plan（回到 checkpoint 询问用户，阈值归本节）**

### 3. 多智能体编排（apply 执行期的 subagent 派发）

用户要求"并行多开 subagent / 多个 agent 一起干" / tasks.md 出现显式"并行"标注的任务组时，读 `references/multi-agent-orchestration.md` 执行编排——该文件回答"哪些任务可派给 subagent、派发时给什么、结果怎么合并回 artifact"。它**不新增停车判定**：是否停下等用户仍走 `constraints` 的 `references/human-in-loop.md`；是否允许扩大并行仍先过 `constraints` 的 `references/brooks-law.md`（该文件答"要不要并行"，编排文件答"怎么并行"，两者串联）。派发强度按 `field-assessment` 表 1 的 brooks-law 行取值（表 1 见 `field-assessment/references/strength-matrix.md`）。subagent 承担的是**实施**（分系统工程师），与 `requesting-review` 的 subagent 承担**隔离评审**不混用——实施产出仍要回主上下文过隔离闸门，见该文件「与 `requesting-review` 的职责边界」节。

## 常见合理化

| 合理化（agent 对自己说的话） | 现实 |
|---|---|
| "关键链任务做完了，但用户正忙，跳过 checkpoint" | 关键链完成是 checkpoint 的**检查触发**——内务（review/audit/记账）静默做，命中真必停才停车。跳过的是"检查"本身，不是"打扰用户" |
| "这个 checkpoint 内容不多，合并到下一个一起问" | 每个关键链任务完成是一次独立检查——静默内务可以累积，但**命中真必停绝不能攒到下一个门一起问**，one-way door 要当场纠偏 |
| "任务失败 2 次了，再试一次说不定就过" | 2 次失败=触发 `systematic-debugging` 找根因，不是再蛮干一次（阈值归该 skill）——3 次才回来反思 plan |
| "失败原因我大概知道，不用走 4-phase" | "大概知道"是猜——4-phase 是防猜的，走 `systematic-debugging` |
| "checkpoint 时 review 太重了，这任务风险低" | 静默 checkpoint 里 review 深度由任务风险字段决定（见 `requesting-review` 第 1 节），低风险本就轻且不打断用户——不是跳过的理由；判出 critical 仍显式打断 |
| "估时超了但我觉得能追回来，不用记" | >2x 估时不是独立停车理由，但要留 `Ruling:` 记账（见步骤 1.3），"能追回来"是赌——记账让总体设计部在下一次门看到偏差 |
