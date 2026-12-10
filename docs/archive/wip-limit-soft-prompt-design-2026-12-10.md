# 设计决策记录：wip-limit 从硬约束退回软提示

> 状态：已实施（2026-12-10，commit `05d2213`）。这是**一次反向决策**——`wip-limit` 曾在 v1.7.0 由「提示不强制」升级为「硬阻塞 + override」（见 `CHANGELOG.md` 对应条目），本次退回软提示。记录此次反向决策的依据、图谱与评估，供未来重新评估时对照：为何当初升级、为何现在退回、退回后防护如何补偿。

## 1. 背景与问题陈述

用户反馈：**「总觉得 WIP 上限这个限制多余」**。

当前设计是硬约束：`/td-propose` 步骤 3 与 `/td-apply` 步骤 2 在前置检查中检测活跃 change 数，达上限即**阻塞本步骤**，必须走 override 五步流程（`brooks-law` 提醒 → `critical-buffer` 评估 → `human-in-loop` 第 6 类显式确认 → 记入 `proposal.md` → 继续）。

该设计服务的风险（主基调第 4 条「开放的复杂巨系统不能并行硬解」）是真实的：堆积的 change 互相抢上下文注意力、抢 project buffer、制造同仓库冲突窗口。问题在于**风险真实 ≠ 强制强度合适**——需判断典型使用场景下阻塞式闸门是否与它防护的风险相称。

## 2. 两类使用场景的强度错配

| 场景 | WIP 达上限的频率 | 阻塞闸门的相称性 |
|---|---|---|
| **单 agent 单会话**（典型） | 低——agent 处理一个 change 的完整 propose→apply→archive 已占满上下文窗口，同时活跃多个大 change 的机会很少 | 闸门很少触发；一旦触发，用户为「再开一个」付五步 override 成本，**成本与所防风险不称** |
| **多 agent / 多会话并行** | 中高——多个 agent 真实并行推进，冲突窗口与 buffer 抢占风险实在 | 阻塞有意义，但本 plugin 的并行由行为层 `executing-plans` 与 `brooks-law` 在实际扩大并行时拦截，非靠 WIP 闸门 |

结论：硬闸门的主要成本落在它防护风险最低的场景，而风险最高的场景另有 `brooks-law` / `critical-buffer` 在扩大并行的时机做拦截。**闸门强度与风险分布错位。**

## 3. 依赖图谱与 blast radius（本次改动的强制产出物）

```
                        system-engineering 主基调第 4 条
                                  │
                                  ▼
                        constraints/SKILL.md (入口映射表)
                                  │
              ┌───────────────────┼────────────────────┐
              ▼                   ▼                    ▼
        wip-limit.md  ◄───── brooks-law.md      critical-buffer.md
        [改动目标]    触发点   (L30)             (L30/L35「第一道防线」)
              │                   ▲                    ▲
              │ override 回路     │                    │
              ▼                   │                    │
        human-in-loop.md ─────────┘────────────────────┘
        (第 6 类 WIP override)     [三兄弟共同依赖 wip-limit 的「硬阻塞+override」行为]
              │
              ▼
     strength-matrix.md（表 1：5/4/3 + 注解）
              │
    ┌─────────┼─────────┬──────────┬───────────┬──────────────┐
    ▼         ▼         ▼          ▼           ▼              ▼
 td-propose  td-apply  tier-large  system-audit  executing-plans
 (步骤 3)   (步骤 2)   (WIP 节)   (修复路由)    (受约束描述)
```

- **改动目标**：`skills/constraints/references/wip-limit.md`（规则节重写）+ `skills/field-assessment/references/strength-matrix.md`（表 1 行语义）。
- **入边**：`constraints/SKILL.md`、`brooks-law.md`、`critical-buffer.md`、`human-in-loop.md`、`strength-matrix.md`、`tier-large.md`、`td-propose/SKILL.md`、`td-apply/SKILL.md`、`td-apply/references/precheck-gates.md`、`td-system-audit` 两份 references、`executing-plans/references/multi-agent-orchestration.md`。
- **热点节点**：`wip-limit`（入边 11）。
- **契约层影响**：`td-propose` 步骤 3、`td-apply` 步骤 2、`td-system-audit` 修复路由——由「阻塞」改为「继续 + 提示」。
- **关键设计约束**：`human-in-loop` 第 6 类通道为 `wip-limit` 的 override 流程**专用**。退回软提示即该通道失去触发源——若不同步改写，会留下指向已不存在机制的死引用。处置：第 6 类改写为「WIP 堆积提示确认」（通道与编号保留，避免下游 `tier-large.md` 等引用编号塌陷）。

## 4. 设计变更评估（AGENTS.md「重量 / 价值 / 代价」三维门）

**重量（量化）**：

| 指标 | 值 |
|---|---|
| 运行时资产改动文件 | 13 个（3 约束层 references + 1 约束入口 + 2 配置层 + 4 契约层 td-* / precheck + 2 system-audit refs + 1 行为层） |
| 文档同步 | 1 个（`review-standard.md` 权威流程示例改指软提示联动；`architecture.md` 仅列举 6 份 references，无需改） |
| 涉及 skill | 12 / 18 |

**价值（按场景分解）**：

| 场景 | 现状痛点 | 改后 | 净 |
|---|---|---|---|
| 单 agent 单会话，达阈值开新 change | 五步 override 成本，为开一个 change | 一行提醒 + 继续 | 减摩擦（主要收益） |
| 堆积风险本身 | 由硬闸门兜底 | 提示讲清代价，靠用户判断 | 防护减弱 |
| 并行扩大时机 | WIP 闸门 + brooks-law 双拦 | brooks-law 仍拦，WIP 退提示 | 基本不损失 |

**代价**：契约层 4 处行为变更 + 配置层强度语义变更；需同步 3 个兄弟约束的协作措辞，否则死引用。**内容守恒**：15 文件净 **−131 字符**（总量下降，符合「一进一出」硬预算）。

**风险不对称性**：

- 改后遗留风险：单 agent 场景下用户忽略提示导致堆积——但堆积是**用户可见、可 archive 补救**的显性状态，非不可逆；且典型场景下用户本就很少达阈值。
- 不改的遗留风险：持续付出 override 摩擦 + 用户感知「约束多余」而绕过流程——这是**信任侵蚀**，比堆积更难挽回。
- 判定：**two-way door**（阈值与机制可随时回调），可逆性高，风险可控。

## 5. 结论与落笔方案

**采纳「软提示化」**，但按最小必要范围：

1. **保留阈值数值 5/4/3 不变**——降阈值会在保留硬阻塞语义的同时把摩擦推向所有场景，与本次目标（降强度）矛盾。数值仅改语义标注为「提示阈值」。
2. **保留堆积防护的可见性**——不删阈值、不删提示、不删代价说明，只去掉阻塞与 override 回路。这样「防 change 堆积」的设计意图不丢失，仅不再强制。
3. **`human-in-loop` 第 6 类改写而非删除**——保留通道编号，避免下游引用塌陷。
4. **`brooks-law` / `critical-buffer` 保留并行拦截职责**——风险最高的场景（真实扩大并行）由它们在行动时机拦截，不依赖 WIP 闸门。

## 6. 重新评估的触发条件

以下信号出现时应重新考虑是否恢复更强约束：

- 多 agent 并行成为主要使用模式，且观察到 WIP 堆积实际导致失控或返工。
- 单 agent 场景下软提示被证实普遍忽略、堆积实际造成返工（`td-system-audit` 长期堆积项反复命中）。
- 引入跨仓库 / 大规模并行 change 的能力后，冲突窗口风险显著上升。

## 7. 实施记录

15 文件改动，详见 commit `05d2213`。测试全绿（含 `no-dev-files-in-skills`、`skill-size`），`override` / 硬阻塞死引用清零。