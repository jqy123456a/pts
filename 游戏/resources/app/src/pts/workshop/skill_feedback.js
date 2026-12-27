// 对比预期与观测，产出只含公开差异的错误摘要（不发送密钥、隐藏题、绝对路径与完整堆栈）。
// 预期由可信裁判持有；候选不接触这里的 expected。所有输入只当作数据。
export function deepDiff(expected, actual, base = "") {
	const out = [];
	const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);
	if (expected === actual) return out;
	if (Array.isArray(expected) || Array.isArray(actual)) {
		if (!Array.isArray(expected) || !Array.isArray(actual)) return [{ path: base || "$", expected, actual }];
		const n = Math.max(expected.length, actual.length);
		for (let i = 0; i < n; i++) {
			if (i >= expected.length) out.push({ path: `${base}[${i}]`, expected: "<absent>", actual: actual[i] });
			else if (i >= actual.length) out.push({ path: `${base}[${i}]`, expected: expected[i], actual: "<absent>" });
			else out.push(...deepDiff(expected[i], actual[i], `${base}[${i}]`));
		}
		return out;
	}
	if (isObj(expected) && isObj(actual)) {
		for (const k of [...new Set([...Object.keys(expected), ...Object.keys(actual)])].sort()) {
			const p = base ? base + "." + k : k;
			if (!(k in actual)) out.push({ path: p, expected: expected[k], actual: "<absent>" });
			else if (!(k in expected)) out.push({ path: p, expected: "<unexpected>", actual: actual[k] });
			else out.push(...deepDiff(expected[k], actual[k], p));
		}
		return out;
	}
	return [{ path: base || "$", expected, actual }];
}

// A13：事件未发生就只是“未到达”，不能用负向断言（没有变化）冒充通过。
export function classifyObservation(observation, requiredEvents = []) {
	if (!observation || typeof observation !== "object") return "not-reached";
	if (observation.error) return "environment-error";
	if (observation.reached === false) return "not-reached";
	for (const ev of requiredEvents) {
		if (!Array.isArray(observation.events) || !observation.events.includes(ev)) return "not-reached";
	}
	return "reached";
}

export function judgeCase({ id = "", expected = {}, actual = null, observation = null, requiredEvents = [] }) {
	const category = classifyObservation(observation || { reached: actual !== null, events: [] }, requiredEvents);
	if (category === "not-reached") return { id, passed: false, category, diffs: [] };
	if (category === "environment-error") return { id, passed: false, category, diffs: [] };
	const diffs = deepDiff(expected, actual).map(d => ({ path: d.path, expected: d.expected, actual: d.actual }));
	return { id, passed: diffs.length === 0, category, diffs };
}

// 去掉敏感或与环境相关的片段。只保留公开差异需要的字段。
export function sanitize(value, limit = 600) {
	let s = typeof value === "string" ? value : JSON.stringify(value) ?? "";
	s = s.replace(/sk-[a-zA-Z0-9_-]{16,}/g, "[密钥已清除]");
	s = s.replace(/Bearer\s+[A-Za-z0-9._-]+/g, "Bearer [已清除]");
	s = s.replace(/(?:[A-Za-z]:\\|\/)[^\s"'<>|]{3,}/g, "[路径已清除]");
	s = s.replace(/file:\/\/\/?[^\s]+/g, "[路径已清除]");
	s = s.replace(/Bearer\s+\S+/gi, "Bearer [已清除]");
	s = s.replace(/\bat\s+[^\n]*(?:\([^)]*\))?/g, "[堆栈已清除]");
	s = s.replace(/隐藏(?:场景|题|用例)/g, "[隐藏信息]");
	s = s.replace(/\s+/g, " ").trim();
	return s.length > limit ? s.slice(0, limit) + "…" : s;
}

export function summarizePublicFeedback(results, limit = 8) {
	const failures = (results || []).filter(r => !r.passed && !r.hidden && r.split!=="hidden" && r.visibility!=="hidden" && r.scope!=="hidden");
	const list = failures.slice(0, limit);
	const rows = list.map(r => {
		const diffs = (r.diffs || []).slice(0, 4).map(d => sanitize(`${d.path}: 预期 ${JSON.stringify(d.expected)}，实际 ${JSON.stringify(d.actual)}`, 200));
		return { id: sanitize(r.id,64), category: sanitize(r.category,48), diffs };
	});
	return { count: failures.length, rows };
}

export function feedbackText(results) {
	const { count, rows } = summarizePublicFeedback(results);
	if (!count) return "全部公开场景通过";
	return `公开失败 ${count} 条\n` + rows.map(r => `【${r.id}】${r.category}\n` + r.diffs.map(x => "  - " + x).join("\n")).join("\n");
}
