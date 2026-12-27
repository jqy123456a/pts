const assert=require("node:assert/strict");
const engine=require("./engine.cjs");
engine("",async(page,url)=>{
	const errors=[];
	page.on("pageerror",e=>errors.push(e.message));
	await page.route("https://api.deepseek.com/**",r=>{errors.push("意外请求");return r.abort()});
	await page.goto(url);
	await page.waitForFunction(()=>sessionStorage.canUseTs==="true" && document.querySelector(".pts2-title"));
	const click=t=>page.getByText(t,{exact:true}).click();
	await click("创作工坊");
	await click("新建 JS 技能");
	const result=await page.evaluate(async()=>{
		const {parser}=await import("@lezer/javascript");
		const {diagnose}=await import("/src/pts/workshop/diagnostics.js");
		const analyze=(src,excludeDelay=false)=>{
			const {issues,fixed}=diagnose(src,parser,{excludeDelay});
			return [issues.map(i=>i.code),fixed!==src,diagnose(fixed,parser).issues.map(i=>i.code)];
		};
		const original="skill={async cost(event,trigger,player){event.result=await player.chooseButton([]).forResult();},async content(event){for(const card of event.links) player.gain(card)}}";
		const result=diagnose(original,parser);
		if(!result.fixed.includes("event.result.cost_data")||!result.fixed.includes("of event.cost_data")||diagnose(result.fixed,parser).issues.length)throw Error("选牌传递修复失败");
		const forced="skill={forced:true,async cost(event,trigger,player){event.result=await player.chooseTarget(true,'选一人').forResult();},async content(event,trigger,player){await event.targets[0].draw()}}";
		const moved=diagnose(forced,parser);
		if(moved.issues[0]?.code!=="SKIP_COST"||!moved.fixed.includes("forced:true")||!moved.fixed.includes("workshopTargetResult")||diagnose(moved.fixed,parser).issues.length)throw Error("强制触发修复失败");
		const optional=forced.replace("chooseTarget(true","chooseTarget(false");
		if(diagnose(optional,parser).fixed!==optional)throw Error("不能擅改可选发动");
		const uncertain="skill={content(){const rest=top.filterInD()}}";
		const warning=diagnose(uncertain,parser,{description:"获得其余牌"});
		if(warning.issues[0]?.code!=="REMAINDER"||warning.fixed!==uncertain)throw Error("剩余牌诊断失败");
		const pair="skill={f(){return game.getAllGlobalHistory('everything',e=>e.name==='useCard'||e.name==='respond',evt)}}";
		return [
			analyze("skill={available(mode){return true}}"),
			analyze("skill={available(e,p){return p.hp},f(){return lib.skill.example.available(e,p)}}"),
			analyze("skill={note:'lib.filter.cardEnabled2(c,p)',content(){/* window */}}"),
			analyze(pair),analyze(pair,true),
			analyze("skill={content(){window.unwanted=1}}"),
			analyze("skill={content(){return lib.filter.cardEnabled2(c,p)}}")
		];
	});
	assert.deepEqual(result,[[[],false,[]],[["RESERVED"],true,[]],[[],false,[]],[["PAIR"],false,["PAIR"]],[["PAIR"],true,[]],[["HOST"],false,["HOST"]],[["MOD"],false,["MOD"]]]);
	const cm=page.locator(".cm-content");
	await cm.click();await page.keyboard.press("Control+a");
	const src="skill={filter(c,p){return lib.filter.cardEnabled2(c,p) !== false}}";
	await page.keyboard.insertText(src);
	await page.locator(".pts-js output").first().filter({hasText:"MOD"}).waitFor();
	await click("本地修复预览");
	assert.equal(await cm.innerText(),src);
	assert.match(await page.locator(".answer").textContent(),/game.checkMod/);
	await click("应用到编辑器");
	assert.match(await cm.innerText(),/game.checkMod/);
	await click("技能检查");
	await page.getByText(/未发现已知静态问题/).first().waitFor();
	assert.deepEqual(errors,[]);
	console.log("PASS 离线自动检查、命名冲突、钩子、语义确认、复检与手动应用");
}).catch(e=>{console.error(e);process.exitCode=1});
