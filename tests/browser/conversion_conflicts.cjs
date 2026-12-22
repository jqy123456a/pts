// 在同一角色身上叠加奖励池技能，对比安装转化技前后同种原生技能的可用性。
const assert = require("node:assert/strict");
const withEngine = require("./engine.cjs");
function verify({game,lib,ui,get,_status,BAL,installConversions,typeId}) {
	const [hero,enemy]=game.players;
	const check=(ok,message)=>{if(!ok) throw Error(message);};
	const ids=Object.values(BAL.rewards.skills).flat();
	for(const id of ids) if(!hero.hasSkill(id)) hero.addSkill(id);
	check(ids.every(id=>hero.hasSkill(id)),"技能未加载");
	const samples=new Map([...ui.cardPile.children].map(c=>[typeId(c.name,c.nature),c]));
	// 保证有武圣、国色、倾国、酒池、断粮、看破各自需要的花色。
	hero.directgain([...ui.cardPile.children]);
	const enabled=(skill,player,name,eventName="chooseToUse")=>!!lib.filter.filterEnable({
		name:eventName,player,filterCard:c=>c.name===name,
	},player,skill);
	const native=["wusheng","longdan_sha","longdan_shan","qingguo","kanpo","jiuchi","jijiu","guose","duanliang1","qixi","huoji","lianhuan"];
	function snapshot() {
		const results=[];
		for(const turn of [hero,enemy]) {
			_status.currentPhase=turn;
			for(const id of native) {
				const name=lib.skill[id].viewAs.name;
				results.push(enabled(id,hero,name),enabled(id,hero,name,"chooseToRespond"));
			}
		}
		return results.join();
	}
	const baseline=snapshot();
	check(enabled("jijiu",hero,"tao") && enabled("longdan_shan",hero,"shan") && enabled("kanpo",hero,"wuxie"),"回合外原生技基线");
	let pairs=0;
	for(const from of samples.keys()) {
		const rules=[...samples.keys()].filter(to=>to!==from).map(to=>({from,to}));
		installConversions(hero,rules);
		check(snapshot()===baseline,"原技能可用性改变 "+from);
		for(const [i,{to}] of rules.entries()) {
			const id="pts_convert_"+i;
			const name=to.split("|")[0];
			_status.currentPhase=hero;
			check(enabled(id,hero,name),"回合内缺失 "+from+"→"+to);
			_status.currentPhase=enemy;
			check(!enabled(id,hero,name) && !enabled(id,hero,name,"chooseToRespond"),"回合外误用 "+from+"→"+to);
			pairs++;
		}
		for(const i of rules.keys()) hero.removeSkill("pts_convert_"+i);
	}
	return {skills:ids.length,native:native.length,pairs};
}
withEngine(`
import {installConversions} from "../src/pts/conversion.js";
import {typeId} from "../src/pts/editing.js";
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("ptsConflicts").setContent(async function(){
	try {window.result=(${verify})({game,lib,ui,get,_status,BAL,installConversions,typeId});}
	catch(e){window.result={error:e.stack};}
});`,async(page,url)=>{
	await page.addInitScript(()=>{
		localStorage.pts_flow="battle";
		localStorage.pts_run=JSON.stringify({hero:"guanyu",hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["ganning"]}});
	});
	await page.goto(url,{waitUntil:"commit"});
	const result=await (await page.waitForFunction(()=>window.result,null,{timeout:90000})).jsonValue();
	if(result.error) throw Error(result.error);
	assert.deepEqual(result,{skills:60,native:12,pairs:1892});
	console.log("PASS 60项奖励技能同时持有、12项原生视为技能前后对比及1892组回合限制");
}).catch(e=>{console.error(e);process.exitCode=1});
