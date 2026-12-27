/* 三个界面的渲染器:地图 / 卡牌选择(奖励·商店共用) / 事件弹窗。纯 DOM,不依赖 noname。 */

import { landscape, mapIcon } from "./landscape.js";
import { T, NODE_META, NODE_ORDER, ensureStyle, el, btn, titleBlock, statCard, svgIcon, toInk } from "./kit.js";
import { beforeBoss } from "../supply.js";
import { BAL } from "../balance.js";
import { rankOf } from "../difficulty.js";

const ROW_H = 112;
const PAD_Y = 66;
const VB_W = 940; /* 连线的 viewBox 宽度:横向按百分比缩放,纵向用真实 px */
const SIZE = { normal: 54, boss: 72 };

function sizeOf(type) {
	return type === "boss" ? SIZE.boss : SIZE.normal;
}

/* ---------------- 地图 ---------------- */

/* gen.js 里 node.c 是数组索引、node.col 才是列位(0..3)。
 * 这里两种都认:先按索引取,取不到再按 col 兜底,避免数据来自不同版本时炸掉。 */
function nodeAt(layer, c) {
	if (!layer) {
		return null;
	}
	if (layer[c]) {
		return layer[c];
	}
	for (const n of layer) {
		if (n.col === c) {
			return n;
		}
	}
	return null;
}

export function renderMap(host, state, edges, handlers) {
	ensureStyle();
	handlers = handlers || {};
	const old = host.querySelector(".pts2-root");
	const previous = old?.querySelector(".pts2-scroll")?.scrollTop;
	if (old) {
		old.remove();
	}
	const L = state.layers.length;
	const H = L * ROW_H + 2 * PAD_Y;

	/* 同时带 pts-root，兼容 battle.js 的 clearPtsUI() */
	const root = el("div", "pts2-root pts2-root--paper pts-root");
	root.dataset.floor = state.cur?.l ?? -1;
	root.appendChild(el("div", "pts2-deco")).innerHTML = landscape();

	const hud = el("div", "pts2-hud");
	hud.innerHTML = mapHud(state);
	root.appendChild(hud);

	/* 图例:一个图标一条说明。顺序固定,不做「只显示出现过的类型」,
	 * 因为玩家第一次看到某个图标时,正是最需要图例的时候。 */
	const legend = el("div", "pts2-legend");
	legend.innerHTML =
		'<span class="lb">图例</span>' +
		NODE_ORDER.map(function (k) {
			const m = NODE_META[k];
			return (
				'<span class="pts2-chip" style="color:' + m.color + '">' +
				'<i>' + mapIcon(k) + "</i>" +
				"<b style=\"color:#3F453F\">" + m.label + "</b>" +
				"<u>" + m.hint + "</u></span>"
			);
		}).join("") +
		'<span class="lb" style="color:#A29882;letter-spacing:1px">· 金线可行 · 墨线已过</span>';
	root.appendChild(legend);

	const scroll = el("div", "pts2-scroll");
	const canvas = el("div", "pts2-canvas", "width:100%;height:" + H + "px;");
	scroll.appendChild(canvas);
	root.appendChild(scroll);
	host.appendChild(root);

	/* 横向用百分比:窗口多宽,四列就匀开多宽,不会被裁 */
	const pctCol = (col) => ((col + 0.5) / 4) * 100 + "%";
	const px = (l, c) => {
		const node = nodeAt(state.layers[l], c);
		if (!node) {
			return null;
		}
		return { x: ((node.col + 0.5) / 4) * VB_W, y: PAD_Y + (L - 1 - l) * ROW_H + ROW_H / 2 };
	};
	const hasEdge = (l, a, b) => edges.indexOf(l + "," + a + "," + b) !== -1;

	const walked = {};
	for (let i = 1; i < state.path.length; i++) {
		walked[state.path[i - 1].l + "," + state.path[i - 1].c + "," + state.path[i].c] = true;
	}
	const open = {};
	if (state.cur) {
		const nxt = state.layers[state.cur.l + 1] || [];
		for (const n of nxt) {
			if (hasEdge(state.cur.l, state.cur.c, n.c)) {
				open[state.cur.l + "," + state.cur.c + "," + n.c] = true;
			}
		}
	}

	// 先画未走路线，再叠加来路和可选路径，交叉处保持金线连续。
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("class", "pts2-edge");
	svg.setAttribute("width", VB_W);
	svg.setAttribute("height", H);
	svg.setAttribute("viewBox", "0 0 " + VB_W + " " + H);
	svg.setAttribute("preserveAspectRatio", "none");
	svg.style.width = "100%";
	svg.style.height = H + "px";
	const strokes = { future: "", past: "", next: "" };
	for (const e of edges) {
		const p = e.split(",").map(Number);
		const a = px(p[0], p[1]);
		const b = px(p[0] + 1, p[2]);
		if (!a || !b) {
			continue;
		}
		const key = p[0] + "," + p[1] + "," + p[2];
		const kind = walked[key] ? "past" : open[key] ? "next" : "future";
		const d = "M" + a.x + " " + a.y + "L" + b.x + " " + b.y;
		strokes[kind] += '<path class="' + kind + '" data-route="' + key + '" d="' + d + '"/>';
	}
	svg.innerHTML = strokes.future + strokes.past + strokes.next;
	canvas.appendChild(svg);

	for (let l = 0; l < L; l++) {
		const tag = el("div", "pts2-layer");
		if (state.cur?.l === l) tag.classList.add("here");
		tag.style.top = PAD_Y + (L - 1 - l) * ROW_H + ROW_H / 2 - 8 + "px";
		tag.textContent = "第" + (l + 1) + "层";
		canvas.appendChild(tag);
	}

	/* 悬浮提示:每个节点说清「是什么 + 干什么」 */
	const tip = el("div", "pts2-tip");
	canvas.appendChild(tip);
	let highlighted;
	const showTip = (meta, node, p, s, route) => {
		highlighted?.classList.remove("hover");
		highlighted = route;
		route?.classList.add("hover");
		tip.innerHTML = "<b>" + meta.label + "</b><u>" + meta.hint + "</u>";
		const half = tip.offsetWidth / 2 + 4;
		tip.style.left = "clamp(" + half + "px," + pctCol(node.col) + ",calc(100% - " + half + "px))";
		const top = p.y - s / 2 - 15;
		tip.style.top = (top - tip.offsetHeight < scroll.scrollTop ? p.y + s / 2 + 15 + tip.offsetHeight : top) + "px";
		tip.style.opacity = 1;
	};
	const hideTip = () => {
		tip.style.opacity = 0;
		highlighted?.classList.remove("hover");
		highlighted = null;
	};

	for (let l = 0; l < L; l++) {
		for (const node of state.layers[l]) {
			const meta = { ...(NODE_META[node.type] || NODE_META.battle) };
			if (node.type === "rest") meta.hint = "回复" + BAL.rest.heal + "点，满血" +
				(beforeBoss(l) ? "首领战起手+" + BAL.rest.bossOpening : "获" + BAL.rest.fullGold + "金币");
			if (node.type === "elite" && beforeBoss(l)) meta.hint = "胜利后先回复" + BAL.lastEliteHeal + "点再领奖";
			if (node.type === "boss" && state.bossCamp) meta.hint = "篝火补给 · 起手+" + BAL.rest.bossOpening;
			const p = px(l, node.c);
			if (!p) {
				continue;
			}
			const s = sizeOf(node.type);
			const isCur = !!(state.cur && state.cur.l === l && state.cur.c === node.c);
			const reachable = state.cur
				? state.cur.l + 1 === l && hasEdge(state.cur.l, state.cur.c, node.c)
				: l === 0;

			const box = el("div", "pts2-mapnode " + meta.shape);
			box.style.width = s + "px";
			box.style.height = s + "px";
			box.style.left = pctCol(node.col);
			box.style.marginLeft = -s / 2 + "px";
			box.style.top = p.y - s / 2 + "px";
			box.style.color = meta.color;
			box.dataset.kind = node.type;
			box.setAttribute("aria-label", "第" + (l+1) + "层 " + meta.label + " · " + meta.hint);

			box.classList.add(isCur ? "cur" : reachable ? "reach" : "locked");

			const bd = el("div", "bd");
			const ic = el("div", "ic2");
			ic.innerHTML = mapIcon(node.type);
			bd.appendChild(ic);
			box.appendChild(bd);

			if (isCur) {
				const pin = el("div", "pts2-pin");
				pin.textContent = "你在此";
				box.appendChild(pin);
			}
			const route = reachable && state.cur
				? svg.querySelector('[data-route="' + [state.cur.l,state.cur.c,node.c].join(",") + '"]') : null;
			box.onmouseenter = () => showTip(meta, node, p, s, route);
			box.onmouseleave = hideTip;
			if (reachable) {
				box.tabIndex = 0;
				box.setAttribute("role","button");
				box.onfocus = () => { if (box.matches(":focus-visible")) box.onmouseenter(); };
				box.onblur = hideTip;
				box.onkeydown = e => {
					if (!document.querySelector(".pts2-screen") && (e.key === "Enter" || e.key === " ")) {
						e.preventDefault();
						if (!e.repeat) box.click();
					}
				};
				box.onclick = () => {
					hideTip();
					handlers.onNode && handlers.onNode(l, node.c, node);
				};
			}
			canvas.appendChild(box);
		}
	}

	// 在首次绘制前就对准当前层和下一层，避免先显示塔顶再跳回。
	// 缩放或顶栏换行后重新取可见高度，玩家主动滚动时不抢回视角。
	const here = state.cur ? state.cur.l : 0;
	const next = state.cur ? Math.min(L - 1, here + 1) : 0;
	const center = PAD_Y + (L - 1 - (here + next) / 2) * ROW_H + ROW_H / 2;
	const target = () => Math.max(0, center - scroll.clientHeight / 2);
	const advance = old && Number(old.dataset.floor) + 1 === here && previous != null;
	const animate = advance && Math.abs(previous-target()) <= ROW_H*1.5 &&
		!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	scroll.scrollTop = animate ? previous : target();
	if (animate) scroll.scrollTo({top:target(), behavior:"smooth"});
	let height = scroll.clientHeight;
	const observer = new ResizeObserver(() => {
		if (!root.isConnected) observer.disconnect();
		else if (height !== scroll.clientHeight) {
			height = scroll.clientHeight;
			hideTip();
			scroll.scrollTop = target();
		}
	});
	observer.observe(scroll);
	return root;
}

export function mapHud(state) {
	const low = state.hp <= 2;
	const lv = state.cur ? state.cur.l + 1 : 1;
	return (
		statCard("体力", state.hp + " / " + state.hpMax, low ? "#A8382F" : "#8A4A3C") +
		statCard("金币", state.gold, "#8A6A2A") +
		statCard("卡组", (state.deck || []).length, "#4E6C84", "deck") +
		statCard("层数", lv + " / " + state.layers.length, "#4B7B5E") +
		statCard("难度", "N" + rankOf(state.difficulty), "#9E3B31", "difficulty") +
		statCard("技能与加成", (state.skills || []).join(" · ") || "查看", "#6E5424", "skills") +
		'<div class="pts2-hero">' +
		(state.heroImg
			? '<img src="' + state.heroImg + '" onerror="this.style.display=\'none\'">'
			: "") +
		"<i>" + (state.heroName || state.hero || "") + "</i></div>" +
		'<div class="pts2-save" role="button">存 档 退 出</div>'
	);
}

/* ---------------- 卡牌选择(奖励 / 商店共用) ---------------- */

export function renderChoices(host, cfg) {
	ensureStyle();
	host.innerHTML = "";
	const wrap = el("div", "pts2-paper");
	wrap.style.cssText = "width:100%;max-width:" + (cfg.maxWidth || 920) + "px;margin:auto;";

	if (cfg.title) {
		wrap.appendChild(titleBlock(cfg.title, cfg.subtitle));
	}
	if (cfg.gold !== undefined && cfg.gold !== null) {
		const g = el("div", "pts2-gold");
		g.innerHTML = "金币 <b>" + cfg.gold + "</b>" + (cfg.goldNote ? "<u>" + cfg.goldNote + "</u>" : "");
		g.style.fontFamily = T.serif;
		wrap.appendChild(g);
	}
	if (cfg.note) {
		const n = el("div", "pts2-note");
		n.textContent = cfg.note;
		wrap.appendChild(n);
	}

	const grid = el("div", "pts2-grid");
	for (const c of cfg.cards) {
		/* 调用方给的还是暗底配色,这里统一压成纸底可读的墨色 */
		const ink = toInk(c.color || T.gold);
		const card = el("div", "pts2-card" + (c.disabled || c.sold ? " dead" : " pick"));
		card.style.width = (c.width || 176) + "px";
		card.style.minHeight = (c.height || 246) + "px";

		const bar = el("div", "bar");
		bar.textContent = c.bar || "";
		bar.style.color = ink;
		card.appendChild(bar);

		const art = el("div", "art");
		art.style.color = ink;
		art.innerHTML =
			'<span class="ring" style="border-color:' + ink + '"></span>' +
			(c.icon
				? '<span class="ic">' + svgIcon(c.icon) + "</span>"
				: '<span class="glyph">' + (c.glyph || "牌") + "</span>");
		card.appendChild(art);

		const body = el("div", "body");
		body.innerHTML =
			'<div class="name" style="color:' + ink + '">' + (c.name || "") + "</div>" +
			'<div class="desc">' + (c.desc || "") + "</div>";
		if (c.price !== undefined) {
			const pr = el("div", "price" + (c.poor ? " poor" : ""));
			pr.innerHTML = "◆ " + c.price + (c.priceUnit || "");
			body.appendChild(pr);
		}
		card.appendChild(body);

		if (c.sold) {
			const s = el("div", "pts2-sold");
			s.textContent = "售 罄";
			card.appendChild(s);
		}
		if (!c.disabled && !c.sold) {
			card.onclick = c.onPick;
		}
		grid.appendChild(card);
	}
	wrap.appendChild(grid);

	if (cfg.footer && cfg.footer.length) {
		const f = el("div", "pts2-foot");
		for (const b of cfg.footer) {
			f.appendChild(btn(b.label, b.onClick, { kind: b.kind, disabled: b.disabled }));
		}
		wrap.appendChild(f);
	}
	host.appendChild(wrap);
	return wrap;
}

/* ---------------- 事件(宝箱 / 篝火 / 事件) ---------------- */

export function renderEvent(host, cfg) {
	ensureStyle();
	host.innerHTML = "";
	const wrap = el("div", "pts2-paper");
	wrap.style.cssText = "width:100%;max-width:640px;margin:auto;";
	if (cfg.title) {
		wrap.appendChild(titleBlock(cfg.title, cfg.subtitle));
	}

	const box = el("div", "pts2-event");
	const color = toInk(cfg.color || T.gold);
	box.innerHTML =
		'<div class="sigil" style="color:' + color + ";border-color:" + color + '99">' +
		svgIcon(cfg.icon || "chest") +
		"</div>" +
		'<div class="lines">' + (cfg.lines || "") + "</div>";
	wrap.appendChild(box);

	const f = el("div", "pts2-foot");
	f.appendChild(btn(cfg.footLabel || "继 续", cfg.onClose, { kind: "primary" }));
	wrap.appendChild(f);
	host.appendChild(wrap);
	return wrap;
}
