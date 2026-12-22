import assert from "node:assert/strict";
import { VERSION, runStorage, validateRun } from "../游戏/resources/app/src/pts/save.js";
import { migrateDeck } from "../游戏/resources/app/src/pts/editing.js";
import { available, initRewards, repairOptions, skillCandidates, grantSkill } from "../游戏/resources/app/src/pts/reward.js";
import { applyEventOption, eventById, eventOptions } from "../游戏/resources/app/src/pts/events.js";

const deck = ["sha|spade|1", "shan|heart|4"];
function sample() {
	return { hero:"guanyu", hp:3, hpMax:4, gold:60, layers:[[{c:0,type:"battle"}]], edges:[], skills:[], heroSkills:[], deck };
}
function migrate(s) {
	validateRun(s, {guanyu:{},ganning:{}});
	migrateDeck(s, deck);
	initRewards(s);
	repairOptions(s, null, () => 0);
	return s;
}
const raw = new Map(), notices = [];
const saves = runStorage({
	getItem:k=>raw.get(k) ?? null, setItem:(k,v)=>raw.set(k,v), removeItem:k=>raw.delete(k)
}, migrate, msg=>notices.push(msg));
assert.equal(saves.load(), null);
const s = sample();
s.chestEdit = true;
s.conversions = [null,{}, {from:"sha",to:"shan"}];
s.deckEdit = {key:"remove",paid:60};
raw.set("pts_run",JSON.stringify(s));
const restored = saves.load();
assert.equal(restored.version,VERSION);
assert.match(restored.chestOffer,/转化技/);
assert.equal(restored.conversions.length,1);
assert.equal(restored.gold,120);
saves.save(restored);
assert.equal(saves.load().gold,120);
saves.save({...restored,gold:200});
raw.delete("pts_run");
assert.equal(saves.load().gold,120);
notices.length = 0;
raw.set("pts_run","{broken");
assert.equal(saves.load().gold,120);
assert.equal(notices.length,1);
saves.save(restored);
assert.equal(raw.get("pts_run_damaged"),"{broken");
saves.clear();
assert.equal(saves.load(),null);
assert.equal(raw.has("pts_run_backup"),false);
for (const bad of [null,[],{version:VERSION+1},{hp:0},{pending:{type:"elite",enemies:[]}}, {cur:{l:2,c:0}}, {hero:"invalid"}]) {
	assert.throws(()=>migrate(bad && !Array.isArray(bad)?{...sample(),...bad}:bad));
}
const packOnly = {...sample(),pending:{type:"battle",enemies:["old_xiaoqiao"]}};
validateRun(packOnly, {guanyu:{}}, {old:{old_xiaoqiao:{}}});
assert.throws(()=>migrate({...sample(),layers:[...sample().layers,...sample().layers],cur:{l:0,c:0}}));
const options = [{key:"remove"}, {key:"transform"}, {key:"gold",amount:100}];
const fixed = migrate({...sample(),rewardPending:{type:"battle",options}});
const keys = fixed.rewardPending.options.map(o=>o.key);
assert.equal(new Set(keys).size,3);
assert.ok(keys.includes("transform"));
assert.deepEqual(fixed.rewardPending.options[2],options[2]);
assert.equal(fixed.gold,60);
assert.deepEqual(migrate(structuredClone(fixed)),fixed);
assert.equal(fixed.rewardHistory.withoutDeck,0);

const catalog = {skill:{yingzi:{}},translate:{yingzi:"英姿",reyingzi:"英姿",yingzi_info:"摸牌"}};
const hero = {...sample(),heroSkills:["reyingzi"], bonuses:{}};
assert.deepEqual(skillCandidates([],hero.heroSkills,"common",catalog),[]);
assert.deepEqual(available(hero,catalog).skills,{});
assert.equal(grantSkill(hero,"yingzi",catalog).ok,false);
const doctor = eventById("doctor");
assert.equal(eventOptions(hero,doctor,catalog).find(o=>o.key==="self").ok,false);
applyEventOption(hero,doctor,"self",()=>0,catalog);
assert.equal(hero.hp,3);
const bandit = eventById("bandit");
const pay = sample();
applyEventOption(pay,bandit,"pay");
assert.equal(pay.gold,0);
assert.equal(pay.deckEdit.key,"transform");
const fight = sample();
applyEventOption(fight,bandit,"fight");
assert.deepEqual([fight.hp,fight.gold],[1,150]);
const leave = sample();
applyEventOption(leave,bandit,null);
assert.deepEqual(leave,sample());
console.log("PASS 异常存档、备份与退款、旧奖励去重、同名技能和劫道选择");
