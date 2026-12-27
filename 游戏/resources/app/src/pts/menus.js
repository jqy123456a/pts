/* 界面层:主菜单 / 卡组查看 / 技能查看。
 * 与 views.js 的分工:views 负责地图与卡片渲染,本文件负责「屏幕级」的几张纸。
 * 依赖引擎只为一件事:读 lib.translate 拿中文名与技能说明。 */

import { lib, game, ui, _status } from "noname";
import { boot, restart } from "./workshop/boot.js";
import { isLordSkill } from "./reward.js";
import { openScreen, screenButton } from "./screen.js";
import { BAL } from "./balance.js";
import { enemyStats, enemySummary, rankOf } from "./difficulty.js";
import { growthPanel } from "./ui/progress.js";
import { cardName } from "./editing_ui.js";
import { ensureStyle } from "./ui/kit.js";
import { hideThirdParty, setHideThirdParty } from "./heropack.js";

/* 引擎里 div 的默认 display 不是 block,而无 class 的纯文本 div 又正好是
 * 我们所有的标题/描述块。这里只处理「没 class 且没显式设 display」的,
 * 避免把已经用 flex 布局的行容器打散。 */
function blockify(root) {
	const list = root.querySelectorAll("div");
	for (let i = 0; i < list.length; i++) {
		const d = list[i];
		if (!d.className && !d.style.display) {
			d.style.display = "block";
		}
	}
}

const SERIF = "'Songti SC','STSong','SimSun',serif";
const INK = "#1C1A17";
const DIM = "#7C7161";
const GOLD = "#8A5A1E";
const LINE = "rgba(120,104,72,.22)";

function t(id) {
	return (lib.translate && lib.translate[id]) || id;
}

function btn(label, onClick, opts) {
	const o = opts || {};
	const b = document.createElement("div");
	b.className = "pts2-mbtn" + (o.primary ? " primary" : "") + (o.ghost ? " ghost" : "");
	b.textContent = label;
	b.style.cssText =
		"display:block;width:100%;box-sizing:border-box;text-align:center;cursor:pointer;" +
		"padding:13px 22px;margin:0 0 12px 0;border-radius:10px;letter-spacing:3px;" +
		"font-family:" + SERIF + ";font-size:16px;user-select:none;" +
		(o.primary
			? "background:linear-gradient(180deg,#8C5E22,#6E4715);color:#FBF6E9;border:1px solid #6E4715;"
			: "background:rgba(255,255,255,.66);color:" + INK + ";border:1px solid " + LINE + ";") +
		(o.ghost ? "opacity:.72;" : "");
	b.onmouseenter = function () {
		b.style.filter = "brightness(1.05)";
	};
	b.onmouseleave = function () {
		b.style.filter = "";
	};
	b.onclick = onClick;
	return b;
}

/* ---------------- 主菜单 ---------------- */

let newRank = 1;

export function showMainMenu() {
	document.documentElement.style.setProperty("--pts-scale",game.documentZoom || 1);
	ensureStyle();
	const old = document.querySelector(".pts2-title");
	if (old) {
		old.remove();
	}

	const run = _status.ptsState;

	const root = document.createElement("div");
	root.className = "pts2-title";
	root.style.cssText =
		"position:fixed;inset:0;z-index:9993;display:flex;flex-direction:column;" +
		"background:#F7F3E8 url('') center/cover;box-sizing:border-box;padding:24px;overflow:auto;" +
		"font-family:" + SERIF + ";";

	const sheet = document.createElement("div");
	sheet.style.cssText =
		"width:min(450px,100%);flex:none;margin:auto;box-sizing:border-box;padding:24px 30px 20px;border-radius:16px;" +
		"background:linear-gradient(180deg,#FBF8EF 0%,#F2EBD9 100%);" +
		"border:1px solid rgba(120,104,72,.35);box-shadow:0 22px 60px rgba(60,45,20,.22);";

	const title = document.createElement("div");
	title.textContent = "爬 塔 杀";
	title.style.cssText = "display:block;text-align:center;font-size:34px;letter-spacing:10px;color:" + INK + ";";
	const sub = document.createElement("div");
	sub.textContent = "三 国 杀 · 单 人 爬 塔";
	sub.style.cssText =
		"display:block;text-align:center;font-size:12px;letter-spacing:4px;color:" + DIM + ";margin:6px 0 14px;";

	const rule = document.createElement("div");
	rule.style.cssText = "height:1px;background:" + LINE + ";margin:0 0 16px;";

	sheet.appendChild(title);
	sheet.appendChild(sub);
	sheet.appendChild(rule);

	const workshop = btn("创作工坊", async () => {
		try {
			const { showWorkshop } = await import("./workshop/ui.js");
			showWorkshop();
		} catch (error) {
			game.ptsToast("工坊暂时无法打开 " + error.message);
		}
	});
	if (boot?.reason) {
		sub.textContent = "安全启动 · " + boot.reason;
		const note = document.createElement("p");
		note.textContent = "本局进度已保留。请检查工坊数据和扩展，修复后重启。";
		sheet.append(note, workshop, btn("恢复正常启动", () => {
			try { game.ptsSetDirect(); restart(false); }
			catch (error) { note.textContent = error.message; }
		}));
		root.append(sheet);
		document.body.append(root);
		return root;
	}
	const bar = document.createElement("div");
	const tools = document.createElement("section");
	tools.className = "pts-menu-tools";

	if (run) {
		const lv = run.cur ? "第 " + (run.cur.l + 1) + " 层" : "塔底";
		const infoEl = document.createElement("div");
		infoEl.textContent =
			"N" + rankOf(run.difficulty) + " · " + lv + " · " + (t(run.hero) || "?") + " · 体力 " + run.hp + "/" + run.hpMax;
		infoEl.style.cssText =
			"display:block;text-align:center;font-size:12px;letter-spacing:1px;color:" + DIM + ";margin:-6px 0 18px;";
		bar.appendChild(infoEl);

		bar.appendChild(
			btn("继 续 游 戏", function () {
				close();
				if (game.ptsRenderResume) {
					game.ptsRenderResume();
				}
			}, { primary: true })
		);

		let armed = false;
		const giveUp = btn("放弃游戏", function () {
			if (!armed) {
				armed = true;
				giveUp.textContent = "确认放弃";
				giveUp.style.color = "#A8382F";
				giveUp.style.borderColor = "rgba(168,56,47,.5)";
				setTimeout(function () {
					if (armed) {
						armed = false;
						giveUp.textContent = "放弃游戏";
						giveUp.style.color = INK;
						giveUp.style.borderColor = LINE;
					}
				}, 4000);
				return;
			}
			if (game.ptsClearRun) {
				game.ptsClearRun();
			}
			try {
				_status.ptsState = null;
			} catch (e) {}
			close();
			showMainMenu();
		});
		tools.appendChild(giveUp);
	}

	const picker = document.createElement("section");
	picker.className = "pts-rank pts-menu-rank";
	picker.innerHTML =
		'<header><b>新局难度</b><strong></strong><button type="button">查看规则</button></header>' +
		'<div class="pts-ranks" role="group" aria-label="新局难度"></div><p aria-live="polite"></p>';
	const grid = picker.querySelector(".pts-ranks");
	const chooseHero = async () => {
		if (root.inert) return;
		root.inert = true;
		start.textContent = "正在读取武将…";
		try {
			await game.ptsShowHeroSelect(null, newRank);
			close();
		} catch (error) {
			root.inert = false;
			selectRank(newRank);
			game.ptsToast("选将界面加载失败 "+error.message);
		}
	};
	const start = btn("", () => {
		if (!run) return chooseHero();
		const panel = openScreen("开始新游戏");
		panel.body.textContent = "将以 N" + newRank + " 难度开始。点击「确认出战」后会覆盖当前存档，返回主菜单则保留原进度。";
		panel.footer.appendChild(screenButton("选择武将", () => { panel.close(); chooseHero(); }));
		panel.footer.appendChild(screenButton("取消", () => panel.close()));
	}, { primary: !run });
	start.classList.add("pts-start-new");
	function selectRank(n) {
		newRank = rankOf(n);
		picker.querySelector("strong").textContent = "N" + newRank;
		picker.querySelector("p").textContent = (newRank > 1 ? "本档新增 · " : "") + BAL.enemy.ranks[newRank - 1].label;
		for (const b of grid.children) b.setAttribute("aria-pressed", String(Number(b.value) === newRank));
		start.textContent = (run ? "开始新游戏" : "开始游戏") + "  ·  N" + newRank;
	}
	BAL.enemy.ranks.forEach((rule, i) => {
		const b = document.createElement("button");
		b.type = "button";
		b.value = i + 1;
		b.textContent = "N" + (i + 1);
		b.title = rule.label;
		b.onclick = () => selectRank(i + 1);
		grid.appendChild(b);
	});
	picker.querySelector("header button").onclick = () => showDifficulty(newRank, true);
	selectRank(newRank);
	bar.append(picker, start);
	tools.appendChild(
		btn("设 置", function () {
			/* 不要关掉主菜单:设置面板盖在它上面,关掉设置就自然回到菜单。
			 * (关掉再开的话,用户关掉设置后会面对一片空屏) */
			showSettings();
		})
	);
	tools.appendChild(
		btn("退出游戏", function () {
			try {
				window.close();
			} catch (e) {
				console.error(e);
			}
		}, { ghost: true })
	);

	tools.insertBefore(workshop, tools.lastChild);
	sheet.append(bar, tools);

	const foot = document.createElement("div");
	foot.textContent = run ? "继续游戏保留存档难度 N" + rankOf(run.difficulty) : "十五层闯关 · 十档难度";
	foot.style.cssText = "display:block;text-align:center;font-size:11px;letter-spacing:2px;color:#9A9080;margin-top:8px;";
	sheet.appendChild(foot);

	blockify(sheet);
	root.appendChild(sheet);
	document.body.appendChild(root);
	boot?.ready();

	function close() {
		root.remove();
	}

	return root;
}

// 主菜单与地图共用难度详情，均只读。
export function showDifficulty(initial, fromMenu = false) {
	const panel = openScreen(fromMenu ? "新局难度" : "本局难度");
	panel.root.querySelector(".pts2-sheet").style.maxWidth = "640px";
	const wrap = document.createElement("section");
	wrap.className = "pts-rank";
	wrap.innerHTML =
		'<header><strong></strong><span></span></header>' +
		'<dl aria-live="polite"></dl><p class="pts-rank-rule"></p><p class="pts-rank-support"></p>';
	panel.body.appendChild(wrap);
	const selected = rankOf(initial);
	function paint() {
		wrap.querySelector("strong").textContent = "N" + selected;
		wrap.querySelector("header span").textContent = (selected === 1 ? "" : "在上一档基础上 · ") + BAL.enemy.ranks[selected - 1].label;
		wrap.querySelector("dl").innerHTML = [
			["普通主将", "battle", true], ["精英主将", "elite", true],
			["首领", "boss", true], [selected === 10 ? "普通及精英副将" : "副将", "battle", false],
		].map(([name, type, leader]) => "<dt>" + name + "</dt><dd>" + enemySummary(selected, type, leader) + "</dd>").join("");
		const double = enemyStats(selected, "elite", true).wushuang;
		wrap.querySelector(".pts-rank-rule").textContent = double
			? "无双生效时，抵挡其杀需要两张闪，与其决斗每次需要打出两张杀。"
			: "体力变化以敌将原有属性为基准。难度在选将后锁定。";
		const { hand, armor, drawTurns } = BAL.support;
		wrap.querySelector(".pts-rank-support").textContent = `玩家起手 ${BAL.openingHand} 张。每名副将补 ${hand} 张起手牌、${armor} 点护甲。双敌前 ${drawTurns[1]} 回合、三敌前 ${drawTurns[2]} 回合，每回合多摸 1 张（固定摸牌除外）。`;
	}
	const confirm = document.createElement("button");
	confirm.className = "pts-rank-confirm";
	confirm.textContent = fromMenu ? "返回主菜单" : "返回地图";
	confirm.onclick = () => panel.close();
	panel.footer.appendChild(confirm);
	paint();
}

/* ---------------- 设置 ---------------- */

export function showSettings(battle = false) {
	ensureStyle();
	const pause = battle && !_status.paused2;
	if (pause) game.pause2();
	const s = openScreen(battle ? "战斗设置" : "游戏设置", () => { if (pause) game.resume2(); });
	s.root.querySelector(".pts2-sheet").style.maxWidth = "620px";
	s.root.classList.add("pts-settings");
	const wrap = document.createElement("div");
	wrap.style.cssText = "text-align:left;padding:4px 6px 10px;";

	function row(label, desc, node) {
		const r = document.createElement("div");
		r.style.cssText =
			"padding:14px 4px;border-bottom:1px dashed " + LINE + ";display:flex;" +
			"align-items:center;justify-content:space-between;gap:16px;";
		const left = document.createElement("div");
		const n = document.createElement("div");
		n.textContent = label;
		n.style.cssText = "font-family:" + SERIF + ";font-size:16px;color:" + INK + ";letter-spacing:1px;";
		const d = document.createElement("div");
		d.textContent = desc;
		d.style.cssText = "font-size:12px;color:" + DIM + ";margin-top:5px;line-height:1.6;";
		left.appendChild(n);
		left.appendChild(d);
		r.appendChild(left);
		if (node) {
			r.appendChild(node);
		}
		wrap.appendChild(r);
		return r;
	}

	/* 武将范围开关 */
	const sw = document.createElement("div");
	function paintSw() {
		const on = hideThirdParty();
		sw.textContent = on ? "仅三国杀" : "全部武将";
		sw.style.cssText =
			"flex:0 0 auto;cursor:pointer;padding:8px 16px;border-radius:8px;font-family:" + SERIF +
			";font-size:14px;letter-spacing:1px;user-select:none;border:1px solid " +
			(on ? "rgba(160,120,50,.55)" : LINE) + ";background:" +
			(on ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.35)") + ";color:" + (on ? GOLD : DIM) + ";";
	}
	paintSw();
	sw.onclick = function () {
		setHideThirdParty(!hideThirdParty());
		paintSw();
	};
	if (!battle) row("武将范围", "隐藏 DIY / 联动 / 变体镜像，只留三国杀里的武将。改完下次进选将生效。", sw);

	function choices(label, options, initial, onChange) {
		const box = document.createElement("section");
		box.className = "pts-choice";
		function paint(value) {
			for (const b of box.children) b.setAttribute("aria-pressed", String(b.value === value));
		}
		for (const [value, text] of options) {
			const b = document.createElement("button");
			b.type = "button";
			b.value = value;
			b.textContent = text;
			b.onclick = () => { paint(value); onChange(value); };
			box.appendChild(b);
		}
		paint(initial);
		row(label, "", box);
	}
	const scale = document.createElement("section");
	scale.className = "pts-choice";
	const reset = document.createElement("button");
	reset.textContent = lib.config.ui_zoom || "100%";
	for (const delta of [-10, 0, 10]) {
		const b = delta ? document.createElement("button") : reset;
		if (delta) b.textContent = delta > 0 ? "＋" : "−";
		b.title = delta > 0 ? "放大" : delta < 0 ? "缩小" : "恢复 100%";
		b.onclick = () => { reset.textContent = game.ptsZoomBy(delta) + "%"; s.fit(); };
		scale.appendChild(b);
	}
	row("画面缩放", "点击百分比重置。窗口较小时会限制实际放大倍数。", scale);
	choices("游戏速度", [["vslow","慢"],["slow","较慢"],["mid","标准"],["fast","较快"],["vfast","快"],["vvfast","很快"]],
		lib.config.game_speed || "mid", value => game.saveConfig("game_speed", value));
	choices("战斗动画", [["on","开启"],["off","关闭"]],lib.config.animation === false ? "off" : "on",
		value => game.saveConfig("animation",value === "on"));
	for (const [key,label] of [["volumn_audio","音效音量"],["volumn_background","音乐音量"]]) {
		const control = document.createElement("section");
		control.className = "pts-choice";
		const slider = document.createElement("input");
		slider.type = "range";
		slider.setAttribute("aria-label",label);
		slider.min = 0;
		slider.max = 8;
		slider.value = lib.config[key] ?? 8;
		const value = document.createElement("output");
		value.textContent = slider.value;
		slider.oninput = () => {
			value.textContent = slider.value;
			game.saveConfig(key, Number(slider.value));
			if (key === "volumn_background" && ui.backgroundMusic) ui.backgroundMusic.volume = slider.value / 8;
		};
		control.append(slider, value);
		row(label,"",control);
	}
	if (!battle) row("关于爬塔杀", "本游戏免费，基于开源项目《无名杀》开发，遵循 GPLv3 协议。原项目 github.com/libccy/noname，协议全文见 www.gnu.org/licenses/gpl-3.0.html。");

	blockify(wrap);
	s.body.appendChild(wrap);
	s.footer.innerHTML = "";
	return s;
}

/* ---------------- 卡组查看 ---------------- */

export function showDeckPanel(state) {
	ensureStyle();
	const s = openScreen("卡 组");
	const deck = (state && state.deck) || [];
	const counts = new Map();
	for (const str of deck) {
		const name = cardName(str);
		counts.set(name, (counts.get(name) || 0) + 1);
	}
	const wrap = document.createElement("div");
	wrap.style.cssText = "text-align:left;padding:2px 6px 8px;";

	const head = document.createElement("div");
	head.style.cssText =
		"font-size:12px;letter-spacing:2px;color:" + DIM + ";margin-bottom:14px;text-align:center;";
	head.textContent = "共 " + deck.length + " 张 · " + counts.size + " 种 · 敌我共用牌堆";
	wrap.appendChild(head);

	const grid = document.createElement("div");
	grid.style.cssText =
		"display:flex;flex-wrap:wrap;gap:10px;justify-content:center;text-align:center;";
	const kinds = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
	for (let i = 0; i < kinds.length; i++) {
		const name = kinds[i];
		const chip = document.createElement("div");
		chip.style.cssText =
			"min-width:92px;padding:10px 14px;border-radius:10px;background:rgba(255,255,255,.7);" +
			"border:1px solid " + LINE + ";";
		const n = document.createElement("div");
		n.textContent = name;
		n.style.cssText = "font-family:" + SERIF + ";font-size:17px;color:" + INK + ";letter-spacing:1px;";
		const c = document.createElement("div");
		c.textContent = "× " + counts.get(name);
		c.style.cssText = "font-size:12px;color:" + GOLD + ";margin-top:4px;letter-spacing:1px;";
		chip.appendChild(n);
		chip.appendChild(c);
		grid.appendChild(chip);
	}
	if (!kinds.length) {
		const empty = document.createElement("div");
		empty.textContent = "牌组是空的";
		empty.style.cssText = "color:" + DIM + ";padding:24px 0;";
		grid.appendChild(empty);
	}
	wrap.appendChild(grid);
	blockify(wrap);
	s.body.appendChild(wrap);
	s.footer.innerHTML = "";
	return s;
}

/* ---------------- 技能查看 ---------------- */

export function skillNotice(id) {
	return isLordSkill(id, lib) ? "主公技 · 爬塔模式下不可用" : "";
}

export function showSkillsPanel(state, onDismiss) {
	ensureStyle();
	const s = openScreen("技能与本局加成", onDismiss);
	growthPanel(s,state,skillNotice);
	return s;
}
