# 平台加载机制

> **读者**：维护者——要新增平台、排查加载问题、或修改平台相关资产的人。
> **读完应能**：说清各平台如何加载本 plugin、命令前缀与 hook 差异、新增一个平台要动哪些文件。

> **2026-12-28**：`.claude-plugin/` 已删除，Claude Code 不再识别本插件；atomcode 改用根 `plugin.json` 的默认路径约定加载。本页总表按删除后现状书写。

本 plugin 走「多 manifest 并存」策略，同一份 `skills/` 资产由各平台原生加载器各自识别，不依赖任何单一平台的扩展能力。

**事实来源**：atomcode 侧字段规则来自其源码 `crates/atomcode-core/src/plugin/manifest.rs` 与 `skill.rs`（Claude Code 对应字段一致）；DSH 侧来自 DSH 源码 0.2.1-rc.5 实读（`dsh-skill-filesystem` / `dsh-tool-skill` / `dsh-package-manifest` / `dsh-app-boot`）。

## 总表

| 平台 | 加载清单 | 分发方式 | 加载组件 | 命令前缀 | hook |
|---|---|---|---|---|---|
| atomcode | 根 `plugin.json`（默认路径约定：`skills/` `commands/` `hooks/hooks.json`）+ `.atomcode-plugin/marketplace.json` | git marketplace（`/plugin marketplace add`）或 clone 到 `~/.atomcode/plugins/` | skills + commands + hooks | `/td-propose` | `SessionEnd`，需 trust |
| Claude Code | ~~`.claude-plugin/plugin.json`~~ 已删除 → **不再识别** | — | — | — | — |
| Pi Agent | `package.json` 的 `pi.skills` + `pi.extensions` | `pi install git:<repo-url>` | skills + extension | `/td-propose` 或 `/skill:td-propose` | 无原生 hook，extension `session_shutdown` 兜底 |
| DeepSeek Harness (DSH) | `package.json` 的 `dsh.bundle.patch` → `extensions/dsh/cordis.patch.yml` | 插件页 / `dsh plugin add` / `plugin_manager install_bundle` | skills（provider 注册） | `/td-propose` | 无 |

## 共享与差异

- **共享**：仓库根的 `skills/`（18 个 skill）——各平台各自扫描，不需要副本或 symlink。
- **仅 atomcode**：`commands/`（8 个命令文件）经根 `plugin.json` 的默认路径约定加载（Agent Plugins 1.0.0 v1 未定义 commands 组件）。
- **Pi**：无 commands 目录概念，`/td-*` 短命令由 `extensions/pi-agent/index.ts` 注册生成（7 个桥接同名 skill、`td-list` 原生实现 `openspec list`）。
- **DSH**：无 commands 目录加载，`/td-*` 由 user-invocable skill 的 `/名称` 手势承载（`td-list` 缺失）；无 hook。
- **Claude Code**：`.claude-plugin/` 已删除，不再识别本插件（它只通过 `.claude-plugin/plugin.json` 加载）。已安装到 Claude Code 的旧副本不受影响，但更新时不再拉取新版本。

## atomcode

- 加载清单：根 `plugin.json`（Agent Plugins 1.0.0）。`load_plugin_manifest` 搜索顺序 `.atomcode-plugin/plugin.json` → `.claude-plugin/plugin.json` → 根 `plugin.json`——前两者本仓库都没有（`.atomcode-plugin/` 只放 `marketplace.json`，不放 `plugin.json`），故命中根 `plugin.json`；`skills` / `commands` 缺省回落到 `skills` / `commands` 目录，hooks 无声明字段时按 `hooks/hooks.json` → `hooks.json` 探测——本 plugin 目录布局恰好匹配，三类资产都能加载。
- marketplace 身份：`.atomcode-plugin/marketplace.json` 声明 `total-design-marketplace` 与 inline plugin `total-design`（`source: "./"`，插件目录即克隆根）。**此文件不可删**——`load_marketplace_manifest` 两者皆无时走单插件 fallback，注册名与插件名都会退化为 URL 尾段 `plugin-total-design`，导致已装记录（plugin = `total-design`）与市场注册表失配、插件级更新报 `not found in marketplace`。
- 手动安装路径：`~/.atomcode/plugins/total-design`。
- hook schema（与 Claude Code 兼容，官方文档核实）：

  ```json
  {
    "SessionEnd": [
      { "hooks": [{ "type": "command", "command": "...", "timeout": 30 }] }
    ]
  }
  ```

  `plugin.json` 的 `hooks` 字段接受路径字符串（本 plugin 用 `"./hooks/hooks.json"`）。事件名大小写不敏感（`SessionEnd` / `session_end` 等价）；hook 经 stdin 收 JSON、stdout 决定处理；命令串可用 `${ATOMCODE_PLUGIN_ROOT}` / `${CLAUDE_PLUGIN_ROOT}` 指向 plugin 安装目录。
- **Hook 需信任后才激活**：安装时不运行，`atomcode plugin trust total-design` 授权后下次 session 生效；插件更新后 hook 命令哈希变更会失效，需重新 trust。

## Claude Code

- **2026-12-28 起不再支持**：`.claude-plugin/plugin.json` 已删除，Claude Code 只通过该文件加载插件，因此本仓库不再被 Claude Code 识别。
- 之前安装到 Claude Code 的副本（`--plugin-dir` 或 marketplace clone）不受影响，仍按旧清单运行；但 `claude plugin marketplace update` 不再拉取新版本，也不会再有新版本可拉。
- 若需恢复 Claude Code 支持，须重新引入 `.claude-plugin/plugin.json`（含 `skills` / `commands` / `hooks` 字段）与 `.claude-plugin/marketplace.json`。

## Pi Agent

- 安装：`pi install git:<repo-url>`。
- `package.json` 的 `pi.skills` 指向 `./skills`，`pi.extensions` 指向 `extensions/pi-agent/index.ts`。
- 无原生 hook 系统：extension 的 `session_shutdown` 回调复用 `hooks/td_state_sync.js` 导出的函数（同一事实源，不 fork 逻辑），会话结束时从文件系统事实校正 `.td-state/`；主路径状态仍由 td-archive / td-system-audit 正文步骤写入。

## DeepSeek Harness (DSH)

- bundle 形态：根 `package.json` 声明 `dsh.bundle.patch` → `extensions/dsh/cordis.patch.yml`；patch 有**三个效果**：① `insert` 一行 `total-design-skill-provider`，`name` 为相对本 patch 的 `./index.mjs`；`extensions/dsh/index.mjs` 通过 `ctx.skills.registerProvider` 从**两个 skill 根**注册——`<repo>/skills/*/SKILL.md`（18 个跨平台 skill）+ `<repo>/extensions/dsh/skills/*/SKILL.md`（DSH 私有第 19 个 `total-design-team`，其它平台不扫描该目录，平台专有正文不泄漏跨平台）。② override 基础 bundle 的 `agent-team` 行（`defaultEnabled: true`——Host 级部署开关，本 profile 内每个新根会话默认开启 Team 模式；移除该键即回到手动开启）。③ `insert` 一行 `preset-total-design`（Total Design agent preset：standard 工具目录 + Lead persona 主持契约脊柱）。
- 安装：Web 插件页「添加插件」填绝对路径，或 `dsh plugin --profile <name> add <path>`，或 `plugin_manager install_bundle`（Creator 模式）。DSH 只读根 `package.json` 的 `dsh` 字段，不读其它 manifest。
- 不支持项：`commands/` 目录、`hooks.json` / `SessionEnd`、frontmatter `argument-hint`（被忽略）。
- **skill 加载遥测（仅 DSH 有）**：`extensions/dsh/telemetry.mjs` 在 `provider.get()`（skill 正文真正进入上下文的时刻）追加一行 JSON 到 `${DSH_HOME:-~/.dsh}/total-design/telemetry/events.jsonl`，字段 `v` / `at` / `event` / `skill` / `cwd`。`provider.list()` 不写，故衡量的是真实加载。目录不可写时一次 `logger.warn` 后静默，绝不影响加载。**`skills/` 正文不含这个路径，也没有任何平台名**——遥测只是 DSH 层的诊断数据，供维护者判断"skill 到底有没有被加载"，不进 `td-system-audit` 的取证清单。
- 实现与限制详见 [dsh/README.md](../../extensions/dsh/README.md)。

## 新增一个平台时要动哪里

1. 本文「总表」加一行 + 新增该平台小节（加载清单、分发、组件、命令前缀、hook）。
2. [manifests.md](manifests.md)：若引入新清单文件，补职责表与一致性约束。
3. 仓库实现：对应的 manifest 字段 / 包装层（如 Pi 的 `pi.extensions`、DSH 的 `extensions/dsh/`）。
4. `README.md` 安装矩阵加一行；`docs/user/install.md` 加安装步骤。
5. `AGENTS.md`「项目身份」一句话提及，不复制细节。
