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

**纯重构逃生阀（`skip_specs`）**：

本 change 若属"重构行为不变的代码 / 重命名 / 移文件 / 提函数 / 删死代码 / 纯 tooling / 纯 docs"——**不改变系统可观察行为**——则无需为它编造 spec delta。判据：**说不出来这次改动让用户看到的系统行为发生了什么变化 → 就是纯重构**（specs 描述行为，行为没变 spec 就不该变）。命中后：

```bash
# 在 change 目录的 .openspec.yaml 顶层（无缩进）加一行
skip_specs: true
```

命中本条的效果与约束：

- OpenSpec（≥ v1.7.0）会跳过 spec delta 的生成与校验，`openspec status` 把 specs 阶段显示为 `skipped`（视为满足，不算 incomplete），validate 接受零 delta，archive 无需额外 flag 即可归档。
- **只豁免 `specs/` 下的 artifact**——proposal / design / tasks 的结构与校验照跑，tasks.md checkbox 照跑，不因此免检。
- **与 scenario→test 账本的关系**：specs 被跳过 = 没有 scenario 可映射 → **不产出账本**。下游（`td-apply` / `requesting-review` / `td-archive`）对账本的检查都以"specs artifact 存在且未被跳过"为前提，跳过时按无账本处理，不阻塞。
- **版本门槛**：设此字段前确认 `openspec --version` ≥ 1.7.0；更低版本对该键的处理官方未文档化，命中低版本 → 走常规 propose 流程（照常产出 spec delta），不阻塞。
- ⚠️ **不要与 CLI flag 混淆**：`openspec archive --skip-specs` 是**另一套机制**（显式跳过归档时的 spec 合并步骤），与 `.openspec.yaml` 的 `skip_specs` 字段无关。纯重构 change 设了字段就够，**不要**再传 `--skip-specs` flag——那会跳过本该发生的合并，可能漏同步 delta。
- **若 `specs/` 下已存在 delta 文件**：此时设 `skip_specs: true` 是 validation error（字段与 spec 文件冲突）——先删掉已有 delta 或撤销标记，二选一。

未命中（确有行为变更）→ 照常产出 spec delta，不套用本条。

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

- **proposal.md 必填节：系统工程影响评估**

```markdown
## 系统工程影响评估

（服务钱学森系统工程主基调第 3 条"从定性到定量的综合集成"——专家判断 + 数据 + 模型反复迭代上升到定量认识）

- 影响哪些分系统：
- 整体性能预期变化：
- 这是局部优化还是全局协调：
- 如果是局部优化，对全局失调的风险：
- 预期行为模型：这个改动的预期系统行为是什么？用什么数据/测试验证这个预期？（这是综合集成的"模型"载体——见 `system-engineering` 的「主基调四条」第 3 条「模型载体」节）
- 与既有架构/风格的遵循关系：新设计默认遵循既有分系统的架构风格与代码约定（分系统边界 / 命名 / 模块组织 / 错误处理模式）；偏离既有架构或风格（重构老架构、引入新模式）→ 写明偏离点与理由，并触发 `constraints` 的 `references/human-in-loop.md` 让用户确认（主基调第 1 条"局部动作从整体性能反推"）
```

**"预期行为模型"与"整体性能预期变化"字段的填法约束（四判据）**：这两个字段是主基调第 3 条"从定性到定量的综合集成"落到 proposal 层的模型载体，必须能承接 archive 的"实际 vs 预期"复盘（`td-archive` 步骤 3）与 apply 的系统级验证（`td-apply` 步骤 6.2）。填写时遵守四条判据：

- **可测量**：有具体数字（时间 / 百分比 / 计数 / 速率 / 状态转移）。反例："性能更好"（不可测量）；正例："首页首屏在 100 条记录规模下 < 500ms"或"重复提交被去重，最终状态 1 条"。
- **技术无关**：从用户 / 系统外部的视角描述，不提具体框架 / 语言 / 数据库 / 中间件实现。反例："API response < 200ms"（实现视角）；正例："用户在结果页看到响应，无需等待"（用户视角）。提技术细节时用"预期行为"或"预期状态"包装。
- **用户视角**：描述可观察到的行为 / 状态 / 结果，不说系统内部指标。反例："Redis 缓存命中率 > 80%"（内部实现）；正例："10 分钟内重复访问同一列表的用户 < 1s 响应"（外部可观察）。
- **可验证**：不看实现细节也能验证——描述成"输入 X → 期望输出 Y"的形态。反例："系统更加稳定"（无法验证）；正例："连续 24 小时压测下错误率 < 0.1%"（可验证）。

**不适用降级**：本判据服务于"有量化预期"的场景。纯结构调整（重命名 / 重排 / 拆分无行为变化的重构）在"整体性能预期变化"填"无行为变化，见 caller impact 分析节"即可；仅"预期行为模型"仍需满足可验证（列出重构后应成立的行为契约，如"所有既有 caller 的调用行为不变"）。**不为了凑四判据生成伪量化字段**——不适用场景按降级路径处理即可，不阻塞 apply-ready。

没填这一节的 proposal 不算 apply-ready。

**"预期行为模型"字段的执行语义**：

- 这个字段是 `/td-archive` 步骤 3"实际 vs 预期"复盘的对照锚点之一——archive 时要回答"预期行为模型是否被实际行为验证？如果没有，模型需要怎么修正？"
- 这个字段也是 `/td-apply` 步骤 6.2 系统级验证的输入——系统级验证要验证"预期行为模型"是否在跨分系统整合后仍然成立。

- **proposal.md 必填：tier-large 总体设计文档**

若 `$_TD_TIER == tier-large`，proposal 里必须附"总体设计文档"，5 个必填字段：

1. 这个改动在系统层次里的位置
2. 影响的所有分系统
3. 与最近 archive 的 change 的关系
4. 是否触发跨分系统协调
5. 术语表：本 change 引入的新领域概念，逐个给标准名 + 需避免的同义词；无新概念时写"沿用既有术语，无新增"（字段定义见 `field-assessment` 的 `references/tier-large.md`「总体设计文档必填」第 5 项）

（前 4 字段定义的单一事实源见 `field-assessment` 的 `references/tier-large.md`「总体设计文档必填」节）

没这份文档，proposal 不算 apply-ready。

- **proposal.md 必填节：caller impact 分析**（触发命中时必填）

四类变更点定义、触发条件与边界裁定见 `td-apply/references/change-point-classes.md`（单一事实源）。触发条件命中时 proposal 须附此节：

```markdown
## caller impact 分析

- 变更点清单：逐条列出，标注属于四类中的哪类（无 → 写"无四类变更点"并说明判断依据）
- 高危标记：涉及 ①③ 类（公共符号 / 装配点）的变更点标"高危"——这是 propose 阶段的 go/no-go 决策点，由用户确认是否值得动公共契约
- 已知 caller：只列确定已知的高危 caller（file:line + 预判结论：兼容 / 需适配 / caller 不消费返回值）——完整 caller 清单不由本节承担，由 `td-apply` 步骤 4 的引用搜索实测产出
```

本节是前馈定位（类别标注 + 高危 go/no-go），完整 caller 清单不由本节承担——由 `td-apply` 步骤 4 实测产出并兜底；实测兜底与上报规则见 `td-apply` 步骤 4 对应子节。

change-scope 分层：命中 caller impact 触发条件即必填（必填的是变更点类别标注 + 高危标记），**不按 tier**——触发条件本身已隐含 change-scope 为 medium/large，tier-small 项目里的大 change 照样要填（与 `td-apply` 步骤 2 的必填检查口径一致）。未命中触发条件 → 可跳过（跳过时在 proposal 注明）。

- **tasks.md 必填：关键链标注、project buffer、任务主体约束**

tasks.md 必须：

- 标注关键链（critical chain）：哪条任务序列是项目的关键路径
- 留 project buffer：按当前 tier 比例（查表 1 的 critical-buffer 行，会话内已缓存；表 1 见 `field-assessment/references/strength-matrix.md`）
- 每条 task 主体是 agent 能**编程性执行**的动作（写代码 / 跑测试 / 执行 CLI / 改配置等）；非编程性动作（人工目测 / 用户验收 / 第三方审批 / 人工回归测试等）不得作为独立 task，必须降级为该 task 的 `验证` 字段——权威定义见 `writing-plans/references/task-template.md`「任务主体约束」节
- 每条 task 标注 `覆盖 scenario` 字段（该 task 实现/验证的 scenario 名，多值；字段定义见 `writing-plans/references/task-template.md`「必填字段模板」节）——本字段与 scenario→test 账本的 `实现 task` 列构成双向闭合（校验见本步骤 6.c 账本必填节的「双向孤儿核对」条），是 spec↔task↔test 三向闭合的 task 侧锚点

粒度不够 → 触发 `writing-plans` 细化；标注不明 → 参考 `constraints` 的 `references/critical-buffer.md` 的「识别关键链」节；主体不合规 → 把非编程性动作降级到对应 task 的 `验证` 字段，回 6.b 补写。

- **proposal.md 必填：scenario→test 覆盖账本**（当 `applyRequires` 含 `specs` artifact **且 specs 未被 `skip_specs` 跳过**时）

change 的 `applyRequires` 含 `specs` artifact 且 specs 未被跳过（6.a 纯重构逃生阀未命中）时，proposal 定型后须产出 scenario→test 覆盖账本——把 specs/ 里每个 `#### Scenario:` 映射到一个具名测试与实现它的 task，构成 **scenario ↔ task ↔ test 三向闭合**。格式与规则见 `references/scenario-test-map-template.md`。

specs 被 `skip_specs: true` 跳过（6.a 纯重构逃生阀命中）时**不产出账本**——没有 spec delta 就没有 scenario 可映射；这不是漏账本，按无账本处理，不阻塞 apply-ready。

产出账本时同步做三向闭合校验（任一不过即回 6.b 补，不进 6.d）：

1. **断言强度三判据**：逐行核对每个待标 🟢 的 scenario，其映射测试的断言是否承接该 scenario 承诺的预期行为（判据见 `references/scenario-test-map-template.md`「断言强度三判据」节）。propose 期测试多半尚未实现（状态 🔴），本步校验的是"测试意图是否承接场景承诺"——写进账本的测试意图若只能推出弱断言（只测"不报错"没测"输出 Y"），回 6.b 改测试意图。apply 期（`td-apply` 步骤 6.1）对实现后的测试复验同一组判据。
2. **双向孤儿核对**：账本每行 `实现 task` 列引用的 task 编号在 tasks.md 里存在；tasks.md 里每条声明 `覆盖 scenario` 的 task（字段见 `writing-plans/references/task-template.md`「必填字段模板」节），其列出的 scenario 名能在账本 Scenario 列逐字找到。任一侧孤儿（scenario 无 task 承载 / task 实现了未登记的 scenario）→ 回 6.b 补对应侧。

unmapped scenario → 回 6.b 补 scenario 的测试意图，或在账本里显式标 `N/A` 并给机械校验项。缺账本（且 specs 未被跳过）→ 不算 apply-ready。

tier 分层：tier-small 仅当 `applyRequires` 含 `specs` **且**含可执行测试面时强制，否则跳过并在账本头注明理由；tier-medium / tier-large 强制。三向闭合的 task 侧核对在 tier-small 降级为提醒（不阻塞），scenario 侧与断言强度三判据仍强制（分层口径见 `references/scenario-test-map-template.md`「tier 分层」节）。**tier-large 追加需求条目侧核对**（每个需求条目至少被一行覆盖，孤儿判 blocking defect）——判据与账本格式见 `references/scenario-test-map-template.md`「需求条目侧核对（tier-large 追加）」节。

**6.d 循环判定**：

```bash
openspec status --change "<name>" --json
```

检查每个 `applyRequires` 里的 artifact ID 是否 `status: "done"`。未完成 → 回 6.b 处理下一个；全完成且必填项全过 → 进步骤 7。

### 7. 方案 review（proposal 定型后）

**判读 change-scope**（本 review 的强度收口，与 tier 正交。**change-scope 判据以本表为准**——与其它位置的 change-scope 表述冲突时，以本表为准）：单分系统 + 无四类变更点（定义见 `td-apply/references/change-point-classes.md`）+ 净修改面 ≤10 文件（**净修改面 = 本 change 净改动的源文件数：新增 + 修改 − 删除，排除测试/文档/配置类生成文件**）→ `scope-small`；跨 2 分系统（**计数 = proposal 影响评估的受影响分系统数，与 `change-point-classes.md` 触发条件口径一致**）/ 命中 1 类变更点 / 净修改面 >10 文件 → `scope-medium`；跨 3+ 分系统 / 命中 2+ 类变更点 / 触碰 ①③ 类高危变更点 / 含"偏离既有架构" → `scope-large`。取最高。

**按 change-scope 分流**：`scope-small` → 跳过完整方案 review，只做一行自检："本 change 是否引入新的分系统切分或偏离既有架构？"——无 → **把"跳过方案 review：无实质新架构决策（scope-small）"记录到 proposal.md 的"系统工程影响评估"节末尾**（`td-apply` 步骤 4 复核时读该落点，确认此前已做过自检），直接进步骤 8；有 → 按下方完整流程走。`scope-medium` / `scope-large` → 完整流程：

**落 scope 机械锚点行（C2）**：无论走自检还是完整 review，判读出 change-scope 后，在 proposal.md 的"系统工程影响评估"节末尾落一行机械可检锚点：
```
change-scope: scope-small   # 或 scope-medium / scope-large
```
**锚点行是本步骤判据的落盘投影，不是第二判据源**——判据单一事实源仍是本步骤上方那张判读表，下游读到锚点行与本表冲突时以重判（本表）为准。下游 `td-apply` 步骤 6.3 收尾 review、`td-archive` 步骤 2 读此锚点行取当前 scope 档位；change-scope 升级时（`td-apply` 步骤 4 实测发现超 scope）由该步骤更新锚点行，**任何 change-scope 都不得无锚点行**（缺锚点行 → 下游视为未判读，按保守档 `scope-large` 处理）。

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
