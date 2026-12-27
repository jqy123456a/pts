// 生成开发用检索数据。只读当前发行包，未加载游戏和用户扩展。
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {collect}=require("../build_skill_index.cjs");
const app=path.resolve(__dirname,"../../游戏/resources/app");
const ts=require(path.join(app,"node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/lib/typescript.js"));
const {info,rows}=collect(app,true);
const old=require(path.join(app,"src/pts/workshop/knowledge/index.json"));
const baseline=new Map(old.rows.map(r=>[r.id,r]));
const unique=new Set(),usage=new Map(),timings=new Set();
const normalize=key=>key.replace(/^(source|target)\./,"player.").replace(/^trigger\./,"event.");
for(const row of rows){
	if(unique.has(row.id)) throw Error("重复 ID "+row.id);
	unique.add(row.id);
	delete row.match;
	row.originalPack=baseline.get(row.id)?.pack || null;
	for(const t of row.events) timings.add(t);
	for(const a of row.api){
		const key=normalize(a);
		if(!usage.has(key)) usage.set(key,new Set());
		usage.get(key).add(row.id);
	}
}
const methods={};
for(const [prefix,type,file] of [
	["player","Player","library/element/player.js"],["event","GameEvent","library/element/gameEvent.js"],
	["game","Game","game/index.js"],["get","Get","get/index.js"]
]){
	const source=fs.readFileSync(path.join(app,"noname",file),"utf8").replace(/\r\n?/g,"\n");
	const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
	if(tree.parseDiagnostics.length) throw Error(file);
	const cls=tree.statements.find(d=>ts.isClassDeclaration(d)&&d.name?.text===type);
	for(const m of cls.members){
		const key=prefix+"."+m.name?.text;
		if(!usage.has(key)||!ts.isMethodDeclaration(m)||!m.body) continue;
		const start=m.getStart();
		methods[key]={file:"noname/"+file,line:tree.getLineAndCharacterOfPosition(start).line+1,
			signature:source.slice(start,m.body.getStart()).trim(),examples:[...usage.get(key)].slice(0,5),
			calls:usage.get(key).size,hash:crypto.createHash("sha256").update(m.getText()).digest("hex")};
	}
}
const stats={version:info.current,original:old.info.original,packs:info.packs,definitions:rows.length,
	paired:info.paired,owned:rows.filter(r=>r.keys.length).length,ownedMissing:rows.filter(r=>r.keys.length&&!r.text).map(r=>r.id),
	linked:rows.filter(r=>r.originalPack).length,methods:Object.keys(methods).length,timings:timings.size};
const dest=path.join(app,"src/pts/workshop/current.json");
fs.writeFileSync(dest,JSON.stringify({stats,methods,rows})+"\n");
console.log(stats);
