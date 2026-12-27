const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");

withEngine("window.saveTest = {game, _status, lib}", async (page, url) => {
	page.setDefaultTimeout(15000);
	const errors = [];
	page.on("pageerror", e => errors.push(e.message));
	const menu = page.locator(".pts2-mbtn.primary");
	const load = () => page.evaluate(() => JSON.parse(localStorage.pts_run));
	const resume = async () => {
		await page.reload({waitUntil:"commit"});
		await menu.click();
	};
	await page.goto(url, {waitUntil:"commit"});
	await menu.click();
	await page.locator(".pts-roster .button.character").first().waitFor({state:"attached"});
	await page.evaluate(() => [...document.querySelectorAll(".button.character")].find(b => b.link === "guanyu").click());
	await page.locator(".pts-deploy").click();
	const original = await load();
	assert.equal(original.version, 1);

	// 旧档只留下转化标记。恢复后不得再触发一次宝箱金币。
	await page.evaluate(() => {
		const s = JSON.parse(localStorage.pts_run);
		delete s.version;
		s.chestEdit = true;
		delete s.chestOffer;
		localStorage.pts_run = JSON.stringify(s);
	});
	await resume();
	await page.getByRole("button",{name:"学习转化技"}).click();
	await page.locator(".pts-pair").first().click();
	await page.getByRole("button",{name:"继续爬塔"}).click();
	const chest = await load();
	assert.equal(chest.gold, original.gold);
	assert.equal(chest.conversions.length, 1);
	assert.equal(chest.chestOffer, null);

	await page.evaluate(() => {
		const s = JSON.parse(localStorage.pts_run);
		s.rewardPending = {type:"battle",options:[{key:"remove"},{key:"transform"},{key:"gold",amount:100}]};
		localStorage.pts_run = JSON.stringify(s);
	});
	const cards = page.locator(".pts2-rewards .pts2-card");
	await resume();
	await cards.first().waitFor();
	const repaired = await load();
	assert.equal(new Set(repaired.rewardPending.options.map(o=>o.key)).size,3);
	assert.deepEqual(repaired.rewardHistory,chest.rewardHistory);
	await resume();
	await cards.first().waitFor();
	assert.deepEqual((await load()).rewardPending,repaired.rewardPending);
	await cards.filter({hasText:"额外金币"}).click();
	assert.equal((await load()).gold, original.gold+100);

	// 模拟主档损坏，上一份是待领奖状态。恢复并领取后余额只能增加一次。
	await page.evaluate(() => localStorage.pts_run = "{broken");
	await resume();
	await cards.filter({hasText:"额外金币"}).click();
	assert.equal((await load()).gold, original.gold+100);
	assert.equal(await page.evaluate(() => localStorage.pts_run_damaged), "{broken");
	assert.equal((await load()).rewardPending, null);

	await page.evaluate(() => {
		localStorage.pts_run = "{invalid";
		localStorage.pts_run_backup = "{}";
		localStorage.pts_flow = "battle";
	});
	await page.reload({waitUntil:"commit"});
	await menu.waitFor();
	assert.equal(await page.evaluate(() => localStorage.pts_run), "{invalid");
	await menu.click();
	await page.locator(".button.character").first().waitFor();
	assert.deepEqual(errors,[]);
	console.log("PASS 残缺宝箱、旧奖励补位与重载、备份回退、双档损坏回到主菜单");
}).catch(e => {console.error(e);process.exitCode=1;});
