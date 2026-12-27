const assert = require("node:assert/strict");
const out = process.env.PTS_SHOTS;
if(out) require("node:fs").mkdirSync(out,{recursive:true});
require("./engine.cjs")("window.chronicleTest={game,_status}",async(page,url)=>{
	const errors=[];
	page.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});
	const shot=async name=>{
		await page.waitForTimeout(350);
		if(out) await page.screenshot({path:out+"/"+name+".png"});
	};
	await page.goto(url,{waitUntil:"commit"});
	await page.locator(".pts-start-new").click();
	await page.locator(".pts-roster .button.character").first().waitFor({state:"attached"});
	await page.evaluate(()=>[...document.querySelectorAll(".button.character")].find(b=>b.link==="guanyu").click());
	await page.locator(".pts-deploy").click();
	await page.locator(".pts2-mapnode.reach").first().waitFor();
	const seed=await page.evaluate(()=>JSON.parse(localStorage.pts_run));
	for(const id of ["recruit","bandit","doctor","arsenal","gamble","refugee","relic","hermit"]){
		await page.evaluate(id=>{
			const {game,_status}=chronicleTest;
			const s=_status.ptsState;
			Object.assign(s,{eventPending:id,gold:id==="refugee"?80:0,hp:id==="refugee"?4:2});
			game.ptsSaveRun();
			game.ptsRenderResume();
		},id);
		const buttons=page.locator(".ink-options button");
		assert.equal(await buttons.count(),2);
		if(id==="doctor")assert.deepEqual(await page.locator(".ink-options button:disabled em").allTextContents(),["还差 45 金币","至少需 3 点体力"]);
		if(id==="refugee"){
			await page.locator(".pts2-toast.show").waitFor({state:"hidden"});
			await shot("event");
		}
		if(id==="relic"){
			await page.setViewportSize({width:640,height:480});
			await page.locator(".pts2-toast.show").waitFor({state:"hidden"});
			await shot("small-event");
		}
		await page.locator(".ink-actions button").click();
		assert.equal(await page.evaluate(()=>JSON.parse(localStorage.pts_run).eventPending),null);
	}
	for (const won of [false,true]){
		await page.setViewportSize({width:1280,height:720});
		await page.evaluate(({won,s})=>{
			const route=["battle","event","elite","rest","shop","battle","elite","event","chest","battle","elite","rest","battle","rest","boss"];
			s.path=route.slice(0,won?15:7).map((type,l)=>{
				s.layers[l][0].type=type;
				return {l,c:0};
			});
			s.cur=s.path.at(-1);
			if(!won)s.edges.push("6,0,0");
			Object.assign(s,{finished:won,defeated:!won,hp:won?2:0,gold:92,difficulty:4,
				skills:["yingzi","zhiheng","mashu"],bonuses:{opening:2,draw:1,sha:1},
				conversions:[{from:"shan",to:"sha"},{from:"sha",to:"wuzhong"}]});
			localStorage.pts_run=JSON.stringify(s);
		},{won,s:seed});
		await page.reload({waitUntil:"commit"});
		await page.locator(won?".pts-victory":".pts-defeat").waitFor();
		assert.equal(await page.locator(".ink-route span").count(),won?15:7);
		assert.match(await page.locator(".ink-scene p").innerText(),won?/胜 8 战/:/胜 3 战/);
		assert.match(await page.locator(".ink-line").last().innerText(),/无中生有/);
		assert.equal(await page.evaluate(()=>localStorage.getItem("pts_run")),null);
		await shot(won?"win":"loss");
		await page.setViewportSize({width:640,height:480});
		await shot(won?"small-win":"small-loss");
		await page.getByText("返回主菜单",{exact:true}).click();
		await page.locator(".pts-start-new").click();
		await page.locator(".pts-heroes").waitFor();
		await page.locator(".pts-hero-back").click();
	}
	assert.deepEqual(errors,[]);
	console.log("PASS 八个事件、条件禁用、路线计数、胜败回顾、清档及重新选将");
}).catch(e=>{console.error(e);process.exitCode=1});
