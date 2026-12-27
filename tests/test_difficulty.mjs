import assert from "node:assert/strict";
import { enemyCount, enemyStats, playerOpening, rankOf } from "../游戏/resources/app/src/pts/difficulty.js";
import { BAL } from "../游戏/resources/app/src/pts/balance.js";

for (const invalid of [undefined, null, -1, 0, 11, 1.5, "x"]) assert.equal(rankOf(invalid), 1);
assert.deepEqual([1, 2, 3, 4].map(playerOpening), [
	{ hand: 4, armor: 0, drawTurns: 0 }, { hand: 5, armor: 1, drawTurns: 2 },
	{ hand: 6, armor: 2, drawTurns: 3 }, { hand: 6, armor: 2, drawTurns: 3 },
]);
for (const rank of [1, 2, 10]) {
	const turns = [new Set(), new Set()];
	for (let seed = 0; seed < 2048; seed++) {
		let last = 1;
		for (let floor = 1; floor <= 15; floor++) {
			const n = enemyCount("battle", floor, seed, rank);
			assert(n >= last && n <= last + 1 && n <= 3);
			if (n > last) turns[n - 2].add(floor);
			if (floor >= 6) {
				const elite = enemyCount("elite", floor, seed, rank);
				assert(elite >= n && elite >= 2 && elite <= 3);
				// N1 第六层精英仍是双敌，第七层普通战可能仍未增援。
				if (floor < 15 && (rank > 1 || floor > 6)) assert(enemyCount("battle", floor + 1, seed, rank) >= elite);
			}
			last = n;
		}
		assert.equal(last, 3);
		assert.equal(enemyCount("boss", 15, seed), 3);
		assert.equal(enemyCount("shop", 7, seed), 0);
	}
	assert.deepEqual(turns, [new Set(rank === 1 ? [6, 7, 8] : [5, 6, 7]), new Set([11, 12, 13, 14])]);
}
assert.equal(BAL.enemy.ranks.length, 10);
const seen = new Set();
for (let rank = 1; rank <= 10; rank++) {
	const profile = [];
	for (const type of ["battle", "elite", "boss"]) {
		for (const leader of [true, false]) {
			const s = enemyStats(rank, type, leader);
			const previous = enemyStats(rank - 1, type, leader);
			for (const key of Object.keys(s)) assert(Number(s[key]) >= Number(previous[key]));
			assert.equal(s.extraSha, leader && rank >= (type === "battle" ? 7 : 6));
			assert.equal(s.wushuang, (rank === 10 && (leader || type === "boss")) || (rank === 9 && type !== "battle" && leader));
			assert.equal(s.hand, leader ? (rank >= 2 ? 5 : 4) : (rank >= 5 ? 4 : 3));
			assert.equal(s.hp, leader ? { battle: 0, elite: 1, boss: 2 }[type] + Number(rank >= (type === "battle" ? 4 : 3)) : rank >= 8 ? 0 : -1);
			profile.push(s);
		}
	}
	seen.add(JSON.stringify(profile));
}
assert.equal(seen.size, 10);
console.log("PASS 2048 个种子的增援曲线、10 档难度、旧档默认值");
