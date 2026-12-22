// 每个场景单独开局。保留原生技能触发、伤害和牌区移动，只固定起手与行动。
const assert=require("node:assert/strict");
const withEngine=require("./engine.cjs");
async function verify({game,ui,get,lib,_status}){
	const [hero,meng,zhu,victim]=game.players;
	const foes=[meng,zhu,victim];
	const check=(ok,msg)=>{if(!ok)throw Error(hero.name+" "+msg)};
	Object.assign(lib.config,{animation:false,game_speed:"vvfast",background_audio:false,background_speak:false});
	game.delay=game.delayx=async()=>{};
	_status.auto=true;
	_status.gameDrawed=true;
	_status.currentPhase=hero;
	const pile=ui.cardPile;
	const take=name=>[...pile.children].find(c=>c.name===name&&!c.nature);
	const give=(p,name)=>{
		const c=take(name);
		p.directgain([c]);
		return c;
	};
	const [attack,invasion,heal,fire]=[0,1,2,3].map(i=>"pts_convert_"+i);
	const present=()=>check([attack,invasion,heal,fire].every(id=>hero.hasSkill(id)&&foes.every(p=>!p.hasSkill(id))),"转化归属");
	const use=async(id,c,targets)=>{
		const info=lib.skill[id];
		const e=hero.chooseToUse({type:"phase"});
		check(lib.filter.filterEnable(e,hero,id),"不能出牌 "+id);
		e.backup(id);
		check(e.filterCard(c,hero,e),"不能选素材");
		e.result={bool:true,skill:id,cards:[c],card:get.autoViewAs(info.viewAs,[c]),targets:targets.slice()};
		e.responded=true;
		await e;
		const used=hero.getHistory("useCard").at(-1);
		check(used?.skill===id&&used.cards[0]===c&&used.card.name===info.viewAs.name,"实际出牌错误");
	};
	const spent=id=>{
		check(hero.awakenedSkills.includes(id)&&!hero.hasSkill(id),"未消耗 "+id);
		present();
	};
	present();
	const name=hero.name;
	if(name==="sunce"||name==="jiangwei"){
		const key=name==="sunce"?"hunzi":"zhiji";
		const max=hero.maxHp;
		if(name==="sunce")hero.hp=1;
		await hero.phaseZhunbei();
		spent(key);
		check(hero.maxHp===max-1,"觉醒体力上限");
		check(name==="sunce"?hero.hasSkill("reyingzi")&&hero.hasSkill("gzyinghun"):hero.hasSkill("reguanxing"),"缺少觉醒技能");
		const n=hero.countCards("h"),hp=victim.hp;
		await use(attack,give(hero,"shan"),[victim]);
		check(victim.hp===hp-1&&hero.countCards("h")===n+Number(name==="sunce"),"觉醒后红杀或激昂错误");
	}else if(name==="machao"){
		hero.hp=1;
		hero.hujia=0;
		const c=give(hero,"sha");
		await hero.loseHp();
		check(hero.hp===1&&hero.isAlive()&&hero.getHistory("useCard").at(-1)?.skill===heal&&ui.discardPile.contains(c),"本回合濒死转桃");
		hero.hp=4;
		const shan=give(hero,"shan");
		_status.currentPhase=victim;
		await victim.useSkill("luanwu",[hero,meng,zhu]);
		check(victim.awakenedSkills.includes("luanwu")&&hero.hp===3&&hero.getCards("h").includes(shan),"敌方乱武误用转杀");
		_status.currentPhase=hero;
		await use(attack,shan,[victim]);
	}else if(name==="pangtong"){
		hero.hp=1;
		hero.hujia=0;
		const old=give(hero,"sha");
		_status.currentPhase=victim;
		await hero.link(true);
		await hero.loseHp();
		check(!hero.getHistory("useCard").some(e=>e.skill===heal),"回合外误转桃");
		_status.currentPhase=hero;
		spent("oldniepan");
		check(!hero.isLinked()&&hero.hp===3&&hero.countCards("h")===3&&ui.discardPile.contains(old),"涅槃重置");
		await use(attack,give(hero,"shan"),[victim]);
		spent("oldniepan");
	}else if(name==="jiaxu"){
		const hp=foes.map(p=>p.hp);
		const c=give(hero,"shan");
		await hero.useSkill("luanwu",foes.slice());
		spent("luanwu");
		check(foes.every((p,i)=>p.hp===hp[i]-1),"乱武失去体力");
		await use(attack,c,[victim]);
		spent("luanwu");
	}else if(name==="lvbu"){
		// 无双要求连续出两张闪。第一名敌人只有一张，第二名有两张。
		for(const [i,target] of [meng,zhu].entries()){
			for(let n=0;n<=i;n++)give(target,"shan");
			const hp=target.hp;
			hero.getStat().card.sha=0;
			await use(attack,give(hero,"shan"),[target]);
			check(target.hp===hp-1+i,"无双响应次数 "+target.name);
		}
	}else if(name==="zhangfei"){
		const hp=foes.map(p=>p.hp);
		for(const p of foes)await p.link(true);
		const c=give(hero,"shan");
		await use(fire,c,[victim]);
		for(const [i,p] of foes.entries()){
			const damage=p.getHistory("damage").at(-1);
			check(p.hp===hp[i]-1&&!p.isLinked()&&damage?.source===hero&&damage.nature==="fire","连环火伤 "+p.name);
		}
		check(ui.discardPile.contains(c)&&c.name==="shan","连环后原牌未回收");
	}else{
		// 对照原牌与转化牌。祸首改变来源，巨象收回实体牌。
		for(const converted of [false,true]){
			const hp=game.players.map(p=>p.hp);
			const c=give(hero,converted?"shan":"nanman");
			if(converted)await use(invasion,c,foes);
			else await hero.useCard(c,foes.slice());
			check(meng.hp===hp[1]&&zhu.hp===hp[2],"南蛮免疫");
			check(victim.hp===hp[3]-1&&victim.getHistory("damage").at(-1)?.source===meng,"祸首伤害来源");
			check(zhu.getCards("h").includes(c)&&c.name===(converted?"shan":"nanman"),"巨象实体牌");
			check(!lib.skill[invasion].viewAsFilter(zhu),"拾取卡牌继承转化");
		}
	}
	const material=give(hero,"shan");
	for(const p of foes){
		_status.currentPhase=p;
		check(!lib.skill[attack].viewAsFilter(hero)&&!lib.skill[attack].filterCard(material,hero),"敌方回合转化");
	}
	_status.currentPhase=hero;
	check(lib.skill[attack].viewAsFilter(hero),"回到玩家回合无法转化");
	const cards=[...pile.children,...ui.discardPile.children,...game.players.flatMap(p=>p.getCards("hej"))];
	check(cards.length===161&&new Set(cards).size===161,"牌数异常 "+cards.length);
	return name;
}
withEngine(`
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("ptsInteractions").setContent(async function(){
	try{window.result=await (${verify})({game,ui,get,lib,_status})}
	catch(e){window.result={error:e.stack}}
});`,async(page,url)=>{
	const errors=[];
	page.on("pageerror",e=>errors.push(e.message));
	await page.addInitScript(()=>{
		const hero=localStorage.testHero||"pangtong";
		localStorage.pts_flow="battle";
		localStorage.pts_run=JSON.stringify({hero,hp:4,hpMax:4,skills:[],
			conversions:[{from:"shan",to:"sha"},{from:"shan",to:"nanman"},{from:"sha",to:"tao"},{from:"shan",to:"sha|fire"}],
			pending:{type:"battle",enemies:["menghuo","zhurong",hero==="machao"||hero==="pangtong"?"jiaxu":"ganning"]}});
	});
	for(const name of ["pangtong","machao","sunce","jiangwei","jiaxu","sunquan","lvbu","zhangfei"]){
		if(page.url()!=="about:blank")await page.evaluate(n=>localStorage.testHero=n,name);
		await page.goto(url,{waitUntil:"commit"});
		const result=await (await page.waitForFunction(()=>window.result,null,{timeout:30000})).jsonValue();
		if(result.error)throw Error(result.error);
		assert.equal(result,name);
		assert.deepEqual(errors,[]);
		console.log("PASS",result);
	}
}).catch(e=>{console.error(e);process.exitCode=1});
