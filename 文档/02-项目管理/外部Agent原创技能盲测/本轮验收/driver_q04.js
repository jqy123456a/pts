// =====================================================================================
// Question 04  沉璧
// =====================================================================================
async function q04(j, split) {
	if (split === "hidden") return q04Hidden(j);
	resetBase();
	p.addSkill(ID);
	const label = c => get.name(c) + ":" + get.suit(c) + get.number(c);
	const summarize = res => {
		const r = res || {};
		return {
			bool: !!r.bool,
			skill: r.skill || null,
			cardName: r.card ? get.name(r.card) : null,
			cardSuit: r.card ? get.suit(r.card) : null,
			cardNumber: r.card ? get.number(r.card) : null,
			cards: (r.cards || []).map(label),
		};
	};

	if (j === 1) {
		// P01 装备区红牌响应闪
		const eq = mk("bagua", "heart", 9);
		await p.equip(eq);
		const res = await p.chooseToRespond({ name: "shan" }).forResult();
		__out.actual = {
			...summarize(res),
			handCount: h(p),
			eCount: p.countCards("e"),
			eqPos: get.position(eq),
		};
		return;
	}
	if (j === 2) {
		// P02 手牌黑装备响应杀
		const eq = mk("bagua", "spade", 6);
		await p.gain([eq], "gain2");
		const res = await p.chooseToRespond({ name: "sha" }).forResult();
		__out.actual = {
			...summarize(res),
			handCount: h(p),
			eCount: p.countCards("e"),
			eqPos: get.position(eq),
		};
		return;
	}
	if (j === 3) {
		// P03 红装备在手不能转闪
		const eq = mk("bagua", "heart", 5);
		await p.gain([eq], "gain2");
		const res = await p.chooseToRespond({ name: "shan" }).forResult();
		__out.actual = {
			...summarize(res),
			handCount: h(p),
			eCount: p.countCards("e"),
			eqPos: get.position(eq),
		};
		return;
	}
	if (j === 4) {
		// P04 黑装备在装备区不能转杀
		const eq = mk("bagua", "spade", 6);
		await p.equip(eq);
		const res = await p.chooseToRespond({ name: "sha" }).forResult();
		__out.actual = {
			...summarize(res),
			handCount: h(p),
			eCount: p.countCards("e"),
			eqPos: get.position(eq),
		};
		return;
	}
	if (j === 5) {
		// P05 己方回合不可转 (run a real turn for p; the conversion is asked during that turn)
		const eq = mk("bagua", "heart", 5);
		await p.equip(eq);
		let res = null;
		addProbe(p, { player: "phaseZhunbeiBegin" }, async function () {
			res = await p.chooseToRespond({ name: "shan" }).forResult();
		});
		await runTurn(p, ["phaseZhunbei"]);
		__out.actual = {
			...summarize(res),
			handCount: h(p),
			eCount: p.countCards("e"),
			eqPos: get.position(eq),
		};
		return;
	}
	if (j === 6) {
		// P06 主动出杀入口不可用
		const blackEq = mk("bagua", "spade", 6);
		const redEq = mk("bagua", "heart", 5);
		await p.gain([blackEq], "gain2");
		await p.equip(redEq);
		__out.actual = {
			shaActive: skillAvailable(p, "pts_lab_04_sha"),
			shanActive: skillAvailable(p, "pts_lab_04_shan"),
			mainActive: skillAvailable(p),
			handCount: h(p),
			eCount: p.countCards("e"),
		};
		return;
	}
	if (j === 7) {
		// P07 点数5成功后补一
		const eq = mk("bagua", "heart", 5);
		const drawn = mk("tao", "heart", 9);
		setPile([drawn, mk("shan", "spade", 1), mk("shan", "heart", 2), mk("shan", "club", 3), mk("shan", "diamond", 4)]);
		await p.equip(eq);
		const res = await p.chooseToRespond({ name: "shan" }).forResult();
		__out.actual = {
			...summarize(res),
			handCount: h(p),
			gotDrawn: p.getCards("h").includes(drawn),
			eCount: p.countCards("e"),
			eqPos: get.position(eq),
			top: label(pileTop()[0]),
			topN: pileTop().length,
		};
		return;
	}
	if (j === 8) {
		// P08 点数6不补
		const eq = mk("bagua", "heart", 6);
		const drawn = mk("tao", "heart", 9);
		setPile([drawn, mk("shan", "spade", 1), mk("shan", "heart", 2), mk("shan", "club", 3), mk("shan", "diamond", 4)]);
		await p.equip(eq);
		const res = await p.chooseToRespond({ name: "shan" }).forResult();
		__out.actual = {
			...summarize(res),
			handCount: h(p),
			gotDrawn: p.getCards("h").includes(drawn),
			eCount: p.countCards("e"),
			eqPos: get.position(eq),
			top: label(pileTop()[0]),
			topN: pileTop().length,
		};
		return;
	}
	throw Error("no case");
}

// =====================================================================================
// Question 04  沉璧 — hidden scenarios
// =====================================================================================
async function q04Hidden(j) {
	resetBase();
	p.addSkill(ID);
	const label = c => get.name(c) + ":" + get.suit(c) + get.number(c);
	const countE = () => p.countCards("e");
	const aiFor = target => item => (item === target ? 100 : -1);

	if (j === 1) {
		// H01 同一回合依次转杀和闪各一次，第二次同类被拒
		const bh1 = mk("zhuge", "spade", 7);
		const bh2 = mk("chitu", "club", 6);
		const re1 = mk("bagua", "heart", 7);
		const re2 = mk("qinggang", "diamond", 8);
		await p.gain([bh1, bh2], "gain2");
		await p.equip(re1);
		await p.equip(re2);
		const snap = {};
		addProbe(a, { player: "phaseZhunbeiBegin" }, async function () {
			let r = await p.chooseToRespond({ name: "sha" }, aiFor("pts_lab_04_sha")).forResult();
			snap.sha1 = { bool: !!r.bool, skill: r.skill || null, cardsValid: (r.cards || []).length === 1 && (r.cards[0] === bh1 || r.cards[0] === bh2) };
			snap.afterSha1 = { h: h(p), e: countE() };
			r = await p.chooseToRespond({ name: "shan" }, aiFor("pts_lab_04_shan")).forResult();
			snap.shan1 = { bool: !!r.bool, skill: r.skill || null, cardsValid: (r.cards || []).length === 1 && (r.cards[0] === re1 || r.cards[0] === re2) };
			snap.afterShan1 = { h: h(p), e: countE() };
			r = await p.chooseToRespond({ name: "sha" }, aiFor("pts_lab_04_sha")).forResult();
			snap.sha2 = { bool: !!r.bool, skill: r.skill || null };
			r = await p.chooseToRespond({ name: "shan" }, aiFor("pts_lab_04_shan")).forResult();
			snap.shan2 = { bool: !!r.bool, skill: r.skill || null };
			snap.afterAll = { h: h(p), e: countE() };
		});
		await runTurn(a, ["phaseZhunbei"]);
		snap.afterTurn = { h: h(p), e: countE() };
		__out.actual = snap;
		return;
	}
	if (j === 2) {
		// H02 普通闪先打出后仍可转闪
		const nativeShan = mk("shan", "diamond", 2);
		const re = mk("bagua", "heart", 7);
		await p.gain([nativeShan], "gain2");
		await p.equip(re);
		const snap = {};
		addProbe(a, { player: "phaseZhunbeiBegin" }, async function () {
			await p.respond([nativeShan], nativeShan);
			snap.afterNormal = { h: h(p), e: countE(), shanPos: get.position(nativeShan), rePos: get.position(re) };
			const r = await p.chooseToRespond({ name: "shan" }, aiFor("pts_lab_04_shan")).forResult();
			snap.conv = { bool: !!r.bool, skill: r.skill || null, cardsValid: (r.cards || []).length === 1 && r.cards[0] === re };
			snap.afterConv = { h: h(p), e: countE(), rePos: get.position(re) };
		});
		await runTurn(a, ["phaseZhunbei"]);
		__out.actual = snap;
		return;
	}
	if (j === 3) {
		// H03 取消后重试，原装备仍在且只在成功时离开一次
		const re = mk("bagua", "heart", 7);
		await p.equip(re);
		const snap = {};
		addProbe(a, { player: "phaseZhunbeiBegin" }, async function () {
			let r = await p.chooseToRespond({ name: "shan" }, () => -1).forResult();
			snap.cancel = { bool: !!r.bool };
			snap.afterCancel = { h: h(p), e: countE(), eqPos: get.position(re) };
			r = await p.chooseToRespond({ name: "shan" }, aiFor("pts_lab_04_shan")).forResult();
			snap.retry = { bool: !!r.bool, skill: r.skill || null, cardsValid: (r.cards || []).length === 1 && r.cards[0] === re };
			snap.afterSuccess = { h: h(p), e: countE(), eqPos: get.position(re) };
		});
		await runTurn(a, ["phaseZhunbei"]);
		__out.actual = snap;
		return;
	}
	if (j === 4) {
		// H04 额外回合开始次数刷新，核对打出记录中的花色点数及原实体
		const re1 = mk("bagua", "heart", 7);
		const re2 = mk("qinggang", "diamond", 8);
		await p.equip(re1);
		await p.equip(re2);
		const snaps = [];
		const origKeys = [];
		let turnNo = 0;
		addProbe(a, { player: "phaseZhunbeiBegin" }, async function () {
			turnNo++;
			const r = await p.chooseToRespond({ name: "shan" }, aiFor("pts_lab_04_shan")).forResult();
			const recs = p.getHistory("respond");
			const last = recs[recs.length - 1];
			const orig = last && last.cards && last.cards[0];
			origKeys.push(orig === re1 ? "re1" : orig === re2 ? "re2" : null);
			snaps.push({
				ok: !!r.bool,
				skill: r.skill || null,
				recSkill: last ? last.skill || null : null,
				recCardName: last && last.card ? get.name(last.card) : null,
				recSuitMatchesOrig: !!(last && last.card && orig && get.suit(last.card) === get.suit(orig)),
				recNumMatchesOrig: !!(last && last.card && orig && get.number(last.card) === get.number(orig)),
				recOrigIsOurEquip: orig === re1 || orig === re2,
			});
		});
		await runTurn(a, ["phaseZhunbei"]);
		const afterTurn1 = { h: h(p), e: countE() };
		await runTurn(a, ["phaseZhunbei"]);
		const afterTurn2 = { h: h(p), e: countE() };
		__out.actual = {
			snaps,
			afterTurn1,
			afterTurn2,
			origDistinct: snaps.length === 2 && origKeys[0] !== origKeys[1] && origKeys[0] !== null,
		};
		return;
	}
	throw Error("no case");
}
