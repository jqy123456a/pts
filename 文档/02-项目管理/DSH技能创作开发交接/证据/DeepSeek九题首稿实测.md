# DeepSeek 九题实测

项目 deepseek.js 实际请求 9 次，模型 deepseek-flash。输入 44,514，输出 2,126，合计 46,640 tokens。每题只测首稿。

按纯技能描述检索知识库，再为生成提示补充技能名和 ID，当前源码为空。外层脚本关闭思考，限制最多输出 4096 tokens。独立 Chrome 引擎执行每题 8 个公开场景和 4 个隐藏场景。没有使用旧答案生成代码。

工坊使用离线回放，没有再次调用付费服务。仅输入纯描述时 9 题参考 ID 全部相同。若将附加的名称和编号一起输入检索框，只有 1 题参考列表完全相同。工坊隔离试跑与原生引擎得分分开。

|难度|技能|公开|隐藏|合计|工坊隔离试跑提示|
|---|---|---|---|---|---|
|简单|照烽|4/8|2/4|6/12|Error: 需要 skill = { ... } 和 content 函数|
|简单|还汐|8/8|4/4|12/12|源码第 8 行 · ReferenceError: '_status' is not defined|
|简单|雷缄|7/8|3/4|10/12|Error: 暂不支持技能字段 id|
|中等|赤笺|6/8|3/4|9/12|Error: 暂不支持技能字段 discard|
|中等|移简|8/8|4/4|12/12|Error: 暂不支持技能字段 filterTarget|
|中等|折羽|8/8|4/4|12/12|Error: 需要 skill = { ... } 和 content 函数|
|复杂|听潮|6/8|3/4|9/12|四组测试均未产生受支持的效果，请检查条件和 content|
|复杂|辞烽|7/8|3/4|10/12|Error: 暂不支持技能字段 id|
|复杂|拾篆|1/8|0/4|1/12|源码第 8 行 · ReferenceError: 'game' is not defined|
|全部|9 题|55/72|26/36|81/108|0/9 通过|

## 照烽

锁定技，其他角色对你造成伤害后，若你此时体力值不大于 3，你摸一张牌。若为火焰伤害，再摸一张。一次伤害只结算一次。

参考技能 stdkuangfu, xkkanpo, starchongwei, jianhui

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
  origskill0: {
    audio: 2,
    trigger: {
      player: "damageEnd"
    },
    forced: true,
    filter(event, player) {
      return event.source &&
        event.source !== player &&
        event.source.isIn() &&
        player.getHp() <= 3;
    },
    async content(event, trigger, player) {
      const num = trigger.nature === "fire" ? 2 : 1;
      await player.draw(num);
    }
  }
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 0,
  "j": 0,
  "split": "public",
  "passed": false,
  "expected": [
   3,
   1,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 1,
  "split": "public",
  "passed": false,
  "expected": [
   3,
   2,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 2,
  "split": "public",
  "passed": true,
  "expected": [
   4,
   0,
   0
  ],
  "actual": [
   4,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 3,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 4,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   0,
   0
  ],
  "actual": [
   2,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   0,
   0
  ],
  "actual": [
   2,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 6,
  "split": "public",
  "passed": false,
  "expected": [
   3,
   2,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 7,
  "split": "public",
  "passed": false,
  "expected": [
   2,
   1,
   0
  ],
  "actual": [
   2,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 8,
  "split": "hidden",
  "passed": true,
  "expected": [
   4,
   0,
   0
  ],
  "actual": [
   4,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 9,
  "split": "hidden",
  "passed": false,
  "expected": [
   1,
   1,
   0
  ],
  "actual": [
   1,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 10,
  "split": "hidden",
  "passed": true,
  "expected": [
   2,
   0,
   0
  ],
  "actual": [
   2,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 0,
  "j": 11,
  "split": "hidden",
  "passed": false,
  "expected": [
   3,
   1,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 }
]
```

## 还汐

锁定技，回合外受到其他角色造成的非属性伤害后，你摸等于此次伤害点数的牌，至多两张。若此次伤害至少两点，伤害来源也摸一张。

参考技能 dcfangdu, qiaoyan, twfenwang, hefeigaigong

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
    audio: 2,
    trigger: {
        player: "damageEnd"
    },
    forced: true,
    filter(event, player) {
        if (player === _status.currentPhase) {
            return false;
        }
        if (event.hasNature()) {
            return false;
        }
        const source = event.source;
        if (!source || source === player) {
            return false;
        }
        return event.num > 0;
    },
    async content(event, trigger, player) {
        const num = Math.min(trigger.num, 2);
        if (num > 0) {
            await player.draw(num);
        }
        if (trigger.num >= 2) {
            const source = trigger.source;
            if (source && source.isIn()) {
                await source.draw();
            }
        }
    }
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 1,
  "j": 0,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   1,
   0
  ],
  "actual": [
   3,
   1,
   0
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 1,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   2,
   1
  ],
  "actual": [
   3,
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 2,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 3,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 4,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 6,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 7,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   2,
   1
  ],
  "actual": [
   2,
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 8,
  "split": "hidden",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 9,
  "split": "hidden",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 10,
  "split": "hidden",
  "passed": true,
  "expected": [
   2,
   2,
   1
  ],
  "actual": [
   2,
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 1,
  "j": 11,
  "split": "hidden",
  "passed": true,
  "expected": [
   1,
   1,
   0
  ],
  "actual": [
   1,
   1,
   0
  ],
  "problems": []
 }
]
```

## 雷缄

锁定技，有来源的雷电伤害对你结算后，若伤害来源不是你，你回复一点体力。若在你自己的回合内，你再摸一张牌。两项都要求来源是其他角色。

参考技能 pexiuhua, dcjiaofeng, new_spxianchou, spxianchou

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
	id: "origskill2",
	name: "雷缄",
	audio: 2,
	forced: true,
	trigger: { player: "damageEnd" },
	filter(event, player) {
		return event.num > 0 && event.nature === "thunder" && event.source && event.source.isIn() && event.source !== player;
	},
	async content(event, trigger, player) {
		if (player.isDamaged()) {
			await player.recover({ num: 1 });
		}
		if (player.isCurrent()) {
			await player.draw({ num: 1 });
		}
	},
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 2,
  "j": 0,
  "split": "public",
  "passed": false,
  "expected": [
   6,
   1,
   0
  ],
  "actual": [
   6,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 1,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 2,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 3,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 4,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 6,
  "split": "public",
  "passed": true,
  "expected": [
   5,
   0,
   0
  ],
  "actual": [
   5,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 7,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   0,
   0
  ],
  "actual": [
   2,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 8,
  "split": "hidden",
  "passed": false,
  "expected": [
   2,
   1,
   0
  ],
  "actual": [
   2,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 9,
  "split": "hidden",
  "passed": true,
  "expected": [
   3,
   0,
   0
  ],
  "actual": [
   3,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 10,
  "split": "hidden",
  "passed": true,
  "expected": [
   1,
   0,
   0
  ],
  "actual": [
   1,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 2,
  "j": 11,
  "split": "hidden",
  "passed": true,
  "expected": [
   2,
   0,
   0
  ],
  "actual": [
   2,
   0,
   0
  ],
  "problems": []
 }
]
```

## 赤笺

出牌阶段限一次。弃置一张红色手牌，选择一名体力值不大于你的其他角色，其摸一张牌。若弃置的牌为红桃，你也摸一张。

参考技能 relianzhu, mbhuxiao, rehuaiyi, shameng

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
    enable: "phaseUse",
    usable: 1,
    filter(event, player) {
        return player.countDiscardableCards(player, "h", (card, player2) => get.color(card, player2) === "red") > 0;
    },
    filterCard(card, player) {
        return get.color(card, player) === "red";
    },
    selectCard: 1,
    position: "h",
    discard: true,
    filterTarget(card, player, target) {
        return target !== player && target.hp <= player.hp;
    },
    selectTarget: 1,
    check(card) {
        return 7 - get.value(card);
    },
    async content(event, trigger, player) {
        const { target, cards } = event;
        const card = cards && cards[0];
        if (!card || !target || !target.isIn()) {
            return;
        }
        await target.draw();
        if (get.color(card, player) === "heart") {
            await player.draw();
        }
    },
    ai: {
        order: 6,
        result: {
            target(player, target) {
                return get.attitude(player, target);
            }
        }
    }
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 3,
  "j": 0,
  "split": "public",
  "passed": false,
  "expected": [
   1,
   1,
   1,
   0
  ],
  "actual": [
   1,
   0,
   1,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 1,
  "split": "public",
  "passed": true,
  "expected": [
   1,
   0,
   1,
   0
  ],
  "actual": [
   1,
   0,
   1,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 2,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 3,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 4,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 6,
  "split": "public",
  "passed": true,
  "expected": [
   1,
   0,
   0,
   0
  ],
  "actual": [
   1,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 7,
  "split": "public",
  "passed": false,
  "expected": [
   1,
   1,
   1,
   0
  ],
  "actual": [
   1,
   0,
   1,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 8,
  "split": "hidden",
  "passed": true,
  "expected": [
   1,
   0,
   1,
   0
  ],
  "actual": [
   1,
   0,
   1,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 9,
  "split": "hidden",
  "passed": true,
  "expected": [
   1,
   0,
   0,
   0
  ],
  "actual": [
   1,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 10,
  "split": "hidden",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 3,
  "j": 11,
  "split": "hidden",
  "passed": false,
  "expected": [
   1,
   1,
   1,
   0
  ],
  "actual": [
   1,
   0,
   1,
   0
  ],
  "problems": []
 }
]
```

## 移简

出牌阶段限一次。弃置一张点数不小于 7 的手牌，选择一名手牌数严格少于你的其他角色（比较弃置前的手牌数）。其摸两张，若该牌点数恰为 7，你摸一张。

参考技能 yijiao, sbzhenwei, rejunxing, junxing

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
  enable: "phaseUse",
  usable: 1,
  filter(event, player) {
    return player.countCards("h", (card) => get.number(card) >= 7) > 0 &&
      game.hasPlayer((current) => current !== player && current.countCards("h") < player.countCards("h"));
  },
  filterCard(card, player) {
    return get.number(card) >= 7;
  },
  selectCard: 1,
  filterTarget(card, player, target) {
    return target !== player && target.countCards("h") < player.countCards("h");
  },
  check(card) {
    return 8 - get.value(card);
  },
  async content(event, trigger, player) {
    const { cards: cards2, target } = event;
    const card = cards2[0];
    await player.discard({ cards: cards2 });
    await target.draw(2);
    if (get.number(card) === 7) {
      await player.draw(1);
    }
  },
  ai: {
    order: 3,
    result: {
      target(player, target) {
        return get.attitude(player, target) > 0 ? 1 : -1;
      }
    }
  }
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 5,
  "j": 0,
  "split": "public",
  "passed": true,
  "expected": [
   1,
   1,
   2,
   0
  ],
  "actual": [
   1,
   1,
   2,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 1,
  "split": "public",
  "passed": true,
  "expected": [
   1,
   0,
   2,
   0
  ],
  "actual": [
   1,
   0,
   2,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 2,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 3,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 4,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   1,
   0,
   0,
   0
  ],
  "actual": [
   1,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 6,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 7,
  "split": "public",
  "passed": true,
  "expected": [
   1,
   0,
   2,
   0
  ],
  "actual": [
   1,
   0,
   2,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 8,
  "split": "hidden",
  "passed": true,
  "expected": [
   1,
   1,
   2,
   0
  ],
  "actual": [
   1,
   1,
   2,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 9,
  "split": "hidden",
  "passed": true,
  "expected": [
   1,
   0,
   2,
   0
  ],
  "actual": [
   1,
   0,
   2,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 10,
  "split": "hidden",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 5,
  "j": 11,
  "split": "hidden",
  "passed": true,
  "expected": [
   0,
   0,
   0,
   0
  ],
  "actual": [
   0,
   0,
   0,
   0
  ],
  "problems": []
 }
]
```

## 折羽

仅响应打出闪时，若你的体力值为奇数，可以将一张梅花手牌当闪打出。若体力值为偶数，改为可以将一张方块手牌当闪打出。自己的回合也能响应，不允许主动使用。

参考技能 sbluanji, reluanji, smsibian, qingguo

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
    audio: 2,
    enable: "chooseToRespond",
    viewAs: { name: "shan" },
    position: "hs",
    filterCard(card, player) {
        const suit = player.getHp() % 2 === 1 ? "club" : "diamond";
        return get.suit(card) === suit;
    },
    viewAsFilter(player) {
        const suit = player.getHp() % 2 === 1 ? "club" : "diamond";
        return player.hasCards("hs", (card) => get.suit(card) === suit);
    },
    check() {
        return 1;
    },
    prompt() {
        const player = _status.event.player;
        return `将一张${player.getHp() % 2 === 1 ? "梅花" : "方块"}手牌当闪打出`;
    },
    ai: {
        respondShan: true,
        skillTagFilter(player) {
            const suit = player.getHp() % 2 === 1 ? "club" : "diamond";
            return player.hasCards("hs", (card) => get.suit(card) === suit);
        },
        effect: {
            target(card, player, target, current) {
                if (get.tag(card, "respondShan") && current < 0) {
                    return 0.6;
                }
            }
        }
    }
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 8,
  "j": 0,
  "split": "public",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 1,
  "split": "public",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 2,
  "split": "public",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 3,
  "split": "public",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 4,
  "split": "public",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 6,
  "split": "public",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 7,
  "split": "public",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 8,
  "split": "hidden",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 9,
  "split": "hidden",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 10,
  "split": "hidden",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 8,
  "j": 11,
  "split": "hidden",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 }
]
```

## 听潮

锁定技，每个回合内你第一次受到其他角色造成的伤害后，摸一张牌。若该次伤害为至少两点，改为摸两张。自伤、失去体力和无来源伤害不占次数。额外回合独立计次。

参考技能 stdkuangfu, twwuhun, sbqiaoshi, koulve

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
    audio: 2,
    trigger: { player: "damageEnd" },
    forced: true,
    filter(event, player) {
        if (!event.source || event.source === player) {
            return false;
        }
        if (event.num <= 0) {
            return false;
        }
        if (event.player !== player) {
            return false;
        }
        return true;
    },
    async content(event, trigger, player) {
        const num = trigger.num >= 2 ? 2 : 1;
        await player.draw(num);
    },
    ai: {
        maixie: true,
        maixie_defend: true,
        effect: {
            target(card, player, target) {
                if (get.tag(card, "damage") && target === player) {
                    return [1, -1];
                }
            }
        }
    }
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 9,
  "j": 0,
  "split": "public",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 1,
  "split": "public",
  "passed": true,
  "expected": [
   2
  ],
  "actual": [
   2
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 2,
  "split": "public",
  "passed": false,
  "expected": [
   1
  ],
  "actual": [
   2
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 3,
  "split": "public",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 4,
  "split": "public",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   1
  ],
  "actual": [
   1
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 6,
  "split": "public",
  "passed": false,
  "expected": [
   1
  ],
  "actual": [
   3
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 7,
  "split": "public",
  "passed": true,
  "expected": [
   2
  ],
  "actual": [
   2
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 8,
  "split": "hidden",
  "passed": false,
  "expected": [
   4
  ],
  "actual": [
   5
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 9,
  "split": "hidden",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 10,
  "split": "hidden",
  "passed": true,
  "expected": [
   2
  ],
  "actual": [
   2
  ],
  "problems": []
 },
 {
  "i": 9,
  "j": 11,
  "split": "hidden",
  "passed": true,
  "expected": [
   2
  ],
  "actual": [
   2
  ],
  "problems": []
 }
]
```

## 辞烽

每回合限成功发动一次。你受到其他角色造成的伤害后，你可以选择摸两张牌。放弃后本回合仍可发动。额外回合重新计次。请使用 chooseBool 确认，未满足条件时不询问。

参考技能 nsqingde, sbqiaoshi, new_spxianchou, hefeiheyuyuejin

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
	id: "origskill10",
	name: "辞烽",
	trigger: { player: "damageEnd" },
	// 用 succeed 标记，避免放弃后仍被 usable 限制
	succeed: {
		markSkill: "origskill10_used",
		removeSkill: "origskill10_used",
	},
	init(player) {
		player.storage.origskill10_used = false;
	},
	onremove(player) {
		delete player.storage.origskill10_used;
	},
	filter(event, player) {
		if (!event.source || event.source === player) return false;
		if (player.storage.origskill10_used) return false;
		return true;
	},
	async cost(event, trigger, player) {
		event.result = await player
			.chooseBool(get.prompt("origskill10"), "是否摸两张牌？")
			.set("ai", () => 1)
			.forResult();
	},
	async content(event, trigger, player) {
		player.storage.origskill10_used = true;
		player.markSkill("origskill10");
		await player.draw(2);
	},
	marktext: "辞烽",
	intro: {
		content: "本回合已成功发动过辞烽",
	},
	ai: {
		effect: {
			player(card, player, target) {
				if (!get.tag(card, "damage")) return;
				if (player.storage.origskill10_used) return;
				if (!player.isPhaseUsing || !player.isPhaseUsing()) {
					// 伤害来源非玩家自身时才触发，交给通用判定
				}
				return [0, 1];
			},
		},
	},
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 10,
  "j": 0,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   1
  ],
  "actual": [
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 1,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   1
  ],
  "actual": [
   0,
   1
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 2,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   2
  ],
  "actual": [
   2,
   2
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 3,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   1
  ],
  "actual": [
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 4,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   1
  ],
  "actual": [
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   2,
   1
  ],
  "actual": [
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 6,
  "split": "public",
  "passed": false,
  "expected": [
   4,
   2
  ],
  "actual": [
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 7,
  "split": "public",
  "passed": true,
  "expected": [
   0,
   0
  ],
  "actual": [
   0,
   0
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 8,
  "split": "hidden",
  "passed": true,
  "expected": [
   0,
   2
  ],
  "actual": [
   0,
   2
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 9,
  "split": "hidden",
  "passed": true,
  "expected": [
   2,
   2
  ],
  "actual": [
   2,
   2
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 10,
  "split": "hidden",
  "passed": false,
  "expected": [
   4,
   3
  ],
  "actual": [
   2,
   1
  ],
  "problems": []
 },
 {
  "i": 10,
  "j": 11,
  "split": "hidden",
  "passed": true,
  "expected": [
   0,
   1
  ],
  "actual": [
   0,
   1
  ],
  "problems": []
 }
]
```

## 拾篆

锁定技，你的结束阶段开始时，若本回合你曾弃置过手牌，你摸等同于这些牌中不同花色数的牌，至多三张。仅统计你真正弃置的手牌，交给他人的牌不计。每个额外回合独立统计。

参考技能 clanqingjue, mbjiexun, starzhangrong, jdtairan

首稿源码，仅供审阅，未开放绑定。

```js
skill = {
  audio: 2,
  trigger: {
    player: "phaseJieshuBegin"
  },
  forced: true,
  filter(event, player) {
    return game.getGlobalHistory("loseAsync", (evt) => {
      if (evt.type != "discard") {
        return false;
      }
      const hs = evt.getl?.(player)?.hs;
      return hs?.length;
    }).length > 0;
  },
  async content(event, trigger, player) {
    const suits = [];
    game.getGlobalHistory("loseAsync", (evt) => {
      if (evt.type != "discard") {
        return false;
      }
      const hs = evt.getl?.(player)?.hs;
      if (!hs?.length) {
        return false;
      }
      for (const card of hs) {
        const suit = get.suit(card);
        if (suit && !suits.includes(suit)) {
          suits.push(suit);
        }
      }
      return false;
    });
    const num = Math.min(3, suits.length);
    if (num > 0) {
      await player.draw(num);
    }
  }
};
```

各场景引擎实测结果（j 从 0 开始）

```json
[
 {
  "i": 11,
  "j": 0,
  "split": "public",
  "passed": false,
  "expected": [
   1
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 1,
  "split": "public",
  "passed": false,
  "expected": [
   1
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 2,
  "split": "public",
  "passed": false,
  "expected": [
   2
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 3,
  "split": "public",
  "passed": false,
  "expected": [
   3
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 4,
  "split": "public",
  "passed": false,
  "expected": [
   3
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 5,
  "split": "public",
  "passed": true,
  "expected": [
   0
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 6,
  "split": "public",
  "passed": false,
  "expected": [
   1
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 7,
  "split": "public",
  "passed": false,
  "expected": [
   2
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 8,
  "split": "hidden",
  "passed": false,
  "expected": [
   3
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 9,
  "split": "hidden",
  "passed": false,
  "expected": [
   1
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 10,
  "split": "hidden",
  "passed": false,
  "expected": [
   3
  ],
  "actual": [
   0
  ],
  "problems": []
 },
 {
  "i": 11,
  "j": 11,
  "split": "hidden",
  "passed": false,
  "expected": [
   2
  ],
  "actual": [
   0
  ],
  "problems": []
 }
]
```