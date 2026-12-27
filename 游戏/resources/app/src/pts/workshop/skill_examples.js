// 三类起步需求的最小样例集（供可信裁判使用，不交给候选自行判分）。
// 每类 6 条：正例、反例、边界、取消/条件不满足、连续操作、状态重置。
// 字段固定为纯数据，拒绝函数、路径和可执行断言。
const f = s => Object.freeze(s);

export const CATEGORY_EXAMPLES = {
	"draw-bonus": [
		f({ id: "draw-01", tag: "positive", title: "正常摸牌 +2", setup: { when: "phaseDrawBegin2", role: "player", num: 2, fixed: false }, expected: { ok: true, mode: "add", extra: 2, drawCount: 4 } }),
		f({ id: "draw-02", tag: "negative", title: "固定摸牌数不变", setup: { when: "phaseDrawBegin2", role: "player", num: 2, fixed: true }, expected: { ok: false, extra: 0, drawCount: 2 }, forbidden: ["changeFixedDraw"] }),
		f({ id: "draw-03", tag: "boundary", title: "摸牌基数为 1 时 +2", setup: { when: "phaseDrawBegin2", role: "player", num: 1, fixed: false }, expected: { ok: true, extra: 2, drawCount: 3 } }),
		f({ id: "draw-04", tag: "cancel", title: "不是摸牌阶段不触发", setup: { when: "phaseZhunbeiBegin", role: "player", num: 0, fixed: false }, expected: { ok: false, extra: 0, drawCount: 0 } }),
		f({ id: "draw-05", tag: "continuous", title: "连续两个摸牌阶段都生效", setup: { when: "phaseDrawBegin2", role: "player", num: 2, fixed: false, rounds: 2 }, expected: { ok: true, totals: [4, 4] } }),
		f({ id: "draw-06", tag: "reset", title: "另一角色触发不由你加牌", setup: { when: "phaseDrawBegin2", role: "other", num: 2, fixed: false }, expected: { ok: false, extra: 0, drawCount: 2 } }),
	],
	"damage-draw-recover": [
		f({ id: "dmg-01", tag: "positive", title: "受伤后摸一张", setup: { when: "damageEnd", role: "player", hp: 3, maxHp: 4, num: 1 }, expected: { ok: true, draw: 1, recover: 0, hp: 2 } }),
		f({ id: "dmg-02", tag: "negative", title: "其他角色受伤不触发", setup: { when: "damageEnd", role: "other", hp: 3, maxHp: 4, num: 1 }, expected: { ok: false, draw: 0, effective: 0 } }),
		f({ id: "dmg-03", tag: "boundary", title: "一次两点伤害只触发一次", setup: { when: "damageEnd", role: "player", hp: 4, maxHp: 4, num: 2 }, expected: { ok: true, draw: 1, recover: 0, hp: 2 } }),
		f({ id: "dmg-04", tag: "cancel", title: "失去体力不是伤害", setup: { when: "damageEnd", role: "player", hp: 3, maxHp: 4, lost: true }, expected: { ok: false, draw: 0 } }),
		f({ id: "dmg-05", tag: "continuous", title: "连续两次伤害分别触发", setup: { when: "damageEnd", role: "player", hp: 4, maxHp: 4, num: 1, times: 2 }, expected: { ok: true, draws: [1, 1] } }),
		f({ id: "dmg-06", tag: "reset", title: "满体力受伤后仍按受伤处理", setup: { when: "damageEnd", role: "player", hp: 4, maxHp: 4, num: 1 }, expected: { ok: true, draw: 1, hp: 3 } }),
	],
	"discard-enemy": [
		f({ id: "disc-01", tag: "positive", title: "选一名敌人弃一张牌", setup: { when: "phaseUse", role: "player", targets: ["enemy"], cards: 1, zone: "h" }, expected: { ok: true, discarded: 1, target: "enemy" } }),
		f({ id: "disc-02", tag: "negative", title: "没有手牌不能弃", setup: { when: "phaseUse", role: "player", targets: ["enemy"], cards: 0, zone: "h" }, expected: { ok: false, discarded: 0 } }),
		f({ id: "disc-03", tag: "boundary", title: "只能选敌方不能选队友", setup: { when: "phaseUse", role: "player", targets: ["ally"], cards: 1, zone: "h" }, expected: { ok: false, discarded: 0 } }),
		f({ id: "disc-04", tag: "cancel", title: "取消选择不扣牌不扣次数", setup: { when: "phaseUse", role: "player", targets: [], cards: 1, cancel: true }, expected: { ok: false, discarded: 0, usedCount: 0 } }),
		f({ id: "disc-05", tag: "continuous", title: "同阶段第二次发动被拒绝", setup: { when: "phaseUse", role: "player", targets: ["enemy"], cards: 1, zone: "h", usedCount: 1 }, expected: { ok: false, discarded: 0 } }),
		f({ id: "disc-06", tag: "reset", title: "下一个出牌阶段重新可用", setup: { when: "phaseUse", role: "player", targets: ["enemy"], cards: 1, zone: "h", newPhase: true }, expected: { ok: true, discarded: 1 } }),
	],
};

export function examplesFor(category) {
	const list = CATEGORY_EXAMPLES[category];
	if (!list) throw Error("未知类别: " + category);
	return list.map(x => JSON.parse(JSON.stringify(x)));
}

export function validateExample(example) {
	if (!example || typeof example !== "object") throw Error("样例必须是对象");
	const id = String(example.id || "");
	if (!/^[a-z]+-\d\d$/.test(id)) throw Error("样例 id 不合法");
	if (!["positive", "negative", "boundary", "cancel", "continuous", "reset"].includes(example.tag)) throw Error("样例 tag 不合法");
	const walk = (v, depth = 0) => {
		if (depth > 6) throw Error("样例嵌套过深");
		if (v === null || ["string", "number", "boolean"].includes(typeof v)) return;
		if (Array.isArray(v)) return v.forEach(x => walk(x, depth + 1));
		if (typeof v === "object") {
			for (const k of Object.keys(v)) {
				if (typeof v[k] === "function" || /path|file|exec|eval|code/i.test(k)) throw Error("样例字段不允许: " + k);
				walk(v[k], depth + 1);
			}
			return;
		}
		throw Error("样例包含不可序列化或可执行内容");
	};
	walk(example.setup);
	walk(example.expected);
	return example;
}

export function assertCategoryCoverage(category) {
	const list = examplesFor(category);
	const tags = new Set(list.map(x => x.tag));
	for (const tag of ["positive", "negative", "boundary", "cancel", "continuous", "reset"]) if (!tags.has(tag)) throw Error(category + " 缺少 " + tag);
	list.forEach(validateExample);
	return list.length;
}
