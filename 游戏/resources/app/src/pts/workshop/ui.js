import { game, lib } from "noname";
import { openScreen, screenButton } from "../screen.js";
import { heroEditor, summary } from "./hero_editor.js";
import { skillEditor } from "./skill_editor.js";
import { originals, describe } from "./rules.js";
import { skillCatalog } from "./heroes.js";
import { addChoices } from "./skills.js";
import { library, search as lookup, sourceOf } from "./library.js";
import { boot, restart } from "./boot.js";
import { approveCode, kinds, listProjects, historyOf, createProject, saveVersion, restoreVersion, archiveProject } from "./storage.js";

function element(tag, text) {
	const node = document.createElement(tag);
	if (text !== undefined) node.textContent = text;
	return node;
}

export function showWorkshop() {
	let codeView;
	const panel = openScreen("创作工坊", ()=>codeView?.destroy(), ()=>!busy && leave());
	const root = element("section");
	root.className = "pts-workshop";
	// 输入名称、技能描述和搜索词时不触发引擎的托管等快捷键。
	root.addEventListener("keydown",event=>event.stopPropagation());
	const style = element("style", `
.pts-workshop {text-align:left;color:#392d21;text-shadow:none;overflow-wrap:anywhere;font:15px/1.65 "SimSun",serif}
.pts-workshop nav,.pts-workshop article {display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 0}
.pts-workshop article {border-bottom:1px solid #dac8a7}
.pts-workshop article strong {flex:1;min-width:130px}
.pts-workshop button {padding:8px 12px!important;font-family:inherit}
.pts-workshop button:hover:not(:disabled) {background:#ede0c5!important}
.pts-workshop button[aria-pressed=true]:not(:disabled) {background:#805420!important;color:#fff8df!important}
.pts-workshop p {margin:6px 0;color:#76634c}
.pts-workshop output {color:#993e29;display:block}
.pts-workshop :is(input:not([type=checkbox]),textarea,select) {width:100%;box-sizing:border-box;position:static;display:block;border:1px solid #cdb992;background:#fffdf7;color:#302515;padding:8px;border-radius:6px;font-family:inherit;font-size:15px;line-height:1.5;user-select:text}
.pts-workshop textarea {min-height:140px;resize:vertical;font-size:15px}
.pts-workshop label {display:block;padding:6px 0}
.pts-workshop pre {white-space:pre-wrap;user-select:text}
`);
	const nav = element("nav"), status = element("output"), content = element("section");
	status.setAttribute("role","status");
	root.append(nav,status,content);
	panel.body.append(style,root);
	panel.headerHint();
	let busy = false, dirty = false;
	function action(title,fn,disabled=false) {
		return screenButton(title,()=>run(fn),disabled);
	}
	async function run(fn) {
		if (busy) return;
		busy = true;
		root.inert = true;
		status.textContent = "";
		try { await fn(); }
		catch (e) {
			status.textContent = e.message || "操作未完成";
			panel.scroll.scrollTop = 0;
		}
		finally { busy = false; root.inert = false; panel.fit(); }
	}
	function leave() {
		return !dirty || window.confirm("放弃尚未保存的修改？");
	}
	function view(active,...nodes) {
		codeView?.destroy();
		codeView=null;
		for (const button of nav.children) button.setAttribute("aria-pressed",String(button.textContent===active));
		content.replaceChildren(...nodes);
		dirty = false;
		panel.scroll.scrollTop = 0;
	}
	const tab = (label,fn)=>action(label,()=>leave() && fn());
	nav.append(tab("我的作品",()=>list()),tab("归档",()=>list(true)),tab("技能参考",reference),tab("启动管理",startup));
	async function list(archived=false) {
		const rows = (await listProjects()).filter(p=>p.archived===archived);
		const stopped = rows.some(r=>r.kind==="code") ? new Map((await import("./runtime.js")).failures()) : new Map();
		view(archived?"归档":"我的作品",element("p","作品仅保存在本机。武将勾选「加入选将」后可在创作工坊武将包中出战。"));
		if (!archived) {
			const add = element("nav");
			for (const [kind,label] of Object.entries(kinds)) add.append(action(kind==="code"?"新建 JS 技能":"新建"+label,()=>editor(kind)));
			content.append(add);
		}
		if (!rows.length) content.append(element("p",archived?"暂无归档作品":"还没有作品，可以先记下技能描述或武将构思。"));
		for (const row of rows) {
			const item = element("article");
			const paused = stopped.has("ptsdiy_"+row.id+"_v"+row.head);
			item.append(element("strong",kinds[row.kind]+" · "+row.name+"　v"+row.head+(paused?" · 异常暂停":row.enabled&&!archived?(row.kind!=="hero"?" · 可绑定":" · 已加入选将"):"")),
				action(archived?"查看":"编辑",()=>editor(row.kind,row)),
				action(archived?"恢复作品":"归档作品",async()=>{
					await archiveProject(row,!archived);
					await list(archived);
				}));
			content.append(item);
		}
	}
	async function editor(kind,row,source) {
		const versions = row ? await historyOf(row.id) : [];
		if (row && versions[0]?.version!==row.head) throw Error("作品已有更新，请刷新作品列表");
		const js = kind==="code" ? await import("./code_editor.js") : null;
		const catalog = kind==="hero" ? skillCatalog() : null;
		if (catalog) await addChoices(catalog,versions[0]?.hero?.skills || []);
		const name = element("input"), text = element("textarea");
		name.setAttribute("aria-label","作品名称");
		name.maxLength = 40;
		name.placeholder = kinds[kind]+"名称";
		text.setAttribute("aria-label","创作说明");
		text.maxLength = 12000;
		text.placeholder = "创作说明、技能效果或设计草稿";
		name.value = js && source ? (source.name+"改").slice(0,40) : source ? lib.translate[source]+"改" : versions[0]?.name || "";
		text.value = versions[0]?.text || (js && source ? source.text.slice(0,12000) : "");
		name.oninput = text.oninput = ()=>{ dirty = true; };
		name.readOnly = text.readOnly = !!row?.archived;
		view(row?.archived?"归档":"我的作品",element("strong",kinds[kind]+"草稿"+(row?" · 当前 v"+row.head:"")),name,text);
		if (kind==="hero" || kind==="skill" || js) {
			const notes = element("details");
			notes.open = kind==="skill";
			notes.append(element("summary","创作说明（选填）"),text);
			content.append(notes);
		}
		if (js) codeView=js.codeEditor(content,{initial:versions[0]?.code ?? source?.code,changed:()=>{dirty=true;},readonly:!!row?.archived});
		const readHero = kind==="hero" ? heroEditor(content,versions[0]?.hero,!!row?.archived,()=>{ dirty=true; },catalog) : null;
		const readSkill = kind==="skill" ? skillEditor(content,versions[0]?.skill,!!row?.archived,()=>{ dirty=true; },name,source) : null;
		if (source) dirty = true;
		if (!row?.archived) content.append(action("保存新版本",async()=>{
			const data = {kind,name:name.value,text:text.value,hero:readHero?.(),skill:readSkill?.(),code:codeView?.read()};
			const saved = await (row ? saveVersion(row,data) : createProject(data));
			await editor(kind,saved);
			status.textContent = "已保存 v"+saved.head;
		}));
		if(js && !row?.archived) {
			content.append(element("p","保存后可复测并开放当前版本。编辑或恢复会生成待测新版，不影响原有绑定。"));
			if(row) {
				const release=action(row.enabled?"复测当前版本":"测试并开放绑定",async()=>{
					if(codeView.read()!==versions[0].code || name.value!==row.name || text.value!==versions[0].text)
						throw Error("有未保存的修改，请先保存新版本");
					const runtime=await import("./runtime.js");
					if(runtime.failures().some(([id])=>id==="ptsdiy_"+row.id+"_v"+row.head)) throw Error("本版本已暂停，请在启动管理中复测并恢复，或修改后另存新版");
					const report=await approveCode(row,versions[0]);
					release.textContent="复测当前版本";
					status.style.whiteSpace="pre-wrap";
					status.textContent="测试通过 · v"+row.head+" 可绑定\n"+report;
					panel.scroll.scrollTop=0;
				});
				content.append(release);
			}
		}
		if (!row) return;
		const select = element("select"), preview = element("pre"), controls = element("nav");
		select.setAttribute("aria-label","版本记录");
		for (const v of versions) select.add(new Option("v"+v.version+" · "+new Date(v.updated).toLocaleString()+(v.from?" · 从 v"+v.from+" 恢复":""),v.version));
		select.onchange = ()=>{
			const v = versions[select.selectedIndex];
			preview.textContent = v.name+"\n"+(v.hero ? summary(v.hero)+"\n" : v.skill ? describe(v.skill)+"\n" : "")+v.text;
			if (v.code && v.version!==row.head) preview.textContent+="\n"+v.code;
			if (v.hero?.img) {
				const image = element("img");
				image.src = v.hero.img;
				image.height = 96;
				image.alt = "版本立绘";
				preview.prepend(image);
			}
			controls.replaceChildren();
			if (!row.archived && v.version!==row.head) controls.append(action("恢复为新版本",async()=>{
				if (leave()) await editor(kind,await restoreVersion(row,v.version));
			}));
		};
		select.onchange();
		content.append(element("p","版本记录 · 恢复会保留已有历史"),select,preview,controls);
	}
	function reference() {
		const search=element("input"), results=element("section"), note=element("p");
		search.placeholder="输入技能名或技能 ID";
		const current=library();
		let rows=current,archive;
		const toggle=action("原版知识库",async()=>{
			if(rows===current){
				archive ??= await (await import("./knowledge.js")).originalLibrary();
				const {info}=archive;
				rows=archive.rows;
				toggle.textContent="返回当前引擎";
				hint.textContent="原版 "+info.original+" · "+info.packs+" 包 · "+info.paired+" 条说明。可搜触发事件、接口、依赖。对比本地 "+info.current+" 的同包定义，未验证实战兼容性。复制仅生成草稿。";
			}else{
				rows=current;
				toggle.textContent="原版知识库";
				hint.textContent="当前引擎已注册技能";
			}
			search.oninput();
		});
		const hint=element("p","当前引擎已注册技能");
		const paging=element("nav");
		view("技能参考",element("p","支持技能名、ID、武将和描述，多词以空格分隔。点击条目查看源码。"),toggle,hint,search,note,results,paging);
		let matches=rows, start=0;
		function render(){
			results.replaceChildren();
			note.textContent="匹配 "+matches.length+" / "+rows.length+" 项"+(matches.length?" · "+(start+1)+"–"+Math.min(start+30,matches.length):"");
			for(const row of matches.slice(start,start+30)){
				const item=element("details"), code=element("pre"), buttons=element("nav");
				item.append(element("summary",row.name+" · "+row.id),element("p",row.people),element("p",row.text || (row.original?"暂无独立静态说明":"")),buttons,code);
				if(row.original) item.insertBefore(element("p",row.summary),buttons);
				const read=async()=>row.original ? (await import("./knowledge.js")).originalSource(row) : sourceOf(row);
				code.style.cssText="max-height:320px;overflow:auto;background:#f7f2e8;padding:10px";
				let snapshot;
				item.ontoggle=async()=>{
					if(!item.open || snapshot) return;
					try {
						snapshot=await read();
						if(snapshot.dynamicText) item.append(element("strong","动态说明源码"),element("pre",snapshot.dynamicText));
						code.textContent=snapshot.code;
						code.title=snapshot.origin;
					} catch(e) { code.textContent=e.message; }
				};
				buttons.append(action("复制为 JS 草稿",async()=>editor("code",null,{...row,...(snapshot || await read())})));
				if(!row.original && Object.hasOwn(originals,row.id)) buttons.append(action("复制并修改",()=>editor("skill",null,row.id)));
				results.append(item);
			}
			paging.replaceChildren(action("上一页",()=>{start-=30;render();panel.scroll.scrollTop=0;},!start),
				action("下一页",()=>{start+=30;render();panel.scroll.scrollTop=0;},start+30>=matches.length));
		}
		search.oninput=()=>{start=0;matches=lookup(rows,search.value);render();};
		render();
	}
	async function startup() {
		view("启动管理",element("strong",boot.reason || "正常启动"),element("p","安全启动跳过全部扩展，保留本局进度。勾选要暂停的扩展，保存后重启生效。"));
		const checks = new Map();
		for (const name of new Set([...(Array.isArray(lib.config.extensions) ? lib.config.extensions : []),...boot.blocked])) {
			const label = element("label"), box = element("input");
			box.type = "checkbox";
			box.checked = boot.blocked.includes(name);
			box.onchange = ()=>{ dirty = true; };
			checks.set(name,box);
			label.append(box,document.createTextNode(" 暂停 "+name));
			content.append(label);
		}
		if (!checks.size) content.append(element("p","未安装外部扩展"));
		const buttons = element("nav");
		buttons.append(action("保存并正常重启",()=>{
			boot.saveBlocked([...checks.keys()].filter(name=>checks.get(name).checked));
			game.ptsSetDirect();
			restart(false);
		}));
		if (!boot.reason) buttons.append(tab("安全重启",()=>{ game.ptsSetDirect(); restart(true); }));
		content.append(buttons);
		const runtime=await import("./runtime.js");
		for(const [id,reason] of runtime.failures()){
			const item=element("article");
			item.append(element("strong","暂停的 JS 技能 · "+reason),action("复测并恢复",async()=>{
				await runtime.resume(id);
				item.remove();
				status.textContent="已恢复，请正常重启后使用";
			}));
			content.append(item);
		}
	}
	if (boot.reason) run(startup);
	else run(()=>list());
}
