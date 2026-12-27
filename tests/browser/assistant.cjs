const assert=require("node:assert/strict");
const engine=require("./engine.cjs");
const examples=require("./skill_examples.cjs");
engine("",async(page,url)=>{
	page.setDefaultTimeout(20000);
	const errors=[],calls=[];
	page.on("pageerror",e=>errors.push(e.message));
	await page.route("https://api.deepseek.com/**",async route=>{
		const req=route.request();
		const headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization, content-type","access-control-allow-methods":"POST"};
		if(req.method()==="OPTIONS") return route.fulfill({status:204,headers});
		const data=req.postDataJSON();
		assert.match(data.messages[0].content,/原生/);
		const content=examples[calls.length]?.[1] || "skill = { content(){window.ptsNeverRun=true} };";
		calls.push(JSON.parse(data.messages[1].content));
		return route.fulfill({headers,json:{choices:[{finish_reason:"stop",message:{content}}]}});
	});
	await page.goto(url);
	await page.waitForFunction(()=>sessionStorage.canUseTs==="true" && document.querySelector(".pts2-title"));
	const click=s=>page.getByText(s,{exact:true}).click();
	const state=()=>page.evaluate(()=>[localStorage.pts_run,localStorage.pts_flow,localStorage.pts_run_backup]);
	const before=await state();
	await click("创作工坊");
	await click("新建 JS 技能");
	await page.locator("[name=token]").fill("local-test-only");
	const cm=page.locator(".cm-content"),q=page.locator("[name=request]");
	const preview=page.locator(".answer");
	for(const [i,[prompt,code]] of examples.entries()){
		if(i===2) await page.setViewportSize({width:640,height:480});
		await q.fill(prompt);
		if(!i){
			await page.locator(".related").filter({hasText:"yingzi"}).waitFor();
			assert.equal(calls.length,0);
		}
		await click("生成修改建议");
		await preview.waitFor();
		assert.equal(await preview.textContent(),code);
		assert.deepEqual(calls[i].已应用的历史需求,examples.slice(0,i).map(pair=>pair[0]));
		if(!i){
			assert.ok(calls[i].机制提示.some(n=>n.topic==="注册字段"));
			const ref=calls[i].游戏技能参考.find(r=>r.id==="yingzi");
			assert.match(ref.code,/trigger.num\+\+/);
			assert.ok(ref.code.endsWith("};"));
			assert.equal(ref.file,"character/standard.js");
		}else assert.equal(calls[i].当前源码,examples[i-1][1]);
		if(i===1){
			const delta=await page.locator(".delta").textContent();
			assert.match(delta,/- .*num \+= 1/);
			assert.match(delta,/\+ .*num \+= 2/);
			assert.match(await cm.innerText(),/num \+= 1/);
		}
		await click("应用到编辑器");
	}
	await click("清空对话");
	await page.locator("[name=examples]").uncheck();
	await q.fill("不要附带参考");
	await click("生成修改建议");
	await preview.waitFor();
	assert.deepEqual(calls.at(-1).已应用的历史需求,[]);
	assert.deepEqual(calls.at(-1).游戏技能参考,[]);
	assert.deepEqual(calls.at(-1).机制提示,[]);
	await cm.click();
	await page.keyboard.insertText(" ");
	await click("应用到编辑器");
	await page.getByText(/源码已变更/).waitFor();
	await click("放弃候选");
	assert.deepEqual(await state(),before);
	assert.equal(await page.evaluate(()=>window.ptsNeverRun),undefined);
	assert.deepEqual(errors,[]);
	console.log("PASS 本地检索、完整定义、四轮模拟修改、差异、清空、不附带参考、拒绝覆盖、存档隔离");
}).catch(e=>{console.error(e);process.exitCode=1});
