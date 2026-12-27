import { lib, get } from "noname";
import { timings, conditions, originals, optionsFor, template, rule, describe, simulate } from "./rules.js";

export function skillEditor(parent,initial,readonly,changed,name,source) {
	const box = document.createElement("fieldset");
	box.className = "pts-skill-design";
	box.disabled = readonly;
	box.innerHTML = `
	<style>
	.pts-skill-design {min-width:0;margin:10px 0;border:1px solid #cdb992;padding:12px;border-radius:9px}
	.pts-skill-design section {display:grid;grid-template-columns:repeat(auto-fit,minmax(172px,1fr));gap:5px 12px}
	.pts-skill-design [hidden] {display:none!important}
	.pts-workshop .pts-skill-design button:hover:not(:disabled) {background:#624017!important;color:white!important}
	.pts-skill-design output {padding:9px;background:#f4ecda;border-radius:6px}
	.pts-skill-design button {color:#fff6e0;background:#805420;border-radius:6px;border:0}
	.pts-skill-design details {padding:8px 0}
	.pts-skill-design pre {max-height:180px;overflow:auto}
	</style>
	<legend>技能规则</legend>
	<section><label>复制原技<select name="original"></select></label><nav><button type="button" name="apply">套用所选规则</button></nav></section>
	<details><summary>查看所选原技实现（只读）</summary><pre></pre></details>
	<section>
	<label>发动时机<select name="when"></select></label>
	<label>发动条件<select name="condition"></select></label>
	<label>技能效果<select name="effect"></select></label>
	<label>效果数值<input name="amount" type="number" min="1" max="5"></label>
	</section>
	<label><input type="checkbox" name="optional"> 可选择发动（否则为锁定技）</label>
	<output class="description"></output>
	<label><input type="checkbox" name="enabled"> 开放武将绑定 · 保存后生效</label>
	<p>只执行上方规则。文字说明仅供创作记录。修改后需在武将编辑器中换绑新版。</p>
	<details open><summary>技能测试 · 模拟一次发动</summary>
	<section><label>体力（上限 4）<input name="hp" type="number" min="1" max="4" value="3"></label>
	<label>手牌<input name="hand" type="number" min="0" max="99" value="2"></label>
	<label>护甲<input name="armor" type="number" min="0" max="99" value="0"></label></section>
	<label><input name="fixed" type="checkbox"> 摸牌数固定</label>
	<button type="button" name="test">测试技能</button>
	<output role="status" class="result"></output>
	<p>假定已到指定时机并同意发动，仅预演本人数据，不触发其他技能、不写存档。</p></details>`;
	parent.append(box);
	const field = key=>box.querySelector("[name="+key+"]");
	const original = field("original"), result = box.querySelector(".result"), description = box.querySelector(".description");
	function fill(select,entries) {
		select.replaceChildren();
		for (const [key,value] of Object.entries(entries)) select.add(new Option(value,key));
	}
	fill(original,{"":"从零创建",...Object.fromEntries(Object.keys(originals).filter(id=>lib.skill[id]).map(id=>[id,lib.translate[id]+" · "+id]))});
	fill(field("when"),timings);
	fill(field("condition"),conditions);
	original.value = source || "";
	original.onchange = ()=>{
		const id = original.value;
		const pre = box.querySelector("pre");
		try { pre.textContent = id ? get.stringify(lib.skill[id]) : "选择可复制的原技，查看原版实现。"; }
		catch { pre.textContent = "此技能无法展示源码"; }
	};
	original.onchange();
	function read() {
		return rule({schema:1,when:field("when").value,condition:field("condition").value,effect:field("effect").value,
			amount:field("amount").valueAsNumber,optional:field("optional").checked,enabled:field("enabled").checked},name.value);
	}
	function refresh() {
		result.textContent = "";
		const mod = field("when").value==="mod", active = field("when").value==="active";
		field("condition").disabled = mod;
		if (mod) field("condition").value = "always";
		field("optional").parentElement.hidden = mod || active;
		if (mod || active) field("optional").checked = false;
		field("amount").disabled = field("effect").value==="unlimited";
		if (field("amount").disabled) field("amount").value = 1;
		field("fixed").parentElement.hidden = field("when").value!=="phaseDrawBegin2";
		try { description.textContent = describe(read()); }
		catch (error) { description.textContent = error.message; }
	}
	function apply(data) {
		fill(field("effect"),optionsFor(data.when));
		for (const k of ["when","condition","effect","amount"]) field(k).value=data[k];
		for (const k of ["optional","enabled"]) field(k).checked=data[k];
		refresh();
	}
	apply(initial || template(source));
	field("apply").onclick = ()=>{
		apply(template(original.value));
		changed();
	};
	box.oninput = e=>{
		const key = e.target.name;
		if (key==="original") return;
		if (["hp","hand","armor","fixed"].includes(key)) { result.textContent=""; return; }
		if (key==="when") fill(field("effect"),optionsFor(field("when").value));
		changed();
		refresh();
	};
	name.addEventListener("input",refresh);
	field("test").onclick = async()=>{
		try {
			const sample={fixed:field("fixed").checked};
			for (const key of ["hp","hand","armor"]) {
				const control = field(key);
				if (!control.value || !control.checkValidity()) throw Error("请检查测试体力、手牌及护甲范围");
				sample[key]=control.valueAsNumber;
			}
			result.textContent = await simulate(read(),name.value,sample);
		} catch (e) { result.textContent = e.message; }
	};
	return read;
}
