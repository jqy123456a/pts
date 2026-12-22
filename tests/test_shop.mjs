import assert from "node:assert/strict";
import { BAL } from "../游戏/resources/app/src/pts/balance.js";
import { initRewards, available } from "../游戏/resources/app/src/pts/reward.js";
import { enterShop, tradeState, refreshShop, refreshPrice } from "../游戏/resources/app/src/pts/shop.js";

const run = () => {
	const s = { gold: 5000, hp: 2, hpMax: 4, heroSkills: ["wusheng"], skills: [] };
	initRewards(s);
	return s;
};
const zero = () => 0;
const s = run();
enterShop(s, null, zero);
const first = s.shopInv;
enterShop(s, null, () => assert.fail("重进不应重抽"));
assert.equal(first, s.shopInv);
assert.equal(s.shopHistory.misses, 1);
assert.ok(first.items.some(i => i.tier === "excellent"));
const heal = first.items[0];
assert.ok(tradeState(s, heal) && tradeState(s, heal));
assert.ok(!tradeState(s, heal));
assert.equal(s.gold, 4900);
const special = first.items.find(i => i.discount);
assert.equal(special.price, 75);
assert.ok(tradeState(s, special));
assert.ok(!tradeState(s, special));
assert.equal(s.gold, 4825);
assert.ok(s.skills.includes(special.id));
assert.ok(tradeState(s, first.items[4]));
assert.equal(s.bonuses.opening, 1);
assert.ok(refreshShop(s, null, zero));
assert.ok(!s.shopHistory.previous.some(id => first.items.some(i => i.id === id)));
assert.equal(s.shopHistory.misses, 2);
assert.ok(!tradeState(s, first.items[2]));
s.shopInv = null;
enterShop(s, null, zero);
assert.ok(s.shopInv.items.some(i => i.tier === "strong"));
assert.equal(s.shopHistory.misses, 0);
for (const fee of [50,75,100,125,150,150]) {
	const gold = s.gold;
	assert.equal(refreshPrice(s.shopInv), fee);
	assert.ok(refreshShop(s, null, zero));
	assert.equal(s.gold, gold - fee);
}
assert.deepEqual(s.rewardHistory, run().rewardHistory);
s.gold = 0;
const before = JSON.stringify(s);
assert.ok(!refreshShop(s) && !tradeState(s, s.shopInv.items[2]));
assert.equal(JSON.stringify(s), before);

const full = run();
full.bonuses = { sha:0, opening:3, draw:1 };
full.hpMax = 6;
full.skills = ["paoxiao"];
enterShop(full, null, zero);
assert.ok(full.shopInv.items.slice(1).every(i => i.key === "skill"));
full.skills = Object.values(BAL.rewards.skills).flat();
assert.ok(!refreshShop(full));
full.shopInv = null;
enterShop(full);
assert.equal(full.shopInv.items.length, 1);
assert.ok(!refreshShop(full));

let seed = 12217;
const rng = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
const discounts = {}, stats = {}, trials = 30000;
let strong = 0, extra = 0;
for (let n = 0; n < trials; n++) {
	const a = run();
	enterShop(a, null, rng);
	const { items } = a.shopInv;
	assert.equal(items.length, 6);
	assert.equal(new Set(items.map(i => i.id || i.key)).size, 6);
	assert.equal(items[0].price, 50);
	assert.ok(items.slice(1,4).every(i => i.key === "skill" && i.id !== "wusheng"));
	assert.ok(items.some(i => ["excellent","strong"].includes(i.tier)));
	assert.ok(available(a).stats.includes(items[4].key));
	assert.equal(items.filter(i => i.discount).length, 1);
	const sale = items.find(i => i.discount);
	assert.equal(sale.price, sale.original * sale.discount / 10);
	for (const i of items) assert.equal(i.original ?? i.price, BAL.shop.prices[i.tier || i.key]);
	discounts[sale.discount] = (discounts[sale.discount] || 0) + 1;
	stats[items[4].key] = (stats[items[4].key] || 0) + 1;
	strong += Number(items.some(i => i.tier === "strong"));
	extra += Number(items[5].key !== "skill");
}
for (const [counts, weights] of [[discounts, BAL.shop.discount], [stats, BAL.shop.stats]]) {
	for (const [k, p] of Object.entries(weights)) assert.ok(Math.abs(counts[k]/trials - p/100) < .012);
}
assert.ok(Math.abs(extra/trials - .4) < .012);
console.log("PASS 商店 30000 批、重复保护、保底、折扣、交易、刷新和属性上限", {discounts, stats, strong:strong/trials});
