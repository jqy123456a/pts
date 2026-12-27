# AI 技能制作 · 阶段五 绑定、实战、恢复与总验收（A19–A22）

日期：2026-12-27　｜　验收编号：A19–A22　｜　状态：**全部通过（既有 Chrome 实操回归 + 全量 `--browser`）**

## 结论

- 完整 Node 套件（含本轮新增 4 个 Node 测试）与全部选定浏览器套件：`node tests/run.cjs --browser` **exit 0**，最后一行 `PASS 全部选定的检查`；日志 `tests/run_browser_full.log`（98 行）。
- `git diff --check` exit 0。未提交/未推送/未发布；工作区原有的大量未提交修改未清理、未覆盖。
- 本轮新增代码不影响 `storage.approveCode`、`runtime.verified`、`skills.bindSkills` 的准入/指纹/恢复逻辑，未改正式玩法、数值、161 张共享牌堆或存档语义。

## 验收对照（既有 Chrome 隔离测试；临时浏览器上下文，不碰真实存档）

| 编号 | 实操证据（测试文件，exit 0） | 结果 |
| --- | --- | --- |
| A19 测试后改文本/换版本/篡改用旧批准 | `tests/browser/js_skill.cjs`：`saveVersion` 新版不继承 enabled；`approveCode` 复测后 v1 可绑定，改代码保存新版本 v2 仍不可用；`workshop.cjs` 草稿回滚/并发/指纹；`source_editor.cjs` 保存/恢复。 | PASS |
| A20 旧局 v1、换绑新局 v2 | `tests/browser/js_skill.cjs`：v1 摸牌 +2 实战 `window.trial=[4,1,1,2,1]`；改代码后旧绑定仍按 v1；`custom_hero.cjs` 自定义武将、技能、版本续战、护甲和咆哮实际战斗通过。 | PASS |
| A21 故障、停用、恢复、重启 | `js_skill.cjs`：实战异常 → `pts_workshop_suspended` 记录“仅实战异常”，只停用目标版本，v1 旧档仍可用；`recovery.cjs` 备份回退与重启；`workshop.cjs` 安全重启、扩展暂停。 | PASS |
| A22 原版无自定义技能开局与退出 | `startup.cjs`（app.html、设置、重开、战败清档）、`workshop.cjs`（数据库隔离、安全启动）、`native_lab.cjs`、全量 `--browser`。 | PASS |

- 本轮**只复跑**这些既有 Chrome 用例，未另写一份重复的 A19–A22 脚本；A01–A18 的新增实现见阶段一至四报告。
- 本轮新增 `tests/browser/skill_task.cjs`（已加入 `tests/run.cjs --browser` 列表并在全量回归中 PASS）：临时 Chrome 打开真实工坊新建 JS 技能，验证四段状态/手改过期/草稿不写库/回原文本。

## 关键命令与退出码

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `node 文档/02-项目管理/AI技能制作开发交接/preflight.cjs`（先按手册加 @lezer 与已有 playwright-core 到 NODE_PATH） | 0 | Node 24.14.0；36/36 文件；知识 1.11.6 6079 条；两项依赖解析 |
| `node tests/run.cjs`（改动前基线） | 0 | 约 9.6 秒全部通过 |
| `node tests/test_skill_task.mjs` | 0 | 任务状态 |
| `node tests/test_skill_retrieval.mjs` / `test_skill_regressions.mjs` / `test_knowledge.mjs` | 0 | 检索 6079 条；三条旧失败机制 + 诊断 |
| `node tests/test_skill_contract.mjs` | 0 | 条款卡/18 样例/反馈 |
| `node tests/test_skill_pipeline.mjs` | 0 | 修订流程（模拟） |
| `node tests/browser/{assistant,source_editor,skill_diagnostics,js_skill}.cjs` | 各 0 | 阶段一回归 |
| `node tests/browser/skill_task.cjs` | 0 | 新增界面证据，截图见下 |
| `node tests/browser/{workshop,custom_hero,recovery,js_actions,native_lab}.cjs` | 各 0 | 阶段五相关 |
| `node tests/run.cjs --browser`（完整 Node + 全部浏览器套件） | 0 | `PASS 全部选定的检查` |
| `git diff --check` | 0 | 空白/冲突标记检查 |

> 浏览器运行需要本机 Chrome 与可解析的 `playwright-core`；本轮使用已有路径，例如 `NODE_PATH=…\open-design-main\node_modules\.pnpm\playwright-core@1.60.0\node_modules`（未安装新依赖、未改全局配置）。

## 截图 / 日志

- 截图：[更新记录/截图/阶段一-任务证据四段状态.png](截图/阶段一-任务证据四段状态.png)（Chrome 真实页面，工坊新建 JS 技能的四段证据与「回到本次打开时文本」）。
- 全量回归日志：[`tests/run_browser_full.log`](../../../tests/run_browser_full.log)。
- Node / 浏览器逐次命令输出均在本次会话记录与上述日志；第二轮盲测逐场记录仍在 `文档/02-项目管理/外部Agent原创技能盲测/本轮验收/results/`（只读，未改）。

## 未测项 / 已知限制

- 未调用任何付费 API，未验证真实密钥，也未发真实模型生成/修订请求；所有生成端都是既有模拟或注入的确定性函数。因此“真实模型效果”未验证。
- 阶段三的 18 条样例未接入真实浏览器裁判逐条实测；阶段四修订在模块级用确定性 `generate/evaluate` 验证，未接 UI 按钮；视为后续工作（报告中已说明，未把静态/模拟说成实战）。
- 阶段二未重新跑旧题浏览器夹具，只读引用锁定成绩 + Node 检索/诊断测试。
- 全量 `--browser` 覆盖的是既有固定样本套件，不等于任意用户草稿的安全执行保证；完整原生、含 viewAs/subSkill 的技能仍只可保存草稿，必须走原 `approveCode` 的隔离能力检测，不可因 Node 测试通过或生成成功而绑定。
- 回退：删除新增 5 个 workshop 模块（`skill_task.js`、`skill_contract.js`、`skill_examples.js`、`skill_feedback.js`、`skill_pipeline.js`）与新增 5 个测试文件（4 个 test_*.mjs + browser/skill_task.cjs）；还原 `code_editor.js`（新增 import、`.evidence` 行、restore 按钮、update/send/probe/checkLocal 的 task 片段）、`skill_notes.js`（末尾 3 条）、`diagnostics.js`（2 个 report 块）、`tests/run.cjs`（skill_task 列表项）、`tests/test_skill_retrieval.mjs`（4 条断言）以及本轮新增的 5 份报告与 README/近期更新段落。未使用 git reset / 清库操作。
