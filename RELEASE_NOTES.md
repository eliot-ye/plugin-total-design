# total-design v1.22.0 发布说明

> 面向使用态用户：本次为**多智能体编排 + scope 升级回路 + 协调成本换轴版**——`executing-plans` 新增 apply 执行期 subagent 编排正面配方、`td-apply` 补中途 scope 升级的 review 回路、`brooks-law` 从"加人手"换轴为 agent 并行协调成本约束。skill 数量、命令数量、references 净增 1、hooks、td-* 契约流、四平台加载均不变，**无行为破坏性变更**。

## 本版本是什么

1.22.0 是 **1.21.0 之后的 minor 版**。1.21.0 做的是机械闭合与终局闸门；本版本回答三个执行期问题：**多个 subagent 怎么派、change 变大了怎么办、并行的代价怎么算**，外加 tier-large 文档与对账规则补强：

- **Added — `executing-plans` 多智能体编排配方**（`references/multi-agent-orchestration.md`）：apply 执行期 subagent 派发与合并的正面配方——可并行四条件 / 派发四项 / 合并三步。核心分工边界：subagent 分系统工程师（实施）≠ `requesting-review` 隔离评审员（review），两者不混用。并行强度引用 `field-assessment` 表 1 `brooks-law` 行，不写死数值；停车判定指向 `human-in-loop`——全部指向权威、不复述。SKILL.md 以按需触发指针承载，不进预加载。
- **Added — tier-large 术语表 + 需求条目覆盖 + 原始需求对齐**：tier-large 总体设计文档新增第 5 必填字段**术语表**（新领域概念标准名 + 需避免同义词；不作为 apply 放行条件）；`scenario-test-map-template` 覆盖账本 tier-large 追加**需求条目侧核对**（Requirement 列每条目至少一行覆盖，孤儿判 blocking defect——1.21.0 补了 task 侧，本版本补齐 requirement 侧）；`td-archive` 复盘增补**原始需求陈述对齐**字段（交付 vs 最初要的，scope creep 显形）；`requesting-review` 增补**多份报告对账规则**（以最新报告为权威，后序推翻须 Ruling 记录）。全部 tier-large-only 或一句规则，零新增 artifact。
- **Fixed — `td-apply` 中途 scope 升级补 review 回路**：执行中实测发现未标注 caller / 命中更高档变更点时，此前只"补兼容确认或上报"，缺"重判 scope → 升级 → 重触发 review"回路——大 change 在小项目里收尾仍按旧档位轻量 review。现补四步回路：重判 → 更新锚点 → `Ruling:` 记账 → 重触发对应新档位方案 review + 既有验证重跑。proposal 影响评估节末尾新增 `change-scope: scope-X` **机械锚点行**：它是 `td-propose` 步骤 7 判据的落盘投影（非第二判据源，冲突以重判为准），下游 `td-apply` 步骤 6.3 / `td-archive` 步骤 2 读锚点行取档位，跨 compaction 不靠会话记忆。
- **Fixed — change-scope 判据指针修正与 scope/tier 定义澄清**：review 深度查节映射的判据指向与两轴定义措辞对齐，消除双轴混淆残留。
- **Changed — checkpoint 默认静默过门**：拆分原先捆在一起的"停下问用户"为三通道——真必停（human-in-loop 必停基线 + 四类值得问）绝不静默；内务（checkpoint review / audit / 验证边界登记）静默落账，判出 critical 才升级打断；超估时降为 `Ruling:` 记账、下次真必停一并呈报。用户感知：内务类停车从打断列表里消失，只在真需要决策时被叫停。
- **Changed — `brooks-law` 换轴重写**："加人手"是传统人工开发概念，对 AI agent 无 target（招人 / onboarding / 沟通路径 n² 在 agent 语境不成立）。保留结构性事实（并行单元↑ → 协调开销超线性↑ → 总体吞吐↓），把协调成本锚定到 agent 真实瓶颈：同一 codebase 冲突窗口 / project buffer 抢占 / review 阶段串行化 / context 注意力分散。六文件措辞换轴，逻辑 / 编排 / 数值不变。
- **Added（开发态）— npm 发布支持**：`package.json` 补 npm 发布元数据与 files 白名单，新增 `.github/workflows/npm-publish.yml`。使用态不可见。

## 行为变更表（升级用户感知差异）

| 环节 | 变更 | 感知 |
|---|---|---|
| apply 执行期并行 | 新增多智能体编排配方（可并行四条件 / 派发四项 / 合并三步） | subagent 派发从临场发挥变有据可依；实施与 review 角色不混用 |
| checkpoint 停车 | 默认静默过门，只保留真必停显式打断 | 内务类停车（review / audit / 登记）不再打断；超估时降为记账下次一并呈报 |
| `brooks-law` 触发语境 | 从"加人手"换轴为 agent 并行协调成本 | 触发词与提醒落在并行派发 / 冲突窗口 / 串行化等 agent 真实场景，tier 强度不变 |
| apply 中途 scope 升级 | 补 review 回路四步 + proposal 落 change-scope 锚点行 | 执行中发现 change 变大不再漏升级 review；档位跨 compaction 可机械读取 |
| tier-large 设计文档 | 新增第 5 必填字段：术语表 | propose 阶段多写一节；不作为 apply 放行条件 |
| 覆盖账本（tier-large） | 追加需求条目侧核对（Requirement 列） | 1.21.0 补了 task 侧，本版本补齐 requirement 侧；孤儿条目判 blocking defect |
| archive 复盘 | 增补原始需求陈述对齐字段 | 交付 vs 最初要的一目了然，scope creep 显形 |
| 多份 review 报告 | 以最新报告为权威，后序推翻须 Ruling 记录 | 报告打架不再各说各话 |

## 升级方式

- **atomcode / Claude Code**：更新 plugin 后重载即可，四处 manifest 版本已同步 1.22.0。
- **Pi Agent / DSH**：同一份 `skills/`，按各自加载机制重新安装 / 打 bundle。
- 无状态迁移、无新前置依赖、无 hook 变更。
