// 运行 node tests/simulate_balance.mjs。只模拟可走路线和基础资源，不模拟出牌和胜负。
import { BAL } from "../游戏/resources/app/src/pts/balance.js";
import { enemyCount, enemyStats } from "../游戏/resources/app/src/pts/difficulty.js";
import { genMap } from "../游戏/resources/app/src/pts/map/gen.js";

const runs = 10000;
let seed = BAL.seed;
function random() {
	seed ^= seed << 13;
	seed ^= seed >>> 17;
	seed ^= seed << 5;
	return (seed >>> 0) / 2 ** 32;
}
const pick = options => options[Math.floor(random() * options.length)];
const avg = ([lo, hi]) => (lo + hi) / 2;
const total = { battle: 0, elite: 0, boss: 0, rest: 0, shop: 0, chest: 0, event: 0 };
const distribution = [0, 0, 0];
let noShop = 0, noCamp = 0, dry = 0, blocked = 0, enough = 0, battles = 0;
let noStoreOnMap = 0, fullCombat = 0, forced = 0;
let forks = 0, both = 0, distinct = 0;
for (let i = 0; i < runs; i++) {
	const map = genMap(Math.floor(random() * 2 ** 32), BAL);
	if (!map.layers.some(row => row.some(node => node.type === "shop"))) noStoreOnMap++;
	if (map.layers.at(-2).every(node => node.type === "rest")) forced++;
	let options = map.layers[0];
	let shops = 0, camps = 0, regular = 0;
	for (const l of map.layers.keys()) {
		const node = pick(options);
		total[node.type]++;
		if (node.type === "shop") shops++;
		if (node.type === "rest") camps++;
		if (node.type === "battle") regular++;
		if (l === map.layers.length - 2 && !options.some(n => n.type === "rest")) blocked++;
		const count = enemyCount(node.type, l + 1, map.seed);
		if (count) {
			battles++;
			distribution[count - 1]++;
		}
		options = (map.layers[l + 1] || []).filter(n => map.edges.includes([l, node.c, n.c].join(",")));
		if (l < map.layers.length - 2 && options.length === 2) {
			forks++;
			if (options.every(n => n.type === "battle")) both++;
			if (options[0].type !== options[1].type) distinct++;
		}
	}
	if (!shops) noShop++;
	if (!camps) noCamp++;
	if (!shops && !camps) dry++;
	if (regular > BAL.skills.common.length) enough++;
	if (regular >= 5 && !shops) fullCombat++;
}
const rate = (n, d = runs) => (100 * n / d).toFixed(2) + "%";
const mean = n => +(n / runs).toFixed(3);
const beforeBoss = BAL.gold.start + (total.battle * avg(BAL.gold.battle) + total.elite * avg(BAL.gold.elite) + total.chest * avg(BAL.gold.chest)) / runs;
console.log(runs, "随机路线，平均节点数", Object.fromEntries(Object.entries(total).map(([k, v]) => [k, mean(v)])));
console.log("平均战斗次数", mean(battles), "单/双/三敌占比", distribution.map(n => rate(n, battles)));
console.log("首领层前每局岔路", mean(forks), "不同类型出口", mean(distinct), "双普通战占岔路", rate(both, forks));
console.log("无商店", rate(noShop), "无篝火", rate(noCamp), "两者皆无", rate(dry), "第14层无法直达篝火", rate(blocked));
console.log("全图无商店", rate(noStoreOnMap), "至少5场普通战却没走到商店", rate(fullCombat), "第14层全为篝火", rate(forced));
console.log("普通战场次超过普通技能池容量", rate(enough), "首领前基础金币（未消费，不计事件和补偿）", beforeBoss.toFixed(1));
for (const rank of [1, 4, 7, 9, 10]) {
	const boss = enemyStats(rank, "boss", true);
	const guard = enemyStats(rank, "boss", false);
	console.log("N" + rank, "首领战按三名原生4体力武将估算，敌方总体力", 12 + boss.hp + 2 * guard.hp, "总起手牌", boss.hand + 2 * guard.hand);
}

// 来自浏览器启动时的牌堆快照，修改牌包后需要重新采样。
function choose(n, k) {
	let v = 1;
	for (let i = 1; i <= k; i++) v = v * (n - i + 1) / i;
	return v;
}
function atLeast(total, hits, drawn, need) {
	let p = 0;
	for (let i = 0; i < need; i++) p += choose(hits, i) * choose(total - hits, drawn - i) / choose(total, drawn);
	return rate(1 - p, 1);
}
for (const n of [4, 6]) {
	console.log(n + "张牌至少1闪/2闪", atLeast(161, 24, n, 1), atLeast(161, 24, n, 2));
}
for (const n of [6, 7]) console.log(n + "张牌至少2杀", atLeast(161, 44, n, 2));
console.log("加入1张闪后，4张牌至少1闪", atLeast(162, 25, 4, 1));
