// In-page scenario driver. Trusted test code; it receives only data (case index/setup),
// never the expected results. Uses the real noname engine exposed by mode/pts.js.
const P = game.players;
const p = P[0], a = P[1], b = P[2], c = P[3];
const S = { spade: "spade", heart: "heart", club: "club", diamond: "diamond" };
const ID = __ID;
const mk = (name, suit, num) => game.createCard(name, S[suit] || suit, num);
const h = pl => pl.countCards("h");

function resetBase() {
	for (const pl of game.players) {
		for (const s of pl.getSkills(false, false, false).slice()) pl.removeSkill(s);
		pl.storage = {};
		pl.tempSkills = {};
		pl.initedSkills = [];
		pl.awakenedSkills = [];
		pl.disabledSkills = {};
		pl.hiddenSkills = [];
		pl.invisibleSkills = [];
		pl.additionalSkills = {};
		pl.maxHp = 4;
		pl.hp = 3;
		pl.hujia = 0;
		pl.update();
		pl.ptsSupportTurns = 0;
	}
	game.ptsHero.ptsSupportTurns = 0;
	game.ptsHero.ptsSupportDraw = false;
	ui.cardPile.innerHTML = "";
	ui.discardPile.innerHTML = "";
	ui.ordering.innerHTML = "";
	_status.currentPhase = undefined;
	for (const pl of P) pl.update();
	// default draw pile so that ordinary draw() works (tests needing a specific top call setPile afterwards)
	const suits = ["spade", "heart", "club", "diamond"];
	for (let k = 0; k < 30; k++) ui.cardPile.appendChild(mk("shan", suits[k % 4], (k % 12) + 1));
}

// Complete the deck after resetBase so that ui.cardPile.childNodes[0] is the next drawn card.
function setPile(cards) {
	ui.cardPile.innerHTML = "";
	for (const card of cards) ui.cardPile.appendChild(card);
}
const pileTop = () => Array.from(ui.cardPile.childNodes);
const pileIdx = card => Array.from(ui.cardPile.childNodes).indexOf(card);

function skillAvailable(pl, id = ID) {
	try {
		return !!lib.filter.filterEnable({ type: "phase", name: "phaseUse", player: pl }, pl, id);
	} catch (e) {
		return "ERR:" + e.message;
	}
}
function canFirstTarget(pl, target) {
	const info = lib.skill[ID];
	if (!info.filterTarget) return null;
	ui.selected.targets.length = 0;
	try {
		return !!info.filterTarget(null, pl, target);
	} finally {
		ui.selected.targets.length = 0;
	}
}
function canNextTarget(pl, selected, target) {
	const info = lib.skill[ID];
	if (!info.filterTarget) return null;
	ui.selected.targets.length = 0;
	ui.selected.targets.push(...selected);
	try {
		return !!info.filterTarget(null, pl, target);
	} finally {
		ui.selected.targets.length = 0;
	}
}

// ---- AI forcing helpers (the dialogs are still the engine's real ones) ----
function patchChoose(pl, method, aiFn) {
	const orig = pl[method];
	pl[method] = function (...args) {
		const first = args[0];
		if (first && typeof first === "object" && !Array.isArray(first)) {
			args[0] = Object.assign({}, first);
			args[0].ai = aiFn;
		}
		return orig.apply(this, args);
	};
	return () => {
		pl[method] = orig;
	};
}
function patchBool(pl, decide) {
	const orig = pl.chooseBool;
	pl.chooseBool = function (...args) {
		const e = orig.apply(this, args);
		const set = e.set;
		e.ai = () => decide;
		e.set = function (k, v) {
			if (k === "ai") return set.call(this, k, () => decide);
			return set.call(this, k, v);
		};
		return e;
	};
	return () => {
		pl.chooseBool = orig;
	};
}
function patchCardTarget(pl, ai1, ai2) {
	const orig = pl.chooseCardTarget;
	pl.chooseCardTarget = function (...args) {
		const first = args[0];
		if (first && typeof first === "object" && !Array.isArray(first)) {
			args[0] = Object.assign({}, first);
			if (ai1) args[0].ai1 = ai1;
			if (ai2) args[0].ai2 = ai2;
		}
		return orig.apply(this, args);
	};
	return () => {
		pl.chooseCardTarget = orig;
	};
}
function patchControl(pl, decide) {
	const orig = pl.chooseControl;
	pl.chooseControl = function (...args) {
		const first = args[0];
		if (first && typeof first === "object" && !Array.isArray(first)) {
			args[0] = Object.assign({}, first);
			args[0].ai = decide;
		} else {
			const e = orig.apply(this, args);
			const set = e.set;
			e.ai = decide;
			e.set = function (k, v) {
				if (k === "ai") return set.call(this, k, decide);
				return set.call(this, k, v);
			};
			return e;
		}
		return orig.apply(this, args);
	};
	return () => {
		pl.chooseControl = orig;
	};
}
function countCalls(pl, method, record) {
	const orig = pl[method];
	pl[method] = function (...args) {
		if (record) record.push(method);
		return orig.apply(this, args);
	};
	return () => {
		pl[method] = orig;
	};
}

// Create a turn (phase event) for `who` with a limited phase list, then await it.
async function runTurn(who, phaseList) {
	const ev = who.phase();
	if (phaseList) ev.phaseList = phaseList;
	await ev;
}

// Add a temporary driver trigger (forced, silent) for orchestrating setup events.
function addProbe(owner, trigger, content, filter) {
	const name = "__probe_" + Math.random().toString(36).slice(2, 8);
	lib.skill[name] = { trigger, forced: true, silent: true, charlotte: true, filter, content };
	game.finishSkill(name);
	owner.addSkill(name);
	return name;
}

// Fire a trigger name on a dummy event owned by `who` (used for "phaseUseBegin" style hooks
// without running a full phase's chooseToUse dialog).
async function fireTrigger(who, name) {
	const ev = game.createEvent("__probe_event_" + name);
	ev.player = who;
	ev.setContent(async function () {});
	const trig = ev.trigger(name);
	if (trig) await trig;
	await ev;
}

