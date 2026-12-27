// 只读离线检索，不执行技能或发送网络请求。
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto");
const {createRetriever}=require("../../游戏/resources/app/src/pts/workshop/retrieval.js");
const {search,plan}=createRetriever(require("../../游戏/resources/app/src/pts/workshop/current.json"));
function source(row){
	if(!/^\w+$/.test(row.pack)) throw Error("包名异常");
	const file="character/"+row.pack+".js";
	const raw=fs.readFileSync(path.resolve(__dirname,"../../游戏/resources/app",file),"utf8").replace(/\r\n?/g,"\n").slice(row.offset,row.end);
	if(createHash("sha256").update(raw).digest("hex")!==row.hash) throw Error(row.id+" 定义与索引不一致，请重新构建");
	return {file,line:row.line,code:"skill = "+raw+";"};
}
function context(query,budget){
	const packet=plan(query,budget);
	packet.references=packet.references.map(({offset,end,hash,...ref})=>({...ref,...source({pack:ref.file.split("/")[1].split(".")[0],offset,end,hash,line:ref.line})}));
	return packet;
}
module.exports={search,context,source};
if(require.main===module){
	const args=process.argv.slice(2),full=args[0]==="--context";
	if(full) args.shift();
	const query=args.join(" ").trim();
	if(!query) throw Error("请提供技能名、ID 或需求描述");
	if(full) console.log(JSON.stringify(context(query),null,2));
	else for(const {row:r,targets} of search(query)) console.log(r.name+" ["+r.id+"] "+r.pack+".js:"+r.line+" "+targets.join("、")+"\n"+r.text+"\n");
}
