'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) { CASES.push({ i, j, split, name, expected, seed: 1000 + seq++, ...extra }); }
// ---------- 05 悬契 ----------
add(4, 1, 'public', '放契后手牌减少且标记正确', {
	handBefore: 1,
	pHand: 0,
	expCount: 1,
	expIsHc: true,
	targetIsA: true,
	markNum: 1,
	cardPos: 'x',
});
add(4, 2, 'public', '同花色交换', {
	pHand: 1,
	aHand: 1,
	pHasH2: true,
	aHasHc: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
});
add(4, 3, 'public', '同颜色异花色不能交换', {
	pHand: 2,
	aHand: 1,
	pHasContract: true,
	aHasD2: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
	chooseCalls: 0,
});
add(4, 4, 'public', '有牌但拒绝', {
	pHand: 2,
	aHand: 1,
	pHasContract: true,
	aHasH2: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
	chooseCalls: 1,
});
add(4, 5, 'public', '无牌拒绝', {
	pHand: 2,
	aHand: 0,
	pHasContract: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
	chooseCalls: 0,
});
add(4, 6, 'public', '不能重复放契', {
	chooseTargetCalls: 0,
	pHand: 1,
	pStillHasHc2: true,
	expCount: 1,
	expIsHc1: true,
	targetStillA: true,
	markNum: 1,
});
add(4, 7, 'public', '非指定角色出牌阶段不触发', {
	bChooseCalls: 0,
	pHand: 0,
	bHand: 1,
	bHasH2: true,
	expCount: 1,
	expIsHc: true,
	targetStillA: true,
	markNum: 1,
});
add(4, 8, 'public', '确认前取消无契', {
	prompted: 1,
	pHand: 1,
	pStillHasHc: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
});
// ---------- 05 悬契 hidden ----------
add(4, 1, 'hidden', 'H01 指定角色跳过出牌阶段，契保留到下一次实际进入', {
	skipExp: 1,
	skipMark: 1,
	skipAHand: 1,
	skipPHand: 0,
	skipTargetIsA: true,
	pHand: 1,
	aHand: 1,
	pHasH2: true,
	aHasHc: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
});
add(4, 2, 'hidden', 'H02 指定角色先离场，只收回不摸', {
	aDead: true,
	pHand: 1,
	pHasContract: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
	pileBefore: 30,
	pileAfter: 30,
});
add(4, 3, 'hidden', 'H03 拥有者失去技能再获得，旧契已弃置且不重触发', {
	posAfterRemove: 'd',
	expAfterRemove: 0,
	markAfterRemove: 0,
	markAfterReadd: 0,
	chooseCalls: 0,
	pHand: 0,
	aHand: 1,
	aHasH2: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
});
add(4, 4, 'hidden', 'H04 同回合两个出牌阶段，只交换一次', {
	chooseCalls: 1,
	pHand: 1,
	aHand: 1,
	pHasH2: true,
	aHasHc: true,
	expCount: 0,
	markNum: 0,
	storageCleared: true,
});


module.exports = { CASES };
