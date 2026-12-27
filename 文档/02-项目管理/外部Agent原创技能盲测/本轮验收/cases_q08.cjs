'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) { CASES.push({ i, j, split, name, expected, seed: 1000 + seq++, ...extra }); }
// ---------- 08 返照 ----------
add(7, 1, 'public', '自己黑桃判定', {
	pHp: 3,
	pHand: 1,
	pHasJudge: true,
	aHand: 0,
	judgePos: 'h',
	prompts: 1,
	judgeNumber: 7,
});
add(7, 2, 'public', '其他人黑桃判定', {
	pHp: 3,
	pHand: 1,
	pHasJudge: true,
	aHand: 1,
	aHasBonus: true,
	judgePos: 'h',
	prompts: 1,
	judgeNumber: 7,
});
add(7, 3, 'public', '梅花无赠摸', {
	pHp: 3,
	pHand: 1,
	pHasJudge: true,
	aHand: 0,
	judgePos: 'h',
	prompts: 1,
	judgeNumber: 4,
});
add(7, 4, 'public', '红色不触发', {
	pHp: 3,
	pHand: 1,
	pHasJudge: false,
	pHasRed: true,
	aHand: 0,
	judgePos: 'd',
	prompts: 0,
});
add(7, 5, 'public', '没有红色手牌', {
	pHp: 3,
	pHand: 1,
	pHasJudge: false,
	pHasBlack: true,
	aHand: 0,
	judgePos: 'd',
	prompts: 0,
});
add(7, 6, 'public', '拒绝后仍可尝试', {
	pHp: 3,
	pHand: 2,
	pHasS1: false,
	pHasS2: true,
	pHasR1: false,
	pHasR2: true,
	s1Pos: 'd',
	s2Pos: 'h',
	prompts: 2,
});
add(7, 7, 'public', '同回合第二次成功机会被禁止', {
	pHp: 3,
	pHand: 2,
	pHasS1: true,
	pHasS2: false,
	aHand: 1,
	prompts: 1,
	usedAfter: false,
});
add(7, 8, 'public', '取得后不再自动弃置', {
	pHp: 3,
	pHand: 1,
	pHasJudge: true,
	posAfterJudge: 'h',
	inHandAfterJudge: true,
	posAfterTurn: 'h',
	inHandAfterTurn: true,
});
// ---------- 08 返照 · hidden ----------
add(7, 1, 'hidden', 'H01 改判把初始红牌换成黑桃，只回收最终实体', {
	pHp: 3,
	pHand: 1,
	pHasRepl: true,
	pHasInit: false,
	initPos: 'd',
	replPos: 'h',
	aHand: 1,
	aHasBonus: true,
	aHasRepl: false,
	judgeNumber: 9,
	judgeSuit: 'spade',
	prompts: 1,
});
add(7, 2, 'hidden', 'H02 改判将黑牌换红，不得响应', {
	pHp: 3,
	pHand: 1,
	pHasCost: true,
	pHasRepl: false,
	pHasInit: false,
	initPos: 'd',
	replPos: 'd',
	aHand: 0,
	judgeNumber: 4,
	judgeSuit: 'heart',
	prompts: 0,
});
add(7, 3, 'hidden', 'H03 支付代价触发其他效果拿走判定牌，保留代价损失，之后可重新发动', {
	afterFirstHand: 1,
	afterFirstHasJc1: false,
	pHp: 3,
	pHand: 1,
	pHasJc2: true,
	pHasR1: false,
	pHasR2: false,
	aHand: 0,
	bHand: 1,
	bHasJc1: true,
	r1Pos: 'd',
	jc2Pos: 'h',
	prompts: 2,
	usedAfter: false,
});
add(7, 4, 'hidden', 'H04 同名同花色同点数两张实体，只有本次判定实体进入手牌', {
	pHp: 3,
	pHand: 1,
	pHasC1: true,
	pHasC2: false,
	c1Pos: 'h',
	c2Pos: 'd',
	aHand: 1,
	aHasBonus: true,
	judgeNumber: 7,
	prompts: 1,
});

module.exports = { CASES };
