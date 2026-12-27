const assert = require("node:assert/strict");
const engine = require("./engine.cjs");
const inject = `
game.gameDraw = () => {};
game.phaseLoop = () => game.createEvent("checkSupport").setContent(async function () {
	_status.auto = true;
	game.delay = game.delayx = async () => {};
	const [me,enemy] = game.players;
	const gains = [];
	async function play(p, phases) {
		const h = p.countCards("h");
		const turn = p.phase();
		turn.phaseList = phases;
		await turn;
		gains.push(p.countCards("h") - h);
	}
	await play(me, ["phaseDraw","phaseDraw"]);
	await play(enemy, ["phaseDraw"]);
	await play(me, ["phaseZhunbei"]);
	await play(me, ["phaseDraw"]);
	await play(me, ["phaseDraw"]);
	window.gains = gains;
});
`;
engine(inject, async (page,url) => {
	for (const n of [1,2,3]) {
		await page.addInitScript(count => {
			if (Number(location.search.slice(1)) !== count) return;
			localStorage.pts_flow = "battle";
			localStorage.pts_run = JSON.stringify({
				hero:"guanyu",hp:4,hpMax:4,skills:[],bonuses:{draw:1},
				pending:{type:"battle",enemies:["ganning","zhaoyun","machao"].slice(0,count)}
			});
		},n);
		await page.goto(url + "/?" + n,{waitUntil:"commit"});
		const gains = await (await page.waitForFunction(()=>window.gains)).jsonValue();
		assert.deepEqual(gains,[n===1?6:7,2,0,n===3?4:3,3]);
	}
	console.log("PASS 单双三敌补给、同回合多次摸牌、跳过、到期、永久叠加及敌人隔离");
}).catch(e=>{ console.error(e); process.exitCode=1; });
