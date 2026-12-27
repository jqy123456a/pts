import {lib,get} from "noname";

// 只索引本次引擎实际注册的技能。没有翻译的内部技能也可用 ID 找到。
export function library() {
	const owners = new Map();
	for (const [key,hero] of Object.entries(lib.character)) {
		for (const id of (hero?.skills || []).flat()) {
			if (!owners.has(id)) owners.set(id,[]);
			owners.get(id).push(key);
		}
	}
	return Object.keys(lib.skill).map(id=>{
		const name=String(lib.translate[id] || id);
		const text=String(lib.translate[id+"_info"] || "").replace(/<[^>]*>/g,"");
		const keys=owners.get(id) || [];
		const people=keys.map(key=>lib.translate[key] || key).join("、");
		return {id,name,text,keys,people,index:[id,name,people,...keys,text].join(" ").toLowerCase()};
	});
}

export function search(rows,input) {
	const q=input.trim().toLowerCase();
	if (!q) return rows;
	const words=q.split(/\s+/);
	const exact=[],others=[];
	for (const r of rows) {
		if (r.id.toLowerCase()===q || r.name.toLowerCase()===q) exact.push(r);
		else if (words.every(word=>r.index.includes(word))) others.push(r);
	}
	return exact.concat(others);
}

// 用中文相邻字和技能名在本地排序，最多给模型提供三条参考。
export function related(rows,input) {
	const q=input.toLowerCase();
	const chunks=[...new Set(q.match(/[a-z0-9_]+|[\u3400-\u9fff]+/g) || [])];
	const tokens=new Set();
	for (const word of chunks) {
		if (/^[a-z0-9_]/.test(word)) tokens.add(word);
		else for(let i=1;i<word.length;i++) tokens.add(word.slice(i-1,i+1));
	}
	return rows.filter(r=>r.text && r.keys.length && !r.id.startsWith("ptsdiy_")).map(r=>{
		let score=q.includes(r.name) || chunks.includes(r.id) ? 100 : 0;
		for(const token of tokens) if(r.index.includes(token)) score++;
		return {r,score};
	}).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.r);
}

const files=new Map();
async function packSource(pack) {
	if(!files.has(pack)) files.set(pack,(async()=>{
		const response=await fetch("/character/"+pack+"/skill.js",{redirect:"error"});
		if(!response.ok) return new Map();
		const source=await response.text();
		const {parser}=await import("@lezer/javascript");
		const tree=parser.parse(source);
		const entries=new Map();
		for(const declaration of tree.topNode.getChildren("VariableDeclaration")){
			const object=declaration.getChild("ObjectExpression");
			if(!object || !/const\s+skills\s*=\s*$/.test(source.slice(declaration.from,object.from))) continue;
			for(const node of object.getChildren("Property")){
				const key=node.firstChild, value=node.lastChild;
				if(!key || value?.name!=="ObjectExpression") continue;
				const id=source.slice(key.from,key.to).replace(/^["']|["']$/g,"");
				entries.set(id,"skill = "+source.slice(value.from,value.to).replace(/\n\t/g,"\n")+";");
			}
		}
		return entries;
	})());
	return files.get(pack);
}

export async function sourceOf(row) {
	for (const [pack,characters] of Object.entries(lib.characterPack)) {
		if (!/^[a-zA-Z0-9_]+$/.test(pack) || !row.keys.some(k=>Object.hasOwn(characters,k))) continue;
		try {
			const code=(await packSource(pack)).get(row.id);
			if(code) return {code,origin:"character/"+pack+"/skill.js"};
		} catch { /* 未提供本地文件的扩展回退到引擎定义 */ }
	}
	const info=lib.skill[row.id];
	if(!info || typeof info!=="object") throw Error("未找到该技能定义");
	const parts=[];
	for (const [key,d] of Object.entries(Object.getOwnPropertyDescriptors(info))) {
		if (!d.enumerable || ["_priority","skill_id"].includes(key)) continue;
		if (d.get || d.set) {
			for(const fn of [d.get,d.set]) if(fn) parts.push(get.stringify(fn,1,true));
		} else {
			const method=typeof d.value==="function" && get.is.functionMethod(info,key);
			parts.push((method?"":JSON.stringify(key)+": ")+get.stringify(d.value,1,method));
		}
	}
	return {code:"skill = {\n    "+parts.join(",\n    ")+"\n};",origin:"引擎运行时定义，可能依赖其他技能或外部变量"};
}
