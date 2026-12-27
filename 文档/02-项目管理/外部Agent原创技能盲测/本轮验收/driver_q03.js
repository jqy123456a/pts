// =====================================================================================
// Question 03  锁渡
// =====================================================================================
async function q03(j, split) {
	if (split === "hidden") return q03Hidden(j);
	resetBase();
	p.addSkill(ID);
	const label = c => get.name(c) + ":" + get.suit(c) + get.number(c);
	// Run `fn` during a real turn (phaseZhunbeiBegin probe of a), so per-turn limits are meaningful.
	async function inTurn(fn) {
		addProbe(a, { player: "phaseZhunbeiBegin" }, async function () {
			await fn();
		});
		await runTurn(a, ["phaseZhunbei"]);
	}

	if (j === 1) {
		// P01 两点伤害改一点
		const sp = mk("sha", "spade", 7);
		await p.gain([sp], "gain2");
		const restore = patchChoose(p, "chooseCard", card => (card === sp ? 100 : -1));
		try {
			await inTurn(async () => {
				await a.damage(2, b);
			});
		} finally {
			restore();
		}
		__out.actual = { aHp: a.hp, pHp: p.hp, pHand: h(p), cardPos: get.position(sp) };
		return;
	}
	if (j === 2) {
		// P02 三点改两点
		const sp = mk("sha", "spade", 7);
		await p.gain([sp], "gain2");
		const restore = patchChoose(p, "chooseCard", card => (card === sp ? 100 : -1));
		try {
			await inTurn(async () => {
				await a.damage(3, b);
			});
		} finally {
			restore();
		}
		__out.actual = { aHp: a.hp, pHp: p.hp, pHand: h(p), cardPos: get.position(sp) };
		return;
	}
	if (j === 3) {
		// P03 梅花代价额外摸一
		const club = mk("sha", "club", 6);
		const drawn = mk("tao", "heart", 9);
		setPile([drawn, mk("shan", "spade", 1), mk("shan", "heart", 2), mk("shan", "club", 3), mk("shan", "diamond", 4)]);
		await p.gain([club], "gain2");
		const restore = patchChoose(p, "chooseCard", card => (card === club ? 100 : -1));
		try {
			await inTurn(async () => {
				await a.damage(2, b);
			});
		} finally {
			restore();
		}
		__out.actual = {
			aHp: a.hp,
			pHp: p.hp,
			pHand: h(p),
			gotDrawn: p.getCards("h").includes(drawn),
			top: label(pileTop()[0]),
			cardPos: get.position(club),
		};
		return;
	}
	if (j === 4) {
		// P04 黑桃不摸
		const sp = mk("sha", "spade", 6);
		const drawn = mk("tao", "heart", 9);
		setPile([drawn, mk("shan", "spade", 1), mk("shan", "heart", 2), mk("shan", "club", 3), mk("shan", "diamond", 4)]);
		await p.gain([sp], "gain2");
		const restore = patchChoose(p, "chooseCard", card => (card === sp ? 100 : -1));
		try {
			await inTurn(async () => {
				await a.damage(2, b);
			});
		} finally {
			restore();
		}
		__out.actual = {
			aHp: a.hp,
			pHp: p.hp,
			pHand: h(p),
			gotDrawn: p.getCards("h").includes(drawn),
			top: label(pileTop()[0]),
			cardPos: get.position(sp),
		};
		return;
	}
	if (j === 5) {
		// P05 一点伤害不提示
		const sp = mk("sha", "spade", 7);
		await p.gain([sp], "gain2");
		const calls = [];
		const restoreCount = countCalls(p, "chooseCard", calls);
		try {
			await inTurn(async () => {
				await a.damage(1, b);
			});
		} finally {
			restoreCount();
		}
		__out.actual = {
			aHp: a.hp,
			pHp: p.hp,
			pHand: h(p),
			cardInHand: p.getCards("h").includes(sp),
			chooseCardCalls: calls.length,
		};
		return;
	}
	if (j === 6) {
		// P06 伤害来源是自己不触发
		const sp = mk("sha", "spade", 7);
		await p.gain([sp], "gain2");
		const calls = [];
		const restoreCount = countCalls(p, "chooseCard", calls);
		try {
			await inTurn(async () => {
				await a.damage(2, p);
			});
		} finally {
			restoreCount();
		}
		__out.actual = {
			aHp: a.hp,
			pHp: p.hp,
			pHand: h(p),
			cardInHand: p.getCards("h").includes(sp),
			chooseCardCalls: calls.length,
		};
		return;
	}
	if (j === 7) {
		// P07 无来源不触发
		const sp = mk("sha", "spade", 7);
		await p.gain([sp], "gain2");
		const calls = [];
		const restoreCount = countCalls(p, "chooseCard", calls);
		try {
			await inTurn(async () => {
				await a.damage(2, "nosource");
			});
		} finally {
			restoreCount();
		}
		__out.actual = {
			aHp: a.hp,
			pHp: p.hp,
			pHand: h(p),
			cardInHand: p.getCards("h").includes(sp),
			chooseCardCalls: calls.length,
		};
		return;
	}
	if (j === 8) {
		// P08 先拒绝再接受
		a.hp = 4;
		a.update();
		const sp = mk("sha", "spade", 7);
		await p.gain([sp], "gain2");
		let mid = null;
		let restoreRefuse = patchChoose(p, "chooseCard", () => -1);
		try {
			await inTurn(async () => {
				await a.damage(2, b);
				mid = { aHp: a.hp, pHp: p.hp, pHand: h(p) };
				// undo the refusal patch first (patches nest), then install the accept AI
				restoreRefuse();
				const restoreAccept = patchChoose(p, "chooseCard", card => (card === sp ? 100 : -1));
				try {
					await a.damage(2, b);
				} finally {
					restoreAccept();
				}
			});
		} finally {
			restoreRefuse();
		}
		__out.actual = { mid, aHp: a.hp, pHp: p.hp, pHand: h(p), cardPos: get.position(sp) };
		return;
	}
	throw Error("no case");
}

// =====================================================================================
// Question 03  锁渡 — hidden scenarios
// =====================================================================================
async function q03Hidden(j) {
	resetBase();
	p.addSkill(ID);
	const label = c => get.name(c) + ":" + get.suit(c) + get.number(c);
	async function inTurn(fn) {
		addProbe(a, { player: "phaseZhunbeiBegin" }, async function () {
			await fn();
		});
		await runTurn(a, ["phaseZhunbei"]);
	}

	if (j === 1) {
		// H01 一名其他角色对自己造成两点伤害，允许发动
		const sp = mk("sha", "spade", 7);
		await p.gain([sp], "gain2");
		const calls = [];
		const rc = countCalls(p, "chooseCard", calls);
		const restore = patchChoose(p, "chooseCard", card => (card === sp ? 100 : -1));
		try {
			await inTurn(async () => {
				await a.damage(2, a);
			});
		} finally {
			restore();
			rc();
		}
		__out.actual = { aHp: a.hp, pHp: p.hp, pHand: h(p), cardPos: get.position(sp), chooseCardCalls: calls.length };
		return;
	}
	if (j === 2) {
		// H02 同回合不同角色先后受伤，仅第一次成功
		const sp = mk("sha", "spade", 7);
		const cl = mk("tao", "club", 6);
		await p.gain([sp, cl], "gain2");
		const calls = [];
		const rc = countCalls(p, "chooseCard", calls);
		const restore = patchChoose(p, "chooseCard", card => (card === sp ? 100 : card === cl ? 50 : -1));
		try {
			await inTurn(async () => {
				await a.damage(2, c);
				await b.damage(2, c);
			});
		} finally {
			restore();
			rc();
		}
		__out.actual = {
			aHp: a.hp,
			bHp: b.hp,
			pHp: p.hp,
			pHand: h(p),
			chooseCardCalls: calls.length,
			clubStillInHand: p.getCards("h").includes(cl),
			spPos: get.position(sp),
		};
		return;
	}
	if (j === 3) {
		// H03 己方一点体力支付代价进入濒死，救回仍在场则按梅花摸一
		p.hp = 1;
		p.update();
		const club = mk("tao", "club", 6);
		const drawn = mk("tao", "heart", 9);
		setPile([drawn, mk("shan", "spade", 1), mk("shan", "heart", 2), mk("shan", "club", 3), mk("shan", "diamond", 4)]);
		await p.gain([club], "gain2");
		let dyingSeen = 0;
		addProbe(a, { global: "dying" }, async function (event, trigger, player) {
			if (trigger.player === p) {
				dyingSeen++;
				await p.recover(1);
			}
		});
		const restore = patchChoose(p, "chooseCard", card => (card === club ? 100 : -1));
		try {
			await inTurn(async () => {
				await a.damage(2, b);
			});
		} finally {
			restore();
		}
		__out.actual = {
			aHp: a.hp,
			pHp: p.hp,
			pHand: h(p),
			dyingSeen,
			gotDrawn: p.getCards("h").includes(drawn),
			clubPos: get.position(club),
			pAlive: p.isIn(),
			top: label(pileTop()[0]),
		};
		return;
	}
	if (j === 4) {
		// H04 进入相同角色的额外回合重新计次，自己失去体力不触发受伤技
		p.hp = 4;
		p.update();
		a.hp = 4;
		a.update();
		const sp1 = mk("sha", "spade", 7);
		const sp2 = mk("sha", "spade", 8);
		await p.gain([sp1, sp2], "gain2");
		const calls = [];
		const rc = countCalls(p, "chooseCard", calls);
		await p.loseHp(1);
		const afterLoseHp = { pHp: p.hp, aHp: a.hp, calls: calls.length, damageHistory: p.getHistory("damage").length };
		const snaps = [];
		let turn = 0;
		addProbe(a, { player: "phaseZhunbeiBegin" }, async function () {
			turn++;
			const restore = patchChoose(p, "chooseCard", card => (card === sp1 || card === sp2 ? 100 : -1));
			try {
				await a.damage(2, b);
			} finally {
				restore();
			}
			snaps.push({ turn, aHp: a.hp, pHp: p.hp, pHand: h(p), calls: calls.length });
			__out.evidence["used" + turn] = p.hasSkill("pts_lab_03_used");
		});
		await runTurn(a, ["phaseZhunbei"]);
		const afterTurn1 = { aHp: a.hp, pHp: p.hp, pHand: h(p), calls: calls.length };
		__out.evidence.usedAfterTurn1 = p.hasSkill("pts_lab_03_used");
		await runTurn(a, ["phaseZhunbei"]);
		const afterTurn2 = { aHp: a.hp, pHp: p.hp, pHand: h(p), calls: calls.length };
		__out.evidence.usedAfterTurn2 = p.hasSkill("pts_lab_03_used");
		rc();
		__out.actual = { afterLoseHp, snaps, afterTurn1, afterTurn2 };
		return;
	}
	throw Error("no case");
}
