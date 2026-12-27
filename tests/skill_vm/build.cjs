// 只在更新依赖时运行。部署目录无需 npm 或远程资源。
const fs=require("node:fs");
const path=require("node:path");
const out=path.resolve(__dirname,"../../游戏/resources/app/src/pts/workshop/vendor");
fs.mkdirSync(out,{recursive:true});
require("esbuild").buildSync({
	stdin:{contents:`import variant from "@jitl/quickjs-singlefile-browser-release-sync";
	import {newQuickJSWASMModuleFromVariant} from "quickjs-emscripten-core";
	export const createVM=()=>newQuickJSWASMModuleFromVariant(variant);`,resolveDir:__dirname},
	outfile:path.join(out,"quickjs.mjs"),bundle:true,minify:true,platform:"browser",format:"esm",target:"es2022"
});
fs.copyFileSync("node_modules/@jitl/quickjs-singlefile-browser-release-sync/LICENSE",path.join(out,"quickjs.LICENSE.txt"));
