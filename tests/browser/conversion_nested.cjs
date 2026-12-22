// 对照同一套联动使用原牌和转化牌时的结算。每场重开，使用完整的共享牌堆。
const assert=require("node:assert/strict");
const withEngine=require("./engine.cjs");
async function verify({game,ui,get,lib,_status,converted}){
	const [hero,target,second,third]=game.players;
	const pile=ui.cardPile;
	const check=(ok,msg)=>{if(!ok)throw Error(hero.name+" "+msg)};
	Object.assign(lib.config,{animation:false,game_speed:"vvfast",background_audio:false,background_speak:false});
	game.delay=game.delayx=async()=>{};
	_status.auto=true;
	_status.gameDrawed=true;
	hero.hujia=0;
	const find=(name,suit)=>[...pile.children].find(c=>c.name===name&&!c.nature&&(!suit||c.suit===suit));
	const give=(p,name,suit)=>{
		const c=find(name,suit);
		check(c,"无素材 "+name+" "+suit);
		p.directgain([c]);
		return c;
	};
	const use=async(i,targets)=>{
		const skill="pts_convert_"+i,info=lib.skill[skill];
		const c=give(hero,converted?"shan":["sha","nanman","juedou"][i]);
		if(!converted)await hero.useCard(c,targets.slice());
		else{
			const e=hero.chooseToUse({type:"phase"});
			check(lib.filter.filterEnable(e,hero,skill),"不能转化 "+skill);
			e.backup(skill);
			check(e.filterCard(c,hero,e),"不能选牌");
			e.result={bool:true,skill,cards:[c],card:get.autoViewAs(info.viewAs,[c]),targets:targets.slice()};
			e.responded=true;
			await e;
			check(hero.getHistory("useCard").some(u=>u.skill===skill&&u.cards.includes(c)),"未成功转化");
		}
		return c;
	};
	const active=()=>converted&&lib.skill.pts_convert_0.viewAsFilter(hero);
	const traces=[];
	let completed=false,failure;
	lib.skill.pts_nested_test={
		trigger:{global:["phaseBegin","phaseAfter"]},forced:true,popup:false,charlotte:true,
		async content(event,trigger){
			if(event.triggername==="phaseAfter"){
				if(hero.name==="ganning"&&!trigger.skill){
					await hero.phase("inner").set("phaseList",[]);
					traces.push(active());
				}
				return;
			}
			if(trigger.skill==="enemyOuter"){
				await hero.phase("inner").set("phaseList",[]);
				traces.push(active(),_status.currentPhase===target);
				return;
			}
			if(trigger.skill==="inner"){
				traces.push(active());
				return;
			}
			try{
				if(hero.name==="caocao")target.hp=1;
				const hp=target.hp;
				switch(hero.name){
					case "sunquan":{
						// 刚烈判定为黑，玩家只剩一张手牌，受到反伤后自救。
						hero.hp=1;
						const save=give(hero,converted?"sha":"tao");
						const judge=find("guohe","spade");
						pile.prepend(judge);
						const c=await use(0,[target]);
						check(target.hp===hp-1&&hero.getHistory("damage").at(-1)?.source===target,"刚烈反伤");
						check(hero.hp===1&&hero.isAlive()&&hero.getHistory("useCard").some(e=>e.card.name==="tao"&&e.cards.includes(save)),"濒死自救");
						check([c,judge,save].every(k=>ui.discardPile.contains(k)),"判定或自救原牌去向");
						break;
					}
					case "caocao":{
						const cost=give(target,"sha","heart");
						const c=await use(0,[target]);
						check(target.hp===hp&&hero.hp===3&&ui.discardPile.contains(cost),"天香转移 "+[target.hp,hero.hp,get.position(cost),target.getSkills()]);
						check(hero.getCards("h").includes(c)&&hero.countCards("h")===2&&!hero.hasSkill("tianxiang2"),"奸雄回收或天香摸牌");
						break;
					}
					case "zhangfei":{
						const c=await use(1,[target,second,third]);
						check(target.hp===hp&&second.getHistory("damage").at(-1)?.source===target&&!third.getHistory("damage").length,"祸首和巨象");
						check(second.getCards("h").includes(c)&&!third.countCards("h")&&(!converted||!lib.skill.pts_convert_0.viewAsFilter(second)),"奸雄和巨象争牌");
						break;
					}
					case "huangyueying":{
						// 指定只反制敌方的无懈，避免托管根据牌值放弃反制。
						const choose=hero.chooseToUse;
						hero.chooseToUse=function(...args){
							const e=choose.apply(this,args);
							if(e.type==="wuxie")e.ai1=()=>e.state<0?10:-10;
							return e;
						};
						const counter=give(target,"guohe","spade");
						const reply=give(hero,converted?"sha":"wuxie");
						for(let i=0;i<2;i++)pile.prepend([...pile.children].find(c=>c.name==="shan"&&c!==pile.firstChild));
						const c=await use(2,[target]);
						check(target.getHistory("useCard").some(u=>u.skill==="kanpo"&&u.cards.includes(counter)),"看破未响应");
						check(hero.getHistory("useCard").some(u=>u.card.name==="wuxie"&&u.cards.includes(reply)),"未反无懈 "+hero.getHistory("useCard").map(e=>e.card.name));
						check(target.hp===hp-1&&hero.countCards("h")===2&&ui.discardPile.contains(c),"决斗或集智结算");
						break;
					}
					case "ganning":{
						// 直接嵌套引擎回合，模拟技能在外层回合未结束时插入行动。
						give(hero,"shan");
						traces.push(active());
						await target.phase("inner").set("phaseList",[]);
						traces.push(active());
						await hero.phase("inner").set("phaseList",[]);
						traces.push(active());
						const used=await use(0,[target]);
						check(target.hp===hp-1&&ui.discardPile.contains(used),"返回外层后转杀失效");
						break;
					}
				}
				completed=true;
			}catch(e){failure=e}
		}
	};
	game.finishSkill("pts_nested_test");
	hero.addSkill("pts_nested_test");
	await hero.phase().set("phaseList",[]);
	if(failure)throw failure;
	if(hero.name==="ganning")await target.phase("enemyOuter").set("phaseList",[]);
	check(completed&&!active(),"回合未完成或回合外可转化");
	const cards=[...pile.children,...ui.discardPile.children,...game.players.flatMap(p=>p.getCards("hej"))];
	check(cards.length===161&&new Set(cards).size===161,"实体牌数异常 "+cards.length);
	return traces;
}
withEngine(`
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("ptsNested").setContent(async function(){
	try{window.result=await (${verify})({game,ui,get,lib,_status,converted:localStorage.converted==="true"})}
	catch(e){window.result={error:e.stack}}
});`,async(page,url)=>{
	const errors=[];
	page.on("pageerror",e=>errors.push(e.message));
	await page.addInitScript(()=>{
		const {hero,enemies,converted}=JSON.parse(localStorage.nestedCase||'{"hero":"sunquan","enemies":["xiahoudun"],"converted":false}');
		localStorage.converted=converted;
		localStorage.pts_flow="battle";
		localStorage.pts_run=JSON.stringify({hero,hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies},
			conversions:converted?[{from:"shan",to:"sha"},{from:"shan",to:"nanman"},{from:"shan",to:"juedou"},{from:"sha",to:hero==="huangyueying"?"wuxie":"tao"}]:[]});
	});
	const cases={sunquan:["xiahoudun"],caocao:["old_xiaoqiao"],zhangfei:["menghuo","caocao","zhurong"],huangyueying:["sp_zhugeliang"],ganning:["guanyu"]};
	for(const [hero,enemies] of Object.entries(cases))for(const converted of hero==="ganning"?[true]:[false,true]){
		if(page.url()!=="about:blank")await page.evaluate(data=>localStorage.nestedCase=JSON.stringify(data),{hero,enemies,converted});
		await page.goto(url,{waitUntil:"commit"});
		const result=await (await page.waitForFunction(()=>window.result,null,{timeout:30000})).jsonValue();
		if(result.error)throw Error(result.error);
		assert.deepEqual(errors,[]);
		if(hero==="ganning")assert.deepEqual(result,[true,false,true,true,true,true,false,true,false,true]);
		console.log("PASS",hero,converted?"转化":"原牌");
	}
}).catch(e=>{console.error(e);process.exitCode=1});
