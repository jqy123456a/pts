/* 地图屏 v2 —— 覆盖 resources/app/src/pts/map/ui.js
 * 渲染逻辑下沉到 ../ui/views.js,本文件只保留对外接口(其他模块 import 的 { toast, renderMap } 不变)。 */

import { lib, game, _status } from "noname";
import { enterNode } from "../node.js";
import { renderMap as mountMap } from "../ui/views.js";
import { toast as kitToast } from "../ui/kit.js";
import { showDeckPanel, showSkillsPanel, showDifficulty } from "../menus.js";

export function toast(text) {
	kitToast(text);
}

/* 「存档退出」:把当前进度写进 localStorage,然后 reload 回到选将界面。
 * 关键是不写 pts_flow=battle —— 那个标记是「正在打一场」,写了对局会直接续战;
 * 留空则 start() 走「显示选将 + ▶ 继续冒险」的分支。 */
function saveAndExit() {
	try {
		if (_status.ptsState) {
			if (!game.ptsSaveRun()) return;
		}
		localStorage.setItem((lib.configprefix || "config_") + "directstart", "true");
		localStorage.removeItem("pts_flow");
	} catch (e) {
		console.error("[pts] saveAndExit 失败", e);
		return toast("未能退出，请重试");
	}
	toast("已存档，返回主菜单");
	setTimeout(function () {
		game.reload();
	}, 350);
}

/* 视图层刻意不依赖引擎(state.skills 存的是技能 id,直接显示会变成 yingzi/mashu 这种拼音)。
 * 在封装层把 id 翻成中文名再交给渲染器,不改动 state 本身,结算逻辑仍用 id。 */
function withNames(state) {
	if (!state || !Array.isArray(state.skills) || !state.skills.length) {
		return state;
	}
	const named = state.skills.map(function (id) {
		return (lib.translate && lib.translate[id]) || id;
	});
	return Object.assign({}, state, { skills: named });
}

export function renderMap(state, edges) {
	mountMap(document.body, withNames(state), edges, {
		onNode: function (l, c, node) {
			console.log("[pts] node click", l, c, node.type);
			enterNode(state, l, c, node, edges);
		},
	});
	/* 地图每次重绘都会重建 DOM,所以每次挂完都重新绑一次点击 */
	const root = document.querySelector(".pts-root");
	if (!root) {
		return;
	}
	const btn = root.querySelector(".pts2-save");
	if (btn) {
		btn.onclick = function () {
			saveAndExit();
		};
	}
	const deckEl = root.querySelector('[data-role="deck"]');
	root.querySelector('[data-role="difficulty"]').onclick = () => showDifficulty(state.difficulty);
	if (deckEl) {
		deckEl.onclick = function () {
			showDeckPanel(_status.ptsState || state);
		};
	}
	const skillEl = root.querySelector('[data-role="skills"]');
	if (skillEl) {
		skillEl.onclick = function () {
			showSkillsPanel(_status.ptsState || state);
		};
	}
}
