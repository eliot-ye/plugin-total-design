# 修复路由表（`td-system-audit` 步骤 6 的判据文件）

> `td-system-audit` 步骤 6「触发修复」的单一事实源。严重问题类型 → 触发的 constraint 变体以本文件为准。

## 存疑路由

对照清单里标注"存疑"的发现**不进修复表**——先向用户求证，用户确认成立后按对应行触发，确认不成立则仅记录。agent 不替用户拍板存疑发现是否成立（`constraints` 的 `references/human-in-loop.md` 语义）。

## 修复表

对每个严重问题按下表触发修复（constraint 类问题走 `constraints` 的 references 变体文件）：

| 严重问题类型 | 触发的 constraint（`constraints` 的 references 变体） |
|---|---|
| 关键链缓冲被压缩 | `constraints` 的 `references/critical-buffer.md`（重新规划 tasks） |
| agent 自己拍板了 | `constraints` 的 `references/human-in-loop.md`（回去问用户） |
| 可逆决策被过早闭合 | `constraints` 的 `references/delay-decision.md`（重新打开决策） |
| 同时开太多 change（WIP 超限） | `constraints` 的 `references/wip-limit.md` 的「硬约束 + override 机制」（阻塞下一个 `/td-propose` 或 `/td-apply`，直到用户 archive 一个或显式 override） |
| 局部最优但全局失调 | `constraints` 的 `references/human-in-loop.md`（让总体设计部判断）。存疑/失调的判定语义见 `audit-report-template.md` 主基调 1 清单——这个判断必须由总体设计部做，不能由 agent 自己拍板 |
| baseline spec 与代码漂移（主基调 3 对齐检查确认） | `td-reverse-spec`（对漂移分系统定向刷新，覆盖更新其 `openspec/specs/<subsystem>/spec.md`；未归档 change 触及时的 archive 前置要求见 `td-reverse-spec` 的「入口契约」节） |
