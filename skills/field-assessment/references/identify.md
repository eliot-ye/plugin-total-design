# 识别判据（profile × tier）

本文件只放判据：怎么判 profile、怎么判 tier。判读结果的写回与重判时机在 `persistence.md`；强度值与变体文件的读取策略在入口 `field-assessment` 的「如何被引用」节，此处不复述。

判读结果写入工作上下文（变量名建议 `$_TD_PROFILE` / `$_TD_TIER`），后续步骤据此查表 1 / 表 2 的强度（见 `strength-matrix.md`）与表 3 的 system-audit 频率（见 `audit-frequency.md`）。

### 1. 判读 profile（三选一，按优先级）

| 优先级 | profile | 判据（全部成立） |
|---|---|---|
| 1 | `profile-maintenance` | 仓库已上线 **且** 有真实用户流量 **且** 有 CI/CD 配置 |
| 2 | `profile-brownfield` | 仓库已有可运行代码（非脚手架）**且** 不满足 maintenance 判据 |
| 3 | `profile-greenfield` | 仓库刚 init / 只有脚手架 / 文件数 < 10 且无业务逻辑 |

判据冲突时按优先级取高的。判据不明确 → 触发 `constraints` 的 `references/human-in-loop.md`，问用户"这是新项目、接手项目、还是上线维护？"。

### 2. 判读 tier（三选一）

| tier | 判据（任一成立即取该 tier，取最高） | 系统层次 |
|---|---|---|
| `tier-large` | 源码文件 200+ **或** 多团队 **或** 多仓库 **或** 部署单元 4+（或存在跨部署单元依赖） | 多层嵌套的分系统，可能有跨仓库依赖 |
| `tier-medium` | 源码文件 20–199 **或** 单团队多人 **或** 部署单元 2–3 | 有明显的模块/分系统边界 |
| `tier-small` | 源码文件 <20 **或** 单人 **或** 1 个部署单元 | 扁平，无明显分系统边界 |

**计数口径**：源码文件 = 手写代码文件 + 测试源文件；排除 vendor / 生成代码 / lock 文件 / 纯静态资源 / 文档与 CI 配置。

**判据不明确时**（如文件少但单文件巨大且紧耦合、计数口径难以取舍）→ 触发 `constraints` 的 `references/human-in-loop.md`，问用户系统的规模与复杂度（与 profile 判读的兜底对称）。

系统有"明显分系统边界"即使文件少，也升级到 `tier-medium`。

**子系统独立定 tier 的触发**：识别出"有明显分系统边界"时触发；触发条件、执行规则与持久化格式以 `subsystem-tiering.md`「子系统独立定 tier 机制」节为权威。本节只提供上表判据供各子系统套用——判据在每一层子系统独立生效，本节不做触发判读。
