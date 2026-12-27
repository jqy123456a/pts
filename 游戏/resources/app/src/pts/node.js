/* 节点调度:行走校验 + 按类型分发。
 * M2:battle/elite/boss 存档后 reload 开真实对局;rest/chest/event 原地数值结算。 */
import { game, lib } from "noname";
import { toast, renderMap } from "./map/ui.js";
import { BAL } from "./balance.js";
import { restAtCamp } from "./supply.js";
import { skillCandidates } from "./reward.js";
import { enterShop, lateShopDue } from "./shop.js";
import { showEventScreen, showEventChoices } from "./event_screen.js";
import { eventById, drawEvent, eventOptions, applyEventOption } from "./events.js";

const rndInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function showPendingEvent(state) {
	const ev = eventById(state.eventPending);
	if (!ev) {
		state.eventPending = null;
		game.ptsSaveRun();
		game.ptsOfferShop();
		return;
	}
	showEventChoices(state, ev, eventOptions(state, ev, lib), key => {
		if (state.eventPending !== ev.id) return;
		const msg = applyEventOption(state, ev, key, Math.random, lib);
		state.eventPending = null;
		game.ptsSaveRun();
		renderMap(state, state.edges);
		if (state.deckEdit) return game.ptsShowEdit();
		toast(msg.replace(/「([^」]+)」/g, (raw, id) => lib.translate[id] ? "「" + lib.translate[id] + "」" : raw));
		game.ptsOfferShop();
	});
}

export function enterNode(state, l, c, node, edges) {
	if (state.deckEdit || state.pending || state.eventPending || state.rewardPending || state.shopInv || state.chestOffer || lateShopDue(state)) return false;
	console.log("[pts] enterNode", l, c, node.type);
	if (!canWalk(state, l, c, edges)) {
		toast("⚠ 无法到达该节点");
		return false;
	}
	const enemies = ["battle", "elite", "boss"].includes(node.type)
		? game.ptsPickEnemies(node.type, l, state.hero, state.seed, state.difficulty) : null;
	if (enemies && !enemies.length) {
		toast("没有可用敌将，请检查武将包设置");
		return false;
	}
	state.cur = { l: l, c: c };
	state.path.push({ l: l, c: c });
	const type = node.type;
	let screenTitle = null;
	let screenMsg = null;
	if (type === "rest") {
		const { heal, gold, opening } = restAtCamp(state, l);
		screenTitle = "🔥 篝火";
		screenMsg = heal ? "回复 " + heal + " 点体力，当前 " + state.hp + "/" + state.hpMax
			: opening ? "体力已满，首领战初始手牌 +" + opening
			: gold ? "体力已满，整理物资获得 " + gold + " 金币" : "体力已满";
	} else if (type === "chest") {
		screenTitle = "🎁 宝箱";
		screenMsg = chestResolve(state);
		if (l === 8) state.chestOffer = screenMsg;
	} else if (type === "shop") {
		enterShop(state, lib);
	} else if (type === "event") {
		state.eventPending = drawEvent(state).id;
	} else {
		state.pending = { l: l, c: c, type: type, enemies };
		game.ptsSetDirect();
		if (!game.ptsSaveRun()) {
			state.pending = null;
			state.path.pop();
			state.cur = state.path.at(-1) || null;
			return false;
		}
		game.ptsFlowSave();
		renderMap(state, edges);
		const mapRoot = document.querySelector(".pts-root");
		if (mapRoot) {
			mapRoot.style.pointerEvents = "none";
		}
		toast(type === "boss" ? "⛧ 进入 BOSS 战!" : type === "elite" ? "💀 进入精英战!" : "⚔ 进入战斗!");
		setTimeout(function () {
			game.reload();
		}, 700);
		return true;
	}
	game.ptsSaveRun();
	renderMap(state, edges);
	if (state.eventPending) {
		showPendingEvent(state);
	} else if (state.shopInv || state.chestOffer) {
		game.ptsShowShop();
	} else if (screenTitle) {
		/* 纸色弹层:图标 + 标题 + 正文,替代原先「一行文字 + 继续按钮」 */
		showEventScreen({ type: type, title: screenTitle, lines: screenMsg, onClose: game.ptsOfferShop });
	}
	return true;
}

function canWalk(state, l, c, edges) {
	if (l > BAL.map.layers - 1) {
		return false;
	}
	if (!state.cur) {
		return l === 0;
	}
	const prev = state.cur;
	if (prev.l + 1 !== l) {
		return false;
	}
	return edges.includes(prev.l + "," + prev.c + "," + c);
}

// 宝箱金币立即入账，转化技留给玩家手动选择。
function chestResolve(state) {
	const g = rndInt(BAL.gold.chest[0], BAL.gold.chest[1]);
	state.gold += g;
	let msg = "🎁 宝箱:金币 +" + g;
	const comp = () => {
		const g2 = rndInt(BAL.gold.battle[0], BAL.gold.battle[1]);
		state.gold += g2;
		return ";补偿金币 +" + g2;
	};
	if (Math.random() < BAL.chest.deckProb) {
		state.chestEdit = true;
		msg += ";可学习一项转化技，进店或离开将放弃。";
	} else {
		const pool = skillCandidates(state.skills, state.heroSkills, "common", lib);
		if (pool.length) {
			const id = pool[Math.floor(Math.random() * pool.length)];
			state.skills.push(id);
			msg += ";获得技能「" + (lib.translate[id] || id) + "」";
		} else {
			msg += comp();
		}
	}
	return msg;
}
