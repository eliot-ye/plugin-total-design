---
name: td-apply
description: 实施任务，按 artifact 走。触发场景：用户说"apply"、"实施"、"按 change 干"、"执行 tasks"、"开始执行"、"go"
user-invocable: true
argument-hint: <change-name>
---

# td-apply

按 change 的 tasks.md 实施。这是从"契约"走向"代码"的桥。

## 依赖技能

- `system-engineering`
- `field-assessment`

## 服务的主基调原则

**系统工程主基调第 1 条：系统工程。** 本 skill 的具体动作是：步骤 6.2 对照 proposal 影响评估跑跨分系统边界验证，在系统全局立场上推进实施，而非按任务清单打勾。

**系统工程主基调第 2 条：总体设计部。** 本 skill 的具体动作是：apply 过程中遇到的关键决策，agent 不自己拍板，触发 `constraints` 的 `references/human-in-loop.md` 让用户（总体设计部）拍。

## 输入 - change 名。空则推导或问用户"想 apply 哪个 change"

`$ARGUMENTS`

## 步骤

### 1. 激活主基调与配置层

按下述三步序列激活主基调与配置层——只注入强度，不做触发判断：

1. **`system-engineering`** — 主基调四条进入上下文。
2. **profile × tier 识别** — 调 `field-assessment`，判读 `$_TD_PROFILE` / `$_TD_TIER`，读入表 1 + 表 2 + 表 3。会话内缓存。apply 期间**不主动触发 project-scope system-audit**，但按表 3 的 current-change scope 频率触发 current-change audit（见步骤 6.4）。
3. **其余 constraint** — 只把强度值读入上下文，不在本步判断——后续步骤据此判断 constraint 触发与 tasks 合规。

### 2. 前置检查

对照步骤 1 注入的强度与当前 change 状态，判断是否触发。**双闸门声明**：下列与 `td-propose` 步骤 6.c 重叠的检查（总体设计文档、caller impact 分析节）在两处分别校验，避免漏检——propose 漏执行时由本步兜底：

- **change 完整性**：artifact 是否齐全？proposal 是否有"系统工程影响评估"节？没有 → 不算 apply-ready，停下来问用户。"预期行为模型"字段缺失时**不阻塞**，降级提示："proposal 缺'预期行为模型'字段（旧 change 兼容），apply 时以步骤 6.2 实际行为验证为准；新 change 应回 `/td-propose` 步骤 6.c 补填。"
- **tier-large 总体设计文档必填**：若 `$_TD_TIER == tier-large`，检查 proposal 是否附了"总体设计文档"（见 `field-assessment` 的 `references/tier-large.md`「总体设计文档必填」节）。没这份文档 → **阻塞 apply**，提示用户回 `/td-propose` 补文档。
- **caller impact 分析节必填**（按 change-scope，不按 tier）：若 change 命中 caller impact 触发条件（条件与四类变更点定义见 `references/change-point-classes.md`，命中即 change-scope 为 medium/large），检查 proposal 是否附了「caller impact 分析」节（变更点类别标注 + 高危标记，见 `td-propose` 步骤 6.c）。**不加 tier 前置**——tier-small 项目里的大 change 照样要填，否则 propose 阶段的方案 review（scope-large 的 D 节「caller impact 完备性」）查的是一个本可不填的节。缺项 → **不算 apply-ready**，提示用户回 `/td-propose` 步骤 6.c 补节。后续步骤 4 实测子节不再重复此检查。
- **`constraints` 的 `references/wip-limit.md`（硬阻塞 + override，补拦）**：当前活跃 change 数已达上限？（apply 一个已达上限意味着 propose 阶段的 WIP 硬阻塞被 override 穿透，或 propose 阶段漏拦）。已达 → **阻塞本步骤，不执行步骤 3**，执行 `constraints` 的 `references/wip-limit.md` 的「硬约束 + override 机制」节（权威在该文件；override 通过后继续步骤 3）。
- **`constraints` 的 `references/critical-buffer.md`**：tasks.md 是否已标注关键链 + project buffer（比例按表 1 当前 tier 行；表 1 见 `field-assessment/references/strength-matrix.md`）？没有 → 触发 `writing-plans` 补上（关键链标注应在 propose 阶段完成，这里只补漏）。
- **scenario→test 覆盖账本必填 + 三向闭合完整性**：若 change 的 `applyRequires` 含 `specs` artifact **且 specs 未被 `skip_specs` 跳过**（`td-propose` 步骤 6.a 纯重构逃生阀；跳过时 `.openspec.yaml` 顶层有 `skip_specs: true`，无 spec delta 也无账本可查），检查 proposal 是否附了 scenario→test 覆盖账本（见 `td-propose/references/scenario-test-map-template.md`），且账本 **scenario ↔ task ↔ test 三向闭合**——逐项核对：① 无 unmapped scenario（每个 spec scenario 至少一行）；② 账本 `实现 task` 列引用的 task 编号在 tasks.md 里存在，且 tasks.md 里声明 `覆盖 scenario` 的 task 反向能在账本找到（双向无孤儿，判据见账本模板「三向闭合」节）。缺账本、有 unmapped scenario 未标 `N/A`、或任一侧孤儿 → **不算 apply-ready**，提示用户回 `/td-propose` 步骤 6.c 补账本。specs 被跳过 → 本项整体跳过，不索要账本。tier-small 仅在 `applyRequires` 含 `specs`、未被跳过、且含可执行测试面时检查（task 侧孤儿在 tier-small 降级为提醒，不阻塞）。
- 其余 constraint（`constraints` 的 `references/brooks-law.md` / `references/delay-decision.md` / `references/human-in-loop.md`）在实施过程中按需触发，不在本步预判。

### 3. 读 change 的 artifact

按依赖顺序读：

1. `proposal.md`（what & why）
2. `design.md`（how）
3. `specs/` 下的 spec 文件
4. `tasks.md`（实施步骤）

### 4. 方案 review 复核 + caller impact 实测 + 触发行为层

**进入任务实施前，复核方案 review 结论**：`td-propose` 步骤 7 已完成方案 review 且无 critical 才放行 apply——本步骤只复核：proposal / design 在 propose 之后是否被改过？**未改动 → 沿用步骤 7 结论，继续执行下方「Caller Impact 实测」子节**；**有改动 → 重判 change-scope（判据见 `td-propose/references/change-scope-criteria.md`）并重新触发该 skill 的方案 review**（对照 proposal 的"系统工程影响评估"节与 design.md，按 change-scope 查 `requesting-review/references/proposal-review-checklist.md` 对应节——分系统切分 / 设计决策 / 需求对齐 / 预期行为模型质量 / 设计取舍可逆性 / caller impact 完备性）。**架构级 critical 未修复 → 阻塞 apply**，提示用户回 `/td-propose` 步骤 6 改 proposal 再重新 review。

#### Caller Impact 实测（任务实施前的闸门）

触发条件、四类变更点定义与边界裁定见 `references/change-point-classes.md`（单一事实源）；实测动作、scope 升级回路（C1，实测发现超 scope 时的五步：重判 scope / 更新锚点行 / `Ruling:` 记账 / 重触发对应档位方案 review / 失效验证重跑）与 tier 分层见 `references/caller-impact-execution.md`。是否主动实测由 tier 分层判定（tier-large 无条件实测；tier-medium 满足信号才实测；tier-small 默认跳过——不给小改动加流程开销）；实测发现 proposal 未标注的 caller → 不得静默跳过，按升级回路或步骤 5 的 apply 全局必停通道处置。

方案 review 与 caller impact 实测均通过后，按 `tasks.md` 的任务序列实施。

#### 任务执行

**粒度不够细时先细化**：tasks.md 粒度不够 → 触发 `writing-plans` 细化任务序列。

**基本执行循环**（td-apply 自持，逐任务循环直至全部完成）：

1. 读任务的"验证"字段与"风险"字段，并回读任务的"覆盖 scenario"字段（字段定义见 `writing-plans/references/task-template.md`「必填字段模板」节）——本任务承接的 spec scenario 是实现时的契约锚，实现须让这些 scenario 的预期行为成立，而不只是让任务自己的验证命令转绿
2. 触发 `test-driven-development`：先写失败测试，再写实现；**实现默认对齐既有代码风格与既有实现模式**（命名 / 模块组织 / 错误处理）——主基调第 1 条"局部动作从整体性能反推"，偏离需有 proposal 的遵循声明支撑。**`yagni-ladder` 信号触发（不是每次写代码都过）**：仅当命中「准备装新依赖 / 新建 helper·组件·抽象 / 写出超出任务验证字段所需能力的代码 / 用户说别过度设计」任一信号时，才过 `constraints` 的 `references/yagni-ladder.md` 的「六级决策阶梯」节——从第 1 级往下找第一个"完全能用"的，命中即停；触碰其 never-cut 清单的能力按 full 强度做不走降级，走了阶梯之外的重路留 `shortcut:` 标注（该文件有定义）。无信号的小改动不查阶梯，默认对齐既有模式即可。实施中故意砍角（降级实现 / 留已知上限的简化）→ 按 `constraints` 的 `references/delay-decision.md` 的「`td-cut:` 砍角标注」节在该代码处留一行 `td-cut:` 标注（砍了什么角、已知上限、升级路径），只标有真实 ceiling 的故意砍角
3. 触发 `verification-before-completion`：跑验证命令，拿到验证证据
   - **测试失败/挂起且原因不明** → 不直接修、不上报，先触发 `systematic-debugging`（复现→隔离→定位根因）。隔离定位完成前不得修、不得报；根因定位后按 Guardrails 的「任务内缺陷直修」判据决定直修或上报。
4. 更新 tasks.md：`- [ ]` → `- [x]`，附验证证据

**复杂场景按需委托 `executing-plans`**：以下任一条件命中时，在基本执行循环的对应位置触发 `executing-plans` 的 checkpoint / 失败处理能力——td-apply 仍是执行主体，`executing-plans` 提供管理层能力（checkpoint 调度 + 失败处理回路），不接管基本执行循环：

- **关键链 checkpoint**：完成一个关键链任务时 → 触发 `executing-plans` 的 checkpoint。**默认静默过门**（内务 review/audit/记账静默完成），只在命中真必停（`human-in-loop` 必停基线 / 四类值得问 / checkpoint review 判出 critical）时才打断用户——执行语义见 `executing-plans` 的「工作方式」节 1.1 / 1.2 / 1.3
- **任务执行失败**：触发 `executing-plans` 的失败处理
- **current-change audit**（tier-medium）：每个关键链任务完成时随 checkpoint 触发，见步骤 6.4

条件不命中时全程走 td-apply 自持的基本执行循环，不加载 `executing-plans`。

#### 验证边界登记（长任务，防静默削减验证范围）

跨多任务 / 上下文压力大（接近 compaction）的实施中，**不得用上下文压力或工作量当理由静默缩小验证计划**。若实施中发现原定的验证范围（全量测试矩阵 / 某类边界验证 / scenario 覆盖）跑不完，这是**范围变更**，必须显式登记并上报，不允许直接降级成"最小可行子集"了事：

1. **登记**：在 tasks.md 对应任务下留一行 `Ruling: 削减验证 <砍了什么> — <为什么（上下文/工作量/阻塞）> — <漏检风险 + 补跑条件>`（复用 `constraints` 的 `references/human-in-loop.md` 的 `Ruling:` 记账形态）。
2. **上报裁决**：削减的是原 proposal / tasks 承诺的验证范围 → 走步骤 5 的 apply 全局必停通道问用户（补跑到后续 / 接受风险 / 缩 change scope），**不得自行拍板砍掉就不提**。
3. **登记已验证 / 未验证边界**：checkpoint 与收尾时，明确区分"哪些验证跑过且绿 / 哪些还没跑 / 哪些被削减"——这条边界是 `verification-before-completion` 判"能否宣布完成"的依据，不得含糊。

短任务（tier-small、单任务、无上下文压力）不要求此登记。执行语义与 `executing-plans` 的 checkpoint 调度衔接（checkpoint 时核对验证边界）。

### 5. 触发 apply 全局粒度的工程管理约束

本步骤触发 **apply 全局粒度**的工程管理约束：

- `constraints` 的 `references/brooks-law.md`：用户在 apply 期间想扩大并行 / 多 subagent 加速时
- `constraints` 的 `references/delay-decision.md`：apply 期间遇到顶层架构层次的可逆决策时（与任务粒度的"实现细节可逆决策"不重叠）
- `constraints` 的 `references/human-in-loop.md`：apply 期间遇到"超出当前 change scope 的影响"等 apply 全局必停场景时（任务粒度的 checkpoint 必停由 executing-plans 负责）。步骤 6.2 边界验证失败时的"root cause 在 plan 之外 → 停下来问用户"也走本类 apply 全局必停通道。

#### 设计回写（实施中发现 artifact 有错）

实施途中发现 design / spec / proposal 与代码现实冲突（前提假设不成立、设计方案行不通、spec 漏了场景）——这属于 apply 全局必停场景，不允许 agent 自行绕过 artifact 继续写。执行序列：

1. **停下实施**，触发 `constraints` 的 `references/human-in-loop.md` 让用户拍板：(a) 回写 artifact（改完继续实施），还是 (b) 改代码迁就 artifact（仅限冲突确实属于实现细节时）。
2. 用户选回写 → 在本 change 内直接更新对应 artifact（design / spec delta；proposal 的"系统工程影响评估"节失实的一并修正），并在 tasks.md 记录"回写了 X，原因：<…>"。
3. **证据失效重跑**：回写使受影响任务的既有验证证据作废——按 `verification-before-completion` 的「之前测过」条重跑受影响任务的验证；回写波及分系统边界时，重跑步骤 6.2 对应边界的验证。重跑全绿后才继续实施。
4. 继续实施。

### 6. 完成判定

所有任务 `[x]` 后，做**两层最终验证**，两层都通过才算 done。6.1–6.5 五个闸门的**判据正文、tier/change-scope 分层强度、终局 checklist 全部见 `references/completion-gates.md`（单一事实源）**；本步骤只持顺序与"缺一不算 done"的判定结论。

#### 6.1 change-level 验证

触发 `verification-before-completion` 做 change-level 最终验证。change 含 scenario→test 覆盖账本时审计账本全绿——三层判据（存在性 / 断言强度三判据 / 三向闭合，任一 blocking defect 不通过）见 `references/completion-gates.md` 6.1。

#### 6.2 系统级验证（跨分系统边界，硬步骤）

对照 proposal 影响评估的受影响分系统逐条跑跨分系统边界验证。执行语义由 `verification-before-completion` 第 6 节承载，tier 分层与层次观归位见 `references/completion-gates.md` 6.2。

#### 6.3 change 级收尾 code review（硬步骤）

两层验证（6.1 + 6.2）全绿后对本 change 全部新增/修改代码做收尾 review。**执行语义（工具优先 + Impact plan 预处理 + LLM 兜底的逐 finding 复验、与 checkpoint review 分工、深度档位、critical 阻塞）见 `requesting-review/references/review-execution.md` 第四节（单一事实源）**；change-scope 分层（读 proposal 的 `change-scope:` 锚点行）与"只降维度数不降隔离要求"约束见 `references/completion-gates.md` 6.3。critical 未清 → change 不算 done。

#### 6.4 current-change audit（按表 3 频率）

6.1–6.3 通过后按 `field-assessment/references/audit-frequency.md` 表 3 的 current-change 频率决定是否触发 `td-system-audit current-change`。tier 分层见 `references/completion-gates.md` 6.4。

#### 6.5 完成 checklist（终局闸门）

声明 done 前逐条打勾并贴证据，缺一项即未完成。完整 checklist（含 6.3 报告的两行机械可检锚点、禁止替代与如实报告纪律）见 `references/completion-gates.md` 6.5。

### 7. 输出总结（必填）

完成判定全部通过后，向用户输出以下摘要：

- Change 名 + 位置
- 完成的任务数 + 总任务数
- change 级收尾 review 结果：scope-small 自检通过 / scope-medium·scope-large 通过 / 有 warning（已记录） / 未做 review（无 review 时必须写明）
- 若有 critical issue 未清，change 不算 done（由步骤 6.3 判定）。
- 完成后可运行 `/td-archive` 进行归档。

## Guardrails

- 不跳过任务，按 tasks.md 顺序；tasks.md 显式标注并行的任务除外
- 每个任务必须有验证证据，"我觉得改对了"不算
- 遇到 proposal 与实际代码冲突时，停下来问用户：是改 proposal 还是改代码？（执行序列见步骤 5 的「设计回写」）
- **任务内缺陷直修**：根因在任务内（含测试基建缺陷、agent 自写的测试代码、任务验证字段定义的动作）→ **直接修，不问用户**；只有根因在 plan 之外（proposal/design 预期模型之外）才走 `constraints` 的 `references/human-in-loop.md` 必停通道。
- **6.1–6.4 完成亦须证据**：guardrail"每个任务必须有验证证据"只约束任务粒度——6.3 收尾 review / 6.4 audit 的完成同样要证据（review 报告文件 / audit 结论），**不能说"已做"就完事**。
- **报告与执行一致**：声明完成 = 报告与实际执行一致；未做 X 就写"未做 X"，不得用"已在过程中覆盖 / 逐步执行"之类措辞偷换。
