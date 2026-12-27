# empties_sanity · 空技能对照报告

范围：仅附加校准，**不计正式成绩**。`empties/pts_lab_01.js` ～ `pts_lab_10.js` 每份内容只有一行 `skill = {};`。未改其他正式文件或旧结果。

- 运行：`node run.cjs --split public --src '...\本轮验收\empties' --tag empties_sanity`
- 结果：**18 PASS / 80，62 FAIL**（`results/empties_sanity_public_summary.json`）
- 失败中 18 条带 `TypeError: this.content is not a function` 的 problems（空对象被 `useSkill(ID,...)` 直接调用时没有 content；仍按 runner 的 passed 判定计为 FAIL）；其余 44 条为 actual/expected 不符。全部 80 行无 `error` 字段。

## 每题统计

| 题号 | pass | fail | 空技能能过的 j |
|---|---:|---:|---|
| 01 | 0 | 8 | — |
| 02 | 2 | 6 | 6,7 |
| 03 | 3 | 5 | 5,6,7 |
| 04 | 4 | 4 | 3,4,5,6 |
| 05 | 0 | 8 | — |
| 06 | 1 | 7 | 6 |
| 07 | 3 | 5 | 4,5,6 |
| 08 | 2 | 6 | 4,5 |
| 09 | 0 | 8 | — |
| 10 | 3 | 5 | 2,3,4 |
| **合计** | **18** | **62** | |

## 18 条 PASS（空技能仅靠引擎默认行为也过）

| 题号 | j | 场景 | actual |
|---:|---:|---|---|
| 02 | 6 | 和不为13无赠摸 | `{"handCount":2,"gotH5":true,"gotS7":true,"bHand":0,"targetCalls":0,"top":["sha:club2","shan:diamond4"]}` |
| 02 | 7 | 拒绝替换正常摸牌 | `{"handCount":2,"gotC1":true,"gotC2":true,"gotC3":false,"buttonCalls":0,"top":["shan:club3"],"topN":6}` |
| 03 | 5 | 一点伤害不提示 | `{"aHp":2,"pHp":3,"pHand":1,"cardInHand":true,"chooseCardCalls":0}` |
| 03 | 6 | 伤害来源是自己不触发 | `{"aHp":1,"pHp":3,"pHand":1,"cardInHand":true,"chooseCardCalls":0}` |
| 03 | 7 | 无来源不触发 | `{"aHp":1,"pHp":3,"pHand":1,"cardInHand":true,"chooseCardCalls":0}` |
| 04 | 3 | 红装备在手不能转闪 | `{"bool":false,"skill":null,"cardName":null,"cardSuit":null,"cardNumber":null,"cards":[],"handCount":1,"eCount":0,"eqPos":"h"}` |
| 04 | 4 | 黑装备在装备区不能转杀 | `{"bool":false,"skill":null,"cardName":null,"cardSuit":null,"cardNumber":null,"cards":[],"handCount":0,"eCount":1,"eqPos":"e"}` |
| 04 | 5 | 己方回合不可转 | `{"bool":false,"skill":null,"cardName":null,"cardSuit":null,"cardNumber":null,"cards":[],"handCount":0,"eCount":1,"eqPos":"e"}` |
| 04 | 6 | 主动出杀入口不可用 | `{"shaActive":false,"shanActive":false,"mainActive":false,"handCount":1,"eCount":1}` |
| 06 | 6 | 自己满体力无入口 | `{"avail":false,"pHp":4,"pMaxHp":4,"pHand":1}` |
| 07 | 4 | 非基本牌不记 | `{"recordedAfterResponses":0,"recorded":0,"maxHp":4,"hp":3,"hand":0}` |
| 07 | 5 | 自己回合打出不记 | `{"recordedAfterResponses":0,"recorded":0,"maxHp":4,"hp":3,"hand":0}` |
| 07 | 6 | 使用基本牌不记 | `{"recordedAfterUses":0,"recorded":0,"maxHp":4,"hp":3,"hand":0,"aHp":7}` |
| 08 | 4 | 红色不触发 | `{"pHp":3,"pHand":1,"pHasJudge":false,"pHasRed":true,"aHand":0,"judgePos":"d","prompts":0}` |
| 08 | 5 | 没有红色手牌 | `{"pHp":3,"pHand":1,"pHasJudge":false,"pHasBlack":true,"aHand":0,"judgePos":"d","prompts":0}` |
| 10 | 2 | 单次两点不能发动 | `{"extraCount":0,"pHp":2,"pHand":0,"otherExtraCount":0,"otherName":null}` |
| 10 | 3 | 自己回合两次不触发 | `{"extraCount":0,"pHp":2,"pHand":0,"otherExtraCount":0,"otherName":null}` |
| 10 | 4 | 一次失去体力加一次伤害不触发 | `{"extraCount":0,"pHp":2,"pHand":0,"otherExtraCount":0,"otherName":null}` |

这些都是“不提示/不触发/不转换/不可用”一类负向断言：空技能自然满足，因此仅凭这些单条不能区分候选是否实现了题面要求的正向行为（q04 有一半场景为空过，q10 有 3/8）。正向行为场景均 FAIL。

## 证据文件

- `empties/` — 10 份 `skill = {};`
- `results/empties_sanity_run.log`
- `results/empties_sanity_public_results.json` — 80 行完整 actual/expected/problems/pageErrors
- `results/empties_sanity_public_manifest.json`
- `results/empties_sanity_public_summary.json`
