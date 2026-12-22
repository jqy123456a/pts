/* 对局侧:敌人选取/布场/发牌/结果回收(从 mode/pts.js 拆入)+ 真卡组注入。
 * content 被引擎 StepCompiler 字符串重编译,入口必须挂 game.ptsXxx(pts.js 头注释既有约定)。
 * 本文件被 pts.js 顶部 import,其顶层副作用(mount game.pts*)先于 pts.js 顶层执行。 */
import { lib, game, ui, get, _status } from "noname";
import { BAL } from "./balance.js";
import { enemyCount, enemyStats, enemySummary, playerOpening, rankOf } from "./difficulty.js";
import { installConversions } from "./conversion.js";
import { migrateDeck } from "./editing.js";
import { deckFromTuples } from "./deck.js";
import { eventById } from "./events.js";
import { validateRun } from "./save.js";
import { initRewards, prepareReward, repairOptions } from "./reward.js";
import { isHidden } from "./heropack.js";
import { showSettings } from "./menus.js";
import { ensureStyle } from "./ui/kit.js";
import { openScreen, screenButton } from "./screen.js";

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

function zoomBy(delta) {
	const previous = parseInt(lib.config.ui_zoom, 10) || 100;
	const zoom = delta === 0 ? 100 : Math.max(50, Math.min(300, previous + delta));
	game.saveConfig("ui_zoom", zoom + "%");
	game.documentZoom = (game.deviceZoom || 1) * zoom / 100;
	ui.updatez();
	const readout = document.querySelector(".pts-zoom-reset");
	if (readout) readout.textContent = zoom + "%";
	document.documentElement.style.setProperty("--pts-scale", game.documentZoom);
	return zoom;
}

function ptsTidyBattleUI() {
	if (!ui.system || ui.system.classList.contains("pts-toolbar")) return;
	ensureStyle();
	document.documentElement.style.setProperty("--pts-scale", game.documentZoom || 1);
	ui.system.classList.add("pts-toolbar");
	ui.config2.style.display = "none";
	ui.volumn.style.display = "none";
	ui.create.system("设置", () => showSettings(true), false, true);
	const zoom = (label, title, delta) => {
		const button = ui.create.system(label, () => zoomBy(delta));
		button.title = title;
		button.setAttribute("aria-label", title);
		button.classList.add(delta ? "pts-zoom-step" : "pts-zoom-reset");
	};
	zoom("−", "缩小", -10);
	zoom(lib.config.ui_zoom || "100%", "恢复 100%", 0);
	zoom("＋", "放大", 10);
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
}

game.ptsRemoveRestartButtons = function () {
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
		if (id === exclude) {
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
game.ptsPickEnemies = function (type, layer, heroId, seed) {
	const pool = buildEnemyPool(heroId);
	const n = Math.min(enemyCount(type, layer + 1, seed), pool.length);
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

game.ptsAssignPlayers = function () {
	const state = _status.ptsState;
	const pk = state.pending;
	game.zhu = game.me;
	// 引擎按布尔值 side 判断敌友。在武将技能初始化前就分好双方。
	for (const player of game.players) {
		player.side = player === game.me;
	}
	game.ptsInstallDeck();
	game.me.getId();
	game.me.init(state.hero);
	game.me.identity = "zhu";
	game.me.setIdentity("zhu");
	game.me.node.identity.firstChild.textContent = "我";
	game.me.maxHp = state.hpMax;
	game.me.hp = state.hp;
	const opening = playerOpening(pk.enemies.length);
	game.me.ptsOpeningHand = opening.hand + state.bonuses.opening;
	game.me.hujia += opening.armor;
	game.me.update();
	if (!state.heroSkills || !state.heroSkills.length) {
		state.heroSkills = heroSkillsOf(state.hero);
	}
	state.skills.forEach(function (id) {
		game.me.addSkill(id);
	});
	installConversions(game.me, state.conversions || []);
	if (state.bonuses.draw) game.me.addSkill("pts_extra_draw");
	if (state.bonuses.sha) game.me.addSkill("pts_extra_sha");
	for (let i = 1; i < game.players.length; i++) {
		const p = game.players[i];
		p.getId();
		p.init(pk.enemies[i - 1]);
		p.identity = "fan";
		p.setIdentity("fan");
		const stats = enemyStats(state.difficulty, pk.type, i === 1);
		p.node.identity.firstChild.textContent = i === 1 ? "将" : "副";
		p.node.identity.title = (i === 1 ? "主将" : "副将") + " · " + enemySummary(state.difficulty, pk.type, i === 1);
		p.maxHp = Math.max(2, p.maxHp + stats.hp);
		p.hp = Math.min(p.maxHp, Math.max(1, p.hp + stats.hp));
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

/* ---- 战斗胜负(dieAfter 钩子调用) ---- */
game.ptsCheckResult = function () {
	const state = _status.ptsState;
	if (!state || !state.pending) {
		return;
	}
	if (!game.me.isAlive()) {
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
	const foes = game.players.filter(function (p) {
		return p !== game.me && p.isAlive();
	});
	if (foes.length) {
		return;
	}
	const pk = state.pending;
	const g = rndInRange(pk.type === "battle" ? BAL.gold.battle : BAL.gold.elite);
	state.gold += g;
	state.hp = Math.min(state.hpMax, Math.max(1, game.me.hp));
	if (pk.type === "battle" || pk.type === "elite") {
		state.rewardPending = { type: pk.type, baseGold: g };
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
