// node tests/browser/round3_ai.cjs [最低难度] [最高难度] [--camp]。--camp 对照首领战有无篝火补给。
const engine = require("./engine.cjs");
const campTest = process.argv.includes("--camp");
const ranks = process.argv.slice(2).filter(arg => arg !== "--camp");
const assert = require("node:assert/strict");
const inject = `
const assign = game.ptsAssignPlayers;
game.ptsAssignPlayers = function () {
	assign();
	let seed = _status.ptsState.seed;
	const cards = [...ui.cardPile.children];
	const key = c => [c.name,c.nature || "",c.suit,c.number].join(".");
	cards.sort((a,b) => key(a).localeCompare(key(b),"en"));
	Math.random = () => {
		seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
		return (seed >>> 0) / 4294967296;
	};
	for (let i = cards.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[cards[i], cards[j]] = [cards[j], cards[i]];
	}
	ui.cardPile.append(...cards);
	window.deckSize = cards.length;
	_status.auto = true;
	lib.config.game_speed = "vvfast";
	game.delay = game.delayx = async () => {};
};
// 保留爬塔死亡与存档结算，只拦截退出界面和自动重载。
window.ends = [];
game.over = won => window.ends.push(won);
game.reload = () => {};
game.phaseLoop = () => game.createEvent("roundThree").setContent(async function () {
	const ps = game.players.slice(), me = game.me;
	ps.forEach((p,i) => p.setSeatNum(i+1));
	const wushuang = ps.slice(1).map(p => p.hasSkill("wushuang"));
	const turns = [me.ptsSupportTurns];
	const hands = ps.map(p => p.countCards("h"));
	for (let r = 0; r < ${campTest ? 40 : 10}; r++) {
		for (const p of ps) if (p.isAlive() && me.isAlive() && game.players.length > 1) await p.phase();
		turns.push(me.ptsSupportTurns);
		if (!me.isAlive() || game.players.length <= 1) break;
	}
	const s = _status.ptsState;
	window.result = { deck: window.deckSize, wushuang, turns, hands, camp:s.bossCamp, ends: window.ends,
		state: s.pending ? "open" : s.defeated ? "loss" : s.finished ? "boss" : s.rewardPending?.options?.length === 3 ? "reward" : "invalid",
		outcome: !me.isAlive() ? "loss" : game.players.length === 1 ? "win" : "open" };
});
`;
const jobs = [];
for (let rank = Number(ranks[0] || 1); rank <= Number(ranks[1] || 10); rank++) {
	if (campTest) jobs.push([rank,3,false],[rank,3,true]);
	else for (const n of [2,3]) jobs.push([rank,n]);
}
async function batch(queue) {
	await engine(inject, async (page,url) => {
		async function worker() {
			while (queue.length) {
				const [difficulty,n,camp] = queue.shift(), boss = n === 3;
				const p = await page.context().browser().newPage();
				try {
					await p.addInitScript(s => {
						localStorage.gplv3_noname_alerted = "true";
						localStorage["noname_0.9_directstart"] = "true";
						localStorage.pts_flow = "battle";
						localStorage.pts_run = JSON.stringify(s);
					}, {
						difficulty, seed: campTest ? 0x9e3779b9 + difficulty : 0x9e3779b9, bossCamp:camp, hero: "guanyu", hp: boss ? 5 : 3, hpMax: boss ? 5 : 4,
						skills: boss ? ["yingzi","mashu","keji","zhiheng","fankui"] : ["yingzi"],
						bonuses: { opening: +boss, draw: 1, sha: +boss },
						pending: { type: boss ? "boss" : "elite", enemies: ["ganning","zhaoyun","machao"].slice(0,n) }
					});
					await p.goto(url, { waitUntil: "commit" });
					const row = await (await p.waitForFunction(() => window.result, null, {timeout:90000})).jsonValue();
					assert.equal(row.deck,161);
					if (campTest) {
						assert.deepEqual(row.hands,[7+Number(camp),4+Number(difficulty>=2),3+Number(difficulty>=5),3+Number(difficulty>=5)]);
						if (row.outcome !== "open") assert.equal(row.camp,undefined);
					}
					assert.deepEqual(row.ends, row.outcome === "open" ? [] : [row.outcome === "win"]);
					assert.equal(row.state, row.outcome === "win" ? (boss ? "boss" : "reward") : row.outcome);
					assert.deepEqual(row.wushuang, Array.from({length:n}, (_,i) => i ? boss && difficulty === 10 : difficulty >= 9));
					assert.equal(row.turns[0],n);
					assert.ok(row.turns.every((v,i) => v >= 0 && v <= (i ? row.turns[i-1] : n)));
					console.log(difficulty,n,row.outcome,row.turns.join("/"),"opening",row.hands.join("/"));
				} finally { await p.close(); }
			}
		}
		await Promise.all([worker(),worker()]);
	});
}
(async () => {
	while (jobs.length) await batch(jobs.splice(0,6));
})().catch(e => { console.error(e); process.exitCode = 1; });
