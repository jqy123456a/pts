const assert=require("node:assert/strict");
const engine=require("./engine.cjs");
const inject=`
window.api={game,lib,_status};
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("jsTrial").setContent(async function(){
	try {
		_status.auto=true;
		game.delay=game.delayx=async()=>{};
		const [me,enemy]=game.players;
		const play=async(player,steps)=>{
			const turn=player.phase();
			turn.phaseList=steps;
			await turn;
		};
		await play(me,["phaseZhunbei","phaseDraw","phaseJieshu"]);
		const first=[me.countCards("h"),me.hujia];
		await play(enemy,["phaseDraw"]);
		await play(me,["phaseZhunbei"]);
		window.trial=[...first,me.hujia,enemy.countCards("h"),me.awakenedSkills.length];
		_status.auto=false;
		_status.currentPhase=me;
		lib.config.auto_confirm=false;
		await me.phaseUse();
	} catch(e){window.trial={error:e.stack};}
});
`;
engine(inject,async(page,url)=>{
	page.setDefaultTimeout(23000);
	const errors=[];
	page.on("pageerror",e=>{errors.push(e.message);console.error(e.message.slice(0,180));});
	page.on("dialog",async d=>{errors.push(d.message());await d.dismiss()});
	const click=s=>page.getByText(s,{exact:true}).click();
	await page.goto(url);
	await click("创作工坊");
	await click("新建 JS 技能");
	await page.getByPlaceholder("JS 技能名称").fill("演武");
	await page.locator("[name=preset]").selectOption("1");
	await click("本地模板预览");
	await page.locator(".answer").waitFor();
	assert.match(await page.locator(".pts-js aside output").innerText(),/公开样例 6\/6/);
	await click("应用到编辑器");
	await click("隔离测试");
	await page.getByText(/隔离测试通过/).waitFor();
	await click("保存新版本");
	await page.getByText("已保存 v1").waitFor();
	await click("测试并开放绑定");
	await page.getByText(/测试通过 · v1/).waitFor();
	await click("我的作品");
	const count=await page.evaluate(async()=>{
		const s=await import("/src/pts/workshop/storage.js");
		for(const [name,code] of [
			["护心","skill={limited:true,trigger:{player:'phaseZhunbeiBegin'},forced:true,async content(e,t,p){await p.changeHujia(1)}}"],
			["待查","skill={trigger:{player:'phaseJieshuBegin'},forced:true,async content(e,t,p){await p.changeHujia(1);if(p.countCards('h')===4)throw Error('仅实战异常')}}"],
			["整备","skill={enable:'phaseUse',usable:1,async content(e,t,p){await p.changeHujia(2)}}"]
		]){
			const row=await s.createProject({name,kind:"code",text:"",code});
			await s.approveCode(row,await s.versionOf(row.id,1));
		}
		return (await s.listProjects()).filter(p=>p.enabled).length;
	});
	assert.equal(count,4);
	await click("新建武将");
	await page.getByPlaceholder("武将名称").fill("演武将");
	for(const name of ["演武","护心","待查","整备"]){
		await page.getByPlaceholder(/按技能名/).fill(name);
		await page.locator(".matches article").filter({hasText:name+" · 创作工坊"}).getByText("添加").click();
	}
	await page.getByLabel(/加入选将/).check();
	await click("保存新版本");
	await page.getByText("已保存 v1").waitFor();
	await page.keyboard.press("Escape");
	await page.locator(".pts-start-new").click();
	await page.getByLabel("武将包").selectOption("pts_workshop_heroes");
	await page.locator(".pts-deploy").click();
	await page.locator(".pts2-mapnode.reach").first().waitFor();
	await page.evaluate(async()=>{
		const s=await import("/src/pts/workshop/storage.js");
		const row=(await s.listProjects()).find(r=>r.name==="演武");
		const old=await s.versionOf(row.id,1);
		const code=old.code.replace(/\+=\s*2/,"+=3");
		if(code===old.code)throw Error("未实际改变摸牌数");
		const updated=await s.saveVersion(row,{...old,code});
		if(updated.enabled)throw Error("新版错误继承准入");
		const state=JSON.parse(localStorage.pts_run);
		state.pending={type:"battle",enemies:["ganning"]};
		localStorage.pts_run=JSON.stringify(state);
		localStorage.pts_flow="battle";
	});
	await page.reload();
	const trial=await (await page.waitForFunction(()=>window.trial)).jsonValue();
	assert.deepEqual(trial,[4,1,1,2,1]);
	assert.match(await page.evaluate(()=>localStorage.pts_workshop_suspended),/仅实战异常/);
	const control=page.locator("#control");
	await control.getByText("整备",{exact:true}).last().click();
	await control.getByText("确定",{exact:true}).last().click();
	await page.waitForFunction(()=>api.game.me.hujia===3);
	const raw=await page.evaluate(()=>localStorage.pts_run);
	await page.reload();
	await click("创作工坊");
	await click("启动管理");
	await click("复测并恢复");
	await page.getByText(/已恢复，请正常重启/).waitFor();
	assert.equal(await page.evaluate(()=>localStorage.pts_run),raw);
	assert.equal(await page.evaluate(()=>localStorage.pts_workshop_suspended),"[]");
	// 新版必须单独复测、绑定并进入新战斗，和旧局手牌数形成对照。
	await page.evaluate(async()=>{
		const s=await import("/src/pts/workshop/storage.js");
		const {skillKey}=await import("/src/pts/workshop/skills.js");
		const {heroKey}=await import("/src/pts/workshop/heroes.js");
		const row=(await s.listProjects()).find(r=>r.name==="演武");
		const v2=await s.versionOf(row.id,2);
		await s.approveCode(row,v2);
		const hero={enabled:true,sex:"male",group:"shu",hp:4,maxHp:4,hujia:0,skills:[skillKey(v2)],img:""};
		const fresh=await s.createProject({name:"演武新将",kind:"hero",text:"",hero});
		localStorage.pts_run=JSON.stringify({hero:heroKey(await s.versionOf(fresh.id,1)),hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["ganning"]}});
		localStorage.pts_flow="battle";
	});
	await page.reload();
	const second=await (await page.waitForFunction(()=>window.trial)).jsonValue();
	assert.deepEqual(second,[5,0,0,2,0]);
	assert.deepEqual(errors,[]);
	console.log("PASS JS 版本准入、实战摸牌、限定技、主动技、异常停用、无部分效果、旧档恢复");
}).catch(e=>{console.error(e);process.exitCode=1});
