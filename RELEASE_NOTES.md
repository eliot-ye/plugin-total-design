# total-design v1.23.0 发布说明

> 面向使用态用户：本次为**完整性口径 + 验证面命中 + 按需加载版**——`td-explore` / `td-propose` 新增"先判完整性口径"判据治理最小实现骨架交付，`verification-before-completion` 新增验证面命中判据堵住"证据命中错误交付面即全绿"的洞，契约层四 skill 判据下沉 references 实现按需加载。skill 数量、命令数量、hooks、td-* 契约流、四平台加载均不变，**无行为破坏性变更**。

## 本版本是什么

1.23.0 是 **1.22.0 之后的 minor 版**。1.22.0 做的是执行期编排与协调成本换轴；本版本回答三个问题：**该做多少、绿测试证明的是不是该用的那面、SKILL 常驻体积怎么再瘦一层**：

- **Added — 完整性口径判据（治理"最小实现骨架"）**：`td-explore` 步骤 5 新增「先判完整性口径，再评五维度」——完整形状 = 核心路径 + 错误路径 + 边界情况 + 可配置面 + 该有的测试，逐项标注**本轮全做 / 刻意裁剪（写理由）/ 不适用**，标注进候选方向描述供 `/td-propose` 的 What Changes / Non-Goal 对齐。判据明确**禁止默认倒向"先做最小"**。配套 artifact 层：proposal 系统工程影响评估节新增必填**「完整形状与裁剪记录」**字段，每条裁剪须写理由。与既有 scope-creep 检查方向相反、口径同源：scope-creep 拦"多做了没背书的"，本字段拦"少做了没记录的"。判据在 `delay-decision` 之前——延迟"怎么实现"的决策，不延迟"交付物该长成什么形状"的判断。
- **Added — 验证面命中判据**：`verification-before-completion` 第 1 节新增「交付失败面 → 需要的证据模态 → 不够的证据」表（逻辑 / 数据、视觉 / 渲染、交互 / 端到端往返）。**验证证据命中的面 ≠ 交付失败面 = 该面未验证 = 不得宣布完成**——真实翻车形态：协议层集成测试全绿、浏览器里按钮全部点不动，闸门据此误判完成。含 render→look 执行语义，以及环境无浏览器 / 截图能力时的降级规则（如实标注"未验证（原因）"交用户裁决，不伪造命中）。已接入 `td-apply` 6.1 前置判据与 6.5 终局 checklist（机械可检锚点）。
- **Added — 纯逻辑 / 数据面轻量豁免**：6.5 验证面命中 checklist 追加轻量豁免——全部交付物既无视觉 / 渲染面也无交互 / 端到端往返面时，一行声明即可，不逐面铺陈。纯后端 / 脚本 change 不被强加仪式性声明开销，也仍是 change 级单条声明、不引入人工阻塞门。
- **Added — propose / apply 结束总结强制含 review 结果**：`td-apply` 新增步骤 7「输出总结（必填）」，收尾必须向用户报 change 级收尾 review 结果（scope-small 自检通过 / scope-medium·large 通过 / 有 warning 已记录 / **未做 review 必须写明**）；`td-propose` 步骤 8 同口径。用户不再面对"流程跑完了但 review 到底做没做"的黑箱。两处均为只读输出步骤，不改完成判定。
- **Changed — 契约层四 skill 判据下沉 references（按需加载）**：`td-propose` / `td-apply` / `requesting-review` 的内联判据正文下沉到 6 个新 references（skip-specs 逃生阀、proposal 必填节与四判据、change-scope 判读表、caller impact 实测与 scope 升级回路、完成闸门 6.1–6.5、review 报告格式与执行语义），SKILL.md 只持触发 + 判定结论；`td-explore` / `test-driven-development` 另有四份条件分支内容抽 references。**三个契约层 SKILL.md 合计必载 41177 → 26471 字符（-36%），全部 SKILL.md 必载 91060 → 76368 字符（-16%），references 总数 27 → 38**。闸门数量与步骤号不变，跨 skill 契约引用全解析，change-scope 查节映射单一归口。
- **Fixed — 抽取残留与触发歧义**：caller-impact 触发句改 tier 分层判定指向（消除与 tier-large 硬闸门的互斥）、跨文件复述删除、`td-apply` 步骤 6 重复导语与悬空冒号清理、TDD 理想路径陷阱指针改指 `test-smells.md`。
- **Docs / ci**：移除未采纳的 autonomy-mode 讨论草稿；npm-publish 移除 `npm ci`（零依赖包无 lockfile）。

## 行为变更表（升级用户感知差异）

| 环节 | 变更 | 感知 |
|---|---|---|
| explore 候选方向评估 | 五维度评估前多一道「完整性口径」判定 | 方向描述里多出"本轮全做 / 刻意裁剪（理由）/ 不适用"标注；不再默认倒向最小实现 |
| proposal 影响评估节 | 新增必填字段「完整形状与裁剪记录」 | propose 阶段多写一字段；每条裁剪必须写理由，"少做"变得可审计 |
| 声明完成前 | 新增验证面命中判定（三面证据表） | UI / 交互类交付不再靠"测试全绿"放行；证据命中错误面会被拦下并要求补 E2E / 渲染证据或如实标注未验证 |
| 纯后端 / 脚本 change | 验证面声明走一行轻量豁免 | 不逐面铺陈，声明开销回到合理水平 |
| td-apply 收尾 | 新增步骤 7「输出总结（必填）」，强制含 review 结果 | 收尾消息里必然看到 review 结论；没做 review 会被明说，不静默 |
| td-propose 收尾 | 输出清单的 review 结果行含"未做 review"状态 | 同上口径，propose 侧不再模糊 |
| SKILL 加载体积 | 契约层判据下沉 references，按需读取 | 行为与闸门不变；触发后按需读变体，常驻上下文更省 |

## 升级方式

- **atomcode / Claude Code**：更新 plugin 后重载即可，四处 manifest 版本已同步 1.23.0。
- **Pi Agent / DSH**：同一份 `skills/`，按各自加载机制重新安装 / 打 bundle。
- 无状态迁移、无新前置依赖、无 hook 变更、无 skill / 命令增删。

## 完整变更列表

见 [CHANGELOG.md](CHANGELOG.md) 的 [1.23.0] 条目。