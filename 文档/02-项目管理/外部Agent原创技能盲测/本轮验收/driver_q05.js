// =====================================================================================
// Question 05  悬契
// =====================================================================================
async function q05(j, split) {
	if (split === "hidden") return q05Hidden(j);
	resetBase();
	p.addSkill(ID);

	// Put one hand card of p onto p's general card as the "契" and designate `target`,
	// driving the real 结束阶段开始时 trigger and the real chooseCardTarget dialog.
	const place = async (card, target) => {
		const restore = patchCardTarget(
			p,
			c => (c === card ? 100 : -1),
			t => (t === target ? 100 : -1)
		);
		try {
			await runTurn(p, ["phaseJieshu"]);
		} finally {
			restore();
		}
	};
	// The contract mark is backed by a Player storage (not a number/array), so hasMark()
	// is unusable here; read the mark node and its displayed count instead.
	const markNum = () => {
		const m = p.marks[ID];
		if (!m || !m.markcount) return 0;
		const n = parseInt(m.markcount.innerHTML, 10);
		return Number.isFinite(n) ? n : 0;
	};
	const storageCleared = () => p.storage.pts_lab_05 === undefined;
	// Real phaseUseBegin trigger via a dummy event that also has a real (empty) content,
	// so the event queue does not choke on a missing `content` after the trigger resolves.
	const fireUseBegin = async who => {
		const ev = game.createEvent("__drv_phaseUseBegin");
		ev.player = who;
		ev.setContent(async function () {});
		const trig = ev.trigger("phaseUseBegin");
		if (trig) await trig;
		await ev;
	};

	if (j === 1) {
		// P01 放契后手牌减少且标记正确
		const hc = mk("tao", "heart", 3);
		await p.gain([hc], "gain2");
		const handBefore = h(p);
		await place(hc, a);
		__out.actual = {
			handBefore,
			pHand: h(p),
			expCount: p.getExpansions(ID).length,
			expIsHc: p.getExpansions(ID).includes(hc),
			targetIsA: p.storage.pts_lab_05 === a,
			markNum: markNum(),
			cardPos: get.position(hc),
		};
		return;
	}
	if (j === 2) {
		// P02 同花色交换
		const hc = mk("tao", "heart", 3);
		const h2 = mk("shan", "heart", 9);
		await p.gain([hc], "gain2");
		await a.gain([h2], "gain2");
		await place(hc, a);
		const restore = patchChoose(a, "chooseCard", card => (card === h2 ? 100 : -1));
		try {
			await fireUseBegin(a);
		} finally {
			restore();
		}
		__out.actual = {
			pHand: h(p),
			aHand: h(a),
			pHasH2: p.getCards("h").includes(h2),
			aHasHc: a.getCards("h").includes(hc),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
		};
		return;
	}
	if (j === 3) {
		// P03 同颜色异花色不能交换
		const hc = mk("tao", "heart", 3);
		const d2 = mk("sha", "diamond", 2);
		await p.gain([hc], "gain2");
		await a.gain([d2], "gain2");
		await place(hc, a);
		const calls = [];
		const restoreCount = countCalls(a, "chooseCard", calls);
		try {
			await fireUseBegin(a);
		} finally {
			restoreCount();
		}
		__out.actual = {
			pHand: h(p),
			aHand: h(a),
			pHasContract: p.getCards("h").includes(hc),
			aHasD2: a.getCards("h").includes(d2),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
			chooseCalls: calls.length,
		};
		return;
	}
	if (j === 4) {
		// P04 有牌但拒绝
		const hc = mk("tao", "heart", 3);
		const h2 = mk("shan", "heart", 9);
		await p.gain([hc], "gain2");
		await a.gain([h2], "gain2");
		await place(hc, a);
		const calls = [];
		const restoreCount = countCalls(a, "chooseCard", calls);
		const restore = patchChoose(a, "chooseCard", card => (card === h2 ? -1 : -1));
		try {
			await fireUseBegin(a);
		} finally {
			restore();
			restoreCount();
		}
		__out.actual = {
			pHand: h(p),
			aHand: h(a),
			pHasContract: p.getCards("h").includes(hc),
			aHasH2: a.getCards("h").includes(h2),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
			chooseCalls: calls.length,
		};
		return;
	}
	if (j === 5) {
		// P05 无牌拒绝
		const hc = mk("tao", "heart", 3);
		await p.gain([hc], "gain2");
		await place(hc, a);
		const calls = [];
		const restoreCount = countCalls(a, "chooseCard", calls);
		try {
			await fireUseBegin(a);
		} finally {
			restoreCount();
		}
		__out.actual = {
			pHand: h(p),
			aHand: h(a),
			pHasContract: p.getCards("h").includes(hc),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
			chooseCalls: calls.length,
		};
		return;
	}
	if (j === 6) {
		// P06 不能重复放契
		const hc1 = mk("tao", "heart", 3);
		const hc2 = mk("shan", "spade", 5);
		await p.gain([hc1], "gain2");
		await place(hc1, a);
		await p.gain([hc2], "gain2");
		const calls = [];
		const restoreCount = countCalls(p, "chooseCardTarget", calls);
		const restore = patchCardTarget(
			p,
			c => (c === hc2 ? 100 : -1),
			t => (t === b ? 100 : -1)
		);
		try {
			await runTurn(p, ["phaseJieshu"]);
		} finally {
			restore();
			restoreCount();
		}
		__out.actual = {
			chooseTargetCalls: calls.length,
			pHand: h(p),
			pStillHasHc2: p.getCards("h").includes(hc2),
			expCount: p.getExpansions(ID).length,
			expIsHc1: p.getExpansions(ID).includes(hc1),
			targetStillA: p.storage.pts_lab_05 === a,
			markNum: markNum(),
		};
		return;
	}
	if (j === 7) {
		// P07 非指定角色出牌阶段不触发
		const hc = mk("tao", "heart", 3);
		const h2 = mk("shan", "heart", 9);
		await p.gain([hc], "gain2");
		await b.gain([h2], "gain2");
		await place(hc, a);
		const calls = [];
		const restoreCount = countCalls(b, "chooseCard", calls);
		try {
			await fireUseBegin(b);
		} finally {
			restoreCount();
		}
		__out.actual = {
			bChooseCalls: calls.length,
			pHand: h(p),
			bHand: h(b),
			bHasH2: b.getCards("h").includes(h2),
			expCount: p.getExpansions(ID).length,
			expIsHc: p.getExpansions(ID).includes(hc),
			targetStillA: p.storage.pts_lab_05 === a,
			markNum: markNum(),
		};
		return;
	}
	if (j === 8) {
		// P08 确认前取消无契
		const hc = mk("tao", "heart", 3);
		await p.gain([hc], "gain2");
		const calls = [];
		const restoreCount = countCalls(p, "chooseCardTarget", calls);
		// The card-target dialog opens; the player picks no card and cancels.
		const restore = patchCardTarget(
			p,
			c => -1,
			t => (t === a ? 100 : -1)
		);
		try {
			await runTurn(p, ["phaseJieshu"]);
		} finally {
			restore();
			restoreCount();
		}
		__out.actual = {
			prompted: calls.length,
			pHand: h(p),
			pStillHasHc: p.getCards("h").includes(hc),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
		};
		return;
	}
	throw Error("no case");
}

// ===================== hidden =====================
async function q05Hidden(j) {
	resetBase();
	p.addSkill(ID);

	const place = async (card, target) => {
		const restore = patchCardTarget(
			p,
			c => (c === card ? 100 : -1),
			t => (t === target ? 100 : -1)
		);
		try {
			await runTurn(p, ["phaseJieshu"]);
		} finally {
			restore();
		}
	};
	const markNum = () => {
		const m = p.marks[ID];
		if (!m || !m.markcount) return 0;
		const n = parseInt(m.markcount.innerHTML, 10);
		return Number.isFinite(n) ? n : 0;
	};
	const storageCleared = () => p.storage.pts_lab_05 === undefined;
	const fireUseBegin = async who => {
		const ev = game.createEvent("__drv_phaseUseBegin");
		ev.player = who;
		ev.setContent(async function () {});
		const trig = ev.trigger("phaseUseBegin");
		if (trig) await trig;
		await ev;
	};
	// Let events queued without an explicit await (e.g. from skill.onremove) settle.
	const flush = async () => {
		const ev = game.createEvent("__drv_flush");
		ev.setContent(async function () {});
		await ev;
	};

	if (j === 1) {
		// H01 指定角色跳过出牌阶段，契保留到下一次实际进入
		const hc = mk("tao", "heart", 3);
		const h2 = mk("shan", "heart", 9);
		await p.gain([hc], "gain2");
		await a.gain([h2], "gain2");
		await place(hc, a);
		a.skipList.push("phaseUse");
		await runTurn(a, ["phaseUse"]);
		const skipExp = p.getExpansions(ID).length;
		const skipMark = markNum();
		const skipAHand = h(a);
		const skipPHand = h(p);
		const skipTargetIsA = p.storage.pts_lab_05 === a;
		const restore = patchChoose(a, "chooseCard", card => (card === h2 ? 100 : -1));
		try {
			await fireUseBegin(a);
		} finally {
			restore();
		}
		__out.actual = {
			skipExp,
			skipMark,
			skipAHand,
			skipPHand,
			skipTargetIsA,
			pHand: h(p),
			aHand: h(a),
			pHasH2: p.getCards("h").includes(h2),
			aHasHc: a.getCards("h").includes(hc),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
		};
		return;
	}
	if (j === 2) {
		// H02 指定角色先离场，只收回不摸
		const hc = mk("tao", "heart", 3);
		await p.gain([hc], "gain2");
		await place(hc, a);
		const pileBefore = ui.cardPile.childNodes.length;
		await a.die();
		const pileAfter = ui.cardPile.childNodes.length;
		__out.actual = {
			aDead: a.isDead(),
			pHand: h(p),
			pHasContract: p.getCards("h").includes(hc),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
			pileBefore,
			pileAfter,
		};
		return;
	}
	if (j === 3) {
		// H03 拥有者失去技能再获得，旧契已弃置且不重触发
		const hc = mk("tao", "heart", 3);
		const h2 = mk("shan", "heart", 9);
		await p.gain([hc], "gain2");
		await a.gain([h2], "gain2");
		await place(hc, a);
		p.removeSkill(ID);
		await flush();
		const posAfterRemove = get.position(hc);
		const expAfterRemove = p.getExpansions(ID).length;
		const markAfterRemove = markNum();
		p.addSkill(ID);
		const markAfterReadd = markNum();
		const calls = [];
		const restoreCount = countCalls(a, "chooseCard", calls);
		try {
			await fireUseBegin(a);
		} finally {
			restoreCount();
		}
		__out.actual = {
			posAfterRemove,
			expAfterRemove,
			markAfterRemove,
			markAfterReadd,
			chooseCalls: calls.length,
			pHand: h(p),
			aHand: h(a),
			aHasH2: a.getCards("h").includes(h2),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
		};
		return;
	}
	if (j === 4) {
		// H04 同回合两个出牌阶段，只交换一次
		const hc = mk("tao", "heart", 3);
		const h2 = mk("shan", "heart", 9);
		await p.gain([hc], "gain2");
		await a.gain([h2], "gain2");
		await place(hc, a);
		const calls = [];
		const restoreCount = countCalls(a, "chooseCard", calls);
		const restore = patchChoose(a, "chooseCard", card => (card === h2 ? 100 : -1));
		_status.currentPhase = a;
		try {
			await fireUseBegin(a);
			await fireUseBegin(a);
		} finally {
			restore();
			restoreCount();
			delete _status.currentPhase;
		}
		__out.actual = {
			chooseCalls: calls.length,
			pHand: h(p),
			aHand: h(a),
			pHasH2: p.getCards("h").includes(h2),
			aHasHc: a.getCards("h").includes(hc),
			expCount: p.getExpansions(ID).length,
			markNum: markNum(),
			storageCleared: storageCleared(),
		};
		return;
	}
	throw Error("no hidden case");
}
