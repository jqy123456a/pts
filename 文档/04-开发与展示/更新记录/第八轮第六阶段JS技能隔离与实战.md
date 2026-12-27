# 第八轮第六阶段 · JS 技能隔离测试与实战

## 试用

在「创作工坊 → 新建 JS 技能」中输入技能名“筹谋”，将以下代码放进编辑器。该技能在摸牌数未固定时根据受伤情况多摸一或两张牌。

```javascript
skill = {
    trigger: { player: "phaseDrawBegin2" },
    forced: true,
    filter(event, player) {
        return !event.numFixed;
    },
    async content(event, trigger, player) {
        trigger.num += player.isDamaged() ? 2 : 1;
    }
};
```

「隔离测试」可以试跑未保存的代码。保存后点击「测试并开放绑定」才会给该版本记录测试结果。测试会分别使用残血、满血有护甲、低体力空手、固定摸牌数四组样本，要求技能定义一致，至少一组产生允许的动作。特殊条件若无法在样本里触发，当前不能开放绑定。纯语法检查不能替代测试。

进入自定义武将编辑器搜索“筹谋”，添加目标版本，勾选「加入选将」并保存。选择工坊武将出战。旧局仍按出战时的版本号取技能。另存、修改和恢复历史均需为新版本重新测试。已保存的旧 JS 草稿不会自动获得权限。

## 当前支持范围

| 项目 | 支持内容 |
| --- | --- |
| 触发技 | 单一 player 时机 phaseZhunbeiBegin、phaseDrawBegin2、phaseUseBegin、phaseJieshuBegin、damageEnd、useCard、useCardAfter，或 source 的 damageSource |
| 主动技 | enable 为 phaseUse，每出牌阶段一次，暂不支持主动 filter、选牌及选目标 |
| 技能属性 | forced 自动执行，普通触发技使用原引擎确认。limited 或触发式 juexingji 在有效发动后调用原生 awakenSkill，二者互斥 |
| 条件 | filter 读取数据并返回布尔值。可读本人 hp、maxHp、hujia、sex、group、countCards("h")、isDamaged()、getDamagedHp() 和触发牌摘要 |
| 效果 | 自身 draw、recover、changeHujia，或在非固定摸牌阶段增加 trigger.num。单项为 1–5 整数，每次最多四项，总量不超过 10 |
| 其他 | 需要技能名为 1–12 个允许字符。音频、AI 提示等元数据不接入宿主。没有完整引擎、跨次持久变量、任意对象访问、复杂牌堆或多角色交互 |

## 执行路径与隔离边界

- 原桌面端 Worker 可使用 Node。工坊把不受信任的源码交给模块 Worker 内的 QuickJS WebAssembly 虚拟机，不向虚拟机注册宿主函数。测试和对战走同一路径。每组样本使用新上下文，调用结束终止 Worker。
- sandbox.js 校验动作、触发时机和数量。skill_worker.js 在虚拟机中提供模拟 player 和事件数据。一次任务最多 10 万字符，每个上下文设置 8 MiB 内存、256 KiB 栈、120 毫秒中断检查和 100 个异步任务上限。主线程对整批任务设置 4 秒超时。以上是运行预算，并非整个浏览器进程的内存上限。
- storage.js 在作品元数据中按版本记录通过结果和 SHA-256 内容摘要。runtime.js 加载时核对摘要，实战再次核对动作和定义。摘要用于识别版本变化，不是防篡改签名。技能说明按文本处理，代码、密钥和立绘不写入爬塔存档。
- 实战用原引擎的触发、cost、content、主动按钮、确认及效果结算。虚拟机先计算动作清单，脚本失败时不提交该批动作。清单通过后由原引擎顺序执行。若原引擎自身在结算中途异常，已结算的动作无法自动回滚。
- 技能失败时暂停该版本，提示原因并记录在本机 pts_workshop_suspended。读档遇到暂停或校验异常的已绑定 JS 版本会用无效果占位，避免覆盖进度。在「启动管理」复测并恢复后正常重启。若仅在特定实战条件下报错，样本复测可能无法复现，请另存修复版并在新局换绑。
- 使用随项目打包的 QuickJS 0.32.0 绑定与单文件浏览器构建。依赖锁定在 tests/skill_vm，许可证随 vendor/quickjs.mjs 提供。需要重建时在 tests/skill_vm 运行 `npm ci --ignore-scripts` 和 `npm run build`。玩家运行无需联网安装依赖。
- 隔离范围只覆盖工坊 JS，不改变第三方扩展权限。未独立审计虚拟机或验证全部原技能兼容性。

## 回归记录

在独立 Chrome 配置下检查网页和 app.html 入口。55 个脚本检查与 19 组 Node 逻辑测试通过。分批运行原有 27 组浏览器回归和两组新增专项，29 组均通过。复测入口为 `node tests/run.cjs --browser`。

- js_vm.cjs 检查语法错误、死循环、未完成异步任务、越界操作、不可见的宿主接口、固定摸牌数、模拟 DeepSeek 候选应用、修改及回滚后重新准入。
- js_skill.cjs 使用真实选将、布阵、阶段事件及主动按钮。玩家摸四张，敌人摸两张。限定技两次准备阶段仅获得一点护甲，主动技再加两点。实战条件触发的异常未提交先前计算的护甲动作，其他技能可继续，复测恢复前后主档一致。
- 本次使用临时存档和模拟 AI 请求，未动用玩家密钥、真实对局数据或 Electron 原生窗口。
