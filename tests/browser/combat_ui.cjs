// Chrome 隔离对局。固定发牌和敌将，使用原引擎出牌、响应、选目标。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const out = process.env.PTS_SHOTS;
if(out) fs.mkdirSync(out,{recursive:true});
require("./engine.cjs")(`
window.T={game,lib,ui,get,_status};
game.gameDraw = () => {};
game.phaseLoop = () => game.createEvent("battleUI").setContent(async function(){
 const [me,p]=game.players;
 lib.config.auto_confirm=false;
 lib.config.skip_shan=false;
 _status.currentPhase=me;
 const cards=["sha","shan","tao","shunshou","jiu","wuzhong","guohe","wuxie","nanman","juedou"];
 const give=(p,n)=>p.directgain(Array.from({length:n},(_,i)=>game.createCard(cards[i%10],["spade","heart","club","diamond"][i%4],i%13+1)));
 game.players.slice(1).forEach(p=>give(p,4));
 give(me,window.count);
 if(game.players.length===4 && window.count===12){
  await p.equip(game.createCard("zhuge","club",1));
  await p.addJudge(game.createCard("lebu","club",6));
  p.markSkill("qixi");
 }
 if(window.reply){_status.currentPhase=p;await p.useCard(game.createCard("sha","spade",7),me);window.defended=me.hp===3 && me.countCards('h')===window.count-1;}
 else await me.phaseUse();
});
`,async(page,url)=>{
 page.setDefaultTimeout(20000);
 const errors=[];
 page.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});
 const shot=async name=>{await page.waitForTimeout(500);if(out)await page.screenshot({path:out+"/"+name+".png"})};
 async function start(n,count,skills=false,reply=false){
 const state={hero:"guanyu",hp:3,hpMax:4,difficulty:3,skills:skills?["zhiheng","kurou","rende","qixi","jieyin","lijian","fanjian","tuxi","qingnang","guose","longdan"]:[],conversions:skills?[{from:"shan",to:"sha"},{from:"sha",to:"wuzhong"},{from:"jiu",to:"tao"}]:[],pending:{type:["","battle","elite","boss"][n],l:[0,1,6,14][n],enemies:["ganning","zhaoyun","machao"].slice(0,n)}};
 await page.goto(url+"/checkFile");
 await page.evaluate(args=>{sessionStorage.params=JSON.stringify(args)}, {state,count,reply});
 await page.goto(url,{waitUntil:"commit"});
 await page.waitForFunction(()=>document.querySelector("#me .card.selectable"));
 await page.waitForTimeout(550);
 }
 await page.addInitScript(()=>{const args=JSON.parse(sessionStorage.params||"{}");if(args.state){Object.assign(window,args);localStorage.pts_flow="battle";localStorage.pts_run=JSON.stringify(args.state)}});
 const tool=name=>page.locator("#system").getByText(name,{exact:true});
 const size=async(width,height,zoom)=>{
  await page.setViewportSize({width,height});
  await page.evaluate(z=>{
   const diff=z-parseInt(T.lib.config.ui_zoom||100);
   if(diff)T.game.ptsZoomBy(diff);
  },zoom);
  assert.equal(await page.locator(".pts-zoom-reset").innerText(),zoom+"%");
  await page.waitForTimeout(750);
 };
 const check=async()=>{
  const fail=await page.evaluate(()=>{
   const errors=[];
   const rect=node=>node.getBoundingClientRect();
   const controls=rect(T.ui.control);
   const enemies=T.game.players.slice(1).map(rect);
   const hero=rect(T.game.me);
   const hand=rect(document.querySelector("#me .card"));
   for(const node of document.querySelectorAll("#system>div>div,.pts-battle-meta,#arena>.player,#arena>.player>.count,#control>.control:not(.removing),.pts-hand-nav,.dialog.nobutton")){
    const r=rect(node);
    if(!r.width||!r.height)continue;
    if(r.left<-.6 || r.right>innerWidth+.6 || r.bottom>innerHeight+1 || r.top<0)errors.push([node.innerText.slice(0,18),r.toJSON()]);
   }
   if(controls.bottom>hand.top+1 || controls.left<hero.right)errors.push(["control",controls.toJSON(),hero.toJSON(),hand.toJSON()]);
   for(const p of enemies){
    if(p.top<rect(document.querySelector(".pts-battle-meta")).bottom || p.bottom>controls.top || enemies.some(o=>o!==p&&o.right>p.left&&o.left<p.right)) errors.push(["enemy",p.toJSON()]);
   }
   return errors;
  });
  if (fail.length) {
   await shot("failure");
   console.log(await page.evaluate(()=>[T._status.event.name,T._status.auto,T.ui.control.innerText,T.game.me.getCards("h").length,T.game.me.getCards("h")[0]?.outerHTML.slice(0,230)]));
  }
  assert.deepEqual(fail,[],JSON.stringify([page.viewportSize(),fail]));
 };
 await start(1,4);
 await shot("single");
 await check();
 for(const name of ["成长","日志","技能"]){
  await tool(name).click();
  await page.locator(".pts2-screen").waitFor();
  assert.ok(await page.evaluate(()=>T._status.paused2));
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>!T._status.paused2);
 }
 await start(3,12);
 await check();
 await shot("boss");
 assert.ok(await page.locator(".player .judges .card").count());
 await page.locator("#me .card[data-card-name=sha]").first().click({position:{x:12,y:40}});
 await page.locator(".player.selectable").first().click();
 await page.locator(".player.selected").first().waitFor();
 await page.mouse.move(1,1);
 await shot("target");
 for (const name of ["成长","技能","日志","设置","重开整局"]){
  await tool(name).click();
  await page.locator(".pts2-screen").waitFor();
  await page.keyboard.press("Escape");
  assert.deepEqual(await page.evaluate(()=>[T.ui.selected.cards.length,T.ui.selected.targets.length]),[1,1],name);
 }
 await tool("暂停").click();
 await page.waitForFunction(()=>T._status.paused2&&!T._status.pausing);
 await page.mouse.click(600,400);
 await page.waitForFunction(()=>!T._status.paused2);
 assert.deepEqual(await page.evaluate(()=>[T.ui.selected.cards.length,T.ui.selected.targets.length]),[1,1]);
 await tool("托管").click();
 await page.waitForFunction(()=>T._status.auto);
 await tool("托管").click();
 await page.waitForFunction(()=>!T._status.auto);
 await start(2,8,true,true);
 await check();
 await shot("response");
 assert.equal(await page.locator("#me .pts-convert,[data-kind=转化]").count(),0);
 assert.match(await page.locator(".pts-buttons>div").first().getAttribute("title"),/习得.*\n.*杀/);
 await page.locator("#me .card[data-card-name=shan]").first().click({position:{x:10,y:45}});
 await page.locator("#control").getByText("确定",{exact:true}).last().click();
 await page.waitForFunction(()=>window.defended);
 await start(3,16,true);
 await shot("skills");
 await tool("技能").click();
 await page.locator(".pts-book-list").waitFor();
 assert.equal(await page.locator(".pts-pair-art img").count(),6);
 await shot("book");
 await page.keyboard.press("Escape");
 await page.locator("#control [data-kind=转化]").first().click();
 await page.waitForFunction(()=>T._status.event.skill==="pts_convert_0");
 assert.ok(await page.locator("#me .card.selectable[data-card-name=shan]").count());
 await start(2,20);
 await check();
 await start(3,30);
 await shot("hand");
 await check();
 await start(3,36,true);
 for(const [w,h] of [[640,480],[800,600],[1280,720],[1920,1080]]) {
  for(const zoom of [80,100,120,130,150,200]){
   await size(w,h,zoom);
   await check();
   if(out&&((w===800&&zoom===130)||(w===1280&&zoom===80)||(w===1920&&zoom===150)))await shot("w"+w);
  }
  console.log("PASS",w,h);
 }
 await size(640,480,200);
 await shot("compact");
 await page.locator(".pts-hand-nav button").last().click();
 await page.waitForFunction(()=>T.ui.handcards1Container.scrollLeft>0);
 const group=page.locator(".pts-buttons:not(.removing)").first();
 await group.evaluate(node=>node.scrollTop=node.scrollHeight);
 await page.waitForFunction(()=>document.querySelector(".pts-buttons:not(.removing)").scrollTop>0);
 await shot("scroll");
 await page.locator("#me .card").last().click({position:{x:12,y:42}});
 assert.ok(await page.evaluate(()=>T.ui.selected.cards.at(-1)?.name==="wuzhong"));
 await page.locator(".pts-hand-nav button").first().click();
 assert.ok(await page.evaluate(()=>T.ui.selected.cards.at(-1)?.name==="wuzhong"));
 await start(3,36,true,true);
 await size(640,480,200);
 await shot("compact-response");
 const caption=page.locator(".dialog.nobutton .caption").first();
 assert.match(await caption.innerText(),/闪/);
 const prompt=await caption.boundingBox();
 assert.ok(prompt.y+prompt.height<=(await page.locator("#control").boundingBox()).y);
 await check();
 const thrown=await page.locator("#arena>.card.thrown").first().boundingBox();
 assert.ok(prompt.x+prompt.width<=thrown.x);
 console.log("PASS 战斗界面、手牌、技能、响应、成长与日志");
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
