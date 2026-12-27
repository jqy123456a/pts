const assert=require("node:assert/strict");
const engine=require("./engine.cjs");
const inject=`
window.api={game,lib,_status,ui,get};
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("jsActions").setContent(async function(){
	try {
		game.delay=game.delayx=async()=>{};
		const [p,a,b]=game.players, pile=ui.cardPile;
		const check=(x,msg)=>{if(!x)throw Error(msg+" "+localStorage.pts_workshop_suspended)};
		_status.currentPhase=p;
		_status.auto=true;
		lib.config.auto_confirm=false;
		// 排除双敌开场护甲对伤害基准的影响。
		if(p.hujia)await p.changeHujia(-p.hujia);
		await p.phaseDraw();
		const state=()=>[p.countCards("h"),p.hp];
		window.observed=[state()];
		await p.damage(2,a);
		observed.push(state());
		await p.loseHp();
		observed.push(state());
		await p.damage(1,a);
		observed.push(state());
		_status.auto=false;
		window.base={hp:a.hp+b.hp};
		await p.phaseUse();
	} catch(e){window.fail=e.stack;console.error(e.stack)}
});`;
engine(inject,async(page,url)=>{
	page.setDefaultTimeout(18000);
	const errors=[];
	page.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
	page.on("dialog",async d=>{errors.push(d.message());console.error(d.message());await d.dismiss()});
	await page.goto(url);
	await page.waitForFunction(()=>sessionStorage.canUseTs==="true");
	await page.getByText("创作工坊",{exact:true}).waitFor();
	const calls=[];
	let ok,bad;
	await page.route("https://api.deepseek.com/**",async route=>{
		const req=route.request(),headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization, content-type","access-control-allow-methods":"POST"};
		if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
		calls.push(JSON.parse(req.postDataJSON().messages[1].content));
		return route.fulfill({headers,json:{choices:[{finish_reason:"stop",message:{content:calls.length===3?ok:bad}}]}});
	});
	const click=s=>page.getByText(s,{exact:true}).click();
	await click("创作工坊");
	await click("新建 JS 技能");
	const data=await page.evaluate(async()=>{
		const v=await import("/src/pts/workshop/skill_validation.js");
		const list=[];
		for(const text of v.presets){
			const p=v.planFor(text),code=v.localDraft(p);
			const rows=await v.evaluatePlan(p,code);
			list.push({code,passed:rows.filter(r=>r.passed).length,failed:rows.filter(r=>!r.passed)});
		}
		return list;
	});
	assert.deepEqual(data.map(x=>x.passed),[6,6,6],JSON.stringify(data));
	ok=data[0].code;bad=ok.replace("+= 2","+= 1");
	const preset=page.locator("[name=preset]"),answer=page.locator(".answer"),notice=page.locator(".pts-js aside output");
	await page.locator("[name=examples]").uncheck();
	await preset.selectOption("1");
	await page.locator("[name=token]").fill("fake-key-12345");
	await click("生成修改建议");
	await answer.waitFor();
	assert.equal(calls.length,1);
	assert.equal(await answer.textContent(),bad);
	assert.match(await page.locator(".validation-detail pre").textContent(),/仅声明/);
	assert.match(await page.locator(".validation-detail pre").textContent(),/隔离动作/);
	assert.match(await notice.innerText(),/公开样例 3\/6/);
	await click("应用到编辑器");
	await preset.selectOption("1");
	await click("验证当前源码");
	await notice.filter({hasText:"当前源码 · 公开样例 3/6"}).waitFor();
	await click("按模板修订预览");
	await answer.waitFor();
	assert.equal(await answer.textContent(),ok);
	assert.equal(calls.length,1);
	await click("放弃候选");
	await page.locator("[name=autoFix]").check();
	await click("生成修改建议");
	await answer.waitFor();
	assert.equal(calls.length,3);
	assert.match(calls[2].需求,/draw-01/);
	assert.equal(calls[2].当前源码,bad);
	assert.match(await notice.innerText(),/3\/6 → 6\/6/);
	assert.equal(await answer.textContent(),ok);
	await click("应用到编辑器");
	await page.locator("[name=request]").fill("每回合限一次，受到伤害后摸一张牌。");
	assert.equal(await page.locator("[name=draft]").isDisabled(),true);
	assert.match(await page.locator(".evidence").innerText(),/未验证/);
	await page.locator("[name=request]").fill("受到伤害后，摸一张牌。");
	assert.equal(await page.locator("[name=draft]").isDisabled(),true);
	assert.match(await page.locator(".plan").innerText(),/每回合限一次/);
	await page.evaluate(async list=>{

		const s=await import("/src/pts/workshop/storage.js");
		const {skillKey}=await import("/src/pts/workshop/skills.js");
		const {heroKey}=await import("/src/pts/workshop/heroes.js");
		const skills=[];
		for(const [i,{code}] of list.entries()){
			const name=["筹略","回春","破阵"][i];
			const row=await s.createProject({name,kind:"code",text:"",code});
			const v=await s.versionOf(row.id,1);
			await s.approveCode(row,v);
			skills.push(skillKey(v));
		}
		const hero={enabled:true,sex:"male",group:"shu",hp:4,maxHp:4,hujia:0,skills,img:""};
		const row=await s.createProject({name:"练兵",kind:"hero",text:"",hero});
		localStorage.pts_run=JSON.stringify({hero:heroKey(await s.versionOf(row.id,1)),hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["ganning","zhangfei"]}});
		localStorage.pts_flow="battle";
	},data);
	await page.reload();
	try {
		await page.waitForFunction(()=>window.fail || window.base);
		assert.equal(await page.evaluate(()=>window.fail),undefined);
		assert.deepEqual(await page.evaluate(()=>window.observed),[[4,4],[5,3],[5,2],[6,2]]);
		const control=s=>page.locator("#control").getByText(s,{exact:true}).filter({visible:true}).last().click();
		for(const confirm of [false,true]){
			await control("破阵");
			await page.locator("#me .card.selectable").first().click();
			assert.equal(await page.locator(".player.selectable").count(),2);
			if(confirm) await page.locator(".player.selectable").first().click();
			if(confirm) await control("确定");
			else await page.evaluate(()=>api.ui.click.cancel());
			if(!confirm) assert.ok(await page.evaluate(()=>api.game.me.countCards("h")===6 && api.game.players.slice(1).reduce((s,q)=>s+q.hp,0)===base.hp));
		}
		await page.waitForFunction(()=>api.game.me.countCards("h")===5&&api.game.players.slice(1).reduce((sum,q)=>sum+q.hp,0)===base.hp-1);
		assert.deepEqual(errors,[]);
		console.log("PASS 18 项公开样例、本地和模拟联网修订、三技同将实战、受伤与失去体力、双敌选取与取消");
	} catch(e){
		console.error(await page.evaluate(()=>[window.fail,localStorage.pts_workshop_suspended,window.api?._status.event?.name,document.querySelector("#control")?.innerText,window.api?.game.players?.map(p=>[p.hp,p.hujia,p.countCards("h")])]));
		throw e;
	}
}).catch(e=>{console.error(e);process.exitCode=1});
