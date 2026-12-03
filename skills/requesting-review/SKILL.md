---
name: requesting-review
description: 方案 review 与任务间代码 review。critical issue 阻塞进度。触发场景：propose 完成后/apply 前；关键链任务 / checkpoint 时；用户要求 review 时。
user-invocable: true
---

# Requesting Review

## 服务的主基调原则

**主基调第 1 条：系统工程。** review 是防"局部最优但全局失调"的检测层——动作：每个任务的代码、每次架构切分，都对照整体契约检查。

## 触发时机

- **`td-propose` 完成后、`td-apply` 动手前（方案 review）**——proposal 刚定型，进入实施前先检查方案整体（分系统切分、设计决策、需求对齐、预期行为模型、取舍可逆性、caller impact 完备性），此时改架构成本最低。change-scope 分层强度由第 5 节持有，判读落点在 `td-propose` 步骤 7（scope-small 降为一行自检，不入本 review）
- `executing-plans` 的 checkpoint 时机（含每完成一个关键链任务——关键链任务完成 → 触发 checkpoint（`executing-plans` 步骤 1）→ checkpoint 时做本 review；不是独立于 checkpoint 的触发点。**checkpoint 内务通道里本 review 默认静默完成**——只有判出 critical 才升级为真必停显式打断（见 `executing-plans` 步骤 1.2），无 critical 静默落账不打断用户）
- **`td-apply` 步骤 6.3 的 change 级收尾**——两层验证（change-level + 系统级）全绿后、change 判 done 前（触发条件与 change-scope 分层强度见该步骤，执行语义见本 skill 第 6 节）
- 用户显式要求 review

## 工作方式

### 1. Review 维度

review 深度由 tasks.md 对应任务的 `风险` 字段决定（风险判据见 `writing-plans` 任务模板）：

- **high** → 全查下方四个维度（安全维度必查）
- **medium** → 查 Spec compliance / Code quality / Code consistency 三维度；安全维度只查红线（硬编码凭证、关闭鉴权等）
- **low** → 抽查 Spec compliance
- 无 `风险` 字段（无 tasks.md 的独立 review 请求）→ 按 medium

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

- 命名清晰吗？
- 重复代码（DRY）？
- 函数长度 / 复杂度？
- 错误处理完整吗？
- 测试覆盖了边界情况吗？

#### Code consistency（与既有风格一致性）

- 新代码与项目既有代码风格 / 命名 / 模块组织一致吗？
- 沿用了既有实现模式，还是另起一套？
- 偏离既有风格但 proposal 的"与既有架构/风格的遵循关系"未写明 → warning（字段定义见 `td-propose` 步骤 6.c）

### 2. Issue 分级

| 严重度 | 含义 | 处理 |
|---|---|---|
| **critical** | 违反 spec / 严重 bug / 安全问题 | **阻塞**，必须修复才能继续 |
| **warning** | 代码质量问题、次要 bug | 应修复，可延后 |
| **nit** | 风格、命名 | 可忽略 |

### Review 上下文隔离

review 对象与作者为同一 agent 的产出时，review 不得在 authoring context 内内联执行。本节是第 5 节方案 review 与第 6 节 change 级收尾 review 的共享前置约束（第 1–4 节的 checkpoint review 同样适用）。

**隔离载体（按优先级）**：

1. **环境自带的 code review 工具**（最强隔离——工具进程外）——现有第 6 节「工具优先」已是此档。**仅当本 skill 定义的 review 维度就是工具 reviewer 内置覆盖的维度时适用**；本 skill 第 5 节方案 review 的检查清单（高内聚 / 低耦合 / 循环依赖 / 隐式依赖）超出该工具 reviewer 覆盖范围，跳过此档从第 2 档 subagent 起
2. **subagent**（fresh-context，同模型）——平台支持 subagent 派发时，agent 必须尝试走 subagent 隔离，不允许跳过直接自评；subagent 在独立上下文执行 review，作者上下文拿回 review 报告继续决策。**"拿回"以结果回传到作者上下文为准**：subagent「已派出」≠「结果已到手」——两者是独立事件。**只有逐字收到 subagent 报告原文，才可将其结论（Verdict / issues / `reviewed-by: subagent` 标注）写入 artifact**；subagent 完成但报告未回传到当前上下文时，等同第 3 档降级触发（见下），不得凭自己的判断推测、代填、复述"subagent 大概会得出什么"
3. **同上下文 LLM review（降级）**——平台不支持 subagent 派发、**或 subagent 已派出但其报告结果未回传到当前上下文**时，降级到同上下文自评，不阻塞、不询问用户。降级产物**不得**携带任何归属给 subagent 的内容

**降级必须如实标注**（唯一硬约束）：降级时 review 报告的 Verdict 锚点行后须标注 `reviewed-by: unisolated-self`（形态见第 3 节 Verdict 模板）。不得无标注地降级、不得因无隔离而跳过检查维度、不得编造 Verdict——降级后给出的 Verdict 仍须写出具体检查结论。

**防编造 gate**（第 2 档 subagent 结果未回传时的硬约束，与上方降级标注绑定）：

- 写 `reviewed-by: subagent` 前必须通过可机械自检的判据——**"subagent 的报告原文我逐字看到了吗？"没逐字看到就不准写这行、不准写任何归属给 subagent 的 Verdict / issues / critical**。
- subagent 结果未回传时，对应 review 段落如实写"委派已发起、结果未回传、结论待补"并停在那里等回传；**不得**用「派发了 review」这个动作冒充「已收到 review 结论」。
- 违反此 gate（凭推测填入归属 subagent 的结论）**等同编造 Verdict**，属严重纪律违规——它会向下游（`td-apply` 步骤 6.3、`td-archive` 步骤 2）传递一个未经真实评审的伪造结论，掩盖真问题（真实 subagent 可能判 critical 而被编造的 APPROVED 掩盖）。

**change-scope 对标注的强调程度**：change-scope 不决定能否降级，只影响标注强调——`scope-large` 自评降级时须显著标注「本次 critical 判断基于无隔离自评，置信度低于有隔离版本」；`scope-medium` / `scope-small` 常规标注即可。第 5 节方案 review、第 6 节 change 级收尾 review 的 change-scope 判读落点分别见 `td-propose` 步骤 7 与 `td-apply` 步骤 6.3（与 review 深度同一收口轴）；第 1–4 节 checkpoint review 是任务粒度、不持 change-scope 轴，降级一律常规标注。

**review 只读**：review 过程中只允许产出 review 报告，不得修改被审 artifact 与源码（review 判出 critical 后的修复是作者动作，不是 reviewer 动作）。

### 3. Review 报告

**证据与判级约束**（适用于全部 review 类型）：

- **证据强制指位**：每个非 OK 判定必须给出证据位置（`file:line` 或 artifact 节名）；Issues 的"位置"字段必填。指不出位置的抽象批评不构成有效 issue。
- **证据充分性判级**：critical 候选若指不出具体证据位置，不得标 critical——降为"待验证疑点"，触发 `constraints` 的 `references/human-in-loop.md` 向用户求证。只有"存在证据"计入 critical；"可能存在"不算。
- **Issues 条数上限**：最多 5 条（按严重度排序）——防止 nit 淹没重点，超出的 nit 合并为一句汇总。
- **噪声抑制**：可判定的 actionable suggestion（如"这个 cast 是 no-op，删掉安全"）最多标 **warning**，不得升 critical；纯偏好类命名（`userId` vs `userID`）、格式化、import 顺序、纯风格项一律不列入 Issues——留给 formatter / linter。命名按"是否误导"判级：`getX` 删数据、`isEnabled` 存禁用态、拼写破坏符号一致性 → 按真实严重度处理，不当作 nit。
- **严重度映射（对接环境自带 code review 工具）**：工具返回的 P0/P1/P2/P3 按下表映射到本 skill 的分级——映射由使用态 LLM 完成，工具输出不是分级最终裁定：

  | 工具 priority | 本 skill 分级 | 说明 |
  |---|---|---|
  | P0（构建/服务中断、数据损坏、密钥泄漏、鉴权绕过） | critical | 阻塞 |
  | P1（高概率运行时错误、安全风险、数据一致性问题） | critical | 阻塞 |
  | P2（特定条件触发的 bug、边界错误、错误处理缺失、关键测试缺失） | warning | 可延后 |
  | P3（次要可靠性问题、可选改进） | nit 或 warning | 按具体影响判级 |

```markdown
## Code Review：<task name>

### Spec Compliance
- [ ] 实现符合 tasks.md
- [ ] 实现符合 design.md
- [ ] 实现符合 proposal 系统工程影响评估边界

### Security
- <OK / 问题 / 不适用（low 风险）>

### Code Quality
- 命名：<OK / 问题>
- DRY：<OK / 问题>
- 错误处理：<OK / 问题>
- 测试覆盖：<OK / 问题>

### Code Consistency
- 与既有风格一致性：<OK / 问题>
- 实现模式沿用：<OK / 另起一套>

### Issues

1. **[critical]** <issue>
   - 位置：<file:line>
   - 建议：<fix>

2. **[warning]** <issue>
   ...

### Verdict
APPROVED | APPROVED_WITH_CHANGES | MUST_FIX_CRITICAL | PENDING_RESULT
reviewed-by: subagent | unisolated-self
<可以继续 / 必须先修 critical / 结果未回传·待补>
```

**Verdict 锚点说明**：第一行是机器可读锚点（前四态对应第 2 节分级：无 critical = `APPROVED`；有 warning 且用户接受延后 = `APPROVED_WITH_CHANGES`；有 critical = `MUST_FIX_CRITICAL`；**委派已发起但 subagent 报告未回传到当前上下文 = `PENDING_RESULT`**）。第二行 `reviewed-by` 标注评审的隔离状态（见「Review 上下文隔离」节）。第三行自由文本保留服务人读。下游（`td-apply` 步骤 6.3）优先读锚点行；缺锚点行 → 视为 `MUST_FIX_CRITICAL`（保守），不静默放行。**`PENDING_RESULT` 是 subagent 结果未回传时的唯一合法锚点**——此时**禁止**编造前三态的任何一个（见「防编造 gate」），下游读 `PENDING_RESULT` 应视为「review 未完成、不得进入实施」，等同阻塞直至拿到真实结果或明确转 unisolated-self 自评。

**Verdict 前置验证**：给出“可以继续”的 Verdict 之前，先触发 `verification-before-completion` 跑验证命令拿到证据——Verdict 是完成声明，没有验证证据的“可以继续”不成立。

**报告落盘**：review 报告按以下路径落盘，供下游跨会话读取 Verdict 锚点行——

- **change 级收尾 review**：`openspec/changes/<change-name>/reviews/<YYYYMMDD-HHMMSS>-<review-kind>.md`
- **方案 review / checkpoint review**：写入对应 artifact（方案 review → `proposal.md` 末尾；checkpoint review → `tasks.md` 对应任务的验证证据附注）

落盘文件含第 3 节完整报告（含 Verdict 锚点行 + `reviewed-by`）。下游（`td-apply` 步骤 6.3、`td-archive` 步骤 2）读落盘文件而非会话记忆——跨会话后 Verdict 不丢失。若 change 目录尚未创建（独立 review 请求），落盘到 `openspec/.td-state/reviews/` 下同名文件。

**多份报告对账（同一 change 存在多份 review 报告时）**：同一 change 会有多份报告（方案 review → apply 复核 → 6.3 收尾），**以最新一份为权威**。后序报告推翻前序 Verdict（如前序 APPROVED、后序 MUST_FIX_CRITICAL）时，须在后序报告内显式记录推翻理由（`Ruling:` 形态，见 `constraints` 的 `references/human-in-loop.md`）。两报告结论冲突时，以后序报告的推翻记录为准，不得各取所需。

### 4. Critical 阻塞

如果有 critical issue：

1. **不继续下一个任务**
2. 立即修复 critical issue
3. 修复后重新 review

warning 不阻塞，但要记录在 tasks.md 的"已知问题"里。

### 5. 方案 review（proposal 完成后、apply 前）

review 对象不是代码，是 proposal 的**方案整体**——分系统切分与设计决策之外，还包括需求对齐、预期行为模型质量、设计取舍可逆性、caller impact 完备性。此时改架构成本最低。

**change-scope 分层**（本 review 的强度收口，per-change 判读，与 tier 正交——tier 管项目级 constraint 强度，change-scope 管 change 级 review 深度。**查节映射以本表为准**——与其它位置的 change-scope 查节表述冲突时，以本表为准；判据本身见 `td-propose` 步骤 7）：

| change-scope | 查的清单节 |
|---|---|
| `scope-large` | 高内聚 + 低耦合 + A + B + C + D（全量） |
| `scope-medium` | 高内聚 + 低耦合 + A + B |
| `scope-small` | 一行自检（见 `td-propose` 步骤 7） |

**判据复用**：change-scope 判据里"跨 N 分系统""命中 N 类变更点"直接引用 `td-apply/references/change-point-classes.md`（四类变更点与触发条件的单一事实源）。change-scope 判读不缓存——每个 change 独立判。

**隔离载体**：按第 2 节共享前置，本 review 的优先级从 subagent 起——本 skill 定义的检查清单（高内聚 / 低耦合 / 循环依赖 / 隐式依赖 / 预期行为模型质量等）超出 code review 工具 reviewer 覆盖范围，工具跑不出本 skill 定义的检查语义（跳过第 2 节第一档）。

检查清单见 `references/proposal-review-checklist.md`（按上表 change-scope 决定查哪几节）。分级与阻塞语义如下（与 code review 共用；其他位置的分级表述以本节为准）：

- **critical**：坏的分系统切分 / 循环依赖 / 隐式依赖 / 触发了 caller impact 分析但 proposal 缺「caller impact 分析」节或缺变更点类别标注与高危标记（仅 scope-small 降为 warning，但 scope-small 本就不入完整 review）/ "预期行为模型"缺失或全不满足四判据致 archive 无法对照 / 不可逆设计决策未触发 human-in-loop / proposal 缺 scenario→test 账本（含 specs、specs 未被 `skip_specs` 跳过、且含可执行测试面时；specs 被跳过则无账本是正常的，不因缺账本判 critical）——**阻塞 apply**，先回 propose 改 proposal 再继续
- **warning**：接口偏大 / 职责偏散 / scope creep（需求没要但无假设背书的行为）/ 偏离既有架构未写明理由——记录到 proposal，可延后
- **nit**：命名等——可忽略

方案 review 的 critical 与 code review 的 critical 同样适用"不继续"规则——只是这里"不继续"意味着不进入任务实施。

### 6. change 级收尾 review

`td-apply` 完成判定链的最后阶段：先全绿拿验证证据（6.1 + 6.2），再对整体做 review。触发条件与 change-scope 分层强度由 `td-apply` 步骤 6.3 持有（该步骤读 proposal.md 影响评估节的 `change-scope:` 锚点行取当前档位，见 `td-propose` 步骤 7 的锚点行约定），本节只定义执行语义。

**与 checkpoint review 的分工**：checkpoint review（第 1–4 节）是任务粒度的增量检查；本节是 change 级的整体检查——跨任务接口衔接、模块拼装后的整体 Spec compliance。每个任务各自绿，拼起来仍可能失调（接口对不上、风格两套、边界互相踩）。

**review 对象**：本 change 的全部新增 / 修改代码（不是单个任务的 diff）。

**执行方式（工具优先，LLM 兜底）**：

1. 当前 agent 环境自带 code review 工具 → 优先调用，把上方 review 对象与深度档位作为范围输入。**Impact plan 预处理**：若工具支持从 diff 生成结构化探索计划（如按 changed files + 高风险符号 + 生命周期/契约节点渲染 review plan），先取该计划作为 reviewer 的探索入口，把无依赖的 `read_file` / `grep` / `ast_grep` 调用并发发出；否则直接从 diff 起。**可选透传参数**：若工具支持按语言/文件模式注入领域规则目录（`rules_dir` 类）与轮次/时长上限（`max_rounds` / `max_duration` 类），把 tier 分层的强度上限作为范围输入传入——这些是工具原生能力，本 skill 不内置规则内容。
2. 工具 review 失败（不可用 / 报错 / 超时）或环境无 review 工具 → LLM 人工 review：按第 1 节维度、第 2 节分级、第 3 节报告格式执行（报告标题用 change 名）。**逐 finding 复验**：报告中的每个 finding 在进报告前须对照代码逐条实证——重新打开对应文件与行，确认问题**真实存在于被改代码本身**（不是既有旧代码、不是无关兄弟路径），且**触发条件可由 diff 与周边代码推出**（不必已发生，但须能说出「在什么条件下发生什么失败」）；指不出对应行区间或说不出触发条件的候选 → 剔除，不进报告。不得凭实施记忆直接写入——实施者自审场景下记忆性误报率最高，复验是兜底路径的独立性补偿

**深度档位**：以 `td-apply` 步骤 6.3 持有的 change-scope 为准（change-scope 判据与 proposal review 同源，判据见 `td-propose` 步骤 7；scope-medium / scope-large 按全部任务 `风险` 最高档（tasks 全无 `风险` 字段时按第 1 节 medium 处理）；scope-small 保底抽查）。

**critical 阻塞**：沿用第 4 节——修复后重跑 `verification-before-completion`（修复使既有验证证据失效，见其「之前测过」条），重跑通过且无 critical，change 才算 done。

## 常见合理化

| 合理化（agent 对自己说的话） | 现实 |
|---|---|
| "我自己写的我清楚，不用派 subagent" | 作者上下文自评=既当运动员又当裁判，隔离就是为了打破这个（见「Review 上下文隔离」节）——必须尝试 subagent |
| "change-scope 是 scope-small，保底抽查，我自评一遍就行" | scope 降的是**查的维度数**，不降**隔离要求**——两者正交。`scope-small` 保底指的是"只查 Spec compliance + 安全红线"，不是"由谁来查"；自评仍只可能是降级形态，须标 `reviewed-by: unisolated-self`，或走 subagent 隔离。拿 scope 小当自评默认路径 = 把隔离要求静默豁免（`td-apply` 步骤 6.3 明写此正交关系） |
| "subagent 派出去了，先按 APPROVED 往下走" | 「已派出」≠「已回传」——没逐字看到报告就不准写 `reviewed-by: subagent`，写 `PENDING_RESULT` 等回传（防编造 gate） |
| "这个 critical 太吹毛求疵了，降成 warning" | 判级由证据位置和触发条件决定，不由"我觉得严不严重"决定——指得出 `file:line` 且说得出触发条件就是 critical |
| "warning 不阻塞，先记着继续" | warning 确实不阻塞，但 critical 不行——先分清这条到底是 warning 还是 critical，别拿 warning 规则豁免 critical |
| "记进 tasks.md「已知问题」节了，不阻塞" | "记录下来"≠"已处置"——记已知问题只对真 warning 有效；拿它豁免 critical / Important 等于 park 掉阻塞问题继续走。Important 修完或经裁决 park 才能往下（见第 4 节分级阻塞） |
| "这是 spec §X 明确指示的行为，改它违背 spec + YAGNI 排除——不改" | 拿 spec / YAGNI 当权威把 review finding 合法化掉，是 park 的隐蔽形态。spec 确实这么写 → 走「设计回写」改 artifact 再评；spec 没写 → 这条就是该修的 finding。两条路都通，唯独"引用权威然后不改"不通 |
| "review 太慢了，跳过直接 apply" | review 是完成判定链的一环，跳过=未完成——apply 前/收尾前的 review 不可省 |
| "工具 review 报了一堆，都是 nit" | 按严重度映射逐条判，别一锅端——P0/P1 是 critical，混在 nit 里也要捞出来 |
| "架构看起来合理，不用查清单" | 方案 review 查的是高内聚/低耦合/循环依赖/隐式依赖，"看起来"不是判据——过 `references/proposal-review-checklist.md` |

## 与其他 skill 的关系

- 与 `constraints` 的 `references/human-in-loop.md` 配合：critical issue 是 agent 自己能修就修，修不了触发 human-in-loop
