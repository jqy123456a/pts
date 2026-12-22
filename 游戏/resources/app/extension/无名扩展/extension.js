import { lib, game, ui, get, ai, _status } from "noname";
export const type = "extension";
export default function(){
	return {name:"无名扩展",editable:true,connect:false,arenaReady:function(){
    
},content:function(config,pack){
    
},prepare:function(){
    
},precontent:function(config){
    
},help:{},config:{},package:{
    character: {
        character: {
            "董卓": {
                sex: "male",
                group: "wei",
                hp: 6,
                maxHp: 6,
                hujia: 0,
                skills: ["dcjuchui","董卓new1.1"],
                img: "extension/无名扩展/董卓.jpg",
                dieAudios: ["ext:无名扩展/audio/die/董卓.mp3"],
            },
            "真武诸葛": {
                sex: "male",
                group: "wei",
                hp: 7,
                maxHp: 7,
                hujia: 0,
                skills: ["dcjincui","dczhizhe","情势plus"],
                img: "extension/无名扩展/真武诸葛.jpg",
                dieAudios: ["ext:无名扩展/audio/die/真武诸葛.mp3"],
            },
        },
        translate: {
            "董卓": "董卓",
            "无名扩展": "无名扩展",
            "真武诸葛": "真武诸葛",
        },
    },
    card: {
        card: {
        },
        translate: {
        },
        list: [],
    },
    skill: {
        skill: {
            "董卓1": {
                audio: "ext:无名扩展:2",
                trigger: {
                    player: "useCardToPlayered",
                },
                filter(event, player) {
                    return event.isFirstTarget;
                },
                forced: true,
                logTarget: "targets",
                async content(event, trigger, player) {
                    if (trigger.targets.includes(player)) {
                        if (player.maxHp < 1000000) {
                            await player.gainMaxHp();
                        }
                    }
                    if (trigger.targets.some(target => target !== player)) {
                        if (player.maxHp > 1) {
                            await player.loseMaxHp();
                        }
                        const targets = trigger.targets.filter(target => target !== player && target.hasGainableCards(player, "he"));
                        if (!targets.length) {
                            return;
                        }
                        const result =
                            targets.length === 1
                                ? { bool: true, targets: targets }
                                : await player
                                        .chooseTarget(
                                            true,
                                            (card, player, target) => {
                                                return get.event().targets?.includes(target);
                                            },
                                            "犷勇：请选择其中一名角色，获得其一张牌"
                                        )
                                        .set("ai", target => {
                                            const player = get.player();
                                            return get.effect(target, { name: "shunshou_copy2" }, player, player);
                                        })
                                        .set("targets", targets)
                                        .forResult();
                        if (result?.targets?.length) {
                            await player.gainPlayerCard(result.targets[0], "he", true);
                        }
                    }
                },
                "skill_id": "dcguangyong",
                "_priority": 0,
            },
            "董卓2": {
                "skill_id": "董卓2",
                "_priority": 0,
            },
            "董卓new1": {
                audio: "ext:无名扩展:2",
                trigger: {
                    player: "useCardToPlayered",
                },
                filter(event, player) {
                    return event.isFirstTarget;
                },
                forced: true,
                logTarget: "targets",
                async content(event, trigger, player) {
                    // ===== 第一部分：目标包含自己 =====
                    if (trigger.targets.includes(player)) {
                        if (player.maxHp < 8) {
                            await player.gainMaxHp();
                        }
                        // 【新增】摸一张牌
                        await player.draw(1);
                    }
            
                    // ===== 第二部分：目标包含其他角色 =====
                    if (trigger.targets.some(target => target !== player)) {
                        // 【修改】只有未满血时才减体力上限
                        if (player.hp < player.maxHp && player.maxHp > 1) {
                            await player.loseMaxHp();
                        }
                        // 抢牌逻辑（不变）
                        const targets = trigger.targets.filter(target => target !== player && target.hasGainableCards(player, "he"));
                        if (!targets.length) {
                            return;
                        }
                        const result =
                            targets.length === 1
                                ? { bool: true, targets: targets }
                                : await player
                                        .chooseTarget(
                                            true,
                                            (card, player, target) => {
                                                return get.event().targets?.includes(target);
                                            },
                                            "犷勇：请选择其中一名角色，获得其一张牌"
                                        )
                                        .set("ai", target => {
                                            const player = get.player();
                                            return get.effect(target, { name: "shunshou_copy2" }, player, player);
                                        })
                                        .set("targets", targets)
                                        .forResult();
                        if (result?.targets?.length) {
                            await player.gainPlayerCard(result.targets[0], "he", true);
                        }
                    }
                },
                "skill_id": "dcguangyong",
                "_priority": 0,
            },
            "董卓new1.1": {
                audio: "ext:无名扩展:2",
                trigger: {
                    player: "useCardToPlayered",
                },
                filter(event, player) {
                    return event.isFirstTarget;
                },
                forced: true,
                logTarget: "targets",
                async content(event, trigger, player) {
                    // ===== 第一部分：目标包含自己 =====
                    if (trigger.targets.includes(player)) {
                        if (player.maxHp < 1000) {
                            await player.gainMaxHp();
                        }
                        // 【新增】摸一张牌
                        await player.draw(1);
                    }
            
                    // ===== 第二部分：目标包含其他角色 =====
                    if (trigger.targets.some(target => target !== player)) {
                        // 【修改】只有未满血时才减体力上限
                        if (player.hp < player.maxHp && player.maxHp > 1) {
                            await player.loseMaxHp();
                        }
                        // 抢牌逻辑（不变）
                        const targets = trigger.targets.filter(target => target !== player && target.hasGainableCards(player, "he"));
                        if (!targets.length) {
                            return;
                        }
                        const result =
                            targets.length === 1
                                ? { bool: true, targets: targets }
                                : await player
                                        .chooseTarget(
                                            true,
                                            (card, player, target) => {
                                                return get.event().targets?.includes(target);
                                            },
                                            "犷勇：请选择其中一名角色，获得其一张牌"
                                        )
                                        .set("ai", target => {
                                            const player = get.player();
                                            return get.effect(target, { name: "shunshou_copy2" }, player, player);
                                        })
                                        .set("targets", targets)
                                        .forResult();
                        if (result?.targets?.length) {
                            await player.gainPlayerCard(result.targets[0], "he", true);
                        }
                    }
                },
                "skill_id": "dcguangyong",
                "_priority": 0,
            },
            "情势plus": {
                audio: "ext:无名扩展:2",
                trigger: {
                    player: "useCard",
                },
                filter(event, player) {
                    if (!player.isPhaseUsing()) {
                        return false;
                    }
                    if (player.getStorage("dcqingshi_clear").includes(event.card.name)) {
                        return false;
                    }
                    if (
                        player.hasCard(card => {
                            return get.name(card) == event.card.name;
                        })
                    ) {
                        return true;
                    }
                    return false;
                },
                direct: true,
                content() {
                    "step 0";
                    var choices = [];
                    var choiceList = ["令" + get.translation(trigger.card) + "对其中一个目标角色造成的伤害+1", "令任意名其他角色各摸一张牌", "摸三张牌，然后〖情势〗于本回合失效"];
                    if (trigger.targets && trigger.targets.length) {
                        choices.push("选项一");
                    } else {
                        choiceList[0] = '<span style="opacity:0.5">' + choiceList[0] + "(无目标角色)</span>";
                    }
                    if (game.countPlayer(i => i != player)) {
                        choices.push("选项二");
                    } else {
                        choiceList[1] = '<span style="opacity:0.5">' + choiceList[1] + "</span>";
                    }
                    choices.push("选项三");
                    player
                        .chooseControl(choices, "cancel2")
                        .set("choiceList", choiceList)
                        .set("prompt", get.prompt("dcqingshi"))
                        .set("ai", () => {
                            return _status.event.choice;
                        })
                        .set(
                            "choice",
                            (() => {
                                var choicesx = choices.slice();
                                var cards = player.getCards("hs");
                                var bool1 =
                                        get.tag(trigger.card, "damage") &&
                                        choicesx.includes("选项一") &&
                                        trigger.targets.some(current => {
                                            return get.attitude(player, current) < 0;
                                        }),
                                    bool2 = choicesx.includes("选项二");
                                if (bool2) {
                                    bool2 = game.countPlayer(function (current) {
                                        return player != current && get.attitude(player, current) > 0;
                                    });
                                } else {
                                    bool2 = 0;
                                }
                                if (bool1 || bool2) {
                                    for (var i = 0; i < cards.length; i++) {
                                        var name = get.name(cards[i]);
                                        if (player.getStorage("dcqingshi_clear").includes(name)) {
                                            continue;
                                        }
                                        for (var j = i + 1; j < cards.length; j++) {
                                            if (name === get.name(cards[j]) && get.position(cards[i]) + get.position(cards[j]) !== "ss" && player.hasValueTarget(cards[i])) {
                                                choicesx.remove("选项三");
                                                break;
                                            }
                                        }
                                    }
                                }
                                if (bool2 > 2) {
                                    return "选项二";
                                }
                                if (choicesx.includes("选项三")) {
                                    return "选项三";
                                }
                                if (bool2 === 2) {
                                    return "选项二";
                                }
                                if (bool1) {
                                    return "选项一";
                                }
                                if (bool2) {
                                    return "选项二";
                                }
                                return "cancel2";
                            })()
                        );
                    "step 1";
                    if (result.control != "cancel2") {
                        player.logSkill("dcqingshi");
                        game.log(player, "选择了", "#y" + result.control);
                        var index = ["选项一", "选项二", "选项三"].indexOf(result.control) + 1;
                        player.addTempSkill("dcqingshi_clear");
                        player.markAuto("dcqingshi_clear", [trigger.card.name]);
                        var next = game.createEvent("dcqingshi_after");
                        next.player = player;
                        next.card = trigger.card;
                        next.setContent(lib.skill.dcqingshi["content" + index]);
                    }
                },
                content1() {
                    "step 0";
                    player
                        .chooseTarget("令" + get.translation(card) + "对其中一个目标造成的伤害+1", true, (card, player, target) => {
                            return _status.event.targets.includes(target);
                        })
                        .set("ai", target => {
                            return 2 - get.attitude(_status.event.player, target);
                        })
                        .set("targets", event.getParent().getTrigger().targets);
                    "step 1";
                    if (result.bool) {
                        var target = result.targets[0];
                        player.line(target);
                        player.addTempSkill("dcqingshi_ex");
                        if (!player.storage.dcqingshi_ex) {
                            player.storage.dcqingshi_ex = [];
                        }
                        player.storage.dcqingshi_ex.push([target, card]);
                    }
                },
                content2() {
                    "step 0";
                    player.chooseTarget("令任意名其他角色各摸一张牌", [1, Infinity], true, lib.filter.notMe).set("ai", target => {
                        return get.attitude(_status.event.player, target);
                    });
                    "step 1";
                    if (result.bool) {
                        var targets = result.targets;
                        targets.sortBySeat();
                        player.line(targets);
                        game.asyncDraw(targets);
                        game.delayex();
                    }
                },
                content3() {
                    "step 0";
                    player.draw(7);
                    player.tempBanSkill("dcqingshi");
                },
                subSkill: {
                    ex: {
                        trigger: {
                            source: "damageBegin1",
                        },
                        filter(event, player) {
                            return (
                                player.storage.dcqingshi_ex &&
                                player.storage.dcqingshi_ex.some(info => {
                                    return info[0] == event.player && info[1] == event.card;
                                })
                            );
                        },
                        forced: true,
                        charlotte: true,
                        popup: false,
                        onremove: true,
                        content() {
                            trigger.num++;
                            for (var i = 0; i < player.storage.dcqingshi_ex.length; i++) {
                                if (player.storage.dcqingshi_ex[i][1] == trigger.card) {
                                    player.storage.dcqingshi_ex.splice(i--, 1);
                                }
                            }
                        },
                        "skill_id": "dcqingshi_ex",
                        sub: true,
                        sourceSkill: "dcqingshi",
                        "_priority": 0,
                    },
                    clear: {
                        onremove: true,
                        charlotte: true,
                        "skill_id": "dcqingshi_clear",
                        sub: true,
                        sourceSkill: "dcqingshi",
                        "_priority": 0,
                    },
                },
                ai: {
                    threaten: 6,
                },
                "skill_id": "dcqingshi",
                "_priority": 0,
            },
        },
        translate: {
            "董卓1": "董卓1",
            "董卓1_info": "锁定技。当你使用牌指定第一个目标后，若目标：包含你，你增加1点体力上限（至多加至8）；包含其他角色，你减少1点体力上限（至多减至1）并获得其中一名目标角色一张牌。",
            "董卓2": "董卓2",
            "董卓2_info": "",
            "董卓new1": "董卓new1",
            "董卓new1_info": "锁定技。当你使用牌指定第一个目标后，若目标：包含你，你增加1点体力上限（至多加至8）；包含其他角色，你减少1点体力上限（至多减至1）并获得其中一名目标角色一张牌。",
            "董卓new1.1": "董卓new1.1",
            "董卓new1.1_info": "锁定技。当你使用牌指定第一个目标后，若目标：包含你，你增加1点体力上限（至多加至8）；包含其他角色，你减少1点体力上限（至多减至1）并获得其中一名目标角色一张牌。",
            "情势plus": "情势plus",
            "情势plus_info": "当你于出牌阶段使用牌时，若你手牌中有同名牌且你本回合未因此牌名的牌发动过该技能，你可以选择一项：1.令此牌对其中一个目标角色造成的伤害+1；2.令任意名其他角色各摸一张牌；3.摸三张牌，然后〖情势〗于本回合无效。",
        },
    },
    intro: "",
    author: "无名玩家",
    diskURL: "",
    forumURL: "",
    version: "1.0",
},files:{"character":["董卓.jpg","真武诸葛.jpg"],"card":[],"skill":[],"audio":[]}} 
};