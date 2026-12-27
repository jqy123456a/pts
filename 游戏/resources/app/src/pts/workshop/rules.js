// 规则是唯一输入。引擎函数来自此模块，不接受源代码、任意事件名或对象属性路径。
export const timings = {
	phaseZhunbeiBegin:"准备阶段开始时", phaseDrawBegin2:"摸牌阶段（摸牌数未固定）",
	phaseUseBegin:"出牌阶段开始时", phaseJieshuBegin:"结束阶段开始时",
	damageEnd:"受到伤害后", damageSource:"造成伤害后", sha:"使用杀后",
	trick:"使用非转化普通锦囊时", active:"出牌阶段主动发动", mod:"常驻修正"
};
export const conditions = {always:"无条件",wounded:"已受伤",healthy:"体力已满",empty:"没有手牌",low:"手牌少于体力",bare:"没有护甲"};
export const effects = {draw:"摸牌",recover:"回复体力",armor:"获得护甲"};
export const modifiers = {shaLimit:"杀的次数上限增加",unlimited:"杀的次数不限",hand:"手牌上限增加",near:"计算与他人距离减少",far:"他人计算与你距离增加"};
const base = {schema:1,when:"phaseZhunbeiBegin",condition:"always",effect:"draw",amount:1,optional:false,enabled:false};
export const originals = {
	yingzi:{when:"phaseDrawBegin2",optional:true}, biyue:{when:"phaseJieshuBegin",optional:true},
	jizhi:{when:"trick",optional:true}, paoxiao:{when:"mod",effect:"unlimited"},
	mashu:{when:"mod",effect:"near"}, feiying:{when:"mod",effect:"far"}
};
export function template(source) {
	if (source && !Object.hasOwn(originals,source)) throw Error("该技能只能查看");
	return {...base,...(source ? originals[source] : {})};
}
export function optionsFor(when) {
	if (when==="mod") return modifiers;
	if (when==="phaseDrawBegin2") return {draw:"增加摸牌数"};
	return effects;
}

export function rule(input,name) {
	if (!input || Object.getPrototypeOf(input)!==Object.prototype ||
		Object.keys(input).some(k=>!Object.hasOwn(base,k)) || Object.keys(input).length!==Object.keys(base).length)
		throw Error("技能字段不完整或包含未支持的字段");
	const {schema,when,condition,effect,amount,optional,enabled} = input;
	const known = (list,key)=>typeof key==="string" && Object.hasOwn(list,key);
	if (schema!==1 || !known(timings,when) || !known(conditions,condition) ||
		!known(optionsFor(when),effect) || typeof optional!=="boolean" || typeof enabled!=="boolean")
		throw Error("技能类型或发动方式无效");
	if (!Number.isInteger(amount) || amount<1 || amount>5 || (effect==="unlimited" && amount!==1))
		throw Error("技能数值须为 1 至 5 的整数");
	if ((optional && ["active","mod"].includes(when)) || (when==="mod" && condition!=="always") ||
		(condition==="healthy" && effect==="recover")) throw Error("发动条件与效果不兼容");
	if (enabled && (typeof name!=="string" || !/^[\p{L}\p{N}· ]{1,12}$/u.test(name.trim())))
		throw Error("开放绑定时技能名限 1 至 12 个汉字、字母、数字、空格或间隔号");
	return Object.freeze({schema,when,condition,effect,amount,optional,enabled});
}

export function describe(r) {
	if (r.when==="mod") return "锁定技，"+modifiers[r.effect]+(r.effect==="unlimited"?"":r.amount)+"。";
	const cond = r.condition==="always" ? "" : "若你"+conditions[r.condition]+"，";
	const prefix = r.when==="active" ? "出牌阶段限一次，" : (r.optional?"":"锁定技，")+timings[r.when]+"，";
	const n = r.amount;
	const action = r.when==="phaseDrawBegin2" ? "多摸"+n+"张牌" :
		{draw:"摸"+n+"张牌",recover:"回复"+n+"点体力",armor:"获得"+n+"点护甲"}[r.effect];
	return prefix+cond+(r.optional || r.when==="active"?"你可以":"你")+action+"。";
}

// 生成原生技能。异步 content 走原引擎 AsyncCompiler，不经过字符串编译。
export function compile(input,name,cardType) {
	const {when,condition,effect,amount,optional} = rule(input,name);
	if (when==="mod") {
		const mod = {};
		if (effect==="near") mod.globalFrom = (from,to,n)=>n-amount;
		else if (effect==="far") mod.globalTo = (from,to,n)=>n+amount;
		else if (effect==="hand") mod.maxHandcard = (player,n)=>n+amount;
		else mod.cardUsable = (card,player,n)=>{
			if (card.name==="sha") return effect==="unlimited" ? Infinity : n+amount;
		};
		return {locked:true,mod};
	}
	const skill = {
		filter(event,player) {
			if (when==="phaseDrawBegin2" && event.numFixed) return false;
			if (when==="sha" && event.card?.name!=="sha") return false;
			if (when==="trick" && (!event.card?.isCard || cardType(event.card)!=="trick")) return false;
			if (effect==="recover" && !player.isDamaged()) return false;
			switch (condition) {
				case "wounded": return player.isDamaged();
				case "healthy": return !player.isDamaged();
				case "empty": return !player.countCards("h");
				case "low": return player.countCards("h")<player.hp;
				case "bare": return !player.hujia;
				default: return true;
			}
		},
		async content(event,trigger,player) {
			if (when==="phaseDrawBegin2") trigger.num+=amount;
			else if (effect==="draw") await player.draw(amount);
			else if (effect==="recover") await player.recover(amount);
			else await player.changeHujia(amount);
		}
	};
	if (when==="active") return {...skill,enable:"phaseUse",usable:1};
	skill.trigger = when==="damageSource" ? {source:when} : {player:({sha:"useCardAfter",trick:"useCard"})[when] || when};
	if (optional) skill.frequent = true;
	else skill.forced = true;
	return skill;
}

// 预演与实战使用同一个技能对象接口。只提供隔离的数值和本地方法，不创建对局事件。
export async function simulate(input,name,{hp,hand,armor,fixed}) {
	const skill = compile(input,name,()=> "trick");
	if (skill.mod) {
		const m = skill.mod;
		if (m.cardUsable) {
			const n = m.cardUsable({name:"sha"},null,1);
			return "杀的次数 1 → "+(n===Infinity?"不限":n);
		}
		if (m.maxHandcard) return "手牌上限 "+hp+" → "+m.maxHandcard(null,hp);
		const distance = (m.globalFrom || m.globalTo)(null,null,6);
		return "距离 6 → "+distance;
	}
	const player = {hp,hujia:armor,isDamaged:()=>hp<4,countCards:()=>hand,
		draw:n=>{hand+=n;},recover:n=>{hp=Math.min(4,hp+n);},changeHujia:n=>{armor+=n;}};
	const event = {num:2,numFixed:fixed,card:{name:input.when==="sha"?"sha":"wuzhong",isCard:true}};
	if (!skill.filter(event,player)) return "条件未满足，本次不发动";
	const before = [hp,hand,armor,event.num];
	await skill.content({},event,player);
	const after = [hp,hand,armor,event.num];
	return ["体力","手牌","护甲","摸牌数"].map((title,i)=>before[i]===after[i]?"":title+" "+before[i]+" → "+after[i]).filter(Boolean).join("，");
}
