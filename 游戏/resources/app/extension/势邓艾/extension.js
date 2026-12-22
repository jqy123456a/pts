game.import("extension", function (lib, game, ui, get, ai, _status) {
    return {
        name: "势邓艾", content: function (config, pack) {
            lib.dynamicTranslate.pottuntian = function (player) {
                return `蓄力技（${player.countMark('charge')}/${player.storage.maxCharge || 0}），当你失去一张非伤害牌后，你获得一点蓄力点；出牌阶段限一次，你可以消耗任意点蓄力点，令至多等量名角色从牌堆或弃牌堆中各获得一张红桃牌；一名角色的回合开始时，若你蓄力点已满，你摸一张牌且蓄力点上限+1。`
            };
        }, precontent: function () {

        }, config: {}, help: {}, package: {
            character: {
                character: {
                    pot_dengai: ['male', 'wei', 4, ['mbtuntian', 'mbjixi', 'mbzaoxian'], []],
                },
                translate: {
                    pot_dengai: "势·邓艾",
                    pot_dengai_prefix: "势",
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
        // 势邓艾
        mbtuntian: {
            audio: "ext:势邓艾/audio:2",
            enable: 'phaseUse',
            usable: 1,
            filterCard: function() { return false; },
            selectCard: [-2, -1],
            mark: true,
            marktext: '蓄力', 
            filter: function(evt, player) {
                return player.countMark('mbtuntian') > 0;
            },
            content: function() {
                'step 0'
                var len = player.countMark('mbtuntian');
                event.numbers = [];
                for (var i = 1; i <= len; i++) {
                    event.numbers.push(i);
                }
                'step 1'
                if(lib.config){
                    window.shuzibg = ui.create.div('.shuzibgxx', document.body);
                    if(window.shoushaBlanks) window.shoushaBlanks.add(window.shuzibg);

                    var leftBtn  = ui.create.div('.shuzijianhao', window.shuzibg);
                    var rightBtn = ui.create.div('.shuzijiahao',  window.shuzibg);
                    var showNum  = ui.create.div('.shuzixx',      window.shuzibg);

                    var list = event.numbers;    
                    var index = 0;                    
                    player.storage.mbtuntian_mark = index;

                    showNum.innerHTML = list[index];
                    var updateBtn = function(){
                        leftBtn.style.filter  = index <= 0 ? 'grayscale(100%)' : 'none';
                        rightBtn.style.filter = index >= list.length-1 ? 'grayscale(100%)' : 'none';
                    };
                    updateBtn();

                    leftBtn.listen(function(){
                        if(index === 0) return;
                        index--;
                        leftBtn.style.transform = 'scale(0.7)';
                        setTimeout(function(){ leftBtn.style.transform = 'scale(1)'; }, 200);
                        showNum.innerHTML = list[index];
                        player.storage.mbtuntian_mark = index;
                        updateBtn();
                    });
                    rightBtn.listen(function(){
                        if(index === list.length-1) return;
                        index++;
                        rightBtn.style.transform = 'scale(0.7)';
                        setTimeout(function(){ rightBtn.style.transform = 'scale(1)'; }, 200);
                        showNum.innerHTML = list[index];
                        player.storage.mbtuntian_mark = index;
                        updateBtn();
                    });

                    player.chooseBool(
                        '请选择至多等量角色各获得一张红桃牌',
                        true
                    ).set('ai', function(){
                        return 0;   
                    });
                }else{
                    player.chooseControl(event.numbers)
                        .set('prompt', get.prompt(event.name))
                        .set('prompt2', '请选择要消耗的蓄力点数量，然后令至多等量角色随机获得一张红桃牌')
                        .set('ai', function() {
                            return 0;   
                        });
                }
                'step 2'
                var num;
                if(lib.config){
                    num = player.storage.mbtuntian_mark + 1;
                    window.shuzibg.remove();
                    window.shuzibg = null;
                }else{
                    num = result.index + 1;
                }
                player.removeMark('mbtuntian', num);
                player.storage.mbtuntian_lastCost = num;        
                player.markSkill('mbtuntian');
                var reds = [];
                var getHeart = function(pile) {
                    for (var i = 0; i < pile.childNodes.length; i++) {
                        var card = pile.childNodes[i];
                        if (get.suit(card) === 'heart') reds.push(card);
                    }
                };
                getHeart(ui.cardPile);
                getHeart(ui.discardPile);
                if (!reds.length) {
                    event.finish();
                    return;
                }
                event.reds = reds;
                event.needNum = Math.min(num, reds.length);
                player.chooseTarget([1, event.needNum],
                    '请选择至多 ' + get.cnNumber(event.needNum) + ' 名角色，其各从牌堆或弃牌堆里随机获得一张红桃牌'
                ).set('ai', function(target) {
                    return get.attitude(player, target);
                });
                'step 3'
                if (!result.bool) { event.finish(); return; }

                var targets = result.targets.sortBySeat();
                var cards = event.reds.randomGets(targets.length);
                targets.forEach(function(to) {
                    if (cards.length) {
                        to.gain(cards.shift(), 'gain2');
                    }
                });
            },
            group: ['mbtuntian_gain', 'mbtuntian_max'],
            subSkill: {
                gain: {
                    audio: 'mbtuntian',
                    forced: true,
                    trigger: { player: 'loseAfter' },
                    filter: function(evt, player) {
                        if (!evt.cards || !evt.cards.length) return false;
                        if (evt.getParent && evt.getParent().name === 'useCard') {
                            var allEquip = evt.cards.every(function(card) {
                                return get.type(card) === 'equip';
                            });
                            if (allEquip) return false;   
                        }              
                        return evt.cards.some(function(card) {                
                            return card.name !== 'shandian' && !get.tag(card, 'damage');
                        });
                    },
                    content: function() {
                        var gain = 0;
                        for (var i = 0; i < trigger.cards.length; i++) {
                            var card = trigger.cards[i];
                            if (card.name !== 'shandian' && !get.tag(card, 'damage')) gain++;
                        }
                        if (gain <= 0) return;
                        var max = player.storage.mbtuntian_max;
                        if (typeof max !== 'number') max = 0;
                        var cur = player.countMark('mbtuntian');
                        var add = Math.min(gain, max - cur);
                        if (add > 0) {
                            player.addMark('mbtuntian', add);
                            player.markSkill('mbtuntian'); 
                        }
                    }
                },
                max: {
                    audio: 'mbtuntian',
                    forced: true,
                    trigger: { global: 'phaseBegin' },
                    filter: function(evt, player) {
                        var max = player.storage.mbtuntian_max;
                        if (typeof max !== 'number') max = 0;
                        return player.countMark('mbtuntian') >= max;
                    },
                    content: function() {
                        player.draw();
                        if (typeof player.storage.mbtuntian_max !== 'number') player.storage.mbtuntian_max = 0;
                        player.storage.mbtuntian_max += 1;
                        player.markSkill('mbtuntian'); 
                    }
                }
            },
            intro: {
                name: '蓄力',     
                markcount: function(storage, player) {
                    var max = player.storage.mbtuntian_max;
                    if (typeof max !== 'number') max = 0;
                    return player.countMark('mbtuntian') + '/' + max;
                },
                content: function(storage, player) {
                    var max = player.storage.mbtuntian_max;
                    if (typeof max !== 'number') max = 0;
                    return '<div style="text-align:center;">蓄力点<br>' + player.countMark('mbtuntian') + ' / ' + max + '</div>';
                }
            },
            ai: {
                order: 10,
                result: { player: 1 }
            }
        },
                mbzaoxian: {
            audio: "ext:势邓艾/audio:2",
            locked: true,
            forced: true,
            trigger: { player: "useSkillAfter" },
            filter: function(evt, player) {
                return evt.skill === "mbtuntian" &&
                       typeof player.storage.mbtuntian_lastCost === "number";
            },
            content: function() {
                var cost = player.storage.mbtuntian_lastCost;
                var names = [];       
                if (cost >= 3) names.push("wuzhong");
                if (cost >= 5) names.push("wuxie");
                if (cost >= 7) names.push("wugu");     
                if (!names.length) return;       
                var cards = [];
                names.forEach(function(name) {
                    var card = get.discardPile(function(c) {
                        return c.name === name;
                    });
                    if (card) cards.push(card);
                });      
                if (cards.length) player.gain(cards, "gain2");  
                delete player.storage.mbtuntian_lastCost;
            }
        },
        mbjixi: {
            audio: "ext:势邓艾/audio:2",
            trigger: { global: 'phaseEnd' },
            filter: function (evt, player) {
                // 本回合内，是否存在"成为过你牌目标的其他角色"
                var tmp = [];
                player.getHistory('useCard', function (e) {
                    if (!e.targets || !e.targets.length) return;
                    e.targets.forEach(function (t) {
                        if (t !== player && !tmp.contains(t)) tmp.push(t);
                    });
                });
                return tmp.length > 0;
            },
            direct: true,
            content: function () {
                'step 0'
                // 收集本回合你指定过的其他目标（去重）
                var tmp = [];
                player.getHistory('useCard', function (e) {
                    if (!e.targets || !e.targets.length) return;
                    e.targets.forEach(function (t) {
                        if (t !== player && !tmp.contains(t)) tmp.push(t);
                    });
                });
                event.list = tmp;
                if (!event.list.length) { event.finish(); return; }

                // 你可弃置当前回合角色一张牌
                player.chooseTarget(
                    '是否弃置当前回合角色一张牌？',
                    function (card, player, target) {
                        return target === _status.currentPhase;
                    }
                ).set('ai', function (target) {
                    return -get.attitude(player, target);
                });

                'step 1'
                if (!result.bool) { event.finish(); return; }
                var cur = result.targets[0];
                player.logSkill('mbjixi', cur);
                player.discardPlayerCard(cur, 1, 'he', true);

                'step 2'
                // 以"本回合内你牌指定过的角色"为目标池，任意选若干名（至少1名）
                player.chooseTarget(
                    [1, event.list.length],
                    '选择任意名本回合成为过你牌目标的角色，视为对其使用一张无视距离的【顺手牵羊】',
                    function (card, player, target) {
                        return event.list.contains(target);
                    }
                ).set('ai', function (target) {
                    return get.effect(target, { name: 'shunshou' }, player, player);
                });

                'step 3'
                if (result.bool && result.targets && result.targets.length) {
                    // 关键：只视为使用"一张"，targets 传入你选的那一批；并无视距离
                    player.useCard({ name: 'shunshou', isCard: true }, result.targets)
                        .set('modTargetEnabled', true);
                }
            }
        },
        
                },
                translate: {
                    mbtuntian: "屯田",
                    mbtuntian_info: "蓄力技（0/0），当你失去一张非伤害牌后，你获得一点蓄力点；出牌阶段限一次，你可以消耗任意点蓄力点，令至多等量名角色从牌堆或弃牌堆中各获得一张红桃牌；一名角色的回合开始时，若你蓄力点已满，你摸一张牌且蓄力点上限+1。",
                    mbjixi: "急袭",
                    mbjixi_info: "锁定技，当你一次性消耗的蓄力点数量：不小于2，你从弃牌堆中获得一张【无中生有】；不小于4，你从弃牌堆中获得一张【无懈可击】；不小于6，你从弃牌堆中获得一张【五谷丰登】。",
                    mbtzaoxian: "凿险",
                    mbtzaoxian_info: "一名角色的回合结束时，若场上存在本回合你使用过牌指定为目标的其他角色，你可以弃置当前回合角色一张牌，然后选择至多蓄力点上限名本回合成为过你牌目标的角色，你视为使用一张指定这些角色为目标的无视距离的【顺手牵羊】。",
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