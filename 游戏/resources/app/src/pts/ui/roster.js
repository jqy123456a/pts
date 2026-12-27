import { game, lib, ui, get } from "noname";
import { custom } from "../workshop/heroes.js";
import { landscape } from "./landscape.js";
import { rosterCSS } from "./roster_style.js";

function label(tag, text, cls = "") {
	const node = document.createElement(tag);
	node.className = cls;
	node.textContent = text;
	return node;
}

function skillRow(id, notice) {
	const row = document.createElement("article");
	const heading = label("h4", get.translation(id));
	const info = lib.skill[id] || {};
	if (notice) {
		row.className = "skill-unavailable";
		heading.append(label("small", notice));
	}
	if (info.juexingji) heading.append(label("small","觉醒技","awaken"));
	if (info.limited) heading.append(label("small","限定技","limited"));
	// 部分动态锁定条件需要实际玩家，选将阶段不执行这些回调。
	if (typeof info.locked !== "function" && get.is.locked(id)) heading.append(label("small","锁定技","locked-tag"));
	const desc = [lib.translate[id + "_info"],lib.translate[id + "_append"]].filter(Boolean).join("\n") || "暂无技能说明";
	const template = document.createElement("template");
	template.innerHTML = desc.replace(/<br\s*\/?>/gi,"\n");
	row.append(heading, label("p",template.content.textContent));
	return row;
}

export function mountRoster(dialog, { rank, hp, heroSkillsOf, skillNotice, onBack, onStart }) {
	if (!document.getElementById("pts-roster-css")) {
		const style = label("style",rosterCSS);
		style.id = "pts-roster-css";
		document.head.append(style);
	}
	const shell = document.createElement("section");
	shell.className = "pts-roster";
	shell.innerHTML = `
		<header><button class="pts-hero-back">← 主菜单</button><strong>选择武将 <em>N${rank}</em></strong>
			<input type="search" placeholder="武将名 / 拼音 / 首字母 / 技能" aria-label="搜索武将或技能">
			<button class="tdnode">搜索</button></header>
		<section class="roster-left">
			<nav><button data-kind="all">全部</button><button data-kind="fav">收藏</button><button data-kind="recent">最近</button>
				<select aria-label="首字母"><option value="">首字母</option></select>
				<select aria-label="武将包"><option value="">武将包</option></select></nav>
			<section class="factions"></section>
			<section class="roster-scroll"><section class="buttons"></section>
				<p class="no-heroes">未找到符合条件的武将</p></section>
			<footer><span aria-live="polite"></span><button class="clear-filter">重置筛选</button><button class="random-hero">随机选择</button></footer>
		</section>
		<aside><section class="hero-profile">${landscape()}<div class="hero-art"></div>
			<section><span class="hero-group"></span><h3></h3><span class="hero-pack"></span>
			<p class="hero-hp"></p><p>爬塔开局体力 ${hp}</p></section></section>
			<section class="hero-skills" tabindex="0" aria-label="武将技能"></section>
			<footer><button class="pts-favorite">☆ 收藏</button><button class="pts-deploy">确认出战</button></footer>
		</aside>`;
	const find = selector => shell.querySelector(selector);
	const grid = find(".buttons"), list = find(".roster-scroll"), input = find("input");
	const [letter,pack] = shell.querySelectorAll("select");
	const favorite = find(".pts-favorite"), deploy = find(".pts-deploy"), random = find(".random-hero");
	const recent = get.config("recentCharacter") || [];
	let favorites = new Set(lib.config.favouriteCharacter || []);
	let kind = "all", faction = "", selected, results = [], closed = false;
	const packNames = new Map();
	const colors = {wei:"#365f84",shu:"#a53c2d",wu:"#356956",qun:"#725644",jin:"#705487",shen:"#986819",key:"#396876"};
	const groupName = g => g === "double" ? "双" : get.translation(g);
	const rows = dialog.buttons.map(btn=>{
		const id = btn.link, name = lib.translate[id] || id;
		const skills = heroSkillsOf(id);
		const groups = get.is.double(id,true) || [btn.group];
		const packs = Object.keys(lib.characterPack).filter(k=>lib.characterPack[k]?.[id]);
		for (const k of packs) packNames.set(k,lib.translate[k+"_character_config"] || lib.translate[k] || k);
		btn.skillNotice = skillNotice;
		const unavailable = skills.filter(skillNotice);
		if (unavailable.length) btn.title = unavailable.map(s=>get.translation(s)).join("、")+"（主公技）爬塔模式下不可用";
		btn.removeEventListener("click",ui.click.button);
		btn.style.display = "";
		btn.classList.remove("nodisplay");
		btn.setAttribute("role","button");
		btn.setAttribute("aria-label",name);
		btn.append(label("span","★","hero-star"));
		btn.classList.toggle("starred",favorites.has(id));
		const row = {btn,id,name,groups,packs,skills};
		btn.addEventListener("click",()=>preview(row));
		btn.onkeydown = e=>{
			if (e.key==="Enter" || e.key===" ") { e.preventDefault(); preview(row); }
		};
		btn.tabIndex = 0;
		grid.append(btn);
		return row;
	});
	// 保留引擎生成的全部角色卡及其原生详情，统一控制筛选和滚动。
	dialog.content.replaceChildren(shell);
	for (const c of [...new Set(rows.map(r=>r.btn.capt).filter(Boolean))].sort()) letter.add(new Option(c.toUpperCase(),c));
	for (const [key,name] of packNames) pack.add(new Option(name,key));
	const groups = new Set(rows.flatMap(r=>r.groups));
	if (rows.some(r=>r.groups.length>1)) groups.add("double");
	for (const g of ["",...new Set([...Object.keys(colors).filter(k=>groups.has(k)),...groups])]) {
		const b = label("button",g ? groupName(g) : "全势力");
		b.dataset.group = g;
		b.style.setProperty("--faction",colors[g] || "#785338");
		b.onclick = ()=>{ faction = g; filter(); };
		find(".factions").append(b);
	}
	function preview(row) {
		if (row && !results.includes(row)) return;
		selected?.btn.classList.remove("chosen-hero");
		selected?.btn.setAttribute("aria-pressed","false");
		selected = row;
		const skills = find(".hero-skills");
		skills.replaceChildren();
		skills.scrollTop = 0;
		deploy.disabled = favorite.disabled = random.disabled = !row;
		find(".hero-profile").hidden = !row;
		if (!row) {
			favorite.textContent = "☆ 收藏";
			favorite.setAttribute("aria-pressed","false");
			skills.append(label("p","可重置筛选后重新选择武将。"));
			return;
		}
		const {btn,id,groups,packs,name} = row;
		btn.classList.add("chosen-hero");
		btn.setAttribute("aria-pressed","true");
		find(".hero-art").setBackground(id,"character");
		find(".hero-group").textContent = groups.map(groupName).join(" / ");
		find(".hero-group").style.background = colors[groups[0]] || "#795a39";
		find("h3").textContent = name;
		find(".hero-pack").textContent = packs.map(k=>packNames.get(k)).join(" · ");
		const hero = lib.character[id];
		find(".hero-hp").nextElementSibling.textContent = "爬塔开局体力 " + (custom(id) ? hero.hp+" / "+hero.maxHp : hp);
		find(".hero-hp").textContent = "原始体力 " + hero.hp + " / " + hero.maxHp + (hero.hujia ? "　护甲 "+hero.hujia : "");
		favorite.textContent = favorites.has(id) ? "★ 已收藏" : "☆ 收藏";
		favorite.setAttribute("aria-pressed",String(favorites.has(id)));
		for (const skill of row.skills) skills.append(skillRow(skill,skillNotice(skill)));
		if (!row.skills.length) skills.append(label("p","无初始技能"));
	}
	function matches(r,q,regex) {
		if (!q || r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)) return true;
		if (!r.py) {
			let parts;
			try { parts = get.pinyin(r.name,false); } catch {}
			r.py = [(parts||[]).join(""),(parts||[]).map(p=>p[0]).join("")].map(p=>p.toLowerCase());
		}
		return r.py.some(p=>p.includes(q)) || (regex && (regex.test(r.name) || regex.test(lib.translate[r.id+"_ab"] || "") ||
			r.skills.some(id=>id===q || regex.test(get.translation(id)))));
	}
	function filter() {
		const q = input.value.trim().toLowerCase();
		let regex;
		if (q) try { regex = new RegExp(input.value.trim(),"i"); } catch {}
		results = rows.filter(r=>
			(kind==="all" || (kind==="fav" ? favorites.has(r.id) : recent.includes(r.id))) &&
			(!faction || (faction==="double" ? r.groups.length>1 : r.groups.includes(faction))) &&
			(!letter.value || r.btn.capt===letter.value) && (!pack.value || r.packs.includes(pack.value)) && matches(r,q,regex));
		const priority = r=>kind==="recent" ? recent.indexOf(r.id) : q && (r.name.toLowerCase()===q || r.id===q) ? -1 : 0;
		if (q || kind==="recent") results.sort((a,b)=>priority(a)-priority(b));
		const visible = new Set(results);
		for (const r of rows) {
			r.btn.classList.toggle("nodisplay",!visible.has(r));
			r.btn.style.order = priority(r) || "";
		}
		for (const b of shell.querySelectorAll("[data-kind]")) b.setAttribute("aria-pressed",String(b.dataset.kind===kind));
		for (const b of shell.querySelectorAll("[data-group]")) b.setAttribute("aria-pressed",String(b.dataset.group===faction));
		find(".no-heroes").hidden = !!results.length;
		find(".roster-left footer span").textContent = results.length + " 位武将";
		list.scrollTop = 0;
		preview(results[0]);
	}
	for(const b of shell.querySelectorAll("[data-kind]")) b.onclick = ()=>{kind=b.dataset.kind;filter();};
	letter.onchange = pack.onchange = input.oninput = find(".tdnode").onclick = filter;
	input.onkeydown = e=>{ e.stopPropagation(); if(e.key==="Enter" && !e.isComposing) filter(); };
	input.onmousedown = e=>e.stopPropagation();
	find(".clear-filter").onclick = ()=>{
		input.value = letter.value = pack.value = faction = "";
		kind = "all";
		filter();
	};
	// 引擎右键详情也可增删收藏。回到选将栏时按配置同步，避免覆盖另一入口的修改。
	function syncFavorites() {
		const saved = lib.config.favouriteCharacter || [];
		if (saved.length===favorites.size && saved.every(id=>favorites.has(id))) return;
		favorites = new Set(saved);
		for (const r of rows) r.btn.classList.toggle("starred",favorites.has(r.id));
		if (kind==="fav") filter();
		else preview(selected);
	}
	shell.addEventListener("pointerenter",syncFavorites);
	shell.addEventListener("focusin",syncFavorites);
	shell.addEventListener("click",syncFavorites,true);
	favorite.onclick = ()=>{
		if (!selected) return;
		const {id,btn} = selected;
		if (favorites.has(id)) favorites.delete(id);
		else favorites.add(id);
		game.saveConfig("favouriteCharacter",[...favorites]);
		btn.classList.toggle("starred",favorites.has(id));
		if (kind==="fav") filter();
		else preview(selected);
	};
	random.onclick = ()=>{
		if (!results.length) return;
		preview(results[Math.floor(Math.random()*results.length)]);
		selected.btn.scrollIntoView({block:"nearest"});
	};
	function leave(start) {
		if (closed || (start && !selected)) return;
		closed = true;
		shell.remove();
		dialog.close();
		if (start) onStart(selected.id);
		else onBack();
	}
	find(".pts-hero-back").onclick = ()=>leave(false);
	deploy.onclick = ()=>leave(true);
	filter();
}
