game.import("extension", function (lib, game, ui, get, ai, _status) {
    return {
        name: "神姜维", content: function (config, pack) {

        }, precontent: function () {

        }, config: {}, help: {}, package: {
            character: {
                character: {
                    sf_shen_jiangwei: ['male', 'shen', 4, ['sf_tiantao', 'sf_xinghun', 'sf_shenpei'], []],
                },
                translate: {
                    sf_shen_jiangwei_prefix: '神',
                    sf_shen_jiangwei: '神姜维',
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
                    sf_tiantao: {
                    audio: "ext:神姜维/audio:2",
                        trigger: {
                            player: 'phaseEnd',
                        },
                        filter(event, player) {
                            // return player.countCards('hej') > 0;
                            return true;
                        },
                        direct: true,
                        content() {
                            'step 0';
                            // var h = player.countCards('h') > 0;
                            // var e = player.countCards('e') > 0;
                            // var j = player.countCards('j') > 0;
                            var controls = ['手牌区', '装备区', '判定区', 'cancel2'];
                            // if (!h) controls.remove('手牌区');
                            // if (!e) controls.remove('装备区');
                            // if (!j) controls.remove('判定区');
                            player
                                .chooseControl(controls)
                                .set('prompt', '###天涛###是否选择一个区域并弃置其中所有牌，然后依次弃置任意名其他角色相同区域各一张牌？')
                                .set('ai', () => {
                                    // const controls = _status.event.controls;
                                    // if (controls.includes('判定区')) return '判定区';
                                    // if (controls.includes('装备区')) return '装备区';
                                    return ['手牌区', '装备区', '判定区', '装备区', '判定区', '装备区', '判定区', 'cancel2'].randomGet();
                                })
                            'step 1';
                            if (result.control == 'cancel2') {
                                event.finish();
                            } else {
                                event.control = result.control;
                                event.area = { '手牌区': 'h', '装备区': 'e', '判定区': 'j' }[result.control];
                                if (player.countCards(event.area)) player.discard(player.getCards(event.area));
                            }
                            'step 2';
                            player
                                .chooseTarget(`###天涛###请选择任意名其他角色，弃置其${{ 'h': '一张手牌', 'e': '一张装备牌', 'j': '一张判定牌' }[event.area]}？`, [1, Infinity], (card, player, target) => {
                                    const area = _status.event.area;
                                    return player != target && target.countCards(area) > 0;
                                })
                                .set('area', event.area)
                                .set('ai', target => {
                                    const player = _status.event.player;
                                    return get.damageEffect(target, player, player);
                                })
                            'step 3'
                            if (result.bool) {
                                player.logSkill('sf_tiantao', result.targets);
                                event.targets = result.targets;
                                event.targets2 = event.targets.slice();
                                event.mapz = {};
                            } else {
                                player.logSkill('sf_tiantao');
                                event.finish();
                            }
                            'step 4'
                            event.target = event.targets.shift();
                            if (event.target) {
                                player.discardPlayerCard(event.target, event.area, true);
                            } else {
                                event.goto(6);
                            }
                            'step 5'
                            if (result.bool) {
                                event.mapz[event.target.playerid] = result.cards?.[0];
                                event.goto(4);
                            }
                            'step 6'
                            for (const target of event.targets2) {
                                if (event.mapz[target.playerid] && get.name(event.mapz[target.playerid]) != 'sha') {
                                    target.loseHp();
                                }
                            }
                        }
                    },
                    sf_xinghun: {
                    audio: "ext:神姜维/audio:2",
                        enable: "phaseUse",
                        usable: 1,
                        filterTarget: lib.filter.notMe,
                        content() {
                            'step 0'
                            var cards = get.cards(5, true);
                            player
                                .chooseToMove("星魂：选择任意张手牌牌进行交换", true)
                                .set("list", [
                                    ["牌堆顶的牌", cards],
                                    ["你的手牌", player.getCards("h")],
                                ])
                                .set("filterMove", (from, to, moved) => typeof to != "number")
                                .set("processAI", list => {
                                    const player = _status.event.player;
                                    let cards = list
                                        .map(i => i[1])
                                        .flat()
                                        .sort((a, b) => get.value(b, player) - get.value(a, player));
                                    let sha = cards.filter(card => get.name(card, player) == "sha");
                                    cards.removeArray(sha);
                                    const hs = [];
                                    let num = Math.ceil(sha.length / 2);
                                    hs.addArray(sha.slice(0, num));
                                    sha.removeArray(hs);
                                    if (hs.length < player.countCards("h")) {
                                        hs.addArray(cards.slice(0, player.countCards("h") - hs.length));
                                        cards.removeArray(hs);
                                    }
                                    const top = sha.concat(cards);
                                    return [top, hs];
                                })
                            'step 1'
                            if (result?.bool) {
                                var cards = player.getCards("h");
                                var top = result.moved[0];
                                var gains = result.moved[1].filter(i => !cards.includes(i));
                                top.reverse();
                                for (var i = 0; i < top.length; i++) {
                                    ui.cardPile.insertBefore(top[i], ui.cardPile.firstChild);
                                }
                                if (gains.length) player.gain(gains, "draw");
                            }
                            'step 2'
                            if (!player.countCards('h')) {
                                event.cards = get.cards(5, true);
                                event.goto(4);
                            } else {
                                event.target
                                    .choosePlayerCard(player, 'h', [1, 5], `###星魂###请展示${get.translation(player)}的手牌，剩余的牌由牌堆展示。`)
                                    .set('ai', () => Math.random() - 0.2);
                            }
                            'step 3'
                            if (!result.bool) {
                                event.cards = get.cards(5, true);
                            } else {
                                event.cards = result.cards;
                                if (5 - event.cards.length > 0) {
                                    var cards2 = get.cards(5 - event.cards.length, true);
                                    event.cards.addArray(cards2);
                                };
                            }
                            event.target.showCards(event.cards);
                            'step 4'
                            if (event.cards.some(card => get.name(card) == 'sha')) {
                                for (const card of event.cards) {
                                    if (get.name(card) == 'sha') {
                                        player.useCard(card, event.target, false);
                                    }
                                }
                            }
                        }
                    },
                    sf_shenpei: {
                    audio: "ext:神姜维/audio:2",
                        limited: true,
                        skillAnimation: true,
                        animationColor: "metal",
                        derivation: ["mbhuitian"],
                        trigger: {
                            player: "dying",
                        },
                        check(event, player) {
                            return !player.canSave(player) || player.countCards("hs", card => get.tag(card, "save")) <= -player.hp;
                        },
                        content() {
                            'step 0'
                            player.awakenSkill('sf_shenpei');
                            player.addSkill("sf_huitian");
                            if (typeof player.storage.sf_shenpei == 'number' && player.storage.sf_shenpei > 0) {
                                player.recover(player.storage.sf_shenpei);
                            } else {
                                event.finish();
                            }
                            'step 1'
                            if (typeof player.storage.sf_shenpei == 'number' && player.storage.sf_shenpei > 0) {
                                player
                                    .chooseTarget(`绝烬：选择一名角色对其造成${player.storage.sf_shenpei}点雷电伤害`, true)
                                    .set("ai", target => {
                                        const { player } = _status.event;
                                        return get.damageEffect(target, player, player, "thunder");
                                    })
                            } else {
                                event.finish();
                            }
                            'step 2'
                            if (result?.bool && result.targets?.length) {
                                player.line(result.targets, "thunder");
                                result.targets[0].damage(player.storage.sf_shenpei, "thunder");
                            }
                        },
                        derivation: ['sf_huitian'],
                        group: ["sf_shenpei_dying"],
                        subSkill: {
                            dying: {
                                trigger: {
                                    player: 'dying'
                                },
                                priority: 999,
                                silent: true,
                                charlotte: true,
                                content() {
                                    player.storage.sf_shenpei = player.storage.sf_shenpei || 0;
                                    player.storage.sf_shenpei++;
                                }
                            }
                        }
                    },
                    sf_huitian: {
                    audio: "ext:神姜维/audio:2",
                        trigger: {
                            global: ["roundStart", "phaseEnd"],
                        },
                        filter(event, player, name) {
                            if (name == "roundStart") {
                                return player.storage.sf_huitian;
                            }
                            return event.player.hp > player.hp;
                        },
                        direct: true,
                        content() {
                            'step 0'
                            if (event.triggername == "roundStart") {
                                player.die();
                                event.finish();
                            } else {
                                player
                                    .chooseBool(get.prompt2('sf_huitian'))
                                    .set(
                                        "f",
                                        (() => {
                                            if (player.hasAllHistory("useSkill", evt => evt.skill == "mbhuitian")) {
                                                return true;
                                            }
                                            let targets = game.filterPlayer(current => current != player, undefined, true);
                                            if (!targets.length) {
                                                return false;
                                            } else if (!trigger.player.getHistory().isRound) {
                                                return false;
                                            }
                                            return targets.every(current => {
                                                let att = get.attitude(player, current);
                                                return att < -1 || att > 1;
                                            });
                                        })()
                                    )
                                    .set('ai', () => _status.event.f)
                            }
                            'step 1'
                            player.logSkill('sf_huitian');
                            player.storage.sf_huitian = true;
                            player.insertPhase(event.name);
                        }
                    },
                },
                translate: {
                    sf_tiantao: '天涛',
                    sf_tiantao_info: '锁定技，结束阶段，你选择一个区域并弃置其中所有牌，然后依次弃置任意名其他角色相同区域各一张牌，因此弃置牌且未弃置【杀】的角色失去1点体力。',
                    sf_xinghun: '星魂',
                    sf_xinghun_info: '出牌阶段限一次，你可观看牌堆顶的五张牌，用任意张手牌与其中等量牌进行交换并排序，然后你令一名其他角色展示你手牌与牌堆顶共五张牌，你对其依次使用其中的【杀】。',
                    sf_shenpei: '神霈',
                    sf_shenpei_info: '限定技，当你进入濒死状态时，你可以回复X点体力(X为你本局游戏进入过濒死状态的次数)，然后对一名角色造成等量点雷电伤害并获得【回天】。',
                    sf_huitian: '回天',
                    sf_huitian_info: '一名角色的回合结束时，若其体力值大于你，你可以执行一个额外的回合。每轮开始时，若你发动过此技能，你死亡。',
                },
            },
            intro: "",
            author: "抖音诗筏",
            diskURL: "",
            forumURL: "",
            version: "1.0",
        }, files: { "character": [], "card": [], "skill": [] }
    }
})