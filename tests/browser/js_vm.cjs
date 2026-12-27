const assert=require("node:assert/strict");
const engine=require("./engine.cjs");
engine("",async(page,url)=>{
	page.setDefaultTimeout(20000);
	const errors=[];
	page.on("pageerror",error=>errors.push(error.message));
	await page.addInitScript(()=>{localStorage.noname_inited="nodejs";localStorage.removeItem("gplv3_noname_alerted")});
	await page.setViewportSize({width:640,height:480});
	await page.goto(url+"/app.html");
	const click=label=>page.getByText(label,{exact:true}).click();
	await click("创作工坊");
	const report=await page.evaluate(async()=>{
		const {probe}=await import("/src/pts/workshop/sandbox.js");
		const result=[];
		for(const code of [
			"skill = {",
			"while (true) {}",
			"throw Error('测试异常')",
			"skill={trigger:{global:'gameStart'},content(e,t,p){p.draw()}}",
			"skill={enable:'phaseUse',content(e,t,p){p.draw(6)}}",
			"skill={enable:'phaseUse',async content(e,t,p){await new Promise(()=>{})}}",
			"skill={enable:'phaseUse',content(e,t,p){p.draw();p.draw();p.draw();p.draw();p.draw()}}",
			"skill={trigger:{player:'phaseDrawBegin2'},content(e,t){t.num++}}",
			"skill={enable:'phaseUse',content(e,t,p){if([typeof require,typeof process,typeof window,typeof document,typeof fetch,typeof localStorage,typeof indexedDB,typeof game,typeof postMessage].some(x=>x!=='undefined')) throw Error('环境异常');p.draw(1)}}",
		]){
			try {await probe(code);result.push("ok");}
			catch(error){result.push(error.message);}
		}
		return result;
	});
	assert.ok(report.slice(0,-1).every(r=>r!=="ok"),report.join(","));
	assert.match(report[1],/interrupted|超时/);
	assert.match(report[2],/测试异常/);
	assert.equal(report.at(-1),"ok");
	const code="skill={trigger:{player:'phaseZhunbeiBegin'},forced:true,async content(e,t,p){await p.draw(1)}};";
	await page.route("https://api.deepseek.com/**",route=>route.fulfill({
		headers:{"access-control-allow-origin":"*","access-control-allow-headers":"authorization, content-type","access-control-allow-methods":"POST"},
		json:{choices:[{finish_reason:"stop",message:{content:code}}]}
	}));
	await click("新建 JS 技能");
	await page.getByPlaceholder("JS 技能名称").fill("励志");
	await page.locator("[name=request]").fill("准备阶段摸一张牌");
	await page.locator("[name=token]").fill("mock-credential");
	await click("生成修改建议");
	await click("应用到编辑器");
	await click("保存新版本");
	await page.getByText("已保存 v1").waitFor();
	assert.equal(await page.evaluate(async()=> (await (await import("/src/pts/workshop/storage.js")).listProjects())[0].enabled),false);
	await click("测试并开放绑定");
	await page.getByText(/测试通过 · v1/).waitFor();
	const state=await page.evaluate(async()=>{
		const s=await import("/src/pts/workshop/storage.js");
		const {verified}=await import("/src/pts/workshop/runtime.js");
		const {skillKey}=await import("/src/pts/workshop/skills.js");
		const [project]=await s.listProjects(), original=await s.versionOf(project.id,1);
		const id=skillKey(original);
		const approved=await verified(original,id);
		let tamper=false;
		try {await verified({...original,code:original.code+" "},id);} catch {tamper=true;}
		const bad=await s.saveVersion(project,{...original,code:"throw Error('测试失败')"});
		try {await s.approveCode(bad,await s.versionOf(project.id,2));} catch {}
		const current=await s.projectOf(project.id);
		const restored=await s.restoreVersion(current,1);
		return [approved.when,tamper,current.enabled,restored.enabled,!!current.approvals[1],!!current.approvals[2]];
	});
	assert.deepEqual(state,["phaseZhunbeiBegin",true,false,false,true,false]);
	assert.deepEqual(errors,[]);
	console.log("PASS app.html 隔离、超时、动作边界、模拟 AI 生成、版本校验及恢复后重新准入");
}).catch(e=>{console.error(e);process.exitCode=1});
