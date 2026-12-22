/* 共享牌堆快照，仅用于卡组展示。

   牌串格式(持久层约定):
     "name|suit|number"                普通牌
     "name|suit|number|nature"         带属性牌(火杀/雷杀)
   元组格式(引擎侧定义快照):[suit, number, name, nature?] */
function encodeCard(name, suit, number, nature) {
	let s = name + "|" + suit + "|" + number;
	if (nature) { s += "|" + nature; }
	return s;
}

function decodeCard(cardStr) {
	const parts = cardStr.split("|");
	return [parts[0], parts[1], parts[2], parts[3] || null];
}

/* 元组 → 牌串数组 */
function deckFromTuples(tuples) {
	return tuples.map(t => encodeCard(t[2], t[0], t[1], t[3] || null));
}

function count(deck, name) {
	let n = 0;
	for (const s of deck) { if (s.split("|")[0] === name) { n++; } }
	return n;
}

/* 牌串数组 → 去重牌名列表 */
function kindsOf(deck) {
	return Array.from(new Set(deck.map(s => s.split("|")[0])));
}

export { encodeCard, decodeCard, deckFromTuples, count, kindsOf };
