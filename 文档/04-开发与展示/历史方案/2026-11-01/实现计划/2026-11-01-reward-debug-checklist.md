# 奖励功能：万无一失检查与重建提示词

## 目标
彻底排查「战斗结束后奖励三选一」功能失效（当前症状：连奖励画面都不显示，属回归），找到根因，重建到可用。

## 一、完整流程逐环节追踪（每个环节都必须验证，不要跳过）

1. 战斗胜利 → `battle.js` `ptsCheckResult` 胜利分支设置 `state.rewardPending = { type }`（在 `game.ptsSaveRun()` 之前）
2. `game.over(true)` → 非名「战斗胜利」结算对话框 + 「继续」按钮
3. 点「继续」→ `dialog.close()` + `game.reload()`
4. 页面重载 → 模式 `start()` → `game.ptsLoadRun()` 读存档 → `game.ptsMigrateState(state)`
5. `start()` 判定：`state.pending` 为 null → 走 `game.ptsRenderResume()`
6. `ptsRenderResume` → `renderMap` + 若 `rewardPending` 非空 → `game.ptsShowReward()`
7. `showRewardPanel` → `openScreen("战后奖励")` 建面板 + 渲染三选一
8. 选择/跳过 → 应用 → 清 `rewardPending` → 存档 → `renderMap` 回地图

## 二、逐文件检查清单

### battle.js
- [ ] `ptsCheckResult` 胜利分支：`state.rewardPending = { type: "battle"/"elite" }` 是否在 `game.ptsSaveRun()` 之前赋值？
- [ ] BOSS 分支 `rewardPending` 置 null（通关无奖励）
- [ ] `game.over(true/false)` 正确调用

### pts.js
- [ ] `game.ptsShowReward = showRewardPanel`（挂载正确）
- [ ] `game.ptsShowShop = showShopPanel`
- [ ] `game.ptsMigrateState = migrateState`
- [ ] `game.ptsRenderResume`：`renderMap(s, s.edges)` 后 `if (s.rewardPending) game.ptsShowReward()`
- [ ] `game.addOverDialog` 存 `game._overDialog = dialog`
- [ ] `game.controlOver`：取 `game._overDialog`，加「继续」按钮（`dialog.close()+game.reload()`），并清空 `_overDialog`
- [ ] `start()`：`state.pending` 为 null 时 `game.ptsRenderResume()`；`pending` 非空时进战斗

### reward_ui.js
- [ ] `showRewardPanel`：`_status.ptsState` 非空且 `rewardPending` 非空才继续
- [ ] 空数据防御：`state.deck/skills/heroSkills = ... || []`
- [ ] `opts()` 有 try/catch 兜底
- [ ] `openScreen` 返回的 `body/footer` 正确使用
- [ ] 各子视图（main/recipeV/skillV/doCard/close）逻辑完整

### screen.js
- [ ] `openScreen(title)` 创建 `.pts-screen` + `.panel` 并 `appendChild(document.body)`
- [ ] 返回 `{ root, body, footer, close }`，`body` 指向 `.body`、`footer` 指向 `.footer`
- [ ] z-index 足够高（99999），面板绝对定位居中
- [ ] `.body>button` 整行、`.card` 布局正常

### reward.js
- [ ] `rewardOptions(state, type)` 返回 4 项结构 `[{recipe},{skill},{card},{skip}]`
- [ ] `recipeCandidates(deck, tier)` / `skillCandidates(...)` 逻辑正确（已有 test_reward 覆盖）

## 三、失败点排查（按概率排序）

1. **「继续」按钮不工作/不显示** → 卡在「战斗胜利」结算框，永远进不了奖励（最可疑，刚改过）
2. `game.reload()` 后 `rewardPending` 丢失/被清 → 重载后不进奖励
3. `showRewardPanel` 抛 JS 异常 → 面板不渲染
4. z-index / 定位 → 面板被遮挡
5. `rewardOptions` 数据为空/异常 → 面板空

## 四、诊断手段（加日志定位断裂点）

在关键点加 `console.log("[pts:reward] ...")`，让用户在游戏控制台报告输出：
- ptsCheckResult 胜利分支 → 打 rewardPending 值
- ptsRenderResume → 打 rewardPending 是否非空
- showRewardPanel 开头 → 打「进入」标记
- openScreen → 打「面板已建」
- game.controlOver / addOverDialog → 打「继续按钮已加」

## 五、验证（完成后逐条手测）

1. 胜利 → 结算框出现「继续」→ 点继续 → 回到地图且弹出奖励面板
2. 奖励面板三个选项（改牌/技能/加牌）+ 跳过，居中、整行、可点击
3. 选改牌 → 逐组 4→1、火杀/雷杀二选一、到 3 组自动收
4. 选技能 → 入列、下一场战斗生效
5. 加牌/跳过 → 面板关、回地图、HUD 刷新
