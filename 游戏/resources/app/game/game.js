"use strict";
(() => {
	if (location.protocol.startsWith("file")) {
		alert("您使用的浏览器或客户端正在使用不受支持的file协议运行无名杀\n请检查浏览器或客户端是否需要更新");
		return;
	}

	for (const link of document.head.querySelectorAll("link")) {
		if (link.href.includes("app/color.css")) {
			link.remove();
			break;
		}
	}
	
	if (typeof window.cordovaLoadTimeout != "undefined") {
		clearTimeout(window.cordovaLoadTimeout);
		delete window.cordovaLoadTimeout;
	}


	const im = document.createElement("script");
	im.type = "importmap";
	im.textContent = `{
  "imports": {
    "noname": "/noname.js",
    "codemirror": "/node_modules/.pnpm/codemirror@6.0.2/node_modules/codemirror/dist/index.js",
    "@codemirror/view": "/node_modules/.pnpm/@codemirror_view@6.39.14/node_modules/@codemirror/view/dist/index.js",
    "@codemirror/state": "/node_modules/.pnpm/@codemirror_state@6.5.4/node_modules/@codemirror/state/dist/index.js",
    "@codemirror/language": "/node_modules/.pnpm/@codemirror_language@6.12.1/node_modules/@codemirror/language/dist/index.js",
    "@codemirror/search": "/node_modules/.pnpm/@codemirror_search@6.6.0/node_modules/@codemirror/search/dist/index.js",
    "@codemirror/lint": "/node_modules/.pnpm/@codemirror_lint@6.9.4/node_modules/@codemirror/lint/dist/index.js",
    "@codemirror/autocomplete": "/node_modules/.pnpm/@codemirror_autocomplete@6.20.0/node_modules/@codemirror/autocomplete/dist/index.js",
    "@codemirror/commands": "/node_modules/.pnpm/@codemirror_commands@6.10.2/node_modules/@codemirror/commands/dist/index.js",
    "@codemirror/lang-javascript": "/node_modules/.pnpm/@codemirror_lang-javascript@6.2.4/node_modules/@codemirror/lang-javascript/dist/index.js",
    "@lezer/javascript": "/node_modules/.pnpm/@lezer_javascript@1.5.4/node_modules/@lezer/javascript/dist/index.js",
    "@lezer/lr": "/node_modules/.pnpm/@lezer_lr@1.4.8/node_modules/@lezer/lr/dist/index.js",
    "@lezer/common": "/node_modules/.pnpm/@lezer_common@1.5.1/node_modules/@lezer/common/dist/index.js",
    "@lezer/highlight": "/node_modules/.pnpm/@lezer_highlight@1.2.3/node_modules/@lezer/highlight/dist/index.js",
    "@marijn/find-cluster-break": "/node_modules/.pnpm/@marijn_find-cluster-break@1.0.2/node_modules/@marijn/find-cluster-break/src/index.js",
    "crelt": "/node_modules/.pnpm/crelt@1.0.6/node_modules/crelt/index.js",
    "style-mod": "/node_modules/.pnpm/style-mod@4.1.3/node_modules/style-mod/src/style-mod.js",
    "w3c-keyname": "/node_modules/.pnpm/w3c-keyname@2.2.8/node_modules/w3c-keyname/index.js",
    "vue": "/node_modules/.pnpm/vue@3.5.28/node_modules/vue/dist/vue.esm-browser.js",
    "pinyin-pro": "/node_modules/.pnpm/pinyin-pro@3.28.0/node_modules/pinyin-pro/dist/index.js",
    "dedent": "/node_modules/.pnpm/dedent@1.7.1/node_modules/dedent/dist/dedent.js"
  }
}`;
	document.currentScript.after(im);

	const jit = document.createElement("script");
	jit.type = "module";
	jit.textContent = `(async function () {
		const scope = new URL("./", location.href).toString();
		// if (import.meta.env.DEV) {
		// 	if ("serviceWorker" in navigator) {
		// 		let registrations = await navigator.serviceWorker.getRegistrations();
		// 		await registrations.find(registration => registration?.active?.scriptURL == \`\${scope}service-worker.js\`)?.unregister();
		// 	}
		// 	return;
		// }

		const globalText = {
			SERVICE_WORKER_NOT_SUPPORT: ["无法启用即时编译功能", "您使用的客户端或浏览器不支持启用serviceWorker"].join("\\n"),
			SERVICE_WORKER_LOAD_FAILED: ["无法启用即时编译功能", "serviceWorker加载失败"].join("\\n"),
		};

		if (!("serviceWorker" in navigator)) {
			alert(globalText.SERVICE_WORKER_NOT_SUPPORT);
			return;
		}

		// 初次加载worker，需要重新启动一次
		if (sessionStorage.getItem("isJITReloaded") !== "true") {
			let registrations = await navigator.serviceWorker.getRegistrations();
			await registrations.find(registration => registration?.active?.scriptURL == \`\${scope}service-worker.js\`)?.unregister();
			sessionStorage.setItem("isJITReloaded", "true");
			window.location.reload();
			return;
		}

		try {
			await navigator.serviceWorker.register(\`\${scope}service-worker.js\`, {
				type: "module",
				updateViaCache: "all",
				scope,
			});
			// 接收消息
			navigator.serviceWorker.addEventListener("message", e => {
				if (e.data?.type === "reload") {
					window.location.reload();
				}
			});
			// 发送消息
			// navigator.serviceWorker.controller?.postMessage({ action: "reload" });
			// await registration.update().catch(e => console.error("worker update失败", e));
			// 首次激活时 worker 会接管页面并通知重载。接管前服务器只会返回未编译的 TS。
			if (navigator.serviceWorker.controller && sessionStorage.getItem("canUseTs") !== "true") {
				const path = "/jit-test.ts";
				console.log((await import(/* @vite-ignore */ path)).text);
				sessionStorage.setItem("canUseTs", "true");
			}
		} catch (e) {
			if (sessionStorage.getItem("canUseTs") === "false") {
				console.log("serviceWorker加载失败: ", e);
				// alert(globalText.SERVICE_WORKER_LOAD_FAILED);
			} else {
				sessionStorage.setItem("canUseTs", "false");
				window.location.reload();
			}
		}
	})();`
	document.head.appendChild(jit);

	const script = document.createElement("script");
	script.type = "module";
	script.src = "/noname/entry.js";
	document.head.appendChild(script);
})();