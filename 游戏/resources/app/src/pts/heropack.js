/* 武将来历白名单:排除「不是三国杀里有的」武将包。
 * 只影响「谁能出现在选将列表 / 谁能当敌将」,不删除任何文件,改这个数组即可调整。
 *
 * 想恢复某个包,把它从 HIDDEN_PACKS 里删掉即可;想再隐藏别的包就加进来。
 * 现存包名参见 character/ 目录:standard shenhua yijiang refresh sp sp2 onlyOL
 *   mobile xianding tw clan sb bingshi jsrg sixiang huicui newjiang yingbian shiji
 *   sxrm old extra diy collab key offline
 */
import { lib } from "noname";

export const HIDDEN_PACKS = ["diy", "key", "collab", "offline", "tw"];

let cache = null;
let cacheKey = "";
let enabledCache = null;

/* 开关存在 localStorage(pts_hide_3rd),默认开;设置界面里可以切 */
export function hideThirdParty() {
	if (enabledCache !== null) {
		return enabledCache;
	}
	let on = true;
	try {
		on = localStorage.getItem("pts_hide_3rd") !== "0";
	} catch (e) {}
	enabledCache = on;
	return on;
}

export function setHideThirdParty(on) {
	try {
		localStorage.setItem("pts_hide_3rd", on ? "1" : "0");
	} catch (e) {}
	enabledCache = null;
	cache = null;
}

export function hiddenIds() {
	if (!hideThirdParty()) {
		return {};
	}
	const key = HIDDEN_PACKS.join(",");
	if (cache && cacheKey === key) {
		return cache;
	}
	const set = {};
	for (let i = 0; i < HIDDEN_PACKS.length; i++) {
		const pack = lib.characterPack && lib.characterPack[HIDDEN_PACKS[i]];
		if (!pack) {
			continue;
		}
		for (const id in pack) {
			set[id] = true;
		}
	}
	cache = set;
	cacheKey = key;
	return set;
}

export function isHidden(id) {
	return !!hiddenIds()[id];
}
