// 本文件由模块 Worker 加载。外部代码只传给 QuickJS，没有挂接任何宿主函数。
import {createVM} from "./vendor/quickjs.mjs";

// 本函数转成源码后仅在虚拟机内运行。返回值仍按不可信数据处理。
async function guest(input) {
	const s=skill;
	if(!s || typeof s!=="object" || typeof s.content!=="function") throw Error("需要 skill = { ... } 和 content 函数");
	const allowed=["selectTarget","selectCard","position","filterCard","trigger","enable","filter","content","forced","frequent","usable","limited","juexingji","audio","ai","preHidden","skillAnimation","animationColor"];
	for(const k of Object.keys(s)) if(!allowed.includes(k)) throw Error("暂不支持技能字段 "+k);
	for(const k of ["forced","frequent","limited","juexingji"]) if(k in s && typeof s[k]!=="boolean") throw Error(k+" 须为布尔值");
	const active=s.enable==="phaseUse";
	if(active ? s.trigger || s.filter || s.juexingji || s.forced : s.enable || !s.trigger || Object.keys(s.trigger).length!==1)
		throw Error("需单一触发时机，主动技暂不支持 filter");
	if(s.filter!==undefined && typeof s.filter!=="function") throw Error("filter 须为函数");
	if(s.usable!==undefined && (!active || s.usable!==1)) throw Error("仅支持主动技 usable: 1");
	if(s.limited && s.juexingji) throw Error("限定技与觉醒技不能同时设置");
	const meta={role:active?"active":Object.keys(s.trigger)[0],when:active?"phaseUse":Object.values(s.trigger)[0],
		forced:!!(s.forced || s.juexingji),limited:!!s.limited,awake:!!s.juexingji};
	const targetCount=s.selectTarget===undefined ? 0 : s.selectTarget;
	const discardCount=s.selectCard===undefined ? 0 : s.selectCard;
	if(![targetCount,discardCount].every(n=>Number.isInteger(n) && n>=0 && n<=3)) throw Error("目标数和弃牌数须为 0 至 3 的整数");
	if(s.filterCard!==undefined && (s.filterCard!==true || !discardCount)) throw Error("只支持配合 selectCard 的 filterCard: true");
	if(s.position!==undefined && (!discardCount || !["h","he"].includes(s.position))) throw Error("弃牌区域只支持 h 或 he");
	if(targetCount || discardCount) meta.selection={targetCount,discardCount,zone:s.position || "h"};
	const actions=[];
	let hand=input.hand;
	const record=(op,n=1)=>{actions.push([op,n]);};
	const player={
		hp:input.hp,maxHp:input.maxHp,hujia:input.armor,sex:input.sex,group:input.group,
		isDamaged(){return this.hp<this.maxHp;},
		getDamagedHp(){return this.maxHp-this.hp;},
		countCards(zone){if(zone!=="h") throw Error("只支持读取手牌数 h");return hand;},
		draw(n=1,from){
			if(from!==undefined && from!=="bottom") throw Error("摸牌只支持牌堆顶或 bottom");
			record(from==="bottom"?"bottom":"draw",n);hand+=n;
		},
		chooseToGuanxing(n){record("guanxing",n);},
		recover(n=1){record("recover",n);this.hp=Math.min(this.maxHp,this.hp+n);},
		changeHujia(n=1){record("armor",n);this.hujia+=n;},
		awakenSkill(){if(!meta.awake && !meta.limited) throw Error("未声明限定或觉醒");}
	};
	globalThis.get={type:card=>card?.type,suit:card=>card?.suit,number:card=>card?.number,color:card=>card?.color};
	const targets=(input.targets || []).slice(0,targetCount).map((t,index)=>({
		...t,hujia:t.armor,isDamaged(){return this.hp<this.maxHp;},
		countCards(zone){if(zone!=="h") throw Error("只支持读取手牌数");return this.hand;},
		damage(n=1,source){
			if(source!==undefined && source!==player) throw Error("伤害来源须为本人");
			actions.push(["damage",n,index]);
		},
		draw(n=1){actions.push(["draw",n,index]);},
		recover(n=1){actions.push(["recover",n,index]);},
		changeHujia(n=1){actions.push(["armor",n,index]);}
	}));
	const cards=(input.cards || []).filter(c=>meta.selection?.zone==="he" || c.zone==="h").slice(0,discardCount);
	const trigger={name:input.eventName || meta.when,player,num:input.num,numFixed:input.fixed,card:input.card};
	if(meta.role==="source"){trigger.source=player;delete trigger.player;}
	let ok=!s.filter || await s.filter(trigger,player,meta.when);
	if(typeof ok!=="boolean" || actions.length || trigger.num!==input.num) throw Error("filter 只能判断条件并返回布尔值");
	if(!input.filterOnly){
		if(targets.length!==targetCount || cards.length!==discardCount) ok=false;
		if(ok){
			hand-=cards.filter(c=>c.zone==="h").length;
			await s.content({name:input.id,skill:input.id,player,target:targets[0],targets,cards},trigger,player);
		}
	}
	if(trigger.num!==input.num) record("extra",trigger.num-input.num);
	return JSON.stringify({meta,ok,actions});
}

function evaluate(module,code,sample){
	const vm=module.newContext();
	const rt=vm.runtime;
	const deadline=performance.now()+120;
	rt.setMemoryLimit(8*1024*1024);
	rt.setMaxStackSize(256*1024);
	rt.setInterruptHandler(()=>performance.now()>deadline);
	const failure=handle=>{
		let message;
		try {
			message=vm.getString(handle).slice(0,190);
			if(message==="InternalError: interrupted") message="执行超时（interrupted）";
			else if(vm.typeof(handle)==="object"){
				const stack=vm.getProp(handle,"stack");
				try {
					const line=/skill\.js:(\d+)/.exec(vm.getString(stack));
					if(line) message="源码第 "+Math.max(1,Number(line[1])-1)+" 行 · "+message;
				} finally {stack.dispose();}
			}
		}
		finally {handle.dispose();}
		throw Error(message || "技能执行异常");
	};
	try {
		const init=vm.evalCode('"use strict"; var skill;\n'+code,"skill.js",{type:"global"});
		if(init.error) failure(init.error);
		init.value.dispose();
		const result=vm.evalCode("("+guest.toString()+")("+JSON.stringify(sample)+")","bridge.js",{type:"global"});
		if(result.error) failure(result.error);
		const promise=result.value;
		try {
			const jobs=rt.executePendingJobs(100);
			if(jobs.error) failure(jobs.error);
			if(rt.hasPendingJob()) throw Error("异步任务过多");
			const state=vm.getPromiseState(promise);
			if(state.type==="pending") throw Error("异步操作未完成");
			if(state.type==="rejected") failure(state.error);
			try {
				const value=vm.getString(state.value);
				if(value.length>2048) throw Error("技能输出过长");
				return JSON.parse(value);
			} finally {state.value.dispose();}
		} finally {promise.dispose();}
	} finally {vm.dispose();}
}

self.onmessage=async({data})=>{
	try {
		const module=await createVM();
		const results=data.samples.map(sample=>evaluate(module,data.code,sample));
		self.postMessage({results});
	} catch(e) {
		self.postMessage({error:String(e.message || "运行失败").slice(0,240)});
	}
};
