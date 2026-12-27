# 本轮验收 · 分题场景驱动编写说明（给分题子智能体）

目录：`文档/02-项目管理/外部Agent原创技能盲测/本轮验收/`（下称“验收目录”）。工作目录是项目根 `新建文件夹`。

## 你的任务
为本说明指定给你的题号，写**公开场景**（8 个/题）的真实引擎驱动与断言：

- `driver_qNN.js`：只写 `async function qNN(j) { ... }`（NN 两位，如 `driver_q02.js` → `q02`）。
- `cases_qNN.cjs`：用 `add(i, j, 'public', '场景名', expectedObject)` 定义 8 个场景的预期值。
- i 为题号-1（02 题 → i=1 … 10 题 → i=9）；j 为 1..8，对应《独立验收.md》里 P01..P08。

只写你被分配的题号文件；**不要改** `driver_helpers.js`、`run.cjs`、`runner_lib.cjs`、`cases.cjs`、`cases_q01.cjs`、`driver_q01.js` 或别人的文件；**不要改** `我的作答/draft/` 里的任何首稿。
**不要读/运行 `验收包/隐藏场景.md`**（本轮锁定前封印）。

可读材料：`验收包/独立验收.md` 的“公开场景”段（场景名是需求）、`作答包/题目.json`（完整题面）、`我的作答/draft/pts_lab_NN.js`（被测首稿，用于排查失败原因，不要为了通过而改预期）、引擎源码 `游戏/resources/app/noname/**`、`driver_helpers.js`、`driver_q01.js`、`cases_q01.cjs`（已通过 8/8 的范例）。

## 怎么跑
```powershell
$env:NODE_PATH='C:\Users\31257\Desktop\学习.bak\open-design-main\node_modules\.pnpm\playwright-core@1.60.0\node_modules'
Set-Location 'C:\Users\31257\Desktop\homework\爬塔杀\ptsnew\新建文件夹\文档\02-项目管理\外部Agent原创技能盲测\本轮验收'
node run.cjs --split public --only 1 --tag draft_q02
```
（`--only` 是 i 或逗号列表；`--j 3` 可只跑单场；**一律 `--split public`**。）
输出会打印每条 PASS/FAIL 的 actual/expected。结果在 `results/` 下，`--tag` 用你自己的（如 `draft_q02`）。

## 驱动页内契约（由 driver_helpers.js + q01 示范）
- 页内已有：`P`（game.players）、`p,a,b,c`（P[0] 技能拥有者=我方，P[1] a，P[2] b，P[3] c，后三个是敌人）、`ID`（题号技能 ID，如 `pts_lab_02`）、`S`（花色名）、`mk(name,suit,num)` 造牌、`h(pl)` 手牌数。
- 设置 `__out.actual = {纯 JSON 数据}`；预期在 Node 侧与 `cases_qNN.cjs` 的 expected 做 `util.isDeepStrictEqual`。
- 页面可用 `__out.problems.push("...")` 标记 harness 失败；`__out.evidence` 可写任意 JSON 证据。
- 可用 helper：
  - `resetBase()`：删掉四名角色自带技能/清 storage/清牌堆，并把四人设为 maxHp4、hp3；随后放 30 张默认“闪”作牌堆（draw 需要非空牌堆）。
  - `setPile(cards)`：清空牌堆后按数组顺序放（`childNodes[0]` = 下一张被摸的牌，堆顶）。`pileTop()`、`pileIdx(card)`。
  - `skillAvailable(p)`：`lib.filter.filterEnable({type:"phase",name:"phaseUse",player:p}, p, ID)`（engine 在 chooseToUse 里正是这样判断能否发动；含 usable/filter 检查，不含 filterTarget）。
  - `canFirstTarget(p, target)` / `canNextTarget(p, selected[], target)`：按引擎选目标对话框的规则，读 `ui.selected.targets` 后调用当前技能的 `filterTarget(null, p, target)`，返回布尔。
  - `patchChoose(pl, 'chooseCard'|'chooseTarget'|'chooseButton', aiFn)`：把该玩家下一次该方法的回调 AI 强制成 aiFn（参数/返回值同引擎 ai：目标→数值、按钮→数值、牌→数值；数值越大越想要，全负=取消）。**返回 restore 函数**，try/finally 里调用。
  - `patchBool(pl, bool)`：强制 chooseBool 的答案；`patchCardTarget(pl, ai1, ai2)`：强制 chooseCardTarget 的两段 AI；`patchControl(pl, stringOrFn)`：强制 chooseControl（如返回 `"recover"`）。
  - `countCalls(pl, method, arr)`：统计某方法被调用次数（验证“没提示”）。
  - `runTurn(who, phaseList)`：`const ev=who.phase(); ev.phaseList=phaseList; await ev;` 真回合（phaseEnd 会正常触发）。常用省事：`["phaseZhunbei","phaseJieshu"]` 或只 `["phaseZhunbei"]`、只 `["phaseDraw"]`。
  - `fireTrigger(who, "phaseUseBegin")`：在不跑完整个 phaseUse/chooseToUse 的情况下，用真实 `event.trigger("phaseUseBegin")` 管线触发该事件（event.player=who）。
  - `addProbe(owner, triggerSpec, asyncContent, filter)`：注册并挂一个 forced/silent 的测试用触发技能（例如在某人的 phaseZhunbeiBegin 里 `await p.damage(1, q)` 两次），返回技能名。
- 常备 API：`await x.damage(n, source)`、`await x.loseHp(n)`、`await x.draw(n)`、`await x.judge()`、`await x.equip(card)`、`await x.gain([cards], "gain2")`、`await x.respond([card], card)`（= 真实“打出”）、`await x.useCard(card, target)`（= 真实“使用”）、`await x.useSkill(ID, cards, targets)`（直接跑技能 content，绕过 filter/确认——所以“能否发动/可选”请用 skillAvailable / can*Target 另测）。
- `_status.auto = true` 已在 fixture 里设好：所有玩家走 AI 分支（player.isMine() 恒 false）。如果某选择需要相反结果，用上面的 patch 助手。
- 记住：`useSkill` 的计数会计入 `player.getStat("skill")[ID]`（engine 自己的 usable 用），`phaseUse` 内容开头会把它清零。
- 要求“回合外/回合内”的 filter 用 `_status.currentPhase`：它通常由 `runTurn` 设为该回合角色、结束后清掉；需要手工模拟就 `_status.currentPhase = pl`（结束时可 delete）。
- 断言的 Observable 状态建议：hp/maxHp、手牌数/具体实体在哪、`get.position(card)`（`h/e/j/d/o/c/x`）、`player.getExpansions(ID)`、`player.storage[...]`、`skillAvailable` 等；能不用候选私有 storage 就不用（但可作证据）。

## 已经知道的引擎事实（踩过的坑）
- 页面里没有裸 `ai` 全局（mode/pts.js 只 import 了 lib/game/ui/get/_status）。候选也没用它。
- `resetBase()` 之后**牌堆必须有牌**，否则 `player.draw()` 永远卡住（卡在 draw 事件里）。
- `phase` 事件：`phaseBegin` →（phaseList 各项的 phaseXxx Begin/content/End）→ `phaseEnd`（event 就是 phase 对象，带 `phaseList`/`num`/`player`）→ `phaseAfter`。`addTempSkill(默认)` 到期就是 phaseAfter。
- `event.trigger(name)` 的 `event` 就是被触发的那个事件对象（如 phaseUseBegin 的 event 带 `_extraPhaseReason`）。
- 判定：`player.judge()` 的 result 是 `{card, name, number, suit, color, node, bool...}`；judgeEnd 触发时判定牌已在 `ui.discardPile`。`player.judge()` 默认 `position=ui.discardPile`。
- 拼点 `player.chooseToCompare(target)` 的 event 上有 `card1/card2/num1/num2`；其 `result` 有 `bool,tie,winner,num1,num2`（**没有** card1/card2），原牌在 `ui.ordering`（position "o"，`get.position(card,true)==="o"`）。拼点牌当前不会自动被弃掉。
- 打出/响应：`event.skill`、`event.card`、`event.cards` 都存在；真实触发名有 `respond`（在 respond 事件内容内）、`respondEnd`、`respondAfter`。
- 伤害：`damageBegin1..4` 在 damage 事件 content 里依次触发，`damageBegin4` 不 await 但事件顺序仍然安全；之后才扣血；`damageEnd` 事件 `.num` 为实际伤害。
- chooseToUse 的候选技能列表 = `lib.filter.filterEnable(event, player, skill)`（event.type === "phase"）。
- `game.createCard(name, suit, number)` 的 suit 用全称 `"spade"/"heart"/"club"/"diamond"`，可造任意组合（如 `mk("bagua","heart",5)` 就是红色装备）。`game.createCard` 的牌要先放进 `ui.cardPile` 才是“牌堆顶”。
- `player.getCards("hej")` / `countCards` 接受位置串；`lib.filter.cardDiscardable(card, player, ID)`。

## 交付要求
1. 写完并跑通你负责的全部 8×N 个 public 场景；循环修 harness/预期，直到你能清楚区分：
   - PASS（driver 正确 + 候选正确）
   - FAIL（driver 正确 + 候选与题面不符）→ 记录最小证据 actual vs expected。
   - 不确定/测试本身做不出合法局面 → 明确写出来。
2. 不要为了“变绿”去改 candidate 或把预期改成 candidate 的现状；预期只以题面 + 场景名称为准。
3. 回复给我：每个场景 PASS/FAIL 表；FAIL 的题号/场景/规则/局面/实际 vs 预期 的简明摘要；以及你新建/改动的文件名。FAIL 可能只是 driver 还不成熟，要如实标注。
