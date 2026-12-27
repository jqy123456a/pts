import assert from "node:assert/strict";
import { draft } from "../游戏/resources/app/src/pts/workshop/storage.js";
import { profile } from "../游戏/resources/app/src/pts/workshop/profile.js";

const hero={sex:"male",group:"qun",hp:2,maxHp:4,hujia:1,skills:["paoxiao"],enabled:true,img:""};
const old={kind:"hero",name:"旧武将",text:"记录"};
assert.deepEqual(draft(old),old);
assert.deepEqual(draft({...old,hero:{...hero,content:"无关字段"}}).hero,hero);
assert.equal(draft({...old,kind:"skill",hero}).hero,undefined);
for (const bad of [{hp:0},{maxHp:11},{hp:5},{hp:1.5},{hujia:-1},{hujia:6},{group:"constructor"},
	{sex:"other"},{skills:["paoxiao","paoxiao"]},{skills:[0]},{skills:Array.from("abcdefg")},
	{img:"data:image/svg+xml;base64,AAAA"},{img:"https://example.org/a.png"},{enabled:1}]) {
	assert.throws(()=>profile({...hero,...bad},"试将"));
}
for(const name of ["<b>武将</b>","名字".repeat(7),""]) assert.throws(()=>profile(hero,name));
assert.equal(profile({...hero,enabled:false},"<旧草稿>").enabled,false);
assert.equal(profile({...hero,hp:10,maxHp:10,hujia:5},"赵云·试").hp,10);
console.log("PASS 工坊武将旧稿、属性边界、立绘来源、技能重复、名称及字段白名单");
