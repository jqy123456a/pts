# 外部 Agent 原创技能盲测 · 首稿（作答包）

- 交付：`draft/pts_lab_01.js` ～ `draft/pts_lab_10.js`（文件名 = ID，内容只有 `skill = { ... };`）。
- 材料：只读了《作答包》里的 `开始作答.md`、`题目.json`、`参考/pts_lab_01.json` ～ `pts_lab_10.json`；没有读验收包、隐藏场景、项目源码、旧测试或真实技能库，也没有改原项目。
- 验证：只对十个文件逐个执行了 `node --check`（全部 exit 0），没有在游戏引擎里跑过，**全部未实战验证**；不声称任何场景“已通过”。
- 通用假设：`触发事件名 / 私有字段 / 区域码` 以答题包中的参考代码与备注为准；需要引擎核实的地方逐题列在最后一行。

## 01 徙烽 `pts_lab_01`（参考 new_yijue / dcanxu / dcxianshu / yuzuru_quji）
- 触发：`enable: "phaseUse"`，`multitarget: true`、`selectTarget: 2`；`filterTarget` 用 `ui.selected.targets` 要求第一个点选的目标有手牌，之后须不同。`event.targets[0]=甲、[1]=乙`（按点击先后）。
- 流程：`cost` 不涉及；content 里 甲 `chooseCard`（forced）→ 确认双方仍在场且牌仍在手中 → `甲.give([card],乙)` → 只有 give 实际发生后 `addTempSkill("pts_lab_01_used","phaseUseEnd")` 计次。红：自己 draw，再甲 `chooseBool` 决定是否 recover；黑：乙 `chooseCard`+`discard` 一张可弃手牌（含刚得的），无可弃则 `loseHp`。
- 状态/清理：`pts_lab_01_used` 于 phaseUseEnd 自动消失；取消、目标离场、交牌未完成都不置位。交牌后离场者只跳过涉及其的动作（自己不在不摸，甲不在不问，乙不在黑支整段跳过）。
- 最易错：计次点是“实际完成交牌”不是点技能；空手牌/目标离场要终止不占次数。
- 未验证依赖：多目标 `event.targets` 是否严格保持点击顺序；`lib.filter.cardDiscardable(card, player, skill)` 三参形式；`addTempSkill(..., "phaseUseEnd")` 是否按阶段末清理。

## 02 砚潮 `pts_lab_02`（参考 sibian / xinxingluan / stdzhengjing）
- 触发：`phaseDrawBegin1` 的 `cost` 先 `chooseBool`；同意才在 content 里 `trigger.changeToZero()`（放弃正常摸牌），拒绝则原样照常摸牌。
- 流程：`get.cards(4)` → `game.cardsGotoOrdering` → `showCards` → 有合法对（≥2 种花色）时 `chooseButton` selectButton 2 + `filterButton` 强制两花色不同，否则取点数最小（同点 chooseButton 选一）→ `player.gain({cards,animate:"gain2"})` → 其余牌逐张点选“下一张置于牌堆顶”的顺序，`ui.cardPile.insertBefore(card, firstChild)` 逆序插回 → 最后才判断“实际获得的两张”点数和 == 13，`chooseTarget`（可取消）令其他角色摸 1。
- 状态/清理：全部局部变量，无持久 storage/临时技能；`cards.length===0` 在 `changeToZero` 后直接结束。
- 最易错：回置必须先于指定摸牌；合法对存在时不能改选最小单张；“实际获得的两张”才看和 13。
- 未验证依赖：`get.cards(4)` 是否自带洗弃牌堆的补堆逻辑；`chooseButton` 的 `filterButton` 能否读到 `ui.selected.buttons`；直接操作 `ui.cardPile` DOM 置顶（`ui.ordering`/`get.position` 区域码）。

## 03 锁渡 `pts_lab_03`（参考 tianze / new_yijue / rehuaiyi / shunshi / oljiaoyu）
- 触发：`trigger: { global: "damageBegin4" }`（最晚的改伤阶段，`event.num>=2`、有来源且非我、`!event.cancelled`）；`cost` `chooseCard` 弃一张黑色可弃手牌，取消不计。
- 效果：content 先 `player.discard([card])` 确认离手 → `addTempSkill("pts_lab_03_used")` → `trigger.num -= 1` → `await player.loseHp()` → 若 `suit==="club"` 且 `player.isIn()` 再 `await player.draw()`；全部完成才返回，原伤害随后继续。
- 状态/清理：`pts_lab_03_used` 每实际回合一次（`reset` 子技能在 `phaseEnd` removeSkill 兜底）；弃置失败直接 return 不改 num 不计次。
- 最易错：必须先把“失去体力+摸牌”结算完再让原伤害继续；梅花且自己仍在场才有摸牌。
- 未验证依赖：`damageBegin4` 上被取消的伤害是否体现为 num=0 或 `event.cancelled`；在改伤触发器里嵌套 loseHp/dying 的时序；默认 `addTempSkill` 到期点与自备 reset 是否重复安全。

## 04 沉璧 `pts_lab_04`（参考 twodcspshichou / dragjunshen / oljieyong / tianze）
- 触发：主技能只 `group`。`pts_lab_04_shan`（position "e"，装备区红色装备 → viewAs 闪）、`pts_lab_04_sha`（position "h"，手牌黑色装备 → viewAs 杀），都 `enable: ["chooseToRespond"]`（不开 chooseToUse），`viewAsFilter`/`ai.skillTagFilter` 还要求 `_status.currentPhase !== player` 且对应 used 标记不存在。
- 效果：`pts_lab_04_after` 监听 `player: ["respond","respondAfter","respondEnd"]`；优先用 `event.skill` 识别是哪个子技能，缺失时退回 precontent 留下的 `pts_lab_04_pending`。成功后 `addTempSkill("pts_lab_04_used_shan" | "pts_lab_04_used_sha")`，材料实体点数 ≤5 则 `player.draw()`。
- 状态/清理：两个 used 标记每实际回合各一次；`pts_lab_04_reset` 在 `phaseEnd` 清两标记与 pending。取消/非法选择/正常打出原生牌不会走到 after 的 skill 匹配，故不置位。
- 最易错：只允许响应打出；计次点放在成功响应后；点数取“原实体”（`trigger.cards[0] || trigger.card`）。
- 未验证依赖：响应事件真实名与 `event.skill`、`event.cards` 字段（已加 precontent pending 兜底）；`precontent` 是否在 chooseToRespond 路径被调用；viewAs 虚拟牌是否继承原牌花色点数（按 dragjunshen 推断为是）。

## 05 悬契 `pts_lab_05`（参考 biaozhao / rebiaozhao / chengye / bifa）
- 触发：`trigger:{player:"phaseJieshuBegin"}` 的 `cost` 用 `chooseCardTarget`（一手牌 + 一其他角色）；content 把牌 `addToExpansion({cards,source,animate:"give",gaintag:["pts_lab_05"]})`，成功后 `player.storage.pts_lab_05 = target` 并 `markSkill`。
- 结算：`pts_lab_05_resolve`（`global: "phaseUseBegin"`）当 `event.player === storage` 时：先 `delete storage`（只结算一次）→ 若其有同花色手牌则 `chooseCard`（可取消）→ `give` 确认后 `target.gain(契)`；拒绝或不能交付 → owner `gain(契)` + `draw()`。
- 清理：`pts_lab_05_leave`（`global: "die"`）：目标先离场只需 `gain(契)` 不摸；自己先离场则 `loseToDiscardpile([契])`；`onremove(player, skill)` 把扩展区契置弃牌堆并清 storage/mark；`pts05Clear` 负责 `unmarkSkill`（typeof 防护）。
- 参考要点：`mark:true` + `intro:{content:"expansion",markcount:"expansion"}`；`filter` 同时要求无 expansion 且 storage 为空。
- 最易错：每份契只结算一次（先删关系再询问）；拒绝/不能交付是“收回+摸一张”，目标先离场是“只收回不摸”。
- 未验证依赖：对象式 `addToExpansion` 与 gaintag 的 `getExpansions("pts_lab_05")` 取法；`player.unmarkSkill` 是否存在；`die` 事件名及死亡流程是否已先清空扩展区。

## 06 烽赦 `pts_lab_06`（参考 dcsbzhanyan / jsrgzhuhuan / umi_chaofan / yuzuru_quji）
- 触发：`limited: true`，`enable: "phaseUse"`，`multitarget: true`、`selectTarget: [1,2]`、`filterTarget` 非自己；`filter` 要求已受伤且手牌里有可弃置的牌、且存在其他角色。
- 效果：content 先 `player.discard(discardable)` 弃所有可弃手牌记 X → X≥1 才 `storage.pts_lab_06_used = true` + `player.awakenSkill("pts_lab_06")` → 按 `event.targets` 顺序逐个仍在场目标：满体力直接 draw，否则 `chooseControl(["draw","recover"])`，用 hp 前后比较判定“实际回复过体力” → 若有人实际回复且 X≥3 则自己 `recover()`，否则自己 `draw()`。
- 状态/清理：`pts_lab_06_used` 整场保留不删（整场限一次）；引擎 `awakenSkill` 的限定标记同时生效。
- 最易错：顺序是“选 1~2 名目标 → 弃所有可弃手牌 → 逐目标选择”；X≥1 才消耗；“否则摸一张”指任何不满足上述条件的情况都要摸一张。
- 未验证依赖：`awakenSkill` 后 limited 技能是否自动不可再选（自备 storage flag 兜底）；`multitarget` 目标顺序；`chooseControl` 对象式参数（controls/choiceList/ai）及返回值 `control`。

## 07 霜简 `pts_lab_07`（参考 mibei / ao_shixin / qinxue / shunshi）
- 触发：主技能 `group` 挂三个子技能。`pts_lab_07_record`：`player:["respond","respondAfter","respondEnd"]`、forced；觉醒前 + 回合外 + 基本牌 + 有效花色 + 未记录 → 写入 `player.storage.pts_lab_07_suits`（去重）。`pts_lab_07_awaken`：`phaseZhunbeiBegin`、forced，`maxHp>1` 且去重花色 ≥3 → 置 `pts_lab_07_awakened = true`、删 suits、`loseMaxHp()`、`draw(2)`。
- 觉醒后：`pts_lab_07_blackdraw`（同 respond 事件）若已觉醒 + 回合外 + 黑色基本牌 + `!hasSkill("pts_lab_07_drawn")` → `addTempSkill("pts_lab_07_drawn")` 后 draw；该标记每回合一次。
- 状态/清理：`pts_lab_07_suits`、`pts_lab_07_awakened` 持久；`pts_lab_07_drawn` 每实际回合临时标记，`reset` 在 `phaseEnd` removeSkill 兜底；`onremove` 删 storage。
- 最易错：自备觉醒 flag（不调用会改变技能状态的 `awakenSkill`）；“使用”不算“打出”（只听 respond 事件）；无花色不记。
- 未验证依赖：响应事件名与 `event.card`；`get.type(card,null,player)` 对虚拟基本牌；在 `phaseZhunbeiBegin` 里嵌套 `loseMaxHp/draw`；`phaseZhunbeiBegin` 的确切时机。

## 08 返照 `pts_lab_08`（参考 tianze / twzongquan / reshuishi / nsfuzhou）
- 触发：`trigger:{global:"judgeEnd"}`；filter 要求无 used 标记、`pts08JudgeCard(event)`（`result.card || judgeResult.card || card`）为黑、`pts08Available(card)`（弃牌堆/处理区，或未被任何人持有）、且有可弃的红色手牌。
- 效果：`cost` `chooseCard` 红色手牌 → content 核验后 `player.discard([pay])` → **再次** `pts08Available(judgeCard)` → 还在才 `player.gain(judgeCard,"gain2")` → 确认 `player.getCards("h").includes(judgeCard)` 才 `addTempSkill("pts_lab_08_used")` → 判定者非自己、其仍在场且 `get.suit(judgeCard)==="spade"` 时 `judgePlayer.draw()`。
- 状态/清理：`pts_lab_08_used` 每实际回合一次（`pts_lab_08_reset` 在 `phaseEnd` removeSkill 兜底）。支付后被移走则直接 return：不退代价、不追取、不赠摸、不计次。
- 最易错：计次点是“成功获得判定牌”而不是支付；支付后必须重新核验实体所在区域；绝不改判定结果。
- 未验证依赖：`judgeEnd` 时 `result.card` 字段；判定牌所在区（d/o）与 `get.position(card,true)` 的区域码；`get.owner` 对处理区实体的返回值；`ui.ordering` 是否存在。

## 09 连檄 `pts_lab_09`（参考 chuhai / rechuhai / jdsbduanliang / dcanxu）
- 触发：`enable:"phaseUse"`、`usable:1`；`filter`/`filterTarget` 用 `player.canCompare(target, true)`；content 先取 `event.target || event.targets[0]`，若此时 `!canCompare` 则把 `player.getStat("skill").pts_lab_09` 回退 1（“拼点实际开始后即计次”），否则 `player.chooseToCompare(target).forResult()`。
- 效果：`card1/card2` 取 `result.card1 || next.card1` 等原实体；**赢**：`chooseButton`（可取消=放弃，放弃则无人摸）从 `pts09Available` 的牌中选一 → `gain` 成功 → 另一张红且仍可用 → `target.draw()`；**输**：`card1` 仍可用则 `target.gain(card1)`，自己 `draw()`；**平**（`!bool && num1===num2`）：双方各自 `gain` 自己仍可用的牌，不额外摸牌。
- 状态/清理：计次靠引擎 `usable:1`（每出牌阶段）；无 storage；`pts09Available` 用 `ui.discardPile/ui.ordering` + `get.position` + `get.owner` 判“仍在处理区或弃牌堆”。
- 最易错：平局要按最终点数相等判断；放弃取牌时不能令对方摸；按实体牌查区域而不是按牌名/点数。
- 未验证依赖：`chooseToCompare().forResult()` 是否含 `card1/card2/num1/num2`（已用 `next` 兜底）；拼点后原牌真实所在区（d/o 或悬空）；`getStat("skill")` 名称与 `usable` 共用机制。

## 10 藏晷 `pts_lab_10`（参考 oldianjun / oljiaoyu / dcyingyou / misuzu_hengzhou）
- 触发：`group` 挂子技能。`count`：`player:"damageEnd"`、forced，`event.num>0` 且 `_status.currentPhase!==player` 且 `!storage.pts_lab_10_inExtra` → `pts_lab_10_count++`（按伤害事件计，单次多点只加 1）。`check`：`global:"phaseEnd"`、forced，先读 count 并**立即清零** → 不是自己回合、count≥2、仍在场 → `chooseBool` → 同意则 `trigger.phaseList.splice(trigger.num,0,"phaseUse|pts_lab_10")` 并置 pending。
- 额外阶段：`start`（`player:"phaseUseBegin"`，`event._extraPhaseReason==="pts_lab_10"` 或 pending）→ 清 pending、`inExtra=true`、`played=false`、`player.draw()`；`usedcard`（`player:"useCard"`，inExtra 时）→ played=true；`end`（`player:"phaseUseEnd"`，inExtra）→ inExtra=false、played 复位，`!played` 则 `loseHp()`。
- 清理：count 在每个实际回合的 phaseEnd 开头无条件清零（放弃/结算都清）；`cleanup` 在下一 `phaseZhunbeiBegin` 清 pending 兜底；`onremove` 删 count/inExtra/played/pending。
- 最易错：只插入 `phaseUse` 一段（不摸起始牌、不跑准备/弃牌）；额外阶段内不计伤害、不能递归；单次多点只算一次。
- 未验证依赖：`phaseEnd` 事件的 `phaseList/num` 与 `"phaseUse|技能名"` 字面格式；`_extraPhaseReason` 是否就在 phaseUseBegin 的事件上；插入后是否再次触发 phaseEnd；`player:"useCard"` 能否覆盖额外阶段的所有用牌。

## 交付自查（人工）
- 10 个文件 = 10 个 ID；每个文件顶层仅一条 `skill = {...};`，无 import/require/顶部变量/额外注册；子技能名均以 `pts_lab_XX_` 开头，临时标记未列入 `group`，激活型子技能列入了 `group`。
- 无文件/网络/宿主访问；没有改 `lib`/`game` 全局；未硬编码座位（不用 game.me，全部用 `player` 参数）；不修改 HP/手牌数/牌堆数组来伪造结果（改伤用 `trigger.num` 是引擎给的原生时机）。
- 取消路径：01/05/06/08/09/10 的取消都不留下计次/状态；03/04/07 只在成功后才计次；02 拒绝替换不动 `trigger.num`。
- 仍需引擎实跑核实（不能当真）：上述每题的“未验证依赖”，以及全局的 `respond*` 事件真实名、`phaseEnd` 时机、`get.position` 区域码。
