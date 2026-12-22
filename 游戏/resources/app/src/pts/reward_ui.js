import { lib, game, _status } from "noname";
import { BAL } from "./balance.js";
import { prepareReward, claimReward } from "./reward.js";
import { renderMap, toast } from "./map/ui.js";
import { openScreen } from "./screen.js";
import { renderChoices } from "./ui/views.js";

const tiers = {
	common: ["普通", "#6FBF7A"],
	excellent: ["优秀", "#8FC4E8"],
	strong: ["强力", "#D9924A"],
};

export function rewardCard(state, choice) {
	const { key, amount, id, tier } = choice;
	const { hp, hpMax, bonuses } = state;
	const growth = { bar: "本局加成", color: "#8FC4E8" };
	switch (key) {
		case "transform":
			return { ...growth, icon: "cards", name: "学习转化技",
				desc: "随机三选一。仅在你的回合内，可将一种手牌当另一种牌使用或打出。" };
		case "opening": {
			const n = BAL.openingHand + bonuses.opening;
			return { ...growth, icon: "cards", name: "初始手牌 +1",
				desc: "每场起手 " + n + " → " + (n + 1) + " 张，多敌补给另计。" };
		}
		case "draw":
			return { ...growth, glyph: "摸", name: "摸牌数 +1",
				desc: "每个正常摸牌阶段多摸 1 张，可与「英姿」叠加。" };
		case "sha":
			return { ...growth, color: "#D46A60", glyph: "杀", name: "出杀次数 +1",
				desc: "每个出牌阶段可多使用 1 张【杀】。" };
		case "maxHp":
			return { ...growth, color: "#6FBF7A", glyph: "体", name: "体力上限 +1",
				desc: "立即回复 1 点体力，当前体力变为 " + (hp + 1) + " / " + (hpMax + 1) + "。" };
		case "heal":
			return { bar: "立即生效", color: "#6FBF7A", glyph: "愈", name: "回复 " + amount + " 点体力",
				desc: "体力 " + hp + " / " + hpMax + " → " + (hp + amount) + " / " + hpMax };
		case "gold":
			return { bar: "立即生效", color: "#D9924A", icon: "gold", name: "额外金币 +" + amount,
				desc: "金币 " + state.gold + " → " + (state.gold + amount) };
		case "skill":
			return { bar: tiers[tier][0] + "技能", color: tiers[tier][1], icon: "skill",
				name: lib.translate[id], desc: lib.translate[id + "_info"] };
	}
}

export function showRewardPanel() {
	const state = _status.ptsState;
	const pending = state?.rewardPending;
	if (!pending) return;
	// 旧版的待选存档只保存战斗类型。首次打开时补抽一次，不补发基础金币。
	if (!pending.options) {
		prepareReward(state, lib);
	}
	// 迁移补出的候选也要在领取前固定。
	game.ptsSaveRun();
	const s = openScreen(pending.type === "elite" ? "精英战胜利" : "战斗胜利", () => finish(null));
	s.root.classList.add("pts2-rewards");
	function finish(choice, label) {
		if (state.rewardPending !== pending) return;
		if (!claimReward(state, choice, lib)) {
			toast("该奖励已不可用，请选择其他奖励");
			return;
		}
		game.ptsSaveRun();
		s.close();
		if (state.deckEdit) return game.ptsShowEdit();
		renderMap(state, state.edges);
		toast(choice ? "已获得「" + label + "」" : "已跳过本次奖励");
		game.ptsOfferShop();
	}

	const cards = pending.options.map(choice => {
		const card = rewardCard(state, choice);
		return { ...card, onPick: () => finish(choice, card.name) };
	});
	const income = pending.baseGold ? "（已入账 +" + pending.baseGold + "）" : "";
	const panel = renderChoices(s.body, {
		title: "选择一项奖励",
		subtitle: "体力 " + state.hp + " / " + state.hpMax + "　·　金币 " + state.gold + income,
		cards,
		footer: [{ label: "跳过本次奖励", kind: "ghost", onClick: () => finish(null) }],
	});
	for (const text of panel.querySelectorAll(".desc")) {
		if (text.textContent.length > 28) text.classList.add("long");
	}
	s.root.querySelector("button[title='关闭']").setAttribute("aria-label", "关闭并跳过本次奖励");
}
