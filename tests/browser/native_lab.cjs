// 仅运行固定人工样例和已核对指纹的原版样本。不能向此入口传入草稿、模型回复或用户路径。
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {chromium}=require("playwright-core");
const root=path.resolve(__dirname,"../../游戏/resources/app");
const kb=path.join(root,"src/pts/workshop/knowledge");
const row=require(path.join(kb,"index.json")).rows.find(r=>r.id==="yingzi");
const raw=require(path.join(kb,"pack_standard.json")).source.slice(row.offset,row.end);
assert.equal(crypto.createHash("sha256").update(raw).digest("hex"),"9efd60f99f953186d566c0658f2e3292c6ab3c0ded0b6a63a428458fec1a5489");
const modRow=require(path.join(kb,"index.json")).rows.find(r=>r.id==="paoxiao");
const mod=require(path.join(kb,"pack_standard.json")).source.slice(modRow.offset,modRow.end);
assert.equal(crypto.createHash("sha256").update(mod).digest("hex"),"966555fc9100d55d39fafbce42424eebf04165ef7a3098162921174fe148877d");
const examples=require("./skill_examples.cjs").map(([,code])=>code.slice("skill = ".length,-1));
const origin="https://pts-lab.invalid";
const fixture=`
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("nativeProbe").setContent(async function(){
	try{
		_status.auto=true;
		game.delay=game.delayx=async()=>{};
		const [hero,enemy]=game.players;
		lib.skill.pts_lab_yingzi=${raw};
		lib.translate.pts_lab_yingzi="试验英姿";
		hero.addSkill("pts_lab_yingzi");
		const draw=async p=>{
			const before=p.countCards("h");
			const turn=p.phase();
			turn.phaseList=["phaseDraw"];
			await turn;
			return p.countCards("h")-before;
		};
		const own=await draw(hero),other=await draw(enemy);
		hero.removeSkill("pts_lab_yingzi");
		const removed=await draw(hero);
		lib.skill.pts_lab_paoxiao=${mod};
		const limit=()=>game.checkMod({name:"sha"},hero,1,"cardUsable",hero);
		const before=limit();
		hero.addSkill("pts_lab_paoxiao");
		const unlimited=limit()===Infinity;
		hero.removeSkill("pts_lab_paoxiao");
		const after=limit(),manual=[];
		const examples=[${examples.join(",")}];
		for(const [i,skill] of examples.entries()){
			const id="pts_manual_"+i;
			lib.skill[id]=skill;
			lib.translate[id]="样例"+i;
			hero.addSkill(id);
			if(i<2) manual.push(await draw(hero),skill.filter({numFixed:true}));
			if(i===2){
				await hero.loseHp(1);
				const hp=hero.hp;
				const turn=hero.phase();
				turn.phaseList=["phaseJieshu"];
				await turn;
				manual.push(hero.hp-hp,skill.filter({},hero));
			}
			if(i===3) manual.push(limit(),game.checkMod({name:"shan"},hero,1,"cardUsable",hero));
			hero.removeSkill(id);
		}
		window.trial={own,other,removed,deck:_status.ptsState.deck.length,before,unlimited,after,manual};
	}catch(e){window.trial={error:e.stack}}
});`;
const policy="default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; worker-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";
async function main(){
	const browser=await chromium.launch({channel:"chrome",chromiumSandbox:true});
	const timer=setTimeout(()=>{console.error("原生测试超时");browser.close().finally(()=>process.exit(1))},65000);
	try{
		const ctx=await browser.newContext({serviceWorkers:"block",acceptDownloads:false,permissions:[]});
		let loaded=false;
		const errors=[];
		// 所有资源均在测试进程内应答，无 HTTP 服务，不转发到实际网络。
		await ctx.route("**/*",async route=>{
			const req=route.request(),u=new URL(req.url());
			const key=u.pathname.slice(1);
			if(u.origin!==origin || req.method()!=="GET" || (req.isNavigationRequest() && loaded)) return route.abort();
			if(!key){
				loaded=true;
				const html=fs.readFileSync(path.join(root,"index.html"),"utf8").replace(/<script type="module">\/\/ src\/entry.ts[\s\S]*?<\/script>/,"");
				return route.fulfill({contentType:"text/html; charset=utf-8",headers:{"Content-Security-Policy":policy},body:html});
			}
			if(key==="checkFile" || key==="getFileList") return route.fulfill({json:{success:true,data:key==="checkFile"?u.searchParams.get("fileName")==="noname.js":{files:[],folders:[]}}});
			if(!/^(?:(?:noname|character|mode|src|card|game|node_modules|_virtual|layout|theme|style)\/[\w.@+/-]+|noname)\.(js|mjs|css|json)$/.test(key) || key.includes("..")) return route.abort();
			const file=path.join(root,key);
			if(!fs.existsSync(file)||!fs.realpathSync(file).startsWith(root+path.sep)) return route.abort();
			if(key==="mode/pts.js") return route.fulfill({contentType:"application/javascript",body:fs.readFileSync(file,"utf8")+fixture});
			return route.fulfill({path:file});
		});
		const page=await ctx.newPage();
		page.on("pageerror",e=>{errors.push(e.message);console.error(e.message.slice(0,180))});
		page.on("dialog",async d=>{errors.push(d.message().slice(0,160));await d.dismiss()});

		await page.addInitScript(()=>{
			localStorage.gplv3_noname_alerted="true";
			localStorage["noname_0.9_directstart"]="true";
			localStorage.pts_flow="battle";
			localStorage.pts_run=JSON.stringify({hero:"ganning",hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["zhangfei"]}});
		});
		await page.goto(origin);
		const result=await (await page.waitForFunction(()=>window.trial,null,{timeout:35000})).jsonValue();
		assert.deepEqual(result,{own:3,other:2,removed:2,deck:161,before:1,unlimited:true,after:1,manual:[3,false,4,false,1,false,2,1]});
		assert.deepEqual(errors,[]);
		assert.equal(await page.evaluate(async()=>{
			for(const url of ["/readFile","http://localhost:8089/checkFile","https://example.invalid/"]){
				try{await fetch(url);return false}catch{}
			}
			return typeof require==="undefined" && typeof process==="undefined" && typeof electron==="undefined";
		}),true);
		// 在隔离会话实际写入测试记录，验证同源新会话不会继承任何工坊库或哨兵。
		await page.evaluate(async()=>{
			localStorage.labMarker="temporary";
			await new Promise((ok,fail)=>{
				const db=indexedDB.open("labScratch",1);
				db.onsuccess=()=>{db.result.close();ok()};
				db.onerror=()=>fail(db.error);
			});
		});
		await ctx.close();
		const clean=await browser.newContext({serviceWorkers:"block"});
		await clean.route("**/*",r=>r.fulfill({contentType:"text/html",body:"<title>clear</title>"}));
		const blank=await clean.newPage();
		await blank.goto(origin);
		assert.equal(await blank.evaluate(async()=>localStorage.length+(await indexedDB.databases()).length),0);
		console.log("PASS 独立 Chrome 原生英姿与咆哮、敌方对照、卸载、共享牌堆、网络与临时数据隔离",result);
	}finally{clearTimeout(timer);await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
