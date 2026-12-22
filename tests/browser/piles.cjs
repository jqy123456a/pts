const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");

async function verify({game, ui, lib, get, _status}) {
	const [hero, a, b] = game.players;
	const pile = ui.cardPile;
	const check = (ok, msg) => { if (!ok) throw Error(msg); };
	_status.auto = true;
	lib.config.game_speed = "vvfast";
	_status.currentPhase = hero;
	check(!game.ptsPiles && !hero.getTopCards, "残留独立牌堆");
	check(_status.ptsState.deck.length===161 && pile.childElementCount + game.players.reduce((n,p)=>n+p.countCards("h"),0)===161, "旧档恢复发牌");
	const top = pile.firstChild;
	await a.draw();
	check(a.getCards("h").includes(top), "敌方摸牌");
	const first = pile.firstChild;
	const judged = await b.judge(() => 1);
	check(judged.result.card === first, "敌方判定");
	_status.currentPhase = a;
	await hero.chooseToGuanxing(3);
	const next = pile.firstChild;
	await b.draw();
	check(b.getCards("h").includes(next), "观星后敌人应摸到同一牌堆顶");
	const black = [...pile.children].find(c => get.color(c) === "black");
	const red = [...pile.children].find(c => get.color(c) === "red");
	pile.prepend(black, red);
	a.addSkill("luoshen");
	await a.phaseZhunbei();
	check(a.getCards("h").includes(black) && !a.getCards("h").includes(red), "洛神");
	a.removeSkill("luoshen");
	for(const p of game.players) {
		const cs=p.getCards("h",{name:"wuxie"});
		if(cs.length) await p.discard(cs);
	}
	const n = pile.childElementCount;
	await a.useCard(game.createCard("wugu", "heart", 3), game.players.slice());
	check(pile.childElementCount === n-3, "五谷丰登");
	b.addSkill("guicai");
	const before = b.getCards("h");
	const changed = await a.judge(card => before.includes(card) ? 100 : -100);
	check(before.includes(changed.result.card) && !b.getCards("h").includes(changed.result.card), "鬼才改判");
	b.removeSkill("guicai");
	const stolen = hero.getCards("h")[0];
	await a.gain(stolen,hero);
	await a.discard(stolen);
	await game.washCard();
	check(pile.contains(stolen) && pile.contains(first), "公共洗牌");
}

withEngine(`
game.phaseLoop = () => game.createEvent("ptsTest").setContent(async function () {
	try {
		await (${verify})({game, ui, lib, get, _status});
		window.result = "pass";
	} catch (e) { window.result = e.stack; }
});`, async (page, url) => {
	page.on("pageerror", e => console.error(e.message));
	await page.addInitScript(() => {
		localStorage.pts_flow = "battle";
		localStorage.pts_run = JSON.stringify({
			hero:"zhugeliang", hp:4, hpMax:4, skills:[], deck:Array(80).fill("shan|heart|7"),
			pending:{type:"battle", enemies:["zhangfei","ganning"]},
		});
	});
	await page.goto(url, { waitUntil:"commit" });
	assert.equal(await (await page.waitForFunction(() => window.result)).jsonValue(), "pass");
	console.log("PASS 161张共享发牌、观星后敌方摸牌、判定、洛神、鬼才、五谷丰登和洗牌");
}).catch(err => { console.error(err); process.exitCode = 1; });
