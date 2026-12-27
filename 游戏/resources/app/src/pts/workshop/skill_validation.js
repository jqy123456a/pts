import {analyzeRequirement} from "./skill_contract.js";
import {examplesFor} from "./skill_examples.js";
import {judgeCase,feedbackText} from "./skill_feedback.js";
import {runRevision} from "./skill_pipeline.js";
import {sample,checkSamples,probe} from "./sandbox.js";

export const presets=[
	"摸牌阶段，若摸牌数未固定，你额外摸两张牌。",
	"每次受到伤害后，摸一张牌并回复一点体力。",
	"出牌阶段限一次，你可以弃置一张手牌，对一名敌人造成一点伤害。"
];

// 启发式分析只给建议。只有完整匹配、无剩余条件的句子才允许自动评分。
export function planFor(text){
	const raw=text.replace(/[\s，,。；;]/g,"").replace(/[一二两三四五]/g,c=>({一:1,二:2,两:2,三:3,四:4,五:5})[c]);
	let m=raw.match(/^(?:你的)?摸牌阶段(?:时)?(?:若|如果)?摸牌数未被?固定(?:时)?你?(?:额外摸|多摸)([1-5])张牌$/);
	if(m)return {category:"draw-bonus",when:"phaseDrawBegin2",extra:+m[1],label:"本人非固定摸牌数 +"+m[1]};
	m=raw.match(/^(?:当)?(?:你)?每次(?:你)?(?:受到伤害|受伤)后你?(?:摸([1-5])张牌(?:(?:并|然后)?回复([1-5])点体力)?|回复([1-5])点体力)$/);
	if(m){
		const draw=+m[1]||0,recover=+(m[2]||m[3])||0;
		return {category:"damage-draw-recover",when:"damageEnd",draw,recover,label:"本人每次受伤后 · "+[draw&&"摸 "+draw+" 张",recover&&"回复 "+recover+" 点"].filter(Boolean).join(" → ")};
	}
	m=raw.match(/^出牌阶段限1次你?(?:可以)?弃置?1张手牌对1名敌人造成([1-5])点伤害$/);
	if(m)return {category:"discard-enemy",when:"phaseUse",damage:+m[1],label:"每出牌阶段一次 · 弃一张手牌 → 一名敌人受到 "+m[1]+" 点伤害"};
	return null;
}

export function hint(text){
	if(!text.trim())return "可选用示例，修改效果数值（1–5）。本地模板不联网。";
	const plan=planFor(text);
	if(plan)return plan.label+"。检查隔离动作与技能定义，实际结算需试战。";
	const q=analyzeRequirement(text).questions[0];
	return "暂无完整验收规则，仅可作草稿。"+(q?.text||"可选用示例查看支持的写法。");
}

export function localDraft(p){
	const header=p.damage?'enable: "phaseUse", usable: 1,\n    selectTarget: 1, selectCard: 1, position: "h",':
		'trigger: { player: "'+p.when+'" }, forced: true,'+(p.extra?'\n    filter(event) { return !event.numFixed; },':'');
	const body=[p.extra&&"trigger.num += "+p.extra+";",p.draw&&"await player.draw("+p.draw+");",
		p.recover&&"await player.recover("+p.recover+");",p.damage&&"await event.target.damage("+p.damage+", player);"].filter(Boolean);
	return "skill = {\n    "+header+"\n    async content(event, trigger, player) {\n        "+body.join("\n        ")+"\n    }\n};";
}

export async function evaluatePlan(p,code,signal){
	const scenes=examplesFor(p.category);
	const meta={role:p.damage?"active":"player",when:p.when,limited:false,awake:false,forced:!p.damage};
	if(p.damage)meta.selection={targetCount:1,discardCount:1,zone:"h"};
	const actions=[];
	if(p.extra)actions.push(["extra",p.extra]);
	if(p.draw)actions.push(["draw",p.draw]);
	if(p.recover)actions.push(["recover",p.recover]);
	if(p.damage)actions.push(["damage",p.damage,0]);
	const inputs=[];
	for(const {setup:s} of scenes){
		let hp=s.hp??sample.hp;
		for(let i=0;i<(s.rounds||s.times||1);i++){
			if(s.when==="damageEnd")hp-=s.num||1;
			inputs.push({...sample,hp,hand:s.cards??sample.hand,num:s.num??2,fixed:!!s.fixed,
				targets:s.targets?.filter(t=>t==="enemy").map(()=>({...sample,id:"enemy"}))||[],
				cards:s.cards?[{...sample.card,zone:"h",number:1,suit:"spade",color:"black"}]:[]});
			hp=Math.min(sample.maxHp,hp+(p.recover||0));
		}
	}
	const rows=await checkSamples(code,inputs,signal);
	let offset=0;
	return scenes.map(({id,setup:s,expected})=>{
		// 非本人、非当前时机和阶段次数由引擎路由，只核对声明，不伪造引擎结算。
		const definitionOnly=s.role==="other"||s.lost||s.when!==p.when||s.usedCount||s.cancel||s.targets?.includes("ally");
		const actual=[],wanted=[];
		for(let i=0;i<(s.rounds||s.times||1);i++){
			const row=rows[offset++];
			actual.push(definitionOnly?{meta:row.meta}:row);
			wanted.push(definitionOnly?{meta}:{meta,ok:expected.ok,actions:expected.ok?actions:[]});
		}
		return {...judgeCase({id,expected:wanted,actual}),definitionOnly:!!definitionOnly};
	});
}

const checks={
	"draw-bonus":["常规基数","固定摸牌","基数为一","触发时机","两次独立摸牌","触发者"],
	"damage-draw-recover":["单次受伤","触发者","一次两点伤害","区分失去体力","两次受伤","满体力受伤"],
	"discard-enemy":["选敌弃牌","手牌不足","目标数","选择声明","出牌阶段声明","新阶段独立输入"]
};
export async function validate(p,initial,signal,generate){
	const result=await runRevision({initial,signal,evaluate:code=>evaluatePlan(p,code,signal),
		generate:generate||(()=>null),maxRounds:generate?2:0});
	const {initial:first,final:last,rounds}=result;
	const count=last.results.filter(r=>!r.definitionOnly).length;
	const score=r=>r.passed+"/"+r.total;
	let message="公开样例 "+score(first)+(rounds?" → "+score(last)+"（修订 "+rounds+" 轮）":"")+" · "+count+" 项检查动作，其余仅核对声明，未试战";
	if(last.passed!==last.total)message+="\n"+feedbackText(last.results);
	if(result.environmentError)message+="\n修订或复检失败，已保留最佳稿";
	else if(rounds && last.passed!==last.total)message+="\n未通过全部样例，仅保留有改善且无退步的版本";
	const evidence={rules:last.passed===last.total?"passed":"failed",probe:"passed",binding:"not-tested"};
	try{await probe(last.code,signal);}
	catch(e){signal.throwIfAborted();message+="\n隔离测试失败 · "+e.message;evidence.probe="failed";evidence.binding="blocked";}
	const breakdown=last.results.map((r,i)=>[
		r.passed?"✓":"×",r.id,checks[p.category][i],r.definitionOnly?"仅声明":"隔离动作"
	].join(" · ")).join("\n");
	return {code:last.code,message,evidence,breakdown};
}
