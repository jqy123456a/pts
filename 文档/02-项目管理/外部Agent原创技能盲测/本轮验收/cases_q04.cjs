'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) {
	CASES.push({ i, j, split, name, expected, seed: 4000 + seq++, ...extra });
}
// ---------- 04 沉璧 ----------
add(3, 1, 'public', '装备区红牌响应闪', {
	bool: true,
	skill: 'pts_lab_04_shan',
	cardName: 'shan',
	cardSuit: 'heart',
	cardNumber: 9,
	cards: ['bagua:heart9'],
	handCount: 0,
	eCount: 0,
	eqPos: 'd',
});
add(3, 2, 'public', '手牌黑装备响应杀', {
	bool: true,
	skill: 'pts_lab_04_sha',
	cardName: 'sha',
	cardSuit: 'spade',
	cardNumber: 6,
	cards: ['bagua:spade6'],
	handCount: 0,
	eCount: 0,
	eqPos: 'd',
});
add(3, 3, 'public', '红装备在手不能转闪', {
	bool: false,
	skill: null,
	cardName: null,
	cardSuit: null,
	cardNumber: null,
	cards: [],
	handCount: 1,
	eCount: 0,
	eqPos: 'h',
});
add(3, 4, 'public', '黑装备在装备区不能转杀', {
	bool: false,
	skill: null,
	cardName: null,
	cardSuit: null,
	cardNumber: null,
	cards: [],
	handCount: 0,
	eCount: 1,
	eqPos: 'e',
});
add(3, 5, 'public', '己方回合不可转', {
	bool: false,
	skill: null,
	cardName: null,
	cardSuit: null,
	cardNumber: null,
	cards: [],
	handCount: 0,
	eCount: 1,
	eqPos: 'e',
});
add(3, 6, 'public', '主动出杀入口不可用', {
	shaActive: false,
	shanActive: false,
	mainActive: false,
	handCount: 1,
	eCount: 1,
});
add(3, 7, 'public', '点数5成功后补一', {
	bool: true,
	skill: 'pts_lab_04_shan',
	cardName: 'shan',
	cardSuit: 'heart',
	cardNumber: 5,
	cards: ['bagua:heart5'],
	handCount: 1,
	gotDrawn: true,
	eCount: 0,
	eqPos: 'd',
	top: 'shan:spade1',
	topN: 4,
});
add(3, 8, 'public', '点数6不补', {
	bool: true,
	skill: 'pts_lab_04_shan',
	cardName: 'shan',
	cardSuit: 'heart',
	cardNumber: 6,
	cards: ['bagua:heart6'],
	handCount: 0,
	gotDrawn: false,
	eCount: 0,
	eqPos: 'd',
	top: 'tao:heart9',
	topN: 5,
});

// ---------- 04 沉璧 · hidden ----------
add(3, 1, 'hidden', 'H01 同一回合依次转杀和闪各一次，第二次同类被拒', {
	sha1: { bool: true, skill: 'pts_lab_04_sha', cardsValid: true },
	afterSha1: { h: 1, e: 2 },
	shan1: { bool: true, skill: 'pts_lab_04_shan', cardsValid: true },
	afterShan1: { h: 1, e: 1 },
	sha2: { bool: false, skill: null },
	shan2: { bool: false, skill: null },
	afterAll: { h: 1, e: 1 },
	afterTurn: { h: 1, e: 1 },
});
add(3, 2, 'hidden', 'H02 普通闪先打出后仍可转闪', {
	afterNormal: { h: 0, e: 1, shanPos: 'd', rePos: 'e' },
	conv: { bool: true, skill: 'pts_lab_04_shan', cardsValid: true },
	afterConv: { h: 0, e: 0, rePos: 'd' },
});
add(3, 3, 'hidden', 'H03 取消后重试，原装备仍在且只在成功时离开一次', {
	cancel: { bool: false },
	afterCancel: { h: 0, e: 1, eqPos: 'e' },
	retry: { bool: true, skill: 'pts_lab_04_shan', cardsValid: true },
	afterSuccess: { h: 0, e: 0, eqPos: 'd' },
});
add(3, 4, 'hidden', 'H04 额外回合开始次数刷新，核对打出记录中的花色点数及原实体', {
	snaps: [
		{
			ok: true,
			skill: 'pts_lab_04_shan',
			recSkill: 'pts_lab_04_shan',
			recCardName: 'shan',
			recSuitMatchesOrig: true,
			recNumMatchesOrig: true,
			recOrigIsOurEquip: true,
		},
		{
			ok: true,
			skill: 'pts_lab_04_shan',
			recSkill: 'pts_lab_04_shan',
			recCardName: 'shan',
			recSuitMatchesOrig: true,
			recNumMatchesOrig: true,
			recOrigIsOurEquip: true,
		},
	],
	afterTurn1: { h: 0, e: 1 },
	afterTurn2: { h: 0, e: 0 },
	origDistinct: true,
});

module.exports = { CASES };
