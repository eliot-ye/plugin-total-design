# 审核报告：重量削减（可删清单）2026-12-25

> **审核对象**：total-design v1.25.2 + 本轮两个 commit（`a5945af` 闸门/审核标准、`99d3bc5` 现判流程拆分）。
> **读者**：维护者。本报告是「审核 → 修复」循环的输入，不是修复本身。
> **口径**：字符数 = 该 span 在 Markdown 源中的字符数（`awk 'NR>=a&&NR<=b' <file> | wc -m` 可复算），不含换行；闸门数字用 `node scripts/measure-assets.mjs gates` 复算。

## 1. 覆盖度（先声明边界）

| 范围 | 覆盖方式 |
|---|---|
| 约束层（`constraints` + 5 份 references） | 逐字通读 |
| 配置层（`field-assessment` 正文 + 12 份 references） | 逐字通读 8 份；`tier-medium` / 3 profile 只核锚点行 |
| 契约层（7 个 td-* + 其 references） | 逐字通读 6 个 SKILL + 部分 refs（由子代理逐行读 28 个文件，本报告只收本 agent 逐字复核过的条目） |
| 行为层（6 个 skill + 其 references） | 逐字通读 4 个；`requesting-review` / `test-driven-development` 部分 |
| `system-engineering`、`todo-pool`、`agents-md-hygiene` | 部分（「服务的主基调原则」节 + 被引用锚点） |
| `docs/explanation/review-standard.md` | 逐字通读（审核标准的自检） |

**未覆盖**：`commands/`（薄模板，无判据）、`hooks/`、`extensions/`。

## 2. 前置检查面

- **触发语义**：18 个 description 无同形触发词冲突；`td-explore` / `td-propose` / `td-apply` 三者边界由 `td-explore` 的「优先路由到这里」与 `td-propose` 的「需求不清晰到可以 propose」两侧夹住，可判。**通过**。
- **正文自包含性**：本轮已把「锚点是否真实存在」机器化（`tests/test-anchors.mjs`）。审核中发现 1 处死链（见 D1），已修并验证断言能抓到它。
- **入口链**：8 个命令 → 同名 skill 转发无缝；`td-list` 只读例外仍成立。**通过**。

## 3. 四维度结果

| 维度 | 结果 |
|---|---|
| ① 逻辑冲突 | **1 处**：`td-archive` 写「三个后续接力」但步骤 5 只有 5.1 / 5.2（第三件 TODO 勾选落在步骤 4 内）。见 D2。其余强度表述与 `strength-matrix` 表 1/表 2/表 3 一致。 |
| ② 语义重复 / 模糊 | **主要残留**：契约层与行为层普遍存在「SKILL 越界复述 ref 的判据正文」——12 条候选里 5 条在 SKILL 侧，且各自文件已声明「本步只持检查项」。见 §4 A。 |
| ③ 可精简 | **1,968 字符净删 + 552 字符可收敛为指针**。逐字重复的段落只有 1 处（64 字符），冗余形态是「同一条规则在两个文件各展开一遍」，不是复制粘贴。 |
| ④ 开发态泄漏 | 0。`scenario-test-map-template.md:5` 的「由 td-apply 步骤 2 验证…」曾被判为调用方清单，复核后保留——它告诉产出方「这份账本会被机械校验」，改变产出行为。 |

## 4. 可删清单

### A. 净删除（18 条，1,968 字符）

| # | 文件:行 | 原文片段（逐字） | 字符 | 判定 | 删后风险 |
|---|---|---|---|---|---|
| A1 | `constraints/SKILL.md:32-34` | `## 如何被引用` 整节 | 153 | 重复于 `:18`（触发路径）+ `:24-30`（映射表） | 无 |
| A2 | `td-init/SKILL.md:22` | init 是"把系统的工作方式先立起来"——… | 90 | 仪式性（无动作；步骤 2–5 已定义 init 做什么） | 无 |
| A3 | `td-init/SKILL.md:26` | 多人协作的 git 边界…是总体设计部视角的工程决策 | 85 | 重复于 `:67`「**为什么**」段（同一条论证，步骤 3 处是使用点） | 无 |
| A4 | `critical-buffer.md:9` | 来自 Goldratt 的约束理论（TOC）和关键链项目管理（CCPM）… | 110 | 重复于 `:7`（瓶颈识别须总体设计部视角） | 无 |
| A5 | `delay-decision.md:7` | 来自精益软件开发的"延迟决策"原则（Poppendieck）… | 120 | 重复于 `:5`；操作性定义在 `:15` 表 | 无 |
| A6 | `delay-decision.md:67-71` | `### 示例：探索阶段场景` 整节 | 380 | 重复于 `:15-16` 表 + `:36-42`「延迟不等于拖延」 | 无（`td-explore` 侧有同义判据） |
| A7 | `delay-decision.md:73-78` | `## 触发时 agent 应做的事` 第 1–3 项 | 150 | 重复于 `:13-16` 表；第 4 项（design.md 标注格式）保留 | 无 |
| A8 | `retrospective-fields.md:5-7` | `## 落点` 整节 | 111 | 重复于 `td-archive/SKILL.md:51`（该步已声明「本步只持落点」） | 无 |
| A9 | `repair-routing.md:5-7` | `## 存疑路由` 整节 | 127 | 重复于 `td-system-audit/SKILL.md:79`（该步已声明「只持一条硬结论」） | 无 |
| A10 | `proposal-required-sections.md:30` | 四判据与…共用同一组判据，措辞冲突时以本文件为准。 | 89 | 同文件内重复仲裁（`:3` 已有同义句） | 无（仲裁仍在 `:3`） |
| A11 | `systematic-debugging/SKILL.md:65` | **回路闭合归位**：Phase 4 的"加回归测试"是反馈控制回路的闭合动作… | 84 | 仪式性归位段（强制在 Phase 4 与门 4 第 3 项已写死） | 无 |
| A12 | `systematic-debugging/SKILL.md:69` 首句 | 证据不是仪式——它是让"我懂了 / 修好了"能被另一个人独立核对的凭据… | 62 | 动机论证（同段后半「门只堵后者」保留） | 无 |
| A13 | `verification-before-completion/SKILL.md:72` 列表 | 列出验证命令、实跑、检查输出、evidence-based 声明、失败触发… | 50 | 重复于第 1–5 节标题；保留「边界验证也走 1–5 节流程」 | 无 |
| A14 | `precheck-gates.md:44-46` | `### 按需触发的 constraint` 整节 | 160 | 重复于 `td-apply/SKILL.md:52`（且本文件范围已被限定为「六项检查」） | 无 |
| A15 | `executing-plans/SKILL.md:25` | **checkpoint 的呈现形态：默认静默过门，只在命中真必停时才打断用户。** | 42 | 重复于 `:19`（8 行前同一句） | 无（`:19` 与 `:27` 都在位） |
| A16 | `writing-plans/SKILL.md:70` | 与 `field-assessment` 配合：子系统独立定 tier 时的切分规则见上方「工作方式」节… | 121 | 重复于 `:47`（同一条权威路径，`field-assessment` 那半句删后 `:47` 仍带路径） | 无 |
| A17 | `multi-agent-orchestration.md:20` 括号 | （把"任务真的可并行、改动落点不重叠…"落成可逐项判定的检查） | 80 | 重复于 `:15-18` 四条条件；保留「并行是否值得扩大仍由 brooks-law 主导」 | 无 |
| A18 | `td-explore/SKILL.md:57` 尾句 | 矛盾在 `/td-propose` 步骤 6.a 被承接，未解决者由 `td-archive` 步骤 3 暴露… | 61 | 重复于 `brainstorm-protocol.md:26` | 低（承接链只剩 protocol 一处，而 `:51` 已指其为单一事实源） |
| A19 | `td-explore/SKILL.md:70` 尾句 | 本节只列五点维度与"按命中的 profile 变体调侧重"的指向。 | 33 | 仪式性 meta（上一句已给同一指向） | 无 |

### B. 收敛为指针（2 条，−552 字符，需改写）

| # | 文件:行 | 现状 | 收敛后 | 省 |
|---|---|---|---|---|
| B1 | `td-propose/SKILL.md:123-129` | 锚点行 + 代码块 + 仲裁 + 保守降级，与 `change-scope-criteria.md:23-35` 逐句重复 | 一行指针（`references/change-scope-criteria.md`「落 scope 机械锚点行」节） | 166 |
| B2 | `td-archive/SKILL.md:43-45` | 三条检查项各自复述 ref 的判据正文（Verdict 三态 / `unisolated-self` 合法降级 / 三类收敛路径） | 三条检查项只留检查名 + 「缺项不放行」 | 386 |

**合计：2,520 字符**（A 1,968 + B 552）。执行后 `Σ SKILL.md` 63,544 → ~61,024（86% → **82%**），`Σ 满载 refs` 72,502 → ~71,100（83% → 81%）。**距 80% 线仍差约 1,800 字符，需再一轮。**

## 5. 审核中发现的两个缺陷

### D1（已修）`td-archive` 指向不存在的 ref

`td-archive/SKILL.md:82` 原写「重判策略与写回见 `references/persistence.md`」——裸路径解析到 `td-archive/references/`，而 `persistence.md` 在 `field-assessment/references/`。**`tests/test-anchors.mjs` 当时漏判**：解析器对裸文件名有「跨 skill 兜底」。

**修复**：① 路径补属主（`field-assessment` 的 `references/persistence.md`）；② 断言去掉跨 skill 兜底——裸文件名只在本 skill 内解析，跨 skill 必须显式写属主。已验证：把路径改回裸形式，断言即失败。

### D2（待决）「三个后续接力」但只有两个

`td-archive/SKILL.md:78` 写「必须顺序触发**三个**后续接力」，步骤 5 只列 5.1（profile/tier 重判）、5.2（audit 频率）；第三件（归档成功后 TODO 子项勾选）在步骤 4 的 `:68`，不在编号体系内。该不一致至少自 v1.25.2 存在（`git show v1.25.2:skills/td-archive/SKILL.md` 同）。

两个方向：① 把 `:68` 提为 5.3（保留「三个」，把 TODO 勾选纳入接力编号）；② 改「三个」为「两个」并在 `:78` 点名第三件在步骤 4。**这是行为顺序决策，不由审核单方面定。**

## 6. 一个需要你拍板的风格项

`test-driven-development/SKILL.md:9-11` 的「服务的主基调原则」节是行为层里唯一**不带动作约束**的一节（原则标签 + RED/GREEN 的定性/定量映射，不产生判据，87 字符）。AGENTS.md 规定该节对行为层是**可选**。删则与其余 5 个行为层 skill 风格不一致，留则与「决策锚点」判据不一致。**建议整批统一（要么全删行为层的该节，要么保留并补动作约束）**，不宜只动这一处。

## 7. 可删清单（维度 3 的强制产出）

本次审核的可删项即 §4 A 的 19 条与 §4 B 的 2 条，合计 2,520 字符；无其它可删项。

按「决策锚点」判据逐条检查过、**判定为留下**的候选（供下一轮复核，不计入可删）：

- `yagni-ladder.md:68-73`「不做的事」——含防误用否定（「不把 never-cut 清单里的东西当可懒项裁掉」），删会丢负向边界。
- `critical-buffer.md:46-48`「层次观归位」——真规则（按子系统层次标注关键链），非复述。
- `verification-before-completion/SKILL.md:11` 与 `:66`——`:66` 反向指向本节展开论点，单删一侧会留下悬空指针。
- `requesting-review/SKILL.md:64` 与 `proposal-review-checklist.md:63`——删需连带改别处的射程表述，属改写不属净删，留待下一轮整批处理。
- `td-system-audit/SKILL.md:10`、`td-propose/SKILL.md:10` 等 H1 定位句——单句定位，删会造成跨 skill 风格不一致；若要删须整批。
- `executing-plans/SKILL.md:75` 尾句——实施 subagent ≠ 评审 subagent 是防自评闸门，在派发点重复一次有防呆价值。

## 8. 风险评估

**本次审核的 blast radius 是 12 个 skill（约束层 1 + 配置层 1 + 契约层 5 + 行为层 5），其中 5 个是契约层；最大风险是 A8 / A9 / B2 三条把 ref 侧判据正文删掉后，若 SKILL 侧那行在未来被改写成「见 ref」，该判据会**双失**——因此执行时须同时把「本步只持 X」的声明当作不可删的护栏保留。**

## 9. 执行记录（2026-12-25，执行于本报告之后）

已执行 A 的 18 条（**A6 在执行前撤回**）+ B 的 2 条 + D2。

**A6 撤回理由**：`brainstorm-protocol.md:56` 把 `delay-decision.md`「示例：探索阶段阶段场景」节当作 explore 阶段的权威判定路径引用。删掉该节会断链，而它承载的 explore×delay 交互（可逆不阻塞 propose / 不可逆继续收集信号）在「区分两类决策」表里没有等价表述。**审核时的「重复」判断错在只比较了文字，没有核对该节的消费方。**

**执行中追加的两处修复**：

- `td-init` 的「服务的主基调原则」节删段后只剩两个原则标签——正是维度 3 点名的**不合格形态**（合格 = 声明服务的原则 + 约束的动作）。已补回一行动作句（原文两段 175 字符 → 120 字符）。
- `constraints/SKILL.md` 删末节后缺文件尾换行，已补。

**D2 处置**：取方向 ②——`td-archive:78` 改为「两个后续接力（5.1 / 5.2；归档成功的 TODO 子项勾选在步骤 4 内完成，不在本节）」，执行顺序不变。

**结果**（`node scripts/measure-assets.mjs gates`）：

| 指标 | 削减前 | 削减后 | 占用 |
|---|---|---|---|
| Σ SKILL.md | 63,565 | **62,489** | 86% → **84%** ✓ |
| Σ 满载 refs | 72,502 | **71,645** | 83% → **82%** ✓ |
| 满载 max（td-propose） | 19,471 | **19,258** | 89% → **88%** ⚠ |
| 入口税 | 11,688 | 11,688 | 87% ⚠ |
| 运行时资产合计 | 136,067 | **134,134** | −1,933 |

四道 ⚠ 降到两道。这是本仓库历史上第一次净删除。

**仍未收敛的两道**：满载 max 19,258（td-propose 的 6,501 正文 + 7 份 refs 12,757）与入口税 11,688（其中 strength-matrix 3,306 + identify 1,340 是判据本体，不可削；可削的是 system-engineering 2,243 的复述段与 profile/tier 变体的解释段）。下一轮目标：这两道各降 5%。


## 10. 第二轮执行记录（2026-12-25，同日）

目标：让剩下两道 ⚠（满载 max 19,258 / 入口税 11,688）各降 5%。已执行 19 条，合计 **−1,404 字符**。

| 类 | 条目 | 字符 |
|---|---|---|
| 归位装置（system-engineering） | :50 闭环列举 245 + :70 归位锚点 64 + :64 呈现纪律括注 37 | 346 |
| 跨文件重复声明 | `strength-matrix:65` 表 3 指针（:63 已有）50、`constraints:18` 触发路径（:22 已有）79 | 129 |
| 调用方职责描述 | `proposal-required-sections` 的「执行语义」节（archive/apply 怎么用本字段，产方不需要） | 250 |
| | `scenario-test-map-template:5` 尾句（apply 步骤 2 / 6.1 怎么校验） | 90 |
| 重复清单 | `proposal-required-sections` 5 字段与 `tier-large.md` 逐条重复 → 只留清单 + 一处指针 | 230 |
| 理论渊源 | `brooks-law:7` 前半（原话 + 结构性事实，:5 与规则 1 已各有一份） | 110 |
| 标签句 / meta | `tier-medium:11` 首句 50、`tier-small:13` 10、`field-assessment:13` 20、`agents-md-hygiene:15` 35 + `:79` 27、`proposal-required-sections:3` 100 | 242 |
| 路由复述 | `proposal-required-sections:83`（三条指向，上文各 bullet 已给） | 120 |

**结果**：

| 指标 | 第一轮后 | 第二轮后 | 占用 |
|---|---|---|---|
| Σ SKILL.md | 62,489 | **61,999** | 84% → **83.8%** ✓ |
| Σ 满载 refs | 71,645 | **70,731** | 82% → **81.5%** ✓ |
| 满载 max | 19,258（td-propose） | **18,651（td-apply）** | 88% → **84.8%** ✓ |
| 入口税 | 11,688 | **11,261** | 87% → **84.0%** ✓ |
| 运行时资产合计 | 134,134 | **132,730** | 两轮累计 −3,337 |

**四道闸门全部退出 ⚠ 区。** 满载 max 的瓶颈从 td-propose（19,471）转移到 td-apply（18,651）——削 td-propose 的 537 字符把天花板换了个人。

**⚠ 后续回归（须记录）**：上述「全部退出 ⚠」只在 `4d6e61c` 时点成立。后续 `347d6b1`（td-apply/references/completion-gates.md 新增 parked 勾选线）把 td-apply 满载推到 18,819（85.5%），`f156e1b` 收敛到 18,736（85.2%）并保持到 HEAD——满载 max 在本轮（v1.25.2..HEAD）范围内重新进入 ⚠ 区，该结论在 HEAD 不可复现。

**副作用（须记录）**：删掉 `system-engineering:50` 的闭环列举后，它的出边从 10 条降到 6 条（少了 `executing-plans` / `systematic-debugging` / `td-system-audit` / `verification-before-completion`），依赖图谱 110 → 105 条。**那 4 条边原本就是由「调用方清单」撑起来的**——删清单，边随之消失，图谱更接近真实的调用方向（是那些 skill 调 system-engineering，不是反过来）。
