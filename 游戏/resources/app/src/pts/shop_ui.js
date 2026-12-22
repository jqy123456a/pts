import { lib, game, _status } from "noname";
import { startEdit } from "./editing.js";
import { lateShopDue, resolveLateShop, buyService, serviceQuote, canBuy, canRefresh, enterShop, refreshPrice, refreshShop, tradeState } from "./shop.js";
import { available } from "./reward.js";
import { rewardCard } from "./reward_ui.js";
import { renderMap, toast } from "./map/ui.js";
import { openScreen } from "./screen.js";
import { showEventScreen } from "./event_screen.js";
import { btn, el, toInk } from "./ui/kit.js";

export function offerLateShop() {
	const state = _status.ptsState;
	if (!state || !lateShopDue(state) || document.querySelector(".pts-late-shop")) return;
	function decide(visit) {
		if (_status.ptsState !== state || !resolveLateShop(state, visit, lib)) return;
		game.ptsSaveRun();
		panel.close();
		if (visit) showShopPanel();
	}
	const panel = showEventScreen({
		type: "shop", title: "第十三层 · 行前补给",
		lines: "当前金币 " + state.gold + "，体力 " + state.hp + "/" + state.hpMax +
			";可在前往第十四层前进店一次。跳过后本次商店将关闭。",
		footLabel: "继续爬塔", onClose: () => decide(false),
	});
	panel.root.classList.add("pts-late-shop");
	panel.body.querySelector(".pts2-foot").prepend(btn("进入商店", () => decide(true), { kind: "primary" }));
}

function chestChoice(state) {
	const clear = () => { state.chestOffer = null; state.chestEdit = false; };
	const s = showEventScreen({
		type: "chest", title: "第九层 · 宝箱", lines: state.chestOffer, footLabel: "继续爬塔",
		onClose() {
			clear();
			game.ptsSaveRun();
		},
	});
	const foot = s.body.querySelector(".pts2-foot");
	if (state.chestEdit) {
		foot.prepend(btn("学习转化技", () => {
			if (!state.chestEdit || !startEdit(state)) return;
			state.chestEdit = false;
			state.chestOffer = state.chestOffer.split(";")[0] + ";转化技机会已领取";
			game.ptsSaveRun();
			s.close();
			game.ptsShowEdit();
		}, { kind: "primary" }));
	}
	foot.prepend(btn("进入商店", () => {
		if (!state.chestOffer) return;
		enterShop(state, lib);
		clear();
		game.ptsSaveRun();
		s.close();
		showShopPanel();
	}));
}

function label(tag, value) {
	const node = document.createElement(tag);
	node.textContent = value;
	return node;
}

export function showShopPanel() {
	const state = _status.ptsState;
	if (state?.chestOffer) return chestChoice(state);
	if (!state?.shopInv) return;
	const s = openScreen("市 集", leave);
	s.root.classList.add("pts-market");
	function leave() {
		state.shopInv = null;
		game.ptsSaveRun();
		s.close();
		renderMap(state, state.edges);
	}
	function update(msg) {
		game.ptsSaveRun();
		renderMap(state, state.edges);
		draw();
		if (msg) toast(msg);
	}
	function draw() {
		const shop = state.shopInv;
		const pool = available(state, lib);
		const paper = el("div", "pts2-paper");
		const line = el("div", "market-line");
		line.append(label("strong", "金币 " + state.gold), label("span", "体力 " + state.hp + " / " + state.hpMax),
			label("span", "已刷新 " + shop.refreshes + " 次"));
		const grid = el("div", "market-grid");
		for (const item of shop.items) {
			const card = rewardCard(state, item);
			const valid = canBuy(state, item, pool);
			const tile = document.createElement("button");
			tile.className = "market-item";
			tile.dataset.key = item.key;
			tile.style.setProperty("--ink", toInk(card.color));
			tile.disabled = !valid || state.gold < item.price;
			if (!valid) tile.classList.add("inactive");
			const tag = label("span", item.key === "heal" ? "可重复购买" : card.bar);
			if (item.discount) tag.append(label("em", item.discount + " 折"));
			const price = label("b", "");
			if (item.original) price.append(label("del", item.original));
			const status = item.sold ? "已售出" : item.key === "heal" ? "体力已满" : "已不可用";
			price.append(valid ? item.price + " 金币" : status);
			if (valid && tile.disabled) price.append(label("small", "差 " + (item.price - state.gold)));
			const desc = item.key === "heal" ? "立即回复 1 点体力，最多回复至体力上限。" :
				item.sold && item.key !== "skill" ? "本局加成已生效。" : card.desc;
			tile.append(tag, label("strong", card.name), label("span", desc), price);
			tile.onclick = () => {
				if (tradeState(state, item, lib)) update("已购买「" + card.name + "」");
			};
			grid.appendChild(tile);
		}
		const fee = refreshPrice(shop);
		const foot = el("div", "pts2-foot");
		foot.append(btn("刷新商品 · " + fee + " 金币", () => {
			if (shop === state.shopInv && refreshShop(state, lib)) update();
		}, { kind: "primary", disabled: !canRefresh(state, pool) }), btn("离开商店", leave));
		const services = el("div", "pts2-foot");
		const quote = serviceQuote(state);
		const button = btn("学习转化技 · " + quote.price + " 金币", () => {
			if (shop !== state.shopInv || !buyService(state, quote)) return;
			game.ptsSaveRun();
			s.close();
			game.ptsShowEdit();
		}, { disabled: quote.price > state.gold });
		button.dataset.service = quote.key;
		services.append(button);
		paper.append(line, grid, services, foot);
		s.body.replaceChildren(paper);
		s.fit();
	}
	draw();
}
