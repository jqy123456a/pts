skill = {
	trigger: { player: "phaseDrawBegin1" },
	filter(event, player) {
		return !event.numFixed;
	},
	async cost(event, trigger, player) {
		const answer = await player
			.chooseBool("砚潮：是否放弃此阶段的正常摸牌，改为亮出牌堆顶至多四张牌？")
			.set("choice", true)
			.set("ai", () => true)
			.forResult();
		if (answer?.bool) event.result = { bool: true };
	},
	async content(event, trigger, player) {
		// 放弃此阶段的正常摸牌
		trigger.changeToZero();
		const cards = get.cards(4);
		if (!cards.length) return;
		await game.cardsGotoOrdering(cards);
		await player.showCards(cards);

		const suits = new Set(cards.map((card) => get.suit(card, player)));
		let gained;
		if (suits.size >= 2) {
			// 存在合法牌对：必须选择两张花色不同的牌
			const res = await player
				.chooseButton({
					createDialog: ["砚潮：选择两张花色不同的牌获得", cards],
					forced: true,
					selectButton: 2,
					filterButton(button) {
						if (ui.selected.buttons.length === 0) return true;
						return get.suit(button.link, player) !== get.suit(ui.selected.buttons[0].link, player);
					},
					ai(button) {
						return get.value(button.link, player);
					},
				})
				.forResult();
			if (!res?.bool || res.links?.length !== 2) return;
			gained = res.links.slice();
		} else {
			// 不存在合法牌对：获得其中点数最小的一张，同点由你选
			let min = Infinity;
			for (const card of cards) {
				const num = get.number(card, player);
				if (num < min) min = num;
			}
			const lowest = cards.filter((card) => get.number(card, player) === min);
			if (lowest.length === 1) {
				gained = [lowest[0]];
			} else {
				const res = await player
					.chooseButton({
						createDialog: ["砚潮：选择获得其中一张点数最小的牌", lowest],
						forced: true,
						selectButton: 1,
						ai(button) {
							return get.value(button.link, player);
						},
					})
					.forResult();
				if (!res?.bool || !res.links?.length) return;
				gained = [res.links[0]];
			}
		}
		if (!gained?.length) return;

		await player.gain({ cards: gained, animate: "gain2" });
		const got = gained.filter((card) => player.getCards("h").includes(card));

		// 其余牌由你任意排序放回牌堆顶
		const rest = cards.filter((card) => !gained.includes(card));
		if (rest.length) await lib.skill.pts_lab_02.pts02Arrange(player, rest);

		// 实际获得的两张牌点数之和恰好为 13：回置完毕后才可指定其他角色摸一张
		if (got.length === 2 && get.number(got[0], player) + get.number(got[1], player) === 13) {
			const ans = await player
				.chooseTarget({
					prompt: "砚潮：你可以指定一名其他角色摸一张牌",
					filterTarget: (card, p, target) => target !== p,
					ai(target) {
						return get.attitude(player, target) > 0 ? 1 : 0;
					},
				})
				.forResult();
			const target = ans?.bool ? ans.targets?.[0] : null;
			if (target && target.isIn()) await target.draw();
		}
	},
	async pts02Arrange(player, rest) {
		// 逐张点选“下一张置于牌堆顶的牌”，实现任意排序
		const pool = rest.slice();
		const ordered = [];
		while (pool.length > 1) {
			const res = await player
				.chooseButton({
					createDialog: ["砚潮：选择下一张置于牌堆顶的牌", pool],
					forced: true,
					selectButton: 1,
					ai(button) {
						return get.value(button.link, player);
					},
				})
				.forResult();
			if (!res?.bool || !res.links?.length) break;
			const pick = res.links[0];
			const idx = pool.indexOf(pick);
			if (idx < 0) continue;
			ordered.push(pick);
			pool.splice(idx, 1);
		}
		ordered.push(...pool);
		for (let i = ordered.length - 1; i >= 0; i--) {
			ui.cardPile.insertBefore(ordered[i], ui.cardPile.firstChild);
		}
		game.log(player, "将", get.translation(ordered), "置于牌堆顶");
		return ordered;
	},
};
