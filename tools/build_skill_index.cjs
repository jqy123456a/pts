// 离线构建。仅解析语法树，不导入或执行任何武将包。
const fs=require("node:fs"), path=require("node:path"), crypto=require("node:crypto");
const app=path.resolve(__dirname,"../游戏/resources/app");
const ts=require(path.join(app,"node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/lib/typescript.js"));
const dest=path.join(app,"src/pts/workshop/knowledge");
const read=f=>fs.readFileSync(f,"utf8").replace(/\r\n?/g,"\n");
const version=root=>read(path.join(root,"game/update.js")).match(/version:\s*"([^"]+)"/)[1];
const sha=s=>crypto.createHash("sha256").update(s).digest("hex");
function fields(object){
	const result=new Map();
	for(const p of object?.properties || []){
		// 联动包用立即调用表达式生成多模式译文，只读取直接返回的常量。
		if(ts.isSpreadAssignment(p)){
			const statements=p.expression.expression?.expression?.body?.statements;
			const decl=statements?.[0]?.declarationList?.declarations[0];
			const returned=statements?.find(ts.isReturnStatement)?.expression;
			if(decl && literal(decl.initializer) && returned?.properties){
				for(const prop of returned.properties){
					if(prop.initializer?.text===decl.name.text) result.set(prop.name.text,decl.initializer);
				}
				continue;
			}
		}
		const key=p.name?.text;
		if(key===undefined) throw Error("需要人工检查的动态键 "+p.getText().slice(0,90));
		result.set(key,p.initializer || p);
	}
	return result;
}
function parse(dir,file,variable){
	const source=read(path.join(dir,file+".js"));
	const tree=ts.createSourceFile(file+".js",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
	if(tree.parseDiagnostics.length) throw Error(dir+"/"+file+" 语法异常");
	return fromTree(tree,variable);
}
function fromTree(tree,variable,optional=false){
	const source=tree.text;
	const object=tree.statements.flatMap(s=>s.declarationList?.declarations || []).find(d=>d.name.text===variable)?.initializer;
	if(variable==="skills" && tree.fileName==="offline.js" && ts.isCallExpression(object)){
		// 按导出的模块顺序静态展开离线包，不执行 Object.assign。
		const vars=new Map(tree.statements.flatMap(s=>s.declarationList?.declarations || []).map(d=>[d.name.text,d.initializer]));
		const map=new Map();
		for(const item of vars.get("modules").arguments[0].properties){
			const wrapper=vars.get(item.initializer.text).arguments[0].arguments[0];
			const ref=fields(wrapper).get("default").text;
			const part=vars.get(ref);
			if(!ts.isObjectLiteralExpression(part)) throw Error("离线子包未识别 "+ref);
			for(const [k,v] of fields(part)) map.set(k,v);
		}
		return {source,tree,map};
	}
	if(!object && optional) return {source,tree,map:new Map()};
	if(!object || !ts.isObjectLiteralExpression(object)) throw Error(tree.fileName+" "+variable+" 结构不符");
	return {source,tree,map:fields(object)};
}
function literal(node){
	if(node && ts.isStringLiteralLike(node)) return node.text;
	if(node && ts.isBinaryExpression(node) && node.operatorToken.kind===ts.SyntaxKind.PlusToken){
		const a=literal(node.left),b=literal(node.right);
		if(a!==undefined && b!==undefined) return a+b;
	}
}
function renderText(n,translate,tips=new Map()){
	if(!n) return;
	if(ts.isStringLiteralLike(n)) return n.text;
	if(ts.isBinaryExpression(n) && n.operatorToken.kind===ts.SyntaxKind.PlusToken){
		const a=renderText(n.left,translate,tips),b=renderText(n.right,translate,tips);
		if(a!==undefined && b!==undefined) return a+b;
	}
	if(ts.isTemplateExpression(n)){
		let value=n.head.text;
		for(const part of n.templateSpans){
			const piece=renderText(part.expression,translate,tips);
			if(piece===undefined) return;
			value+=piece+part.literal.text;
		}
		return value;
	}
	// 识别两种固定的译文列表格式，不执行 map 回调。
	if(ts.isCallExpression(n) && n.expression.name?.text==="join"){
		const map=n.expression.expression,items=map?.expression?.expression?.elements;
		const op=map?.arguments?.[0]?.getText(),sep=literal(n.arguments[0]);
		if(map?.expression?.name?.text!=="map" || !items || sep===undefined) return;
		const values=items.map(item=>renderText(item,translate,tips));
		if(values.some(x=>x===undefined)) return;
		if(op==="(skill) => get.poptip(skill)") return values.map(k=>"〖"+(translate(k)||k)+"〗").join(sep);
		if(op==='(str, index) => `${index + 1}.${str}`') return values.map((v,i)=>(i+1)+"."+v).join(sep);
	}
	if(ts.isCallExpression(n) && n.expression.getText()==="get.poptip"){
		const arg=n.arguments[0],id=literal(arg);
		if(id) return tips.get(id)||translate(id)||id;
		if(arg && ts.isObjectLiteralExpression(arg)){
			const key=literal(arg.properties.find(p=>p.name?.text==="id")?.initializer);
			const name=literal(arg.properties.find(p=>p.name?.text==="name")?.initializer);
			if(key && name) tips.set(key,name);
			return name;
		}
	}
}
function strings(n){
	if(!n) return [];
	return (n.elements || [n]).map(literal).filter(Boolean);
}
function extract(node,id,bindings,checker){
	const helpers=new Set();
	const definitions=new Set([node]);
	const api=new Set(),deps=new Set(),events=new Set(),flags=new Set(),subs=new Set();
	function visit(n){
		if(ts.isIdentifier(n) && bindings.has(n.text) && n.parent.name!==n){
			const symbol=checker.getSymbolAtLocation(n);
			if(symbol?.declarations?.some(d=>ts.isImportSpecifier(d) || ts.isImportClause(d) ||
				d.parent===node.getSourceFile() || (ts.isVariableDeclaration(d) && d.parent.parent.parent===node.getSourceFile()))) helpers.add(n.text);
		}
		if(definitions.has(n.parent) && (ts.isPropertyAssignment(n) || ts.isMethodDeclaration(n))){
			const k=n.name?.text,v=n.initializer;
			if(["limited","juexingji","enable","forced","viewAs","mod","mark","zhuSkill","cost","subSkill","conversion","zhuanhuanji"].includes(k)) flags.add(k);
			if(k==="trigger") for(const p of v?.properties || []) for(const e of strings(p.initializer)) events.add(p.name?.text+"."+e);
			if(["group","derivation","inherit","global"].includes(k)) for(const ref of strings(v)) deps.add(ref);
			if(k==="subSkill") for(const p of v?.properties || []) if(p.name?.text){
				subs.add(id+"_"+p.name.text);
				if(p.initializer) definitions.add(p.initializer);
			}
		}
		if(ts.isPropertyAccessExpression(n) && ["trigger","event"].includes(n.expression.getText())) api.add(n.getText());
		if(ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)){
			const op=n.expression.name.text,base=n.expression.expression.getText();
			if(/^(player|event|trigger|game|target|get|ui|lib|source)$/.test(base)) api.add(base+"."+op);
			if(/^(addSkill|addTempSkill|hasSkill|removeSkill|changeSkills)$/.test(op)) for(const ref of strings(n.arguments[0])) deps.add(ref);
		}
		if(ts.isPropertyAccessExpression(n) && n.expression.getText()==="lib.skill") deps.add(n.name.text);
		ts.forEachChild(n,visit);
	}
	visit(node);
	deps.delete(id);
	for(const sub of subs) deps.delete(sub);
	return {helpers:[...helpers],events:[...events],api:[...api],flags:[...flags],deps:[...deps],subs:[...subs]};
}
// 当前引擎的 importCharacterPack 加载 character/<pack>.js。分目录源码仅供原版对照。
function collect(original,bundled=false){
	const folders=fs.readdirSync(path.join(original,"character"),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name).sort();
	const owners=new Map(),translations=new Map(),packs=[],rows=[],files=new Map();
	for(const pack of folders){
		if(!/^\w+$/.test(pack)) throw Error(pack);
		const dir=path.join(original,"character",pack);
		const bundle=bundled ? parse(path.dirname(dir),pack,"skills") : null;
		const names=(bundle ? fromTree(bundle.tree,"translates") : parse(dir,"translate","translates")).map;
		for(const [key,v] of names) if(literal(v)!==undefined) translations.set(key,literal(v));
		for(const [key,v] of (bundle ? fromTree(bundle.tree,"characters") : parse(dir,"character","characters")).map){
			for(const sid of strings(fields(v).get("skills"))){
				if(!owners.has(sid)) owners.set(sid,[]);
				owners.get(sid).push(key);
			}
		}
		packs.push({pack,dir,names,bundle});
	}
	for(const {pack,dir,names,bundle} of packs){
		const {source,tree,map}=bundle || parse(dir,"skill","skills");
		const local=path.join(app,"character",pack);
		const current=original===app ? map : fs.existsSync(path.join(local,"skill.js")) ? parse(local,"skill","skills").map : new Map();
		const dynamics=bundle ? fromTree(tree,"dynamicTranslates",true).map : fs.existsSync(path.join(dir,"dynamicTranslate.js"))?parse(dir,"dynamicTranslate","dynamicTranslates").map:new Map();
		const translate=k=>literal(names.get(k)) ?? translations.get(k);
		const descriptions={};
		// 只在内存中解析本文件的符号，区分模块依赖和同名局部变量。
		const options={allowJs:true,noLib:true,noResolve:true,types:[]};
		const host=ts.createCompilerHost(options);
		host.getSourceFile=file=>file===tree.fileName?tree:undefined;
		const checker=ts.createProgram([tree.fileName],options,host).getTypeChecker();
		const bindings=new Set();
		for(const stmt of tree.statements){
			if(ts.isFunctionDeclaration(stmt) && stmt.name) bindings.add(stmt.name.text);
			for(const d of stmt.declarationList?.declarations || []) if(d.name.text) bindings.add(d.name.text);
			for(const spec of stmt.importClause?.namedBindings?.elements || []) bindings.add(spec.name.text);
			if(stmt.importClause?.name) bindings.add(stmt.importClause.name.text);
		}
		for(const builtIn of ["lib","get","ui","ai","game","_status"]) bindings.delete(builtIn);
		for(const [id,node] of map){
			const keys=owners.get(id)||[],name=translate(id)||id;
			const offset=node.getStart(),raw=node.getText(),other=current.get(id);
			const match=other ? other.getText()===raw?"same":"changed":"missing";
			let text=translate(id+"_info") || "";
			// 两个说明是计算表达式，只识别已知结构并取字面量，不运行 getter 和 IIFE。
			const infoNode=names.get(id+"_info");
			let variant="";
			// 只还原字面量提示链接，不调用 get.poptip 或运行模板中的脚本。
			if(bundle && !text && infoNode) text=renderText(infoNode,translate) || "";
			if(!text && infoNode && id==="olsbliwen"){
				const init=infoNode.expression?.expression?.body?.statements[0]?.declarationList?.declarations[0]?.initializer;
				const parts=strings(init);
				if(parts.length===3) text=parts.map((s,i)=>"①②③"[i]+s+"。").join("");
			}
			if(!text && infoNode && id==="olsuichong"){
				const expr=infoNode.body?.statements.find(ts.isReturnStatement)?.expression;
				const first=literal(expr?.left?.left),last=literal(expr?.right),extra=literal(expr?.left?.right?.expression?.whenTrue);
				if(first && last && extra){
					text=first+last;
					variant=first+extra+last;
				}
			}
			const dynamic=dynamics.get(id)?.getText() || (variant && infoNode.getText());
			if(dynamic) descriptions[id]=dynamic;
			rows.push({pack,id,name,text,variant,keys,people:keys.map(k=>translate(k)||k).join("、"),dynamic:!!dynamic,
				offset,end:node.end,line:tree.getLineAndCharacterOfPosition(offset).line+1,hash:sha(raw),match,...extract(node,id,bindings,checker)});
		}
		files.set(pack,{source,descriptions});
	}
	const info={schema:1,original:version(original),current:version(app),packs:folders.length,skills:rows.length,
		paired:rows.filter(r=>r.text).length,dynamic:rows.filter(r=>r.dynamic).length,
		same:rows.filter(r=>r.match==="same").length,missing:rows.filter(r=>r.match==="missing").length};
	return {info,rows,files};
}
module.exports={collect};
if(require.main===module){
	if(!process.argv[2]) throw Error("请指定原版 resources/app 目录");
	const {info,rows,files}=collect(path.resolve(process.argv[2]));
	fs.mkdirSync(dest,{recursive:true});
	function save(key,obj){fs.writeFileSync(path.join(dest,key+".json"),JSON.stringify(obj)+"\n");}
	for(const [pack,file] of files) save("pack_"+pack,file);
	save("index",{info,rows});
	console.log(info);
}
