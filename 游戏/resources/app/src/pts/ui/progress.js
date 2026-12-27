import {lib,get} from "noname";
import {BAL} from "../balance.js";
import {typeName} from "../conversion.js";
import {svgIcon} from "./kit.js";
import {landscape} from "./landscape.js";
import {progressCSS} from "./progress_style.js";

const tiers = {common:"普通", excellent:"优秀", strong:"强力"};
const icons = {skill:"skill", opening:"cards", draw:"buff", sha:"attack", maxHp:"guard", heal:"heart", gold:"gold"};
const labels = {opening:"初始手牌",draw:"摸牌数",sha:"出杀次数",maxHp:"体力上限"};
const base = {opening:BAL.openingHand,draw:2,sha:1,maxHp:BAL.playerHp};

export function label(tag,value,cls="") {
	const node = document.createElement(tag);
	node.className = cls;
	node.textContent = value;
	return node;
}
export function decorate(s,kind) {
	if (!document.getElementById("pts-progress-css")) {
		const css = label("style",progressCSS);
		css.id = "pts-progress-css";
		document.head.append(css);
	}
	s.root.classList.add("pts-progress",kind);
	s.headerHint();
}
export function banner(seal,title,items) {
	const line = label("section","","ledger");
	line.innerHTML = landscape();
	line.firstElementChild.setAttribute("viewBox","0 170 1440 610");
	if(seal) line.append(label("i",seal));
	line.append(label("strong",title));
	for(const value of items) if(value) line.append(label("span",value));
	return line;
}

export function pairArt(pair) {
	const row = label("span","","pts-pair-art");
	for (const type of [pair.from,pair.to]) {
		const [id,nature] = type.split("|");
		const tile = label("span","","ink-card");
		const image = document.createElement("img");
		image.alt = "";
		image.onerror = ()=>image.remove();
		image.src = (lib.assetURL || "")+"image/card/"+encodeURIComponent(id)+".png";
		if(nature) tile.dataset.element = nature;
		tile.append(image,label("span",typeName(type)));
		if(row.childElementCount) row.append(label("i","→"));
		row.append(tile);
	}
	return row;
}

function skillType(id) {
	const info = lib.skill[id] || {};
	const special = [info.juexingji && "觉醒技",info.limited && "限定技",
		typeof info.locked!=="function" && get.is.locked(id) && "锁定技",
		info.zhuanhuanji && "转换技"].filter(Boolean).join(" · ");
	return special || (info.enable ? "主动技" : info.trigger ? "触发技" : "");
}
function skillText(id) {
	const template = document.createElement("template");
	const html = [lib.translate[id+"_info"],lib.translate[id+"_append"]].filter(Boolean).join("\n");
	template.innerHTML = html.replace(/<br\s*\/?>/gi,"\n");
	return template.content.textContent || "暂无技能说明";
}
function value(state,key) {
	return key==="maxHp" ? state.hpMax : base[key]+(state.bonuses?.[key] || 0);
}
export function capped(state,key) {
	return Object.hasOwn(labels,key) && value(state,key)>=base[key]+BAL.rewards.caps[key];
}
export function rewardCard(state,choice) {
	const {key,id,tier,amount} = choice;
	const {hp,hpMax,gold} = state;
	const card = {key,tone:key,tag:"立即生效",icon:icons[key]};
	if(Object.hasOwn(labels,key)){
		const n = value(state,key);
		const detail = {opening:"每场起手，多敌补给另计。",draw:"正常摸牌阶段生效，可与英姿叠加。",
			sha:"每个出牌阶段可多使用 1 张【杀】。",maxHp:"同时回复 1 点体力，变为 "+(hp+1)+" / "+(hpMax+1)+"。"};
		return {...card,tone:"stat",tag:"本局加成",name:labels[key]+" +1",delta:n+" → "+(n+1),desc:detail[key]};
	}
	if(key==="skill") return {...card,tone:tier,tag:[tiers[tier]+"技能",skillType(id)].filter(Boolean).join(" · "),
		name:lib.translate[id] || id,desc:skillText(id)};
	if(key==="transform") return {...card,tag:"仅限自己回合",name:"学习转化技",pairs:choice.pairs,desc:"查看组合并选择一组"};
	if(key==="gold") return {...card,name:"额外金币 +"+amount,delta:gold+" → "+(gold+amount),desc:"计入本局金币，可在商店使用。"};
	return {...card,name:"回复 "+amount+" 点体力",delta:hp+" → "+Math.min(hp+amount,hpMax),desc:"回复后不超过体力上限 "+hpMax+"。"};
}

export function offerTile(card,market=false) {
	const tile = label("button","",market ? "market-item offer" : "pts2-card pick offer");
	tile.type = "button";
	tile.dataset.key = card.key;
	tile.dataset.tone = card.tone;
	const head = label("span","","offer-head");
	const mark = label("i","","offer-mark");
	if (card.icon) mark.innerHTML = svgIcon(card.icon);
	else mark.textContent = "易";
	const name = label("span","","offer-label");
	name.append(label("small",card.tag),label("strong",card.name));
	head.append(mark,name);
	tile.append(head);
	if (card.delta) tile.append(label("span",card.delta,"offer-delta"));
	if (card.pairs) for(const pair of card.pairs) tile.append(pairArt(pair));
	tile.append(label("span",card.desc,"offer-note"));
	return tile;
}

export function growthPanel(s,state,notice) {
	decorate(s,"pts-growth");
	const {hero,hp,hpMax,gold} = state;
	const group = get.is.double(hero,true) || [lib.character[hero]?.[1]];
	const header = banner("",state.heroName || get.translation(hero),[
		group.filter(Boolean).map(id=>get.translation(id)).join(" / "),"体力 "+hp+" / "+hpMax,
		"金币 "+gold,"第 "+((state.cur?.l ?? 0)+1)+" 层","N"+(state.difficulty||1)]);
	const portrait = label("div","","growth-art");
	portrait.setBackground(hero,"character");
	header.firstElementChild.after(portrait);
	const layout = label("section","","growth-layout");
	const stats = label("section","","growth-stats");
	const table = document.createElement("table");
	table.innerHTML = "<thead><tr><th>属性</th><th>基础</th><th>本局加成</th><th>合计</th></tr></thead>";
	const body = table.createTBody();
	for (const [key,name] of Object.entries(labels)) {
		const n = value(state,key);
		const row = body.insertRow();
		for(const cell of [name,base[key],"+"+(n-base[key]),n]) row.insertCell().textContent = cell;
	}
	stats.append(label("h3","本局属性"),table,label("p","按正常摸牌、出牌阶段计算。武将技能和战斗补给另计。"));
	if(state.bossCamp) stats.append(label("h3","临时补给"),label("p","篝火补给 · 首领战起手 +"+BAL.rest.bossOpening+" 张，仅该战有效。","camp-note"));
	const detail = label("section","","growth-detail");
	function section(title,ids,native) {
		if(!ids.length) return;
		detail.append(label("h3",title+" · "+ids.length));
		for(const id of ids) {
			const item = label("article","");
			const tier = !native && Object.keys(tiers).find(k=>BAL.rewards.skills[k].includes(id));
			item.dataset.tone = tier || "native";
			const off = notice(id);
			if(off) item.classList.add("skill-unavailable");
			item.append(label("strong",lib.translate[id] || id),
				label("small",off || [tier && tiers[tier],skillType(id)].filter(Boolean).join(" · ")),
				label("p",skillText(id)));
			detail.append(item);
		}
	}
	section("武将原生技能",state.heroSkills || [],true);
	section("本局获得技能",state.skills || [],false);
	if(!detail.childElementCount) detail.append(label("p","当前没有技能"));
	if(state.conversions?.length){
		stats.append(label("h3","转化技 · "+state.conversions.length),label("p","仅可在自己回合内使用或打出。"));
		for (const pair of state.conversions) stats.append(pairArt(pair));
	}
	layout.append(stats,detail);
	s.body.append(header,layout);
}
