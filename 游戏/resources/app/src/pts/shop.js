import { startEdit } from "./editing.js";
import { BAL } from "./balance.js";
import { available, applyBenefit, weighted } from "./reward.js";

const rules = BAL.shop;
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

// 只在第十三层结算完成后询问。原生商店、已进店和已跳过均不重复发放。
export function lateShopDue(s) {
	const node = s.cur?.l === 12 && s.layers?.[12]?.[s.cur.c];
	return !!node && node.type !== "shop" && !s.lateShopDone && !s.shopInv && !s.chestOffer &&
		!s.pending && !s.rewardPending && !s.eventPending && !s.deckEdit && !s.defeated && !s.finished;
}

export function resolveLateShop(s, visit, catalog, rng = Math.random) {
	if (!lateShopDue(s)) return false;
	if (visit) enterShop(s, catalog, rng);
	s.lateShopDone = true;
	return true;
}

export function refreshPrice(shop) {
	const { start, step, cap } = rules.refresh;
	return Math.min(cap, start + step * shop.refreshes);
}

// 先抽满整批，再检查整批品质。第六格自然抽到强力也能重置保底。
function stock(state, catalog, rng, refreshes) {
	const { skills, stats } = available(state, catalog);
	const history = state.shopHistory ?? { misses: 0, previous: [] };
	const items = [{ key: "heal", amount: 1 }];
	function skill(tier) {
		const ids = skills[tier];
		const fresh = ids.filter(id => !history.previous.includes(id));
		const id = pick(fresh.length ? fresh : ids, rng);
		ids.splice(ids.indexOf(id), 1);
		if (!ids.length) delete skills[tier];
		return { key: "skill", tier, id };
	}
	function stat() {
		const key = weighted(rules.stats, rng, stats);
		stats.splice(stats.indexOf(key), 1);
		return { key, amount: 1 };
	}
	function slot(weights, allowStat) {
		const keys = Object.keys(skills);
		if (allowStat && stats.length) keys.push("stat");
		if (!keys.length) {
			if (stats.length) items.push(stat());
			return;
		}
		const key = weighted(weights, rng, keys);
		items.push(key === "stat" ? stat() : skill(key));
	}
	for (const weights of rules.skillSlots) slot(weights, false);
	if (stats.length) items.push(stat());
	else slot(rules.flex, false);
	slot(rules.flex, true);

	const hasStrong = () => items.some(i => i.tier === "strong");
	if (!hasStrong()) {
		const tiers = Object.keys(skills).filter(t => t !== "common");
		const mustStrong = history.misses >= rules.strongAfterMisses && skills.strong;
		if (mustStrong || (tiers.length && !items.some(i => i.tier === "excellent"))) {
			const tier = mustStrong ? "strong" : weighted(rules.skillSlots[2], rng, tiers);
			items[3] = skill(tier);
		}
	}
	for (const item of items) {
		item.price = rules.prices[item.tier || item.key];
		item.sold = false;
	}
	if (items.length > 1) {
		const sale = pick(items.slice(1), rng);
		sale.discount = Number(weighted(rules.discount, rng));
		sale.original = sale.price;
		sale.price = Math.round(sale.price * sale.discount / 10);
	}
	state.shopHistory = {
		misses: hasStrong() ? 0 : history.misses + 1,
		previous: items.filter(i => i.key === "skill").map(i => i.id),
	};
	state.shopInv = { items, refreshes };
}

export function enterShop(state, catalog, rng = Math.random) {
	if (!state.shopInv && !state.deckEdit) stock(state, catalog, rng, 0);
}

export function canRefresh(state, pool) {
	return !state.deckEdit && !!state.shopInv && state.gold >= refreshPrice(state.shopInv) &&
		(pool.stats.length > 0 || Object.keys(pool.skills).length > 0);
}

export function refreshShop(state, catalog, rng = Math.random) {
	const shop = state.shopInv;
	if (!canRefresh(state, available(state, catalog))) return false;
	stock(state, catalog, rng, shop.refreshes + 1);
	state.gold -= refreshPrice(shop);
	return true;
}

export function canBuy(state, item, pool) {
	if (state.deckEdit || !state.shopInv?.items.includes(item) || item.sold) return false;
	if (item.key === "heal") return state.hp < state.hpMax;
	if (item.key === "skill") return !!pool.skills[item.tier]?.includes(item.id);
	return pool.stats.includes(item.key);
}

export function tradeState(state, item, catalog) {
	if (!canBuy(state, item, available(state, catalog)) || state.gold < item.price) return false;
	if (!applyBenefit(state, item, catalog)) return false;
	state.gold -= item.price;
	item.sold = item.key !== "heal";
	return true;
}

export function serviceQuote(state) {
	const { start, step, cap } = BAL.deck.price;
	const price = Math.min(cap, start + step * (state.serviceUses?.transform || 0));
	return { key: "transform", price };
}

export function buyService(state, quote) {
	const { price } = serviceQuote(state);
	if (!state.shopInv || quote.key !== "transform" || price !== quote.price || state.gold < price || !startEdit(state)) return false;
	state.gold -= price;
	state.serviceUses ??= {};
	state.serviceUses.transform = (state.serviceUses.transform || 0) + 1;
	return true;
}
