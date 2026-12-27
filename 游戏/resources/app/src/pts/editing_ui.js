import { decorate, pairArt } from "./ui/progress.js";
import { game, _status } from "noname";
import { pileTuples } from "./battle.js";
import { typeId, preparePairs, choosePair } from "./editing.js";
import { pairLabel, typeName } from "./conversion.js";
import { openScreen } from "./screen.js";
import { btn, el, titleBlock } from "./ui/kit.js";

export function cardName(str) {
	const [name, , , nature] = str.split("|");
	return typeName(typeId(name, nature));
}

export function showEdit() {
	const state = _status.ptsState;
	const edit = state.deckEdit;
	if (!edit) return;
	preparePairs(state, pileTuples());
	game.ptsSaveRun();
	const screen = openScreen("学习转化技", () => pick(null));
	decorate(screen,"pts-conversion");
	const paper = el("div", "pts2-paper");
	screen.body.append(paper);
	paper.append(titleBlock("选择一项转化技", "仅在你的回合内可转化手牌。原牌照常使用或打出。"));
	function pick(pair) {
		if (state.deckEdit !== edit || !choosePair(state, pair)) return;
		if (pair) state.lastMsg = "已学会 " + pairLabel(pair);
		game.ptsSaveRun();
		screen.close();
		game.ptsRenderResume();
	}
	for (const pair of edit.pairs) {
		const row = el("div", "pts2-foot");
		const button = btn(pairLabel(pair), () => pick(pair));
		button.classList.add("pts-pair");
		button.replaceChildren(pairArt(pair));
		row.append(button);
		paper.append(row);
	}
	paper.append(btn("放弃本次学习", () => pick(null), { kind: "ghost" }));
}
