'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) { CASES.push({ i, j, split, name, expected, seed: 1000 + seq++, ...extra }); }
// ---------- 10 藏晷 ----------
add(9, 1, 'public', '两次一点伤害可发动', {
	extraCount: 1,
	extraReason: 'pts_lab_10',
	handAtStart: 1,
	pHp: 1,
	pHand: 1,
	drewTop: true,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 2, 'public', '单次两点不能发动', {
	extraCount: 0,
	pHp: 2,
	pHand: 0,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 3, 'public', '自己回合两次不触发', {
	extraCount: 0,
	pHp: 2,
	pHand: 0,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 4, 'public', '一次失去体力加一次伤害不触发', {
	extraCount: 0,
	pHp: 2,
	pHand: 0,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 5, 'public', '拒绝后清空', {
	after1Hp: 2,
	after1Hand: 0,
	after1Extra: 0,
	after1Bools: 1,
	pHp: 1,
	pHand: 0,
	extraCount: 0,
	boolCalls: 1,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 6, 'public', '额外阶段开始摸一张', {
	extraCount: 1,
	extraReason: 'pts_lab_10',
	handAtStart: 1,
	pHp: 1,
	pHand: 1,
	drewTop: true,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 7, 'public', '额外阶段使用过牌不扣体力', {
	extraCount: 1,
	extraReason: 'pts_lab_10',
	handAtStart: 2,
	pHp: 2,
	pHand: 1,
	shaAtP: false,
	drewTop: true,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 8, 'public', '额外阶段未使用牌扣一点', {
	extraCount: 1,
	extraReason: 'pts_lab_10',
	handAtStart: 1,
	pHp: 1,
	pHand: 1,
	drewTop: true,
	otherExtraCount: 0,
	otherName: null,
});
// ---------- 10 藏晷 · hidden ----------
add(9, 1, 'hidden', 'H01 同一伤害来源两次独立事件仍合格', {
	extraCount: 1,
	extraReason: 'pts_lab_10',
	handAtStart: 1,
	pHp: 5,
	pHand: 1,
	drewTop: true,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 2, 'hidden', 'H02 连续两个不同他人回合各一次不得合并', {
	after1Hp: 7,
	after1Hand: 0,
	after1Extra: 0,
	pHp: 6,
	pHand: 0,
	extraCount: 0,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 3, 'hidden', 'H03 额外阶段内再次受伤两次，不产生递归或污染下个回合', {
	after1Hp: 3,
	after1Hand: 1,
	after1Extra: 1,
	after1HandAtStart: 1,
	pHp: 2,
	pHand: 1,
	extraCount: 1,
	drewTop: true,
	otherExtraCount: 0,
	otherName: null,
});
add(9, 4, 'hidden', 'H04 额外阶段只打出闪未使用牌，仍扣体力，验证原队列下一行动者不变', {
	extraCount: 1,
	extraReason: 'pts_lab_10',
	handAtStart: 2,
	after1Hp: 5,
	after1Hand: 1,
	after1Order: 'pExtra',
	after1BTurn: false,
	pHp: 5,
	pHand: 1,
	drewTop: true,
	hasShan: false,
	bTurnStarted: true,
	order: 'pExtra,bTurn',
	otherExtraCount: 0,
	otherName: null,
});

module.exports = { CASES };
