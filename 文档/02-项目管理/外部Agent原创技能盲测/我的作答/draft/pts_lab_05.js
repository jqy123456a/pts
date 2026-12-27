skill = {
	trigger: { player: "phaseJieshuBegin" },
	mark: true,
	marktext: "契",
	intro: {
		content: "expansion",
		markcount: "expansion",
	},
	group: ["pts_lab_05_resolve", "pts_lab_05_leave"],
	filter(event, player) {
		if (player.getExpansions("pts_lab_05").length) return false;
		if (player.storage.pts_lab_05) return false;
		if (!player.countCards("h")) return false;
		return game.hasPlayer((current) => current !== player);
	},
	async cost(event, trigger, player) {
		const result = await player
			.chooseCardTarget({
				position: "h",
				filterCard: true,
				filterTarget(card, p, target) {
					return target !== p;
				},
				ai1(card) {
					return 6 - get.value(card);
				},
				ai2(target) {
					return target.countCards("h") > 0 ? 1 : 0.5;
				},
				prompt: "悬契：将一张手牌正面置于武将牌上称为“契”，并指定一名其他角色",
			})
			.forResult();
		if (result?.bool && result.cards?.length && result.targets?.length) {
			event.result = { bool: true, cards: result.cards, targets: result.targets };
		}
	},
	async content(event, trigger, player) {
		const card = event.cards?.[0];
		const target = event.targets?.[0];
		if (!card || !target) return;
		if (!player.getCards("h").includes(card)) return;
		if (target === player || !target.isIn()) return;
		await player.addToExpansion({
			cards: [card],
			source: player,
			animate: "give",
			gaintag: ["pts_lab_05"],
		});
		if (!player.getExpansions("pts_lab_05").includes(card)) return;
		player.storage.pts_lab_05 = target;
		player.markSkill("pts_lab_05");
	},
	onremove(player, skill) {
		const cards = player.getExpansions(skill);
		delete player.storage.pts_lab_05;
		if (cards.length) player.loseToDiscardpile({ cards: cards });
		if (typeof player.unmarkSkill === "function") player.unmarkSkill(skill);
	},
	pts05Clear(player) {
		delete player.storage.pts_lab_05;
		if (!player.getExpansions("pts_lab_05").length && typeof player.unmarkSkill === "function") {
			player.unmarkSkill("pts_lab_05");
		}
	},
	subSkill: {
		resolve: {
			trigger: { global: "phaseUseBegin" },
			forced: true,
			popup: false,
			filter(event, player) {
				const target = player.storage.pts_lab_05;
				return (
					!!target &&
					target === event.player &&
					target.isIn() &&
					player.isIn() &&
					player.getExpansions("pts_lab_05").length > 0
				);
			},
			async content(event, trigger, player) {
				const target = trigger.player;
				const contract = player.getExpansions("pts_lab_05")[0];
				// 先清除关系，保证每份契只结算一次
				delete player.storage.pts_lab_05;
				if (!contract) {
					lib.skill.pts_lab_05.pts05Clear(player);
					return;
				}
				const suit = get.suit(contract, player);
				const eligible = target.getCards("h").filter((card) => get.suit(card, target) === suit);
				let delivered = false;
				if (eligible.length > 0) {
					const result = await target
						.chooseCard({
							position: "h",
							prompt: `悬契：是否交给${get.translation(player)}一张与“契”花色相同的手牌？`,
							filterCard(card) {
								return get.suit(card, target) === suit;
							},
							ai(card) {
								return 7 - get.value(card);
							},
						})
						.forResult();
					if (result?.bool && result.cards?.length) {
						const card = result.cards[0];
						if (
							target.getCards("h").includes(card) &&
							get.suit(card, target) === suit &&
							player.isIn()
						) {
							await target.give([card], player);
							delivered = !target.getCards("h").includes(card);
						}
					}
				}
				if (delivered) {
					// 交付成功：其获得契
					if (player.getExpansions("pts_lab_05").includes(contract) && target.isIn()) {
						await target.gain(contract, "gain2");
					}
				} else {
					// 拒绝或不能交付：你收回契并摸一张
					if (player.getExpansions("pts_lab_05").includes(contract) && player.isIn()) {
						await player.gain(contract, "gain2");
					}
					if (player.isIn()) await player.draw();
				}
				lib.skill.pts_lab_05.pts05Clear(player);
			},
		},
		leave: {
			trigger: { global: "die" },
			forced: true,
			popup: false,
			filter(event, player) {
				const target = player.storage.pts_lab_05;
				if (!target) return false;
				return event.player === target || event.player === player;
			},
			async content(event, trigger, player) {
				const target = player.storage.pts_lab_05;
				delete player.storage.pts_lab_05;
				const contract = player.getExpansions("pts_lab_05")[0];
				if (!contract) {
					lib.skill.pts_lab_05.pts05Clear(player);
					return;
				}
				if (trigger.player === player) {
					// 你先离场：将契置入弃牌堆
					await player.loseToDiscardpile({ cards: [contract] });
				} else if (trigger.player === target) {
					// 指定角色先离场：只收回契，不摸牌
					if (player.isIn()) await player.gain(contract, "gain2");
				}
				lib.skill.pts_lab_05.pts05Clear(player);
			},
		},
	},
};
