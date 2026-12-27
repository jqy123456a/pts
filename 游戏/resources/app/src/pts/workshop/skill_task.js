// 纯任务状态：不碰 DOM、不写存档、不发起请求、不决定权限。
// 编辑器只把它当作“这次尝试是否还属于当前文本与当前任务”的判据；
// 是否审批绑定仍然只由 storage.approveCode / runtime.verified / skills.bindSkills 决定。

const defaults = () => ({
	schema: 1,
	id: "task-" + Math.random().toString(36).slice(2, 10),
	engineVersion: "1.11.6",
	projectId: null,
	baseVersion: null,
	request: "",
	// 四份互不覆盖的文本/候选
	originalText: "",
	currentText: "",
	candidate: null,
	best: null, // {text, attempt, meta}
	lastAttempt: null, // {attempt, text, ok, issues, error}
	attempt: 0,
	pending: null, // {attempt, baseText, request}
	status: "idle", // idle | generating | candidate | applied | discarded | stale | cancelled | environment-error | rejected
	history: [], // [{attempt, kind, note}]
	evidence: { local: null, probe: null, rules: "unverified", binding: "not-tested" },
});

function clone(task) {
	return {
		...task,
		pending: task.pending && { ...task.pending },
		best: task.best && { ...task.best },
		lastAttempt: task.lastAttempt && { ...task.lastAttempt },
		history: task.history.slice(),
		evidence: { ...task.evidence },
		candidate: task.candidate,
	};
}

export function createTask(input = {}) {
	const task = defaults();
	Object.assign(task, input);
	if (typeof task.originalText !== "string") task.originalText = "";
	if (typeof task.currentText !== "string" || !task.currentText) task.currentText = task.originalText;
	return task;
}

export function snapshot(task) {
	return {
		schema: task.schema,
		id: task.id,
		request: task.request,
		originalText: task.originalText,
		currentText: task.currentText,
		candidate: task.candidate,
		best: task.best,
		attempt: task.attempt,
		status: task.status,
		evidence: { ...task.evidence },
	};
}

// 用户改了编辑器文本 → 旧响应作废（attempt 前进），但不覆盖原稿或手写内容。
export function editText(task, text, reason = "manual-edit") {
	const next = clone(task);
	if (text === next.currentText) return next;
	next.currentText = text;
	next.attempt += 1;
	next.pending = null;
	next.candidate = null;
	next.status = "stale";
	next.evidence = { local: null, probe: null, rules: "unverified", binding: "not-tested" };
	next.history.push({ attempt: next.attempt, kind: "edit", note: reason });
	return next;
}

export function setRequest(task, request) {
	const next = clone(task);
	next.request = String(request ?? "");
	return next;
}

// 开始一次生成；返回的 attempt 是这次请求的唯一代次。
export function beginAttempt(task, { request = task.request, baseText = task.currentText } = {}) {
	const next = clone(task);
	next.request = String(request ?? "");
	next.attempt += 1;
	next.pending = { attempt: next.attempt, baseText, request: next.request };
	next.status = "generating";
	next.candidate = null;
	next.evidence = { local: null, probe: null, rules: "unverified", binding: "not-tested" };
	next.history.push({ attempt: next.attempt, kind: "begin", note: "" });
	return next;
}

export function isCurrent(task, attempt) {
	return (
		!!task.pending &&
		task.pending.attempt === attempt &&
		task.attempt === attempt &&
		task.status === "generating"
	);
}

// 请求返回（或失败）后的唯一入口。过期、基础文本已变、任务已取消时一律丢弃。
export function settleAttempt(task, attempt, { candidate, issues = [], error = null } = {}) {
	const next = clone(task);
	if (!isCurrent(task, attempt)) {
		next.history.push({ attempt, kind: "stale-discarded", note: error ? String(error).slice(0, 120) : "" });
		return next;
	}
	if (task.currentText !== task.pending.baseText) {
		next.pending = null;
		next.status = "stale";
		next.history.push({ attempt, kind: "stale-discarded", note: "base text changed" });
		return next;
	}
	next.pending = null;
	next.lastAttempt = { attempt, text: candidate ?? null, ok: !error && !issues.length, issues: issues.slice(), error: error ? String(error).slice(0, 200) : null };
	if (error || !candidate) {
		next.status = error ? "environment-error" : "rejected";
		next.history.push({ attempt, kind: "failed", note: error ? "error" : "issues" });
		return next;
	}
	next.candidate = { text: candidate, attempt, baseText: task.currentText };
	next.status = "candidate";
	// 只有真正验证过/明确的候选才能成为“最佳候选”（由 recordEvidence 的通过判据决定）。
	if (!next.best || task.evidence.probe === "passed" || task.evidence.rules === "passed") {
		next.best = { text: candidate, attempt };
	}
	next.history.push({ attempt, kind: "candidate", note: "" });
	return next;
}

export function cancelAttempt(task, why = "cancelled") {
	const next = clone(task);
	next.attempt += 1;
	next.pending = null;
	next.status = "cancelled";
	next.history.push({ attempt: next.attempt, kind: "cancel", note: why });
	return next;
}

export function discardCandidate(task) {
	const next = clone(task);
	next.candidate = null;
	next.pending = null;
	next.status = "discarded";
	next.history.push({ attempt: next.attempt, kind: "discard", note: "" });
	return next;
}

// 应用候选只改 currentText；不写版本库、不审批、不自动保存。
export function applyCandidate(task, attempt = null) {
	const next = clone(task);
	const c = next.candidate;
	if (!c || (attempt != null && c.attempt !== attempt)) return { task: next, applied: false };
	if (next.currentText !== c.baseText) {
		next.status = "stale";
		return { task: next, applied: false };
	}
	next.currentText = c.text;
	next.candidate = null;
	next.status = "applied";
	next.evidence = { local: null, probe: null, rules: "unverified", binding: "not-tested" };
	next.history.push({ attempt: c.attempt, kind: "apply", note: "" });
	return { task: next, applied: true };
}

// 回退到任务开始时的原稿；手写修改后是否允许由调用方确认，这里只提供文本。
export function returnToOriginal(task) {
	const next = clone(task);
	next.currentText = next.originalText;
	next.attempt += 1;
	next.pending = null;
	next.candidate = null;
	next.status = "idle";
	next.evidence = { local: null, probe: null, rules: "unverified", binding: "not-tested" };
	next.history.push({ attempt: next.attempt, kind: "return-original", note: "" });
	return next;
}

// 记录验证证据。未实现的验证只能是 "unverified"，不能由隔离试跑冒充规则验证。
export function recordEvidence(task, patch) {
	const next = clone(task);
	const ok = { local: ["passed", "failed", "issues", null], probe: ["passed", "failed", "stale", null], rules: ["passed", "failed", "unverified"], binding: ["eligible", "not-tested", "blocked"] };
	for (const k of Object.keys(patch || {})) {
		if (!(k in next.evidence)) continue;
		const v = patch[k];
		if (!ok[k].includes(v)) throw Error("无效的验证证据: " + k + "=" + v);
		next.evidence[k] = v;
	}
	return next;
}

export function evidenceLabels(task) {
	const ev = task.evidence;
	const mark = { passed: "通过", failed: "失败", issues: "有提示", stale: "源码已改动", unverified: "未验证", eligible: "可绑定（须由测试并开放绑定复核）", "not-tested": "未测试（保存后点测试并开放绑定）", blocked: "未通过，暂不可绑定" };
	return [
		"本地检查：" + (ev.local ? mark[ev.local] || ev.local : "未运行"),
		"隔离试跑：" + (ev.probe ? mark[ev.probe] || ev.probe : "未运行"),
		"规则验证：" + (mark[ev.rules] || ev.rules),
		"绑定状态：" + (mark[ev.binding] || ev.binding),
	].join(" ｜ ");
}
