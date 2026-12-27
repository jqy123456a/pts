import { rule } from "./rules.js";
import { profile } from "./profile.js";
// 武将版本可选保存结构化属性，兼容旧文本草稿。版本不可覆盖，回退也创建新版本。
export const kinds = Object.freeze({skill:"技能",hero:"武将",pack:"扩展包",code:"JS 技能"});
export const databaseName = "pts_workshop";
const schema = 1;

export function draft(input) {
	if (!input || !Object.hasOwn(kinds,input.kind) || typeof input.kind!=="string") throw Error("未知作品类型");
	if (typeof input.name!=="string" || !input.name.trim() || input.name.length>40) throw Error("名称需填写 1 至 40 个字符");
	if (typeof input.text!=="string" || input.text.length>12000) throw Error("创作说明最多 12000 个字符");
	const data = {kind:input.kind,name:input.name.trim(),text:input.text};
	// 源码本身不能携带权限。仅 approveCode 为测试通过的确定版本记录准入信息。
	if (data.kind==="code") {
		if (typeof input.code!=="string" || !input.code.trim() || input.code.length>250000) throw Error("源码不能为空，最多 25 万字符");
		data.code = input.code;
	}
	if (data.kind==="skill" && input.skill) data.skill = rule(input.skill,data.name);
	if (data.kind==="hero" && input.hero) data.hero = profile(input.hero,data.name);
	return data;
}

function open() {
	return new Promise((resolve,reject)=>{
		const request = indexedDB.open(databaseName,schema);
		let expired = false;
		const fail = () => {
			expired = true;
			clearTimeout(timer);
			reject(Error("工坊数据库暂时不可用。请关闭其他游戏窗口后重试，原有数据不会被清除。"));
		};
		const timer = setTimeout(fail,5000);
		request.onblocked = request.onerror = fail;
		request.onupgradeneeded = e => {
			if (expired) return request.transaction.abort();
			if (e.oldVersion<1) {
				const db = request.result;
				db.createObjectStore("projects",{keyPath:"id"});
				db.createObjectStore("versions",{keyPath:["id","version"]}).createIndex("project","id");
			}
		};
		request.onsuccess = () => {
			clearTimeout(timer);
			if (expired) return request.result.close();
			resolve(request.result);
		};
	});
}

// 每次操作单独连接，只有事务提交后才通知 UI。读写同一项目时检查版本和归档状态。
async function transact(mode,task) {
	const db = await open();
	try {
		return await new Promise((resolve,reject)=>{
			const tx = db.transaction(["projects","versions"],mode);
			let result, failure;
			tx.oncomplete = ()=>resolve(result);
			tx.onabort = ()=>reject(failure || Error("工坊操作未提交，请检查磁盘空间后重试。"));
			function read(request,fn) {
				request.onsuccess = () => {
					try { result = fn(request.result); }
					catch (error) { failure = error; tx.abort(); }
				};
			}
			try { task(tx.objectStore("projects"),tx.objectStore("versions"),read); }
			catch (error) { failure = error; tx.abort(); }
		});
	} finally { db.close(); }
}

export function listProjects() {
	return transact("readonly",(projects,versions,read)=>read(projects.getAll(),rows=>
		rows.sort((a,b)=>b.updated-a.updated)));
}
export function projectOf(id) {
	return transact("readonly",(projects,versions,read)=>read(projects.get(id),row=>row));
}
export function versionOf(id,version) {
	return transact("readonly",(projects,versions,read)=>read(versions.get([id,version]),row=>row));
}
export function historyOf(id) {
	return transact("readonly",(projects,versions,read)=>
		read(versions.index("project").getAll(id),rows=>rows.reverse()));
}

export function createProject(input) {
	const data = draft(input);
	const id = crypto.randomUUID();
	return transact("readwrite",(projects,versions,read)=>{
		const updated = Date.now();
		const row = {id,kind:data.kind,name:data.name,head:1,archived:false,enabled:!!(data.hero?.enabled || data.skill?.enabled),updated};
		versions.add({...data,id,version:1,updated});
		read(projects.add(row),()=>row);
	});
}

function update(project,change) {
	return transact("readwrite",(projects,versions,read)=>{
		read(projects.get(project.id),row=>{
			if (!row || row.head!==project.head || row.archived!==project.archived) {
				throw Error("作品已在其他窗口更新。请先复制未保存的内容，再刷新列表。");
			}
			row.updated = Date.now();
			const save = () => { projects.put(row); return row; };
			if (change.archive!==undefined) {
				row.archived = change.archive;
				return save();
			}
			if (row.archived) throw Error("请先恢复归档作品");
			if (change.approval) {
				const {snapshot,proof}=change.approval;
				read(versions.get([row.id,row.head]),v=>{
					if (row.kind!=="code" || v.code!==snapshot.code || v.text!==snapshot.text || v.name!==snapshot.name)
						throw Error("测试期间版本已变化，请重新打开作品");
					row.approvals={...row.approvals,[row.head]:proof};
					row.enabled=true;
					return save();
				});
				return;
			}
			const commit = input => {
				const data = draft(input);
				if (data.kind!==row.kind) throw Error("作品类型不一致");
				row.name = data.name;
				row.enabled = !!(data.hero?.enabled || data.skill?.enabled);
				row.head++;
				versions.add({...data,id:row.id,version:row.head,updated:row.updated,from:change.from});
				return save();
			};
			if (change.input) return commit(change.input);
			if (!Number.isSafeInteger(change.from) || change.from<1 || change.from>=row.head) throw Error("请选择历史版本");
			read(versions.get([row.id,change.from]),commit);
		});
	});
}

export const saveVersion = (project,input)=>update(project,{input});
export const restoreVersion = (project,version)=>update(project,{from:version});
export const archiveProject = (project,archived)=>update(project,{archive:!!archived});

export async function approveCode(project,snapshot) {
	if (project.kind!=="code" || snapshot.kind!=="code" || snapshot.id!==project.id || project.head!==snapshot.version)
		throw Error("请先保存当前源码为新版本");
	const {probe,fingerprint,validateName}=await import("./sandbox.js");
	validateName(snapshot.name);
	const {meta,report}=await probe(snapshot.code);
	const proof={meta,digest:await fingerprint(snapshot)};
	await update(project,{approval:{snapshot,proof}});
	return report;
}
