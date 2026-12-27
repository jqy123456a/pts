import assert from "node:assert/strict";
import { restAtCamp, campOpening, healAfterElite } from "../游戏/resources/app/src/pts/supply.js";
import { BAL } from "../游戏/resources/app/src/pts/balance.js";
import { genMap } from "../游戏/resources/app/src/pts/map/gen.js";
import { prepareReward } from "../游戏/resources/app/src/pts/reward.js";

for (let l=1;l<=13;l++) {
	const wounded={hp:1,hpMax:5,gold:80};
	assert.deepEqual(restAtCamp(wounded,l),{heal:3});
	assert.deepEqual(wounded,{hp:4,hpMax:5,gold:80});
	const full={hp:5,hpMax:5,gold:80};
	restAtCamp(full,l);
	assert.equal(full.gold,l===13?80:105);
	assert.equal(campOpening(full,{type:"boss"}),l===13?1:0);
	assert.equal(campOpening(full,{type:"elite"}),0);
}
for (const hp of [1,2,3,4]) {
	const s={hp,hpMax:4,heroSkills:[],skills:[],rewardPending:{type:"elite"}};
	assert.equal(healAfterElite(s,"elite",12),0);
	assert.equal(healAfterElite(s,"battle",13),0);
	assert.equal(healAfterElite(s,"boss",14),0);
	assert.equal(healAfterElite(s,"elite",13),hp===4?0:1);
	prepareReward(s,null,()=>0);
	assert.equal(s.rewardPending.options.some(o=>o.key==="heal"),hp===1);
}
// 检查每个单出口的合法替代项，不能靠增加第五场连续战斗绕开精英。
for (let seed=1;seed<=1000;seed++) {
	const {layers,edges}=genMap(seed,BAL);
	const out=(l,a)=>layers[l+1].filter(b=>edges.includes([l,a.c,b.c].join(",")));
	const fight=a=>["elite","battle"].includes(a.type);
	const head=new Map(),tail=new Map();
	for(let l=13;l>=0;l--) for(const a of layers[l]){
		tail.set(a,fight(a)?1+Math.max(...out(l,a).map(b=>tail.get(b)||0)):0);
	}
	for(let l=0;l<=12;l++) for(const a of layers[l]){
		const exits=out(l,a), n=fight(a)?(head.get(a)||0)+1:0;
		assert.ok(exits.length>=1&&exits.length<=2);
		if(l===12) assert.ok(exits.some(b=>b.type==="rest"));
		if(exits.length===1&&(exits[0].type==="elite"||l===12)){
			assert.ok(!layers[l+1].some(b=>b.type!==exits[0].type&&Math.abs(a.col-b.col)<=1&&
				(!fight(b)||n+tail.get(b)<=4)));
		}
		for(const b of exits)head.set(b,Math.max(n,head.get(b)||0));
	}
}
console.log("PASS 1000 张地图替代出口、篝火分层、首领补给和精英回血后保底");
