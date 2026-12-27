import { BAL } from "./balance.js";

const rules = BAL.enemy;

export function rankOf(value) {
	return Number.isInteger(value) && value > 0 && value <= rules.ranks.length ? value : 1;
}

export function playerOpening(count) {
	const guards = Math.max(0, Math.min(count - 1, BAL.support.maxGuards));
	return { hand: BAL.openingHand + guards * BAL.support.hand, armor: guards * BAL.support.armor,
		drawTurns: BAL.support.drawTurns[guards] };
}

// 地图生成与敌将抽取分开。读档后仍沿用同一对增援层。
export function enemyCount(type, floor, seed, rank) {
	if (type === "boss") return 3;
	if (type !== "battle" && type !== "elite") return 0;
	let x = seed >>> 0;
	let n = 1;
	for (const [i, window] of rules.reinforcements.entries()) {
		const [lo, hi] = i === 0 && type === "battle" && rankOf(rank) === 1 ? rules.firstNormalN1 : window;
		x = (Math.imul(1664525, x) + 1013904223) >>> 0;
		if (floor >= lo + x % (hi - lo + 1)) n++;
	}
	return type === "elite" ? Math.max(n, floor >= rules.eliteThird ? 3 : 2) : n;
}

// 首位为主将。强规则先给主将，避免每多一个敌人就重复叠加一次。
export function enemyStats(rank, type, leader) {
	const active = new Set(rules.ranks.slice(0, rankOf(rank)).map(r => r.effect));
	const special = type !== "battle";
	const hp = leader
		? rules.leaderHp[type] + Number(active.has(special ? "specialHp" : "normalHp"))
		: rules.guardHp + Number(active.has("guardHp"));
	const hand = leader ? Number(active.has("leaderHand")) : rules.guardHand + Number(active.has("guardHand"));
	return {
		hp,
		hand: BAL.openingHand + hand,
		extraSha: leader && active.has(special ? "specialSha" : "normalSha"),
		wushuang: (active.has("leaderAndBossWushuang") && (leader || type === "boss")) ||
			(special && leader && active.has("specialWushuang")),
	};
}

export function enemySummary(rank, type, leader) {
	const s = enemyStats(rank, type, leader);
	const hp = s.hp === 0 ? "原体力" : "体力 " + (s.hp > 0 ? "+" : "") + s.hp;
	return [hp, "起手 " + s.hand + " 张", s.extraSha && "杀上限 +1", s.wushuang && "无双"].filter(Boolean).join(" · ");
}
