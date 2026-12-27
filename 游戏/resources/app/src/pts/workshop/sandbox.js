// Worker 只返回数据。主线程重新校验触发时机、技能属性、动作种类和总量。
const triggers=["phaseZhunbeiBegin","phaseDrawBegin2","phaseUseBegin","phaseJieshuBegin","damageEnd","useCard","useCardAfter"];
export const sample={id:"pts_probe",hp:3,maxHp:4,hand:2,armor:0,num:2,fixed:false,sex:"male",group:"shu",card:{name:"sha",type:"basic",isCard:true}};
const cases=[sample,{...sample,hp:4,hand:5,armor:2,card:{name:"wuzhong",type:"trick",isCard:true}},
	{...sample,hp:1,hand:0,card:{name:"shan",type:"basic",isCard:true}},
	{...sample,fixed:true,card:{name:"sha",type:"basic",isCard:false}}];
export function checkOutput(value,input){
	const {meta,ok,actions}=value;
	const {role,when,forced,limited,awake}=meta;
	if(!(role==="player" && triggers.includes(when) || role==="source" && when==="damageSource" || role==="active" && when==="phaseUse"))
		throw Error("不支持此触发时机");
	if(![forced,limited,awake,ok].every(v=>typeof v==="boolean") || (limited && awake) || (role==="active" && (awake || forced)))
		throw Error("技能属性异常");
	if(!Array.isArray(actions) || actions.length>4 || (!ok && actions.length)) throw Error("每次最多执行四项效果");
	const verified={role,when,forced,limited,awake};
	let count=0;
	if(meta.selection!==undefined){
		const {targetCount,discardCount,zone}=meta.selection;
		if(![targetCount,discardCount].every(n=>Number.isInteger(n) && n>=0 && n<=3) ||
			!["h","he"].includes(zone) || (!targetCount && !discardCount)) throw Error("选择参数无效");
		verified.selection={targetCount,discardCount,zone};
		count=targetCount;
		if(actions.length && (input.filterOnly || (input.targets?.length || 0)<count ||
			(input.cards || []).filter(c=>zone==="he" || c.zone==="h").length<discardCount)) throw Error("目标或代价不足");
	}
	let total=0;
	const safe=actions.map(action=>{
		if(!Array.isArray(action) || ![2,3].includes(action.length)) throw Error("动作格式错误");
		const [op,n,index]=action;
		const targeted=action.length===3;
		const operations=targeted ? ["damage","draw","armor","recover"] : ["draw","bottom","guanxing","recover","armor","extra"];
		if(!operations.includes(op) || !Number.isInteger(n) || n<1 || n>5) throw Error("效果不支持或数值超出 1 至 5");
		if(targeted && (!Number.isInteger(index) || index<0 || index>=count)) throw Error("目标越界");
		if(op==="extra" && (when!=="phaseDrawBegin2" || input.fixed)) throw Error("只能增加非固定摸牌阶段的摸牌数");
		total+=n;
		return targeted?[op,n,index]:[op,n];
	});
	if(total>10) throw Error("本次效果总量超过 10");
	return {meta:verified,ok,actions:safe};
}

function execute(code,samples,signal){
	signal?.throwIfAborted();
	if(typeof code!=="string" || !code.trim() || code.length>100000) throw Error("测试代码须为 1 至 10 万字符");
	return new Promise((resolve,reject)=>{
		const worker=new Worker(new URL("./skill_worker.js",import.meta.url),{type:"module"});
		const timer=setTimeout(()=>stop(Error("执行超时，测试线程已终止")),4000);
		const abort=()=>stop(signal.reason);
		signal?.addEventListener("abort",abort,{once:true});
		function stop(error,results){
			signal?.removeEventListener("abort",abort);
			clearTimeout(timer);
			worker.terminate();
			if(error) reject(error);
			else resolve(results);
		}
		worker.onerror=e=>{e.preventDefault();stop(Error("隔离环境无法启动或运行中断"));};
		worker.onmessage=({data})=>{
			try {
				if(data.error) throw Error(data.error);
				if(!Array.isArray(data.results) || data.results.length!==samples.length) throw Error("结果数量异常");
				stop(null,data.results.map((v,i)=>checkOutput(v,samples[i])));
			} catch(e){stop(e);}
		};
		worker.postMessage({code,samples});
	});
}

export async function probe(code,signal){
	const rows=await execute(code,cases.map(c=>({...c,
		targets:[1,2,3].map(i=>({hp:i,maxHp:4,hand:i,armor:0,sex:"male",group:"wei"})),
		cards:Array.from({length:Math.min(3,c.hand)},(_,i)=>({zone:"h",name:["sha","shan","tao"][i],suit:["spade","diamond","heart"][i],number:i+1,color:i?"red":"black",type:"basic"}))
	})),signal);
	const meta=rows[0].meta;
	if(rows.some(r=>JSON.stringify(r.meta)!==JSON.stringify(meta))) throw Error("各场景返回的定义不同");
	if(!rows.some(r=>r.ok && r.actions.length)) throw Error("四组测试均未产生受支持的效果，请检查条件和 content");
	const labels=["残血","满血有护甲","空手低体力","固定摸牌数"];
	const effects={damage:"伤害",bottom:"底摸",guanxing:"观星",draw:"摸牌",recover:"回复",armor:"护甲",extra:"额外摸牌"};
	const report=rows.map(({ok,actions},i)=>labels[i]+" · "+(!ok?"未触发":actions.map(([op,n,i])=>(i===undefined?"":"目标"+(i+1)+" ")+effects[op]+" +"+n).join(" → ") || "无效果")).join("\n");
	const selection=meta.selection;
	return {meta,report:selection ? "敌方目标 "+selection.targetCount+" · 弃牌 "+selection.discardCount+"（"+selection.zone+"）\n"+report : report};
}

export async function calculate(code,input,meta){
	const [row]=await execute(code,[input]);
	if(JSON.stringify(row.meta)!==JSON.stringify(meta)) throw Error("实战定义与测试不一致");
	return row;
}

export async function fingerprint(version){
	const raw=JSON.stringify([1,version.id,version.version,version.name,version.text,version.code]);
	const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw));
	return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
}

export function validateName(name) {
	if(typeof name!=="string" || !/^[\p{L}\p{N}· ]{1,12}$/u.test(name.trim())) throw Error("绑定名称限 1 至 12 个汉字、字母、数字、空格或间隔号");
}

// 只在隔离 Worker 内执行。与绑定审批共用动作校验，样例不产生审批凭据。
export async function checkSamples(code, inputs, signal){
	if(!Array.isArray(inputs)||!inputs.length||inputs.length>16)throw Error("样例数量异常");
	return execute(code,inputs,signal);
}
