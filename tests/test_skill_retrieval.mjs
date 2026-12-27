import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {search,context,source} from "../tools/skill_knowledge/query.cjs";
const {stats,rows,methods}=createRequire(import.meta.url)("../游戏/resources/app/src/pts/workshop/current.json");
assert.equal(stats.definitions,new Set(rows.map(r=>r.id)).size);
assert.equal(stats.paired,rows.filter(r=>r.text).length);
const files=new Map();
for(const r of rows){
	if(!files.has(r.pack)) files.set(r.pack,readFileSync(new URL("../游戏/resources/app/character/"+r.pack+".js",import.meta.url),"utf8").replace(/\r\n?/g,"\n"));
	const raw=files.get(r.pack).slice(r.offset,r.end);
	assert.equal(createHash("sha256").update(raw).digest("hex"),r.hash,r.id);
}
assert.equal(files.size,stats.packs);
assert.throws(()=>source({...rows[0],end:rows[0].end-1}),/不一致/);
assert.equal(methods["player.gainPlayerCard"].signature,"gainPlayerCard(params)");
const examples=[
	["受到伤害后拿走伤害来源的一张牌","fankui"],
	["结束阶段摸一张牌","biyue"],
	["摸牌阶段额外摸一张牌","yingzi"],
	["出牌阶段使用杀次数不限","paoxiao"],
	["打出一张手牌替换判定牌","guicai"],
	["红色牌当杀","wusheng"],
	["黑色手牌当闪","qingguo"],
	["准备阶段观看牌堆顶的牌并放回牌堆顶或牌堆底","guanxing"],
	["杀当闪，闪当杀","longdan"],
	["回合外红色牌当桃","jijiu"]
];
let top=0;
for(const [query,id] of examples){
	const ids=search(query,3).map(x=>x.row.id);
	assert.ok(ids.includes(id),query+" "+ids.join(","));
	if(ids[0]===id) top++;
}
assert.equal(search("yingzi")[0].row.id,"yingzi");
assert.deepEqual(search(""),[]);
assert.deepEqual(search("unknownskill999999"),[]);
const query="受到伤害后，可以获得伤害来源的一张手牌，若为红色则回复一点体力";
const packet=context(query);
assert.ok(packet.references.some(r=>r.id==="fankui"));
for(const key of ["player.gainPlayerCard","player.recover","get.color"])
	assert.ok(packet.interfaces.some(i=>i.method===key),key);
assert.ok(packet.references.every(r=>r.code.endsWith("};")));
assert.equal(context(query,1).references.length,0);
console.log("PASS 技能制作检索",rows.length,"条，示例首位",top,"前三",examples.length,"，组合参考",packet.references.map(r=>r.id));

const notes=q=>context(q).notes.map(x=>x.topic);
assert.deepEqual(notes("回复体力"),["注册字段"]);
assert.ok(notes("获得指定字数的牌").includes("牌源"));
assert.ok(notes("每使用或打出两张牌结算结束后").includes("历史与顺序"));
assert.ok(notes("标记一张手牌").includes("实体牌标签"));
assert.ok(notes("可以当作杀打出").includes("使用与打出"));
assert.ok(notes("阶段限一次").includes("次数和阶段"));
assert.ok(context("获得一张牌").notes.some(x=>x.text.includes("get.cardPile2")));
assert.ok(context("可以当作杀使用").notes.some(n=>n.topic==="视为牌合法性" && n.text.includes("game.checkMod")));
assert.ok(notes("亮出牌堆顶至多四张牌，弃牌堆为空").includes("牌堆至多与补堆"));
assert.ok(notes("在甲的回合结束时给乙一个额外出牌阶段").includes("额外阶段归属"));
assert.ok(notes("额外阶段只打出一张闪，没有使用过牌").includes("响应与使用过牌"));
assert.ok(context("亮出牌堆顶至多四张牌").notes.find(n=>n.topic==="牌堆至多与补堆").text.includes("washCard"));
