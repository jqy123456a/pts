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
		await p.draw(5);
		const before=[a.hp,b.hp,p.hujia];
		await p.phaseZhunbei();
		check(p.countCards("h")===4 && a.hp===before[0]-1 && b.hp===before[1]-1 && p.hujia===before[2]+1,"双目标代价");
		const top=pile.firstChild;
		await a.draw();
		check(a.getCards("h").includes(top),"观星后摸牌");
		const next=pile.firstChild;
		const judged=await b.judge(()=>1);
		check(judged.result.card===next,"观星后判定");
		await p.phaseJieshu();
		check(p.countCards("h")===4 && p.hujia===before[2]+1,"错误扣费");
		_status.auto=false;
		window.base={bottom:pile.lastChild,hp:a.hp+b.hp,armor:p.hujia};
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
	await page.evaluate(async()=>{
		const s=await import("/src/pts/workshop/storage.js");
		const {skillKey}=await import("/src/pts/workshop/skills.js");
		const {heroKey}=await import("/src/pts/workshop/heroes.js");
		const skills=[];
		for(const [name,code] of [
			["双击","skill={trigger:{player:'phaseZhunbeiBegin'},forced:true,selectTarget:2,selectCard:1,position:'he',async content(e,t,p){for(const q of e.targets)await q.damage(1,p);await p.chooseToGuanxing(3);await p.changeHujia(1)}}"],
			["失策","skill={trigger:{player:'phaseJieshuBegin'},forced:true,selectCard:1,content(e,t,p){p.changeHujia();if(p.countCards('h')===3)throw Error('代价前异常')}}"],
			["奇袭","skill={enable:'phaseUse',usable:1,selectTarget:1,selectCard:1,filterCard:true,async content(e,t,p){if(!get.suit(e.cards[0]))throw Error('无花色');await e.target.damage(1,p);await p.draw(1,'bottom');await p.changeHujia(1)}}"]
		]){
			const row=await s.createProject({name,kind:"code",text:"",code});
			const v=await s.versionOf(row.id,1);
			await s.approveCode(row,v);
			skills.push(skillKey(v));
		}
		const hero={enabled:true,sex:"male",group:"shu",hp:4,maxHp:4,hujia:0,skills,img:""};
		const row=await s.createProject({name:"练兵",kind:"hero",text:"",hero});
		localStorage.pts_run=JSON.stringify({hero:heroKey(await s.versionOf(row.id,1)),hp:4,hpMax:4,skills:[],pending:{type:"battle",enemies:["ganning","zhangfei"]}});
		localStorage.pts_flow="battle";
	});
	await page.reload();
	try {
		await page.waitForFunction(()=>window.fail || window.base);
		assert.equal(await page.evaluate(()=>window.fail),undefined);
		assert.match(await page.evaluate(()=>localStorage.pts_workshop_suspended),/代价前异常/);
		const control=s=>page.locator("#control").getByText(s,{exact:true}).filter({visible:true}).last().click();
		for(const confirm of [false,true]){
			await control("奇袭");
			await page.locator("#me .card.selectable").first().click();
			assert.equal(await page.locator(".player.selectable").count(),2);
			if(confirm) await page.locator(".player.selectable").first().click();
			if(confirm) await control("确定");
			else await page.evaluate(()=>api.ui.click.cancel());
			if(!confirm) assert.ok(await page.evaluate(()=>api.game.me.countCards("h")===4 && api.game.players.slice(1).reduce((s,q)=>s+q.hp,0)===base.hp));
		}
		await page.waitForFunction(()=>api.game.me.hujia===base.armor+1);
		assert.ok(await page.evaluate(()=>api.game.me.countCards("h")===4 && api.game.me.getCards("h").includes(base.bottom) &&
			api.game.players.slice(1).reduce((s,q)=>s+q.hp,0)===base.hp-1));
		assert.deepEqual(errors,[]);
		console.log("PASS 双目标、取消与弃牌、异常不扣费、观星后敌方摸牌与判定、底摸及连续效果");
	} catch(e){
		console.error(await page.evaluate(()=>[window.fail,localStorage.pts_workshop_suspended,window.api?._status.event?.name,document.querySelector("#control")?.innerText,window.api?.game.players?.map(p=>[p.hp,p.hujia,p.countCards("h")])]));
		throw e;
	}
}).catch(e=>{console.error(e);process.exitCode=1});
