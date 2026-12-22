import assert from "node:assert/strict";
import { BAL } from "../游戏/resources/app/src/pts/balance.js";
import { genMap } from "../游戏/resources/app/src/pts/map/gen.js";
import { lateShopDue, resolveLateShop } from "../游戏/resources/app/src/pts/shop.js";
import { drawEvent, eventCount, eventById, applyEventOption } from "../游戏/resources/app/src/pts/events.js";
const run = {skills:[], heroSkills:[], hp:4, hpMax:4, bonuses:{}, gold:60};
const state = {...run, cur:{l:12,c:0}, layers:genMap(5,BAL).layers};
state.layers[12][0].type = "rest";
for (const key of ["pending","deckEdit","eventPending","rewardPending","shopInv","chestOffer"]) {
	assert.equal(lateShopDue({...state,[key]:{}}),false);
}
assert.equal(lateShopDue({...state,cur:{l:11,c:0}}),false);
assert.ok(resolveLateShop(state,true,null,()=>0.1));
assert.equal(state.shopInv.items.length,6);
state.shopInv = null;
assert.equal(resolveLateShop(structuredClone(state),true),false);
const skip = {...state,lateShopDone:false};
assert.ok(resolveLateShop(skip,false));
assert.equal(lateShopDue(skip),false);
state.layers[12][0].type = "shop";
assert.equal(lateShopDue({...state,lateShopDone:false}),false);

let history = {};
for (let j=0; j<3; j++) {
	const ids = new Set();
	for (let i=0; i<eventCount(); i++) {
		history = structuredClone(history);
		ids.add(drawEvent(history,()=>0).id);
	}
	assert.equal(ids.size,eventCount());
}
applyEventOption(run,eventById("refugee"),"take");
assert.deepEqual([run.hp,run.gold],[2,140]);
applyEventOption(run,eventById("refugee"),"take");
assert.deepEqual([run.hp,run.gold],[2,140]);

const combat = n => n.type==="battle" || n.type==="elite";
for (let seed=1;seed<=1000;seed++) {
	const {layers,edges}=genMap(seed,BAL);
	const streak=new Map();
	for (let l=0;l<14;l++) for (const a of layers[l]) {
		const n=combat(a)?(streak.get(a)||0)+1:0;
		const next=layers[l+1], out=next.filter(b=>edges.includes([l,a.c,b.c].join(",")));
		if(n>=3 && out.length===1 && out.every(combat)){
			assert.ok(!next.some(b=>!combat(b)&&Math.abs(a.col-b.col)<=BAL.map.maxSlope));
		}
		if(n>=4 && out.every(combat))assert.ok(out.every(b=>b.type==="elite"));
		for (const b of out) streak.set(b,Math.max(n,streak.get(b)||0));
	}
}
console.log("PASS 第13层进店防重、三轮事件池、流民代价、1000 张地图的连战出口");
