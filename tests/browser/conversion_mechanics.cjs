// 在真实角色和回合事件里检查技能归属、失效与恢复。
const assert=require("node:assert/strict");
const withEngine=require("./engine.cjs");
async function verify({game,ui,get,lib,_status}){
	const [hero,enemy]=game.players;
	const id="pts_convert_0",rule=lib.skill[id];
	const check=(ok,msg)=>{if(!ok)throw Error(msg)};
	_status.auto=true;
	_status.gameDrawed=true;
	_status.currentPhase=hero;
	Object.assign(lib.config,{animation:false,game_speed:"vvfast",background_audio:false,background_speak:false});
	game.delay=game.delayx=async()=>{};
	const take=()=>[...ui.cardPile.children].find(c=>c.name==="shan");
	const card=take();
	hero.directgain([card]);
	enemy.directgain([take()]);
	const enabled=p=>lib.filter.filterEnable({name:"chooseToUse",player:p,filterCard:c=>c.name==="wuzhong"},p,id);
	for(const blocker of ["fengyin","baiban"]){
		hero.addSkill(blocker);
		check(!hero.hasSkill("zhiheng")&&enabled(hero),blocker+" 封印范围");
		hero.removeSkill(blocker);
		check(hero.hasSkill("zhiheng")&&enabled(hero),blocker+" 解除异常");
	}
	// 明确点名禁用转化时，正在选择的素材和隐藏响应也应失效。
	hero.disableSkill("pts_test_block",id);
	const disabled=[!!enabled(hero),rule.viewAsFilter(hero),rule.filterCard(card,hero),rule.hiddenCard(hero,"wuzhong")];
	hero.enableSkill("pts_test_block");
	check(enabled(hero),"点名禁用解除失败");
	// 音洄从玩家的技能列表中复制技能，只应复制到制衡。
	const copy=game.createEvent("potyinhui");
	copy.player=enemy;
	copy.targets=[hero];
	copy.setContent(lib.skill.potyinhui.content);
	await copy;
	check(enemy.hasSkill("zhiheng")&&!enemy.hasSkill(id)&&enabled(hero),"音洄复制范围");
	// 即使第三方效果直接把技能加给敌人也不可用。
	enemy.addSkill(id);
	_status.currentPhase=enemy;
	check(!enabled(enemy)&&!rule.hiddenCard(enemy,"wuzhong")&&!rule.filterCard(enemy.getCards("h")[0],enemy),"复制后越权");
	enemy.removeSkill(id);
	_status.currentPhase=hero;
	await hero.reinitCharacter("sunquan","guanyu",false);
	check(!hero.hasSkill("zhiheng")&&hero.hasSkill("wusheng")&&enabled(hero),"换将");
	hero.reinit("guanyu","zhaoyun","nosmooth");
	check(!hero.hasSkill("wusheng")&&hero.hasSkill("longdan")&&enabled(hero),"变身");
	await hero.addAdditionalSkills("huashen","qixi");
	await hero.addAdditionalSkills("huashen","kanpo");
	check(!hero.hasSkill("qixi")&&hero.hasSkill("kanpo")&&enabled(hero),"化身替换");
	await hero.removeAdditionalSkills("huashen");
	check(!hero.hasSkill("kanpo")&&enabled(hero),"化身清除");
	await enemy.removeAdditionalSkills("potyinhui");
	await enemy.reinitCharacter("pot_xiaoqiao","ganning",false);
	delete _status.currentPhase;
	const log=[];
	lib.skill.pts_turn_check={
		charlotte:true,forced:true,popup:false,priority:100,
		trigger:{global:["phaseBefore","phaseBegin","phaseEnd","phaseAfter","phaseCancelled"]},
		async content(event,trigger){
			const stage=event.triggername, own=trigger.player===hero;
			const ok=!!enabled(hero);
			log.push([stage,own,trigger.skill||"",ok]);
			if(stage==="phaseBefore")trigger.phaseList=["phaseZhunbei"];
			if(stage==="phaseBegin"&&!trigger.skill&&own)hero.getStat().kill=1;
			if(stage==="phaseBegin"&&trigger.skill==="lianpo"&&own){
				const e=hero.chooseToUse({type:"phase"});
				e.backup(id);
				e.result={bool:true,skill:id,cards:[card],card:get.autoViewAs(rule.viewAs,[card]),targets:[hero]};
				e.responded=true;
				await e;
				check(hero.countCards("h")===2&&ui.discardPile.contains(card),"额外回合转化结算");
				hero.directgain([take()]);
			}
		}
	};
	game.finishSkill("pts_turn_check");
	hero.addSkill("pts_turn_check");
	hero.addSkill("lianpo");
	await hero.phase();
	check(!enabled(hero),"回合间仍可转化");
	await enemy.phase("fangquan2");
	await hero.turnOver(true);
	await hero.phase("fangquan2");
	check(!enabled(hero),"跳过回合后仍可转化");
	_status.currentPhase=hero;
	hero.removeSkill(id);
	check(!rule.viewAsFilter(hero)&&!rule.hiddenCard(hero,"wuzhong"),"移除后仍可转化");
	return {disabled,log};
}
withEngine(`
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("ptsMechanics").setContent(async function(){
	try{window.result=await (${verify})({game,ui,get,lib,_status})}
	catch(e){window.result={error:e.stack}}
});`,async(page,url)=>{
	const errors=[];
	page.on("pageerror",e=>errors.push(e.message));
	await page.addInitScript(()=>{
		localStorage.pts_flow="battle";
		localStorage.pts_run=JSON.stringify({hero:"sunquan",hp:4,hpMax:4,skills:[],
			conversions:[{from:"shan",to:"wuzhong"}],pending:{type:"battle",enemies:["pot_xiaoqiao"]}});
	});
	await page.goto(url,{waitUntil:"commit"});
	const result=await (await page.waitForFunction(()=>window.result,null,{timeout:30000})).jsonValue();
	if(result.error)throw Error(result.error);
	assert.deepEqual(result.disabled,[false,false,false,false]);
	const stages=["phaseBefore","phaseBegin","phaseEnd","phaseAfter"];
	const turn=(own,skill)=>stages.map(stage=>[stage,own,skill,own&&(stage==="phaseBegin"||stage==="phaseEnd")]);
	assert.deepEqual(result.log,[
		...turn(true,""),...turn(true,"lianpo"),...turn(false,"fangquan2"),
		["phaseBefore",true,"fangquan2",false],["phaseCancelled",true,"fangquan2",false]
	]);
	assert.deepEqual(errors,[]);
	console.log("PASS 封印与解除、音洄复制、换将、化身技能更换、连破额外回合和翻面跳过");
}).catch(e=>{console.error(e);process.exitCode=1});
