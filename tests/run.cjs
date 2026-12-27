// 从任意工作目录运行。默认只用 Node，--browser 另需 Chrome 和 playwright-core。
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
function run(...args) {
	const result = spawnSync(process.execPath, ["--no-warnings", ...args], { cwd:root, stdio:"inherit" });
	if (result.error) throw result.error;
	if (result.status !== 0) throw Error("未通过 " + args.join(" "));
}
const app = "游戏/resources/app/";
const modules = fs.readdirSync(path.join(root, app, "src/pts"), {recursive:true})
	.filter(f => f.endsWith(".js")).map(f => app + "src/pts/" + f);
modules.push(...["noname/init/index.js","mode/pts.js","main.js","noname-server.js","app/menu.js","app/index.js","app/redirect.js","game/game.js"].map(f => app + f));
for (const file of modules) run("--check", file);
for (const name of ["启动游戏.bat", "游戏/爬塔杀.exe", app+"index.html", app+"app.html", app+"game/config.json",app+"src/pts/workshop/vendor/quickjs.mjs",app+"src/pts/workshop/vendor/quickjs.LICENSE.txt"]) {
	if (!fs.statSync(path.join(root, name)).size) throw Error("空文件 " + name);
}
console.log("PASS 启动文件及 " + modules.length + " 个脚本语法检查");
const tests = fs.readdirSync(__dirname).filter(f => /^test_.*\.mjs$/.test(f)).sort();
for (const file of tests) run("tests/" + file);
if (process.argv.includes("--browser")) {
	for (const suite of ["startup", "workshop", "source_editor", "assistant", "skill_diagnostics", "js_vm", "js_skill", "skill_task", "skill_validation", "dsh_e2e", "js_actions", "knowledge", "native_lab", "native_trial_probe", "custom_hero", "custom_skill", "roster", "recovery", "events", "chronicle", "battle", "support", "round4", "piles", "pile_skills", "conversion_conflicts", "conversion_interactions", "conversion_mechanics", "conversion_nested", "progression", "rewards", "shop", "late_shop", "round6", "viewport", "map_ui", "progress_ui", "combat_ui"]) {
		run("tests/browser/" + suite + ".cjs");
	}
}
console.log("PASS 全部选定的检查");
