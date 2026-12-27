// Offline differential checks. A caller supplies an isolated, approved runner.
// Only observation fields and diagnostic codes cross the feedback boundary.
const {isDeepStrictEqual:equal}=require("node:util");
const {createHash}=require("node:crypto");
const digest=s=>createHash("sha256").update(s).digest("hex");
function diff(expected,actual){
 if(!expected || typeof expected!=="object" || Array.isArray(expected) || !Object.keys(expected).length) throw Error("missing baseline");
 if(!actual || typeof actual!=="object" || Array.isArray(actual)) return [{field:"execution",expected:"completed",actual:"failed"}];
 return [...new Set([...Object.keys(expected),...Object.keys(actual)])]
  .filter(k=>!equal(expected[k],actual[k]))
  .map(field=>({field,expected:expected[field]??null,actual:actual[field]??null}));
}
async function cycle({source,scenario,check,run,repair,limit=1}){
 const [expected,blank]=await Promise.all([run("original"),run("blank")]);
 if(!blank || !diff(expected,blank).length)throw Error("invalid control");
 const attempts=[],seen=new Set();
 let candidate=source;
 for(let round=0;round<=Math.min(2,limit);round++){
  const hash=digest(candidate);
  if(seen.has(hash))break;
  seen.add(hash);
  const {issues,fixed}=check(candidate);
  const blocked=issues.some(i=>["HOST","SIZE","FORMAT","SYNTAX"].includes(i.code));
  let actual=null,error=null;
  if(!blocked){
   try{actual=await run("candidate",candidate)}
   catch(e){error=["TIMEOUT","ENGINE","UNAPPROVED"].includes(e.code)?e.code:"ENGINE"}
  }
  const differences=diff(expected,actual);
  const feedback={scenario,hash,differences,error,codes:issues.map(i=>i.code)};
  attempts.push({...feedback,actual,passed:!differences.length});
  if(!differences.length || blocked || error==="UNAPPROVED" || round>=limit)break;
  const next=fixed!==candidate?fixed:await repair?.(feedback);
  if(typeof next!=="string"||!next.trim())break;
  candidate=next;
 }
 return {expected,blank,attempts,passed:attempts.at(-1)?.passed===true};
}
module.exports={cycle,diff,digest};

// Compare every scene on every pass. Only the runner may authorize native code.
// AI providers receive diagnostics and observations, never the reference source.
async function matrix({source,scenes,check,run,repair,limit=1}){
 if(!Array.isArray(scenes)||scenes.length<2||new Set(scenes).size!==scenes.length||
    !scenes.every(s=>typeof s==="string"&&s.trim()))throw Error("distinct scenes required");
 if(!Number.isInteger(limit)||limit<0||limit>2)throw Error("invalid retry limit");
 const controls=[];
 for(const scene of scenes){
  const expected=await run("original",scene),blank=await run("blank",scene);
  if(!blank||typeof blank!=="object"||Array.isArray(blank)||!diff(expected,blank).length)
   throw Error("invalid control: "+scene);
  controls.push({scene,expected,blank});
 }
 const attempts=[],seen=new Set();
 let best=null;
 async function test(code,stage){
  const hash=digest(code);
  if(seen.has(hash))return null;
  seen.add(hash);
  const {issues,fixed}=check(code);
  const codes=issues.map(i=>i.code);
  const blocked=codes.some(c=>["HOST","SIZE","FORMAT","SYNTAX"].includes(c));
  const observations=[];
  for(const {scene,expected} of controls){
   let actual=null,error=blocked?"BLOCKED":null;
   if(!blocked){
    try{actual=await run("candidate",scene,code)}
    catch(e){error=["TIMEOUT","UNAPPROVED"].includes(e.code)?e.code:"ENGINE"}
   }
   observations.push({scene,error,differences:diff(expected,actual)});
  }
  const passed=observations.filter(o=>!o.error&&!o.differences.length).map(o=>o.scene);
  const accepted=!blocked&&!observations.some(o=>o.error==="UNAPPROVED")&&
   (!best||best.passed.every(scene=>passed.includes(scene))&&passed.length>best.passed.length);
  const report={stage,hash,codes,observations,passed,accepted};
  attempts.push(report);
  if(accepted)best=report;
  return {report,fixed};
 }
 const first=await test(source,"initial");
 if(best&&best.passed.length<scenes.length&&first.fixed!==source)await test(first.fixed,"local");
 for(let n=0;repair&&best&&best.passed.length<scenes.length&&n<limit;n++){
  const answer=await repair(structuredClone({base:best,previous:attempts.at(-1),round:n+1}));
  if(typeof answer!=="string"||!answer.trim()||seen.has(digest(answer)))break;
  const next=await test(answer,"ai");
  if(next.report.observations.some(o=>["BLOCKED","UNAPPROVED"].includes(o.error)))break;
 }
 return {controls,attempts,best:best?.hash,passed:best?.passed.length===scenes.length};
}
module.exports.matrix=matrix;
