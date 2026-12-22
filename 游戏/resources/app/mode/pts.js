/* 爬塔杀 —— 唯一模式入口。M2 战斗闭环。其他玩法模式已移除(backup 于 pts/backup)。
 * 引擎约束:content 函数会被 StepCompiler 按字符串重编译,闭包不可见,
 * 助手一律经 game.ptsXxx 挂载后调用。 */
import { lib, game, ui, get, _status } from "noname";
import { BAL } from "../src/pts/balance.js";
import { rankOf } from "../src/pts/difficulty.js";
import { genMap } from "../src/pts/map/gen.js";
import { renderMap, toast } from "../src/pts/map/ui.js";
import { pileTuples, heroSkillsOf, migrateState, clearPtsUI } from "../src/pts/battle.js";
import { deckFromTuples } from "../src/pts/deck.js";
import { VERSION, runStorage } from "../src/pts/save.js";
import { isHidden } from "../src/pts/heropack.js";
import { showMainMenu } from "../src/pts/menus.js";
import { showEdit } from "../src/pts/editing_ui.js";
import { showRewardPanel } from "../src/pts/reward_ui.js";
import { initRewards } from "../src/pts/reward.js";
import { showShopPanel, offerLateShop } from "../src/pts/shop_ui.js";
import { showPendingEvent } from "../src/pts/node.js";

/* 奖励/商店浮层入口:分别由 ptsRenderResume(战后)与 node.js(进店)触发 */
game.ptsShowEdit = showEdit;
game.ptsShowReward = showRewardPanel;
game.ptsShowShop = showShopPanel;
game.ptsOfferShop = offerLateShop;
/* migrateState 需在 start() 内容函数里调用,必须挂 game 而非裸 import(start 被 StepCompiler 字符串重编译) */
game.ptsMigrateState = migrateState;

export const type = "mode";

const DIRECT_KEY = (lib.configprefix || "config_") + "directstart";
const FLOW_KEY = "pts_flow";
const FLOW_BATTLE = "battle";

/* ---- 存档 ---- */
const saves = runStorage(localStorage, migrateState, message => toast(message));
function saveRun() {
	return saves.save(_status.ptsState);
}
function loadRun() {
	return saves.load();
}
function clearRun() {
	saves.clear();
	_status.ptsState = null;
	localStorage.removeItem(FLOW_KEY);
}
game.ptsLoadRun = loadRun;
game.ptsSaveRun = saveRun;
game.ptsClearRun = clearRun;
game.ptsToast = toast;
game.ptsFlowKey = FLOW_KEY;
game.ptsFlowBattle = FLOW_BATTLE;
game.ptsFlowSave = function () {
	localStorage.setItem(FLOW_KEY, FLOW_BATTLE);
};

/* ---- 选将屏 ---- */
function matchHero(query, id) {
	const name = lib.translate[id] || id;
	const q = String(query || "").trim().toLowerCase();
	if (!q) {
		return true;
	}
	if (name.toLowerCase().indexOf(q) !== -1) {
		return true;
	}
	let py;
	try {
		py = get.pinyin(name, false);
	} catch (e) {
		py = null;
	}
	if (py && py.length) {
		if (py.join("").indexOf(q) !== -1) {
			return true;
		}
		let initials = "";
		for (const s of py) {
			initials += (s && s[0]) || "";
		}
		if (initials.indexOf(q) !== -1) {
			return true;
		}
	}
	return false;
}

function showHeroSelect(resume, difficulty = 1) {
	clearPtsUI();
	if (!document.getElementById("pts-hero-hp-style")) {
		const st = document.createElement("style");
		st.id = "pts-hero-hp-style";
		st.innerHTML =
			".button.character > .hp > div{width:12px;height:12px;margin-left:2px;background:url('theme/style/hp/image/round1.png');background-size:100% 100%;border:none;box-shadow:none;border-radius:0;filter:none;}" +
			".button.character > .hp > div.exclude{background:url('theme/style/hp/image/round4.png');background-size:100% 100%;}" +
			".button.character > .hp > .shield{background:url('theme/style/hp/image/shield.png');background-size:100% 100%;}";
		document.head.appendChild(st);
	}
	if (resume && resume.hero) {
		const layerTxt = resume.cur ? "第" + (resume.cur.l + 1) + "层" : "塔底";
		const info = resume.pending
			? "战斗进行中 · " + (lib.translate[resume.hero] || resume.hero) + " · 体力 " + resume.hp + "/" + resume.hpMax
			: layerTxt + " · " + (lib.translate[resume.hero] || resume.hero) + " · 体力 " + resume.hp + "/" + resume.hpMax;
		ui.create.system("▶ 继续冒险", function () {
			_status.ptsState = resume;
			game.ptsFlowSave();
			game.reload();
		}, true);
	}

	lib.config.buttoncharacter_style = "old";
	/* 选将只列「三国杀里有的」武将,排除 DIY / 联动 / 变体包(见 src/pts/heropack.js)。
	 * ⚠ 注意引擎的 filter 语义是反的:noname/ui/create/index.js 的 characterDialog2 里
	 *   是 `if (filter && filter(i)) continue;` —— 返回 true 表示「排除」,不是「保留」。
	 * 只影响列表显示,不删除任何文件。 */
	const filter = function (id) {
		if (isHidden(id)) {
			return true;
		}
		const info = lib.character[id];
		if (!info) {
			return true;
		}
		return typeof info[4] !== "number" && !Array.isArray(info[4]);
	};
	const dialog = ui.create.characterDialog(filter);
	dialog.open();
	dialog.classList.add("pts-heroes");
	const search = dialog.querySelector(".searcher");
	const heading = document.createElement("strong");
	heading.textContent = "选择武将 · N" + rankOf(difficulty);
	const back = document.createElement("button");
	back.type = "button";
	back.className = "pts-hero-back";
	back.textContent = "← 主菜单";
	back.onclick = function () {
		back.remove();
		try {
			dialog.close();
		} catch (e) {}
		game.ptsShowMainMenu();
	};
	search.prepend(back, heading);

	for (const btn of dialog.buttons) {
		btn.removeEventListener("click", ui.click.button);
		btn.addEventListener("click", function () {
			const id = btn.link;
			back.remove();
			dialog.close();
			startRun(id, BAL.playerHp, lib.translate[id] || id, difficulty);
		});
	}

	const input = dialog.querySelector("input");
	if (input) {
		input.placeholder = "武将名 / 拼音 / 首字母";
		function filterHeroes() {
		dialog.querySelector(".content-container").scrollTop = 0;
			const q = String(input.value || "").trim();
			for (const btn of dialog.buttons) {
				if (!q || matchHero(q, btn.link)) {
					btn.classList.remove("nodisplay");
				} else {
					btn.classList.add("nodisplay");
				}
			}
		}
		input.addEventListener("input", filterHeroes);
		// 保留拼音结果，其余有效表达式交给原生技能搜索。
		function searchHeroes(e) {
			const q = input.value.trim();
			if (q && !dialog.buttons.some(b => matchHero(q, b.link))) {
				try { new RegExp(q); return; } catch {}
			}
			e.stopImmediatePropagation();
			filterHeroes();
		}
		search.querySelector(".tdnode")?.addEventListener("click", searchHeroes, true);
		input.addEventListener("keydown", e => {
			e.stopPropagation();
			if (e.key === "Enter") searchHeroes(e);
		}, true);
		input.addEventListener("mousedown", function (e) {
			e.stopPropagation();
		});
	}

	console.log("[pts] hero-select (native) rendered, resume=" + !!(resume && resume.hero));
}
game.ptsShowHeroSelect = showHeroSelect;
game.ptsShowMainMenu = showMainMenu;

/* ---- 开局 ---- */
function startRun(heroId, hpMax, heroName, difficulty = 1) {
	console.log("[pts] run start, hero=" + heroName + " hp=" + hpMax);
	game.addRecentCharacter(heroId);
	const previous = _status.ptsState;
	const seed = (Date.now() & 0xffffffff) >>> 0;
	const map = genMap(seed, BAL);
	_status.ptsState = {
		version: VERSION,
		seed: map.seed,
		difficulty: rankOf(difficulty),
		layers: map.layers,
		edges: map.edges,
		hero: heroId,
		heroName: heroName,
		hp: hpMax,
		hpMax: hpMax,
		gold: BAL.gold.start,
		deck: deckFromTuples(pileTuples()),
		conversions: [],
		skills: [],
		heroSkills: heroSkillsOf(heroId),
		shopInv: null,
	eventHistory: [],
	lateShopDone: false,
		path: [],
		cur: null,
		pending: null,
		pendingEnemies: null,
		lastMsg: null,
		defeated: false,
		finished: false,
	};
	initRewards(_status.ptsState);
	localStorage.setItem(DIRECT_KEY, "true");
	if (!saves.save(_status.ptsState, true)) {
		_status.ptsState = previous;
		showMainMenu();
		return;
	}
	renderMap(_status.ptsState, _status.ptsState.edges);
	toast("「" + heroName + "」开始爬塔!");
}
game.ptsStartRun = startRun;
game.ptsSetDirect = function () {
	localStorage.setItem(DIRECT_KEY, "true");
};

game.ptsRenderResume = function () {
	const s = _status.ptsState;
	if (s.pending) {
		game.ptsSetDirect();
		game.ptsFlowSave();
		game.reload();
		return;
	}
	if (s.lastMsg) {
		toast(s.lastMsg);
		s.lastMsg = null;
		saveRun();
	}
	renderMap(s, s.edges);
	if (s.deckEdit) {
		showEdit();
	} else if (s.rewardPending) {
		console.log("[pts:reward] renderResume 触发 showReward, rewardPending=", JSON.stringify(s.rewardPending));
		game.ptsShowReward();
	} else if (s.eventPending) {
		showPendingEvent(s);
	} else if (s.shopInv || s.chestOffer) {
		game.ptsShowShop();
	} else {
		offerLateShop();
	}
};

/* 对局搭建(敌人抽取/布场/发牌/胜负)已拆至 src/pts/battle.js,见该文件。 */

/* 引擎 1.11.6 缺陷:noname/ui/click/index.js 的 charactercard() 直接对
 * ui.menuContainer 加 class,但该容器只在 ui.create.menu() 里赋值
 * (noname/ui/create/menu/index.js:384)。本模式不建主菜单、直接进对局,
 * 于是它恒为 undefined —— 查看武将详情必崩「Cannot read properties of undefined」。
 * 另两处调用(init/index.js、game/index.js)都有空值判断,只有这里没有。
 * 补一个隐藏的 menu-container,语义等价于「菜单未打开」。 */
function ensureMenuContainer() {
	if (ui.menuContainer) {
		return;
	}
	try {
		ui.menuContainer = ui.create.div(".menu-container.hidden", ui.window);
	} catch (e) {
		console.error("[pts] ensureMenuContainer 失败", e);
	}
}

/* ---- 模式主体 ---- */
export default () => {
	ensureMenuContainer();
	game.no_continue_game = true;
	/* 空 controlOver:跳过非名结算框默认的「再战/restart」按钮,胜负后由 battle.js 的 setTimeout 自动 game.reload 进入下一步 */
	game.controlOver = function () {};
	return {
		name: "pts",
		skill: {
			// 完整回合可嵌套执行。内层结束时引擎会清空当前角色，返回外层前恢复。
			// 连破等排队执行的额外回合没有活动的外层回合，无需恢复。
			_pts_resume_turn: {
				trigger: { player: "phaseBefore" },
				firstDo: true, forced: true, silent: true, charlotte: true,
				filter(event) {
					if (!_status.currentPhase) return false;
					const outer = event.getParent(e => e.name === "phase" ||
						e.triggername === "phaseAfter" || e.triggername === "phaseCancelled", true);
					return outer?.name === "phase" && !outer.finished && outer.player === _status.currentPhase;
				},
				async content(event, trigger) {
					trigger.insertAfter(async function (next) {
						const outer = next.outer;
						if (!_status.currentPhase && !outer.finished && outer.player.isIn()) {
							_status.currentPhase = outer.player;
						}
					}, { outer: trigger.getParent("phase", true) });
				},
			},
			pts_extra_draw: {
				trigger: { player: "phaseDrawBegin2" },
				forced: true,
				filter(event) {
					return !event.numFixed;
				},
				async content(event, trigger) {
					trigger.num++;
				},
			},
			pts_extra_sha: {
				locked: true,
				mod: {
					cardUsable(card, player, num) {
						if (card.name === "sha" && Number.isFinite(num)) return num + 1;
					},
				},
			},
		},
		get: {
			rawAttitude(from, to) {
				if (!from || !to) {
					return 0;
				}
				// 杀、决斗和群攻用受击者自己的视角评估伤害，自己必须是正值。
				if (from === to) {
					return 10;
				}
				return from.isFriendOf(to) ? 6 : -6;
			},
		},
		start() {
			"step 0";
			var state = game.ptsLoadRun();
			_status.ptsState = state;
			var flow = null;
			try {
				flow = localStorage.getItem(game.ptsFlowKey);
				localStorage.removeItem(game.ptsFlowKey);
			} catch (e) {}
			if (state && (state.defeated || state.finished)) {
				game.ptsClearRun();
				game.ptsToast(state.lastMsg || (state.finished ? "🏆 通关!" : "☠ 爬塔失败!"));
				game.ptsShowMainMenu();
				event.finish();
				return;
			}
			/* 只有「正在打一场」才直接续战;其余情况一律回主菜单,
			 * 由玩家选 继续 / 开始 / 放弃,避免一打开游戏就糊一屏选将。 */
			if (flow !== game.ptsFlowBattle || !state || !state.hero) {
				game.ptsShowMainMenu();
				event.finish();
				return;
			}
			game.ptsSetDirect();
			var pk = state.pending;
			if (!pk) {
				game.ptsRenderResume();
				event.finish();
				return;
			}
			game.ptsPrepareArena(pk);
			"step 1";
			game.ptsAssignPlayers();
			"step 2";
			game.gameDraw(game.zhu, game.ptsOpeningHand);
			game.phaseLoop(game.zhu);
			game.zhu.showGiveup();
		},
		prepare() {},
		startBefore() {},
		element: {
			player: {
				dieAfter() {
					if (_status.ptsState && _status.ptsState.pending) {
						game.ptsCheckResult();
					}
				},
			},
		},
		config: {},
		help: {},
		translate: {
			pts: "爬塔杀",
			pts_config: "爬塔杀选项",
			pts_extra_draw: "额外摸牌",
			pts_extra_draw_info: "锁定技，摸牌阶段多摸一张牌，摸牌数固定时除外。",
			pts_extra_sha: "连攻",
			pts_extra_sha_info: "锁定技，出牌阶段使用【杀】的次数上限增加一次。",
		},
	};
};
