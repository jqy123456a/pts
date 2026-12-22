game.import("extension", function(lib, game, ui, get, ai, _status) {
    return {
        name: "威孙尚香",
        content: function(config, pack) {},
        precontent: function() {},
        config: {},
        help: {},
        package: {
            character: {
                character: {
                    wei_sunshangxiang: ['female', 'wu', 3, ['weishuren', 'weisaran'], ['transform:[wei_sunshangxiang,wei_wu_sunshangxiang]']],
                    wei_wu_sunshangxiang: ['female', 'wu', 3, ['weishuren', 'weisaran'], ['unseen', 'transform:[wei_sunshangxiang,wei_wu_sunshangxiang]']],
                },
                characterIntro: {
                    wei_sunshangxiang: '孙夫人，乃孙权之妹。刘备定荆州，孙权进妹与其结姻，重固盟好。孙夫人才捷刚猛，有诸兄之风。后人为其立庙，号曰“枭姬庙”。',
                    wei_wu_sunshangxiang: '孙夫人，乃孙权之妹。刘备定荆州，孙权进妹与其结姻，重固盟好。孙夫人才捷刚猛，有诸兄之风。后人为其立庙，号曰“枭姬庙”。',
                },
                translate: {
                    wei_sunshangxiang: '威孙尚香',
                    wei_wu_sunshangxiang: '威孙尚香',
                },
            },
            card: {
                card: {},
                translate: {},
                list: [],
            },
            skill: {
                skill: {
                    // 威孙尚香 - 淑任
                    weishuren: {
                        audio: 'ext:威孙尚香/audio:4',
                        audioname: ['wei_wu_sunshangxiang'],
                        owner: 'wei_sunshangxiang',
                        enable: 'phaseUse',
                        usable: 1,
                        filter: function(event, player) {
                            return player.storage.disableEquip != undefined && player.storage.disableEquip.length < 5;
                        },
                        content: function() {
                            'step 0'
                            if (player.getEquip(1)) {
                                event.goon1 = true;
                            };
                            if (player.getEquip(2)) {
                                event.goon2 = true;
                            };
                            if (player.getEquip(3)) {
                                event.goon3 = true;
                            };
                            if (player.getEquip(4)) {
                                event.goon4 = true;
                            };
                            if (player.getEquip(5)) {
                                event.goon5 = true;
                            };
                            player.chooseToDisable().set('ai', function(event, player, list) {
                                var list = [3, 5, 4, 1, 2];
                                for (var i of list) {
                                    if (!player.isDisabled(i)) {
                                        var card = player.getEquip(i);
                                        if (card && get.value(card, player) <= 0) return 'equip' + i;
                                    }
                                }
                                return list.randomGet();
                            });
                            'step 1'
                            // 移除了 player.swapBackground('weishuren');
                            if (result.control == 'equip1' && event.goon1) {
                                player.recover();
                                player.resetSkill('weishuren');
                                game.log(player, "#g【淑任】", "视为未发动过");
                            };
                            if (result.control == 'equip2' && event.goon2) {
                                player.recover();
                                player.resetSkill('weishuren');
                                game.log(player, "#g【淑任】", "视为未发动过");
                            };
                            if (result.control == 'equip3' && event.goon3) {
                                player.recover();
                                player.resetSkill('weishuren');
                                game.log(player, "#g【淑任】", "视为未发动过");
                            };
                            if (result.control == 'equip4' && event.goon4) {
                                player.recover();
                                player.resetSkill('weishuren');
                                game.log(player, "#g【淑任】", "视为未发动过");
                            };
                            if (result.control == 'equip5' && event.goon5) {
                                player.recover();
                                player.resetSkill('weishuren');
                                game.log(player, "#g【淑任】", "视为未发动过");
                            };
                            'step 2'
                            event.card = get.cards(3);
                            player.$throw(event.card);
                            player.chooseButton(['获得其中一张牌', event.card], true);
                            'step 3'
                            if (result.bool) {
                                var card = result.links[0];
                                player.gain(card, 'draw');
                                event.card.remove(card);
                            }
                            'step 4'
                            if (!game.hasPlayer(function(current) {
                                return current != player;
                            })) {
                                event.finish();
                            }
                            'step 5'
                            player.chooseTarget('是否选择一名其他角色令其获得其中一张牌？', function(card, player, target) {
                                return target != player;
                            }).set('ai', function(target) {
                                var player = _status.event.player;
                                return get.attitude(player, target);
                            });
                            'step 6'
                            if (result.bool) {
                                var target = result.targets[0];
                                event.target = target;
                                player.line(target, 'green');
                                target.chooseButton(['获得其中一张牌', event.card], true);
                            } else event.finish();
                            'step 7'
                            if (result.bool) {
                                var card = result.links[0];
                                target.gain(card, 'draw');
                                event.card.remove(card);
                            }
                        },
                        ai: {
                            order: 1,
                            result: {
                                player: 1,
                            },
                        },
                    },
                    // 威孙尚香 - 飒然
                    weisaran: {
                        audio: 'ext:威孙尚香/audio:2',
                        audioname: ['wei_wu_sunshangxiang'],
                        owner: 'wei_sunshangxiang',
                        mod: {
                            cardUsable: function(card, player, num) {
                                if (card.name == 'sha') return num + player.countCards('e');
                            },
                        },
                        locked: false,
                        trigger: {
                            player: 'damageEnd',
                            source: 'damageSource',
                        },
                        frequent: true,
                        filter: function(event) {
                            return event.num > 0;
                        },
                        content: function() {
                            'step 0'
                            event.count = trigger.num;
                            // 移除了 player.swapBackground('weisaran');
                            'step 1'
                            event.count--;
                            player.chooseToEnable();
                            'step 2'
                            var equip = get.cardPile(function(card) {
                                return get.type(card) == 'equip' && player.hasUseTarget(card);
                            });
                            if (equip) {
                                player.chooseUseTarget(equip, 'nothrow', 'nopopup', true);
                            }
                            'step 3'
                            if (event.count > 0) event.goto(1);
                        },
                        ai: {
                            maixie: true,
                            maixie_hp: true,
                        },
                    },
                },
                translate: {
                    weishuren: "淑任",
                    weishuren_info: "出牌阶段限一次，你可废除一个装备栏，亮出牌堆顶三张牌，你选择其中一张牌获得并可选择一名其他角色获得其中一张牌，若此装备栏有牌则此技能视为未发动过并恢复一点体力。",
                    weisaran: "飒然",
                    weisaran_info: "你的装备区每有一张牌，你出牌阶段可使用的【杀】次数+1。你受到或造成一点伤害后，从牌堆或弃牌堆中随机使用一张装备牌，若有废除的装备栏可先选择一个装备栏恢复。",
                },
            },
            intro: "",
            author: "抖音诗筏",
            diskURL: "",
            forumURL: "",
            version: "1.0",
        },
        files: { "character": [], "card": [], "skill": [] }
    }
});