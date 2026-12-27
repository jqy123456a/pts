import assert from "node:assert/strict";
import { bootGuard } from "../游戏/resources/app/src/pts/workshop/boot.js";
import { draft } from "../游戏/resources/app/src/pts/workshop/storage.js";

const values = new Map([["pts_run","原存档"],["pts_flow","battle"]]);
const storage = {
	getItem:key=>values.get(key) ?? null,
	setItem:(key,value)=>values.set(key,value),
	removeItem:key=>values.delete(key)
};
const first = bootGuard(storage);
assert.deepEqual(first.prepare([]),[]);
assert.equal(values.has("pts_workshop_boot"),false);
assert.deepEqual(first.prepare(["extension"]),["extension"]);
const recovery = bootGuard(storage);
assert.deepEqual(recovery.prepare(["extension"]),[]);
recovery.setSafe(false);
const second = bootGuard(storage);
second.prepare(["extension"]);
first.ready();
assert.ok(bootGuard(storage).reason);
second.ready();
assert.equal(bootGuard(storage).reason,"");
assert.deepEqual(bootGuard(storage,true).prepare(["test"]),[]);
second.saveBlocked(["a","a"]);
assert.deepEqual(bootGuard(storage).prepare(["a"]),[]);
const partial = bootGuard(storage);
assert.deepEqual(partial.prepare(["a","b"]),["b"]);
partial.protect("缺少武将");
assert.equal(values.has("pts_workshop_boot"),false);
values.set("pts_workshop_blocked","invalid");
values.set("pts_workshop_boot","stale");
const damaged = bootGuard(storage);
assert.ok(damaged.reason);
damaged.setSafe(false);
assert.equal(bootGuard(storage).reason,"");
assert.deepEqual(bootGuard(null).prepare(["a"]),[]);
assert.deepEqual(bootGuard({...storage,setItem(){throw Error()}}).prepare(["a"]),[]);
assert.equal(values.get("pts_run"),"原存档");
assert.equal(values.get("pts_flow"),"battle");
const input = {kind:"skill",name:" 勤学 ",text:"摸牌阶段多摸一张牌"};
assert.deepEqual(draft({...input,content:()=>true}),{...input,name:"勤学"});
for(const invalid of [{kind:"constructor"},{kind:"__proto__"},{name:" "},{name:"字".repeat(41)},{text:{}},{text:"字".repeat(12001)}]){
	assert.throws(()=>draft({...input,...invalid}));
}
console.log("PASS 工坊输入边界、启动标记、并发重启、损坏记录与只读存储");
