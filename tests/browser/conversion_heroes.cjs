// 按原生选将窗口实际生成的按钮遍历，不依赖手写武将名单。
const assert=require("node:assert/strict");
const withEngine=require("./engine.cjs");
// 在批量切换武将前，用实际出牌事件核对锁定技、花色、摸牌和装备离区。
async function scenarios({game,ui,get,lib,_status,installConversions,typeId}){
	const [hero,enemy]=game.players;
	_status.currentPhase=hero;
	// 测试跳过发牌动画，标记发牌完成以启用引擎装备离区等触发器。
	_status.gameDrawed=true;
	_status.auto=true;
	lib.config.game_speed="vvfast";
	game.delay=game.delayx=async()=>{};
	const id="pts_convert_0";
	const check=(ok,msg)=>{if(!ok) throw Error(hero.name+" "+msg)};
	for(const [name,from,suit,to] of [
		["shen_guanyu","tao","heart","wuzhong"],
		["xiaoqiao","sha","spade","wuzhong"],
		["huangyueying","shan","diamond","wuzhong"],
		["huangyueying","wuzhong","heart","sha"],
		["sunshangxiang","shan","diamond","zhuge"],
		["guanyu","shan","diamond","sha"],
		["zhaoyun","shan","heart","sha"],
	]){
		hero.uninit();
		hero.init(name);
		enemy.hp=4;
		const c=[...ui.cardPile.children].find(c=>typeId(c.name,c.nature)===from&&c.suit===suit);
		check(c,"找不到素材 "+from);
		hero.directgain([c]);
		installConversions(hero,[{from,to}]);
		if(name==="shen_guanyu") check(get.name(c,hero)==="sha","武神失效");
		if(name==="xiaoqiao") check(get.suit(c,hero)==="heart","红颜失效");
		const evt=hero.chooseToUse({type:"phase"});
		const native={guanyu:"wusheng",zhaoyun:"longdan_sha"}[name];
		if(native)check(lib.filter.filterEnable(evt,hero,native),"原有转化不可用");
		check(lib.filter.filterEnable(evt,hero,id),"战后转化不可用");
		evt.backup(id);
		check(evt.filterCard(c,hero,evt),"素材不可选");
		evt.result={bool:true,skill:id,cards:[c],card:get.autoViewAs(lib.skill[id].viewAs,[c]),targets:[to==="sha"?enemy:hero]};
		evt.responded=true;
		await evt;
		const used=hero.getHistory("useCard").at(-1);
		check(used?.skill===id&&used.card.name===to,"出牌错误 "+used?.card.name);
		if(name==="xiaoqiao")check(get.suit(used.card)==="heart","红颜未应用 "+get.suit(used.card));
		if(to==="wuzhong")check(hero.countCards("h")===(name==="huangyueying"?3:2),"摸牌错误");
		if(to==="sha")check(enemy.hp===3&&!hero.countCards("h"),"伤害或集智错误");
		if(to==="zhuge"){
			check(hero.getVEquip(to)?.cards.includes(c),"装备未生效");
			await hero.discard(hero.getCards("e"));
			check(hero.countCards("h")===2,"枭姬未生效");
		}
		check(ui.discardPile.contains(c)&&c.name===from&&c.suit===suit,"实体牌错误");
		if(hero.countCards("h"))await hero.discard(hero.getCards("h"));
		hero.removeSkill(id);
		ui.cardPile.append(...ui.discardPile.children);
		check(ui.cardPile.childElementCount===161,"共享牌堆异常");
	}
	_status.auto=false;
}
async function scan({game,ui,get,lib,_status,installConversions,typeId,isHidden,setHideThirdParty}){
	const [hero,enemy]=game.players;
	const types=new Map([...ui.cardPile.children].map(c=>[typeId(c.name,c.nature),c]));
	const roster=()=>{
		const dialog=ui.create.characterDialog(id=>isHidden(id)||!lib.character[id]||
			(typeof lib.character[id][4]!=="number"&&!Array.isArray(lib.character[id][4])));
		const names=dialog.buttons.map(b=>b.link);
		dialog.close();
		return new Set(names);
	};
	const primary=roster();
	setHideThirdParty(false);
	const all=roster();
	_status.characterlist=[...all];
	const failures=new Map();
	const skills=new Set(), active=new Set(), mod=new Set(), errors=[],changes=[];
	const rules=[...types.keys()].map((from,i)=>({from,to:[...types.keys()][(i+1)%types.size]}));
	const ids=rules.map((_,i)=>"pts_convert_"+i);
	const awakenings=new Set(), limited=new Set();
	let tested=0,cycles=0;
	const check=(ok,msg)=>{if(!ok) throw Error(msg)};
	hero.directgain([...types.values()]);
	console.log("scan",primary.size,all.size);for(const name of all){
		window.current=name;
		try{
			_status.currentPhase=hero;
			hero.uninit();
			hero.init(name);
			const base=hero.getSkills(false);
			check(!ids.some(id=>base.includes(id)),"残留转化");
			const native=game.expandSkills(base.slice());
			const choices=native.filter(id=>lib.skill[id]?.enable);
			for(const id of native){
				skills.add(id);
				if(lib.skill[id]?.mod) mod.add(id);
			}
			for(const id of choices)active.add(id);
			function snapshot(){
				const out=[];
				for(const turn of [enemy,hero]){
					_status.currentPhase=turn;
					for(const id of choices){
						for(const kind of ["chooseToUse","chooseToRespond"]){
							const event=Object.assign(new lib.element.GameEvent(kind,false),{name:kind,type:kind==="chooseToUse"?"phase":"respond",player:hero,filterCard:()=>true,filterTarget:()=>true,parent:_status.event});
							try{
								_status.eventManager.tempEvent=event;
								if(kind==="chooseToUse") lib.skill[id].onChooseToUse?.(event);
								out.push([id,kind,lib.filter.filterEnable(event,hero,id)])}
							catch(e){failures.set(id,e.message);out.push([id,kind,e.message])}
							finally{_status.eventManager.tempEvent=undefined}
						}
					}
				}
				for(const c of types.values())out.push([get.name(c,hero),get.nature(c,hero),get.suit(c,hero),get.number(c,hero),game.checkMod(c,hero,"unchanged","cardEnabled2",hero)]);
				return out;
			}
			const before=snapshot();
			installConversions(hero,rules);
			const after=snapshot();
			check(base.every(id=>hero.hasSkill(id)),"原技能丢失");
			for(let i=0;i<before.length;i++)if(JSON.stringify(before[i])!==JSON.stringify(after[i])) changes.push([name,before[i],after[i]]);
			for(const [i,{from,to}] of rules.entries()){
				const skill=lib.skill[ids[i]], c=types.get(from);
				const legal=game.checkMod(c,hero,"unchanged","cardEnabled2",hero)!==false;
				check(hero.hasSkill(ids[i])&&skill.viewAsFilter(hero)===legal&&skill.filterCard(c,hero),"回合内 "+from);
				check(typeId(skill.viewAs.name,skill.viewAs.nature)===to,"目标类型错误");
				check(!skill.viewAsFilter(enemy),"敌人可用");
				_status.currentPhase=enemy;
				check(!skill.viewAsFilter(hero)&&!skill.filterCard(c,hero),"回合外 "+from);
				_status.currentPhase=hero;
			}
			// 仅检查引擎的已发动标记、禁用和重置。实际技能结算见 conversion_interactions。
			for(const key of base){
				const info=lib.skill[key];
				if(!info?.juexingji&&!info?.limited)continue;
				if(info.juexingji)awakenings.add(key);
				if(info.limited)limited.add(key);
				const enabled=ids.map(id=>lib.skill[id].viewAsFilter(hero));
				const verify=()=>ids.every((id,i)=>hero.hasSkill(id)&&lib.skill[id].viewAsFilter(hero)===enabled[i]);
				hero.awakenSkill(key);
				check(hero.awakenedSkills.includes(key)&&verify(),key+" 发动影响转化");
				hero.restoreSkill(key);
				check(!hero.awakenedSkills.includes(key)&&hero.hasSkill(key)&&verify(),key+" 重置影响转化");
				cycles++;
			}
			tested++;
		}catch(e){console.log("scan",name,e.stack.slice(0,150));errors.push([name,e.stack.split("\n").slice(0,3)])}
		finally{for(const id of ids)hero.removeSkill(id)}
		if((tested+errors.length)%500===0){ console.log("scan",tested,errors.length);await new Promise(r=>setTimeout(r,0)); }
	}
	return {awakenings:awakenings.size,limited:limited.size,cycles,failures:[...failures],primary:primary.size,all:all.size,tested,skills:skills.size,active:active.size,mod:mod.size,errors:errors.slice(0,10),changes:changes.slice(0,15)};
}
withEngine(`
import {installConversions} from "../src/pts/conversion.js";
import {typeId} from "../src/pts/editing.js";
import {setHideThirdParty} from "../src/pts/heropack.js";
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("ptsScan").setContent(async function(){
	try{await (${scenarios})({game,ui,get,lib,_status,installConversions,typeId});console.log("scan scenarios pass");window.result=await (${scan})({game,ui,get,lib,_status,installConversions,typeId,isHidden,setHideThirdParty})}
	catch(e){window.result={error:e.stack}}
	// 每次初始化产生的后续事件属于不同武将，不让它们在最后一名武将身上执行。测试页读取结果后关闭。
	await new Promise(()=>{});
});`,async(page,url)=>{
	page.on("console",msg=>{if(msg.text().startsWith("scan ")) console.log(msg.text())});
	await page.addInitScript(()=>{
		localStorage.pts_flow="battle";
		localStorage.pts_run=JSON.stringify({hero:"guanyu",hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["ganning"]}});
	});
	await page.goto(url,{waitUntil:"commit"});
	const result=await (await page.waitForFunction(()=>window.result,null,{timeout:180000})).jsonValue();
	console.log(JSON.stringify(result));
	if(result.error) throw Error(result.error);
	assert.ok(result.primary>0&&result.all>=result.primary);
	assert.equal(result.tested,result.all);
	assert.ok(result.awakenings>0&&result.limited>0&&result.cycles>0);
	for(const key of ["failures","errors","changes"])assert.deepEqual(result[key],[]);
	console.log("PASS 全部可选武将技能对比及重点结算");
}).catch(e=>{console.error(e);process.exitCode=1});
