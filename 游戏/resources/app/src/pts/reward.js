/* 战后三选一与宝箱的奖励纯逻辑。零引擎依赖(只引用 BAL 与 deck 纯模块),
 * tests 与 UI 两端同吃。 */
import { BAL } from "./balance.js";
import { isEdit, startEdit, drawPairs, typeId } from "./editing.js";
import { decodeCard } from "./deck.js";

/* conflict: [["a","b"],…] 双向冲突(a 拿了 b 不可再拿,b 同)。 */
export function conflictsWith(left, right) {
	for (const pair of BAL.conflict) {
		if (pair.includes(left) && pair.includes(right) && left !== right) {
			return true;
		}
	}
	return false;
}

// 选将阶段引擎还未展开 inherit（如 rehujia、oljulian）。显式覆盖优先。
export function isLordSkill(id, catalog) {
	const seen = new Set();
	while (id && !seen.has(id)) {
		seen.add(id);
		const skill = catalog?.skill?.[id];
		if (skill?.zhuSkill !== undefined) return !!skill.zhuSkill;
		id = skill?.inherit;
	}
	return false;
}

// 事件和宝箱保留原有小池，四种来源共用名称、依赖和冲突检查。
function eligible(ids, have, catalog) {
	const name = id => catalog?.translate?.[id] || id;
	const names = new Set(have.map(name));
	return ids.filter(id =>
		(!catalog || (catalog.skill[id] && !isLordSkill(id, catalog) && catalog.translate[id] && catalog.translate[id + "_info"])) &&
		!names.has(name(id)) && !have.some(other => conflictsWith(id, other))
	);
}

export function skillCandidates(skills, heroSkills, poolKey, catalog) {
	return eligible(BAL.skills[poolKey] || [], [...(skills || []), ...(heroSkills || [])], catalog);
}

export function grantSkill(state, id, catalog) {
	if (state.skills.includes(id) || (state.heroSkills || []).includes(id)) {
		return { ok: false, msg: "已有「" + id + "」", arg: id };
	}
	for (const other of [].concat(state.heroSkills || [], state.skills)) {
		if (conflictsWith(id, other)) {
			return { ok: false, msg: "「" + id + "」与「" + other + "」冲突", arg: other };
		}
	}
	if (!eligible([id], [...state.skills, ...(state.heroSkills || [])], catalog).length) return { ok: false, msg: "技能不可用或已持有同名技能" };
	state.skills.push(id);
	return { ok: true, msg: "习得「" + id + "」" };
}

const rules = BAL.rewards;

// 体力上限直接写入 hpMax，其余加成在每场布阵时应用一次。
export function initRewards(state) {
	state.bonuses ??= {};
	for (const key of ["opening", "draw", "sha"]) state.bonuses[key] ??= 0;
	state.rewardHistory ??= {};
	const used = state.rewardHistory.refreshes;
	state.rewardHistory.refreshes = Number.isSafeInteger(used) ? Math.max(0, Math.min(rules.refreshLimit, used)) : 0;
	state.rewardHistory.withoutDeck ??= 0;
	state.rewardHistory.withoutSkill ??= 0;
	state.rewardHistory.withoutStrong ??= 0;
	if (!["first", "second", "done"].includes(state.rewardHistory.earlyDraw)) {
		// 旧档无法还原曾跳过的选项，已出过奖励时不重复发放开局保底。
		const played = state.path?.some(({ l, c }) =>
			!(state.pending && l === state.cur?.l) && ["battle", "elite"].includes(state.layers?.[l]?.[c]?.type));
		state.rewardHistory.earlyDraw = played || state.rewardPending?.options ? "done" : "first";
	}
	if (!Array.isArray(state.rewardHistory.seen)) state.rewardHistory.seen = [];
	state.rewardPending ??= null;
}

export function weighted(weights, rng, keys = Object.keys(weights)) {
	let roll = rng() * keys.reduce((sum, key) => sum + weights[key], 0);
	for (const key of keys) {
		roll -= weights[key];
		if (roll < 0) return key;
	}
	return keys[keys.length - 1];
}

// 只看本局自带及已获得的技能，临时装备和本场临时技能不影响后续奖励。
export function available(state, catalog) {
	const have = [...state.heroSkills, ...state.skills];
	const name = id => catalog?.translate?.[id] || id;
	const names = new Set(have.map(name));
	const skills = {};
	for (const [tier, ids] of Object.entries(rules.skills)) {
		const valid = eligible(ids, have, catalog);
		if (valid.length) skills[tier] = valid;
	}
	const stats = Object.keys(rules.caps).filter(key => {
		if (key === "maxHp") return state.hpMax < BAL.playerHp + rules.caps.maxHp;
		if (key === "sha" && (names.has(name("paoxiao")) || names.has("咆哮"))) return false;
		return state.bonuses[key] < rules.caps[key];
	});
	return { skills, stats };
}

function rollSkill(pool, history, weights, rng) {
	const tier = history.withoutStrong >= rules.strongAfterMisses && pool.strong
		? "strong" : weighted(weights, rng, Object.keys(pool));
	const fresh = pool[tier].filter(id => !history.seen.includes(id));
	const choices = fresh.length ? fresh : pool[tier];
	return { key: "skill", tier, id: choices[Math.floor(rng() * choices.length)] };
}

// 保底先占位，然后按八类权重无放回抽取。
function rollKeys(state, type, stats, hasSkills, rng) {
	const { weights } = rules[type];
	const history = state.rewardHistory;
	const pool = Object.keys(weights).filter(key => {
		if (isEdit(key)) return !!state.deck?.length;
		if (key === "heal") return state.hp < state.hpMax;
		if (key === "skill") return hasSkills;
		return key === "gold" || stats.includes(key);
	});
	const keys = [];
	if (pool.includes("heal") && state.hp <= 2) keys.push("heal");
	if (hasSkills && (type === "elite" || history.withoutSkill >= rules.skillAfterMisses)) keys.push("skill");
	if (pool.includes("transform") && history.withoutDeck >= BAL.deck.afterMisses) keys.push("transform");
	while (keys.length < 3) {
		const remaining = pool.filter(key => !keys.includes(key));
		if (!remaining.length) break;
		keys.push(weighted(weights, rng, remaining));
	}
	return { keys, pool };
}

function rollOption(key, state, skills, weights, rng) {
	const history = state.rewardHistory;
	if (key === "skill") return rollSkill(skills, history, weights.tier, rng);
	if (key === "gold") return { key, amount: Number(weighted(weights.gold, rng)) };
	if (key === "heal") {
		const roll = weighted(weights.heal, rng);
		const missing = state.hpMax - state.hp;
		const amount = roll === "full" ? missing : Math.max(Number(roll), state.hp === 1 ? 2 : 1);
		return { key, amount: Math.min(missing, amount) };
	}
	return { key, amount: 1 };
}

// 战后预览与商店学习共用抽取规则，预览不占用 deckEdit。
export function deckTypes(deck) {
	return deck.map(card => {
		const [name,,,nature] = decodeCard(card);
		return typeId(name, nature);
	});
}

function preparePreview(state, rng) {
	const option = state.rewardPending?.options?.find(o => isEdit(o.key));
	if (!option) return;
	const types = new Set(deckTypes(state.deck));
	const known = state.conversions || [];
	const pairs = option.pairs;
	if (Array.isArray(pairs) && pairs.length === 3 && pairs.every(p =>
		types.has(p?.from) && types.has(p.to) && p.from !== p.to &&
		!known.some(k => k.from === p.from && k.to === p.to)) &&
		new Set(pairs.map(p => p.from)).size === 3) return;
	option.pairs = drawPairs([...types], known, rng);
}

// 保存抽取前的计数，刷新时从同一场的起点重算，避免两次推进保底。
export function prepareReward(state, catalog, rng = Math.random) {
	initRewards(state);
	const pending = state.rewardPending;
	if (!pending || !["battle", "elite"].includes(pending.type)) return;
	if (pending.options) return preparePreview(state, rng);
	const weights = rules[pending.type];
	const history = state.rewardHistory;
	const { withoutDeck, withoutSkill, withoutStrong, earlyDraw } = history;
	pending.before = { withoutDeck, withoutSkill, withoutStrong, earlyDraw };
	const { skills, stats } = available(state, catalog);
	const { keys, pool } = rollKeys(state, pending.type, stats, Object.keys(skills).length > 0, rng);
	// 按展示计数。先替换非保底项，再统一更新技能和转化的展示历史。
	const offered = keys.includes("draw") || keys.includes("sha");
	if (history.earlyDraw === "second" && !offered && !state.bonuses.sha && stats.includes("draw")) {
		const replace = ["gold", "opening", "maxHp", "transform"].find(key =>
			keys.includes(key) && (key !== "transform" || history.withoutDeck < BAL.deck.afterMisses));
		if (replace) keys[keys.indexOf(replace)] = "draw";
	}
	// 上限奖励自带 1 点回复。保底占位后再替换，低血量必出的回复不能被挤掉。
	const competing = keys.includes("maxHp") && keys.includes("heal");
	const missing = state.hpMax - state.hp;
	if (competing && missing === 1 && state.hp > 2) {
		const remaining = pool.filter(key => !keys.includes(key));
		if (remaining.length) keys[keys.indexOf("heal")] = weighted(weights.weights, rng, remaining);
	}
	const growthShown = keys.includes("draw") || keys.includes("sha");
	history.earlyDraw = history.earlyDraw === "first" && !growthShown ? "second" : "done";
	history.withoutDeck = keys.some(isEdit) ? 0 : history.withoutDeck + 1;
	pending.options = keys.map(key => rollOption(key, state, skills, weights, rng));
	if (competing && missing >= 2) {
		const heal = pending.options.find(o => o.key === "heal");
		heal.amount = Math.max(2, heal.amount);
	}
	const skill = pending.options.find(option => option.key === "skill");
	if (skill) {
		history.withoutSkill = 0;
		history.withoutStrong = skill.tier === "strong" ? 0 : history.withoutStrong + 1;
		if (!history.seen.includes(skill.id)) history.seen.push(skill.id);
	} else {
		history.withoutSkill++;
	}
	preparePreview(state, rng);
}

export function canRefreshReward(state) {
	const p = state.rewardPending;
	return !!p?.options?.length && !p.refreshed && state.rewardHistory.refreshes < rules.refreshLimit;
}

function signature(options) {
	return options.map(o => o.key + ":" + (o.id ?? o.amount) + ":" +
		(o.pairs || []).map(p => p.from + ">" + p.to).sort().join(",")).sort().join("/");
}

export function refreshReward(state, catalog, rng = Math.random) {
	if (!canRefreshReward(state)) return false;
	const pending = state.rewardPending, history = state.rewardHistory;
	const prior = pending.before;
	const valid = prior && ["first", "second", "done"].includes(prior.earlyDraw) &&
		[prior.withoutDeck, prior.withoutSkill, prior.withoutStrong].every(n => Number.isSafeInteger(n) && n >= 0);
	const old = signature(pending.options);
	// 旧档只有展示后的计数，保留原有保底位置，不再推进计数。
	const before = valid ? {
		withoutDeck: prior.withoutDeck, withoutSkill: prior.withoutSkill,
		withoutStrong: prior.withoutStrong, earlyDraw: prior.earlyDraw,
	} : {
		withoutDeck: pending.options.some(o => isEdit(o.key)) ? BAL.deck.afterMisses : 0,
		withoutSkill: pending.options.some(o => o.key === "skill") ? rules.skillAfterMisses : 0,
		withoutStrong: pending.options.some(o => o.tier === "strong") ? rules.strongAfterMisses : 0,
		earlyDraw: pending.options.some(o => ["draw", "sha"].includes(o.key)) ? "second" : "done",
	};
	if (before.withoutStrong >= rules.strongAfterMisses && pending.options.some(o => o.tier === "strong")) {
		before.withoutSkill = rules.skillAfterMisses;
	}
	for (let i = 0; i < 8; i++) {
		const next = {
			...state, rewardPending: { ...pending, options: null, refreshed: true },
			rewardHistory: { ...history, ...before, seen: history.seen.slice() },
		};
		prepareReward(next, catalog, rng);
		const options = next.rewardPending.options;
		if (old === signature(options)) continue;
		if (before.earlyDraw === "second" && pending.options.some(o => ["draw","sha"].includes(o.key)) &&
			!options.some(o => ["draw","sha"].includes(o.key))) continue;
		state.rewardPending = next.rewardPending;
		if (valid) state.rewardHistory = next.rewardHistory;
		else history.seen = next.rewardHistory.seen;
		state.rewardHistory.refreshes = history.refreshes + 1;
		return true;
	}
	return false;
}

// 只能领取当前面板中保存的具体选项。null 为跳过，领取后旧按钮立即失效。
export function claimReward(state, choice, catalog, pair) {
	const options = state.rewardPending?.options;
	if (!options || (choice !== null && !options.includes(choice))) return false;
	if (choice === null) {
		state.gold = (state.gold ?? 0) + rules.skipGold[state.rewardPending.type];
	} else if (isEdit(choice.key)) {
		if (!choice.pairs?.includes(pair)) return false;
		(state.conversions ??= []).push({ from: pair.from, to: pair.to });
	} else if (!applyBenefit(state, choice, catalog)) return false;
	state.rewardPending = null;
	return true;
}

// 商店与战后选择共用领取效果，互不消耗对方的保底和待选项。
export function applyBenefit(state, choice, catalog) {
	const { key, amount, tier, id } = choice;
	if (isEdit(key)) return startEdit(state);
	if (key === "gold") {
		state.gold += amount;
	} else if (key === "heal") {
		if (state.hp >= state.hpMax) return false;
		state.hp = Math.min(state.hpMax, state.hp + amount);
	} else if (key === "skill") {
		if (!available(state, catalog).skills[tier]?.includes(id) || !grantSkill(state, id, catalog).ok) return false;
	} else {
		if (!available(state, catalog).stats.includes(key)) return false;
		if (key === "maxHp") {
			state.hpMax++;
			state.hp++;
		} else {
			state.bonuses[key]++;
		}
	}
	return true;
}

// 旧版删牌、换牌可能合并成两张转化。只补空位，不重发金币、不推进任何保底。
export function repairOptions(state, catalog, rng = Math.random) {
	const pending = state.rewardPending;
	if (!pending) return;
	if (!["battle", "elite"].includes(pending.type)) {
		state.rewardPending = null;
		return;
	}
	if (!Array.isArray(pending.options) || !pending.options.length) {
		delete pending.options;
		return;
	}
	const { skills, stats } = available(state, catalog);
	const allowed = ["gold", "transform", ...stats];
	if (state.hp < state.hpMax) allowed.push("heal");
	if (Object.keys(skills).length) allowed.push("skill");
	const kept = new Set();
	const opts = pending.options.slice(0, 3).map(o => {
		if (!allowed.includes(o?.key) || kept.has(o.key)) return null;
		if (o.key === "skill" ? !Object.hasOwn(skills, o.tier) || !skills[o.tier].includes(o.id)
			: !Number.isSafeInteger(o.amount) || o.amount < 1) return null;
		kept.add(o.key);
		return o;
	});
	const table = rules[pending.type];
	pending.options = opts.map(o => {
		if (o) return o;
		const pool = allowed.filter(key => !kept.has(key));
		if (!pool.length) return null;
		const key = weighted(table.weights, rng, pool);
		kept.add(key);
		return rollOption(key, state, skills, table, rng);
	}).filter(Boolean);
}
