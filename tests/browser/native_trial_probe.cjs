// 阶段四 最小原型（仅测试内固定样本，不接编辑器/模型输入）：
// 独立 Chromium 上下文 + 临时存储 + 路由只应答本地静态文件 + CSP；验证一个正常样本、一个一直不返回的挂起样本、一个企图外联网的样本。
// 结论仅说明“固定已审核样本可在此边界下试战”，不能证明任意候选原生脚本安全，也不产生绑定资格。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const root = path.resolve(__dirname, "../../游戏/resources/app");
const origin = "https://pts-lab.invalid";
const policy = "default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';";
const samples = {
	good: "skill = {trigger:{player:'phaseJieshuBegin'},forced:true,async content(event,trigger,player){await player.draw(1);}};",
	loop: "skill = {trigger:{player:'phaseJieshuBegin'},forced:true,async content(event,trigger,player){await new Promise(()=>{});await player.draw(1)}};",
	net: "skill = {trigger:{player:'phaseJieshuBegin'},forced:true,async content(event,trigger,player){await player.draw(1);try{await fetch('https://example.invalid/x')}catch(e){window.netBlocked=String(e)}}};",
};

function fixtureFor(code) {
	return `
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("nativeTrial").setContent(async function(){
	try{
		_status.auto=true; game.delay=game.delayx=async()=>{};
		const [me]=game.players;
		const src=${JSON.stringify(code)};
		const candidate=(new Function("let skill;"+src+";return skill;"))();
		lib.skill.pts_trial=candidate; lib.translate.pts_trial="原生试战原型"; game.finishSkill("pts_trial"); me.addSkill("pts_trial");
		const before=me.countCards("h");
		const turn=me.phase(); turn.phaseList=["phaseJieshu"]; await turn;
		const after=me.countCards("h");
		window.trial={before,after,delta:after-before,hp:me.hp,hasSkill:me.hasSkill("pts_trial"),netBlocked:window.netBlocked||null};
	}catch(e){window.trial={error:String(e&&e.stack||e).slice(0,500)}}
});`;
}

async function contextFor(browser, code) {
	const context = await browser.newContext({ serviceWorkers: "block", acceptDownloads: false, permissions: [] });
	const fixture = fixtureFor(code);
	let loaded = false;
	const aborted = [];
	await context.route("**/*", async route => {
		const req = route.request(), u = new URL(req.url());
		const key = u.pathname.slice(1);
		if (u.origin !== origin || req.method() !== "GET" || (req.isNavigationRequest() && loaded)) { aborted.push(u.href); return route.abort(); }
		if (!key) {
			loaded = true;
			const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<script type="module">\/\/ src\/entry.ts[\s\S]*?<\/script>/, "");
			return route.fulfill({ contentType: "text/html; charset=utf-8", headers: { "Content-Security-Policy": policy }, body: html });
		}
		if (key === "checkFile" || key === "getFileList") return route.fulfill({ json: { success: true, data: key === "checkFile" ? u.searchParams.get("fileName") === "noname.js" : { files: [], folders: [] } } });
		if (!/^(?:(?:noname|character|mode|src|card|game|node_modules|_virtual|layout|theme|style)\/[\w.@+/-]+|noname)\.(js|mjs|css|json)$/.test(key) || key.includes("..")) return route.abort();
		const file = path.join(root, key);
		if (!fs.existsSync(file) || !fs.realpathSync(file).startsWith(root + path.sep)) return route.abort();
		if (key === "mode/pts.js") return route.fulfill({ contentType: "application/javascript", body: fs.readFileSync(file, "utf8") + fixture });
		return route.fulfill({ path: file });
	});
	const page = await context.newPage();
	page.setDefaultTimeout(15000);
	const errors = [];
	page.on("pageerror", e => errors.push(e.message));
	page.on("dialog", async d => { errors.push(d.message()); await d.dismiss(); });
	await page.addInitScript(() => {
		localStorage.gplv3_noname_alerted = "true";
		localStorage["noname_0.9_directstart"] = "true";
		localStorage.pts_flow = "battle";
		localStorage.pts_run = JSON.stringify({ hero: "ganning", hp: 4, hpMax: 4, skills: [], pending: { type: "battle", enemies: ["zhangfei"] } });
	});
	await page.goto(origin);
	return { context, page, errors, aborted };
}

(async () => {
	const browser = await chromium.launch({ channel: "chrome", chromiumSandbox: true });
	const globalTimer = setTimeout(() => { console.error("原生试战原型超时"); browser.close().finally(() => process.exit(1)); }, 90000);
	try {
		// 1) 正常固定样本：独立上下文、真实引擎、临时存储
		let t = await contextFor(browser, samples.good);
		let result = await (await t.page.waitForFunction(() => window.trial, null, { timeout: 20000 })).jsonValue();
		assert.deepEqual(result, { before: 0, after: 1, delta: 1, hp: 4, hasSkill: true, netBlocked: null });
		assert.equal(await t.page.evaluate(() => typeof require === "undefined" && typeof process === "undefined" && typeof electron === "undefined"), true);
		assert.deepEqual(t.errors, []);
		await t.page.evaluate(async () => { localStorage.labMarker = "temporary"; await new Promise((ok, fail) => { const db = indexedDB.open("labScratch", 1); db.onsuccess = () => { db.result.close(); ok() }; db.onerror = () => fail(db.error); }); });
		await t.context.close();
		// 关闭后另开同源上下文 → 不继承 localStorage / indexedDB
		const clean = await browser.newContext({ serviceWorkers: "block" });
		await clean.route("**/*", r => r.fulfill({ contentType: "text/html", body: "<title>clear</title>" }));
		const blank = await clean.newPage();
		await blank.goto(origin);
		assert.equal(await blank.evaluate(async () => localStorage.length + (await indexedDB.databases()).length), 0);
		await clean.close();
		console.log("PASS 原生试战原型 · 固定样本：真实引擎 phaseJieshuBegin +1，无 Node/宿主对象，关闭后临时存储不继承");

		// 2) 外联企图：CSP connect-src 'self' 拦截；路由未转发任何外部请求
		t = await contextFor(browser, samples.net);
		result = await (await t.page.waitForFunction(() => window.trial, null, { timeout: 20000 })).jsonValue();
		assert.equal(result.delta, 1);
		assert.ok(result.netBlocked, "外部 fetch 应被 CSP 拦截");
		assert.ok(t.aborted.every(u => u.startsWith(origin) || u.startsWith("https://example.invalid")), "只应见到被拦截的外部地址");
		await t.context.close();
		console.log("PASS 原生试战原型 · 外部网络：fetch 被 CSP 阻止，路由只应答本地静态文件");

		// 3) 一直不返回的挂起样本：宿主超时后关闭上下文，浏览进程仍可继续工作
		t = await contextFor(browser, samples.loop);
		let timedOut = false;
		try { await t.page.waitForFunction(() => window.trial, null, { timeout: 3500 }); }
		catch (e) { timedOut = /Timeout/i.test(String(e)); }
		await t.context.close().catch(() => {});
		if (!timedOut) throw Error("挂起样本未超时");
		// 关闭后浏览器仍可用
		const after = await browser.newContext();
		const p = await after.newPage();
		await p.setContent("<h1>alive</h1>");
		assert.equal(await p.textContent("h1"), "alive");
		await after.close();
		console.log("PASS 原生试战原型 · 超时：挂起样本 3.5 秒超时，关闭上下文后浏览器仍可用");
	} finally { clearTimeout(globalTimer); await browser.close(); }
	console.log("PASS 原生试战原型 3/3：仅测试内固定样本，未接入编辑器/模型输入，不授予绑定资格");
})().catch(e => { console.error(e); process.exitCode = 1; });
