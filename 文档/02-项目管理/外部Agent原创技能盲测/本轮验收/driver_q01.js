// =====================================================================================
// Question 01  徙烽
// =====================================================================================
async function q01Public(j) {
	resetBase();
	if (j === 1) {
		// P01 甲交红桃并接受回复
		const hc = mk("tao", "heart", 3);
		const bc = mk("sha", "spade", 7);
		await a.gain([hc], "gain2");
		await b.gain([bc], "gain2");
		a.hp = 2;
		a.update();
		p.addSkill(ID);
		await p.useSkill(ID, [], [a, b]);
		__out.actual = {
			aHp: a.hp,
			aHand: h(a),
			bHand: h(b),
			bHasHeart: b.getCards("h").includes(hc),
			pHand: h(p),
		};
		return;
	}
	if (j === 2) {
		// P02 甲拒绝回复，我方仍摸一
		const hc = mk("tao", "heart", 3);
		await a.gain([hc], "gain2");
		a.hp = 2;
		a.update();
		p.addSkill(ID);
		const restore = patchBool(a, false);
		try {
			await p.useSkill(ID, [], [a, b]);
		} finally {
			restore();
		}
		__out.actual = { aHp: a.hp, aHand: h(a), bHand: h(b), bHasHeart: b.getCards("h").includes(hc), pHand: h(p) };
		return;
	}
	if (j === 3) {
		// P03 甲交黑桃，乙弃刚收到的牌
		const sc = mk("sha", "spade", 7);
		await a.gain([sc], "gain2");
		p.addSkill(ID);
		await p.useSkill(ID, [], [a, b]);
		__out.actual = { aHand: h(a), bHand: h(b), pHand: h(p), cardPos: get.position(sc) };
		return;
	}
	if (j === 4) {
		// P04 乙弃另一张手牌
		const sc = mk("sha", "spade", 7);
		const other = mk("guohe", "club", 4);
		const keep = mk("shan", "diamond", 9);
		await a.gain([sc], "gain2");
		await b.gain([other, keep], "gain2");
		p.addSkill(ID);
		const restore = patchChoose(b, "chooseCard", card => (card === other ? 100 : -1));
		try {
			await p.useSkill(ID, [], [a, b]);
		} finally {
			restore();
		}
		__out.actual = {
			aHand: h(a),
			bHand: h(b),
			pHand: h(p),
			otherPos: get.position(other),
			scAtB: b.getCards("h").includes(sc),
			keepAtB: b.getCards("h").includes(keep),
		};
		return;
	}
	if (j === 5) {
		// P05 甲空手不可选
		const bc = mk("sha", "spade", 7);
		await b.gain([bc], "gain2");
		p.addSkill(ID);
		__out.actual = {
			canAFirst: canFirstTarget(p, a),
			canBFirst: canFirstTarget(p, b),
			canAAfterB: canNextTarget(p, [b], a),
			available: skillAvailable(p),
		};
		return;
	}
	if (j === 6) {
		// P06 同一人不能兼任甲乙
		const ac = mk("sha", "spade", 7);
		const bc = mk("sha", "heart", 8);
		await a.gain([ac], "gain2");
		await b.gain([bc], "gain2");
		p.addSkill(ID);
		__out.actual = {
			aAfterA: canNextTarget(p, [a], a),
			bAfterA: canNextTarget(p, [a], b),
			pAfterA: canNextTarget(p, [a], p),
		};
		return;
	}
	if (j === 7) {
		// P07 确认前取消不占次数
		const hc = mk("tao", "heart", 3);
		await a.gain([hc], "gain2");
		await b.gain([mk("sha", "spade", 7)], "gain2");
		p.addSkill(ID);
		const avail0 = skillAvailable(p);
		// simulate only looking at the target filters (as the selection dialog does), then cancel
		const firstA = canFirstTarget(p, a);
		const afterA = canNextTarget(p, [a], b);
		const before = { pHand: h(p), aHand: h(a), bHand: h(b), aPos: get.position(hc) };
		const stateAfterCancel = { pHand: h(p), aHand: h(a), bHand: h(b), aPos: get.position(hc) };
		const availAfterCancel = skillAvailable(p);
		__out.actual = { avail0, firstA, afterA, ...before, ...stateAfterCancel, availAfterCancel };
		return;
	}
	if (j === 8) {
		// P08 同一出牌阶段成功后不能再次发起
		const hc = mk("tao", "heart", 3);
		await a.gain([hc], "gain2");
		await b.gain([mk("sha", "spade", 7)], "gain2");
		a.hp = 2;
		a.update();
		p.addSkill(ID);
		const availBefore = skillAvailable(p);
		await p.useSkill(ID, [], [a, b]);
		const availAfter = skillAvailable(p);
		__out.actual = { availBefore, availAfter, pHand: h(p), aHp: a.hp };
		return;
	}
	throw Error("no case");
}


// ===================== hidden (sealed until lock) =====================
async function q01Hidden(j) {
	resetBase();
	if (j === 1) {
		// H01 逆座次点选乙席再甲席，第一位仍是交牌者
		const hc = mk("tao", "heart", 3);
		const ac = mk("shan", "diamond", 4);
		await a.gain([ac], "gain2");
		await b.gain([hc], "gain2");
		b.hp = 2;
		b.update();
		p.addSkill(ID);
		await p.useSkill(ID, [], [b, a]);
		__out.actual = {
			pHand: h(p),
			aHand: h(a),
			bHand: h(b),
			aHasHeart: a.getCards("h").includes(hc),
			aHasOwn: a.getCards("h").includes(ac),
			bHp: b.hp,
		};
		return;
	}
	if (j === 2) {
		// H02 交黑牌后乙全部手牌被禁止弃置，只失去一点体力，不产生伤害
		const sc = mk("sha", "spade", 7);
		const oc = mk("shan", "heart", 4);
		await a.gain([sc], "gain2");
		await b.gain([oc], "gain2");
		lib.skill.__nodiscard_b = {
			charlotte: true,
			mod: {
				cardDiscardable(card, player2) {
					return player2 === b ? false : undefined;
				},
			},
		};
		game.finishSkill("__nodiscard_b");
		b.addSkill("__nodiscard_b");
		p.addSkill(ID);
		await p.useSkill(ID, [], [a, b]);
		__out.actual = {
			bHp: b.hp,
			bHand: h(b),
			pHand: h(p),
			aHand: h(a),
			bHasSc: b.getCards("h").includes(sc),
			bHasOc: b.getCards("h").includes(oc),
			damageEvents: b.getHistory("damage").length,
		};
		return;
	}
	if (j === 3) {
		// H03 交牌前第二目标离场，牌和次数不变
		const hc = mk("tao", "heart", 3);
		await a.gain([hc], "gain2");
		a.hp = 2;
		a.update();
		p.addSkill(ID);
		let killed = false;
		addProbe(a, { player: "chooseCardBegin" }, async (event, trigger, player) => {
			if (killed) return;
			killed = true;
			await b.die();
		});
		await p.useSkill(ID, [], [a, b]);
		__out.actual = {
			killed,
			aHand: h(a),
			aHasCard: a.getCards("h").includes(hc),
			bDead: b.isDead(),
			pHand: h(p),
			available: skillAvailable(p),
			aHp: a.hp,
		};
		return;
	}
	if (j === 4) {
		// H04 同回合进入第二个出牌阶段，可再次发动
		const hc = mk("tao", "heart", 3);
		const bc = mk("sha", "spade", 7);
		await a.gain([hc], "gain2");
		await b.gain([bc], "gain2");
		a.hp = 2;
		a.update();
		p.addSkill(ID);
		const avail0 = skillAvailable(p);
		await p.useSkill(ID, [], [a, b]);
		const availAfterFirst = skillAvailable(p);
		const hc2 = mk("tao", "heart", 5);
		await a.gain([hc2], "gain2");
		await fireTrigger(p, "phaseUseEnd");
		const availAfterPhaseEnd = skillAvailable(p);
		await p.useSkill(ID, [], [a, b]);
		__out.actual = {
			avail0,
			availAfterFirst,
			availAfterPhaseEnd,
			pHand: h(p),
			aHp: a.hp,
			aHand: h(a),
			bHand: h(b),
		};
		return;
	}
	throw Error("no hidden case");
}
async function q01(j, split) {
	if (split === "hidden") return q01Hidden(j);
	return q01Public(j);
}
