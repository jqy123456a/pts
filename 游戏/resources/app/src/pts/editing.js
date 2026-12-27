// 保存牌名和属性，不保存实体位置。普通杀、火杀、雷杀是三种不同来源。
export const typeId = (name, nature) => nature ? name + "|" + nature : name;
export const isEdit = key => key === "transform";

export function migrateDeck(state, original) {
	// 两个牌包加载顺序可能不同。只有实体牌内容改变时才恢复快照，保留正常存档的展示顺序。
	const saved = Array.isArray(state.deck) ? state.deck.slice().sort() : [];
	if (saved.length !== original.length || original.slice().sort().some((card,i) => saved[i] !== card)) {
		state.deck = original;
	}
	const types = new Set(original.map(card => {
		const [name,,,nature] = card.split("|");
		return typeId(name, nature);
	}));
	const valid = pair => pair && types.has(pair.from) && types.has(pair.to) && pair.from !== pair.to;
	state.conversions = Array.isArray(state.conversions) ? state.conversions.filter(valid) : [];
	if (state.deckEdit && typeof state.deckEdit !== "object") state.deckEdit = null;
	const edit = state.deckEdit;
	if (edit?.key === "remove") {
		if (Number.isSafeInteger(edit.paid) && edit.paid > 0) state.gold += edit.paid;
		state.deckEdit = null;
	} else if (edit && "left" in edit) {
		// 旧版实体改牌尚未完成，替换为一次学习机会。
		state.deckEdit = { key: "transform" };
	}
	if (state.deckEdit && !isEdit(state.deckEdit.key)) state.deckEdit = null;
	const pairs = state.deckEdit?.pairs;
	if (pairs && (!Array.isArray(pairs) || !pairs.length || !pairs.every(valid))) delete state.deckEdit.pairs;
	if (state.serviceUses) delete state.serviceUses.remove;
	for (const option of Array.isArray(state.rewardPending?.options) ? state.rewardPending.options : []) {
		if (option && (option.key === "remove" || isEdit(option.key))) {
			option.key = "transform";
			option.amount = 1;
		}
	}
	if (state.chestEdit) state.chestOffer = (typeof state.chestOffer === "string" && state.chestOffer.split(";")[0] || "第九层宝箱") + ";可学习一项转化技，进店或离开将放弃。";
}

export function startEdit(state) {
	if (state.deckEdit || !state.deck?.length) return false;
	state.deckEdit = { key: "transform" };
	return true;
}

export function preparePairs(state, tuples, rng = Math.random) {
	const edit = state.deckEdit;
	if (!edit || edit.pairs) return;
	const types = [...new Set(tuples.map(([, , name, nature]) => typeId(name, nature)))];
	edit.pairs = drawPairs(types, state.conversions, rng);
}

export function drawPairs(types, known = [], rng = Math.random) {
	const sources = types.slice();
	const take = list => list.splice(Math.floor(rng() * list.length), 1)[0];
	const pairs = [];
	while (sources.length && pairs.length < 3) {
		const from = take(sources);
		const targets = types.filter(to => to !== from && !known.some(p => p.from === from && p.to === to));
		if (targets.length) pairs.push({ from, to: take(targets) });
	}
	return pairs;
}

export function choosePair(state, pair) {
	const edit = state.deckEdit;
	if (!edit?.pairs || (pair !== null && !edit.pairs.includes(pair))) return false;
	if (pair) (state.conversions ??= []).push(pair);
	state.deckEdit = null;
	return true;
}
