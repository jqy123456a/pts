// 按加载后的技能定义扫描，包括嵌套子技能、AI 和过滤器。可附加 JSON 输出路径。
const withEngine = require("./engine.cjs");
const fs = require("node:fs");
function inventory(lib) {
	const rules = {
		read: /ui\.cardPile\b|_status\.pileTop\b|get\.(?:cards|bottomCards|cardPile2?|getCardsFromPile)\s*\(/,
		put: /cardsGotoPile|\.lose\([^;\n]*ui\.cardPile|\.cardPile\.(?:append|insert|replace)/,
		judge: /judge|judging|\.directresult\b/i,
		wash: /washCard|shuffleNumber|onwash/,
		discard: /discardPile|\.discarded\b|\.discardedCards\b/,
		draw: /\.(?:draw|asyncDraw|asyncDrawAuto|drawTo|phaseDraw|chooseToGuanxing)\s*\(|phaseDraw|drawBegin|drawAfter/,
	};
	const list = {};
	function scan(obj, path, seen) {
		if (typeof obj === "function" || typeof obj === "string") {
			const text = String(obj);
			const hits = Object.keys(rules).filter(rule => rules[rule].test(text));
			if (hits.length) list[path] = { hits, text };
		} else if (obj && typeof obj === "object" && !seen.has(obj)) {
			seen.add(obj);
			for (const [key, val] of Object.entries(obj)) scan(val, path + "." + key, seen);
		}
	}
	for (const [id, info] of Object.entries(lib.skill)) scan(info,id,new Set());
	return { packs:Object.keys(lib.characterPack), heroes:Object.keys(lib.character).length,
		skills:Object.keys(lib.skill).length, list };
}
withEngine("window.ptsInventory=()=>("+inventory+")(lib)", async (page,url)=>{
	await page.goto(url,{waitUntil:"commit"});
	await page.locator(".pts2-mbtn.primary").waitFor();
	const {packs,heroes,skills,list}=await page.evaluate(()=>window.ptsInventory());
	const ids = key => new Set(Object.keys(list).filter(path=>!key||list[path].hits.includes(key)).map(path=>path.split(".")[0])).size;
	console.log({packs:packs.length,heroes,skills,matched:ids(),read:ids("read"),put:ids("put"),judge:ids("judge"),wash:ids("wash"),discard:ids("discard"),draw:ids("draw")});
	if (process.argv[2]) fs.writeFileSync(process.argv[2],JSON.stringify(list));
}).catch(err=>{console.error(err);process.exitCode=1});
