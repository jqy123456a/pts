import { lib } from "noname";
import { groups, sexes, skillLimit } from "./profile.js";
import { skillCatalog, checkSkills } from "./heroes.js";

export async function portrait(file) {
	if (!file.size || file.size>6*1024*1024) throw Error("立绘文件需在 6 MB 以内");
	const bytes = new Uint8Array(await file.slice(0,12).arrayBuffer());
	const head = String.fromCharCode(...bytes);
	if (!(head.startsWith("\xff\xd8\xff") || head.startsWith("\x89PNG\r\n\x1a\n") ||
		(head.startsWith("RIFF") && head.slice(8)==="WEBP"))) throw Error("请选择 PNG、JPEG 或 WebP 图片");
	const bitmap = await createImageBitmap(file).catch(()=>{throw Error("立绘无法解码");});
	try {
		const {width,height} = bitmap;
		if (width*height>24000000) throw Error("立绘最多 2400 万像素");
		const canvas = document.createElement("canvas");
		const ratio = Math.min(1,480/width,720/height);
		canvas.width = Math.max(1,Math.round(width*ratio));
		canvas.height = Math.max(1,Math.round(height*ratio));
		const ctx = canvas.getContext("2d");
		ctx.fillStyle = "#f5ead5";
		ctx.fillRect(0,0,canvas.width,canvas.height);
		ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
		return canvas.toDataURL("image/jpeg",.89);
	} finally { bitmap.close(); }
}

export function summary(h) {
	return [h.enabled?"已加入选将":"未启用",sexes[h.sex],groups[h.group],"体力 "+h.hp+"/"+h.maxHp,
		"护甲 "+h.hujia,...h.skills.map(key=>lib.translate[key] || key)].join(" · ");
}

export function heroEditor(parent,initial,readonly,changed,catalog=skillCatalog()) {
	const h = initial || {sex:"male",group:"shu",hp:4,maxHp:4,hujia:0,skills:[],enabled:false,img:""};
	const skills = [...h.skills];
	const form = document.createElement("fieldset");
	form.className = "pts-custom-hero";
	form.disabled = readonly;
	form.innerHTML = `
	<style>
	.pts-custom-hero {min-width:0;margin:10px 0;padding:10px;border:1px solid #d6bd94;border-radius:9px}
	.pts-custom-hero .attributes {display:grid;grid-template-columns:repeat(auto-fit,minmax(94px,1fr));gap:8px}
	.pts-custom-hero img {width:98px;height:140px;object-fit:cover;border-radius:6px;background:#efe2ca}
	.pts-custom-hero header {display:flex;flex-wrap:wrap;align-items:center;gap:12px}
	.pts-custom-hero header section {flex:1;min-width:180px}
	.pts-custom-hero .matches {max-height:240px;overflow:auto;overscroll-behavior:contain}
	.pts-custom-hero .matches section {flex:1;min-width:140px}
	.pts-custom-hero .matches p {font-size:13px}
	.pts-custom-hero button {color:#684419;background:#f6ebd6;border:1px solid #ceaf79;border-radius:6px}
	.pts-custom-hero button:disabled {opacity:.5}
	</style>
	<header><img alt="立绘预览"><section><label>上传立绘<input type="file" accept="image/jpeg,image/png,image/webp"></label>
	<p>PNG、JPEG、WebP · 最大 6 MB，建议竖图</p><button type="button">恢复默认立绘</button></section></header>
	<section class="attributes"><label>性别<select name="sex"></select></label><label>势力<select name="group"></select></label>
	<label>初始体力<input type="number" name="hp" min="1" max="10"></label>
	<label>体力上限<input type="number" name="maxHp" min="1" max="10"></label>
	<label>初始护甲<input type="number" name="hujia" min="0" max="5"></label></section>
	<p>体力 1–10，残血会延续至下一场。每场开战获得初始护甲 0–5。</p>
	<strong></strong><nav></nav>
	<input type="search" placeholder="按技能名、技能 ID 或武将名搜索">
	<section class="matches"></section>
	<label><input type="checkbox"> 加入选将 · 仅玩家可选，保存后生效</label>
	<p>主公技不参与选择。部分技能依赖特定武将或模式，请先试战。修改不影响已开始的对局。</p>
	<output role="status"></output>`;
	parent.append(form);
	const find = s=>form.querySelector(s), field = key=>find("[name="+key+"]");
	for (const [key,choices] of Object.entries({sex:sexes,group:groups}))
		for (const [id,title] of Object.entries(choices)) field(key).add(new Option(title,id));
	for (const key of ["sex","group","hp","maxHp","hujia"]) field(key).value = h[key];
	const enabled = find("[type=checkbox]"), file = find("[type=file]"), message = find("output");
	enabled.checked = h.enabled;
	form.oninput = changed;
	let img = h.img, loading = false;
	const preview = ()=>{ find("img").src = img || lib.assetURL+lib.characterDefaultPicturePath+field("sex").value+".jpg"; };
	field("sex").onchange = preview;
	preview();
	find("header button").onclick = ()=>{ img=""; file.value=""; message.textContent=""; preview(); changed(); };
	file.onchange = async()=>{
		if (!file.files.length) return;
		loading = true;
		file.disabled = find("header button").disabled = true;
		message.textContent = "正在处理立绘…";
		try {
			img = await portrait(file.files[0]);
			preview();
			message.textContent = "立绘已处理，保存后生效";
			changed();
		} catch (error) { message.textContent = error.message; }
		finally { file.disabled = find("header button").disabled = loading = false; file.value=""; }
	};
	const search = find("[type=search]"), matches = find(".matches"), selected = find("nav");
	function button(label,fn) {
		const b = document.createElement("button");
		b.type = "button";
		b.textContent = label;
		b.onclick = fn;
		return b;
	}
	let limit = 40;
	function draw() {
		find("strong").textContent = "已选技能 "+skills.length+" / "+skillLimit+" · 点击移除";
		selected.replaceChildren();
		for (const id of skills) selected.append(button((catalog.get(id)?.description ? catalog.get(id).name+" · "+catalog.get(id).source : catalog.get(id)?.name || "不可用 "+id)+" ×",()=>{
			skills.splice(skills.indexOf(id),1); changed(); draw();
		}));
		matches.replaceChildren();
		if (readonly) return;
		const q = search.value.trim().toLowerCase();
		for (const [id,{name,source,owners,description}] of catalog) {
			const match = q && [...owners].find(owner=>owner.toLowerCase().includes(q));
			if (!match && !(id+" "+name).toLowerCase().includes(q)) continue;
			if (matches.childElementCount===limit) {
				matches.append(button("显示更多技能",()=>{ limit+=40; draw(); }));
				break;
			}
			const item = document.createElement("article"), info = document.createElement("section"), desc = document.createElement("p");
			info.textContent = name+" · "+(match || source)+" · "+id;
			desc.textContent = description || lib.translate[id+"_info"].replace(/<[^>]*>/g,"");
			info.append(desc);
			const add = button(skills.includes(id)?"已选":"添加",()=>{
				try { checkSkills([...skills,id],catalog); }
				catch (error) { message.textContent=error.message; return; }
				message.textContent="";
				skills.push(id); changed(); draw();
			});
			add.disabled = skills.includes(id) || skills.length>=skillLimit;
			item.append(info,add);
			matches.append(item);
		}
		if (!matches.childElementCount) matches.textContent = "没有匹配的可选技能";
	}
	search.oninput = e=>{ e.stopPropagation(); limit=40; matches.scrollTop=0; draw(); };
	draw();
	return ()=>{
		if (loading) throw Error("请等待立绘处理完成");
		if (enabled.checked) checkSkills(skills,catalog);
		return {img,skills,enabled:enabled.checked,sex:field("sex").value,group:field("group").value,
			hp:field("hp").valueAsNumber,maxHp:field("maxHp").valueAsNumber,hujia:field("hujia").valueAsNumber};
	};
}
