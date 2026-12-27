skill = {
	group: ["pts_lab_10_count", "pts_lab_10_check", "pts_lab_10_start", "pts_lab_10_end", "pts_lab_10_usedcard", "pts_lab_10_cleanup"],
	onremove(player, skill) {
		delete player.storage.pts_lab_10_count;
		delete player.storage.pts_lab_10_inExtra;
		delete player.storage.pts_lab_10_played;
		delete player.storage.pts_lab_10_pending;
	},
	subSkill: {
		count: {
			trigger: { player: "damageEnd" },
			forced: true,
			popup: false,
			filter(event, player) {
				// 实际受到伤害（单次多点伤害仍算一次；不同伤害事件各算一次）
				if (!(event.num > 0)) return false;
				// 只记录不是你的回合内的伤害
				if (_status.currentPhase === player) return false;
				// 额外阶段内部的伤害不记录，不能递归插入
				if (player.storage.pts_lab_10_inExtra) return false;
				return true;
			},
			content(event, trigger, player) {
				player.storage.pts_lab_10_count = (player.storage.pts_lab_10_count || 0) + 1;
			},
		},
		check: {
			trigger: { global: "phaseEnd" },
			forced: true,
			popup: false,
			async content(event, trigger, player) {
				const num = player.storage.pts_lab_10_count || 0;
				// 每个实际回合结束时清空当回合计数
				player.storage.pts_lab_10_count = 0;
				const turnPlayer = trigger.player || _status.currentPhase;
				if (!turnPlayer || turnPlayer === player) return;
				if (num < 2) return;
				if (!player.isIn()) return;
				if (player.storage.pts_lab_10_inExtra) return;
				const answer = await player
					.chooseBool("藏晷：是否获得一个额外出牌阶段？")
					.set("choice", true)
					.set("ai", () => true)
					.forResult();
				// 放弃或结算后清空当回合计数（此处已清零）
				if (!answer?.bool) return;
				if (Array.isArray(trigger.phaseList) && typeof trigger.num === "number") {
					// 插在当前回合结束之后、下一正常回合之前，只额外执行出牌阶段
					trigger.phaseList.splice(trigger.num, 0, "phaseUse|pts_lab_10");
					player.storage.pts_lab_10_pending = true;
				}
			},
		},
		start: {
			trigger: { player: "phaseUseBegin" },
			forced: true,
			popup: false,
			filter(event, player) {
				return event._extraPhaseReason === "pts_lab_10" || player.storage.pts_lab_10_pending === true;
			},
			async content(event, trigger, player) {
				delete player.storage.pts_lab_10_pending;
				player.storage.pts_lab_10_inExtra = true;
				player.storage.pts_lab_10_played = false;
				// 此阶段开始时你摸一张
				await player.draw();
			},
		},
		usedcard: {
			trigger: { player: "useCard" },
			forced: true,
			popup: false,
			filter(event, player) {
				return player.storage.pts_lab_10_inExtra === true;
			},
			content(event, trigger, player) {
				player.storage.pts_lab_10_played = true;
			},
		},
		end: {
			trigger: { player: "phaseUseEnd" },
			forced: true,
			popup: false,
			filter(event, player) {
				return player.storage.pts_lab_10_inExtra === true;
			},
			async content(event, trigger, player) {
				const played = player.storage.pts_lab_10_played === true;
				player.storage.pts_lab_10_inExtra = false;
				player.storage.pts_lab_10_played = false;
				// 结束时若你在此阶段没有使用过牌，失去一点体力
				if (!played) await player.loseHp();
			},
		},
		cleanup: {
			trigger: { player: "phaseZhunbeiBegin" },
			forced: true,
			popup: false,
			filter(event, player) {
				return player.storage.pts_lab_10_pending === true;
			},
			content(event, trigger, player) {
				delete player.storage.pts_lab_10_pending;
			},
		},
	},
};
