# Changelog

本文件记录 total-design plugin 的版本变更。格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [SemVer](https://semver.org/lang/zh-CN/)。

## [1.26.1] - 2026-12-28

### Fixed

- **DSH 0.4 preset 装配适配**（`9a535a4`）：`preset-total-design` 原引用 0.4 已移除的 `@deepseek-ai/dsh-workflow-ptc` 与 `@deepseek-ai/dsh-tool-workflow`，导致 preset 定义挂载被 registry 拒绝、Agent preset 选择器里 **Total Design 模式消失**。对齐 0.4 内置 standard 结构——delegation 组拆平铺、subagent 三行顶层化、删除 `tool-fs` 的 `applyPatch: false`（恢复 `apply_patch` 工具）、补充 `progress-updates` 行；根 `package.json` 新增 `engines.dsh: ^0.4.0-rc.1`，版本不匹配时明确报 `incompatible-version` 而非静默丢模式。

### Removed

- **删除 `.claude-plugin/` 目录**（`marketplace.json` + `plugin.json`）：Claude Code 只通过 `.claude-plugin/plugin.json` 加载插件，删除后**本仓库不再被 Claude Code 识别**——已安装的旧副本可继续运行，但 `claude plugin marketplace update` 不再拉取新版本。若需恢复 Claude Code 支持，须重新引入该目录的两个文件。

### Changed

- **marketplace 声明迁至 `.atomcode-plugin/marketplace.json`**：删除 `.claude-plugin/marketplace.json` 后 `load_marketplace_manifest` 返回 `None`，`resolve_marketplace_identity` 走单插件 fallback——注册名与插件名双双退化为 URL 尾段 `plugin-total-design`。后果不止命名难看：`update_marketplace` 会把 `marketplaces.json` 的 plugins 列表重写成 `["plugin-total-design"]`，而已装记录里 plugin 仍是 `total-design`，`installer::install` 的名字校验（installer.rs L571-577）随即失配，**插件级更新报 `plugin 'total-design' not found in marketplace`**。迁至 `.atomcode-plugin/`（加载器搜索顺序 `.atomcode-plugin` → `.claude-plugin`，前者排第一）后 marketplace 身份 `total-design-marketplace` 与插件名 `total-design` 原样保留，marketplace 升级链路完整，且不再依赖已退役的 Claude Code 目录。一致性约束随之由两处回到三处（根 `plugin.json` / `.atomcode-plugin/marketplace.json` 的 `plugins[0]` / `package.json`）。
- **清掉 `.atomcode-plugin/marketplace.json` 的死字段**：原文件带 `owner`（顶层）与 `author`（`plugins[0]`）——那是 Claude Code schema 的残留，atomcode 的 `MarketplaceManifest` 只有 `name` / `plugins`、`PluginEntry` 只有 `name` / `source` / `description` / `version`，serde 无 `deny_unknown_fields` 故两者被静默忽略、不报错也不生效。移除后文件只剩 atomcode 实际读取的字段；`manifests.md` 字段规则同步改为只列真实字段，并补一条「不要在此声明 `skills` / `commands` / `hooks`」——资产路径只由插件目录自己的 `plugin.json` 或默认路径约定决定，marketplace 条目不参与，写了是死字段。

### Docs

- **文档对齐 marketplace 迁移**：`docs/maintainer/manifests.md` 清单表由四处改为三处（`.claude-plugin/` 两条换成 `.atomcode-plugin/marketplace.json` 一条），字段规则补 marketplace 合法字段与「此文件不可删」的理由，一致性硬约束与发布流程同步为三处；`docs/maintainer/platforms.md` 总表标记 Claude Code 不再识别、atomcode 加载清单加 marketplace 声明并补 fallback 失配后果；`docs/user/install.md` 移除 Claude Code 安装段并加不再支持提示（atomcode 的 marketplace 安装命令保留）；`AGENTS.md` 目录树加 `.atomcode-plugin/` 条目、产出形态与「三处清单」措辞同步；`CONTRIBUTING.md` 加载器规范指针同步；`extensions/dsh/README.md` 与 `package.json` 的 `files` 白名单移除 `.claude-plugin` 条目、加回 `.atomcode-plugin/`；`tests/test-manifest-consistency.mjs` 断言面由四处改为三处。
- **修正 hooks 缺省路径表述**：原写「hooks 缺省 → `hooks/hooks.json`」混淆了两层机制——`PluginManifest::hooks_path()` 缺省返回 `hooks.json`，真正命中 `hooks/hooks.json` 的是 loader 的独立探测（`hooks/hooks.json` → `hooks.json`，首个存在且可解析者胜）。`manifests.md` 与 `platforms.md` 统一改为按探测顺序表述；`skills` / `commands` 缺省值去掉尾斜杠（源码返回 `skills` / `commands`）。
- **文档地图去掉「四个平台」措辞**：Claude Code 退出后受支持平台为三个，`AGENTS.md` / `README.md` / `docs/user/install.md` 的三处文档地图指针由「四个平台怎么加载」改为「各平台怎么加载」；`docs/user/install.md` 前置段补 **DSH ≥ 0.4.0-rc.1** 硬约束（`engines.dsh` 是 `9a535a4` 引入的，此前只写在 `extensions/dsh/README.md` 与发布说明里，用户装前看不到）。

## [1.26.0] - 2026-12-28

### Added

- **proposal 完整形状扩为 7 项**（`430ca4b`）：`td-propose/references/proposal-required-sections.md` 完整形状与裁剪记录字段 5 项 → 7 项，新增**业务规则**（触达的业务不变量，如"订单只能取消一次"，无触达标 N/A）与**非功能性约束**（安全 / 可观测性 / 合规留痕等非功能面，性能仍由"整体性能预期变化"承载）；`td-explore` 步骤 5 完整形状分流同口径对齐并指向该判据文件（单一事实源）。
- **能力清点需求覆盖度分解**（`430ca4b`）：`td-propose/references/capability-inventory.md` 新增"汇总三段"——已实现（勿当新增重复实现）/ 需扩展 / 需新增，结论以"需求覆盖度：已实现 X / 需扩展 Y / 需新增 Z"写入 proposal"影响哪些分系统"字段。
- **用户呈现纪律语言风格约束**（`ecc1cce`）：`system-engineering`「用户呈现纪律」新增"非专业人类可读"条——需专业背景才能看懂的句子须改写或术语后紧跟白话解释；机器可读锚点行（Verdict / change-scope:）豁免。序号判据收紧为两种禁止形态（只给序号无自含内容 / 只给需专业背景的句子）。
- **处理 review 反馈纪律**（`8d49948`）：`requesting-review` 新增「处理 review 反馈（收到评审结论后）」——先验证再实现、不清楚先澄清、技术性反驳不升用户轮、逐项修复后重验。
- **会话过程诊断**（`8d49948`）：`td-system-audit` 新增条件触发小节 6b——harness 会话工具定位问题、transcript 引 `path:line`、只报告不改流程；工具不可用则塌缩为不做。
- **scope-small 字段精简集**（`8d49948`）：proposal 必填节新增 scope-small 精简集（4 项降 3 保，安全关键字段保持全量），`profile-maintenance` 同步指向。

### Changed

- **任务估时轴换为工具调用轮次轴**（`1a104a3` `4581b96` `6c312bb`）：任务模板"估时"字段 → **轮次**字段（轮次 = 一次工具调用），`executing-plans`「>2x 估时」→「>2x 预计轮次」、「Human checkpoint」→「Checkpoint 门」；`critical-buffer` 关键链定义改为"消耗轮次最多的路径"，project buffer = 关键链总轮次 × 表 1 比例（20/35/50% 不变）；`brooks-law` 回合预算 → 轮次预算、超线性断言分解两段、补 agent 自发 fan-out 触发面；`audit-frequency` tier-large 唯一日历格"每周一次" → "每完成 2 个 change"。
- **停止面治理重构**（`347d6b1` `f156e1b` `93208b2` 净效果）：必停基线类 5「agent 置信度低」谓词化为**意图不可推定**（proposal/spec 既有表述、用户本会话明确陈述、仓库既有惯例三源判定，"别问了"豁免）；类 1 tier-small 收窄（"配置文件格式"限对外暴露契约：部署边界 / 发布 API / 被消费格式，拿不准转 Ruling 记账）；删除停止预算配额制（scope 2/3/5 封顶），保留「永远当场发生」集与 parked 记账批量呈报；`checkpoint-anti-patterns`「真必停不能攒」限定为 one-way door 类。
- **field-assessment 识别流程拆分**（`99d3bc5` `3e691a8`）：`identification-flow.md` 拆为 `identify.md`（识别判据）+ `persistence.md`（判读持久化），判读时只读判据、写回时才读模板；入口税 15,330 → 13,070（拆分时点 11,688，−24%；入口税清单如实补列 persistence.md 后为 13,070）；子系统强度注入规则移入 strength-matrix。
- **三轮重量削减与冗余收敛**（`ce882c5` `4d6e61c` `f156e1b`）：按审核可删清单净削约 3,900 字符——删 SKILL 正文越界复述 ref 判据、调用方职责清单、理论渊源段与仪式性 meta；7 个 td-* SKILL 重复的"只注入强度"引言行删除；`review-execution` 多份报告对账改"读最近落盘一份（Verdict 锚点优先）"；`td-system-audit` 删"重跑最多 3 次"硬上限，改"重跑直到闭环"；6.4 current-change audit 落盘结论作为 archive 复盘"实际系统工程影响"字段证据来源。
- **td-init 删入口流程重量判档**（`9e795b9`）：入口阶段无 change-scope 可读、判档等于前置一个无法执行的判断；轻量通道判据归 change-scope（README 同步：不按项目大小推定）。
- **agent 人称与视角统一**（`9fad534`）：TDD 触发主体"用户写代码"→"agent 写代码"；「群体」→「角色」；`field-assessment` 节名「如何被引用」→「读取策略」（同步 3 处指针）。

### Fixed

- **停止分级的绕行缺口**（`93208b2`）：`human-in-loop`「停止的分级」补「未即时响应」判据（已显式提问后用户的下一次输入未触及问项；无用户通道时恒成立）与 parked 默认路径约束——**默认路径不得预执行待拍板的处置**（第 1 类默认不改契约面、第 6 类保持处置前状态），封住必停基线第 1/6 类被默认路径绕过的口；`executing-plans` 1.1 四类白名单枚举与非即时响应复述收敛为指向权威节的指针。
- **指针与语序歧义**（`93208b2`）：`capability-inventory` 覆盖度结论补落点；`scenario-test-map-template` TDD RED 指针语序修正（原可误读为「可证伪性自检」子项 3）；`td-init` openspec init 禁令补兜底（交互式 CLI 可能卡住会话）。
- **td-apply 收敛**（`4d2294c`）：步骤 7 删除死代码 critical 判定（6.3 已判，步骤 7 只在全部通过后执行）；验证边界登记三分类枚举改为指向 executing-plans 的运行时指针。

### Docs

- **发布前重量削减审核报告**（`3181964` `3e691a8`）：新增 `docs/maintainer/review-audit-2026-12-25-weight-reduction.md`——四维度审核 21 条可删项、执行记录与后续回归（满载 max 重新进入 ⚠ 的如实登记）。
- **审核标准补数字可复现**（`a5945af`）：review-standard 维度 1 加可重跑命令与修正不可复现数字，维度 3 加决策锚点与可删清单。
- **指针与数字一致性**（`981d688` `ea5ed01` `53693c9` `cab8a1d`）：「防编造 gate」等 4 处引用直达权威文件少一跳；README 澄清「配置层」非第四层、补 td-list 与 DSH 7 桥说明；usage 常见问题表补 QA 发现修改的归属判据；AGENTS.md 编辑规则总起句限定为 LLM 文件。
- **测试门禁扩展**（`a5945af` `3e691a8`）：新增正文锚点断言（`tests/test-anchors.mjs`）与入口税闸门（五道预算），入口税清单改双向断言；CI 注释同步。

## [1.25.2] - 2026-12-23

### Added

- **review 缺陷处置的必停基线第 6 类**（`271a391`）：`constraints/references/human-in-loop.md` 必停场景新增第 6 类「review 判出缺陷的『不处置类』结案」——把 review finding 的处置写成「移出 change scope / 降级延后 / park 到 backlog / 标不修」属 scope 级决策，review 报告的处置建议不是用户拍板，agent 不得自决（其中移出 scope 同时命中第 4 类超 scope 影响）。audit 触发修复类顺延为第 7 类，其「不参与 profile × tier 叠加」语义不变。

### Changed

- **review 防自欺清单换行**（`271a391`）：`requesting-review/references/review-anti-patterns.md` 删去与相邻行语义重复的「记进 tasks.md『已知问题』节了，不阻塞」行（其独立句「"记录下来"≠"已处置"」已被 `requesting-review/SKILL.md` 正文兜底），换入「这条缺陷移出 scope 记 todo，不用问用户」——处置建议当已拍板事实核对，review 就成了越权处置的背书。清单条数仍 10 条。
- **必停基线计数同步**（`271a391`）：`field-assessment/references/strength-matrix.md`（4 行）、`profile-brownfield.md`、`executing-plans/SKILL.md` 的「第 1–5 类通用基线」→「第 1–6 类」；`executing-plans` 必停基线枚举补入第 6 类名称。`td-propose` 引用的「必停场景 5」（agent 置信度低）编号未动，无需改动。

### Docs

- **修复前审记录**（`271a391`）：新增 `docs/maintainer/review-audit-2026-12-23-review-disposition.md`——使用态实证教训（review 处置建议被自封拍板 → 复审按声明判「已修复」→ 缺陷漏网）的覆盖检查、依赖图谱分析、编号方案偏离与 blast radius 回访记录。

## [1.25.1] - 2026-12-23

### Added

- **CI 门禁强制文档化硬约束**（`71afd8d`）：新增 `.github/workflows/ci.yml`，push / PR 自动执行 `npm test`——开发态硬约束（四处清单一致性 / 平台名零泄漏 / 依赖声明断链 / 依赖图谱漂移）漂移当天标红，而非发版时爆雷。
- **依赖图谱快照改为生成式**（`2ae2792`）：新增 `scripts/gen-dependency-graph.mjs`，按规范规则（`SKILL.md` + 被引用 `references/`）重算全量出边图与入边热点并渲染 `docs/explanation/architecture.md` 的「## 依赖图谱」节；`--check` 模式比对当前图谱节、不一致即退出码 1（CI 门禁）。`docs/maintainer/manifests.md` / `architecture.md` 的「一定会漂移」声明改为「生成物勿手改 + CI --check」。
- **依赖技能声明解析校验**（`511ea5c`）：新增 `tests/test-dependency-links.mjs`——`## 依赖技能` 条目须解析到真实 skill 或真实 references 文件，防断链静默漂移。

### Fixed

- **平台名门禁词边界失效**（`9d4f970`）：`tests/test-no-platform-in-skills.mjs` 的 `'\b'` 实为退格符而非词边界，4 个短 token（DSH / agy / codex / qwen）自始不匹配——转义为 `'\\b'`、字面点转义防误报、加 `gi` 拦大小写变体（Claude code / Dsh / Codex）。
- **生成式图谱与断言的缺陷**（`9d4f970`）：图谱节锚定整行标题（防行内提及截断文档）、热点排序显式 `locale: 'en'`、文案「六步」→「三步」（AGENTS.md 实为三步）；`tests/test-dependency-links.mjs` 节终止改任意级标题（h4–h6 也终止）；`tests/test-manifest-consistency.mjs` 堵「四处同缺同一 key 误判一致」。
- **重生成图谱节修复既有漂移**（`2ae2792`）：`td-init` 补入、剔除两条幽灵边、热点更正为 constraints(14) > field-assessment(12)。

### Changed

- **keywords 元数据更新**（`3424922`）：`package.json` keywords 调整（code-agent / skill-plugin / systems-engineering / openspec / superpowers / tdd / code-review / contract / dsh 等）。
- **自检命令单源化**（`71afd8d`）：`docs/maintainer/manifests.md` 的自检命令指向 `npm test`（单源在 `tests/test-manifest-consistency.mjs`），消除文档 inline 双份事实源。

## [1.25.0] - 2026-12-16

### Added

- **推荐项判据：最正确方案优先，不是最小改动方案**（`constraints/references/human-in-loop.md` 新增「推荐项判据」节）：推荐位是给用户判断喂的输入，判据是**正确**不是**便宜**——先按主基调第 1 条（局部从整体反推）+ 第 4 条（层次观）选全局最优，可逆性作并列项（见 `delay-decision.md`）。最小改动方案只在"与正确方案**全局等价**"时才可推荐（等价且更省 → 推荐并说明为什么等价）；不等价时仍要列出、标注"可行，不推荐"及它牺牲了什么——比较权交用户，不替用户抹掉；"改动小 / 风险低 / 先跑起来"本身不构成推荐理由。配套下沉：`yagni-ladder.md` 新增「适用边界」（阶梯与 `delay-decision` 只排序**实现重量**，不排序**给用户的候选方案**——把阶梯套到方案推荐 = 用 YAGNI 逼用户接受最小改动）；`td-explore/references/fact-verification.md` 推荐默认值须是最正确方案（判据指向 human-in-loop「推荐项判据」）。

### Changed

- **DSH preset 与 skill 统一命名为插件名**（`03a983e`）：DSH 私有第 19 个 skill `expert-team-workflow` → `total-design-team`；agent preset `expert-team` → `total-design`（`preset-expert-team` → `preset-total-design`，显示名 "Expert Team" → "Total Design"）；同步 `index.mjs` / `extensions/dsh/README.md` / `locale/en.json` + `locale/zh.json`。跨平台 `skills/` 仍 18 个 skill 不受影响；仅 DSH 装配层命名统一，安装后新根会话的 Agent preset 选择器选 **Total Design**。
- **DSH preset persona 精简与单一事实源**（`d6bb007` `43cece8`）：persona 不再重复流程细节——编排机制细节（subagent 命名、list→get→claim 认领循环）压缩为指向 `total-design-team` skill，消除双份事实源漂移；加载清单顺序与脊柱顺序一致（`td-explore` → `field-assessment` → `td-propose` → `td-apply` → `td-archive`）；补 `td-init` 前置（无 `openspec/` 结构先 init）与 `field-assessment` 每步注入定位（非一次性）。

### Fixed

- **DSH 验证并行歧义**（`721fb78`）：persona 与 `total-design-team` 明确 apply 后"验证按维度并行**只产出证据**"，6.1–6.5 门本身串行不并行（`td-apply` 步骤 6 保持顺序）——修正原"并行验证"可被读作"门也并行"的歧义。
- **DSH review 门引用改用具名门**（`721fb78`）：persona 的 review 门引用改用稳定标题（proposal review / apply precheck）替代 `td-propose` 步骤 7 + `td-apply` 步骤 4 硬编码，避免步骤号改排后静默失效。

### Docs

- **AGENTS.md 设计变更评估维度**：`9a41571`「结论（以及任何引导用户做选择的位置）必须是最正确方案，不是最小改动方案」——"缩窄范围做"只在它本身是正确方案时才选，不得因"改动小 / 风险低"默认选它；最小改动方案与正确方案不等价时仍要列出并标注它牺牲了什么，把比较权交给用户。
- **`docs/maintainer/platforms.md`**：DSH 节 `preset-expert-team` → `preset-total-design`；**`docs/user/install.md`**：`expert-team-workflow` → `total-design-team`、Expert Team → Total Design。

## [1.24.0] - 2026-12-14

### Added

- **systematic-debugging 证据门体系**（`systematic-debugging` SKILL.md 1274 → 3997 字符，唯一净膨胀的行为层 skill）：新增 5 道不可绕过的门——门 0 立账、门 1 复现、门 2 隔离、门 3 根因 + 归属 triage（regression / spec-bug / gap）、门 4 修复验证 + spec 回写。每道门要求证据而非"我懂了/修好了"；门 3 的 triage 与 `td-propose` 的 scenario→test 账本三向闭合对接，门 4 的 spec 回写走 `td-apply` 步骤 5「设计回写」通道——新增跨 skill 编排。
- **DSH 平台装配层**（`extensions/dsh/`）：新增 DSH 私有第 19 个 skill `expert-team-workflow`（共享任务看板编排专家子代理团队，Lead 走契约脊柱、teammate 并行化阶段内部，仅 DSH 扫描、平台专有正文不泄漏跨平台）；`telemetry.mjs`（append-only JSONL 到 `${DSH_HOME:-~/.dsh}/total-design/telemetry/events.jsonl`，全部失败路径 swallow，与 skill 加载解耦）；`icon.svg`、`locale/en.json` + `locale/zh.json`；`cordis.patch.yml`（provider 行 + `agent-team` 的 `defaultEnabled: true` override + `preset-expert-team`）。根 `package.json` 新增 `exports`（./locale/*.json、./icon）。
- **agents-md-hygiene 判加入价值**：步骤 1 新增「判加入价值」（同类错误 ≥2 次才追加）——与 AGENTS.md「无休止新增内容」红线呼应；三选一 → 四选一新增「工具链已确定性强制的约定 → 不写主文件，至多一行命令指针」。

### Changed

- **判据下沉 references + 总量守恒机制**（`b5c4bd7` `9173e76`）：新增 11 个 refs 文件、删 2 个（`wip-limit.md` `test-smells.md`），净 +9（38 → 47）；tests 从 1 道闸门升级为 4 道（单文件 16000 / Σ SKILL 74000 / Σ 满载 refs 87000 / 满载 max 22000）。实测：Σ SKILL 76307 → 63635（**−16.6%**），单文件 max 9833 → 7499（−23.7%），满载 max 21401 → 19395（−9.4%），**满载总量 139450 → 136967（−1.8%）**——内容守恒机制首次实际执行，净减且方向正确。
- **删除 wip-limit 硬约束**（`05d2213` `ff99bfd`，反向决策，有 `docs/archive/wip-limit-soft-prompt-design-2026-12-10.md` 记录）：硬阻塞 + override 回路整体删除；constraints references 从 6 份 → 5 份；表 1 从 5 行 → 4 行；human-in-loop 必停场景 7 类 → 6 类（原 WIP override 删，audit 触发修复从第 7 类重排为第 6 类）。约束仍由 brooks-law / critical-buffer / human-in-loop 承接，防护不缺失。
- **契约层四 skill 判据下沉 references 的延续**：本次把判据继续下沉（`field-assessment` / `td-apply` / `td-archive` 等的变体按需加载），refs 文件数 38 → 47，Σ 满载 refs 63143 → 73332（+16.1%），但单文件与最坏触发上下文同步下降。

### Fixed

- **强度数字冲突**：`field-assessment/references/identification-flow.md` 表 1 计数"5 个"→"4 个"，与单一事实源 `strength-matrix.md` 的「4 + 1 无分档 = 全部 5 子约束」口径对齐（原为 wip-limit 删除后遗留的计数残留）。
- **计数不一致**：`td-archive/SKILL.md` 前置检查"四项"→"五项"，与 5 个 bullet 检查项及 `archive-precheck.md` 的 5 节一致。
- **preset 工具目录对齐**：`extensions/dsh/cordis.patch.yml` 删除引用不存在的 `@deepseek-ai/dsh-tool-office`，补 `tool-cordis` + `tool-document`，使 Expert Team preset 工具目录与 standard preset 逐项一致（33 = 33）。
- **语义分叉对齐**：`expert-team-workflow` 的「用户批准」门重新表述为「agree before you build」契约点的**单会话形态**（承接 td-propose 步骤 7 + td-apply 步骤 4 的 review 门，替代 slash 流中用户自行运行 `/td-apply` 的动作），不再读作新增门。

### Docs

- **AGENTS.md 开发态治理**：`169d636` `fff68b8` `287f88e` 精简开发态描述、修复审核 F1-F4、「禁止」章节改写；`docs/maintainer/platforms.md` DSH 节补第二 skill 根与三效果 patch；`docs/user/install.md` 补 DSH 专属能力（expert-team-workflow / Expert Team preset / 已知限制）。
- **用户文档修正**：Node 前置版本、user-invocable 表述与死链（`59299d2`）。

## [1.23.0] - 2026-12-09

### Added

- **验证面命中判据**（`verification-before-completion` 第 1 节 + `td-apply/references/completion-gates.md` 6.1 / 6.5）：声明"完成"前先判交付失败面，再验证据命中的面是否与之一致——新增「交付失败面 → 需要的证据模态 → 不够的证据」表（逻辑 / 数据、视觉 / 渲染、交互 / 端到端往返三面）。证据未命中交付失败面即该面未验证，不得宣布完成：堵住"协议层集成测试全绿、浏览器按钮全部点不动"被闸门误判为完成的洞。含 render→look 执行语义与无截图能力环境的降级规则（如实标注未验证，不伪造命中）。未改动闸门拓扑与 tier 强度。
- **纯逻辑 / 数据面 change 的验证面声明走一行轻量豁免**（`completion-gates.md` 6.5）：全部交付物既无视觉 / 渲染面也无交互 / 端到端往返面时，可一行声明"全部为逻辑 / 数据面，既有测试命中"，不逐面铺陈——不给纯后端 / 脚本 change 强加仪式性声明开销。仍是 change 级单条声明，不引入人工阻塞门。
- **完整性口径判据（治理"最小实现骨架"交付）**：`td-explore` 步骤 5 新增「先判完整性口径，再评五维度」——完整形状 = 核心路径 + 错误路径 + 边界情况 + 可配置面 + 该有的测试，逐项标注**本轮全做 / 刻意裁剪（写理由）/ 不适用**；判据明确禁止默认倒向"先做最小"（默认是最小 = 用户拿到骨架而非能用的东西）。`proposal-required-sections.md` 系统工程影响评估模板新增必填**「完整形状与裁剪记录」**字段，每条裁剪须写理由（YAGNI 无触发 / 依赖未就绪 / 用户已拍板另开 change），与 `requesting-review` 的 scope-creep 检查互补对齐：后者拦"多做了没背书的"，本字段拦"少做了没记录的"——方向相反，口径同源。零新增 skill / 命令 / artifact。
- **propose / apply 结束总结强制含 review 结果**：`td-apply` 新增步骤 7「输出总结（必填）」，完成后向用户输出摘要并**强制含 change 级收尾 review 结果**（scope-small 自检通过 / scope-medium·large 通过 / 有 warning / 未做 review 必须写明）；`td-propose` 步骤 8 输出清单的"方案 review 结果"行增加"未做 review（无 review 时必须写明）"状态。两处均为只读输出步骤，不改变完成判定（6.5）与 6.3 review 语义。

### Changed

- **契约层三 skill 判据下沉 references（必载 -36%）**：`td-propose` / `td-apply` / `requesting-review` 把内联判据正文下沉到 6 个新 references（skip-specs 逃生阀、proposal 必填节与四判据、change-scope 判读表、caller impact 实测与 scope 升级回路、完成闸门 6.1–6.5、review 报告格式与执行语义），SKILL.md 只持触发 + 判定结论。三个 SKILL.md 合计必载 41177 → 26471 字符（-36%）；闸门数量与步骤号不变，跨 skill 契约引用全解析，change-scope 查节映射单一归口。
- **四 skill 条件分支内容抽 references 实现按需加载**：`td-explore`「先验证为事实」协议、`td-propose`「能力清点三问」与「全局约束核对」、`test-driven-development`「三个伪测试陷阱」、`requesting-review` §5 方案 review 专属内容各抽至对应 references（`fact-verification` / `capability-inventory` / `global-constraint-check` / `test-smells` / `proposal-review`）。「常见合理化」表判定保留常驻——压力下戳破借口的机制要求提前加载，抽到 references 即失效。全部 SKILL.md 必载合计 91060 → 76368 字符（-16%）；references 总数 27 → 38。
- **ci：npm-publish 移除 `npm ci`**（零依赖包无 lockfile，开发态）。

### Fixed

- **抽取残留与触发歧义清理**：caller-impact 触发句改为 tier 分层判定指向，消除与 tier-large 硬闸门的互斥（含 `td-apply` 步骤 4 正文同源残留）；删除档位→节映射与理想路径陷阱判据的跨文件复述，守住单一事实源；`td-apply` 步骤 6 删除抽取残留的重复导语与悬空冒号；TDD 正文「理想路径陷阱」指针改指 `references/test-smells.md`；`proposal-required-sections.md` 纯结构降级填法不再依赖可不存在的分析节。

### Docs

- 移除 autonomy-mode 讨论草稿（`docs/feat/autonomy-mode-design-2026-09-09.md`，相关结论未采纳）。

## [1.22.0] - 2026-12-03

### Added

- **`executing-plans` 新增多智能体编排配方**（`references/multi-agent-orchestration.md`）：apply 执行期 subagent 派发与合并的正面配方——可并行四条件 / 派发四项 / 合并三步 / 与 `requesting-review` 的职责边界（分系统工程师实施 ≠ 隔离评审员 review，不混用）。并行强度引用表 1 `brooks-law` 行（不写死数值）；停车判定指向 `human-in-loop`，均指向权威不复述。SKILL.md 以「按需触发指针」节承载，不预加载。
- **tier-large 总体设计文档第 5 必填字段：术语表**（`field-assessment` 的 `tier-large.md`）：新领域概念标准名 + 需避免同义词；不作为 apply 放行条件。配套四处一句规则：`scenario-test-map-template` 账本 tier-large 追加需求条目侧核对（Requirement 列每条目至少一行覆盖，孤儿判 blocking defect）；`td-archive` 复盘增补原始需求陈述对齐字段（交付 vs 最初要的，scope creep 显形）；`requesting-review` 增补多份报告对账规则（以最新报告为权威，后序推翻须 Ruling 记录）。零新增 artifact / 文件 / skill。
- **npm 发布支持（开发态）**：`package.json` 补 npm 发布元数据（repository / bugs / homepage / files 白名单），新增 `.github/workflows/npm-publish.yml`。开发态工具，不进 `skills/`、使用态不可见。

### Fixed

- **`td-apply` 中途 scope 升级补 review 回路 + change-scope 机械锚点行**：执行中实测发现未标注 caller / 命中更高档变更点时，此前只"补兼容确认或上报"，缺"重判 scope → 升级 → 重触发 review"回路，导致步骤 6.3 收尾仍按升级前旧档位轻量做。现新增四步回路：重判 → 更新锚点 → `Ruling:` 记账 → 重触发对应新档位方案 review + 既有验证重跑。`td-propose` 步骤 7 判据单一事实源不变，proposal 影响评估节末尾新增 `change-scope: scope-X` 机械锚点行（判据的落盘投影，冲突以重判为准），下游 `td-apply` 步骤 6.3 / `td-archive` 步骤 2 读锚点行取档位，跨 compaction 不靠会话记忆。
- **change-scope 判据指针修正与 scope/tier 定义澄清**（`requesting-review` / `field-assessment`）：review 深度查节映射的判据指向与两轴定义措辞对齐，消除双轴混淆残留。

### Changed

- **checkpoint 默认静默过门，只保留真必停显式打断**：拆分原先捆在一起的"停下问用户"动作为三通道——1.1 真必停通道（human-in-loop 必停基线 + 四类值得问，绝不静默）；1.2 内务通道（checkpoint review / current-change audit / 验证边界登记静默落账，判出 critical 或严重失调才升级为显式打断）；1.3 超估时降为 `Ruling:` 记账、下次真必停一并呈报。checkpoint 触发时机与 audit 归属不变。
- **`brooks-law` 重写：删除人事外壳，换轴为 agent 并行协调成本约束**："加人手"是传统人工开发概念，对 AI agent 无 target；保留结构性事实（并行单元↑ → 协调开销超线性↑ → 总体吞吐↓），把协调成本锚定到 agent 真实瓶颈：同一 codebase 冲突窗口 / project buffer 抢占 / review 阶段串行化 / context 注意力分散。六文件措辞换轴，逻辑 / 编排 / 数值不变，tier 强度递进不变。

## [1.21.0] - 2026-11-26

### Added

- **spec ↔ task ↔ test 三向机械闭合**：`scenario-test-map-template` 覆盖账本新增「实现 task」列、「断言强度三判据」（🟢 不再只是"测试存在且通过"，须断言承接场景承诺 / 可证伪 / 落点为行为非文本）与「三向闭合」双向无孤儿规则（scenario 侧无 task 承载、task 侧实现了未登记的 scenario 均为 blocking defect）。`td-propose` 步骤 6.c 产出账本时校验断言强度与双向孤儿；`td-apply` 步骤 2 前置检查升级为三向闭合完整性、步骤 4 执行循环回读「覆盖 scenario」作契约锚、步骤 6.1 账本审计升级为三层判据、步骤 6.3 把 spec delta 场景列为独立 review 对象；`td-archive` 步骤 3 复盘把账本状态升级为三向闭合状态 + 断言强度复核结论；`writing-plans` 的 `task-template.md` 必填字段模板加「覆盖 scenario」（task 侧锚点，与账本「实现 task」列反向引用）；`requesting-review` 的 Spec compliance 加「代码承接了 spec delta 的每个 scenario 吗」检查条。tier-small 把 task 侧核对降级为提醒（不阻塞），scenario 侧闭合与断言强度仍强制。
- **纯重构逃生阀 `skip_specs`**：纯重构 change（行为不变的代码 / 重命名 / 纯 tooling / 纯 docs）免产 spec delta，借 OpenSpec `.openspec.yaml` 顶层 `skip_specs: true` 字段（v1.7.0+）。下游账本判据（`td-propose` 步骤 6.c / `td-apply` 步骤 2 / `requesting-review` critical + checklist / `scenario-test-map-template`）同步补 specs-skip 豁免——统一措辞为账本只要求于「applyRequires 含 specs 且未被跳过」。含同名陷阱警告：`openspec archive --skip-specs` 是另一套 CLI 机制，勿混用。
- **`td-propose` 步骤 6.a 新增既有能力面清点**（含 tier/profile 分层豁免），避免造出与既有 capability 撞名 / 撞职责的重复项。
- **`td-apply` 步骤 6.5 change 级完成终局闸门**：声明 change done 前逐条打勾贴证据，6.3 收尾 review 报告文件缺失即机械可检为"未做"。补「禁止替代」条款（6.1–6.4 是独立动作，不得用任务内修 bug / 跑全量门 / 点状自纠冒充收尾 review）与「如实报告」条款（未作为独立动作执行的步骤须写明"未做 X（原因）"）。`verification-before-completion` 第 6 节补「验证不替代 change 级收尾 review」边界句 + 对应合理化表条目。
- **`test-driven-development` GREEN 前装配链触发校验**：可证伪性自检三条扩为四条（新增「经真实入口驱动」），伪测试陷阱两个扩为三个（新增「理想路径陷阱」——手工调内部函数造绿只证函数理想路径，未证生产代码会在正确时机调用它；GREEN 前须 grep 生产调用方，零调用方 = 装配断链）；GREEN 步骤 3 绑定项目测试命令判据（项目套件定义 green，验证范围由套件界定而非任务 scope，risk-low 允许冒烟级豁免）。
- **`td-explore` 候选方向追加具体草图**：每个方向给示例输入 → 输出 / 行为片段 / 伪代码，让用户能点选而非推导，不用抽象标签逼二次推断。
- **可执行 skill 质量断言（`tests/`，开发态）**：把最易腐烂的两条纸面规则变成可跑防线——`no-dev-files-in-skills`（检测 agent 指令文件作规则来源引用 + 开发态编辑指令泄漏，含 `agents-md-hygiene` 对象性豁免，负向测试验证可抓违规）、`skill-size`（单 SKILL.md ≤16000 字符）。开发态工具，不进 `skills/`、不随 plugin 分发、使用态不可见，挂 `pnpm test`。

### Fixed

- **`td-apply` 步骤 6.3 收尾 review 不得以 scope-small 豁免隔离**：change-scope 只降查的维度数、不降隔离要求（两者正交），自评即降级须标 `reviewed-by: unisolated-self`；步骤 6.5 终局闸门新增机械可检项（Verdict 行 + reviewed-by 行齐全，subagent 须有逐字回传原文支撑）；`requesting-review` 常见合理化表补「scope-small 保底可自评」一行指明 scope 与隔离正交；`td-archive` 步骤 2 复核 reviewed-by 行，subagent 无报告原文支撑视同编造 Verdict、阻塞 archive。

### Docs

- 归档 OpenSpec v2.2.0 / Superpowers v7.0.2 调研结论与借鉴评估（`docs/research/`），供后续设计变更决策作证据基础。
- `AGENTS.md` 新增「本仓库自身的开发流程」节：本仓库改动走 git 而非触发自身 td-*，厘清开发态（本仓库）与使用态（用户项目 `openspec/`）的分界。

## [1.20.1] - 2026-11-24

### Fixed

- **`requesting-review` 降级标注强调从 tier 改绑 change-scope**：review 深度已收口到 change-scope 后，第 2 节「tier 对标注的强调程度」是残留的双轴失调——一个 scope-large change 在 tier-small 项目里自评降级只给常规标注（漏掉强提示），一个 scope-small 在 tier-large 项目里那行自检反被要求显著标注（强调配错风险）。现改为 `scope-large` 自评降级须显著标注「置信度低于有隔离版本」、`scope-medium` / `scope-small` 常规标注；并补落点说明——checkpoint review 是任务粒度、不持 change-scope 轴，降级一律常规标注。review 深度与降级标注回到同一收口轴（change-scope）。
- **收敛 change-scope 判据单一事实源并对齐 tier-large 字段与表 1 口径**：`requesting-review` 第 5 节持 change-scope 查节映射、`td-propose` 步骤 7 持判据，两处口径统一，消除重复定义导致的潜在漂移；tier-large 相关字段表述与 `field-assessment` 表 1 强度矩阵对齐。
- **清除运行时资产中的开发态语句**：`SKILL.md` / `references/` 里面向仓库编辑者而非使用态 LLM 的语句（编辑指令、调用方清单、写作规范三类）逐条判读并删除，保留冲突仲裁句与运行时指针。使用态 LLM 不再被仓库维护约定干扰。
- **删除 constraint references 顶部的结构自述 blockquote**：`constraints` 的 5 份局部规律 references 顶部那段「本文件是 X 的 references 变体」自述属开发态描述，已删——使用态 LLM 从 `constraints` 入口读取时该自述只占上下文、不服务执行决策。

## [1.20.0] - 2026-11-24

### Added

- **`constraints` 新增第 6 份局部规律 `yagni-ladder`（YAGNI 阶梯）**：约束解法重量——六级决策阶梯（1 需要存在吗 → 2 代码库已有 → 3 标准库/平台原生 → 4 已装依赖 → 5 一行 → 6 最小实现，命中即停）+ never-cut 负向清单（信任边界输入校验 / 防数据丢失的错误处理 / 安全 / 可访问性 / 用户显式要求——永不裁剪）+ `shortcut:` 捷径标注（技术债物化，与 `delay-decision` 的 `td-cut:` 分工：`td-cut:` 标砍角、`shortcut:` 标走重路）。触发为**信号驱动**（准备装新依赖 / 新建 helper·组件·抽象 / 写出超出任务验证字段所需能力的代码 / 用户说别过度设计——命中才查，普通实施不逐次过）。`system-engineering` 注记、`architecture.md` 依赖图谱、`td-apply` 步骤 4 兄弟清单同步 5→6。
- **方案 review 新增 change-scope 轴（scope-small / medium / large），与 tier 正交**：tier 管项目级 constraint 强度，change-scope 管 change 级 review 深度。判据复用 `td-apply/references/change-point-classes.md`（四类变更点单一事实源）：单分系统 + 无四类变更点 + 净修改面 ≤10 文件 → scope-small（降为 `td-propose` 步骤 7 一行自检，不入完整 review）；跨 2 分系统 / 命中 1 类变更点 / 净修改面 >10 文件 → scope-medium（内聚 + 耦合 + A + B）；跨 3+ 分系统 / 命中 2+ 类变更点 / 触碰 ①③ 类高危变更点（公共符号签名 / 装配点）/ proposal 含"偏离既有架构" → scope-large（内聚 + 耦合 + A + B + C + D 全量）。修复「大 change 进小 tier 系统只获得轻量 review」的缺口。
- **方案 review 检查清单从架构单视角扩展为完整 proposal 审查**：`requesting-review` 的 `architecture-review-checklist.md`（19 行）重写为 `proposal-review-checklist.md`（63 行）——在分系统切分与高内聚/低耦合之外新增 A 需求/范围对齐、B 预期行为模型质量（四判据）、C 设计取舍可逆性、D caller impact / 变更点完备性四块，按 change-scope 分节查。
- **`executing-plans` 新增「验证边界」核对**：checkpoint 必须显式区分「已验证且绿 / 未验证待跑 / 被削减」三类，作为 `verification-before-completion` 判「能否宣布完成」的依据；长任务（多任务 / 接近 compaction）必做，短任务可略。依赖技能节新增 `verification-before-completion` 预加载。
- **`verification-before-completion` 新增两条硬约束**：「红灯自行豁免」——跑出红灯不得用因果论证（"我没碰那文件"）或存量论证（"pre-existing"）自行豁免，判无关必须拿出改动前新鲜基线证据（git stash 前后对照跑通），否则默认算本 change 的红灯；「park 掉自我怀疑」——实施中对"是否与我的改动有关"的疑虑本身即视为红灯，必须当场验证或上报，不得记一句"以后再看"就继续标完成。
- **`human-in-loop` 新增「默认自主裁决」白名单与 `Ruling:` 记账**：区分真决策点与事实缺口——事实缺口类默认自主裁决并留 `Ruling: <决定> — <为什么> — <错了的代价>`，命中必停基线或四类停止条件时 `Ruling:` 无效必须停。机器自主判断对总体设计部透明，减少"缺一个事实也要停下问"的误停轮次。
- **轻量通道入口暴露**：README 新增「轻量通道」节——一次性脚本 / 原型 / 探索性实验 / 改配置 / 修小 bug 这类轻活，判为 `tier-small` / `profile-maintenance` 时不必走完整 propose→apply→archive 三步，但仍守验证与反过度工程底线；`td-apply` 步骤 1 对 `tier-small` / `profile-maintenance` 附一行轻量通道提示，`td-init` 输出末尾同步。

### Changed

- **行为层 skill `requesting-code-review` 更名为 `requesting-review`**（slash 手势随之变为 `/requesting-review`）：旧名的"code"只覆盖第 6 节 change 级收尾 review，与第 5 节方案 review（审 proposal 文档而非代码）名实不符。无 `td-` 前缀，保持"td- 标契约层入口、行为层不加"的命名分层约定。7 个契约层 / 行为层 skill 的逻辑名引用、README / AGENTS.md / architecture.md 依赖图谱 / DSH README 同步更新；DSH bundle 按 `skills/*/SKILL.md` 扫描注册，`index.mjs` 无需改动。
- **「架构 review」统一改称「方案 review」**：review 对象实为完整 proposal（清单里只有两块属架构视角），旧名系统性低估其余视角。checklist 文件、frontmatter description、`td-propose` 步骤 7/8、`td-apply` 步骤 4/5/6、`td-reverse-spec`、`change-point-classes.md` 术语同步。
- **caller impact 完备性与收尾 review 深度改由 change-scope 决定，不再按 tier**：`td-apply` 步骤 2 去掉冗余 tier-medium/large 前置（caller impact 触发条件已蕴含 scope-medium/large）；`td-propose` 步骤 6.c 改为"命中触发条件即必填 caller impact 分析节"、`td-apply` 步骤 6.3 收尾深度改用 scope 档位、`td-archive` 步骤 2 Verdict 检查、`requesting-review` 触发清单与第 6 节深度同步换轴。tier 保留项（总体设计文档 tier-large 要求、6.2 集成验证深度、audit 节奏表 3、`td-archive` 复盘深度）测的是系统固有复杂度或节奏，非 per-change 风险，明确不动，`field-assessment` tier 表与缓存不变。
- **验证削减必须记账 + 上报**（`td-apply` 步骤 5 + `executing-plans`）：因上下文压力或工作量把原定验证范围（全量测试矩阵 / 边界验证 / scenario 覆盖）砍成子集属**范围变更**——就地留 `Ruling: 削减验证 <砍了什么> — <为什么> — <漏检风险 + 补跑条件>` 并走 apply 全局必停通道上报用户裁决，不得静默降级成"最小可行子集"。

### Fixed

- **`td-apply` 绑定 `systematic-debugging` 复现隔离**：测试失败/挂起且原因不明 → 不直接修、不上报，先复现→隔离→定位根因，隔离定位完成前不得修不得报；Guardrails 新增「任务内缺陷直修」——根因在任务内（含测试基建缺陷、agent 自写测试代码、任务验证字段定义的动作）直接修不问用户，只有根因在 plan 外才走 human-in-loop 必停通道。
- **收窄「超 scope」第 4 类必停判据**（`human-in-loop`）：明确"涉及既有代码路径 ≠ 超 scope"——加法式扩展既有件是任务定义的一部分，减少误停。
- **`td-apply` / `executing-plans` / `requesting-review` / `verification-before-completion` 各补「常见合理化」表**：把 agent 压力下会用的绕过借口（"用户正忙跳过 checkpoint" / "改动小不用跑全量" / "失败是存量与我无关" / "失败原因我大概知道不用走 4-phase" / "3 次失败再试一次说不定就过"）逐条列出并当场反驳——压力下违反规则类失败靠软引导压不住。
- **`requesting-review` 补 `park` 模板措辞**：已知问题不阻塞 / `spec§X + YAGNI` 豁免的记账形态，补齐 park 动作的落点。

### Docs

- `docs/maintainer/content-authoring.md` 新增「按失败类型选规则句式」：四类基线失败（压力下违反规则 / 照做但产出形状不对 / 漏该有元素 / 行为该依赖某条件）与对应句式错配表 + 两条硬规则——塑造产出形状的问题用否定句式会适得其反（"don't X" 会被拿来讨价还价），要改正面配方；禁 nuance 从句与无作用域豁免。
- `docs/explanation/review-standard.md` 新增「精简护栏：压缩不损义」pre-send check：首句宣告意图删 / 末句 recap 删 / 否定词·代码·数字逐字保留 / 歧义句改回完整句；payload verbatim（报错、命令输出、API 签名、spec 条款、用户原话逐字不动）。
- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.19.0] - 2026-11-16

### Fixed

- **`td-propose` 全局约束核对改写为通用触发器判据**：原步骤 6.a「全局约束核对」写死四类 app 私有约束（CSP 内联脚本 / `collectI18nBindings` 装配 / 包 spec 守护 / llm-core 依赖分层）且**无条件必做**。改为现场判读的通用约束面——**约束面由现场从当前项目的 baseline spec 与既有守护机制识别**（典型面：安全策略、装配/接线、包边界守护、依赖方向；哪些面真实存在、由什么机制背书，以本项目为准），不是固定清单。触发条件从无条件必做降级为**仅当本 change 触及系统级接缝时触发**（跨边界注入、装配接线、包间依赖），对齐按需触发风格。同步删除 app 实现锚点（`pnpm check:invariants` / `scripts/check-invariants.mjs` 等）与根 AGENTS.md 引用——消除开发态泄漏与 SKILL 禁引用 AGENTS.md 的硬违规。

### Changed

- **用户呈现纪律（序号标记须带内容）**：`system-engineering` 新增「用户呈现纪律」节——向用户呈现说明文本、问题、change 提案（proposal / design / tasks）时，凡出现序号标记（`表 1/2/3`、`步骤 N`、`第 N 类`、`a1/b1` 等）必须满足「定义已在上下文 / 内联内容 / 文字重述」其一；判据一句话——**用户可见上下文里没有该序号的定义时，不得只给序号而无内容**。`constraints/references/human-in-loop.md` 同步收紧「需用户回复的条目标号规则」，新增「标签必须带内容」；`td-explore` 步骤 6 条目标号规则补运行时指针指向该纪律。
- **DSH 包装层目录迁移至 `extensions/dsh/`**（内部打包重构，用户无感知）：`dsh/{index.mjs, cordis.patch.yml, README.md}` 移至 `extensions/dsh/`，文件内容零改动；同步更新 `package.json` 的 `dsh.bundle.patch` 指向新位置、修复 `SKILLS_ROOT` 解析路径（`../skills` → `../../skills`，迁移后仍指向 repo 根 `skills/`）、更新 11 处旧路径引用（AGENTS.md / platforms.md / manifests.md / install.md / CONTRIBUTING.md / extensions/dsh/README.md）。四平台安装方式不变，DSH 仍经根 `package.json` 的 `dsh` 字段识别本 plugin。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.18.0] - 2026-11-10

### Added

- **`requesting-code-review` 新增 `PENDING_RESULT` Verdict 锚点态**：subagent 派发后其报告**尚未回传**到作者上下文时，唯一合法的机器可读锚点为 `PENDING_RESULT`（第四态，前三态 `APPROVED` / `APPROVED_WITH_CHANGES` / `MUST_FIX_CRITICAL` 不变）；下游（`td-apply` 步骤 6.3、`td-archive` 步骤 2）读 `PENDING_RESULT` 视为「review 未完成、不得进入实施」，等同阻塞直至拿到真实结果或明确转 unisolated-self 自评。补齐「委派已发起」与「结论已到手」是两个独立事件——此前锚点只有三态，无法表达"结果在路上"这一真实状态。

### Changed

- **`todo.md` git 策略从「必须提交」改为「本地 backlog 不纳入版本库」**（`todo-pool` / `td-init` / `docs/user/usage.md` 三处同步）：`/td-init` 现在把 `todo.md` 写进 `openspec/.gitignore`，跨机器 / 跨人不通过 git 同步，每个人的待办池独立；多人协作不再有条目粒度的 git 冲突面，无需人工协调。此前 todo.md 是共享事实源、必须提交，两人同时操作同一文件会产生 git 冲突。文件仍留在本地磁盘，本工作流（含 `SessionEnd` hook）照常读写。

### Fixed

- **subagent review 结果未回传时可能凭推测编造结论（`requesting-code-review` 防编造 gate）**：新增硬约束——写 `reviewed-by: subagent` 前必须逐字收到报告原文，没看到就不准写该行、不准写任何归属 subagent 的 Verdict / issues / critical；subagent 完成但报告未回传时，对应段落如实写"委派已发起、结果未回传、结论待补"并停在那里等回传，**不得**用「派发了 review」这个动作冒充「已收到 review 结论」。违反此 gate 等同编造 Verdict，会向下游传递未经真实评审的伪造结论、掩盖真问题（真实 subagent 可能判 critical 而被编造的 `APPROVED` 掩盖）。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.17.0] - 2026-11-04

### Fixed

- **td 工作流审核发现的 6 处流程缺口修复**：
  - **`td-apply` 6.4 tier-medium 粒度矛盾**：current-change audit 的 tier-medium 行由"每个关键链任务完成时触发"改述为"由 `executing-plans` 步骤 1 承载，不在本步骤重复触发"——消除「6.1–6.3 都通过后」的完成判定阶段却声明实施过程中的触发粒度这一矛盾。
  - **`requesting-code-review` 补 review 报告落盘规定**：第 3 节新增「报告落盘」——change 级收尾 review 落盘到 `openspec/changes/<name>/reviews/`、架构 review → `proposal.md` 末尾、checkpoint review → `tasks.md` 验证证据附注；下游（`td-apply` 6.3 / `td-archive` 步骤 2）读落盘文件而非会话记忆，跨会话后 Verdict 不丢失。
  - **`td-archive` 步骤 2 加 change 级收尾 review Verdict 检查**：复核 `td-apply` 步骤 6.3 结论——`APPROVED` / `APPROVED_WITH_CHANGES` 放行，`MUST_FIX_CRITICAL` 或无报告 → 阻塞 archive；缺报告且无法回溯 → 问用户是否重跑 6.3。堵住"6.3 判 critical 但直接 archive"的漏归档缺口。
  - **`td-propose` 步骤 7 tier-small 架构自检落点明确**：一行自检"跳过架构 review：无实质新架构决策"记录到 `proposal.md` 的"系统工程影响评估"节末尾，供 `td-apply` 步骤 4 复核时读取。
  - **`executing-plans` 步骤 1 >2x 估时触发条件引用任务模板估时字段**：消除对未定义字段的依赖。
  - **`writing-plans/references/task-template.md` 新增可选 `估时` 字段**：作为 `executing-plans` >2x 判定的单一事实源。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.16.0] - 2026-11-03

### Added

- **DeepSeek Harness (DSH) 平台支持**：新增 `dsh/` 包装层——`dsh/index.mjs`（ESM、零运行时依赖，152 行）从 `skills/*/SKILL.md` 读取 18 个 skill 经 `ctx.skills.registerProvider` 注册进会话目录；`dsh/cordis.patch.yml`（bundle 补丁层）insert 一行 `{id: total-design-skill-provider, name: ./index.mjs}`；根 `package.json` 新增 `dsh.bundle.patch` 字段指向该 patch。DSH 是第四个支持的平台（atomcode / Claude Code / Pi Agent / DSH），`skills/`、`commands/`、`hooks/`、根 `plugin.json`、`.claude-plugin/` 均零改动，既有平台加载现状不受影响。已知限制：DSH 不扫描 `commands/*.md`（7 个 `td-*` 命令由同名 user-invocable skill 的手势天然等价，`td-list` 在 DSH 下缺失可用 bash 直跑 `openspec list`）；`hooks/` 无对应加载器（`.td-state/` 校正需改写为 Cordis 事件订阅，属后续工作）。
- **Pi extension 原生 `td-list` 与会话结束状态同步**：`extensions/pi-agent/index.ts` 由纯桥接扩展为「桥接 + 原生实现」——`td-list` 无同名 skill，不再走 `/skill:` 桥接，直接跑 `openspec list` 把真实结果交给 agent 格式化为态势表（失败不崩溃会话，提示确认 OpenSpec CLI）；`session_shutdown` 时复用 `hooks/td_state_sync.js` 导出的纯函数（不复制逻辑，与 atomcode / Claude Code 的 SessionEnd hook 同一单一事实源）校正 `openspec/.td-state/*`。补充：真实类型标注（`ExtensionCommandContext`，Pi 升级时捕获签名漂移）、`ATOMCODE_PLUGIN_ROOT` env 注入（供 hook 读 audit 报告模板）、`expandPromptTemplates` / `deliverAs` 显式开启（否则 `/skill:` 被当普通用户文本发给 LLM）。
- **DSH 安装说明**：`dsh/README.md`（66 行）——三种安装方式（Web 插件页 / `dsh plugin` CLI / `plugin_manager` 工具）、已知限制、一致性说明。
- **DSH 平台文档**：`docs/maintainer/platforms.md` 补 DSH 加载路径与差异表。

### Changed

- **文档按读者分层重组**：README / AGENTS.md 的维护细节拆入 `docs/`——`docs/user/install.md`（用户：四平台安装）、`docs/user/usage.md`（用户：命令用法、平台差异、FAQ）、`docs/maintainer/platforms.md`（四个平台怎么加载）、`docs/maintainer/manifests.md`（manifest 字段、一致性、发版）、`docs/maintainer/content-authoring.md`（SKILL / 命令编写细节）、`docs/explanation/architecture.md`（架构、依赖图谱、设计评估维度）、`docs/explanation/review-standard.md`（使用态 LLM 审核四维清单）。README 精简为入口（安装矩阵表、命令清单、工作流），AGENTS.md 精简为开发 agent 的 always-on 规则（含「文档地图」单一事实源指针）。
- **audit 触发时机收拢为 `td-system-audit` 单一持有**：`td-system-audit` SKILL.md 删除「触发时机」节（频率触发 + 信号触发原分散于此处），改由 `executing-plans` 步骤 1 的「current-change audit」触发点 + `td-archive` 步骤 5.2（project scope 频率计数）承载——「audit 何时触发」不再由 skill 正文自我声明，而由流程编排单一持有；`constraints/references/critical-buffer.md` 同步删除「触发时机」节（audit 发现关键链缓冲压缩 → 触发本文件重新规划，归口 `td-system-audit` 信号触发）。

### Fixed

- **关键链任务 review 触发关系澄清**：`requesting-code-review` 触发时机节改述——每完成一个关键链任务 → 触发 checkpoint（`executing-plans` 步骤 1）→ checkpoint 时做本 review，不是独立于 checkpoint 的触发点，消除「关键链任务完成即 review」的独立触发歧义。
- **`td-propose` 设计决策可逆性检查补触发指针**：步骤 6.a 新增「设计决策可逆性检查」条——propose 阶段新出现的设计决策若用户犹豫或写"先选 A 以后再改"，触发 `constraints/references/delay-decision.md` 区分两类决策；探索阶段已检查过的决策不重复查。
- **`td-archive` description 补「复盘」触发词**：触发场景补 "复盘"（与 `td-system-audit` 的"复盘"触发词去重——`td-system-audit` 移除"复盘"保留"最近推进不顺"，audit 与 archive 的触发边界由 description 词区分）。
- **`td-system-audit` description 移除「复盘」**：与上一条配套——audit 是周期自检、archive 是完成后复盘，触发词不再重叠。
- **`td-system-audit` 触发时机收拢后的两处悬空引用**：refactor 删除「触发时机」节后正文仍留两处 `「触发时机」` 指针——步骤 1（频率达阈值判定归 `td-archive` 步骤 5.2）与 Guardrails（信号触发不受频率限制）指向已删节；改为指向新单一持有者（`td-archive` 步骤 5.2 project scope 频率计数 / `executing-plans` 步骤 1 current-change 按关键链任务粒度触发 / 使用态 LLM 判读 description 与 `executing-plans` 步骤 1 的信号触发），消除断链。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.15.0] - 2026-11-02

### Added

- **code review 工具对接规范与判定判据（`requesting-code-review`）**：第 3 节「Review 报告」新增「严重度映射」——环境自带 code review 工具返回的 P0/P1/P2/P3 按下表映射到本 skill 的分级（P0 构建/服务中断、数据损坏、密钥泄漏、鉴权绕过 → critical 阻塞；P1 高概率运行时错误、安全风险、数据一致性问题 → critical 阻塞；P2 特定条件触发的 bug、边界错误、错误处理缺失、关键测试缺失 → warning 可延后；P3 次要可靠性问题、可选改进 → nit 或 warning 按具体影响判级），映射由使用态 LLM 完成，工具输出不是分级最终裁定。同节新增「噪声抑制」——可判定的 actionable suggestion 最多标 warning 不得升 critical；纯偏好类命名、格式化、import 顺序、纯风格项一律不列入 Issues（留给 formatter / linter）；命名按「是否误导」判级（`getX` 删数据、`isEnabled` 存禁用态、拼写破坏符号一致性 → 按真实严重度处理，不当作 nit）。
- **tool 对接的执行方式细化（第 6 节 change 级收尾 review）**：工具优先路径补「Impact plan 预处理」——若工具支持从 diff 生成结构化探索计划（按 changed files + 高风险符号 + 生命周期/契约节点渲染 review plan），先取该计划作为 reviewer 的探索入口，把无依赖的 `read_file` / `grep` / `ast_grep` 调用并发发出；否则直接从 diff 起。补「可选透传参数」——若工具支持按语言/文件模式注入领域规则目录（`rules_dir` 类）与轮次/时长上限（`max_rounds` / `max_duration` 类），把 tier 分层的强度上限作为范围输入传入（工具原生能力，本 skill 不内置规则内容）。
- **`td-system-audit` 价值前提节**：本 skill 是否有东西可审取决于项目是否已接入完整 td 工作流——审计输入来自三个源头（current-change scope 的 proposal/design/tasks、project scope 的 baseline 锚点、实际 vs 预期复盘与频率计数），全部由 propose→apply→archive 循环沉淀；项目零散使用 td（只 propose 不 archive、从未 reverse-spec）时审计产出应理解为合规性检查而非项目健康检查，要审到项目健康度先走通完整循环或建立 baseline。

### Fixed

- **探索产出事实性约束（`td-explore`）**：原「先查仓库再提问」段升级为「先验证为事实（提问与产出都适用）」——事实性陈述无论是要问用户的问题还是探索产出里的陈述（候选方向的优缺点、系统工程影响评估、对现状的判断如「文件是否 tracked」「命令实际行为」「配置字段作用范围」）都是 agent 自己的工作，先验证为事实再陈述。分两层：仓库内能查到的读到的就引用不凭推断补全、可当场验证的当场验证不能靠直觉；仓库内查不到但属外部世界客观事实的（库/框架 API 行为、CLI 参数实际作用、依赖版本兼容性、配置字段语义、生态现状）必须联网搜索官方文档 / 源码 / issue 验证，不能直接当事实陈述。验证过的陈述带证据来源（仓库路径 / 文件:行 或文档、issue 链接）；两层都验证不到的明确标注为假设，不假装已确认。
- **矛盾处置责任链补齐（`td-explore` / `td-propose` / `td-archive`）**：原矛盾链路只覆盖 explore → archive（archive 时矛盾仍在 → 触发 human-in-loop），propose 承接环节缺失，矛盾可能悬空到 archive 才被一次性暴露。补齐三处——`td-explore` 步骤 3 矛盾迭代终点点名 `td-propose` 步骤 6.a；`td-propose` 步骤 6.a「系统工程影响评估」新增「矛盾承接」条（proposal 须显式描述本 change 承载的需求权衡 + 设计侧如何处置：两全 / 取舍+理由 / 留待 archive 对照，这是描述义务不是拍板门，取舍本身是否需用户确认仍按 human-in-loop 必停场景 5 判定）；`td-archive` 步骤 3 复盘新增「需求权衡处置」字段（实际权衡结果 / 是否仍矛盾，仍矛盾 → 触发 human-in-loop 交还用户处置）。
- **`requesting-code-review` 兜底路径复验判据收严**：LLM 人工 review 的逐 finding 复验由「重新打开对应文件与行确认问题真实存在」收严为「确认问题真实存在于被改代码本身（不是既有旧代码、不是无关兄弟路径），且触发条件可由 diff 与周边代码推出（不必已发生，但须能说出在什么条件下发生什么失败）；指不出对应行区间或说不出触发条件的候选 → 剔除，不进报告」。
- **`requesting-code-review` 与 `systematic-debugging` 明确可显式调用**：frontmatter `user-invocable` 由 `false` 改为 `true`——两者此前为流程编排触发（td-apply 内部调用），但用户显式要求 review / debug 时应作为独立入口可调用，消除触发歧义。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.14.5] - 2026-10-19

### Fixed

- **`requesting-code-review` 架构 review 的隔离载体判据修正**：第 2 节「Review 上下文隔离」第一档「环境自带的 code review 工具」原表述未界定适用范围，使用态 LLM 在架构 review 场景会误试第一档工具。初版修正按"是否有真实 diff"分档，判据仍错——`td-propose` 步骤 6 创建的新 artifact（proposal / design.md / tasks.md）在 git 里就是有 diff，"无 diff 对象"不成立。终版判据锚到"本 skill 定义的 review 维度是否落在工具 reviewer 内置覆盖范围内"：code review 工具的 reviewer 内置维度是代码的 correctness / security / reliability，而本 skill 第 5 节架构 review 的检查清单是 `references/architecture-review-checklist.md` 定义的高内聚 / 低耦合 / 循环依赖 / 隐式依赖，超出工具 reviewer 覆盖范围，工具跑不出本 skill 定义的检查语义。第 5 节架构 review 新增「隔离载体」锚定句：优先级从 subagent 起，跳过第 2 节第一档。第 6 节 change 级收尾 review 不受影响（review 对象是 working tree 里的真实代码 diff，维度语义与工具匹配，「工具优先」保留）。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.14.4] - 2026-10-14

### Added

- **Pi Agent slash 命令桥**：新增 `extensions/pi-agent/index.ts`（Pi extension 入口，71 行），通过 `pi.registerCommand` 注册 8 个短命令 `td-init` / `td-propose` / `td-explore` / `td-apply` / `td-reverse-spec` / `td-archive` / `td-system-audit` / `td-list`，`handler` 内以 `sendUserMessage` 将 `/td-<verb> <args>` 转发为 `/skill:td-<verb> <args>`——Pi 侧原本只能通过 `/skill:td-*` 长前缀调用，本次补齐与 atomcode / Claude Code 一致的短命令入口。`package.json` 的 `pi.extensions` 数组指向该扩展，与既有 `pi.skills` 并存——`pi.skills` 继续加载 18 个 skill，`pi.extensions` 只承载命令注册逻辑，两者职责正交。

- **加载路径与既有平台对齐**：atomcode / Claude Code 通过 `.claude-plugin/plugin.json` 加载 `commands/` 目录获得 8 个 slash 命令；Pi Agent 无命令系统、只有 skill 加载器与 extension 机制，因此走 extension 桥接而不是复制 `commands/`——`commands/td-*.md` 8 个命令文件保持零改动，Pi 侧的命令描述文本与 `commands/` 目录里的 description 保持同步（人工维护口径，无单一事实源强约束）。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.14.3] - 2026-10-14

### Fixed

- **撤销 1.14.2 对 8 个 `td-*` 命令补写 `user-invocable: false` 的元数据变更**：1.14.2 把 `user-invocable: false` 追加进 `commands/td-*.md` 8 个命令文件的 frontmatter，属字段集一致性补齐；但该字段并未改变命令行为（`disable-model-invocation: true` 已充分表达 slash-only 语义，见 AGENTS.md「命令文件编辑」节极薄模板——模板字段集仅 `name` / `description` / `args`），且从未推送至远端。为收紧 AGENTS.md「命令文件编辑」模板的字段集一致口径、避免命令文件与模板产生字段集分叉，1.14.3 以 revert commit `ecc5aba` 撤销该变更，`commands/td-*.md` 回到与 1.14.1 完全一致的状态。

**发布范围提示**：1.14.2 tag 只在本地生成、从未推送到远端，下游无消费记录；1.14.3 是当前唯一应安装的版本。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.14.2] - 2026-10-11

### Changed

- **8 个 `td-*` 命令补写 `user-invocable: false` 元数据**：`commands/td-apply.md` / `td-archive.md` / `td-explore.md` / `td-init.md` / `td-list.md` / `td-propose.md` / `td-reverse-spec.md` / `td-system-audit.md` 8 个命令文件的 frontmatter 统一在 `disable-model-invocation: true` 之后补一行 `user-invocable: false`。与 `disable-model-invocation: true` 并列，明确 slash-only 入口语义——这两条字段是 AGENTS.md「命令文件编辑」条中声明的字段集，此前 8 个命令文件只声明了 `disable-model-invocation`，未同步补写 `user-invocable`，属元数据一致性遗漏。命令正文、`args` 字段、`description` 均未变更，agent 加载行为、slash 触发路径、契约流（propose → apply → archive）全部不变。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.14.1] - 2026-10-05

### Fixed

- **`hooks/td_state_sync.js` 去重键形态不一致致 audit-history 全量重追加**：`syncAuditHistory` 从历史 `report:` 字段直接入 `known` 集合，键形态是 `audits/YYYYMMDD-HHMMSS-<name>.md`（带前缀）；而 `readdirSync` 产出的是裸文件名 `YYYYMMDD-HHMMSS-<name>.md`——两侧键形态不一致，去重恒失效，每次 `SessionEnd` 都把全部历史 report 重新追加一遍。实测真实项目 `.td-state/audit-history.yaml` 膨胀到 2095 条镜像。修复：入集合前统一走 `path.basename` 归一化，两种形态均收敛为裸名。
- **完整性 marker 剥 `#` 层级存内容——完整报告被误判为 incomplete**：`loadReportMarkers` 从 `references/audit-report-template.md` 抓 H2/H3 标题（`^#{2,3} `），存入的 marker 含 `##`/`###` 前缀；`isCompleteReport` 用 `includes` 匹配。当 agent 落盘报告时用 H1 层级（同一标题，不同层级），`includes` 判 false，完整报告被全量写入 `.td-state/.incomplete.log`。修复：marker 只存标题内容、剥掉 `#` 层级，`includes` 按内容匹配、层级无关；`HEADING_RE` 放宽到 `^#{1,6} ` 覆盖任意标题层级，`FALLBACK_MARKERS` 同步改为内容形态。
- **`hooks/td_state_sync.js` 加 `require.main` 入口守卫与函数面导出**：原脚本尾部无条件 `main()`，`require` 即执行——无法在测试中引入而跳过执行，上述两处状态写入缺陷因此漏网。修复：包 `if (require.main === module)` 守卫 + `module.exports` 导出 `loadReportMarkers` / `isCompleteReport` / `findProjectRoot` / `syncArchiveCounter` / `syncAuditHistory`。

验证：临时副本连跑两遍幂等（二遍零写入 / `.incomplete.log` 自清 / 99 条镜像不重追加）+ 真实环境零写入。

## [1.14.0] - 2026-10-04

### Added

- **`td-cut:` 砍角标注约定**（`constraints/references/delay-decision.md` 新增「`td-cut:` 砍角标注」节）：实施中故意砍角（降级实现、留已知上限的简化）必须在代码处留一行 `# td-cut: <砍了什么角>, <已知上限>, <升级路径>` 标注——只标有真实 ceiling 的故意砍角，不替代 TODO 池记账。配套三处：`td-apply` 执行循环步骤 2（故意砍角时留标注）、`td-archive` 前置检查（标注收敛核对：已升级 / 已进 TODO 池 / 用户确认接受为长期现状，未收敛停下问用户）。借鉴 ponytail 的 `ponytail:` 注释约定，转译接入 td 的 delay-decision → archive 闭环。

### Changed

- **td-propose 步骤 7 架构 review tier 分层**：`tier-small` 从无条件完整架构 review 降为一行自检（"本 change 是否引入新的分系统切分或偏离既有架构？"——无则记录跳过理由直接进步骤 8，有则走完整流程）；`tier-medium` / `tier-large` 不变。`requesting-code-review` 触发时机节同步标注 tier 分层强度由 `td-propose` 步骤 7 持有。风险论证：tier-small 误跳过的代价有界（apply 的 caller impact 实测 + 后续 change 可恢复），判据与既有 caller impact 分析的 tier-small 可跳过对齐。
- **td-propose 步骤 8 校验收窄**：`openspec validate --all` 改为本 change 定点校验（`openspec validate "<name>" --type change`，OpenSpec CLI ≥ 1.12 实测支持）——其他既有 change 的旧问题不再阻塞 propose，全库校验职责移至 `td-archive`。
- **td-archive 步骤 4 补全库结构校验 gate**：`openspec validate --all --json` 作为归档 gate 收口——其他 change / 主 spec 的问题提示不阻塞但必须记录；本次归档引入的问题（如 sync 后主 spec 结构损坏）阻塞修复。与 propose 侧收窄构成"建 change 只管本 change、闭合点管全库"的职责再分配。

### Docs

- release 文档同步（本条目与 RELEASE_NOTES.md）。

## [1.13.0] - 2026-10-04

### Added

- **td-explore frontier 轮次推进与事实/决策分工机制**（`skills/td-explore/SKILL.md` 步骤 4）：需用户拍板的决策点不止一个时，每轮只抛前提已确定的可达决策点全集（附基于现场证据的推荐默认值），依赖未决问题顺延下一轮，回答后重算可达集；事实类问题 agent 仓库自查（收编原「先查仓库再提问」段），自查进行中不阻塞其余问题；每轮问题编号沿用 human-in-loop 条目标号规则。1-2 个决策点时退化为单轮，不套轮次仪式。explore 产物形态不变，`td-propose` greenfield explore 检查与产物合并零影响。

### Docs

- **AGENTS.md 审核标准维度 2 新增「结构性断言与仓库现状一致」判据**：正文/references 中的无条件结构断言（"N 个 skill""X 负责 Y"）逐一对照仓库现状核对，过时断言（实例：`audit-frequency.md` 的"3 个 tier skill"在 1.6.0 收拢后失实）= 冲突；末句说明该判据与 grep 锚点验证不重复的单独存在理由。仅开发态审核流程，运行时资产零改动。

## [1.12.1] - 2026-09-30

### Fixed

- **td-reverse-spec 「入口契约」锚点断链**：原「入口契约」形态是加粗强调句（非标题节），`td-system-audit` 步骤 6 的映射表按节名「入口契约」检索时无法定位；改为 `## 入口契约` 标题节，明确列出第一入口（首次建立 baseline）与第二入口（漂移定向刷新）两条契约。
- **profile-maintenance 轻量 proposal 模板漏必填字段**：`field-assessment/references/profile-maintenance.md` 特殊规则 4 的「轻量 proposal」模板列 5 项字段，比 `td-propose` 步骤 6.c 的必填节少「与既有架构/风格的遵循关系」第 6 项；补上第 6 项并同步说明文字（5 项 → 6 项），修复使用态 LLM 按模板填写会漏字段、`requesting-code-review` 第 1 节「Code consistency」维度失去数据源的问题。
- **开发态调用方清单泄漏进 references**：5 处「触发方：X 步骤 Y」括注按 AGENTS.md「SKILL 与 references 禁止开发态语句」判据清理——`todo-pool` 两处触发方改为「入口契约」执行条件（保留"用户同意→执行 / 拒绝→跳过"的执行前提，删除调用方身份清单）；`audit-frequency.md` 表头段与末尾段删除 `td-archive 步骤 5.2 / executing-plans 步骤 1 / td-apply 步骤 6.4` 调用方清单，改为功能性表述；`constraints/references/wip-limit.md` 与 `human-in-loop.md` 的「（触发方：td-system-audit 步骤 6）」括注删除（触发场景本身保留）。按风险不对称性判据保留 `audit-frequency.md` 表 3 tier-medium 行的 `executing-plans 步骤 1` 触发 skill 列——删除会造成 tier-medium current-change audit 触发归属死链（不可恢复），保留可恢复。
- **协议格式分叉与流程约定缺口**（`audit-history-template` / `td_state_sync.js` / `td-archive` / `scenario-test-map-template` / `change-point-classes` / `requesting-code-review`）：audit-history 模板要求 timestamp 带时区偏移、report 路径带 `audits/` 前缀、追加前判重；`td_state_sync.js` hook 补记格式对齐模板约定（本地时间补时区后缀 + `audits/` 前缀），fixture 双环境比对验证产出等价；`td-archive` 步骤 3 复盘节落点统一为 `proposal.md`，消除 tasks.md/proposal 分叉；scenario→test 覆盖账本产出加两项机械校验（测试文件路径存在性 + scenario 名称与 spec 逐字一致）；caller 实测锚核对补双类断言约定（`contains` 子串锚 + `toBe` 精确锚，任一缺漏均漏检）；LLM 兜底 review 加逐 finding 复验要求（对照代码实证后进报告，实施者自审场景下记忆性误报率最高）。

### Changed

- **td-propose 三处 spec 填写约束加固**：借鉴 Spec Kit 的 specify / checklist 模板可判定判据，给 `td-propose` SKILL.md 三处内容规范加固——全部为「填法约束」，不新增必填项集合、不改字段定义、不新增 apply-ready 判据、不新增 artifact / 命令 / 依赖：
  - 步骤 3 human-in-loop 触发项下新增澄清量化约束（≤3 问 + 优先级 scope > security/privacy > UX > 技术细节 + 5 类合理默认不追问 + 4 条跳过条件）；
  - 步骤 6.c「系统工程影响评估」字段列表后新增「预期行为模型」与「整体性能预期变化」四判据（可测量 / 技术无关 / 用户视角 / 可验证）+ 不适用降级路径（不为了凑判据生成伪量化字段）；
  - Guardrails 末尾新增整节 N/A vs 行级 N/A 处理规则（"大多数不适用→删节 + 开头一行说明"判据）。
- **仪式性「归位」段清理**：删除 4 个 td-* SKILL.md 的纯标签「反馈控制回路归位 / 核心论点归位 / 前馈控制准备环节」段——只贴原则标签、不写约束本 skill 的哪个动作，按 AGENTS.md「设计变更评估维度」节仪式性内容判定线判定为仪式性 → 删除；`system-engineering` 的「反馈控制回路」节作为根节点保留（仍是唯一归位锚点）。

### Docs

- `docs/feat/td-plugin-improvements-2026-09-24.md` 新增（958 行）：td 工作流 plugin 改进清单设计讨论稿——非运行时资产，供后续演进参考。（2026-12-10 归档至 `docs/archive/`，判定收敛为 1.5 / 1.2 / 1.7，其余不做或已被现有机制覆盖。）

## [1.12.0] - 2026-09-21

### Added

- **agents-md-hygiene skill（配置层，第 18 个 skill）**：指令文件（AGENTS.md / CLAUDE.md / `.atomcode.md` 等）编写规范——主指令文件体量上限、写入前判重与三选一归属判定、超限拆分指针化按需加载、与 `openspec/specs` 的单一事实源联动（含无 openspec 结构的降级路径），附增改/瘦身子流程。`user-invocable: false`，由 agent 判读触发。
- **review / audit 判级须证据指位（`requesting-code-review` + `td-system-audit`）**：非 OK 判定必须给出证据位置（文件:行号或 artifact 指位），无证据的 critical 自动降级为"待验证疑点"，走 `human-in-loop` 显式路由用户求证，agent 不替用户拍板；review 报告 Issues 上限 5 条。audit 报告模板对照清单改为三态判定（符合 / 违反 / 存疑），违反须指证据位置，新增存疑列；`td-system-audit` 步骤 6 新增存疑路由——存疑发现不进修复表，先向用户求证再决定是否触发修复。
- **WIP 连续 override 检测（`constraints/references/wip-limit.md`）**：WIP 超限提示时若检测到已有 change 的 `proposal.md` 记录过 override，额外提示"已连续 override，WIP 硬约束正在失效"——防止 override 滥用。

### Changed

- **使用态审核收敛（约 30 个文件）**：按使用态 LLM 视角四维度审核收敛重复表述与错列——强度表述统一改为按 `field-assessment` 表 1/表 2/表 3 取值的引用式；失败次数阈值（debug 2 次 / 反思 3 次）收敛至 `systematic-debugging` 单一权威；TDD / writing-plans 依赖技能节移除按需触发项；tier 变体文件删除零信息量 audit 频率指针节，tier-large 层次观段收敛为指向 `subsystem-tiering.md` 的一行指针；`td-explore` 步骤 4 评估维度收敛为指向步骤 5；`constraints`「如何被引用」节收敛为指向子约束映射表。
- **subsystem-tiering 持久化表述修正**：与 yaml 模板口径对齐。

### Docs

- AGENTS.md：「SKILL 不可引用 AGENTS 文件」规则补对象性豁免判据（操作对象 ≠ 权威引用——skill 职责就是操作用户项目的指令文件时，文件名以被处理数据身份出现合法）；skill 计数 17→18、命令计数说明同步。
- README.md：skill 计数 17→18，配置层分布 2→3。

## [1.11.0] - 2026-09-19

### Added

- **scenario→test 覆盖账本（specs↔tests 可追溯性闭环）**：`applyRequires` 含 `specs` artifact 的 change，proposal 定型后须产出覆盖账本——specs/ 里每个 `#### Scenario:` 映射到一个具名测试，格式与 `N/A` 规则见新模板 `td-propose/references/scenario-test-map-template.md`。`td-propose` 步骤 6.c 新增必填项：unmapped scenario → 回 6.b 补测试意图，或显式标 `N/A` 并附等价机械校验项；tier-small 仅当 `applyRequires` 含 specs 且含可执行测试面时强制。`td-apply` 步骤 2 补 apply-ready 前置检查（缺账本不算 apply-ready）、步骤 6.1 补账本审计（非 `N/A` 行全 🟢 且 `N/A` 行等价机械校验通过，缺 → blocking defect）。`td-archive` 步骤 3 复盘新增账本状态字段（全绿 / 有哪些 `N/A` 条目及理由）。此前任务粒度 / change 粒度 / 系统粒度三个验证粒度之间没有 scenario 粒度可追溯性，scenario 可写得很具体、任务全绿、却从未被任何测试断言。
- **Review 上下文隔离（`requesting-code-review`）**：新增共享前置约束节，适用于第 5 节架构 review 与第 6 节 change 级收尾 review（checkpoint review 同样适用）——review 作者与被审对象同源时不得在 authoring context 内联自评。隔离载体按优先级：环境自带 code review 工具 > subagent（fresh-context，同模型）> 同上下文自评（降级，不阻塞不询问）。唯一硬约束：降级时 Verdict 锚点行须标注 `reviewed-by: unisolated-self`，不得无标注降级、不得跳过检查维度、不得编造 Verdict；tier 只影响标注强调程度（tier-large 须显著标注置信度低于有隔离版本），不决定能否降级。review 过程只读——critical 判出后的修复是作者动作，不是 reviewer 动作。
- **Verdict 机器可读锚点行（`requesting-code-review`）**：review 报告 Verdict 节首行改为三态锚点（无 critical = `APPROVED`；有 warning 且用户接受延后 = `APPROVED_WITH_CHANGES`；有 critical = `MUST_FIX_CRITICAL`），第二行 `reviewed-by` 标注隔离状态，第三行自由文本保留服务人读；下游 `td-apply` 步骤 6.3 优先读锚点行，缺锚点行按 `MUST_FIX_CRITICAL` 保守处理，不静默放行。Verdict 前置验证：给出"可以继续"之前先触发 `verification-before-completion` 拿验证证据。
- **artifact 术语纪律（`td-propose` 步骤 6.b）**：artifact 写作时沿用用户原词与既有 baseline spec 的既有术语，同一概念只用一个词——不另造同义词、不在中英之间随意切换，用户原词优先；降低术语漂移对 TDD 期望推导（从 spec 场景推导期望）与后续 change 检索的损害。

### Fixed

- **tier-medium caller 实测信号清单收窄（`td-apply` 步骤 4）**：原信号清单只含"变更点属 ①③ 高危类"，纯 ②（Protocol 方法变更）或 ④（返回值语义变更）的跨分系统 change 在 tier-medium 下可完全绕过 apply 侧实测，与 `change-point-classes.md`"命中触发条件即进入三层防护"的权威承诺矛盾；扩为"命中四类变更点任一类"，与触发条件权威对齐，堵住行为空洞。
- **架构 review「接口偏大」判据可判定化**：`requesting-code-review/references/architecture-review-checklist.md` 低耦合维度补可判定信号——调用方无需理解模块内部结构即可正确调用；需先读懂内部实现才能用 → 接口偏大信号（分级仍为 warning，不阻塞）。

### Docs

- AGENTS.md（仓库元文档，非运行时资产）：新增「设计变更评估维度」节——重量（量化表）/ 价值（场景分解 + 价值来源判据逐项标注工程痛点 vs 生态对齐）/ 代价（分级表）/ 风险不对称性（判错双向代价对称性）/ 结论（做 / 不做 / 缩窄范围做三选一），作为动笔前第二道前置门；含哲学漂移判定问句（"这是谁的思路"答案是否仍唯一）。
- schema-borrowing 设计稿（`docs/archive/`，非运行时资产）：v3→v6 复核后归档，必要集 A3+B1+A1+A2 已落笔进运行时资产（即本版本 Added / Fixed 各项）。

## [1.10.1] - 2026-09-13

### Fixed

- **td-* 命令与同名 skill 双重注册进触发列表**（8 个命令文件）：命令 description 与同名 skill 的 frontmatter description 同时进 agent 的触发列表，同一逻辑名双重注册——命令文件本是极薄 slash 入口，自动触发语义应由 skill 单一承载，命令不应占触发位。修复：`argument-hint` 字段替换为 `disable-model-invocation: true`，命令移出自动触发列表（slash 显式调用不受影响）；description 精简为一句核心描述，移除触发场景枚举与尾句句号，触发判断收敛到同名 skill。

- **td-propose 步骤 6.c 补「任务主体约束」必填项**：tasks.md 必填项由「关键链标注 + project buffer」扩为「关键链标注、project buffer、任务主体约束」——每条 task 主体必须是 agent 能**编程性执行**的动作（写代码 / 跑测试 / 执行 CLI / 改配置等），非编程性动作（人工目测 / 用户验收 / 第三方审批 / 人工回归测试等）不得作为独立 task，降级为该 task 的 `验证` 字段；权威定义引用 `writing-plans/references/task-template.md`「任务主体约束」节，并补主体不合规时回 6.b 补写的回退指引。根因：使用态 LLM 触发 propose 时预加载依赖只有 `system-engineering` + `field-assessment`，`writing-plans` 是 `user-invocable: false` 不进 system prompt——约束存在但未被预加载，LLM 填 OpenSpec 空 template 时按先验补出"手工 UAT 走查"类非编程性 task。本次只堵 propose 入口，`td-apply` 步骤 2 对称校验未同步（历史 tasks.md 走 apply 不被拦，新 propose 走 6.c 会被拦）。
- **审计落池未做候选资格判定导致待办池污染**：`todo-pool`「落池条目」子流程新增候选资格权威判定——落池条目必须是 backlog 候选（想做、用户认可、但暂不排期的开发工作），已交付内容的验收/验证手段（代码已写、测试已过）与不可改写为可验证结果的问题陈述**不落池**；`td-system-audit` 步骤 5 改为引用式前置判断，判定不适用直接跳过、不向用户提出询问——修复审计报告把"已完成 change 的验收步骤"当 backlog 候选落进 `openspec/todo.md`。

### Docs

- AGENTS.md（仓库元文档，非运行时资产）：版本发布流程节澄清版本号 bump 是发布决策、不是改动的自动后果。

## [1.10.0] - 2026-09-08

### Added

- **TDD 变异自检（`test-driven-development`）**：high 风险测试全绿后做一次变异自检——临时翻转一处核心断言对应的产线逻辑（改返回值 / 破坏边界），确认测试集转红后还原；不转红 = 该断言什么都没保护，回测试设计步骤重写。medium / low 不做。
- **设计回写（`td-apply` 步骤 5）**：实施途中发现 design / spec / proposal 与代码现实冲突 → 全局必停，触发 `human-in-loop` 让用户拍板：回写 artifact（改完继续）或改代码迁就（仅限实现细节冲突）；用户选回写则更新对应 artifact 并在 tasks.md 记录，且受影响任务的既有验证证据作废——重跑全绿后才继续实施。
- **wip-limit「常见合理化」对照表**（`constraints/references/wip-limit.md`）：4 类 agent 自我说服（"就超一个""change 互不相关""先 override 回头立刻 archive""合并几个 change 一起过"）逐条给出现实反驳，与「触发时机」节的二次 override 提醒衔接。
- **td-archive CLI 加持**：步骤 3 对照源 2 存在时用 `openspec show "<name>" --diff`（OpenSpec CLI ≥ v1.11）取本 change 对主 spec 的真实变更行，契约对照只审 diff 命中行；步骤 4 sync 后跑 `openspec validate --archived`（≥ v1.9）自证归档完整性。两个 flag 均带版本降级，低版本不阻塞 archive。
- **td-explore「先查仓库再提问」**：事实类问题（"现在 X 是怎么做的""有没有 Y 配置"）先在仓库自查（代码 / `openspec/specs/` / config / README），已有事实不问用户；确需提问时附基于现场证据的推荐默认值；仓库证据与用户认知冲突时摆证据让用户裁决。
- brooks-law「协调成本」论据补量化：沟通路径数按 n(n-1)/2 增长，协调成本随并行成员数超线性上升。
- AGENTS.md 审核维度 3 新增「仪式性内容」检查线（仓库元文档，非运行时资产）：方法论文本须绑定执行动作，给出判定线与「服务的主基调原则」节合格形态（声明原则 + 约束的动作，收紧写法而非删节）。

### Changed（行为变更）

- **brainstorming 内联进 `td-explore`，skill 数 18 → 17**：提问提炼方法论成为 td-explore 内建流程，无功能损失；`/total-design:brainstorming` 显式调用入口消失，需求不清场景由 `/td-explore` 承接（其 description 已含"优先路由到这里"语义）。AGENTS.md / README / 各 SKILL.md 引用全部同步，运行时资产零残留。
- **td-archive 步骤 3 复盘深度按 tier 分层**：`tier-small` 只对照 2 字段（实际影响分系统 + 预期行为模型验证），`tier-medium` / `tier-large` 保持 5 字段——小系统的 5 字段对照表是纯形式化。
- **td-apply Guardrails 并行例外**：「不跳过任务，按 tasks.md 顺序」补「tasks.md 显式标注并行的任务除外」。
- **token 优化**：指令侧冗余精简（21 文件 -83 行）；高频预加载段收敛（system-engineering 四条展开、6 处归位段、executing-plans body 63→50 行）——每次 propose+apply+archive 生命周期省约 700-900 token；writing-plans / test-driven-development / requesting-code-review / systematic-debugging 4 个行为层 skill 补精简版「服务的主基调原则」节。

### Fixed

- **初始 spec 建立的写入方表述**（profile-greenfield）：propose 以 change 的 spec delta 形态建立初始 spec，由 archive sync 落进 `openspec/specs/` 成为 baseline——propose 不直写主 spec 目录（原表述易被读成 propose 直写）。
- **td-propose 步骤 6.a 补读 baseline spec**：会话上下文无本次 change 触及分系统的 baseline spec 内容时，读 `openspec/specs/` 相关 spec.md（契约与不变量）作为「与既有架构/风格的遵循关系」与整体影响判断的输入（greenfield 首个 change 无 baseline → 跳过）；原 greenfield 特例段由本逻辑取代删除。

## [1.9.0] - 2026-09-06

### Added

- **change 级收尾 code review（`td-apply` 步骤 6.3）**：完成判定链新增硬步骤——两层验证（change-level + 系统级）全部通过后、change 判 done 前，对本 change 的全部新增 / 修改代码做一次收尾 review；review 判出 critical → **change 不算 done**，修复后重跑 6.1 change-level 验证（修复使既有验证证据失效）。tier 分层：`tier-small` 保底抽查（只查 Spec compliance + 安全红线——小 change 可能全程轮不到 checkpoint review，收尾是它唯一的 review 机会，不整体跳过）；`tier-medium` / `tier-large` 按 tasks.md 全部任务`风险`字段最高档取。原 6.3 current-change audit 顺移为 6.4（audit 在 review 之后跑），表 3（`field-assessment/references/audit-frequency.md`）与 `executing-plans` 的锚点同步 6.3 → 6.4。
- **`requesting-code-review` 第 6 节「change 级收尾 review」**：review 对象为本 change 全部新增 / 修改代码（不是单个任务 diff）；执行方式为工具优先、LLM 兜底——当前 agent 环境自带 code review 工具时优先调用（review 对象与深度档位作为范围输入），工具失败（不可用 / 报错 / 超时）或无工具则按第 1–3 节做 LLM 人工 review；与 checkpoint review 的分工：checkpoint 是任务粒度增量检查，收尾是 change 级整体检查（跨任务接口衔接、模块拼装后的整体 Spec compliance——任务各自绿，拼起来仍可能失调）；critical 阻塞沿用第 4 节。description 与「触发时机」节补 change 收尾触发场景。

### Changed（行为变更）

- **apply 完成判定链变硬**：1.8.0 为「两层验证通过即 done」；1.9.0 起为三层——6.1 change-level 验证 + 6.2 系统级验证 + 6.3 收尾 review 无 critical，三层全过才算 done，之后才进 6.4 current-change audit 与 archive。

### Fixed

- **使用态审核 2 处问题**（收尾 review 节）：删除「这是本节存在的理由」结构辩护句（开发态泄漏，不服务使用态 LLM 执行决策）；「深度档位」段补 `tier-small` 保底抽查分支（引用 `td-apply` 步骤 6.3），消除孤立触发本 skill 时的语义空洞。

## [1.8.0] - 2026-09-05

### Added

- **多平台支持（Claude Code + Pi Agent）**：加载清单由 `.atomcode-plugin/` 迁移到 `.claude-plugin/`（atomcode 加载器搜索顺序 `.atomcode-plugin → .claude-plugin`，本 plugin 走 CC 兼容路径），新增根目录 `package.json`（Pi Agent 的 `pi.skills` 指向 `./skills`）。三个平台共享仓库根目录同一份 `skills/`（18 个 skill），无副本无 symlink。README 补三平台安装 / 信任 / 命令前缀差异说明，AGENTS.md 补「支持的 code agent」表与四处 manifest 一致性规则。
- **review Security 维度**：`requesting-code-review` 新增安全维度（注入面 / 凭证与权限 / 外部输入校验 / 敏感数据暴露）与报告字段。
- **风险驱动的 review 深度分档**：`requesting-code-review` 按 tasks.md 任务的 `风险` 字段分档——high 全查四维度（安全维度必查）、medium 查三维度 + 安全红线、low 抽查 Spec compliance、无 `风险` 字段的独立 review 请求按 medium，落点 `writing-plans` 的「风险 → review 深度」契约。
- **baseline 漂移定向刷新闭环**：`td-system-audit` 步骤 6 映射表新增「baseline spec 与代码漂移 → td-reverse-spec」行；`references/audit-report-template.md` 主基调 3 清单补 baseline 对齐检查项与漂移信号判定（分系统存在绕过 td 工作流的代码提交 / archive 复盘记录过模型偏差 / 用户反馈文档与代码行为不一致，任一命中即抽查对应分系统）。
- **td-reverse-spec 第二入口契约**：除「中途接手」首次建立 baseline 外，承接 audit 检出的漂移分系统做定向刷新——只对漂移分系统执行反推（分系统边界也已变化时先重走边界识别），用新反推结果**覆盖更新**其 `openspec/specs/<subsystem>/spec.md`；该分系统有未归档 change 触及时先完成 archive 再刷新，避免与 archive sync 双写冲突。
- **既有架构与代码风格遵循约束**：`td-explore` 步骤 3 读项目状态时同时识别既有架构风格与代码约定（分系统边界 / 命名 / 模块组织 / 错误处理模式），作为候选方向的隐性约束——不遵循的方向必须显式标注偏离及理由；`td-propose` 影响评估新增「与既有架构/风格的遵循关系」必填字段，偏离需写明偏离点与理由并触发 `human-in-loop` 让用户确认；`td-apply` 步骤 4 TDD 实现默认对齐既有风格与实现模式；`requesting-code-review` 新增 Code consistency 维度与报告字段。

### Changed（行为变更）

- **tier 判据三档互斥化**：`field-assessment` 识别流程 §3 的 tier 判据由重叠区间（文件数 100+ / 10–100 / 3–10）改为互斥区间（源码文件 200+ / 20–199 / <20，部署单元 4+ / 2–3 / 1），补计数口径注（源码文件 = 手写代码 + 测试源文件，排除 vendor / 生成代码 / lock 文件 / 纯静态资源 / 文档与 CI 配置）与判据不明确时的 `human-in-loop` 兜底。三份 tier 变体的「与其他 tier 的切换」阈值改为指向 §3 的判据指针（单一事实源），3 profile × 3 tier 的强度数值不变。
- **hook 运行时改 Node**：`hooks/td_state_sync.py` 替换为 `hooks/td_state_sync.js`（Node ≥20.19.0，CJS + `node:` 内置模块，零依赖），与 OpenSpec CLI 共用同一运行时，去除 Python 依赖；`hooks.json` 的环境变量由 `${ATOMCODE_PLUGIN_ROOT}` 改为 `${CLAUDE_PLUGIN_ROOT}`。hook 触发时机与校正逻辑不变（SessionEnd 兜底，非流程门禁）。
- **7 个 SKILL.md description 精简**：去掉「OpenSpec 契约层入口」等重复前缀与「服务主基调第 X 条」填充语，收敛触发词、去掉引号包裹（`td-propose` / `td-explore` / `td-apply` / `td-archive` / `td-init` / `td-reverse-spec` / `td-system-audit`）。

### Fixed

- **td-apply 装配点新增定义点豁免漏洞**：`references/change-point-classes.md` ③ 装配点类补「装配点的新增定义点也属本类——纯新增、无既有 caller 不豁免标注」；新增跨包同语义锚点特判——同一语义在多个分系统各自落地定义（路径锚点 / 根目录解析 / 相对路径基准等）时每个定义点独立计为 ③ 变更点，变更点清单须列出全部定义点（file:line）并附一致性依据（同源传参或同锚一致性测试二选一）；纯新增定义点没有既有 caller 可查时，实测与校验改为验证一致性依据成立，不得因「无 caller」跳过。
- **使用态审核 4 处问题**：`requesting-code-review` description 补「架构 review」触发场景与 critical 阻塞语义；`td-propose` greenfield explore 判据具象化为用户可枚举信号；`wip-limit` override 回路补落点说明（override 场景的 WIP 确认落 `proposal.md`，非 override 场景的加人手确认由 `brooks-law` 落 `design.md`，两处不冲突）；`td-apply` 前置检查精简为「触发条件 + 指向权威文件」。
- **5 处模糊指令消歧**：`td-system-audit` 信号触发「关键链缓冲被多次压缩」改为「压缩 2 次以上」（与 `systematic-debugging` 的失败 2 次以上阈值口径对齐）；同 skill 收敛 `audit-history.yaml` / `audits/` 的「首次运行时按需创建」冗余（同段 null 语义已承载创建条件）；`td-init` gitignore 约束消除并列句歧义（「文件当前可能不存在，但一旦创建就进版本库」）；`td-explore` 步骤 6 模板说明与下节「条目标号规则」硬约束消歧；`brainstorming` 用动作词替换软词。
- **config-context-guidance 重复节**：删除与 `td-init` 重复的「定位」节。

### Removed

- 删除 `.atomcode-plugin/` 目录（`plugin.json` 移为 `.claude-plugin/plugin.json`，`marketplace.json` 迁移为 `.claude-plugin/marketplace.json`）。
- 删除 `hooks/td_state_sync.py`（由 Node 版 `hooks/td_state_sync.js` 取代，产出等价）。

### Docs

- AGENTS.md：三层结构表述优化，补「支持的 code agent」表、`package.json` 目录条目、四处 manifest 一致性与版本发布流程（四处清单同步 bump）；CONTRIBUTING.md / README.md 同步多平台安装路径。
- README.md：补 Claude Code / Pi Agent 安装说明、三平台命令前缀差异表、hook 运行时前置（Node.js ≥20.19.0）与 Agent Plugins 1.0.0 规范说明。
- `.gitignore`：新增 Node / pnpm 段（`node_modules/` / `dist/` / `*.tsbuildinfo`）。

## [1.7.1] - 2026-09-02

### Fixed

- **explore 流程伪决策点修复（apply 前机械性打断）**：删除 `td-explore` / `brainstorming` / `delay-decision` / `profile-greenfield` 的候选方向硬性数量要求（"至少 2 个" / "2–3 个"），改为按需产出；决策已闭合、无新信息时不凑方向，正确输出为"没有需要你的决策点，直接继续推进"。`td-propose` greenfield explore 检查判据由"候选方向 ≥2"改为"会话内充分探索"。`human-in-loop` 固化判定优先级：必停基线优先、直接推进是补集——放行需同时满足"未命中必停基线 + 用户已授权继续 + 在已闭合决策框架内"。

### Docs

- 清理候选方向相关的负向描述元注释（"数量不设硬性下限" / "不依赖候选方向数量"等仅声明"曾有下限、现已无"、对使用态 LLM 无执行决策价值的语句）。

## [1.7.0] - 2026-09-01

### Changed（行为变更）

- **brainstorming 取消落盘 spec（explore 阶段不落盘）**：删除 brainstorming 第 5/6 步（分段呈现 spec、保存 spec 文档）。explore 阶段成果以对话形式交付，不再落盘 spec 草稿；用户要求落盘时提示走 `/td-propose`。`td-propose` 步骤 6.a 的输入源由"brainstorming spec 草稿"收敛为"`td-explore` 候选方向评估"；greenfield explore 检查判据同步去掉对 brainstorming 落盘的引用。
- **brainstorming 流程内强制 delay-decision 检查**：完成候选方向评估后立即执行 `constraints` 的 `references/delay-decision.md` 检查——不可逆决策（分系统边界 / 公共 API）信息不足时不仓促闭合，提示继续 `/td-explore` 收集信号后由用户拍板再 `/td-propose`；可逆决策（实现方案）按「延迟不等于拖延」处理，不构成进入 propose 的阻塞。
- **`field-assessment` 快车道读取策略**：`constraints` 入口与 `field-assessment` 识别流程补"快车道"读取路径（命中单一 profile/tier 变体时直接读命中份，跳过其余判读），3 profile + 3 tier 变体引用同步对齐。
- **td-archive project audit 阈值改整数倍口径**：`tier-small` / `tier-medium` 的判定由"`count` ≥ 表 3 阈值"改为"`count` 为表 3 阈值的**整数倍**"（count 是累计值不重置，恰好每第 N 次 archive 触发一次建议），与累计计数器兼容。

### Fixed

- **td-reverse-spec spec 产出格式对齐 openspec validate**：Requirement 从句含 SHALL 规范陈述、Purpose / Scenario 结构对齐官方校验器，消除 spec 校验兼容问题。
- **td-system-audit Guardrails 作用域限定**：频率触发（表 3）限定范围，豁免信号触发与修复闭环重跑；步骤 2 补 `audits/.incomplete.log` 消费入口。
- **hook `td_state_sync` .incomplete.log 改整文件重写**：按当前不完整报告集合重写（现状快照而非增量追加），自动去重 / 已解决项退出 / 已删除报告消失；修复无待补条时的短路门控。
- **断链锚点修正**：`td-explore` Guardrails 锚点、`td-propose` critical-buffer「标注规范」指向「识别关键链」节、`td-apply` 6.3 audit 落盘句去重。
- **`td-init` gitignore 检查统一**：`openspec/.td-state/` 是否被覆盖的判定改为"任一层 .gitignore 覆盖"（用 `git check-ignore -v` 实测）。
- **wip-limit 检测计数口径**：活跃 change 计数明确用 `openspec list`（只列活跃 change，`archive/` 不计入）。
- **config-context-guidance 补文件不存在分支**：`openspec/config.yaml` 不存在时先创建骨架（只写 `context: ""`）再按空值流程走（官方 `openspec init --tools none` 只建目录不生成 config.yaml）。

### Docs

- 统一修辞风格，中性化替换调侃词（7 个 skill）。
- 精简冗余描述并清理开发态语句（8 个 skill）。
- 简化和统一技能描述文档（9 个 skill）。

## [1.6.0] - 2026-08-31

### Added

- **caller impact 三层防护**：防止"改公共零件前未查 caller"导致既有调用方破坏（来源：pt-ai 2026-08-24 P0/P1 事故复盘）。三层分工——前馈层 `td-propose` 步骤 6.c 新增「caller impact 分析」必填节（触发条件命中时：变更点类别标注 + 高危 go/no-go 标记 + 已知高危 caller）；实时层 `td-apply` 步骤 4 新增「Caller Impact 实测」子节（tier-large 硬闸门 / tier-medium 信号触发 / tier-small 提醒，caller 清单由引用搜索实测产出）；校验层 `requesting-code-review` 架构 review checklist 补 caller 判据（proposal 缺节或缺标注 → critical 阻塞，仅 tier-small 降 warning）。步骤 2 前置检查补对称校验（tier-medium/large 命中触发条件但缺节 → 不算 apply-ready）。
- **`td-apply/references/change-point-classes.md`**：四类变更点（公共符号签名 / Protocol 接口方法 / 装配点 / 数据流与返回值语义）与 caller impact 触发条件的单一事实源，含边界裁定与已知盲区（动态 dispatch 不全覆盖，由 apply 7.2 集成验证补）。
- **`todo-pool` skill**：`openspec/todo.md` 待办池的单一事实源与读写操作入口（条目格式、状态语义、落池动作、归档勾选动作），`td-explore` / `td-system-audit` 落池、`td-archive` 归档勾选、`td-propose` 读池挑候选均按本 skill 的子流程操作。
- **`field-assessment/references/config-context-guidance.md`**：`openspec/config.yaml` `context` 字段引导填写流程的单一权威（空 / 注释 / 模板默认值时三问引导，用户跳过不阻塞），`td-explore` / `td-propose` / `td-init` 三处引用。
- **根目录 `plugin.json`**：Agent Plugins 1.0.0 规范清单（`$schema` / `name` / `version` / `description` / `author`），与 `.atomcode-plugin/plugin.json` 的 atomcode 加载清单并存、字段集不同，`name` / `version` / `description` 保持一致。

### Changed（行为变更）

- **局部规律收拢为 `constraints` 单一入口**：`brooks-law` / `critical-buffer` / `delay-decision` / `human-in-loop` / `wip-limit` 5 个独立 skill 收拢为 `constraints` 的 `references/<name>.md` 变体文件。触发路径统一为"命中触发场景 → 读 `constraints` 入口判读子约束 → 读对应 references 执行"；12 个 skill 的引用路径统一改写（逻辑名 → `constraints` 的 `references/<name>.md`）。skill 总数 27 → 18。
- **profile/tier 变体收拢为 `field-assessment` references**：3 profile（`profile-greenfield` / `profile-brownfield` / `profile-maintenance`）+ 3 tier（`tier-small` / `tier-medium` / `tier-large`）独立 skill 移入 `field-assessment/references/`，内容按使用态视角精简（删除与识别流程重复的判据段与开发态语句）；14 个 skill 的引用路径同步改写。
- **引用路径全量规范化**：跨 skill 引用一律逻辑名 + 变体路径（`constraints/references/<name>.md`、`field-assessment/references/<name>.md`），消除裸逻辑名引用变体内容的歧义；skill 间交叉引用的文件路径与章节锚点修正。
- **config context 引导收敛**：`td-explore` / `td-propose` / `td-init` 三处逐字重复的 config.yaml context 引导流程收敛为引用 `field-assessment/references/config-context-guidance.md`，三处展开段删除。
- **开发态语句清理**：各 skill 正文与 references 的跨 skill 重复段落（《工程控制论》归位段、子系统切分规则等）与面向编辑者的开发态语句（编辑指令、调用方清单、写作规范类旁白）清理；冲突仲裁语义与运行时指针保留。

### Removed

- 删除 10 个独立 skill 目录：`brooks-law` / `critical-buffer` / `delay-decision` / `human-in-loop` / `wip-limit`（并入 `constraints/references/`）+ `profile-brownfield` / `profile-greenfield` / `profile-maintenance` / `tier-large` / `tier-medium` / `tier-small`（并入 `field-assessment/references/`）。内容保留为变体文件，仅失去独立 skill 身份（不再进 system prompt 的 description 列表，改由 `constraints` / `field-assessment` 入口按需引用）。
- 删除 `td-propose/references/todo-format.md`（格式约定并入 `todo-pool`）。

### Docs

- AGENTS.md：目录结构节补根目录 `plugin.json`；「plugin.json 编辑」节补 Agent Plugins 1.0.0 清单说明；版本发布流程改为三处版本号同步。
- 新增 `docs/audit-fix-gate-2026-08-30.md`：profile/tier 收拢的使用态 LLM 视角审核修复门记录（依赖图谱与风险评估）。

## [1.5.0] - 2026-08-27

### Changed（行为变更）

- **删除英文副本，中文版移入根目录成为唯一版本**：1.4.0 的双语结构（英文根目录 + `zh-CN/` 中文副本）简化为单一中文版。根目录 `skills/` / `commands/` 的内容由中文版替换，`zh-CN/` 目录删除。`plugin.json` 的 `skills` / `commands` 路径不变（仍为 `["./skills"]` / `["./commands"]`），加载器加载的从英文版变为中文版。
- **AGENTS.md 双语同步节精简**：「双语对应与同步修改」节从 6 条硬约束 + 双语开发流程缩减为单语说明 + 历史备注。目录结构节删除 `zh-CN/` 子目录。
- **CONTRIBUTING.md 双语指南保留**：「中文 vs 英文」节原本就规定 skill 正文以中文为主，此节内容仍然适用（code / command / filename 保持英文），不动。
- **user-invocable 收紧（行为层 7 skill）**：`brainstorming` / `executing-plans` / `requesting-code-review` / `systematic-debugging` / `test-driven-development` / `verification-before-completion` / `writing-plans` 的 `user-invocable` 由 `true` 改为 `false`。这些 skill 由流程编排触发（`td-explore` / `td-apply` 内部调用），不再作为独立 slash 入口，消除使用态 LLM 的触发歧义。
- **task 编程性约束**：`writing-plans` 新增「task 只写 agent 能编程性执行的步骤」——task 主体必须是 agent 能编程性执行的动作（写代码、跑测试、执行 CLI 命令、改配置等）；非编程性动作（人工目测、用户验收、第三方审批等）不得作为独立 task，降级为该 task 的 `验证` 字段补充说明。约束收敛到 `references/task-template.md` 的「任务主体约束」节为单一权威。
- **多章节回复编号规则**：`human-in-loop` 新增「需用户回复的条目标号规则」——呈现内容同时含多个需用户回复的章节时（如报告里的"未解决的问题"与"建议的下一步"），各章节内条目标号不得共用同一套编号，改为带章节前缀的编号（`a1 / b1`）。`td-explore` 的探索总结模板与 `td-system-audit` 的 `references/audit-report-template.md` 同步应用（编号前缀示例 `a` = 发现的问题，`b` = 建议的下一步动作）。
- **profile 强度口径收紧**：3 个 profile（`profile-greenfield` / `profile-brownfield` / `profile-maintenance`）的「在各 tier 下的 constraint 强度」改为"约束强度由 tier 单一决定，本 profile 不叠加、不修改强度数值（`human-in-loop` 的表 2 profile 加成除外）"，强度取值引用 `field-assessment` 的「下游引用强度的约定」节，不再逐字重复——消除各 profile 与 `field-assessment` 表 1 的强度口径模糊。
- **层次观归位收敛**：`tier-medium` 的层次观归位段改为引用 `field-assessment` 的 `references/subsystem-tiering.md`，不再逐字重复子系统分层机制说明。
- **删除跨平台同步打回项**：`CONTRIBUTING.md` 删除"引入跨平台同步（`.claude/` / `.codex/` 等）——本 plugin 只针对 atomcode"审查打回项。

### Removed

- 删除 `zh-CN/` 目录（`zh-CN/skills/` 39 文件 + `zh-CN/commands/` 8 文件）。中文版内容已移入根目录 `skills/` + `commands/`。
- 删除根目录 `skills/` + `commands/` 下的英文版内容（39 + 8 文件），由中文版替换。

### Docs

- AGENTS.md 目录结构节、skills/commands 内容编排节更新为单语中文。
- AGENTS.md 补充「`## 依赖技能` 节的语义定义」——预加载 vs 按需触发分界（预加载应列入依赖节，运行时按需触发不列入），判定依据参考 `td-* 标准步骤 1`。
- RELEASE_NOTES.md 更新为 1.5.0 版本发布说明（单语化结构 + 行为层收紧两个阶段）。
- 历史条目（1.4.0 及更早）保留不动，其中对双语结构的描述属于历史记录。

## [1.4.0] - 2026-08-26

### Changed（行为变更）

- **双语化结构**：本 plugin 从单一中文版重构为**英文（默认加载）+ 中文（zh-CN 对应副本）**的双语结构。根目录 `skills/` / `commands/` 为英文版（`plugin.json` 默认指向），`zh-CN/skills/` / `zh-CN/commands/` 为中文版，两套结构 1:1 镜像。
- **默认加载语言切换为英文**：`plugin.json` 的 `skills: ["./skills"]` / `commands: ["./commands"]` 现指向英文版。国际化友好，非中文环境 agent 直接读英文 frontmatter description 触发。
- **AGENTS.md 新增「双语对应与同步修改」节**：作为编辑规则的硬约束子节，规定文件清单 1:1 对应、frontmatter 逻辑字段逐字符一致、正文结构对应、逻辑名/命令名/路径/CLI 命令/环境变量跨语言不变、修改任一语言必须立即同步另一种语言、翻译漂移校验命令。
- **AGENTS.md 目录结构节更新**：反映 `zh-CN/` 子目录的新结构，补充 skills/commands 内容编排说明（英文默认 + 中文对应）。
- **依赖节定义澄清（B1）**：`## 依赖技能` = 会话级**预加载清单**，运行时按需触发的技能不应列入。5 个 td-* 依赖节恢复为仅 `system-engineering` + `field-assessment`（`td-explore` 原有的 `brainstorming` 同属运行时激活，一并移除）。依据 `td-* 标准步骤 1` 的"预加载 vs 按需触发"分界。

### Fixed

- **锚点引用修正（A1）**：统一 en 侧 3 处对 `tier-large` 文档节标题的引用写法（`delay-decision` / `td-apply` / `td-propose`），文档名 overall → general，命中实际标题 "General design document is mandatory"。
- **td-system-audit 反向触发注释（A2）**：en+zh 两处 :99 注释修正，`human-in-loop` 位置描述从错误的"触发时机"节改为"正文已反向声明（见其场景 7）"。
- **依赖节头统一（A3）**：en 侧 14 个 SKILL.md 的依赖节标题统一为 `## Dependent Skills`（消除 `## Dependencies` / `## Dependency Skills` / `## Dependent Skills` 三种变体；zh 侧 `## 依赖技能` 已统一，不动）。
- **argument-hint 双语逐字符一致（B2）**：4 对 argument-hint 统一为 en 写法（`td-init` 的 `(无参数)`→`(no arguments)`，`td-system-audit` 的 `(可选, 默认 current-change)`→`(optional, default current-change)`；含对应命令文件）。
- **field-assessment 格式补全（C1）**：en `field-assessment:16` 补 `## How It Is Referenced` 前缺空行（与 zh 侧对齐）。
- **命令术语一致性（C3）**：`commands/td-system-audit.md` description 修正 `baseline`→`keynote principles`、`total design department`→`general design department`，对齐 project 术语；同时修复命令文件 argument-hint 破坏（去引号+冒号改等号，破坏 YAML frontmatter）。

### Docs

- **双语同步硬约束**：违反文件清单 1:1 对应、frontmatter 逻辑字段不一致、正文结构不对应、跨语言不变量漂移、只改一种语言不同步另一种 = bug。校验命令：`diff <(cd skills && find . | sort) <(cd zh-CN/skills && find . | sort)` 应无输出。
- **翻译漂移校验**：`grep -c '\`<logical-name>\`' skills/` vs `zh-CN/skills/`，每个逻辑名计数应一致。计数不一致 = 某一方漏改/多改 = bug。
- **commit 风格补充**：双语同步提交时 commit message 应体现 en + zh-CN（如 `fix: correct wip-limit override flow (en + zh-CN)`）。
- **新增 `docs/audit-fix-gate-2026-08-26.md`**：记录使用态 LLM 视角审核修复的依赖图谱与分析前置门（步骤 1–6，含 16 个被改 skill 的出边、全 27 节点的依赖图谱邻接表、blast radius 与风险评估）。
- **B1 回退说明**：docs 文件头部与步骤 1 表格、步骤 5/6 风险段均标注 B1 已回退。

## [1.3.1] - 2026-08-23

### Fixed

- **消除平台工具名泄漏**：td-propose 移除正文中的 `request_user_input` 平台工具名，改为平台无关的"询问用户机制"表述（使用态 LLM 视角审核维度 4 修复）。
- **补齐依赖技能节**：critical-buffer / brooks-law / delay-decision / human-in-loop 新增「依赖技能」节，wip-limit 依赖节补列 `field-assessment`——依赖技能节与正文实际引用一致（维度 1 修复）。
- **收敛 profile 重复段落**：3 个 profile 的「在各 tier 下的 constraint 强度」节由三处逐字重复收敛为引用式，统一锚定 `field-assessment` 识别流程的「下游引用强度的约定」节（维度 2/3 修复）。

### Changed

- 版本 bump 至 1.3.1：`plugin.json` + `marketplace.json` 同步（1.3.0 条目中的发布欠账已结清）。
- `marketplace.json` 移除指向 claude-code-marketplace 的 `$schema` 引用（多平台扩展准备）。

## [1.3.0] - 2026-08-23

### Changed（行为变更）

- **wip-limit 升级为硬约束**：从"提示不强制"改为"硬阻塞 + override 机制"。`/td-propose` 与 `/td-apply` 前置检查达上限即阻塞，用户显式 override 时经 `brooks-law` → `critical-buffer` → `human-in-loop`（第 6 类）回路放行；连续 override 会升级提醒防止滥用。
- **配置层重构**：`constraint-matrix` 拆分为 `field-assessment`，表 1/2/3 收敛到四个 references（识别流程 / 强度矩阵 / audit 频率 / 子系统分层）。tier / profile skill 只保留判据与流程侧重，强度数字单一事实源化（改强度只改 `strength-matrix.md`）。
- **"预期行为模型"字段**：proposal 必填，贯通 `/td-apply` 步骤 7.2 系统级验证与 `/td-archive` 步骤 3"模型验证"复盘，形成 propose→apply→archive 闭环。
- **td-propose 步骤重排**：步骤 6 改为 6.a–6.d 循环体（创建→必填检查→循环判定），新增步骤 7 架构 review（critical 阻塞，warning 记录，nit 忽略）。
- **td-apply 强化**：tier-large 总体设计文档必填校验、步骤 4 架构 review 复核（未改沿用 propose 结论，改了才重审）、步骤 5 明确 apply 全局粒度约束、步骤 7.2 跨分系统边界验证执行序列、7.3 current-change audit。
- **td-archive 复盘升级**：步骤 3 改为"实际 vs 预期"对照表 + "模型验证"字段 + baseline 对照源（有则用、缺则降级）；新增归档后 Purpose TBD 残留检查（housekeeping）。
- **子系统独立定 tier（层次观）**：`field-assessment` 识别流程允许子系统独立定 tier，`profile-tier.yaml` 支持 `subsystems` 条目，跨子系统依赖按"最高 tier 子系统"保守处理。
- **反馈控制回路归位**：`system-engineering` 新增「反馈控制回路」节，各 skill 显式声明自己在 propose（前馈）/ apply（控制执行）/ archive（事后校正）回路中的位置。
- **executing-plans 触发路由收窄**：执行入口统一走 `/td-apply`，用户说"开始执行"/"go"应走 `/td-apply`；current-change audit 按 tier 归属分工（medium → executing-plans 步骤 3，large → td-apply 步骤 7.3）。

### Fixed

- td-apply 步骤 2：旧 change（proposal 缺"预期行为模型"字段）不再被阻塞，降级为提示（与 td-archive 步骤 3 兜底对称；新 change 仍由 td-propose 步骤 6.c 强制必填）。
- 解除 `writing-plans` ↔ `test-driven-development` 循环依赖（真实依赖方向为 tdd → writing-plans）。
- hook 报告完整性 marker 单一事实源化：`td_state_sync.py` 从 audit 报告模板「报告模板」代码块动态读取标题，消除模板标题与 hook 硬编码字符串的隐式耦合。
- 修正步骤号错引、表 1 强度冗余与依赖技能节缺失。

### Docs

- 依赖图谱与分析门（改动前置流程）、SKILL 编写视角以使用态 LLM 为主、SKILL 不可引用 AGENTS 文件规则。
- 各 skill 按使用态视角精简语义重复与模糊表述。

## [1.2.0] - 2026-08-15

- **feat**: 新增 `openspec/todo.md` 待办池机制（propose 从池中按优先级挑选候选 change）。
- **refactor**: 规范化 constraint-matrix 表引用；补全 td-propose 架构 review。

## [1.1.1] - 2026-08-15

- **feat**: 新增 `td-init` skill，初始化 total-design 工作流（检查 OpenSpec 结构 + 配置 .gitignore 防多人协作假冲突）。
- **docs**: 更新 README 多人协作指南。

## [1.1.0] - 2026-08-15

- **feat**: 新增 SessionEnd 状态持久化 hook（`hooks/td_state_sync.py`），会话结束时从文件系统事实校正 `.td-state/`。
- **feat**: 新增架构 review 与任务风险分级（high/medium/low），验证扩展为 change-level + 系统级跨分系统两级。
- **feat**: 审核修复契约层接线，约束强度收口并拆分 references 精简 skill。
- **refactor**: 补充 skill 描述触发场景；删除"与其他 skill 的关系"中与正文重复的纯概念条目。

## [1.0.0] - 2026-08-12

- 初始发布：OpenSpec 契约层（7 个 td-* command/skill）+ Superpowers 行为层转译 + 钱学森系统工程主基调约束层。
- **feat**: `td-list` 命令（列出未归档 change）；统一 td-* skill 步骤编号为 1-based。
- **chore**: 放宽各 tier 的 WIP 上限。
