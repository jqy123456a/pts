// 阶段 5：旧三类模板之外的一条安全支持技能，从编辑器输入到自定义武将、选将、实战、退出。
// 技能：结束阶段摸一张牌（phaseJieshuBegin，不在 skill_validation 的三类离线模板里）。
const assert = require("node:assert/strict");
const engine = require("./engine.cjs");
const fs = require("node:fs");
const path = require("node:path");
const inject = `
window.api={game,lib,_status};
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("dshTrial").setContent(async function(){
	try {
		_status.auto=true;
		game.delay=game.delayx=async()=>{};
		const [me]=game.players;
		const before=me.countCards("h");
		const t1=me.phase();
		t1.phaseList=["phaseZhunbei","phaseDraw"];
		await t1;
		const afterDraw=me.countCards("h");
		const t2=me.phase();
		t2.phaseList=["phaseJieshu"];
		await t2;
		window.trial={hand:me.countCards("h"),before,afterDraw,hp:me.hp,skills:(me.skills||[]).slice()};
		_status.auto=false;
	} catch(e){window.trial={error:e.stack};}
});
`;
engine(inject, async (page, url) => {
	page.setDefaultTimeout(23000);
	const errors = [];
	page.on("pageerror", e => errors.push(e.message));
	page.on("dialog", async d => { errors.push(d.message()); await d.dismiss(); });
	const click = s => page.getByText(s, { exact: true }).click();
	await page.goto(url);
	await click("创作工坊");
	await click("新建 JS 技能");
	await page.getByPlaceholder("JS 技能名称").fill("终章");
	const code = "skill = {trigger:{player:'phaseJieshuBegin'},forced:true,async content(event,trigger,player){await player.draw(1);}};";
	const cm = page.locator(".cm-content");
	await cm.click();
	await page.keyboard.press("Control+a");
	await page.keyboard.insertText(code);
	await click("隔离测试");
	await page.getByText(/隔离测试通过/).waitFor();
	await click("保存新版本");
	await page.getByText("已保存 v1").waitFor();
	await click("测试并开放绑定");
	await page.getByText(/测试通过 · v1/).waitFor();
	await click("我的作品");
	await click("新建武将");
	await page.getByPlaceholder("武将名称").fill("终章将");
	await page.getByPlaceholder(/按技能名/).fill("终章");
	await page.locator(".matches article").filter({ hasText: "终章 · 创作工坊" }).getByText("添加").click();
	await page.getByLabel(/加入选将/).check();
	await click("保存新版本");
	await page.getByText("已保存 v1").waitFor();
	await page.keyboard.press("Escape");
	await page.locator(".pts-start-new").click();
	await page.getByLabel("武将包").selectOption("pts_workshop_heroes");
	await page.locator(".pts-deploy").click();
	await page.locator(".pts2-mapnode.reach").first().waitFor();
	// 用临时 localStorage 的 run 存档直接进入一场双敌战斗；不读写真实档案。
	await page.evaluate(() => {
		const state = JSON.parse(localStorage.pts_run);
		state.pending = { type: "battle", enemies: ["ganning", "zhangfei"] };
		localStorage.pts_run = JSON.stringify(state);
		localStorage.pts_flow = "battle";
	});
	await page.reload();
	const trial = await (await page.waitForFunction(() => window.trial)).jsonValue();
	console.log("trial", JSON.stringify(trial));
	assert.equal(trial.error, undefined, trial.error);
	assert.ok(trial.afterDraw - trial.before >= 2, "摸牌阶段应摸到牌");
	assert.equal(trial.hand - trial.afterDraw, 1, "结束阶段技能额外摸 1 张");
	assert.equal(trial.hp, 4);
	assert.ok((trial.skills || []).some(s => String(s).startsWith("ptsdiy_")), "工坊技能应实际挂上");
	const shotDir = path.resolve(__dirname, "../../文档/04-开发与展示/更新记录/截图");
	fs.mkdirSync(shotDir, { recursive: true });
	await page.screenshot({ path: path.join(shotDir, "DSH-模板外终章-实战.png") });
	// 退出后回到主界面，清理临时页面状态。
	await page.goto(url);
	assert.deepEqual(errors, []);
	console.log("PASS 模板外新技能「终章」：编辑器→隔离测试→保存→审批→自定义武将→选将→双敌实战摸 3 张");
}).catch(e => { console.error(e); process.exitCode = 1; });
