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

#### 可以是：

- **kebab-case change 名**：如 `add-user-auth`
- **自然语言描述**：agent 从中推导 kebab-case 名
- **空**：用询问用户机制问用户"想做什么 change"

#### 内容

`$ARGUMENTS`

## 步骤

### 1. 激活主基调与配置层

按下述三步序列激活主基调与配置层——只注入强度，不做触发判断：

1. **`system-engineering`** — 主基调四条进入上下文。propose 的每个判断都在主基调四条框架下做。
2. **profile × tier 识别** — 调 `field-assessment`，判读 `$_TD_PROFILE` / `$_TD_TIER`，读入表 1（5 个有 tier 梯度强度的 constraint；`yagni-ladder` 信号驱动、无分档，不入表）+ 表 2（human-in-loop 加成）。会话内缓存。
3. **其余 constraint** — 只把强度值读入上下文，不在本步判断触发——wip-limit / human-in-loop 是否触发由后续步骤据此判断。

### 2. 读现场背景（config.yaml context）

执行 `field-assessment` 的 `references/config-context-guidance.md` 的引导流程，读 `openspec/config.yaml` 的 `context` 字段（tech stack、conventions、domain knowledge 等），作为后续 proposal/design 的现场背景（空则引导填写，用户跳过不阻塞，完整流程见该文件）。这部分背景信息会直接进入 proposal 的"系统工程影响评估"节的判断依据。

### 3. 触发前置检查

对照步骤 1 注入的强度与当前 change 状态，判断是否触发：

- `constraints` 的 `references/wip-limit.md`（硬阻塞 + override）：当前活跃 change 数已达上限？已达 → **阻塞本步骤，不执行步骤 4**，执行 `constraints` 的 `references/wip-limit.md` 的「硬约束 + override 机制」节（权威描述在该 skill；override 通过后继续步骤 4）。
- `constraints` 的 `references/human-in-loop.md`：用户描述是否清晰到可以 propose？不清楚 → 用询问用户机制问"想做什么 change"。
  - **澄清量化约束**：每次会话内澄清问题**总数 ≤ 3**，优先级 **scope > security/privacy > UX > 技术细节**——同一 change 内触发多轮澄清时累计计。合理默认不追问：数据保留、性能目标、错误处理、认证方式、集成模式——这几类用行业标准或现场代码惯例推定并写入 proposal 的"假设"或"与既有架构/风格的遵循关系"字段。触发条件：仅在"没有合理默认值且对 scope 或用户体验有实质影响"的模糊点上问；有默认值即不问。用户已给明确描述 → 跳过澄清直接进步骤 4。会话内用户已在本轮之外明确说过（例如本次 change 直接来自 `td-explore` 的候选方向）→ 视同已澄清，跳过本项。用户明确说"别问了按你说的来" → 跳过澄清，但把基于合理默认的假设写入 proposal，让 archive 复盘可核对。
- **TODO 池检查**：读 `openspec/todo.md`（不存在 → 跳过本子项，视为空池，不主动创建文件）。todo.md 的主条目/change 子项/优先级/分节规则见 `todo-pool` 的「格式约定」节。
  - 列出全部**未勾选**（`- [ ]`）主条目作为候选池，**按优先级排序呈现**（P0 → P1 → P2，未标注视为比 P2 更低、排在最后）。
  - 若输入内容为空或用户没有明确 change 描述 → 询问用户让用户从候选池挑一个条目（或"不挑了，直接描述新 change"）。用户挑中某条目 → change 名从条目语义推导。
  - 用户已给明确描述 → 检查候选池里是否有语义重合的主条目，有则提示用户"TODO 池里已有近似条目，要不要基于它 propose？"——同一条主条目可以承接多个 change（每个 change 一个子项追加），不算重复建 change。
- **brownfield reverse-spec 检查**（`$_TD_PROFILE` 为单值，与下方 greenfield 检查互斥，仅命中其一）：若 `$_TD_PROFILE == profile-brownfield`，检查 `openspec/specs/` 下是否已有相关分系统的 baseline spec。没有 → 触发 `constraints` 的 `references/human-in-loop.md`，提示用户"你对现有系统还没建立认识，propose 大改动风险高。先 `/td-reverse-spec` 吗？"——用户同意后执行 `/td-reverse-spec` 建立 baseline，完成后回到本步骤继续 propose。
- **greenfield explore 检查**（同上互斥，仅命中其一）：若 `$_TD_PROFILE == profile-greenfield` 且 `openspec/specs/` 为空（还没建立初始 spec），检查会话内是否已做过充分探索。判据：会话历史里是否出现过 `/td-explore` 调用且**用户明确说"探索够了" / "开始 propose" / "按 X 方向建"**（或等价信号）。没有 → 触发 `constraints` 的 `references/human-in-loop.md`，提示用户"greenfield 最容易犯的错是'想到了就建'。先 `/td-explore` 探索充分再 propose 吗？"——用户同意后执行 `/td-explore`，完成后回到本步骤继续 propose。

### 4. 创建 change 目录

```bash
openspec new change "<name>"
```

**若本 change 来自 TODO 池条目**（步骤 3 挑中的）：创建后回写 `openspec/todo.md`，在该主条目下**新增一个 change 子项**（格式见 `todo-pool` 的「格式约定」节「条目格式」条）。**不勾选主条目**——勾选是 `td-archive` 的职责（走 `todo-pool` 的「勾选子项」子流程），且要等主条目下全部 change 子项归档后才勾。change 子项是 archive 时定位对应条目的锚点。

**关联方向是 todo.md → change 子项**（todo.md 侧标记"这个 change 来自我"）——change 资产不得引用 TODO 池（规则见 Guardrails「提案不引用 TODO 池」）。

### 5. 获取 artifact 构建顺序

```bash
openspec status --change "<name>" --json
```

解析 JSON 拿到 `applyRequires`、`artifacts`、`planningHome`、`changeRoot`、`artifactPaths`、`actionContext`。

### 6. 循环创建 artifact（含必填项检查）

用任务跟踪工具跟踪进度。循环体对每个 artifact 执行下述四子步，全部 `applyRequires` artifact 走完且必填项全过才进入步骤 7。

**6.a 合并会话内已有探索产物**：

- 若本次会话已产出 `td-explore` 的候选方向评估（对话形式交付），把其中的候选方向取舍与"系统工程影响"评估合并进 proposal 骨架，作为 6.c 必填项的输入。没有产物 → 跳过本条。
- **矛盾承接**（若 `td-explore` 产物含未决矛盾——对话中暴露、尚未拍板的权衡）：proposal 的"系统工程影响评估"节须显式描述"本 change 承载的需求权衡 + 设计侧如何处置（两全 / 取舍+理由 / 留待 archive 对照）"。这是**描述义务，不是拍板门**——取舍本身是否需用户确认，仍按 `constraints` 的 `references/human-in-loop.md` 必停场景 5（"agent 置信度低：不确定方案是否对齐用户意图"）判定。
- **能力清点**（`openspec/specs/` 下已有 baseline 时必做；greenfield 首个 change 的 specs 为空 → 跳过本条，无既有能力面可对照）：动笔 proposal 前先清点既有能力面，避免造出与既有 capability 撞名/撞职责的重复项（这类冲突若不在 propose 期暴露，会拖到 archive sync 主 spec 时才报错）。清点动作：

```bash
openspec list --specs
```

对照本次 change 要建/改的行为，逐项回答三问，结论写进 proposal 的「系统工程影响评估」节"影响哪些分系统"字段下：

1. 本次 change 落在哪个**既有** capability，还是确属**新** capability？
2. 若新增：capability 名是否用 durable behavior 名（如 `user-auth`），而非实现视角名（如 `add-login-endpoint`）？是否与既有 capability 撞名或撞职责？
3. 若修改既有：本次 delta 落在该 capability 的哪些需求/场景？

判出与既有 capability 撞职责 → 先澄清能力边界再往下写，不带着含糊的 capability 归属进入 6.b（撞边界属设计期该改的方案，不是留到 apply/review 才发现的问题，见 6.a「全局约束核对」条同一逻辑）。tier 分层：tier-small 单分系统项目若 specs 下仅一个 capability 且本次明显落在其内，可只在 proposal 一行注明"落在既有 capability `<名>`"，不必展开三问。

- 会话上下文中没有本次 change 触及分系统的 baseline spec 内容（如本会话没走过 `/td-explore`，或其读取内容已不在上下文）→ 读 `openspec/specs/` 下相关分系统的 `spec.md`（契约与不变量），作为 6.c"与既有架构/风格的遵循关系"与整体影响判断的输入；相关分系统在 `openspec/specs/` 下没有 baseline（greenfield 首个 change）→ 跳过。
- **设计决策可逆性检查**（propose 阶段新出现的设计决策）：若用户对某设计点犹豫，或 design.md 写"先选 A 方案，以后再改" → 触发 `constraints` 的 `references/delay-decision.md`，按该文件「区分两类决策」表检查决策的可逆性（propose 是设计决策密集阶段，delay-decision 的可逆性检查在此落地；探索阶段已检查过的决策不重复查，见 `td-explore` 步骤 4 末句）。
- **全局约束核对**（仅当本 change 触及系统级接缝时触发——跨边界注入、装配接线、包间依赖，非无条件必做）：往注入点之外的全局约束面接新机制前，设计阶段先核对注入形态是否被既有约束放行，不依赖下游 review 兜底。**约束面由现场从当前项目的 baseline spec 与既有守护机制识别**（典型面：安全策略、装配/接线、包边界守护、依赖方向；哪些面真实存在、由什么机制背书，以本项目为准），不是固定清单。核对动作：对每个"注入/接线"决策点，逐条回答"触碰了哪个约束面、为什么不被拦"。**写不出放行理由 = 设计期就该改方案**，而非留到 apply/review 才发现。核对结论写进 design.md（或无 design.md 时写进 proposal「系统工程影响评估」节）。
- 两者皆无 → 直接从 template 构建。

**纯重构逃生阀（`skip_specs`）**：本 change 若属"行为不变的代码重构 / 重命名 / 移文件 / 提函数 / 删死代码 / 纯 tooling / 纯 docs"——**不改变系统可观察行为**——则无需为它编造 spec delta。判据、命中后的效果与约束（含版本门槛 / 与 CLI flag 的区别 / 与账本的关系）见 `references/skip-specs-refactor.md`（单一事实源）。命中即在 `.openspec.yaml` 顶层加 `skip_specs: true`；未命中（确有行为变更）→ 照常产出 spec delta。

**6.b 创建 artifact**：

```bash
openspec instructions <artifact-id> --change "<name>" --json
```

- 读 `template` 作为结构
- 应用 `context` 和 `rules` 作为约束——**不要把它们复制进 artifact 文件**
- 读已完成的依赖 artifact 作为 context
- 术语纪律：artifact 全文沿用用户原词与既有 baseline spec 的既有术语，同一概念只用一个词——不另造同义词、不在中英之间随意切换；用户原词优先
- 写到 `resolvedOutputPath`

**6.c 必填项检查**（每个 artifact 写完后立即做，缺项 → 回 6.b 补写，不进 6.d）：

四类必填节与字段判据的权威定义见 `references/proposal-required-sections.md`（单一事实源——本节只列触发条件与"缺项不算 apply-ready"的判定结论，不重复正文）。逐项核对：

- **proposal.md 必填节：系统工程影响评估**——六字段齐全；"预期行为模型"与"整体性能预期变化"须满足四判据（可测量 / 技术无关 / 用户视角 / 可验证，不适用按降级路径）。没填这一节 → 不算 apply-ready。
- **proposal.md 必填：tier-large 总体设计文档**——`$_TD_TIER == tier-large` 时必须附 5 字段的总体设计文档（字段单一事实源见 `field-assessment/references/tier-large.md`）。没这份文档 → 不算 apply-ready。
- **proposal.md 必填节：caller impact 分析**——触发命中时必填（变更点类别标注 + 高危标记，**不按 tier**）。触发条件与四类变更点定义见 `td-apply/references/change-point-classes.md`（单一事实源）。
- **tasks.md 必填：关键链标注 + project buffer + 任务主体约束 + `覆盖 scenario` 字段**——任务主体须为 agent 可编程执行动作，权威定义见 `writing-plans/references/task-template.md`。不合规 → 回 6.b 补写。

**proposal.md 必填：scenario→test 覆盖账本**（当 `applyRequires` 含 `specs` artifact **且 specs 未被 `skip_specs` 跳过**时）：

change 的 `applyRequires` 含 `specs` 且 specs 未被跳过时，proposal 定型后须产出 scenario→test 覆盖账本（scenario ↔ task ↔ test 三向闭合）。**账本格式、三向闭合判据、断言强度三判据、tier 分层与需求条目侧核对——全部单一事实源见 `references/scenario-test-map-template.md`**，本节不重复判据正文，只做：

- specs 被 `skip_specs: true` 跳过（6.a 逃生阀命中）→ **不产出账本**，按无账本处理，不阻塞 apply-ready。
- 缺账本（且 specs 未被跳过）→ 不算 apply-ready。
- 产出账本时按模板做三向闭合校验，任一不过（断言强度不达标 / 双向任一侧孤儿 / unmapped scenario 未标 `N/A`）→ 回 6.b 补，不进 6.d。tier 分层与 tier-large 需求条目侧核对按模板的分层口径执行。

**6.d 循环判定**：

```bash
openspec status --change "<name>" --json
```

检查每个 `applyRequires` 里的 artifact ID 是否 `status: "done"`。未完成 → 回 6.b 处理下一个；全完成且必填项全过 → 进步骤 7。

### 7. 方案 review（proposal 定型后）

**判读 change-scope**：**change-scope 判据的单一事实源见 `references/change-scope-criteria.md`**（判读表、`scope-small` 自检判据、锚点行约定全在该文件）。本节只持判读触发与分流后的机械动作：

**按 change-scope 分流**：`scope-small` → 跳过完整方案 review，只做一行自检（自检问句与落点措辞见 `references/change-scope-criteria.md`「按档位查的清单节」），把自检结论记录到 proposal.md 的"系统工程影响评估"节末尾，直接进步骤 8；有 → 按下方完整流程走。`scope-medium` / `scope-large` → 完整流程：

**落 scope 机械锚点行（C2）**：无论走自检还是完整 review，判读出 change-scope 后，在 proposal.md 的"系统工程影响评估"节末尾落一行机械可检锚点：
```
change-scope: scope-small   # 或 scope-medium / scope-large
```
**锚点行是判据的落盘投影，不是第二判据源**——判据单一事实源仍是 `references/change-scope-criteria.md` 的判读表，下游读到锚点行与判读表冲突时以重判（判读表）为准。**任何 change-scope 都不得无锚点行**（缺锚点行 → 下游视为未判读，按保守档 `scope-large` 处理）。

所有 artifact 创建完成后，**进入实施前先做方案 review**。

调 `requesting-review` 的方案 review（见该 skill 第 5 节），review 对象是 proposal 的**方案整体**——分系统切分与设计决策（高内聚/低耦合）+ 需求对齐 + 预期行为模型质量 + 设计取舍可逆性 + caller impact 完备性，检查清单见该 skill 的 `references/proposal-review-checklist.md`（按 change-scope 查对应节）。

分级定义见 `requesting-review` 的「Issue 分级」节（critical / warning / nit）。本步骤只持有阻塞后回路：方案 review 判为 critical → 阻塞，回步骤 6 改 proposal 再重新 review；warning → 记录到 proposal，可延后；nit → 可忽略。

方案 review 通过（无 critical）才进入步骤 8。

### 8. 显示最终状态

先跑一次官方校验，确认 artifact 集合无结构性问题——**只校验本 change**：

```bash
openspec validate "<name>" --type change --json
```

解析 JSON 输出：本 change 的校验问题 → 回步骤 6 修复对应 artifact 后重跑。通过后显示最终状态——**直接使用步骤 6.d 末次 `openspec status` 的结果，不再重复跑该命令**，输出：

- Change 名 + 位置
- 创建的 artifact 列表 + 简述
- 方案 review 结果（含 change-scope）：scope-small 自检通过 / scope-medium·scope-large 通过 / 有 warning（已记录）
- "All artifacts created! Ready for implementation."
- "Run `/td-apply` to start implementing."

## Guardrails

- 创建所有 `applyRequires` 要求的 artifact，不能跳过
- 永远先读依赖 artifact 再创建新 artifact
- `context` 和 `rules` 是给你的约束，不是文件内容
- 写完每个 artifact 后验证文件存在
- 如果 change name 已存在，问用户是 continue 还是 new
- **整节 N/A 的处理规则**：proposal.md 里整节不适用时**删除该节**，不留 `## <节名>` + `N/A` 占位（阅读噪音、检索断点）；**行级 N/A** 用于表格 / 账本内的单条不适用（如 scenario→test 覆盖账本对 unmapped scenario 的 `N/A` 标记），行级 N/A 必须给机械校验项或理由（权威定义见 `references/scenario-test-map-template.md`）。判据：**该节的必填字段全都可以有意义地填写** → 保留该节；**该节字段全部或绝大多数不适用** → 删除整节并在 proposal 开头（"change 名"段之后）用一行说明"本 change 不适用 X 节，理由：…"。
- **提案不引用 TODO 池**：proposal/design/tasks 等 change 资产**不得出现**对 `openspec/todo.md` 的引用（路径、条目描述、优先级、子项标注）——TODO 池信息只存在于 todo.md，backlog 是候选层，change 资产是契约层，两层分层隔离。TODO 池条目只通过主条目下的 change 子项建立关联，不进入 artifact 正文。
