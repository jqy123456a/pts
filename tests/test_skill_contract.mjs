import assert from "node:assert/strict";
import { analyzeRequirement } from "../游戏/resources/app/src/pts/workshop/skill_contract.js";
import { CATEGORY_EXAMPLES, examplesFor, validateExample, assertCategoryCoverage } from "../游戏/resources/app/src/pts/workshop/skill_examples.js";
import { deepDiff, judgeCase, sanitize, feedbackText } from "../游戏/resources/app/src/pts/workshop/skill_feedback.js";

// 足够明确的固定摸牌需求：直接给条款，不额外提问
let c = analyzeRequirement("摸牌阶段，若摸牌数未固定，你额外摸两张牌。");
assert.equal(c.category, "draw-bonus");
assert.equal(c.fields.when, "phaseDrawBegin2");
assert.equal(c.questions.length, 0);
assert.equal(c.supported, true);
assert.ok(c.clauses.some(x => x.kind === "trigger"));
assert.ok(c.fields.forbidden.includes("fixed-draw-must-stay"));

// 没有说固定时的歧义：只问最少必要的问题
c = analyzeRequirement("摸牌阶段，你额外摸两张牌。");
assert.equal(c.category, "draw-bonus");
assert.ok(c.questions.some(q => q.id === "q-fixed"));
assert.equal(c.supported, false);

// “每次”与“每回合”的口径未被说明 → 必须提问，不能擅自定预期
c = analyzeRequirement("受到伤害后，摸一张牌。");
assert.equal(c.category, "damage-draw-recover");
assert.ok(c.questions.some(q => q.id === "q-limit"));
assert.equal(c.supported, false);
c = analyzeRequirement("每回合限一次，受到伤害后摸一张牌。");
assert.equal(c.fields.limit, "once-per-turn");
assert.equal(c.questions.length, 0);
assert.equal(c.supported, true);

c = analyzeRequirement("出牌阶段限一次，你可以弃置一张手牌，然后选择一名敌人。");
assert.equal(c.category, "discard-enemy");
assert.equal(c.fields.limit, "once-per-phase");
assert.equal(c.questions.length, 0);
assert.equal(c.supported, true);
c = analyzeRequirement("出牌阶段，你可以弃置一张牌并选择一名敌人。");
assert.ok(c.questions.some(q => q.id === "q-use-limit"));

c = analyzeRequirement("每次使用牌后随机摸奖");
assert.equal(c.category, null);
assert.ok(c.gaps.length > 0);
assert.equal(c.supported, false);
assert.ok(analyzeRequirement("").questions.length > 0);

// 三类各 6 条，正例/反例/边界/取消/连续/重置齐全，字段只允许纯数据
for (const cat of Object.keys(CATEGORY_EXAMPLES)) assert.equal(assertCategoryCoverage(cat), 6);
assert.equal(Object.keys(CATEGORY_EXAMPLES).length, 3);
assert.deepEqual(examplesFor("draw-bonus")[0], CATEGORY_EXAMPLES["draw-bonus"][0]);
assert.throws(() => validateExample({ ...CATEGORY_EXAMPLES["draw-bonus"][0], setup: () => 1 }));
assert.throws(() => validateExample({ ...CATEGORY_EXAMPLES["draw-bonus"][0], expected: { path: "x" } }));
assert.throws(() => validateExample({ ...CATEGORY_EXAMPLES["draw-bonus"][0], tag: "nope" }));

// A12：相同数量但拿错实体必须能指出路径
const diff = deepDiff({ hand: ["shan1"], count: 1 }, { hand: ["shan2"], count: 1 });
assert.ok(diff.some(d => d.path === "hand[0]"));
assert.equal(diff.length, 1);
// A13：事件未发生 → 未到达（即使负向断言表面相等）
let j = judgeCase({ id: "x-01", expected: { drawn: 0 }, actual: { drawn: 0 }, observation: { reached: false }, requiredEvents: ["damageEnd"] });
assert.equal(j.passed, false);
assert.equal(j.category, "not-reached");
j = judgeCase({ id: "x-02", expected: { drawn: 0 }, actual: { drawn: 0 }, observation: { reached: true, events: [] }, requiredEvents: ["damageEnd"] });
assert.equal(j.passed, false);
j = judgeCase({ id: "x-03", expected: { drawn: 1 }, actual: { drawn: 1 }, observation: { reached: true, events: ["damageEnd"] }, requiredEvents: ["damageEnd"] });
assert.equal(j.passed, true);
j = judgeCase({ id: "x-04", expected: { drawn: 1 }, actual: { drawn: 2 }, observation: { reached: true, events: ["damageEnd"] }, requiredEvents: ["damageEnd"] });
assert.equal(j.passed, false);
assert.equal(j.category, "reached");

// A17：密钥、绝对路径、堆栈、隐藏题字样在公开反馈里被清除
const dirty = sanitize("key sk-abcdefghijklmnopqrstuvwx path C:\\Users\\me\\secret\\a.js at foo (x.js:1) 隐藏场景 H01");
assert.ok(!dirty.includes("sk-"));
assert.ok(!dirty.includes("C:\\Users"));
assert.ok(!dirty.includes("隐藏场景"));
assert.ok(!/at foo/.test(dirty));
const fb = feedbackText([{ id: "x-01", passed: false, category: "reached", diffs: [{ path: "hp", expected: 2, actual: 3 }] }]);
assert.match(fb, /公开失败 1 条/);
assert.match(fb, /hp: 预期 2，实际 3/);
assert.equal(feedbackText([{ id: "a", passed: true, diffs: [] }]), "全部公开场景通过");
console.log("PASS 需求条款卡、三类18样例与纯数据校验、公开差异反馈与未到达判定");
