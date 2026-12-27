// 只装饰引擎已经生成的操作。技能面板只读，不模拟点击或重新执行 filter。
import { game, ui, lib, get, _status } from "noname";
import { showSkillsPanel } from "../menus.js";
import { openScreen } from "../screen.js";
import { isLordSkill } from "../reward.js";
import { typeId } from "../editing.js";
import { landscape } from "./landscape.js";
import { label, decorate, pairArt } from "./progress.js";
import { combatCSS } from "./combat_style.js";

function skillDescription(id, hero, state, offered) {
	const sourceId = get.sourceSkillFor(id) || id;
	const root = [...state.heroSkills,...state.skills].find(key=>[lib.skill[key]?.group].flat().includes(sourceId)) || sourceId;
	const info = lib.skill[id] || {};
	const pair = id.startsWith("pts_convert_") && state.conversions[Number(id.slice(12))];
	const source = pair ? "转化" : state.skills.includes(root) ? "习得" :
		state.heroSkills.includes(root) ? "武将" : "其他";
	const used = hero.awakenedSkills?.includes(id);
	const disabled = hero.disabledSkills?.[id]?.length || hero.storage["temp_ban_" + id];
	const status = isLordSkill(root,lib) ? "主公技停用" : used ? (info.juexingji ? "已觉醒" : "已发动") :
		disabled || hero.isTempBanned(root) || hero.disabledSkills?.[root]?.length || (pair && !hero.hasSkill(id)) ? "已失效" : offered ? "当前可选" : info.enable ? "当前不可选" : "依技能条件触发";
	const count = get.skillCount(id, hero);
	const tags = [source,info.limited && "限定",info.juexingji && "觉醒",status];
	if (info.enable && typeof info.usable === "number") tags.push("剩余 "+Math.max(0,info.usable-count)+" 次");
	else if (count) tags.push("已发动 "+count+" 次");
	const title = tags.filter(Boolean).join(" · ");
	const description = lib.translate[id+"_info"] ? id : root;
	let text = lib.translate[description+"_info"] || "";
	try { text = get.skillInfoTranslation(description,hero) || text; } catch { /* 变身期间沿用静态说明 */ }
	return { title, text, source, pair, status };
}

function skillBook(s, hero, state, offered) {
	decorate(s,"pts-battle-book");
	const ids = new Set([...state.conversions.map((_,i)=>"pts_convert_"+i),
		...hero.getSkills(null,true,false), ...hero.awakenedSkills, ...offered]);
	const list = label("section","","pts-book-list");
	for (const id of ids) {
		if (!lib.translate[id] || !lib.translate[id+"_info"]) continue;
		const {title,text,pair,status} = skillDescription(id,hero,state,offered.has(id) || [...offered].some(key=>get.sourceSkillFor(key)===id));
		const item = label("article","");
		item.dataset.status = status;
		item.append(label("strong",get.translation(id)), label("small",title));
		if (pair) item.append(pairArt(pair));
		item.append(label("p",text));
		list.append(item);
	}
	s.body.append(list);
}

export function mountCombat(state, hands) {
	const style = label("style",combatCSS);
	document.head.append(style);
	const scene = label("section","","pts-battle-land");
	scene.innerHTML = landscape();
	ui.window.prepend(scene);
	ui.window.classList.add("pts-battle");
	const meta = label("span","","pts-battle-meta");
	ui.system.firstElementChild.after(meta);
	const hint = label("span","","pts-battle-hint");
	ui.arena.append(hint);
	const pk = state.pending;
	const stage = "第 "+((pk.l ?? state.cur?.l ?? 0)+1)+" 层　N"+state.difficulty+"　"+
		({boss:"首领战",elite:"精英战"}[pk.type] || "普通战");
	const offered = new Set();
	const row = ui.handcards1Container;
	const nav = label("span","","pts-hand-nav");
	nav.hidden = true;
	for (const dir of [-1,1]) {
		const btn = label("button",dir<0?"‹":"›");
		btn.title = dir<0 ? "向左查看手牌" : "向右查看手牌";
		btn.onclick = e => {
			e.stopPropagation();
			row.scrollBy(Math.round(dir*row.clientWidth*.68),0);
		};
		nav.append(btn);
	}
	ui.arena.append(nav);
	function updateNav() {
		nav.hidden = !row?.classList.contains("scrollh") || row.scrollWidth<=row.clientWidth+1;
		if (!nav.hidden) {
			nav.firstChild.disabled = row.scrollLeft<1;
			nav.lastChild.disabled = row.scrollLeft+row.clientWidth>=row.scrollWidth-1;
		}
	}
	row?.addEventListener("scroll",updateNav);
	let sheet, resume;
	function inspect(kind) {
		if (document.querySelector(".pts2-screen") || !game.ptsHero) return;
		const pause = !_status.paused2;
		if (pause) game.pause2();
		resume = () => {
			sheet = resume = null;
			if (pause && _status.paused2) game.resume2();
		};
		const hero = game.ptsHero;
		try {
			if (kind === "成长") {
				sheet = showSkillsPanel({...state,hp:hero.hp,hpMax:hero.maxHp},resume);
			} else {
				sheet = openScreen(kind === "日志" ? "战斗日志 · 最近在前" : "战斗技能 · 转化",resume);
				if (kind === "技能") skillBook(sheet,hero,state,offered);
				else {
					const log = label("section","","pts-battle-log");
					for (const row of ui.sidebar.children) log.append(label("p",row.textContent));
					if (!log.childElementCount) log.textContent = "暂无战斗记录";
					sheet.body.append(log);
				}
			}
		} catch (e) {
			sheet?.close();
			resume();
			throw e;
		}
	}
	const tools = ["成长","技能","日志"].map(name=>ui.create.system(name,()=>inspect(name)));
	// 引擎把冒泡到对局窗口的空白点击解释为取消选择。
	const keepSelection = event => {
		if (event.target.closest(".pts-config,.pts-zoom-step,.pts-zoom-reset,#pausebutton") ||
			[...tools,...(game.ptsRestartButtons || [])].some(button=>button.contains(event.target))) event.stopPropagation();
	};
	const click = lib.config.touchscreen ? "touchend" : "click";
	ui.system.addEventListener(click,keepSelection);
	const previous = new WeakMap();
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	function highlight(p) {
		const last = previous.get(p);
		const now = {hp:p.hp, armor:p.hujia, cards:p.countCards("h")};
		previous.set(p,now);
		if (!last || reduced.matches || ui.window.classList.contains("pts-still")) return;
		const flash = (node,color) => node?.animate?.([
			{filter:"drop-shadow(0 0 6px "+color+") brightness(1.55)"}, {filter:"none"}
		],{duration:lib.config.game_speed?.includes("fast") ? 145 : 260});
		if (last.hp!==now.hp) flash(p.node.hp,now.hp>last.hp?"#60dc92":"#f53f26");
		if (now.armor>last.armor) flash(p.node.marks,"#80c5ff");
		if (now.cards>last.cards) flash(p.node.count,"#ffd264");
	}
	let frame;
	function schedule() {
		if (!frame) frame = requestAnimationFrame(sync);
	}
	function sync() {
		frame = 0;
		const hero = game.ptsHero;
		if (!hero?.name || !ui.arena.isConnected) return;
		const actor = _status.currentPhase;
		const turn = actor ? "第 "+(game.phaseNumber || 1)+" 回合 · "+get.translation(actor) : "布阵";
		const summary = stage+"　│　"+turn;
		if (meta.textContent !== summary) meta.textContent = summary;
		ui.window.classList.toggle("pts-still",lib.config.animation === false || !!lib.config.low_performance);
		for (const p of game.players) {
			highlight(p);
			p.classList.toggle("pts-acting",actor === p);
			if (p.node.name) p.node.name.dataset.group = get.translation(p.group) || "";
		}
		ui.window.classList.toggle("pts-compact",ui.arena.clientHeight<610);
		const from = new Set();
		offered.clear();
		for (const group of [ui.skills,ui.skills2,ui.skills3]) {
			if (!group || !group.isConnected || group.style.display==="none" || group.classList.contains("removing")) continue;
			if (!group.classList.contains("pts-buttons")) group.classList.add("pts-buttons");

			for (const btn of group.children) {
				const id = btn.link;
				if (typeof id !== "string") continue;
				offered.add(id);
				const {source,title,text,pair} = skillDescription(id,hero,state,true);
				btn.title = title+"\n"+text;
				btn.dataset.kind = source;
				const info = lib.skill[id];
				btn.dataset.badge = info?.limited ? "限" : info?.juexingji ? "觉" : source[0];
				if (pair && game.me===hero && _status.currentPhase===hero) from.add(pair.from);
			}
		}
		for (const group of ui.control.querySelectorAll(".pts-buttons:not(.removing)")) {
			group.classList.toggle("pts-overflow",group.scrollHeight>group.clientHeight+1);
		}
		for (const card of hero.getCards("h")) {
			card.classList.toggle("pts-convert",from.has(typeId(card.name,card.nature)));
		}
		updateNav();
		const event = _status.event;
		const selecting = ui.arena.classList.contains("selecting");
		const targets = selecting && game.players.some(p=>p.classList.contains("selectable"));
		const prompt = event?.name==="chooseToDiscard" && selecting ? "请选择要弃置的牌 · 已选 "+ui.selected.cards.length : targets ? "请选择目标"+(ui.selected.targets.length ? " · 已选 "+ui.selected.targets.length : "") :
			event?.type==="phase" && selecting && !event.skill ? "出牌阶段　选择手牌或技能" : "";
		hint.textContent = prompt;
		hint.hidden = !prompt || !!ui.dialog?.isConnected;
		const bottom = (ui.control.offsetHeight+201)+"px";
		hint.style.bottom = bottom;
		ui.arena.style.setProperty("--pts-prompt",bottom);
	}
	const observer = new MutationObserver(schedule);
	observer.observe(ui.control,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style"]});
	observer.observe(ui.arena,{attributes:true,attributeFilter:["class"],childList:true});
	for (const p of game.players) {
		observer.observe(p,{attributes:true,attributeFilter:["class"]});
		for (const node of [p.node.hp,p.node.marks,p.node.count]) {
			if (node) observer.observe(node,{childList:true,subtree:true,characterData:true});
		}
	}
	observer.observe(ui.sidebar,{childList:true});
	for (const row of [ui.handcards1Container,ui.handcards2Container]) {
		if (row) observer.observe(row,{childList:true,subtree:true});
	}
	const layout = new ResizeObserver(schedule);
	layout.observe(ui.control);
	layout.observe(ui.arena);
	if (row?.firstChild) layout.observe(row.firstChild);
	schedule();
	return () => {
		observer.disconnect();
		layout.disconnect();
		hands.disconnect();
		ui.system.removeEventListener(click,keepSelection);
		row?.removeEventListener("scroll",updateNav);
		cancelAnimationFrame(frame);
		sheet?.close();
		resume?.();
		ui.window.classList.remove("pts-battle","pts-still","pts-compact");
		for (const node of [style,scene,meta,hint,nav,...tools]) node.remove();
	};
}
