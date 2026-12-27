skill = {
	trigger: { global: "judgeEnd" },
	filter(event, player) {
		if (player.hasSkill("pts_lab_08_used")) return false;
		const card = lib.skill.pts_lab_08.pts08JudgeCard(event);
		if (!card) return false;
		if (get.color(card) !== "black") return false;
		if (!lib.skill.pts_lab_08.pts08Available(card)) return false;
		return (
			player.countCards(
				"h",
				(c) => get.color(c, player) === "red" && lib.filter.cardDiscardable(c, player, "pts_lab_08")
			) > 0
		);
	},
	async cost(event, trigger, player) {
		const card = lib.skill.pts_lab_08.pts08JudgeCard(trigger);
		if (!card) return;
		const result = await player
			.chooseCard({
				position: "h",
				prompt: `返照：是否弃置一张红色手牌，获得${get.translation(card)}？`,
				filterCard(c) {
					return get.color(c, player) === "red" && lib.filter.cardDiscardable(c, player, "pts_lab_08");
				},
				ai(c) {
					return 9 - get.value(c);
				},
			})
			.forResult();
		if (result?.bool && result.cards?.length) {
			event.result = { bool: true, cards: result.cards };
		}
	},
	async content(event, trigger, player) {
		const pay = event.cards?.[0];
		const judgeCard = lib.skill.pts_lab_08.pts08JudgeCard(trigger);
		if (!pay || !judgeCard) return;
		if (!player.getCards("h").includes(pay)) return;
		if (get.color(pay, player) !== "red") return;
		if (!lib.filter.cardDiscardable(pay, player, "pts_lab_08")) return;
		await player.discard([pay]);
		// 支付后若该牌已被其他效果移走：不追取、不退代价、不赠摸、不计次
		if (!lib.skill.pts_lab_08.pts08Available(judgeCard)) return;
		await player.gain(judgeCard, "gain2");
		// 只在成功获得判定牌后计次
		if (!player.getCards("h").includes(judgeCard)) return;
		player.addTempSkill("pts_lab_08_used");
		const judgePlayer = trigger.player;
		if (judgePlayer && judgePlayer !== player && judgePlayer.isIn() && get.suit(judgeCard) === "spade") {
			await judgePlayer.draw();
		}
	},
	pts08JudgeCard(event) {
		if (!event) return null;
		if (event.result && event.result.card) return event.result.card;
		if (event.judgeResult && event.judgeResult.card) return event.judgeResult.card;
		return event.card || null;
	},
	pts08Available(card) {
		if (!card) return false;
		if (ui.discardPile?.contains?.(card)) return true;
		if (ui.ordering?.contains?.(card)) return true;
		const pos = get.position(card, true);
		if (pos === "d" || pos === "o") return true;
		// 手牌/装备/判定/武将牌上/牌堆中的牌视为已被移走
		if (pos === "h" || pos === "e" || pos === "j" || pos === "x" || pos === "c") return false;
		// 仍在处理区但未被任何角色持有的实体
		return !get.owner(card);
	},
	group: ["pts_lab_08_reset"],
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
				return player.hasSkill("pts_lab_08_used");
			},
			content(event, trigger, player) {
				player.removeSkill("pts_lab_08_used");
			},
		},
	},
};
