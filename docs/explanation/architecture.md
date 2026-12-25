# 架构与设计原则

> **读者**：维护者——要理解"为什么这样设计"、改动前需要评估影响范围的人。
> **读完应能**：说清三层结构、画出 skill 依赖图、按五节评估一个设计改动。

## 三层结构

约束层 / 行为层 / 契约层自上而下：

- **约束层（constraints）** —— 钱学森系统工程主基调 + Brooks / Goldratt / 精益局部规律；每个局部动作从整体性能反推，局部优化不能制造全局失调。
- **行为层（skills）** —— Superpowers 转译的 explore → plan → TDD → review → verify 强制流程；触发式，不靠人盯。
- **契约层（commands）** —— OpenSpec 转译的 propose → apply → archive artifact 流；agree before you build。

约束层是第零层，是另外两层立起来的前提。`constraints` skill 承载 5 份局部规律 references（`critical-buffer` / `brooks-law` / `delay-decision` / `human-in-loop` / `yagni-ladder`），每份必须显式声明它服务 `system-engineering` 主基调的哪一条。

## 依赖图谱

18 个 skill 之间有真实调用关系（SKILL.md 引用另一个 skill 的逻辑名 = 运行时调用；含被引用 references/）。当前邻接表（`引用者 → 被引用者`，由 `scripts/gen-dependency-graph.mjs` 生成，勿手改）：

```text
agents-md-hygiene → td-propose
constraints → field-assessment, requesting-review, system-engineering, td-apply, td-archive, td-explore, td-propose, test-driven-development, verification-before-completion
executing-plans → constraints, field-assessment, requesting-review, systematic-debugging, td-apply, verification-before-completion, writing-plans
field-assessment → constraints, executing-plans, td-apply, td-archive, td-system-audit
requesting-review → constraints, executing-plans, td-apply, td-propose, verification-before-completion, writing-plans
system-engineering → constraints, field-assessment, td-apply, td-archive, td-explore, td-propose
systematic-debugging → constraints, executing-plans, td-apply, td-propose, test-driven-development, verification-before-completion
td-apply → constraints, executing-plans, field-assessment, requesting-review, system-engineering, systematic-debugging, td-propose, test-driven-development, verification-before-completion, writing-plans
td-archive → constraints, field-assessment, requesting-review, system-engineering, td-apply, td-propose, td-system-audit, todo-pool
td-explore → constraints, field-assessment, system-engineering, td-archive, td-propose, todo-pool
td-init → field-assessment, system-engineering
td-propose → constraints, field-assessment, requesting-review, system-engineering, td-apply, td-archive, td-explore, test-driven-development, todo-pool
td-reverse-spec → field-assessment, requesting-review, system-engineering, td-system-audit
td-system-audit → constraints, executing-plans, field-assessment, system-engineering, td-archive, td-reverse-spec, todo-pool
test-driven-development → constraints, field-assessment, system-engineering, systematic-debugging, td-apply, writing-plans
todo-pool → constraints, td-archive, td-propose
verification-before-completion → constraints, requesting-review, systematic-debugging, td-apply
writing-plans → constraints, executing-plans, field-assessment, requesting-review, td-apply, td-propose, td-reverse-spec, test-driven-development
```

**热点节点**：`constraints`（入边最多 14，blast radius 最大）；其次 `field-assessment`（12） / `td-apply`（11） / `td-propose`（10） / `system-engineering`（9）。

> 由 `scripts/gen-dependency-graph.mjs` 自动生成，勿手改。改动依赖声明后运行 `node scripts/gen-dependency-graph.mjs` 刷新本图谱；CI `--check` 会标红不一致。AGENTS.md「依赖图谱与分析」三步重算即此生成器 + 本快照。

## 设计原则

### 1. 钱学森系统工程主基调是第零层

所有 constraint 都在系统工程框架下生效。每条局部规律（Brooks / Goldratt / 精益）都要显式声明它服务主基调的哪一条。

### 2. profile × tier 二维配置

- **profile**（仓库状态）：greenfield / brownfield / maintenance
- **tier**（系统复杂度）：small / medium / large

两个维度以 `field-assessment` 的 `references/` 变体文件形态存在（3 profile + 3 tier），agent 现场判读后按需读取命中的 profile 一份 + tier 一份（共 2 份）。

**冲突优先级**：profile 与 tier 强度冲突时**以 tier 为准**——tier 决定**约束强度**（buffer 比例 / audit 频率 / 实测门 / 集成验证深度），profile 只决定流程侧重（入口动作、TDD 边界、special rules），不改变强度。**流程重量（review 深度 / 必填节 / artifact 重量）不由 tier 决定，由 change-scope 决定**——per-change 判读，判据在 `td-propose` 步骤 7 的 `references/change-scope-criteria.md`。profile 的"默认激活的层"是默认值，最终强度以 `field-assessment` 表 1/表 2/表 3 为单一事实源。

### 3. 触发式而非 hook 强制

Superpowers 的"触发式"哲学保留：skill 靠 agent 根据上下文判读触发，不靠 hook 强制。

**例外——状态持久化 hook**：`hooks/td_state_sync.js` 是唯一允许的 hook（`SessionEnd` 事件）。它不做流程强制，只在会话结束时从文件系统事实校正 `.td-state/` 状态文件（`archive-counter.yaml` 按 `archive/` 目录重算、`audit-history.yaml` 补缺失报告记录）——这是"防 agent 漏写状态"的兜底，不是流程门禁。

实现用 Node（CJS + `node:` 内置模块，零依赖、零构建），与 OpenSpec CLI 的 Node 运行时一致。hook 脚本新增或改写前，必须先在临时 fixture 上对照旧实现逐字节比对产出（状态文件是持久数据，等价性不能靠读代码判断）。

各平台的 hook 支持差异见 [platforms.md](../maintainer/platforms.md#总表)。

### 4. 不原样照搬 Superpowers / 不重新实现 OpenSpec CLI

转译而非搬运：Superpowers 的方法论内核保留但去掉其 plugin / marketplace 引用；OpenSpec 的方法论转译为 slash command，CLI 功能仍调用外部 `openspec` 命令，不在命令文件里重实现。

### 5. 设计变更评估维度

**任何新增能力 / skill / 命令 / 流程分支的设计讨论，在拍板执行前必须产出「重量 / 价值 / 代价」三维度评估。** 这是「依赖图谱与分析」之后的第二道前置门：图谱回答"改动会波及谁"，本节回答"改动的重量与净收益是否匹配"。

#### 重量（量化，禁止定性）

| 维度 | 测量方式 |
|---|---|
| token 消耗 | `wc -m` 实测必读文件字符数 × tokenizer 系数（系数是假设，须标注） |
| LLM 调用次数 | 数"必须独立成轮"的环节 |
| 计算密度 | 每轮输入/输出规模（高密度轮 ≠ 低密度轮） |
| 生成 token 量 | 数"必须产出文本"的环节（wall-clock 主因） |
| 墙钟时间 | 由生成量换算，无实测基准标"估算" |

token 消耗、调用次数、时间三者方向常不一致，必须分开报。

#### 价值（按场景分解，禁止聚合值）

先回答**价值来源判据**："不做这项，agent 在真实编程项目里会犯什么可复现的错？"——答得出具体错误 = 工程导向价值；只有"社区其他 schema 都有" = 生态对齐价值，须降档，且单独不构成"做"的依据。逐项标注，防止哲学漂移（判据问句："引入这项后，'这是谁的思路'是否仍唯一？"）。

#### 代价（分级）

- **维护成本**：新增逻辑落在几个文件 / 几个位置，是否分散了本应集中的判定
- **失败路径成本**：判错时用户付什么代价，是否可恢复
- **使用态认知成本**：新增多少判定环节与失效回路（本 plugin 无测试框架、无 CI，全靠使用态 LLM 现场理解）

#### 风险不对称性

必须回答两个方向的判错代价是否对称、是否有界可恢复。安全性不来自"防线都对"，而来自判错代价有界；任一方向不可恢复（污染唯一数据源、破坏审计链），该省略一律否决。

#### 产出格式

五节结构：重量（量化表）/ 价值（分场景表）/ 代价（分级表）/ 风险不对称性（判定）/ 结论（做 / 不做 / 缩窄范围做 三选一）。

### 6. 方法论过时淘汰（维护层，非运行时）

规则可能因模型能力进步而失效——Claude Code 公开发布一张「What you can stop doing」表（`IMPORTANT` 强调、主动管上下文、"delegate 换更好答案"），记录已被模型追平的旧建议。**本 plugin 不在此层设机制，理由与边界如下：**

- **退化风险低，且方向不同**。Claude Code 淘汰的都是 **prompt 层建议**（强调标记、think hard）。本 plugin 编码的是**流程结构**（`human-in-loop` 必停基线、`verification-before-completion`、tier 强度分层），不是模型提示词——退化风险远低于 prompt 层。
- **失效检测已有载体，不新增**。运行时：`td-system-audit`（对照主基调自检）+ `review-standard` 维度 3「可精简」（仪式性内容 = 对执行决策零增量的文本）。开发态：内容守恒（AGENTS.md 编辑规则）+ 四维度审核清单。三者叠加已覆盖"某条规则不再必要"的检测，无需第 4 个机制。
- **不可测则不入资产**。"模型进步到哪一条失效"当前无可测判据，把它写进 SKILL 会违反「SKILL 正文不得含开发态语句」与「无休止新增内容」红线。

**处置**：作为维护笔记留档，不进任何 SKILL / command。若未来某条强度因模型进步实际失效，按「设计变更评估维度」五节走一次设计讨论再改。

## 相关

- 审核流程与四维清单：[review-standard.md](review-standard.md)
- 平台差异与 manifest：[platforms.md](../maintainer/platforms.md) / [manifests.md](../maintainer/manifests.md)
