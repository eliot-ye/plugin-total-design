# 修复前审：review 缺陷处置的拍板权（2026-12-23）

## 审核对象与依据

- 对象：`total-design` @ `32996ac`（`develop`），skills/ 全树
- 依据：`docs/explanation/review-standard.md`（使用态 LLM 四维审核）
- 触发：用户项目实证教训——review 报告的处置建议被 agent 当作用户已拍板的事实

## 教训原文（用户项目实证）

某 change 的第二轮 review 把 N7（Stop/Play 管道优先级缺陷）标为「已修复」，理由是 design.md 已声明「不修、移出范围记 todo」。实际是**第一轮 review 后 agent 自封拍板**写了该处置——复审 subagent 核对的是「交付物是否自洽实现声明的处置」，在其职责内判「已修复」是对的；错在喂给它的核对基准（声明本身未经用户拍板）。缺陷因此漏网。

两层教训：

1. agent 不得对 review finding 的 scope 级处置（修 / 移出范围 / 记 todo / 降级）自封拍板
2. review 机制只能验证「声明与实现一致」，不能验证「处置决策该不该做」——这是机制的正常边界，**不是**要改的地方

用户拍板：该缺陷在后续 change 中以 D8 + task 3.4 + spec 新 requirement 收编。

## 覆盖检查（改动前）

**已有的闸（未被触发，不是漏洞）**：

- `todo-pool` 落池条目入口契约：本就要求「调用方已征得用户同意」——落池动作有用户闸
- `human-in-loop` 必停第 4 类：但触发条件是「修复/改动**波及** change 之外的代码或系统」——读的是**影响面**；一个「把缺陷移出 scope」的**处置决定**不直接命中

**两个真实缺口**：

1. `human-in-loop` 必停六类没有「review 缺陷处置」这个类——agent 把处置当执行层结论自封拍板，现有类目拦不住（主因落点）
2. `review-anti-patterns.md` 10 行防自欺清单没有「处置建议当拍板」这一行（该表已有 park 隐蔽形态行，正是它的职责域）

**明确不动**：review 机制本身——复审核对「实现与声明处置一致」是它的职责，不给 reviewer 加「核对处置正当性」的义务；`td-apply` 也不动（规则权威在 `human-in-loop`，按节名引用自动生效）。

## 依赖图谱分析（前置门）

**出边 / 入边**（`skills/` 全树 grep 逻辑名）：

- `human-in-loop.md`：出边 = 无 skill 逻辑名（只提同目录 refs 与命令名）；入边 = `constraints`（承载）+ `td-apply` / `executing-plans` / `td-propose` / `td-explore` / `td-system-audit` / `test-driven-development` / `systematic-debugging` / `requesting-review` / `review-execution.md` 等十余处，**全部按节名引用**（「必停场景」节 / 「推荐项判据」节 / `Ruling:` 形态）
- `review-anti-patterns.md`：出边 = `td-apply`（既有边）；入边 = 唯一加载点 `requesting-review/SKILL.md:86`（含「10 条」计数，行数不变则无需联动）

**热点与边界**：触及热点 `constraints`（入边 14）的一份 ref，但不改 `constraints/SKILL.md` 本体、不触 `field-assessment` 表 1/2/3 强度值（新增的是基线类，叠加规则不动）；0 个契约层文件被改；`extensions/` grep 零命中，平台装配层无联动。

**风险评估（预）**：blast radius 是 2 个 skill（`constraints` / `requesting-review`，各改一份 references），其中 0 个是契约层，最大风险是必停基线加类被泛化成「凡处置必停」——措辞限定「不处置类」+ 既有判定优先级（必停优先、直接推进是补集）已防滥用。

## 方案与执行记录

### E1｜`human-in-loop.md`：必停场景新增第 6 类

> 6. **review 判出缺陷的「不处置类」结案**：移出 change scope、降级延后、park 到 backlog、标「不修」——review 报告的处置建议不是用户拍板，agent 不得自决；移出 scope 同时命中第 4 类

原 audit 类（原第 6 类）顺延为第 7 类；「第 1–5 类通用基线」→「第 1–6 类」。

### E2｜`review-anti-patterns.md`：删一行换一行（条数仍 10）

删第 6 数据行（「记进 tasks.md「已知问题」节了，不阻塞」——与第 5 行「拿 warning 规则豁免 critical」语义重复，其独立句已被 `requesting-review/SKILL.md:86` 的「"记录下来"≠"已处置"」兜底），换入：

> | "这条缺陷移出 scope 记 todo，不用问用户" | 移出 scope / 降级 / park 等「不处置类」结案是 scope 级决策——review 报告的处置建议 ≠ 用户拍板，agent 自决 = 越权（`constraints` 的 `references/human-in-loop.md` 必停场景）；把建议当已拍板事实去核对，review 就成了越权背书 |

### 计数引用同步（第 1–5 类 → 第 1–6 类）

| 文件 | 处数 |
|---|---|
| `skills/field-assessment/references/strength-matrix.md` | 4 行 / 5 处 |
| `skills/field-assessment/references/profile-brownfield.md` | 1 |
| `skills/executing-plans/SKILL.md` | 1（必停基线枚举同时补第 6 类名称，并删去冗余计数引用） |

### 执行记录（与预估的偏离，如实记录）

1. **编号方案偏离**：原方案把新类插成第 5 类。执行前全量 grep 发现 `td-propose/SKILL.md:75` 引「必停场景 5」= 置信度低——插成第 5 类会破坏该引用。改为**新类第 6、置信度低保持第 5、audit 顺延第 7**，`td-propose` 零改动。
2. **blast radius 回访**：预估 2 个 skill / 实际 4 个 skill（`constraints` / `requesting-review` / `field-assessment` / `executing-plans`）。增量全部是**基线计数引用**（「第 1–5 类」），属于基线类扩展的必然同步，非设计变化。0 个契约层。
3. **守恒账**（vs `32996ac`）：五个文件合计净 +22 字符（`human-in-loop` −16 / `anti-patterns` +32 / `executing-plans` +6 / `strength-matrix` ±0 / `profile-brownfield` ±0），删除项：类 4 括注、强度叠加两段合并、强度句与第 7 类句压缩、编号例句精简、`executing-plans` 超估时句压缩。

## 四维复核

| 维度 | 结论 |
|---|---|
| ① 逻辑冲突 | 强度单一事实源保持（基线计数 3 文件同步）；`td-propose:75`「场景 5」仍有效；图谱 110 条出边无变化 |
| ② 语义重复 / 模糊 | 新类与第 4 类是不同判定维度（影响面 vs 处置决定），仅交叉引用不展开；新反模式行与 spec/YAGNI park 行职责不同（引用权威不改 vs 谁有权拍板） |
| ③ 可精简 | 净 +22 字符，无仪式性内容 |
| ④ 开发态泄漏 | 新文本零命中 AGENTS.md / 平台名 / 调用方清单 / 编辑指令 |

## 验证

- `node scripts/gen-dependency-graph.mjs --check` → ✓ 18 skill / 110 出边一致
- `node tests/run-all.mjs` → ✓ 全部断言通过（预算 Σ SKILL.md 86% / Σ 满载 refs 85%，与改动前持平）
- `grep 第 1–5 类` → skills/ 零残留（CHANGELOG/archive 历史记录未动）
- 防自欺清单行数 → 10（SKILL.md:86 的「10 条」计数仍准确）

## 防复发 / 回访验证

- 下次 review 处置类 finding 时，验证：agent 是否以「已拍板」语气落账（应有用户确认记录或停车呈报）
- 若后续再增删必停类，检查点：`grep -rn "第 1–[0-9] 类\|第 [0-9] 类\|必停场景 [0-9]" skills/` 全量同步
