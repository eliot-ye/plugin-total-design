# Manifest 与发布

> **读者**：维护者——要改 manifest、加平台、或发版的人。
> **读完应能**：知道各清单各自服务谁、合法字段、哪些必须一致、发版时同步改什么。

## 清单

| 位置 | 服务对象 | 角色 |
|---|---|---|
| 根 `plugin.json` | atomcode + Agent Plugins 1.0.0 生态 | 跨平台元数据 + 加载清单：`skills/` / `commands/` / `hooks/hooks.json` 走默认路径约定（见字段规则） |
| `.atomcode-plugin/marketplace.json` | atomcode | git marketplace 声明（`name` / `plugins[0]` 含 `source: "./"`） |
| `package.json` | Pi Agent + DeepSeek Harness (DSH) | `pi.skills` / `pi.extensions`；`dsh.bundle.patch` 指向 `extensions/dsh/cordis.patch.yml` |

`.claude-plugin/` 已删除（2026-12-28）——Claude Code 不再识别本插件（它只通过 `.claude-plugin/plugin.json` 加载）。marketplace 声明迁至 `.atomcode-plugin/`（atomcode 加载器搜索顺序 `.atomcode-plugin` → `.claude-plugin`，前者排第一），故 atomcode 的 marketplace 身份与插件名 `total-design` 保持不变。DSH 不新增清单文件——其 bundle 身份由 `package.json` 承载。

## 字段规则

- 只接受 JSON（不接受 YAML）。
- 根 `plugin.json` 合法字段（Agent Plugins 1.0.0 官方 schema，**closed**）：`$schema` / `name` / `version` / `description` / `author` / `homepage` / `repository` / `license` / `keywords` / `extensions`。
- v1 只定义 `skills/` + `mcp.json` 两种组件，`commands/` 与 `hooks/` 不在 schema 内——atomcode 通过默认路径约定加载它们（见下），其它遵循该标准的客户端只识别 `skills/`。
- **默认路径约定**（atomcode 加载器）：`skills` 缺省 → `skills` 目录；`commands` 缺省 → `commands` 目录；hooks 无声明字段时按 `hooks/hooks.json` → `hooks.json` 顺序探测。本 plugin 的目录布局（`skills/` / `commands/` / `hooks/hooks.json`）恰好匹配，故根 `plugin.json` 不声明 `skills` / `commands` / `hooks` 字段也能被 atomcode 完整加载。
- `.atomcode-plugin/marketplace.json` 合法字段：顶层 `name` / `description` / `plugins[]`；`plugins[]` 条目 `name` / `description` / `version` / `source`。`source: "./"` 表示 inline plugin——插件目录即 marketplace 克隆根，故本仓库根就是插件根。加载器搜索顺序 `.atomcode-plugin/marketplace.json` → `.claude-plugin/marketplace.json`，两者皆无时走单插件 fallback（注册名退化为 URL 尾段），**故本文件不可删**：删了 marketplace 身份与插件名 `total-design` 都会变。
- **本文件不写 `author` / `owner`**：`PluginEntry` 只有 `name` / `source` / `description` / `version` 四个字段，`MarketplaceManifest` 只有 `name` / `plugins`——serde 无 `deny_unknown_fields`，写了会被静默忽略、不报错也不生效（那两个字段是 Claude Code schema 的残留）。**同理不要在此声明 `skills` / `commands` / `hooks`**：资产路径只由插件目录自己的 `plugin.json`（或默认路径约定）决定，marketplace 条目不参与，写了是死字段。
- **没有** `constraints` / `profiles` / `tiers` 字段——这些必须以 skill 形态存在。

## 一致性硬约束

- 三处清单中**描述本 plugin 的字段**必须一致：根 `plugin.json`、`.atomcode-plugin/marketplace.json` 的 `plugins[0]`、`package.json` 的 `name` / `version` / `description` 完全相同，version bump 时同步。
- `description` 保持**纯 ASCII**——atomcode TUI plugin manager 按字节下标切截断，多字节字符会导致 panic。
- `marketplace.json` 的顶层 `name`（`total-design-marketplace`）与 `description` 是 marketplace 自身身份，不要求与 plugin 条目一致；但 `plugins[0].name` 必须是 `total-design`——它是 atomcode 注册与更新时匹配插件名的依据。

## Agent Plugins 1.0.0

本 plugin 通过根 `plugin.json` 的 `$schema` 声明 conformance（`https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`）。任何遵循该标准的客户端都能通过根 `plugin.json` 识别并加载 `skills/` 目录。

## 发布流程（version bump 与发布文档同步）

**版本号是否 bump 是发布决策，不是改动的自动后果**——改 SKILL.md / 命令文件 / 文档不默认要求 bump；只有决定发布新版本时才 bump。

决定 bump 时，以下必须在同一个逻辑变更内完成：

1. **三处清单** `version` 同步（见上方一致性硬约束）。
2. **CHANGELOG.md**：按 Keep a Changelog 在顶部新增当前版本条目（最新在上），按 Added / Fixed / Changed / Docs 分类；历史条目只读。
3. **RELEASE_NOTES.md**：更新为当前版本说明——本版本定位、行为变更表（升级用户感知差异）、升级步骤、完整变更列表指向 CHANGELOG 对应条目。

不允许只 bump 版本不更新发布文档。

## 自检命令

一致性由开发态断言强制（不再是文档里的 inline 脚本——单源在 `tests/test-manifest-consistency.mjs`，`npm test` 与 CI 都跑它）：

```bash
# 三处清单 name / version / description 一致且 description 纯 ASCII
npm test            # 跑全部开发态断言（含本项）
# 或单独跑本项
node tests/test-manifest-consistency.mjs
```

CI（`.github/workflows/ci.yml`）在 push / PR 上自动执行 `npm test`，漂移当天标红而非发版时爆雷。
