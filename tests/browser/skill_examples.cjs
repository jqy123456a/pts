// 固定的人工示例，供模拟回复与原生对照试验共用。此文件不读取任何模型输出。
const draw=n=>`skill = {
    trigger: {player: "phaseDrawBegin2"},
    forced: true,
    filter(event) { return !event.numFixed; },
    async content(event, trigger, player) {
        trigger.num += ${n};
    }
};`;
module.exports=[
	["摸牌阶段多摸一张牌，固定摸牌数时不触发",draw(1)],
	["保持触发条件，改成额外摸两张牌",draw(2)],
	["重新编写，结束阶段若已受伤则回复一点体力",`skill = {
    trigger: {player: "phaseJieshuBegin"},
    forced: true,
    filter(event, player) { return player.isDamaged(); },
    async content(event, trigger, player) {
        await player.recover(1);
    }
};`],
	["重新编写，杀的使用次数上限增加一次",`skill = {
    locked: true,
    mod: {
        cardUsable(card, player, num) {
            if (card.name === "sha") return num + 1;
        }
    }
};`]
];
