// =====================================================================================
// Question 02  砚潮
// =====================================================================================
async function q02(j, split) {
	if (split === "hidden") return q02Hidden(j);
	resetBase();
	p.addSkill(ID);
	const label = c => get.name(c) + ":" + get.suit(c) + get.number(c);
	const pileLabels = n => pileTop().slice(0, n).map(label);
	const tail = () => [mk("shan", "spade", 1), mk("shan", "heart", 1), mk("shan", "club", 1), mk("shan", "diamond", 1)];

	if (j === 1) {
		// P01 选择合法异花色牌对
		const s5 = mk("sha", "spade", 5);
		const h8 = mk("shan", "heart", 8);
		const c9 = mk("tao", "club", 9);
		const d11 = mk("sha", "diamond", 11);
		setPile([s5, h8, c9, d11, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === h8 || c === c9) return 100;
			if (c === s5) return 90;
			if (c === d11) return 80;
			return 0;
		});
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
		}
		__out.actual = {
			handCount: h(p),
			gotH8: p.getCards("h").includes(h8),
			gotC9: p.getCards("h").includes(c9),
			gotS5: p.getCards("h").includes(s5),
			gotD11: p.getCards("h").includes(d11),
			top: pileLabels(2),
			topN: pileTop().length,
		};
		return;
	}
	if (j === 2) {
		// P02 同花色牌对不可选
		const s5 = mk("sha", "spade", 5);
		const s7 = mk("sha", "spade", 7);
		const h8 = mk("shan", "heart", 8);
		const c9 = mk("tao", "club", 9);
		setPile([s5, s7, h8, c9, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === s5 || c === s7) return 100;
			if (c === h8) return 50;
			if (c === c9) return 40;
			return 0;
		});
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
		}
		__out.actual = {
			handCount: h(p),
			gotS5: p.getCards("h").includes(s5),
			gotH8: p.getCards("h").includes(h8),
			gotS7: p.getCards("h").includes(s7),
			gotC9: p.getCards("h").includes(c9),
			top: pileLabels(2),
		};
		return;
	}
	if (j === 3) {
		// P03 四张同花色取最小
		const s3 = mk("sha", "spade", 3);
		const s5 = mk("sha", "spade", 5);
		const s7 = mk("sha", "spade", 7);
		const s9 = mk("sha", "spade", 9);
		setPile([s3, s5, s7, s9, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === s9) return 100;
			if (c === s7) return 90;
			if (c === s5) return 80;
			return 70;
		});
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
		}
		__out.actual = {
			handCount: h(p),
			gotS3: p.getCards("h").includes(s3),
			gotS5: p.getCards("h").includes(s5),
			gotS7: p.getCards("h").includes(s7),
			gotS9: p.getCards("h").includes(s9),
			top: pileLabels(3),
		};
		return;
	}
	if (j === 4) {
		// P04 最小点数重复由本人选
		const s3a = mk("sha", "spade", 3);
		const s3b = mk("tao", "spade", 3);
		const s7 = mk("sha", "spade", 7);
		const s9 = mk("sha", "spade", 9);
		setPile([s3a, s3b, s7, s9, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === s3b) return 100;
			if (c === s9) return 90;
			if (c === s7) return 80;
			if (c === s3a) return 70;
			return 0;
		});
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
		}
		__out.actual = {
			handCount: h(p),
			gotS3a: p.getCards("h").includes(s3a),
			gotS3b: p.getCards("h").includes(s3b),
			gotS7: p.getCards("h").includes(s7),
			gotS9: p.getCards("h").includes(s9),
			top: pileLabels(3),
		};
		return;
	}
	if (j === 5) {
		// P05 和为13且接受赠摸
		const h5 = mk("tao", "heart", 5);
		const s8 = mk("sha", "spade", 8);
		const c2 = mk("sha", "club", 2);
		const d4 = mk("shan", "diamond", 4);
		setPile([h5, s8, c2, d4, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === h5 || c === s8) return 100;
			if (c === c2) return 60;
			if (c === d4) return 50;
			return 0;
		});
		const restoreT = patchChoose(p, "chooseTarget", target => (target === b ? 1 : 0));
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
			restoreT();
		}
		__out.actual = {
			handCount: h(p),
			gotH5: p.getCards("h").includes(h5),
			gotS8: p.getCards("h").includes(s8),
			bHand: h(b),
			bHasC2: b.getCards("h").includes(c2),
			top: pileLabels(1),
			topN: pileTop().length,
		};
		return;
	}
	if (j === 6) {
		// P06 和不为13无赠摸
		const h5 = mk("tao", "heart", 5);
		const s7 = mk("sha", "spade", 7);
		const c2 = mk("sha", "club", 2);
		const d4 = mk("shan", "diamond", 4);
		setPile([h5, s7, c2, d4, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === h5 || c === s7) return 100;
			if (c === c2) return 60;
			if (c === d4) return 50;
			return 0;
		});
		const calls = [];
		const restoreCount = countCalls(p, "chooseTarget", calls);
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
			restoreCount();
		}
		__out.actual = {
			handCount: h(p),
			gotH5: p.getCards("h").includes(h5),
			gotS7: p.getCards("h").includes(s7),
			bHand: h(b),
			targetCalls: calls.length,
			top: pileLabels(2),
		};
		return;
	}
	if (j === 7) {
		// P07 拒绝替换正常摸牌
		const c1 = mk("tao", "heart", 1);
		const c2 = mk("sha", "spade", 2);
		const c3 = mk("shan", "club", 3);
		const c4 = mk("sha", "diamond", 4);
		setPile([c1, c2, c3, c4, ...tail()]);
		const calls = [];
		const restoreCount = countCalls(p, "chooseButton", calls);
		const restoreBool = patchBool(p, false);
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restoreCount();
			restoreBool();
		}
		__out.actual = {
			handCount: h(p),
			gotC1: p.getCards("h").includes(c1),
			gotC2: p.getCards("h").includes(c2),
			gotC3: p.getCards("h").includes(c3),
			buttonCalls: calls.length,
			top: pileLabels(1),
			topN: pileTop().length,
		};
		return;
	}
	if (j === 8) {
		// P08 验证余牌顺序及下一张实际摸牌
		const s2 = mk("sha", "spade", 2);
		const h9 = mk("shan", "heart", 9);
		const c5 = mk("tao", "club", 5);
		const d7 = mk("sha", "diamond", 7);
		setPile([s2, h9, c5, d7, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === h9 || c === c5) return 100;
			if (c === d7) return 90;
			if (c === s2) return 80;
			return 0;
		});
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
		}
		const gained = { handCount: h(p), gotH9: p.getCards("h").includes(h9), gotC5: p.getCards("h").includes(c5) };
		const topBeforeDraw = pileLabels(2);
		await p.draw(1);
		const afterFirst = { hasD7: p.getCards("h").includes(d7), top: pileLabels(1) };
		await p.draw(1);
		const afterSecond = { hasS2: p.getCards("h").includes(s2), handCount: h(p), topN: pileTop().length };
		__out.actual = { ...gained, topBeforeDraw, ...afterFirst, ...afterSecond };
		return;
	}
	throw Error("no case");
}

// =====================================================================================
// Question 02  砚潮 — hidden scenarios
// =====================================================================================
async function q02Hidden(j) {
	resetBase();
	p.addSkill(ID);
	const label = c => get.name(c) + ":" + get.suit(c) + get.number(c);
	const tail = () => [mk("shan", "spade", 1), mk("shan", "heart", 1), mk("shan", "club", 1), mk("shan", "diamond", 1)];

	if (j === 1) {
		// H01 同色不同花色也合法，例如红桃6和方块7
		const h6 = mk("tao", "heart", 6);
		const d7 = mk("sha", "diamond", 7);
		const s2 = mk("sha", "spade", 2);
		const c4 = mk("tao", "club", 4);
		setPile([h6, d7, s2, c4, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === h6 || c === d7) return 100;
			if (c === s2) return 80;
			if (c === c4) return 70;
			return 0;
		});
		const calls = [];
		const restoreCount = countCalls(p, "chooseTarget", calls);
		const restoreT = patchChoose(p, "chooseTarget", () => 0);
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
			restoreCount();
			restoreT();
		}
		__out.actual = {
			handCount: h(p),
			gotH6: p.getCards("h").includes(h6),
			gotD7: p.getCards("h").includes(d7),
			gotS2: p.getCards("h").includes(s2),
			gotC4: p.getCards("h").includes(c4),
			top: pileTop().slice(0, 2).map(label),
			topN: pileTop().length,
			targetCalls: calls.length,
			bHand: h(b),
		};
		return;
	}
	if (j === 2) {
		// H02 弃牌堆为空且只剩一张，获得一张，无赠摸
		// NOTE: candidate get.cards(4) empties the pile and calls game.over("平局") (the awaited phase hangs);
		// race it so the driver can report the observed state as a FAIL instead of an execution timeout.
		const only = mk("sha", "heart", 5);
		setPile([only]);
		const calls = [];
		const restoreCount = countCalls(p, "chooseTarget", calls);
		let completed = true;
		const turn = runTurn(p, ["phaseDraw"]);
		const outcome = await Promise.race([
			turn.then(
				() => "done",
				() => "error"
			),
			new Promise(resolve => setTimeout(() => resolve("timeout"), 1500)),
		]);
		if (outcome !== "done") completed = false;
		restoreCount();
		__out.evidence.outcome = outcome;
		__out.evidence.over = !!_status.over;
		__out.evidence.handIsEmpty = h(p) === 0;
		__out.evidence.pileTop = pileTop().length;
		__out.actual = {
			completed,
			handCount: h(p),
			gotOnly: p.getCards("h").includes(only),
			topN: pileTop().length,
			discardN: ui.discardPile.childNodes.length,
			targetCalls: calls.length,
		};
		return;
	}
	if (j === 3) {
		// H03 同名同点不同实体，指定的实体进入手牌，另一张回顶
		const a3 = mk("sha", "spade", 3);
		const b3 = mk("sha", "spade", 3);
		const s7 = mk("sha", "spade", 7);
		const s9 = mk("sha", "spade", 9);
		setPile([a3, b3, s7, s9, ...tail()]);
		// NOTE: ai.basic.chooseButton also calls the ai check with only one argument (no button list),
		// so remember the last full button list to tell the "lowest pair" dialog from the arrangement dialogs.
		let lastButtons = null;
		const restore = patchChoose(p, "chooseButton", (button, buttons) => {
			const c = button.link;
			if (buttons) lastButtons = buttons;
			const pool = buttons || lastButtons || [];
			const lowestOnly = pool.length === 2 && pool.every(x => x.link === a3 || x.link === b3);
			if (lowestOnly) return c === b3 ? 100 : 0;
			if (c === a3) return 100;
			if (c === s9) return 90;
			if (c === s7) return 80;
			return 0;
		});
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
		}
		const top = pileTop();
		__out.actual = {
			handCount: h(p),
			handIsB: p.getCards("h").includes(b3),
			handIsA: p.getCards("h").includes(a3),
			topIsA: top[0] === a3,
			topIsB: top[0] === b3,
			topN: top.length,
			topLabels: top.slice(0, 3).map(label),
		};
		return;
	}
	if (j === 4) {
		// H04 和为13且拒绝赠摸，下一次判定用排序后的第一张
		const h6 = mk("tao", "heart", 6);
		const d7 = mk("sha", "diamond", 7);
		const c2 = mk("sha", "club", 2);
		const s4 = mk("shan", "spade", 4);
		setPile([h6, d7, c2, s4, ...tail()]);
		const restore = patchChoose(p, "chooseButton", button => {
			const c = button.link;
			if (c === h6 || c === d7) return 100;
			if (c === c2) return 60;
			if (c === s4) return 50;
			return 0;
		});
		const calls = [];
		const restoreCount = countCalls(p, "chooseTarget", calls);
		const restoreT = patchChoose(p, "chooseTarget", () => 0);
		try {
			await runTurn(p, ["phaseDraw"]);
		} finally {
			restore();
			restoreCount();
			restoreT();
		}
		const beforeJudge = { handCount: h(p), bHand: h(b), targetCalls: calls.length, top: pileTop().slice(0, 2).map(label) };
		const ev = p.judge();
		const jr = await ev.forResult();
		__out.actual = {
			...beforeJudge,
			judgeCardIsC2: jr && jr.card === c2,
			judgeSuit: jr ? jr.suit : null,
			judgeNumber: jr ? jr.number : null,
			judgeName: jr ? jr.name : null,
			topAfter: pileTop().slice(0, 1).map(label),
			topAfterN: pileTop().length,
			c2Pos: get.position(c2),
		};
		return;
	}
	throw Error("no case");
}
