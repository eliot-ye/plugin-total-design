# apply 前置检查（`td-apply` 步骤 2 的判据文件）

> `td-apply` 步骤 2「前置检查」的单一事实源。步骤 2 与 `td-propose` 步骤 6.c 重叠的检查（总体设计文档、caller impact 分析节）在两处分别校验——propose 漏执行时由本步兜底。

## 双闸门声明

下列与 `td-propose` 步骤 6.c 重叠的检查（总体设计文档、caller impact 分析节）在两处分别校验，避免漏检；propose 漏执行时由本步兜底。

## 检查项

### change 完整性

artifact 是否齐全？proposal 是否有"系统工程影响评估"节？没有 → **不算 apply-ready**，停下来问用户。

"预期行为模型"字段缺失时**不阻塞**，降级提示："proposal 缺'预期行为模型'字段（旧 change 兼容），apply 时以步骤 6.2 实际行为验证为准；新 change 应回 `/td-propose` 步骤 6.c 补填。"

### tier-large 总体设计文档必填

若 `$_TD_TIER == tier-large`，检查 proposal 是否附了"总体设计文档"（见 `field-assessment` 的 `references/tier-large.md`「总体设计文档必填」节）。没这份文档 → **阻塞 apply**，提示用户回 `/td-propose` 补文档。

### caller impact 分析节必填

**按 change-scope，不按 tier**：若 change 命中 caller impact 触发条件（条件与四类变更点定义见 `references/change-point-classes.md`，命中即 change-scope 为 medium/large），检查 proposal 是否附了「caller impact 分析」节（变更点类别标注 + 高危标记，见 `td-propose` 步骤 6.c）。**不加 tier 前置**——tier-small 项目里的大 change 照样要填，否则 propose 阶段的方案 review（scope-large 的 D 节「caller impact 完备性」）查的是一个本可不填的节。缺项 → **不算 apply-ready**，提示用户回 `/td-propose` 步骤 6.c 补节。后续步骤 4 实测子节不再重复此检查。

### WIP 上限（硬阻塞，补拦）

当前活跃 change 数已达上限？（apply 一个已达上限意味着 propose 阶段的 WIP 硬阻塞被 override 穿透，或 propose 阶段漏拦）。已达 → **阻塞本步骤，不执行步骤 3**，执行 `constraints` 的 `references/wip-limit.md` 的「硬约束 + override 机制」节（权威在该文件；override 通过后继续步骤 3）。

### critical-buffer

tasks.md 是否已标注关键链 + project buffer（比例按表 1 当前 tier 行；表 1 见 `field-assessment/references/strength-matrix.md`）？没有 → 触发 `writing-plans` 补上（关键链标注应在 propose 阶段完成，这里只补漏）。

### scenario→test 覆盖账本 + 三向闭合完整性

若 change 的 `applyRequires` 含 `specs` artifact **且 specs 未被 `skip_specs` 跳过**（`td-propose` 步骤 6.a 纯重构逃生阀；跳过时 `.openspec.yaml` 顶层有 `skip_specs: true`，无 spec delta 也无账本可查），检查 proposal 是否附了 scenario→test 覆盖账本（见 `td-propose/references/scenario-test-map-template.md`），且账本 **scenario ↔ task ↔ test 三向闭合**——逐项核对：① 无 unmapped scenario（每个 spec scenario 至少一行）；② 账本 `实现 task` 列引用的 task 编号在 tasks.md 里存在，且 tasks.md 里声明 `覆盖 scenario` 的 task 反向能在账本找到（双向无孤儿，判据见账本模板「三向闭合」节）。

缺账本、有 unmapped scenario 未标 `N/A`、或任一侧孤儿 → **不算 apply-ready**，提示用户回 `/td-propose` 步骤 6.c 补账本。specs 被跳过 → 本项整体跳过，不索要账本。tier-small 仅在 `applyRequires` 含 `specs`、未被跳过、且含可执行测试面时检查（task 侧孤儿在 tier-small 降级为提醒，不阻塞）。

### 按需触发的 constraint

其余 constraint（`constraints` 的 `references/brooks-law.md` / `references/delay-decision.md` / `references/human-in-loop.md`）在实施过程中按需触发，不在本步预判。
