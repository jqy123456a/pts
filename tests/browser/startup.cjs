// 用打包程序的 app.html 入口验证已安装资源，跳过 Electron 原生窗口与首次安装。
const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");
const inject = `
	window.testGame = game; window.testStatus = _status;
	window.testIntro = b => get.nodeintro(b);
	window.testLordSkills = b => heroSkillsOf(b.link).filter(id => lib.skill[id]?.zhuSkill || ["rehujia","oljulian"].includes(id));
	game.phaseLoop = () => game.createEvent("verifyArena").setContent(async function () {
		window.arenaReady = true;
		if (sessionStorage.testLoss) await game.me.die();
	});
`;
withEngine(inject, async (page, url) => {
	page.setDefaultTimeout(16000);
	const errors = [];
	page.on("dialog",async d=>{errors.push(d.message());await d.dismiss()});
	page.on("pageerror", e => errors.push(e.message));
	await page.addInitScript(() => {
		localStorage.removeItem("gplv3_noname_alerted");
		localStorage.noname_inited = "nodejs";
	});
	await page.goto(url + "/app.html", {waitUntil:"commit"});
	const play = page.locator(".pts2-mbtn.primary");
	await page.getByText("设 置", {exact:true}).click();
	await page.getByText("仅三国杀", {exact:true}).click();
	await page.getByText("全部武将", {exact:true}).waitFor();
	await page.keyboard.press("Escape");
	assert.equal(await page.title(),"爬塔杀");
	await page.locator(".pts-ranks button").nth(4).click();
	await play.click();
	await page.waitForSelector(".pts-heroes input");
	const audit = await page.evaluate(() => {
		const ids = new Set(), errors = [];
		for (const b of document.querySelectorAll(".pts-heroes .button.character")) {
			const skills = window.testLordSkills(b);
			if (!skills.length && !b.title.includes("爬塔模式下不可用")) continue;
			skills.forEach(id => ids.add(id));
			const rows = window.testIntro(b).content.querySelectorAll(".skill-unavailable");
			if (rows.length !== skills.length || !b.title.includes("爬塔模式下不可用")) errors.push(b.link);
		}
		return { count: ids.size, errors };
	});
	console.log("选将主公技检查", audit);
	assert.deepEqual(audit.errors, []);
	assert.ok(audit.count >= 95);
	assert.deepEqual(await page.evaluate(() => {
		const btn = [...document.querySelectorAll(".pts-heroes .button.character")].find(b => b.link === "caocao");
		const detail = window.testIntro(btn).content;
		const disabled = detail.querySelectorAll(".skill-unavailable");
		return [btn.title.includes("护驾"), disabled.length, disabled[0]?.textContent.includes("护驾"),
			disabled[0]?.textContent.includes("爬塔模式下不可用"), disabled[0]?.textContent.includes("奸雄")];
	}), [true, 1, true, true, false]);
	await page.locator(".pts-heroes input").fill("guanyu");
	await page.locator(".pts-heroes input").press("Enter");
	await page.locator(".pts-heroes .tdnode").first().click();
	assert.ok(await page.evaluate(()=>[...document.querySelectorAll(".button.character")].some(b=>b.link==="guanyu"&&b.offsetWidth)));
	await page.locator(".pts-hero-back").click();
	assert.equal(await page.locator(".pts-menu-rank strong").innerText(),"N5");
	await play.click();
	await page.locator(".pts-roster .button.character").first().waitFor({state:"attached"});
	await page.evaluate(() => [...document.querySelectorAll(".button.character")].find(b => b.link === "caocao").click());
	await page.locator(".pts-deploy").click();
	await page.evaluate(() => window.testGame.ptsPickEnemies = () => ["liubei"]);
	await page.locator(".pts2-mapnode.reach").first().click();
	await page.waitForFunction(() => window.arenaReady);
	assert.deepEqual(await page.evaluate(() => {
		const [me, enemy] = window.testGame.players;
		return [me.hasSkill("jianxiong"), me.hasSkill("hujia"), enemy.hasSkill("rende"), enemy.hasSkill("jijiang")];
	}), [true, false, true, false]);
	await page.getByLabel("放大",{exact:true}).click();
	assert.equal(await page.locator(".pts-zoom-reset").innerText(),"110%");
	await page.getByText("设置",{exact:true}).click();
	await page.getByRole("button",{name:"标准",exact:true}).click();
	assert.equal(await page.evaluate(()=>window.testStatus.paused2),true);
	await page.keyboard.press("Escape");
	assert.equal(await page.evaluate(()=>window.testStatus.paused2),false);
	await page.locator(".pts-zoom-reset").click();
	assert.equal(await page.locator(".pts-zoom-reset").innerText(),"100%");
	const before = await page.evaluate(() => localStorage.pts_run);
	await page.getByText("重开本场", {exact:true}).click();
	await page.getByRole("button", {name:"取消"}).click();
	assert.equal(await page.evaluate(() => localStorage.pts_run),before);
	await page.evaluate(() => sessionStorage.testLoss = "yes");
	await page.getByText("重开本场", {exact:true}).click();
	await page.getByRole("button", {name:"确定"}).click();
	await play.waitFor();
	assert.equal(await page.evaluate(() => localStorage.getItem("pts_run")),null);
	assert.deepEqual(errors,[]);
	console.log("PASS app.html、设置开关、选将返回、取消重开、重开本场、战败清档");
}).catch(error => { console.error(error); process.exitCode = 1; });
