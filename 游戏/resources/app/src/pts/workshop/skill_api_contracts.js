// 独立于四个近邻参考的接口契约（1.11.6 本项目引擎）。
// 只列经本项目源码/实测可确认的高频接口；不确定的字段不写成结论。
const entries = [
	{
		id: "get.color / get.suit",
		match: /颜色|花色|红色|黑色|红桃|方块|梅花|黑桃/,
		title: "颜色与花色是两回事",
		text: "get.color(card, player?) 返回 red/black/none（无花色不是黑色）；get.suit(card, player?) 返回 spade/heart/club/diamond/none。要判“红桃”用 get.suit(card)==='heart'，不能拿 get.color==='red'；黑色用 get.color(card)==='black'。实体牌在 h（手牌）或 e（装备区），虚拟牌先看清 subcard。",
		source: "noname/get/index.js · color / suit",
	},
	{
		id: "damage events",
		match: /受伤|伤害|damage|来源|造成/,
		title: "伤害的三个方向",
		text: "player.damageEnd 是“你受到伤害后”（filter 的 event.player 是受伤者），source.damageSource 是“你造成伤害后”（event.source 是来源），global.damageEnd 是“任意角色受到伤害后”。‘其他角色对你造成伤害后’受伤者是自己，是 player.damageEnd，不能只看‘造成’两字判 source。player.loseHp() 是失去体力，不会产生 damage 事件。damageBegin1..4 在伤害事件 content 里依次触发，damageBegin4 可改 trigger.num。",
		source: "noname/library/element/content.js · damage",
	},
	{
		id: "turn / phase / history",
		match: /回合|阶段|历史|复位|额外|currentPhase|getHistory/,
		title: "回合、阶段与历史",
		text: "player.getHistory(key, filter) 取本回合该角色的历史；game.getAllGlobalHistory(key, filter, last) 取全局历史并可截到第 last 条。player.getStat('skill') 是当前阶段技能次数（phaseUse 开头重置 enable phaseUse 的计数）；每回合状态可用 player.addTempSkill(skill)（默认到本回合 phaseAfter 自动移除）或自行在回合开始/结束复位。_status.currentPhase 是当前回合角色。player.insertPhase(skill) 给该 player 新插一个 phase 事件（如 phaseList=['phaseUse|原因']）；在别人的 phaseEnd 改 trigger.phaseList 只会给当前回合角色，不是技能拥有者。",
		source: "noname/library/element/player.js · getHistory/insertPhase；content.js · phase",
	},
	{
		id: "choose / use / respond",
		match: /选择|使用|打出|响应|取消|无视|可.{0,2}弃/,
		title: "使用与打出、取消与结果",
		text: "player.chooseToUse 是“使用”入口，player.chooseToRespond 是“打出/响应”入口；viewAs 技能只在 enable:['chooseToRespond'] 时不能主动使用。选择事件 await player.chooseToDiscard(...).forResult() 返回 {bool,cards,targets,...}，取消通常 bool=false（'可以'允许取消， forced:true 不允许）。player.useCard(card, target) 会真正使用牌；player.respond(cards, card) 会真正打出。",
		source: "noname/library/element/player.js · chooseToUse / chooseToRespond / chooseToDiscard",
	},
	{
		id: "discard / lose / give",
		match: /弃置|弃牌|失去|交给|交给|获得|移出/,
		title: "弃置、失去、获得要分清",
		text: "player.discard(cards) 产生弃牌事件（用于“弃置”）；player.lose(cards, position) 只移动牌（可到 ui.ordering 等），不等于弃置；player.gain(cards) 是获得，另一个角色“交给”可用 player.give(cards, target) 或 lose+gain。检查可弃牌用 lib.filter.cardDiscardable(card, player, skill)；区域 h 手牌 / e 装备 / he 两者。不要直接把牌从 DOM 拿走冒充弃置。",
		source: "noname/library/element/player.js · discard / lose / gain；library/index.js · cardDiscardable",
	},
	{
		id: "event fields",
		match: /trigger|事件|event\.|实体|牌名|selected|selectedCard/,
		title: "事件与实体字段",
		text: "trigger 的 filter(event, player) 中 event 就是实际事件对象（如 damage 的 num/source/player，phaseDraw 的 num/numFixed，useCard 的 card/cards/skill）。event.cards 是实体牌数组；虚拟牌用 event.card（可由多张实体组成）。改 damage 数值用 trigger.num；增摸牌数用 event/trigger 的 num 且先看 numFixed。",
		source: "noname/library/element/gameEvent.js · trigger；content.js · damage / useCard",
	},
	{
		id: "addTempSkill / mark",
		match: /标记|临时技能|觉醒|重置|复位|清除/,
		title: "临时技能与清理",
		text: "player.addTempSkill(skill, expire) 到 expire 事件自动移除；不传 expire 默认是当前实际回合结束（phaseAfter），不是下一回合。字符串或 {global:...} 可指定触发时机（如 'phaseUseEnd'）。加标记用 player.addMark(skill,num) / countMark / removeMark；技能移除时的清理写 skill 的 onremove(player, skill)，临时状态请一并删除。",
		source: "noname/library/element/player.js · addTempSkill / addMark",
	},
];

export function apiContracts(query, limit = 3) {
	const q = String(query || "");
	if (!q.trim()) return [];
	const picked = entries.filter(e => e.match.test(q));
	if (!picked.length) return [];
	return picked.slice(0, limit).map(({ id, title, text, source }) => ({ id, title, text, source }));
}
export const API_CONTRACT_IDS = entries.map(e => e.id);
