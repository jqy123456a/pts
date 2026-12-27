/* 对局侧:敌人选取/布场/发牌/结果回收(从 mode/pts.js 拆入)+ 真卡组注入。
 * content 被引擎 StepCompiler 字符串重编译,入口必须挂 game.ptsXxx(pts.js 头注释既有约定)。
 * 本文件被 pts.js 顶部 import,其顶层副作用(mount game.pts*)先于 pts.js 顶层执行。 */
import { lib, game, ui, get, _status } from "noname";
import { BAL } from "./balance.js";
import { campOpening, healAfterElite } from "./supply.js";
import { enemyCount, enemyStats, enemySummary, playerOpening, rankOf } from "./difficulty.js";
import { installConversions } from "./conversion.js";
import { migrateDeck } from "./editing.js";
import { deckFromTuples } from "./deck.js";
import { eventById } from "./events.js";
import { validateRun } from "./save.js";
import { initRewards, prepareReward, repairOptions, isLordSkill } from "./reward.js";
import { custom } from "./workshop/heroes.js";
import { isHidden } from "./heropack.js";
import { showSettings } from "./menus.js";
import { ensureStyle } from "./ui/kit.js";
import { openScreen, screenButton } from "./screen.js";
import { mountCombat } from "./ui/combat.js";

function rndInRange(r) {
	return r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1));
}

/* 二次确认满屏框(替代非名 dialog.textbutton,按钮格式易错) */
function confirmScreen(title, msg, onConfirm) {
	const s = openScreen(title);
	const div = document.createElement("div");
	div.textContent = msg;
	/* display:block 必须显式写:引擎里 div 默认不是块级,不给就会被排到按钮同一行 */
	div.style.cssText =
		"display:block;text-align:center;padding:20px 0;font-size:16px;line-height:1.8;color:#3F3A33;";
	s.body.appendChild(div);
	s.footer.appendChild(screenButton("确定", function () {
		s.close();
		onConfirm();
	}));
	s.footer.appendChild(screenButton("取消", function () {
		s.close();
	}));
}

/* 从引擎当前牌堆定义(lib.card.list)抓元组快照 [suit, number, name, nature?]。
 * 期望约 160 张;读不到时回退 lib.cardPile.standard + extra。 */
export function pileTuples() {
	let src = lib.card.list;
	if (!src || !src.length) {
		src = [].concat(lib.cardPile.standard || [], lib.cardPile.extra || []);
	}
	const out = src.map(function (c) {
		return [c[0], c[1], c[2], c[3] || null];
	});
	if (out.length < 150) {
		console.error("[pts] pileTuples 期望约 160 张,实际 " + out.length);
	}
	return out;
}

/* 英雄自带技能(供奖励过滤;引擎 init 会代发一次,不重复挂)。扁平化嵌套数组。 */
export function heroSkillsOf(id) {
	const info = lib.character[id] || get.character(id);
	if (!info || !Array.isArray(info[3])) {
		return [];
	}
	const out = [];
	for (const s of info[3]) {
		if (Array.isArray(s)) {
			out.push.apply(out, s);
		} else {
			out.push(s);
		}
	}
	return out;
}

/* 旧档迁移:M4 前存档补齐 deck/skills/heroSkills/rewardPending/shopInv。 */
export function migrateState(state) {
	validateRun(state, lib.character, lib.characterPack);
	state.difficulty = rankOf(state.difficulty);
	const seen = new Set(Array.isArray(state.eventHistory) ? state.eventHistory.filter(eventById) : []);
	if (eventById(state.eventPending)) seen.add(state.eventPending);
	state.eventHistory = [...seen];
	if (state.cur?.l === 12 && state.shopInv?.items?.length) state.lateShopDone = true;
	migrateDeck(state, deckFromTuples(pileTuples()));
	if (!state.heroSkills.length) {
		state.heroSkills = state.hero ? heroSkillsOf(state.hero) : [];
	}
	initRewards(state);
	repairOptions(state, lib);
	// 旧档的数组货单即使离店仍会保留，不能据此判断玩家正在购物。
	if (!Array.isArray(state.shopInv?.items)) state.shopInv = null;
	return state;
}

function clearPtsUI() {
	const el = document.querySelector(".pts-root");
	if (el) {
		el.remove();
	}
}

// 引擎的延迟 resize 会先排手牌再改变画布大小。先同步画布，容器实际变宽后再排牌。
function fitViewport() {
	ui.updated();
	const requested = (game.deviceZoom || 1) * (parseInt(lib.config.ui_zoom, 10) || 100) / 100;
	// 保留用户设定，窗口太小时保证双方武将和手牌至少有一屏空间。
	const limit = Math.min(innerWidth / 720, innerHeight / 500);
	// 引擎在 updatez 里向下取整至百分位，避免 1.15 等浮点数被二次截断。
	const percent = Math.max(1, Math.floor(Math.min(requested, limit) * 100 + 1e-6));
	game.documentZoom = percent === 100 ? 1 : (percent + 1e-8) / 100;
	ui.updatez();
	document.documentElement.style.setProperty("--pts-scale", percent / 100);
	const readout = document.querySelector(".pts-zoom-reset");
	if (readout) readout.title = requested > limit ? "已按窗口大小限制放大，点击恢复 100%" : "恢复 100%";
}
window.addEventListener("resize", fitViewport);

function zoomBy(delta) {
	const previous = parseInt(lib.config.ui_zoom, 10) || 100;
	const zoom = delta === 0 ? 100 : Math.max(50, Math.min(300, previous + delta));
	game.saveConfig("ui_zoom", zoom + "%");
	fitViewport();
	const readout = document.querySelector(".pts-zoom-reset");
	if (readout) readout.textContent = zoom + "%";
	return zoom;
}

let closeCombat;
function ptsTidyBattleUI() {
	if (!ui.system || ui.system.classList.contains("pts-toolbar")) return;
	ensureStyle();
	document.documentElement.style.setProperty("--pts-scale", game.documentZoom || 1);
	ui.system.classList.add("pts-toolbar");
	ui.config2.style.display = "none";
	ui.volumn.style.display = "none";
	ui.create.system("设置", () => showSettings(true), false, true).classList.add("pts-config");
	const zoom = (label, title, delta) => {
		const button = ui.create.system(label, () => zoomBy(delta));
		button.title = title;
		button.setAttribute("aria-label", title);
		button.classList.add(delta ? "pts-zoom-step" : "pts-zoom-reset");
	};
	zoom("−", "缩小", -10);
	zoom(lib.config.ui_zoom || "100%", "恢复 100%", 0);
	zoom("＋", "放大", 10);
	fitViewport();
	const hands = new ResizeObserver(() => {
		if (!ui.system.isConnected) hands.disconnect();
		else ui.updatehl();
	});
	for (const row of [ui.handcards1Container, ui.handcards2Container]) {
		if (row) hands.observe(row);
	}
	game.ptsRestartButtons = [
		ui.create.system("重开本场", function () {
			confirmScreen("重开本场", "重新开始本场战斗，恢复到进场前的状态？", function () {
				game.ptsFlowSave();
				game.reload();
			});
		}, true),
		ui.create.system("重开整局", function () {
			confirmScreen("重开整局", "确定放弃本局并重新选将吗？", function () {
				game.ptsClearRun();
				game.reload();
			});
		}, true),
	];
	closeCombat = mountCombat(_status.ptsState, hands);
}

game.ptsRemoveRestartButtons = function () {
	closeCombat?.();
	closeCombat = null;
	if (game.ptsRestartButtons) {
		for (let i = 0; i < game.ptsRestartButtons.length; i++) {
			if (game.ptsRestartButtons[i] && game.ptsRestartButtons[i].remove) {
				game.ptsRestartButtons[i].remove();
			}
		}
		game.ptsRestartButtons = null;
	}
};
game.ptsZoomBy = zoomBy;
game.ptsTidyBattleUI = ptsTidyBattleUI;
/* 供满屏面板反向抵消界面缩放,保持固定屏幕尺寸 */
game.ptsGetZoom = function () {
	return game.documentZoom || game.deviceZoom || 1;
};

// 引擎已负责组牌与洗牌。只提前完成延迟建堆，避免武将初始化时读到空堆。
game.ptsInstallDeck = function () {
	if (_status.waitingForCards) {
		ui.create.cards(..._status.waitingForCards);
		delete _status.waitingForCards;
	}
};

/* ---- 敌将抽取 ---- */
function buildEnemyPool(exclude) {
	const pool = [];
	for (const id in lib.character) {
		if (id === exclude || custom(id)) {
			continue;
		}
		/* 敌将也只取「三国杀里有的」,否则会冒出哥布林 / Angel Beats 角色 */
		if (isHidden(id)) {
			continue;
		}
		const info = lib.character[id];
		if (!info || info.isBoss || info.isHiddenBoss || info.isAiForbidden || info.isUnseen || info.isMinskin) {
			continue;
		}
		// 避免随机抽到为特殊模式设计的超高体力武将。
		if (!(info.maxHp >= 3 && info.maxHp <= 5 && info.hp > 0)) continue;
		if (info[0] !== "male" && info[0] !== "female") {
			continue;
		}
		pool.push(id);
	}
	return pool;
}
game.ptsPickEnemies = function (type, layer, heroId, seed, rank) {
	const pool = buildEnemyPool(heroId);
	const n = Math.min(enemyCount(type, layer + 1, seed, rank), pool.length);
	const list = [];
	while (list.length < n) {
		list.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
	}
	console.log("[pts] pick enemies", type, "layer" + (layer + 1), n, list.join(","));
	return list;
};

/* ---- 对局搭建 ---- */
game.ptsPrepareArena = function (pk) {
	clearPtsUI();
	game.prepareArena(1 + pk.enemies.length);
	game.delay(0.8);
	ptsTidyBattleUI();
};

// 武将包加载后，仅在爬塔模式替换绕过胜负判定或改写全局阵营的结算。
game.ptsInstallCampSkills = function () {
	if (lib.skill.old_fangtong) {
		lib.translate.old_fangtong_info = "锁定技。结束阶段，若你有至少36张“方”，将其中36张置入弃牌堆，然后令所有敌方角色各失去1点体力。";
		lib.skill.old_fangtong.content = async function (event, trigger, player) {
			const cards = player.getExpansions("old_jijun").slice(0, 36);
			if (cards.length !== 36) return;
			await player.loseToDiscardpile(cards);
			for (const target of player.getEnemies().sortBySeat(player)) {
				if (target.isIn() && _status.ptsState.pending) await target.loseHp();
			}
		};
	}
	if (lib.skill.sm_kuangchi) {
		lib.translate.sm_kuangchi_info = "你杀死一名同阵营角色后，可以交给其一张“赛马”替换其武将牌并令其复活，阵营不变。";
		lib.skill.sm_kuangchi.filter = (event, player) => !event.reserveOut && event.player.maxHp > 0 &&
			event.player.side === player.side && player.getStorage("sm_tuanlian").length > 0;
		// 沿用原有选马和移除访客事件。复活后不接管引擎的敌友查询及胜负函数。
		lib.skill.sm_kuangchi.content = async function (event, trigger, player) {
			const target = trigger.player, name = event.cost_data;
			if (target.side !== player.side || !target.isDead() || !name) return;
			const names = get.nameList(target);
			const from = names.length > 1
				? (await player.chooseControl(names).set("prompt", "请选择替换的武将牌").forResult()).control
				: names[0];
			if (!from) return;
			trigger.cancel();
			get.info("sm_tuanlian").removeVisitors([name], player);
			const next = game.createEvent("removePrettyDerby", false);
			next.player = player;
			next.characters = [name];
			await next.setContent("emptyEvent");
			await target.reviveEvent(2);
			const delta = get.character(name).maxHp - get.character(from).maxHp;
			const half = typeof target.singleHp === "boolean";
			const doubleDraw = half && delta % 2 !== 0 && !target.singleHp;
			target.maxHp += half ? Math.floor((delta + Number(target.singleHp)) / 2) : delta;
			if (half && delta % 2 !== 0) target.singleHp = !target.singleHp;
			target.update();
			await target.reinitCharacter(from, name);
			if (doubleDraw) await target.doubleDraw();
		};
	}
};

// 隐匿角色按原引擎保留 1/1 占位。亮将时引擎从 rawHp/rawMaxHp 还原。
function setBattleHp(player, saved, bonus = 0) {
	const hidden = player.isUnseen(2) && Number.isFinite(player.storage.rawMaxHp);
	const baseMax = hidden ? player.storage.rawMaxHp : player.maxHp;
	const baseHp = hidden ? player.storage.rawHp : player.hp;
	const max = saved ? saved.hpMax : Math.max(2, baseMax + bonus);
	const hp = saved ? saved.hp : Math.min(max, Math.max(1, baseHp + bonus));
	if (hidden) {
		player.storage.rawMaxHp = max;
		player.storage.rawHp = hp;
	} else {
		player.maxHp = max;
		player.hp = hp;
	}
	// 两个形态从同一入场血量开始，避免残血开局切换形态直接回满。
	if (player.hasSkill("dcqixin")) player.storage.dcqixin_hp = [hp, hp];
}

game.ptsAssignPlayers = function () {
	const state = _status.ptsState;
	const pk = state.pending;
	const hero = game.ptsHero = game.me;
	// 引擎按布尔值 side 判断敌友。在武将技能初始化前就分好双方。
	for (const player of game.players) {
		player.side = player === hero;
		player.identity = player.side ? "pts_ally" : "pts_enemy";
	}
	game.ptsInstallDeck();
	hero.getId();
	hero.init(state.hero);
	hero.setIdentity("pts_ally", "wei");
	hero.node.identity.firstChild.textContent = "我";
	setBattleHp(hero, state);
	const opening = playerOpening(pk.enemies.length);
	hero.ptsOpeningHand = opening.hand + state.bonuses.opening + campOpening(state, pk);
	hero.hujia += opening.armor;
	hero.ptsSupportTurns = opening.drawTurns;
	hero.update();
	if (!state.heroSkills || !state.heroSkills.length) {
		state.heroSkills = heroSkillsOf(state.hero);
	}
	state.skills.forEach(function (id) {
		if (!isLordSkill(id, lib)) hero.addSkill(id);
	});
	installConversions(hero, state.conversions || []);
	if (state.bonuses.draw) hero.addSkill("pts_extra_draw");
	if (state.bonuses.sha) hero.addSkill("pts_extra_sha");
	for (let i = 1; i < game.players.length; i++) {
		const p = game.players[i];
		p.getId();
		p.init(pk.enemies[i - 1]);
		p.setIdentity("pts_enemy", "shu");
		const stats = enemyStats(state.difficulty, pk.type, i === 1);
		p.node.identity.firstChild.textContent = i === 1 ? "将" : "副";
		p.node.identity.title = (i === 1 ? "主将" : "副将") + " · " + enemySummary(state.difficulty, pk.type, i === 1);
		setBattleHp(p, null, stats.hp);
		p.ptsOpeningHand = stats.hand;
		if (stats.extraSha) p.addSkill("pts_extra_sha");
		if (stats.wushuang && !p.hasSkill("wushuang")) p.addSkill("wushuang");
		p.update();
		if (p.ai) {
			p.ai.shown = 1;
		}
	}
	console.log("[pts] arena assigned, enemies=" + (game.players.length - 1));
};

game.ptsOpeningHand = function (player) {
	return player.ptsOpeningHand ?? BAL.openingHand;
};

// 结算只执行一次。空间不足时保留内存中的结算结果，重试只写档。
function saveResult(won) {
	game.ptsRemoveRestartButtons();
	function persist() {
		if (!game.ptsSaveRun()) return false;
		if (won) {
			try {
				game.ptsSetDirect();
				game.ptsFlowSave();
			} catch {
				// 主档已写入。没有自动跳转标记时，重启后可手动继续。
				game.ptsToast("进度已保存，返回菜单后请点击继续游戏");
			}
		}
		setTimeout(() => game.reload(), 1500);
		return true;
	}
	if (!persist()) {
		const retry = ui.create.system("重试保存结算", () => {
			if (persist()) retry.remove();
		}, true);
	}
}

// dieAfter 方法早于 die 和 dieAfter 触发器。等最外层死亡事件处理完复活再判胜负。
game.ptsQueueResult = function (event) {
	let death = event?.getParent?.("die", true, true);
	if (!death) return game.ptsCheckResult();
	for (let parent = death.getParent("die", true); parent; parent = parent.getParent("die", true)) {
		death = parent;
	}
	if (death.ptsResultQueued) return;
	death.ptsResultQueued = true;
	death.insertAfter(async function () {
		game.ptsCheckResult();
	}, {});
};

game.ptsCheckResult = function () {
	const state = _status.ptsState;
	const hero = game.ptsHero;
	if (!hero || !state?.pending) {
		return;
	}
	if (!hero.isAlive()) {
		delete state.bossCamp;
		state.hp = 0;
		state.defeated = true;
		state.lastMsg = "☠ 战败于第" + ((state.cur?.l ?? state.pending.l ?? 0) + 1) + "层 —— 爬塔失败!";
		state.pending = null;
		state.pendingEnemies = null;
		saveResult(false);
		try {
			game.over(false);
		} catch (e) {
			console.error("[pts:reward] game.over(false) 抛错", e);
		}
		return;
	}
	if (game.players.some(p => p.side !== hero.side && p.isAlive())) {
		return;
	}
	const pk = state.pending;
	delete state.bossCamp;
	const g = rndInRange(pk.type === "battle" ? BAL.gold.battle : BAL.gold.elite);
	state.gold += g;
	const hp = hero.isUnseen(2) ? hero.storage.rawHp : hero.hp;
	state.hp = Math.min(state.hpMax, Math.max(1, hp));
	if (pk.type === "battle" || pk.type === "elite") {
		state.rewardPending = { type: pk.type, baseGold: g };
		const heal = healAfterElite(state, pk.type, pk.l ?? state.cur?.l);
		if (heal) state.rewardPending.eliteHeal = heal;
		prepareReward(state, lib);
		state.lastMsg = null;
	} else {
		state.finished = true;
		state.rewardPending = null;
		state.lastMsg = "🏆 击败第15层BOSS —— 通关!总金币 " + state.gold;
	}
	state.pending = null;
	state.pendingEnemies = null;
	saveResult(true);
	try {
		game.over(true);
	} catch (e) {
		console.error("[pts:reward] game.over(true) 抛错", e);
	}
};

export { clearPtsUI };
