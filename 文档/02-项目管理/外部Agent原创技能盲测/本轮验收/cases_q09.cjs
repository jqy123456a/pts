'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) { CASES.push({ i, j, split, name, expected, seed: 1000 + seq++, ...extra }); }
// ---------- 09 连檄 ----------
add(8, 1, 'public', '赢并拿自己的牌', {
	pHand: 1,
	pHasMine: true,
	pHasTheirs: false,
	aHand: 0,
	minePos: 'h',
	theirsPos: 'd',
});
add(8, 2, 'public', '赢并拿对方的牌', {
	pHand: 1,
	pHasMine: false,
	pHasTheirs: true,
	aHand: 1,
	aHasBonus: true,
	minePos: 'd',
	theirsPos: 'h',
});
add(8, 3, 'public', '另一张红色赠摸', {
	pHand: 1,
	pHasMine: true,
	pHasTheirs: false,
	aHand: 1,
	aHasBonus: true,
	aHasTheirs: false,
	minePos: 'h',
	theirsPos: 'd',
});
add(8, 4, 'public', '另一张黑色不摸', {
	pHand: 1,
	pHasMine: false,
	pHasTheirs: true,
	aHand: 0,
	minePos: 'd',
	theirsPos: 'h',
});
add(8, 5, 'public', '赢但放弃', {
	pHand: 0,
	aHand: 0,
	minePos: 'd',
	theirsPos: 'd',
	choicePrompts: 1,
});
add(8, 6, 'public', '输时双方的牌与摸牌', {
	pHand: 1,
	pHasDrawn: true,
	aHand: 1,
	aHasMine: true,
	aHasTheirs: false,
	minePos: 'h',
	theirsPos: 'd',
});
add(8, 7, 'public', '平局各自收回', {
	pHand: 1,
	aHand: 1,
	pHasMine: true,
	aHasTheirs: true,
	pHasTheirs: false,
	aHasMine: false,
	minePos: 'h',
	theirsPos: 'h',
	pileTopUnchanged: true,
});
add(8, 8, 'public', '无可拼点对象不能发动', {
	available: false,
	canA: false,
	canB: false,
	canC: false,
});
// ---------- 09 连檄 · hidden ----------
add(8, 1, 'hidden', 'H01 引擎拼点修正逆转原始大小，按最终结果处理', {
	pHp: 3,
	pHand: 1,
	pHasMine: false,
	pHasTheirs: true,
	aHand: 1,
	aHasBonus: true,
	minePos: 'd',
	theirsPos: 'h',
});
add(8, 2, 'hidden', 'H02 结果揭示时其中一张已被第三人拿走，不追取', {
	pHp: 3,
	pHand: 1,
	pHasMine: true,
	pHasTheirs: false,
	aHand: 0,
	bHand: 1,
	bHasTheirs: true,
	offeredCount: 1,
	offeredHasMine: true,
	offeredHasTheirs: false,
	minePos: 'h',
	theirsPos: 'h',
});
add(8, 3, 'hidden', 'H03 平局其中一张已被移走，仅另一方收回', {
	pHp: 3,
	pHand: 0,
	aHand: 1,
	aHasTheirs: true,
	aHasMine: false,
	bHand: 1,
	bHasMine: true,
	minePos: 'h',
	theirsPos: 'h',
	choicePrompts: 0,
});
add(8, 4, 'hidden', 'H04 同回合的第二个出牌阶段可重新拼点', {
	pHp: 3,
	buttonCalls: 2,
	useSkillCount: 2,
	pHand: 1,
	pHasOwn: true,
	aHand: 0,
	d1Pos: 'd',
	d2Pos: 'd',
});

module.exports = { CASES };
