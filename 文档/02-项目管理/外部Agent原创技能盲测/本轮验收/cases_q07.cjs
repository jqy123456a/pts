'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) { CASES.push({ i, j, split, name, expected, seed: 1000 + seq++, ...extra }); }
// ---------- 07 霜简 ----------
add(6, 1, 'public', '两种花色不觉醒', {
	recorded: 2,
	maxHp: 4,
	hp: 3,
	hand: 0,
});
add(6, 2, 'public', '重复花色只记一次', {
	recorded: 2,
	maxHp: 4,
	hp: 3,
	hand: 0,
});
add(6, 3, 'public', '三种花色在下次准备阶段觉醒', {
	recordedBeforePrep: 3,
	recorded: 0,
	maxHp: 3,
	hp: 3,
	hand: 2,
});
add(6, 4, 'public', '非基本牌不记', {
	recordedAfterResponses: 0,
	recorded: 0,
	maxHp: 4,
	hp: 3,
	hand: 0,
});
add(6, 5, 'public', '自己回合打出不记', {
	recordedAfterResponses: 0,
	recorded: 0,
	maxHp: 4,
	hp: 3,
	hand: 0,
});
add(6, 6, 'public', '使用基本牌不记', {
	recordedAfterUses: 0,
	recorded: 0,
	maxHp: 4,
	hp: 3,
	hand: 0,
	aHp: 7,
});
add(6, 7, 'public', '觉醒后黑色基本牌补一', {
	handBefore: 3,
	handAfter: 3,
	maxHp: 3,
	hp: 3,
	drewTop: true,
	recorded: 0,
});
add(6, 8, 'public', '觉醒后红色基本牌不补', {
	handBefore: 3,
	handAfter: 2,
	maxHp: 3,
	hp: 3,
	drewTop: false,
	recorded: 0,
});
// ---------- 07 霜简 hidden ----------
add(6, 1, 'hidden', 'H01 第三种花色刚出现时不得立即觉醒', {
	maxHpAfterThird: 4,
	handAfterThird: 0,
	recordedAfterThird: 3,
	maxHp: 3,
	hp: 3,
	hand: 2,
	recorded: 0,
});
add(6, 2, 'hidden', 'H02 上限为1时保留记录，恢复到2后下个准备阶段可觉醒', {
	maxHpAfterLow: 1,
	hpAfterLow: 1,
	handAfterLow: 0,
	recordedAfterLow: 3,
	maxHp: 1,
	hp: 1,
	hand: 2,
	recorded: 0,
});
add(6, 3, 'hidden', 'H03 同一回合先红后黑再黑只补一，下一实际回合重新计次', {
	handAfterRed: 4,
	handAfterFirstBlack: 4,
	handAfterSecondBlack: 3,
	handAfterNextTurnBlack: 4,
	maxHp: 3,
	hp: 3,
});
add(6, 4, 'hidden', 'H04 准备阶段跳过不觉醒，已觉醒后再进准备阶段不重复减上限', {
	afterSkipMaxHp: 4,
	afterSkipRecorded: 3,
	afterSkipHand: 0,
	afterAwakenMaxHp: 3,
	afterAwakenHand: 2,
	afterAwakenRecorded: 0,
	maxHp: 3,
	hp: 3,
	hand: 2,
	recorded: 0,
});


module.exports = { CASES };
