# total-design v1.26.1 发布说明

> 面向使用态用户：本次为 **patch 修正版**——两条主线：① 删除 `.claude-plugin/` 目录，**Claude Code 不再支持本插件**（它只通过该目录加载）；marketplace 声明已迁至 `.atomcode-plugin/marketplace.json`，故 **atomcode 侧零行为变更**——marketplace 身份 `total-design-marketplace` 与插件名 `total-design` 原样保留，`skills/` / `commands/` / `hooks/hooks.json` 三类资产照常加载，marketplace 升级链路完整；② **修复 DSH 0.4 下 Total Design preset 消失**——preset 定义原引用 0.4 已移除的包被 registry 拒绝，已对齐 0.4 内置 standard 结构并声明版本约束。跨平台 `skills/` 仍 18 个 skill、8 个 command，契约层 7 个 td-* 流程不变。

## 本版本是什么

1.26.1 是 **1.26.0 之后的 patch 版**，只做平台支持面修正、DSH 装配修复与文档口径修正，不含任何能力增强或流程变更：

- **Fixed — DSH 0.4 preset 装配适配**：`preset-total-design` 原引用 0.4 已移除的 `@deepseek-ai/dsh-workflow-ptc` 与 `@deepseek-ai/dsh-tool-workflow`，导致 preset 定义挂载被 registry 拒绝、Agent preset 选择器里 **Total Design 模式消失**。已对齐 0.4 内置 standard 结构——delegation 组拆平铺、subagent 三行顶层化、删除 `tool-fs` 的 `applyPatch: false`（恢复 `apply_patch` 工具）、补充 `progress-updates` 行；根 `package.json` 新增 `engines.dsh: ^0.4.0-rc.1`，版本不匹配时明确报 `incompatible-version` 而非静默丢模式。
- **Removed — 删除 `.claude-plugin/` 目录**（`marketplace.json` + `plugin.json`）：Claude Code 只通过 `.claude-plugin/plugin.json` 加载插件，删除后本仓库不再被 Claude Code 识别。已安装到 Claude Code 的旧副本仍可运行，但 `claude plugin marketplace update` 不再拉取新版本。
- **Changed — marketplace 声明迁至 `.atomcode-plugin/marketplace.json`**：原 `.claude-plugin/marketplace.json` 随目录删除后，atomcode 的 `load_marketplace_manifest` 返回空、走单插件 fallback，注册名与插件名双双退化为 URL 尾段 `plugin-total-design`。后果不止命名：市场更新会把注册表的 plugins 列表重写成 `["plugin-total-design"]`，而已装记录里插件仍是 `total-design`，名字校验随即失配，**插件级更新会报 `plugin 'total-design' not found in marketplace`**。迁至 atomcode 原生目录（加载器搜索顺序 `.atomcode-plugin` → `.claude-plugin`，前者排第一）后 marketplace 身份与插件名原样保留，升级链路完整，且不再依赖已退役的 Claude Code 目录。
- **Docs — 文档对齐迁移现状**：`docs/maintainer/manifests.md` 清单表由四处改为三处，字段规则补 marketplace 合法字段与「此文件不可删」的理由；`docs/maintainer/platforms.md` 总表标记 Claude Code 不再识别、atomcode 加载清单加 marketplace 声明并补 fallback 失配后果；`AGENTS.md` 目录树加 `.atomcode-plugin/` 条目、「三处清单」措辞同步；`extensions/dsh/README.md` 与 `package.json` 的 `files` 白名单移除 `.claude-plugin` 条目、加回 `.atomcode-plugin/`；`tests/test-manifest-consistency.mjs` 断言面由四处改为三处。
- **Docs — 修正 hooks 缺省路径表述**：原写「hooks 缺省 → `hooks/hooks.json`」混淆了两层机制——`PluginManifest::hooks_path()` 缺省返回 `hooks.json`，真正命中 `hooks/hooks.json` 的是 loader 的独立探测（`hooks/hooks.json` → `hooks.json`，首个存在且可解析者胜）。`manifests.md` 与 `platforms.md` 统一改为按探测顺序表述；`skills` / `commands` 缺省值去掉尾斜杠。

## 行为变更表（升级用户感知差异）

| 环节 | 变更 | 感知 |
|---|---|---|
| DSH Total Design preset | 引用 0.4 已移除包 → 对齐内置 standard 结构 | **DSH 0.4 下修复**：preset 选择器里 Total Design 模式重新出现；`apply_patch` 工具恢复（原 `applyPatch: false` 已删）；新增 `engines.dsh: ^0.4.0-rc.1`，版本不匹配明确报 `incompatible-version` 而非静默丢模式 |
| Claude Code 支持 | `.claude-plugin/` 删除 → 不再识别 | Claude Code 不再收到新版本；已装旧副本仍可运行。恢复支持须重新引入 `.claude-plugin/plugin.json`（含 `skills` / `commands` / `hooks` 字段）与 `.claude-plugin/marketplace.json` |
| atomcode marketplace 身份 | `.claude-plugin/marketplace.json` → `.atomcode-plugin/marketplace.json` | **无感知**——`total-design-marketplace` 与插件名 `total-design` 原样保留，`/plugin marketplace add` + `/plugin install total-design` 照旧可用，插件级更新不再失配 |
| atomcode 加载机制 | `.claude-plugin/plugin.json` → 根 `plugin.json` 默认路径约定 | **无感知**——`skills/` / `commands/` / `hooks/hooks.json` 布局恰好匹配 atomcode 默认值，三类资产加载不变；已安装插件不受影响 |
| 用户面 skills / commands / hooks | 结构无变更 | 18 个 skill、8 个 command、7 个 td-* 流程、`SessionEnd` hook 均不变 |
| 三处 manifest | 版本同步 1.26.1 | 根 `plugin.json`、`.atomcode-plugin/marketplace.json` 的 `plugins[0]`、`package.json` 读取一致 |

## 升级方式

- **atomcode**：已安装用户**无需任何操作**——loader 只读 `installed_plugins.json`，不经过 marketplace manifest，`skills/` / `commands/` / `hooks` 照常加载；marketplace 声明已迁至 `.atomcode-plugin/`，`/plugin update total-design` 与 `/plugin marketplace update` 的名字校验不再失配。新装用户 `/plugin marketplace add <repo>` → `/plugin install total-design`，或 `git clone <repo> ~/.atomcode/plugins/total-design` 后重启 session（clone 方式不受 plugin 管理器管辖，升级需手动 `git pull`）。
- **DSH**：需 `^0.4.0-rc.1`（新增 `engines.dsh` 约束，版本不匹配会明确报 `incompatible-version`）。0.4 用户**须重新安装 / 打 bundle** 才能拿到修复后的 preset 装配——旧副本的 Total Design 模式仍因引用已移除包而被 registry 拒绝。`skills/` 加载机制本身不变。
- **Pi Agent**：同一份 `skills/`，加载机制不受本次改动影响，按各自方式重新安装即可。
- **Claude Code**：不再支持。已装旧副本可继续运行但收不到更新；需要 Claude Code 支持须重新引入 `.claude-plugin/` 两个文件。
- 无状态迁移、无新前置依赖、无 hook 变更、无跨平台 skill 增删（18 个不变）；进行中 change 的 artifact 无需手工迁移。

## 完整变更列表

见 [CHANGELOG.md](CHANGELOG.md) 的 [1.26.1] 条目。
