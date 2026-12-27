'use strict';
const fs = require('node:fs');
const path = require('node:path');
const L = require('./runner_lib.cjs');

(async () => {
	const browser = await L.launch();
	const driver = fs.readFileSync(path.join(L.HERE, 'driver_inpage.js'), 'utf8');
	const src = L.DRAFT_DIR;
	const fixture = L.buildFixture({
		i: 0,
		j: 1,
		setup: {},
		source: L.readDraft(src, 0),
		text: L.QUESTIONS[0].text,
		driverCode: driver,
	});
	const { chromium } = require('playwright-core');
	// replicate execute w/ instrumentation
	const ctx = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: false, permissions: [] });
	const { ORIGIN, APP } = L;
	let loaded = false;
	await ctx.route('**/*', async route => {
		const req = route.request();
		const u = new URL(req.url());
		const key = u.pathname.slice(1);
		if (u.origin !== ORIGIN || req.method() !== 'GET' || (req.isNavigationRequest() && loaded)) return route.abort();
		if (!key) {
			loaded = true;
			const html = fs
				.readFileSync(path.join(APP, 'index.html'), 'utf8')
				.replace(/<script type="module">\/\/ src\/entry.ts[\s\S]*?<\/script>/, '');
			return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
		}
		if (key === 'checkFile' || key === 'getFileList')
			return route.fulfill({ json: { success: true, data: key === 'checkFile' ? u.searchParams.get('fileName') === 'noname.js' : { files: [], folders: [] } } });
		if (!/^(?:(?:noname|character|mode|src|card|game|node_modules|_virtual|layout|theme|style)\/[\w.@+/-]+|noname)\.(js|mjs|css|json)$/.test(key) || key.includes('..'))
			return route.abort();
		const file = path.join(APP, key);
		if (!fs.existsSync(file)) return route.abort();
		if (key === 'mode/pts.js') return route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(file, 'utf8') + fixture });
		return route.fulfill({ path: file });
	});
	const page = await ctx.newPage();
	page.on('console', m => {
		const t = m.text();
		if (t.startsWith('DBG') || t.includes('error') || t.includes('Error')) console.log('[console]', t.slice(0, 400));
	});
	page.on('pageerror', e => console.log('[pageerror]', String(e.message).slice(0, 400)));
	await page.addInitScript(() => {
		localStorage.gplv3_noname_alerted = 'true';
		localStorage['noname_0.9_directstart'] = 'true';
		localStorage.pts_flow = 'battle';
		localStorage.pts_run = JSON.stringify({ hero: 'ganning', hp: 4, hpMax: 4, skills: [], pending: { type: 'battle', enemies: ['zhangfei', 'zhaoyun', 'guanyu'] } });
	});
	await page.goto(ORIGIN);
	try {
		await page.waitForFunction(() => window.trial, null, { timeout: 15000 });
		console.log('trial', JSON.stringify(await page.evaluate(() => window.trial)).slice(0, 1000));
	} catch (e) {
		console.log('TIMEOUT');
		const state = await page.evaluate(() => {
			try {
				const { game, _status, get } = window.__G;
				const p = game.players[0], a = game.players[1];
				return {
					event: _status.event && _status.event.name,
					parent: _status.event && _status.event.parent && _status.event.parent.name,
					isPaused: _status.paused,
					auto: _status.auto,
					imchoosing: _status.imchoosing,
					paused: JSON.stringify(_status.paused),
					p: { hp: p.hp, maxHp: p.maxHp, hand: p.getCards("h").map(c => c.name) },
					a: { hp: a.hp, maxHp: a.maxHp, hand: a.getCards("h").map(c => c.name) },
					bhand: game.players[2].getCards("h").map(c => c.name),
					cur: _status.currentPhase && _status.currentPhase.name,
					eventStack: (() => {
						let e = _status.event, out = [];
						while (e && out.length < 15) { out.push(e.name + (e.skill ? ':' + e.skill : '') + ':' + (e.player && e.player.name)); e = e.parent; }
						return out;
					})(),
				};
			} catch (err) {
				return "ERR " + err.stack;
			}
		});
		console.log(JSON.stringify(state, null, 2));
	}
	await ctx.close();
	await browser.close();
})().catch(e => {
	console.error(e);
	process.exitCode = 1;
});
