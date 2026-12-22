/* 事件节点内容(FR-18):纯逻辑,零引擎依赖。
 * node.js 只负责把选项渲染成卡片、把玩家选择回传进来。
 *
 * 每个事件:{ id, title, lines, options:[{ key, label, desc, bar, color, icon, ok, run }] }
 *   ok(state)      → 该选项当前是否可选(可选才可点)
 *   run(state, r)  → 就地修改 state,返回一句结果文案
 * 设计原则:所有收益/代价都落在已有状态字段(体力/金币/卡组/技能),
 *   不引入新字段,避免和存档迁移、结算逻辑打架。扣体力后必须至少保留 1 点。
 */

import { grantSkill, skillCandidates } from "./reward.js";
import { startEdit } from "./editing.js";

function learn(s) {
	startEdit(s);
	return "学习转化技";
}

const EVENTS = [
	{
		id: "recruit",
		title: "募 兵",
		lines: "营帐外有人击鼓募兵。出钱可以学习转化技,不出钱也可以就地休整。",
		options: [
			{
				key: "pay",
				label: "出资募兵",
				desc: "花 40 金币,从三组随机方案中学习一项转化技",
				bar: "花 钱",
				color: "#8A6A2A",
				icon: "cards",
				ok: function (s) {
					return s.gold >= 40;
				},
				run: function (s, r) {
					s.gold -= 40;
					return "花 40 金币 → " + learn(s);
				},
			},
			{
				key: "rest",
				label: "就地休整",
				ok: s => s.hp < s.hpMax,
				desc: "回复 3 点体力",
				bar: "休 整",
				color: "#4B7B5E",
				icon: "rest",
				run: function (s) {
					const before = s.hp;
					s.hp = Math.min(s.hpMax, s.hp + 3);
					return "回复 " + (s.hp - before) + " 点体力,当前 " + s.hp + "/" + s.hpMax;
				},
			},
		],
	},
	{
		id: "bandit",
		title: "劫 道",
		lines: "山道被一伙人拦住去路,说是要收「过路钱」。",
		options: [
			{
				key: "pay",
				label: "招安",
				desc: "花 60 金币，从三组随机方案中学习一项转化技",
				bar: "转 化",
				color: "#6FBF7A",
				icon: "cards",
				ok: s => s.gold >= 60 && !!s.deck?.length && !s.deckEdit,
				run(s) {
					if (!startEdit(s)) return "当前无法学习转化技";
					s.gold -= 60;
					return "招安成功，学习转化技";
				},
			},
			{
				key: "fight",
				label: "反击",
				ok: s => s.hp > 2,
				desc: "扣 2 点体力,抢得 90 金币",
				bar: "交 战",
				color: "#A8382F",
				icon: "battle",
				run: function (s) {
					s.hp -= 2;
					s.gold += 90;
					return "恶斗一场,扣 2 点体力,得 90 金币";
				},
			},
		],
	},
	{
		id: "arsenal",
		title: "兵 器 库",
		lines: "一处废弃的兵器库,架上零落。可研习兵法，也可变卖旧兵器。",
		options: [
			{
				key: "upgrade", label: "研 习", desc: "从三组随机方案中学习一项转化技",
				bar: "转 化", color: "#D9924A", icon: "chest", run: learn,
			},
			{
				key: "take", label: "变 卖", desc: "获得 50 金币",
				bar: "金 币", color: "#6FBF7A", icon: "gold",
				run(s) { s.gold += 50; return "获得 50 金币"; },
			},
		],
	},
	{
		id: "doctor",
		title: "游 医",
		lines: "一位游方郎中在路边问诊,开价不低,但手段确实高明。",
		options: [
			{
				key: "heal",
				label: "求 医",
				desc: "花 45 金币,体力回满",
				bar: "回 血",
				color: "#4B7B5E",
				icon: "rest",
				ok: function (s) {
					return s.hp < s.hpMax && s.gold >= 45;
				},
				run: function (s) {
					s.gold -= 45;
					const before = s.hp;
					s.hp = s.hpMax;
					return "花 45 金币,回复 " + (s.hp - before) + " 点体力,已回满";
				},
			},
			{
				key: "self",
				label: "自 熬",
				desc: "扣 2 点体力,随机获得一个技能",
				bar: "偏 方",
				color: "#8FC4E8",
				icon: "skill",
				ok: function (s, catalog) {
					return s.hp > 2 && skillCandidates(s.skills, s.heroSkills, "common", catalog).length > 0;
				},
				run: function (s, r, catalog) {
					s.hp -= 2;
					const cs = skillCandidates(s.skills, s.heroSkills, "common", catalog);
					const id = cs[Math.floor(r() * cs.length)];
					const res = grantSkill(s, id, catalog);
					if (!res.ok) {
						return "药性不合," + res.msg;
					}
					return "硬喝下去,扣 2 点体力,习得「" + id + "」";
				},
			},
		],
	},
	{
		id: "gamble",
		title: "赌 坊",
		lines: "帐中喧闹,骰子声不断。押一注,输赢全看手气。",
		options: [
			{
				key: "bet",
				label: "押 一 注",
				desc: "押 30 金币,六成得 90,四成血本无归",
				bar: "手 气",
				color: "#D9924A",
				icon: "gold",
				ok: function (s) {
					return s.gold >= 30;
				},
				run: function (s, r) {
					s.gold -= 30;
					if (r() < 0.6) {
						s.gold += 90;
						return "押中!净得 60 金币";
					}
					return "输了,30 金币打了水漂";
				},
			},
			{
				key: "leave",
				label: "走 开",
				desc: "什么都没发生",
				bar: "离 开",
				color: "#9C8F7B",
				icon: "event",
				run: function () {
					return "你没伸手,从喧闹里退了出来";
				},
			},
		],
	},
	{
		id: "refugee",
		title: "流 民",
		lines: "一群流民在道旁支锅。施粥后能学一项转化技,征粮则要硬起心肠。",
		options: [
			{
				key: "give",
				label: "施 粥",
				desc: "花 30 金币,从三组随机方案中学习一项转化技",
				bar: "施 舍",
				color: "#6FBF7A",
				icon: "cards",
				ok: function (s) {
					return s.gold >= 30;
				},
				run: function (s, r) {
					s.gold -= 30;
					return "花 30 金币 → " + learn(s);
				},
			},
			{
				key: "take",
				label: "征 粮",
				ok: s => s.hp > 2,
				desc: "扣 2 点体力,得 80 金币",
				bar: "征 粮",
				color: "#A8382F",
				icon: "battle",
				run: function (s) {
					s.hp -= 2;
					s.gold += 80;
					return "抢走粮食,扣 2 点体力,得 80 金币";
				},
			},
		],
	},
	{
		id: "relic",
		title: "古 战 场",
		lines: "荒草里有半截断枪和一地枯骨。据说埋着前人留下的东西。",
		options: [
			{
				key: "dig",
				label: "掘 地",
				desc: "扣 2 点体力,随机获得一个技能",
				bar: "挖 掘",
				color: "#8FC4E8",
				icon: "skill",
				ok: function (s, catalog) {
					return s.hp > 2 && skillCandidates(s.skills, s.heroSkills, "common", catalog).length > 0;
				},
				run: function (s, r, catalog) {
					s.hp -= 2;
					const cs = skillCandidates(s.skills, s.heroSkills, "common", catalog);
					const id = cs[Math.floor(r() * cs.length)];
					const res = grantSkill(s, id, catalog);
					if (!res.ok) {
						return "只挖出些破铜烂铁," + res.msg;
					}
					return "扣 2 点体力,从残卷里习得「" + id + "」";
				},
			},
			{
				key: "pass",
				label: "绕 行",
				desc: "什么都没发生",
				bar: "离 开",
				color: "#9C8F7B",
				icon: "event",
				run: function () {
					return "你绕开了那片荒地";
				},
			},
		],
	},
	{
		id: "hermit",
		title: "隐 士",
		lines: "松下有人抚琴,说愿以一言换一物。",
		options: [
			{
				key: "teach",
				label: "求 教",
				desc: "花 55 金币,随机获得一个技能",
				bar: "求 技",
				color: "#8FC4E8",
				icon: "skill",
				ok: function (s, catalog) {
					return s.gold >= 55 && skillCandidates(s.skills, s.heroSkills, "common", catalog).length > 0;
				},
				run: function (s, r, catalog) {
					s.gold -= 55;
					const cs = skillCandidates(s.skills, s.heroSkills, "common", catalog);
					const id = cs[Math.floor(r() * cs.length)];
					const res = grantSkill(s, id, catalog);
					if (!res.ok) {
						return "他摇摇头," + res.msg;
					}
					return "花 55 金币,习得「" + id + "」";
				},
			},
			{
				key: "gift",
				label: "赠 礼",
				desc: "从三组随机方案中学习一项转化技",
				bar: "转 化",
				color: "#6FBF7A",
				icon: "cards",
				run: function (s, r) {
					return "他教你一招，" + learn(s);
				},
			},
		],
	},
];

/* 抽一个事件。layer 越大,偏向越「贵」的事件可以在这里做加权,目前均匀抽取。 */
export function pickEvent(rng) {
	const r = rng || Math.random;
	return EVENTS[Math.floor(r() * EVENTS.length)];
}

// 抽取时即记录，关闭或读档都不改变本轮事件池。
export function drawEvent(state, rng = Math.random) {
	const seen = new Set(Array.isArray(state.eventHistory) ? state.eventHistory : []);
	let pool = EVENTS.filter(ev => !seen.has(ev.id));
	if (!pool.length) {
		seen.clear();
		pool = EVENTS;
	}
	const ev = pool[Math.floor(rng() * pool.length)];
	seen.add(ev.id);
	state.eventHistory = [...seen];
	return ev;
}

export function eventById(id) {
	return EVENTS.find(ev => ev.id === id);
}

export function eventCount() {
	return EVENTS.length;
}

/* 把选项整理成 UI 可直接用的结构(带可用性判断)。 */
export function eventOptions(state, ev, catalog) {
	return ev.options.map(function (o) {
		return {
			key: o.key,
			label: o.label,
			desc: o.desc,
			bar: o.bar || "抉择",
			color: o.color || "#8A6A2A",
			icon: o.icon || "chest",
			ok: o.ok ? !!o.ok(state, catalog) : true,
		};
	});
}

/* 执行选择,返回结果文案。key 为 null 表示直接离开。 */
export function applyEventOption(state, ev, key, rng, catalog) {
	const r = rng || Math.random;
	if (!key) {
		return "你离开了这里";
	}
	const opt = ev.options.filter(function (o) {
		return o.key === key;
	})[0];
	if (!opt) {
		return "什么都没有发生";
	}
	if (opt.ok && !opt.ok(state, catalog)) {
		return "条件不足,什么都没发生";
	}
	try {
		return opt.run(state, r, catalog);
	} catch (e) {
		console.error("[pts] event run 出错", e);
		return "事件执行出错";
	}
}
