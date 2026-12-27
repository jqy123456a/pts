const assert=require("node:assert/strict");
const {rows}=require("../../游戏/resources/app/src/pts/workshop/current.json");
const engine=require("../../tests/browser/engine.cjs");
engine("window.skillInventory=()=>[Object.keys(lib.skill),Object.keys(lib.characterPack)];",async(page,url)=>{
	await page.goto(url);
	await page.waitForFunction(()=>sessionStorage.canUseTs==="true" && document.querySelector(".pts2-title"));
	const [keys,packs]=await page.evaluate(()=>skillInventory());
	const registered=new Set(keys),indexed=new Set(rows.map(r=>r.id));
	const seen=rows.filter(r=>registered.has(r.id));
	for(const id of ["yingzi","fankui","paoxiao","guanxing","guicai","longdan"]){
		assert.ok(registered.has(id) && indexed.has(id),id);
	}
	console.log({packs:packs.length,registered:registered.size,matched:seen.length,notRegistered:rows.length-seen.length});
}).catch(e=>{console.error(e);process.exitCode=1});
