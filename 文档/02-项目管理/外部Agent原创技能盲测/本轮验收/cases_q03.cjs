'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) {
	CASES.push({ i, j, split, name, expected, seed: 3000 + seq++, ...extra });
}
// ---------- 03 锁渡 ----------
add(2, 1, 'public', '两点伤害改一点', { aHp: 2, pHp: 2, pHand: 0, cardPos: 'd' });
add(2, 2, 'public', '三点改两点', { aHp: 1, pHp: 2, pHand: 0, cardPos: 'd' });
add(2, 3, 'public', '梅花代价额外摸一', {
	aHp: 2,
	pHp: 2,
	pHand: 1,
	gotDrawn: true,
	top: 'shan:spade1',
	cardPos: 'd',
});
add(2, 4, 'public', '黑桃不摸', {
	aHp: 2,
	pHp: 2,
	pHand: 0,
	gotDrawn: false,
	top: 'tao:heart9',
	cardPos: 'd',
});
add(2, 5, 'public', '一点伤害不提示', {
	aHp: 2,
	pHp: 3,
	pHand: 1,
	cardInHand: true,
	chooseCardCalls: 0,
});
add(2, 6, 'public', '伤害来源是自己不触发', {
	aHp: 1,
	pHp: 3,
	pHand: 1,
	cardInHand: true,
	chooseCardCalls: 0,
});
add(2, 7, 'public', '无来源不触发', {
	aHp: 1,
	pHp: 3,
	pHand: 1,
	cardInHand: true,
	chooseCardCalls: 0,
});
add(2, 8, 'public', '先拒绝再接受', {
	mid: { aHp: 2, pHp: 3, pHand: 1 },
	aHp: 1,
	pHp: 2,
	pHand: 0,
	cardPos: 'd',
});

// ---------- 03 锁渡 · hidden ----------
add(2, 1, 'hidden', 'H01 一名其他角色对自己造成两点伤害，允许发动', {
	aHp: 2,
	pHp: 2,
	pHand: 0,
	cardPos: 'd',
	chooseCardCalls: 1,
});
add(2, 2, 'hidden', 'H02 同回合不同角色先后受伤，仅第一次成功', {
	aHp: 2,
	bHp: 1,
	pHp: 2,
	pHand: 1,
	chooseCardCalls: 1,
	clubStillInHand: true,
	spPos: 'd',
});
add(2, 3, 'hidden', 'H03 己方一点体力支付代价进入濒死，救回仍在场则按梅花摸一', {
	aHp: 2,
	pHp: 1,
	pHand: 1,
	dyingSeen: 1,
	gotDrawn: true,
	clubPos: 'd',
	pAlive: true,
	top: 'shan:spade1',
});
add(2, 4, 'hidden', 'H04 进入相同角色的额外回合重新计次，自己失去体力不触发受伤技', {
	afterLoseHp: { pHp: 3, aHp: 4, calls: 0, damageHistory: 0 },
	snaps: [
		{ turn: 1, aHp: 3, pHp: 2, pHand: 1, calls: 1 },
		{ turn: 2, aHp: 2, pHp: 1, pHand: 0, calls: 2 },
	],
	afterTurn1: { aHp: 3, pHp: 2, pHand: 1, calls: 1 },
	afterTurn2: { aHp: 2, pHp: 1, pHand: 0, calls: 2 },
});

module.exports = { CASES };
