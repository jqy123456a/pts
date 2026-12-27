skill = {
	enable: "phaseUse",
	usable: 1,
	filter(event, player) {
		return game.hasPlayer((target) => target !== player && player.canCompare(target, true));
	},
	filterTarget(card, player, target) {
		return target !== player && player.canCompare(target, true);
	},
	ai: {
		order: 9,
		result: {
			target(player, target) {
				return target !== player && player.canCompare(target, true) ? 1 : 0;
			},
		},
	},
	async content(event, trigger, player) {
		const target = event.target || event.targets?.[0];
		if (!target || target === player || !target.isIn()) return;
		// 拼点实际开始前不能比较：退回本次计次
		if (!player.canCompare(target)) {
			const stat = player.getStat("skill");
			if (stat && stat.pts_lab_09 > 0) stat.pts_lab_09 -= 1;
			return;
		}
		const next = player.chooseToCompare(target);
		const result = await next.forResult();
		if (!result || typeof result !== "object") return;

		const card1 = result.card1 || next.card1 || null;
		const card2 = result.card2 || next.card2 || null;
		const num1 = result.num1 ?? next.num1;
		const num2 = result.num2 ?? next.num2;
		const win = !!result.bool;
		const tie = !win && num1 !== undefined && num1 === num2;

		if (win) {
			// 可以从仍在处理区或弃牌堆的两张拼点原牌中获得一张
			const available = [card1, card2].filter(
				(card) => card && lib.skill.pts_lab_09.pts09Available(card)
			);
			if (!available.length) return;
			const res = await player
				.chooseButton({
					createDialog: ["连檄：选择获得一张拼点原牌（取消则放弃）", available],
					selectButton: 1,
					ai(button) {
						return get.value(button.link, player);
					},
				})
				.forResult();
			// 放弃取牌则无人摸牌
			if (!res?.bool || !res.links?.length) return;
			const taken = res.links[0];
			if (!lib.skill.pts_lab_09.pts09Available(taken)) return;
			await player.gain(taken, "gain2");
			if (!player.getCards("h").includes(taken) && get.owner(taken) !== player) return;
			const other = [card1, card2].find((card) => card && card !== taken);
			// 若未获得的另一张为红色且仍在上述区域，令对方摸一张
			if (
				other &&
				get.color(other) === "red" &&
				lib.skill.pts_lab_09.pts09Available(other) &&
				target.isIn()
			) {
				await target.draw();
			}
		} else if (tie) {
			// 平局：双方各自收回仍可取得的自己的牌，不额外摸牌
			if (card1 && lib.skill.pts_lab_09.pts09Available(card1)) await player.gain(card1, "gain2");
			if (card2 && lib.skill.pts_lab_09.pts09Available(card2) && target.isIn()) {
				await target.gain(card2, "gain2");
			}
		} else {
			// 你输：对方获得你仍可取得的拼点原牌，你摸一张
			if (card1 && lib.skill.pts_lab_09.pts09Available(card1) && target.isIn()) {
				await target.gain(card1, "gain2");
			}
			if (target.isIn()) await target.draw();
		}
	},
	pts09Available(card) {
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
};
