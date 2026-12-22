// 通过引擎自己的选择界面出牌，后续非转化选择交给自动托管。
const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");

async function matrix({game,lib,ui,get,_status,installConversions,typeId,limit,targetsToTest}) {
	const [hero,enemy] = game.players;
	const pile=ui.cardPile;
	const idOf=c=>typeId(c.name,c.nature);
	const samples=new Map([...pile.children].map(c=>[idOf(c),c]));
	const check=(ok,msg)=>{if(!ok) throw Error(window.pair+" "+msg)};
	lib.config.auto_confirm=false;
	Object.assign(lib.config,{game_speed:"vvfast",animation:false,low_performance:true,background_audio:false,background_speak:false});
	game.delay=game.delayx=async()=>{};
	_status.currentPhase=hero;
	const counts={basic:0,trick:0};
	for(const to of targetsToTest){
		const name=to.split("|")[0];
		for(const from of [...samples.keys()].filter(x=>x!==to).slice(0,limit)){
			window.pair=from+" → "+to;
			const id="pts_convert_0", material=samples.get(from);
			const suit=material.suit, rank=material.number;
			installConversions(hero,[{from,to}]);
			_status.auto=true;
			hero.hp=["tao","taoyuan"].includes(name)?3:4;
			enemy.hp=name==="taoyuan"?3:4;
			for(const p of game.players){
				p.update();
				p.getStat().card={};
			}
			hero.directgain([material]);
			const take=filter=>[...pile.children].find(filter);
			let extra, payment;
			// 五谷先拿到无懈会改变另一人的结算，固定翻出两张普通杀。
			if(name==="wugu") pile.prepend(...[...pile.children].filter(c=>idOf(c)==="sha").slice(0,2));
			if(["guohe","shunshou","huogong"].includes(name)){
				extra=take(c=>c.name==="sha" && c.suit==="spade");
				enemy.directgain([extra]);
				if(name==="huogong"){
					payment=take(c=>c.suit===extra.suit && c.name==="sha");
					hero.directgain([payment]);
				}
			}
			if(name==="jiedao"){
				extra=take(c=>get.subtype(c)==="equip1");
				await enemy.equip(extra);
			}
			const targets=["shan","wuxie"].includes(name)?[]:
				["jiu","tao","wuzhong"].includes(name)?[hero]:
				["jiedao","tiesuo","wugu","taoyuan"].includes(name)?[enemy,hero]:[enemy];
			_status.auto=false;
			const before=hero.getHistory("useCard").length;
			const started=Date.now();
			const timer=setInterval(()=>{
				try{
					const ev=_status.event;
					check(Date.now()-started<20000,"超时 "+ev.name+" "+ev.type+" "+ev.skill+" "+ui.selected.cards.length+" "+ui.selected.targets.length);
					if(!_status.paused || ev.name!=="chooseToUse" || ev.player!==hero) return;
					if(!ev.skill){
						check([ui.skills,ui.skills2,ui.skills3].some(bar=>bar?.skills.includes(id)),"没有转化按钮 "+ev.type);
						ui.click.skill(id);
						return;
					}
					check(ev.skill===id,"技能错误");
					const next=ui.selected.cards.length?targets.find(p=>!ui.selected.targets.includes(p)):material;
					if(next){
						check(next.classList.contains("selectable"),"无法选择 "+next.name);
						next.click();
						return;
					}
					check(game.check(),"不能确定");
					_status.auto=true;
					ui.click.ok();
				}catch(e){clearInterval(timer);window.result={error:e.stack}}
			},4);
			if(name==="shan"||name==="wuxie"){
				await enemy.useCard(take(c=>c.name===(name==="shan"?"sha":"juedou")),hero,false);
			}else await hero.chooseToUse({type:"phase"});
			clearInterval(timer);
			const used=hero.getHistory("useCard")[before];
			check(used?.skill===id && idOf(used.card)===to && used.cards.length===1 && used.cards[0]===material,"出牌失败 "+used?.skill);
			check(used.card.suit===suit && used.card.number===rank,"花色点数错误");
			if(name==="sha" || name==="jiu") check(hero.getStat("card")[name]===1,"次数错误");
			check(hero.hp===4,"回复或防御失败");
			switch(name){
				case "jiu":
					await hero.useCard(take(c=>c.name==="sha"),enemy,false);
					check(enemy.hp===2 && !hero.storage.jiu,"酒杀错误");break;
				case "taoyuan":check(enemy.hp===4,"群体回复错误");break;
				case "wuzhong":check(hero.countCards("h")===2,"摸牌错误");break;
				case "wugu":check(game.players.every(p=>p.countCards("h")===1),"五谷分配错误 "+game.players.map(p=>p.countCards("h")));break;
				case "tiesuo":
					for(const p of game.players){check(p.isLinked(),"未横置");await p.link(false)}
					break;
				case "jiedao":case "shunshou":check(hero.getCards("h").includes(extra),"未获得目标牌");break;
				case "guohe":check(ui.discardPile.contains(extra),"未弃牌");break;
				case "sha":case "juedou":case "nanman":case "wanjian":case "huogong":
					if(name==="huogong") check(ui.discardPile.contains(payment),"未弃同花色牌");
					check(enemy.hp===3,"伤害错误 "+enemy.hp);
					check((enemy.getHistory("damage").at(-1).nature||"")===(name==="huogong"?"fire":to.split("|")[1]||""),"伤害属性错误");
			}
			check(ui.discardPile.contains(material) && idOf(material)===from && material.suit===suit && material.number===rank,"实体牌回收错误");
			hero.removeSkill(id);
			for(const p of game.players) if(p.countCards("he")) await p.discard(p.getCards("he"));
			pile.append(...ui.discardPile.children);
			check(pile.childElementCount===161,"牌数异常 "+pile.childElementCount);
			counts[lib.card[name].type]++;
		}
		console.log("matrix",to,JSON.stringify(counts));
	}
	return counts;
}

const limit=Number(process.env.PTS_MATRIX_LIMIT??43);
const groups=[
	["shan","wuxie","huogong"],
	["jiedao","wugu","tiesuo"],
	["taoyuan","guohe","shunshou"],
	["jiu","tao","nanman","wanjian"],
	["juedou","wuzhong","sha","sha|fire","sha|thunder"],
];
async function run(targets){
	return withEngine(`
import {installConversions} from "../src/pts/conversion.js";
import {typeId} from "../src/pts/editing.js";
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("ptsMatrix").setContent(async function(){
	try {window.result=await (${matrix})({game,lib,ui,get,_status,installConversions,typeId,limit:${limit},targetsToTest:${JSON.stringify(targets)}});}
	catch(e){window.result={error:e.stack};}
});`,async(page,url)=>{
		const errors=[];
		page.on("pageerror",e=>errors.push(e.message));
		page.on("console",msg=>{if(msg.text().startsWith("matrix ")) console.log(msg.text());});
		await page.addInitScript(()=>{
			localStorage.pts_flow="battle";
			localStorage.pts_run=JSON.stringify({hero:"sunquan",hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["ganning"]}});
		});
		await page.goto(url,{waitUntil:"commit"});
		try {
			const result=await (await page.waitForFunction(()=>window.result,null,{timeout:300000})).jsonValue();
			if(result.error) throw Error(result.error);
			assert.equal(result.basic+result.trick,targets.length*limit);
			assert.deepEqual(errors,[]);
		} catch(e) {console.error(await page.evaluate(()=>window.pair),errors.slice(0,3));throw e;}
	});
}
async function main(){
	assert.ok(Number.isInteger(limit) && limit>=1 && limit<=43);
	// 分组重开战斗，避免历史记录与动画对象在同一对局中不断累积。
	for(let i=0;i<groups.length;i+=2) await Promise.all(groups.slice(i,i+2).map(run));
	console.log("PASS 基本牌和普通锦囊出牌及结算",18*limit);
}
main().catch(e=>{console.error(e);process.exitCode=1});
