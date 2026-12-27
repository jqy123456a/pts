import assert from "node:assert/strict";
import {draft} from "../游戏/resources/app/src/pts/workshop/storage.js";
import {deepseek} from "../游戏/resources/app/src/pts/workshop/deepseek.js";

const original={kind:"code",name:"试技",text:"说明",code:"skill = {}; window.notRun = true;"};
assert.deepEqual(draft({...original,enabled:true,skill:{enabled:true},hero:{enabled:true}}),original);
assert.equal(globalThis.notRun,undefined);
for (const code of [null,{},0," ","x".repeat(250001)]) assert.throws(()=>draft({...original,code}));
const key="unit-test-credential";
const request={model:"deepseek-flash",prompt:"新增技能",source:original.code,references:[]};
const old=globalThis.fetch;
let count=0;
try{
	globalThis.fetch=async (url,config)=>{
		count++;
		assert.equal(url,"https://api.deepseek.com/chat/completions");
		assert.equal(config.redirect,"error");
		assert.equal(config.credentials,"omit");
		return {ok:false,status:401};
	};
	await assert.rejects(deepseek({key:"",request}),/API Key/);
	await assert.rejects(deepseek({key,request:{...request,model:"other"}}),/模型/);
	await assert.rejects(deepseek({key,request:{...request,prompt:key}}),/含有密钥/);
	await assert.rejects(deepseek({key,request:{...request,history:[key]}}),/含有密钥/);
	await assert.rejects(deepseek({key,request:{...request,history:Array(5).fill("修改")}}),/过长/);
	await assert.rejects(deepseek({key,request:{...request,source:"sk-"+"x".repeat(40)}}),/含有密钥/);
	assert.equal(count,0);
	await assert.rejects(deepseek({key,request}),/密钥验证失败/);
	assert.equal(count,1);
	for(const [content,finish_reason] of [[key,"stop"],["x","length"],["","stop"]]){
		globalThis.fetch=async()=>({ok:true,json:async()=>({choices:[{finish_reason,message:{content}}]})});
		await assert.rejects(deepseek({key,request}),/异常|截断/);
	}
} finally {globalThis.fetch=old;}
console.log("PASS 源码作品隔离、长度上限、密钥误传拦截、请求限制及错误响应");
