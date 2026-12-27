// 本模块只遍历编辑器的 Lezer 语法树，不执行作品。诊断不授予绑定权限。
export function diagnose(source,parser,{excludeDelay=false,description=""}={}){
	if(source.length>250000) return {issues:[{code:"SIZE",line:1,column:1,message:"超过 25 万字符，已停止检查"}],fixed:source};
	const issues=[],edits=[],fields=[],uses=[];
	const tree=parser.parse(source);
	const text=n=>n?source.slice(n.from,n.to):"";
	const report=(n,code,message)=>{
		if(issues.length>=40)return;
		const prefix=source.slice(0,n.from);
		issues.push({code,line:prefix.split("\n").length,column:n.from-prefix.lastIndexOf("\n"),message});
	};
	const replace=(n,value)=>edits.push({from:n.from,to:n.to,value});
	let syntax=false,history=false,mixed=false;
	const statements=[];
	for(let n=tree.topNode.firstChild;n;n=n.nextSibling) if(!/Comment/.test(n.name)) statements.push(n);
	const root=statements[0]?.firstChild;
	if(statements.length!==1 || root?.name!=="AssignmentExpression" || text(root.firstChild)!=="skill" || root.lastChild.name!=="ObjectExpression" || text(root.getChild("Equals"))!=="=")
		report(tree.topNode,"FORMAT","只接受一份 skill = {...}; 定义，检查顶层语句。");
	tree.iterate({enter(ref){
		const n=ref.node;
		if(n.type.isError){syntax=true;report(n,"SYNTAX","语法不完整，请检查此处的参数、括号或逗号。")}
		if(n.name==="VariableName" && /^(require|process|document|window|globalThis|fetch|eval|Function|localStorage|indexedDB|XMLHttpRequest)$/.test(text(n)))
			report(n,"HOST","检测到宿主访问或动态执行，请移除并检查依赖。");
		if(n.name==="Property"){
			const key=n.getChild("PropertyDefinition");
			if(text(key)==="available" && n.getChild("ParamList")?.getChildren("VariableDefinition").length>1) fields.push(key);
			if(text(key)==="trigger"){
				const events=text(n);
				if(events.includes("useCardAfter") && events.includes("respondAfter")) mixed=true;
			}
		}
		if(n.name==="Property" && text(n.getChild("PropertyDefinition"))==="content"){
			const cost=n.parent.getChildren("Property").find(x=>text(x.getChild("PropertyDefinition"))==="cost");
			const body=n.getChild("Block"),block=cost?.getChild("Block");
			// forced/direct skip cost in this engine. Move only one mandatory
			// target choice, retaining forced semantics and the original predicate.
			if(cost && block && body && n.parent.getChildren("Property").some(x=>/^(forced|direct)\s*:\s*true$/.test(text(x)))){
				report(cost,"SKIP_COST","forced 或 direct 会绕过 cost。需要选择目标时在 content 中完成，或确认是否应改为可选发动。");
				const statement=block.firstChild.nextSibling;
				const expression=statement?.firstChild?.lastChild;
				const params=x=>text(x.getChild("ParamList")).replace(/\s/g,"")==="(event,trigger,player)";
				if(params(n) && params(cost) && n.getChild("async") && cost.getChild("async") &&
					statement?.name==="ExpressionStatement" && statement.nextSibling?.name==="}" &&
					cost.nextSibling?.name==="," && expression?.name==="AwaitExpression" &&
					/^event\.result\s*=\s*await\s+player\.chooseTarget\(\s*true\s*,/.test(text(statement)) &&
					/\.forResult\(\)$/.test(text(expression)) && !/\b(event|trigger|this|arguments)\b/.test(text(expression)) &&
					!source.includes("workshopTargetResult") && text(body).includes("event.targets") &&
					!/\bevent\.(cost_data|links|cards|result)\b/.test(text(body))){
					replace({from:cost.from,to:cost.nextSibling.to},"");
					replace(body.firstChild,"{\nconst workshopTargetResult = "+text(expression)+";\nif(!workshopTargetResult?.bool || !workshopTargetResult.targets?.length) return;\nevent.targets = workshopTargetResult.targets;");
				}
			}
			if(body && block && text(body).includes("event.links") && text(block).includes("chooseButton")){
				const links=[];
				tree.iterate({from:body.from,to:body.to,enter(r){
					if(r.from<body.from || r.to>body.to)return;
					if(["Property","FunctionExpression","FunctionDeclaration","ArrowFunction"].includes(r.name))return false;
					if(r.name==="MemberExpression" && text(r.node)==="event.links")links.push(r.node);
				}});
				if(links.length){
					report(links[0],"COST_LINKS","cost 的选牌结果不会自动传入 event.links。请显式传递 cost_data 并在 content 读取。");
					const last=block.lastChild.prevSibling,assignment=last?.firstChild;
					const simple=x=>text(x.getChild("ParamList")?.getChild("VariableDefinition"))==="event";
					if(simple(cost)&&simple(n)&&last?.name==="ExpressionStatement" &&
						assignment?.name==="AssignmentExpression" && text(assignment.firstChild)==="event.result" &&
						/^event\.result\s*=\s*await\s+player\.chooseButton\(/.test(text(assignment)) &&
						/\.forResult\(\)$/.test(text(assignment)) && !/cost_data|event\.links/.test(text(block)) &&
						!text(body).includes("cost_data") && links.length===1 && links[0].parent.name==="ForOfSpec"){
						replace(last,text(last)+"\nif(event.result?.bool) event.result.cost_data = event.result.links;");
						replace(links[0],"event.cost_data");
					}
				}
			}
		}
		if(n.name==="CallExpression" && /其余|剩余|剩下/.test(description) && text(n.firstChild?.lastChild)==="filterInD"
			&& n.firstChild.firstChild?.name==="VariableName")
			report(n,"REMAINDER","filterInD 只检查牌区，请确认已排除满足条件或已被选中的实体牌。");
		if(n.name!=="CallExpression") return;
		const callee=n.firstChild,args=n.getChild("ArgList");
		if(!args || callee?.name!=="MemberExpression") return;
		if(callee.to-callee.from>120)return;
		const key=text(callee).replace(/\s/g,"");
		if(/^lib\.skill\.\w+\.available$/.test(key)) uses.push(callee.lastChild);
		if(key==="lib.filter.cardEnabled2"){
			report(n,"MOD","cardEnabled2 是 mod 钩子。请使用 game.checkMod 检查实体牌。");
			const left=args.firstChild,right=args.lastChild;
			if(left?.nextSibling?.nextSibling?.name==="," && left.nextSibling.nextSibling.nextSibling?.nextSibling?.from===right?.from &&
				right.prevSibling?.name==="VariableName" && !args.getChild("Spread") && /\)\s*(?:===|!==)\s*false\b/.test(source.slice(n.to-1,n.to+24))){
				replace(callee,"game.checkMod");
				replace(right,', "unchanged", "cardEnabled2", '+text(right.prevSibling)+')');
			}
		}
		if(key==="game.getAllGlobalHistory"){
			const fn=args.getChild("ArrowFunction"),body=fn?.lastChild;
			const arg=fn?.getChild("ParamList")?.getChild("VariableDefinition");
			if(!arg || !body || !/["']everything["']/.test(text(args)) || !/useCard/.test(text(body)) || !/respond/.test(text(body)))return;
			history=true;
			if(!/["']delay["']/.test(text(body))){
				report(fn,"PAIR","混合使用和打出历史未明确延时锦囊口径。若须排除，请在配对前过滤。");
				if(excludeDelay && body.name!=="Block" && !fn.getChild("async"))
					replace(body,"("+text(body)+") && get.type("+text(arg)+".card) !== \"delay\"");
			}
		}
	}});
	if(mixed && !history) report(tree.topNode,"ORDER","核对混合计数的跨回合、嵌套结算及延时锦囊口径。");
	// 第二轮实测过的两类引擎边界：只在写法明确命中时给提示，不改写。
	const globalPhaseEnd=/trigger\s*:\s*\{[^}]*global\s*:\s*(?:["']phaseEnd["']|\[[^\]]*["']phaseEnd["']\])/.test(source);
	if(globalPhaseEnd && /phaseList\s*\.\s*(?:splice|push|unshift)\s*\(/.test(source))
		report(tree.topNode,"PHASE_OWNER","在 global phaseEnd 里改 trigger.phaseList 会把阶段给当前回合角色，不是技能拥有者。给本人插阶段请用 player.insertPhase(...) 并设置属于他的 phaseList；核对 actual player。");
	if(/trigger\s*:\s*\{[^}]*player\s*:\s*(?:["']useCard["']|\[[^\]]*["']useCard["']\])/.test(source) && /使用过?牌|没有使用|未使用|使用过/.test(description))
		report(tree.topNode,"USECARD_RESPONSE","useCard 监听也会看到响应打出的牌（如响应杀打出闪）。‘是否使用过牌’要看父事件链并排除响应打出，不能只看 useCard；反之也不要排除所有 useCard。");
	for(const field of fields) report(field,"RESERVED","available(mode) 在注册时没有玩家参数。辅助函数请另取名称。");
	if(fields.length===1 && uses.length && !source.includes("workshopChoices") &&
		(source.match(/\bavailable\b/g)||[]).length===uses.length+1)
		for(const name of [...fields,...uses]) replace(name,"workshopChoices");
	let fixed=source;
	if(!syntax && !issues.some(x=>["FORMAT","HOST"].includes(x.code))){
		let edge=source.length;
		for(const edit of edits.sort((a,b)=>b.from-a.from)){
			if(edit.to>edge){fixed=source;break}
			fixed=fixed.slice(0,edit.from)+edit.value+fixed.slice(edit.to);
			edge=edit.from;
		}
	}
	return {issues,fixed};
}

export function summary(issues){
	return issues.map(i=>"第 "+i.line+" 行第 "+i.column+" 列 · "+i.code+" · "+i.message).join("\n") ||
		"未发现已知静态问题，尚未验证引擎行为。";
}
