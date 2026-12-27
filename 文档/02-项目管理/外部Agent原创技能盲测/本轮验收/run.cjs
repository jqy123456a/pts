'use strict';
// Round-2 independent acceptance runner.
// Usage: node run.cjs --src <candidate draft dir> --tag <label> --split public|hidden [--only 0,1] [--j 1,2]
const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');
const L = require('./runner_lib.cjs');
const { CASES } = require('./cases.cjs');

function arg(name, def) {
	const i = process.argv.indexOf('--' + name);
	return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : def;
}

(async () => {
	const src = arg('src', L.DRAFT_DIR);
	const tag = arg('tag', 'draft');
	const split = arg('split', 'public');
	const only = arg('only', '');
	const onlyJ = arg('j', '');
	const parts = [fs.readFileSync(path.join(L.HERE, 'driver_helpers.js'), 'utf8')];
	for (let i = 0; i < 10; i++) {
		const f = path.join(L.HERE, `driver_q${String(i + 1).padStart(2, '0')}.js`);
		if (fs.existsSync(f)) parts.push(fs.readFileSync(f, 'utf8'));
	}
	const dispatch = [];
	for (let i = 0; i < 10; i++) {
		const name = 'q' + String(i + 1).padStart(2, '0');
		dispatch.push(`if (typeof ${name} === "function") __QUESTIONS[${i}] = ${name};`);
	}
	parts.push(
		`\nconst __QUESTIONS = [];\n${dispatch.join('\n')}\nif (!__QUESTIONS[__CASE.i]) throw Error("no driver for question " + __CASE.i);\nawait __QUESTIONS[__CASE.i](__CASE.j, __CASE.split);\n`
	);
	const driverCode = parts.join('\n');

	const iFilter = only ? new Set(only.split(',').map(Number)) : null;
	const jFilter = onlyJ ? new Set(onlyJ.split(',').map(Number)) : null;

	const cases = CASES.filter(
		c => (split === 'all' || c.split === split) && (!iFilter || iFilter.has(c.i)) && (!jFilter || jFilter.has(c.j))
	);
	if (!cases.length) throw Error('no cases selected');

	const srcFiles = [];
	for (let i = 0; i < L.QUESTIONS.length; i++) {
		const file = path.join(src, L.QUESTIONS[i].id + '.js');
		srcFiles.push({ file, sha256: L.sha256(fs.readFileSync(file)) });
	}
	const manifest = {
		tag,
		src,
		split,
		driverSha256: L.sha256(driverCode),
		casesSha256: L.sha256(fs.readFileSync(path.join(L.HERE, 'cases.cjs'))),
		candidates: srcFiles,
	};
	fs.mkdirSync(path.join(L.HERE, 'results'), { recursive: true });
	fs.writeFileSync(path.join(L.HERE, 'results', `${tag}_${split}_manifest.json`), JSON.stringify(manifest, null, 2));
	console.log('manifest', JSON.stringify(manifest.sources ? manifest : manifest.candidates.map(c => c.sha256.slice(0, 12))));

	const browser = await L.launch();
	const results = [];
	let next = 0;
	let done = 0;
	async function worker() {
		while (next < cases.length) {
			const idx = next++;
			const c = cases[idx];
			const t0 = Date.now();
			try {
				const source = L.readDraft(src, c.i);
				const fixture = L.buildFixture({
					i: c.i,
					j: c.j,
					split: c.split,
					setup: c.setup || {},
					source,
					text: L.QUESTIONS[c.i].text,
					driverCode,
				});
				const { result, pageErrors } = await L.execute(browser, fixture, { timeout: 45000 });
				const passed =
					!!result && Array.isArray(result.problems) && result.problems.length === 0 && util.isDeepStrictEqual(result.actual, c.expected) && pageErrors.length === 0;
				const row = {
					i: c.i,
					j: c.j,
					id: L.QUESTIONS[c.i].id,
					split: c.split,
					name: c.name,
					tag,
					candidate: manifest.candidates[c.i].sha256,
					passed,
					actual: result?.actual ?? null,
					expected: c.expected,
					problems: result?.problems ?? [],
					pageErrors,
					ms: Date.now() - t0,
				};
				results[idx] = row;
				done++;
				console.log(
					`[${done}/${cases.length}] ${passed ? 'PASS' : 'FAIL'} q${c.i + 1} ${c.split} ${c.j} ${c.name} ` +
						(passed ? '' : JSON.stringify({ actual: row.actual, expected: c.expected, problems: row.problems, pageErrors }).slice(0, 700))
				);
			} catch (e) {
				results[idx] = {
					i: c.i,
					j: c.j,
					split: c.split,
					name: c.name,
					tag,
					passed: false,
					actual: null,
					expected: c.expected,
					problems: [],
					pageErrors: [],
					error: String(e.stack || e).slice(0, 600),
					ms: Date.now() - t0,
				};
				done++;
				console.log(`[${done}/${cases.length}] FAIL q${c.i + 1} ${c.j} ${c.name} EXC ${String(e.message).slice(0, 200)}`);
			}
			// persist progressively
			fs.writeFileSync(path.join(L.HERE, 'results', `${tag}_${split}_results.json`), JSON.stringify(results.filter(Boolean), null, 2));
		}
	}
	try {
		await Promise.all([worker(), worker(), worker()]);
	} finally {
		await browser.close();
	}
	const rows = results.filter(Boolean);
	const passed = rows.filter(r => r.passed).length;
	const byQ = {};
	for (const r of rows) {
		byQ[r.i] = byQ[r.i] || { pass: 0, total: 0 };
		byQ[r.i].total++;
		if (r.passed) byQ[r.i].pass++;
	}
	console.log(`SUMMARY ${split} ${tag}: ${passed}/${rows.length}`, JSON.stringify(byQ));
	fs.writeFileSync(path.join(L.HERE, 'results', `${tag}_${split}_summary.json`), JSON.stringify({ tag, split, passed, total: rows.length, byQ }, null, 2));
})().catch(e => {
	console.error(e);
	process.exitCode = 1;
});
