/* 爬塔杀 UI 底座:设计令牌 + 样式注入 + 基础组件。不依赖 noname,可被浏览器预览直接引用。 */

export const T = {
	bg0: "#0B0A08",
	bg1: "#12100E",
	bg2: "#1A1510",
	bg3: "#241C14",
	line: "rgba(200,164,92,.30)",
	lineSoft: "rgba(200,164,92,.14)",
	gold: "#C8A45C",
	goldHi: "#E8C268",
	crimson: "#B03A2E",
	crimsonHi: "#D9513F",
	jade: "#6FA88A",
	text: "#E6DCCA",
	textDim: "#9C8F7B",
	textFaint: "#6B6154",
	serif: '"Songti SC","STSong","SimSun","Source Han Serif SC",serif',
	sans: '"Microsoft YaHei","PingFang SC",system-ui,sans-serif',
};

/* label 是图标名字,hint 是一句话解释(图例和悬浮提示都用它),两样都必须在。
 * 颜色是舆图纸上的墨色:石青、朱砂、赭石、黛、苍绿。 */
export const NODE_META = {
	battle: { glyph: "战", color: "#4C5A5E", label: "战斗", hint: "敌将拦路", shape: "circle" },
	elite: { glyph: "精", color: "#9E3B31", label: "精英", hint: "强敌厚赏", shape: "diamond" },
	boss: { glyph: "王", color: "#7E231C", label: "首领", hint: "关底决战", shape: "circle" },
	chest: { glyph: "宝", color: "#A87C2E", label: "宝箱", hint: "开箱得宝", shape: "circle" },
	rest: { glyph: "憩", color: "#4B7B5E", label: "篝火", hint: "回血强化", shape: "circle" },
	event: { glyph: "谜", color: "#4E6C84", label: "事件", hint: "未知抉择", shape: "circle" },
	shop: { glyph: "市", color: "#8A5A34", label: "商店", hint: "购买技能与加成", shape: "circle" },
};

/* 图例里的固定顺序:先战斗线,再补给线 */
export const NODE_ORDER = ["battle", "elite", "boss", "chest", "rest", "event", "shop"];

/* 线条图标:粗描边 + 单色剪影,24×24 viewBox,颜色由父级 color 决定。
 * 这些是剑/骷髅/王冠这类通用游戏符号,自行绘制,不取自任何商业游戏资源。 */
export const ICONS = {
	gold:
		'<circle cx="12" cy="12" r="8.1" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
		'<path d="M12 7.7v8.6M9.7 10.3h4.6M9.7 13.9h4.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
	skill:
		'<path d="M12 3.7l2.55 5.2 5.7.8-4.13 4.03.98 5.7L12 16.7l-5.1 2.73.98-5.7L3.75 9.7l5.7-.8Z" ' +
		'fill="none" stroke="currentColor" stroke-width="2.05" stroke-linejoin="round"/>',
	battle:
		'<g fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round">' +
		'<path d="M6.4 19.4 18.8 4.8"/><path d="M17.6 19.4 5.2 4.8"/></g>' +
		'<g fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">' +
		'<path d="M4.2 16.4 8.1 20"/><path d="M19.8 16.4 15.9 20"/></g>',
	elite:
		'<path fill-rule="evenodd" d="M12 2.3A7.3 7.3 0 0 0 4.7 9.6c0 2.2.9 3.8 2.1 4.9v3.6c0 .8.6 1.4 1.4 1.4h7.6c.8 0 1.4-.6 1.4-1.4v-3.6c1.2-1.1 2.1-2.7 2.1-4.9A7.3 7.3 0 0 0 12 2.3Zm-3.1 5.9a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Zm6.2 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Z"/>',
	boss:
		'<path d="M2.9 8.1 6.8 10.8 12 3.6l5.2 7.2 3.9-2.7-1.8 10.6a1.1 1.1 0 0 1-1.1.9H5.8a1.1 1.1 0 0 1-1.1-.9Z"/>',
	chest:
		'<g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round">' +
		'<rect x="3.4" y="9.6" width="17.2" height="10.8" rx="1.7"/>' +
		'<path d="M4.6 9.6 6.5 5.3A2 2 0 0 1 8.4 4.1h7.2a2 2 0 0 1 1.9 1.2l1.9 4.3"/>' +
		'<path d="M3.4 13.4h17.2"/></g>' +
		'<path d="M10.9 13.4h2.2v3.4h-2.2z"/>',
	rest:
		'<path d="M12 18.1c-3.6 0-6.2-2.5-6.2-6 0-2.5 1.4-4.1 2.5-5.5 1-1.3 1.5-3.3 1.3-5.3 2.3.9 3.8 2.7 4.1 4.8.9-.6 1.5-1.5 1.8-2.7 1.4 1.7 2.6 4 2.6 6.6 0 3.5-2.5 6.4-6.1 6.4Z"/>' +
		'<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">' +
		'<path d="M4.8 19.2 19.2 21.6"/><path d="M19.2 19.2 4.8 21.6"/></g>',
	event:
		'<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">' +
		'<path d="M8.7 8.9a3.4 3.4 0 1 1 4.7 3.1c-.9.4-1.4 1.2-1.4 2.2v.8"/></g>' +
		'<circle cx="12" cy="18.5" r="1.7"/>',
	shop:
		'<circle cx="12" cy="12" r="8.9" fill="none" stroke="currentColor" stroke-width="2.3"/>' +
		'<rect x="9.1" y="9.1" width="5.8" height="5.8" fill="none" stroke="currentColor" stroke-width="2.1"/>',
	attack:
		'<path d="M12 2.4v13.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>' +
		'<path d="M12 17.4 9.4 20.8h5.2Z"/>' +
		'<path d="M7.8 9.2h8.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
	guard:
		'<path d="M12 2.9 4.7 6.1v5.1c0 4.2 3 7.8 7.3 9.3 4.3-1.5 7.3-5.1 7.3-9.3V6.1Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
	buff:
		'<path d="M12 21V5.4" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>' +
		'<path d="M12 3.2 5.9 10.4h12.2Z"/>',
	debuff:
		'<path d="M12 3v15.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>' +
		'<path d="M12 20.8 5.9 13.6h12.2Z"/>',
	star:
		'<path d="M12 2.6 14.9 9l6.9.7-5.2 4.6 1.5 6.8L12 17.6 5.9 21.1l1.5-6.8L2.2 9.7 9.1 9Z"/>',
	cards:
		'<path d="M7.8 3.6h8.9a1.8 1.8 0 0 1 1.8 1.8v11.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
		'<rect x="4.2" y="6.2" width="11" height="14.6" rx="2"/>',
	heart:
		'<path d="M12 20.8 4.4 13a4.8 4.8 0 0 1 6.8-6.8L12 7l.8-.8A4.8 4.8 0 0 1 19.6 13Z"/>',
	trash:
		'<path d="M5.2 6.6h13.6l-1 13a1.6 1.6 0 0 1-1.6 1.5H7.8a1.6 1.6 0 0 1-1.6-1.5Z"/>' +
		'<path d="M3.6 6.6h16.8M9.2 3.4h5.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
	flame:
		'<path d="M12 21.8c-4.1 0-7.1-2.9-7.1-6.9 0-2.9 1.6-4.8 2.9-6.4 1.2-1.5 1.7-3.9 1.5-6.2 2.7 1 4.4 3.1 4.8 5.6 1-.7 1.7-1.8 2.1-3.1 1.6 2 3 4.6 3 7.6 0 4-3 7.4-7.2 7.4Z"/>',
	firecard:
		'<rect x="5.4" y="2.9" width="13.2" height="18.2" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
		'<path d="M12 6.4c-2.4 2.4-3.6 4-3.6 6a3.6 3.6 0 0 0 7.2 0c0-1.3-.8-2.4-1.7-3.7-.7-.9-1.2-1.5-1.9-2.3Z"/>',
};

/* 同一套色在纸底上会发白,统一压明度、限饱和,保住色相不变。
 * 卡片/事件的颜色都过这一道,调用方不用为浅色主题再配一份色值。 */
export function toInk(hex, lMax, sMax) {
	if (typeof hex !== "string" || hex.length !== 7 || hex[0] !== "#") {
		return hex;
	}
	const r = parseInt(hex.slice(1, 3), 16) / 255;
	const g = parseInt(hex.slice(3, 5), 16) / 255;
	const b = parseInt(hex.slice(5, 7), 16) / 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	let h = 0;
	let sat = 0;
	let l = (max + min) / 2;
	if (max !== min) {
		const d = max - min;
		sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		if (max === r) {
			h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
		} else if (max === g) {
			h = ((b - r) / d + 2) / 6;
		} else {
			h = ((r - g) / d + 4) / 6;
		}
	}
	l = Math.min(l, lMax || 0.42);
	sat = Math.min(sat, sMax || 0.5);
	const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat;
	const p = 2 * l - q;
	const f = (t) => {
		if (t < 0) t += 1;
		if (t > 1) t -= 1;
		if (t < 1 / 6) return p + (q - p) * 6 * t;
		if (t < 1 / 2) return q;
		if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
		return p;
	};
	const hx = (v) => Math.round(v * 255).toString(16).padStart(2, "0");
	return "#" + hx(f(h + 1 / 3)) + hx(f(h)) + hx(f(h - 1 / 3));
}

export function svgIcon(name) {
	const body = ICONS[name];
	if (!body) {
		return "";
	}
	return '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor" aria-hidden="true" style="display:block">' + body + "</svg>";
}

const CSS = `
/* 选将与对局沿用纸面色，保留引擎角色卡和技能控件的布局。 */
.pts2-screen,.pts2-title,.pts-heroes,.pts-toolbar{--pts-paper:#fbf7ed;--pts-edge:#d8c7a8;--pts-ink:#563c20;}
.pts2-screen,body>.pts2-title{zoom:calc(1 / var(--pts-scale,1));text-shadow:none;}
.pts2-screen button,.pts2-title button,.pts-heroes button{font-family:${T.sans};}
.pts2-screen .pts2-sheet,.pts2-title .pts-rank,.pts2-title .pts-menu-tools{text-shadow:none;}
.pts-settings .pts-choice{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:5px;}
.pts-choice input[type=range]{accent-color:#895c24;width:clamp(100px,24vw,200px);cursor:pointer;}
.pts-choice output{width:18px;text-align:right;color:#81521d;font:16px Georgia;}
.pts-choice button,.pts-heroes .pts-hero-back,#system.pts-toolbar>div>div{
  background:linear-gradient(#fffdf6,#f2e9d6)!important;border:1px solid var(--pts-edge)!important;
  box-shadow:0 1px 3px #42270625!important;border-radius:7px!important;color:var(--pts-ink)!important;
  font:14px/1.35 ${T.sans}!important;cursor:pointer;padding:7px 11px;text-shadow:none!important;white-space:nowrap;}
.pts-choice button:hover,.pts-heroes .pts-hero-back:hover,#system.pts-toolbar>div>div:hover{border-color:#946323!important;color:#983820!important;}
.pts-choice button[aria-pressed=true],#system.pts-toolbar>div>div.glow{background:#89382c!important;border-color:#782f24!important;color:#fff8ed!important;}
#window:has(.pts-heroes) #arena{inset:3% 0!important;width:auto!important;height:auto!important;zoom:calc(1 / var(--pts-scale,1));}
#window:has(.pts-heroes) #system{display:none!important;}
#window:has(.pts-heroes){background:radial-gradient(ellipse at top,#fcf9f1,#e8ddc8);}
#arena .dialog.pts-heroes{position:absolute!important;box-sizing:border-box!important;inset:0 3%!important;
  height:auto!important;width:auto!important;max-width:1260px!important;max-height:none!important;transform:none!important;
  margin:0 auto!important;padding:0!important;overflow:hidden;border:1px solid var(--pts-edge);border-radius:16px;
  background:var(--pts-paper)!important;box-shadow:0 16px 45px #55391624!important;}
.pts-heroes>.bar{display:none!important;}
.pts-heroes>.content-container{position:absolute!important;inset:0!important;height:100%!important;width:100%!important;
  scrollbar-color:#bfa47a #f3ecdd;scrollbar-width:thin;overflow:auto!important;}
.pts-heroes>.content-container>.content{padding:0!important;width:100%!important;text-align:center;}
.pts-heroes .searcher.caption{display:flex!important;align-items:center;gap:14px;position:sticky!important;top:0;z-index:10;
  box-sizing:border-box;width:100%!important;padding:15px 22px!important;margin:0!important;background:#f5eddb;
  border-bottom:1px solid var(--pts-edge);text-shadow:none!important;color:var(--pts-ink);}
.pts-heroes .searcher strong{white-space:nowrap;font:600 20px ${T.serif};letter-spacing:2px;}
.pts-heroes .searcher input{min-width:0;width:34%!important;max-width:350px;margin-left:auto;padding:7px 12px;
  background:#fffdf8!important;color:#442e19!important;border:1px solid #cdb793!important;
  font:14px ${T.sans}!important;text-align:left!important;outline-color:#966631;}
.pts-heroes .searcher .tdnode{background:#80541f!important;color:white!important;font:14px ${T.sans}!important;
  box-shadow:none!important;text-shadow:none!important;border-radius:7px!important;padding:8px 16px!important;}
.pts-heroes .pointerspan{display:block!important;margin:10px 12px!important;color:#654528!important;
  font:15px/1.7 ${T.sans}!important;text-shadow:none!important;}
.pts-heroes .pointerspan span,.pts-heroes .pointerspan div{font:inherit!important;text-shadow:none!important;color:inherit!important;}
.pts-heroes .pointerspan>span{display:inline-block;min-width:22px;margin:0 2px!important;border-radius:5px;}
.pts-heroes .pointerspan .tdnode,.pts-heroes .pointerspan .tdnodes{box-shadow:none!important;background:#efe5d2!important;border-radius:6px!important;}
.pts-heroes .pointerspan span:hover,.pts-heroes .pointerspan .thundertext,.pts-heroes .pointerspan .active{background:#8d392c!important;color:white!important;}
.pts-heroes .buttons{padding-bottom:16px;}
.pts-heroes .buttons .character{border-radius:8px!important;box-shadow:0 0 0 1px #af936a,0 3px 7px #472c1833!important;}
.pts-heroes .buttons .character:hover{box-shadow:0 0 0 3px #9a3929,0 6px 12px #472c1840!important;}
#system.pts-toolbar{display:flex;align-items:center;justify-content:space-between;top:0!important;left:0!important;width:100%!important;
  padding:5px 10px!important;box-sizing:border-box;height:42px!important;background:linear-gradient(#faf5e9,#efe3cb);
  border-bottom:1px solid #af936a;box-shadow:0 2px 9px #26180630;zoom:calc(1 / var(--pts-scale,1));}
#system.pts-toolbar>div{position:static!important;display:flex!important;gap:6px;align-items:center;float:none!important;
  width:auto!important;height:auto!important;margin:0!important;padding:0!important;}
#system.pts-toolbar>div>div{box-sizing:border-box;position:relative;min-width:34px;line-height:20px!important;
  padding:4px 10px!important;height:30px!important;margin:0!important;opacity:1!important;text-align:center;}
#system.pts-toolbar>div>.pts-zoom-reset{font:600 14px/20px Georgia!important;min-width:67px;}
#system.pts-toolbar>div>.pts-zoom-step{font-size:18px!important;padding:4px 7px!important;}
#system.pts-toolbar #system2>div:last-child{color:#913829!important;}
#window:has(.pts-toolbar) #arenalog{left:auto!important;right:138px;top:18px;width:clamp(0px,50% - 218px,310px);height:155px;opacity:.9;pointer-events:none;text-align:left;overflow:hidden;}
#window:has(.pts-toolbar) #arenalog>div{left:0!important;width:100%!important;font:13px/1.5 sans-serif;color:#fff8e9;text-shadow:0 1px 3px #231804;}
#window:has(.pts-toolbar) #control .control{background:linear-gradient(#fffaf0,#efe1c8)!important;border-radius:8px!important;box-shadow:inset 0 0 0 1px #af936a,0 2px 6px #2d1c0a40!important;}
#window:has(.pts-toolbar) #control .control>div{color:#57391a!important;text-shadow:none!important;font-family:"Microsoft YaHei",sans-serif!important;}
#window:has(.pts-toolbar) #control .control>div:hover{background:#855620!important;color:white!important;border-radius:7px;}
#window:has(.pts-toolbar) #control .control.stayleft{background:linear-gradient(#936127,#704615)!important;}
#window:has(.pts-toolbar) #control .control.stayleft>div{color:#fff7e7!important;}
.pts-settings [data-pts-ver]>div{display:block;width:100%;overflow-wrap:anywhere;}
.pts-settings [data-pts-ver]>div>div>div:first-child:not(:only-child){flex-shrink:0;}
body>.pts2-title>div{text-shadow:none!important;}
#window:has(.pts-toolbar) #arena[data-number="4"]>.player[data-position="2"],
#window:has(.pts-toolbar) #arena[data-number="2"]>.player[data-position="1"]{
  margin-top:max(0px,calc(54px / var(--pts-scale,1) - 10px - 5vh / var(--pts-scale,1)));
}
@media(max-width:690px){
  #system.pts-toolbar{padding:4px!important;}
  #system.pts-toolbar>div{gap:2px;}
  #system.pts-toolbar>div>div{font-size:12px!important;padding:4px 5px!important;}
  .pts-heroes .searcher.caption{gap:6px;padding:10px!important;flex-wrap:wrap;}
  .pts-heroes .searcher strong{font-size:16px;}
}

.pts2-root{position:absolute;inset:0;z-index:9990;overflow:hidden;display:flex;flex-direction:column;
  background:radial-gradient(130% 90% at 50% -10%,#2A2016 0%,#151210 45%,#0A0908 100%);
  font-family:${T.sans};color:${T.text};user-select:none;}
.pts2-root *{box-sizing:border-box;}
/* 引擎 layout/default/layout.css 有一条全局 div{position:absolute}(给弹窗体系用的重置)。
 * 它会命中我们所有 div,导致 HUD 的格子、卡片的 body/name/desc 全部叠在同一个坐标。
 * 这里在子树里把 div 改回常规流(0,1,1 优先级压过 div 的 0,0,1),
 * 再把确实需要绝对定位的组件用 .pts2-root 前缀(0,2,0)挑回来。 */
.pts2-root div,.pts2-screen div,.pts2-title div{position:static;}
.pts2-screen .pts2-sheet,.pts2-screen .pts2-scrollbody{transition:none;}
.pts2-root .pts2-mapnode,.pts2-root .pts2-edge,.pts2-root .pts2-deco,
.pts2-root .pts2-pin,.pts2-root .pts2-tip,.pts2-root .pts2-sold,
.pts2-root .pts2-toast,.pts2-root .pts2-layer{position:absolute;}

.pts2-hud{flex-shrink:0;display:flex;align-items:center;gap:10px;padding:10px 28px;min-height:62px;
  background:linear-gradient(180deg,rgba(12,10,8,.96),rgba(12,10,8,.72));
  border-bottom:1px solid ${T.line};backdrop-filter:blur(4px);}
.pts2-stat{display:flex;align-items:center;gap:9px;padding:6px 14px;border-radius:8px;
  background:rgba(255,255,255,.03);border:1px solid ${T.lineSoft};}
.pts2-stat b{font-family:${T.serif};font-size:19px;font-weight:400;line-height:1.1;letter-spacing:.5px;}
.pts2-stat span{font-size:11px;color:${T.textFaint};letter-spacing:2px;}
.pts2-hero{display:flex;align-items:center;gap:10px;margin-left:auto;padding:5px 14px 5px 5px;
  border-radius:30px;background:rgba(200,164,92,.08);border:1px solid ${T.line};}
.pts2-hero img{width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid ${T.gold};}
.pts2-hero i{font-style:normal;font-family:${T.serif};font-size:17px;color:${T.goldHi};letter-spacing:1px;}
.pts2-save{position:relative;margin-left:10px;padding:8px 16px;border-radius:8px;cursor:pointer;
  border:1px solid rgba(160,120,50,.42);background:rgba(255,255,255,.62);color:#8A5A1E;
  font-family:${T.serif};font-size:13px;letter-spacing:2px;white-space:nowrap;user-select:none;}
.pts2-save:hover{background:#F1E3C4;border-color:rgba(160,120,50,.75);}
.pts2-save:active{background:#E9D9B4;}
.pts2-stat--link{cursor:pointer;}
.pts2-stat--link:hover{background:rgba(255,255,255,.92) !important;border-color:rgba(160,120,50,.5) !important;}
.pts2-stat--link .pts2-stat-b{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px;}
.pts2-stat--link span{color:#8A5A1E !important;}

.pts2-legend{flex-shrink:0;display:flex;justify-content:center;align-items:center;gap:18px;flex-wrap:wrap;
  padding:9px 20px;font-size:12px;color:${T.textFaint};letter-spacing:1px;
  border-bottom:1px solid rgba(200,164,92,.08);}
.pts2-legend em{display:inline-flex;align-items:center;gap:6px;font-style:normal;}
.pts2-legend u{width:6px;height:6px;border-radius:50%;text-decoration:none;}

.pts2-scroll{flex:1;min-height:0;position:relative;overflow:auto;overflow-x:hidden;overflow-anchor:none;}
.pts2-scroll::-webkit-scrollbar{width:8px;}
.pts2-scroll::-webkit-scrollbar-thumb{background:rgba(200,164,92,.22);border-radius:4px;}
.pts2-root .pts2-canvas{display:block;position:relative;margin:0 auto;}

.pts-rank{display:block;padding:6px 12px 0;text-align:left;color:#423726;font:14px/1.55 ${T.sans};}
.pts-rank header{display:flex;align-items:center;gap:18px;margin:0 0 10px;}
.pts-rank strong{color:#8C392B;font:bold 34px/1.35 Georgia,serif;}
.pts-rank header span{font-size:14px;}
.pts-rank .pts-ranks{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;}
.pts-rank button,.pts-rank-confirm{border-radius:7px;cursor:pointer;box-shadow:none;text-shadow:none;
  background:#F5EFE2;color:#724D23;border:1px solid #D7C7A8;padding:9px 0;font:bold 16px Georgia,serif;}
.pts-rank button:hover,.pts-rank button:focus-visible{border-color:#8C392B;color:#8C392B;}
.pts-rank button[aria-pressed=true]{color:#FFF9EC;background:#903D2F;border-color:#752C21;}
.pts-menu-rank{padding:0;margin:16px 0 12px;text-shadow:none;}
.pts-menu-rank header{gap:10px;font-size:15px;}
.pts-menu-rank strong{font-size:21px;}
.pts-menu-rank header button{margin-left:auto;padding:3px 0;background:transparent;border:none;color:#79551F;font-size:13px;font-family:inherit;text-decoration:underline;text-underline-offset:3px;}
.pts-menu-rank p{margin-top:9px;min-height:21px;text-align:center;}
.pts-menu-tools{display:flex;gap:8px;}
.pts-menu-tools .pts2-mbtn{flex:1;width:auto!important;min-width:0;padding:10px 2px!important;margin:0!important;letter-spacing:1px!important;font-size:14px!important;}
.pts2-title .pts2-mbtn{text-shadow:none;}
.pts-rank dl{display:grid;grid-template-columns:max-content 1fr;gap:8px 22px;
  padding:15px 0;margin:16px 0 10px;border-block:1px solid #DED4BF;}
.pts-rank dt{font:600 15px/1.5 ${T.serif};color:#79551F;letter-spacing:1px;}
.pts-rank dd{margin:0;}
.pts-rank p{margin:0;font-size:13px;color:#776752;}
.pts-rank-confirm{font:16px ${T.serif};letter-spacing:2px;padding:11px 30px;background:#735023;color:#FFF9EA;border:0;}
.pts-rank-confirm:hover{background:#875D28;}

.pts2-edge{position:absolute;left:0;top:0;pointer-events:none;}

/* ---------- 舆图纸(地图屏专用皮肤) ---------- */
.pts2-root--paper{background:radial-gradient(125% 82% at 22% -14%,#FAF7ED 0%,#EFE9D8 42%,#D5CDB6 100%);color:#3F453F;
  box-shadow:inset 0 0 120px rgba(120,105,78,.16);}
.pts2-root--paper::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;
  background-image:
    radial-gradient(44% 18% at 15% 24%,rgba(255,255,255,.8),transparent 72%),
    radial-gradient(38% 15% at 84% 48%,rgba(255,255,255,.66),transparent 72%),
    radial-gradient(58% 20% at 42% 76%,rgba(255,255,255,.5),transparent 74%),
    radial-gradient(rgba(120,108,84,.055) .8px,transparent .8px);
  background-size:auto,auto,auto,4px 4px;}
.pts2-deco{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;}
.pts2-deco svg{width:100%;height:100%;display:block;}
.pts2-root--paper .pts2-hud{position:relative;z-index:2;flex-wrap:wrap;gap:8px;padding:9px 18px;
  background:linear-gradient(180deg,rgba(251,248,238,.97),rgba(240,234,219,.8));
  border-bottom:1px solid rgba(94,84,64,.18);}
.pts2-root--paper .pts2-stat{background:rgba(255,255,255,.55);border:1px solid rgba(94,84,64,.16);}
.pts2-root--paper .pts2-stat span{color:#8C8272;}
.pts2-root--paper .pts2-hero{background:rgba(255,255,255,.55);border:1px solid rgba(160,120,50,.32);}
.pts2-root--paper .pts2-hero i{color:#8A6A2A;}

.pts2-root--paper .pts2-legend{position:relative;z-index:2;display:flex;justify-content:center;align-items:center;
  gap:9px;flex-wrap:wrap;padding:9px 20px;border-bottom:1px solid rgba(94,84,64,.12);}
.pts2-root--paper .pts2-legend .lb{font-family:${T.serif};font-size:12px;letter-spacing:3px;color:#8A7E66;margin-right:2px;}
.pts2-chip{display:inline-flex;align-items:center;gap:7px;padding:4px 12px 4px 8px;border-radius:999px;
  background:rgba(255,255,255,.55);border:1px solid rgba(94,84,64,.16);}
.pts2-chip i{width:17px;height:17px;display:block;flex-shrink:0;}
.pts2-chip b{font-weight:400;font-family:${T.serif};font-size:13px;letter-spacing:2px;color:#3F453F;}
.pts2-chip u{width:auto;height:auto;border-radius:0;text-decoration:none;font-size:11px;letter-spacing:.5px;
  color:#8C8272;padding-left:8px;border-left:1px solid rgba(94,84,64,.18);}

.pts2-root--paper .pts2-scroll{position:relative;z-index:1;background:transparent;}
.pts2-root--paper .pts2-scroll::-webkit-scrollbar-thumb{background:rgba(94,84,64,.22);}

.pts2-mapnode{position:absolute;display:flex;align-items:center;justify-content:center;cursor:pointer;
  transition:transform .16s ease,opacity .16s ease,filter .16s ease;}
.pts2-mapnode .bd{width:100%;height:100%;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.97),rgba(242,236,221,.86));
  border:2px solid currentColor;
  box-shadow:0 2px 8px rgba(70,60,45,.2),inset 0 1px 0 rgba(255,255,255,.9);}
.pts2-mapnode .ic2{width:56%;height:56%;display:block;}
.pts2-mapnode.diamond .bd{border-radius:8px;transform:rotate(45deg);}
.pts2-mapnode.diamond .ic2{transform:rotate(-45deg);}
.pts2-mapnode.locked{opacity:.62;filter:grayscale(.28) contrast(1.08);cursor:default;}
.pts2-mapnode.reach:hover{transform:scale(1.12);}
.pts2-mapnode.reach .bd{box-shadow:0 2px 9px rgba(70,60,45,.2),0 0 0 3px rgba(200,164,92,.16);}
.pts2-mapnode.cur .bd{border-width:2.4px;box-shadow:0 0 0 4px rgba(168,56,47,.15),0 3px 10px rgba(70,60,45,.24);}
.pts2-mapnode.cur::after{content:"";position:absolute;inset:-9px;border-radius:50%;border:1px solid currentColor;
  opacity:.4;animation:pts2-breathe 2.4s ease-in-out infinite;}
.pts2-mapnode.diamond.cur::after{border-radius:10px;}
.pts2-pin{position:absolute;left:50%;bottom:-23px;transform:translateX(-50%);white-space:nowrap;
  font-family:${T.serif};font-size:11px;letter-spacing:2px;color:#A8382F;}
.pts2-pin::before{content:"";position:absolute;left:-9px;top:5px;width:5px;height:5px;border-radius:50%;background:#A8382F;}

.pts2-tip{position:absolute;transform:translate(-50%,-100%);padding:6px 13px;border-radius:5px;z-index:5;
  background:rgba(40,38,32,.93);color:#F3EDDD;font-size:12px;letter-spacing:1px;white-space:nowrap;
  pointer-events:none;opacity:0;transition:opacity .15s;box-shadow:0 6px 18px rgba(0,0,0,.26);}
.pts2-tip b{font-family:${T.serif};font-weight:400;letter-spacing:3px;margin-right:8px;color:#F0DCA8;}
.pts2-tip u{text-decoration:none;color:#C9BFA8;}

.pts2-root--paper .pts2-layer{position:absolute;font-family:${T.serif};font-size:10px;letter-spacing:1px;
  color:rgba(94,84,64,.38);pointer-events:none;}

@keyframes pts2-breathe{0%,100%{transform:scale(1);opacity:.5;}50%{transform:scale(1.06);opacity:.18;}}
@keyframes pts2-dash{to{stroke-dashoffset:-28;}}

.pts2-card{position:relative;display:flex;flex-direction:column;overflow:hidden;
  border-radius:10px;border:1px solid ${T.line};background:linear-gradient(165deg,#241D16 0%,#151110 100%);
  transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease;}
.pts2-card.pick{cursor:pointer;}
.pts2-card.pick:hover{transform:translateY(-8px);border-color:${T.goldHi};
  box-shadow:0 14px 34px rgba(0,0,0,.6),0 0 0 1px rgba(232,194,104,.35),0 0 26px rgba(200,164,92,.22);}
.pts2-card.dead{opacity:.4;filter:saturate(.25);pointer-events:none;}

.pts2-card .bar{display:flex;align-items:center;justify-content:center;gap:6px;
  padding:7px 4px;font-size:11px;letter-spacing:3px;border-bottom:1px solid rgba(255,255,255,.06);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pts2-card .art{position:relative;display:flex;align-items:center;justify-content:center;
  flex:1;min-height:96px;font-family:${T.serif};letter-spacing:0;}
.pts2-card .art .glyph{font-size:52px;line-height:1;text-shadow:0 0 22px currentColor;opacity:.92;}
.pts2-card .art .ic{width:54px;height:54px;display:block;opacity:.95;}
.pts2-card .art .ring{position:absolute;width:104px;height:104px;border:1px solid;border-radius:50%;opacity:.16;}
.pts2-card .body{padding:10px 14px 14px;text-align:center;border-top:1px solid rgba(255,255,255,.05);}
.pts2-card .name{font-family:${T.serif};font-size:17px;letter-spacing:1px;margin-bottom:4px;}
.pts2-card .desc{font-size:12px;line-height:1.55;color:${T.textDim};min-height:34px;}
.pts2-card .price{display:inline-flex;align-items:center;gap:5px;margin-top:9px;
  padding:3px 12px;border-radius:20px;font-family:${T.serif};font-size:14px;
  border:1px solid ${T.line};color:${T.goldHi};background:rgba(200,164,92,.07);}
.pts2-card .price.poor{color:${T.crimsonHi};border-color:rgba(176,58,46,.6);background:rgba(176,58,46,.10);}
/* 引擎自带同名类(.bar/.body/.name/.desc/.price)会给这些节点套 position:absolute 和窄宽度,
   导致卡片内容被压成竖排并互相重叠。这里统一复位成常规文档流。 */
.pts2-card .bar,.pts2-card .body,.pts2-card .name,.pts2-card .desc,.pts2-card .price{
  position:static !important;width:auto !important;height:auto !important;
  float:none !important;inset:auto !important;margin-left:auto;margin-right:auto;}
.pts2-card .body{width:100% !important;box-sizing:border-box;}
.pts2-card .name,.pts2-card .desc{display:block !important;}
.pts2-card .desc{max-width:100% !important;}
.pts2-card .art{position:relative;}
.pts2-sold{position:absolute;top:14px;right:-40px;transform:rotate(38deg);width:150px;text-align:center;
  padding:4px 0;font-family:${T.serif};font-size:12px;letter-spacing:4px;
  color:#E8DCC8;background:rgba(176,58,46,.9);border-block:1px solid rgba(255,255,255,.22);}

.pts2-title{text-align:center;padding:22px 0 6px;}
.pts2-title h3{margin:0;font-family:${T.serif};font-weight:400;font-size:24px;letter-spacing:6px;color:${T.text};}
.pts2-title p{margin:7px 0 0;font-size:12px;letter-spacing:2px;color:${T.textFaint};}
.pts2-rule{display:flex;align-items:center;justify-content:center;gap:12px;margin:12px auto 0;width:260px;}
.pts2-rule i{display:block;height:1px;flex:1;background:linear-gradient(90deg,transparent,${T.line},transparent);}
.pts2-rule s{width:5px;height:5px;transform:rotate(45deg);border:1px solid ${T.gold};text-decoration:none;}

.pts2-grid{display:flex;justify-content:center;align-items:stretch;gap:18px;flex-wrap:wrap;padding:18px 24px 8px;}

.pts2-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;
  padding:10px 30px;border-radius:6px;font-family:${T.serif};font-size:15px;letter-spacing:3px;
  color:${T.goldHi};background:rgba(200,164,92,.06);border:1px solid ${T.line};
  transition:background .16s,border-color .16s,color .16s;}
.pts2-btn:hover{background:rgba(200,164,92,.16);border-color:${T.goldHi};}
.pts2-btn.primary{color:#1A130C;background:linear-gradient(180deg,${T.goldHi},${T.gold});border-color:${T.goldHi};}
.pts2-btn.primary:hover{filter:brightness(1.1);}
.pts2-btn.ghost{color:${T.textDim};border-color:rgba(200,164,92,.16);}
.pts2-btn[disabled]{opacity:.32;cursor:default;pointer-events:none;}
.pts2-foot{display:flex;justify-content:center;gap:14px;padding:6px 20px 20px;flex-wrap:wrap;}

.pts2-note{text-align:center;font-size:12px;letter-spacing:1px;color:${T.textFaint};padding:2px 20px 6px;}
.pts2-gold{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 0 0;
  font-family:${T.serif};font-size:15px;color:${T.goldHi};letter-spacing:2px;}
.pts2-gold u{text-decoration:none;color:${T.textFaint};font-size:12px;letter-spacing:1px;}

.pts2-toast{position:absolute;left:50%;bottom:72px;transform:translateX(-50%);z-index:99999;
  padding:9px 26px;border-radius:4px;font-family:${T.serif};font-size:15px;letter-spacing:2px;
  color:${T.goldHi};background:rgba(12,10,8,.92);border:1px solid ${T.line};
  box-shadow:0 8px 26px rgba(0,0,0,.6);pointer-events:none;opacity:0;transition:opacity .22s;}
.pts2-toast.show{opacity:1;}

.pts2-event{display:flex;flex-direction:column;align-items:center;gap:14px;padding:14px 30px 4px;}
.pts2-event .sigil{width:96px;height:96px;display:flex;align-items:center;justify-content:center;
  border-radius:50%;font-family:${T.serif};font-size:42px;border:1px solid;position:relative;}
.pts2-event .sigil::after{content:"";position:absolute;inset:-9px;border-radius:50%;border:1px solid currentColor;opacity:.18;}
.pts2-event .sigil svg{width:44px;height:44px;}
.pts2-event .lines{max-width:520px;text-align:center;font-size:14px;line-height:1.9;color:${T.text};}
.pts2-event .lines em{font-style:normal;color:${T.goldHi};}
/* 同上:引擎同名类会把 sigil/lines 拽成绝对定位,导致图标与文字重叠 */
.pts2-event{display:flex !important;flex-direction:column !important;align-items:center !important;}
.pts2-event .sigil{position:relative !important;flex:0 0 auto !important;margin:0 auto !important;box-sizing:border-box;}
.pts2-event .lines{position:relative !important;display:block !important;width:100% !important;height:auto !important;}

/* ---------- 纸色主题:奖励 / 商店 / 事件(与地图同一张纸) ---------- */
.pts2-paper{position:relative;box-sizing:border-box;overflow:hidden;padding:4px 4px 8px;
  background:radial-gradient(120% 80% at 22% -12%,#FBF8EE 0%,#F2ECDD 46%,#E4DCC7 100%);
  border:1px solid rgba(94,84,64,.2);border-radius:14px;color:#3F453F;
  box-shadow:0 16px 44px rgba(60,50,35,.26),inset 0 0 80px rgba(120,105,78,.1);}
.pts2-paper::before{content:"";position:absolute;inset:0;pointer-events:none;
  background-image:radial-gradient(rgba(120,108,84,.055) .8px,transparent .8px);background-size:4px 4px;}
.pts2-paper>*{position:relative;z-index:1;}
.pts2-paper .pts2-title h3{color:#3F453F;}
.pts2-paper .pts2-title p{color:#8C8272;}
.pts2-paper .pts2-rule i{background:linear-gradient(90deg,transparent,rgba(94,84,64,.34),transparent);}
.pts2-paper .pts2-rule s{border-color:#A8813C;}
.pts2-paper .pts2-gold{color:#8A6A2A;}
.pts2-paper .pts2-gold u{color:#8C8272;}
.pts2-paper .pts2-note{color:#8C8272;}
.pts2-paper .pts2-card{background:linear-gradient(168deg,#FFFDF7 0%,#F5EFE1 100%);
  border:1px solid rgba(94,84,64,.22);box-shadow:0 2px 8px rgba(70,60,45,.1);}
.pts2-paper .pts2-card.dead{opacity:1;filter:none;background:linear-gradient(168deg,#F8F4E9 0%,#EFE8D7 100%);}
.pts2-paper .pts2-card.dead .bar,
.pts2-paper .pts2-card.dead .art,
.pts2-paper .pts2-card.dead .body{opacity:.42;filter:saturate(.28);}
.pts2-paper .pts2-sold{top:39%;right:auto;left:50%;width:auto;padding:5px 16px;
  transform:translate(-50%,-50%) rotate(-13deg);border:2px solid rgba(168,56,47,.72);border-radius:5px;
  color:rgba(150,44,36,.92);background:rgba(255,249,241,.62);font-size:14px;letter-spacing:5px;
  box-shadow:none;}
.pts2-paper .pts2-card.pick:hover{transform:translateY(-8px);border-color:#B08A3E;
  box-shadow:0 14px 30px rgba(70,60,45,.22),0 0 0 1px rgba(176,138,62,.42),0 0 24px rgba(176,138,62,.18);}
.pts2-paper .pts2-card .bar{border-bottom:1px solid rgba(94,84,64,.12);}
.pts2-paper .pts2-card .body{border-top:1px solid rgba(94,84,64,.1);}
.pts2-paper .pts2-card .desc{color:#7C7466;}
.pts2-paper .pts2-card .price{color:#7E5F22;border-color:rgba(94,84,64,.24);background:rgba(200,164,92,.16);}
.pts2-paper .pts2-card .price.poor{color:#A8382F;border-color:rgba(168,56,47,.45);background:rgba(168,56,47,.1);}
.pts2-paper .pts2-card .art .ring{opacity:.22;}
/* 让较长的技能说明撑开整行，三张卡的标题保持对齐。 */
.pts-market .pts2-paper{padding:12px 16px;}
.pts-market .pts2-paper *{text-shadow:none;}
.market-line{display:flex;justify-content:center;align-items:baseline;gap:22px;flex-wrap:wrap;
  font:14px ${T.sans};color:#685d4a;margin:0 0 12px;}
.market-line strong{font:21px ${T.serif};color:#865513;}
.market-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
.market-grid .market-item{display:flex;flex-direction:column;gap:6px;align-items:stretch;
  height:auto;width:100%;cursor:pointer;white-space:normal;box-sizing:border-box;
  text-align:left;padding:12px 15px;border:1px solid #d5c9b1;border-radius:9px;
  color:#514b40;background:linear-gradient(150deg,#fffef9,#faf5e9);
  box-shadow:0 2px 5px #5e543017;font:14px/1.5 ${T.sans};}
.market-item:not(:disabled):hover{border-color:#ae8035;box-shadow:0 3px 12px #815d3230;}
.market-item:disabled{cursor:default;opacity:1;}
.market-item.inactive{opacity:.58;}
.market-item>span:first-child{display:flex;justify-content:space-between;font-size:12px;color:var(--ink);}
.market-item em{background:#a54030;color:white;padding:0 8px;border-radius:3px;font-style:normal;}
.market-item strong{font:20px ${T.serif};color:var(--ink);}
.market-item b{margin-top:auto;padding-top:6px;border-top:1px solid #e7ddc9;color:#895918;font-size:15px;}
.market-item:disabled b{color:#877a68;}
.market-item del,.market-item small{margin-right:8px;font-size:12px;font-weight:400;color:#8b8272;}
.market-item small{margin-left:8px;color:#a54030;}
.pts-market .pts2-foot{padding:12px 0 0;}
@media(max-height:720px){
  .market-grid .market-item{padding:8px 10px;font-size:13px;gap:3px;line-height:1.4;}
  .market-item strong{font-size:17px;}
  .market-grid{gap:8px;}
}
@media(max-width:680px){.market-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:460px){.market-grid{grid-template-columns:1fr;}}
.pts2-rewards .pts2-sheet,.pts2-rewards .pts2-sheet *{text-shadow:none;}
.pts2-rewards .pts2-grid{gap:14px;padding:10px 18px;}
.pts2-rewards .pts2-card{flex:1 1 0;min-width:0;max-width:260px;}
.pts2-rewards .pts2-card .art{flex:0 0 104px;}
.pts2-rewards .pts2-card .art .ring{width:82px;height:82px;}
.pts2-rewards .pts2-card .art .glyph{font-size:40px;}
.pts2-rewards .pts2-card .art .ic{width:44px;height:44px;}
.pts2-rewards .pts2-card .bar{font-size:13px;letter-spacing:2px;}
.pts2-rewards .pts2-card .name{font-size:19px;margin-bottom:8px;}
.pts2-rewards .pts2-paper .pts2-card .desc{font:14px/1.6 ${T.sans};color:#514C43;text-align:center;text-wrap:pretty;}
.pts2-rewards .pts2-card .desc.long{text-align:start;}
.pts2-rewards .pts2-title{padding-top:12px;}
.pts2-rewards .pts2-title p{font:14px ${T.sans};letter-spacing:0;color:#665C4B;}
.pts2-rewards .pts2-foot{padding-bottom:6px;}
@media(max-height:720px){
  .pts2-rewards .pts2-title{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;}
  .pts2-rewards .pts2-title h3{font-size:19px;letter-spacing:2px;}
  .pts2-rewards .pts2-title p{margin:0;}
  .pts2-rewards .pts2-rule{display:none;}
  .pts2-rewards .pts2-card .art{flex-basis:55px;min-height:55px;}
  .pts2-rewards .pts2-card .art .ring{width:42px;height:42px;}
  .pts2-rewards .pts2-card .art .glyph{font-size:24px;}
  .pts2-rewards .pts2-card .art .ic{width:26px;height:26px;}
  .pts2-rewards .pts2-paper .pts2-card .desc{font-size:13px;line-height:1.45;}
  .pts2-rewards .pts2-card .body{padding:8px 10px 10px;}
}
@media(max-width:620px){
  .pts2-rewards .pts2-card{flex:1 1 100%;max-width:100%;min-height:0 !important;}
  .pts2-rewards .pts2-card .art{display:none;}
}
.pts2-paper .pts2-btn{color:#6E5424;background:rgba(255,255,255,.5);border:1px solid rgba(94,84,64,.3);}
.pts2-paper .pts2-btn:hover{background:rgba(200,164,92,.2);border-color:#B08A3E;color:#4A3A16;}
.pts2-paper .pts2-btn.primary{color:#2B2214;background:linear-gradient(180deg,#E2C07A,#C8A45C);border-color:#B08A3E;}
.pts2-paper .pts2-btn.ghost{color:#7C7466;border-color:rgba(94,84,64,.2);}
.pts2-paper .pts2-event .sigil{border-width:1.5px;
  background:radial-gradient(circle at 50% 32%,rgba(255,255,255,.95),rgba(244,238,223,.9));}
.pts2-paper .pts2-event .lines{color:#3F453F;}
.pts2-paper .pts2-event .lines em{color:#8A5A1E;}

.pts2-toast{color:#6E5424;background:rgba(251,247,236,.97);border-color:rgba(94,84,64,.3);
  box-shadow:0 10px 30px rgba(60,50,35,.24);}
`;

export function ensureStyle() {
	if (typeof document === "undefined") {
		return;
	}
	if (document.getElementById("pts2-style")) {
		return;
	}
	const s = document.createElement("style");
	s.id = "pts2-style";
	s.textContent = CSS;
	document.head.appendChild(s);
}

export function el(tag, cls, cssText) {
	const n = document.createElement(tag);
	if (cls) {
		n.className = cls;
	}
	if (cssText) {
		n.style.cssText = cssText;
	}
	return n;
}

export function btn(label, onclick, opt) {
	opt = opt || {};
	const b = el("button", "pts2-btn" + (opt.kind ? " " + opt.kind : ""));
	b.textContent = label;
	if (opt.disabled) {
		b.disabled = true;
	}
	b.onclick = onclick;
	return b;
}

export function titleBlock(main, sub) {
	const w = el("div", "pts2-title");
	w.innerHTML = "<h3>" + main + "</h3>" + (sub ? "<p>" + sub + "</p>" : "");
	const r = el("div", "pts2-rule");
	r.innerHTML = "<i></i><s></s><i></i>";
	w.appendChild(r);
	return w;
}

export function toast(text) {
	ensureStyle();
	let t = document.querySelector(".pts2-toast");
	if (!t) {
		t = el("div", "pts2-toast");
		document.body.appendChild(t);
	}
	t.textContent = text;
	t.classList.add("show");
	clearTimeout(t._t);
	t._t = setTimeout(function () {
		t.classList.remove("show");
	}, 2000);
}

export function statCard(label, value, color, role) {
	const cls = "pts2-stat" + (role ? " pts2-stat--link" : "");
	const attr = role ? ' data-role="' + role + '"' : "";
	return (
		'<div class="' + cls + '"' + attr + '><b style="color:' + color + '">' + value + "</b><span>" + label + "</span></div>"
	);
}
