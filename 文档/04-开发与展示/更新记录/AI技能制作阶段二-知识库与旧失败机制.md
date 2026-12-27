# AI 技能制作 · 阶段二 知识库与旧实验缺陷（A09–A11）

日期：2026-12-27　｜　验收编号：A09–A11　｜　状态：机制说明与静态提示已验证（Node）；旧题真引擎证据只读引用，未重新跑旧题浏览器验证

## 旧失败证据（只读引用，不改旧成绩）

第二轮锁定目录 `文档/02-项目管理/外部Agent原创技能盲测/本轮验收/results/` 的逐场 JSON：

- **A09 牌堆不足** · 题 02 砚潮 H02（首稿与最终稿同）：`draft_v1_hidden_q02_hidden_results.json` / `final_hidden_q02_hidden_results.json` 的 actual 为 `{completed:false, handCount:0, topN:0, discardN:0, targetCalls:0}`、`_status.over=true`。候选 `get.cards(4)` 在牌堆仅 1 张、弃牌堆空时：先取走 1 张，再取时 `ui.cardPile` 空 → `game.washCard()` → 仍空 → `game.over("平局")`，返回 []；候选 `if(!cards.length) return` 把唯一一张留在无主状态并意外终局。通用规律：**“至多 n 张”先按实际可用张数限制请求；分别核对 0/1/3/4 张与可洗牌与否，检查实体守恒与意外终局**。
- **A10 额外阶段归属** · 题 10 藏晷公开 P01/P06/P07/P08 首稿及 H01/H03/H04 首稿：`tag draft_v1_*` JSON 中 actual `otherExtraCount=1, otherName=zhangfei`，p 的 `extraCount=0`；首稿在他人回合的 `phaseEnd` 对 `trigger.phaseList` splice，phase 事件 player 仍是回合角色。修订 `insertPhase` 后公开 8/8、hidden H01/H03 转通过。通用规律：**给本人插阶段要用属于他的新 phase 事件；核对行动者、次数与回原队列**。
- **A11 响应打出 vs 使用** · 题 10 藏晷 H04 最终稿：`final_hidden_q10_hidden_results.json` actual `after1Hp=6` 而 expected 5；`order:"pExtra,bTurn"`、`handAtStart:2`、`hasShan:false` 表明额外阶段内只响应打出【闪】。引擎 chooseToUse 响应路径产生 `name=useCard, player=p` 事件，候选的 useCard 监听误算“使用过牌”。**需按父事件链区分主动使用/响应使用/响应打出/无行动，不能把所有 useCard 排除，也不能一律换成 respond**。

## 改了什么

| 文件 | 改动 |
| --- | --- |
| `游戏/resources/app/src/pts/workshop/skill_notes.js` | 新增 3 条通用机制说明，按需求关键词检索：`牌堆至多与补堆`（get.cards/washCard/over、Math.min 实际张数、0/1/3/4 张与洗牌）、`额外阶段归属`（phaseList 属于当前回合角色；player.insertPhase + phaseList ['phaseUse|原因']；核对 player/时间）、`响应与使用过牌`（useCard 也可能来自响应打出，查父链）。不写题号/角色/固定结果。 |
| `游戏/resources/app/src/pts/workshop/diagnostics.js` | 两个**只提示不改写**的诊断：`PHASE_OWNER`（global phaseEnd 里改 trigger.phaseList）、`USECARD_RESPONSE`（useCard 监听 + 需求写“使用过牌/没有使用/未使用”）。仅在写法+描述明确命中时报告；不降低旧诊断，不自动重写。 |
| `tests/test_skill_retrieval.mjs` | 增加 4 条 notes 断言（三条机制可检索 + 含 washCard）。 |
| `tests/test_skill_regressions.mjs`（新） | 三条机制 notes 可检索；`PHASE_OWNER` 对 `trigger.phaseList.splice` 命中且 `fixed===source`（不改写），insertPhase 版本不命中；`USECARD_RESPONSE` 对 useCard 监听+“使用过牌”描述命中且不改写，明确“每使用一张牌”的需求不误报。 |

## 命令 / 结果

- `node tests/test_skill_retrieval.mjs` → exit 0（PASS 技能制作检索 6079 条…）。
- `node tests/test_skill_regressions.mjs` → exit 0（PASS 第二轮三条机制说明可检索，PHASE_OWNER / USECARD_RESPONSE 只提示不改写）。
- `node tests/test_knowledge.mjs` → exit 0（既有知识库仍通过）。
- 未改旧实验目录，未重跑其 run.cjs，未覆盖旧成绩；旧题重放属于高成本旧题验证，本轮没有把它重新当新实验计分。

## 未做 / 限制

- 未在本阶段重新写独立浏览器夹具重放 4 个旧场景（用了锁定目录中已实测的逐场 JSON 作证据）。因此 A09–A11 的“新回归”是知识检索/静态提示的 Node 自动化，不是新的真实引擎复现；报告如实标注。
- `PHASE_OWNER/USECARD_RESPONSE` 是启发式提示（可能漏报/少量误报），非语义判定；修复仍由人/后续轮次做，diagnostics 不自动改写这两类。
- 未新增机器自动改写，未把单题特例写成通用硬编码。
