import assert from "node:assert/strict";
import { draft } from "../游戏/resources/app/src/pts/workshop/storage.js";
import { rule,template,originals,compile,describe,simulate,timings,conditions,optionsFor } from "../游戏/resources/app/src/pts/workshop/rules.js";

const base={...template(),enabled:true}, name="测试技";
const old={kind:"skill",name,text:"<b>旧稿</b>"};
assert.deepEqual(draft(old),old);
for(const invalid of [{effect:"constructor"},{condition:"__proto__"},{when:"phaseEnd"},{when:"active",optional:true},
	{amount:1.5},{amount:-1},{amount:6},{amount:NaN},{schema:2},{enabled:1},{effect:"recover",condition:"healthy"},
	{content:"game.reload()"},{filter:()=>true},{when:"phaseDrawBegin2",effect:"armor"}])
	assert.throws(()=>draft({...old,skill:{...base,...invalid}}));
assert.throws(()=>rule(base,"<img>"));
assert.throws(()=>template("unknown"));
assert.throws(()=>rule(JSON.parse('{"__proto__":1}'),name));
const sample={hp:2,hand:1,armor:0,fixed:false};
const expected={yingzi:"摸牌数 2 → 3",biyue:"手牌 1 → 2",jizhi:"手牌 1 → 2",mashu:"距离 6 → 5",feiying:"距离 6 → 7",paoxiao:"杀的次数 1 → 不限"};
for(const id of Object.keys(originals)) assert.equal(await simulate(template(id),name,sample),expected[id]);
const trick=compile(template("jizhi"),name,c=>c.type);
assert.equal(trick.filter({card:{isCard:false,type:"trick"}}),false);
assert.equal(trick.filter({card:{isCard:true,type:"delay"}}),false);
assert.equal(compile(template("yingzi"),name).filter({numFixed:true}),false);
assert.equal(compile({...base,when:"sha"},name).filter({card:{name:"shan"}}),false);
assert.equal(compile({...base,when:"active"},name).usable,1);
assert.deepEqual(compile({...base,when:"damageSource"},name).trigger,{source:"damageSource"});
assert.equal(await simulate({...base,effect:"recover",amount:5},name,sample),"体力 2 → 4");
let count=0;
for(const when of Object.keys(timings)) for(const condition of Object.keys(conditions))
for(const effect of Object.keys(optionsFor(when))) for(const optional of [false,true]){
	if(when==="mod" && condition!=="always" || optional && ["active","mod"].includes(when) || effect==="recover" && condition==="healthy") continue;
	const item=rule({...base,when,condition,effect,optional},name);
	assert.ok(!describe(item).includes("undefined"));
	for(const state of [sample,{hp:4,hand:0,armor:2,fixed:true}]) assert.ok(await simulate(item,name,state));
	count++;
}
console.log("PASS 技能字段校验、旧版草稿、原技副本、模拟规则组合",count);
