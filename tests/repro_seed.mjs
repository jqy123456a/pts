import { genMap } from "../游戏/resources/app/src/pts/map/gen.js";
import { BAL } from "../游戏/resources/app/src/pts/balance.js";
// 用报错中的种子复现地图，出错时让 Node 输出堆栈并返回非零状态。
const seed = Number(process.argv[2] ?? BAL.seed);
if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error("请输入 0 至 4294967295 的整数种子");
console.log(JSON.stringify(genMap(seed, BAL), null, 2));
