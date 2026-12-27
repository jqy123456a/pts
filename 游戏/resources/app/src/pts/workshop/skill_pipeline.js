// 可注入的修订流程（纯逻辑，不联网、不写存档、不决定绑定）。
// 公开场景通过情况由调用方注入的 evaluate(code) 返回 [{id, passed, category, diffs}]。
// 最多两轮新候选；任一轮破坏已通过条目就不采纳；失败不覆盖最佳稿。
import { summarizePublicFeedback, sanitize } from "./skill_feedback.js";

export function hasSecret(code) {
	return typeof code !== "string" || /sk-[a-zA-Z0-9_-]{24,}|Bearer\s+[A-Za-z0-9._-]{20,}/.test(code);
}

export function formatValid(code) {
	if (typeof code !== "string") return false;
	const t = code.trim();
	return /^skill\s*=\s*\{[\s\S]*\}\s*;?$/.test(t);
}

function score(results) {
	const list = Array.isArray(results) ? results : [];
	return { passed: list.filter(r => r.passed).length, total: list.length };
}

export function evaluateCandidate(code, evaluate) {
	const results = evaluate(code);
	if (!Array.isArray(results)) throw Error("evaluate 必须返回结果数组");
	return { code, results, passed: results.filter(r => r.passed).length, total: results.length };
}

export function withTimeout(promise, ms) {
	if (!(ms > 0)) return promise;
	let timer;
	const timeout = new Promise((_, reject) => {
		timer = setTimeout(() => reject(Error("生成超时")), ms);
	});
	return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function runRevision({ initial, generate, evaluate, maxRounds = 2, timeoutMs = 0, signal }) {
	if (typeof generate !== "function" || typeof evaluate !== "function") throw Error("需要 generate 与 evaluate");
	const log = [];
	if (!Number.isInteger(maxRounds) || maxRounds < 0 || maxRounds > 2) throw Error("最多两轮修订");
	if (hasSecret(initial)) throw Error("源码中含密钥");
	let ids;
	async function assess(code) {
		signal?.throwIfAborted();
		const results = await evaluate(code,signal);
		signal?.throwIfAborted();
		if (!Array.isArray(results) || !results.length || results.some(r=>!r.id || typeof r.passed!=="boolean" || r.hidden || r.scope==="hidden" || r.visibility==="hidden" || r.split==="hidden")) throw Error("只接受有效的公开场景");
		const current = new Set(results.map(r=>r.id));
		if(current.size!==results.length || (ids && (ids.size!==current.size || [...ids].some(id=>!current.has(id))))) throw Error("修订期间场景发生变化");
		ids=current;
		return {code,results,...score(results)};
	}
	let best = await assess(initial);
	const first = { code: initial, results: best.results, passed: best.passed, total: best.total };
	const state = { initial: first, best: first, final: first, rounds: 0, stop: null, log, environmentError: null };
	if (best.passed === best.total && best.total > 0) {
		state.stop = "initial-pass";
		return state;
	}
	const summaries = new Set([initial.trim()]);
	for (let round = 1; round <= maxRounds; round++) {
		signal?.throwIfAborted();
		if(best.results.some(r=>["environment-error","not-reached","blocked"].includes(r.category))){state.stop="unverified";break}
		state.rounds = round;
		const feedback = summarizePublicFeedback(best.results);
		let candidate;
		try {
			candidate = await withTimeout(Promise.resolve(generate({ round, baseline: best.code, feedback, signal })), timeoutMs);
		} catch (e) {
			signal?.throwIfAborted();
			state.environmentError = sanitize(e?.message || e);
			state.stop = "timeout-or-error";
			log.push({ round, kind: "error", error: state.environmentError });
			break;
		}
		signal?.throwIfAborted();
		const code = typeof candidate === "string" ? candidate : candidate?.code;
		if (typeof candidate === "object" && candidate?.changed === false) {
			state.stop = "no-change";
			log.push({ round, kind: "no-change" });
			break;
		}
		if (hasSecret(code)) {
			state.stop = "blocked";
			log.push({ round, kind: "blocked", reason: "密钥形态内容" });
			break;
		}
		if (!formatValid(code)) {
			state.stop = "invalid-format";
			log.push({ round, kind: "invalid-format" });
			continue;
		}
		if (summaries.has(code.trim())) {
			state.stop = "duplicate-summary";
			log.push({ round, kind: "duplicate" });
			break;
		}
		summaries.add(code.trim());
		let scored;
		try {
			scored=await assess(code);
		} catch(e) {
			signal?.throwIfAborted();
			state.stop="assessment-error";
			state.environmentError=sanitize(e.message);
			log.push({round,kind:"assessment-error"});
			break;
		}
		if(scored.results.some(r=>["environment-error","not-reached","blocked"].includes(r.category))){state.stop="unverified";break}
		// 原已通过的条目，新候选一个不能丢
		const previousPassed = new Set(best.results.filter(r => r.passed).map(r => r.id));
		const nowPassed = new Set(scored.results.filter(r => r.passed).map(r => r.id));
		const regressed = [...previousPassed].filter(id => !nowPassed.has(id));
		if (regressed.length) {
			log.push({ round, kind: "regression", regressed, passed: scored.passed, total: scored.total });
			state.stop = "regression-rejected";
			// 退步的候选不采纳，但若它相对初始最佳仍改善? 按规则不采纳，保持 best
			continue;
		}
		if (scored.passed > best.passed) {
			state.stop=null;
			best = scored;
			state.best = scored;
			log.push({ round, kind: "accepted", passed: scored.passed, total: scored.total });
		} else {
			log.push({ round, kind: "not-improved", passed: scored.passed, total: scored.total });
			state.stop = "not-improved";
			break;
		}
		if (best.passed === best.total && best.total > 0) {
			state.stop = "passed";
			break;
		}
	}
	if (!state.stop) state.stop = "max-rounds";
	state.final = best;
	return state;
}

// 自然修复率：首稿公开失败且可评的技能为分母，最终稿通过其所有公开场景且无回退的为分子。
export function naturalRepairRate(firstFailSkills, finalPassSkills) {
	const den = [...new Set(firstFailSkills)];
	if (!den.length) return { numerator: 0, denominator: 0, rate: null, note: "无样本" };
	const num = den.filter(s => finalPassSkills.includes(s)).length;
	return { numerator: num, denominator: den.length, rate: num / den.length, note: "" };
}
