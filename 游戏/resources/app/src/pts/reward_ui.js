import { lib, game, _status } from "noname";
import { BAL } from "./balance.js";
import { prepareReward, claimReward, canRefreshReward, refreshReward, deckTypes } from "./reward.js";
import { pairLabel } from "./conversion.js";
import { showSkillsPanel } from "./menus.js";
import { btn, el, titleBlock } from "./ui/kit.js";
import { renderMap, toast } from "./map/ui.js";
import { openScreen } from "./screen.js";
import { banner, decorate, offerTile, pairArt, rewardCard, label } from "./ui/progress.js";

function saveThen(next) {
	if (game.ptsSaveRun()) return next();
	const retry = openScreen("奖励尚未保存", () => saveThen(next));
	retry.footer.classList.add("pts-reward-actions");
	retry.body.append(titleBlock("请检查可用空间", "本次结果已保留，重试不会重复发奖或消耗次数。"));
	retry.footer.append(btn("重试保存", () => { retry.close(); saveThen(next); }));
}

export function showRewardPanel() {
	const state = _status.ptsState;
	if (!state?.rewardPending) return;
	prepareReward(state, lib);
	saveThen(() => renderReward(state));
}

function renderReward(state) {
	const pending = state.rewardPending;
	const skip = BAL.rewards.skipGold[pending.type];
	const remaining = BAL.rewards.refreshLimit - state.rewardHistory.refreshes;
	const back = () => {
		if (state.rewardPending === pending) renderReward(state);
	};
	const s = openScreen(pending.type === "elite" ? "精英战胜利" : "战斗胜利", confirmSkip);
	decorate(s,"pts2-rewards");
	function confirmSkip() {
		const dialog = openScreen("跳过本次奖励？", back);
		dialog.footer.classList.add("pts-reward-actions");
		dialog.body.append(titleBlock("获得 " + skip + " 金币", "放弃本次三选一。已入账的战斗金币不受影响。"));
		dialog.footer.append(btn("返回选择", back), btn("确认跳过", () => {
			dialog.close();
			finish(null);
		}, { kind: "primary" }));
	}
	function preview(choice) {
		const dialog = openScreen("学习转化技", back);
		decorate(dialog,"pts-conversion");
		const paper = el("div", "pts2-paper");
		paper.append(titleBlock("选择一项转化技", "仅在自己回合内使用或打出。点击组合即学习，返回可选其他奖励。"));
		const sources = deckTypes(state.deck);
		for (const pair of choice.pairs) {
			const row = el("div", "pts2-foot");
			const count = sources.filter(id => id === pair.from).length;
			const button = btn("", () => {
				dialog.close();
				finish(choice, pairLabel(pair), pair);
			});
			button.classList.add("pts-pair");
			button.replaceChildren(pairArt(pair),label("small","初始牌堆来源 " + count + " 张"));
			row.append(button);
			paper.append(row);
		}
		dialog.body.append(paper);
		dialog.pinFooter(btn("返回选择", back));
	}
	function finish(choice, label, pair) {
		if (state.rewardPending !== pending) return;
		if (!claimReward(state, choice, lib, pair)) {
			back();
			toast("该奖励已不可用，请选择其他奖励");
			return;
		}
		s.close();
		saveThen(() => {
			renderMap(state, state.edges);
			toast(choice ? "已获得「" + label + "」" : "跳过奖励，金币 +" + skip);
			game.ptsOfferShop();
		});
	}

	const cards = pending.options.map(choice => {
		const card = rewardCard(state, choice);
		return { ...card, onPick: () => choice.key === "transform" ? preview(choice) : finish(choice, card.name) };
	});
	const elite = pending.type === "elite";
	const line = banner(elite ? "精" : "胜","选择一项奖励",[
		"体力 "+state.hp+" / "+state.hpMax,pending.eliteHeal && "精英战回复 +"+pending.eliteHeal,
		"金币 "+state.gold,pending.baseGold && "已入账 +"+pending.baseGold]);
	const grid = el("section","spoils");
	for(const card of cards){
		const tile = offerTile(card);
		tile.onclick = card.onPick;
		grid.append(tile);
	}
	s.root.classList.toggle("elite-win",elite);
	s.body.append(line,grid);
	const actions = [
			{ label: pending.refreshed ? "本场已刷新" : "免费刷新 " + remaining + "/" + BAL.rewards.refreshLimit,
				disabled: !canRefreshReward(state), onClick: () => {
					if (state.rewardPending !== pending) return;
					if (!refreshReward(state, lib)) return toast("未抽到不同的奖励，未消耗次数");
					s.close();
					saveThen(() => renderReward(state));
				} },
			{ label: "查看本局成长", onClick: () => {
				const skills = showSkillsPanel(state, back);
				skills.pinFooter(btn("返回选择", back));
			} },
			{ label: "跳过 +" + skip + " 金币", kind: "ghost", onClick: confirmSkip },
	];
	const foot = el("div","pts2-foot");
	for(const action of actions) foot.append(btn(action.label,action.onClick,action));
	s.pinFooter(foot);
	s.root.querySelector("button[title='关闭']").setAttribute("aria-label", "询问是否跳过奖励");
}
