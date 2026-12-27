import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import ts from "../游戏/resources/app/node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/lib/typescript.js";
const read=name=>JSON.parse(readFileSync(new URL("../游戏/resources/app/src/pts/workshop/knowledge/"+name+".json",import.meta.url)));
const {info,rows}=read("index");
const byId=new Map(rows.map(r=>[r.id,r]));
assert.equal(byId.size,info.skills);
assert.equal(rows.filter(r=>r.text).length,info.paired);
assert.equal(rows.filter(r=>r.dynamic).length,info.dynamic);
const packs=new Set(rows.map(r=>r.pack));
assert.equal(packs.size,info.packs);
for(const pack of packs){
	const {source,descriptions}=read("pack_"+pack);
	const tree=ts.createSourceFile("skill.js",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
	assert.equal(tree.parseDiagnostics.length,0,pack);
	const skills=tree.statements.flatMap(s=>s.declarationList?.declarations || []).find(d=>d.name.text==="skills").initializer;
	assert.equal(skills.properties.length,rows.filter(r=>r.pack===pack).length,pack);
	for(const prop of skills.properties){
		const id=prop.name.text,r=byId.get(id);
		assert.equal(r.pack,pack);
		const code=source.slice(r.offset,r.end);
		assert.equal(code,prop.initializer.getText(),id);
		assert.equal(createHash("sha256").update(code).digest("hex"),r.hash,id);
		assert.equal(r.line,tree.getLineAndCharacterOfPosition(r.offset).line+1);
		assert.equal(!!descriptions[id],r.dynamic);
		if(r.keys.length && id!=="yinka") assert.ok(r.text,id);
	}
}
assert.ok(byId.get("dczhizhe").helpers.includes("cards"));
assert.ok(!byId.get("clandaojie").helpers.includes("skills"));
assert.ok(byId.get("clangailan").events.includes("global.phaseBefore"));
assert.ok(!byId.get("clangailan").deps.includes("phaseBefore"));
assert.match(byId.get("yingzi").text,/摸/);
assert.ok(byId.get("yingzi").keys.includes("zhouyu"));
assert.ok(byId.get("yingzi").events.includes("player.phaseDrawBegin2"));
assert.ok(byId.get("paoxiao").flags.includes("mod"));
assert.ok(byId.get("olsuichong").variant.includes("金币"));
assert.ok(byId.get("olsbliwen").text.includes("③"));
assert.ok(rows.some(r=>r.deps.length && r.subs.length));
console.log("PASS 原版技能索引、完整定义、版本、动态描述和摘要",info.skills,info.paired);
