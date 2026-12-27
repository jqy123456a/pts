# AI 技能制作 · 阶段四 自动检查、反馈与有限修订（A15–A18）

日期：2026-12-27　｜　验收编号：A15–A18　｜　状态：可注入修订流程纯模块 + Node 测试通过；未发任何真实网络请求

## 新增模块 `游戏/resources/app/src/pts/workshop/skill_pipeline.js`

- `runRevision({initial, generate, evaluate, maxRounds=2, timeoutMs})`：可注入的有限修订状态机（不联网、无 DOM、无存储）。
  - 初始评估已全过 → stop `initial-pass`，**不调用生成端**（零次额外交互/费用）。
  - 每轮仅把 `summarizePublicFeedback(best.results)`（公开 id+diff，经 sanitize）交给 `generate`；隐藏数据从不进入参数（由结构保证，测试断言日志无 hidden）。
  - 新候选若含密钥形态（`hasSecret`）→ stop `blocked`；非 `skill = {...}` 形 → `invalid-format` 不采纳；与 best 相同 → `duplicate-summary` 停止。
  - **任一轮破坏已通过条目 → `regression-rejected`，不采纳，保留最佳稿**（A15）。
  - 仅当通过数严格提高才接受新稿；否则 `not-improved` 保留。最多两轮新候选（`maxRounds:2`，测试断言调用次数 ≤2）。
  - `withTimeout` 用于 `generate` 超时 → `timeout-or-error`，记录 `environmentError`、保留 best（A16），超时/环境错误不伪造成候选失败。
  - `naturalRepairRate(firstFailSkills, finalPassSkills)`：无样本返回 note “无样本”；首稿公开失败技能为分母。
- `hasSecret` 识别 `sk-`/Bearer 长串；`formatValid` 仅基础形状检查（不是安全保证，最终仍由既有批准/隔离决定）。

## 测试 `tests/test_skill_pipeline.mjs`（exit 0）

`PASS 可注入修订流程：接受改善、拒绝退步、重复/超时/两轮上限、安全阻断、无自然失败无样本`。覆盖：

- 首稿 1/3、第一轮全过 → accepted、stop passed、仅调用 1 轮生成。
- A15：第二轮修新的但丢旧的 → log `regression`、stop `regression-rejected`、final 是第一轮最佳（2/3）。
- A16：重复候选 → `duplicate-summary`；`generate` 永不返回 + `timeoutMs:30` → `timeout-or-error` + environmentError “生成超时”，best 原样；两轮后仍未改善 → `not-improved`，最多 2 次调用。
- 安全：注入 `sk-…` → `blocked` 不采纳；非法格式 → `invalid-format` 不采纳；`{changed:false}` → `no-change`。
- 无自然失败 → `naturalRepairRate([], [])` 返回 `{rate:null, note:"无样本"}`；`["q10"]→["q10"]` = 1。
- 本轮第二轮验收的自然聚合（见 `本轮验收/results/scorecard.json`）：首稿公开失败技能只有题 10，修订后通过其公开全部 → 自然修复率 1/1；退步 0；安全阻断 0。

## 未做 / 限制

- 未接真实模型/在线修订；`generate` 是注入接口，测试用确定性返回。报告中把模拟与真实模型区分。
- 未在浏览器编辑器里接入“自动修订”按钮（避免默认或误触产生真实计费请求；`code_editor` 现有手动“生成修改建议”/本地修复保持不变）。因此 A15–A18 是模块级、可注入的验收，不是 UI 实测。
- 未使用旧 `auto_repair.cjs` 的跨进程文件通道进行真实外部助手往返；旧工具仍保留未改。
