// Only fixed, reviewed samples in a fresh browser. No user input.
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright-core");
const root=path.resolve("游戏/resources/app");
const origin="https://pts-lab.invalid";
const {cycle,digest}=require("../../tools/skill_knowledge/battle_cycle.cjs");
const {execFile}=require("node:child_process");
const {promisify}=require("node:util");
const {isDeepStrictEqual}=require("node:util");
const third=process.argv[2]==="matrix-worker";
const data=fs.readFileSync(path.join(__dirname,third?"../skill_vm/third_samples.json":"../skill_vm/battle_samples.json"),"utf8").replace(/\r\n/g,"\n");
assert.equal(digest(data),third?"a37c4fe5c3272b68b6edf8c322b4acccb34e921dec1641ac593f0feb1620ff5c":"44105eae7135f197965e98119e08beddda095ac17502fb3041b12562878db7d8","只允许运行已审核封存样本");
const {rows,scenario}=JSON.parse(data);
// Only re-run reviewed outputs of deterministic edits. Hash before loading Chrome.
const approvedFixes=new Set(["c2111dcfcd9aa3964381f8b79960c6ee71ce423ec7cd37e9a4796ca6d18a0672"]);
const {diagnose}=require(path.join(root,"src/pts/workshop/diagnostics.js"));
const {parser}=require("@lezer/javascript");
const check=(row,text)=>diagnose(text,parser,{description:row.text});
async function worker(i,mode){
const row=rows[i];
const variant=third?Number(process.argv[5]):0;
assert.ok(Number.isInteger(i)&&[0,1,2].includes(variant));
assert.ok(row && ["original","blank","source","revision","local"].includes(mode));
const orig=mode==="original",source=mode==="blank"?"skill = {}":mode==="local"?check(row,row.source).fixed:row[mode];
if(mode==="local")assert.ok(approvedFixes.has(digest(source)));
const id=orig?row.id:"trial"+i;
const defs=orig?"":"lib.skill."+id+"="+source.trim().replace(/^skill\s*=\s*/,"")+";lib.translate."+id+"='试验';lib.translate."+id+"_info="+JSON.stringify(row.text)+";game.finishSkill('"+id+"');";
const fixture=`
game.gameDraw=()=>{};
game.phaseLoop=()=>game.createEvent("probe").setContent(async function(){
 const VARIANT=${variant};const results=[];
 try{
 game.delay=game.delayx=async()=>{};
 _status.auto=true;
 const [p,q]=game.players;
 const id="${id}",i=${i};
 const card=(name)=>game.createCard(name,"heart",7);
 const held=()=>p.countCards("h");
 const log=value=>results.push(value);
 ${defs}
 ${scenario}
 }catch(e){results.push(String(e.stack))}
 window.trial=results
});
`;
const policy="default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; worker-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";

	const browser=await chromium.launch({channel:"chrome",chromiumSandbox:true});
	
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
		page.on("dialog",async d=>{console.log(d.message().slice(0,380));errors.push(d.message().slice(0,160));await d.dismiss()});

		await page.addInitScript(i=>{
			localStorage.gplv3_noname_alerted="true";
			localStorage["noname_0.9_directstart"]="true";
			localStorage.pts_flow="battle";
			localStorage.pts_run=JSON.stringify({hero:"ganning",hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:i===2?["zhangfei","zhaoyun"]:["zhangfei"]}});
		},third?-1:i);
		await page.goto(origin);
		const result=await (await page.waitForFunction(()=>window.trial,null,{timeout:third?32000:14000})).jsonValue();
		assert.deepEqual(errors,[]);assert.equal(result.length,1);assert.ok(result[0] && typeof result[0]==="object");process.stdout.write(JSON.stringify(result[0]))
}finally{await browser.close()}
}

async function main(){
 if(third||process.argv[2]==="worker")return worker(Number(process.argv[3]),process.argv[4]);
 const local=process.argv.includes("--local");
 const results=[];
 for(const [i,row] of rows.entries()){
  const result=await cycle({
   source:row.source,scenario:row.scenario,
   check:s=>{
    const result=check(row,s);
    // Replay original submissions without post-test edits. Never suppress safety checks.
    return local?result:{...result,fixed:s};
   },
   async run(kind,text){
    const mode=kind!=="candidate"?kind:text===row.source?"source":text===row.revision?"revision":approvedFixes.has(digest(text))?"local":null;
    if(!mode)throw Object.assign(Error("unapproved"),{code:"UNAPPROVED"});
    const {stdout}=await promisify(execFile)(process.execPath,[__filename,"worker",String(i),mode],{timeout:35000,windowsHide:true})
      .catch(e=>{throw Object.assign(Error("isolated worker failed "+i+" "+mode),{code:e.killed?"TIMEOUT":"ENGINE",cause:e})});
    return JSON.parse(stdout);
   },
   // Offline replay only. A revised source is valid solely for its original feedback.
   repair:feedback=>{
    if(local || !row.feedback)return null;
    // Advisory lint codes evolve. Match the original hash, scenario and observations.
    return isDeepStrictEqual({...feedback,codes:[]},{...row.feedback,codes:[]})?row.revision:null;
   }
  });
  results.push(result);
  console.log(i,row.name,JSON.stringify(result));
 }
 const first=results.filter(r=>r.attempts[0].passed).length;
 const final=results.filter(r=>r.passed).length;
 console.log({first,final,total:rows.length});
 assert.equal(first,8);
 assert.equal(final,local?9:10);
 for(const [i,result] of results.entries()){
  assert.equal(result.attempts[0].passed,!rows[i].feedback);
  assert.equal(result.passed,!local||i!==6);
  assert.ok(result.attempts.every(a=>!a.error));
 }

}
main().catch(e=>{console.error(e);process.exitCode=1});
