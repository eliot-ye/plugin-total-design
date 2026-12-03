# 使用态 LLM 视角审核报告：change-scope × tier 判断与依赖操作

- **审核对象版本**：plugin-total-design @ `develop`（HEAD 3a490f5），审核范围 = `skills/` 内 change-scope 与 tier 的判断（判读落点）+ 其依赖操作（依赖这些判断的 skill 步骤）。
- **审核依据**：`docs/explanation/review-standard.md`（四维度 + 使用态 LLM 视角检查面）。
- **日期**：2026-11-27。

## 使用态 LLM 视角检查面

**触发语义**：change-scope / tier 都不是 skill 名，而是判读结果——使用态 LLM 通过 `field-assessment`（profile × tier）与 `td-propose` 步骤 7 / `td-apply` 步骤 6.3（change-scope）获得。description 无歧义、无重叠冲突。✅

**正文自包含性**：判读落点的锚点（`td-propose` 步骤 7、`td-apply` 步骤 6.3、`field-assessment/references/identification-flow.md`）均存在且可 grep 验证。⚠️ 一处指针指向"判据所在位置的宿主"而非"判据本身"（见 F1）。

**入口链**：不涉及 slash 命令转发（本审核对象是判读与依赖操作，非命令入口）。✅

## 维度 1：逻辑冲突

### 1.1 强度单一事实源（tier）——通过
- tier 强度（表 1 wip-limit 5/4/3、critical-buffer 20/35/50、表 3 audit 频率）只在 `strength-matrix.md` + `audit-frequency.md` 定义；`wip-limit.md`/`critical-buffer.md`/`tier-*.md` 均**引用**表 1/表 3 而非重述数值，无写死冲突。✅

### 1.2 权威流程单一编排（change-scope 判据落点）——**违反**
- `td-apply/SKILL.md:60`：「重判 change-scope（**判据见 `requesting-review` 第 5 节**）」。
- 但 change-scope **判据**在 `td-propose/SKILL.md:236`；`requesting-review/SKILL.md:167` 明确「判据本身见 `td-propose` 步骤 7」，第 5 节只持有**查节映射**。→ `td-apply` 步骤 4 指错位置，判据落点单一事实源被这一处引用破坏。
- 同类轻微：`requesting-review/SKILL.md:200`「判据与 proposal review 同源，见第 5 节」——两跳指针（第 5 节→步骤 7），可直接指步骤 7。

### 1.3 跨 skill 触发/引用一致性（三层防护 vs 实测层）——**违反（正交化残留缺口）**
- `td-apply/references/change-point-classes.md:3`：「命中触发条件即进入 caller impact **三层防护**：前馈层（propose 预判标注）+ **实时层（apply 侧 caller 实测）** + 校验层（方案 review 校验）」。
- 但 `td-apply/SKILL.md:72` 实测层是 **tier 分层**：`tier-small` = 提醒（默认跳过）。
- 结论：**tier-small 项目里命中触发条件的 change（change-scope=medium/large），其实时层（实测）默认跳过**。1.20.x 宣称 change-scope 轴「堵住大 change 进小系统只获轻量 review 的缺口」——只堵了**校验层/收尾深度**（方案 review、收尾 review 已按 scope），**实测层仍按 tier 门**。三层防护在 tier-small 下只兑现前馈层（+scope-large 时校验层），正交化不完整。

### 1.4 数字一致性——通过
- tier 阈值（200+/20–199/<20）只在 `identification-flow.md:32-34` 单点定义；账本 tier 分层、audit 频率、复盘深度均引用而非重述。✅

## 维度 2：语义重复 / 模糊

### 2.1 未定义术语——**违反**
- `td-propose/SKILL.md:236` 用「**净修改面** ≤10 文件 / >10 文件」作 scope-small/medium 边界，但「净修改面」全文无定义（仅此一处出现），未说明计数口径（新增+修改？净增？含测试？）。使用态 LLM 无法一致判此阈值。

### 2.2 判据计数来源未标注——**违反（轻微）**
- `td-propose/SKILL.md:236`「跨 N 分系统」未指明计数来源；`change-point-classes.md:7` 已明确「proposal 影响评估的受影响分系统 ≥ 2」。判据应复用该来源但未显式写。

### 2.3 理由表述与查节映射不符——**违反（轻微）**
- `td-apply/SKILL.md:43`：「否则 propose 阶段的方案 review 查『caller impact 完备性』时对的是一个本可不填的节」。
- 但 `proposal-review-checklist.md` 的 **D 节（caller impact 完备性）是 scope-large only**；scope-medium 的方案 review 不查 D。→ 该理由对 scope-medium 不成立（只对 scope-large 成立）。

### 2.4 收尾 review 深度缺回退——**违反（轻微）**
- `requesting-review/SKILL.md:200`「scope-medium / scope-large 按全部任务 `风险` 最高档」，未定义 tasks 全无 `风险` 字段时的回退（第 1 节有「无风险字段→medium」回退，第 6 节无）。

### 2.5 子系统触发条件双处表述——通过（已委派权威）
- `identification-flow.md:42`「当识别出有明显分系统边界时，触发子系统独立定 tier……以 `subsystem-tiering.md` 为权威」——已显式委派，`subsystem-tiering.md:7` 持权威触发条件。✅（仅提示：identification-flow.md:40「升级到 tier-medium」与 subsystem 触发同源，属层次观归位，非冲突。）

## 维度 3：可精简

- 无重大仪式性内容。change-scope 判据在 `td-propose` 步骤 7 与 `requesting-review` 第 5 节的分工（判据 vs 查节映射）合理，未重复展开。✅

## 维度 4：开发态描述内容

- `agents-md-hygiene` 的 `AGENTS.md` 提及属**对象性豁免**（操作对象），非泄漏。其余 skill/references 无 `AGENTS.md`/`CLAUDE.md`/`Superpowers`/`total-design:` 残留。✅

## 问题清单（按类别）

**A. 逻辑冲突（维度 1）**
| # | 严重度 | 位置 | 问题 |
|---|---|---|---|
| F1 | critical | `td-apply/SKILL.md:60` | change-scope 判据落点指错（指向 `requesting-review` 第 5 节，判据实际在 `td-propose` 步骤 7） |
| F2 | warning | `change-point-classes.md:3` × `td-apply/SKILL.md:72` | 三层防护的实时层（caller 实测）在 tier-small 被跳过，正交化残留缺口 |
| F3 | nit | `requesting-review/SKILL.md:200` | 判据两跳指针，可直接指 `td-propose` 步骤 7 |

**B. 语义模糊（维度 2）**
| # | 严重度 | 位置 | 问题 |
|---|---|---|---|
| F4 | warning | `td-propose/SKILL.md:236` | 「净修改面」术语未定义、计数口径不明 |
| F5 | nit | `td-propose/SKILL.md:236` | 「跨 N 分系统」计数来源未标注（应复用 proposal 影响评估） |
| F6 | nit | `td-apply/SKILL.md:43` | 理由表述与 D 节 scope-large-only 不符 |
| F7 | nit | `requesting-review/SKILL.md:200` | 收尾 review 深度缺「无风险字段」回退 |

**C. 语义重复/模糊（维度 2，无违反，仅观察）**
- `identification-flow.md:40` 升级 tier-medium 与 subsystem 触发同源，属层次观归位（非冲突）。

## 一句话风险评估

> 本次全局再审核的 blast radius = 判读落点 3 处（td-propose 步骤 7 / td-apply 步骤 6.3 / field-assessment 识别流程）+ 依赖操作 6 处（方案 review、收尾 review、caller impact 必填、caller 实测、6.2 集成验证、6.4 audit）；最大风险是 **F1 判据落点单一事实源被破坏**（使用态 LLM 按 `td-apply` 步骤 4 重判时会读到一个不持判据的章节），次为 **F2 正交化残留缺口**（tier-small 下大 change 的 caller 实测层缺失）。

---

# 修复记录（2026-11-27，用户确认后执行）

前置门已走：`## 依赖图谱与分析`（步骤 1–6，见会话内产出）→ 修改方案经用户确认 → 编辑 → 回访验证。

## 实际改动（5 处 / 4 文件，5+5 行，局部指针/注记级）

| # | 文件 | 改动 |
|---|---|---|
| F1 | `td-apply/SKILL.md:60` | 判据指针 `requesting-review 第 5 节` → `td-propose 步骤 7` |
| F3 | `requesting-review/SKILL.md:200` | 两跳指针改为直接指 `td-propose 步骤 7` |
| F4 | `td-propose/SKILL.md:236` | 「净修改面」补自包含定义（新增+修改−删除，排除测试/文档/配置） |
| F5 | `td-propose/SKILL.md:236` | 「跨 N 分系统」补计数来源（= proposal 影响评估，与触发条件口径一致） |
| F6 | `td-apply/SKILL.md:43` | 理由显式标注 D 节仅 scope-large 查 |
| F7 | `requesting-review/SKILL.md:200` | 收尾 review 深度补「tasks 全无风险字段→按第 1 节 medium」回退 |
| F2 | `change-point-classes.md:3` | 三层防护表述对齐既有 tier 门（实时层执行强度按 tier 分层） |

## 回访验证（四维度复核）

- **维度 1 逻辑冲突**：change-scope 判据单一事实源 = `td-propose` 步骤 7；全仓库 4 处判据引用全部指向该处或显式区分判据 vs 查节映射（`proposal-review-checklist:3`）。`requesting-review 第 5 节` 只保留查节映射语义。**零残留** ✅
- **维度 2 语义模糊**：「净修改面」定义自包含（全文仅此一处使用）；「跨 N 分系统」计数来源已标注；收尾 review 回退已补。**已消解** ✅
- **维度 4 开发态泄漏**：被改 4 文件 grep `AGENTS.md`/`CLAUDE.md`/`Superpowers` = **零命中** ✅
- **实际影响范围**：4 文件 5+5 行，无新增跨 skill 引用 → blast radius 与预估一致（td-apply 约 11 引用 / td-propose 约 12 引用，未扩大）✅
