const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");
async function verify({game,ui,lib,get,_status}) {
	const [hero,enemy] = game.players;
	const check = (ok,msg) => {if (!ok) throw Error(msg);};
	lib.config.game_speed = "vvfast";
	lib.config.auto_confirm = false;
	const pile = ui.cardPile;
	const find = (name,nature="") => [...pile.children].find(c=>c.name===name && (c.nature||"")===nature);
	check(pile.childElementCount === 161, "共享牌堆应有161张");
	const rule = lib.skill.pts_convert_0;
	check(hero.hasSkill("pts_convert_0") && !enemy.hasSkill("pts_convert_0"), "技能仅玩家持有");
	_status.currentPhase = hero;
	const fire = find("sha","fire");
	check(rule.filterCard(find("sha")) && !rule.filterCard(fire) && !rule.filterCard(find("sha","thunder")), "属性杀混用");
	pile.prepend(fire);
	const judged = await enemy.judge(()=>1);
	check(judged.result.card === fire && fire.name==="sha" && fire.nature==="fire", "判定被改写");
	const sha = find("sha");
	hero.directgain([sha]);
	enemy.directgain([find("sha")]);
	check(rule.viewAsFilter(hero) && !rule.viewAsFilter(enemy), "转化权限");
	check(hero.hasShan() && hero.hasSha(),"自己的回合应保留原牌及转化选项");
	hero.storage.qianxi2 = get.color(sha);
	hero.addSkill("qianxi2");
	check(!rule.viewAsFilter(hero) && !hero.hasShan(),"潜袭禁用的手牌不能转化");
	hero.removeSkill("qianxi2");
	delete hero.storage.qianxi2;
	delete _status.currentPhase;
	check(!rule.viewAsFilter(hero) && !hero.hasShan(),"回合间不可转化");
	_status.currentPhase = enemy;
	check(!hero.hasShan() && !rule.hiddenCard(hero,"shan") && hero.hasSha(),"回合外禁用转化，保留原牌");
	lib.config.skip_shan = true;
	await enemy.useCard(game.createCard("sha","club",6),hero);
	check(hero.hp===3 && hero.getCards("h").includes(sha),"回合外不应杀转闪");
	hero.addSkill("longdan");
	check(hero.hasShan(),"龙胆回合外应可用");
	await enemy.useCard(game.createCard("sha","club",6),hero);
	check(hero.hp===3 && !hero.countCards("h") && ui.discardPile.contains(sha),"龙胆回合外响应失败");
	hero.removeSkill("longdan");
	const shan = find("shan");
	hero.directgain([shan]);
	_status.currentPhase = hero;
	await hero.chooseToUse({filterCard:card=>card.name==="wuzhong",forced:true});
	check(hero.countCards("h")===2 && ui.discardPile.contains(shan) && shan.name==="shan", "闪转无中生有失败");
	await hero.discard(hero.getCards("h"));
	const wine = find("jiu");
	hero.directgain([wine]);
	await hero.chooseToUse({filterCard:card=>card.name==="zhuge",forced:true});
	check(hero.getVEquip("zhuge")?.cards.includes(wine) && hero.hasSkill("zhuge_skill"), "酒转连弩未装备 " + hero.getVCards("e").map(c=>c.name) + " / " + get.position(wine));
	await hero.discard(hero.getCards("e"));
	check(ui.discardPile.contains(wine) && wine.name==="jiu" && !hero.getVEquip("zhuge"), "卸下连弩未恢复原牌");
	const delay = find("lebu");
	hero.directgain([delay]);
	check(hero.canSave(hero) && !hero.canSave(enemy), "酒的救援目标错误");
	_status.currentPhase = enemy;
	check(!hero.canSave(hero), "回合外不能转酒自救");
}
withEngine(`
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("ptsConvertTest").setContent(async function(){
	try {
		await (${verify})({game,ui,lib,get,_status});
		window.result="pass";
	} catch(e) {window.result=e.stack;}
});`,async(page,url)=>{
	page.setDefaultTimeout(7500);
	page.on("pageerror", e=>console.error(e.message));
	await page.addInitScript(()=>{
		localStorage.pts_flow="battle";
		localStorage.pts_run=JSON.stringify({hero:"zhangfei",hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["ganning"]},
			conversions:[{from:"sha",to:"shan"},{from:"shan",to:"wuzhong"},{from:"sha|fire",to:"tao"},{from:"jiu",to:"zhuge"},{from:"lebu",to:"jiu"}]});
	});
	await page.goto(url,{waitUntil:"commit"});
	try {
		for(const label of ["龙胆","闪 → 无中生有","酒 → 诸葛连弩"]) {
			const button = page.getByText(label,{exact:true}).last();
			await button.waitFor();
			if(label==="龙胆") assert.equal(await page.getByText("杀 → 闪",{exact:true}).count(),0);
			await button.click();
			await page.locator("#me .card.selectable").first().click();
			await page.getByText("确定",{exact:true}).last().click();
		}
		assert.equal(await (await page.waitForFunction(()=>window.result)).jsonValue(),"pass");
	} catch(e) {console.error(await page.evaluate(()=>[window.result,document.body.innerText.slice(-450)]));throw e;}
	console.log("PASS 玩家专属转化技、普通杀与属性杀、潜袭、回合外禁用转化与龙胆响应、主动闪转无中生有、酒转连弩、原牌回收");
}).catch(e=>{console.error(e);process.exitCode=1});
