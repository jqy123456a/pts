'use strict';
const CASES = [];
let seq = 0;
function add(i, j, split, name, expected, extra = {}) { CASES.push({ i, j, split, name, expected, seed: 1000 + seq++, ...extra }); }
// ---------- 01 徙烽 ----------
add(0, 1, 'public', '甲交红桃并接受回复', { aHp: 3, aHand: 0, bHand: 2, bHasHeart: true, pHand: 1 });
add(0, 2, 'public', '甲拒绝回复，我方仍摸一', { aHp: 2, aHand: 0, bHand: 1, bHasHeart: true, pHand: 1 });
add(0, 3, 'public', '甲交黑桃，乙弃刚收到的牌', { aHand: 0, bHand: 0, pHand: 0, cardPos: 'd' });
add(0, 4, 'public', '乙弃另一张手牌', { aHand: 0, bHand: 2, pHand: 0, otherPos: 'd', scAtB: true, keepAtB: true });
add(0, 5, 'public', '甲空手不可选', { canAFirst: false, canBFirst: true, canAAfterB: true, available: true });
add(0, 6, 'public', '同一人不能兼任甲乙', { aAfterA: false, bAfterA: true, pAfterA: false });
add(0, 7, 'public', '确认前取消不占次数', {
	avail0: true,
	firstA: true,
	afterA: true,
	pHand: 0,
	aHand: 1,
	bHand: 1,
	aPos: 'h',
	availAfterCancel: true,
});
add(0, 8, 'public', '同一出牌阶段成功后不能再次发起', { availBefore: true, availAfter: false, pHand: 1, aHp: 3 });



// hidden (sealed until lock)
add(0, 1, 'hidden', 'H01 逆座次点选乙席再甲席，第一位仍是交牌者', { pHand: 1, aHand: 2, bHand: 0, aHasHeart: true, aHasOwn: true, bHp: 3 });
add(0, 2, 'hidden', 'H02 交黑牌后乙全部手牌被禁止弃置，只失去一点体力，不产生伤害', { bHp: 2, bHand: 2, pHand: 0, aHand: 0, bHasSc: true, bHasOc: true, damageEvents: 0 });
add(0, 3, 'hidden', 'H03 交牌前第二目标离场，牌和次数不变', { killed: true, aHand: 1, aHasCard: true, bDead: true, pHand: 0, available: true, aHp: 2 });
add(0, 4, 'hidden', 'H04 同回合进入第二个出牌阶段，可再次发动', { avail0: true, availAfterFirst: false, availAfterPhaseEnd: true, pHand: 2, aHp: 4, aHand: 0, bHand: 3 });
module.exports = { CASES };
