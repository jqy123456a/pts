import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { apiContracts } from "../游戏/resources/app/src/pts/workshop/skill_api_contracts.js";
import { createRetriever } from "../游戏/resources/app/src/pts/workshop/retrieval.js";

const require = createRequire(import.meta.url);
const data = require("../游戏/resources/app/src/pts/workshop/current.json");

// 独立接口查询：从需求直接取契约，不依赖四个近邻参考有没有用到。
assert.ok(apiContracts("红色手牌当杀打出").some(c => c.id.startsWith("get.color")));
assert.ok(apiContracts("受到伤害后摸一张牌").some(c => c.id === "damage events"));
assert.ok(apiContracts("每回合限一次").some(c => c.id.startsWith("turn")));
assert.ok(apiContracts("弃置一张手牌").some(c => c.id.startsWith("discard")));
assert.deepEqual(apiContracts(""), []);

// plan 把契约放进同一个 packet（编辑器 materialize → deepseek 会发送）。
const retriever = createRetriever(data);
const packet = retriever.plan("受到伤害后，若你已受伤，你回复一点体力。");
assert.ok(packet.contracts.length > 0);
assert.ok(packet.contracts.some(c => c.id === "damage events"));
assert.ok(packet.contracts.length <= 3);

// deepseek 的请求体包含接口契约（用本地假 fetch 检查，不联网）。
const sent = [];
globalThis.fetch = async (url, init) => {
	sent.push({ url, body: init.body });
	return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: "skill = {};" } }] }) };
};
const { deepseek } = await import("../游戏/resources/app/src/pts/workshop/deepseek.js");
const answer = await deepseek({ key: "local-test-placeholder", request: { model: "deepseek-flash", prompt: "需求", source: "skill = {};", contracts: packet.contracts } });
assert.equal(answer, "skill = {};");
assert.equal(sent.length, 1);
assert.ok(sent[0].url.endsWith("/chat/completions"));
const body = JSON.parse(sent[0].body);
const user = JSON.parse(body.messages[1].content);
assert.equal(user.接口契约[0].id, "damage events");
assert.match(body.messages[0].content, /原生/);
console.log("PASS 独立接口契约检索进入 plan 与 DeepSeek 请求体（本地假 fetch，未联网）");
