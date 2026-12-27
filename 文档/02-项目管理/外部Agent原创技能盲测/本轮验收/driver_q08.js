// =====================================================================================
// Question 08  返照
// =====================================================================================
async function q08(j, split) {
	if (split === "hidden") return q08Hidden(j);
	resetBase();
	p.addSkill(ID);

	if (j === 1) {
		// P01 自己黑桃判定：弃一张红色手牌，获得判定牌；判定者是自己，不赠摸
		const red = mk("tao", "heart", 3);
		const jc = mk("sha", "spade", 7);
		await p.gain([red], "gain2");
		setPile([jc, mk("shan", "diamond", 5)]);
		const prompts = [];
		const restore = countCalls(p, "chooseCard", prompts);
		let res = null;
		try {
			const ev = p.judge();
			res = await ev.forResult();
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasJudge: p.getCards("h").includes(jc),
			aHand: h(a),
			judgePos: get.position(jc, true),
			prompts: prompts.length,
			judgeNumber: res && res.number,
		};
		return;
	}

	if (j === 2) {
		// P02 其他人黑桃判定：我方弃红获得判定牌，判定者（a）再摸一张
		const red = mk("tao", "heart", 3);
		const jc = mk("sha", "spade", 7);
		const bonus = mk("shan", "diamond", 5);
		await p.gain([red], "gain2");
		setPile([jc, bonus]);
		const prompts = [];
		const restore = countCalls(p, "chooseCard", prompts);
		let res = null;
		try {
			const ev = a.judge();
			res = await ev.forResult();
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasJudge: p.getCards("h").includes(jc),
			aHand: h(a),
			aHasBonus: a.getCards("h").includes(bonus),
			judgePos: get.position(jc, true),
			prompts: prompts.length,
			judgeNumber: res && res.number,
		};
		return;
	}

	if (j === 3) {
		// P03 梅花无赠摸：黑梅花判定可获得，但判定者不是自己且不是黑桃 -> 不摸
		const red = mk("tao", "heart", 3);
		const jc = mk("sha", "club", 4);
		const nextCard = mk("shan", "diamond", 5);
		await p.gain([red], "gain2");
		setPile([jc, nextCard]);
		const prompts = [];
		const restore = countCalls(p, "chooseCard", prompts);
		let res = null;
		try {
			const ev = a.judge();
			res = await ev.forResult();
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasJudge: p.getCards("h").includes(jc),
			aHand: h(a),
			judgePos: get.position(jc, true),
			prompts: prompts.length,
			judgeNumber: res && res.number,
		};
		return;
	}

	if (j === 4) {
		// P04 红色不触发：判定牌为红，不提示不可获得
		const red = mk("tao", "heart", 3);
		const jc = mk("sha", "heart", 8);
		await p.gain([red], "gain2");
		setPile([jc, mk("shan", "diamond", 5)]);
		const prompts = [];
		const restore = countCalls(p, "chooseCard", prompts);
		let res = null;
		try {
			const ev = a.judge();
			res = await ev.forResult();
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasJudge: p.getCards("h").includes(jc),
			pHasRed: p.getCards("h").includes(red),
			aHand: h(a),
			judgePos: get.position(jc, true),
			prompts: prompts.length,
		};
		return;
	}

	if (j === 5) {
		// P05 没有红色手牌：只有黑色手牌，不能发动
		const black = mk("sha", "club", 5);
		const jc = mk("sha", "spade", 7);
		await p.gain([black], "gain2");
		setPile([jc, mk("shan", "diamond", 5)]);
		const prompts = [];
		const restore = countCalls(p, "chooseCard", prompts);
		try {
			const ev = a.judge();
			await ev.forResult();
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasJudge: p.getCards("h").includes(jc),
			pHasBlack: p.getCards("h").includes(black),
			aHand: h(a),
			judgePos: get.position(jc, true),
			prompts: prompts.length,
		};
		return;
	}

	if (j === 6) {
		// P06 拒绝后仍可尝试：第一次拒绝不占次数，第二次接受成功
		const r1 = mk("tao", "heart", 3);
		const r2 = mk("sha", "diamond", 8);
		await p.gain([r1, r2], "gain2");
		const s1 = mk("sha", "spade", 7);
		const s2 = mk("sha", "spade", 9);
		setPile([s1, s2, mk("shan", "diamond", 5)]);
		const prompts = [];
		const restoreCount = countCalls(p, "chooseCard", prompts);
		try {
			let restore = patchChoose(p, "chooseCard", () => -1);
			try {
				const ev = p.judge();
				await ev.forResult();
			} finally {
				restore();
			}
			restore = patchChoose(p, "chooseCard", (card) => (card === r1 ? 100 : -1));
			try {
				const ev = p.judge();
				await ev.forResult();
			} finally {
				restore();
			}
		} finally {
			restoreCount();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasS1: p.getCards("h").includes(s1),
			pHasS2: p.getCards("h").includes(s2),
			pHasR1: p.getCards("h").includes(r1),
			pHasR2: p.getCards("h").includes(r2),
			s1Pos: get.position(s1, true),
			s2Pos: get.position(s2, true),
			prompts: prompts.length,
		};
		return;
	}

	if (j === 7) {
		// P07 同回合第二次成功机会被禁止
		const r1 = mk("tao", "heart", 3);
		const r2 = mk("sha", "diamond", 8);
		await p.gain([r1, r2], "gain2");
		const s1 = mk("sha", "spade", 7);
		const s2 = mk("sha", "spade", 9);
		const bonus = mk("shan", "heart", 2);
		setPile([s1, bonus, s2, mk("shan", "diamond", 5)]);
		addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
			const e1 = a.judge();
			await e1.forResult();
			const e2 = a.judge();
			await e2.forResult();
		});
		const prompts = [];
		const restoreCount = countCalls(p, "chooseCard", prompts);
		try {
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restoreCount();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasS1: p.getCards("h").includes(s1),
			pHasS2: p.getCards("h").includes(s2),
			aHand: h(a),
			prompts: prompts.length,
			usedAfter: p.hasSkill("pts_lab_08_used"),
		};
		return;
	}

	if (j === 8) {
		// P08 取得后不再自动弃置：判定牌进了手牌，回合结束后仍在手里
		const red = mk("tao", "heart", 3);
		const jc = mk("sha", "spade", 7);
		await p.gain([red], "gain2");
		setPile([jc, mk("shan", "diamond", 5), mk("shan", "club", 6)]);
		const ev = p.judge();
		await ev.forResult();
		const posAfterJudge = get.position(jc, true);
		const inHandAfterJudge = p.getCards("h").includes(jc);
		await runTurn(a, ["phaseZhunbei"]);
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasJudge: p.getCards("h").includes(jc),
			posAfterJudge,
			inHandAfterJudge,
			posAfterTurn: get.position(jc, true),
			inHandAfterTurn: p.getCards("h").includes(jc),
		};
		return;
	}

	throw Error("no case");
}

// =====================================================================================
// Question 08  返照 · hidden
// =====================================================================================
async function q08Hidden(j) {
	resetBase();
	p.addSkill(ID);

	if (j === 1) {
		// H01 改判把初始红牌换成黑桃，只回收最终实体
		const red = mk("tao", "heart", 3);
		await p.gain([red], "gain2");
		const repl = mk("sha", "spade", 9);
		await a.gain([repl], "gain2");
		const init = mk("sha", "heart", 5);
		const bonus = mk("shan", "diamond", 6);
		setPile([init, bonus, mk("shan", "club", 4)]);
		// 改判：初始判定牌 init（红桃5）在 judge 阶段被换成 repl（黑桃9）
		addProbe(c, { global: "judge" }, async (event, trigger) => {
			if (!trigger || trigger.player !== a) return;
			if (trigger.player.judging[0] !== init) return;
			await a.lose([repl], "visible", ui.ordering);
			trigger.player.judging[0] = repl;
			trigger.orderingCards.addArray([repl]);
			await game.cardsDiscard([init]);
		});
		const prompts = [];
		const restoreCount = countCalls(p, "chooseCard", prompts);
		let res = null;
		try {
			const ev = a.judge();
			res = await ev.forResult();
		} finally {
			restoreCount();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasRepl: p.getCards("h").includes(repl),
			pHasInit: p.getCards("h").includes(init),
			initPos: get.position(init, true),
			replPos: get.position(repl, true),
			aHand: h(a),
			aHasBonus: a.getCards("h").includes(bonus),
			aHasRepl: a.getCards("h").includes(repl),
			judgeNumber: res && res.number,
			judgeSuit: res && res.suit,
			prompts: prompts.length,
		};
		return;
	}

	if (j === 2) {
		// H02 改判将黑牌换红，不得响应
		const cost = mk("tao", "heart", 3);
		await p.gain([cost], "gain2");
		const repl = mk("tao", "heart", 4);
		await a.gain([repl], "gain2");
		const init = mk("sha", "spade", 7);
		const bonus = mk("shan", "diamond", 6);
		setPile([init, bonus, mk("shan", "club", 4)]);
		addProbe(c, { global: "judge" }, async (event, trigger) => {
			if (!trigger || trigger.player !== a) return;
			if (trigger.player.judging[0] !== init) return;
			await a.lose([repl], "visible", ui.ordering);
			trigger.player.judging[0] = repl;
			trigger.orderingCards.addArray([repl]);
			await game.cardsDiscard([init]);
		});
		const prompts = [];
		const restoreCount = countCalls(p, "chooseCard", prompts);
		let res = null;
		try {
			const ev = a.judge();
			res = await ev.forResult();
		} finally {
			restoreCount();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasCost: p.getCards("h").includes(cost),
			pHasRepl: p.getCards("h").includes(repl),
			pHasInit: p.getCards("h").includes(init),
			initPos: get.position(init, true),
			replPos: get.position(repl, true),
			aHand: h(a),
			judgeNumber: res && res.number,
			judgeSuit: res && res.suit,
			prompts: prompts.length,
		};
		return;
	}

	if (j === 3) {
		// H03 支付代价触发其他效果拿走判定牌，保留代价损失，之后可重新发动
		const r1 = mk("tao", "heart", 3);
		const r2 = mk("sha", "diamond", 8);
		await p.gain([r1, r2], "gain2");
		const jc1 = mk("sha", "spade", 7);
		const jc2 = mk("sha", "club", 4);
		setPile([jc1, jc2, mk("shan", "diamond", 5), mk("shan", "club", 6)]);
		let stolen = false;
		// 支付代价（弃 r1）之后，第三人把本次判定牌 jc1 拿走
		addProbe(c, { global: "discardAfter" }, async (event, trigger) => {
			if (!trigger || trigger.player !== p) return;
			if (stolen) return;
			if (!trigger.cards || !trigger.cards.includes(r1)) return;
			stolen = true;
			await b.gain(jc1, "gain2");
		});
		let pick = r1;
		const restorePick = patchChoose(p, "chooseCard", (card) => (card === pick ? 100 : -1));
		const prompts = [];
		const restoreCount = countCalls(p, "chooseCard", prompts);
		let first = null;
		try {
			addProbe(a, { player: "phaseZhunbeiBegin" }, async () => {
				const e1 = a.judge();
				await e1.forResult();
				first = { hand: h(p), hasJc1: p.getCards("h").includes(jc1) };
				pick = r2;
				const e2 = a.judge();
				await e2.forResult();
			});
			await runTurn(a, ["phaseZhunbei", "phaseJieshu"]);
		} finally {
			restorePick();
			restoreCount();
		}
		__out.actual = {
			afterFirstHand: first && first.hand,
			afterFirstHasJc1: first && first.hasJc1,
			pHp: p.hp,
			pHand: h(p),
			pHasJc2: p.getCards("h").includes(jc2),
			pHasR1: p.getCards("h").includes(r1),
			pHasR2: p.getCards("h").includes(r2),
			aHand: h(a),
			bHand: h(b),
			bHasJc1: b.getCards("h").includes(jc1),
			r1Pos: get.position(r1, true),
			jc2Pos: get.position(jc2, true),
			prompts: prompts.length,
			usedAfter: p.hasSkill("pts_lab_08_used"),
		};
		return;
	}

	if (j === 4) {
		// H04 同名同花色同点数两张实体，只有本次判定实体进入手牌
		const red = mk("tao", "heart", 3);
		await p.gain([red], "gain2");
		const c1 = mk("sha", "spade", 7);
		const c2 = mk("sha", "spade", 7);
		await game.cardsDiscard([c2]);
		const bonus = mk("shan", "diamond", 6);
		setPile([c1, bonus, mk("shan", "club", 4)]);
		const prompts = [];
		const restoreCount = countCalls(p, "chooseCard", prompts);
		let res = null;
		try {
			const ev = a.judge();
			res = await ev.forResult();
		} finally {
			restoreCount();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasC1: p.getCards("h").includes(c1),
			pHasC2: p.getCards("h").includes(c2),
			c1Pos: get.position(c1, true),
			c2Pos: get.position(c2, true),
			aHand: h(a),
			aHasBonus: a.getCards("h").includes(bonus),
			judgeNumber: res && res.number,
			prompts: prompts.length,
		};
		return;
	}

	throw Error("no hidden case");
}
