skill = {
	group: ["pts_lab_07_record", "pts_lab_07_awaken", "pts_lab_07_blackdraw", "pts_lab_07_reset"],
	onremove(player, skill) {
		delete player.storage.pts_lab_07_suits;
		delete player.storage.pts_lab_07_awakened;
		if (typeof player.removeSkill === "function") player.removeSkill("pts_lab_07_drawn");
	},
	subSkill: {
		record: {
			trigger: { player: ["respond", "respondAfter", "respondEnd"] },
			forced: true,
			popup: false,
			filter(event, player) {
				if (player.storage.pts_lab_07_awakened) return false;
				if (_status.currentPhase === player) return false;
				const card = event.card;
				if (!card) return false;
				if (get.type(card, null, player) !== "basic") return false;
				const suit = get.suit(card, player);
				if (!["spade", "heart", "club", "diamond"].includes(suit)) return false;
				const suits = player.storage.pts_lab_07_suits || [];
				return !suits.includes(suit);
			},
			async content(event, trigger, player) {
				const suit = get.suit(trigger.card, player);
				if (!Array.isArray(player.storage.pts_lab_07_suits)) player.storage.pts_lab_07_suits = [];
				const suits = player.storage.pts_lab_07_suits;
				if (!suits.includes(suit)) suits.push(suit);
				game.log(player, "记录了花色", get.translation(suit));
			},
		},
		awaken: {
			trigger: { player: "phaseZhunbeiBegin" },
			forced: true,
			skillAnimation: true,
			animationColor: "water",
			filter(event, player) {
				if (player.storage.pts_lab_07_awakened) return false;
				if (player.maxHp <= 1) return false;
				const suits = player.storage.pts_lab_07_suits || [];
				return new Set(suits).size >= 2;
			},
			async content(event, trigger, player) {
				player.storage.pts_lab_07_awakened = true;
				// 清除记录
				delete player.storage.pts_lab_07_suits;
				await player.loseMaxHp();
				await player.draw(2);
				game.log(player, "发动了【霜简】觉醒");
			},
		},
		blackdraw: {
			trigger: { player: ["respond", "respondAfter", "respondEnd"] },
			forced: true,
			popup: false,
			filter(event, player) {
				if (!player.storage.pts_lab_07_awakened) return false;
				if (_status.currentPhase === player) return false;
				if (player.hasSkill("pts_lab_07_drawn")) return false;
				const card = event.card;
				if (!card) return false;
				if (get.type(card, null, player) !== "basic") return false;
				return get.color(card, player) === "black";
			},
			async content(event, trigger, player) {
				player.addTempSkill("pts_lab_07_drawn");
				await player.draw();
			},
		},
		drawn: {
			charlotte: true,
			onremove: true,
		},
		reset: {
			trigger: { global: "phaseEnd" },
			forced: true,
			popup: false,
			filter(event, player) {
				return player.hasSkill("pts_lab_07_drawn");
			},
			content(event, trigger, player) {
				player.removeSkill("pts_lab_07_drawn");
			},
		},
	},
};
