# proposal 必填节定义

> `td-propose` 步骤 6.c 必填项检查的判据文件——每个 artifact 写完后立即做必填项检查，缺项 → 回 6.b 补写，不进 6.d。proposal 四类必填节的权威定义以本文件为准；四判据与 `requesting-review` 的 `references/proposal-review-checklist.md` 共用时，以本文件为准。

## 一、proposal.md 必填节：系统工程影响评估

```markdown
## 系统工程影响评估

- 影响哪些分系统：
- 整体性能预期变化：
- 这是局部优化还是全局协调：
- 如果是局部优化，对全局失调的风险：
- **完整形状与裁剪记录**：本 change 的完整形状是什么（核心路径 / 错误路径 / 边界情况 / 可配置面 / 该有的测试）？哪些本轮全做、哪些刻意裁剪到 Non-Goal？**每条裁剪须写理由**（YAGNI 无触发条件 / 依赖未就绪 / 用户已拍板另开 change）。与 `requesting-review` 的 scope-creep 检查互补对齐：该检查拦"多做了没背书的"，本字段拦"少做了没记录的"——方向相反，口径同源（对照源 = 原始需求陈述 + `td-explore` 步骤 5 已定的完整性口径；explore 未做或无口径时，propose 必须自行补判再填本字段）。
- 预期行为模型：这个改动的预期系统行为是什么？用什么数据/测试验证这个预期？（这是综合集成的"模型"载体——见 `system-engineering` 的「主基调四条」第 3 条「模型载体」节）
- 与既有架构/风格的遵循关系：新设计默认遵循既有分系统的架构风格与代码约定（分系统边界 / 命名 / 模块组织 / 错误处理模式）；偏离既有架构或风格（重构老架构、引入新模式）→ 写明偏离点与理由，并触发 `constraints` 的 `references/human-in-loop.md` 让用户确认（主基调第 1 条"局部动作从整体性能反推"）
```

### "预期行为模型"与"整体性能预期变化"字段的填法约束（四判据）

这两字段承接 archive 的"实际 vs 预期"复盘（`td-archive` 步骤 3）与 apply 的系统级验证（`td-apply` 步骤 6.2）。填写时遵守四条判据：

- **可测量**：有具体数字（时间 / 百分比 / 计数 / 速率 / 状态转移）。反例："性能更好"（不可测量）；正例："首页首屏在 100 条记录规模下 < 500ms"或"重复提交被去重，最终状态 1 条"。
- **技术无关**：从用户 / 系统外部的视角描述，不提具体框架 / 语言 / 数据库 / 中间件实现。反例："API response < 200ms"（实现视角）；正例："用户在结果页看到响应，无需等待"（用户视角）。提技术细节时用"预期行为"或"预期状态"包装。
- **用户视角**：描述可观察到的行为 / 状态 / 结果，不说系统内部指标。反例："Redis 缓存命中率 > 80%"（内部实现）；正例："10 分钟内重复访问同一列表的用户 < 1s 响应"（外部可观察）。
- **可验证**：不看实现细节也能验证——描述成"输入 X → 期望输出 Y"的形态。反例："系统更加稳定"（无法验证）；正例："连续 24 小时压测下错误率 < 0.1%"（可验证）。

**不适用降级**：本判据服务于"有量化预期"的场景。纯结构调整（重命名 / 重排 / 拆分无行为变化的重构）在"整体性能预期变化"填"无行为变化，纯结构调整"即可（caller impact 触发命中时改引"见 caller impact 分析节"）；仅"预期行为模型"仍需满足可验证（列出重构后应成立的行为契约，如"所有既有 caller 的调用行为不变"）。**不为了凑四判据生成伪量化字段**——不适用场景按降级路径处理即可，不阻塞 apply-ready。

四判据与 `requesting-review` 的 `references/proposal-review-checklist.md` 共用同一组判据，措辞冲突时以本文件为准。

### scope-small 字段精简集（锚 `td-propose` 步骤 7 的 change-scope 判读）

`scope-small`（判据见 `references/change-scope-criteria.md`）下，本节字段 **4 降 3 保**；`scope-medium`/`scope-large` 全量必填。降档行由 scope-small 判读得出并各附一句理由：

- **降为推导/默认**：影响哪些分系统 → 一行"仅触及 <1 分系统>"；与既有架构/风格的遵循关系 → 默认"遵循既有"，仅偏离时填（偏离即升 scope-large）；局部优化 vs 全局协调、对全局失调的风险 → 各一行 + 一句理由。
- **保持全量**（安全关键）：整体性能预期变化、完整形状与裁剪记录、预期行为模型（见上三字段）。

### "预期行为模型"字段的执行语义

- 这个字段是 `td-archive` 步骤 3"实际 vs 预期"复盘的对照锚点之一——archive 时要回答"预期行为模型是否被实际行为验证？如果没有，模型需要怎么修正？"
- 这个字段也是 `td-apply` 步骤 6.2 系统级验证的输入——系统级验证要验证"预期行为模型"是否在跨分系统整合后仍然成立。

没填这一节的 proposal 不算 apply-ready。

## 二、proposal.md 必填：tier-large 总体设计文档

若 `$_TD_TIER == tier-large`，proposal 里必须附"总体设计文档"，5 个必填字段：

1. 这个改动在系统层次里的位置
2. 影响的所有分系统
3. 与最近 archive 的 change 的关系
4. 是否触发跨分系统协调
5. 术语表：本 change 引入的新领域概念，逐个给标准名 + 需避免的同义词；无新概念时写"沿用既有术语，无新增"（字段定义见 `field-assessment` 的 `references/tier-large.md`「总体设计文档必填」第 5 项）

（前 4 字段的完整语义见 `field-assessment` 的 `references/tier-large.md`「总体设计文档必填」节，此处不重复；本节只列必填清单。）

没这份文档，proposal 不算 apply-ready。

## 三、proposal.md 必填节：caller impact 分析（触发命中时必填）

四类变更点定义、触发条件与边界裁定见 `td-apply/references/change-point-classes.md`（单一事实源）。触发条件命中时 proposal 须附此节：

```markdown
## caller impact 分析

- 变更点清单：逐条列出，标注属于四类中的哪类（无 → 写"无四类变更点"并说明判断依据）
- 高危标记：涉及 ①③ 类（公共符号 / 装配点）的变更点标"高危"——这是 propose 阶段的 go/no-go 决策点，由用户确认是否值得动公共契约
- 已知 caller：只列确定已知的高危 caller（file:line + 预判结论：兼容 / 需适配 / caller 不消费返回值）——完整 caller 清单不由本节承担，由 `td-apply` 步骤 4 的引用搜索实测产出
```

本节是前馈定位（类别标注 + 高危 go/no-go）；实测兜底与上报规则见 `td-apply` 步骤 4 对应子节。

change-scope 分层：命中 caller impact 触发条件即必填（必填的是变更点类别标注 + 高危标记），**不按 tier**——触发条件本身已隐含 change-scope 为 medium/large，tier-small 项目里的大 change 照样要填（与 `td-apply` 步骤 2 的必填检查口径一致）。未命中触发条件 → 可跳过（跳过时在 proposal 注明）。

## 四、tasks.md 必填：关键链标注、project buffer、任务主体约束

tasks.md 必须：

- 标注关键链（critical chain）：哪条任务序列是项目的关键路径
- 留 project buffer：按当前 tier 比例（查表 1 的 critical-buffer 行，会话内已缓存；表 1 见 `field-assessment/references/strength-matrix.md`）
- 每条 task 主体是 agent 能**编程性执行**的动作（写代码 / 跑测试 / 执行 CLI / 改配置等）；非编程性动作（人工目测 / 用户验收 / 第三方审批 / 人工回归测试等）不得作为独立 task，必须降级为该 task 的 `验证` 字段——权威定义见 `writing-plans/references/task-template.md`「任务主体约束」节
- 每条 task 标注 `覆盖 scenario` 字段（该 task 实现/验证的 scenario 名，多值；字段定义见 `writing-plans/references/task-template.md`「必填字段模板」节）——本字段与 scenario→test 账本的 `实现 task` 列构成双向闭合（校验见 `td-propose` 步骤 6.c 的账本必填项），是 spec↔task↔test 三向闭合的 task 侧锚点

粒度不够 → 触发 `writing-plans` 细化；标注不明 → 参考 `constraints` 的 `references/critical-buffer.md` 的「识别关键链」节；主体不合规 → 把非编程性动作降级到对应 task 的 `验证` 字段，回 6.b 补写。
## 整节 N/A 的处理规则

proposal.md 里整节不适用时**删除该节**，不留 `## <节名>` + `N/A` 占位（阅读噪音、检索断点），并在 proposal 开头（"change 名"段之后）用一行说明"本 change 不适用 X 节，理由：…"。

判据：**该节的必填字段全都可以有意义地填写** → 保留该节；**该节字段全部或绝大多数不适用** → 删除整节并按上句说明。

区分两种 N/A：**整节 N/A** → 删节（本规则）；**行级 N/A** 只用于表格 / 账本内的单条不适用（如 scenario→test 覆盖账本对 unmapped scenario 的 `N/A` 标记），且必须给机械校验项或理由（定义见 `references/scenario-test-map-template.md`）。
