// 第 14 层真实地图点击、读档、发牌与重开，只替换回合循环和对手抽取。
const assert = require("node:assert/strict");
const engine = require("./engine.cjs");
engine(`
	window.test = {game,_status};
	game.ptsPickEnemies = () => ["ganning","zhaoyun","machao"];
	game.phaseLoop = () => game.createEvent("verifySupply").setContent(async function () {
		const state = _status.ptsState;
		if (state.pending.type === "elite") {
			for (const p of game.players.slice(1)) p.classList.add("dead");
			game.ptsCheckResult();
			game.ptsCheckResult();
		} else {
			window.hands = game.players.map(p => p.countCards("h"));
		}
	});
`, async (page,url) => {
	page.setDefaultTimeout(30000);
	const errors = [];
	page.on("pageerror",e=>errors.push(e.message));
	await page.goto(url,{waitUntil:"commit"});
	const play = page.locator(".pts2-mbtn.primary");
	await play.click();
	await page.locator(".pts-roster .button.character").first().waitFor({state:"attached"});
	await page.evaluate(()=>[...document.querySelectorAll(".button.character")].find(b=>b.link==="guanyu").click());
	await page.locator(".pts-deploy").click();
	const read = () => page.evaluate(()=>JSON.parse(localStorage.pts_run));
	const base = await read();
	const next = page.locator(".pts2-mapnode.reach").first();
	const setup = async (type,hp) => {
		await page.evaluate(({s,type,hp})=>{
			const {game,_status} = window.test;
			for (const screen of document.querySelectorAll(".pts2-screen")) screen.ptsClose();
			s.cur={l:12,c:0}; s.path=[s.cur]; s.lateShopDone=true;
			s.hp=hp; s.bonuses.opening=3;
			s.layers[12][0].type="battle";
			s.layers[13].forEach(n=>n.type=type);
			_status.ptsState=s;
			game.ptsSaveRun();
			game.ptsRenderResume();
		},{s:base,type,hp});
		await next.click();
	};
	await setup("elite",2);
	await page.locator(".pts2-rewards").waitFor();
	const won=await read();
	assert.equal(won.hp,3);
	assert.equal(won.rewardPending.eliteHeal,1);
	assert.equal(won.gold,base.gold+won.rewardPending.baseGold);
	await page.getByText("免费刷新 2/2",{exact:true}).click();
	assert.equal((await read()).hp,3);
	await setup("rest",3);
	assert.equal((await read()).hp,4);
	assert.ok(!(await read()).bossCamp);
	await setup("rest",4);
	const camp=await read();
	assert.equal(camp.gold,base.gold);
	assert.equal(camp.bossCamp,true);
	await page.keyboard.press("Escape");
	await page.reload({waitUntil:"commit"});
	await play.click();
	await next.waitFor();
	assert.deepEqual((await read()).edges,base.edges);
	assert.match(await next.getAttribute("aria-label"),/起手\+1/);
	await next.hover();
	assert.match(await page.locator(".pts2-tip").innerText(),/起手\+1/);
	assert.equal(await page.locator(".pts2-tip").evaluate(e=>e.style.opacity),"1");
	await next.click();
	await page.waitForFunction(()=>window.hands);
	assert.deepEqual(await page.evaluate(()=>window.hands),[10,4,3,3]);
	await page.getByText("重开本场",{exact:true}).click();
	await page.evaluate(()=>delete window.hands);
	await page.getByRole("button",{name:"确定",exact:true}).click();
	await page.waitForFunction(()=>window.hands);
	assert.deepEqual(await page.evaluate(()=>window.hands),[10,4,3,3]);
	await page.evaluate(()=>{
		const {game}=window.test;
		game.over=()=>{};
		for(const p of game.players.slice(1)) p.classList.add("dead");
		game.ptsCheckResult();
	});
	const finished=await read();
	assert.ok(finished.finished && !finished.bossCamp);
	assert.equal(finished.bonuses.opening,3);
	assert.deepEqual(errors,[]);
	console.log("PASS 第14层精英回复、刷新、篝火、旧地图恢复、首领实际手牌、重开和补给清除");
}).catch(e=>{console.error(e);process.exitCode=1});
