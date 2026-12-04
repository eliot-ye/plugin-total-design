# 方案 review（proposal 整体，propose 完成后、apply 前）

> 专属 `td-propose` 步骤 7 的方案 review；由 `td-propose` 步骤 7 调用。checkpoint review / change 级收尾 review 不走本文件。

**review 对象**：不是代码，是 proposal 的**方案整体**——分系统切分与设计决策之外，还包括需求对齐、预期行为模型质量、设计取舍可逆性、caller impact 完备性。此时改架构成本最低。

## change-scope 分层（本 review 的强度收口）

per-change 判读，与 tier 正交——tier 管项目级 constraint 强度，change-scope 管 change 级 review 深度。**查节映射以本表为准**——与其它位置的 change-scope 查节表述冲突时，以本表为准。

| change-scope | 查的清单节 |
|---|---|
| `scope-large` | 高内聚 + 低耦合 + A + B + C + D（全量） |
| `scope-medium` | 高内聚 + 低耦合 + A + B |
| `scope-small` | 一行自检（问句见 `td-propose/references/change-scope-criteria.md`「按档位查的清单节」） |

**判据复用**：change-scope 判据里"跨 N 分系统""命中 N 类变更点"直接引用 `td-apply/references/change-point-classes.md`（四类变更点与触发条件的单一事实源）。change-scope 判读不缓存——每个 change 独立判。

**隔离载体**：按 `requesting-review` SKILL.md「Review 上下文隔离」共享前置，本 review 的优先级从 subagent 起——本 review 的检查清单（高内聚 / 低耦合 / 循环依赖 / 隐式依赖 / 预期行为模型质量等）超出 code review 工具 reviewer 覆盖范围，工具跑不出本 skill 定义的检查语义（跳过隔离档第一档）。

检查清单见 `requesting-review/references/proposal-review-checklist.md`（按上表 change-scope 决定查哪几节）。

## 分级与阻塞语义

与 code review 共用；其他位置的分级表述以本节为准。

- **critical**：坏的分系统切分 / 循环依赖 / 隐式依赖 / 触发了 caller impact 分析但 proposal 缺「caller impact 分析」节或缺变更点类别标注与高危标记（仅 scope-small 降为 warning，但 scope-small 本就不入完整 review）/ "预期行为模型"缺失或全不满足四判据致 archive 无法对照 / 不可逆设计决策未触发 human-in-loop / proposal 缺 scenario→test 账本（含 specs、specs 未被 `skip_specs` 跳过、且含可执行测试面时；specs 被跳过则无账本是正常的，不因缺账本判 critical）——**阻塞 apply**，先回 propose 改 proposal 再继续
- **warning**：接口偏大 / 职责偏散 / scope creep（需求没要但无假设背书的行为）/ 偏离既有架构未写明理由——记录到 proposal，可延后
- **nit**：命名等——可忽略

## 不继续规则

方案 review 的 critical 与 code review 的 critical 同样适用"不继续"规则——只是这里"不继续"意味着不进入任务实施。
