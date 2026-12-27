import { get } from "noname";
import { openScreen } from "../screen.js";
import { pairLabel } from "../conversion.js";
import { landscape, mapIcon } from "./landscape.js";
import { label } from "./progress.js";
import { chronicleCSS } from "./chronicle_style.js";

// 三国题材的虚构片段。选项、可用性与结算均由 events.js 提供。
const stories = {
	recruit: ["涿郡 · 榜下聚义", "liubei", "城门下，新贴的募兵榜被风掀起一角。刘备正替乡勇登记姓名，案边却只剩半袋军粮。你若肯接济，老卒愿将临阵变招的本事倾囊相授。"],
	bandit: ["巴郡 · 峡口伏兵", "ganning", "山路忽然响起一串铜铃。拦路的水贼自称曾随甘宁闯荡江上，为首的把刀横在膝前，开口讨一笔安家钱。你身后的弓弦也已拉紧。"],
	arsenal: ["官渡 · 夜探旧营", "caocao", "乌巢的余烬还在冒烟。曹军撤走的辎重车后，几捆旧矛压着一卷焦黄的操练图。天亮之前，恰够你照图练上一遍，或把兵器运去集市。"],
	doctor: ["谯县 · 灯下问诊", "huatuo", "华佗掀开帐帘，指了指炉边的两口药罐。一罐药已煎好，另一罐尚缺火候。若想亲手试方，就得先熬过一阵筋骨酸痛。"],
	gamble: ["江陵 · 夜泊闻骰", "ganning", "江风卷起舱帘，甘宁麾下的水手正拿饷钱比手气。庄家扣下骰盅，抬眼朝你一笑。岸上的更鼓一响，这最后一局就要开了。"],
	refugee: ["当阳 · 长坂尘起", "zhaoyun", "赵云的白马从人潮里穿过，远处又传来追兵的号角。路旁几户人家守着最后一锅薄粥，一名老兵抱着阵图，问你肯不肯分些粮钱。"],
	relic: ["荆州 · 荒垒遗卷", "guanyu", "一面残破的关字旗缠在枯树上。雨水冲开旧营的土墙，露出半只竹筒，筒口还封着蜡。要取出里面的残卷，得先搬开一堆带刺的拒马。"],
	hermit: ["隆中 · 草庐听琴", "zhugeliang", "松间琴声忽停，诸葛亮拂去石案上的落叶，用几枚棋子摆出一座小阵。案旁搁着两卷书，一卷记兵法，一卷讲临敌变通。"],
};

function sheet(title,kind,dismiss) {
	if (!document.getElementById("pts-chronicle-css")) {
		const style = label("style",chronicleCSS);
		style.id = "pts-chronicle-css";
		document.head.append(style);
	}
	const s = openScreen(title,dismiss);
	s.root.classList.add("pts-chronicle",kind);
	return s;
}

function scene(hero,kicker,title,body) {
	const head = label("section","","ink-scene");
	head.innerHTML = landscape();
	const art = label("div","","ink-portrait");
	art.setBackground(hero,"character");
	const copy = label("article","");
	copy.append(label("small",kicker),label("h3",title),label("p",body));
	head.append(art,copy);
	return head;
}

function action(text,fn,cls="") {
	const button = label("button",text,cls);
	button.type = "button";
	button.onclick = fn;
	return button;
}

// 仅解释规则层已禁用的选项，不参与判定和扣费。
function unavailable(state,option) {
	const cost = option.desc.match(/(?:花|押) (\d+) 金币/);
	if (cost && state.gold < Number(cost[1])) return "还差 "+(Number(cost[1])-state.gold)+" 金币";
	if (["rest","heal"].includes(option.key)) return "体力已满";
	if (option.desc.includes("扣 2 点体力") && state.hp<=2) return "至少需 3 点体力";
	if (option.desc.includes("随机获得一个技能")) return "暂无可学技能";
	return "暂不可选";
}

export function showEventChoices(state,ev,options,onPick) {
	const [place,hero,story] = stories[ev.id] || ["行军途中",state.hero,ev.lines];
	const s = sheet("行军见闻","pts-story",()=>onPick(null));
	const finish = key => {
		if (!s.root.isConnected) return;
		s.close();
		onPick(key);
	};
	s.body.append(scene(hero,"第 "+((state.cur?.l ?? 0)+1)+" 层　／　"+place,ev.title,story));
	const choices = label("section","","ink-options");
	for (const o of options) {
		const b = action("",()=>finish(o.key),"pts2-card "+(o.ok?"pick":"unavailable"));
		b.disabled = !o.ok;
		b.append(label("small",o.bar),label("strong",o.label),label("span",o.desc.replaceAll(",", "，")));
		if (!o.ok) b.append(label("em",unavailable(state,o)));
		choices.append(b);
	}
	const footer = label("section","","ink-actions");
	footer.append(label("span","体力 "+state.hp+" / "+state.hpMax+"　　金币 "+state.gold),action("离 开",()=>finish(null)));
	s.body.append(choices);
	s.pinFooter(footer);
}

const types = {battle:"战斗",elite:"精英",boss:"首领",event:"奇遇",rest:"篝火",shop:"商店",chest:"宝箱"};
export function showRunReport(state) {
	const win = !!state.finished && !state.defeated;
	const s = sheet("征途回顾",win?"pts-victory":"pts-defeat");
	const path = state.path || [];
	const end = state.cur || path.at(-1);
	const floor = end ? end.l+1 : win ? state.layers.length : null;
	const route = label("section","","ink-route");
	let wins = 0, elites = 0;
	for (const {l,c} of path) {
		const type = state.layers[l][c].type;
		const lost = !win && l===end.l && c===end.c;
		if (!lost && ["battle","elite","boss"].includes(type)) wins++;
		if (!lost && type==="elite") elites++;
		const step = label("span","",lost?"fallen":"");
		const icon = label("i","");
		icon.innerHTML = mapIcon(type);
		step.append(label("small",String(l+1).padStart(2,"0")),icon,label("b",lost?"战败":types[type]));
		step.title = "第 "+(l+1)+" 层 · "+types[type]+(lost?" · 战败":"");
		route.append(step);
	}
	const complete = floor && path.length===floor && path.every((p,i)=>p.l===i);
	const summary = complete ? "胜 "+wins+" 战，其中精英 "+elites+" 战" : "部分路线未记录";
	const result = win?"登顶通关":floor?"止步第 "+floor+" 层":"征途告终";
	s.body.append(scene(state.hero,"N"+state.difficulty+"　／　"+(state.heroName || get.translation(state.hero)),
		result,summary+"　·　体力 "+state.hp+" / "+state.hpMax+"　·　剩余金币 "+state.gold));
	if (path.length) s.body.append(label("h4","行军路线"),route);
	const growth = label("section","","ink-growth");
	const bonuses = state.bonuses || {};
	for (const [name,value] of [["初始手牌",bonuses.opening],["每回合摸牌",bonuses.draw],["出杀次数",bonuses.sha],["体力上限",state.hpMax]]) {
		const cell = label("span",name);
		cell.append(label("strong",name==="体力上限"?value:"+"+(value||0)));
		growth.append(cell);
	}
	s.body.append(label("h4","本局成长"),growth);
	for (const [name,items] of [["习得技能",state.skills.map(id=>get.translation(id))],["转化技",state.conversions.map(pairLabel)]]) {
		const line = label("section","","ink-line");
		line.append(label("b",name+" · "+items.length));
		for (const item of items) line.append(label("span",item));
		s.body.append(line);
	}
	s.pinFooter(action("返回主菜单",s.close));
}
