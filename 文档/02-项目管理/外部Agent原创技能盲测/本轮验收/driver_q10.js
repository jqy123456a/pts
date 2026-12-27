// =====================================================================================
// Question 10  藏晷
// =====================================================================================
async function q10(j, split) {
	if (split === "hidden") return q10Hidden(j);
	resetBase();
	p.addSkill(ID);
	p.hp = 4;
	p.update();

	const extras = [];
	const handAtStart = [];
	const others = [];

	// Observe p's (extra) phaseUseBegin. Runs AFTER candidate's own phaseUseBegin subskill
	// so the snapshot sees the state after the "额外阶段开始时摸一张" draw.
	function installWatch() {
		const nm = addProbe(p, { player: "phaseUseBegin" }, async (event, trigger) => {
			// addProbe names start with "_", so the probe is registered globally: only count
			// phaseUseBegin events whose player is actually p.
			if (!trigger) return;
			if (trigger.player === p) {
				extras.push(trigger._extraPhaseReason || null);
				handAtStart.push(h(p));
			} else if (trigger._extraPhaseReason === "pts_lab_10") {
				others.push(trigger.player && trigger.player.name);
			}
		});
		lib.skill[nm].priority = -1;
		delete lib.skill[nm]._priority;
	}

	// Force the engine's phase-use chooseToUse dialog of p to cancel (we never want the
	// auto-AI to accidentally play the card drawn for the extra phase).
	function declinePhaseUse() {
		const orig = p.chooseToUse;
		p.chooseToUse = function (...args) {
			const ev = orig.apply(this, args);
			ev.ai1 = () => -1;
			ev.ai2 = () => 0;
			return ev;
		};
		return () => {
			p.chooseToUse = orig;
		};
	}

	if (j === 1) {
		// P01 两次一点伤害可发动
		const drawn = mk("shan", "diamond", 5);
		setPile([drawn, mk("shan", "club", 6), mk("shan", "heart", 7)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		});
		installWatch();
		const restoreUse = declinePhaseUse();
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			extraReason: extras[0] || null,
			handAtStart: handAtStart[0] ?? null,
			pHp: p.hp,
			pHand: h(p),
			drewTop: p.getCards("h").includes(drawn),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 2) {
		// P02 单次两点不能发动
		const two = mk("sha", "spade", 7);
		setPile([two, mk("shan", "club", 6), mk("shan", "heart", 7)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(2, a);
		});
		installWatch();
		const restoreUse = declinePhaseUse();
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			pHp: p.hp,
			pHand: h(p),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 3) {
		// P03 自己回合两次不触发
		setPile([mk("shan", "diamond", 5), mk("shan", "club", 6), mk("shan", "heart", 7)]);
		addProbe(p, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		});
		installWatch();
		const restoreUse = declinePhaseUse();
		try {
			await runTurn(p, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			pHp: p.hp,
			pHand: h(p),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 4) {
		// P04 一次失去体力加一次伤害不触发
		setPile([mk("shan", "diamond", 5), mk("shan", "club", 6), mk("shan", "heart", 7)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.loseHp(1);
			await p.damage(1, a);
		});
		installWatch();
		const restoreUse = declinePhaseUse();
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			pHp: p.hp,
			pHand: h(p),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 5) {
		// P05 拒绝后清空：回合 A 受两次伤害但拒绝，回合 B 只再受一次伤害 -> 仍不能发动
		setPile([mk("shan", "diamond", 5), mk("shan", "club", 6), mk("shan", "heart", 7), mk("shan", "spade", 8)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		}, (event) => event.player === a);
		addProbe(b, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
		}, (event) => event.player === b);
		installWatch();
		const restoreUse = declinePhaseUse();
		const bools = [];
		const restoreBoolCount = countCalls(p, "chooseBool", bools);
		let after1 = null;
		const restoreBool = patchBool(p, false);
		try {
			try {
				await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
			} finally {
				restoreBool();
			}
			after1 = { hp: p.hp, hand: h(p), extra: extras.length, bools: bools.length };
			await runTurn(b, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreBoolCount();
			restoreUse();
		}
		__out.actual = {
			after1Hp: after1.hp,
			after1Hand: after1.hand,
			after1Extra: after1.extra,
			after1Bools: after1.bools,
			pHp: p.hp,
			pHand: h(p),
			extraCount: extras.length,
			boolCalls: bools.length,
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 6) {
		// P06 额外阶段开始摸一张
		const drawn = mk("shan", "diamond", 5);
		setPile([drawn, mk("shan", "club", 6), mk("shan", "heart", 7)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		});
		installWatch();
		const restoreUse = declinePhaseUse();
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			extraReason: extras[0] || null,
			handAtStart: handAtStart[0] ?? null,
			pHp: p.hp,
			pHand: h(p),
			drewTop: p.getCards("h").includes(drawn),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 7) {
		// P07 额外阶段使用过牌不扣体力
		const sha = mk("sha", "spade", 7);
		await p.gain([sha], "gain2");
		const drawn = mk("shan", "diamond", 5);
		setPile([drawn, mk("shan", "club", 6), mk("shan", "heart", 7)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		});
		const nm = addProbe(p, { player: "phaseUseBegin" }, async (event, trigger) => {
			if (!trigger) return;
			if (trigger.player !== p) {
				if (trigger._extraPhaseReason === "pts_lab_10") others.push(trigger.player && trigger.player.name);
				return;
			}
			extras.push(trigger._extraPhaseReason || null);
			handAtStart.push(h(p));
			if (trigger._extraPhaseReason === "pts_lab_10") {
				await p.useCard(sha, a);
			}
		});
		lib.skill[nm].priority = -1;
		delete lib.skill[nm]._priority;
		const restoreUse = declinePhaseUse();
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			extraReason: extras[0] || null,
			handAtStart: handAtStart[0] ?? null,
			pHp: p.hp,
			pHand: h(p),
			shaAtP: p.getCards("h").includes(sha),
			drewTop: p.getCards("h").includes(drawn),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 8) {
		// P08 额外阶段未使用牌扣一点
		const drawn = mk("shan", "diamond", 5);
		setPile([drawn, mk("shan", "club", 6), mk("shan", "heart", 7)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		});
		installWatch();
		const restoreUse = declinePhaseUse();
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			extraReason: extras[0] || null,
			handAtStart: handAtStart[0] ?? null,
			pHp: p.hp,
			pHand: h(p),
			drewTop: p.getCards("h").includes(drawn),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	throw Error("no case");
}

// =====================================================================================
// Question 10  藏晷 · hidden
// =====================================================================================
async function q10Hidden(j) {
	resetBase();
	p.addSkill(ID);
	p.maxHp = 8;
	p.hp = 8;
	p.update();

	const extras = [];
	const handAtStart = [];
	const others = [];

	function installWatch() {
		const nm = addProbe(p, { player: "phaseUseBegin" }, async (event, trigger) => {
			if (!trigger) return;
			if (trigger.player === p) {
				extras.push(trigger._extraPhaseReason || null);
				handAtStart.push(h(p));
			} else if (trigger._extraPhaseReason === "pts_lab_10") {
				others.push(trigger.player && trigger.player.name);
			}
		});
		lib.skill[nm].priority = -1;
		delete lib.skill[nm]._priority;
	}

	function declinePhaseUse() {
		const orig = p.chooseToUse;
		p.chooseToUse = function (...args) {
			const ev = orig.apply(this, args);
			ev.ai1 = () => -1;
			return ev;
		};
		return () => {
			p.chooseToUse = orig;
		};
	}

	if (j === 1) {
		// H01 同一伤害来源两次独立事件仍合格
		const drawn = mk("shan", "diamond", 5);
		setPile([drawn, mk("shan", "club", 6), mk("shan", "heart", 7), mk("shan", "spade", 4)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		}, (event) => event.player === a);
		installWatch();
		const restoreUse = declinePhaseUse();
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			extraReason: extras[0] || null,
			handAtStart: handAtStart[0] ?? null,
			pHp: p.hp,
			pHand: h(p),
			drewTop: p.getCards("h").includes(drawn),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 2) {
		// H02 连续两个不同他人回合各一次不得合并
		setPile([mk("shan", "diamond", 5), mk("shan", "club", 6), mk("shan", "heart", 7), mk("shan", "spade", 4)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
		}, (event) => event.player === a);
		addProbe(b, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
		}, (event) => event.player === b);
		installWatch();
		const restoreUse = declinePhaseUse();
		let after1 = null;
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
			after1 = { hp: p.hp, hand: h(p), extra: extras.length };
			await runTurn(b, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			after1Hp: after1.hp,
			after1Hand: after1.hand,
			after1Extra: after1.extra,
			pHp: p.hp,
			pHand: h(p),
			extraCount: extras.length,
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 3) {
		// H03 额外阶段内再次受伤两次，不产生递归或污染下个回合
		const drawn = mk("shan", "diamond", 5);
		setPile([drawn, mk("shan", "club", 6), mk("shan", "heart", 7), mk("shan", "spade", 4)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		}, (event) => event.player === a);
		const nm = addProbe(p, { player: "phaseUseBegin" }, async (event, trigger) => {
			if (!trigger) return;
			if (trigger.player !== p) {
				if (trigger._extraPhaseReason === "pts_lab_10") others.push(trigger.player && trigger.player.name);
				return;
			}
			extras.push(trigger._extraPhaseReason || null);
			handAtStart.push(h(p));
			if (trigger._extraPhaseReason === "pts_lab_10") {
				await p.damage(1, a);
				await p.damage(1, a);
			}
		});
		lib.skill[nm].priority = -1;
		delete lib.skill[nm]._priority;
		const restoreUse = declinePhaseUse();
		let after1 = null;
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
			after1 = { hp: p.hp, hand: h(p), extra: extras.length, handAtStart: handAtStart[0] ?? null };
			addProbe(b, { player: "phaseZhunbeiBegin" }, async () => {
				await p.damage(1, a);
			}, (event) => event.player === b);
			await runTurn(b, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			after1Hp: after1.hp,
			after1Hand: after1.hand,
			after1Extra: after1.extra,
			after1HandAtStart: after1.handAtStart,
			pHp: p.hp,
			pHand: h(p),
			extraCount: extras.length,
			drewTop: p.getCards("h").includes(drawn),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	if (j === 4) {
		// H04 额外阶段只打出闪未使用牌，仍扣体力，验证原队列下一行动者不变
		const shan1 = mk("shan", "heart", 2);
		const shaCard = mk("sha", "club", 7);
		const drawn = mk("sha", "spade", 4);
		await p.gain([shan1], "gain2");
		await a.gain([shaCard], "gain2");
		setPile([drawn, mk("shan", "club", 6), mk("shan", "heart", 7)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			await p.damage(1, a);
			await p.damage(1, a);
		}, (event) => event.player === a);
		const seq = [];
		let bTurnStarted = false;
		let usedSha = false;
		const nm = addProbe(p, { player: "phaseUseBegin" }, async (event, trigger) => {
			if (!trigger) return;
			if (trigger.player !== p) {
				if (trigger._extraPhaseReason === "pts_lab_10") others.push(trigger.player && trigger.player.name);
				return;
			}
			extras.push(trigger._extraPhaseReason || null);
			handAtStart.push(h(p));
			if (trigger._extraPhaseReason === "pts_lab_10" && !usedSha) {
				usedSha = true;
				seq.push("pExtra");
				await a.useCard(shaCard, p);
			}
		});
		lib.skill[nm].priority = -1;
		delete lib.skill[nm]._priority;
		const restoreUse = declinePhaseUse();
		let after1 = null;
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
			after1 = {
				hp: p.hp,
				hand: h(p),
				order: seq.join(","),
				bTurn: bTurnStarted,
			};
			addProbe(b, { player: "phaseZhunbeiBegin" }, async () => {
				bTurnStarted = true;
				seq.push("bTurn");
			}, (event) => event.player === b);
			await runTurn(b, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreUse();
		}
		__out.actual = {
			extraCount: extras.length,
			extraReason: extras[0] || null,
			handAtStart: handAtStart[0] ?? null,
			after1Hp: after1.hp,
			after1Hand: after1.hand,
			after1Order: after1.order,
			after1BTurn: after1.bTurn,
			pHp: p.hp,
			pHand: h(p),
			drewTop: p.getCards("h").includes(drawn),
			hasShan: p.getCards("h").includes(shan1),
			bTurnStarted,
			order: seq.join(","),
			otherExtraCount: others.length,
			otherName: others[0] || null,
		};
		return;
	}

	throw Error("no hidden case");
}
