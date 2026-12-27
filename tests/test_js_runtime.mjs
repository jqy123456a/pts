import assert from "node:assert/strict";
import {checkOutput,sample,fingerprint,validateName} from "../游戏/resources/app/src/pts/workshop/sandbox.js";
const meta={role:"player",when:"phaseDrawBegin2",forced:true,limited:false,awake:false};
const action={meta,ok:true,actions:[["extra",2],["draw",1]]};
assert.deepEqual(checkOutput(action,sample),action);
assert.throws(()=>checkOutput(action,{...sample,fixed:true}));
assert.throws(()=>checkOutput({...action,ok:false},sample));
for(const invalid of [{when:"gameStart"},{role:"global"},{role:"source"},{awake:true,limited:true},{forced:1}]){
	assert.throws(()=>checkOutput({...action,meta:{...meta,...invalid}},sample));
}
for(const actions of [[["draw",-1]],[["draw",1.1]],[["draw",NaN]],[["armor",6]],
	[["constructor",2]],[["draw","3"]],[["draw",5],["armor",5],["recover",1]],Array(5).fill(["draw",1])]){
	assert.throws(()=>checkOutput({meta,ok:true,actions},sample));
}
const selection={targetCount:2,discardCount:1,zone:"h"};
const context={...sample,cards:[{zone:"h"}],targets:[{},{}]};
const combo={meta:{...meta,selection},ok:true,actions:[["damage",1,0],["damage",1,1],["guanxing",3],["bottom",1]]};
assert.deepEqual(checkOutput(combo,context),combo);
for(const patch of [{cards:[]},{cards:[{zone:"e"}]},{targets:[{}]},{filterOnly:true}])
	assert.throws(()=>checkOutput(combo,{...context,...patch}));
for(const patch of [{targetCount:4},{targetCount:"2"},{discardCount:-1},{discardCount:1.5},{zone:"j"}])
	assert.throws(()=>checkOutput({...combo,meta:{...meta,selection:{...selection,...patch}}},context));
for(const bad of [["damage",1],["damage",1,-1],["draw",1,2],["recover",1,0.5],["bottom",2,0],["guanxing",6],["pile",1]])
	assert.throws(()=>checkOutput({...combo,actions:[bad]},context));
assert.throws(()=>validateName("<script>"));
const original={id:"a",version:1,name:"试技",text:"准备",code:"skill={}"};
for(const change of [{version:2},{code:"other"},{id:"b"},{text:"changed"},{name:"改"}])
	assert.notEqual(await fingerprint(original),await fingerprint({...original,...change}));
console.log("PASS JS 效果边界、事件范围、版本内容校验与名称规则");
