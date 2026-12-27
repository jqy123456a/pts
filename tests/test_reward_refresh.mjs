import assert from "node:assert/strict";
import { prepareReward, refreshReward, canRefreshReward, claimReward, initRewards, deckTypes } from "../游戏/resources/app/src/pts/reward.js";

const make = () => ({
	hp:2, hpMax:4, gold:123, heroSkills:[], skills:[],
	deck:["sha|spade|7","shan|diamond|2","sha|heart|4|fire","tao|heart|7","sha|spade|1|thunder"],
	rewardHistory:{withoutSkill:2,withoutStrong:4,withoutDeck:3,earlyDraw:"done"},
	rewardPending:{type:"battle",baseGold:100},
});
const low = () => 0, high = () => .99999;
// 旧档原封保留，主动刷新后才执行新的回复保护。
for (const hp of [3,2]) {
	const a = make();
	a.hp = hp;
	a.rewardHistory = {};
	a.rewardPending = {type:"elite", options:[
		{key:"skill",tier:"common",id:"mashu"}, {key:"heal",amount:1}, {key:"maxHp",amount:1},
	]};
	const saved = structuredClone(a.rewardPending);
	prepareReward(a,null,()=>assert.fail("不应替换旧档已展示的回复"));
	assert.deepEqual(a.rewardPending,saved);
	const rolls = hp === 3 ? [.4,.44,.28] : [.43];
	assert.ok(refreshReward(a,null,()=>rolls.shift() ?? 0));
	const options = a.rewardPending.options;
	assert.ok(options.some(o=>o.key==="maxHp"));
	assert.equal(options.find(o=>o.key==="heal")?.amount ?? 0,hp===3 ? 0 : 2);
	assert.equal(a.rewardHistory.refreshes,1);
}
const s = make();
assert.deepEqual(deckTypes(s.deck),["sha","shan","sha|fire","tao","sha|thunder"]);
prepareReward(s,null,low);
const old = s.rewardPending.options;
assert.ok(refreshReward(s,null,high));
assert.equal(s.gold,123);
assert.equal(s.rewardPending.baseGold,100);
assert.equal(claimReward(s,old[0]),false);
assert.equal(refreshReward(s,null,low),false);
const resumed = structuredClone(s);
prepareReward(resumed,null,()=>assert.fail("读档重抽"));
assert.deepEqual(resumed,s);
assert.equal(canRefreshReward(resumed),false);
const [heal,skill,transform] = resumed.rewardPending.options;
assert.deepEqual([heal.key,skill.tier,transform.key],["heal","strong","transform"]);
assert.notEqual(skill.id,old[1].id);
assert.equal(transform.pairs.length,3);
assert.equal(claimReward(resumed,transform,null,old[2].pairs[0]),false);
assert.ok(claimReward(resumed,null));
assert.equal(claimReward(resumed,null),false);
assert.equal(resumed.gold,143);
assert.equal(resumed.rewardHistory.refreshes,1);
assert.equal(resumed.rewardHistory.withoutStrong,0);
resumed.rewardPending={type:"elite"};
prepareReward(resumed,null,low);
assert.ok(refreshReward(resumed,null,low));
assert.equal(resumed.rewardHistory.withoutDeck,1);
assert.equal(resumed.rewardHistory.withoutStrong,1);
assert.ok(claimReward(resumed,null));
assert.equal(resumed.gold,183);
resumed.rewardPending={type:"battle"};
prepareReward(resumed,null,low);
assert.equal(refreshReward(resumed,null,high),false);
assert.equal(resumed.rewardHistory.refreshes,2);

const early = make();
early.rewardHistory={earlyDraw:"second"};
early.rewardPending.type="elite";
prepareReward(early,null,high);
assert.ok(refreshReward(early,null,high));
assert.deepEqual(early.rewardPending.options.map(o=>o.key),["heal","skill","draw"]);
assert.equal(early.rewardHistory.withoutDeck,1);
const same = make();
same.rewardHistory={earlyDraw:"done"};
same.hp=6;
same.hpMax=6;
same.bonuses={opening:3,draw:1,sha:1};
same.deck=[];
prepareReward(same,{skill:{}},low);
const snapshot=structuredClone(same);
assert.equal(refreshReward(same,{skill:{}},low),false);
assert.deepEqual(same,snapshot);
const legacy = make();
legacy.rewardPending.options=[{key:"transform",amount:1},{key:"skill",tier:"strong",id:"wushuang"},{key:"heal",amount:1}];
legacy.rewardHistory={};
initRewards(legacy);
prepareReward(legacy,null,low);
assert.ok(refreshReward(legacy,null,high));
assert.equal(legacy.rewardPending.options.find(o=>o.key==="skill").tier,"strong");
assert.equal(legacy.rewardHistory.refreshes,1);
console.log("PASS 战后刷新、双重限次、旧档预览、保底、过期按钮和跳过补偿");
