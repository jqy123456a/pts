import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { evaluate } = require("../tools/skill_knowledge/eval_retrieval.cjs");
const { createRetriever } = require("../游戏/resources/app/src/pts/workshop/retrieval.js");
const data = require("../游戏/resources/app/src/pts/workshop/current.json");

// 48 条固定方向探针（主/被动、口语、全局）在相同 4 份参考预算下应全部命中。
const retriever = createRetriever(data);
const out = evaluate(retriever);
assert.equal(out.all.first, 48);
assert.equal(out.all.top4, 48);
for (const [g, v] of Object.entries(out.groups)) assert.equal(v.first, `${v.total}/${v.total}`, g);

// 方向词：不能让"造成伤害"覆盖"受伤者是谁"。
assert.equal(retriever.search("其他角色对你造成伤害后，你摸一张牌。", 1)[0].row.events.includes("player.damageEnd"), true);
assert.equal(retriever.search("当你打伤敌人后，你摸一张牌。", 1)[0].row.events.includes("source.damageSource"), true);
assert.equal(retriever.search("任意一名角色受到伤害后，你摸一张牌。", 1)[0].row.events.includes("global.damageEnd"), true);
// 不是伤害方向的问题不被新规则误伤
assert.ok(retriever.search("结束阶段摸一张牌", 3).some(x => x.row.id === "biyue"));
console.log("PASS 48 条主/被动/口语/全局触发方向探针全部命中（同 4 份参考预算）");
