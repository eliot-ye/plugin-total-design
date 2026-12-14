# "实际 vs 预期"复盘字段（`td-archive` 步骤 3 的判据文件）

> `td-archive` 步骤 3「强制'实际 vs 预期'复盘」的单一事实源。字段清单、tier 分层、模型验证与对照源以本文件为准。本判据服务系统工程主基调第 3 条（从定性到定量的综合集成）——复盘是综合集成循环的闭合动作。

## 落点

复盘节统一落在 **proposal.md**（检索单一落点；tasks.md 不承载复盘，写错落点的复盘按落在 proposal 对待并搬移）。对照 proposal 的"系统工程影响评估"节（含"预期行为模型"字段）。

## tier 分层

| tier | 必填字段 |
|---|---|
| `tier-small` | 实际影响分系统 + 预期行为模型验证（2 字段） |
| `tier-medium` / `tier-large` | 全部 5 字段（下表） |

## 五字段对照表

| proposal 侧（预期） | archive 侧（实际） |
|---|---|
| 影响哪些分系统 | 实际影响的分系统 |
| 整体性能预期变化 | 实际整体性能变化 |
| 这是局部优化还是全局协调 | 实际是局部优化还是全局协调 |
| 如果是局部优化，对全局失调的风险 | 局部优化的实际全局影响（主基调第 1 条事后回检） |
| 预期行为模型 | 模型验证（实际行为是否验证预期模型） |

## 补充字段（表格未覆盖的复盘项）

- 预期之外的副作用（这是后续 `/td-system-audit` 的输入）
- scenario→test 覆盖账本状态（若 change 产出过账本）：三向闭合状态——全闭合 / 有孤儿（哪侧、哪些条目）/ 有哪些 `N/A` 条目及理由 / 断言强度三判据复核结论（账本 🟢 的测试是否真承接了 scenario 承诺的预期行为，判据见 `td-propose/references/scenario-test-map-template.md`「断言强度三判据」节）。本字段是"实际 vs 预期"复盘里"spec 是否真被满足"的机械证据——账本全 🟢 不等于 spec 被满足，须连断言强度一起回答
- 需求权衡处置（若 proposal 的"系统工程影响评估"节标注矛盾"留待 archive 对照"或未在 `/td-propose` 设计阶段解决）：实际权衡结果 / 是否仍矛盾；仍矛盾 → 触发 `constraints` 的 `references/human-in-loop.md` 交还用户处置
- **原始需求陈述对齐**：proposal 的原始需求陈述（"输入 / What Changes"侧的人写问题陈述）vs 实际交付——交付的是不是当初要的？偏差处记录并说明（需求蔓延 / scope creep 在此显形；对照源 = proposal 原始需求陈述，恒存在）

## 模型验证字段的展开

- 如果验证通过 → 模型成立，记录"预期行为模型已验证"。
- 如果验证失败 → 模型需要修正，记录"预期行为模型与实际偏差：<偏差描述>，模型修正建议：<...>"。这是综合集成循环的闭合动作——把"这次发现的偏差"转化为"下一个 propose 的预测模型修正"（见 `system-engineering` 的「反馈控制回路」节）。
- 如果 proposal 没填"预期行为模型"字段（旧 change 兼容）→ 跳过本字段，仅用前三个字段做复盘。本兜底仅兼容旧版本产生的旧 change；新 change 的 proposal 必填此字段（`td-propose` 步骤 6.c），理论上不应走到本分支。

## 对照源（按"有则用、缺则降级"叠加）

1. **proposal 的"系统工程影响评估"节** —— 永远存在（propose 必填项），是"预期"侧的主锚点。
2. **`openspec/specs/` 下的主 spec baseline** —— 若该 change 改动的分系统在 `openspec/specs/<subsystem>/spec.md` 有 reverse-spec 或前序 archive sync 沉淀的 baseline，把 baseline 作为"改之前真实状态"的对照源之一，复盘要回答"change 的 spec delta 是否破坏了 baseline 声明的契约 / 不变量"。**baseline 不存在**（greenfield 首个 change、或该分系统从未被 reverse-spec）→ 跳过本对照源，仅用 proposal 自述做复盘，不阻塞 archive。

   CLI 加持：对照源 2 存在时，用 `openspec show "<name>" --diff`（OpenSpec CLI ≥ v1.11）取本 change 对主 spec 的真实变更行——delta 里与主 spec 逐字相同的保留场景会被过滤，只留真正改动的行；契约对照只需审 diff 命中的行是否触碰 baseline 的契约 / 不变量。CLI 版本低于 v1.11（无此 flag）→ 降级为通读 delta 全文逐场景对照，不阻塞 archive。

没这一节，archive 拒绝继续——这是 `/td-system-audit` "实际 vs 预期"审计的数据来源，闭环必须闭合。
