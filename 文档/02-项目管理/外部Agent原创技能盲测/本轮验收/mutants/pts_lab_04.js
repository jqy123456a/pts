skill = {
	group: ["pts_lab_04_shan", "pts_lab_04_sha", "pts_lab_04_after", "pts_lab_04_reset"],
	subSkill: {
		shan: {
			enable: ["chooseToRespond"],
			position: "e",
			viewAs: { name: "shan" },
			prompt: "沉璧：将装备区的一张红色装备当【闪】打出",
			filterCard(card, player) {
				return get.type(card, null, player) === "equip" && get.color(card, player) === "red";
			},
			viewAsFilter(player) {
				if (player.hasSkill("pts_lab_04_used_shan")) return false;
				if (_status.currentPhase === player) return false;
				return (
					player.countCards(
						"e",
						(card) => get.type(card, null, player) === "equip" && get.color(card, player) === "red"
					) > 0
				);
			},
			check(card) {
				return 8 - get.value(card);
			},
			async precontent(event, trigger, player) {
				const c = event.result?.card || event.card;
				player.storage.pts_lab_04_pending = { kind: "shan", number: c ? get.number(c, player) : undefined };
			},
			ai: {
				respondShan: true,
				skillTagFilter(player) {
					if (player.hasSkill("pts_lab_04_used_shan")) return false;
					if (_status.currentPhase === player) return false;
					return (
						player.countCards(
							"e",
							(card) => get.type(card, null, player) === "equip" && get.color(card, player) === "red"
						) > 0
					);
				},
			},
		},
		sha: {
			enable: ["chooseToRespond"],
			position: "h",
			viewAs: { name: "sha" },
			prompt: "沉璧：将手牌中的一张黑色装备当【杀】打出",
			filterCard(card, player) {
				return get.type(card, null, player) === "equip" && get.color(card, player) === "black";
			},
			viewAsFilter(player) {
				if (player.hasSkill("pts_lab_04_used_sha")) return false;
				if (_status.currentPhase === player) return false;
				return (
					player.countCards(
						"h",
						(card) => get.type(card, null, player) === "equip" && get.color(card, player) === "black"
					) > 0
				);
			},
			check(card) {
				return 8 - get.value(card);
			},
			async precontent(event, trigger, player) {
				const c = event.result?.card || event.card;
				player.storage.pts_lab_04_pending = { kind: "sha", number: c ? get.number(c, player) : undefined };
			},
			ai: {
				respondSha: true,
				skillTagFilter(player) {
					if (player.hasSkill("pts_lab_04_used_sha")) return false;
					if (_status.currentPhase === player) return false;
					return (
						player.countCards(
							"h",
							(card) => get.type(card, null, player) === "equip" && get.color(card, player) === "black"
						) > 0
					);
				},
			},
		},
		after: {
			trigger: { player: ["respond", "respondAfter", "respondEnd"] },
			forced: true,
			popup: false,
			filter(event, player) {
				const skillId = event.skill;
				if (skillId === "pts_lab_04_shan") return !player.hasSkill("pts_lab_04_used_shan");
				if (skillId === "pts_lab_04_sha") return !player.hasSkill("pts_lab_04_used_sha");
				// 引擎未在响应事件上带出 skill 时，退回 precontent 预先留下的标记
				return !!player.storage.pts_lab_04_pending;
			},
			async content(event, trigger, player) {
				let kind = null;
				if (trigger.skill === "pts_lab_04_shan") kind = "shan";
				else if (trigger.skill === "pts_lab_04_sha") kind = "sha";
				const pending = player.storage.pts_lab_04_pending;
				delete player.storage.pts_lab_04_pending;
				if (!kind && pending) kind = pending.kind;
				if (!kind) return;
				const used = "pts_lab_04_used_" + kind;
				if (player.hasSkill(used)) return;
				player.addTempSkill(used);
				let num = pending?.number;
				if (num === undefined) {
					const source = trigger.cards?.[0] || trigger.card;
					if (source) num = get.number(source, player);
				}
				if (num !== undefined && num <= 4) await player.draw();
			},
		},
		used_shan: {
			charlotte: true,
			onremove: true,
		},
		used_sha: {
			charlotte: true,
			onremove: true,
		},
		reset: {
			trigger: { global: "phaseEnd" },
			forced: true,
			popup: false,
			filter(event, player) {
				return player.hasSkill("pts_lab_04_used_shan") || player.hasSkill("pts_lab_04_used_sha");
			},
			content(event, trigger, player) {
				delete player.storage.pts_lab_04_pending;
				player.removeSkill("pts_lab_04_used_shan");
				player.removeSkill("pts_lab_04_used_sha");
			},
		},
	},
};
