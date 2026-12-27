import assert from "node:assert/strict";
import {mkdtemp,rm,readdir,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import cycle from "../tools/skill_knowledge/battle_cycle.cjs";
import transport from "../tools/skill_knowledge/auto_repair.cjs";
const {matrix,digest}=cycle;
const scenes=["basic","edge","cancel"];
const task={
 source:"first",scenes,limit:2,
 check:s=>({issues:s==="blocked"?[{code:"HOST"}]:[],fixed:s}),
 run:(kind,scene,s)=>({value:Number(kind==="original"||kind==="candidate"&&
  (s==="good"||s==="first"&&scene==="basic"||s==="regression"&&scene!=="basic"))})
};
const r=await matrix({...task,repair:({round,base})=>{
 assert.equal(base.hash,digest("first"));
 return round===1?"regression":"good";
}});
assert.deepEqual(r.attempts.map(a=>a.accepted),[true,false,true]);
assert.ok(r.passed);
assert.equal(r.best,digest("good"));
assert.ok(r.attempts.every(a=>a.observations.length===3));
assert.equal((await matrix({...task,repair:()=>"first"})).attempts.length,1);
assert.equal((await matrix({...task,repair:()=>"blocked"})).best,digest("first"));
await assert.rejects(matrix({...task,scenes:["a","a"]}),/distinct/);
await assert.rejects(matrix({...task,run:()=>({hp:3})}),/control/);
await assert.rejects(matrix({...task,limit:3}),/limit/);
const directory=await mkdtemp(join(tmpdir(),"pts-matrix-"));
try {
 const params={id:"trial",directory,timeout:25};
 const feedback={hash:digest("draft"),differences:[{field:"hp",expected:3,actual:4}]};
 assert.equal(await transport.offlineRepair(params)(feedback),null);
 const [file]=await readdir(directory);
 const {job}=JSON.parse(await readFile(join(directory,file),"utf8"));
 const resume=transport.offlineRepair({...params,resumeJob:job,timeout:1000});
 await writeFile(join(directory,job+".reply.js"),"skill = {};");
 assert.equal(await resume(feedback),"skill = {};");
 await assert.rejects(resume({...feedback,hash:"different"}),/stale/);
 await assert.rejects(transport.offlineRepair({...params,resumeJob:"../wrong"})(feedback),/invalid/);
} finally {await rm(directory,{recursive:true,force:true})}
console.log("PASS 多场景差异、拒绝回退、重试上限、超时恢复与旧任务隔离");
