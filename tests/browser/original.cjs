// Reviewed samples only. Each case gets fresh storage, DOM and engine state.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright-core");
const {digest}=require("../../tools/skill_knowledge/battle_cycle.cjs");
const root=path.resolve(__dirname,"../../游戏/resources/app");
const folder=path.resolve(__dirname,"../skill_vm/original");
const read=name=>fs.readFileSync(path.join(folder,name),"utf8").replace(/\r\n/g,"\n");
function sealed(file,hash){
 const data=read(file);
 assert.equal(digest(data),hash,file);
 return JSON.parse(data);
}
const rows=sealed("spec.json","b7050e0b7e8ef5147b236b587d4a497d6646546d5cdf5295f9cff45fdc6c8651");
const drafts=sealed("drafts.json","7ceb49aabfc28c23be7ad6612d63d8f73c31468312f3446ba4fef65cc041920e");
const scenario=read("scene.txt");
const origin="https://pts-lab.invalid";
const split=process.argv[2],mode=process.argv[3];
assert.ok(["public","hidden"].includes(split));
const selected=process.argv.slice(4).map(Number);
const mutations=[
 [0,"player.hp <= 3","player.hp < 3"],
 [1,"Math.min(2, num)","1"],
 [0,"await player.recover()","await player.draw()"],
 [0,"if (heart)","if (!heart)"],
 [0,"number % 2 === 0","number % 2 !== 0"],
 [0,"await event.target.draw(2)","await event.target.draw(1)"],
 [0,"number <= 8","number < 8"],
 [0,"player.isDamaged()","!player.isDamaged()"],
 [0,"=== (player.hp % 2","!== (player.hp % 2"],
 [1,"trigger.num >= 2","trigger.num > 2"],
 [0,"player.draw(2)","player.draw(1)"],
 [4,"if (suits.size === 3) return 3","if (suits.size === 2) return 2"]
];
const mutants=drafts.map((s,i)=>{
 const [,from,to]=mutations[i];assert.ok(s.includes(from));return s.replace(from,to);
});
const repaired=sealed("repaired.json","0a3411f782e07cf642ca1a2c8146c9e36a748b16e45ccce78da818659c486a6d");
const answers={draft:drafts,repaired,mutant:mutants,empty:drafts.map(()=>"skill = {};")};
assert.ok(Object.hasOwn(answers,mode));
const tasks=[];
for(const [i,row] of rows.entries()){
 if(!answers[mode][i])continue;
 if(selected.length&&!selected.includes(i))continue;
 for(const [j,item] of row.cases.entries())if(item.split===split&&(!["empty","mutant"].includes(mode)||j===mutations[i][0]))tasks.push({i,j,item});
}
assert.ok(tasks.length);
async function execute(browser,i,setup){
 const {id,text}=rows[i],source=answers[mode][i];
 const fixture=`
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("probe").setContent(async function(){
 const results=[];const log=v=>results.push(v);
 try{
 game.delay=game.delayx=async()=>{};
 _status.auto=true;
 const i=${i},id=${JSON.stringify(id)},setup=${JSON.stringify(setup)};
 lib.skill[id]=${source.replace(/^skill\s*=\s*/,"")};
 lib.translate[id]="试验";lib.translate[id+"_info"]=${JSON.stringify(text)};game.finishSkill(id);
 ${scenario}
 }catch(e){console.error(e.stack);results.push({problem:String(e.stack).slice(0,500)})}
 window.trial=results;
});
`;
const policy="default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; worker-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";

	let ctx;
	
	try{
		ctx=await browser.newContext({serviceWorkers:"block",acceptDownloads:false,permissions:[]});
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
		page.on("dialog",async d=>{console.log(d.message().slice(0,380));errors.push(d.message().slice(0,160));await d.dismiss()});

		await page.addInitScript(i=>{
			localStorage.gplv3_noname_alerted="true";
			localStorage["noname_0.9_directstart"]="true";
			localStorage.pts_flow="battle";
			localStorage.pts_run=JSON.stringify({hero:"ganning",hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:i===2?["zhangfei","zhaoyun"]:["zhangfei"]}});
		},-1);
		await page.goto(origin);
		const result=await (await page.waitForFunction(()=>window.trial,null,{timeout:24000})).jsonValue();
		assert.deepEqual(errors,[]);assert.equal(result.length,1);assert.ok(result[0] && typeof result[0]==="object");return result[0]
}finally{await ctx?.close()}
}

async function main(){
 const browser=await chromium.launch({channel:"chrome",chromiumSandbox:true});
 let failed=0;
 async function next(){
  while(tasks.length){
   const {i,j,item}=tasks.shift();
   try{
    const result=await execute(browser,i,item.setup);
    const passed=Array.isArray(result.problems)&&!result.problems.length&&require("node:util").isDeepStrictEqual(result.actual,item.expected);
    console.log(JSON.stringify({i,j,passed,...result}));
    if(["empty","mutant"].includes(mode)?(passed||!result.actual):!passed)failed++;
   }catch(e){failed++;console.log(JSON.stringify({i,j,passed:false,error:e.message.slice(0,320)}))}
  }
 }
 try{await Promise.all([next(),next(),next()])}finally{await browser.close()}
 if(failed)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=2});
