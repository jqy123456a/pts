// Re-run the archived answers only. No network generation, no external input.
const assert = require("node:assert/strict");
const {promisify} = require("node:util");
const execFile = promisify(require("node:child_process").execFile);
const {matrix} = require("../../tools/skill_knowledge/battle_cycle.cjs");
const {rows} = require("../skill_vm/third_samples.json");
const {parser} = require("@lezer/javascript");
const {diagnose} = require("../../游戏/resources/app/src/pts/workshop/diagnostics.js");
const worker = require.resolve("./battle_cycle.cjs");

async function replay(i) {
 const row = rows[i], record = row.record;
 const scenes = record.controls.map(c=>c.scene);
 const result = await matrix({
  source:row.source, scenes,
  check:code=>diagnose(code,parser,{description:row.text}),
  repair:({base})=>{
   assert.deepEqual(base,record.attempts[0]);
   return row.revision;
  },
  async run(kind,scene,code){
   const mode = kind!=="candidate"?kind:code===row.source?"source":code===row.revision?"revision":null;
   if(!mode)throw Object.assign(Error("unapproved"),{code:"UNAPPROVED"});
   const j=scenes.indexOf(scene);
   const {stdout}=await execFile(process.execPath,[worker,"matrix-worker",String(i),mode,String(j)],
    {timeout:50000,windowsHide:true}).catch(error=>{
     console.error("worker failed",i,mode,j,error.message);throw error;
    });
   return JSON.parse(stdout);
  }
 });
 assert.deepEqual(result,record,row.name+" 的实测与存档不符");
 console.log("PASS",i,row.name,result.attempts[0].passed.length,"=>",result.attempts.at(-1).passed.length);
}

async function main(){
 const selected=process.argv.slice(2).map(Number);
 const queue=selected.length?selected:rows.map((_,i)=>i);
 assert.ok(queue.every(i=>Number.isInteger(i)&&rows[i]));
 const failures=[];
 async function next(){
  while(queue.length){
   const i=queue.shift();
   try{await replay(i)}catch(e){console.error(i,e);failures.push(i)}
  }
 }
 await Promise.all([next(),next(),next()]);
 assert.deepEqual(failures,[]);
}
main().catch(e=>{console.error(e);process.exitCode=1});
