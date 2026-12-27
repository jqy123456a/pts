import assert from "node:assert/strict";
import cycleModule from "../tools/skill_knowledge/battle_cycle.cjs";
import {skillNotes} from "../游戏/resources/app/src/pts/workshop/skill_notes.js";
const {cycle}=cycleModule;
const task={
 source:"first",scenario:"draw",
 check:source=>({issues:[],fixed:source}),
 run:async(mode,source)=>({cards:mode==="original"||source==="good"?2:0})
};
const repaired=await cycle({...task,repair:f=>{
 assert.deepEqual(f.differences,[{field:"cards",expected:2,actual:0}]);
 assert.ok(!("source" in f));
 return "good";
}});
assert.equal(repaired.passed,true);
assert.equal(repaired.attempts.length,2);
const local=await cycle({...task,check:()=>({issues:[],fixed:"good"}),repair:()=>assert.fail()});
assert.equal(local.passed,true);
assert.equal((await cycle({...task,repair:()=>"first"})).attempts.length,1);
await assert.rejects(cycle({...task,run:()=>({hp:4})}),/invalid control/);
for(const code of ["HOST","FORMAT","SYNTAX","SIZE"]){
 const stopped=await cycle({...task,check:()=>({issues:[{code}]}),run:mode=>{
  assert.notEqual(mode,"candidate");return {hp:mode==="original"?2:1}
 },repair:()=>assert.fail()});
 assert.equal(stopped.passed,false);
}
const timeout=await cycle({...task,run:mode=>{
 if(mode==="candidate")throw Object.assign(Error("private"),{code:"TIMEOUT"});
 return task.run(mode);
}});
assert.equal(timeout.attempts[0].error,"TIMEOUT");
assert.ok(!JSON.stringify(timeout).includes("private"));
assert.ok(skillNotes("获得其余牌").some(n=>n.topic==="剩余实体牌"));
assert.ok(skillNotes("分配牌").some(n=>n.topic==="选牌结果传递"));
console.log("PASS 实战差异、回修、阻断、超时和对照");
