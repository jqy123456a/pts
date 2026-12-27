import assert from "node:assert/strict";
import {
	createTask, snapshot, editText, beginAttempt, settleAttempt, cancelAttempt,
	discardCandidate, applyCandidate, returnToOriginal, recordEvidence, evidenceLabels,
} from "../游戏/resources/app/src/pts/workshop/skill_task.js";

// 基础：原稿 / 当前文本 / 候选 / 最佳候选 分开共存
let t = createTask({ originalText: "skill = {a:1};", request: "额外摸两张" });
assert.equal(t.currentText, "skill = {a:1};");
assert.equal(t.originalText, "skill = {a:1};");
assert.equal(t.candidate, null);
assert.match(evidenceLabels(t), /规则验证：未验证/);

t = beginAttempt(t, { request: "额外摸两张", baseText: t.currentText });
const attempt1 = t.attempt;
assert.equal(t.status, "generating");
assert.equal(t.pending.attempt, attempt1);
// 返回的候选只在 candidate 里，不能写 currentText
t = settleAttempt(t, attempt1, { candidate: "skill = {a:2};" });
assert.equal(t.status, "candidate");
assert.equal(t.currentText, "skill = {a:1};");
assert.equal(t.candidate.text, "skill = {a:2};");
// 应用到编辑器 → 手写流程仍继续
let r = applyCandidate(t);
assert.equal(r.applied, true);
t = r.task;
assert.equal(t.currentText, "skill = {a:2};");
assert.equal(t.candidate, null);
assert.equal(t.originalText, "skill = {a:1};"); // 原稿不丢

// 生成中手改文本 → 旧响应过期丢弃，手写内容保留
let t2 = createTask({ originalText: "orig", request: "r" });
t2 = beginAttempt(t2, { request: "r", baseText: t2.currentText });
const oldAttempt = t2.attempt;
const before = snapshot(t2);
t2 = editText(t2, "hand-written");
assert.equal(t2.currentText, "hand-written");
assert.equal(t2.originalText, "orig");
t2 = settleAttempt(t2, oldAttempt, { candidate: "late-answer" });
assert.equal(t2.currentText, "hand-written"); // 没被旧响应覆盖
assert.equal(t2.candidate, null);
assert.equal(t2.status, "stale");
assert.ok(t2.history.some(h => h.kind === "stale-discarded"));
assert.ok(!t2.history.some(h => h.kind === "candidate"));
assert.notEqual(before.attempt, t2.attempt);

// 取消 / 关闭：attempt 前进，之后迟到的结果不会加入
let t3 = createTask({ originalText: "x" });
t3 = beginAttempt(t3, { request: "r" });
const a3 = t3.attempt;
t3 = cancelAttempt(t3, "stop");
assert.equal(t3.pending, null);
t3 = settleAttempt(t3, a3, { candidate: "late" });
assert.equal(t3.candidate, null);
assert.equal(t3.status, "cancelled");

// 失败不覆盖最佳候选
let t4 = createTask({ originalText: "o" });
t4 = beginAttempt(t4, { request: "r", baseText: "o" });
t4 = settleAttempt(t4, t4.attempt, { candidate: "good" });
assert.equal(t4.best.text, "good");
t4 = discardCandidate(t4);
assert.equal(t4.candidate, null);
assert.equal(t4.best.text, "good");
t4 = beginAttempt(t4, { request: "r", baseText: t4.currentText });
t4 = settleAttempt(t4, t4.attempt, { candidate: "bad" });
t4 = discardCandidate(t4);
assert.equal(t4.best.text, "good");
// 环境错误不会伪造候选
let t5 = createTask({ originalText: "o" });
t5 = beginAttempt(t5, { request: "r" });
t5 = settleAttempt(t5, t5.attempt, { error: "timeout" });
assert.equal(t5.status, "environment-error");
assert.equal(t5.candidate, null);

// 验证证据：隔离试跑不等于规则验证；不允许把未知状态写进去
let t6 = createTask({ originalText: "o" });
t6 = recordEvidence(t6, { local: "passed", probe: "passed" });
assert.equal(t6.evidence.probe, "passed");
assert.equal(t6.evidence.rules, "unverified"); // 不冒充
assert.ok(evidenceLabels(t6).includes("规则验证：未验证"));
assert.throws(() => recordEvidence(t6, { rules: "assumed" }));
t6 = recordEvidence(t6, { binding: "eligible" });
assert.equal(t6.evidence.binding, "eligible");
// 源码编辑后旧证据失效
t6 = editText(t6, "changed");
assert.equal(t6.evidence.probe, null);
assert.equal(t6.evidence.binding, "not-tested");

// 返回首稿
let t7 = createTask({ originalText: "orig" });
t7 = editText(t7, "changed");
t7 = returnToOriginal(t7);
assert.equal(t7.currentText, "orig");
assert.equal(t7.originalText, "orig");

// 旧 attempted 结果 / 乱代号拒绝
let t8 = createTask({ originalText: "o" });
t8 = beginAttempt(t8, { request: "r" });
assert.equal(settleAttempt(t8, 999, { candidate: "late" }).candidate, null);
t8 = settleAttempt(t8, t8.attempt, { candidate: "a" });
assert.equal(t8.candidate.text, "a");
assert.equal(settleAttempt(t8, t8.attempt, { candidate: "b" }).candidate.text, "a"); // 同一 attempt 不重复接受

console.log("PASS 技能任务状态：原稿/当前/候选/最佳分离、过期丢弃、取消、证据不被冒充");
