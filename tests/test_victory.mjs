import assert from "node:assert/strict";
import { BAL } from "../游戏/resources/app/src/pts/balance.js";
import { initRewards, prepareReward, claimReward, available, grantSkill, skillCandidates } from "../游戏/resources/app/src/pts/reward.js";

const all = Object.values(BAL.rewards.skills).flat();
assert.deepEqual(Object.values(BAL.rewards.skills).map(ids => ids.length), [20, 20, 20]);
assert.equal(new Set(all).size, 60);
const stats = ["opening", "draw", "sha", "maxHp"];
const categories = [...stats, "skill", "heal", "gold", "transform"];
const run = (extra = {}) => {
	const state = { hp: 3, hpMax: 4, gold: 10, heroSkills: [], skills: [], ...extra };
	initRewards(state);
	return state;
};
let seed = 266308;
function random() {
	seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
	return seed / 4294967296;
}
function offer(s, type, rng = random, catalog) {
	s.rewardPending = { type };
	prepareReward(s, catalog, rng);
	return s.rewardPending.options;
}
const low = () => 0;
const high = () => 0.99999;

// 固定技能位，另外两个位置抽到上限和回复。验证替换后保底记录与实际展示一致。
for (const type of ["battle","elite"]) {
	for (const [hp,hpMax,expected] of [[3,4,0],[4,5,0],[3,5,2],[2,4,2],[1,5,2],[2,3,1]]) {
		const a = run({hp,hpMax,deck:["sha","shan","tao"]});
		a.rewardHistory.withoutSkill = 2;
		const rolls = hp <= 2 ? [.43] : [.4,.44,.28];
		const options = offer(a,type,()=>rolls.shift() ?? 0);
		assert.equal(new Set(options.map(o=>o.key)).size,3);
		assert.ok(options.some(o=>o.key==="maxHp"));
		assert.equal(options.find(o=>o.key==="heal")?.amount ?? 0,expected);
		if (!expected) {
			assert.ok(options.some(o=>o.key==="draw"));
			assert.equal(a.rewardHistory.earlyDraw,"done");
		}
	}
	const injured = run({hp:2,hpMax:5,deck:["sha","shan","tao"]});
	injured.rewardHistory.withoutSkill = 2;
	const rolls = [.43, .999];
	const options = offer(injured,type,()=>rolls.shift() ?? 0);
	assert.ok(options.some(o=>o.key==="maxHp"));
	assert.equal(options.find(o=>o.key==="heal").amount,3);
}

// 跳过也记为展示。夹在两次技能展示间的普通场次不应清空强力保底。
const s = run();
for (let i = 0; i < 5; i++) {
	for (let miss = 1; miss <= 2; miss++) {
		assert.ok(!offer(s, "battle", high).some(o => o.key === "skill"));
		assert.equal(s.rewardHistory.withoutSkill, miss);
		assert.ok(claimReward(s, null));
	}
	const skill = offer(s, "battle", low).find(o => o.key === "skill");
	assert.equal(skill.tier, i === 4 ? "strong" : "common");
	assert.equal(s.rewardHistory.withoutSkill, 0);
	assert.equal(s.rewardHistory.withoutStrong, (i + 1) % 5);
	assert.equal(new Set(s.rewardHistory.seen).size, i + 1);
	const before = JSON.stringify(s);
	prepareReward(s, null, () => assert.fail("待领存档不应重抽"));
	assert.equal(JSON.stringify(s), before);
	assert.ok(claimReward(s, null));
	assert.equal(claimReward(s, skill), false);
}

for (const type of ["battle", "elite"]) {
	for (const hp of [1, 2]) {
		const a = run({ hp });
		a.rewardHistory.withoutSkill = 2;
		a.rewardHistory.withoutStrong = 4;
		const opts = offer(a, type, low);
		assert.equal(opts.length, 3);
		assert.equal(opts.find(o => o.key === "heal").amount, hp === 1 ? 2 : 1);
		assert.equal(opts.find(o => o.key === "skill").tier, "strong");
		assert.ok(opts.some(o => stats.includes(o.key)));
	}
}

const full = run({ hp: 4 });
const offered = offer(full, "battle", high);
assert.ok(!offered.some(o => o.key === "heal"));
assert.ok(claimReward(full, offered.find(o => o.key === "maxHp")));
assert.deepEqual([full.hp, full.hpMax], [5, 5]);
const capped = run({ hp: 6, hpMax: 6, bonuses: { opening: 3, draw: 1, sha: 1 }, skills: all });
assert.deepEqual(offer(capped, "elite", low), [{ key: "gold", amount: 100 }]);
assert.ok(claimReward(capped, capped.rewardPending.options[0]));
assert.equal(capped.gold, 110);
capped.hp = 2;
assert.deepEqual(offer(capped, "battle", high).map(o => o.key), ["heal", "gold"]);
assert.ok(claimReward(capped, capped.rewardPending.options[0]));
assert.equal(capped.hp, 6);

// 张飞的同名武将技能、冲突项、未加载的技能均需过滤。只剩一种技能仍可退回该档。
const catalog = {
	skill: { paoxiao: {}, mashu: {}, keji: {} },
	translate: { paoxiao: "咆哮", new_repaoxiao: "咆哮", paoxiao_info: "1", mashu: "马术", mashu_info: "2", keji: "克己", keji_info: "3" },
};
// 模拟技能池误收主公技，检查候选和直接授予两条路径。
const blocked = new Set([...all, ...BAL.skills.common]);
const lordCatalog = {
	skill: Object.fromEntries([...blocked].map(id => [id, { zhuSkill: true }])),
	translate: Object.fromEntries([...blocked].flatMap(id => [[id, id], [id + "_info", "说明"]])),
};
assert.deepEqual(available(run(), lordCatalog).skills, {});
assert.deepEqual(skillCandidates([], [], "common", lordCatalog), []);
assert.equal(grantSkill(run(), all[0], lordCatalog).ok, false);
const f = run({ hpMax: 6, heroSkills: ["new_repaoxiao"], bonuses: { opening: 3, draw: 1, sha: 0 } });
BAL.conflict.push(["new_repaoxiao", "keji"]);
const opts = offer(f, "elite", high, catalog);
assert.deepEqual(opts.map(o => o.key).sort(), ["gold", "heal", "skill"]);
assert.equal(opts[0].id, "mashu");
assert.equal(claimReward(f, { ...opts[0] }, catalog), false);
assert.ok(claimReward(f, opts[0], catalog));
assert.deepEqual(f.skills, ["mashu"]);
assert.equal(claimReward(f, opts[1], catalog), false);
BAL.conflict.pop();

// 独立抽样，体力 3/5 确保全池可选且没有低血量或历史保底。
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.012, actual + " vs " + expected);
const deck = ["tao|heart|4","shan|heart|5", ...Array(159).fill("sha|heart|3")];
const guaranteed = run({ hp: 1, deck });
Object.assign(guaranteed.rewardHistory, { withoutDeck: 3, withoutSkill: 2 });
assert.deepEqual(offer(guaranteed, "battle", high).map(o => o.key), ["heal","skill","transform"]);
assert.equal(guaranteed.rewardHistory.withoutDeck, 0);
const trials = 100000;
for (const type of ["battle", "elite"]) {
	const counts = Object.fromEntries(categories.map(key => [key, 0]));
	const hist = { skill: {}, gold: {}, heal: {} };
	const reached = new Set();
	for (let i = 0; i < trials; i++) {
		const a = run({ hpMax: 5, deck });
		const opts = offer(a, type);
		assert.equal(new Set(opts.map(o => o.key)).size, 3);
		assert.ok(opts.filter(o => o.key === "transform").length <= 1);
		for (const o of opts) {
			assert.ok(categories.includes(o.key));
			counts[o.key]++;
			if (o.key === "skill") {
				assert.ok(BAL.rewards.skills[o.tier].includes(o.id));
				reached.add(o.id);
			}
			if (o.key === "skill" || o.key === "gold") {
				const key = o.tier || o.amount;
				const h = hist[o.key];
				h[key] = (h[key] || 0) + 1;
			}
		}
		// 3/6 可区分三种治疗量，2/6 则会触发强制保底。
		const heal = offer(run({ hpMax: 6 }), type).find(o => o.key === "heal");
		if (heal) hist.heal[heal.amount] = (hist.heal[heal.amount] || 0) + 1;
		if (i < 100) {
			const picked = opts[i % 3];
			assert.ok(claimReward(a, picked, null, picked.pairs?.[0]));
			if (picked.key in a.bonuses) assert.equal(a.bonuses[picked.key], 1);
			assert.equal(claimReward(a, picked), false);
		}
	}
	assert.equal(reached.size, 60);
	const elite = type === "elite";
	const expected = elite ? [.2597,.2328,.2328,.3368,1,.2328,.1775,.5276] : [.4062,.1732,.2368,.3257,.6122,.3535,.2969,.5956];
	categories.forEach((key, i) => near(counts[key] / trials, expected[i]));
	for (const [key, weights] of Object.entries({
		skill: elite ? { common: 15, excellent: 55, strong: 30 } : { common: 60, excellent: 30, strong: 10 },
		gold: elite ? { 100: 35, 150: 45, 200: 20 } : { 50: 40, 100: 45, 150: 15 },
		heal: elite ? { 1: 10, 2: 50, 3: 40 } : { 1: 50, 2: 40, 3: 10 },
	})) {
		const total = Object.values(hist[key]).reduce((a, b) => a + b, 0);
		console.log(type, key, hist[key]);
		for (const [value, weight] of Object.entries(weights)) near(hist[key][value] / total, weight / 100);
	}
	console.log(type, trials, categories.map(key => key + " " + (100 * counts[key] / trials).toFixed(2) + "%").join(" / "));
}
console.log("PASS 战后抽样、八类奖励、三重保底、残血、上限、重复过滤、存档与领取");
