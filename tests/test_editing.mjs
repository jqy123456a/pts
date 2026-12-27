import assert from "node:assert/strict";
import { preparePairs, choosePair, migrateDeck, startEdit } from "../游戏/resources/app/src/pts/editing.js";
import { buyService, serviceQuote } from "../游戏/resources/app/src/pts/shop.js";
import { applyEventOption, eventById } from "../游戏/resources/app/src/pts/events.js";
import { prepareReward, claimReward } from "../游戏/resources/app/src/pts/reward.js";

const catalog = [["club",1,"sha"],["heart",2,"sha","fire"],["club",3,"sha","thunder"],
	["diamond",4,"zhuge"],["heart",5,"lebu"],["heart",7,"wuzhong"],["club",8,"sha"]];
const original = Object.freeze(Array(161).fill("sha|diamond|12|fire"));
const state = { deck:[], shopInv:{}, gold:9900, deckEdit:{key:"remove",paid:100}, rewardPending:{options:[{key:"remove",amount:5}]} };
migrateDeck(state,original);
assert.equal(state.gold,10000);
assert.equal(state.deckEdit,null);
assert.deepEqual(state.rewardPending.options,[{key:"transform",amount:1}]);
assert.ok(buyService(state, serviceQuote(state)));
assert.equal(state.gold,9940);
assert.ok(!buyService(state,serviceQuote(state)));
preparePairs(state,catalog,()=>0);
assert.equal(state.deckEdit.pairs.length,3);
const pair = state.deckEdit.pairs[0];
assert.deepEqual(pair,{from:"sha",to:"sha|fire"});
preparePairs(state,catalog,()=>assert.fail("读档重抽"));
assert.ok(choosePair(state,pair));
assert.ok(!choosePair(state,pair));
assert.deepEqual(state.conversions,[pair]);
assert.equal(state.deck,original);
assert.ok(startEdit(state));
preparePairs(state,catalog,()=>0);
assert.deepEqual(state.deckEdit.pairs[0],{from:"sha",to:"sha|thunder"});
assert.ok(choosePair(state,null));
assert.equal(state.conversions.length,1);
assert.equal(serviceQuote(state).price,80);
for (const type of ["battle","elite"]) {
	const s = {hp:4,hpMax:4,skills:[],heroSkills:[],deck:["sha","shan","tao","jiu"],rewardHistory:{withoutDeck:3},rewardPending:{type}};
	prepareReward(s,null,()=>.9999);
	const reward = s.rewardPending.options.find(o=>o.key==="transform");
	assert.equal(claimReward(s,reward),false);
	assert.ok(claimReward(s,reward,null,reward.pairs[0]));
	assert.deepEqual(s.conversions,[reward.pairs[0]]);
	assert.ok(!s.deckEdit);
	assert.equal(s.rewardHistory.withoutDeck,0);
}
for (const [id,key] of [["recruit","pay"],["refugee","give"],["hermit","gift"],["arsenal","upgrade"]]) {
	const s = {deck:original,gold:200};
	applyEventOption(s,eventById(id),key);
	assert.equal(s.deckEdit.key,"transform");
	assert.equal(s.deck,original);
}
console.log("PASS 共享牌堆旧档、转化技三选一、去重、属性杀、商店、事件与奖励保底");
