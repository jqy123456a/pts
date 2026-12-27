# AI 技能制作 · 阶段一 助手、编辑器与任务状态（A01–A08）

日期：2026-12-27　｜　验收编号：A01–A08　｜　状态：**已验证（Node + 真实 Chrome）**，未调用付费 API

## 改了什么

| 文件 | 改动 |
| --- | --- |
| `游戏/resources/app/src/pts/workshop/skill_task.js`（新） | 纯任务状态模块：`createTask / beginAttempt / settleAttempt / editText / cancelAttempt / discardCandidate / applyCandidate / returnToOriginal / recordEvidence / evidenceLabels`。分开保存 originalText / currentText / candidate / best；attempt 代次让过期响应丢弃；只有 `applyCandidate` 改 `currentText`，且不写版本库；验证证据分 `local/probe/rules/binding`，不能把 probe 写成 rules。 |
| `游戏/resources/app/src/pts/workshop/code_editor.js` | 新增四段状态行「本地检查 / 隔离试跑 / 规则验证 / 绑定状态」（`aria-live`）；技能检查、隔离试跑后分别记录证据；手改源码 → `editText` 令旧证据与旧 attempt 过期；新增「回到本次打开时文本」按钮；发送前 `beginAttempt`，返回值按 attempt 与基础文本校验，过期候选不显示；停止 → cancelAttempt；放弃候选同步清 candidate。隔离试跑只写 probe，规则验证永远保持“未验证”；保存/绑定原入口与审批逻辑未改。 |
| `tests/test_skill_task.mjs`（新） | 12 组断言：原稿/当前/候选/最佳分离、手改后旧响应丢弃、取消、失败不覆盖最佳稿、环境错误、证据不被冒充、回原稿、乱代次。 |
| `tests/browser/skill_task.cjs`（新） | 真实 Chrome 打开「创作工坊 → 新建 JS 技能」：四段状态初始文案 → 技能检查 本地通过 → 隔离测试通过而规则验证仍为未验证 → 手改后证据过期、「隔离试跑：未运行」→ 草稿不写 localStorage → 「回到本次打开时文本」。同时截图。 |
| `tests/run.cjs` | `--browser` 列表加入 `skill_task`。 |

## 基线 / 命令 / 结果

- 基线（改动前）：`node tests/run.cjs` exit 0（约 9.6 秒，全部 Node 测试通过）；`node tests/browser/{assistant,source_editor,skill_diagnostics,js_skill}.cjs` 在改动后均 exit 0。
- 新增：`node tests/test_skill_task.mjs` → exit 0（PASS 技能任务状态…）。
- 新增：`node tests/browser/skill_task.cjs` → exit 0（PASS JS 编辑器四段验证证据…）；截图 `更新记录/截图/阶段一-任务证据四段状态.png`。
- 复跑既有：assistant / source_editor / skill_diagnostics / js_skill → 各 exit 0。

## 覆盖

- A01 空令牌：原编辑器仍先本地检索、`matchSkills` 不联网；已有 assistant 测试的 no-request 断言通过（本次未改该路径）。
- A02/A03 生成并放弃/采纳：预览只读；`discardCandidate` 清候选不改文本；`applyCandidate` 只改 currentText；浏览器测试证明草稿不写 localStorage。真实联网生成未做，只用已有模拟 assistant 测试。
- A04 生成中手改再收到旧响应：`editText` 使 attempt 前进、`settleAttempt` 记 stale-discarded 且不改手写文本（test_skill_task）。
- A05 停止/关闭/换作品：stop → cancelAttempt；编辑器 destroy 仍 abort；新界面测试覆盖 stop 状态；同项目重开清空历史。跨项目切换沿原 `editor()` 重渲染（未新增持久化）。
- A06 完整原生 viewAs + subSkill：隔离测试只按原 sandbox 能力给结果；不支持时 UI 文案仍为“可保存为草稿、不能直接进入实战”，本轮未擅自降级或授权绑定。
- A07 普通摸牌+2 / 固定不变：既有 `js_skill` 浏览器测试（真实引擎）通过；新状态行显示隔离试跑通过但规则验证未验证。
- A08 可视化/源码编辑器：source_editor、skill_diagnostics、workshop 回归通过。
- 阶段一未实现/未测：未发起任何真实 DeepSeek 请求（按交接要求）；A01 外部请求为零由既有 no-request 逻辑保证，未在本次重测真实网络拦截数。

## 证据与回退

- 修改文件见上表；未改 `storage.approveCode`、`runtime.verified`、`skills.bindSkills`，未新增写库/实战权限。
- 回退：删除 `skill_task.js`、`tests/test_skill_task.mjs`、`tests/browser/skill_task.cjs`，并还原 `code_editor.js` 中新增的 import、`.evidence` 行、restore 按钮与 send/probe/checkLocal 的 task 相关片段、`tests/run.cjs` 的列表项。未提交任何代码。
