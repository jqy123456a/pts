'use strict';
// Isolated browser runner for the round-2 independent acceptance tests.
// Adapted from tests/browser/original.cjs (trusted, reviewed); only setup data is injected.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require('playwright-core');

const HERE = __dirname;
const ROOT = path.resolve(HERE, '../../../..');
const APP = path.join(ROOT, '游戏/resources/app');
const DRAFT_DIR = path.join(ROOT, '文档/02-项目管理/外部Agent原创技能盲测/我的作答/draft');
const ORIGIN = 'https://pts-lab.invalid';
const POLICY =
	"default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; worker-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";

function sha256(buf) {
	return crypto.createHash('sha256').update(buf).digest('hex');
}

function questionMeta() {
	const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '文档/02-项目管理/外部Agent原创技能盲测/作答包/题目.json'), 'utf8'));
	return raw;
}

const QUESTIONS = questionMeta();

function readDraft(dir, i) {
	const id = QUESTIONS[i].id;
	const file = path.join(dir, id + '.js');
	return fs.readFileSync(file, 'utf8');
}

// Build the fixture appended to mode/pts.js.
// `driverCode` must be a JS snippet (async function body) that sets __out.actual etc.
function buildFixture({ i, j, split, setup, source, text, driverCode }) {
	const skillBody = source.replace(/^\s*skill\s*=\s*/, '');
	return `
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("probe").setContent(async function(){
  const __out = { actual: null, problems: [], evidence: {}, reached: 0 };
  try{
    game.delay=game.delayx=async()=>{};
    _status.auto=true;
    const __CASE=${JSON.stringify({ i, j, split, setup })};
    window.__G={game,lib,ui,get,_status};
    const __ID=${JSON.stringify(QUESTIONS[i].id)};
    lib.skill[__ID]=${skillBody};
    lib.translate[__ID]="试验";
    lib.translate[__ID+"_info"]=${JSON.stringify(text)};
    game.finishSkill(__ID);
    const __RUN = async function(){
      ${driverCode}
    };
    await __RUN();
  }catch(e){ console.error(e && e.stack || e); __out.problems.push("EXC:"+String(e && e.stack || e).slice(0,800)); }
  window.trial=__out;
});
`;
}

async function execute(browser, fixture, opts = {}) {
	const { enemies = ['zhangfei', 'zhaoyun', 'guanyu'], hero = 'ganning', timeout = 40000, trial = 'window.trial' } = opts;
	let ctx;
	const pageErrors = [];
	try {
		ctx = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: false, permissions: [] });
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
				return route.fulfill({ contentType: 'text/html; charset=utf-8', headers: { 'Content-Security-Policy': POLICY }, body: html });
			}
			if (key === 'checkFile' || key === 'getFileList')
				return route.fulfill({
					json: { success: true, data: key === 'checkFile' ? u.searchParams.get('fileName') === 'noname.js' : { files: [], folders: [] } },
				});
			if (!/^(?:(?:noname|character|mode|src|card|game|node_modules|_virtual|layout|theme|style)\/[\w.@+/-]+|noname)\.(js|mjs|css|json)$/.test(key) || key.includes('..'))
				return route.abort();
			const file = path.join(APP, key);
			if (!fs.existsSync(file) || !fs.realpathSync(file).startsWith(APP + path.sep)) return route.abort();
			if (key === 'mode/pts.js') return route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(file, 'utf8') + fixture });
			return route.fulfill({ path: file });
		});
		const page = await ctx.newPage();
		page.on('pageerror', e => {
			pageErrors.push(String(e.message).slice(0, 300));
		});
		page.on('dialog', async d => {
			pageErrors.push('dialog:' + d.message().slice(0, 120));
			await d.dismiss();
		});
		await page.addInitScript(
			({ hero, enemies }) => {
				localStorage.gplv3_noname_alerted = 'true';
				localStorage['noname_0.9_directstart'] = 'true';
				localStorage.pts_flow = 'battle';
				localStorage.pts_run = JSON.stringify({
					hero,
					hp: 4,
					hpMax: 4,
					skills: [],
					pending: { type: 'battle', enemies },
				});
			},
			{ hero, enemies }
		);
		await page.goto(ORIGIN);
		await page.waitForFunction(() => window.trial, null, { timeout });
		const result = await page.evaluate(() => window.trial);
		return { result, pageErrors };
	} finally {
		await ctx?.close();
	}
}

async function launch() {
	return chromium.launch({ channel: 'chrome', chromiumSandbox: true });
}

module.exports = { HERE, ROOT, APP, DRAFT_DIR, ORIGIN, QUESTIONS, sha256, readDraft, buildFixture, execute, launch };
