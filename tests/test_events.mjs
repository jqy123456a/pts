import assert from "node:assert/strict";
import { eventCount, eventById, eventOptions, pickEvent, applyEventOption } from "../游戏/resources/app/src/pts/events.js";

const run = hp => ({ hp, hpMax: 6, gold: 150, skills: [], heroSkills: [], deck: Array(5).fill("sha|club|5") });
const events = Array.from({length:eventCount()}, (_,i) => pickEvent(() => (i + .5) / eventCount()));
assert.equal(new Set(events.map(ev => ev.id)).size, 8);
for (const ev of events) {
	assert.equal(eventById(ev.id), ev);
	for (const hp of [1,2,3,4,5,6]) for (const gold of [0,30,45,55,59,60]) {
		const state = {...run(hp), gold};
		for (const opt of eventOptions(state, ev)) {
			const copy = structuredClone(state);
			const result = applyEventOption(copy, ev, opt.key, () => 0);
			assert.doesNotMatch(result, /执行出错/);
			if (!opt.ok) assert.deepEqual(copy, state);
			assert.ok(copy.gold >= 0 && copy.hp >= 1 && copy.hp <= 6);
		}
	}
}
for (const [event, key, cost] of [["doctor","self",2],["relic","dig",2],["bandit","fight",2],["refugee","take",2]]) {
	for (const hp of [1,cost,cost+1]) {
		const s = run(hp);
		applyEventOption(s,eventById(event),key,()=>0);
		if (hp <= cost) assert.deepEqual(s, run(hp));
		else assert.equal(s.hp, 1);
	}
}
const full = run(6);
applyEventOption(full,eventById("doctor"),"heal");
assert.deepEqual(full,run(6));
console.log("PASS 8 个事件，体力与金币门槛、禁用选项及事件恢复");
