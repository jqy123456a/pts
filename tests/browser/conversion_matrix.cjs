// 用实际加载的牌表、技能注册和引擎虚拟牌做全组合检查。按目标分批，每次仅有一个来源匹配。
const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");

async function matrix({game,lib,ui,get,_status,installConversions,typeId,limit}) {
	const [hero,enemy] = game.players;
	const pile = ui.cardPile;
	const idOf = card => typeId(card.name,card.nature);
	const samples = new Map([...pile.children].map(c=>[idOf(c),c]));
	const types = [...samples.keys()];
	const check = (ok,msg) => { if(!ok) throw Error(window.pair+" "+msg); };
	check(types.length===44 && pile.childElementCount===161,"基础牌表");
	_status.auto=true;
	lib.config.game_speed="vvfast";
	game.delay = game.delayx = async () => {};
	_status.currentPhase=hero;
	const counts={pairs:0,equip:0,delay:0,respond:0};
	const targets = types.sort((a,b)=>["equip","delay"].includes(lib.card[b.split("|")[0]].type)-["equip","delay"].includes(lib.card[a.split("|")[0]].type));
	for (const to of targets) {
		const rules = types.filter(x=>x!==to).map(from=>({from,to}));
		installConversions(hero,rules);
		for (const [index,{from}] of rules.entries()) {
			window.pair=from+" → "+to;
			const id="pts_convert_"+index, info=lib.skill[id], material=samples.get(from);
			const name=to.split("|")[0], type=lib.card[name].type;
			const suit=material.suit, rank=material.number;
			hero.directgain([material]);
			check(hero.hasSkill(id) && !enemy.hasSkill(id),"归属错误");
			check(info.viewAsFilter(hero) && !info.viewAsFilter(enemy),"持有者检测");
			for (const [kind,card] of samples) check(!!info.filterCard(card,hero)===(kind===from),"误选 "+kind);
			const card=get.autoViewAs(info.viewAs,[material]);
			check(idOf(card)===to && card.suit===suit && card.number===rank && card.cards.length===1 && card.cards[0]===material,"目标或实体属性异常");
			const evt={name:"chooseToUse",player:hero,filterCard:c=>idOf(c)===to};
			check(lib.filter.filterEnable(evt,hero,id),"合法时不可选");
			_status.currentPhase=enemy;
			check(!lib.filter.filterEnable(evt,hero,id) && !info.hiddenCard(hero,name) && !info.filterCard(material,hero),"回合外可用");
			evt.name="chooseToRespond";
			check(!lib.filter.filterEnable(evt,hero,id) && !info.ai.skillTagFilter(hero,"respondSha"),"回合外可响应");
			_status.currentPhase=hero;
			evt.filterCard=c=>c.name==="shan";
			check(!!lib.filter.filterEnable(evt,hero,id)===(name==="shan"),"闪响应错误");
			evt.filterCard=c=>c.name==="sha";
			check(!!lib.filter.filterEnable(evt,hero,id)===(name==="sha"),"杀响应错误");
			counts.pairs++;
			if(index<limit && (type==="equip" || type==="delay")) {
				const target = type==="equip" || name==="shandian" ? hero : enemy;
				await hero.useCard(card,[material],[target],id,false,"nowuxie").set("animate",false);
				if(type==="equip") {
					const equip=hero.getVEquip(name);
					check(equip?.cards.includes(material),"装备来源错误");
					for(const skill of lib.card[name].skills || []) check(hero.hasSkill(skill),"未获得装备技 "+skill);
					await hero.discard(hero.getCards("e"));
					check(!hero.getVEquip(name),"未卸下");
					counts.equip++;
				} else {
					check(target.hasJudge(name) && !target.canAddJudge(card),"判定区重复或名称错误");
					const judgeCard=[...pile.children].find(c=>c.suit==="spade" && c.number>1 && c.number<10);
					pile.prepend(judgeCard);
					const hp=target.hp;
					await target.phaseJudge();
					if(name==="shandian") {
						check(target.hp===hp-3,"闪电未命中");
						target.hp=hp;
					} else {
						const phase=name==="lebu"?"phaseUse":"phaseDraw";
						check(target.skipList.includes(phase),"未跳过 "+phase);
						target.skipList.remove(phase);
					}
					check(!target.hasJudge(name) && ui.discardPile.contains(judgeCard),"判定未清理");
					pile.append(judgeCard);
					counts.delay++;
				}
				check(ui.discardPile.contains(material),"实体未回收 "+get.position(material));
			} else if (index<limit && ["sha","shan"].includes(name)) {
				const response=await hero.respond(card,[material],id,false);
				check(idOf(response.card)===to && !hero.countCards("h"),"实际响应失败");
				counts.respond++;
			}
			check(idOf(material)===from && material.suit===suit && material.number===rank,"原牌被篡改");
			pile.append(material);
			check(!info.viewAsFilter(hero),"空手仍可转换");
		}
		for (const index of rules.keys()) hero.removeSkill("pts_convert_"+index);
		if (counts.pairs%215===0) console.log("matrix",JSON.stringify(counts));
	}
	check(pile.childElementCount===161,"牌堆数量异常");
	return counts;
}

const limit=Number(process.env.PTS_MATRIX_LIMIT??43);
withEngine(`
import {installConversions} from "../src/pts/conversion.js";
import {typeId} from "../src/pts/editing.js";
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("ptsMatrix").setContent(async function(){
	try {window.result=await (${matrix})({game,lib,ui,get,_status,installConversions,typeId,limit:${limit}});}
	catch(e){window.result={error:e.stack};}
});`,async(page,url)=>{
	const errors=[];
	page.on("pageerror",e=>errors.push(e.message));
	page.on("console",msg=>{if(msg.text().startsWith("matrix ")) console.log(msg.text());});
	await page.addInitScript(()=>{
		localStorage.pts_flow="battle";
		localStorage.pts_run=JSON.stringify({hero:"zhangfei",hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["ganning"]}});
	});
	await page.goto(url,{waitUntil:"commit"});
	try {
		const result=await (await page.waitForFunction(()=>window.result,null,{timeout:300000})).jsonValue();
		if(result.error) throw Error(result.error);
		assert.equal(result.pairs,1892);
		assert.equal(result.equip,23*limit);
		assert.equal(result.delay,3*limit);
		assert.equal(result.respond,4*limit);
		assert.deepEqual(errors,[]);
		console.log("PASS 全组合检查及实际结算",result);
	} catch(e) {console.error(await page.evaluate(()=>window.pair),errors.slice(0,3));throw e;}
}).catch(e=>{console.error(e);process.exitCode=1});
