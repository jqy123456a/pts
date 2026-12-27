skill = {
	limited: true,
	enable: "phaseUse",
	multitarget: true,
	multiline: true,
	selectTarget: [1, 2],
	filter(event, player) {
		if (player.storage.pts_lab_06_used) return false;
		if (!player.isDamaged()) return false;
		if (!player.getCards("h").some((card) => lib.filter.cardDiscardable(card, player, "pts_lab_06"))) return false;
		return game.hasPlayer((current) => current !== player);
	},
	filterTarget(card, player, target) {
		return target !== player;
	},
	ai: {
		order: 8,
		result: {
			target(player, target) {
				return 1;
			},
		},
	},
	async content(event, trigger, player) {
		const targets = (event.targets || []).slice();
		// 先弃置所有可弃置的手牌，记实际弃置数 X
		const discardable = player
			.getCards("h")
			.filter((card) => lib.filter.cardDiscardable(card, player, "pts_lab_06"));
		if (!discardable.length) return;
		await player.discard(discardable);
		const X = discardable.length;
		if (X < 1) return;
		// 至少弃一张才消耗限定技
		player.storage.pts_lab_06_used = true;
		player.awakenSkill("pts_lab_06");

		let recovered = false;
		for (const target of targets) {
			if (!target.isIn()) continue;
			if (target.isHealthy()) {
				// 满体力只能摸牌
				await target.draw();
				continue;
			}
			const result = await target
				.chooseControl({
					controls: ["draw", "recover"],
					choiceList: ["摸一张牌", "回复一点体力"],
					prompt: "烽赦：请选择摸一张牌或回复一点体力",
					ai() {
						return target.hp < target.maxHp ? "recover" : "draw";
					},
				})
				.forResult();
			if (result?.control === "recover") {
				const hp = target.hp;
				await target.recover();
				if (target.hp > hp) recovered = true;
			} else {
				await target.draw();
			}
		}
		if (recovered && X >= 2) {
			if (player.isIn()) await player.recover();
		} else if (player.isIn()) {
			await player.draw();
		}
	},
};
