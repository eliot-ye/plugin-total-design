# change-scope 判读表与锚点行约定

> 本文件是 **change-scope 判读表与锚点行约定的单一事实源**。与其它位置的 change-scope 判读表述冲突时，以本文件为准；**按档位查哪些 review 清单节**由 `requesting-review` 的 `references/proposal-review.md`「change-scope 分层」持有（review 深度收口落点）。本判据服务系统工程主基调第 3 条（从定性到定量的综合集成）——change-scope 是 change 级 review 深度的定量收口，不是项目级属性（那是 tier），是每个 change 独立判读的当前影响面度量。

## 判读表

**change-scope 是本 review 的强度收口，per-change 判读，与 tier 正交**——tier 管项目级 constraint 强度，change-scope 管 change 级 review 深度。

单分系统 + 无四类变更点（定义见 `td-apply/references/change-point-classes.md`）+ 净修改面 ≤10 文件（**净修改面 = 本 change 净改动的源文件数：新增 + 修改 − 删除，排除测试/文档/配置类生成文件**）→ `scope-small`；

跨 2 分系统（**计数 = proposal 影响评估的受影响分系统数，与 `change-point-classes.md` 触发条件口径一致**）/ 命中 1 类变更点 / 净修改面 >10 文件 → `scope-medium`；

跨 3+ 分系统 / 命中 2+ 类变更点 / 触碰 ①③ 类高危变更点 / 含"偏离既有架构" → `scope-large`。

取最高。**判读不缓存**——每个 change 独立判；`td-apply` 步骤 4 实测发现超 scope 时按当前真实影响面**重判**。

## 按档位查的清单节

**查节映射表（scope-large / scope-medium / scope-small 各查哪些 review 清单节）的单一事实源见 `requesting-review` 的 `references/proposal-review.md`「change-scope 分层」节**——那是 review 深度的收口落点，本文件不复制该表。

`scope-small` 自检（判据在本文件，措辞以此为准）：跳过完整方案 review，只做一行自检——"本 change 是否引入新的分系统切分或偏离既有架构？"无 → 把"跳过方案 review：无实质新架构决策（scope-small）"记录到 proposal.md 的"系统工程影响评估"节末尾。

## 落 scope 机械锚点行

无论走自检还是完整 review，判读出 change-scope 后，在 proposal.md 的"系统工程影响评估"节末尾落一行机械可检锚点：

```
change-scope: scope-small   # 或 scope-medium / scope-large
```

**锚点行是判据的落盘投影，不是第二判据源**——判据单一事实源仍是上方判读表，下游读到锚点行与本表冲突时以重判（本表）为准。

- 锚点行是下游取当前 scope 档位的唯一可靠读点——跨 compaction 后锚点行不丢失，会话记忆不可靠。
- change-scope 升级时（`td-apply` 步骤 4 实测发现超 scope）由该步骤更新锚点行。
- **任何 change-scope 都不得无锚点行**（缺锚点行 → 下游视为未判读，按保守档 `scope-large` 处理）。