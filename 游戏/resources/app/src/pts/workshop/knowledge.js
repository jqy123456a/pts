// 只加载数据。原版定义供检索、阅读与复制，不进入 lib.skill。
async function load(file){
	const response=await fetch(new URL("./knowledge/"+file+".json",import.meta.url),{redirect:"error"});
	if(!response.ok) throw Error("无法读取原版资料库，请检查本地文件");
	return response.json();
}
const status={same:"定义一致",changed:"定义有差异",missing:"本包缺少同名定义"};
export async function originalLibrary(){
	const {info,rows}=await load("index");
	if(info.schema!==1 || info.skills!==rows.length) throw Error("原版资料库版本或数量异常");
	const known=new Set(rows.map(r=>r.id));
	for(const r of rows){
		r.original=true;
		r.text=r.text.replace(/<[^>]*>/g,"");
		r.index=[r.name,r.id,r.pack,r.text,r.variant,r.people,...r.keys,...r.events,...r.api,...r.flags,...r.deps,...r.helpers,...r.subs,status[r.match]].join(" ").toLowerCase();
		r.summary=[
			r.pack+" · 第 "+r.line+" 行 · "+status[r.match],
			r.events.length && "事件 "+r.events.join("、"),
			r.flags.length && "字段 "+r.flags.join("、"),
			r.api.length && "接口 "+r.api.join("、"),
			r.subs.length && "内嵌子技能 "+r.subs.join("、"),
			r.helpers.length && "可能引用包内变量 "+r.helpers.join("、"),
			r.deps.length && "可能依赖 "+r.deps.map(k=>known.has(k)?k:k+"（待核对）").join("、"),
			r.variant && "消耗金币时 "+r.variant,
			r.dynamic && "含动态说明，展开可查看表达式"
		].filter(Boolean).join(" ｜ ");
	}
	return {info,rows};
}

let lastPack;
export async function originalSource(row){
	if(!/^\w+$/.test(row.pack)) throw Error("武将包名称异常");
	if(lastPack?.name!==row.pack) lastPack={name:row.pack,data:await load("pack_"+row.pack)};
	const {source,descriptions}=lastPack.data;
	const raw=source.slice(row.offset,row.end);
	const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw));
	if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("")!==row.hash) throw Error("源码与索引不一致，请重新构建资料库");
	return {code:"skill = "+raw+";",origin:"原版 character/"+row.pack+"/skill.js:"+row.line,
		dynamicText:row.dynamic?descriptions[row.id]:""};
}
