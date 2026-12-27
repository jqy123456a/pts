'use strict';
// Aggregate official score files into results/scorecard.json (no browser needed).
const fs = require('node:fs');
const path = require('node:path');
const r = path.join(__dirname, 'results');
const read = n => JSON.parse(fs.readFileSync(path.join(r, n), 'utf8'));
const names = ['徙烽', '砚潮', '锁渡', '沉璧', '悬契', '烽赦', '霜简', '返照', '连檄', '藏晷'];
const versions = {
	draft: {
		public: read('draft_v1_public_results.json'),
		hidden: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap(i => read(`draft_v1_hidden_q${String(i).padStart(2, '0')}_hidden_results.json`)),
	},
	final: {
		public: read('repair1_public_results.json'),
		hidden: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap(i => read(`final_hidden_q${String(i).padStart(2, '0')}_hidden_results.json`)),
	},
};
const out = { generated: new Date().toISOString(), note: 'official 120 scenarios; mutants/empties are separate calibration', versions: {} };
for (const [v, g] of Object.entries(versions)) {
	const all = [...g.public, ...g.hidden];
	const perQ = {};
	for (let i = 0; i < 10; i++) {
		const f = a => a.filter(x => x.i === i);
		const p = f(g.public).filter(x => x.passed).length;
		const h = f(g.hidden).filter(x => x.passed).length;
		perQ[i] = { name: names[i], public: `${p}/8`, hidden: `${h}/4`, passed: p + h, total: 12, skillPass: p === 8 && h === 4 };
	}
	out.versions[v] = {
		public: `${g.public.filter(x => x.passed).length}/${g.public.length}`,
		hidden: `${g.hidden.filter(x => x.passed).length}/${g.hidden.length}`,
		total: `${all.filter(x => x.passed).length}/${all.length}`,
		skillsPass: Object.values(perQ).filter(q => q.skillPass).length + '/10',
		unverified: all.filter(x => !x.actual && !x.error && !(x.problems || []).length).length,
		blocked: all.filter(x => x.blocked).length,
		failures: all.filter(x => !x.passed).map(x => ({ i: x.i, j: x.j, split: x.split, name: x.name })),
		perQ,
	};
}
let regressions = 0, improved = 0;
const k = x => x.i + ':' + x.j;
const before = new Map(versions.draft.public.map(x => [k(x), x.passed]));
for (const x of versions.final.public) {
	if (before.get(k(x)) && !x.passed) regressions++;
	if (!before.get(k(x)) && x.passed) improved++;
}
out.compared = { publicRegressions: regressions, publicImproved: improved };
fs.writeFileSync(path.join(r, 'scorecard.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
