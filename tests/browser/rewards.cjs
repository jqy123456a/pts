// 在独立浏览器里验证已加载的技能、真实领奖按钮和下一场的玩家属性。
const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");

const inject = `
	window.ptsTest = { game, lib, _status, BAL };
	game.phaseLoop = () => game.createEvent("ptsCheckBonuses").setContent(async function () {
		try {
			lib.config.game_speed = "vvfast";
			_status.auto = true;
			const [p, enemy] = game.players;
			const hand = () => p.countCards("h");
			const opening = game.players.map(x => [x.hp, x.maxHp, x.countCards("h"), x.getCardUsable("sha", true), x.hujia]);
			const before = hand();
			_status.currentPhase = p;
			await p.phaseDraw();
			const after = hand();
			const fixed = p.phaseDraw();
			fixed.numFixed = true;
			await fixed;
			const afterFixed = hand();
			await p.draw();
			const afterExtra = hand();
			_status.currentPhase = enemy;
			const e = enemy.countCards("h");
			await enemy.phaseDraw();
			p.addSkill("paoxiao");
			window.result = { opening, hasSkill: p.hasSkill("yingzi"),
				draws: [after - before, afterFixed - after, afterExtra - afterFixed, enemy.countCards("h") - e],
				unlimited: p.getCardUsable("sha", true) === Infinity };
		} catch (err) {
			window.result = { error: err.stack };
		}
	});
`;

withEngine(inject, async (page, url) => {
	page.setDefaultTimeout(15000);
	await page.setViewportSize({ width: 800, height: 600 });
	await page.goto(url, { waitUntil: "commit" });
	await page.locator(".pts2-mbtn.primary").click();
	await page.locator(".pts-roster .button.character").first().waitFor({state:"attached"});
	await page.evaluate(() => [...document.querySelectorAll(".button.character")].find(b => b.link === "guanyu").click());
	await page.locator(".pts-deploy").click();
	const names = await page.evaluate(() => {
		const { BAL, lib } = window.ptsTest;
		return Object.values(BAL.rewards.skills).flat().map(id =>
			lib.skill[id] && lib.translate[id + "_info"] ? lib.translate[id] : "缺失_" + id
		);
	});
	assert.equal(names.length, 60);
	assert.equal(names.join(""), [
		"马术烈刃酒池强袭谦逊空城智迟啖酪克己连营天妒宗室奸雄反馈智愚悲歌奇才火计鬼才连环",
		"武圣铁骑天义短兵倾国毅重八阵看破集智观星洛神激昂刚烈遗计雷击明哲奇袭国色断粮鬼道",
		"无双咆哮烈弓乱击龙胆父荫飞影帷幕英姿制衡闭月行殇狂骨青囊天香急救潜袭默识傲才攻心",
	].join(""));
	const load = () => page.evaluate(() => JSON.parse(localStorage.pts_run));
	const start = await load();
	assert.ok(start.heroSkills.includes("wusheng"));
	// 旧版存档只记了胜利类型。只在首开时补出奖励并保存，不重复发基础金币。
	await page.evaluate(() => {
		const { game, _status } = window.ptsTest;
		const s = _status.ptsState;
		s.hp = 1;
		delete s.bonuses;
		delete s.rewardHistory;
		s.rewardPending = { type: "elite" };
		game.ptsSaveRun();
		localStorage.pts_flow = "battle";
	});
	await page.reload({ waitUntil: "commit" });
	const cards = page.locator(".pts2-rewards .pts2-card");
	await cards.first().waitFor();
	const migrated = await load();
	assert.equal(migrated.gold, start.gold);
	assert.equal(migrated.rewardHistory.seen.length, 1);
	const heal = migrated.rewardPending.options.find(o => o.key === "heal");
	assert.ok(heal.amount >= 2);
	assert.equal(await cards.count(), 3);
	await cards.filter({ hasText: "回复 " + heal.amount + " 点体力" }).click();
	assert.equal((await load()).hp, 1 + heal.amount);
	// 构造已存好的具体候选，走面板实际点击、保存、布阵、发牌及摸牌阶段。
	async function pick(choice) {
		await page.evaluate(choice => {
			const { game, _status } = window.ptsTest;
			const s = _status.ptsState;
			s.rewardPending = { type: "elite", options: [choice] };
			game.ptsSaveRun();
			game.ptsShowReward();
		}, choice);
		await cards.first().click();
		if (choice.key !== "transform") assert.equal((await load()).rewardPending, null);
	}
	await pick({ key: "gold", amount: 100 });
	assert.equal((await load()).gold, start.gold + 100);
	await pick({ key: "transform", amount: 1 });
	assert.equal(await page.locator(".pts-pair").count(), 3);
	const preview = (await load()).rewardPending.options[0].pairs;
	assert.equal(preview.length,3);
	assert.match(await page.locator(".pts-pair").first().innerText(),/初始牌堆来源 [1-9]\d* 张/);
	await page.keyboard.press("Escape");
	await page.getByText("查看本局成长",{exact:true}).click();
	await page.getByText("返回选择",{exact:true}).click();
	await page.keyboard.press("Escape");
	await page.keyboard.press("Escape");
	assert.deepEqual((await load()).rewardPending.options[0].pairs,preview);
	await cards.first().click();
	await page.locator(".pts-pair").first().click();
	assert.deepEqual((await load()).conversions,[preview[0]]);
	assert.equal((await load()).rewardPending, null);
	await pick({ key: "maxHp", amount: 1 });
	assert.equal((await load()).hp, 2 + heal.amount);
	// 小窗口展示长技能，跳过时检查剩余体力和已入账的金币。
	await page.evaluate(() => {
		const { game, _status } = window.ptsTest;
		const s = _status.ptsState;
		s.rewardPending = { type: "elite", baseGold: 175, options: [
			{ key: "skill", tier: "strong", id: "mozhi" },
			{ key: "maxHp", amount: 1 },
			{ key: "heal", amount: 2 },
		] };
		s.hp = 3;
		s.gold += 175;
		game.ptsSaveRun();
		localStorage.pts_flow = "battle";
	});
	await page.reload({ waitUntil: "commit" });
	assert.match(await cards.first().innerText(), /默识/);
	assert.match(await cards.first().innerText(), /结束阶段/);
	assert.ok(await cards.evaluateAll(nodes => nodes.every(n => n.scrollWidth <= n.clientWidth + 1 && n.scrollHeight <= n.clientHeight + 1)));
	await page.mouse.move(1, 1);
	await page.waitForFunction(() => {
		const scroll = document.querySelector(".pts2-rewards .pts2-scrollbody");
		return scroll && scroll.clientHeight >= scroll.scrollHeight - 4;
	});
	if (process.env.PTS_REWARD_SCREENSHOT) await page.screenshot({path: process.env.PTS_REWARD_SCREENSHOT});
	await page.getByText("跳过 +40 金币",{exact:true}).click();
	// 领取已经生效但尚未写入时，只重试保存，不再触发补偿。
	await page.evaluate(() => {
		const {game} = window.ptsTest;
		const save = game.ptsSaveRun;
		game.ptsSaveRun = () => { game.ptsSaveRun = save; return false; };
	});
	await page.getByText("确认跳过",{exact:true}).click();
	assert.ok((await load()).rewardPending);
	await page.getByText("重试保存",{exact:true}).click();
	const skipped = await load();
	assert.deepEqual(skipped.skills, []);
	assert.equal(skipped.gold, start.gold + 315);
	assert.deepEqual([skipped.hp, skipped.hpMax], [3, 5]);
	await pick({ key: "maxHp", amount: 1 });
	for (const key of ["opening", "opening", "opening", "draw", "sha"]) await pick({ key, amount: 1 });
	await pick({ key: "skill", tier: "strong", id: "yingzi" });
	const picked = await load();
	assert.deepEqual(picked.skills, ["yingzi"]);
	assert.deepEqual(picked.bonuses, { opening: 3, draw: 1, sha: 1 });
	assert.deepEqual([picked.hp, picked.hpMax], [4, 6]);
	assert.deepEqual(picked.deck, start.deck);
	await page.evaluate(() => {
		const { game, _status } = window.ptsTest;
		const s = _status.ptsState;
		s.pending = { type: "boss", enemies: ["ganning", "machao", "zhaoyun"] };
		s.difficulty = 1;
		game.ptsSaveRun();
		localStorage.pts_flow = "battle";
	});
	await page.reload({ waitUntil: "commit" });
	const result = await (await page.waitForFunction(() => window.result)).jsonValue();
	assert.deepEqual(result, {
		opening: [[4, 6, 9, 2, 2], [6, 6, 4, 1, 0], [3, 3, 3, 1, 0], [3, 3, 3, 1, 0]],
		hasSkill: true, draws: [4, 2, 1, 2], unlimited: true,
	});
	const missing = await page.evaluate(() => {
		const { game, BAL } = window.ptsTest;
		const ids = Object.values(BAL.rewards.skills).flat();
		for (const id of ids) if (!game.me.hasSkill(id)) game.me.addSkill(id);
		return ids.filter(id => !game.me.hasSkill(id));
	});
	assert.deepEqual(missing, []);
	await page.evaluate(() => {
		const { game } = window.ptsTest;
		// 模拟结算写入失败，重试不得再次掷金币或重进战斗。
		const write = Storage.prototype.setItem;
		Storage.prototype.setItem = function (key, value) {
			if (key === "pts_run") throw new DOMException("测试容量不足", "QuotaExceededError");
			return write.call(this, key, value);
		};
		for (const p of game.players.slice(1)) p.classList.add("dead");
		game.ptsCheckResult();
		Storage.prototype.setItem = write;
	});
	assert.ok((await load()).pending);
	const settledGold = await page.evaluate(() => window.ptsTest._status.ptsState.gold);
	await page.getByText("重试保存结算", {exact:true}).click();
	assert.equal((await load()).gold,settledGold);
	assert.equal((await load()).finished, true);
	assert.equal((await load()).rewardPending, null);
	console.log("PASS 60 技能、旧版残血结算、属性、技能、金币、回复与转化技领奖、9 张起手、英姿叠加、固定摸牌、咆哮、敌方隔离和首领结算");
}).catch(error => {
	console.error(error);
	process.exitCode = 1;
});
