skill = {
	trigger: { global: "damageBegin4" },
	filter(event, player) {
		if (!event.player || event.player === player) return false;
		if (!event.source || event.source === player) return false;
		if (!(event.num >= 2)) return false;
		if (event.cancelled) return false;
		if (player.hasSkill("pts_lab_03_used")) return false;
		return (
			player.countCards(
				"h",
				(card) => get.color(card, player) === "black" && lib.filter.cardDiscardable(card, player, "pts_lab_03")
			) > 0
		);
	},
	async cost(event, trigger, player) {
		const result = await player
			.chooseCard({
				position: "h",
				prompt: `锁渡：是否弃置一张黑色手牌，令${get.translation(trigger.player)}即将受到的伤害-1，然后你失去1点体力？`,
				filterCard(card) {
					return get.color(card, player) === "black" && lib.filter.cardDiscardable(card, player, "pts_lab_03");
				},
				ai(card) {
					const base = get.attitude(player, trigger.player) > 0 ? 12 : 3;
					return base - get.value(card);
				},
			})
			.forResult();
		if (result?.bool && result.cards?.length) {
			event.result = { bool: true, cards: result.cards };
		}
	},
	async content(event, trigger, player) {
		const card = event.cards?.[0];
		if (!card) return;
		if (!player.getCards("h").includes(card)) return;
		if (get.color(card, player) !== "black") return;
		if (!lib.filter.cardDiscardable(card, player, "pts_lab_03")) return;
		const suit = get.suit(card);
		await player.discard([card]);
		if (player.getCards("h").includes(card)) return;
		// 代价支付成功即计次
		player.addTempSkill("pts_lab_03_used");
		// 伤害减少1点，然后完成失去体力与摸牌，最后才继续原伤害
		trigger.num -= 1;
		if (player.isIn()) {
			await player.loseHp();
			if (suit === "diamond" && player.isIn()) await player.draw();
		}
	},
	group: ["pts_lab_03_reset"],
	subSkill: {
		used: {
			charlotte: true,
			onremove: true,
		},
		reset: {
			trigger: { global: "phaseEnd" },
			forced: true,
			popup: false,
			filter(event, player) {
				return player.hasSkill("pts_lab_03_used");
			},
			content(event, trigger, player) {
				player.removeSkill("pts_lab_03_used");
			},
		},
	},
};
