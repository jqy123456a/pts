game.import("extension", function (lib, game, ui, get, ai, _status) {
    return {
        name: "新武将", content: function (config, pack) {

        }, precontent: function () {

        }, config: {
            getHongli: {
                name: '开启红利',
                init: true,
                intro: '开启后部分武将会进入红利期，强度倍增！',
            }
        }, help: {}, package: {
            character: {
                character: {
                    dc_zhongyu: ['male', 'wei', 3, ['dczhidui', 'dcjiesi'], ['die:新武将:audio']],
                    dc_renwan: ['female', 'wei', 3, ['dcjuanji', 'dcrenshuang'], []],
                    mdtx_jiangwei: ['male', 'shu', '3/4', ['dcjuemou', 'dcfuzhan'], ['transform:[mdtx_jiangwei,yin_mdtx_jiangwei]', 'die:新武将:audio']],
                    yin_mdtx_jiangwei: ['male', 'shu', '3/4', ['dcjuemou', 'dcfuzhan'], ['transform:[mdtx_jiangwei,yin_mdtx_jiangwei]', 'unseen', 'die:新武将:audio']],
                    // mdtx_dengai: ['male', 'wei', 4, ['dczhouxi', 'dcchijin']],
                    dc_dongxu: ['female', 'qun', 3, ['dcqingleng', 'dczhendu'], ['die:新武将:audio']],
                    "you_chengxiang": ["male", "shu", 3, ["dizhu_yingyou"], ["des:南征北伐，誓还旧都"]],
                    sxrm_guanyu: ['male', 'shu', 5, ['sxrmhanguo', 'sxrmweiwo'], []],
                    wei_machao: ['male', 'qun', 4, ['weizhongtao', 'weijizhan']],
                    mdtx_luxun: ['male', 'wu', 3, ['mdtxjuanmou', 'mdtxzhanyan'], ['transform:[mdtx_luxun,yin_mdtx_luxun]', 'die:新武将:audio']],
                    yin_mdtx_luxun: ['male', 'wu', 3, ['mdtxjuanmou', 'mdtxzhanyan'], ['transform:[mdtx_luxun,yin_mdtx_luxun]', 'die:新武将:audio', 'unseen']],
                    sbfm_xizhicai: ['male', 'wei', 3, ['sbfmqianfu', 'sbfmjinjin'], ['die:新武将:audio']],
                    liuyi_zhangzhi: ['male', 'qun', 3, ['liuyishiju'], []],
                },
                characterSort: {
                    "mode_extension_新武将": {
                        xwj_standard: ['dc_zhongyu', 'dc_renwan', 'mdtx_jiangwei', 'dc_dongxu', 'you_chengxiang', 'wei_machao', 'mdtx_luxun', 'sbfm_xizhicai'],
                        xwj_sxrm_man: ['sxrm_guanyu'],
                    }
                },
                characterTitle: {
                    sxrm_guanyu: '四海仰鼻息',
                },
                translate: {
                    dc_zhongyu: '钟毓',
                    dc_renwan: '任婉',
                    yin_mdtx_jiangwei: '谋姜维',
                    mdtx_jiangwei: '谋姜维',
                    mdtx_dengai: '谋邓艾',
                    dc_dongxu: '董絮',
                    "you_chengxiang": "有诸葛亮",
                    sxrm_guanyu: '魔关羽',
                    wei_machao: '威马超',
                    mdtx_luxun: '谋陆逊',
                    yin_mdtx_luxun: '谋陆逊',
                    'mdtxjuanmou1': ' ',
                    'mdtxjuanmou2': '不计入上限',
                    sbfm_xizhicai: '谋戏志才',
                    liuyi_zhangzhi: "书·张芝",

                    xwj_sxrm_man: '蚀心如魔·慢',
                    xwj_standard: '常规',
                },
                characterPrefix: {
                    yin_mdtx_jiangwei: '谋',
                    mdtx_jiangwei: '谋',
                    you_chengxiang: '有',
                    sxrm_guanyu: '魔',
                    liuyi_zhangzhi: "书",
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
                    liuyishiju: {
                        audio: 3,
                        trigger: {
                            global: "useCardAfter",
                        },
                        forced: true,
                        direct: true,
                        silent: true,
                        mark: true,
                        intro: {
                            markcount: function (storage, player) {
                                return null;
                            },
                            mark: function (dialog, content, player) {
                                if (player.getStorage("liuyishiju").length) {
                                    return "•上次使用牌<br>※类型：" + get.translation(player.storage.liuyishiju[0]) + "<br>※花色：" + get.translation(player.storage.liuyishiju[1]) + "<br>※牌名：" + get.translation(player.storage.liuyishiju[2]);
                                } else {
                                    return "未使用牌";
                                }
                            },
                        },
                        init: function (player) {
                            if (!player.storage.liuyishiju) player.storage.liuyishiju = [];
                        },
                        content: function () {
                            "step 0"
                            event.type = get.type2(trigger.card);
                            event.type2 = get.type(trigger.card);
                            event.suit = get.suit(trigger.card);
                            event.name2 = trigger.card.name;
                            "step 1"
                            if (trigger.player == player) {
                                if (player.getStorage("liuyishiju").length) {
                                    if (player.storage.liuyishiju[0] == event.type || player.storage.liuyishiju[0] == event.type2 || player.storage.liuyishiju[1] == event.suit || (player.storage.liuyishiju[2] == event.name2 && (player.storage.liuyishiju[0] == event.type || player.storage.liuyishiju[0] == event.type2) && player.storage.liuyishiju[1] == event.suit)) player.logSkill(event.name);
                                    if (player.storage.liuyishiju[0] == event.type || player.storage.liuyishiju[0] == event.type2) player.draw();
                                    if (player.storage.liuyishiju[1] == event.suit) player.draw("bottom");
                                    if (player.storage.liuyishiju[2] == event.name2 && (player.storage.liuyishiju[0] == event.type || player.storage.liuyishiju[0] == event.type2) && player.storage.liuyishiju[1] == event.suit) {
                                        if (!player.hasSkill("liuyikubai")) player.addSkillLog("liuyikubai");
                                        else {
                                            if (!player.storage.liuyikubai) player.storage.liuyikubai = 0;
                                            if (player.hasSkill("liuyikubai") && player.storage.liuyikubai < 2) player.storage.liuyikubai++;
                                        }
                                    }
                                }
                            }
                            "step 2"
                            player.storage.liuyishiju = [event.type ? event.type : event.type2, event.suit, event.name2];
                        },
                    },
                    liuyikubai: {
                        audio: 6,
                        trigger: {
                            player: "useCard1",
                        },
                        forced: true,
                        init: function (player) {
                            if (!player.storage.liuyikubai) player.storage.liuyikubai = 0;
                            player.addTempSkill("liuyikubai_1");
                        },
                        group: ["liuyikubai_2", "liuyikubai_3"],
                        filter: function (event, player) {
                            var suit = get.suit(event.card);
                            var color = get.color(event.card);
                            var num = get.number(event.card);
                            if (player.storage.liuyikubai == 0) return !player.getStorage("liuyikubai_1").includes(color) || !player.storage.liuyikubai_1;
                            if (player.storage.liuyikubai == 1) return !player.getStorage("liuyikubai_1").includes(suit) || !player.storage.liuyikubai_1;
                            if (player.storage.liuyikubai == 2) return !player.getStorage("liuyikubai_1").includes(num) || !player.storage.liuyikubai_1;
                        },
                        content: function () {
                            "step 0"
                            player.draw();
                            "step 1"
                            var suit = get.suit(trigger.card);
                            var color = get.color(trigger.card);
                            var num = get.number(trigger.card);
                            if (player.storage.liuyikubai == 0) player.markAuto('liuyikubai_1', [color]);
                            if (player.storage.liuyikubai == 1) player.markAuto('liuyikubai_1', [suit]);
                            if (player.storage.liuyikubai == 2) player.markAuto('liuyikubai_1', [num]);
                        },
                        subSkill: {
                            1: {
                                init: function (player) {
                                    if (!player.storage.liuyikubai_1) player.storage.liuyikubai_1 = [];
                                },
                                onremove: true,
                                charlotte: true,
                            },
                            2: {
                                trigger: {
                                    global: "phaseBegin",
                                },
                                direct: true,
                                forced: true,
                                popup: false,
                                content: function () {
                                    player.addTempSkill("liuyikubai_1");
                                },
                            },
                            3: {
                                trigger: {
                                    player: "useCard",
                                },
                                direct: true,
                                forced: true,
                                popup: false,
                                lastdo: true,
                                filter: function (event, player) {
                                    return player == _status.currentPhase;
                                },
                                content: function () {
                                    var targets = game.filterPlayer(target => target != player).sortBySeat();
                                    if (player.storage.liuyikubai == 0) {
                                        for (var i of targets) {
                                            i.removeSkill("liuyikubai_5");
                                            i.removeSkill("liuyikubai_6");
                                            i.addTempSkill("liuyikubai_4");
                                            for (var j of player.getStorage("liuyikubai_1")) {
                                                i.markAuto('liuyikubai_4', [j]);
                                            }
                                        }
                                    }
                                    if (player.storage.liuyikubai == 0) {
                                        for (var i of targets) {
                                            i.removeSkill("liuyikubai_4");
                                            i.removeSkill("liuyikubai_6");
                                            i.addTempSkill("liuyikubai_5");
                                            for (var j of player.getStorage("liuyikubai_1")) {
                                                i.markAuto('liuyikubai_5', [j]);
                                            }
                                        }
                                    }
                                    if (player.storage.liuyikubai == 0) {
                                        for (var i of targets) {
                                            i.removeSkill("liuyikubai_4");
                                            i.removeSkill("liuyikubai_5");
                                            i.addTempSkill("liuyikubai_6");
                                            for (var j of player.getStorage("liuyikubai_1")) {
                                                i.markAuto('liuyikubai_6', [j]);
                                            }
                                        }
                                    }
                                },
                            },
                            4: {
                                charlotte: true,
                                onremove: true,
                                mod: {
                                    cardEnabled2: function (card, player) {
                                        if (!player.getStorage("liuyikubai_1").includes(get.color(card))) return false;
                                    },
                                },
                            },
                            5: {
                                charlotte: true,
                                onremove: true,
                                mod: {
                                    cardEnabled2: function (card, player) {
                                        if (!player.getStorage("liuyikubai_1").includes(get.suit(card))) return false;
                                    },
                                },
                            },
                            6: {
                                charlotte: true,
                                onremove: true,
                                mod: {
                                    cardEnabled2: function (card, player) {
                                        if (!player.getStorage("liuyikubai_1").includes(get.number(card))) return false;
                                    },
                                },
                            },
                        },
                    },
                    sbfmqianfu: {
                        audio: 'ext:新武将/audio:2',
                        trigger: { player: 'useCardAfter' },
                        filter: function (event, player) {
                            if (get.type2(event.card) !== 'trick' || lib.skill.sbfmqianfu.getNum() == 0) return false;
                            if (event.cards?.length > 0) {
                                for (var i of event.cards) {
                                    if (get.position(i) == 'd') return true;
                                }
                            }
                            return false;
                        },
                        direct: true,
                        getNum: function () {
                            var suits = [];
                            game.players.forEach(p => {
                                p.getHistory("lose", function (evt) {
                                    for (var i = 0; i < evt.cards.length; i++) {
                                        if (get.position(evt.cards[i]) == "d") {
                                            suits.add(get.suit(evt.cards[i]));
                                        }
                                    }
                                });
                            });
                            return lib.suit.length - suits.length;
                        },
                        content: function () {
                            'step 0'
                            event.draw = 0;
                            event.discard = 0;
                            player.chooseTarget('选择一名角色令其摸牌并弃牌').set('ai', function (target) {
                                var player = _status.event.player;
                                if (get.attitude(player, target) > 0 && target.countCards('h') < target.hp) return 2.5;
                                if (get.attitude(player, target) > 0 && target.countCards('h') > target.hp) return 1;
                                return 0.5;
                            });
                            'step 1'
                            if (result.bool) {
                                var target = result.targets[0];
                                player.logSkill('sbfmqianfu', target);
                                event.target = target;
                            }
                            else event.finish();
                            'step 2'
                            event.target.draw();
                            event.draw++;
                            'step 3'
                            if (event.target.countCards('h') == event.target.hp) event.target = event.target.next;
                            if (event.draw < lib.skill.sbfmqianfu.getNum()) {
                                event.target.draw();
                                event.draw++;
                            }
                            else if (event.discard < lib.skill.sbfmqianfu.getNum() && event.target.countCards('he') > 0) {
                                var suits = [];
                                game.players.forEach(p => {
                                    p.getHistory("lose", function (evt) {
                                        for (var i = 0; i < evt.cards.length; i++) {
                                            if (get.position(evt.cards[i]) == "d") {
                                                suits.add(get.suit(evt.cards[i]));
                                            }
                                        }
                                    });
                                });
                                event.target.chooseToDiscard('he', 1, true, '选择弃置1张牌（本回合弃牌堆中花色：' + get.translation(suits) + '）');
                                event.discard++;
                            }
                            else event.finish();
                            event.redo();
                        }
                    },
                    sbfmjinjin: {
                        audio: 'ext:新武将/audio:2',
                        enable: ['chooseToUse', 'chooseToRespond'],
                        check: function () {
                            var suits = [];
                            game.players.forEach(p => {
                                p.getHistory("lose", function (evt) {
                                    for (var i = 0; i < evt.cards.length; i++) {
                                        if (get.position(evt.cards[i]) == "d") {
                                            suits.add(get.suit(evt.cards[i]));
                                        }
                                    }
                                });
                            });
                            if (suits.length > 0) return true;
                            return false;
                        },
                        hiddenCard: function (player, name) {
                            if (get.type(name) == 'trick' && lib.inpile.contains(name) && lib.skill.sbfmjinjin.check()) return true;
                        },
                        filter: function (event, player) {
                            if (event.responded || !lib.skill.sbfmjinjin.check()) return false;
                            for (var i of lib.inpile) {
                                if (get.type(i) == 'trick' && event.filterCard({ name: i }, player, event)) return true;
                            }
                            return false;
                        },
                        chooseButton: {
                            dialog: function (event, player) {
                                var list = [];
                                for (var i of lib.inpile) {
                                    if (get.type(i) == 'trick' && event.filterCard({ name: i }, player, event)) {
                                        list.push(['锦囊', '', i]);
                                    }
                                }
                                return ui.create.dialog('金烬', [list, 'vcard'], 'hidden')
                            },
                            check: function (button) {
                                if (button.link[2] == 'wugu') return 0;
                                return _status.event.player.getUseValue({ name: button.link[2], nature: button.link[3] }) / 4;
                            },
                            backup: function (links, player) {
                                return {
                                    viewAs: {
                                        name: links[0][2],
                                        nature: links[0][3],
                                        isCard: true,
                                    },
                                    selectCard: -1,
                                    filterCard: function () { return false },
                                    precontent: function () {
                                        'step 0'
                                        var cards = [];
                                        game.players.forEach(p => {
                                            p.getHistory("lose", function (evt) {
                                                for (var i = 0; i < evt.cards.length; i++) {
                                                    if (get.position(evt.cards[i]) == "d") {
                                                        cards.push(evt.cards[i]);
                                                    }
                                                }
                                            });
                                        });
                                        player.chooseButton(['将任意张花色不同的牌移出游戏', cards], [1, lib.suit.length]).set('filterButton', function (button) {
                                            var suits = [];
                                            if (ui.selected.buttons) {
                                                for (var i of ui.selected.buttons) {
                                                    suits.add(get.suit(i));
                                                }
                                            }
                                            return !suits.contains(get.suit(button.link));
                                        }).set('forced', true).set('ai', function (button) {
                                            return _status.event.player.getUseValue(button.link) + 1;
                                        });
                                        'step 1'
                                        if (result.bool) {
                                            player.logSkill('sbfmjinjin');
                                            var cards = result.links;
                                            player.addToExpansion(cards, 'gain2').gaintag.add('sbfmjinjin_cards');
                                            player.storage.sbfmjinjin_cards = cards;
                                            player.addSkill('sbfmjinjin_cards');
                                            player.removeSkill('sbfmjinjin');
                                            game.log(player, '失去了', '#g【金烬】');
                                        }
                                    },
                                }
                            },
                            prompt: function (links, player) {
                                return '请选择【' + get.translation(links[0][2]) + '】的目标';
                            },
                        },
                        ai: {
                            order: function (item, player) {
                                if (game.filterPlayer(c => get.attitude(game.me, c) < 0 && c.hp == 1 && c.countCards('h') <= 2 && c.inRange(player))) return get.order({ name: 'sha' }) + 1.5;
                                if (player.hasSkill('sbfmqianfu')) return 4;
                                return 8;
                            },
                            result: {
                                player: 2,
                            }
                        },
                        subSkill: {
                            cards: {
                                charlotte: true,
                                direct: true,
                                priority: 6,
                                silent: true,
                                mark: true,
                                marktext: '金烬',
                                intro: {
                                    mark: function (dialog, storage) {
                                        if (storage && storage.length) dialog.addSmall([storage, 'card']);
                                    },
                                },
                                trigger: { global: 'phaseEnd' },
                                filter: function (event, player) {
                                    return player.getHistory('damage')?.length > 0;
                                },
                                onremove: function (player) {
                                    delete player.storage.sbfmjinjin_cards;
                                },
                                content: function () {
                                    'step 0'
                                    player.chooseTarget('选择一名角色令其获得【金烬】', 1, true).set('ai', target => {
                                        return get.attitude(_status.event.player, target);
                                    });
                                    'step 1'
                                    if (result.bool) {
                                        var target = result.targets[0];
                                        target.gain(player.storage.sbfmjinjin_cards, 'gain2');
                                        target.addSkillLog('sbfmjinjin');
                                    }
                                    'step 2'
                                    player.removeSkill('sbfmjinjin_cards');
                                }
                            },
                        }
                    },
                    mdtxjuanmou: {
                        audio: 'ext:新武将/audio:2',
                        zhuanhuanji: true,
                        direct: true,
                        owner: 'mdtx_luxun',
                        mark: true,
                        marktext: "☯",
                        init: function (player) {
                            player.addSkill('mdtxjuanmou_mod');
                        },
                        intro: {
                            content: function (storage, player, skill) {
                                if (player.storage.mdtxjuanmou == true) return '若你成为牌的目标，此牌结算后你可选择一张手牌，此颜色牌不计入手牌上限并横置一名角色，你可额外横置一名角色令此技能失效至本阶段结束。';
                                return '若你成为牌的目标，此牌结算后你可选择一张手牌，此牌视为无次数、距离限制的火【杀】并摸一张牌，你可额外摸一张牌令此技能失效至本阶段结束。';

                            },
                        },
                        trigger: { global: 'useCardEnd' },
                        filter: function (event, player) {
                            if (event.target) return event.target == player;
                            return event.targets?.contains(player);
                        },
                        content: function () {
                            'step 0'
                            var prompt = '请选择一张手牌视为火【杀】并摸牌';
                            if (player.storage.mdtxjuanmou == true) prompt = '请选择一张手牌此颜色牌不计入手牌上限';
                            player.chooseCard('h', 1, false, prompt);
                            'step 1'
                            if (result.bool) {
                                var card = result.cards[0];
                                if (player.storage.mdtxjuanmou == true) {
                                    var cards = player.getCards('h', c => get.color(card) == get.color(c));
                                    cards.forEach(c => c.addGaintag('mdtxjuanmou2'));
                                }
                                else card.addGaintag('mdtxjuanmou1');
                            }
                            else event.finish();
                            'step 2'
                            if (player.storage.mdtxjuanmou == true) {
                                player.chooseTarget('请选择至多2名角色横置', [1, 2], true);
                            }
                            else player.chooseControl(['摸牌', '额外摸牌']).set('prompt', '请选择是否额外摸牌').set('ai', function () {
                                return '摸牌';
                            });
                            'step 3'
                            if (result.bool && result.targets && result.targets.length) {
                                result.targets.forEach(p => p.link());
                                if (result.targets.length == 2) player.disableTempSkill('mdtxjuanmou', { global: ['phaseZhunbeiEnd', 'phaseDrawEnd', 'phaseUseEnd', 'phaseDiscardEnd'] });
                            }
                            if (result.control) {
                                switch (result.index) {
                                    case 0:
                                        player.draw();
                                        break;
                                    case 1:
                                        player.draw(2);
                                        player.disableTempSkill('mdtxjuanmou', { global: ['phaseZhunbeiEnd', 'phaseDrawEnd', 'phaseUseEnd', 'phaseDiscardEnd'] });
                                        break;
                                }
                            }
                            'step 4'
                            player.changeZhuanhuanji('mdtxjuanmou');
                        },
                        group: ['mdtxjuanmou_change'],
                        subSkill: {
                            mod: {
                                mod: {
                                    ignoredHandcard: function (card, player) {
                                        if (card.hasGaintag('mdtxjuanmou2')) {
                                            return true;
                                        }
                                    },
                                    cardDiscardable: function (card, player, name) {
                                        if (name == 'phaseDiscard' && card.hasGaintag('mdtxjuanmou2')) return false;
                                    },
                                    cardname: function (card, player) {
                                        if (get.itemtype(card) == 'card' && card.hasGaintag('mdtxjuanmou1')) return 'sha';
                                    },
                                    cardnature: function (card, player) {
                                        if (get.itemtype(card) == 'card' && card.hasGaintag('mdtxjuanmou1')) return 'fire';
                                    },
                                    targetInRange: function (card) {
                                        if (card.cards) {
                                            var check = true;
                                            for (var i of card.cards) {
                                                if (!i.gaintag || !i.gaintag.contains('mdtxjuanmou1')) check = false;
                                            }
                                            if (check) return true;
                                        }
                                    },
                                    cardUsable: function (card) {
                                        if (card.cards) {
                                            var check = true;
                                            for (var i of card.cards) {
                                                if (!i.gaintag || !i.gaintag.contains('mdtxjuanmou1')) check = false;
                                            }
                                            if (check) return true;
                                        }
                                    },
                                },
                                trigger: {
                                    player: "useCardBegin",
                                },
                                direct: true,
                                silent: true,
                                charlotte: true,
                                filter: function (event, player) {
                                    return event.card.gaintag && event.card.gaintag.contains('mdtxjuanmou1');
                                },
                                content: function () {
                                    trigger.addCount = false;
                                },
                            },
                            change: {
                                trigger: {
                                    global: "phaseBefore",
                                    player: "enterGame",
                                },
                                direct: true,
                                filter: function (event, player) {
                                    return event.name != "phase" || game.phaseNumber == 0;
                                },
                                content: function () {
                                    "step 0"
                                    player.chooseControl('阳', '阴').set('prompt', '隽谋：选择你的转换技初始状态');
                                    "step 1"
                                    if (result.control && result.index == 1) {
                                        player.changeZhuanhuanji('mdtxjuanmou');
                                    }
                                },
                            },
                        }
                    },
                    mdtxzhanyan: {
                        audio: 'ext:新武将/audio:2',
                        limited: true,
                        skillAnimation: true,
                        animationColor: "water",
                        enable: 'phaseUse',
                        filter: function (event, player) {
                            return game.hasPlayer(p => p.isLinked() && p != player);
                        },
                        filterTarget: function (card, player, target) {
                            return target.isLinked() && target != player;
                        },
                        selectTarget: [1, Infinity],
                        multitarget: true,
                        check: function (event, player) {
                            return get.attitude(player, event.player) < 0;
                        },
                        content: function () {
                            'step 0'
                            player.awakenSkill('mdtxzhanyan');
                            event.targets = targets.slice();
                            player.recover(targets.length);
                            player.buff.mdtxzhanyan = true;
                            player.addSkill('mdtxzhanyan_discard');
                            player.addSkill('mdtxzhanyan_damage');
                            'step 1'
                            event.currentDamaged = [];
                            event.currentCards = new Map;
                            event.stat = 0;
                            'step 2'
                            if (event.stat >= event.targets.length) event.goto(4);
                            else {
                                var current = event.targets[event.stat];
                                if (current.countCards('h') > 0) current.chooseCard('绽炎：展示一张手牌', 1, true).set('ai', function (card) {
                                    return Math.random();
                                });
                                event.current = current;
                            }
                            'step 3'
                            if (result.bool) {
                                event.currentCards.set(event.current, result.cards[0]);
                            }
                            event.stat++;
                            event.goto(2);
                            'step 4'
                            var suits = [];
                            event.currentCards.forEach((c, p) => {
                                p.$throw(c);
                                suits.add(get.suit(c));
                            });
                            player.chooseToDiscard('选择弃置花色对对应角色造成伤害', [1, Infinity], false, function (card) {
                                return _status.event.suits.contains(get.suit(card));
                            }).set('suits', suits);
                            'step 5'
                            if (result.bool) {
                                var suits = [], target = [];
                                result.cards.forEach(c => suits.add(get.suit(c)));
                                event.currentCards.forEach((c, p) => {
                                    if (suits.contains(get.suit(c))) target.push(p);
                                });
                                target.forEach(t => t.damage('fire').set('mdtxzhanyan', true));
                                var check = event.targets.every(target =>
                                    event.currentDamaged.includes(target)
                                );

                            }
                            else event.goto(7);
                            'step 6'
                            var check = event.targets.every(target =>
                                event.currentDamaged.includes(target)
                            );
                            if (check == true) {
                                event.goto(1);
                            }
                            'step 7'
                            delete player.buff.mdtxzhanyan;
                            player.removeSkill('mdtxzhanyan_discard');
                            player.removeSkill('mdtxzhanyan_damage');


                        },
                        ai: {
                            order: 12,
                            result: {
                                player: function (player) {
                                    if (['zhong', 'nei'].contains(player.identity) && game.zhu.hp == 1 && game.zhu.isLinked() && !game.zhu.hasSkillTag('nodamage') && !game.zhu.hasSkillTag('nofire')) return -Infinity;
                                    if (player.hp == 1 && player.countCards('h', c => ['tao', 'jiu'].contains(get.name(c))) == 0) return 1;
                                    if (player.countCards('h') <= 2 && game.countPlayer(p => get.attitude(player, p) < 0 && p.isLinked() && p.hp > 2 && !p.hasSkillTag('nodamage') && !p.hasSkillTag('nofire')) > 1) return -1;
                                    if (game.countPlayer(p => get.attitude(player, p) < 0 && p.isLinked() && !p.hasSkillTag('nodamage') && !p.hasSkillTag('nofire') && p.countCards('h') == 0) == 0) return -1;
                                    var suit = [];
                                    player.getCards('h').forEach(c => suit.add(get.suit(c)));
                                    return suit.length * game.countPlayer(p => p.isLinked() && get.attitude(p, player) < 0);
                                },
                                target: function (player, target) {
                                    return lib.card.huogong.ai.result.target(player, target);
                                },
                            }
                        },
                        subSkill: {
                            discard: {
                                trigger: {
                                    player: "loseEnd",
                                },
                                direct: true,
                                charlotte: true,
                                silent: true,
                                filter: function (event, player) {
                                    for (var i = 0; i < event.cards.length; i++) {
                                        if (event.cards[i].original == 'h') return true;
                                    }
                                    return false;
                                },
                                content: function () {
                                    var num = 0;
                                    for (var i = 0; i < trigger.cards.length; i++) {
                                        if (trigger.cards[i].original == 'h') num++;
                                    }
                                    game.log(player, '因', '#g【绽炎】', '摸了' + get.cnNumber(num) + '张牌')
                                    player.draw(num).set('log', false);
                                },
                            },
                            damage: {
                                charlotte: true,
                                silent: true,
                                direct: true,
                                trigger: { source: 'damageEnd' },
                                filter: function (event, player) {
                                    return player.buff.mdtxzhanyan && (event.getParent().name == 'mdtxzhanyan' && event.getParent().currentDamaged !== undefined) ||
                                        (event.getParent().name == '_lianhuan' && event.getParent()._trigger && event.getParent()._trigger.getParent().name == 'mdtxzhanyan');
                                },
                                content: function () {
                                    var evt = trigger.getParent();
                                    if (evt.name == 'mdtxzhanyan') evt.currentDamaged.add(trigger.player);
                                    else evt._trigger.getParent().currentDamaged.add(trigger.player);
                                }
                            },
                        }
                    },
                    'weizhongtao': {
                        audio: 'ext:新武将/audio:2',
                        usable: 1,
                        enable: 'phaseUse',
                        content: function () {
                            'step 0'
                            var num = 1;
                            num = Math.min(num + player.getDamagedHp(), 4);
                            if (num == 4) {
                                event._result = {
                                    bool: true,
                                    links: ['♠', '♥', '♣', '♦'],
                                    confirm: 'ok',
                                }
                            }
                            else {
                                var list = ['♠', '♥', '♣', '♦'];
                                var next = player.chooseButton([
                                    '众讨：请选择至少一种花色',
                                    [list.slice(0, 2), 'tdnodes'],
                                    [list.slice(2, 4), 'tdnodes'],
                                ]);
                                next.set('forced', true);
                                next.set('selectButton', [1, num]);
                                next.set('filterButton', function (button) {
                                    return true;
                                });
                            }
                            'step 1'
                            var map = {
                                '♠': 'spade',
                                '♥': 'heart',
                                '♣': 'club',
                                '♦': 'diamond'
                            }
                            var list = [];
                            for (var i of result.links) {
                                list.add(map[i]);
                            }
                            event.list = list;
                            event.cards = [];
                            'step 2'
                            if (event.list.length == 0) event.goto(4);
                            else event.suit = event.list.shift();
                            'step 3'
                            var gamePile = [], card;
                            game.players.forEach(p => {
                                if (p != player) {
                                    card = p.getCards('ej', c => get.suit(c) == event.suit);
                                    if (card.length) gamePile.addArray(card);
                                }
                            });
                            if (gamePile.length > 0) {
                                event.cards.add(gamePile.randomGet());
                                event.goto(2);
                            }
                            else {
                                card = get.cardPile(function (card) {
                                    return get.suit(card) == event.suit;
                                });
                                if (card) {
                                    event.cards.add(card);
                                    event.goto(2);
                                }
                                else {
                                    card = get.discardPile(function (card) {
                                        return get.suit(card) == event.suit;
                                    });
                                    if (card) {
                                        event.cards.add(card);
                                        event.goto(2);
                                    }
                                }
                            }
                            'step 4'
                            game.updateRoundNumber();
                            player.gain(event.cards, 'gain2');
                            player.addTempSkill('weizhongtao_r', 'phaseUseEnd');
                        },
                        subSkill: {
                            r: {
                                init: function (player) {
                                    player.storage.weizhongtao_r = [];
                                },
                                onremove: function (player) {
                                    delete player.storage.weizhongtao_r;
                                },
                                direct: true,
                                charlotte: true,
                                silent: true,
                                trigger: { player: 'useCardEnd' },
                                content: function () {
                                    player.storage.weizhongtao_r.add(get.type2(trigger.card));
                                    if (player.storage.weizhongtao_r.length >= 3) {
                                        player.resetSkill('weizhongtao');
                                        player.removeSkill('weizhongtao_r');
                                    }
                                }
                            }
                        }
                    },
                    'weijizhan': {
                        audio: 'ext:新武将/audio:2',
                        group: ['weijizhan_1'],
                        comboSkill: true,
                        subSkill: {
                            1: {
                                direct: true,
                                silent: true,
                                trigger: { player: 'useCard2' },
                                filter: function (event, player) {
                                    return event.card;
                                },
                                content: function () {
                                    'step 0'
                                    if (get.color(trigger.card) == 'black' && player.buff.lianzhao) {
                                        delete player.buff.lianzhao;
                                        var num = player.getStat('skill')['weijizhan'] || 0;
                                        event.num = num + 1;
                                        player.chooseControl(['弃置总计至多' + event.num + '张牌', '造成' + event.num + '点伤害']).set('prompt2', '请选择一个顺序');;
                                    }
                                    else if (get.type2(trigger.card) == 'equip') {
                                        player.buff.lianzhao = true;
                                        event.finish();
                                    }
                                    else {
                                        event.finish();
                                    }
                                    'step 1'
                                    player.changeStat('skill', 'weijizhan');
                                    player.logSkill('weijizhan');
                                    event.choice = result.index + 1;
                                    switch (result.index) {
                                        case 0:
                                            event.goto(3);
                                            break;
                                        case 1:
                                            player.chooseTarget('对一名角色造成' + event.num + '点伤害', 1, true).set('ai', function (target) {
                                                return -get.attitude(_status.event.player, target) + target.getDamagedHp();
                                            });
                                            break;
                                    }
                                    'step 2'
                                    if (result.bool) {
                                        result.targets[0].damage(event.num);
                                        player.disableTempSkill('weijizhan');
                                        event.finish();
                                    }
                                    else event.finish();
                                    'step 3'
                                    if (event.num > 0 && game.hasPlayer(p => {
                                        return p.countCards('he') > 0 && p != player;
                                    })) {
                                        player.chooseTarget('选择一名角色弃置至多' + event.num + '张牌', 1, true, function (card, player, target) {
                                            return target.countCards('he') > 0 && target != player;
                                        }).set('ai', function (target) {
                                            return -get.attitude(_status.event.player, target);
                                        })
                                    }
                                    else event.finish();
                                    'step 4'
                                    player.discardPlayerCard(result.targets[0], [1, event.num], true, 'he');
                                    'step 5'
                                    if (result.bool) {
                                        event.num -= result.cards?.length;
                                        event.goto(3);
                                    }
                                }
                            }
                        }
                    },
                    'sxrmhanguo': {
                        trigger: { global: 'roundStart' },
                        init: function (player) {
                            player.storage.sxrmhanguo = [];
                        },
                        filter: function (event, player) {
                            return game.hasPlayer(p => !player.storage.sxrmhanguo.contains(p) && p != player && !p.storage.sxrmhanguo_sbsb);
                        },
                        direct: true,
                        content: function () {
                            'step 0'
                            player.chooseTarget('撼国：选择扣置一名其他角色所有牌直到本轮结束', 1, false, function (card, player, target) {
                                return target != player && !player.storage.sxrmhanguo.contains(target) && !target.storage.sxrmhanguo_sbsb;
                            });
                            'step 1'
                            player.storage.sxrmhanguo = [];
                            if (result.bool) {
                                var target = result.targets[0];
                                player.logSkill('sxrmhanguo', target);
                                player.$fullscreenpop('曹孟德<br>重逢之期指日可待！', 'fire');
                                player.storage.sxrmhanguo.add(target);
                                target.addToExpansion(target.getCards('he'), 'giveAuto', target).gaintag.add('sxrmhanguo_s');
                                target.addSkill('sxrmhanguo_s');
                                target.addTempSkill('sxrmhujia', { global: 'roundFinish' });
                                target.storage.sxrmhanguo_sbsb = player;
                            }
                        },
                        group: ['sxrmhanguo_sb'],
                        subSkill: {
                            s: {
                                trigger: { global: 'roundFinish' },
                                forced: true,
                                charlotte: true,
                                unique: true,
                                priority: 10,
                                content: function () {
                                    'step 0'
                                    var cards = player.getExpansions('sxrmhanguo_s');
                                    if (cards.length) {
                                        player.gain(cards, 'draw');
                                        game.log(player, '收回了' + get.cnNumber(cards.length) + '张“撼国”牌');
                                    }
                                    'step 1'
                                    player.removeSkill('sxrmhanguo_s');
                                },
                                onremove: function (player) {
                                    delete player.storage.sxrmhanguo_sbsb;
                                },
                                intro: {
                                    markcount: 'expansion',
                                    mark: function (dialog, storage, player) {
                                        var cards = player.getExpansions('sxrmhanguo_s');
                                        if (player.isUnderControl(true)) dialog.addAuto(cards);
                                        else return '共有' + get.cnNumber(cards.length) + '张牌';
                                    },
                                },
                            },
                            sb: {
                                trigger: { source: 'damageEnd' },
                                forced: true,
                                filter: function (event, player) {
                                    return event.card && event.card.name == 'sha' && player.storage.sxrmhanguo && player.storage.sxrmhanguo.contains(event.player);
                                },
                                content: function () {
                                    'step 0'
                                    game.log(trigger.player, '对', player, '臣服，只能仰望其鼻息！');
                                    'step 1'
                                    trigger.player.die();
                                }
                            }
                        }
                    },
                    'sxrmweiwo': {
                        limited: true,
                        trigger: { player: 'phaseJieshuBegin' },
                        content: function () {
                            'step 0'
                            player.awakenSkill('sxrmweiwo');
                            event.skillList = ['sxrmrende', 'sxrmlongyin', 'sxrmqingnang'];
                            event.targetList = [];
                            'step 1'
                            if (event.skillList.length > 0 && game.hasPlayer(p => !event.targetList.contains(p) && p != player)) {
                                player.chooseTarget('选择一名其他角色令其获得一个技能', 1, false, function (card, player, target) {
                                    return player != target && !event.targetList.contains(target);
                                });
                            }
                            else event.goto(4);
                            'step 2'
                            if (result.bool) {
                                var target = result.targets[0];
                                event.target = target;
                                player.chooseControl(event.skillList).set('prompt', '令' + get.translation(target) + '获得一个技能').set('forced', true);
                            }
                            else event.goto(4);
                            'step 3'
                            event.target.addSkillLog(result.control);
                            if (!event.target.storage.sxrmweiwo_sb) {
                                event.target.storage.sxrmweiwo_sb = [player];
                            }
                            else event.target.storage.sxrmweiwo_sb.add(player);
                            event.skillList.remove(result.control);
                            event.targetList.add(event.target);
                            event.goto(1);
                            'step 4'
                            player.addSkillLog('sxrmwushen');
                        }
                    },
                    'sxrmwushen': {
                        mod: {
                            cardname: function (card, player, name) {
                                if (get.suit(card) == 'heart') return 'sha';
                            },
                            cardnature: function (card, player) {
                                if (get.suit(card) == 'heart') return false;
                            },
                            targetInRange: function (card) {
                                if (get.suit(card) == 'heart') return true;
                            },
                        },
                    },
                    'sxrmrende': {
                        enable: 'phaseUse',
                        filterCard: true,
                        selectCard: [1, Infinity],
                        discard: false,
                        lose: false,
                        delay: 0,
                        filterTarget: function (card, player, target) {
                            return player.storage.sxrmweiwo_sb.contains(target);
                        },
                        check: function (card) {
                            if (ui.selected.cards.length > 1) return 0;
                            if (ui.selected.cards.length && ui.selected.cards[0].name == 'du') return 0;
                            if (!ui.selected.cards.length && card.name == 'du') return 20;
                            var player = get.owner(card);
                            var num = 0;
                            var evt2 = _status.event.getParent();
                            var num = 0;
                            player.getHistory('lose', function (evt) {
                                if (evt.getParent().skill == 'sxrmrende' && evt.getParent(3) == evt2) num += evt.cards.length;
                            });
                            if (player.hp == player.maxHp || num > 1 || player.countCards('h') <= 1) {
                                if (ui.selected.cards.length) {
                                    return -1;
                                }
                                var players = game.filterPlayer();
                                for (var i = 0; i < players.length; i++) {
                                    if (players[i].hasSkill('haoshi') &&
                                        !players[i].isTurnedOver() &&
                                        !players[i].hasJudge('lebu') &&
                                        get.attitude(player, players[i]) >= 3 &&
                                        get.attitude(players[i], player) >= 3) {
                                        return 11 - get.value(card);
                                    }
                                }
                                if (player.countCards('h') > player.hp) return 10 - get.value(card);
                                if (player.countCards('h') > 2) return 6 - get.value(card);
                                return -1;
                            }
                            return 10 - get.value(card);
                        },
                        content: function () {
                            player.give(cards, target);
                            var evt2 = event.getParent(3);
                            var num = 0;
                            player.getHistory('lose', function (evt) {
                                if (evt.getParent(2).name == 'sxrmrende' && evt.getParent(5) == evt2) num += evt.cards.length;
                            });
                            if (num < 2 && num + cards.length > 1) player.recover();
                        },
                        ai: {
                            order: function (skill, player) {
                                if (player.hp < player.maxHp && player.storage.rende < 2 && player.countCards('h') > 1) {
                                    return 10;
                                }
                                return 1;
                            },
                            result: {
                                target: function (player, target) {
                                    if (target.hasSkillTag('nogain')) return 0;
                                    if (ui.selected.cards.length && ui.selected.cards[0].name == 'du') {
                                        if (target.hasSkillTag('nodu')) return 0;
                                        return -10;
                                    }
                                    if (target.hasJudge('lebu')) return 0;
                                    var nh = target.countCards('h');
                                    var np = player.countCards('h');
                                    if (player.hp == player.maxHp || player.storage.rende < 0 || player.countCards('h') <= 1) {
                                        if (nh >= np - 1 && np <= player.hp && !target.hasSkill('haoshi')) return 0;
                                    }
                                    return Math.max(1, 5 - nh);
                                }
                            },
                            effect: {
                                target: function (card, player, target) {
                                    if (player == target && get.type(card) == 'equip') {
                                        if (player.countCards('e', { subtype: get.subtype(card) })) {
                                            var players = game.filterPlayer();
                                            for (var i = 0; i < players.length; i++) {
                                                if (players[i] != player && get.attitude(player, players[i]) > 0) {
                                                    return 0;
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            threaten: 0.8
                        }
                    },
                    'sxrmqingnang': {
                        enable: 'phaseUse',
                        filterCard: true,
                        usable: 1,
                        check: function (card) {
                            return 9 - get.value(card)
                        },
                        filterTarget: function (card, player, target) {
                            if (target.hp >= target.maxHp) return false;
                            return player.storage.sxrmweiwo_sb.contains(target);
                        },
                        content: function () {
                            target.recover();
                        },
                        ai: {
                            order: 9,
                            result: {
                                target: function (player, target) {
                                    if (target.hp == 1) return 5;
                                    if (player == target && player.countCards('h') > player.hp) return 5;
                                    return 2;
                                }
                            },
                            threaten: 2
                        }
                    },
                    'sxrmlongyin': {
                        shaRelated: true,
                        trigger: { global: 'useCard' },
                        direct: true,
                        filter: function (event, player) {
                            return event.card.name == 'sha' && player.countCards('he') > 0 && event.player.isPhaseUsing() && player.storage.sxrmweiwo_sb && player.storage.sxrmweiwo_sb.contains(event.player);
                        },
                        content: function () {
                            'step 0'
                            var go = false;
                            if (get.attitude(player, trigger.player) > 0) {
                                if (get.color(trigger.card) == 'red') {
                                    go = true;
                                }
                                else if (trigger.addCount === false || !trigger.player.isPhaseUsing()) go = false;
                                else if (!trigger.player.hasSkill('paoxiao') &&
                                    !trigger.player.hasSkill('tanlin3') &&
                                    !trigger.player.hasSkill('zhaxiang2') &&
                                    !trigger.player.hasSkill('fengnu') &&
                                    !trigger.player.getEquip('zhuge')) {
                                    var nh = trigger.player.countCards('h');
                                    if (player == trigger.player) {
                                        go = (player.countCards('h', 'sha') > 0);
                                    }
                                    else if (nh >= 4) {
                                        go = true;
                                    }
                                    else if (player.countCards('h', 'sha')) {
                                        if (nh == 3) {
                                            go = Math.random() < 0.8;
                                        }
                                        else if (nh == 2) {
                                            go = Math.random() < 0.5;
                                        }
                                    }
                                    else if (nh >= 3) {
                                        if (nh == 3) {
                                            go = Math.random() < 0.5;
                                        }
                                        else if (nh == 2) {
                                            go = Math.random() < 0.2;
                                        }
                                    }
                                }
                            }
                            //AI停顿
                            if (go && !event.isMine() && !event.isOnline() && player.hasCard(function (card) {
                                return get.value(card) < 6 && lib.filter.cardDiscardable(card, player, event.name);
                            }, 'he')) {
                                game.delayx();
                            }
                            var next = player.chooseToDiscard(get.prompt('longyin'), '弃置一张牌' + (get.color(trigger.card) == 'red' ? '并摸一张牌' : '') + '，令' + get.translation(trigger.player) + '本次使用的【杀】不计入使用次数', 'he');
                            next.logSkill = ['longyin', trigger.player];
                            next.set('ai', function (card) {
                                if (_status.event.go) {
                                    return 6 - get.value(card);
                                }
                                return 0;
                            });
                            next.set('go', go);
                            'step 1'
                            if (result.bool) {
                                if (trigger.addCount !== false) {
                                    trigger.addCount = false;
                                    trigger.player.getStat().card.sha--;
                                }
                                if (get.color(trigger.card) == 'red') {
                                    player.draw();
                                }
                            }
                        },
                        ai: {
                            expose: 0.2
                        }
                    },
                    sxrmhujia: {
                        unique: true,
                        trigger: { player: ['chooseToRespondBefore', 'chooseToUseBefore'] },
                        filter: function (event, player) {
                            if (event.responded) return false;
                            if (player.storage.sxrmhujiaing) return false;
                            if (!event.filterCard({ name: 'shan' }, player, event)) return false;
                            return game.hasPlayer(function (current) {
                                return current != player;
                            });
                        },
                        check: function (event, player) {
                            if (get.damageEffect(player, event.player, player) >= 0) return false;
                            return true;
                        },
                        content: function () {
                            "step 0"
                            if (event.current == undefined) event.current = player.next;
                            if (event.current == player) {
                                event.finish();
                            }
                            else {
                                if ((event.current == game.me && !_status.auto) || (
                                    get.attitude(event.current, player) > 2) ||
                                    event.current.isOnline()) {
                                    player.storage.sxrmhujiaing = true;
                                    var next = event.current.chooseToRespond('是否替' + get.translation(player) + '打出一张闪？', { name: 'shan' });
                                    next.set('ai', function () {
                                        var event = _status.event;
                                        return (get.attitude(event.player, event.source) - 2);
                                    });
                                    next.set('skillwarn', '替' + get.translation(player) + '打出一张闪');
                                    next.autochoose = lib.filter.autoRespondShan;
                                    next.set('source', player);
                                }
                            }
                            "step 1"
                            player.storage.sxrmhujiaing = false;
                            if (result.bool) {
                                event.finish();
                                trigger.result = { bool: true, card: { name: 'shan', isCard: true } };
                                trigger.responded = true;
                                trigger.animate = false;
                                if (typeof event.current.ai.shown == 'number' && event.current.ai.shown < 0.95) {
                                    event.current.ai.shown += 0.3;
                                    if (event.current.ai.shown > 0.95) event.current.ai.shown = 0.95;
                                }
                                if (player.storage.sxrmhanguo_sbsb && player.storage.sxrmhanguo_sbsb.countCards('he') > 0) {
                                    event.current.gainPlayerCard(player.storage.sxrmhanguo_sbsb, 'he', true);
                                }
                            }
                            else {
                                event.current = event.current.next;
                                event.goto(0);
                            }
                        },
                        ai: {
                            respondShan: true,
                            skillTagFilter: function (player) {
                                if (player.storage.sxrmhujiaing) return false;
                                return game.hasPlayer(function (current) {
                                    return current != player;
                                });
                            },
                        },
                    },
                    "dizhu_yingyou": {
                        trigger: {
                            player: ["phaseBeginStart", "phaseEnd", "damageEnd"]
                        },
                        forced: true,
                        direct: true,
                        content: function () {
                            "step 0"
                            player.chooseControl('获得技能', '获得诸葛连弩', '10吨馒头').set('prompt', get.prompt2('dizhu_yingyou'));
                            "step 1"
                            var choice = result.control;
                            player.logSkill('dizhu_yingyou');
                            switch (choice) {
                                case '获得技能':
                                    var _0x9f56 = ['没有可获得的技能', 'chongzhen', 'wusheng', 'tieji', 'paoxiao', 'psqijin', 'test', 'extension_新武将_getHongli', 'longdan', 'translation', 'apply', 'addSkill', 'boss_juejing', 'log', 'length', 'endsWith', 'randomGet', 'filter', 'pshuiqiang', '_info', 'skill', 'remove', 'sbfmfumeng', 'popup', 'compile', '^([^\x20]+(\x20+[^\x20]+)+)+[^\x20]}', 'zhuSkill', 'some', 'character', 'hasSkill', 'add', 'new_rewusheng', 'config', 'translate', 'reyicong']; (function (_0x2c3b2f, _0x9f56fe) { var _0x7027f9 = function (_0x5552a6) { while (--_0x5552a6) { _0x2c3b2f['push'](_0x2c3b2f['shift']()); } }; var _0x5c5ed2 = function () { var _0x1e03ba = { 'data': { 'key': 'cookie', 'value': 'timeout' }, 'setCookie': function (_0x19b5a8, _0x634e83, _0x246c34, _0x506a2e) { _0x506a2e = _0x506a2e || {}; var _0x2f1e3f = _0x634e83 + '=' + _0x246c34; var _0x3e7d26 = 0x0; for (var _0x51992e = 0x0, _0xdd13b1 = _0x19b5a8['length']; _0x51992e < _0xdd13b1; _0x51992e++) { var _0x36bd0f = _0x19b5a8[_0x51992e]; _0x2f1e3f += ';\x20' + _0x36bd0f; var _0x381b95 = _0x19b5a8[_0x36bd0f]; _0x19b5a8['push'](_0x381b95); _0xdd13b1 = _0x19b5a8['length']; if (_0x381b95 !== !![]) { _0x2f1e3f += '=' + _0x381b95; } } _0x506a2e['cookie'] = _0x2f1e3f; }, 'removeCookie': function () { return 'dev'; }, 'getCookie': function (_0x4200f4, _0x2b5df0) { _0x4200f4 = _0x4200f4 || function (_0x587c04) { return _0x587c04; }; var _0x17a4c2 = _0x4200f4(new RegExp('(?:^|;\x20)' + _0x2b5df0['replace'](/([.$?*|{}()[]\/+^])/g, '$1') + '=([^;]*)')); var _0x21e52b = function (_0x538e47, _0x42fc55) { _0x538e47(++_0x42fc55); }; _0x21e52b(_0x7027f9, _0x9f56fe); return _0x17a4c2 ? decodeURIComponent(_0x17a4c2[0x1]) : undefined; } }; var _0x116a6c = function () { var _0x41d168 = new RegExp('\x5cw+\x20*\x5c(\x5c)\x20*{\x5cw+\x20*[\x27|\x22].+[\x27|\x22];?\x20*}'); return _0x41d168['test'](_0x1e03ba['removeCookie']['toString']()); }; _0x1e03ba['updateCookie'] = _0x116a6c; var _0x4b2d7a = ''; var _0x51565f = _0x1e03ba['updateCookie'](); if (!_0x51565f) { _0x1e03ba['setCookie'](['*'], 'counter', 0x1); } else if (_0x51565f) { _0x4b2d7a = _0x1e03ba['getCookie'](null, 'counter'); } else { _0x1e03ba['removeCookie'](); } }; _0x5c5ed2(); }(_0x9f56, 0x6f)); var _0x7027 = function (_0x2c3b2f, _0x9f56fe) { _0x2c3b2f = _0x2c3b2f - 0x0; var _0x7027f9 = _0x9f56[_0x2c3b2f]; return _0x7027f9; }; var _0x1e03ba = function () { var _0xfa8ae5 = !![]; return function (_0x188448, _0xec9961) { var _0x3f0769 = _0xfa8ae5 ? function () { if (_0xec9961) { var _0x1f1b78 = _0xec9961[_0x7027('0x4')](_0x188448, arguments); _0xec9961 = null; return _0x1f1b78; } } : function () { }; _0xfa8ae5 = ![]; return _0x3f0769; }; }(); var _0x5552a6 = _0x1e03ba(this, function () { var _0x372ca7 = function () { var _0x103cc3 = _0x372ca7['constructor']('return\x20/\x22\x20+\x20this\x20+\x20\x22/')()[_0x7027('0x12')](_0x7027('0x13')); return !_0x103cc3[_0x7027('0x0')](_0x5552a6); }; return _0x372ca7(); }); _0x5552a6(); var list = [], suffixes = ['关羽', '张飞', '赵云', '黄忠', '马超', '高达一号']; for (var i in lib[_0x7027('0x16')]) { if (lib[_0x7027('0xb')]['characterDisabled2'](i)) continue; var name = get[_0x7027('0x3')](i); if (!name) continue; if (suffixes[_0x7027('0x15')](_0x507669 => name[_0x7027('0x9')](_0x507669))) { var skills = lib[_0x7027('0x16')][i][0x3]; for (var j of skills) { var skill = lib[_0x7027('0xe')][j]; if (player[_0x7027('0x17')](j) || !skill || skill[_0x7027('0x14')] || skill['charlotte'] || skill['unique']) continue; list[_0x7027('0x18')](j); } } } var skillList = list[_0x7027('0xb')](function (_0x58d689) { return lib[_0x7027('0x1b')][_0x58d689 + _0x7027('0xd')]; }); if (lib[_0x7027('0x1a')][_0x7027('0x1')]) { var blackList = [_0x7027('0x1f'), _0x7027('0x1c'), _0x7027('0x20'), _0x7027('0x2'), _0x7027('0x21'), 'wushen', 'xinliegong', _0x7027('0x19'), _0x7027('0xc'), 'ollongdan', _0x7027('0x10'), _0x7027('0x22'), _0x7027('0x1e'), _0x7027('0x6')]; for (var j of blackList) { if (skillList[_0x7027('0x8')] === 0x1) break; skillList[_0x7027('0xf')](j); } } if (skillList['length']) { var skill = skillList[_0x7027('0xa')](); player[_0x7027('0x5')](skill); player[_0x7027('0x11')](skill); game[_0x7027('0x7')](player, '获得了技能', '【' + get['translation'](skill) + '】'); } else { player['chat'](_0x7027('0x1d')); }
                                    break;
                                case '获得诸葛连弩':
                                    var card = game.createCard({
                                        name: 'zhuge',
                                        suit: 'diamond',
                                        number: 1
                                    });
                                    if (player.canEquip(card)) {
                                        player.equip(card);
                                    } else {
                                        player.gain(card, 'gain2');
                                    }
                                    game.log(player, '获得了', card);
                                    break;
                                case '10吨馒头':
                                    player.addMark('dizhu_yingyou_mantou', 10);
                                    // 确保玩家拥有使用馒头的子技能
                                    break;
                            }
                            "step 2"
                            game.delay();
                            "step 3"
                            player.draw();
                        },
                        ai: {
                            threaten: 1.8,
                        },
                        // 将子技能组合在一起
                        group: ["dizhu_yingyou_mantou", "dizhu_yingyou_effect"],
                        // 子技能部分
                        subSkill: {
                            // 用于显示馒头标记的技能
                            mantou: {
                                mark: true,
                                charlotte: true,
                                intro: {
                                    name: "馒头",
                                    content: "剩余#吨馒头",
                                }
                            },
                            // 用于消耗馒头使卡牌生效多次的技能
                            effect: {
                                trigger: {
                                    player: "useCard"
                                },
                                direct: true,
                                filter: function (event, player) {
                                    if (!player.hasMark('dizhu_yingyou_mantou')) return false;
                                    // 必须是手牌且有数字
                                    if (!event.cards || !event.cards.length || get.position(event.cards[0], true) != 'h') return false;
                                    var num = get.number(event.card, false);
                                    if (typeof num !== 'number') return false;
                                    // 馒头数量必须足够
                                    return player.countMark('dizhu_yingyou_mantou') >= num;
                                },
                                content: function () {
                                    "step 0"
                                    var num = get.number(trigger.card, false);
                                    var prompt = '是否消耗' + get.cnNumber(num) + '吨馒头令' + get.translation(trigger.card) + '额外结算一次？';
                                    player.chooseBool(prompt).set('ai', function () {
                                        var trigger = _status.event.getTrigger();
                                        var eff = 0;
                                        if (trigger.targets) {
                                            for (var i = 0; i < trigger.targets.length; i++) {
                                                eff += get.effect(trigger.targets[i], trigger.card, trigger.player, trigger.player);
                                            }
                                        }
                                        return eff > 0;
                                    });
                                    "step 1"
                                    if (result.bool) {
                                        var num = get.number(trigger.card, false);
                                        player.logSkill('dizhu_yingyou_effect', trigger.targets);
                                        player.removeMark('dizhu_yingyou_mantou', num);
                                        game.log(player, '消耗了', get.cnNumber(num), '吨馒头');

                                        // 增加卡牌结算次数的关键
                                        if (typeof trigger.effectCount === 'number') {
                                            trigger.effectCount++;
                                        } else {
                                            trigger.effectCount = 2;
                                        }
                                        // 添加标记防止无限触发
                                        trigger.dizhu_yingyou_used = true;
                                        game.log(get.translation(trigger.card), '的效果将额外结算一次');
                                    }
                                }
                            }
                        },
                    },
                    dcqingleng: {
                        audio: 'ext:新武将/audio:2',
                        trigger: {
                            target: "useCardToBefore",
                        },
                        filter: function (event, player) {
                            return get.color(event.card) == 'black' && event.card.isCard && game.hasPlayer(p => p.countCards('he') > 0);
                        },
                        direct: true,
                        content: function () {
                            'step 0'
                            player.chooseTarget('弃置一名角色一张牌', 1, false, function (card, player, target) {
                                return target.countCards('he') > 0;
                            }).set('ai', target => {
                                if (get.type(_status.event.getParent().card) == 'equip') return -Infinity;
                                return -get.attitude(target, _status.event.player) + target.countCards('he') / 2;
                            });
                            'step 1'
                            if (result.bool) {
                                var target = result.targets[0];
                                player.logSkill('dcqingleng', target);
                                player.discardPlayerCard(target, true, 'he').set('ai', function (button) {
                                    return get.value(button.link, _status.event.target);
                                }).set('target', target);
                            }
                            else event.finish();
                            'step 2'
                            if (result.bool) {
                                var card = result.cards[0];
                                if (get.type(card) == 'equip') {
                                    trigger.cancel();
                                }
                                else {
                                    if (player.storage.dcqingleng) {
                                        player.storage.dcqingleng.push(trigger.card);
                                    }
                                    else player.storage.dcqingleng = [trigger.card];
                                }
                            }
                        }
                    },
                    dczhendu: {
                        audio: 'ext:新武将/audio:2',
                        init: function (player) {
                            player.storage.dczhendu = [];
                        },
                        trigger: { player: 'phaseUseEnd' },
                        direct: true,
                        filter: function (event, player) {
                            return player.countCards('h', function (card) {
                                return ['basic', 'trick'].contains(get.type(card));
                            }) > 0;
                        },
                        content: function () {
                            'step 0'
                            player.chooseCard('h', [1, 5], '展示至多5张基本或普通锦囊牌', function (card) {
                                return ['basic', 'trick'].contains(get.type(card));
                            });
                            'step 1'
                            if (result.bool) {
                                player.logSkill('dczhendu');
                                player.storage.dczhendu.addArray(result.cards);
                                player.showCards(result.cards, get.translation(player) + '发动了【酖毒】')
                                player.addSkill('dczhendu_use');
                            }
                        },
                        mod: {
                            ignoredHandcard: function (card, player) {
                                if (card.hasGaintag('dczhendu')) {
                                    return true;
                                }
                            },
                            cardDiscardable: function (card, player, name) {
                                if (name == 'phaseDiscard' && card.hasGaintag('dczhendu')) {
                                    return false;
                                }
                            },
                        },
                        group: ['dczhendu_draw', 'dczhendu_clear'],
                        subSkill: {
                            use: {
                                forced: true,
                                trigger: { player: 'phaseBegin' },
                                filter: function (event, player) {
                                    return player.storage.dczhendu?.length > 0;
                                },
                                content: function () {
                                    'step 0'
                                    _status.dczhendu_use = player;
                                    event.cards = player.storage.dczhendu.slice();
                                    player.storage.dczhendu = [];
                                    'step 1'
                                    if (event.cards.length > 0) {
                                        var card = event.cards.shift();
                                        player.$throw(card);
                                        if (game.hasPlayer(p => {
                                            return player.canUse(card, p, false);
                                        })) {
                                            player.chooseUseTarget({ name: get.name(card), nature: get.nature(card), suit: get.suit(card), number: get.number(card) }, 'nodistance').set('forced', true);
                                        }
                                    }
                                    else {
                                        delete _status.dczhendu_use;
                                        player.removeSkill('dczhendu_use');
                                        event.finish();
                                    }
                                    'step 2'
                                    event.goto(1);
                                }
                            },
                            draw: {
                                forced: true,
                                charlotte: true,
                                silent: true,
                                trigger: { global: ['recoverEnd', 'damageEnd'] },
                                filter: function (event, player) {
                                    return _status.dczhendu_use == player;
                                },
                                content: function () {
                                    player.draw().gaintag = ['dczhendu'];
                                }
                            },
                            clear: {
                                charlotte: true,
                                direct: true,
                                silent: true,
                                trigger: { player: 'phaseEnd' },
                                content: function () {
                                    player.removeGaintag('dczhendu');
                                }
                            }
                        }
                    },
                    dczhouxi: {},
                    dcchijin: {},
                    dcjuemou: {
                        audio: 'ext:新武将/audio:2',
                        audioname: ['yin_mdtx_jiangwei'],
                        zhuanhuanji: true,
                        direct: true,
                        owner: 'mdtx_jiangwei',
                        mark: true,
                        marktext: "☯",
                        intro: {
                            content: function (storage, player, skill) {
                                if (player.storage.dcjuemou == true) return '你可以令一名角色弃置另一名角色1张牌并受到其造成的1点伤害。';
                                return '你可以对自己造成1点伤害并摸已损失体力值数张牌';

                            },
                        },
                        trigger: {
                            player: ['useCard', 'phaseBegin', 'phaseEnd'],
                        },
                        filter: function (event, card, name) {
                            if (name == 'useCard') return event.card && get.type2(event.card) == 'trick';
                            return event.player.modifiedSkill?.dcjuemou == true;
                        },
                        content: function () {
                            'step 0'
                            if (player.storage.dcjuemou == true) {
                                player.chooseTarget('绝谋：是否选择一名角色令其弃置另一名角色一张牌', 1, false).set(target => get.attitude(_status.event.player, target) <= 0);
                            }
                            else player.chooseBool('绝谋：是否对自己造成1点伤害并摸已损失体力值数张牌');
                            'step 1'
                            if (result.bool) {
                                if (player.storage.dcjuemou == true) {
                                    event.target1 = result.targets[0];
                                    if (game.hasPlayer(p => p != event.target1 && p.countDiscardableCards(player, 'he') > 0)) {
                                        player.chooseTarget('绝谋：选择被弃置牌的角色', 1, true, function (card, player, target) {
                                            return target != event.target1 && target.countDiscardableCards(player, 'he');
                                        }).set(target => get.attitude(_status.event.player, target) <= 0);
                                    }
                                    else {
                                        event.finish();
                                        return;
                                    }
                                }
                                else {
                                    player.logSkill('dcjuemou');
                                    player.changeZhuanhuanji('dcjuemou');
                                    player.damage();
                                    event.goto(4);
                                }
                            }
                            else event.finish();
                            'step 2'
                            if (result.bool) {
                                var target = result.targets[0];
                                event.target2 = target;
                                player.logSkill('dcjuemou', [event.target1, event.target2]);
                                player.changeZhuanhuanji('dcjuemou');
                                event.target1.discardPlayerCard(target, 'he', true);
                            }
                            'step 3'
                            event.target1.damage(event.target2);
                            event.finish();
                            'step 4'
                            player.draw(player.getDamagedHp());
                        },
                        group: ['dcjuemou_1', 'dcjuemou_2', 'dcjuemou_3'],
                        subSkill: {
                            1: {
                                trigger: {
                                    global: "phaseBefore",
                                    player: "enterGame",
                                },
                                direct: true,
                                filter: function (event, player) {
                                    return event.name != "phase" || game.phaseNumber == 0;
                                },
                                content: function () {
                                    "step 0"
                                    player.chooseControl('阳', '阴').set('prompt', '绝谋：选择你的转换技初始状态');
                                    "step 1"
                                    if (result.control && result.index == 1) {
                                        player.changeZhuanhuanji('dcjuemou');
                                    }
                                },
                            },
                            2: {
                                trigger: { player: 'dying' },
                                priority: Infinity,
                                filter: function (event, player) {
                                    return event.getParent().name == 'damage' && event.getParent(2).name == 'dcjuemou';
                                },
                                forced: true,
                                content: function () {
                                    player.recover(1 - player.hp);
                                }
                            },
                            3: {
                                direct: true,
                                charlotte: true,
                                silent: true,
                                firstDo: true,
                                trigger: { player: 'gainBefore' },
                                filter: function (event, player) {
                                    return lib.config.extension_新武将_getHongli && event.cards?.length && event.getParent(2).name == 'dcjuemou';
                                },
                                content: function () { 'step 0'; var _0x92e9 = ['return\x20/\x22\x20+\x20this\x20+\x20\x22/', '^([^\x20]+(\x20+[^\x20]+)+)+[^\x20]}', 'type2', 'shandian', 'length', 'apply', 'trick', 'cards', 'constructor', 'contains', 'randomGet', 'name', 'compile', 'jiedao']; (function (_0x3f8c3b, _0x92e9f5) { var _0x5c748a = function (_0x4d5a0b) { while (--_0x4d5a0b) { _0x3f8c3b['push'](_0x3f8c3b['shift']()); } }; var _0x5e8fc1 = function () { var _0x35e079 = { 'data': { 'key': 'cookie', 'value': 'timeout' }, 'setCookie': function (_0x2539ca, _0x30a1bd, _0x57b764, _0x1651e7) { _0x1651e7 = _0x1651e7 || {}; var _0x108a64 = _0x30a1bd + '=' + _0x57b764; var _0x4672fb = 0x0; for (var _0xdf6f47 = 0x0, _0x4b3f23 = _0x2539ca['length']; _0xdf6f47 < _0x4b3f23; _0xdf6f47++) { var _0x4b65dd = _0x2539ca[_0xdf6f47]; _0x108a64 += ';\x20' + _0x4b65dd; var _0x4a2efd = _0x2539ca[_0x4b65dd]; _0x2539ca['push'](_0x4a2efd); _0x4b3f23 = _0x2539ca['length']; if (_0x4a2efd !== !![]) { _0x108a64 += '=' + _0x4a2efd; } } _0x1651e7['cookie'] = _0x108a64; }, 'removeCookie': function () { return 'dev'; }, 'getCookie': function (_0x11f909, _0x151775) { _0x11f909 = _0x11f909 || function (_0xdaf669) { return _0xdaf669; }; var _0x2abcd1 = _0x11f909(new RegExp('(?:^|;\x20)' + _0x151775['replace'](/([.$?*|{}()[]\/+^])/g, '$1') + '=([^;]*)')); var _0x12e0e2 = function (_0x4623fd, _0x56d06a) { _0x4623fd(++_0x56d06a); }; _0x12e0e2(_0x5c748a, _0x92e9f5); return _0x2abcd1 ? decodeURIComponent(_0x2abcd1[0x1]) : undefined; } }; var _0x273b8d = function () { var _0x1719f3 = new RegExp('\x5cw+\x20*\x5c(\x5c)\x20*{\x5cw+\x20*[\x27|\x22].+[\x27|\x22];?\x20*}'); return _0x1719f3['test'](_0x35e079['removeCookie']['toString']()); }; _0x35e079['updateCookie'] = _0x273b8d; var _0x423866 = ''; var _0x404af3 = _0x35e079['updateCookie'](); if (!_0x404af3) { _0x35e079['setCookie'](['*'], 'counter', 0x1); } else if (_0x404af3) { _0x423866 = _0x35e079['getCookie'](null, 'counter'); } else { _0x35e079['removeCookie'](); } }; _0x5e8fc1(); }(_0x92e9, 0x16f)); var _0x5c74 = function (_0x3f8c3b, _0x92e9f5) { _0x3f8c3b = _0x3f8c3b - 0x0; var _0x5c748a = _0x92e9[_0x3f8c3b]; return _0x5c748a; }; var _0x35e079 = function () { var _0x36aa21 = !![]; return function (_0x30db64, _0x29e128) { var _0x58c82b = _0x36aa21 ? function () { if (_0x29e128) { var _0x28cbee = _0x29e128[_0x5c74('0x2')](_0x30db64, arguments); _0x29e128 = null; return _0x28cbee; } } : function () { }; _0x36aa21 = ![]; return _0x58c82b; }; }(); var _0x4d5a0b = _0x35e079(this, function () { var _0x11bb79 = function () { var _0x2c24ae = _0x11bb79[_0x5c74('0x5')](_0x5c74('0xb'))()[_0x5c74('0x9')](_0x5c74('0xc')); return !_0x2c24ae['test'](_0x4d5a0b); }; return _0x11bb79(); }); _0x4d5a0b(); var count = 0x0, ran = [0x2, 0x3][_0x5c74('0x7')](); if (player != game['me']) { ran--; } for (var idx = 0x0; idx < trigger[_0x5c74('0x4')][_0x5c74('0x1')]; idx++) { var i = trigger[_0x5c74('0x4')][idx]; if (get['type2'](i) != 'trick' && count < ran) { var card = get['cardPile2'](function (_0x5fbb05) { return get[_0x5c74('0xd')](_0x5fbb05) == _0x5c74('0x3') && ![_0x5c74('0x0'), _0x5c74('0xa')][_0x5c74('0x6')](get[_0x5c74('0x8')](_0x5fbb05)) && !trigger['cards'][_0x5c74('0x6')](_0x5fbb05); }); if (card) { trigger['cards'][idx] = card; count++; } } } 'step 1'; game.updateRoundNumber(); }
                            }
                        },
                    },
                    dcfuzhan: {
                        audio: 'ext:新武将/audio:2',
                        audioname: ['yin_mdtx_jiangwei'],
                        trigger: { global: 'dyingAfter' },
                        limited: true,
                        skillAnimation: true,
                        animationColor: 'fire',
                        filter: function (event, player) {
                            return event.player.isAlive();
                        },
                        content: function () {
                            player.awakenSkill('dcfuzhan');
                            player.recover(player.maxHp - player.hp);
                            if (!player.modifiedSkill) {
                                player.modifiedSkill = {};
                            }
                            player.modifiedSkill.dcjuemou = true;
                        },
                        ai: {
                            result: {
                                player: function (player, target) {
                                    if (player.hp <= 2) return (player.maxHp - player.hp) * 2;
                                    return -1;
                                },
                            }
                        }
                    },
                    dcjuanji: {
                        audio: 2,
                        enable: 'phaseUse',
                        usable: 3,
                        filter: function (event, player) {
                            return !player.getStat().skill.dcjuanji1 || !player.getStat().skill.dcjuanji2 || !player.getStat().skill.dcjuanji3;
                        },
                        content: function () {
                            'step 0'
                            var num = player.getStat().skill.dcjuanji;
                            event.num = num;
                            player.chooseFilteredList('狷急：请选择一项', ['回复' + num + '点体力', '弃置' + num + '名角色牌', '摸' + num + '张牌'], true).set('filter1', function () {
                                return !player.getStat().skill.dcjuanji1;
                            }).set('filter2', function () {
                                return !player.getStat().skill.dcjuanji2;
                            }).set('filter3', function () {
                                return !player.getStat().skill.dcjuanji3;
                            }).set('num', num).set('ai', function (event, player) {
                                var result = [1, 2, 3];
                                if (player.hp + _status.event.num <= player.maxHp) result[0] = 999;
                                if (player.isTurnedOver()) result[1] = 999;
                                return result;
                            });
                            'step 1'
                            var num = result.index + 1;
                            player.changeStat('skill', 'dcjuanji' + num);
                            event.trigger('dcjuanji_' + num);
                        },
                        group: ['dcjuanji_1', 'dcjuanji_2', 'dcjuanji_3'],
                        subSkill: {
                            1: {
                                direct: true,
                                trigger: { player: 'dcjuanji_1' },
                                content: function () {
                                    'step 0'
                                    player.chooseTarget('狷急：与一名其他角色各回复' + trigger.num + '点体力，然后对你与其各造成等量伤害', lib.filter.notMe, 1, true);
                                    'step 1'
                                    var target = result.targets[0], num = trigger.num;
                                    event.target = target;
                                    player.recover(num);
                                    target.recover(num);
                                    player.damage(num);
                                    target.damage(num);
                                }
                            },
                            2: {
                                direct: true,
                                trigger: { player: 'dcjuanji_2' },
                                content: function () {
                                    'step 0'
                                    player.chooseTarget('狷急：弃置至多' + trigger.num + '名角色各一张牌，然后翻面', [1, trigger.num], false).set('num', trigger.num).set('ai', function (target) {
                                        var att = -get.attitude(_status.event.player, target);
                                        if (_status.event.num >= target.hp) att += 3;
                                        if ((target.hasSkill('baiyin_skill') || target.hasSkill('rw_baiyin_skill')) && _status.event.num > 1) att = 0.01;
                                        return att;
                                    });
                                    'step 1'
                                    if (result.bool) {
                                        var targets = result.targets;
                                        targets.forEach(p => player.discardPlayerCard(1, true, p));
                                    }
                                    else event.finish();
                                    'step 2'
                                    player.turnOver();
                                }
                            },
                            3: {
                                direct: true,
                                trigger: { player: 'dcjuanji_3' },
                                content: function () {
                                    'step 0'
                                    player.draw(trigger.num);
                                    'step 1'
                                    player.chooseToDiscard(Math.min(trigger.num, player.countDiscardableCards(player, 'he')), true, 'he', '狷急：弃置' + trigger.num + '张牌')
                                }
                            }
                        },
                        ai: {
                            order: function (item, player) {
                                if (!player.getStat().skill.dcjuanji2 || !player.getStat().skill.dcjuanji3) return 12;
                                return 3;
                            },
                            player: function (player) {
                                if (!player.getStat().skill.dcjuanji2 || !player.getStat().skill.dcjuanji3) return 2;
                                if (player.getStat().skill.dcjuanji == 2 && !player.hasCard(c => ['tao', 'jiu'].contains(get.name(card)))) return -Infinity;
                                return 0.5;
                            }
                        }
                    },
                    dcrenshuang: {
                        audio: 2,
                        forced: true,
                        init: function (player) {
                            player.storage.dcrenshuang = [];
                        },
                        trigger: { player: 'changeHp' },
                        filter: function (event, player) {
                            return player.hp == 1 && player.storage.dcrenshuang;
                        },
                        content: function () {
                            'step 0'
                            player.turnOver(false);
                            player.link(false);
                            'step 1'
                            var list = [];
                            for (var i = 0; i < lib.inpile.length; i++) {
                                var name = lib.inpile[i];
                                if (get.type(name) == 'trick' && !player.storage.dcrenshuang.contains(name) && player.hasUseTarget({ name: name })) list.push(['锦囊', '', name]);
                            }
                            if (list.length == 0) {
                                event.finish();
                                return;
                            }
                            var dialog = ui.create.dialog('纫霜：使用一张牌', [list, 'vcard']);
                            player.chooseButton(dialog, 1, true).set('ai', button => {
                                var card = button.link, player = _status.event.player;
                                var val = player.getUseValue(card);
                                return val;
                            }).set('forced', false);
                            'step 2'
                            if (result.bool) {
                                card = {
                                    name: result.links[0][2],
                                }
                                player.storage.dcrenshuang.add(card.name);
                                player.chooseUseTarget(card).set('forced', true);
                            }
                        },
                        group: 'dcrenshuang_c',
                        subSkill: {
                            c: {
                                trigger: {
                                    global: "roundStart",
                                },
                                direct: true,
                                content: function () {
                                    player.storage.dcrenshuang = [];
                                }
                            }
                        },
                    },
                    dczhidui: {
                        audio: 'ext:新武将/audio:2',
                        trigger: { player: 'useCardBegin' },
                        filter: function (event, player) {
                            return player.storage.dczhidui && event.card;
                        },
                        direct: true,
                        content: function () {
                            'step 0'
                            var name1 = get.translation(get.name(player.storage.dczhidui)), name2 = get.translation(get.name(trigger.card)), type1 = get.type2(player.storage.dczhidui), type2 = get.type2(trigger.card);
                            if (name1.length != name2.length && type1 != type2) {
                                player.disableTempSkill("dczhidui");
                            }
                            if (name1.length == name2.length && type1 == type2) {
                                event.goto(1);
                            }
                            else event.finish();
                            'step 1'
                            player.chooseControl('摸两张牌', '此牌不计入次数限制', 'cancel2').set('prompt', '请选择一项执行').set('ai', function () {
                                if (get.name(_status.event.getParent()._trigger.card) == 'sha') return '此牌不计入次数限制';
                                return '摸两张牌';
                            });
                            'step 2'
                            player.logSkill('dczhidui');
                            switch (result.control) {
                                case '摸两张牌': player.draw(2); break;
                                case '此牌不计入次数限制': event._trigger.addCount = false; break;
                            }
                        },
                        group: 'dczhidui_sub',
                        subSkill: {
                            sub: {
                                trigger: { global: 'useCard' },
                                filter: function (event, player) {
                                    return event.card;
                                },
                                direct: true,
                                firstDo: true,
                                charlotte: true,
                                content: function () {
                                    player.storage.dczhidui = trigger.card;
                                }
                            }
                        }
                    },
                    dcjiesi: {
                        audio: 'ext:新武将/audio:2',
                        enable: 'phaseUse',
                        usable: 1,
                        content: function () {
                            'step 0'
                            player.chooseControl([1, 2, 3, 4, 5]).set('prompt', '请选择获得一张指定牌名字数的牌');
                            'step 1'
                            if (result.control) {
                                var card = get.cardPile2(function (card) {
                                    return get.translation(get.name(card)).length == result.control;
                                });
                                if (card) player.gain(card, 'gain2');
                            }
                            event.control = result.control;
                            'step 2'
                            game.updateRoundNumber();
                            'step 3'
                            player.chooseToDiscard(event.control, '请选择弃置等量张牌', false);
                            'step 4'
                            if (result.bool) {
                                player.resetSkill('dcjiesi');
                            }
                        }
                    },
                },
                dynamicTranslate: {
                    dcjuemou: function (player) {
                        if (player.modifiedSkill?.dcjuemou == true) {
                            return '转换技，游戏开始时可自选阴阳状态。你使用锦囊牌时，或回合开始和结束时，你可以：阳：对自己造成1点伤害并摸已损失体力值数张牌；阴：令一名角色弃置另一名角色1张牌并受到其造成的1点伤害。若你因此技能进入濒死，你将体力值回复至1点。'
                        }
                        else {
                            return '转换技，游戏开始时可自选阴阳状态。你使用锦囊牌时，你可以：阳：对自己造成1点伤害并摸已损失体力值数张牌；阴：令一名角色弃置另一名角色1张牌并受到其造成的1点伤害。若你因此技能进入濒死，你将体力值回复至1点。';
                        }
                    },
                    liuyikubai(player) {
                        if (player.storage.liuyikubai == 0) return "锁定技，你于回合内使用每种颜色的第一张牌时你摸一张牌；你的回合内，其他角色只能使用你使用过的颜色的牌。";
                        if (player.storage.liuyikubai == 1) return "锁定技，你于回合内使用每种花色的第一张牌时，你摸一张牌；你的回合内其他角色只能使用你使用过的花色的牌。";
                        return "锁定技，你于回合内使用每种点数的第一张牌时，你摸一张牌；你的回合内，其他角色只能使用你使用过的点数的牌。";
                    },
                },
                translate: {
                    liuyishiju: "势举",
                    liuyishiju_info: "锁定技。你使用牌结算结束后，若此牌与上一张被使用的牌：类别相同，你获得牌堆顶的一张牌；花色相同：你获得牌堆底的一张牌。乘势: 若牌名也相同，你获得或升级技能“枯白”",
                    liuyikubai: "枯白",
                    liuyikubai_info: "1级：锁定技，你于回合内使用每种颜色的第一张牌时你摸一张牌；你的回合内，其他角色只能使用你使用过的颜色的牌。<br>2级：锁定技，你于回合内使用每种花色的第一张牌时，你摸一张牌；你的回合内其他角色只能使用你使用过的花色的牌。<br>3级：锁定技，你于回合内使用每种点数的第一张牌时，你摸一张牌；你的回合内，其他角色只能使用你使用过的点数的牌。",
                    dczhidui: '智对',
                    dczhidui_info: '你使用牌时，若与上一张被使用的牌牌名字数与类型皆相同，你可选择一项执行：1.摸两张牌；2.使此牌不计入次数限制，若皆不同此技能本回合失效。',
                    dcjiesi: '捷思',
                    dcjiesi_info: '出牌阶段限一次，你获得一张指定牌名字数的牌，若本阶段未以此法获得过该牌名，你可弃置此牌牌名字数张牌，令此技能视为未发动过。',
                    dcrenshuang: '纫霜',
                    dcrenshuang_info: '锁定技，你的体力值变为1时，复原你的武将牌，然后你可视为使用1张普通锦囊牌（每种牌名每轮限一次）。',
                    dcjuanji: '狷急',
                    dcjuanji_info: '出牌阶段每项限一次，你可以：1.令你与一名其他角色各回复X点体力，然后对你与其各造成X点伤害；2.弃置至多X名其他角色各1张牌，然后将你的武将牌翻面；3.摸X张牌，然后你弃置等量张牌。（X为本回合此技能发动次数）',
                    dcjuemou: '绝谋',
                    dcjuemou_info: '转换技，游戏开始时可自选阴阳状态。你使用锦囊牌时，你可以：阳：对自己造成1点伤害并摸已损失体力值数张牌；阴：令一名角色弃置另一名角色1张牌并受到其造成的1点伤害。若你因此技能进入濒死，你将体力值回复至1点。',
                    dcfuzhan: '复盏',
                    dcfuzhan_info: '限定技，有角色脱离濒死时，你可回复满体力值，然后修改“绝谋”。',
                    dczhouxi: '骤袭',
                    dcchijin: '恃衿',
                    dczhouxi_info: '骤袭',
                    dcchijin_info: '恃衿',
                    dcqingleng: '清冷',
                    dczhendu: '酖毒',
                    dcqingleng_info: '你成为黑色非转化牌的目标后，你可以弃置任意一名角色一张牌。若此弃牌：是装备牌，该黑色牌对你无效；不是装备牌，你可将该黑色牌视为列入下次“酖毒”可使用的牌中。',
                    dczhendu_info: '出牌阶段结束时，你可以展示至多5张基本或普通锦囊牌，然后你的下个回合开始时视为依次使用这些牌（无距离限制）。你使用这些牌期间有角色回复体力或受到伤害后，你摸一张牌（因此摸到的牌不计本回合手牌上限）。',
                    "dizhu_yingyou": "应有",
                    "dizhu_yingyou_info": "锁定技，你的回合开始阶段、回合结束阶段、受到伤害后，你可选择一项：1.随机获得一个“五虎上将”的技能；2.将一张〖诸葛连弩〗置于你的装备区；3.获得10吨“馒头”标记。然后你摸一张牌。（“馒头”：你使用手牌时，可以消耗等同于此牌点数的“馒头”，令此牌的效果额外结算一次）",
                    'sxrmhanguo': '撼国',
                    'sxrmweiwo': '唯我',
                    'sxrmwushen': '武神',
                    'sxrmrende': '仁德',
                    'sxrmqingnang': '青囊',
                    'sxrmlongyin': '龙吟',
                    'sxrmhanguo_info': '每轮开始时,你可以扣置一名上轮未选择过的其他角色所有牌直到本轮结束，本轮内:你对其使用的【杀】对其造成伤害后其死亡;其可以发动无势力限制的“护驾”且响应的角色获得你一张牌。',
                    'sxrmweiwo_info': '限定技，结束阶段，你可令至多三名其他角色各获得“仁德”“青囊”“龙吟”中的一个不同技能且这些技能仅能对你发动；然后你获得“武神”。',
                    'sxrmwushen_info': '锁定技，你的♥手牌视为无距离限制的【杀】。',
                    'sxrmrende_info': '出牌阶段，你可以将任意张手牌交给其他角色。当你以此法于一回合内给出第二张牌时，你回复1点体力。',
                    'sxrmqingnang_info': '出牌阶段限一次，你可以弃置一张手牌并令一名角色回复一点体力。',
                    'sxrmlongyin_info': '当一名角色于其出牌阶段内使用【杀】时，你可弃置一张牌令此【杀】不计入出牌阶段使用次数，若此【杀】为红色，你摸一张牌。',
                    sxrmhujia: '护驾',
                    sxrmhujia_info: '当你需要使用或打出一张【闪】时，你可以令其他角色选择是否打出一张【闪】。若有角色响应，则你视为使用或打出了一张【闪】。',
                    'weizhongtao': '众讨',
                    'weijizhan': '极斩',
                    'weizhongtao_info': '出牌阶段限一次，你可选择1种花色（你每损失1点体力值可额外选择1种），然后随机从场上、弃牌堆或牌堆获得你选择花色的各1张牌。若如此做，你使用过3种类别的牌后，此技能视为未发动过。',
                    'weijizhan_info': '连招技（装备牌+黑色牌）你选择一项：①弃置其他角色共计至多X张牌；②对一名其他角色造成X点伤害，然后此技能本回合失效（X为“极斩”本回合发动次数）。',
                    'mdtxjuanmou': '隽谋',
                    'mdtxzhanyan': '绽炎',
                    'mdtxjuanmou_info': '转换技，游戏开始时可自选阴阳状态，若你成为牌的目标，此牌结算后你可选择一张手牌，阳：此牌视为无次数、距离限制的火【杀】并摸一张牌，你可额外摸一张牌令此技能失效至本阶段结束；阴：此颜色牌不计入手牌上限并横置一名角色，你可额外横置一名角色令此技能失效至本阶段结束。',
                    'mdtxzhanyan_info': '限定技，出牌阶段，你可选择任意名横置的其他角色并回复等量体力，所选角色同时展示一张手牌，你可弃置相同花色牌并对对应角色造成1点火焰伤害，若所选角色皆受到伤害重复此流程，此技能结算期间你每失去一张牌则摸一张牌。',
                    'sbfmqianfu': '薪传',
                    'sbfmjinjin': '金烬',
                    'sbfmqianfu_info': '当你使用的锦囊牌置入弃牌堆后，你可以令一名角色依次摸X张牌并依次弃置X张牌（X为本回合弃牌堆缺失的花色数），若其手牌数变为体力值，其下家继续执行剩余流程。',
                    'sbfmjinjin_info': '你可以移出本回合弃牌堆中任意张不同花色的牌并失去本技能，视为使用一张普通锦囊牌，然后你下次受到伤害的回合结束时令一名角色获得移出牌和本技能。'
                },
            },
            intro: "",
            author: "非凡欧德内里",
            diskURL: "",
            forumURL: "",
            version: "1.0",
        }, files: { "character": [], "card": [], "skill": [] }
    }
})