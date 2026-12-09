---
name: td-propose
description: 创建 change，生成 proposal/design/tasks artifact。触发场景：用户说"提一个 change"、"propose"、"建 proposal"、"想建 X 功能"。
user-invocable: true
argument-hint: <change-name or description>
---

# td-propose

OpenSpec 契约层入口。在写代码之前，让人和 AI 对"建什么、为什么这样建"达成契约。

## 依赖技能

- `system-engineering`
- `field-assessment`

## 服务的主基调原则

**系统工程主基调第 3 条：从定性到定量的综合集成。** 本 skill 的具体动作是：步骤 6.c 强制 proposal 写"系统工程影响评估"节（含"预期行为模型"字段，即综合集成的"模型"载体），完成从定性到定量的综合集成。

## 输入

`$ARGUMENTS`

kebab-case change 名 / 自然语言描述（推导 kebab-case 名）/ 空（问用户"想做什么 change"）。

## 步骤

### 1. 激活主基调与配置层

三步序列，只注入强度、不做触发判断：

1. **`system-engineering`** — 主基调四条进入上下文；propose 的每个判断都在其框架下做。
2. **profile × tier 识别** — 调 `field-assessment`，判读 `$_TD_PROFILE` / `$_TD_TIER`，读入表 1 + 表 2（`yagni-ladder` 信号驱动、无分档，不入表）。会话内缓存。
3. **其余 constraint** — 只读强度值；触发判断归步骤 3。

### 2. 读现场背景（config.yaml context）

执行 `field-assessment` 的 `references/config-context-guidance.md` 引导流程，读 `openspec/config.yaml` 的 `context` 字段作现场背景（空则引导填写，用户跳过不阻塞）。该背景是 proposal"系统工程影响评估"节的判断依据。

### 3. 触发前置检查

对照步骤 1 的强度与 change 状态判读。命中即按权威文件执行：

- **WIP 上限（硬阻塞）** — 活跃 change 数达上限 → 阻塞本步骤、不进步骤 4；执行 `constraints` 的 `references/wip-limit.md`「硬约束 + override 机制」，override 通过后继续步骤 4。
- **需求澄清** — 描述不清晰到可以 propose → 触发 `constraints` 的 `references/human-in-loop.md` 询问；纪律见 `references/clarification-policy.md`（问题总数 ≤ 3，优先级 scope > security/privacy > UX > 技术细节；有合理默认即不问，假设写入 proposal）。用户本轮外已明确说过、或说"别问了按你说的来" → 视同已澄清，假设仍写入 proposal。
- **TODO 池承接** — 读 `openspec/todo.md`（不存在 → 空池，不主动创建）；列未勾选（`- [ ]`）主条目按 P0→P1→P2 呈现（未标注低于 P2）。输入为空或用户无明确描述 → 让用户从池里挑（change 名由条目语义推导）；已给描述 → 有语义重合条目则提示"要不要基于它 propose"。同一主条目可承接多个 change，不算重复建。格式见 `todo-pool`「格式约定」节。
- **brownfield baseline** — `$_TD_PROFILE == profile-brownfield` 且 `openspec/specs/` 无相关 baseline → 提示先 `/td-reverse-spec`；用户同意后执行、完成回本步骤。
- **greenfield 探索** — `$_TD_PROFILE == profile-greenfield` 且 `openspec/specs/` 为空且会话内未充分探索（判据：历史里有 `/td-explore` 且用户说过"探索够了 / 开始 propose / 按 X 方向建"）→ 提示先 `/td-explore`；用户同意后执行、完成回本步骤。

brownfield 与 greenfield 两项互斥（`$_TD_PROFILE` 单值，仅命中其一）。

### 4. 创建 change 目录

```bash
openspec new change "<name>"
```

来自 TODO 池条目时：回写 `openspec/todo.md`，在该主条目下新增一个 change 子项（格式见 `todo-pool`「格式约定」节）。**不勾选主条目**——勾选是 `td-archive` 的职责，且等全部子项归档后才勾。change 子项是 archive 定位条目的锚点。关联方向 todo.md → change 子项；change 资产不得引用 TODO 池（见 Guardrails）。

### 5. 获取 artifact 构建顺序

```bash
openspec status --change "<name>" --json
```

解析 JSON 拿 `applyRequires`、`artifacts`、`planningHome`、`changeRoot`、`artifactPaths`、`actionContext`。

### 6. 循环创建 artifact（含必填项检查）

用任务跟踪工具跟踪进度。对每个 artifact 执行 6.a–6.d；全部 `applyRequires` artifact 走完且必填项全过才进步骤 7。

**6.a 合并会话内已有探索产物**（逐项判读，命中即执行）：

- **探索产物** — 会话已产出 `td-explore` 候选方向评估 → 把取舍与"系统工程影响"合并进 proposal 骨架，作 6.c 输入。
- **矛盾承接** — `td-explore` 产物含未决矛盾 → proposal"系统工程影响评估"节须描述"需求权衡 + 设计侧处置（两全 / 取舍+理由 / 留待 archive 对照）"。**描述义务，不是拍板门**；是否需用户确认按 `human-in-loop` 必停场景 5 判定。
- **能力清点** — `openspec/specs/` 已有 baseline（greenfield 首个 change 跳过）→ 动笔前清点既有能力面防撞名撞职责；三问判读与 tier 分层见 `references/capability-inventory.md`。判出撞职责 → 先澄清边界再进 6.b。
- **读 baseline spec** — 上下文无本次触及分系统的 spec 内容 → 读 `openspec/specs/` 下相关 `spec.md`，作 6.c"与既有架构/风格的遵循关系"输入；无 baseline → 跳过。
- **设计决策可逆性** — 用户对某设计点犹豫，或 design 写"先选 A，以后再改" → 按 `constraints` 的 `references/delay-decision.md`「区分两类决策」表查可逆性（探索阶段查过的不重复）。
- **全局约束核对** — 仅触及系统级接缝时（跨边界注入 / 装配接线 / 包间依赖）→ 设计阶段先核对注入形态是否被既有约束放行，不依赖下游 review 兜底；触发条件、约束面识别、放行理由见 `references/global-constraint-check.md`。**写不出放行理由 = 设计期就该改方案**。

皆无命中 → 直接从 template 构建。

**纯重构逃生阀（`skip_specs`）** — 属"行为不变的代码重构 / 重命名 / 移文件 / 提函数 / 删死代码 / 纯 tooling / 纯 docs"（**不改变系统可观察行为**）→ 无需编造 spec delta，在 `.openspec.yaml` 顶层加 `skip_specs: true`；确有行为变更 → 照常产出 delta。判据、效果与约束见 `references/skip-specs-refactor.md`。

**6.b 创建 artifact**：

```bash
openspec instructions <artifact-id> --change "<name>" --json
```

- 读 `template` 作结构；应用 `context` / `rules` 作约束——**不要复制进 artifact 文件**
- 读已完成的依赖 artifact 作 context
- 术语纪律：沿用用户原词与 baseline 既有术语，同一概念只用一个词；不造同义词、不随意中英切换
- 写到 `resolvedOutputPath`

**6.c 必填项检查**（每个 artifact 写完后立即做，缺项 → 回 6.b 补写，不进 6.d）。字段判据权威定义见 `references/proposal-required-sections.md`，本节只持触发与判定：

- **系统工程影响评估** — 恒需要；七字段齐全，"预期行为模型"与"整体性能预期变化"须满足四判据（可测量 / 技术无关 / 用户视角 / 可验证，不适用按降级路径）。缺 → 不算 apply-ready。
- **tier-large 总体设计文档** — `$_TD_TIER == tier-large` 时必附 5 字段文档（见 `field-assessment/references/tier-large.md`）。缺 → 不算 apply-ready。
- **caller impact 分析** — 命中触发条件时必填（变更点类别标注 + 高危标记，**不按 tier**）；触发条件与四类变更点见 `td-apply/references/change-point-classes.md`。缺 → 不算 apply-ready。
- **tasks.md 关键链 + project buffer + 任务主体约束 + `覆盖 scenario`** — 恒需要；任务主体须为 agent 可编程执行动作，模板见 `writing-plans/references/task-template.md`。不合规 → 回 6.b。

**scenario→test 覆盖账本**（`applyRequires` 含 `specs` 且未被 `skip_specs` 跳过时）：proposal 定型后产出 scenario↔task↔test 三向闭合账本。格式、三向闭合判据、断言强度三判据、tier 分层全部见 `references/scenario-test-map-template.md`。本节只持判定：

- specs 被 `skip_specs: true` 跳过 → **不产出账本**，按无账本处理，不阻塞 apply-ready
- 缺账本（且 specs 未被跳过）→ 不算 apply-ready
- 三向闭合任一不过（断言强度不达标 / 双向任一侧孤儿 / unmapped scenario 未标 `N/A`）→ 回 6.b 补，不进 6.d

**6.d 循环判定**：

```bash
openspec status --change "<name>" --json
```

查每个 `applyRequires` artifact 是否 `status: "done"`。未完成 → 回 6.b 处理下一个；全完成且必填项全过 → 进步骤 7。

### 7. 方案 review（proposal 定型后）

**判读 change-scope**：单一事实源见 `references/change-scope-criteria.md`（判读表、`scope-small` 自检判据、锚点行约定均在该文件）。

**分流**：`scope-small` → 跳过完整 review，只做一行自检（问句与落点措辞见上述文件「按档位查的清单节」），结论记到 proposal"系统工程影响评估"节末尾，直接进步骤 8。`scope-medium` / `scope-large` → 走下方完整流程。

**落 scope 机械锚点行（C2）**：判读出 change-scope 后在 proposal"系统工程影响评估"节末尾落一行：

```
change-scope: scope-small   # 或 scope-medium / scope-large
```

锚点行是判据的落盘投影，非第二判据源——与判读表冲突以判读表为准。**任何 change-scope 都不得无锚点行**（缺 → 下游视为未判读，按 `scope-large` 保守处理）。

**完整方案 review**：所有 artifact 创建完、进入实施前，调 `requesting-review` 的方案 review（该 skill 第 5 节）。对象是 proposal 的**方案整体**——分系统切分与设计决策 + 需求对齐 + 预期行为模型质量 + 设计取舍可逆性 + caller impact 完备性；检查清单见 `requesting-review` 的 `references/proposal-review-checklist.md`（按 change-scope 查对应节）。

分级见 `requesting-review`「Issue 分级」节。阻塞后回路：critical → 回步骤 6 改 proposal 再 review；warning → 记录到 proposal，可延后；nit → 可忽略。无 critical 才进步骤 8。

### 8. 显示最终状态

先只校验本 change：

```bash
openspec validate "<name>" --type change --json
```

本 change 的校验问题 → 回步骤 6 修复后重跑。通过后显示最终状态——**直接用步骤 6.d 末次 `openspec status` 结果，不再重复跑**，输出：change 名 + 位置；创建的 artifact 列表 + 简述；方案 review 结果（含 change-scope：scope-small 自检通过 / scope-medium·scope-large 通过 / 有 warning 已记录 / 未做 review 须写明）；`All artifacts created! Ready for implementation.`；`Run /td-apply to start implementing.`

## Guardrails

- 创建所有 `applyRequires` 要求的 artifact，不能跳过；永远先读依赖 artifact 再建新的
- `context` 和 `rules` 是给你的约束，不是文件内容
- 写完每个 artifact 后验证文件存在
- change name 已存在 → 问用户 continue 还是 new
- **整节 N/A 删节、行级 N/A 带理由**——规则见 `references/proposal-required-sections.md`「整节 N/A 的处理规则」节
- **提案不引用 TODO 池**：proposal/design/tasks 不得出现对 `openspec/todo.md` 的引用（路径、条目、优先级、子项标注）——backlog 是候选层，change 资产是契约层；TODO 池只通过主条目下的 change 子项建立关联
