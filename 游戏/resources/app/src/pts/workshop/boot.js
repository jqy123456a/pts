// 在引擎读取扩展目录之前决定本次启动方式。不要依赖工坊数据库或引擎对象。
const pendingKey = "pts_workshop_boot";
const safeKey = "pts_workshop_safe";
const blockedKey = "pts_workshop_blocked";

export function bootGuard(storage, forced = false) {
	let reason = forced ? "手动安全启动" : "";
	let token, pending, blocked = [];
	try {
		pending = storage.getItem(pendingKey);
		const names = JSON.parse(storage.getItem(blockedKey) || "[]");
		if (!Array.isArray(names) || names.some(n=>typeof n!=="string")) throw Error();
		blocked = names;
		if (pending) reason = "上次加载扩展时启动中断";
		else if (storage.getItem(safeKey)) reason = "手动安全启动";
	} catch {
		reason = "启动记录不可读";
	}
	return {
		get reason() { return reason; },
		protect(message) { reason = message; this.ready(); },
		get blocked() { return blocked.slice(); },
		prepare(names) {
			if (reason) return [];
			if (!Array.isArray(names) || names.some(name=>typeof name!=="string")) {
				reason = "扩展清单不可读";
				return [];
			}
			const selected = names.filter(n=>!blocked.includes(n));
			if (!selected.length) return [];
			try {
				token = crypto.randomUUID();
				storage.setItem(pendingKey,token);
			} catch {
				reason = "无法写入启动记录";
				return [];
			}
			return selected;
		},
		ready() {
			if (!token) return;
			try {
				if (storage.getItem(pendingKey)===token) storage.removeItem(pendingKey);
			} catch { /* 下次启动进入保护页 */ }
			token = null;
		},
		saveBlocked(names) {
			const next = [...new Set(names)];
			storage.setItem(blockedKey,JSON.stringify(next));
			blocked = next;
		},
		setSafe(enabled) {
			if (enabled) storage.setItem(safeKey,"1");
			else {
				storage.removeItem(safeKey);
				if (pending && storage.getItem(pendingKey)===pending) storage.removeItem(pendingKey);
				if (reason==="启动记录不可读") storage.setItem(blockedKey,JSON.stringify(blocked));
			}
		}
	};
}

let manual = false;
function shortcut(e) { if (e.key==="F8") manual = true; }
if (typeof window!=="undefined") window.addEventListener("keydown",shortcut);
export let boot;
export function beginBoot() {
	window.removeEventListener("keydown",shortcut);
	let storage;
	try { storage = window.localStorage; } catch {}
	boot = bootGuard(storage,manual || new URLSearchParams(location.search).get("ptsSafe")==="1");
	return boot;
}

export function restart(safe) {
	boot.setSafe(safe);
	const url = new URL(location.href);
	url.searchParams.delete("ptsSafe");
	url.searchParams.delete("importExtensionName");
	location.replace(url.href);
}
