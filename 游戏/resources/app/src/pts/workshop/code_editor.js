import {planFor,presets,hint,localDraft,validate} from "./skill_validation.js";
import {diagnose,summary} from "./diagnostics.js";
import { basicSetup,EditorView } from "codemirror";
import { EditorState } from "@codemirror/state";
import { javascript } from "@codemirror/lang-javascript";
import { parser } from "@lezer/javascript";
import { matchSkills,materialize,changes } from "./assistant.js";
import { deepseek,models } from "./deepseek.js";
import { createTask,editText,beginAttempt,settleAttempt,cancelAttempt,discardCandidate,recordEvidence,evidenceLabels,returnToOriginal } from "./skill_task.js";

const blank = `skill = {
    trigger: { player: "phaseZhunbeiBegin" },
    filter(event, player) {
        return true;
    },
    async content(event, trigger, player) {
        await player.draw(1);
    },
};`;

function inspect(source) {
	if (!source.trim() || source.length>250000) return "源码不能为空，最多 25 万字符";
	const tree=parser.parse(source);
	let error;
	tree.iterate({enter(node){
		if(node.type.isError && !error) {
			const lines=source.slice(0,node.from).split("\n");
			error="请检查第 "+lines.length+" 行第 "+(lines.at(-1).length+1)+" 列";
		}
	}});
	return error || "未发现语法错误，尚未验证引擎行为";
}

export function codeEditor(parent,{initial,changed,readonly}) {
	const box=document.createElement("section");
	box.className="pts-js";
	box.innerHTML=`
	<style>
	.pts-js {display:grid;grid-template-columns:minmax(0,1.6fr) minmax(246px,1fr);gap:12px;margin:10px 0}
	.pts-js section,.pts-js aside {min-width:0}
	.pts-js aside {background:#f3ebd9;padding:10px;border:1px solid #ddc9a5;border-radius:9px}
	.pts-js textarea {min-height:80px}
	.pts-js .plan {margin:8px 0;padding:8px 10px;background:#fffaf0;border-left:3px solid #966331;line-height:1.5}
	.pts-js aside output {display:block;overflow-wrap:anywhere;color:#634422}
	.pts-js aside output:has(+ .validation-detail[data-pass="true"]:not([hidden])) {color:#215c3e}
	.pts-js .validation-detail {margin:8px 0}
	.pts-js .validation-detail pre {font-family:inherit}
	.pts-js button {background:#fffcf4;border:1px solid #be9b65;border-radius:6px;cursor:pointer}
	.pts-js button:disabled {opacity:.55;cursor:default}
	.pts-js pre {padding:8px;max-height:280px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:white;font:13px/1.5 monospace}
	@media(min-width:761px){.pts-js>section {align-self:start;position:sticky;top:0}}
	@media(max-width:760px){.pts-js{grid-template-columns:minmax(0,1fr)}}
	</style>
	<section><strong>JavaScript · 隔离测试通过后可绑定</strong>
	<nav><button name="check">语法检查</button><button name="lint">技能检查</button><button name="repair">本地修复预览</button><button name="probe">隔离测试</button><button name="copy">复制全文</button><button name="restore">回到本次打开时文本</button></nav>
	<label><input type="checkbox" name="excludeDelay"> 修复混合配对时排除延时锦囊（仅明确需要时勾选）</label><section class="host"></section><output role="status"></output>
	<p class="evidence" aria-live="polite"></p>
	<p>Ctrl + F 查找，Ctrl + Z 撤销。当前隔离测试仅支持下方列出的接口。原版复杂技能可保存为草稿，不能直接进入实战。</p>
	<details><summary>支持的技能接口</summary><p>单一触发时机 player 的 phaseZhunbeiBegin、phaseDrawBegin2、phaseUseBegin、phaseJieshuBegin、damageEnd、useCard、useCardAfter，或 source 的 damageSource。主动技 enable 为 phaseUse，每阶段一次，不支持主动 filter。可标记 limited 或触发式 juexingji。</p>
	<p>读取自身体力、上限、护甲、手牌数量和触发牌。可调用 player.draw、recover、changeHujia，或在非固定摸牌阶段增加 trigger.num。每项 1–5，每次最多四项，总量不超过 10。按书写顺序结算，所有步骤在扣费前生成。不提供网络、文件、DOM 或真实引擎对象。</p>
	<p>selectTarget 选 1–3 名敌人，selectCard 弃 1–3 张牌，position 可设 "h" 手牌或 "he" 手牌及装备。event.cards 为所选代价，event.targets 为所选敌人，event.target 为首个目标。目标支持 damage、draw、recover、changeHujia。</p>
	<p>示例　弃一张手牌，对一名敌人造成 1 点伤害，观星三张，再从牌堆底摸一张。观星由原版窗口操作，脚本无法读取牌堆或结算结果。</p>
	<pre>skill = {
  enable: "phaseUse", usable: 1,
  selectTarget: 1, selectCard: 1, position: "h",
  async content(event, trigger, player) {
    await event.target.damage(1, player);
    await player.chooseToGuanxing(3);
    await player.draw(1, "bottom");
  }
};</pre></details></section>
	<aside><strong>技能助手 · 本地验证与 DeepSeek</strong>
	<p>生成原生 JS 草稿。仅现有隔离测试支持的技能可绑定。</p>
	<details class="thread"><summary>已应用 0 轮</summary><ol></ol></details>
	<button name="resetChat">清空对话</button>
	<label>技能需求<textarea name="request" maxlength="3000" placeholder="例如，把英姿改成受伤时多摸两张牌"></textarea></label>
	<label>本地示例<select name="preset"><option value="">选择写法填入需求</option><option value="1">非固定摸牌加成</option><option value="2">受伤后摸牌回复</option><option value="3">弃牌伤敌</option></select></label>
	<div class="plan" aria-live="polite"></div>
	<nav><button name="draft">本地模板预览</button><button name="validate">验证当前源码</button><button name="revise">按模板修订预览</button></nav>
	<small>模板按整条需求重写，可能移除其他逻辑。仅应用后修改编辑器。</small>
	<p class="related">输入需求后在本机匹配原技</p>
	<label><input name="examples" type="checkbox" checked> 附带当前引擎完整参考、接口和机制提示（最多四条）</label>
	<label>模型<select name="model"></select></label>
	<label>API Key（保存或离开即清除）<input name="token" type="password" autocomplete="off" spellcheck="false"></label>
	<nav><button name="verify">验证密钥</button><button name="clear">清除密钥</button></nav>
	<p>生成时将需求、最近四轮已应用需求、静态诊断、当前源码和勾选的参考发送到 api.deepseek.com，可能计费。请勿在代码或需求中写入密钥，使用前请关闭不可信扩展。</p>
	<label><input type="checkbox" name="autoFix"> 有验收规则时发送公开差异自动修订（最多额外两次，可能计费）</label>
	<nav><button name="send">生成修改建议</button><button name="stop" disabled>取消请求</button></nav>
	<output role="status"></output>
	<details hidden class="validation-detail"><summary>逐项查看公开检查</summary><pre></pre></details>
	<section hidden><strong>候选源码 · 未应用</strong><p>与编辑器比较 · − 删除行　+ 新增行</p><pre class="delta"></pre>
	<details open><summary>完整源码</summary><pre class="answer"></pre></details><button name="discardAnswer">放弃候选</button><button name="accept">应用到编辑器</button></section></aside>`;
	parent.append(box);
	const find=k=>box.querySelector("[name="+k+"]");
	const [status,notice]=box.querySelectorAll("output");
	status.style.whiteSpace=notice.style.whiteSpace="pre-wrap";
	const host=box.querySelector(".host");
	const root=host.attachShadow({mode:"open"});
	let lintTimer;
	const view=new EditorView({root,parent:root,doc:initial ?? blank,extensions:[
		basicSetup,javascript(),EditorState.readOnly.of(readonly),EditorView.editable.of(!readonly),
		EditorView.lineWrapping,EditorView.theme({
			"&":{height:"clamp(260px,50vh,540px)",backgroundColor:"#fffefa",border:"1px solid #ceb991",fontSize:"14px"},
			".cm-scroller":{overflow:"auto",fontFamily:"Consolas,monospace"},
			".cm-content":{userSelect:"text"}
		}),
		EditorView.updateListener.of(update=>{
			if(!update.docChanged) return;
			if(controller)controller.abort();
			if(!pending){notice.textContent="";detailPanel.hidden=true;}
			task=editText(task,update.state.doc.toString());
			showEvidence();
			changed();
			status.textContent="";
			clearTimeout(lintTimer);
			lintTimer=setTimeout(()=>checkLocal(false),450);
		})
	]});
	const read=()=>view.state.doc.toString();
	const evidence=box.querySelector(".evidence");
	const initialText=initial ?? blank;
	let task=createTask({originalText:initialText,currentText:initialText});
	const showEvidence=()=>{evidence.textContent=evidenceLabels(task);};
	showEvidence();
	const guardedRead=()=>{
		const code=read(), key=find("token").value.trim();
		if((key && code.includes(key)) || /sk-[a-zA-Z0-9_-]{24,}/.test(code)) throw Error("源码里包含当前密钥，请先移除");
		return code;
	};
	find("check").onclick=()=>{clearTimeout(lintTimer);status.textContent=inspect(read());};
	find("probe").onclick=async()=>{
		clearTimeout(lintTimer);
		const button=find("probe");
		button.disabled=true;
		status.style.whiteSpace="pre-wrap";
		status.textContent="正在隔离测试…";
		try {
			const code=guardedRead();
			const {probe}=await import("./sandbox.js");
			const {report}=await probe(code);
			const same=read()===code;
			task=recordEvidence(task,{probe:same?"passed":"stale",binding:"not-tested"});
			showEvidence();
			status.textContent=same?"隔离测试通过\n"+report:"代码已改动，请重新测试";
		} catch(e){task=recordEvidence(task,{probe:"failed",binding:"not-tested"});showEvidence();status.textContent="测试失败 · "+e.message;}
		finally {button.disabled=false;}
	};
	find("restore").onclick=()=>{
		if(read()===task.originalText){status.textContent="当前已是本次打开时的文本";return;}
		task=returnToOriginal(task);showEvidence();
		view.dispatch({changes:{from:0,to:view.state.doc.length,insert:task.currentText}});
		status.textContent="已回到本次打开时的文本（本次修改未保存为版本）";
	};
	find("copy").onclick=async()=>{
		try { await navigator.clipboard.writeText(read()); status.textContent="全文已复制"; }
		catch { status.textContent="请在编辑器中按 Ctrl + A、Ctrl + C 复制"; }
	};
	const side=box.querySelector("aside"), preview=side.querySelector("section");
	const detailPanel=side.querySelector(".validation-detail");
	side.hidden=readonly;
	let pendingEvidence,controller,base,pending,delay,revision=0,history=[];
	const token=find("token"),request=find("request"),examples=find("examples"),related=side.querySelector(".related");
	for(const model of models) find("model").add(new Option(model,model));
	function renderHistory(){
		side.querySelector(".thread summary").textContent="已应用 "+history.length+" 轮（本次编辑，最多四轮）";
		side.querySelector("ol").replaceChildren(...history.map(text=>{
			const li=document.createElement("li");li.textContent=text;return li;
		}));
	}
	function updatePlan(){
		side.querySelector(".plan").textContent=hint(request.value);
		for(const name of ["draft","validate","revise"])find(name).disabled=!!controller||!planFor(request.value);
	}
	find("preset").onchange=()=>{
		if(!find("preset").value)return;
		request.value=presets[Number(find("preset").value)-1];
		find("preset").value="";
		request.oninput();
	};
	updatePlan();
	function refresh(){
		updatePlan();
		const id=++revision;
		clearTimeout(delay);
		if(!examples.checked || !request.value.trim()){related.textContent=examples.checked?"输入需求后在本机匹配原技":"不发送技能参考";return}
		related.textContent="正在本地检索…";
		delay=setTimeout(async()=>{
			try{
				const result=await matchSkills(request.value.trim());
				if(id===revision) showMatches(result);
			}catch(e){if(id===revision) related.textContent=e.message}
		},250);
	}
	function showMatches(packet){
		related.textContent="本地参考 · "+(packet.references.map(r=>r.name+" ("+r.id+") "+r.targets.join("、")).join(" ｜ ")||"暂无匹配")+
			(packet.skipped.length?" · 超出预算已跳过 "+packet.skipped.length+" 条":"");
	}
	request.oninput=()=>{
		if(pending){discard();task=discardCandidate(task);}
		task=recordEvidence(task,{rules:"unverified"});showEvidence();
		notice.textContent="";detailPanel.hidden=true;refresh();
	};
	examples.onchange=refresh;
	function discard(){
		preview.hidden=true;detailPanel.hidden=true;pending=null;pendingEvidence=null;
		preview.querySelector(".answer").textContent="";
		preview.querySelector(".delta").replaceChildren();
	}
	find("resetChat").onclick=()=>{
		controller?.abort();history=[];renderHistory();discard();request.value="";request.oninput();
		notice.textContent="对话已清空，编辑器内容保留";
	};
	find("discardAnswer").onclick=()=>{discard();task=discardCandidate(task);showEvidence();notice.textContent="已放弃候选";};
	function showCandidate(current,answer,prompt){
		base=current;pending=prompt;
		preview.querySelector(".answer").textContent=answer;
		const diff=preview.querySelector(".delta");
		for(const [kind,line,text] of changes(current,answer)){
			const span=document.createElement("span");
			span.style.color=kind==="+"?"#17613b":"#942d21";
			span.textContent=kind+" "+line+"  "+text+"\n";diff.append(span);
		}
		if(!diff.childNodes.length) diff.textContent="与当前源码相同";
		preview.hidden=false;
		notice.textContent=inspect(answer)+"\n"+summary(diagnose(answer,parser,{description:find("request").value}).issues);
	}
	function checkLocal(repair){
		clearTimeout(lintTimer);
		if(controller) return;
		try{
			const current=guardedRead();
			const {issues,fixed}=diagnose(current,parser,{description:find("request").value,excludeDelay:find("excludeDelay").checked});
			status.textContent=summary(issues);
			task=recordEvidence(task,{local:issues.length?"issues":"passed"});showEvidence();
			if(!repair) return;
			discard();
			if(fixed===current){notice.textContent=issues.length?"没有可直接修正的写法，请按诊断修改。":"无需修复";return;}
			if(diagnose(fixed,parser).issues.some(i=>i.code==="SYNTAX")) throw Error("修复结果未通过语法复检");
			showCandidate(current,fixed,null);
			notice.textContent="本地修复复检 · "+notice.textContent;
			preview.scrollIntoView({block:"nearest"});
		}catch(e){status.textContent=e.message}
	}
	find("lint").onclick=()=>checkLocal(false);
	find("repair").disabled=readonly;
	find("repair").onclick=()=>checkLocal(true);
	function busy(value){
		for(const name of ["send","verify","preset","autoFix","request","examples","token","model"])find(name).disabled=value;
		find("stop").disabled=!value;
		updatePlan();
	}
	async function send(mode){
		if(controller || readonly)return;
		const online=mode==="send" || mode==="verify",generate=mode!=="verify";
		const key=token.value.trim(),model=find("model").value;
		const prompt=request.value.trim(),plan=planFor(prompt);
		const auto=mode==="send" && find("autoFix").checked;
		if(online&&!key){notice.textContent="请先在本机填写 API Key";return;}
		if(generate&&!prompt){notice.textContent="请填写技能需求";return;}
		if(!online&&!plan){notice.textContent=hint(prompt);return;}
		let current;
		try{current=generate?guardedRead():read();}
		catch(e){notice.textContent=e.message;return;}
		controller=new AbortController();
		const {signal}=controller;
		const timeout=setTimeout(()=>controller?.abort(),90000);
		busy(true);
		notice.textContent=online?"正在请求 DeepSeek…":"正在本地验证…";
		let attempt=null;
		if(generate){
			discard();revision++;clearTimeout(delay);
			task=beginAttempt(task,{request:prompt,baseText:current});attempt=task.attempt;showEvidence();
		}
		try{
			if(!generate){await deepseek({key,signal,request:null});signal.throwIfAborted();notice.textContent="密钥验证通过";return;}
			let context={};
			const constraints=plan?"隔离验证要求："+plan.label+"。只使用 "+plan.when+"。"+
				(plan.damage?"enable 为 phaseUse，usable、selectCard、selectTarget 均为 1，position 为 h，使用 event.target.damage(n,player)，由引擎负责弃牌和筛选敌人。":
				"trigger 使用 player，forced 为 true。"+(plan.extra?"filter 排除 event.numFixed，修改 trigger.num。":"只按需求顺序调用 player.draw 和 player.recover。")):"";
			if(online && examples.checked){
				const packet=await matchSkills(prompt);
				signal.throwIfAborted();
				showMatches(packet);
				context=await materialize(packet,signal);
			}
			if(constraints)context.notes=[...(context.notes||[]),{topic:"隔离要求",text:constraints}];
			const ask=(source,instruction)=>{
				signal.throwIfAborted();
				if(task.attempt!==attempt||read()!==current)throw Error("源码已变更，请重新生成");
				return deepseek({key,signal,request:{model,prompt:instruction,source,history,diagnostics:diagnose(source,parser,{description:prompt}).issues,...context}});
			};
			let answer=online?await ask(current,prompt):mode==="draft"?localDraft(plan):current;
			signal.throwIfAborted();
			let checked=null,detail="暂无完整验收规则，按草稿处理";
			if(plan){
				notice.textContent="正在隔离验证公开样例…";
				const revise=auto?({baseline,feedback,round})=>{
					notice.textContent="按公开差异请求第 "+round+" 轮修订…";
					return ask(baseline,prompt+"\n请修复以下公开样例差异，保持已通过行为，返回完整技能。\n"+JSON.stringify(feedback));
				}:mode==="revise"?()=>localDraft(plan):null;
				try{
					checked=await validate(plan,answer,signal,revise);
					detail=checked.message;answer=checked.code;
				}catch(e){
					signal.throwIfAborted();
					detail="未完成验证 · "+e.message;
				}
			}
			signal.throwIfAborted();
			if(task.attempt!==attempt || read()!==current || request.value.trim()!==prompt)throw Error("源码已变更，请重新生成");
			if(checked){
				detailPanel.querySelector("pre").textContent=checked.breakdown;
				detailPanel.hidden=false;
				detailPanel.dataset.pass=String(checked.evidence.rules==="passed" && checked.evidence.probe==="passed");
				detailPanel.open=false;
			}
			if(mode==="validate" || (mode==="revise" && answer===current)){
				task=cancelAttempt(task,"checked");
				task=recordEvidence(task,checked?.evidence||{probe:"failed",rules:"unverified",binding:"not-tested"});
				showEvidence();notice.textContent="当前源码 · "+detail;
				return;
			}
			task=settleAttempt(task,attempt,{candidate:answer,issues:diagnose(answer,parser,{description:prompt}).issues});showEvidence();
			showCandidate(current,answer,prompt);
			pendingEvidence=checked?.evidence;
			const issues=task.lastAttempt?.issues||[];
			const note=checked&&!issues.length?"隔离试跑"+(checked.evidence.probe==="passed"?"通过":"失败")+" · 应用并保存后仍须单独开放绑定":notice.textContent;
			notice.textContent="候选 · "+detail+"\n"+note;
		}catch(e){
			if(attempt && attempt===task.attempt)task=cancelAttempt(task,"error");
			showEvidence();notice.textContent=signal.aborted?"已取消或超时，编辑器未被覆盖":e.message;
		}finally{
			clearTimeout(timeout);controller=null;busy(false);
			if(!online && box.isConnected && !signal.aborted)notice.scrollIntoView({block:"nearest"});
		}
	}
	for(const mode of ["verify","send","validate","draft","revise"])find(mode).onclick=()=>send(mode);
	find("stop").onclick=()=>{controller?.abort();task=cancelAttempt(task,"stop");showEvidence();};
	find("clear").onclick=()=>{controller?.abort();token.value="";notice.textContent="密钥已清除";};
	find("accept").onclick=()=>{
		if(readonly || preview.hidden) return;
		if(read()!==base){notice.textContent="源码已变更，请重新生成，避免覆盖修改";return;}
		view.dispatch({changes:{from:0,to:view.state.doc.length,insert:preview.querySelector(".answer").textContent}});
		if(pendingEvidence){task=recordEvidence(task,pendingEvidence);status.textContent="";}
		if(pending){history=[...history,pending].slice(-4);renderHistory();}
		if(request.value.trim()===pending) request.value="";
		discard();refresh();
		showEvidence();
		notice.textContent="已应用，请保存新版本以保留修改。可继续输入修改要求。";
	};
	return {read:guardedRead,destroy(){clearTimeout(lintTimer);revision++;clearTimeout(delay);controller?.abort();token.value="";view.destroy();}};
}
