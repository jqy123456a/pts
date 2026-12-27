import assert from "node:assert/strict";
import { runRevision, naturalRepairRate, hasSecret, formatValid } from "../游戏/resources/app/src/pts/workshop/skill_pipeline.js";

const ids = ["a", "b", "c"];
const mkEval = map => code => ids.map(id => ({ id, passed: (map[code] || []).includes(id), category: "reached", diffs: [] }));
const valid = s => "skill = {" + s + "};";

// 首稿公开一过一败，第一轮全过 → 接受并停止
{
	const map = { [valid("init")]: ["a"], [valid("r1")]: ["a", "b", "c"] };
	let calls = 0;
	const state = await runRevision({
		initial: valid("init"), evaluate: mkEval(map), maxRounds: 2,
		generate: async () => { calls++; return valid("r1"); },
	});
	assert.equal(state.final.passed, 3);
	assert.equal(state.stop, "passed");
	assert.equal(calls, 1);
	assert.equal(state.log[0].kind, "accepted");
	// 反馈只带公开 id 与 diff，不带隐藏题
	assert.ok(!JSON.stringify(state.log).includes("hidden"));
}

// A15：第二轮修复新题但破坏已通过条目 → 拒绝退步，保留第一轮最佳稿
{
	const map = { [valid("init")]: ["a"], [valid("r1")]: ["a", "b"], [valid("r2")]: ["b", "c"] };
	let calls = 0;
	const rounds = [];
	const state = await runRevision({
		initial: valid("init"), evaluate: mkEval(map), maxRounds: 2,
		generate: async info => { calls++; rounds.push(info); return calls === 1 ? valid("r1") : valid("r2"); },
	});
	assert.equal(calls, 2);
	assert.equal(state.final.code, valid("r1")); // 第二轮退步不采纳
	assert.equal(state.final.passed, 2);
	assert.ok(state.log.some(x => x.kind === "regression"));
	assert.ok(state.log.some(x => x.kind === "accepted"));
	assert.equal(state.stop, "regression-rejected");
}

// A16：重复候选立即停止；timeout 保留最佳稿并标为环境问题；两轮上限
{
	let state = await runRevision({
		initial: valid("init"), evaluate: mkEval({ [valid("init")]: ["a"] }), maxRounds: 2,
		generate: async () => valid("init"),
	});
	assert.equal(state.stop, "duplicate-summary");
	assert.equal(state.final.code, valid("init"));

	state = await runRevision({
		initial: valid("init"), evaluate: mkEval({ [valid("init")]: ["a"] }), maxRounds: 2, timeoutMs: 30,
		generate: async () => new Promise(() => {}),
	});
	assert.equal(state.stop, "timeout-or-error");
	assert.equal(state.final.code, valid("init"));
	assert.match(state.environmentError, /超时/);

	let n = 0;
	state = await runRevision({
		initial: valid("init"), evaluate: mkEval({ [valid("init")]: ["a"], [valid("r" + 1)]: ["a", "b"], [valid("r" + 2)]: ["a", "b"] }), maxRounds: 2,
		generate: async () => { n++; return valid("r" + n); },
	});
	assert.equal(n, 2); // 最多两轮
	assert.equal(state.stop, "not-improved");
	assert.equal(state.final.passed, 2); // 第二轮未改善，保留第一轮最佳
}

// 安全：密钥/非法格式/短路
{
	let state = await runRevision({
		initial: valid("init"), evaluate: mkEval({ [valid("init")]: ["a"] }), maxRounds: 2,
		generate: async () => "skill = { token: 'sk-abcdefghijklmnopqrstuvwxyz0123456789' };",
	});
	assert.equal(state.stop, "blocked");
	assert.equal(state.final.code, valid("init"));

	state = await runRevision({
		initial: valid("init"), evaluate: mkEval({ [valid("init")]: ["a"] }), maxRounds: 1,
		generate: async () => "not javascript",
	});
	assert.equal(state.stop, "invalid-format");
	assert.equal(state.final.passed, 1);

	state = await runRevision({
		initial: valid("init"), evaluate: mkEval({ [valid("init")]: ["a"] }), maxRounds: 2,
		generate: async () => ({ changed: false }),
	});
	assert.equal(state.stop, "no-change");
}
assert.ok(hasSecret("sk-" + "a".repeat(30)));
assert.ok(!hasSecret("skill = { draw(){ return 2; } };"));
assert.ok(formatValid("skill = { };"));
assert.ok(!formatValid("export default 1;"));
assert.deepEqual(naturalRepairRate([], []), { numerator: 0, denominator: 0, rate: null, note: "无样本" });
assert.equal(naturalRepairRate(["q10"], ["q10"]).rate, 1);

// 首稿已经全过 → 不调用生成端，不产生额外交互/费用
{
	let calls = 0;
	const state = await runRevision({
		initial: valid("init"), evaluate: mkEval({ [valid("init")]: ["a", "b", "c"] }), maxRounds: 2,
		generate: async () => { calls++; return valid("x"); },
	});
	assert.equal(state.stop, "initial-pass");
	assert.equal(calls, 0);
}
console.log("PASS 可注入修订流程：接受改善、拒绝退步、重复/超时/两轮上限、安全阻断、无自然失败无样本");

// 异步验收、取消、异常和同分保护。
{
	const initial=valid("base"), generate=async()=>valid("new");
	const evaluate=async code=>mkEval({[initial]:["a"],[valid("new")]:["a"]})(code);
	const equal=await runRevision({initial,evaluate,generate});
	assert.equal(equal.final.code,initial);
	assert.equal(equal.stop,"not-improved");
	const broken=await runRevision({initial,generate,evaluate:async code=>{
		if(code!==initial)throw Error("隔离异常");
		return evaluate(code);
	}});
	assert.equal(broken.final.code,initial);
	assert.equal(broken.stop,"assessment-error");
	const controller=new AbortController();
	await assert.rejects(runRevision({initial,evaluate,signal:controller.signal,generate:async()=>{
		controller.abort();
		return valid("new");
	}}),{name:"AbortError"});
	await assert.rejects(runRevision({initial,generate,evaluate:()=>[{id:"h",scope:"hidden",passed:false}]}),/公开/);
	await assert.rejects(runRevision({initial,generate,evaluate,maxRounds:3}),/两轮/);
}
