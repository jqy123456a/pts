import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=file=>readFileSync(new URL("./skill_vm/original/"+file,import.meta.url),"utf8").replace(/\r\n/g,"\n");
const load=file=>JSON.parse(read(file));
const rows=load("spec.json"),drafts=load("drafts.json"),repaired=load("repaired.json");
const packets=load("packets.json"),record=load("results.json");
assert.equal(createHash("sha256").update(read("spec.json")).digest("hex"),"b7050e0b7e8ef5147b236b587d4a497d6646546d5cdf5295f9cff45fdc6c8651");
assert.equal(rows.length,12);
assert.equal(drafts.length,12);
assert.equal(packets.length,12);
assert.equal(new Set(rows.map(r=>r.id)).size,12);
for(const [i,row] of rows.entries()){
 assert.equal(row.text,packets[i].text);
 assert.deepEqual(Object.keys(packets[i]).sort(),["id","interfaces","name","notes","references","text"]);
 assert.equal(row.cases.length,12);
 assert.equal(new Set(row.cases.map(x=>JSON.stringify(x.setup))).size,12);
 for(const [j,c] of row.cases.entries()){
  assert.equal(c.split,j<8?"public":"hidden");
  for(const kind of ["draft",...(repaired[i]?["repaired"]:[])]){
   const matches=record[kind].filter(r=>r.i===i&&r.j===j);
   assert.equal(matches.length,1);
   assert.equal(matches[0].passed,true);
   assert.deepEqual(matches[0].actual,c.expected);
   assert.deepEqual(matches[0].problems,[]);
  }
 }
 for(const key of ["mutant","empty"]){
  const list=record[key].filter(r=>r.i===i);
  assert.equal(list.length,1);
  assert.equal(list[0].passed,false);
  assert.equal(rows[i].cases[list[0].j].split,"public");
  assert.ok(list[0].actual);
 }
}
assert.equal(record.draft.length,144);
assert.equal(record.repaired.length,48);
console.log("PASS 原创技能题包隔离、144 场计分、24 场反例与 48 场故障修复记录");
