# total-design v1.25.0 发布说明

> 面向使用态用户：本次为**推荐项判据 + DSH 命名统一版**——新增「推荐项判据：最正确方案优先，不是最小改动方案」（`human-in-loop` 主判据 + `yagni-ladder` 适用边界 + `fact-verification` 指向三处下沉），堵住"按省力替用户做全局决策"；DSH 装配层把 preset 与 skill 统一命名为插件名（`expert-team-workflow` → `total-design-team`、"Expert Team" → "Total Design"）、preset persona 精简指向 SKILL 消除流程语义双源、修正验证并行歧义。跨平台 `skills/` 仍 18 个 skill，契约层 7 个 td-* 流程与四平台加载不变，**无破坏性变更**（DSH 有 preset / skill 更名，见行为变更表）。

## 本版本是什么

1.25.0 是 **1.24.0 之后的 minor 版**。1.24.0 做了总量守恒 + 证据门 + DSH 装配；本版本回答一个问题：**给用户看的推荐项，与给 agent 自己省的实现重量，是不是同一个东西**——不是，两者必须分开排序：

- **Added — 推荐项判据**：推荐位是给用户判断喂的输入，判据是**正确**不是**便宜**——先按主基调第 1 条（局部从整体反推）+ 第 4 条（层次观）选全局最优，可逆性作并列项。最小改动方案只在"与正确方案**全局等价**"时才可推荐；不等价时仍要列出、标注"可行，不推荐"及它牺牲了什么，把比较权交用户。"改动小 / 风险低 / 先跑起来"本身不构成推荐理由——按最小改动推荐 = 让用户替 agent 的省力承担全局决策。
- **Added — YAGNI 适用边界**：`yagni-ladder` 新增「适用边界」，与 `delay-decision` 的"先用最简方案"并列定界——两者只排序**实现重量**，不排序**给用户的候选方案**；把阶梯套到方案推荐上 = 用 YAGNI 逼用户接受最小改动。`fact-verification` 的"推荐默认值"同步指向该判据。
- **Changed — DSH 统一命名**：DSH 私有第 19 个 skill `expert-team-workflow` → `total-design-team`；agent preset `expert-team` → `total-design`（显示名 "Expert Team" → "Total Design"）。跨平台 `skills/` 不受影响，仍 18 个。
- **Changed — persona 单一事实源**：preset persona 不再复述流程细节——编排机制（subagent 命名、list→get→claim 认领循环）压缩为指向 `total-design-team` skill，消除双份事实源漂移；加载清单顺序与脊柱顺序一致；补 `td-init` 前置与 `field-assessment` 每步注入定位。
- **Fixed — 验证并行歧义 + review 门具名**：apply 后"验证按维度并行"**只产出证据**，6.1–6.5 门本身串行（`td-apply` 步骤 6 保持顺序）；persona 的 review 门引用改用稳定标题（proposal review / apply precheck）替代硬编码步骤号，避免步骤号改排后静默失效。
- **Docs**：AGENTS.md 设计变更评估维度补「结论必须是最正确方案，不是最小改动方案」；`platforms.md` / `install.md` 同步 DSH 新命名。

## 行为变更表（升级用户感知差异）

| 环节 | 变更 | 感知 |
|---|---|---|
| 给用户的推荐项 | 最正确方案优先，最小改动只在全局等价时才可推荐 | 停下问时不再默认推"改动最小的那个"；不等价时仍会列出并标注"可行，不推荐"及它牺牲了什么 |
| YAGNI 判据 | 新增「适用边界」 | 实现重量仍走阶梯；方案推荐走推荐项判据，不再用 YAGNI 逼用户接受最小改动 |
| DSH preset 更名 | `expert-team` → `total-design`（"Expert Team" → "Total Design"） | 重新安装 bundle 后，新会话 Agent preset 选择器里选的是 **Total Design**；旧 preset 名不再出现 |
| DSH skill 更名 | `expert-team-workflow` → `total-design-team` | 调用手势从 `/expert-team-workflow` 改为 `/total-design-team` |
| DSH 验证 | 维度并行只产出证据 | 6.1–6.5 门本身串行、不并行，验证结论不再被"并行维度"读成"门也并行" |

## 升级方式

- **atomcode / Claude Code**：更新 plugin 后重载即可，四处 manifest 版本已同步 1.25.0。
- **Pi Agent / DSH**：同一份 `skills/`，按各自加载机制重新安装 / 打 bundle。DSH 的更名只影响 `extensions/dsh/`（preset 行 + 第 19 个 skill 目录），重新打 bundle 即生效，无需额外配置。
- 无状态迁移、无新前置依赖、无 hook 变更、无跨平台 skill 增删（18 个不变；DSH 私有第 19 个只在 DSH 可见）。DSH 已有会话不受 preset 更名影响，仅新会话的 preset 选择器显示新名称。

## 完整变更列表

见 [CHANGELOG.md](CHANGELOG.md) 的 [1.25.0] 条目。