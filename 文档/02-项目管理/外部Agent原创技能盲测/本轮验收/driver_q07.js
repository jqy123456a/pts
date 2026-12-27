// =====================================================================================
// Question 07  霜简
// =====================================================================================
async function q07(j, split) {
	if (split === "hidden") return q07Hidden(j);
	resetBase();
	p.addSkill(ID);

	// Number of distinct suits currently recorded (candidate stores them as an array).
	const recorded = () => {
		const v = p.storage.pts_lab_07_suits;
		return Array.isArray(v) ? v.length : 0;
	};
	// Really "打出" (respond) a basic card while it is not p's own turn.
	const respondOut = async card => {
		_status.currentPhase = a;
		try {
			await p.respond([card], card);
		} finally {
			delete _status.currentPhase;
		}
	};
	const basic3 = () => [mk("sha", "spade", 7), mk("shan", "heart", 2), mk("tao", "club", 9)];
	// Three different suits actually responded outside p's turn -> next 准备阶段 awakens.
	const awakenNow = async () => {
		const cs = basic3();
		await p.gain(cs, "gain2");
		_status.currentPhase = a;
		try {
			for (const c of cs) await p.respond([c], c);
		} finally {
			delete _status.currentPhase;
		}
		await runTurn(p, ["phaseZhunbei"]);
	};

	if (j === 1) {
		// P01 两种花色不觉醒
		const s1 = mk("sha", "spade", 7);
		const h1 = mk("shan", "heart", 2);
		await p.gain([s1, h1], "gain2");
		await respondOut(s1);
		await respondOut(h1);
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			recorded: recorded(),
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
		};
		return;
	}
	if (j === 2) {
		// P02 重复花色只记一次
		const s1 = mk("sha", "spade", 7);
		const s2 = mk("shan", "spade", 8);
		const h1 = mk("tao", "heart", 2);
		await p.gain([s1, s2, h1], "gain2");
		await respondOut(s1);
		await respondOut(s2);
		await respondOut(h1);
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			recorded: recorded(),
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
		};
		return;
	}
	if (j === 3) {
		// P03 三种花色在下次准备阶段觉醒
		const cs = basic3();
		await p.gain(cs, "gain2");
		_status.currentPhase = a;
		try {
			for (const c of cs) await p.respond([c], c);
		} finally {
			delete _status.currentPhase;
		}
		const recordedBeforePrep = recorded();
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			recordedBeforePrep,
			recorded: recorded(),
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
		};
		return;
	}
	if (j === 4) {
		// P04 非基本牌不记
		const c1 = mk("wuxie", "spade", 11);
		const c2 = mk("guohe", "heart", 3);
		const c3 = mk("bagua", "club", 2);
		await p.gain([c1, c2, c3], "gain2");
		await respondOut(c1);
		await respondOut(c2);
		await respondOut(c3);
		const recNow = recorded();
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			recordedAfterResponses: recNow,
			recorded: recorded(),
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
		};
		return;
	}
	if (j === 5) {
		// P05 自己回合打出不记
		const cs = basic3();
		await p.gain(cs, "gain2");
		_status.currentPhase = p;
		try {
			for (const c of cs) await p.respond([c], c);
		} finally {
			delete _status.currentPhase;
		}
		const recNow = recorded();
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			recordedAfterResponses: recNow,
			recorded: recorded(),
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
		};
		return;
	}
	if (j === 6) {
		// P06 使用基本牌不记
		const cs = [mk("sha", "spade", 7), mk("sha", "heart", 8), mk("sha", "club", 9)];
		await p.gain(cs, "gain2");
		a.maxHp = 10;
		a.hp = 10;
		a.update();
		_status.currentPhase = a;
		try {
			for (const c of cs) await p.useCard(c, [a]);
		} finally {
			delete _status.currentPhase;
		}
		const recNow = recorded();
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			recordedAfterUses: recNow,
			recorded: recorded(),
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
			aHp: a.hp,
		};
		return;
	}
	if (j === 7) {
		// P07 觉醒后黑色基本牌补一
		await awakenNow();
		const top = mk("tao", "diamond", 1);
		setPile([top, ...pileTop()]);
		const bs = mk("sha", "spade", 5);
		await p.gain([bs], "gain2");
		const handBefore = h(p);
		_status.currentPhase = a;
		try {
			await p.respond([bs], bs);
		} finally {
			delete _status.currentPhase;
		}
		__out.actual = {
			handBefore,
			handAfter: h(p),
			maxHp: p.maxHp,
			hp: p.hp,
			drewTop: p.getCards("h").includes(top),
			recorded: recorded(),
		};
		return;
	}
	if (j === 8) {
		// P08 觉醒后红色基本牌不补
		await awakenNow();
		const top = mk("tao", "diamond", 1);
		setPile([top, ...pileTop()]);
		const rs = mk("shan", "heart", 6);
		await p.gain([rs], "gain2");
		const handBefore = h(p);
		_status.currentPhase = a;
		try {
			await p.respond([rs], rs);
		} finally {
			delete _status.currentPhase;
		}
		__out.actual = {
			handBefore,
			handAfter: h(p),
			maxHp: p.maxHp,
			hp: p.hp,
			drewTop: p.getCards("h").includes(top),
			recorded: recorded(),
		};
		return;
	}
	throw Error("no case");
}

// ===================== hidden =====================
async function q07Hidden(j) {
	resetBase();
	p.addSkill(ID);

	const recorded = () => {
		const v = p.storage.pts_lab_07_suits;
		return Array.isArray(v) ? v.length : 0;
	};
	const basic3 = () => [mk("sha", "spade", 7), mk("shan", "heart", 2), mk("tao", "club", 9)];
	const respondOut = async card => {
		_status.currentPhase = a;
		try {
			await p.respond([card], card);
		} finally {
			delete _status.currentPhase;
		}
	};
	const awakenNow = async () => {
		const cs = basic3();
		await p.gain(cs, "gain2");
		_status.currentPhase = a;
		try {
			for (const c of cs) await p.respond([c], c);
		} finally {
			delete _status.currentPhase;
		}
		await runTurn(p, ["phaseZhunbei"]);
	};

	if (j === 1) {
		// H01 第三种花色刚出现时不得立即觉醒
		const cs = basic3();
		await p.gain(cs, "gain2");
		_status.currentPhase = a;
		try {
			for (const c of cs) await p.respond([c], c);
		} finally {
			delete _status.currentPhase;
		}
		const maxHpAfterThird = p.maxHp;
		const handAfterThird = h(p);
		const recordedAfterThird = recorded();
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			maxHpAfterThird,
			handAfterThird,
			recordedAfterThird,
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
			recorded: recorded(),
		};
		return;
	}
	if (j === 2) {
		// H02 上限为1时保留记录，恢复到2后下个准备阶段可觉醒
		const cs = basic3();
		await p.gain(cs, "gain2");
		_status.currentPhase = a;
		try {
			for (const c of cs) await p.respond([c], c);
		} finally {
			delete _status.currentPhase;
		}
		p.maxHp = 1;
		p.hp = 1;
		p.update();
		await runTurn(p, ["phaseZhunbei"]);
		const maxHpAfterLow = p.maxHp;
		const hpAfterLow = p.hp;
		const handAfterLow = h(p);
		const recordedAfterLow = recorded();
		p.maxHp = 2;
		p.update();
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			maxHpAfterLow,
			hpAfterLow,
			handAfterLow,
			recordedAfterLow,
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
			recorded: recorded(),
		};
		return;
	}
	if (j === 3) {
		// H03 同一回合先红后黑再黑只补一，下一实际回合重新计次
		await awakenNow();
		const r = mk("shan", "heart", 6);
		const b1 = mk("sha", "spade", 5);
		const b2 = mk("sha", "club", 5);
		await p.gain([r, b1, b2], "gain2");
		let handAfterRed = null;
		let handAfterFirstBlack = null;
		let handAfterSecondBlack = null;
		_status.currentPhase = a;
		try {
			await p.respond([r], r);
			handAfterRed = h(p);
			await p.respond([b1], b1);
			handAfterFirstBlack = h(p);
			await p.respond([b2], b2);
			handAfterSecondBlack = h(p);
		} finally {
			delete _status.currentPhase;
		}
		// close that actual turn (phaseEnd resets the per-turn gate)
		await runTurn(a, ["phaseZhunbei"]);
		const b3 = mk("sha", "spade", 9);
		await p.gain([b3], "gain2");
		_status.currentPhase = b;
		try {
			await p.respond([b3], b3);
		} finally {
			delete _status.currentPhase;
		}
		__out.actual = {
			handAfterRed,
			handAfterFirstBlack,
			handAfterSecondBlack,
			handAfterNextTurnBlack: h(p),
			maxHp: p.maxHp,
			hp: p.hp,
		};
		return;
	}
	if (j === 4) {
		// H04 准备阶段跳过不觉醒，已觉醒后再进准备阶段不重复减上限
		const cs = basic3();
		await p.gain(cs, "gain2");
		_status.currentPhase = a;
		try {
			for (const c of cs) await p.respond([c], c);
		} finally {
			delete _status.currentPhase;
		}
		p.skipList.push("phaseZhunbei");
		await runTurn(p, ["phaseZhunbei"]);
		const afterSkipMaxHp = p.maxHp;
		const afterSkipRecorded = recorded();
		const afterSkipHand = h(p);
		await runTurn(p, ["phaseZhunbei"]);
		const afterAwakenMaxHp = p.maxHp;
		const afterAwakenHand = h(p);
		const afterAwakenRecorded = recorded();
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			afterSkipMaxHp,
			afterSkipRecorded,
			afterSkipHand,
			afterAwakenMaxHp,
			afterAwakenHand,
			afterAwakenRecorded,
			maxHp: p.maxHp,
			hp: p.hp,
			hand: h(p),
			recorded: recorded(),
		};
		return;
	}
	throw Error("no hidden case");
}
