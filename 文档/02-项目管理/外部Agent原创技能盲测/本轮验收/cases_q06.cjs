'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) { CASES.push({ i, j, split, name, expected, seed: 1000 + seq++, ...extra }); }
// ---------- 06 烽赦 ----------
add(5, 1, 'public', '只选一人并摸牌', {
	pHp: 3,
	pHand: 1,
	aHp: 3,
	aHand: 1,
	bHp: 3,
	bHand: 0,
});
add(5, 2, 'public', '两目标各自选择', {
	aHp: 4,
	aHand: 0,
	bHp: 3,
	bHand: 1,
	pHp: 3,
	pHand: 1,
	aCtrlCalls: 1,
	bCtrlCalls: 1,
});
add(5, 3, 'public', '满体力目标只许摸', {
	aHp: 4,
	aHand: 1,
	pHp: 3,
	pHand: 1,
	aCtrlCalls: 0,
});
add(5, 4, 'public', '弃三张且有人回复', {
	pHp: 4,
	pHand: 0,
	aHp: 4,
	aHand: 0,
	discarded: 3,
});
add(5, 5, 'public', '弃两张即使有人回复也只摸', {
	pHp: 3,
	pHand: 1,
	aHp: 4,
	aHand: 0,
	discarded: 2,
});
add(5, 6, 'public', '自己满体力无入口', {
	avail: false,
	pHp: 4,
	pMaxHp: 4,
	pHand: 1,
});
add(5, 7, 'public', '确认前取消', {
	availBefore: true,
	availAfter: true,
	pHp: 3,
	pHand: 2,
	pStillHasCards: true,
	aHp: 3,
	useSkillCalls: 0,
	aCtrlCalls: 0,
	usedFlag: false,
});
add(5, 8, 'public', '发动后下回合仍不可用', {
	afterUsePHp: 3,
	afterUsePHand: 1,
	availAfterUse: false,
	availNextTurn: false,
	pHp: 3,
	pHand: 2,
	pStillHasNc: true,
});
// ---------- 06 烽赦 hidden ----------
add(5, 1, 'hidden', 'H01 四张中两张不可弃，X为2且两张受保护牌仍在', {
	pHp: 3,
	pHand: 3,
	aHp: 4,
	discarded: 2,
	k1Kept: true,
	k2Kept: true,
	k1Pos: 'h',
	k2Pos: 'h',
});
add(5, 2, 'hidden', 'H02 目标一结算时目标二离场，不补选且最终结算仍执行', {
	pHp: 4,
	pHand: 0,
	aHp: 4,
	bDead: true,
	aCtrlCalls: 1,
	bCtrlCalls: 0,
	cCtrlCalls: 0,
	discarded: 3,
});
add(5, 3, 'hidden', 'H03 额外出牌阶段不能重置限定技', {
	usedAfterFirst: true,
	availBeforeExtra: false,
	availAfterExtra: false,
	handBeforeExtra: 2,
	pHand: 2,
	pHp: 3,
	useSkillCalls: 0,
});
add(5, 4, 'hidden', 'H04 弃三张且两人均选摸牌，自己只摸一张，无回复', {
	pHp: 3,
	pHand: 1,
	aHp: 3,
	aHand: 1,
	bHp: 3,
	bHand: 1,
	aCtrlCalls: 1,
	bCtrlCalls: 1,
	discarded: 3,
});


module.exports = { CASES };
