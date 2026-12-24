# total-design v1.25.2 发布说明

> 面向使用态用户：本次为**使用态规则修复版**——把「review 报告的处置建议」明确界定为**不是用户拍板**：agent 不得自行把 review finding 处置成「移出 change scope / 降级延后 / park 到 backlog / 标不修」，须停下问用户。跨平台 `skills/` 仍 18 个 skill、8 个 command，契约层 7 个 td-* 流程与四平台加载不变，**无破坏性变更**。

## 本版本是什么

1.25.2 是 **1.25.1 之后的 patch 版**。1.25.1 是开发态质量门禁版（用户面零变更）；本版本落在**使用态**，修的是一个真实缺陷：

**实证场景**：某 change 的 review 报告对一处缺陷给出「移出范围记 todo」的处置建议，agent 据此自行落账；下一轮复审核对「交付物是否自洽实现声明的处置」——声明存在、实现自洽，故判「已修复」。复审在其职责内没有错，错在喂给它的核对基准（该声明本身未经用户拍板）。缺陷因此漏网。

两层教训：① agent 不得对 review finding 的 scope 级处置自封拍板；② review 机制只能验证「声明与实现一致」，不能验证「处置决策该不该做」——这是机制的正常边界，本版本不改它。

- **Added — 必停基线第 6 类**：`constraints/references/human-in-loop.md` 必停场景新增「review 判出缺陷的『不处置类』结案」——处置建议不是拍板，agent 不得自决；其中移出 scope 同时命中第 4 类（超 scope 影响）。audit 触发修复类顺延为第 7 类，其「不参与 profile × tier 叠加」语义不变。
- **Changed — 必停基线计数同步**：`field-assessment` 的 `strength-matrix.md`（4 行）、`profile-brownfield.md` 与 `executing-plans/SKILL.md` 的「第 1–5 类通用基线」→「第 1–6 类」；`executing-plans` 必停基线枚举补入第 6 类名称。`td-propose` 引用的「必停场景 5」（agent 置信度低）编号未动。
- **Changed — 防自欺清单换行**：`requesting-review/references/review-anti-patterns.md` 删去与相邻行语义重复的一行（其独立句「"记录下来"≠"已处置"」已被 `requesting-review/SKILL.md` 正文兜底），换入「这条缺陷移出 scope 记 todo，不用问用户」——把处置建议当已拍板事实核对，review 就成了越权处置的背书。清单条数仍 10 条。

## 行为变更表（升级用户感知差异）

| 环节 | 变更 | 感知 |
|---|---|---|
| review finding 处置 | 不处置类结案须用户拍板 | agent 停下来问，不再自行把 finding 移出范围 / 记 todo；降级、park 同理 |
| checkpoint 真必停判定 | 必停基线由 5 类扩为 6 类 | 命中即显式打断用户；判定优先级不变（必停基线优先，直接推进是补集） |
| review 复审机制 | 无变更 | 仍只核对「实现与声明处置一致」，不新增「核对处置正当性」的义务 |
| 用户面 skills / commands | 无变更 | 18 个 skill、8 个 command、7 个 td-* 流程与四平台加载不变 |
| 四处 manifest | 版本同步 1.25.2 | 更新 plugin 后各处读取一致 |

## 升级方式

- **atomcode / Claude Code**：更新 plugin 后重载即可，四处 manifest 版本已同步 1.25.2。
- **Pi Agent / DSH**：同一份 `skills/`，按各自加载机制重新安装 / 打 bundle。
- 无状态迁移、无新前置依赖、无 hook 变更、无跨平台 skill 增删（18 个不变）。

## 完整变更列表

见 [CHANGELOG.md](CHANGELOG.md) 的 [1.25.2] 条目。
