// node tests/browser/round4.cjs。独立存档，运行引擎事件，只拦截战后重载与结束界面。
const assert = require("node:assert/strict");
const engine = require("./engine.cjs");

async function verify({ game, lib, get, ui, _status }) {
	const state = _status.ptsState, hero = game.ptsHero;
	const [, a, b] = game.players, ends = [];
	const check = (ok, msg) => { if (!ok) throw Error(msg); };
	_status.auto = true;
	game.delay = game.delayx = async () => {};
	game.over = won => ends.push(won);
	game.reload = () => {};
	const save = game.ptsSaveRun;
	let writes = 0;
	game.ptsSaveRun = () => { writes++; return save(); };
	check(_status.gameStarted && _status.gameDrawed, "发牌及开战事件");
	check(hero === game.me && hero.side && !a.side && hero.isEnemyOf(a), "双方阵营");
	check(hero.identity === "pts_ally" && a.identity === "pts_enemy" && !get.zhu(hero), "身份残留");
	check(game.players.every(p => !p.isZhu2()), "主公身份");
	if (window.kind === "hidden") {
		check(hero.isUnseen(2) && b.isUnseen(2), "提前亮将");
		check(hero.storage.rawHp === 2 && hero.storage.rawMaxHp === 4, "隐匿入场体力");
		const turn = hero.phase();
		turn.phaseList = ["phaseZhunbei"];
		await turn;
		check(!hero.isUnseen(2) && hero.hp === 2 && hero.maxHp === 4, "亮将回血");
		await b.loseHp();
		check(!b.isUnseen(2) && b.maxHp === 2, "隐匿副将上限");
		check(hero.hasSkill("smyyingshi"), "鹰视未恢复");
	} else if (window.kind === "qixin") {
		check(hero.storage.dcqixin_hp?.join() === "2,2", "齐心初值");
		await game.createEvent("dcqixin").set("player",hero).setContent(lib.skill.dcqixin.content);
		check(hero.hp === 2 && hero.storage.dcqixin, "切换形态");
		// 主动切换后技能暂时失效，使用牌后恢复。清空手牌防止随机桃酒救援。
		await hero.useCard(game.createCard("wuzhong","heart",7), hero);
		check(!hero.isTempBanned("dcqixin"), "齐心使用牌后未恢复");
		for (const p of game.players) await p.discard(p.getCards("h"));
		await hero.loseHp(2);
		check(hero.isAlive() && hero.hp === 2 && hero.storage.dcqixin_die && !ends.length,
			"齐心救命 " + JSON.stringify([hero.hp,hero.storage.dcqixin_die,ends]));
		await hero.die();
		check(ends.join() === "false" && state.defeated && !state.pending && writes === 1, "真正战败");
	} else if (window.kind === "control") {
		check(!hero.hasSkill("jijiang") && !a.hasSkill("hujia") && !b.hasSkill("jiuyuan"), "主公技被授予");
		check(a.isFriendOf(b) && get.attitude(a,b) > 0 && get.attitude(a,hero) < 0, "AI 态度");
		game.me = a;
		await a.die();
		check(hero.isAlive() && state.pending && !ends.length, "临时操控对象死亡误判");
		game.me = hero;
		await b.die();
		game.ptsCheckResult();
		check(ends.join() === "true" && state.hp === 2 && state.rewardPending?.options.length === 3 && writes === 1, "奖励或存档重复");
	} else if (window.kind === "revive") {
		lib.skill.pts_revive_test = {
			trigger: { player:"dieAfter" }, forced:true, forceDie:true, silent:true,
			async content(event, trigger, player) {
				player.removeSkill("pts_revive_test");
				await player.reviveEvent(2);
			}
		};
		a.addSkill("pts_revive_test");
		await a.die();
		check(a.isAlive() && state.pending && !ends.length && !writes, "最后一敌复活前结算");
		await a.die();
		check(ends.join() === "true" && writes === 1, "复活后真正击败");
	} else if (window.kind === "nested") {
		lib.skill.pts_nested_test = {
			trigger: { player:"die" }, forced:true, forceDie:true, silent:true,
			async content() {
				await game.ptsHero.die();
			}
		};
		a.addSkill("pts_nested_test");
		await a.die();
		check(!hero.isAlive() && state.defeated && !state.rewardPending && ends.join() === "false" && writes === 1,
			"嵌套死亡提前发奖或重复结算");
	} else if (window.kind === "beforeReveal") {
		check(hero.isUnseen(2), "应处于隐匿状态");
		await a.die();
		check(state.hp === 2 && ends.join() === "true", "未亮将时不能保存占位体力");
	} else if (window.kind === "side") {
		b.side = hero.side;
		hero.storage.sm_tuanlian = ["zhaoyun"];
		check(!lib.skill.sm_kuangchi.filter({player:a},hero) && lib.skill.sm_kuangchi.filter({player:b},hero), "狂驰跨阵营");
		await a.die();
		check(ends.join() === "true" && writes === 1, "同侧角色阻塞结算");
	} else if (window.kind === "horse") {
		const friends = lib.element.player.getFriends;
		_status.characterlist ??= [];
		a.storage.sm_tuanlian = ["zhaoyun"];
		a.addSkill("sm_kuangchi");
		// 固定选择一张赛马，仍执行原始死亡触发和爬塔复活结算。
		lib.skill.sm_kuangchi.cost = async function (event) {
			event.result = { bool:true, cost_data:"zhaoyun" };
		};
		await b.die({source:a});
		check(b.isAlive() && b.name === "zhaoyun" && b.side === a.side && b.isEnemyOf(hero), "狂驰复活");
		check(lib.element.player.getFriends === friends && !b.zombieshibian && !ends.length, "狂驰改写阵营");
	} else if (window.kind === "rest") {
		await a.rest({type:"round",count:1});
		await b.die();
		check(a.isRest() && !ends.length && !writes, "休整误判为死亡");
		await a.restEnd({hp:2});
		await a.die();
		check(ends.join() === "true", "结束休整后不能结算");
	} else if (window.kind === "enemyFang") {
		const place = a.addToExpansion(Array.from(ui.cardPile.children).slice(0,36),"gain2");
		place.gaintag.add("old_jijun");
		await place;
		const allyHp = b.hp;
		await a.phaseJieshu();
		check(hero.hp === 1 && b.hp === allyHp && !ends.length && state.pending, "敌方方统误伤队友或越过结算");
	} else if (window.kind === "fang") {
		const cards = Array.from(ui.cardPile.children).slice(0,37);
		const place = hero.addToExpansion(cards,"gain2");
		place.gaintag.add("old_jijun");
		await place;
		check(hero.getExpansions("old_jijun").length === 37, "方统素材未就位");
		const before = [a.hp,b.hp];
		await hero.phaseJieshu();
		check(hero.getExpansions("old_jijun").length === 1 && a.hp === before[0]-1 && b.hp === before[1]-1,
			"方统目标或消耗 " + JSON.stringify([hero.getSkills(false),hero.getExpansions("old_jijun").length,before,a.hp,b.hp,ends]));
		check(state.pending && !ends.length && !writes, "方统跳过战斗");
	}
	return "pass";
}

engine(`
game.phaseLoop = () => game.createEvent("ptsFourth").setContent(async function () {
	try { window.report = await (${verify})({ game,lib,get,ui,_status }); }
	catch (e) { window.report = e.stack; }
});`, async (page,url) => {
	const cases = {
		hidden:["jin_simayi","machao","jin_simayi"],
		qixin:["liuxiecaojie","machao"],
		control:["liubei","caocao","sunquan"],
		revive:["guanyu","machao"],
		nested:["guanyu","machao"],
		beforeReveal:["jin_simayi","machao"],
		enemyFang:["guanyu","zhangliang","machao"],
		side:["guanyu","machao","ganning"],
		horse:["guanyu","machao","ganning"],
		rest:["guanyu","machao","ganning"],
		fang:["zhangliang","machao","ganning"],
	};
	for (const [kind,[hero,...enemies]] of Object.entries(cases)) {
		if (process.argv.length > 2 && !process.argv.slice(2).includes(kind)) continue;
		const p = await page.context().browser().newPage();
		try {
			await p.addInitScript(({kind,hero,enemies})=>{
				window.kind = kind;
				localStorage.gplv3_noname_alerted = "true";
				localStorage["noname_0.9_directstart"] = "true";
				localStorage.pts_flow = "battle";
				localStorage.pts_run = JSON.stringify({hero,hp:2,hpMax:4,skills:[],pending:{type:"battle",enemies}});
			},{kind,hero,enemies});
			await p.goto(url,{waitUntil:"commit"});
			const result = await (await p.waitForFunction(()=>window.report,null,{timeout:45000})).jsonValue();
			assert.equal(result,"pass");
			console.log("PASS round4",kind);
		} catch(e) {
			console.error("FAIL round4",kind,e.message.slice(0,650));
			process.exitCode=1;
		} finally { await p.close(); }
	}
}).catch(e=>{console.error(e); process.exitCode=1;});
