import assert from "node:assert/strict";
import { initRewards, prepareReward, claimReward } from "../游戏/resources/app/src/pts/reward.js";

const make = () => ({ hp:2, hpMax:4, skills:[], heroSkills:[], deck:["sha"] });
function offer(s, rng = () => .9999) {
	s.rewardPending = { type:"elite" };
	prepareReward(s, null, rng);
	return s.rewardPending.options.map(o => o.key);
}
const s = make();
assert.deepEqual(offer(s), ["heal","skill","transform"]);
claimReward(s,null);
const resumed = JSON.parse(JSON.stringify(s));
assert.deepEqual(offer(resumed), ["heal","skill","draw"]);
assert.equal(resumed.rewardHistory.withoutDeck,1);
const saved = JSON.stringify(resumed);
prepareReward(resumed,null,() => assert.fail("读档不应重抽"));
assert.equal(JSON.stringify(resumed),saved);
assert.ok(claimReward(resumed,resumed.rewardPending.options[2]));
assert.equal(resumed.bonuses.draw,1);
assert.ok(!offer(resumed).includes("draw"));
for (const key of ["draw","sha"]) {
	const a = make();
	const p = key === "draw" ? .15 : .30;
	assert.ok(offer(a,()=>p).includes(key));
	claimReward(a,null);
	assert.ok(!offer(a).includes("draw"));
	const b = make();
	offer(b);
	claimReward(b,null);
	b.bonuses[key] = 1;
	assert.ok(!offer(b).includes("draw"));
}
const old = { ...make(), layers:[[{type:"battle"}]], path:[{l:0,c:0}] };
initRewards(old);
assert.equal(old.rewardHistory.earlyDraw,"done");
console.log("PASS 开局保底、残血精英、跳过、属性上限、读档防重");
