import { get, lib } from "noname";
import { draft, listProjects, versionOf } from "./storage.js";
import { compile, describe } from "./rules.js";

const pattern = /^ptsdiy_([0-9a-f-]{36})_v([1-9]\d*)$/;
const installed = new Map();
export const skillKey = row=>"ptsdiy_"+row.id+"_v"+row.version;

async function definition(id,recover=false) {
	const match = pattern.exec(id);
	if (!match) throw Error("技能编号无效");
	const row = await versionOf(match[1],Number(match[2]));
	if (!row || skillKey(row)!==id) throw Error("找不到绑定的技能版本 "+id);
	if(row.kind==="code"){
		const runtime=await import("./runtime.js");
		try {
			const {name,code,text}=draft(row);
			const meta=await runtime.verified(row,id);
			const description=text.replace(/[<>&]/g,"").slice(0,300) || "工坊 JS 技能 · "+meta.when;
			return {name,code,meta,project:row.id,version:row.version,description,runtime};
		} catch(error) {
			if(!recover) throw error;
			if(!runtime.failures().some(([key])=>key===id)) runtime.suspend(id,"JS 技能",error);
			return {name:"暂停"+row.id.slice(0,6),project:row.id,version:row.version,description:"本版已暂停，查看工坊启动管理",inactive:true};
		}
	}
	const {skill,name} = draft(row);
	if (!skill?.enabled) throw Error("技能未开放绑定");
	return {name,skill,project:row.id,version:row.version,description:describe(skill)};
}

function entry(data) {
	const source = "创作工坊 v"+data.version;
	return {name:data.name,project:data.project,source,owners:new Set([source]),description:data.description};
}

// 编辑时仅提供当前已开放版本及该武将原来绑定的历史版本，不注册到引擎。
export async function addChoices(catalog,bound) {
	const ids = new Set(bound.filter(id=>pattern.test(id)));
	for (const row of await listProjects()) {
		if (["skill","code"].includes(row.kind) && row.enabled && !row.archived) ids.add(skillKey({id:row.id,version:row.head}));
	}
	for (const id of ids) {
		try { catalog.set(id,entry(await definition(id))); }
		catch (error) { console.warn("忽略不可用技能",id,error.message); }
	}
}

export async function bindSkills(ids,catalog,recover=false) {
	for (const id of ids) {
		if (!pattern.test(id)) continue;
		if (!installed.has(id)) {
			const data = await definition(id,recover);
			if (Object.hasOwn(lib.skill,id) || Object.hasOwn(lib.translate,id) || Object.hasOwn(lib.translate,id+"_info"))
				throw Error("自定义技能编号冲突");
			const skill = data.inactive ? {} : data.runtime ? data.runtime.nativeSkill(id,data) :
				compile(data.skill,data.name,card=>get.type(card));
			lib.skill[id] = skill;
			lib.translate[id] = data.name;
			lib.translate[id+"_info"] = data.description;
			installed.set(id,entry(data));
		}
		catalog.set(id,installed.get(id));
	}
}

export function releaseSkills(heroes) {
	const keep = new Set([...heroes].flatMap(info=>info.skills));
	for (const id of installed.keys()) {
		if (keep.has(id)) continue;
		delete lib.skill[id];
		delete lib.translate[id];
		delete lib.translate[id+"_info"];
		installed.delete(id);
	}
}
