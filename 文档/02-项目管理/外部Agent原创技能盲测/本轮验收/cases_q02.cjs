'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) {
	CASES.push({ i, j, split, name, expected, seed: 2000 + seq++, ...extra });
}
// ---------- 02 砚潮 ----------
add(1, 1, 'public', '选择合法异花色牌对', {
	handCount: 2,
	gotH8: true,
	gotC9: true,
	gotS5: false,
	gotD11: false,
	top: ['sha:spade5', 'sha:diamond11'],
	topN: 6,
});
add(1, 2, 'public', '同花色牌对不可选', {
	handCount: 2,
	gotS5: true,
	gotH8: true,
	gotS7: false,
	gotC9: false,
	top: ['sha:spade7', 'tao:club9'],
});
add(1, 3, 'public', '四张同花色取最小', {
	handCount: 1,
	gotS3: true,
	gotS5: false,
	gotS7: false,
	gotS9: false,
	top: ['sha:spade9', 'sha:spade7', 'sha:spade5'],
});
add(1, 4, 'public', '最小点数重复由本人选', {
	handCount: 1,
	gotS3a: false,
	gotS3b: true,
	gotS7: false,
	gotS9: false,
	top: ['sha:spade9', 'sha:spade7', 'sha:spade3'],
});
add(1, 5, 'public', '和为13且接受赠摸', {
	handCount: 2,
	gotH5: true,
	gotS8: true,
	bHand: 1,
	bHasC2: true,
	top: ['shan:diamond4'],
	topN: 5,
});
add(1, 6, 'public', '和不为13无赠摸', {
	handCount: 2,
	gotH5: true,
	gotS7: true,
	bHand: 0,
	targetCalls: 0,
	top: ['sha:club2', 'shan:diamond4'],
});
add(1, 7, 'public', '拒绝替换正常摸牌', {
	handCount: 2,
	gotC1: true,
	gotC2: true,
	gotC3: false,
	buttonCalls: 0,
	top: ['shan:club3'],
	topN: 6,
});
add(1, 8, 'public', '验证余牌顺序及下一张实际摸牌', {
	handCount: 4,
	gotH9: true,
	gotC5: true,
	topBeforeDraw: ['sha:diamond7', 'sha:spade2'],
	hasD7: true,
	top: ['sha:spade2'],
	hasS2: true,
	topN: 4,
});

// ---------- 02 砚潮 · hidden ----------
add(1, 1, 'hidden', 'H01 同色不同花色也合法，例如红桃6和方块7', {
	handCount: 2,
	gotH6: true,
	gotD7: true,
	gotS2: false,
	gotC4: false,
	top: ['sha:spade2', 'tao:club4'],
	topN: 6,
	targetCalls: 1,
	bHand: 0,
});
add(1, 2, 'hidden', 'H02 弃牌堆为空且只剩一张，获得一张，无赠摸', {
	completed: true,
	handCount: 1,
	gotOnly: true,
	topN: 0,
	discardN: 0,
	targetCalls: 0,
});
add(1, 3, 'hidden', 'H03 同名同点不同实体，指定的实体进入手牌，另一张回顶', {
	handCount: 1,
	handIsB: true,
	handIsA: false,
	topIsA: true,
	topIsB: false,
	topN: 7,
	topLabels: ['sha:spade3', 'sha:spade9', 'sha:spade7'],
});
add(1, 4, 'hidden', 'H04 和为13且拒绝赠摸，下一次判定用排序后的第一张', {
	handCount: 2,
	bHand: 0,
	targetCalls: 1,
	top: ['sha:club2', 'shan:spade4'],
	judgeCardIsC2: true,
	judgeSuit: 'club',
	judgeNumber: 2,
	judgeName: 'sha',
	topAfter: ['shan:spade4'],
	topAfterN: 5,
	c2Pos: 'd',
});

module.exports = { CASES };
