import { game, lib, get, _status } from "noname";
import { typeId } from "./editing.js";

export function typeName(type) {
	const [name, nature] = type.split("|");
	return (nature === "fire" ? "火" : nature === "thunder" ? "雷" : "") + (lib.translate[name] || name);
}

export function pairLabel({from, to}) {
	return typeName(from) + " → " + typeName(to);
}

// 引擎在 phaseAfter 结算完才清空 currentPhase。只检查最近一层回合，
// 避免外层的回合结束事件误封嵌套的额外回合。phaseEnd 仍属回合内。
function inOwnTurn(player) {
	if (_status.currentPhase !== player) return false;
	const boundary = _status.event?.getParent?.(event =>
		event.name === "phase" || event.triggername === "phaseAfter" ||
		event.triggername === "phaseCancelled", true, true);
	return !boundary || (boundary.name === "phase" && boundary.player === player);
}

// 每条规则都是原生视为技。只匹配手牌上的原始牌名，不改牌面，不对虚拟牌递归转换。
export function installConversions(owner, rules) {
	for (const [index, pair] of rules.entries()) {
		const id = "pts_convert_" + index;
		const [name, nature] = pair.to.split("|");
		const viewAs = nature ? { name, nature } : { name };
		const matches = card => typeId(card.name, card.nature) === pair.from;
		// 复制不能转移使用权，选牌期间失效或被移除也要立即生效。
		const active = player => player === owner && inOwnTurn(owner) && owner.hasSkill(id);
		const available = player => active(player) && player.hasCard(card =>
			matches(card) && game.checkMod(card, player, "unchanged", "cardEnabled2", player) !== false, "h");
		const prompt = "仅在你的回合内，你可以将一张【" + typeName(pair.from) + "】手牌当【" + typeName(pair.to) + "】使用或打出。";
		lib.translate[id] = pairLabel(pair);
		lib.translate[id + "_info"] = prompt;
		lib.skill[id] = {
			charlotte: true,
			enable: ["chooseToUse", "chooseToRespond"],
			position: "h", selectCard: 1, prompt, viewAs,
			filterCard: (card, player = owner) => active(player) && matches(card),
			viewAsFilter: available,
			hiddenCard: (player, requested) => requested === name && available(player),
			check(card) {
				return get.event().name === "chooseToRespond" ? 1 / Math.max(.1, get.value(card)) : 7 - get.value(card);
			},
			ai: {
				respondSha: name === "sha", respondShan: name === "shan",
				save: name === "tao" || name === "jiu",
				skillTagFilter(player, tag, target) {
					if (!available(player)) return false;
					// 酒通常只能自救，桃还需遵守完杀等救援限制。
					return tag !== "save" || !target || !!lib.filter.cardSavable(viewAs, player, target);
				},
				order: () => get.order(viewAs) - .1,
			},
		};
		game.finishSkill(id);
		owner.addSkill(id);
	}
}
