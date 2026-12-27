# 完成判定闸门细则（6.1–6.5）

> `td-apply` 步骤 6 完成判定的判据文件——所有任务 `[x]` 后的两层最终验证 + 收尾 review + audit + 终局 checklist 的判据正文以本文件为准。**change-scope 的判读与锚点行约定见 `td-propose/references/change-scope-criteria.md`（单一事实源），本文件 6.3 只持其分层强度**。

## 6.1 change-level 验证

触发 `verification-before-completion` 做 change-level 最终验证（全量测试 / lint / build / type check）。

**验证面命中是前置判据**：先过 `verification-before-completion` 第 1 节的「验证面命中」判据——交付物含视觉 / 渲染面或交互 / 端到端往返面时，对应证据模态缺位即该面未验证；环境无能力时按该节降级规则如实标注。命令全绿但证据未命中交付失败面，不算本步骤通过。

若 change 含 scenario→test 覆盖账本，审计账本全绿——**三层判据，全部通过才算账本绿**：

1. **存在性**：所有非 `N/A` 行状态为 🟢，`N/A` 行须有等价机械校验项且校验通过。有未映射 scenario 或未标 `N/A` 的 unmapped scenario → **blocking defect**。
2. **断言强度三判据**：逐个非 `N/A` 行复验其映射测试的断言是否承接该 scenario 承诺的预期行为（判据见 `td-propose/references/scenario-test-map-template.md`「断言强度三判据」节）。测试通过但断言只承接了弱保证（scenario 承诺"输出去重后的 1 条"，断言只测"调用成功"）→ 该行不得算 🟢，判为 **blocking defect**——这是 spec 与代码对不上的最隐蔽入口，账本全 🟢 不等于 spec 被满足。
3. **三向闭合**：账本 `实现 task` 列引用的 task 在 tasks.md 里存在且已 `[x]`；tasks.md 里声明 `覆盖 scenario` 的 task 反向能在账本找到（双向无孤儿，判据见账本模板「三向闭合」节）。任一侧孤儿 → **blocking defect**。

三层任一不过 → 本步骤不通过，修复后重跑 change-level 验证。tier-small 的 task 侧孤儿降级为提醒（记录到 tasks.md，不阻塞），scenario 侧与断言强度三判据仍强制。

**审计隔离（review 形态，实施者本人不得默认内联自评）**：三层审计按 `requesting-review/references/review-isolation.md` 的载体档位与降级标注执行，`reviewed-by:` 行落 tasks.md 的 6.1 验证证据处——`scope-medium` / `scope-large` 必须尝试 subagent 隔离（输入限 spec scenario + 测试文件 + 账本，不带实施记忆）；`scope-small` 可同上下文自评，标注 `reviewed-by: unisolated-self`。change-scope 档位读法同 6.3。

## 6.2 系统级验证（跨分系统边界，硬步骤）

change-level 验证通过后，对照 `proposal.md` 的"系统工程影响评估"节列出的**受影响分系统**，逐条跑**跨分系统边界验证**——验证各分系统整合后的整体行为符合契约，而不只是每个任务局部绿。

"总体性能不等于各部分性能之和"（主基调第 1 条）——所有任务测试全绿不等于分系统整合正确。**执行语义由 `verification-before-completion` 第 6 节承载**（接口/契约测试、数据流传递、边界 mock 的具体做法在那里），本文件只定义触发条件与 tier 分层强度（按步骤 1 注入的当前 tier）：

- `tier-small`：对受影响分系统边界跑冒烟级集成验证
- `tier-medium`：跑受影响边界的集成/契约测试
- `tier-large`：强制完整集成测试 + 契约测试，逐条对照"影响哪些分系统"清单

边界验证发现跨分系统问题 → 触发 `systematic-debugging` 找根因；若 root cause 在 plan 之外（proposal 的影响评估漏了分系统）→ 停下来问用户：是补 proposal 的评估还是改代码？

**层次观归位**：当 `field-assessment` 的识别判据允许子系统独立定 tier 时，本步骤的跨分系统边界验证应**按子系统层次分别验证**——每个子系统按自己的 tier 强度验证，跨子系统的依赖链按"最高 tier 子系统"的强度处理（保守原则）。子系统独立定 tier 的执行规则见 `field-assessment` 的 `references/subsystem-tiering.md`。

## 6.3 change 级收尾 code review（硬步骤）

两层验证（6.1 + 6.2）全部通过后，对本 change 的全部新增 / 修改代码做一次 change 级收尾 review——review 对象、完成判定链定位与 checkpoint review 的分工见 `requesting-review/references/review-execution.md` 第四节（本节不复述）。**执行语义（工具优先 + Impact plan 预处理 + LLM 兜底的逐 finding 复验）同见该节（单一事实源）**，本节只定义触发条件与 change-scope 分层强度（与 proposal review 的 change-scope 口径对齐，不按 tier——tier-small 项目里的大 change 收尾不能只保底抽查）。**change-scope 档位读 proposal.md 影响评估节的 `change-scope:` 锚点行**（不是会话记忆——跨 compaction 后锚点行是唯一可靠读点；该锚点行在 `td-apply` 步骤 4 实测可能已被 scope 升级回路更新，读当前值）：

- `scope-small`：保底抽查——只查 Spec compliance + 安全红线。小 change 可能全程轮不到 checkpoint review，收尾是它唯一的 review 机会，不整体跳过
- `scope-medium` / `scope-large`：review 深度按 tasks.md 全部任务 `风险` 字段的最高档取

**change-scope 只降「查的维度数」，不降「隔离要求」——两者正交**：无论 scope，本收尾 review 的**执行方式（含隔离载体）一律由 `requesting-review` 的「Review 上下文隔离」节承载，任何 change-scope 都不豁免隔离**——`scope-small` 保底抽查降的是"查哪几个维度"，不是"由谁来查"。这意味着：**作者自评只可能是「降级」这一种形态**（`requesting-review` 第 2 节第 3 档），必须标注 `reviewed-by: unisolated-self`；走 subagent 隔离则必须**逐字收到报告原文**后才可写 `reviewed-by: subagent`（`requesting-review` 的 `references/review-isolation.md`「防编造 gate」节——「已派出」≠「已回传」）。不得以「`scope-small` 保底抽查」为由把自评当默认路径、也不得因 scope 小而省掉隔离标注。

**Spec compliance 的 review 对象包含 spec delta 本身**：本 change 的 `specs/` 下每个 scenario 是独立 review 对象——不只对照 tasks.md / design.md / proposal 影响评估（三条见 `requesting-review` 第 1 节「Spec compliance」节），还要逐个核对 spec scenario 的预期行为是否被实现代码承接。change 含 scenario→test 覆盖账本时，以账本为核对入口（账本已把 scenario ↔ task ↔ test 三向闭合，见 6.1）；账本未覆盖的 spec scenario 在 review 里同样要捞——review 是账本机械校验之外的冗余兜底，两者口径一致、不互相替代。

review 判出 critical issue → **change 不算 done**，修复后重跑 6.1 change-level 验证（修复使既有验证证据失效，见 `verification-before-completion` 的「之前测过」条）；无 critical → 进入 6.4。

## 6.4 current-change audit（按表 3 频率）

6.1–6.3 都通过后，对照表 3 的 **current-change scope** 频率决定是否触发 `td-system-audit current-change`（表 3 见 `field-assessment/references/audit-frequency.md`）：

- `tier-small`：不要求
- `tier-medium`：current-change audit 由 `executing-plans` 步骤 1 承载（每个关键链任务完成时随 checkpoint 触发），不在本步骤重复触发——本步骤只保留 tier 分层说明，执行粒度归 `executing-plans`
- `tier-large`：每完成 1 个 change 触发——本步骤即触发点

触发即调用 `/td-system-audit current-change`，把本次 change 的"实际 vs 预期"对照主基调过一遍。

## 6.5 完成 checklist（终局闸门）

声明 change done / 调 goal complete 前，必须逐条打勾并贴出证据；缺一项即 apply 未完成，不得进入最终报告：

- [ ] 6.1 change-level 验证证据（命令 + 结果行）
- [ ] 6.1 验证面命中声明：逐交付物标注"失败面→证据模态→是否命中"，未命中面须有"未验证（原因）"标注，缺声明 = 6.1 未完成，机械可检；纯逻辑/数据面 change 可一行声明"全部交付物为逻辑/数据面，既有测试命中"豁免
- [ ] 6.1 账本审计隔离标注（change 含账本时）：tasks.md 验证证据处含 `reviewed-by:` 行（`subagent` 须逐字回传原文支撑，gate 同下方 6.3 行）
- [ ] 6.2 跨分系统边界验证证据（对照影响评估逐分系统结论）
- [ ] 6.3 收尾 review 报告路径 `openspec/changes/<change-name>/reviews/<YYYYMMDD-HHMMSS>-closing.md` + critical / warning 结论（**报告文件不存在 = 6.3 未做，机械可检**）
- [ ] 6.3 报告含 Verdict 锚点行 **且** `reviewed-by:` 隔离标注行（两者缺一 = 6.3 未做，机械可检）——`reviewed-by: subagent` 须有**逐字回传的报告原文**支撑（否则按 `requesting-review` 的 `references/review-isolation.md`「防编造 gate」节等同编造 Verdict）；`reviewed-by: unisolated-self` 须是**如实标注的降级自评**（任何 change-scope 都不得无标注自评）
- [ ] 6.4 current-change audit 结论（tier-large 必触发；tier-medium 引 `executing-plans` checkpoint 证据；tier-small 记不要求）
- [ ] 无未呈报的 `parked:` 项（延后的停车问项已在 6.3 或某次 one-way door 呈报；未呈报 = 6.5 未完成）
- [ ] scenario→test 账本全 🟢（change 含账本时）

**禁止替代**：6.1–6.4 是**独立动作**，不可用"任务内修过 bug / 跑过全量门 / 点状自纠"冒充；不得用"已在过程中覆盖 / 逐步执行"的措辞声明完成。

**如实报告**：6.1–6.4 任一步**未作为独立动作执行**，最终报告必须写明"未做 X（原因）"，不得含糊成"已做"。

**终点收敛**：6.5 全打勾 → 才算 change done，方可给最终报告；未跑完 6.3/6.4 就声明完成 = 流程违规，等同 `verification-before-completion` 的"未验证就声称完成"。
