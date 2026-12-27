// Offline repair transport. A reply is text only, never an execution grant.
const fs=require("node:fs/promises");
const path=require("node:path");
const {randomUUID}=require("node:crypto");
const {setTimeout:sleep}=require("node:timers/promises");

function offlineRepair({directory,id,timeout=180000,signal,resumeJob}){
 if(!/^[a-zA-Z0-9_-]{1,48}$/.test(id)||!Number.isFinite(timeout)||timeout<=0)throw Error("invalid repair job");
 return async feedback=>{
  signal?.throwIfAborted();
  const job=resumeJob??(id+"-"+randomUUID());
  if(typeof job!=="string"||!job.startsWith(id+"-")||!/^[0-9a-f-]{36}$/.test(job.slice(id.length+1)))throw Error("invalid job id");
  const base=path.join(directory,job);
  const packet=JSON.stringify({id,job,feedback},null,2);
  if(Buffer.byteLength(packet)>65536)throw Error("feedback too large");
  if(resumeJob){
   if(await fs.readFile(base+".request.json","utf8")!==packet)throw Error("stale repair job");
  }else{
  await fs.writeFile(base+".tmp",packet,{flag:"wx",mode:0o600});
  await fs.rename(base+".tmp",base+".request.json");
  }
  const end=Date.now()+timeout;
  while(Date.now()<end){
   signal?.throwIfAborted();
   try{
    // Provider publishes the finished file by atomic rename. Reject links and stale replies.
    const reply=base+".reply.js";
    const info=await fs.lstat(reply);
    if(!info.isFile()||info.nlink!==1||info.size>750000)throw Error("invalid repair reply");
    const text=(await fs.readFile(reply,"utf8")).trim();
    if(!text||text.length>250000)throw Error("invalid repair size");
    return text;
   }catch(e){if(e.code!=="ENOENT")throw e}
   await sleep(Math.min(500,Math.max(1,end-Date.now())),undefined,{signal});
  }
  return null;
 };
}
module.exports={offlineRepair};
