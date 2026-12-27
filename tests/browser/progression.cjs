// 运行 node tests/browser/progression.cjs，需要本机 Chrome 和 playwright-core。
const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");

// 保留真实的开局、读档、布阵、发牌与结算，只暂停无限回合循环。
const inject = `
	window.ptsTest = { game, _status };
	const install = game.ptsInstallDeck;
	game.ptsInstallDeck = () => {
		install();
		if (_status.ptsState.pending.type === "elite") {
			const dodges = [...ui.cardPile.children].filter(c=>c.name==="shan").slice(0,5);
			ui.cardPile.prepend(...dodges);
		}
	};
	game.phaseLoop = () => game.createEvent("ptsOpeningTest").setContent(async function () {
		window.opening = game.players.map(p => [
			p.maxHp, p.hp, p.countCards("h"), p.getCardUsable("sha", true), p.hasSkill("wushuang")
		]);
		if (_status.ptsState.pending.type === "elite") {
			lib.config.auto_confirm = false;
			const [hero, enemy] = game.players;
			_status.currentPhase = enemy;
			await enemy.useCard(game.createCard("sha", "spade", 7), hero);
			window.afterSha = [hero.hp, hero.countCards("h"), hero.hujia];
		}
	});
`;

async function checkRoute(page) {
	await page.waitForSelector(".pts2-mapnode.reach");
	const positions = await page.evaluate(() => {
		const viewport = document.querySelector(".pts2-scroll").getBoundingClientRect();
		return [...document.querySelectorAll(".pts2-mapnode.reach,.pts2-mapnode.cur")].map(node => {
			const rect = node.getBoundingClientRect();
			return rect.top >= viewport.top - 1 && rect.bottom <= viewport.bottom + 1 &&
				node.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
		});
	});
	assert(positions.length >= 2 && positions.every(Boolean), "当前层和可走节点应同时可见，无遮挡");
}

withEngine(inject, async (page, url) => {
	page.setDefaultTimeout(15000);
	await page.setViewportSize({ width: 1000, height: 740 });
	await page.goto(url, { waitUntil: "commit" });
	// 首次启动可能自动重载，等最终页面上的难度按钮就绪再计数。
	await page.waitForFunction(() => sessionStorage.canUseTs === "true" && document.querySelector(".pts-menu-rank"));
	const ranks = page.locator(".pts-ranks button");
	assert.equal(await ranks.count(), 10);
	for (let n = 1; n <= 10; n++) {
		await ranks.nth(n - 1).click();
		assert.equal(await page.locator(".pts-rank strong").innerText(), "N" + n);
	}
	await page.getByRole("button",{name:"查看规则"}).click();
	assert.equal(await page.locator(".pts2-screen .pts-rank strong").innerText(),"N10");
	await page.locator(".pts-rank-confirm").click();
	await page.locator(".pts-start-new").click();
	await page.locator(".pts-roster .button.character").first().waitFor({state:"attached"});
	await page.evaluate(() => [...document.querySelectorAll(".button.character")].find(b => b.link === "guanyu").click());
	await page.locator(".pts-deploy").click();
	const load = () => page.evaluate(() => JSON.parse(localStorage.pts_run));
	const initial = await load();
	assert.equal(initial.difficulty, 10);
	await page.locator('[data-role="difficulty"]').click();
	assert.equal(await ranks.count(), 0);
	await page.locator(".pts-rank-confirm").click();
	await page.evaluate(() => {
		const { game, _status } = window.ptsTest;
		const pick = game.ptsPickEnemies;
		for (const [kind, index, count] of [["battle", 0, 1], ["elite", 5, 2], ["boss", 14, 3]]) {
			const ids = pick(kind, index, "guanyu", _status.ptsState.seed);
			if (new Set(ids).size !== count || ids.includes("guanyu")) throw Error("敌将抽取异常");
		}
		game.ptsPickEnemies = () => ["ganning"];
	});
	await page.locator(".pts2-mapnode.reach").first().click();
	await page.waitForFunction(() => window.opening);
	assert.deepEqual(await page.evaluate(() => window.opening), [[4, 4, 4, 1, false], [5, 5, 5, 2, true]]);
	await page.evaluate(() => {
		const { game } = window.ptsTest;
		game.players[1].classList.add("dead");
		// 固定此次抽样，确保本用例始终走属性领奖分支。
		const random = Math.random;
		Math.random = () => .31;
		try { game.ptsCheckResult(); } finally { Math.random = random; }
	});
	const cards = page.locator(".pts2-rewards .pts2-card.pick");
	await cards.first().waitFor();
	assert.equal(await cards.count(), 3);
	const won = await load();
	const reward = won.rewardPending;
	assert.ok(reward.baseGold >= 75 && reward.baseGold <= 125);
	assert.equal(won.gold, initial.gold + reward.baseGold);
	assert.ok(!reward.options.some(o => o.key === "heal"));
	const stat = reward.options.findIndex(o => ["opening", "sha", "draw", "maxHp"].includes(o.key));
	assert.ok(stat >= 0);
	await page.reload({waitUntil:"commit"});
	await page.locator(".pts-ranks button").nth(2).click();
	await page.locator(".pts-start-new").click();
	await page.getByRole("button",{name:"取消"}).click();
	assert.equal((await load()).difficulty,10);
	await page.locator(".pts2-mbtn.primary").click();
	await cards.first().waitFor();
	assert.deepEqual((await load()).rewardPending, reward);
	assert.deepEqual((await load()).rewardHistory, won.rewardHistory);
	await cards.nth(stat).click();
	await checkRoute(page);
	const picked = await load();
	assert.deepEqual(picked.deck, initial.deck);
	assert.equal(picked.rewardPending, null);
	const key = reward.options[stat].key;
	if (key === "maxHp") assert.deepEqual([picked.hp, picked.hpMax], [5, 5]);
	else assert.equal(picked.bonuses[key], 1);
	await page.locator('[data-role="skills"]').click();
	assert.match(await page.locator(".pts2-screen").innerText(), /\+1/);
	await page.keyboard.press("Escape");
	// 构建同一张地图中段和末段的旧存档，检查关闭方式、滚动位置、下一层点击。
	for (const [floor, width, height] of [[7, 800, 600], [13, 1280, 800]]) {
		await page.setViewportSize({width, height});
		await page.evaluate(floor => {
			const { game, _status } = window.ptsTest;
			const s = _status.ptsState;
			delete s.difficulty;
			game.ptsMigrateState(s);
			while (s.path.length < floor) {
				const { l, c } = s.cur;
				const n = s.layers[l + 1].find(n => s.edges.includes([l, c, n.c].join(",")));
				s.cur = { l: l + 1, c: n.c };
				s.path.push(s.cur);
			}
			for (const n of s.layers[floor]) n.type = "rest";
			// 构造战后面板时同步节点类型，避免随机地图在这里抽中原生商店。
			s.layers[s.cur.l][s.cur.c].type = "elite";
			s.rewardPending = { type: "elite" };
			game.ptsSaveRun();
			game.ptsRenderResume();
		}, floor);
		assert.equal(await cards.count(), 3);
		assert.ok((await load()).rewardPending.options.some(o => o.key === "skill"));
		if (floor === 7) await page.keyboard.press("Escape");
		else await page.locator(".pts2-screen button[title=关闭]").click();
		assert.ok((await load()).rewardPending);
		await page.getByRole("button",{name:"确认跳过"}).click();
		if (floor === 13) {
			await page.locator(".pts-late-shop").getByRole("button",{name:"继续爬塔"}).click();
			assert.equal((await load()).lateShopDone, true);
		}
		await checkRoute(page);
		const s = await load();
		assert.equal(s.difficulty, 1);
		assert.equal(s.rewardPending, null);
		await page.locator(".pts2-mapnode.reach").first().click();
		assert.equal((await load()).cur.l, floor);
		await page.keyboard.press("Escape");
		await checkRoute(page);
	}
	// 单独验证无双确实要两张闪，且副将没有额外杀次数。
	await page.evaluate(() => {
		localStorage.pts_flow = "battle";
		localStorage.pts_run = JSON.stringify({
			hero: "guanyu", hp: 4, hpMax: 4, difficulty: 10, skills: [], deck: Array(80).fill("shan|spade|7"),
			pending: { type: "elite", enemies: ["ganning", "machao"] },
		});
	});
	await page.reload({waitUntil: "commit"});
	await page.waitForFunction(() => window.opening);
	assert.deepEqual(await page.evaluate(() => window.opening), [
		[4, 4, 5, 1, false], [6, 6, 5, 2, true], [4, 4, 4, 1, false],
	]);
	for (let i = 0; i < 2; i++) {
		await page.locator("#handcards1 .card.selectable,#handcards2 .card.selectable").first().click();
		await page.getByText("确定", {exact: true}).last().click();
	}
	await page.waitForFunction(() => window.afterSha);
	assert.deepEqual(await page.evaluate(() => window.afterSha), [4, 3, 1]);
	console.log("PASS 新局选档、N10 实际发牌、无双双闪、战后地图、旧档、继续点击下一关");
}).catch(error => {
	console.error(error);
	process.exitCode = 1;
});
