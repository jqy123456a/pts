import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";
import { diagnose } from "../游戏/resources/app/src/pts/workshop/diagnostics.js";
import { context } from "../tools/skill_knowledge/query.cjs";

// @lezer/javascript 是懒加载的浏览器依赖：像交接手册的预检那样把各 @lezer_* 包目录加入 NODE_PATH，
// 再用 CJS require 加载（Node 的 ESM 不读 NODE_PATH，而这些包是 pnpm 平铺布局）。
const pnpm = path.resolve("游戏/resources/app/node_modules/.pnpm");
const lezerDirs = fs.readdirSync(pnpm).filter(n => n.startsWith("@lezer_")).map(n => path.join(pnpm, n, "node_modules"));
assert.ok(lezerDirs.length, "项目内应存在 @lezer 包");
process.env.NODE_PATH = [...lezerDirs, process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
Module._initPaths();
const { parser } = createRequire(import.meta.url)("@lezer/javascript");

// 第二轮实测的三个机制：先在知识库可检索，其次静态检查只提示不改写。
assert.ok(context("剩余牌不足时亮出牌堆顶至多四张牌，弃牌堆为空").notes.some(n => n.topic === "牌堆至多与补堆"));
assert.ok(context("额外阶段是给技能拥有者，不是当前回合的角色").notes.some(n => n.topic === "额外阶段归属"));
assert.ok(context("额外阶段只打出了闪，是否使用过牌").notes.some(n => n.topic === "响应与使用过牌"));

const badPhase = `skill = {
	trigger: { global: "phaseEnd" },
	async content(event, trigger, player) {
		trigger.phaseList.splice(trigger.num, 0, "phaseUse|demo");
	},
};`;
let out = diagnose(badPhase, parser, { description: "在别人的回合结束时获得额外出牌阶段" });
assert.ok(out.issues.some(i => i.code === "PHASE_OWNER"));
assert.equal(out.fixed, badPhase, "只提示，不自动改写阶段归属");

const goodPhase = `skill = {
	trigger: { global: "phaseEnd" },
	async content(event, trigger, player) {
		const next = player.insertPhase("demo");
		next.phaseList = ["phaseUse|demo"];
	},
};`;
out = diagnose(goodPhase, parser, { description: "在别人的回合结束时获得额外出牌阶段" });
assert.ok(!out.issues.some(i => i.code === "PHASE_OWNER"));

const badUse = `skill = {
	trigger: { player: "useCard" },
	async content(event, trigger, player) {
		player.storage.used = true;
	},
};`;
out = diagnose(badUse, parser, { description: "额外阶段里没有使用过牌则失去一点体力" });
assert.ok(out.issues.some(i => i.code === "USECARD_RESPONSE"));
assert.equal(out.fixed, badUse, "只提示，不自动改写 useCard 监听");

// 明确的书写不会被误报
out = diagnose(badUse, parser, { description: "每使用一张牌后摸一张" });
assert.ok(!out.issues.some(i => i.code === "USECARD_RESPONSE"));

console.log("PASS 第二轮三条机制说明可检索，PHASE_OWNER / USECARD_RESPONSE 只提示不改写");
