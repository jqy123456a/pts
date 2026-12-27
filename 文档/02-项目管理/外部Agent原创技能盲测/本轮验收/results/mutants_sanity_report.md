# mutants_sanity · 故障副本判分健壮性报告

范围：仅故障副本对照，**不计入正式成绩**。未改 `我的作答\draft`、`我的作答\repair-1`、共享 driver/cases 或旧结果。

- 运行命令：`node run.cjs --split public --src '...\本轮验收\mutants' --tag mutants_sanity`（`NODE_PATH` 按 NOTES 指定）
- 运行结果：**61/80 PASS，19 FAIL**；`byQ`：q01–q06 各 7/8，q07 6/8，q08 5/8，q09 7/8，q10 1/8。
- 原始首稿公开基线（`draft_v1_public_results.json`）：76/80；仅 q10 的 j1、j6、j7、j8 已失败。
- 验证：10 个 mutants 文件各与首稿**恰好 1 行不同**；`mutants_sanity_public_manifest.json` 的 10 个候选 sha256 与 `mutants_sanity_changes.json` 的 newHash 全部一致。

## 逐题对照

| 题号 | 注入错误（一处） | 失败条数 | 被捕获? | 失败 j 列表 |
|---|---|---|---|---|
| 01 | 甲的可选条件 `target.countCards("h") > 0` → `>= 0`：甲空手也可被选为第一位交牌者 | 1 | 是 | 5 |
| 02 | 赠摸门槛 两张点数和 `=== 13` → `=== 14`：和为13的合法牌对不再赠摸 | 1 | 是 | 5 |
| 03 | 梅花额外摸牌 `suit === "club"` → `suit === "diamond"`：黑色代价不可能为方块，弃梅花不再摸 | 1 | 是 | 3 |
| 04 | 补牌门槛 `num <= 5` → `num <= 4`：点数5成功响应后不再摸一 | 1 | 是 | 7 |
| 05 | 去掉 `target === event.player &&`（改成 `true &&`）：任意角色出牌阶段都结算契，不再只限指定角色 | 1 | 是 | 7 |
| 06 | 最后自回体门槛 `X >= 3` → `X >= 2`：弃两张且有人回复时也给自己回复体力（应只摸一） | 1 | 是 | 5 |
| 07 | 觉醒花色门槛 `new Set(suits).size >= 3` → `>= 2`：只记两种花色也会觉醒 | 2 | 是 | 1,2 |
| 08 | 其他角色赠摸花色 `=== "spade"` → `=== "club"`：黑桃不赠摸、梅花反而赠摸 | 3 | 是 | 2,3,7 |
| 09 | 输时摸牌对象 `player.draw()` → `target.draw()`：应自己摸一张却让对方摸 | 1 | 是 | 6 |
| 10 | 伤害事件门槛 `if (num < 2) return;` → `if (num < 1) return;`：单次伤害事件即可触发 | 7* | 是（新增 3 条） | 1,2,4,5,6,7,8* |

\* q10 的首稿本身已经失败 j1、j6、j7、j8（4 条），不是本次注入造成。注入后**新增** j2、j4、j5 三条失败（原首稿这些条通过），所以这次注入仍被判分捕获。10 题没有出现故障副本 0 失败的情况。

q10 基线失败的证据（来自旧 `draft_v1_public_results.json`，非本次修改）：首稿 `check` 用 `trigger.phaseList.splice(trigger.num, 0, "phaseUse|pts_lab_10")`，额外阶段被插给当前回合角色（actual 的 `otherExtraCount:1, otherName:"zhangfei"`），技能拥有者 p 没得到额外阶段（`extraCount:0`）。修好该处属于 `repair-1` 的工作，本报告不改。

## 精确改动位置（原片段 → 新片段）

| 题号 | 文件:行 | 原片段 → 新片段 |
|---|---|---|
| 01 | mutants/pts_lab_01.js:12 | `return target.countCards("h") > 0;` → `return target.countCards("h") >= 0;` |
| 02 | mutants/pts_lab_02.js:77 | `... === 13) {` → `... === 14) {` |
| 03 | mutants/pts_lab_03.js:49 | `suit === "club"` → `suit === "diamond"` |
| 04 | mutants/pts_lab_04.js:109 | `num <= 5` → `num <= 4` |
| 05 | mutants/pts_lab_05.js:74 | `target === event.player &&` → `true &&` |
| 06 | mutants/pts_lab_06.js:64 | `X >= 3` → `X >= 2` |
| 07 | mutants/pts_lab_07.js:41 | `new Set(suits).size >= 3` → `new Set(suits).size >= 2` |
| 08 | mutants/pts_lab_08.js:50 | `get.suit(judgeCard) === "spade"` → `get.suit(judgeCard) === "club"` |
| 09 | mutants/pts_lab_09.js:80 | `if (player.isIn()) await player.draw();` → `if (target.isIn()) await target.draw();` |
| 10 | mutants/pts_lab_10.js:37 | `if (num < 2) return;` → `if (num < 1) return;` |

## 证据文件

- `mutants/` — 10 份故障副本（pts_lab_01.js … pts_lab_10.js）
- `results/mutants_sanity_run.log` — 80 条 PASS/FAIL 日志与 SUMMARY
- `results/mutants_sanity_public_results.json` — 逐场 actual/expected/problems/pageErrors
- `results/mutants_sanity_public_manifest.json` — tag、src 与 10 个候选 sha256
- `results/mutants_sanity_public_summary.json` — 61/80 与 byQ
- `results/mutants_sanity_changes.json` — 每题 oldHash/newHash、行号、原/新片段、说明
