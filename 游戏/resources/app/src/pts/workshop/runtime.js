import { game,get,lib } from "noname";
import { calculate,checkOutput,fingerprint,probe,sample,validateName } from "./sandbox.js";
import { projectOf,versionOf } from "./storage.js";

const key="pts_workshop_suspended";
const paused=new Map();
try {
	for(const [id,reason] of JSON.parse(localStorage.getItem(key)||"[]")){
		if(typeof id==="string" && typeof reason==="string") paused.set(id,reason);
	}
} catch { /* 不让诊断信息影响主流程 */ }
function persist(){
	try { localStorage.setItem(key,JSON.stringify([...paused])); } catch { /* 内存内继续停用 */ }
}
export function failures(){return [...paused];}
export function suspend(id,name,error){
	const reason=name+" · "+id.split("_").at(-1)+" · "+String(error.message || error).slice(0,200);
	paused.set(id,reason);
	persist();
	game.ptsToast?.("工坊技能已停用 · "+reason);
}

export async function verified(row,id) {
	validateName(row.name);
	const owner=await projectOf(row.id);
	const proof=owner?.approvals?.[row.version];
	if (!proof || proof.digest!==await fingerprint(row)) throw Error("未测试或版本内容已变更");
	if(paused.has(id)) throw Error("版本暂停中，请在启动管理中复测");
	return checkOutput({meta:proof.meta,ok:true,actions:[]},sample).meta;
}

export async function resume(id){
	const match=/^ptsdiy_([0-9a-f-]{36})_v([1-9]\d*)$/.exec(id);
	if(!match || !paused.has(id)) throw Error("未找到暂停记录");
	const row=await versionOf(match[1],Number(match[2]));
	const proof=(await projectOf(match[1]))?.approvals?.[row?.version];
	if(!proof || proof.digest!==await fingerprint(row)) throw Error("版本校验失败，请恢复原作品数据");
	const {meta}=await probe(row.code);
	if(JSON.stringify(meta)!==JSON.stringify(proof.meta)) throw Error("复测定义与原版不一致");
	paused.delete(id);
	persist();
}

function snapshot(id,p,t){
	return {id,hp:p.hp,maxHp:p.maxHp,hand:p.countCards("h"),armor:p.hujia || 0,
		sex:p.sex,group:p.group,num:Number.isFinite(t?.num)?t.num:0,fixed:!!t?.numFixed,eventName:t?.name,
		card:t?.card ? {name:t.card.name,type:get.type(t.card),isCard:!!t.card.isCard} : null};
}

function choices(id,p,t,cards,targets){
	return {...snapshot(id,p,t),
		cards:cards.map(c=>({zone:get.position(c),name:c.name,suit:get.suit(c),number:get.number(c),color:get.color(c),type:get.type(c)})),
		targets:targets.map(q=>({hp:q.hp,maxHp:q.maxHp,armor:q.hujia || 0,hand:q.countCards("h"),sex:q.sex,group:q.group}))};
}

// 选择对象始终留在引擎侧。沙箱只能按下标引用本次确认过的敌人。
export function nativeSkill(id,data) {
	const {meta,name,code}=data;
	const active=meta.role==="active";
	const {targetCount:m=0,discardCount:n=0,zone="h"}=meta.selection || {};
	let running=false;
	const enemy=(_,p,q)=>q!==p && game.players.includes(q) && q.isIn() && q.side!==p.side;
	const discardable=(c,p)=>lib.filter.cardDiscardable(c,p,id);
	const eligible=p=>p===game.ptsHero && !running && !paused.has(id) && !p.awakenedSkills.includes(id) &&
		(!n || p.getCards(zone).filter(c=>discardable(c,p)).length>=n) &&
		(!m || game.players.filter(q=>enemy(null,p,q)).length>=m);
	function valid(p,cards,targets){
		return p.isIn() && cards.length===n && targets.length===m && new Set(cards).size===n && new Set(targets).size===m &&
			cards.every(c=>p.getCards(zone).includes(c) && discardable(c,p)) && targets.every(q=>enemy(null,p,q));
	}
	const skill={
		filter(event,p){return eligible(p);},
		async content(event,trigger,player){
			if(!eligible(player)) return;
			running=true;
			try {
				const cards=Array.from(event.cards || []), targets=Array.from(event.targets || []);
				if(!valid(player,cards,targets)) return;
				const result=active ? await calculate(code,choices(id,player,null,cards,targets),meta) : event.cost_data;
				if(!result?.ok || !result.actions.length || !valid(player,cards,targets)) return;
				if(n){
					const payment=player.discard(cards.slice());
					await payment;
					if(!cards.every(c=>payment.done?.cards2?.includes(c))) return;
				}
				if(meta.limited || meta.awake) player.awakenSkill(id);
				for(const [op,amount,index] of result.actions){
					if(!player.isIn()) break;
					const q=index===undefined ? player : targets[index];
					if(index!==undefined && !enemy(null,player,q)) continue;
					if(op==="damage") await q.damage(amount,player);
					else if(op==="draw") await q.draw(amount);
					else if(op==="bottom") await player.draw(amount,"bottom");
					else if(op==="guanxing") await player.chooseToGuanxing(amount);
					else if(op==="recover") await q.recover(amount);
					else if(op==="armor") await q.changeHujia(amount);
					else if(op==="extra" && !trigger.numFixed) trigger.num+=amount;
				}
			} catch(error){suspend(id,name,error);}
			finally {running=false;}
		}
	};
	if(meta.limited) skill.limited=true;
	if(active){
		// 延迟扣费，避免 useSkill 自动弃牌和脚本校验失败导致的损失。
		if(n) Object.assign(skill,{selectCard:n,position:zone,filterCard:discardable,discard:false,lose:false,delay:false});
		if(m) Object.assign(skill,{selectTarget:m,filterTarget:enemy,multitarget:true,multiline:true});
		return {...skill,enable:"phaseUse",usable:1};
	}
	if(meta.awake) skill.juexingji=true;
	skill.trigger={[meta.role]:meta.when};
	skill.locked=meta.forced;
	skill.cost=async function(event,trigger,player){
		event.result={bool:false};
		if(!eligible(player)) return;
		running=true;
		try {
			let cards=[],targets=[];
			if(meta.selection){
				if(!(await calculate(code,{...snapshot(id,player,trigger),filterOnly:true},meta)).ok) return;
				const prompt=get.prompt(id)+" "+[n && "弃置"+n+"张牌",m && "选择"+m+"名敌人"].filter(Boolean).join("，");
				const card={selectCard:[n,n],position:zone,filterCard:discardable};
				const target={selectTarget:[m,m],filterTarget:enemy};
				const positive=()=>1;
				const choice=n && m ? player.chooseCardTarget({...card,...target,prompt,ai1:positive,ai2:positive}) :
					n ? player.chooseCard({...card,prompt,ai:positive}) : player.chooseTarget({...target,prompt,ai:positive});
				const picked=await choice.set("forced",meta.forced).forResult();
				if(!picked?.bool) return;
				cards=picked.cards || [];
				targets=picked.targets || [];
				if(!valid(player,cards,targets)) return;
			}
			const plan=await calculate(code,choices(id,player,trigger,cards,targets),meta);
			if(!plan.ok || !plan.actions.length) return;
			if(!meta.selection && !meta.forced && !(await player.chooseBool(get.prompt(id)).set("prompt2",data.description).forResultBool())) return;
			event.result={bool:true,cost_data:plan,cards,targets};
		} catch(error){suspend(id,name,error);}
		finally {running=false;}
	};
	return skill;
}
