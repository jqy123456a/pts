// 需要本机 Chrome 和 playwright-core。运行 node tests/browser/battle.cjs
// 在临时浏览器中加载实际游戏，只替换随机发牌和无限回合循环。
const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");

async function playBattle({ game, lib, get, _status }) {
	const [hero, attacker, ally, other] = game.players;
	const durability = p => p.hp + p.hujia;
	const give = (p, names) => p.directgain(names.map(name => game.createCard(name, "spade", 7)));
	const check = (ok, message) => {
		if (!ok) throw new Error(message);
	};
	lib.config.game_speed = "vfast";
	lib.config.skip_shan = true;
	lib.config.auto_confirm = false;
	_status.currentPhase = hero;
	check(hero.hujia === 2 && game.ptsOpeningHand(hero) === 6, "三敌开局补给应为两张牌和两点临时护甲");
	for (const enemy of [attacker, ally, other]) {
		const targets = enemy.getEnemies();
		check(targets.length === 1 && targets[0] === hero, "敌方应只将玩家视为对手");
		check(enemy.getFriends().length === 2, "敌方应有两名队友");
		check(get.damageEffect(enemy, hero, enemy) < 0, "正常受伤应对自己不利");
	}
	check(get.effect(ally, { name: "sha" }, attacker, attacker) < 0, "不应鼓励攻击队友");

	const attacks = ["sha", "juedou", "nanman", "wanjian"];
	const responses = ["shan", "sha", "sha", "shan"];
	async function attack(source, target) {
		const hp = durability(target);
		give(target, responses);
		for (const [i, name] of attacks.entries()) {
			const targets = i < 2 ? [target] : game.players.filter(p => p !== source);
			await source.useCard(game.createCard(name, "spade", 7), targets);
			check(durability(target) === hp, target.name + " 未能防住 " + name);
			check(target.countCards("h") === responses.length - i - 1, name + " 响应耗牌错误");
		}
	}
	give(ally, ["sha", "shan"]);
	give(other, ["sha", "shan"]);
	await attack(hero, attacker);
	check([ally, other].every(p => p.hp === p.maxHp && !p.countCards("h")), "群攻应逐人响应");

	_status.currentPhase = attacker;
	await attack(attacker, hero);
	const hp = game.players.map(durability);
	give(attacker, ["sha"]);
	await attacker.phaseUse();
	check(game.players.every((p, i) => durability(p) === hp[i] - (p === hero ? 1 : 0)), "AI 应对玩家出杀");
}

async function main() {
	const inject = `
			game.gameDraw = () => {};
			game.phaseLoop = () => game.createEvent("ptsTest").setContent(async function () {
				try {
					await (${playBattle})({ game, lib, get, _status });
					window.battleResult = "pass";
				} catch (e) {
					window.battleResult = e.stack;
				}
			});
		`;
	await withEngine(inject, async (page, url) => {
		await page.addInitScript(() => {
			localStorage.pts_flow = "battle";
			localStorage.pts_run = JSON.stringify({
				hero: "guanyu", hp: 4, hpMax: 4, skills: [], deck: Array(80).fill("sha|spade|7"),
				pending: { type: "battle", enemies: ["zhangfei", "machao", "ganning"] },
			});
		});
		await page.goto(url, { waitUntil: "commit" });
		for (const expected of ["shan", "sha", "sha", "shan"]) {
			const card = page.locator("#handcards1 .card.selectable, #handcards2 .card.selectable").first();
			await page.waitForFunction(() => window.battleResult || document.querySelector("#me .card.selectable"));
			assert.equal(await page.evaluate(() => window.battleResult), undefined);
			assert.equal(await card.evaluate(c => c.name), expected);
			await card.click();
			await page.getByText("确定", { exact: true }).last().click();
		}
		const result = await page.waitForFunction(() => window.battleResult);
		assert.equal(await result.jsonValue(), "pass");
		console.log("PASS 1v3 敌友判断、回合外杀闪、群攻响应、AI 选敌");
	});
}

main().catch(error => {
	console.error(error);
	process.exitCode = 1;
});
