---
name: requesting-review
description: 方案 review 与任务间代码 review。critical issue 阻塞进度。触发场景：propose 完成后/apply 前；关键链任务 / checkpoint 时；用户要求 review 时。
user-invocable: true
---

# Requesting Review

## 服务的主基调原则

**主基调第 1 条：系统工程。** review 是防"局部最优但全局失调"的检测层——动作：每个任务的代码、每次架构切分，都对照整体契约检查。

## 触发时机

- **`td-propose` 完成后、`td-apply` 动手前（方案 review）** — proposal 刚定型，进入实施前检查方案整体，此时改架构成本最低。change-scope 分层强度由第 5 节持有，判读落点在 `td-propose` 步骤 7（scope-small 降为一行自检，不入本 review）。
- **`executing-plans` 的 checkpoint 时机** — 含每完成一个关键链任务（关键链任务完成 → 触发 checkpoint（`executing-plans` 步骤 1）→ checkpoint 时做本 review；不是独立于 checkpoint 的触发点）。**checkpoint 内务通道里本 review 默认静默完成**——只有判出 critical 才升级为真必停显式打断（见 `executing-plans` 步骤 1.2），无 critical 静默落账不打断用户。
- **`td-apply` 步骤 6.3 的 change 级收尾** — 两层验证（change-level + 系统级）全绿后、change 判 done 前（触发条件与 change-scope 分层强度见该步骤，执行语义见本 skill 第 6 节）。
- 用户显式要求 review。

## 工作方式

### 1. Review 维度

review 深度由 tasks.md 对应任务的 `风险` 字段决定（风险判据见 `writing-plans` 任务模板）；无 `风险` 字段（无 tasks.md 的独立 review 请求）→ 按 medium。

- **high** → 全查下方四个维度（安全维度必查）
- **medium** → 查 Spec compliance / Code quality / Code consistency；安全维度只查红线（硬编码凭证、关闭鉴权等）
- **low** → 抽查 Spec compliance

#### Spec compliance（契约符合度）

- 代码实现了 tasks.md 里的任务吗？
- 代码符合 design.md 里的设计决策吗？
- 代码违反了 proposal 的"系统工程影响评估"里说的边界吗？
- **代码承接了 spec delta 的每个 scenario 吗？**（change 级收尾 review 必查——任务粒度 review 若无 spec 上下文可跳过本条）逐个核对 `openspec/changes/<change>/specs/` 下的 `#### Scenario:`，确认实现代码承接了每个 scenario 承诺的预期行为。change 含 scenario→test 覆盖账本时以账本为核对入口（账本已把 scenario ↔ task ↔ test 三向闭合，审计见 `td-apply` 步骤 6.1）；账本未覆盖的 scenario 在 review 里同样要捞——review 是账本机械校验之外的冗余兜底。每个任务各自绿、拼起来对不上 spec scenario（接口对不上、断言只承接弱保证、scenario 被漏实现）在这条检出。

#### Security（安全）

- 注入面：命令 / 路径 / SQL / 反序列化？
- 权限与凭证：硬编码凭证、凭证进日志、鉴权被绕过？
- 外部输入有校验吗？
- 敏感数据（个人信息 / 业务数据）暴露或泄漏？

#### Code quality（代码质量）

- 命名清晰吗？重复代码（DRY）？函数长度 / 复杂度？
- 错误处理完整吗？测试覆盖了边界情况吗？

#### Code consistency（与既有风格一致性）

- 新代码与项目既有代码风格 / 命名 / 模块组织一致吗？沿用了既有实现模式，还是另起一套？
- 偏离既有风格但 proposal 的"与既有架构/风格的遵循关系"未写明 → warning（字段定义见 `td-propose` 步骤 6.c）。

### 2. Issue 分级

| 严重度 | 含义 | 处理 |
|---|---|---|
| **critical** | 违反 spec / 严重 bug / 安全问题 | **阻塞**，必须修复才能继续 |
| **warning** | 代码质量问题、次要 bug | 应修复，可延后 |
| **nit** | 风格、命名 | 可忽略 |

### Review 上下文隔离

review 对象与作者为同一 agent 的产出时，review **不得在 authoring context 内内联执行**。本条是第 5 节方案 review 与第 6 节收尾 review 的共享前置约束（第 1–4 节 checkpoint review 同样适用）。

**三档隔离载体**（code review 工具 / subagent / 同上下文降级）、**降级必须如实标注 `reviewed-by: unisolated-self`**、**防编造 gate**（没逐字看到 subagent 报告原文就不准写 `reviewed-by: subagent`）、change-scope 对标注的强调程度、review 只读约束——全部见 `references/review-isolation.md`（单一事实源）。本节只持执行结论：**升级顺序固定，能隔离就必须隔离，降级必须如实标注且仍须写出具体检查结论**。

### 3. Review 报告

证据与判级约束（证据强制指位 / 证据充分性判级 / Issues 上限 / 噪声抑制 / 工具 P0–P3 严重度映射）、报告模板、Verdict 锚点说明（`APPROVED` / `APPROVED_WITH_CHANGES` / `MUST_FIX_CRITICAL` / `PENDING_RESULT` 四态 + `reviewed-by:` 标注）、报告落盘路径与多份报告对账——全部见 `references/review-execution.md` 第一至三节（单一事实源）。本节只持判定结论：报告必须含 Verdict 锚点行 + `reviewed-by:` 标注，**缺锚点行 → 下游按 `MUST_FIX_CRITICAL` 保守处理**。

### 4. Critical 阻塞

有 critical issue 时：① 不继续下一个任务；② 立即修复；③ 修复后重新 review。warning 不阻塞，但要记录在 tasks.md 的"已知问题"里。

### 5. 方案 review（proposal 完成后、apply 前）

方案 review 的 review 对象 / change-scope 查节映射表 / 判据复用 / 隔离载体指向 / 检查清单指向 / 分级与阻塞语义 / 不继续规则，全部单一事实源见 `references/proposal-review.md`（由 `td-propose` 步骤 7 调用，本节只持触发结论：proposal 定型后调该文件执行方案 review）。review 对象是 proposal 的**方案整体**，不是代码；此时改架构成本最低。critical 阻塞 apply，warning 记录到 proposal 可延后，nit 可忽略。

### 6. change 级收尾 review

`td-apply` 完成判定链的最后阶段。触发条件与 change-scope 分层强度由 `td-apply` 步骤 6.3 持有（该步骤读 proposal.md 影响评估节的 `change-scope:` 锚点行取当前档位，见 `td-propose/references/change-scope-criteria.md`）；本节不重复执行语义——**完成判定链定位、review 对象、与 checkpoint review 的分工、执行方式（工具优先 + Impact plan 预处理 + LLM 兜底的逐 finding 复验）、深度档位、critical 阻塞，全部见 `references/review-execution.md` 第四节（单一事实源）**。

## 常见合理化

agent 对自己的 10 条常见合理化及现实处置全部见 `references/review-anti-patterns.md`（防自欺清单）。命中任一行即按该表右列处置，尤其：**subagent「已派出」≠「已回传」**、**scope 降维度数不降隔离要求**、**"记录下来"≠"已处置"**。

## 与其他 skill 的关系

- 与 `constraints` 的 `references/human-in-loop.md` 配合：critical issue 是 agent 自己能修就修，修不了触发 human-in-loop。
