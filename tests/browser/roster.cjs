const assert = require("node:assert/strict");
const path = require("node:path");
const engine = require("./engine.cjs");

engine(`
	window.rosterTest = {game,lib,get,heroSkillsOf};
	window.expectedRoster = () => {
		const d = ui.create.characterDialog(id=>isHidden(id)||!lib.character[id]||
			(typeof lib.character[id][4]!=="number"&&!Array.isArray(lib.character[id][4])));
		const ids = d.buttons.map(b=>b.link);
		d.remove();
		return ids;
	};
`, async (page,url)=>{
	page.setDefaultTimeout(25000);
	const errors = [];
	page.on("pageerror",e=>errors.push(e.message));
	const click = selector => page.locator(selector).click();
	const cards = page.locator(".pts-roster .button.character:not(.nodisplay)");
	const query = page.locator(".pts-roster input");
	const selected = () => page.locator(".chosen-hero").evaluate(b=>b.link);
	const save = () => page.evaluate(()=>localStorage.pts_run);
	const snap = async name=>{
		if(process.env.HERO_SHOTS) await page.screenshot({path:path.join(process.env.HERO_SHOTS,name+".png")});
	};
	await page.goto(url,{waitUntil:"commit"});
	await page.locator(".pts-ranks button").nth(4).click();
	await click(".pts-start-new");
	await query.waitFor();
	const ids = await cards.evaluateAll(bs=>bs.map(b=>b.link));
	assert.deepEqual(ids,await page.evaluate(()=>expectedRoster()));
	console.log("选将名单",ids.length);
	for (const [width,height,z] of [[1280,720,100],[800,600,130],[640,480,150],[1920,1080,80]]) {
		await page.setViewportSize({width,height});
		await page.evaluate(z=>{rosterTest.game.ptsZoomBy(0);if(z!==100)rosterTest.game.ptsZoomBy(z-100);},z);
		await page.waitForTimeout(750);
		await snap("heroes-"+width);
		assert.ok(await page.evaluate(()=>{
			const list = document.querySelector(".roster-scroll");
			const detail = document.querySelector(".hero-skills");
			const controls = document.querySelectorAll(".pts-roster button,.pts-roster input,.pts-roster select");
			return list.scrollWidth<=list.clientWidth+1 && detail.scrollWidth<=detail.clientWidth+1 &&
				[...controls].every(b=>{
					const r=b.getBoundingClientRect();
					return r.left>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 &&
						b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
				});
		}),"遮挡或溢出 "+width);
	}
	await page.setViewportSize({width:1280,height:720});
	await page.evaluate(()=>rosterTest.game.ptsZoomBy(0));
	for (const q of ["关羽","guanyu","gy","武圣","^关羽$"]) {
		await query.fill(q);
		assert.ok(await cards.evaluateAll(bs=>bs.some(b=>b.link==="guanyu")),q);
	}
	await query.fill("不能匹配的名字[");
	for(const b of [".pts-deploy",".pts-favorite",".random-hero"]) assert.ok(await page.locator(b).isDisabled());
	await click(".clear-filter");
	await click('[data-group="shu"]');
	await page.getByLabel("武将包",{exact:true}).selectOption("standard");
	await page.getByLabel("首字母",{exact:true}).selectOption("g");
	const pool = await cards.evaluateAll(bs=>bs.map(b=>b.link));
	assert.ok(pool.includes("guanyu") && pool.length<ids.length);
	for(let i=0;i<5;i++){
		await click(".random-hero");
		assert.ok(pool.includes(await selected()));
	}
	await click(".clear-filter");
	await query.fill("曹操");
	await page.locator('.pts-roster .character[aria-label="曹操"]').first().click();
	assert.equal(await selected(),"caocao");
	const lord = await page.locator(".hero-skills .skill-unavailable").innerText();
	assert.match(lord,/护驾/);
	assert.match(lord,/爬塔模式下不可用/);
	await click(".pts-favorite");
	await click('[data-kind="fav"]');
	assert.equal(await cards.count(),1);
	await page.locator(".starred .hero-star").waitFor();
	await snap("favorite");
	assert.equal(await save(),undefined);
	await click(".pts-hero-back");
	await click(".pts-start-new");
	await click('[data-kind="fav"]');
	assert.equal(await selected(),"caocao");
	await click(".pts-favorite");
	assert.equal(await cards.count(),0);
	await click(".clear-filter");
	for(const [id,tag] of [["huaman",".awaken"],["caomao",".limited"],["mb_shen_lvbu",".locked-tag"]]){
		await query.fill(id);
		assert.equal(await selected(),id);
		assert.ok(await page.locator(".hero-skills "+tag).count()>0,id);
	}
	assert.ok(await page.locator(".hero-skills").evaluate(e=>{e.scrollTop=e.scrollHeight;return e.scrollTop>0;}));
	await query.fill("guanyu");
	assert.equal(await selected(),"guanyu");
	await click(".pts-deploy");
	await page.locator(".pts2-mapnode.reach").first().waitFor();
	const before = await save();
	assert.equal(JSON.parse(before).hero,"guanyu");
	assert.equal(JSON.parse(before).difficulty,5);
	await page.reload({waitUntil:"commit"});
	await click(".pts-start-new");
	await page.getByRole("button",{name:"选择武将"}).click();
	await click('[data-kind="recent"]');
	assert.equal(await selected(),"guanyu");
	await click(".clear-filter");
	await click(".random-hero");
	await click(".pts-hero-back");
	assert.equal(await save(),before);
	await page.getByText("设 置",{exact:true}).click();
	await page.getByText("仅三国杀",{exact:true}).click();
	await page.keyboard.press("Escape");
	await click(".pts-start-new");
	await page.getByRole("button",{name:"选择武将"}).click();
	await query.waitFor();
	const expanded = await cards.evaluateAll(bs=>bs.map(b=>b.link));
	assert.deepEqual(expanded,await page.evaluate(()=>expectedRoster()));
	console.log("全部武将名单",expanded.length);
	await page.evaluate(()=>rosterTest.lib.config.favouriteCharacter.push("guanyu"));
	await click('[data-kind="fav"]');
	assert.equal(await selected(),"guanyu");
	assert.equal(await save(),before);
	assert.deepEqual(errors,[]);
	console.log("PASS 名单、搜索和组合筛选、随机预览、收藏、技能分类、出战确认、最近使用、旧档保护及四组视口");
});
