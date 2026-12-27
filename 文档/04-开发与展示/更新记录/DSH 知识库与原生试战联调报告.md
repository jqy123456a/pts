# DSH 知识库与原生试战联调报告（阶段 0–5）

日期：2026-12-27　｜　依据：`文档/02-项目管理/DSH技能创作开发交接/00～03` 与两份证据文档　｜　本轮不调用付费 API

## 0　现状、基线、风险

- 工作区 HEAD `33948d0b`，接手时已有大量未提交/未跟踪成果（包含上一轮 `AI技能制作五阶段开发` 的 `skill_task/contract/examples/feedback/pipeline/validation` 与 `tests/browser/skill_validation.cjs`）。本轮**只新增/改检索相关文件与文档**，没有清理、重置、覆盖旧成果或历史盲测记录。
- 预检（上一轮已核对的同一项目）：Node 24.14.0，1.11.6 知识库 6079 条，`@lezer/javascript` 与现有 playwright-core 均可解析；浏览器用本机 Chrome、临时上下文，不触碰真实存档/工坊库。
- 交接文件里的检索基线（原版 4,435 条说明的离线评估）保持原样：多机制前四找齐 804/2,982（26.96%），长说明 323/1,459（22.14%），API 组合送达 27,993/46,702，全局受伤探针前四 3/16。**本轮没有改这些全套分母或成绩**。
- 本轮开始时的完整 Node 套件 `node tests/run.cjs` exit 0（基线已过）；此前 35 组浏览器 + 新增联调专项的通过日志仍在 `文档/04-开发与展示/更新记录/AI技能制作联调-测试记录.txt`。

### 信任边界与故障处理（现态）

| 端 | 做什么 | 不允许 |
| --- | --- | --- |
| 编辑器（正常游戏页面） | 需求文本、展示参考/差异/验证、用户确认应用 | 不直接执行候选原生 JS；不发隐藏题 |
| QuickJS Worker + 主线程 `checkOutput` | **受限动作**隔离试跑；宿主核对枚举、数值、数量、总量 | 不暴露 fetch/文件/DOM/真实引擎对象；不通过就不可绑定 |
| `storage.approveCode` / `runtime.verified` / `skills.bindSkills` | 具体版本复测、指纹、开放绑定、旧局固定 | 不能跳过审批/指纹/暂停；批准不跨版本 |
| 固定样例 Chrome 测试（`js_skill`、`original.cjs`、`native_lab.cjs` 等） | 仅已审核的固定样本，独立上下文 | 不把任意模型输出拼进测试页；不改旧题哈希 |

故障：超时/旧响应 → 丢弃并保留最佳稿；源码改动/换版本 → 旧证据与旧批准失效；异常实战 → 只停用受影响版本，复测恢复；启动保护失败 → 安全启动。以上行为沿用既有实现与测试，本轮未放宽。

## 1　阶段一：离线评测与需求拆解（已完成本轮范围）

新增 `tools/skill_knowledge/eval_retrieval.cjs`：按交接文档 01「补充探针」固定 48 条题（3 组触发方向 × 4 种主/被动/口语说法 × 4 种效果），只读当前 `current.json` 索引与 `retrieval.js`，查参考源码 `events` 是否含目标事件（`player.damageEnd` / `source.damageSource` / `global.damageEnd`），不联网、不写索引。

**先复现旧结果**（修改前，`node tools/skill_knowledge/eval_retrieval.cjs`）：

| 目标 | 第一条命中 | 前四至少一条 |
| --- | ---: | ---: |
| 本人受伤 `player.damageEnd` | 10/16 | 13/16 |
| 本人造成伤害 `source.damageSource` | 12/16 | 12/16 |
| 任意角色受伤 `global.damageEnd` | 0/16 | 3/16 |
| 合计 | 22/48 | 28/48 |

与专项评估逐项一致（复现成功）。

**改动**：`游戏/resources/app/src/pts/workshop/retrieval.js`
- 导出纯函数 `damageDirection(query)`：区分「任意/每当/场上任意角色 + 受伤」→ `global.damageEnd`；「别人/其他角色/敌人 对你造成伤害」「你受到其他角色造成的伤害」「被敌人打伤」→ `player.damageEnd`；「你对其他角色造成伤害」「其他角色受到你造成的伤害」「你打伤敌人」→ `source.damageSource`。保留原文不改写。
- `search()` 在识别出方向时：只让 `events` 含该方向的参考进入排序（精确点名/owner 除外），并把方向加入 `targets`（用于 plan 的机制互补优先级）。非伤害方向查询的旧逻辑不变。
- 结果：**第一条 48/48、前四 48/48**（three 组均 16/16）；同预算（4 份参考、默认 14,000 字符）下计算。详细逐题：`tools/skill_knowledge/eval_retrieval_after.json`。基线数字见上表与 `eval_retrieval_baseline.log`。
- 回归：新增 `tests/test_skill_direction.mjs`（48 探针全过 + 三条方向断言 + 准备阶段旧例不误伤）；`node tests/test_skill_retrieval.mjs` 仍 exit 0（6079 条，示例首位 8/10），完整 Node 套件 exit 0。
- 本改动经 `assistant.js → createRetriever(...).plan` 直接进入编辑器右键生成时的参考与 `notes/interfaces`（同一 `retrieval.js`），没有另写一个只在测试里用的检索器。


## 2　阶段二：接口契约、独立查询与多机制检索（本轮定义范围完成，全量指标未重测）

- **新增独立接口契约** `游戏/resources/app/src/pts/workshop/skill_api_contracts.js`：7 条经源码/前轮实测确认的高频契约——`get.color/get.suit`（颜色≠花色）、三类伤害方向（`player.damageEnd` / `source.damageSource` / `global.damageEnd`、loseHp 不算 damage）、回合/阶段/历史/insertPhase/phaseList 归属、使用 vs 打出与 choose 结果、discard/lose/give 区别、事件与实体字段、addTempSkill 默认到期与 onremove 清理。每条带 id/title/text/source；`apiContracts(query)` 按需求关键词独立取（不依赖四个近邻参考有没有用到），最多 3 条。
- **接入生成请求**：`retrieval.plan()` 返回 `contracts` → `assistant.materialize()` 透传 → `deepseek.deepseek()` 的请求体多一个「接口契约」字段（关闭参考时不带 context）。`tests/test_skill_api_contracts.mjs` 用本地假 fetch 断言实际请求体包含 `接口契约`；未联网、未使用真实密钥。
- **沿用现有**：4 份参考 / 14,000 字符预算、`plan()` 的机制互补选参考、`interfaces`（从选中参考的 api 提取签名）、`skillNotes` 机制提示、`matchSkills/materialize` 对参考源码位置哈希校验。本轮方向词进入 `targets` 会参与互补计分。
- **未完成**：没有对 4,435 条原版说明全量重测，也没有做“旧→主体→契约→多机制”四组的全部同预算对照；旧的 API 组合送达 27,993/46,702 与多机制 804/2,982 保持原值，不得把本轮 48 探针结果当成这些指标提升。契约库是 7 条高频 curation，不是全量 544 方法逐项补全；未做 hover/界面展示。
- 未达到建议目标中的全部项：本轮的 48 题方向探针是旧基线里的「补充探针」，不是新的全量 4,328 题评测；长说明/多机制覆盖率没有新数据。

## 3　阶段三：编辑器接入、静态诊断、有限修订

本轮没有改编辑器/诊断/修订代码，沿用已落地并有测试的前一轮成果：

- `skill_validation.js` + `code_editor.js`：本地模板预览、逐项公开检查、应用差异、有限修订、按源码/需求作废旧证据；`tests/browser/skill_validation.cjs`（3 类模板、同句错误首次 3/6 → 本地/模拟修订 6/6、超时等）。
- `skill_task.js`、`skill_pipeline.js`、`skill_feedback.js`、`tests/test_skill_task.mjs`、`tests/test_skill_pipeline.mjs`（两轮上限、退步拒绝、重复/超时/阻塞）。
- 静态诊断 `diagnostics.js`（含本轮前已有的 `PHASE_OWNER`、`USECARD_RESPONSE` 只提示）。
- 本轮把检索方向改进通过同一个 `retrieval.js` 接进 `assistant.matchSkills → materialize → deepseek` 的参考/机制字段。**没有**发真实请求；模拟服务请求体的验证沿用已有 `assistant.cjs`（真实 Chrome，拦截官方域名）与全量回归结果。

## 4　阶段四：原生隔离试战（最小固定样本原型已验证；任意原生绑定仍未完成）

- 现状：正式路径仍然只有 **QuickJS 受限动作隔离**（`skill_worker.js` 接收受限快照，主线程 `checkOutput` 复核枚举/数值/总量），以及固定已审核样本的 `tests/browser/native_lab.cjs`（真实引擎，只跑固定代码）。`nativeSkill` 这个函数名不代表允许任意原生脚本。
- **本轮新增最小原型** `tests/browser/native_trial_probe.cjs`（已注册进 `tests/run.cjs --browser`，仅测试内固定样本，不接编辑器/模型/任意输入，不授予绑定资格）：每个样本一个独立 Chromium 上下文（`serviceWorkers:"block"`、无下载/权限）、临时 storage、Playwright 路由只应答本地静态文件（原定 origin `https://pts-lab.invalid`，其余 abort）、响应头 CSP（`connect-src 'self'`、`script-src 'self' 'unsafe-inline' 'unsafe-eval'`，其他默认拒绝）。固定样本用真实引擎进入 `phaseJieshuBegin`。
  - 正常样本：before 0 → after 1（+1）、hp 4、hasSkill true；页内 `typeof require/process/electron === "undefined"`；关闭上下文后另开同源上下文 `localStorage.length + indexedDB.databases()` 为 0，临时写入不继承。
  - 外联样本：`fetch("https://example.invalid/x")` 被 CSP 拦截（`TypeError: Failed to fetch` 记入 `window.netBlocked`），路由未转发任何外部请求；本地静态资源仍正常加载。
  - 挂起样本：content 中 `await new Promise(()=>{})` 永不返回 → 宿主 waitForFunction 3.5 秒超时，`context.close()` 后浏览器仍可开新页；**未验证 CPU 型死循环**（浏览器主线程会整体卡住），只验证了“永不返回”超时与上下文可回收。
  - 结论边界：这只是「固定已审核样本 + 改进的独立上下文约束」的原型可行性证据，**不足以证明任意候选隔离安全**；没有把它接到编辑器生成/保存/绑定，也没有为它增加任何审批或正式玩法入口。任意原生（viewAs/subSkill/mod 等）完整技能仍**只可保存草稿、不可绑定**。
- 没有把任意候选接入 `native_lab.cjs`/`original.cjs`，没有放宽哈希、沙箱、路由或隔离边界。旧九题首稿原生正确性 81/108、整题 3/9，工坊 QuickJS 准入 0/9，两者不能混作一体。
- 遗留下一步：真正独立低权限的引擎运行器（无 Node/Electron/网络/存档）与宿主验证协议；在此之前，任意完整原生技能只可保存草稿。任何「试跑通过」都只能标记为隔离能力，不能代替规则正确率或审批。
- 本轮全量浏览器回归包含 `native_lab.cjs`、`native_trial_probe.cjs`、`js_vm.cjs`、`js_actions.cjs` 等安全边界测试。

## 5　阶段五：绑定、双敌实战、恢复、全量回归

本轮未改 `storage.approveCode`、`runtime.verified`、`skills.bindSkills` 或存档逻辑；沿用已有真实 Chrome 端到端结果并重新跑全量回归：

- `tests/browser/js_skill.cjs`：编辑器模板预览→应用→保存→「测试并开放绑定」→新武将→选将→实际战斗；旧局 v1 → 主动换绑已审批 v2 后新局按 v2；异常只停用受影响版本、恢复、旧档对照。
- `tests/browser/skill_validation.cjs`：三类模板的隔离动作验证与模拟修订；`custom_hero.cjs`、`custom_skill.cjs`、`startup.cjs`、`recovery.cjs`、`battle.cjs`：自定义武将、原版开局、恢复、战斗。
- 本轮新增的全量浏览器回归：`node tests/run.cjs --browser`（最终日志 `tests/run_browser_dsh_final4.log`，含新的 `dsh_e2e` 双敌专项）——见下方结果；
- **已补上模板外新题全链路**：新增 `tests/browser/dsh_e2e.cjs`（已注册到 `tests/run.cjs --browser`）。不使用三类离线模板也不选 preset：在编辑器手写 phaseJieshuBegin 结束阶段摸一张牌的「终章」→ 隔离测试通过 → 保存 v1 → 测试并开放绑定 → 新建自定义武将「终章将」并加入选将 → 选将部署 → 临时 localStorage 进入双敌（ganning+zhangfei）战斗 → 观测到 phaseDraw 后 3 张（双敌开局规则），结束阶段技能再摸 1 张到 4，技能 `ptsdiy_…_v1` 已挂上，hp 4。截图 `更新记录/截图/DSH-模板外终章-实战.png`。

## 6　命令、退出码与结果

| 命令 | 退出码 | 说明 |
| --- | ---: | --- |
| `node tools/skill_knowledge/eval_retrieval.cjs`（改前） | 0 | 48 探针：first 22/48，top4 28/48（与评估文档一致） |
| `node tools/skill_knowledge/eval_retrieval.cjs`（改后） | 0 | first 48/48，top4 48/48；逐题 `eval_retrieval_after.json` |
| `node tests/test_skill_direction.mjs` | 0 | 新方向回归 + 旧例不误伤 |
| `node tests/test_skill_retrieval.mjs` | 0 | 6079 条检索与示例不受影响 |
| `node tests/test_skill_api_contracts.mjs` | 0 | 7 条契约独立检索 + plan 透传 + 假 fetch 请求体含「接口契约」 |
| `node tests/browser/dsh_e2e.cjs` | 0 | 模板外新技能「终章」双敌全链路（真实 Chrome、临时存档） |
| `node tests/run.cjs` | 0 | 完整 Node 套件（含新测试） |
| `node tests/browser/native_trial_probe.cjs` | 0 | 固定样本原型：+1 摸牌/无宿主对象/临时存储不继承、CSP阻断 fetch、挂起样本3.5s超时可回收 |
| `node tests/run.cjs --browser` | 0 | 最终全量（`tests/run_browser_dsh_final4.log`）exit 0，尾行 `PASS 全部选定的检查`，包含 `skill_task`、`skill_validation`、`dsh_e2e` |
| `git diff --check` | 0 | 空白/冲突标记 |

## 7　文件清单与回退

- 改：`游戏/resources/app/src/pts/workshop/retrieval.js`（新增 `damageDirection` + search 方向约束；`plan()` 带 `contracts`）、`assistant.js`（materialize 透传 contracts）、`deepseek.js`（请求体加「接口契约」）。 另改 `tests/run.cjs`（注册 dsh_e2e）。
- 增：`skill_api_contracts.js`、`tools/skill_knowledge/eval_retrieval.cjs`、`eval_retrieval_baseline.log`、`eval_retrieval_after.json`、`tests/test_skill_direction.mjs`、`tests/test_skill_api_contracts.mjs`、本报告、`tests/run_browser_dsh_full.log`、。 新增 `tests/browser/dsh_e2e.cjs`、`更新记录/截图/DSH-模板外终章-实战.png`、`tests/run_browser_dsh_final4.log`。 新增 `tests/browser/native_trial_probe.cjs`、`tests/run_browser_dsh_final4.log`。
- 文档：`README.md`、`文档/04-开发与展示/更新记录/近期更新.md` 追加本轮 DSH 摘要。
- 回退：删除上述新增文件，从 `retrieval.js` 去掉 `damageDirection` 并在 `search()` 去掉 `direction/aligned` 相关三行即可回到旧检索（旧基线 22/48、28/48）；未清库、未改索引/旧成绩。

## 8　局限与未达目标

- 只对 48 条补充探针做了同题前后对照；原版 4,435 条 / 4,328 可评题的全量指标、多机制覆盖 ≥40%、长说明 ≥35% 均未在本轮重测/达成，不能拿 48/48 冒充。
- 逐 API 契约只做了 7 条高频 curation（不是全量 544 方法）；没有新增生成前后语义 tester 的覆盖；全量同预算四组对照、原版 4,435 条指标未重测。
- 阶段四只交付了固定样本的最小原型与安全验证，任意原生隔离运行器仍未实现；阶段五模板外双敌 E2E 已通过。
- 没有真实模型调用（0 次/0 费）；方向探针的提升是检索指标，不是生成正确率提升。
- 阶段三、四、五的真实 Chrome 全量回归：`tests/run_browser_dsh_final4.log`（最后一次修改后）**exit 0**、同时包含新增的 `skill_validation` 与 `skill_task` 浏览器专项及完整 Node 套件；`run_browser_dsh_full.log` 是接口契约改动前那一次同样 exit 0 的全量记录。