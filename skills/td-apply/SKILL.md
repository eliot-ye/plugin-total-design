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

**进入任务实施前，复核方案 review 结论**：`td-propose` 步骤 7 已完成方案 review 且无 critical 才放行 apply——本步骤只复核：proposal / design 在 propose 之后是否被改过？**未改动 → 沿用步骤 7 结论，继续执行下方「Caller Impact 实测」子节**；**有改动 → 重判 change-scope（判据见 `td-propose` 步骤 7）并重新触发该 skill 的方案 review**（对照 proposal 的"系统工程影响评估"节与 design.md，按 change-scope 查 `references/proposal-review-checklist.md` 对应节——分系统切分 / 设计决策 / 需求对齐 / 预期行为模型质量 / 设计取舍可逆性 / caller impact 完备性）。**架构级 critical 未修复 → 阻塞 apply**，提示用户回 `/td-propose` 步骤 6 改 proposal 再重新 review。

#### Caller Impact 实测（任务实施前的闸门）

**触发**：触发条件、四类变更点定义、边界裁定与已知盲区见 `references/change-point-classes.md`（单一事实源）；触发条件未命中 → 跳过本子节（不给小改动加流程开销）。

**执行（实测为主——caller 清单由引用搜索实测产出，不由人工预判清单充当）**：

1. 对 proposal 标注的每个变更点，用符号引用搜索 / 调用方追踪 / 文本 grep 类工具实测 caller，产出 caller 清单（file:line + 调用形式）。
2. 逐 caller 确认兼容（签名匹配 / 返回值未被消费 / 装配点已接 / 语义不变），记录确认结论。
3. 实测发现 proposal 未标注的 caller，或与已知 caller 的预判结论冲突 → 补做兼容确认，或经步骤 5 的 apply 全局必停通道上报「超出当前 change scope」——不得静默跳过。

#### scope 升级回路（实测发现超 scope 时，C1）

实测发现 proposal 未标注的 caller 且命中 `references/change-point-classes.md` 的更高档触发条件（触碰 ①③ 类高危变更点 / 跨分系统数超出原判 / 含"偏离既有架构"）→ **不得静默沿用原 scope 档位**，按以下四步执行：

1. **重判 change-scope**：判据见 `td-propose` 步骤 7（单一事实源），按当前实测到的真实影响面重新判读。
2. **升级则更新锚点行**：proposal.md 影响评估节的 `change-scope:` 锚点行改写为新档位（锚点行是判据的投影，投影更新 ≠ 引入第二判据源）。
3. **留 `Ruling:` 记账**：为什么升级、命中哪条更高档触发条件、升级前后档位变化——记在 tasks.md 对应任务验证证据附注（`Ruling:` 形态见 `constraints` 的 `references/human-in-loop.md`）。
4. **重触发对应新 scope 档位的方案 review**：调 `requesting-review` 的方案 review（§5），按新 scope 查 `references/proposal-review-checklist.md` 对应节（scope-large 查 A–D 全量，scope-medium 查内聚/耦合/A/B）；**升级触发 review 判出 critical → 阻塞实施**，按 `requesting-review` 的 Verdict 分级语义处理。
5. **触发既有验证证据重跑**：scope 升级扩了影响面，升级前的既有验证（change-level / 跨分系统边界）按 `verification-before-completion` 的「之前测过」条视为失效，重跑受影响边界的验证，全绿才继续实施。

**tier 分层**（本层是实测层，预判标注见 `td-propose` 步骤 6.c 的 caller impact 分析节）：tier-large = 硬闸门（无条件实测；caller 清单 + 逐 caller 结论未产出，不进入任务实施）；tier-medium = 信号触发（满足任一信号则强制实测：变更点命中四类变更点任一类 / proposal 对某已知 caller 标注"需适配" / 方案 review 对 caller 影响提出疑问；纯内部实现细节且无信号 → 可跳过并在 tasks.md 记录理由）；tier-small = 提醒（默认跳过）。caller 清单与结论记录到 tasks.md（对应任务的验证证据或单独附注）。**注意**：tier-small 项目里若实测真发现了超 scope 的未标注 caller，仍走本节升级回路——**tier 门控制"要不要主动实测"，不控制"实测发现问题时怎么办"**（后者是 change-scope 轴，与 tier 正交）。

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

所有任务 `[x]` 后，做**两层最终验证**，两层都通过才算 done：

#### 6.1 change-level 验证

触发 `verification-before-completion` 做 change-level 最终验证（全量测试 / lint / build / type check）。

若 change 含 scenario→test 覆盖账本，审计账本全绿——**三层判据，全部通过才算账本绿**：

1. **存在性**：所有非 `N/A` 行状态为 🟢，`N/A` 行须有等价机械校验项且校验通过。有未映射 scenario 或未标 `N/A` 的 unmapped scenario → **blocking defect**。
2. **断言强度三判据**：逐个非 `N/A` 行复验其映射测试的断言是否承接该 scenario 承诺的预期行为（判据见 `td-propose/references/scenario-test-map-template.md`「断言强度三判据」节——断言覆盖场景承诺 / 可证伪 / 落点为行为非文本）。测试通过但断言只承接了弱保证（scenario 承诺"输出去重后的 1 条"，断言只测"调用成功"）→ 该行不得算 🟢，判为 **blocking defect**——这是 spec 与代码对不上的最隐蔽入口，账本全 🟢 不等于 spec 被满足。
3. **三向闭合**：账本 `实现 task` 列引用的 task 在 tasks.md 里存在且已 `[x]`；tasks.md 里声明 `覆盖 scenario` 的 task 反向能在账本找到（双向无孤儿，判据见账本模板「三向闭合」节）。任一侧孤儿 → **blocking defect**。

三层任一不过 → 本步骤不通过，修复后重跑 change-level 验证。tier-small 的 task 侧孤儿降级为提醒（记录到 tasks.md，不阻塞），scenario 侧与断言强度三判据仍强制。

#### 6.2 系统级验证（跨分系统边界，硬步骤）

change-level 验证通过后，对照 `proposal.md` 的"系统工程影响评估"节列出的**受影响分系统**，逐条跑**跨分系统边界验证**——验证各分系统整合后的整体行为符合契约，而不只是每个任务局部绿。

"总体性能不等于各部分性能之和"（主基调第 1 条）——所有任务测试全绿不等于分系统整合正确。**执行语义由 `verification-before-completion` 第 6 节承载**（接口/契约测试、数据流传递、边界 mock 的具体做法在那里），本步骤只定义触发条件与 tier 分层强度（按步骤 1 注入的当前 tier）：

- `tier-small`：对受影响分系统边界跑冒烟级集成验证
- `tier-medium`：跑受影响边界的集成/契约测试
- `tier-large`：强制完整集成测试 + 契约测试，逐条对照"影响哪些分系统"清单

边界验证发现跨分系统问题 → 触发 `systematic-debugging` 找根因；若 root cause 在 plan 之外（proposal 的影响评估漏了分系统）→ 停下来问用户：是补 proposal 的评估还是改代码？

**层次观归位**：当 `field-assessment` 识别流程允许子系统独立定 tier 时，本步骤的跨分系统边界验证应**按子系统层次分别验证**——每个子系统按自己的 tier 强度验证，跨子系统的依赖链按"最高 tier 子系统"的强度处理（保守原则）。子系统独立定 tier 的执行规则见 `field-assessment` 的 `references/subsystem-tiering.md`。

#### 6.3 change 级收尾 code review（硬步骤）

两层验证（6.1 + 6.2）全部通过后，对本 change 的全部新增 / 修改代码做一次 change 级收尾 review——review 是完成判定链的最后阶段：先全绿拿验证证据，再对整体做 review。**执行语义由 `requesting-review` 的「change 级收尾 review」节承载**（review 对象、工具优先 / LLM 兜底的执行方式、与 checkpoint review 的分工在那里），本步骤只定义触发条件与 change-scope 分层强度（与 proposal review 的 change-scope 口径对齐，不按 tier——tier-small 项目里的大 change 收尾不能只保底抽查）。**change-scope 档位读 proposal.md 影响评估节的 `change-scope:` 锚点行**（不是会话记忆——跨 compaction 后锚点行是唯一可靠读点；该锚点行在 `td-apply` 步骤 4 实测可能已被 scope 升级回路更新，读当前值）：

- `scope-small`：保底抽查——只查 Spec compliance + 安全红线。小 change 可能全程轮不到 checkpoint review，收尾是它唯一的 review 机会，不整体跳过
- `scope-medium` / `scope-large`：review 深度按 tasks.md 全部任务 `风险` 字段的最高档取

**change-scope 只降「查的维度数」，不降「隔离要求」——两者正交**：无论 scope，本收尾 review 的**执行方式（含隔离载体）一律由 `requesting-review` 的「Review 上下文隔离」节承载，任何 change-scope 都不豁免隔离**——`scope-small` 保底抽查降的是"查哪几个维度"，不是"由谁来查"。这意味着：**作者自评只可能是「降级」这一种形态**（`requesting-review` 第 2 节第 3 档），必须标注 `reviewed-by: unisolated-self`；走 subagent 隔离则必须**逐字收到报告原文**后才可写 `reviewed-by: subagent`（该节「防编造 gate」——「已派出」≠「已回传」）。不得以「`scope-small` 保底抽查」为由把自评当默认路径、也不得因 scope 小而省掉隔离标注。

**Spec compliance 的 review 对象包含 spec delta 本身**：本 change 的 `specs/` 下每个 scenario 是独立 review 对象——不只对照 tasks.md / design.md / proposal 影响评估（三条见 `requesting-review` 第 1 节「Spec compliance」节），还要逐个核对 spec scenario 的预期行为是否被实现代码承接。change 含 scenario→test 覆盖账本时，以账本为核对入口（账本已把 scenario ↔ task ↔ test 三向闭合，见 6.1）；账本未覆盖的 spec scenario 在 review 里同样要捞——review 是账本机械校验之外的冗余兜底，两者口径一致、不互相替代。

review 判出 critical issue → **change 不算 done**，修复后重跑 6.1 change-level 验证（修复使既有验证证据失效，见 `verification-before-completion` 的「之前测过」条）；无 critical → 进入 6.4。

#### 6.4 current-change audit（按表 3 频率）

6.1–6.3 都通过后，对照表 3 的 **current-change scope** 频率决定是否触发 `td-system-audit current-change`（表 3 见 `field-assessment/references/audit-frequency.md`）：

- `tier-small`：不要求
- `tier-medium`：current-change audit 由 `executing-plans` 步骤 1 承载（每个关键链任务完成时随 checkpoint 触发），不在本步骤重复触发——本步骤只保留 tier 分层说明，执行粒度归 `executing-plans`
- `tier-large`：每完成 1 个 change 触发——本步骤即触发点

触发即调用 `/td-system-audit current-change`，把本次 change 的"实际 vs 预期"对照主基调过一遍。

#### 6.5 完成 checklist（终局闸门）

声明 change done / 调 goal complete 前，必须逐条打勾并贴出证据；缺一项即 apply 未完成，不得进入最终报告：

- [ ] 6.1 change-level 验证证据（命令 + 结果行）
- [ ] 6.2 跨分系统边界验证证据（对照影响评估逐分系统结论）
- [ ] 6.3 收尾 review 报告路径 `openspec/changes/<change-name>/reviews/<YYYYMMDD-HHMMSS>-closing.md` + critical / warning 结论（**报告文件不存在 = 6.3 未做，机械可检**）
- [ ] 6.3 报告含 Verdict 锚点行 **且** `reviewed-by:` 隔离标注行（两者缺一 = 6.3 未做，机械可检）——`reviewed-by: subagent` 须有**逐字回传的报告原文**支撑（否则按 `requesting-review`「防编造 gate」等同编造 Verdict）；`reviewed-by: unisolated-self` 须是**如实标注的降级自评**（任何 change-scope 都不得无标注自评）。审查者读落盘报告的这两行判定隔离状态，不靠会话记忆
- [ ] 6.4 current-change audit 结论（tier-large 必触发；tier-medium 引 `executing-plans` checkpoint 证据；tier-small 记不要求）
- [ ] scenario→test 账本全 🟢（change 含账本时）

**禁止替代**：6.1–6.4 是**独立动作**，不可用"任务内修过 bug / 跑过全量门 / 点状自纠"冒充；不得用"已在过程中覆盖 / 逐步执行"的措辞声明完成。

**如实报告**：6.1–6.4 任一步**未作为独立动作执行**，最终报告必须写明"未做 X（原因）"，不得含糊成"已做"。

**终点收敛**：6.5 全打勾 → 才算 change done，方可给最终报告；未跑完 6.3/6.4 就声明完成 = 流程违规，等同 `verification-before-completion` 的"未验证就声称完成"。

## Guardrails

- 不跳过任务，按 tasks.md 顺序；tasks.md 显式标注并行的任务除外
- 每个任务必须有验证证据，"我觉得改对了"不算
- 遇到 proposal 与实际代码冲突时，停下来问用户：是改 proposal 还是改代码？（执行序列见步骤 5 的「设计回写」）
- **任务内缺陷直修**：根因在任务内（含测试基建缺陷、agent 自写的测试代码、任务验证字段定义的动作）→ **直接修，不问用户**；只有根因在 plan 之外（proposal/design 预期模型之外）才走 `constraints` 的 `references/human-in-loop.md` 必停通道。
- **6.1–6.4 完成亦须证据**：guardrail"每个任务必须有验证证据"只约束任务粒度——6.3 收尾 review / 6.4 audit 的完成同样要证据（review 报告文件 / audit 结论），**不能说"已做"就完事**。
- **报告与执行一致**：声明完成 = 报告与实际执行一致；未做 X 就写"未做 X"，不得用"已在过程中覆盖 / 逐步执行"之类措辞偷换。
