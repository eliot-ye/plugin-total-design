# total-design for DeepSeek Harness (DSH)

本目录把 total-design 包装为 DSH 插件（Cordis bundle），让 DSH 用户能像装
atomcode / Claude Code / Pi 插件一样把它装进自己的 profile。

只改动/新增本目录与根 `package.json` 的 `dsh` 字段；`skills/`、`commands/`、
`hooks/`、根 `plugin.json`、`.claude-plugin/`、`AGENTS.md` 中的流程语义均保持不变，
atomcode / Claude Code / Pi 的加载现状不受影响。

## 这是什么

- `index.mjs` —— DSH skill provider（ESM、零运行时依赖）。从两个根读 skill：
  - `../../skills/*/SKILL.md`：18 个跨平台 skill；
  - `./skills/*/SKILL.md`：**DSH 私有 skill**（目前是 `total-design-team`），
    正文含 DSH 专属编排（`team_task_*` 工具、子代理看板），其他平台不扫描此目录，
    平台无关性约束不受影响。
  经 `ctx.skills.registerProvider` 注册进会话目录；`provider.get()`（即 skill 真正
  被加载进上下文的时刻）记一条遥测。
- `telemetry.mjs` —— 遥测落盘。把"何时、哪个 skill、在哪个 cwd、被判为哪个 skill
  加载成功"追加进 `~/.dsh/total-design/telemetry/events.jsonl`（每行一条 JSON，
  带 `v` 版本字段与 ISO 时间戳）。**只追加，从不改写会话状态**；目录不可写时
  一次 `logger.warn` 后彻底静默，任何失败都不影响 skill 加载。
- `cordis.patch.yml` —— bundle 补丁层，三个效果：
  1. `{id: total-design-skill-provider, name: ./index.mjs}` —— provider 行
     （`name` 是相对本 patch 文件的路径，无需改根 `package.json` 的 `main`/`exports`）；
  2. `agent-team` 行 override —— `defaultEnabled: true`：**本 profile 的新根会话默认
     开启 Agent Teams**（含 `team/mode` 事件落日志）。注意这是 Host 级部署开关，
     对所有新会话生效（不限 total-design preset）；删除 `defaultEnabled: true` 即恢复
     手动（模型与推理菜单里的 Agent Teams 开关）。`maxTasks: 256` 为原值重述
     （override 替换整段 config）。
  3. `preset-total-design` 行 —— 新增 **Total Design** agent preset（`order: 2`，
     排在 standard 旁）：完整 standard 工具目录 + Lead persona。persona 把 total-design
     契约脊柱定为 Lead 独占（`td-explore` → `field-assessment` → `td-propose` →
     用户批准 → `td-apply` → `td-archive`），teammate 只并行化阶段内部
     （propose 前并行调研 / apply 中显式标注并行的任务 / apply 后按维度并行验证）。
- 本文件 —— 安装说明与已知限制。

## 安装

### 方式一：Web 插件页（Desktop profile 唯一可用入口）

1. 打开 Harness → 侧边栏 **插件** 页。
2. **添加插件**，填入本仓库的**绝对路径**（例如 `/Users/eliot/my/plugin-total-design`）。
3. 启用 `total-design-skill-provider` 行；重启或等待 HMR 生效。

### 方式二：`dsh plugin` CLI（非 desktop profile）

```bash
dsh plugin --profile <name> add /absolute/path/to/plugin-total-design
dsh --profile <name> --dump-config   # 确认 total-design-skill-provider 行已插入
```

### 方式三：`plugin_manager` 工具（Creator 模式）

```text
plugin_manager install_bundle target: /absolute/path/to/plugin-total-design
```

安装后 19 个 skill 会出现在会话目录；`user-invocable: true` 的 skill
（7 个 `td-*` + `requesting-review` + `systematic-debugging` +
`total-design-team`）可用 `/td-propose`、`/td-apply` 这类 `/名称` 手势直接调用。
新开会话可在 Agent preset 选择器选 **Total Design**。

## 验证清单（装后）

1. `plugin_manager list_plugins` 应见 `preset-total-design` 行 `active`。
2. 新根会话的 session log 应有 `{"type":"team/mode","data":{"enabled":true}}`。
3. **共享任务板只在有任务时渲染**（`TeamBoard` 对空任务列表返回空）——先让 Lead
   `team_task_create` 建任务，看板才出现在根会话的子代理树下方。
4. 模型与推理菜单的 **Agent Teams** 是模式开关（`team/mode`），**不是** preset
   选择器；Agent preset 在会话创建/设置处选择，切换会记 `agent-preset/selected` 事件。

## 已知限制（DSH 下）

- **`commands/*.md` 不被扫描** —— DSH 的 `/` 命令只由插件编程注册。7 个
  `td-*` 命令由同名 user-invocable skill 的手势天然等价，无需移植；
  **`td-list`（`openspec list` 查询）没有同名 skill，在 DSH 下缺失**，
  需要时可用 bash 直接跑 `openspec list`。
- **`hooks/`（SessionEnd）无对应加载器** —— DSH 没有 Claude Code 式
  `hooks.json`/`SessionEnd`；`.td-state/` 的状态校正（从文件系统事实推导
  `profile-tier.yaml` 等）在 DSH 下**仍未实现**。注意与遥测的区别：遥测记录
  "skill 被加载过"这一事实，不推导、不写入 `.td-state/`，二者不互相替代。
- **`argument-hint` 被忽略** —— DSH 只认 `name`/`description`/
  `whenToUse`/`metadata`/`disable-model-invocation`/`user-invocable`；
  `argument-hint` 属未知字段，被静默丢弃，不影响加载。
- **正文长度** —— 当前最大的 `td-apply` 约 7.3k 字符、`td-propose` 约 6.4k，均低于
  DSH 官方 skill 的 ~8192 字符惯例；仅在压缩压力触发时 `tool-result-pruner`
  （默认前 4096 + 后 1024）可能裁剪正文中段，无压力时不受影响。
  长度随版本变动，用 `node scripts/measure-assets.mjs gates` 复核。
- **`total-design-team` 全局可见** —— 它经 provider 注册进全局层，所有
  DSH 会话都能看到（不只选 Total Design preset 的会话）；正文已写明适用前提是
  Team 模式会话。其他平台不加载它。
- **分发即分发可执行代码** —— DSH 插件是宿主进程内的 JS，不受工作区
  沙箱限制；本仓库由此从「纯 Markdown 插件」变成「含薄 JS 的插件」。

## 遥测（可选，默认开启，可无损关闭）

遥测是 **DSH 层的诊断数据**，回答维护者的一个问题：**这套流程的 skill 到底
有没有被真正加载，在哪些仓库里被加载。**

它**不是** `td-system-audit` 的取证来源——`skills/` 正文不含本文件路径，也没有
任何平台名，audit 不会读取它。要把它并入审计，由使用者在审计报告里自行附注，
不写进 skill 正文（那会破坏 `skills/` 的平台无关性）。

- **位置**：`${DSH_HOME:-~/.dsh}/total-design/telemetry/events.jsonl`
- **写入时机**：`provider.get()` —— 即注册表真正把一个 skill 正文取进上下文时。
  `provider.list()`（只列目录）不写，所以这份数据衡量的是**真实加载**，不是
  "装了这个插件"。
- **格式**：每行一个 JSON 对象，
  `{"v":1,"at":"<ISO>","event":"load","skill":"<name>","cwd":"<cwd>"}`。
  `v` 是格式版本，后续扩字段时靠它区分。
- **关闭**：把 `extensions/dsh/index.mjs` 里 `recordTelemetry(...)` 那一行删掉即可，
  或设 `DSH_HOME` 指向不可写路径——后者会走静默降级路径，不报错。
- **不做什么**：不记录 prompt 内容、不记录文件内容、不上报网络。只记 skill 名 +
  cwd + 时间。
- **限制**：`SkillLookupOptions` 只有 `cwd` 和 `signal`，没有 session id，因此
  这份数据**不能按会话归因**，只能按 skill × cwd 聚合。

## 一致性

- 根 `package.json` 的 `dsh.bundle.patch` 指向本目录 `cordis.patch.yml`。
- DSH 读根 `package.json` 的 `dsh` 字段与 `engines.dsh` 版本约束；根
  `plugin.json`（Agent Plugins 1.0.0）、`.claude-plugin/plugin.json`、`pi`
  字段对 DSH 均不生效。
