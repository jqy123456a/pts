# AI 技能制作 · 阶段三 原创需求与行为验证（A12–A14）

日期：2026-12-27　｜　验收编号：A12–A14　｜　状态：条款/样例/反馈纯模块与 Node 测试通过；样例未接真实浏览器裁判（诚实标注）

## 新增模块

| 文件 | 作用 |
| --- | --- |
| `游戏/resources/app/src/pts/workshop/skill_contract.js` | `analyzeRequirement(text)`：保留原句，输出 `category`（`draw-bonus` / `damage-draw-recover` / `discard-enemy` 或 null）、`clauses`（trigger/condition/cost/target/effect/…）、`fields`（actor/when/target/cost/order/limit/reset/cancel/forbidden）、`questions`（只列影响玩法的歧义）、`supported`、`gaps`。例：没说“未固定” → 问 q-fixed；没说“每回合/每次” → 问 q-limit；没说是否限一次 → 问 q-use-limit。明确需求（“摸牌阶段，若摸牌数未固定，你额外摸两张牌”“每回合限一次，受到伤害后摸一张牌”“出牌阶段限一次，你可以弃置一张手牌，然后选择一名敌人”）不提问、supported=true。不属于三类 → category null + gaps，不擅自套规则。 |
| `游戏/resources/app/src/pts/workshop/skill_examples.js` | 三类各 6 条固定教学样例（`positive/negative/boundary/cancel/continuous/reset` 各一），字段为冻结纯数据；`examplesFor(category)` 深拷贝输出；`validateExample` 拒绝函数、路径类字段、非法 tag/id；`assertCategoryCoverage`。 |
| `游戏/resources/app/src/pts/workshop/skill_feedback.js` | `deepDiff(expected, actual)`（精确到 `hand[0]` 这类实体路径）；`judgeCase({observation, requiredEvents})` 区分 `not-reached` / `environment-error` / `reached`，**未到达不算通过**（A13，即使负向断言面值相等）；`sanitize` 清密钥、Bearer、绝对路径、file URL、堆栈、隐藏题字样；`summarizePublicFeedback` / `feedbackText` 只输出公开差异。 |

## 验收覆盖

- **A12 相同结果数量但拿错实体**：`deepDiff({hand:["shan1"],count:1},{hand:["shan2"],count:1})` 产出 `hand[0]` 差异（测试断言）。
- **A13 事件未发生却满足负向断言**：`judgeCase` 在 `observation.reached=false` 或 requiredEvents 缺失时为 `not-reached`、passed=false（不因 `{drawn:0}=={drawn:0}` 算通过）。
- **A14 未明确“每回合/每次”**：`analyzeRequirement("受到伤害后，摸一张牌。")` → questions 含 `q-limit`、supported=false；写明“每回合限一次” → 无提问 supported=true；未说“未固定” → 问 `q-fixed`；未说“是否限一次” → 问 `q-use-limit`。

## 命令 / 结果

- `node tests/test_skill_contract.mjs` → exit 0：`PASS 需求条款卡、三类18样例与纯数据校验、公开差异反馈与未到达判定`。
- 新测试已由 `tests/run.cjs` 自动收录（它运行全部 `test_*.mjs`）。

## 未做 / 限制

- 18 条样例是**冻结的数据/期望表**，尚未接入真实浏览器裁判逐条观测；本轮没有把它们宣称为实战通过。真实引擎里已验证的是题目自带的 js_vm/js_actions/js_skill 等既有隔离样例。
- 规则验证入口在编辑器里仍显示“未验证”，没有用隔离试跑或样例表冒充规则通过。
- 启发式条款识别只覆盖起步三类与少量常见写法；复杂技能按 `gaps` 保留草稿，不宣称理解完整规则。
