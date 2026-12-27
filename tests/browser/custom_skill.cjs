const assert = require("node:assert/strict");
const engine = require("./engine.cjs");
const inject = `
window.api={game,lib,_status};
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("workshopSkill").setContent(async function(){
	try {
		_status.auto=true;
		game.delay=game.delayx=async()=>{};
		const [p,enemy]=game.players;
		const ids=_status.ptsState.heroSkills;
		const turn=p.phase();
		turn.phaseList=["phaseZhunbei","phaseDraw"];
		await turn;
		const before=p.hujia;
		const other=enemy.phase();other.phaseList=["phaseDraw"];await other;
		_status.auto=false;
		_status.currentPhase=p;
		lib.config.auto_confirm=false;
		window.ready=[p.countCards("h"),before,p.getCardUsable("sha",true),enemy.countCards("h"),ids.some(id=>enemy.hasSkill(id))];
		await p.phaseUse();
	} catch(e){window.result={error:e.stack};}
});
`;
engine(inject,async(page,url)=>{
	page.setDefaultTimeout(24000);
	const errors=[];
	page.on("pageerror",e=>{errors.push(e.message);console.error(e.message.slice(0,160))});
	page.on("dialog",async d=>{console.error(d.message().slice(0,160));await d.dismiss()});
	const click=label=>page.getByText(label,{exact:true}).click();
	const field=key=>page.locator(".pts-skill-design [name="+key+"]");
	const test=async expected=>{
		await click("测试技能");
		await page.locator(".pts-skill-design .result").filter({hasText:expected}).waitFor();
	};
	const save=async version=>{
		await click("保存新版本");
		await page.getByText("已保存 v"+version).waitFor();
	};
	await page.setViewportSize({width:640,height:480});
	await page.goto(url);
	await click("创作工坊");
	await click("新建技能");
	await page.getByPlaceholder("技能名称").fill("坚守");
	await field("condition").selectOption("wounded");
	await field("effect").selectOption("armor");
	await field("enabled").check();
	await test("护甲 0 → 1");
	await field("hp").fill("4");
	await test("条件未满足");
	await save(1);
	await click("技能参考");
	await page.getByPlaceholder("输入技能名或技能 ID").fill("yingzi");
	await click("英姿 · yingzi");
	await click("复制并修改");
	assert.equal(await field("when").inputValue(),"phaseDrawBegin2");
	await field("optional").uncheck();
	await field("amount").fill("2");
	await field("enabled").check();
	await test("摸牌数 2 → 4");
	if(process.env.PTS_SKILL_SHOT) await page.screenshot({path:process.env.PTS_SKILL_SHOT});
	await field("fixed").check();
	await test("条件未满足");
	await save(1);
	assert.equal(await page.evaluate(()=>api.lib.translate.yingzi),"英姿");
	assert.equal(await page.evaluate(()=>api.lib.skill.yingzi.frequent),true);
	await click("我的作品");
	const ids=await page.evaluate(async()=>{
		const s=await import("/src/pts/workshop/storage.js");
		const {template}=await import("/src/pts/workshop/rules.js");
		const {skillKey}=await import("/src/pts/workshop/skills.js");
		const ids=[];
		for(const [name,when,effect] of [["筑垒","active","armor"],["锐进","mod","shaLimit"]]){
			const row=await s.createProject({kind:"skill",name,text:"",skill:{...template(),when,effect,enabled:true}});
			ids.push(skillKey({id:row.id,version:1}));
		}
		return ids;
	});
	assert.equal(await page.evaluate(()=>localStorage.pts_run),undefined);
	await click("新建武将");
	await page.getByPlaceholder("武将名称").fill("试将丙");
	await page.locator(".pts-custom-hero [name=hp]").fill("3");
	for(const name of ["英姿改","坚守","筑垒","锐进"]){
		await page.getByPlaceholder(/按技能名/).fill(name);
		await page.locator(".matches article").filter({hasText:name+" · 创作工坊"}).getByText("添加").click();
	}
	await page.getByLabel(/加入选将/).check();
	await save(1);
	await page.keyboard.press("Escape");
	await page.setViewportSize({width:1280,height:720});
	await page.locator(".pts-start-new").click();
	await page.getByLabel("武将包").selectOption("pts_workshop_heroes");
	await page.getByRole("button",{name:"试将丙",exact:true}).click();
	await page.locator(".hero-skills").getByText(/多摸2张牌/).waitFor();
	await page.locator(".pts-hero-back").click();
	assert.equal(await page.evaluate(()=>Object.keys(api.lib.skill).some(id=>id.startsWith("ptsdiy_"))),false);
	await page.locator(".pts-start-new").click();
	await page.getByLabel("武将包").selectOption("pts_workshop_heroes");
	await page.locator(".pts-deploy").click();
	await page.locator(".pts2-mapnode.reach").first().waitFor();
	const bound=await page.evaluate(async()=>{
		const s=await import("/src/pts/workshop/storage.js");
		const row=(await s.listProjects()).find(p=>p.name==="英姿改");
		const [v]=await s.historyOf(row.id);
		const updated=await s.saveVersion(row,{...v,skill:{...v.skill,amount:5}});
		await s.archiveProject(updated,true);
		const state=JSON.parse(localStorage.pts_run);
		state.pending={type:"battle",enemies:["ganning"]};
		localStorage.pts_run=JSON.stringify(state);
		localStorage.pts_flow="battle";
		return state.heroSkills;
	});
	assert.deepEqual(bound.slice(2),ids);
	await page.reload();
	const result=await (await page.waitForFunction(()=>window.ready)).jsonValue();
	assert.deepEqual(result,[4,1,2,2,false]);
	const control=page.locator("#control");
	await control.getByText("筑垒",{exact:true}).last().click();
	await control.getByText("确定",{exact:true}).last().click();
	await page.waitForFunction(()=>api.game.me.hujia===2);
	await page.waitForTimeout(450);
	assert.equal(await control.locator(".control:not(.removing)").getByText("筑垒",{exact:true}).count(),0);
	assert.equal(await page.evaluate(()=>api.game.me.hujia),2);
	const raw=await page.evaluate(async()=>{
		const {databaseName}=await import("/src/pts/workshop/storage.js");
		const db=await new Promise(resolve=>{const r=indexedDB.open(databaseName);r.onsuccess=()=>resolve(r.result)});
		const state=JSON.parse(localStorage.pts_run);
		const id=state.heroSkills[0].split("_")[1];
		await new Promise((resolve,reject)=>{
			const tx=db.transaction("versions","readwrite");
			const table=tx.objectStore("versions");
			const request=table.get([id,1]);
			request.onsuccess=()=>{
				const row=request.result;
				row.skill.content="不受支持的代码字段";
				table.put(row);
			};
			tx.oncomplete=resolve;
			tx.onabort=reject;
		});
		db.close();
		localStorage.pts_flow="battle";
		return localStorage.pts_run;
	});
	await page.reload();
	await page.getByText(/技能字段不完整/).waitFor();
	assert.equal(await page.evaluate(()=>localStorage.pts_run),raw);
	assert.equal(await page.evaluate(()=>localStorage.pts_flow),"battle");
	assert.deepEqual(errors,[]);
	console.log("PASS 技能创建、英姿复制、预演、绑定、卸载、归档旧版、实战触发、主动技能和常驻修正");
}).catch(e=>{console.error(e);process.exitCode=1});
