---
name: td-archive
description: 完成后归档。触发场景：用户说"archive"、"wrap up"、"close out"、"这个 change 完成了"、"复盘"。
user-invocable: true
argument-hint: <change-name>
---

# td-archive

change 完成后归档。归档不是删除，是把"已完成的学习"沉淀下来。

## 依赖技能

- `system-engineering`
- `field-assessment`

## 服务的主基调原则

**系统工程主基调第 3 条：从定性到定量的综合集成。** archive 前的"实际 vs 预期"复盘（步骤 3）是综合集成循环的闭合动作。

**系统工程主基调第 2 条：总体设计部。** archive 后触发 profile 重新判读（步骤 5.1）是总体设计部的职责。

## 输入 - 要 archive 的 change 名。空则推导或问用户。

`$ARGUMENTS`

## 步骤

### 1. 激活主基调与配置层

三步序列，只注入强度、不做触发判断：

1. **`system-engineering`** — 主基调四条进入上下文。
2. **profile × tier 识别** — 调 `field-assessment`，判读 `$_TD_PROFILE` / `$_TD_TIER`，读入表 1 + 表 2 + 表 3（archive 需表 3 判 system-audit 频率触发）。会话内缓存。
3. **其余 constraint** — 只读强度值，不在本步判断——后续步骤据此判断触发与 tasks 合规。

### 2. 前置检查

**四项检查的判据正文全部见 `references/archive-precheck.md`（单一事实源）**；本步只持检查项与"缺一项不放行 archive"的判定：

- **tasks 全 done** — 未全 `[x]` → 不放行。
- **两层验证已跑** — change-level + 系统级（跨分系统边界），缺一层不算完成。
- **change 级收尾 review Verdict** — 读最新 review 报告的 Verdict 锚点行：`APPROVED` / `APPROVED_WITH_CHANGES` → 放行；`MUST_FIX_CRITICAL` 或无报告 → **阻塞**，提示回 `/td-apply` 步骤 6.3 修复或补做（scope-small 也不得跳过本检查）。缺报告且无法回溯 → 停下问用户是否重跑 6.3。
- **`reviewed-by:` 隔离标注** — `subagent`：须有逐字回传的报告原文支撑，否则视同编造 Verdict → **阻塞**并按 `requesting-review`「防编造 gate」回正；`unisolated-self`：合法降级，放行（判据是标注是否如实，不是有没有用 subagent）。缺该行 → 按「无 review 报告」同口径，阻塞。
- **`td-cut:` 标注收敛** — grep 本 change 改动代码的 `td-cut:`（约定见 `constraints` 的 `references/delay-decision.md`）：每条须已收敛（已升级实现 / 已进 `openspec/todo.md` / 用户确认接受为长期现状）；未收敛 → 停下问用户归哪类，不接受"留着不管"。

### 3. 强制"实际 vs 预期"复盘（硬步骤）

archive 之前**必须**在 change 里补一节"实际系统工程影响 vs 预期"。**五字段对照表、tier 分层、补充字段、模型验证展开、两个对照源全部见 `references/retrospective-fields.md`（单一事实源）**；本步只持落点与判定：

- **落点**：复盘节统一落在 **proposal.md**（tasks.md 不承载复盘；写错落点按落在 proposal 对待并搬移）。
- **tier 分层**：`tier-small` → 2 字段（实际影响分系统 + 预期行为模型验证）；`tier-medium` / `tier-large` → 全部 5 字段。
- **对照源**：proposal 的"系统工程影响评估"节（恒存在，主锚点）+ `openspec/specs/` 下相关分系统 baseline（有则用；无 → 跳过，不阻塞）。
- **补充字段**至少含：预期之外的副作用（后续 `/td-system-audit` 输入）、覆盖账本状态、需求权衡处置、原始需求陈述对齐。

没这一节，archive 拒绝继续——这是 `/td-system-audit` "实际 vs 预期"审计的数据来源，闭环必须闭合。

### 4. archive（含 sync）

```bash
openspec archive "<name>" --yes
```

`--yes` 跳过 CLI 确认提示——agent 运行环境通常非交互（stdin 关闭），不加此 flag 命令会在改动任何东西前 exit 1。CLI 侧确认语义（任务完成、spec 更新）已由步骤 2/3 的门禁承担。

`openspec archive` 做两件事：① 把 change 从 `openspec/changes/<name>` 移到 `openspec/changes/archive/YYYY-MM-DD-<name>/`（按归档日期落子目录）；② 自动把 change 产生的 spec delta sync 到主 spec。

**归档成功后 TODO 子项勾选** — 触发 `todo-pool` 的「勾选子项」子流程（传入本次归档的 change 名）。

**Purpose TBD housekeeping** — sync 主 spec 时 `## Purpose` 节会残留模板默认值 TBD（已知 sync 副作用），不能留到下次 audit。**检测（CLI ≥ v1.11）**：`openspec validate --specs` 报告仍携带 Purpose 占位符的 capability（默认 warning；命中以输出中的 warning 为准，不看退出码）→ 基于已归档 change 的 proposal「What Changes」节为该主 spec 补写一句话 Purpose，复检无残留。CLI < v1.11 → 按 `references/purpose-tbd-housekeeping.md` 的人工 grep 步骤执行同等检查与补写。

**归档完整性自证** — sync 后跑 `openspec validate --archived`（CLI ≥ v1.9，由 CLI 校验 `archive/` 下每个 change 的 tasks.md 全部 `[x]`）。通过 → 完整性有命令背书，不靠人工目测；不通过 → 本次或历史归档存在未完成任务混入，停下报给用户，不带病继续。CLI < v1.9（无此 flag）→ 跳过本自证，完整性由步骤 2 单独承担，不阻塞。

**全库结构校验（gate 收口）** — `openspec validate --all --json`：归档是契约层闭合点，全库一致性在此一次性校验。报出其他 change / 主 spec 的问题 → 提示用户，**不阻塞**但必须记录；报出本次归档引入的问题（如 sync 后主 spec 结构损坏）→ **阻塞**，修复后重跑。

### 5. archive 后接力动作

archive 是契约层的"闭合点"，必须顺序触发三个后续接力。

#### 5.1 profile/tier 重新判读

archive 完一个 change 后项目 profile 可能变化（greenfield 走到 maintenance，或 brownfield 进入大重构）。**强制重新调用 `field-assessment` 的 `references/identification-flow.md`「识别流程」节**重判 `$_TD_PROFILE` / `$_TD_TIER`；重判策略见同文件「### 4. 缓存判读结果」节的"重判策略"段，本节不重复。

新判读结果与步骤 1 缓存不同 → 更新会话缓存，并提示用户："项目状态已从 `<old-profile>` × `<old-tier>` 变为 `<new-profile>` × `<new-tier>`。后续 constraint 强度按新配置走。"一致 → 跳过提示，不打扰用户。

#### 5.2 system-audit 频率触发检查

archive 是"完成一个 change"的事件，正好对照表 3（system-audit 频率，见 `field-assessment/references/audit-frequency.md`）。

**持久化计数器** — 每次 archive 完成后读 `openspec/.td-state/archive-counter.yaml`，`count` +1 写回。格式见 `references/archive-counter-template.md`，文件由本步骤首次运行时按需创建。

**达阈值判定**（频率数字一律查表 3 的 project scope 列）：

- **`tier-small` / `tier-medium`** — count 驱动：`count` 为表 3 阈值的**整数倍**（count 累计不重置，恰好每第 N 次 archive 触发一次建议）。文件不存在 → 视为 `count: 0`，本事件 +1 后再判。
- **`tier-large`** — 时间驱动：`audit-history.yaml` 最近一条 `scope: project` 的 `timestamp` 距今 ≥ 表 3 阈值（数值见 `field-assessment` 的 `references/audit-frequency.md` project scope 列）。文件不存在 → 视为从未跑过 project audit，直接判达阈值。

达阈值 → **主动建议**用户跑 `/td-system-audit project`，不是强制——"按主基调第 2 条总体设计部职责，该周期性自检了"。两个文件均由本步骤首次运行时按需创建。

#### 5.3 WIP 释放检查

归档后活跃 change 数减少。若之前有因 WIP 限制阻塞的新 change，提示用户："WIP 释放了（当前活跃 `<n>` / 上限 `<limit>`），可以 `/td-propose` 之前想做的 X 了。"

## Guardrails

- **归档后只读**：`openspec/changes/archive/` 下的文件永远不修改
- archive 前必须验证 change 完整性（所有任务 done、所有 artifact 存在）
- 不要 archive 一个还在进行中的 change——有未完成任务时先问用户是继续完成还是放弃
