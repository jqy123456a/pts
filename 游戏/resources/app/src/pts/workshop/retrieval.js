import {skillNotes} from "./skill_notes.js";
import {apiContracts} from "./skill_api_contracts.js";

// 触发方向：由需求主语/被动关系决定，不让“造成伤害”这类结果词压过“谁受伤/谁造成”。
// 返回 null 表示不是伤害后触发，保持旧逻辑。
export function damageDirection(query){
	const q=String(query||"").replace(/\s/g,"");
	if(!/(伤害后|受伤后|打伤.{0,4}后|伤害时|受伤时|被打伤)/.test(q)) return null;
	const global=/任意(一)?名?角色|任何角色|每一?名角色|场上任意角色|每当(?:一)?名?角色/.test(q) &&
		/(受到?伤害|受伤|被打伤)/.test(q);
	if(global) return "global.damageEnd";
	const someoneElseHitsYou=/(其他角色|敌人|敌方|别人|对方|他人).{0,4}(?:对|把|给)你.{0,4}(?:造成|打|攻击)/.test(q) ||
		/你.{0,4}(?:被|遭|挨).{0,4}(?:受伤|打伤|攻击)/.test(q) || /被(?:敌人|别人|对方|其他角色).{0,4}(?:打伤|伤害|攻击)/.test(q) ||
		/(?:受到|遭受|受伤|被打)/.test(q) && /^你|当你|你的|自己被/.test(q.replace(/^(?:每当|当|若|如果)/,""));
	const youCause=/(?:^|[，,。；;])(?:当)?你.{0,4}(?:对|向)?(?:其他角色|敌人|敌方|对方)?(?:造成.{0,3}伤害|打伤)/.test(q) ||
		/你.{0,4}造成.{0,3}的?伤害后/.test(q) || /你打伤/.test(q);
	if(someoneElseHitsYou && !/^你(?:对|向|造成|打伤)/.test(q)) return "player.damageEnd";
	if(youCause) return "source.damageSource";
	if(/你受到.{0,8}伤害后|你受伤后|你被打伤后|当你受伤后/.test(q)) return "player.damageEnd";
	return null;
}
export function createRetriever({rows,methods,stats}){
	const byId=new Map(rows.map(r=>[r.id,r]));
	const aliases=s=>s.toLowerCase().replace(/当做|当作|视为/g,"当").replace(/偷取|拿走|拿取/g,"获得")
		.replace(/恢复|回血/g,"回复").replace(/血量/g,"体力").replace(/受伤后/g,"受到伤害后")
		.replace(/额外摸/g,"多摸").replace(/没有数量限制|不受次数限制|无次数限制|不限次数/g,"次数不限")
		.replace(/【|】|〖|〗|的|可以|一张|二张|两张|三张|一点|1点|你/g,"");
	const compact=s=>aliases(s).replace(/[ ，。、；【】,]/g,"").replace(/^锁定技/,"").replace(/^当/,"");
	const words=s=>[...new Set(aliases(s).match(/[\u3400-\u9fff]+|[a-z0-9_.]+/g)||[])].flatMap(w=>
		/^[a-z0-9_.]/.test(w)||w.length===1?[w]:Array.from({length:w.length-1},(_,i)=>w.slice(i,i+2)));
	const rules=[
		[/受到.{0,4}伤害后|受伤后/,/player\.damageEnd/,"受伤后"],
		[/伤害来源.{0,6}(牌|手牌)|获得.{0,8}(其他|对方|敌人).{0,4}牌/,/player\.gainPlayerCard/,"获得他人牌"],
		[/造成.{0,3}伤害后/,/source\.damageSource/,"造成伤害后"],
		[/摸牌阶段/,/player\.phaseDrawBegin/,"摸牌阶段"],
		[/多摸|额外摸/,/trigger\.num/,"改变摸牌数"],
		[/结束阶段|回合结束时/,/player\.phaseJieshuBegin|player\.phaseEnd/,"结束阶段"],
		[/准备阶段/,/player\.phaseZhunbeiBegin/,"准备阶段"],
		[/判定牌.{0,6}(替|换|改)|改判|代替.{0,4}判定/,/global\.judge\b/,"改判"],
		[/进行判定/,/player\.judge\b/,"判定"],
		[/观星|牌堆顶.{0,18}牌堆底/,/chooseToGuanxing|chooseToMove/,"观星"],
		[/当.{0,4}[杀闪桃酒]|视为|转化/,/\bviewAs\b/,"视为"],
		[/红色|黑色/,/get\.color/,"颜色"],
		[/回复|恢复|回血/,/\.recover\b/,"回复"],
		[/没有.{0,3}限制|次数.{0,2}(不限|无限)|不限次数/,/\bmod\b/,"次数修正"],
		[/觉醒/,/\bjuexingji\b/,"觉醒"],
		[/限定技/,/\blimited\b/,"限定"],
		[/摸.{0,4}牌/,/\.draw\b/,"摸牌"],
		[/弃置|弃掉/,/\.discard\b|chooseToDiscard/,"弃牌"]
	];
	const feature=r=>[...r.events,...r.api,...r.flags].join(" ");
	const cache=rows.map(row=>({row,text:aliases(row.text),phrase:compact(row.text),api:feature(row),people:aliases(row.people)}));
	function search(query,limit=5){
		const q=query.trim(),key=q.toLowerCase(),tokens=[...new Set(words(q))];
		if(!q) return [];
		const request=compact(q);
		const direction=damageDirection(q);
		const wanted=rules.filter(([pattern])=>pattern.test(q));
		const ranked=[];
		for(const {row:r,text,api,people,phrase} of cache){
			const exact=r.id.toLowerCase()===key || r.name===q;
			const owner=people.split("、").some(p=>p.length>=2 && key.includes(p));
			const aligned=!direction || (Array.isArray(r.events)&&r.events.includes(direction));
			if(direction && !aligned && !exact && !owner) continue;
			const hit=tokens.filter(w=>text.includes(w));
			const targets=wanted.filter(([,pattern])=>pattern.test(api)).map(x=>x[2]);
			if(direction && aligned) targets.push(direction);
			const named=r.name.length>=2 && key.includes(r.name.toLowerCase());
			const structural=tokens.filter(w=>w.length>=3 && /^[a-z]/.test(w) && api.toLowerCase().includes(w));
			if(!exact && !named && !owner && !targets.length && !structural.length && hit.length<Math.min(2,Math.max(1,tokens.length))) continue;
			if(!exact && !named && (!r.text || r.flags.includes("zhuSkill"))) continue;
			const phraseBonus=phrase.length>=4 && phrase===request ? 24 :
				phrase.length>=5 && request.includes(phrase) ? 9 : request.length>=5 && phrase.includes(request) ? 4 : 0;
			const score=phraseBonus+(exact?1000:0)+(named?30:0)+(owner?12:0)+structural.length*10+targets.length*5+
				hit.length*2+8*hit.length/Math.max(1,tokens.length)-Math.min(5,text.length/45)+(r.keys.length?1:0)+(r.pack==="standard"?2:0);
			ranked.push({row:r,score,targets,matched:[...structural,...hit].slice(0,12)});
		}
		return ranked.sort((a,b)=>b.score-a.score||a.row.text.length-b.row.text.length||a.row.id.localeCompare(b.row.id)).slice(0,limit);
	}
	function plan(query,budget=14000){
		const candidates=search(query,40),covered=new Set(),references=[],skipped=[],used=new Set(),apis=new Set();
		while(candidates.length && references.length<4){
			// 首条按相关性选，后续优先补齐尚缺的机制。
			const value=c=>c.score+(references.length?c.targets.filter(x=>!covered.has(x)).length*12:0);
			candidates.sort((a,b)=>value(b)-value(a));
			const {row:r,targets}=candidates.shift();
			if(used.has(r.text)) continue;
			const length=r.end-r.offset+9;
			if(length>budget){skipped.push(r.id);continue}
			used.add(r.text);
			budget-=length;
			for(const v of targets) covered.add(v);
			const {id,name,text,events,flags,deps,helpers,subs,api}=r;
			for(const v of api) apis.add(v.replace(/^(target|source)\./,"player.").replace(/^trigger\./,"event."));
			references.push({id,name,text,events,flags,targets,helpers,subs,dependencies:deps.map(k=>({id:k,pack:byId.get(k)?.pack||null})),file:"character/"+r.pack+".js",line:r.line,offset:r.offset,end:r.end,hash:r.hash});
		}
		const interfaces=[...apis].filter(k=>Object.hasOwn(methods,k)).map(k=>{
			const {signature,file,line}=methods[k];
			return {method:k,signature,file,line};
		});
		return {query,version:stats.version,references,interfaces,notes:skillNotes(query),contracts:apiContracts(query),skipped};
	}
	return {search,plan};
}
