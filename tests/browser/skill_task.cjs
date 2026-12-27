// 阶段一真实界面：四段验证证据、源码改动后过期、回到本次打开时文本。
const assert = require("node:assert/strict");
const engine = require("./engine.cjs");
const fs = require("node:fs");
const path = require("node:path");
engine("", async (page, url) => {
	page.setDefaultTimeout(20000);
	const errors = [];
	page.on("pageerror", e => errors.push(e.message));
	await page.goto(url);
	await page.waitForFunction(() => sessionStorage.canUseTs === "true" && document.querySelector(".pts2-title"));
	await page.getByText("创作工坊", { exact: true }).click();
	await page.getByText("新建 JS 技能", { exact: true }).click();
	const ev = page.locator(".evidence");
	await ev.waitFor();
	const text = () => ev.textContent();
	assert.match(await text(), /本地检查：未运行/);
	assert.match(await text(), /隔离试跑：未运行/);
	assert.match(await text(), /规则验证：未验证/);
	assert.match(await text(), /绑定状态：未测试/);

	await page.locator("[name=lint]").click();
	await page.waitForFunction(() => document.querySelector(".evidence").textContent.includes("本地检查：通过"));
	// 隔离试跑只证明兼容性，不得把规则验证改成通过
	assert.match(await text(), /规则验证：未验证/);

	await page.locator("[name=probe]").click();
	await page.waitForFunction(() => document.querySelector(".evidence").textContent.includes("隔离试跑：通过"), null, { timeout: 30000 });
	assert.match(await text(), /规则验证：未验证/);
	assert.match(await text(), /绑定状态：未测试/);

	// 手改文本后旧证据过期（仍未创建任何版本）
	const before = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
	await page.locator(".cm-content").click();
	await page.keyboard.insertText("\n");
	await page.waitForFunction(() => document.querySelector(".evidence").textContent.includes("本地检查：未运行"));
	assert.match(await text(), /隔离试跑：未运行/);
	const after = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
	assert.equal(after, before); // 编辑草稿不写库

	await page.locator("[name=restore]").click();
	await page.waitForFunction(() => [...document.querySelectorAll(".pts-js output")].some(o => o.textContent.includes("已回到本次打开时的文本")));
	assert.ok((await page.locator(".cm-content").innerText()).includes("phaseZhunbeiBegin"));
	const shotDir = path.resolve(__dirname, "../../文档/04-开发与展示/更新记录/截图");
	fs.mkdirSync(shotDir, { recursive: true });
	await page.screenshot({ path: path.join(shotDir, "阶段一-任务证据四段状态.png") });
	assert.deepEqual(errors, []);
	console.log("PASS JS 编辑器四段验证证据、未验证不冒充、手改后过期、草稿不写库、回到打开时文本");
}).catch(e => {
	console.error(e);
	process.exitCode = 1;
});
