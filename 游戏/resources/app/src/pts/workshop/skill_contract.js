// 把中文需求整理成可核对的条款卡：触发者、时机、目标、代价、顺序、次数、重置、取消、禁止行为。
// 只做本地文本启发式，不执行候选、不决定绑定资格。无法确定的点进入 questions（只问影响玩法的歧义）。
const CATEGORIES = ["draw-bonus", "damage-draw-recover", "discard-enemy"];

const add = (clauses, kind, text) => clauses.push({ id: "c" + (clauses.length + 1), kind, text });

export function analyzeRequirement(description) {
	const text = String(description ?? "").trim();
	const clauses = [];
	const questions = [];
	const fields = { actor: "你", when: null, target: null, cost: null, order: [], limit: null, reset: null, cancel: null, forbidden: [] };
	if (!text) return { original: "", category: null, clauses, questions: [{ id: "q-empty", text: "请写下技能需求。" }], fields, supported: false, gaps: ["没有需求文本"] };

	let category = null;
	// 三类起步支持的范围：都要同时命中才算，否则 only hints。
	const hasDrawPhase = /摸牌阶段|摸牌数/.test(text);
	const hasExtra = /额外摸|多摸[一二两三四五1-5]张|摸牌数.{0,6}\+/.test(text);
	const hasDamage = /受伤|受到.{0,4}伤害/.test(text);
	const hasRecover = /回复/.test(text);
	const hasDraw = /摸[一二两三四五1-5]张|摸牌/.test(text);
	const hasUse = /出牌阶段/.test(text);
	const hasDiscard = /弃置|弃一张|弃.{0,2}牌/.test(text);
	const hasEnemy = /敌人|敌方|其他角色/.test(text);

	if (hasDrawPhase && hasExtra) {
		category = "draw-bonus";
		add(clauses, "trigger", "摸牌阶段（phaseDrawBegin2）");
		fields.when = "phaseDrawBegin2";
		add(clauses, "effect", "摸牌数增加（你额外摸牌）");
		fields.order.push("draw-modify");
		if (/未固定|不固定|fixed/.test(text)) {
			add(clauses, "condition", "仅当摸牌数未被固定时生效");
			fields.forbidden.push("fixed-draw-must-stay");
		} else {
			questions.push({ id: "q-fixed", text: "‘额外摸牌’是否只在摸牌数未固定时生效？固定摸牌数时是否保持原数？" });
		}
	} else if (hasDamage && (hasRecover || hasDraw)) {
		category = "damage-draw-recover";
		add(clauses, "trigger", "受到伤害后（damageEnd）");
		fields.when = "damageEnd";
		if (hasDraw) { add(clauses, "effect", "摸牌"); fields.order.push("draw"); }
		if (hasRecover) { add(clauses, "effect", "回复体力"); fields.order.push("recover"); }
		add(clauses, "target", "自己");
		fields.target = "self";
		if (/红色.*手牌|手牌.*红色/.test(text)) add(clauses, "condition", "仅有红色手牌时（颜色判断见说明）");
		if (/每回合.*一次|每回合限一次/.test(text)) fields.limit = "once-per-turn";
		else if (/每次|每受到/.test(text)) fields.limit = "per-event";
		else questions.push({ id: "q-limit", text: "这个技能每回合限一次，还是每次受到伤害都可以发动？" });
		if (/可以|可/.test(text)) fields.cancel = "allowed";
	} else if (hasUse && hasDiscard && hasEnemy) {
		category = "discard-enemy";
		add(clauses, "trigger", "出牌阶段（enable: phaseUse）");
		fields.when = "phaseUse";
		add(clauses, "cost", "弃置一张/若干张牌（按描述）");
		fields.cost = "discard";
		add(clauses, "target", "一名其他/敌方角色");
		fields.target = "enemy";
		add(clauses, "effect", "按描述执行弃牌后的效果");
		fields.order.push("discard", "effect");
		if (/每阶段.*一次|限一次/.test(text)) fields.limit = "once-per-phase";
		else questions.push({ id: "q-use-limit", text: "出牌阶段限一次，还是可以多次发动？" });
		if (/可以|可/.test(text)) fields.cancel = "allowed";
	} else {
		add(clauses, "unsupported", "当前起步支持的三类之外的复杂需求：保留源码草稿，不承诺规则验证。");
	}

	if (/每回合/.test(text) && /每次/.test(text)) {
		questions.push({ id: "q-scope", text: "‘每回合一次’与‘每次’同时出现时，以哪种计次为准？" });
	}
	const gaps = [];
	if (!category) gaps.push("需求不属于起步的三类：固定摸牌变化 / 受伤后摸牌与回复 / 出牌阶段选敌弃牌");
	if (category && questions.length) gaps.push("存在影响玩法的待确认歧义（见 questions）");
	return { original: text, category, clauses, questions, fields, supported: !!category && questions.length === 0, gaps };
}

export function isSupportedCategory(c) {
	return CATEGORIES.includes(c);
}
export { CATEGORIES };
