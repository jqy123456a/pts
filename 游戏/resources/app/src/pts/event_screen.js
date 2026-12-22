/* 事件弹窗(宝箱 / 篝火 / 事件)—— 新增文件,放在 resources/app/src/pts/event_screen.js
 * 替代 node.js 里原先「一行文字 + 继续按钮」的写法。 */

import { openScreen } from "./screen.js";
import { renderEvent, renderChoices } from "./ui/views.js";

const SKIN = {
	shop: { icon: "gold", color: "#B28A47" },
	chest: { icon: "chest", color: "#E0B450" },
	rest: { icon: "rest", color: "#6FBF7A" },
	event: { icon: "event", color: "#5FA8D8" },
	boss: { icon: "boss", color: "#D9453A" },
};

/* 旧的 screenTitle / screenMsg 里带 emoji,这里统一清掉,免得和印章风格打架 */
function clean(s) {
	return String(s == null ? "" : s)
		.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, "")
		.trim();
}

export function showEventScreen(cfg) {
	const skin = SKIN[cfg.type] || SKIN.event;
	const s = openScreen(clean(cfg.title) || "事 件", cfg.onClose);
	renderEvent(s.body, {
		icon: cfg.icon || skin.icon,
		color: cfg.color || skin.color,
		lines: clean(cfg.lines).replace(/;/g, "<br>"),
		footLabel: cfg.footLabel || "继 续",
		onClose: function () {
			s.close();
			if (cfg.onClose) {
				cfg.onClose();
			}
		},
	});
	s.footer.innerHTML = "";
	return s;
}

/* 事件节点的多选弹层:把 events.js 给出的选项渲染成卡片。
 * onPick(key) 由 node.js 传进来,key 为 null 表示「离开」。 */
export function showEventChoices(ev, options, onPick) {
	const s = openScreen(clean(ev.title) || "事 件", () => onPick(null));
	const cards = options.map(function (o) {
		return {
			bar: o.bar || "抉择",
			color: o.color || "#8A6A2A",
			icon: o.icon || "chest",
			name: o.label,
			desc: o.desc,
			disabled: !o.ok,
			onPick: function () {
				s.close();
				onPick(o.key);
			},
		};
	});
	renderChoices(s.body, {
		title: clean(ev.title),
		note: clean(ev.lines),
		cards: cards,
		footer: [
			{
				label: "离 开",
				kind: "ghost",
				onClick: function () {
					s.close();
					onPick(null);
				},
			},
		],
	});
	s.footer.innerHTML = "";
	return s;
}
