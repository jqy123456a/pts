// =====================================================================================
// Question 06  烽赦
// =====================================================================================
async function q06(j, split) {
	if (split === "hidden") return q06Hidden(j);
	resetBase();
	p.addSkill(ID);

	if (j === 1) {
		// P01 只选一人并摸牌
		const c1 = mk("shan", "spade", 7);
		await p.gain([c1], "gain2");
		const restore = patchControl(a, () => "draw");
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			aHp: a.hp,
			aHand: h(a),
			bHp: b.hp,
			bHand: h(b),
		};
		return;
	}
	if (j === 2) {
		// P02 两目标各自选择
		const c1 = mk("shan", "spade", 7);
		await p.gain([c1], "gain2");
		const aCalls = [];
		const bCalls = [];
		const restoreACA = countCalls(a, "chooseControl", aCalls);
		const restoreBCA = countCalls(b, "chooseControl", bCalls);
		const restoreA = patchControl(a, () => "recover");
		const restoreB = patchControl(b, () => "draw");
		try {
			await p.useSkill(ID, [], [a, b]);
		} finally {
			restoreA();
			restoreB();
			restoreACA();
			restoreBCA();
		}
		__out.actual = {
			aHp: a.hp,
			aHand: h(a),
			bHp: b.hp,
			bHand: h(b),
			pHp: p.hp,
			pHand: h(p),
			aCtrlCalls: aCalls.length,
			bCtrlCalls: bCalls.length,
		};
		return;
	}
	if (j === 3) {
		// P03 满体力目标只许摸
		const c1 = mk("shan", "spade", 7);
		await p.gain([c1], "gain2");
		a.hp = a.maxHp;
		a.update();
		const aCalls = [];
		const restoreCount = countCalls(a, "chooseControl", aCalls);
		// Even if the target would prefer recover, a full-HP target has no such choice.
		const restore = patchControl(a, () => "recover");
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
			restoreCount();
		}
		__out.actual = {
			aHp: a.hp,
			aHand: h(a),
			pHp: p.hp,
			pHand: h(p),
			aCtrlCalls: aCalls.length,
		};
		return;
	}
	if (j === 4) {
		// P04 弃三张且有人回复
		const cs = [mk("shan", "spade", 7), mk("shan", "heart", 8), mk("shan", "club", 9)];
		await p.gain(cs, "gain2");
		const restore = patchControl(a, () => "recover");
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			aHp: a.hp,
			aHand: h(a),
			discarded: cs.filter(c => get.position(c) === "d").length,
		};
		return;
	}
	if (j === 5) {
		// P05 弃两张即使有人回复也只摸
		const cs = [mk("shan", "spade", 7), mk("shan", "heart", 8)];
		await p.gain(cs, "gain2");
		const restore = patchControl(a, () => "recover");
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			aHp: a.hp,
			aHand: h(a),
			discarded: cs.filter(c => get.position(c) === "d").length,
		};
		return;
	}
	if (j === 6) {
		// P06 自己满体力无入口
		const c1 = mk("shan", "spade", 7);
		await p.gain([c1], "gain2");
		p.hp = p.maxHp;
		p.update();
		__out.actual = {
			avail: skillAvailable(p),
			pHp: p.hp,
			pMaxHp: p.maxHp,
			pHand: h(p),
		};
		return;
	}
	if (j === 7) {
		// P07 确认前取消
		const cs = [mk("shan", "spade", 7), mk("shan", "heart", 8)];
		await p.gain(cs, "gain2");
		const availBefore = skillAvailable(p);
		const skillCalls = [];
		const ctrlCalls = [];
		const restoreSkillCount = countCalls(p, "useSkill", skillCalls);
		const restoreCtrlCount = countCalls(a, "chooseControl", ctrlCalls);
		const origChooseToUse = p.chooseToUse;
		// Drive the real phaseUse -> chooseToUse dialog: the AI picks 烽赦 as the skill,
		// then refuses every target (the "cancel before confirm" path).
		p.chooseToUse = function (...args) {
			const ev = origChooseToUse.apply(this, args);
			ev.ai1 = item => (item === ID ? 100 : -1);
			ev.ai2 = () => -1;
			return ev;
		};
		try {
			await p.phaseUse();
		} finally {
			p.chooseToUse = origChooseToUse;
			restoreSkillCount();
			restoreCtrlCount();
		}
		__out.actual = {
			availBefore,
			availAfter: skillAvailable(p),
			pHp: p.hp,
			pHand: h(p),
			pStillHasCards: cs.every(c => p.getCards("h").includes(c)),
			aHp: a.hp,
			useSkillCalls: skillCalls.length,
			aCtrlCalls: ctrlCalls.length,
			usedFlag: !!p.storage.pts_lab_06_used,
		};
		return;
	}
	if (j === 8) {
		// P08 发动后下回合仍不可用
		const cs = [mk("shan", "spade", 7), mk("shan", "heart", 8)];
		await p.gain(cs, "gain2");
		a.hp = a.maxHp;
		a.update();
		await p.useSkill(ID, [], [a]);
		const afterUse = { pHp: p.hp, pHand: h(p) };
		const nc = mk("tao", "club", 2);
		await p.gain([nc], "gain2");
		const availAfterUse = skillAvailable(p);
		await runTurn(p, ["phaseZhunbei"]);
		const availNextTurn = skillAvailable(p);
		__out.actual = {
			afterUsePHp: afterUse.pHp,
			afterUsePHand: afterUse.pHand,
			availAfterUse,
			availNextTurn,
			pHp: p.hp,
			pHand: h(p),
			pStillHasNc: p.getCards("h").includes(nc),
		};
		return;
	}
	throw Error("no case");
}

// ===================== hidden =====================
async function q06Hidden(j) {
	resetBase();
	p.addSkill(ID);

	if (j === 1) {
		// H01 四张中两张不可弃，X为2且两张受保护牌仍在
		const k1 = mk("shan", "spade", 3);
		const k2 = mk("shan", "heart", 4);
		const d1 = mk("shan", "club", 5);
		const d2 = mk("shan", "diamond", 6);
		await p.gain([k1, k2, d1, d2], "gain2");
		lib.skill.drv_protect_k = {
			charlotte: true,
			mod: {
				cardDiscardable(card, player) {
					if (player === p && (card === k1 || card === k2)) return false;
					return undefined;
				},
			},
		};
		game.finishSkill("drv_protect_k");
		p.addSkill("drv_protect_k");
		const restore = patchControl(a, () => "recover");
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			aHp: a.hp,
			discarded: [d1, d2].filter(c => get.position(c) === "d").length,
			k1Kept: p.getCards("h").includes(k1),
			k2Kept: p.getCards("h").includes(k2),
			k1Pos: get.position(k1),
			k2Pos: get.position(k2),
		};
		return;
	}
	if (j === 2) {
		// H02 目标一结算时目标二离场，不补选且最终结算仍执行
		const cs = [mk("shan", "spade", 7), mk("shan", "heart", 8), mk("shan", "club", 9)];
		await p.gain(cs, "gain2");
		addProbe(
			a,
			{ player: "chooseControlBegin" },
			async (event, trigger) => {
				if (b.isIn()) await b.die();
			},
			event => event.player === a && b.isIn()
		);
		const aCalls = [];
		const bCalls = [];
		const cCalls = [];
		const restoreACA = countCalls(a, "chooseControl", aCalls);
		const restoreBCA = countCalls(b, "chooseControl", bCalls);
		const restoreCCA = countCalls(c, "chooseControl", cCalls);
		const restore = patchControl(a, () => "recover");
		try {
			await p.useSkill(ID, [], [a, b]);
		} finally {
			restore();
			restoreACA();
			restoreBCA();
			restoreCCA();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			aHp: a.hp,
			bDead: b.isDead(),
			aCtrlCalls: aCalls.length,
			bCtrlCalls: bCalls.length,
			cCtrlCalls: cCalls.length,
			discarded: cs.filter(x => get.position(x) === "d").length,
		};
		return;
	}
	if (j === 3) {
		// H03 额外出牌阶段不能重置限定技
		const cs = [mk("shan", "spade", 7), mk("shan", "heart", 8)];
		await p.gain(cs, "gain2");
		a.hp = a.maxHp;
		a.update();
		await p.useSkill(ID, [], [a]);
		const nc = mk("shan", "club", 3);
		await p.gain([nc], "gain2");
		const availBeforeExtra = skillAvailable(p);
		const handBeforeExtra = h(p);
		const skillCalls = [];
		const restoreSkillCount = countCalls(p, "useSkill", skillCalls);
		try {
			// An extra 出牌阶段: only the phaseUse event, no new turn's draw/prepare/discard.
			await p.phaseUse();
		} finally {
			restoreSkillCount();
		}
		__out.actual = {
			usedAfterFirst: !!p.storage.pts_lab_06_used,
			availBeforeExtra,
			availAfterExtra: skillAvailable(p),
			handBeforeExtra,
			pHand: h(p),
			pHp: p.hp,
			useSkillCalls: skillCalls.length,
		};
		return;
	}
	if (j === 4) {
		// H04 弃三张且两人均选摸牌，自己只摸一张，无回复
		const cs = [mk("shan", "spade", 7), mk("shan", "heart", 8), mk("shan", "club", 9)];
		await p.gain(cs, "gain2");
		const aCalls = [];
		const bCalls = [];
		const restoreACA = countCalls(a, "chooseControl", aCalls);
		const restoreBCA = countCalls(b, "chooseControl", bCalls);
		const restoreA = patchControl(a, () => "draw");
		const restoreB = patchControl(b, () => "draw");
		try {
			await p.useSkill(ID, [], [a, b]);
		} finally {
			restoreA();
			restoreB();
			restoreACA();
			restoreBCA();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			aHp: a.hp,
			aHand: h(a),
			bHp: b.hp,
			bHand: h(b),
			aCtrlCalls: aCalls.length,
			bCtrlCalls: bCalls.length,
			discarded: cs.filter(x => get.position(x) === "d").length,
		};
		return;
	}
	throw Error("no hidden case");
}
