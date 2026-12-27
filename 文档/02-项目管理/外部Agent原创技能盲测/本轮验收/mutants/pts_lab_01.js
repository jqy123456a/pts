skill = {
	enable: "phaseUse",
	filter(event, player) {
		if (player.hasSkill("pts_lab_01_used")) return false;
		const others = game.filterPlayer((current) => current !== player);
		return others.length >= 2 && others.some((current) => current.countCards("h") > 0);
	},
	selectTarget: 2,
	multitarget: true,
	filterTarget(card, player, target) {
		if (target === player) return false;
		if (ui.selected.targets.length === 0) return target.countCards("h") >= 0;
		return !ui.selected.targets.includes(target);
	},
	ai: {
		order: 7,
		result: {
			target(player, target) {
				return target.countCards("h") > 0 ? 1 : 0.5;
			},
		},
	},
	async content(event, trigger, player) {
		const targets = event.targets || [];
		if (targets.length < 2) return;
		const jia = targets[0];
		const yi = targets[1];
		if (!jia || !yi || jia === yi || jia === player || yi === player) return;
		if (!jia.isIn() || !yi.isIn()) return;
		if (!jia.countCards("h")) return;

		const chosen = await jia
			.chooseCard({
				position: "h",
				forced: true,
				prompt: `徙烽：请选择一张手牌交给${get.translation(yi)}`,
				ai(card) {
					return 8 - get.value(card);
				},
			})
			.forResult();
		if (!chosen?.bool || !chosen.cards?.length) return;
		const card = chosen.cards[0];
		// 交牌前任一目标离场：终止且不占次数
		if (!jia.isIn() || !yi.isIn()) return;
		if (!jia.getCards("h").includes(card)) return;

		await jia.give([card], yi);
		// 以实际完成交牌为计次点
		if (jia.getCards("h").includes(card)) return;
		player.addTempSkill("pts_lab_01_used", "phaseUseEnd");

		const color = get.color(card);
		if (color === "red") {
			// 你摸一张，再由甲选择是否回复一点体力
			if (player.isIn()) await player.draw();
			if (jia.isIn() && jia.isDamaged()) {
				const answer = await jia
					.chooseBool("徙烽：是否回复1点体力？")
					.set("choice", true)
					.set("ai", () => true)
					.forResult();
				if (answer?.bool && jia.isIn() && jia.isDamaged()) await jia.recover();
			}
		} else if (color === "black") {
			// 乙必须弃一张可弃的手牌，可以弃刚获得的牌
			if (!yi.isIn()) return;
			const discardable = yi
				.getCards("h")
				.filter((card2) => lib.filter.cardDiscardable(card2, yi, "pts_lab_01"));
			if (!discardable.length) {
				await yi.loseHp();
				return;
			}
			const res = await yi
				.chooseCard({
					position: "h",
					forced: true,
					prompt: "徙烽：请弃置一张手牌",
					filterCard(card2) {
						return lib.filter.cardDiscardable(card2, yi, "pts_lab_01");
					},
					ai(card2) {
						return 8 - get.value(card2);
					},
				})
				.forResult();
			if (res?.bool && res.cards?.length) {
				const pick = res.cards[0];
				if (yi.getCards("h").includes(pick) && lib.filter.cardDiscardable(pick, yi, "pts_lab_01")) {
					await yi.discard([pick]);
				}
			}
		}
	},
	subSkill: {
		used: {
			charlotte: true,
			onremove: true,
		},
	},
};
