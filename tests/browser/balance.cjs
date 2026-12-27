// 小样本对照：相同初始牌序、固定武将与构筑。测试用 AI 代替玩家，不估计玩家通关率。
// node tests/browser/balance.cjs [每档样本数] [--baseline]
const withEngine = require("./engine.cjs");
const samples = Number(process.argv[2] || 12);
const baseline = process.argv.includes("--baseline");
const ranks = [1, 5, 10];
const setup = {
	hero: "guanyu", hp: 4, hpMax: 4,
	skills: ["yingzi", "wushuang", "mashu", "keji", "zhiheng"],
	pending: { type: "boss", enemies: ["ganning", "zhaoyun", "machao"] },
};

const inject = `
	// 只在这个浏览器页面还原没有补给的对照组。
	if (${baseline}) {
		BAL.support.hand = 0;
		BAL.support.armor = 0;
		BAL.support.drawTurns.fill(0);
	}
	const load = game.ptsLoadRun;
	game.ptsLoadRun = function () {
		const s = load();
		if (s && !s.deck) s.deck = deckFromTuples(pileTuples());
		return s;
	};
	// 只控制洗牌，AI 自身的随机决策仍保留。
	const install = game.ptsInstallDeck;
	game.ptsInstallDeck = () => {
		let seed = _status.ptsState.seed;
		const random = Math.random;
		Math.random = () => {
			seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
			return (seed >>> 0) / 4294967296;
		};
		try { install(); } finally { Math.random = random; }
	};
	game.ptsCheckResult = () => {}; // 不结算爬塔奖励，不自动重载
	game.phaseLoop = () => game.createEvent("simRound").setContent(async function () {
		_status.auto = true;
		lib.config.game_speed = "vvfast";
		game.delay = game.delayx = async () => {};
		const players = game.players.slice();
		players.forEach((p, i) => p.setSeatNum(i + 1));
		const hp = () => players.map(p => p.isAlive() ? p.hp : 0);
		const start = hp();
		let first;
		for (let round = 0; round < 6; round++) {
			for (const p of players) {
				if (p.isAlive() && game.me.isAlive() && game.players.length > 1) await p.phase();
			}
			if (round === 0) first = hp();
			if (!game.me.isAlive() || game.players.length <= 1) break;
		}
		window.sim = { start, first, end: hp() };
	});
`;

withEngine(inject, async (page, url) => {
	await page.goto(url, { waitUntil: "commit" });
	await page.waitForSelector(".pts2-mbtn.primary");
	const rows = [];
	for (let i = Number(process.env.PTS_FIRST_SAMPLE || 1); i <= samples; i++) {
		const seed = Math.imul(0x9e3779b9, i) >>> 0;
		for (const difficulty of ranks) {
			await page.evaluate(s => {
				localStorage.pts_run = JSON.stringify(s);
				localStorage.pts_flow = "battle";
			}, { ...setup, seed, difficulty });
			await page.reload({ waitUntil: "commit" });
			const result = await page.waitForFunction(() => window.sim, null, {timeout: 45000});
			const row = await result.jsonValue();
			rows.push({ difficulty, ...row });
			console.log(seed, "N" + difficulty, row.first.join("/"), row.end.join("/"));
		}
	}
	console.table(ranks.map(rank => {
		const set = rows.filter(row => row.difficulty === rank);
		return {
			rank, samples: set.length,
			hpAfterOne: (set.reduce((sum, r) => sum + r.first[0], 0) / set.length).toFixed(2),
			deadAfterOne: set.filter(r => !r.first[0]).length,
			wins: set.filter(r => r.end[0] && !r.end.slice(1).some(Boolean)).length,
			losses: set.filter(r => !r.end[0]).length,
		};
	}));
}).catch(error => {
	console.error(error);
	process.exitCode = 1;
});
