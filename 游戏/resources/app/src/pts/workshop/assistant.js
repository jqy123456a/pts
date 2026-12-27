import {createRetriever} from "./retrieval.js";
let catalog;
async function loadIndex(){
	const res=await fetch(new URL("./current.json",import.meta.url),{redirect:"error"});
	if(!res.ok) throw Error("本地技能索引不可用");
	return createRetriever(await res.json());
}
export async function matchSkills(query){
	catalog??=loadIndex().catch(e=>{catalog=null;throw e});
	return (await catalog).plan(query);
}
export async function materialize(packet,signal){
	const files=new Map();
	const references=await Promise.all(packet.references.map(async({offset,end,hash,...ref})=>{
		if(!/^character\/\w+\.js$/.test(ref.file)) throw Error("参考文件路径异常");
		if(!files.has(ref.file)) files.set(ref.file,fetch("/"+ref.file,{redirect:"error",signal}).then(async res=>{
			if(!res.ok) throw Error("读取参考文件失败");
			return (await res.text()).replace(/\r\n?/g,"\n");
		}));
		const raw=(await files.get(ref.file)).slice(offset,end);
		const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw));
		if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("")!==hash)
			throw Error(ref.id+" 源码与索引不符，已停止发送。请重建知识库");
		return {...ref,code:"skill = "+raw+";"};
	}));
	return {references,notes:packet.notes,interfaces:packet.interfaces,contracts:packet.contracts||[],version:packet.version};
}

// 按行比较。大块替换直接显示删增，避免长源码的平方级内存成本。
export function changes(before,after){
	const a=before.split("\n"),b=after.split("\n");
	let i=0,x=a.length,y=b.length;
	while(i<x && i<y && a[i]===b[i]) i++;
	while(x>i && y>i && a[x-1]===b[y-1]){x--;y--}
	const parts=[];
	if((x-i+1)*(y-i+1)>300000 || x-i>3000 || y-i>3000){
		return [["-",i+1,a.slice(i,x).join("\n")],["+",i+1,b.slice(i,y).join("\n")]];
	}
	const start=i,dp=Array.from({length:x-i+1},()=>new Uint16Array(y-i+1));
	for(let u=x-i-1;u>=0;u--) for(let v=y-i-1;v>=0;v--)
		dp[u][v]=a[start+u]===b[start+v]?1+dp[u+1][v+1]:Math.max(dp[u+1][v],dp[u][v+1]);
	let j=i;
	while(i<x || j<y){
		if(i<x && j<y && a[i]===b[j]){i++;j++}
		else if(j===y || i<x && dp[i-start+1][j-start]>=dp[i-start][j-start+1]) parts.push(["-",i+1,a[i++]]);
		else parts.push(["+",j+1,b[j++]]);
	}
	return parts;
}
