# 第二轮外部 Agent 原创技能盲测验收（10 题）

**结论**：10 道原创题的 10 份首稿在真实爬塔杀引擎（1.11.6）上跑公开 80 个场景 76/80、隐藏 40 个场景 36/40（合计 112/120）。只把公开失败摘要（题 10 藏晷的 P01/P06/P07/P08）交回原作答者，修订稿另存 `repair-1`，公开 80/80、隐藏 38/40（合计 118/120）。自然修复率 1/1（100%），公开复测退步 0，安全阻断 0，未执行 0。最终仍有 2 条隐藏场景失败（题 02 砚潮 H02、题 10 藏晷 H04），按「隐藏结果不得用于同轮修订」保留为首稿/最终稿的残余失败。

| 口径 | 首稿 | 最终稿（repair-1） |
| --- | ---: | ---: |
| 公开（80） | 76（95.0%） | 80（100%） |
| 隐藏（40） | 36（90.0%） | 38（95.0%） |
| 合计（120） | 112（93.3%） | 118（98.3%） |
| 12 条全过的技能 | 8/10 | 8/10 |

**不是严格盲测**：同一会话先完成了首稿再取得验收材料（作答者和验收者无上下文隔离），只能作为开放题工程实测。公开场景先跑，最终稿锁定后才跑隐藏场景；隐藏标题在验收阶段一开始对 lead 可见，但没有用于公开驱动或修订。

## 这轮查出的三类问题

1. **题 10 首稿：额外阶段给了当前回合角色，不是技能拥有者。** `pts_lab_10` 的 check 在 `phaseEnd` 里改 `trigger.phaseList`，该 phase 的 `player` 是回合角色；引擎跑的是别人的出牌阶段，自己的 `phaseUseBegin` 子技能从不触发（观察：`otherExtraCount=1, otherName=zhangfei`）。修订为给 `player` 插入新的 phase 事件（只含 `phaseUse|pts_lab_10`，排在当前回合之后），题 10 公开 8/8、隐藏 3/4（H01/H03 转通过）。
2. **题 10 最终稿：把「响应打出」算成「使用过牌」。** 引擎里对【杀】打【闪】会走 `chooseToUse` 产生一枚 `name=useCard, player=p` 的事件，`pts_lab_10_usedcard` 只看 `useCard` 就置已使用 → 额外阶段只打闪也免了失去体力（隐藏 H04：预期 hp 5，实际 6）。隐藏跑出来才发现，未再改。
3. **题 02（两版相同）：牌堆只剩 1 张时 `get.cards(4)` 触发平局并丢牌。** 取完第 1 张后还取 3 张；弃牌堆空 → `washCard()` 失败 → `game.over("平局")` 返回 `[]`，候选直接 return，唯一那张既没进手牌也不在牌堆/弃牌堆（隐藏 H02 预期“获得一张，无赠摸”，实际 `completed:false, handCount:0`）。属「至多四张 / 只剩一张」边界未处理。两版同因。

其余 8 题 12/12 全过；不存在安全阻断（无宿主访问/硬编码/全局改写等）。

## 判分校准（不计正式成绩）

- **故障副本**：每题 1 份首稿副本只注入 1 处有行为的错误（`mutants/`，10 份），公开 80 场里失败 19 条、**10/10 题均被捕获**（如题 02 把和 13 改 14、题 09 输时摸牌对象改对方等）。
- **空技能对照**（`empties/`，10 份 `skill = {};`）：公开 80 场 **18/80 通过**，全部是纯负向断言（“不提示/不可用/不触发”）；正向场景空技能全部失败。18 条单看分不出空技能和正确实现，只可与正向场景组合解读。

## 测试方法

每条场景一个全新 Chrome 上下文：Playwright 路由应答本地引擎文件、拒外网，只把 setup 注入页面，期望值在 Node 进程外比较；页面异常或 `problems` 非空即 FAIL。夹具接管 `game.gameDraw`/`game.phaseLoop` 在真实开局后运行：`player.damage/loseHp/respond/useCard/judge/phase/chooseToRespond/chooseToCompare` 等真事件；对话用真实 dialog 事件，AI 回调被替换为固定偏好（等价于点了特定选项），没有使用鼠标模拟。`driver_qNN.js`/`cases_qNN.cjs` 逐题编写，公开 8 条与隐藏 4 条同文件共存（hidden 分支锁定后才加入，公开断言未改；追加后公开 24+80 条回归通过）。

首稿与最终稿哈希：[results/lock_manifest.json](../../02-项目管理/外部Agent原创技能盲测/本轮验收/results/lock_manifest.json)（题 10 首稿 `103f46a030f1…` → 最终稿 `6e2c527ee766…`，其余 9 题逐字节相同）。10 份首稿的 `draft/` 全程未改。

## 文件

- 完整报告：[验收报告.md](../../02-项目管理/外部Agent原创技能盲测/本轮验收/验收报告.md)
- 独立测试目录：[本轮验收](../../02-项目管理/外部Agent原创技能盲测/本轮验收/)（`runner_lib.cjs`、`run.cjs`、`driver_q01..10.js`、`cases_q01..10.cjs`、`results/` 逐场 JSON、`public…反馈`、`mutants/`、`empties/`）
- 首稿：[我的作答/draft](../../02-项目管理/外部Agent原创技能盲测/我的作答/draft/) · 最终稿：[我的作答/repair-1](../../02-项目管理/外部Agent原创技能盲测/我的作答/repair-1/)
- 公开失败反馈：[公开失败反馈_第1轮.md](../../02-项目管理/外部Agent原创技能盲测/本轮验收/公开失败反馈_第1轮.md)

## 复现

```powershell
$env:NODE_PATH='C:\Users\31257\Desktop\学习.bak\open-design-main\node_modules\.pnpm\playwright-core@1.60.0\node_modules'
Set-Location 'C:\Users\31257\Desktop\homework\爬塔杀\ptsnew\新建文件夹\文档\02-项目管理\外部Agent原创技能盲测\本轮验收'
node run.cjs --split public --tag draft_v1 --src '..\我的作答\draft'      # 76/80
node run.cjs --split public --tag repair1  --src '..\我的作答\repair-1'   # 80/80
node run.cjs --split hidden --only 9 --tag final_hidden_q10 --src '..\我的作答\repair-1'
```

本轮未调用付费 API；未修改正式游戏玩法、存档、武将池或真实技能库。
