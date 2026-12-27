import { lib, game, _status } from "noname";
import { startEdit } from "./editing.js";
import { lateShopDue, resolveLateShop, buyService, serviceQuote, canBuy, canRefresh, enterShop, refreshPrice, refreshShop, tradeState } from "./shop.js";
import { available } from "./reward.js";
import { rewardCard, offerTile, capped, label, banner, decorate } from "./ui/progress.js";
import { renderMap, toast } from "./map/ui.js";
import { openScreen } from "./screen.js";
import { showEventScreen } from "./event_screen.js";
import { btn, el } from "./ui/kit.js";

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

export function showShopPanel() {
	const state = _status.ptsState;
	if (state?.chestOffer) return chestChoice(state);
	if (!state?.shopInv) return;
	const s = openScreen("市 集", leave);
	decorate(s,"pts-market");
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
		const paper = el("section","storefront");
		const line = banner("市","行军补给",["金币 "+state.gold,"体力 "+state.hp+" / "+state.hpMax,"已刷新 "+shop.refreshes+" 次"]);
		const grid = el("div", "market-grid");
		for (const item of shop.items) {
			const card = rewardCard(state, item);
			const valid = canBuy(state, item, pool);
			if(item.key==="heal") card.tag = "可重复购买";
			const status = item.sold ? "已售出" : item.key==="heal" ? "体力已满" : capped(state,item.key) ? "属性已满" : "已不可用";
			if(!valid && card.delta){
				delete card.delta;
				card.desc = item.sold ? "本局加成已生效。" : item.key==="heal" ? "受伤后可购买。" : "本局无法继续提升此项。";
			}
			const tile = offerTile(card,true);
			tile.disabled = !valid || state.gold < item.price;
			tile.classList.toggle("inactive",!valid);
			if (item.discount) tile.querySelector(".offer-head").append(label("em",item.discount+" 折"));
			const price = label("b","");
			if (item.original) price.append(label("del",item.original));
			price.append(valid ? item.price+" 金币" : status);
			if (valid && tile.disabled) price.append(label("small","还差 "+(item.price-state.gold)+" 金币"));
			tile.append(price);
			tile.title = [card.name,card.delta,card.desc,valid && !tile.disabled ? "购买后剩余 "+(state.gold-item.price)+" 金币" : price.textContent].filter(Boolean).join("\n");
			tile.onclick = () => {
				if (tile.isConnected && tradeState(state, item, lib)) update("已购买「" + card.name + "」");
			};
			grid.appendChild(tile);
		}
		const fee = refreshPrice(shop);
		const foot = el("div", "pts2-foot");
		foot.append(btn("刷新商品 · " + fee + " 金币", () => {
			if (shop === state.shopInv && refreshShop(state, lib)) update();
		}, { kind: "primary", disabled: !canRefresh(state, pool) }), btn("离开商店", leave));
		const quote = serviceQuote(state);
		const button = btn("学习转化技 · " + quote.price + " 金币", () => {
			if (shop !== state.shopInv || !buyService(state, quote)) return;
			game.ptsSaveRun();
			s.close();
			game.ptsShowEdit();
		}, { disabled: quote.price > state.gold });
		button.dataset.service = quote.key;
		foot.prepend(button);
		s.pinFooter(foot);
		paper.append(line, grid);
		s.body.replaceChildren(paper);
		s.fit();
	}
	draw();
}
