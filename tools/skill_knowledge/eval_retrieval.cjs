'use strict';
// 固定 48 条方向探针（交接文档 01 的补充探针）。读取当前检索，只看参考源码的 event 标签是否含目标事件。
// 不写索引、不联网。可用 `node tools/skill_knowledge/eval_retrieval.cjs [--json]` 复现。
const path = require('node:path');
const { createRetriever } = require(path.join(__dirname, '../../游戏/resources/app/src/pts/workshop/retrieval.js'));
const data = require(path.join(__dirname, '../../游戏/resources/app/src/pts/workshop/current.json'));

const subjects = {
	'self-hurt': ['你受到伤害后', '其他角色对你造成伤害后', '你受到其他角色造成的伤害后', '当你被敌人打伤后'],
	'self-damage': ['你造成伤害后', '你对其他角色造成伤害后', '其他角色受到你造成的伤害后', '当你打伤敌人后'],
	'global-hurt': ['任意一名角色受到伤害后', '每当一名角色受到伤害后', '场上任意角色受伤后', '当任意角色被打伤后'],
};
const effects = ['你摸一张牌。', '若你已受伤，你回复一点体力。', '你可以弃置一张手牌，然后摸两张牌。', '你获得一枚“策”标记。'];
const target = { 'self-hurt': 'player.damageEnd', 'self-damage': 'source.damageSource', 'global-hurt': 'global.damageEnd' };

function evaluate(retriever, opts = {}) {
	const out = { total: 0, groups: {}, all: { first: 0, top4: 0 } };
	for (const [group, phrases] of Object.entries(subjects)) {
		let first = 0, top4 = 0, total = 0;
		const want = target[group];
		const rows = [];
		for (const a of phrases) for (const b of effects) {
			const query = a + '，' + b;
			const hits = retriever.search(query, 4);
			const ids = hits.map(x => x.row.id);
			const has = r => Array.isArray(r.events) && r.events.includes(want);
			const f = hits.length > 0 && has(hits[0].row);
			const t = hits.some(x => has(x.row));
			first += f ? 1 : 0; top4 += t ? 1 : 0; total++;
			rows.push({ query, first: f, top4: t, top: ids, topEvents: hits.map(x => x.row.events), want });
		}
		out.groups[group] = { first: `${first}/${total}`, top4: `${top4}/${total}`, firstN: first, top4N: top4, total, rows };
		out.all.first += first; out.all.top4 += top4; out.total += total;
	}
	return out;
}

if (require.main === module) {
	const retriever = createRetriever(data);
	const out = evaluate(retriever);
	console.log(JSON.stringify(out.all), Object.fromEntries(Object.entries(out.groups).map(([k, v]) => [k, { first: v.first, top4: v.top4 }])));
	if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 2));
	if (process.argv.includes('--verbose')) for (const [g, v] of Object.entries(out.groups)) for (const r of v.rows) if (!r.top4) console.log(g, 'MISS', r.query, '->', r.top);
}
module.exports = { evaluate, subjects, effects, target };
