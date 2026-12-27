"use strict";
// Run from the project root. Reads files and resolves dependencies without loading project code.
const fs = require("node:fs");
const path = require("node:path");
const {createRequire} = require("node:module");
const root = process.cwd();
const resolve = createRequire(path.join(root,"preflight.cjs")).resolve;
const W="游戏/resources/app/src/pts/workshop/";
const lab="文档/02-项目管理/外部Agent原创技能盲测/";
const required=["README.md","tests/run.cjs","tests/test_battle_cycle.mjs","tests/test_battle_matrix.mjs",
 "tests/test_original.mjs","tests/test_skill_retrieval.mjs",
 ...["assistant","source_editor","skill_diagnostics","js_vm","js_skill","js_actions","native_lab","knowledge","workshop","custom_hero","recovery","original","battle_matrix"].map(s=>"tests/browser/"+s+".cjs"),
 ...["query","battle_cycle","auto_repair"].map(s=>"tools/skill_knowledge/"+s+".cjs"),
 ...["assistant","code_editor","deepseek","diagnostics","retrieval","skill_notes","ui","sandbox","skill_worker","runtime","storage","skills","hero_editor"].map(s=>W+s+".js"),W+"current.json"];
const exists=f=>{try {return fs.statSync(path.join(root,f)).isFile()}catch{return false}};
let missing=0;
for(const f of required)if(!exists(f)){console.log("MISSING",f); missing++}
console.log("Node",process.version,"files",required.length-missing,"/",required.length);
if(exists(W+"current.json")){
 try{
  const data=JSON.parse(fs.readFileSync(path.join(root,W+"current.json"),"utf8"));
  if(!Array.isArray(data.rows)||!data.rows.length)throw Error("empty rows");
  console.log("Knowledge",data.stats?.version??"unknown",data.rows.length);
 }catch{console.log("INVALID current.json"); missing++}
}
for(const mod of ["playwright-core","@lezer/javascript"]){
 try{resolve(mod);console.log("RESOLVED",mod)}
 catch{missing++;console.log("NOT RESOLVED",mod)}
}
for(const f of ["本轮验收/run.cjs","本轮验收/验收报告.md","我的作答/repair-1/pts_lab_02.js","我的作答/repair-1/pts_lab_10.js"])
 console.log(exists(lab+f)?"FOUND":"OPTIONAL MISSING",f);
console.log("File and module checks only. Browser launch and tests still required.");
if(missing)process.exitCode=1;
