// 主档、同局上一份有效快照和异常原文分开，避免把损坏数据轮换进备份。
export const VERSION = 1;
const primary = "pts_run", backup = "pts_run_backup", damaged = "pts_run_damaged";
const record = value => value && typeof value === "object" && !Array.isArray(value);
const count = value => Number.isSafeInteger(value) && value >= 0;

export function validateRun(s, characters, packs = {}) {
	if (!record(s) || (s.version != null && (!count(s.version) || s.version > VERSION))) throw Error("不支持的存档版本");
	// 与引擎 player.init 一致，旧版武将可能只注册在分包内。
	const contains = (table, id) => table && Object.hasOwn(table, id) && !!table[id];
	const hero = id => typeof id === "string" && (contains(characters, id) ||
		Object.values(packs).some(pack => contains(pack, id)));
	if (!hero(s.hero) || !count(s.hpMax) || !s.hpMax || !count(s.hp) || s.hp > s.hpMax ||
		(!s.hp && !s.defeated)) throw Error("武将或体力异常");
	if (s.pending) {
		const { type, enemies } = s.pending;
		if (!["battle","elite","boss"].includes(type) || !Array.isArray(enemies) ||
			!enemies.length || enemies.length > 3 || !enemies.every(hero)) throw Error("战斗信息不完整");
	}
	if (s.layers || !s.pending) {
		const types = ["battle","elite","boss","rest","shop","event","chest"];
		if (!Array.isArray(s.layers) || !s.layers.length || !s.layers.every(row =>
			Array.isArray(row) && row.length && row.every((n,c) => n?.c === c && types.includes(n.type))) ||
			!Array.isArray(s.edges) || !s.edges.every(e => typeof e === "string")) throw Error("地图异常");
		const valid = pos => count(pos?.l) && count(pos.c) && !!s.layers[pos.l]?.[pos.c];
		if (s.cur && !valid(s.cur)) throw Error("存档位置异常");
		if (s.cur && s.cur.l < s.layers.length - 1 &&
			!s.layers[s.cur.l + 1].some(n => s.edges.includes([s.cur.l, s.cur.c, n.c].join(",")))) {
			throw Error("下一层路线缺失");
		}
		if (!Array.isArray(s.path) || !s.path.every(valid)) s.path = s.cur ? [s.cur] : [];
	}
	if (s.gold == null) s.gold = 0;
	if (!count(s.gold)) throw Error("金币异常");
	for (const key of ["bonuses","rewardHistory","shopHistory","serviceUses"]) {
		if (!record(s[key])) s[key] = {};
	}
	for (const [obj,keys] of [[s.bonuses,["draw","opening","sha"]], [s.rewardHistory,["withoutSkill","withoutStrong","withoutDeck"]],
		[s.shopHistory,["misses"]], [s.serviceUses,["transform"]]]) {
		for (const key of keys) if (!count(obj[key])) obj[key] = 0;
	}
	if (!Array.isArray(s.shopHistory.previous)) s.shopHistory.previous = [];
	if (!record(s.rewardPending)) s.rewardPending = null;
	if (typeof s.chestOffer !== "string") s.chestOffer = null;
	for (const key of ["skills","heroSkills"]) s[key] = Array.isArray(s[key]) ? s[key].filter(id => typeof id === "string") : [];
	if (s.shopInv && Array.isArray(s.shopInv.items)) {
		const shop = s.shopInv;
		if (!count(shop.refreshes)) shop.refreshes = 0;
		shop.items = shop.items.filter(i => count(i?.price) && (i.key === "skill"
			? typeof i.id === "string" && ["common","excellent","strong"].includes(i.tier)
			: ["heal","opening","draw","sha","maxHp"].includes(i.key) && i.amount === 1));
		if (!shop.items.length) s.shopInv = null;
	}
	s.version = VERSION;
	return s;
}

export function runStorage(storage, migrate, notify) {
	let validRaw = null;
	function load() {
		validRaw = null;
		let raw;
		try {
			raw = storage.getItem(primary);
			if (raw === null) {
				if (!storage.getItem(backup)) return null;
				throw Error("主档缺失");
			}
			const state = migrate(JSON.parse(raw));
			validRaw = raw;
			return state;
		} catch {
			try {
				const previous = storage.getItem(backup);
				if (previous) {
					const state = migrate(JSON.parse(previous));
					validRaw = previous;
					notify("当前存档异常，已载入上一份有效进度。");
					return state;
				}
			} catch {}
			notify("无法读取存档，已保留原数据。可返回主菜单重新开局。");
			return null;
		}
	}
	function save(state, newRun = false) {
		try {
			const next = JSON.stringify(state);
			const old = storage.getItem(primary);
			if (old !== null && old !== validRaw) storage.setItem(damaged, old);
			if (!newRun && validRaw && validRaw !== next) storage.setItem(backup, validRaw);
			storage.setItem(primary, next);
			if (newRun) storage.removeItem(backup);
			validRaw = next;
			return true;
		} catch {
			notify("存档写入失败，请检查可用空间并重试。");
			return false;
		}
	}
	function clear() {
		storage.removeItem(backup);
		storage.removeItem(primary);
		validRaw = null;
	}
	return { load, save, clear };
}
