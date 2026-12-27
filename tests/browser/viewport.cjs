// 使用独立存档，暂停回合循环，实测视口内的点击区域和发牌后的重排。
const assert = require("node:assert/strict");
const engine = require("./engine.cjs");
engine(`
	window.viewTest = { game, _status };
	game.ptsPickEnemies = () => ["ganning","zhaoyun","machao"];
	game.phaseLoop = () => game.createEvent("checkLayout").setContent(async function () {
		window.dealt = true;
	});
`, async (page, url) => {
	page.setDefaultTimeout(20000);
	const resize = (width,height) => page.setViewportSize({width,height});
	const next = page.locator(".pts2-mapnode.reach").first();
	const errors = [];
	page.on("pageerror", e => errors.push(e.message));
	async function actions() {
		await resize(640,480);
		const scroll = page.locator(".pts2-scrollbody");
		await scroll.waitFor();
		await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
		const positions = [];
		const hint = page.locator(".pts2-scrollhint");
		assert.ok(await hint.evaluate(e=>e.getBoundingClientRect().bottom <= document.querySelector(".pts2-scrollbody").getBoundingClientRect().top+1));
		for (const bottom of [false,true]) {
			await scroll.evaluate((s,end) => s.scrollTop = end ? s.scrollHeight : 0,bottom);
			await page.waitForFunction(() => {
				const buttons = [...document.querySelectorAll(".pts-fixed-actions button")];
				const end = document.querySelector(".pts2-scrollbody").getBoundingClientRect().bottom;
				return buttons.length === 3 && buttons.every(b => {
					const r = b.getBoundingClientRect();
					return r.top >= end-1 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth &&
						(b.disabled || b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
				});
			});
			positions.push(await page.locator(".pts-fixed-actions").boundingBox());
		}
		assert.deepEqual(positions[0],positions[1]);
		await resize(800,600);
	}
	await resize(800,600);
	await page.goto(url,{waitUntil:"commit"});
	await page.locator(".pts-start-new").click();
	await page.locator(".pts-roster .button.character").first().waitFor({state:"attached"});
	await page.evaluate(()=>[...document.querySelectorAll(".button.character")].find(b=>b.link==="guanyu").click());
	await page.locator(".pts-deploy").click();
	await next.waitFor();
	await resize(1280,720);
	await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
	const map = await page.locator(".pts2-root").boundingBox();
	assert.ok(map.width >= 1279 && map.height >= 719,JSON.stringify(map));
	const original = await page.evaluate(()=>{
		const {game,_status} = viewTest;
		const save = JSON.parse(localStorage.pts_run);
		_status.ptsState.layers[0].forEach(n=>n.type="shop");
		_status.ptsState.gold=800;
		game.ptsRenderResume();
		return save;
	});
	await next.click();
	await page.locator(".market-item").first().waitFor();
	await actions();
	await page.evaluate(s=>{
		document.querySelector(".pts-market").ptsClose();
		const {game,_status} = viewTest;
		_status.ptsState=s;
		game.ptsSaveRun();
		game.ptsRenderResume();
	},original);
	await next.click();
	await page.waitForFunction(()=>window.dealt);
	for (let i=0;i<3;i++) await page.getByLabel("放大",{exact:true}).click();
	for (const [w,h,zoom] of [[800,600,130],[1280,720,130],[800,600,300],[800,600,100]]) {
		await resize(w,h);
		if (zoom===300) await page.evaluate(()=>viewTest.game.ptsZoomBy(170));
		if (zoom===100) await page.locator(".pts-zoom-reset").click();
		assert.equal(await page.locator(".pts-zoom-reset").innerText(),zoom+"%");
		await page.waitForFunction(() => {
			const cards = [...document.querySelectorAll("#handcards1 .card")];
			return cards.length===6 && cards.every(c=>{
				const r = c.getBoundingClientRect();
				return r.width>0 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
			});
		});
	}
	await page.evaluate(()=>{
		const {game} = viewTest;
		game.players.slice(1).forEach(p=>p.classList.add("dead"));
		game.ptsCheckResult();
	});
	await page.locator(".pts2-rewards").waitFor();
	await actions();
	assert.deepEqual(errors,[]);
	console.log("PASS 地图即时适配、三敌手牌缩放、商店与奖励固定操作栏");
});
