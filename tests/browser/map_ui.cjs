const assert = require("node:assert/strict");
const path = require("node:path");
const engine = require("./engine.cjs");

engine("window.mapTest = { game, _status };", async (page,url) => {
	page.setDefaultTimeout(25000);
	const errors = [];
	page.on("pageerror",e=>errors.push(e.message));
	await page.goto(url,{waitUntil:"commit"});
	await page.locator(".pts-start-new").click();
	await page.locator(".pts-roster .button.character").first().waitFor({state:"attached"});
	await page.evaluate(()=>[...document.querySelectorAll(".button.character")].find(b=>b.link==="guanyu").click());
	await page.locator(".pts-deploy").click();
	const next = page.locator(".pts2-mapnode.reach");
	await next.first().waitFor();
	const save = await page.evaluate(()=>localStorage.pts_run);
	await page.waitForFunction(()=>!document.querySelector(".pts2-toast.show"));
	await page.evaluate(async()=>{
		const {game,_status} = mapTest;
		const {genMap} = await import("/src/pts/map/gen.js");
		const {BAL} = await import("/src/pts/balance.js");
		const s = _status.ptsState;
		for(let seed=1;seed<=100;seed++){
			const map = genMap(seed,BAL);
			const out = (l,c)=>map.layers[l+1].filter(n=>map.edges.includes([l,c,n.c].join(",")));
			const cur = map.layers[5].find(n=>out(5,n.c).length===2 && out(5,n.c).some(b=>b.type==="elite"));
			if(!cur) continue;
			const route = [{l:5,c:cur.c}];
			for(let l=4;l>=0;l--) route.unshift({l,c:map.layers[l].find(n=>out(l,n.c).some(b=>b.c===route[0].c)).c});
			Object.assign(s,map,{path:route,cur:route.at(-1)});
			game.ptsRenderResume();
			return;
		}
		throw Error("未找到分叉样本");
	});
	assert.equal(await next.count(),2);
	assert.equal(await page.locator(".pts2-edge .past").count(),5);
	assert.equal(await page.locator(".pts2-edge .next").count(),2);
	assert.equal(await page.locator(".pts2-chip").count(),7);
	const snap = async name=>{
		if(process.env.MAP_SHOTS) await page.screenshot({path:path.join(process.env.MAP_SHOTS,name+".png")});
	};
	for (const [width,height,zoom] of [[1280,720,100],[800,600,130],[640,480,150],[1920,1080,80]]) {
		await page.setViewportSize({width,height});
		await page.evaluate(z=>{mapTest.game.ptsZoomBy(0);if(z!==100)mapTest.game.ptsZoomBy(z-100);},zoom);
		await page.waitForTimeout(700);
		await page.mouse.move(0,0);
		const elite = page.locator(".reach[data-kind=elite]");
		await elite.hover();
		await page.waitForTimeout(200);
		await snap("map-"+width);
		assert.equal(await page.locator(".next.hover").count(),1);
		assert.equal(await page.locator(".pts2-tip b").innerText(),"精英");
		assert.ok(await page.evaluate(()=>{
			const frame = document.querySelector(".pts2-scroll").getBoundingClientRect();
			return [...document.querySelectorAll(".pts2-mapnode.reach,.pts2-mapnode.cur,.pts2-tip,.pts2-pin")].every(e=>{
				const r = e.getBoundingClientRect();
				return r.left>=0 && r.right<=innerWidth+1 && r.top>=frame.top-1 && r.bottom<=frame.bottom+1;
			});
		}),"可达节点与提示完整可见 "+width);
		await page.mouse.move(0,0);
		assert.equal(await page.locator(".next.hover").count(),0);
	}
	await page.setViewportSize({width:800,height:600});
	await page.waitForTimeout(650);
	const top = () => page.locator(".pts2-scroll").evaluate(e=>e.scrollTop);
	const advance = () => page.evaluate(()=>{
		const {game,_status} = mapTest;
		const s = _status.ptsState;
		const l = s.cur.l+1;
		const n = s.layers[l].find(b=>s.edges.includes([s.cur.l,s.cur.c,b.c].join(",")));
		s.cur = {l,c:n.c};
		s.path.push(s.cur);
		game.ptsRenderResume();
		return document.querySelector(".pts2-scroll").scrollTop;
	});
	await page.emulateMedia({reducedMotion:"no-preference"});
	const start = await top();
	assert.ok(Math.abs(await advance()-start)<2);
	await page.waitForFunction(y=>Math.abs(document.querySelector(".pts2-scroll").scrollTop-y)<2,start-112);
	await page.emulateMedia({reducedMotion:"reduce"});
	assert.ok(Math.abs(await advance()-(start-224))<2);
	assert.equal(await page.evaluate(()=>localStorage.pts_run),save);
	await page.locator(".pts2-mapnode[data-kind=boss]").first().hover();
	await page.waitForTimeout(220);
	await snap("boss");
	assert.equal(await page.locator(".pts2-tip b").innerText(),"首领");
	assert.deepEqual(errors,[]);
	console.log("PASS 地图实际路径、分叉悬停、四档窗口与缩放、平滑移动、减少动态效果和存档隔离");
});
