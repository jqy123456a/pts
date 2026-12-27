const assert=require("node:assert/strict");
const engine=require("./engine.cjs");
engine("window.labCount=()=>Object.keys(lib.skill).length",async(page,url)=>{
	const errors=[],requests=[];
	page.on("request",r=>{if(r.url().includes("/workshop/knowledge/")) requests.push(r.url())});
	page.on("pageerror",e=>errors.push(e.message));
	page.setDefaultTimeout(20000);
	await page.goto(url);
	await page.waitForFunction(()=>sessionStorage.canUseTs==="true" && document.querySelector(".pts2-title"));
	const click=text=>page.getByText(text,{exact:true}).click();
	const state=()=>page.evaluate(()=>[labCount(),localStorage.pts_run,localStorage.pts_run_backup,localStorage.pts_flow]);
	const before=await state();
	await click("创作工坊");
	await click("技能参考");
	assert.equal(requests.length,0);
	await click("原版知识库");
	const input=page.getByPlaceholder("输入技能名或技能 ID");
	const opened=page.locator(".pts-workshop details[open]");
	await page.getByText("返回当前引擎",{exact:true}).waitFor();
	await input.fill("周瑜 phaseDrawBegin2 yingzi");

	await click("英姿 · yingzi");
	await opened.locator("pre").filter({hasText:"trigger.num++"}).waitFor();
	assert.match(await opened.innerText(),/定义一致/);
	assert.equal(requests.filter(url=>url.includes("pack_")).length,1);
	assert.ok(await page.evaluate(async()=>{
		const {originalLibrary,originalSource}=await import("/src/pts/workshop/knowledge.js");
		const {rows}=await originalLibrary();
		const row=rows.find(r=>r.id==="yingzi");
		try{await originalSource({...row,end:row.end-1});return false}
		catch(e){return e.message.includes("源码与索引不一致")}
	}));
	await click("返回当前引擎");
	await click("原版知识库");
	await page.getByText("返回当前引擎",{exact:true}).waitFor();
	await input.fill("clanjiexuan");
	await page.locator(".pts-workshop summary").filter({hasText:" · clanjiexuan"}).first().click();
	await opened.getByText("动态说明源码",{exact:true}).waitFor();
	await input.fill("nspianwu");
	await page.locator(".pts-workshop summary").filter({hasText:" · nspianwu"}).first().click();
	const pre=opened.locator("pre").first();
	await page.waitForFunction(()=>document.querySelector(".pts-workshop details[open] pre")?.textContent.length>40000);
	const code=await pre.textContent();
	await opened.getByText("复制为 JS 草稿").click();
	await page.locator(".cm-content").waitFor();
	await click("保存新版本");
	await page.getByText("已保存 v1").waitFor();
	const saved=await page.evaluate(async()=>{
		const s=await import("/src/pts/workshop/storage.js");
		const [p]=await s.listProjects();
		return [(await s.versionOf(p.id,1)).code,p.enabled];
	});
	assert.deepEqual(saved,[code,false]);
	assert.deepEqual(await state(),before);
	assert.deepEqual(errors,[]);
	console.log("PASS 原版库切换、检索、动态说明、长源码完整复制、仅存草稿、存档隔离");
}).catch(e=>{console.error(e);process.exitCode=1});
