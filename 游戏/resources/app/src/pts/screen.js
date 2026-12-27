/* 满屏节点交互层:商店/奖励/宝箱/篝火/事件共用浮层。
 *
 * v10:不再借用引擎 dialog —— 引擎把 .dialog 的顶层尺寸/定位写死在样式表里
 * (宽 400、top 固定),撑开内容后会顶出屏幕,且内容容器被绝对定位。
 * 这里改为自建全屏浮层:与地图层同一套纸色语言、宽度按卡片设计值(920),
 * 高度封顶 86vh,内容区内部滚动。对外接口 { body, footer, close } 不变。
 */

import { ensureStyle } from "./ui/kit.js";

const MAX_W = 920;
const VH = 0.86;
const Z = 9995;

/* Chromium 默认是「浮层滚动条」,不滚动就不显示 —— 玩家会以为界面被截断了。
 * 这里把滚动条做成常显的细条。 */
function ensureScrollStyle() {
	if (document.getElementById("pts2-scroll-style")) {
		return;
	}
	const st = document.createElement("style");
	st.id = "pts2-scroll-style";
	st.innerHTML =
		".pts2-scrollbody{scrollbar-width:thin;scrollbar-color:rgba(120,104,72,.42) transparent;}" +
		".pts2-scrollbody::-webkit-scrollbar{width:9px;}" +
		".pts2-scrollbody::-webkit-scrollbar-track{background:rgba(120,104,72,.06);border-radius:6px;}" +
		".pts2-scrollbody::-webkit-scrollbar-thumb{background:rgba(120,104,72,.45);" +
		"border-radius:6px;border:2px solid transparent;background-clip:padding-box;}" +
		".pts2-scrollbody::-webkit-scrollbar-thumb:hover{background:rgba(120,104,72,.68);" +
		"border:2px solid transparent;background-clip:padding-box;}";
	document.head.appendChild(st);
}

export function openScreen(title, onDismiss, canDismiss) {
	/* 进战斗时页面会 reload,reload 后直接进对局、不经过地图渲染,
	 * 于是 ensureStyle() 一次都没跑过 —— 纸面样式(含 .pts2-screen div 复位)此时不存在,
	 * 弹层里的文字会被引擎的全局 div{position:absolute} 拽出文档流,和按钮叠在一起。
	 * 所以每个纸面板自己保证样式已注入。 */
	ensureStyle();
	/* 同一时刻只留一层纸面板:重复点击不会叠出一堆 */
	document.querySelectorAll(".pts2-screen").forEach(e => e.ptsClose ? e.ptsClose() : e.remove());
	const root = document.createElement("div");
	root.className = "pts2-screen";
	root.style.cssText =
		"position:fixed;inset:0;z-index:" + Z + ";display:flex;align-items:center;justify-content:center;" +
		"background:rgba(24,22,19,.42);box-sizing:border-box;padding:24px;" +
		"font-family:'Songti SC','SimSun',serif;";

	const sheet = document.createElement("div");
	sheet.className = "pts2-sheet";
	sheet.style.cssText =
		"display:block;position:relative;width:min(" + MAX_W + "px,94vw);max-height:" + Math.round(VH * 100) + "vh;" +
		"overflow:hidden;box-sizing:border-box;" +
		"background:#FBF9F4;border:1px solid rgba(28,26,23,.16);border-radius:14px;" +
		"box-shadow:0 24px 60px rgba(0,0,0,.34);";

	/* 标题条 */
	const head = document.createElement("div");
	head.style.cssText =
		"display:block;position:relative;width:auto;height:52px;line-height:52px;" +
		"padding:0 22px;border-bottom:1px solid rgba(28,26,23,.10);";
	const htxt = document.createElement("div");
	htxt.textContent = String(title || "");
	htxt.style.cssText = "display:inline-block;font-size:19px;letter-spacing:4px;color:#1C1A17;";
	const x = document.createElement("button");
	x.textContent = "✕";
	x.title = "关闭";
	x.style.cssText =
		"position:absolute;right:12px;top:12px;border:none;background:transparent;" +
		"font-size:17px;line-height:1;color:#8A8378;cursor:pointer;padding:8px 10px;border-radius:8px;";
	head.appendChild(htxt);
	head.appendChild(x);

	/* 滚动区:面板内容挂这里 */
	const scroll = document.createElement("div");
	scroll.className = "pts2-scrollbody";
	scroll.style.cssText = "display:block;position:relative;width:auto;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;padding:6px 16px 16px;";

	const body = document.createElement("div");
	body.dataset.ptsVer = "v11";
	body.style.cssText = "display:block;position:relative;width:100%;box-sizing:border-box;text-align:center;";

	const footer = document.createElement("div");
	footer.style.cssText =
		"display:block;width:100%;box-sizing:border-box;text-align:center;padding:14px 0 0 0;";

	scroll.appendChild(body);
	scroll.appendChild(footer);

	/* 滚动提示:内容超出时底部渐隐 + 「↓ 还有更多」,滚到底自动消失。
	 * 不加这个,玩家看到末尾被切一半,会以为界面坏了。 */
	const hint = document.createElement("div");
	hint.className = "pts2-scrollhint";
	hint.textContent = "↓ 还 有 更 多 · 滚 动 查 看";
	hint.style.cssText =
		"position:absolute;left:1px;right:1px;bottom:1px;text-align:center;pointer-events:none;" +
		"padding:18px 0 8px;font-size:11px;letter-spacing:3px;color:#8A7B5E;opacity:0;" +
		"transition:opacity .18s;border-radius:0 0 14px 14px;" +
		"background:linear-gradient(180deg,rgba(251,249,244,0),rgba(251,249,244,.97) 62%);";

	sheet.appendChild(head);
	sheet.appendChild(scroll);
	sheet.appendChild(hint);
	root.appendChild(sheet);

	ensureScrollStyle();
	function updateHint() {
		// 最后的 16px 是留白，不遮住已经完整显示的价格。
		const more = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > 16;
		hint.style.opacity = more ? "1" : "0";
	}
	scroll.addEventListener("scroll", updateHint);

	/* 尺寸自管:引擎/浏览器对「flex 列 + auto 高」在这套页面里算不出高度,
	 * 这里直接按 head + 内容 + footer 算,封顶 86vh,超出走内部滚动。 */
	let raf = 0;
	function fit() {
		raf = 0;
		if (closed) return;
		const vh = window.innerHeight || 768;
		const headH = head.offsetHeight || 52;
		const need = headH + body.scrollHeight + footer.offsetHeight + 30;
		const h = Math.min(Math.max(need, 240), Math.round(vh * VH));
		sheet.style.height = h + "px";
		const pinned = footer.parentNode === sheet ? footer.offsetHeight : 0;
		const inner = Math.max(0, sheet.clientHeight - headH - pinned);
		scroll.style.height = inner + "px";
		scroll.style.maxHeight = inner + "px";
		updateHint();
	}
	function scheduleFit() {
		if (raf) {
			return;
		}
		raf = requestAnimationFrame(fit);
	}
	const mo = new MutationObserver(scheduleFit);
	mo.observe(body, { childList: true, subtree: true, characterData: true });
	mo.observe(footer, { childList: true, subtree: true });
	window.addEventListener("resize", scheduleFit);

	// 地图仍参与布局，避免结算弹层打开时滚动容器高度归零。
	let closed = false;
	function close() {
		if (closed) {
			return;
		}
		closed = true;
		if (mo) {
			mo.disconnect();
		}
		window.removeEventListener("resize", scheduleFit);
		document.removeEventListener("keydown", onKey, true);
		root.remove();
	}
	function dismiss() {
		if (closed || (canDismiss && !canDismiss())) return;
		close();
		if (onDismiss) onDismiss();
	}
	function onKey(ev) {
		if (ev.key === "Escape") {
			ev.stopPropagation();
			dismiss();
		}
	}
	x.onclick = dismiss;
	root.ptsClose = close;
	document.addEventListener("keydown", onKey, true);
	document.body.appendChild(root);

	fit();
	setTimeout(fit, 50);

	function headerHint() {
		hint.textContent = "↓ 滚动查看更多";
		hint.style.cssText = "position:absolute;right:58px;top:0;color:#766344;font-size:12px;pointer-events:none;";
		head.appendChild(hint);
		scheduleFit();
	}
	function pinFooter(actions) {
		headerHint();
		footer.className = "pts-fixed-actions";
		footer.style.cssText = "box-sizing:border-box;padding:10px;border-top:1px solid #d8c7a8;max-height:35vh;overflow:auto;";
		footer.replaceChildren(actions);
		sheet.appendChild(footer);
		scheduleFit();
	}
	return { body, footer, close, root, scroll, headerHint, pinFooter, fit: scheduleFit };
}

export function screenButton(label, onclick, disabled, full) {
	const b = document.createElement("button");
	b.textContent = label;
	b.style.padding = "10px 20px";
	b.style.fontSize = "15px";
	b.style.border = "1px solid rgba(28,26,23,.22)";
	b.style.background = "rgba(28,26,23,.05)";
	b.style.color = "#1C1A17";
	b.style.borderRadius = "10px";
	b.style.cursor = "pointer";
	if (full) {
		b.style.display = "block";
		b.style.width = "100%";
		b.style.boxSizing = "border-box";
		b.style.marginBottom = "8px";
	}
	if (disabled) {
		b.disabled = true;
		b.style.opacity = ".4";
		b.style.cursor = "default";
	}
	b.onclick = onclick;
	return b;
}
