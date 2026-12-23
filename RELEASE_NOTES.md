# total-design v1.25.1 发布说明

> 面向使用态用户：本次为**开发态质量门禁与工具链加固版**——新增 CI 门禁 + 三道开发态断言（四处清单一致性 / 平台名零泄漏 / 依赖技能断链）、依赖图谱快照改生成式并修复既有漂移、平台名门禁词边界修复。跨平台 `skills/` 仍 18 个 skill、8 个 command，契约层 7 个 td-* 流程与四平台加载不变，**用户面零变更、无破坏性变更**。

## 本版本是什么

1.25.1 是 **1.25.0 之后的 patch 版**。1.25.0 做了推荐项判据 + DSH 命名统一；本版本全部落在**开发态**（tests / scripts / CI / docs / package 元数据），`skills/` 与 `commands/` 零变更：

- **Added — CI 门禁**：新增 `.github/workflows/ci.yml`，push / PR 自动执行 `npm test`——开发态硬约束（四处清单一致性 / 平台名零泄漏 / 依赖声明断链 / 依赖图谱漂移）漂移当天标红，而非发版时爆雷。
- **Added — 三道开发态断言**：`test-manifest-consistency`（四处清单 name/version/description 一致且纯 ASCII）、`test-no-platform-in-skills`（skills/commands 零平台名/路径泄漏）、`test-dependency-links`（`## 依赖技能` 条目解析到真实 skill/references，防断链静默漂移）。
- **Added — 依赖图谱生成式**：新增 `scripts/gen-dependency-graph.mjs`（`--check` 模式 CI 比对），重生成图谱节修复既有漂移（`td-init` 补入、剔除两条幽灵边、热点更正为 constraints(14) > field-assessment(12)）；「一定会漂移」声明改为「生成物勿手改 + CI --check」。
- **Fixed — 平台名门禁词边界**：`'\b'` 实为退格符非词边界，4 个短 token（DSH / agy / codex / qwen）自始不匹配——转义、字面点转义、加 `gi` 拦大小写变体；图谱节锚定整行标题、节终止改任意级标题、堵「四处同缺同一 key 误判一致」。
- **Changed — keywords + 自检单源**：`package.json` keywords 更新；`docs/maintainer/manifests.md` 自检命令指向 `npm test`，消除 inline 双份事实源。

## 行为变更表（升级用户感知差异）

| 环节 | 变更 | 感知 |
|---|---|---|
| 用户面 skills / commands | 无变更 | 18 个 skill、8 个 command、7 个 td-* 流程与加载行为不变 |
| 开发态 | 新增 CI 门禁 + 生成式图谱 + 三道断言 | 仅维护者感知：漂移当天 CI 标红；`architecture.md` 图谱节不再手改 |
| 四处 manifest | 版本同步 1.25.1 | 更新 plugin 后各处读取一致 |

## 升级方式

- **atomcode / Claude Code**：更新 plugin 后重载即可，四处 manifest 版本已同步 1.25.1。
- **Pi Agent / DSH**：同一份 `skills/`，按各自加载机制重新安装 / 打 bundle。
- 无状态迁移、无新前置依赖、无 hook 变更、无跨平台 skill 增删（18 个不变）。

## 完整变更列表

见 [CHANGELOG.md](CHANGELOG.md) 的 [1.25.1] 条目。
