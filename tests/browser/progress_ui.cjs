const assert = require("node:assert/strict");
const path = require("node:path");
const engine = require("./engine.cjs");

engine("window.testUI={game,_status,lib,BAL};",async(page,url)=>{
	page.setDefaultTimeout(25000);
	const errors=[];
	page.on("pageerror",e=>errors.push(e.message));
	await page.goto(url,{waitUntil:"commit"});
	await page.locator(".pts-ranks button").nth(4).click();
	await page.locator(".pts-start-new").click();
	await page.locator(".pts-roster input").fill("曹操");
	await page.locator(".pts-deploy").click();
	await page.locator(".pts2-mapnode.reach").first().waitFor();
	await page.waitForFunction(()=>!document.querySelector(".pts2-toast.show"));
	const show = async kind => page.evaluate(async kind=>{
		const {game,_status,lib,BAL}=testUI;
		const s=_status.ptsState;
		document.querySelector(".pts2-screen")?.ptsClose();
		Object.assign(s,{cur:{l:7,c:0},hp:3,hpMax:5,gold:385,skills:["yingzi","guicai","jizhi"],
			bonuses:{opening:1,draw:0,sha:1},conversions:[{from:"sha|fire",to:"tao"},{from:"shan",to:"wuzhong"}],
			shopInv:null,rewardPending:null});
		delete s.bossCamp;
		if(kind==="shop"){
			const {enterShop} = await import("/src/pts/shop.js");
			let n=63;
			enterShop(s,lib,()=>((n=n*16807%2147483647)/2147483647));
			game.ptsRenderResume();
		}else if(kind==="growth" || kind==="stress"){
			s.bossCamp=true;
			s.cur={l:13,c:0};
			if(kind==="stress"){
				s.skills=Object.values(BAL.rewards.skills).flat();
				s.conversions=Array.from({length:25},(_,i)=>s.conversions[i%2]);
			}
			game.ptsRenderResume();
			document.querySelector('[data-role="skills"]').click();
		}else{
			const options = [
				{key:"skill",id:"zhiheng",tier:"strong"},
				{key:"opening",amount:1},
				{key:"transform",amount:1,pairs:[{from:"shan",to:"sha|thunder"},{from:"jiu",to:"tao"},{from:"bagua",to:"shunshou"}]}
			];
			s.rewardPending={type:"elite",baseGold:175,options};
			game.ptsRenderResume();
		}
	},kind);
	const check=async(name)=>{
		await page.waitForTimeout(480);
		if(process.env.PROGRESS_SHOTS) await page.screenshot({path:path.join(process.env.PROGRESS_SHOTS,name+".png")});
		const problems=await page.evaluate(()=>{
			const nodes=document.querySelectorAll(".pts-progress .pts2-scrollbody,.offer,.growth-layout>section,.ink-card,.pts-fixed-actions");
			const issues=[...nodes].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.className,n.scrollWidth,n.clientWidth]);
			for(const b of document.querySelectorAll(".pts-fixed-actions button")){
				const r=b.getBoundingClientRect();
				if(r.bottom>innerHeight+1 || r.right>innerWidth+1 || !b.disabled && !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) issues.push(b.textContent);
			}
			for(const img of document.querySelectorAll(".ink-card img")) if(!img.naturalWidth) issues.push(img.src);
			return issues;
		});
		assert.deepEqual(problems,[],name);
	};
	for(const [width,height,scale] of [[1280,720,100],[800,600,130],[640,480,150],[1920,1080,80]]){
		await page.setViewportSize({width,height});
		await page.evaluate(z=>{testUI.game.ptsZoomBy(0);if(z!==100)testUI.game.ptsZoomBy(z-100);},scale);
		await page.waitForTimeout(600);
		for(const kind of ["shop","rewards","growth"]){
			await show(kind);
			await page.locator({shop:".pts-market",rewards:".pts2-rewards",growth:".pts-growth"}[kind]).waitFor();
			await check(kind+width);
			if(kind==="shop") assert.equal(await page.locator(".market-item em").count(),1);
			if(kind==="rewards") assert.equal(await page.locator(".offer .ink-card img").count(),6);
			if(kind==="growth"){
				assert.equal(await page.locator(".growth-stats tbody tr").count(),4);
				assert.match(await page.locator(".camp-note").innerText(),/起手 \+1/);
				assert.equal(await page.locator(".skill-unavailable").count(),1);
			}
		}
		console.log("PASS",width,height,scale);
	}
	await show("stress");
	await check("stress");
	assert.equal(await page.locator(".growth-detail article").count(),62);
	assert.equal(await page.locator(".pts-pair-art").count(),25);
	assert.ok(await page.locator(".pts2-scrollbody").evaluate(e=>{e.scrollTop=e.scrollHeight;return e.scrollTop>0;}));
	await show("rewards");
	await page.locator(".offer[data-key=transform]").click();
	await check("pairs");
	await page.getByText("返回选择",{exact:true}).click();
	await page.getByText("查看本局成长",{exact:true}).click();
	assert.equal(await page.locator(".camp-note").count(),0);
	await page.getByText("返回选择",{exact:true}).click();
	await show("shop");
	await page.evaluate(()=>{
		const {game,_status}=testUI;
		const s=_status.ptsState;
		s.bonuses.draw=1;
		s.hp=s.hpMax;
		game.ptsShowShop();
	});
	assert.match(await page.locator(".market-item[data-key=draw]").innerText(),/属性已满/);
	assert.match(await page.locator(".market-item[data-key=heal]").innerText(),/体力已满/);
	await show("shop");
	assert.ok(await page.locator(".market-item").first().evaluate(tile=>{
		const s=testUI._status.ptsState;
		const before=s.gold;
		const price=s.shopInv.items[0].price;
		tile.click();
		tile.click();
		return s.gold===before-price;
	}));
	for(const keys of [["gold","draw","sha"],["heal","maxHp","opening"]]){
		await page.evaluate(keys=>{
			const {game,_status}=testUI;
			const s=_status.ptsState;
			s.shopInv=null;
			s.bonuses.sha=0;
			s.rewardPending={type:"battle",options:keys.map(key=>({key,amount:key==="gold"?50:1}))};
			game.ptsShowReward();
		},keys);
		assert.deepEqual(await page.locator(".offer").evaluateAll(nodes=>nodes.map(n=>n.dataset.key)),keys);
		assert.equal(await page.locator(".offer-delta").count(),3);
	}
	assert.deepEqual(errors,[]);
	console.log("PASS 商品、奖励、成长、转化牌图、长列表与临时补给");
});
