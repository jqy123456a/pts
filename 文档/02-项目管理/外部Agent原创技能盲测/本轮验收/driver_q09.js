// =====================================================================================
// Question 09  连檄
// =====================================================================================
async function q09(j, split) {
	if (split === "hidden") return q09Hidden(j);
	resetBase();
	p.addSkill(ID);

	if (j === 1) {
		// P01 赢并拿自己的牌（另一张为黑色 -> 对方不摸）
		const mine = mk("sha", "spade", 10);
		const theirs = mk("sha", "club", 3);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		const restore = patchChoose(p, "chooseButton", (button) => (button && button.link === mine ? 100 : -1));
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHand: h(p),
			pHasMine: p.getCards("h").includes(mine),
			pHasTheirs: p.getCards("h").includes(theirs),
			aHand: h(a),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
		};
		return;
	}

	if (j === 2) {
		// P02 赢并拿对方的牌（另一张自己的牌为红色 -> 对方摸一）
		const mine = mk("sha", "heart", 10);
		const theirs = mk("sha", "club", 3);
		const bonus = mk("shan", "diamond", 5);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		setPile([bonus, mk("shan", "club", 6)]);
		const restore = patchChoose(p, "chooseButton", (button) => (button && button.link === theirs ? 100 : -1));
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHand: h(p),
			pHasMine: p.getCards("h").includes(mine),
			pHasTheirs: p.getCards("h").includes(theirs),
			aHand: h(a),
			aHasBonus: a.getCards("h").includes(bonus),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
		};
		return;
	}

	if (j === 3) {
		// P03 另一张红色赠摸：拿自己的牌，没拿的对方红牌让对方摸一
		const mine = mk("sha", "spade", 10);
		const theirs = mk("sha", "heart", 3);
		const bonus = mk("shan", "diamond", 5);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		setPile([bonus, mk("shan", "club", 6)]);
		const restore = patchChoose(p, "chooseButton", (button) => (button && button.link === mine ? 100 : -1));
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHand: h(p),
			pHasMine: p.getCards("h").includes(mine),
			pHasTheirs: p.getCards("h").includes(theirs),
			aHand: h(a),
			aHasBonus: a.getCards("h").includes(bonus),
			aHasTheirs: a.getCards("h").includes(theirs),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
		};
		return;
	}

	if (j === 4) {
		// P04 另一张黑色不摸：拿对方的牌，没拿的自己的牌为黑色 -> 无人摸
		const mine = mk("sha", "spade", 10);
		const theirs = mk("sha", "club", 3);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		const restore = patchChoose(p, "chooseButton", (button) => (button && button.link === theirs ? 100 : -1));
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHand: h(p),
			pHasMine: p.getCards("h").includes(mine),
			pHasTheirs: p.getCards("h").includes(theirs),
			aHand: h(a),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
		};
		return;
	}

	if (j === 5) {
		// P05 赢但放弃：取消 chooseButton，不获得牌，无人摸牌
		const mine = mk("sha", "spade", 10);
		const theirs = mk("sha", "club", 3);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		const buttons = [];
		const restoreCount = countCalls(p, "chooseButton", buttons);
		const restore = patchChoose(p, "chooseButton", () => -1);
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
			restoreCount();
		}
		__out.actual = {
			pHand: h(p),
			aHand: h(a),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
			choicePrompts: buttons.length,
		};
		return;
	}

	if (j === 6) {
		// P06 输时双方的牌与摸牌：对方获得你的牌，你摸一张
		const mine = mk("sha", "club", 3);
		const theirs = mk("sha", "spade", 10);
		const drawn = mk("shan", "heart", 7);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		setPile([drawn, mk("shan", "diamond", 4)]);
		await p.useSkill(ID, [], [a]);
		__out.actual = {
			pHand: h(p),
			pHasDrawn: p.getCards("h").includes(drawn),
			aHand: h(a),
			aHasMine: a.getCards("h").includes(mine),
			aHasTheirs: a.getCards("h").includes(theirs),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
		};
		return;
	}

	if (j === 7) {
		// P07 平局各自收回，不额外摸牌
		const mine = mk("sha", "spade", 7);
		const theirs = mk("sha", "club", 7);
		const nextCard = mk("shan", "diamond", 5);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		setPile([nextCard, mk("shan", "club", 6)]);
		await p.useSkill(ID, [], [a]);
		__out.actual = {
			pHand: h(p),
			aHand: h(a),
			pHasMine: p.getCards("h").includes(mine),
			aHasTheirs: a.getCards("h").includes(theirs),
			pHasTheirs: p.getCards("h").includes(theirs),
			aHasMine: a.getCards("h").includes(mine),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
			pileTopUnchanged: pileTop()[0] === nextCard,
		};
		return;
	}

	if (j === 8) {
		// P08 无可拼点对象不能发动：自己有牌但所有其他角色都无手牌
		const mine = mk("sha", "spade", 7);
		await p.gain([mine], "gain2");
		__out.actual = {
			available: skillAvailable(p),
			canA: canFirstTarget(p, a),
			canB: canFirstTarget(p, b),
			canC: canFirstTarget(p, c),
		};
		return;
	}

	throw Error("no case");
}

// =====================================================================================
// Question 09  连檄 · hidden
// =====================================================================================
async function q09Hidden(j) {
	resetBase();
	p.addSkill(ID);

	if (j === 1) {
		// H01 引擎拼点修正逆转原始大小，按最终结果处理
		const mine = mk("sha", "heart", 3);
		const theirs = mk("sha", "spade", 10);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		const bonus = mk("shan", "diamond", 5);
		setPile([bonus, mk("shan", "club", 6)]);
		// 原始点数 3 < 10；在 compareFixing 把最终点数改为 20 > 10（p 胜）
		addProbe(c, { global: "compareFixing" }, async (event, trigger) => {
			if (!trigger || trigger.player !== p || trigger.target !== a) return;
			trigger.num1 = 20;
			trigger.num2 = 10;
			if (trigger.result) {
				trigger.result.num1 = 20;
				trigger.result.num2 = 10;
			}
		});
		const restore = patchChoose(p, "chooseButton", (button) => (button && button.link === theirs ? 100 : -1));
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasMine: p.getCards("h").includes(mine),
			pHasTheirs: p.getCards("h").includes(theirs),
			aHand: h(a),
			aHasBonus: a.getCards("h").includes(bonus),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
		};
		return;
	}

	if (j === 2) {
		// H02 结果揭示时其中一张已被第三人拿走，不追取
		const mine = mk("sha", "spade", 10);
		const theirs = mk("sha", "heart", 3);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		let stolen = false;
		addProbe(c, { global: "compare" }, async (event, trigger) => {
			if (!trigger || trigger.player !== p) return;
			if (trigger.card1 !== theirs && trigger.card2 !== theirs) return;
			if (stolen) return;
			stolen = true;
			await b.gain(theirs, "gain2");
		});
		const offered = [];
		const restore = patchChoose(p, "chooseButton", (button) => {
			offered.push(button && button.link);
			return button && button.link === mine ? 100 : -1;
		});
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restore();
		}
		const offeredUnique = [];
		for (const c of offered) if (c && !offeredUnique.includes(c)) offeredUnique.push(c);
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			pHasMine: p.getCards("h").includes(mine),
			pHasTheirs: p.getCards("h").includes(theirs),
			aHand: h(a),
			bHand: h(b),
			bHasTheirs: b.getCards("h").includes(theirs),
			offeredCount: offeredUnique.length,
			offeredHasMine: offeredUnique.includes(mine),
			offeredHasTheirs: offeredUnique.includes(theirs),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
		};
		return;
	}

	if (j === 3) {
		// H03 平局其中一张已被移走，仅另一方收回
		const mine = mk("sha", "spade", 7);
		const theirs = mk("sha", "club", 7);
		await p.gain([mine], "gain2");
		await a.gain([theirs], "gain2");
		let stolen = false;
		addProbe(c, { global: "compare" }, async (event, trigger) => {
			if (!trigger || trigger.player !== p) return;
			if (trigger.card1 !== mine && trigger.card2 !== mine) return;
			if (stolen) return;
			stolen = true;
			await b.gain(mine, "gain2");
		});
		const buttons = [];
		const restoreCount = countCalls(p, "chooseButton", buttons);
		try {
			await p.useSkill(ID, [], [a]);
		} finally {
			restoreCount();
		}
		__out.actual = {
			pHp: p.hp,
			pHand: h(p),
			aHand: h(a),
			aHasTheirs: a.getCards("h").includes(theirs),
			aHasMine: a.getCards("h").includes(mine),
			bHand: h(b),
			bHasMine: b.getCards("h").includes(mine),
			minePos: get.position(mine, true),
			theirsPos: get.position(theirs, true),
			choicePrompts: buttons.length,
		};
		return;
	}

	if (j === 4) {
		// H04 同回合的第二个出牌阶段可重新拼点
		const own = mk("shan", "spade", 10);
		const d1 = mk("shan", "club", 3);
		const d2 = mk("shan", "club", 4);
		await p.gain([own], "gain2");
		await a.gain([d1], "gain2");
		let given = false;
		// 第一个出牌阶段结束后，给 a 补一张，供第二个出牌阶段再次拼点
		addProbe(c, { global: "phaseUseEnd" }, async (event, trigger) => {
			if (!trigger || trigger.player !== p || trigger.name !== "phaseUse") return;
			if (given) return;
			given = true;
			await a.gain([d2], "gain2");
		});
		const buttons = [];
		const restoreCount = countCalls(p, "chooseButton", buttons);
		const restore = patchChoose(p, "chooseButton", (button) => (button && button.link === own ? 100 : -1));
		const origCTU = p.chooseToUse;
		p.chooseToUse = function (...args) {
			const ev = origCTU.apply(this, args);
			ev.ai1 = (item) => (item === ID ? 100 : -1);
			ev.ai2 = (target) => (target === a ? 100 : -1);
			return ev;
		};
		try {
			await runTurn(p, ["phaseUse", "phaseUse"]);
		} finally {
			p.chooseToUse = origCTU;
			restore();
			restoreCount();
		}
		__out.actual = {
			pHp: p.hp,
			buttonCalls: buttons.length,
			useSkillCount: p.getHistory("useSkill").filter((x) => x && x.skill === ID).length,
			pHand: h(p),
			pHasOwn: p.getCards("h").includes(own),
			aHand: h(a),
			d1Pos: get.position(d1, true),
			d2Pos: get.position(d2, true),
		};
		return;
	}

	throw Error("no hidden case");
}
