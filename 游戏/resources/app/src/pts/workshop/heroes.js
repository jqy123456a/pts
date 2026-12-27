import { bindSkills, releaseSkills } from "./skills.js";
import { get, lib } from "noname";
import { isLordSkill, conflictsWith } from "../reward.js";
import { listProjects, versionOf, draft } from "./storage.js";

const pack = "pts_workshop_heroes";
const pattern = /^ptshero_([0-9a-f-]{36})_v([1-9]\d*)$/;
const registered = new Map();
export const custom = id=>registered.has(id);
export const heroKey = row=>"ptshero_"+row.id+"_v"+row.version;

// 只列武将实际携带的主技能，排除内部子技能、主公技和缺失的实现。
export function skillCatalog() {
	const result = new Map();
	for (const [key,info] of Object.entries(lib.character)) {
		if (custom(key) || info.isBoss || info.isHiddenBoss) continue;
		if (!Array.isArray(info.skills)) continue;
		for (const id of info.skills.flat()) {
			if (!Object.hasOwn(lib.skill,id) || !lib.skill[id] ||
				!lib.translate[id] || typeof lib.translate[id+"_info"]!=="string" || isLordSkill(id,lib)) continue;
			const source = lib.translate[key] || key;
			if (!result.has(id)) result.set(id,{name:lib.translate[id],source,owners:new Set()});
			result.get(id).owners.add(source);
		}
	}
	return result;
}

export function checkSkills(skills,catalog) {
	for (const id of skills) {
		if (!catalog.has(id)) throw Error("技能不可用，请检查扩展或移除技能 "+id);
		const current = catalog.get(id);
		const other = skills.find(key=>key!==id && (conflictsWith(id,key) ||
			catalog.get(key)?.name===current.name ||
			(current.project && catalog.get(key)?.project===current.project)));
		if (other) throw Error("技能同名、同一作品的不同版本或互斥，请检查 "+id+" 和 "+other);
	}
}

async function register(row,catalog,recover=false) {
	const {hero,name} = draft(row);
	const id = heroKey(row);
	if (!pattern.test(id) || !hero?.enabled) throw Error("武将版本未启用");
	if (registered.has(id)) return id;
	if (lib.character[id] || lib.translate[id]) throw Error("武将编号冲突");
	try {
		await bindSkills(hero.skills,catalog,recover);
		checkSkills(hero.skills,catalog);
	} catch (error) {
		releaseSkills(registered.values());
		throw error;
	}
	const {sex,group,hp,maxHp,hujia,skills,img} = hero;
	// 与 addCharacterPack 共用转换器，避免写入原版扩展开关和默认扩展资源路径。
	const info = get.convertedCharacter({sex,group,hp,maxHp,hujia,skills,img:img || lib.characterDefaultPicturePath+sex+".jpg"});
	lib.character[id] = info;
	lib.translate[id] = name;
	lib.characterPack[pack] ??= {};
	lib.characterPack[pack][id] = info;
	lib.translate[pack+"_character_config"] = "创作工坊";
	registered.set(id,info);
	return id;
}

function remove(id) {
	if (!custom(id)) return;
	delete lib.character[id];
	delete lib.translate[id];
	delete lib.characterPack[pack][id];
	registered.delete(id);
}

// 仅在选将时临时装入可选版本。退出后恢复在途武将，避免进入全局随机池。
export async function rosterHeroes(notify) {
	const previous = [...registered.keys()];
	const visible = new Set();
	try {
		const projects = (await listProjects()).filter(r=>r.kind==="hero" && r.enabled && !r.archived);
		const catalog = projects.length && skillCatalog();
		for (const row of projects) {
			try {
				const version = await versionOf(row.id,row.head);
				visible.add(await register(version,catalog));
			} catch (error) { notify("无法加载「"+row.name+"」"+error.message); }
		}
	} catch { notify("工坊不可用，仍可选择原有武将"); }
	return {
		hidden:id=>custom(id) && !visible.has(id),
		close(selected) {
			for (const id of visible) if (id!==selected && !previous.includes(id)) remove(id);
			releaseSkills(registered.values());
		}
	};
}

// 作品版本不可变，存档沿用既有 hero 字段，不写入立绘、代码或可变的最新版指针。
export async function loadSavedHeroes(guard) {
	if (!guard || guard.reason) return;
	for (const key of ["pts_run","pts_run_backup"]) {
		let state;
		try { state = JSON.parse(localStorage.getItem(key)); } catch { continue; }
		const match = pattern.exec(state?.hero);
		if (!match) continue;
		try {
			const version = await versionOf(match[1],Number(match[2]));
			if (!version || heroKey(version)!==state.hero) throw Error("找不到出战版本");
			await register(version,skillCatalog(),true);
		} catch (error) {
			if (key==="pts_run" || !localStorage.getItem("pts_run")) guard.protect("工坊武将读取失败 · "+error.message);
		}
	}
}
