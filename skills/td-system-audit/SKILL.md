---
name: td-system-audit
description: 周期性对照系统工程主基调自检。触发场景：用户说"audit"、"自检"、"最近推进不顺"。
user-invocable: true
argument-hint: "<scope: current-change | project>  (optional, default current-change)"
---

# td-system-audit

钱学森"总体设计部"视角的工程化体现。周期性把 agent 当前的工作对照系统工程四条主基调过一遍，识别"局部优化制造全局失调"的风险。

## 价值前提

审计输入来自三个源头，全部由 propose→apply→archive 循环沉淀：

- **current-change scope** — 当前活跃 change 的 proposal/design/tasks。
- **project scope 的 baseline 锚点** — `openspec/specs/` 下的主 spec（reverse-spec / archive sync 写入）；为空则跳过。
- **project scope 的"实际 vs 预期"复盘与频率计数** — 复盘由 archive 步骤 3 产出；表 3 计数由 archive 步骤 5.2 维护（只 propose 不 archive 则计数不更新）。

**因此**：项目零散使用 td（只 propose 不 archive、从未 reverse-spec）时源头基本为空，audit 审不到项目健康度——此时产出应理解为**合规性检查**（agent 是否按方法论走）而非项目健康检查。要审项目健康度，先走通完整循环或建立 baseline。

## 依赖技能

- `system-engineering`
- `field-assessment`

## 服务的主基调原则

**系统工程主基调第 2 条：总体设计部。** 本命令是总体设计部（主基调 2）的工程化体现；audit 的对照标准是主基调四条（主基调 1），不是"代码质量"或"进度"。步骤 7「修复后重跑 audit 闭环」是反馈控制回路的具体形态。

## 输入 - audit 的范围。空则默认 `current-change`

- `current-change`：审计当前活跃的 change
- `project`：审计整个项目的工作方式

`$ARGUMENTS`

## 步骤

### 1. 激活主基调与配置层

只注入强度、不做触发判断：

1. **`system-engineering`** — 主基调四条进入上下文。
2. **profile × tier** — 调 `field-assessment` 判读 `$_TD_PROFILE` / `$_TD_TIER`，读表 1 + 表 2 + 表 3，会话内缓存。读表 3 只为报告里引用间隔；频率达阈值的判定与计数器维护归 `td-archive` 步骤 5.2，current-change 的按关键链任务粒度触发归 `executing-plans` 步骤 1。
3. **其余 constraint** — 只读强度值；触发判断归后续步骤。

### 2. 收集审计对象

按 scope 收集：

- **current-change** — 当前活跃 change 的 proposal/design/tasks/specs。
- **project** — 所有活跃 change + 最近 archive 的 3 个 change 的"实际 vs 预期"复盘，**并纳入 `openspec/specs/` 下的主 spec baseline**——这是 reverse-spec / archive sync 沉淀的分系统契约与不变量，作为 audit 对照"局部改动是否破坏既有分系统契约"的锚点，同时是主基调 3 清单"baseline 对齐检查"的检查对象（漂移信号与判定见 `references/audit-report-template.md`）。
  - `openspec/specs/` 为空（从未 reverse-spec、也未 archive 过任何 change）→ 跳过 baseline 锚点，仅审计活跃 change 与最近 archive 复盘。
  - **不完整报告兜底** — 读 `openspec/.td-state/audits/.incomplete.log`（SessionEnd hook 为"内容不完整、未进 audit-history"的报告写的清单，文件由 hook 按需创建）。存在且有内容 → 把这些报告列入审计报告的"发现的问题"，询问用户是补写完整报告还是删除——不完整报告不进 audit-history，属审计数据缺口。

**层次观归位**：当 `field-assessment` 的识别判据允许子系统独立定 tier 时，project scope audit 应**按子系统层次分别审计**，区分"子系统内部失调"与"跨子系统边界失调"（后者按最高 tier 子系统保守处理）。规则见 `field-assessment` 的 `references/subsystem-tiering.md`。

### 3. 对照主基调四条审计

对审计对象逐条审计。逐条检查清单见 `references/audit-report-template.md` 的「主基调对照清单」节——按四条主基调逐条打勾，违反项标注并触发对应 constraint 修复（见步骤 6）。

### 4. 输出审计报告

报告同时输出到对话和落盘。落盘路径：`openspec/.td-state/audits/<YYYYMMDD-HHMMSS>-<scope>.md`。按 `references/audit-report-template.md` 的「报告模板」节输出（Scope + 主基调对照表 + 发现的问题 + 建议的下一步动作）。

落盘后同步更新 `openspec/.td-state/audit-history.yaml`，追加一条本次 audit 记录（格式见 `references/audit-history-template.md`）。

**null 语义**：`audit-history.yaml` 不存在 → 本步骤创建文件并写入首条记录；`audits/` 目录不存在 → 同步创建。

### 5. 问题落池（可选）

先做适用性判断，再决定是否询问：候选资格的权威判定见 `todo-pool` 的「落池条目」子流程的「候选资格判定」节——落池条目必须是 backlog 候选（想做、用户认可、但暂不排期的开发工作）。报告"建议的下一步动作"中不满足候选资格的（如已交付内容的验收/验证手段）**不适用 → 直接跳过，不向用户询问**；只对满足资格的条目（非严重问题、暂不立即修复的后续事项）问："要不要把这些记进 `openspec/todo.md` 待办池？"

用户同意 → 触发 `todo-pool` 的「落池条目」子流程；拒绝或没有满足资格的条目 → 跳过，不强制。

### 6. 触发修复

**存疑路由与完整修复表（严重问题类型 → 触发的 constraint 变体）见 `references/repair-routing.md`（单一事实源）**。本节只持一条硬结论：存疑发现**不进修复表**——先向用户求证，确认成立后按对应行触发，不成立则仅记录；agent 不替用户拍板存疑发现是否成立（`constraints` 的 `references/human-in-loop.md` 语义）。"局部最优但全局失调"必须由总体设计部判断（判定语义见 `references/repair-routing.md`）。

### 6b. 会话过程诊断（条件触发）

`td-system-audit` 对照 artifact（产物真值），答不了"过程怎么跑偏"。**仅限**用户要求解释"为什么贵 / 为什么重复 / 哪个 skill 没触发 / 计划被忽略"时触发，不预载：用 harness 暴露的会话工具定位会话并读 transcript（不硬编码平台名；工具不可用或各 harness 无法通用表达 → 塌缩为"不做"），每条 finding 引 `path:line` + ≤200 字符引文，无 `path:line` 无 finding；只报告不改流程，修复走步骤 6。

### 7. 修复后重跑 audit 闭环

严重问题修复完成后**重跑同一 scope 的 audit**，确认：之前的严重问题已消除；修复动作没引入新的"局部优化制造全局失调"。

重跑最多 3 次。3 次后仍有严重问题 → 触发 `constraints` 的 `references/human-in-loop.md`，让用户介入决定如何处理（继续修复、调整 scope、或接受残留风险）。

不重跑 = 闭环没合，问题可能换形式回来。

## Guardrails

- audit 的定位是"总体设计部的周期性自检"，不是找错问责——语气要建设性
- audit 报告必须包含"建议的下一步动作"，不只是"你这里错了"
- **频率纪律**：实际执行 audit 频率不超表 3（表 3 见 `field-assessment/references/audit-frequency.md`；tier-medium 的 current-change 按关键链任务粒度触发是合法频率）——"建议动作本身不限频，实际执行频率不超表 3"。信号触发（用户表达"感觉最近推进不顺利"、关键链缓冲被压缩 2 次以上，触发来源为使用态 LLM 判读本 skill description 与 `executing-plans` 步骤 1）与步骤 7 的修复闭环重跑**不受此限**——过频会变成形式主义
