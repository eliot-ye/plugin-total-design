# total-design v1.24.0 发布说明

> 面向使用态用户：本次为**总量守恒 + 证据门 + DSH 装配版**——契约层/行为层判据继续下沉 references 并首次实际执行「总量守恒（一进一出）」机制（满载总量 139450 → 136967，**-1.8%**），`systematic-debugging` 新增 5 道不可绕过的证据门治理"无根因改动"，DSH 平台新增第 19 个 skill `expert-team-workflow` 与 Expert Team agent preset、skill 加载遥测。跨平台 `skills/` 仍 18 个 skill，契约层 7 个 td-* 流程与四平台加载不变，**无行为破坏性变更**。

## 本版本是什么

1.24.0 是 **1.23.0 之后的 minor 版**。1.23.0 做了完整性口径 + 验证面命中 + 按需加载；本版本回答四个问题：**常驻体积怎么守总量、bug 修复怎么强制找根因、DSH 上怎么编排专家团队、WIP 硬约束是否真的需要**：

- **Changed — 判据下沉 + 总量守恒首次执行**：`field-assessment` / `td-apply` / `td-archive` 等判据继续下沉 references（按需加载），refs 文件数 38 → 47；`tests` 从 1 道体积闸门升级为 4 道（单文件 16000 / Σ SKILL 74000 / Σ 满载 refs 87000 / 满载 max 22000）。实测满载总量 **139450 → 136967（-1.8%）**、单文件 max **9833 → 7499（-23.7%）**、满载 max **21401 → 19395（-9.4%）**——按需加载让"一次触发的最坏上下文"显著变轻，总量守恒机制开始起作用。
- **Added — systematic-debugging 证据门**：5 道不可绕过的门（立账 / 复现 / 隔离 / 根因+triage / 修复验证+spec 回写），每道要证据。门 3 的 triage（regression / spec-bug / gap）与 `td-propose` 的 scenario→test 账本三向闭合对接；门 4 spec 回写走 `td-apply` 步骤 5「设计回写」通道。堵住"做了没证据也过得去"。
- **Added — DSH 装配层**：第 19 个 skill `expert-team-workflow`（仅 DSH 扫描）+ Expert Team agent preset（standard 工具目录 + Lead persona 主持契约脊柱）+ skill 加载遥测（`${DSH_HOME:-~/.dsh}/total-design/telemetry/events.jsonl`，失败静默）。`package.json` 新增 `exports`（locale / icon）。
- **Changed — 删除 wip-limit 硬约束**：硬阻塞 + override 回路整体删除，`constraints` references 6 → 5 份、表 1 5 行 → 4 行、human-in-loop 必停 7 类 → 6 类。约束由 brooks-law / critical-buffer / human-in-loop 承接，防护不缺失（反向决策，设计记录已归档）。
- **Fixed — 修复前审核 4 项**：表 1 计数"5 个"→"4 个"（与 `strength-matrix.md` 单一事实源对齐）；`td-archive` 前置检查"四项"→"五项"；Expert Team preset 工具目录删除不存在的 `dsh-tool-office`、补 `tool-cordis`+`tool-document`（与 standard 逐项一致）；`expert-team-workflow` 的「用户批准」门改为「agree before you build」契约点的单会话形态（不新增门）。
- **Docs**：AGENTS.md 开发态治理（精简描述、修复审核 F1-F4、「禁止」章节改写）；`platforms.md` DSH 节补两根/三效果；`install.md` 补 DSH 专属能力；用户文档 Node 前置 / user-invocable / 死链修正。

## 行为变更表（升级用户感知差异）

| 环节 | 变更 | 感知 |
|---|---|---|
| bug 修复 | `systematic-debugging` 5 道证据门 | 修复前必须复现、隔离、给根因与归属，修完验证并回写 spec；"我懂了"不再算完成 |
| 专家团队（仅 DSH） | 新 preset `expert-team` + 第 19 个 skill | 新会话 Agent preset 选择器里可选 Expert Team；新根会话默认开启 Agent Teams（可在模型与推理菜单关） |
| DSH 加载 | skill 加载遥测 | 维护者可查 `~/.dsh/total-design/telemetry/events.jsonl` 看 skill 是否真被加载；用户无感知 |
| WIP 约束 | 硬阻塞 + override 删除，改软提示 | 不再被"超 WIP 上限"硬拦；防护由 brooks-law / critical-buffer / human-in-loop 承接 |
| SKILL 加载体积 | 判据继续下沉 references | 行为与闸门不变；触发后按需读变体，单文件/最坏触发上下文更轻 |
| 表 1 强度 | 5 行 → 4 行（wip-limit 删除） | 强度判定口径与 `strength-matrix.md` 单一事实源对齐 |
| td-archive 前置 | "四项"→"五项"检查 | 与 `archive-precheck.md` 5 节一致，计数不再矛盾 |

## 升级方式

- **atomcode / Claude Code**：更新 plugin 后重载即可，四处 manifest 版本已同步 1.24.0。
- **Pi Agent / DSH**：同一份 `skills/`，按各自加载机制重新安装 / 打 bundle。DSH 新增资产（locale / icon / preset / telemetry）随 `extensions/dsh/` 一起分发，无需额外配置。
- 无状态迁移、无新前置依赖、无 hook 变更、无跨平台 skill 增删（18 个不变；DSH 私有第 19 个只在 DSH 可见）。

## 完整变更列表

见 [CHANGELOG.md](CHANGELOG.md) 的 [1.24.0] 条目。
