import { BAL } from "./balance.js";

export const beforeBoss = l => l === BAL.map.layers - 2;

// 地图与模拟共用结算。补给只记录资格，不把临时牌写入永久加成。
export function restAtCamp(state, l) {
	const heal = Math.min(BAL.rest.heal, state.hpMax - state.hp);
	if (heal > 0) {
		state.hp += heal;
		return { heal };
	}
	if (beforeBoss(l)) {
		state.bossCamp = true;
		return { opening: BAL.rest.bossOpening };
	}
	if (l > 0 && l < BAL.map.layers - 2) {
		state.gold += BAL.rest.fullGold;
		return { gold: BAL.rest.fullGold };
	}
	return {};
}

export function campOpening(state, battle) {
	return battle.type === "boss" && state.bossCamp === true ? BAL.rest.bossOpening : 0;
}

// 只在精英胜利时调用，先回体力再根据新体力抽取奖励。
export function healAfterElite(state, type, l) {
	if (type !== "elite" || !beforeBoss(l)) return 0;
	const heal = Math.min(BAL.lastEliteHeal, state.hpMax - state.hp);
	state.hp += heal;
	return heal;
}
