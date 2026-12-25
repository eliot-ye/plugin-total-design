# Review 报告格式与执行语义

> `requesting-review` 的报告格式（第 3 节）与 change 级收尾 review 执行语义（第 6 节）的判据文件——证据与判级约束、报告模板、Verdict 锚点、报告落盘、change 级收尾 review 执行方式，以本文件为准。

## 一、证据与判级约束（适用全部 review 类型）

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

## 二、报告模板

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

**Verdict 锚点说明**：第一行是机器可读锚点（前四态对应 Issue 分级：无 critical = `APPROVED`；有 warning 且用户接受延后 = `APPROVED_WITH_CHANGES`；有 critical = `MUST_FIX_CRITICAL`；**委派已发起但 subagent 报告未回传到当前上下文 = `PENDING_RESULT`**）。第二行 `reviewed-by` 标注评审的隔离状态（见 `requesting-review` 的「Review 上下文隔离」节）。第三行自由文本保留服务人读。**读 Verdict 优先读锚点行；缺锚点行 → 视为 `MUST_FIX_CRITICAL`（保守），不静默放行**。**`PENDING_RESULT` 是 subagent 结果未回传时的唯一合法锚点**——此时**禁止**编造前三态的任何一个（见 `review-isolation.md`「防编造 gate」节），读到 `PENDING_RESULT` 应视为「review 未完成、不得进入实施」，等同阻塞直至拿到真实结果或明确转 unisolated-self 自评。

**Verdict 前置验证**：给出"可以继续"的 Verdict 之前，先触发 `verification-before-completion` 跑验证命令拿到证据——Verdict 是完成声明，没有验证证据的"可以继续"不成立。

## 三、报告落盘

review 报告按以下路径落盘，供下游跨会话读取 Verdict 锚点行——

- **change 级收尾 review**：`openspec/changes/<change-name>/reviews/<YYYYMMDD-HHMMSS>-<review-kind>.md`
- **方案 review / checkpoint review**：写入对应 artifact（方案 review → `proposal.md` 末尾；checkpoint review → `tasks.md` 对应任务的验证证据附注）

落盘文件含完整报告（含 Verdict 锚点行 + `reviewed-by`）。**读 Verdict 要读落盘文件而非会话记忆**——跨会话后 Verdict 不丢失。若 change 目录尚未创建（独立 review 请求），落盘到 `openspec/.td-state/reviews/` 下同名文件。

**多份报告对账（同一 change 存在多份 review 报告时）**：同一 change 会有多份报告（方案 review → apply 复核 → 6.3 收尾），**以最新一份为权威**。后序报告推翻前序 Verdict（如前序 APPROVED、后序 MUST_FIX_CRITICAL）时，须在后序报告内显式记录推翻理由（`Ruling:` 形态，见 `constraints` 的 `references/human-in-loop.md`）。两报告结论冲突时，以后序报告的推翻记录为准，不得各取所需。

## 四、change 级收尾 review 执行语义

`td-apply` 完成判定链的最后阶段：先全绿拿验证证据（6.1 + 6.2），再对整体做 review。触发条件与 change-scope 分层强度由 `td-apply` 步骤 6.3 持有，本节只定义执行语义。

**与 checkpoint review 的分工**：checkpoint review（任务粒度）是增量检查；本节是 change 级的整体检查——跨任务接口衔接、模块拼装后的整体 Spec compliance。每个任务各自绿，拼起来仍可能失调（接口对不上、风格两套、边界互相踩）。

**review 对象**：本 change 的全部新增 / 修改代码（不是单个任务的 diff）。

**执行方式（工具优先，LLM 兜底）**：

1. 当前 agent 环境自带 code review 工具 → 优先调用，把 review 对象与深度档位作为范围输入。**Impact plan 预处理**：若工具支持从 diff 生成结构化探索计划（如按 changed files + 高风险符号 + 生命周期/契约节点渲染 review plan），先取该计划作为 reviewer 的探索入口，把无依赖的 `read_file` / `grep` / `ast_grep` 调用并发发出；否则直接从 diff 起。**可选透传参数**：若工具支持按语言/文件模式注入领域规则目录（`rules_dir` 类）与轮次/时长上限（`max_rounds` / `max_duration` 类），把 tier 分层的强度上限作为范围输入传入——这些是工具原生能力，本 skill 不内置规则内容。
2. 工具 review 失败（不可用 / 报错 / 超时）或环境无 review 工具 → LLM 人工 review：按 `requesting-review` 第 1 节维度、Issue 分级、本文件第二节报告格式执行（报告标题用 change 名）。**逐 finding 复验**：报告中的每个 finding 在进报告前须对照代码逐条实证——重新打开对应文件与行，确认问题**真实存在于被改代码本身**（不是既有旧代码、不是无关兄弟路径），且**触发条件可由 diff 与周边代码推出**（不必已发生，但须能说出「在什么条件下发生什么失败」）；指不出对应行区间或说不出触发条件的候选 → 剔除，不进报告。不得凭实施记忆直接写入——实施者自审场景下记忆性误报率最高，复验是兜底路径的独立性补偿

**深度档位**：以 `td-apply` 步骤 6.3 持有的 change-scope 为准（change-scope 判据与 proposal review 同源，判据见 `td-propose` 步骤 7 的 `references/change-scope-criteria.md`；scope-medium / scope-large 按全部任务 `风险` 最高档（tasks 全无 `风险` 字段时按 `requesting-review` 第 1 节的 medium 处理）；scope-small 保底抽查）。

**critical 阻塞**：沿用 `requesting-review` 第 4 节——修复后重跑 `verification-before-completion`（修复使既有验证证据失效，见其「之前测过」条），重跑通过且无 critical，change 才算 done。