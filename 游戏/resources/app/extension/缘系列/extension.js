game.import("extension",function(lib,game,ui,get,ai,_status){return {name:"缘系列",content:function(config,pack){
    
},precontent:function(){
    
},config:{},help:{},package:{
    character:{
        character:{
                    yuan_gaoshun: ['male', 'qun', 4, ['ojuezhi','ojiren']],
                    yuan_lvbu: ['male', 'qun', 4, ['olvezhen','ohengwei']],
                    yuan_sunquan: ['male', 'wu', 4, ['shizhong','caowei']],
                    yuan_tanshihuai: ['male', 'qun', 4, ['olianzhan','okoulve']],
                    yuan_guanyu: ['male', 'shu', 4, ['owusheng','oyijue']],
                    yuan_meicheng: ['male', 'qun', 3, ['bixian']],
                    yuan_chenlan: ['male', 'qun', 3, ['jujun']],
        },
        translate:{
        yuan_lvbu: "缘吕布",
        yuan_gaoshun: "缘高顺",
        yuan_tanshihuai: "缘檀石槐",
        yuan_sunquan: "缘孙权",
        yuan_guanyu: "缘关羽",
        yuan_meicheng: "缘梅成",
		yuan_chenlan: "缘陈兰",
        },
    },
    card:{
        card:{
        },
        translate:{
        },
        list:[],
    },
    skill:{
        skill:{//注意‼️原作者是琉璃版的v(自己写不如拿大佬的省事，感谢😀)
                jujun: {
    audio: 'ext:缘系列/audio:1',
    trigger: { global: 'phaseEnd' },
    forced: true,
    locked: true,
    filter: function(event, player) {
        var stat = player.getStat();
        return stat.jujun_target && stat.jujun_hpchange;
    },
    content: function() {
        'step 0'
        player.chooseUseTarget('wanjian', true, false);
    },
    group: ['jujun_count1', 'jujun_count2'],
    ai: {
        threaten: 1.5
    }
},
jujun_count1: {
    trigger: { target: 'useCardToTarget' },
    silent: true,
    firstDo: true,
    content: function() {
        player.getStat().jujun_target = true;
    }
},
jujun_count2: {
    trigger: { player: 'changeHp' },
    silent: true,
    firstDo: true,
    filter: function(event, player) {
        return event.num != 0;
    },
    content: function() {
        player.getStat().jujun_hpchange = true;
    }
},

    bixian: {
    audio: 'ext:缘系列/audio:1',
    trigger: { global: 'phaseEnd' },
    forced: true,
    locked: true,
    filter: function(event, player) {
        var stat = player.getStat();
        return stat.bixian_target && !stat.damage && !stat.loseHp;
    },
    content: function() {
        'step 0'
        player.chooseUseTarget('juedou', true, false);
    },
    group: ['bixian_count1'],
    ai: {
        threaten: 1.5
    }
},
bixian_count1: {
    trigger: { target: 'useCardToTarget' },
    silent: true,
    firstDo: true,
    content: function() {
        player.getStat().bixian_target = true;
    }
},
                owusheng:{
    audio: 'ext:缘系列/audio:4',
    enable:['chooseToUse','chooseToRespond'],
    hiddenCard:function(player,name){
        return name=='sha'&&player.countCards('hes');
    },
    filter:function(event,player){
        return player.countCards('hes')>0;
    },
    chooseButton:{
        dialog:function(event,player){
            var list=[];
            list.push(['基本','','sha']);
            for(var j of lib.inpile_nature){
                list.push(['基本','','sha',j]);
            }
            var dialog=ui.create.dialog('武圣',[list,'vcard'],'hidden');
            dialog.direct=true;
            dialog.classList.add('noselect');
            return dialog;
        },
        check:function(button){
            var player=_status.event.player;
            var card={name:button.link[2],nature:button.link[3]};
            if(_status.event.getParent().type=='phase'&&game.hasPlayer(function(current){
                return player.canUse(card,current)&&get.effect(current,card,player,player)>0;
            })){
                if(button.link[3]=='fire') return 2.95;
                else if(button.link[3]=='thunder'||button.link[3]=='ice') return 2.92;
                else return 2.9;
            }
            return 1+Math.random();
        },
        backup:function(links,player){
            return {
                audio:'owusheng',
                selectCard:[1,Infinity],
                filterCard:true,
                position:'hes',
                viewAs:{name:links[0][2],nature:links[0][3]},
                popname:true,
                precontent:function(){
                    'step 0'
                    var cards=event.result.cards;
                    event.num=cards.length;
                    player.logSkill('owusheng');
                    'step 1'
                    var num=event.num;
                    if(!player.storage.owusheng_count) player.storage.owusheng_count=[];
                    var used=player.storage.owusheng_count;
                    var first=!used.includes(num);
                    if(first){
                        event.getParent().addCount=false;
                        player.storage.owusheng_count.push(num);
                        player.markSkill('owusheng');
                        player.storage.owusheng_first=num;
                    }
                },
            }
        },
        prompt:function(links,player){
            return '将任意张牌当作'+get.translation(links[0][3]||'')+'【'+get.translation(links[0][2])+'】'+(_status.event.name=='chooseToUse'?'使用':'打出');
        },
    },
    marktext:'武圣',
    intro:{
        content:function(storage,player){
            var info=player.storage.owusheng_count;
            if(!info||!info.length) return '';
            var str='';
            for(var i=0;i<info.length;i++){
                str+=info[i];
                if(i<info.length-1) str+=' ';
            }
            return str;
        },
    },
    group:['owusheng_clear','owusheng_draw'],
    subSkill:{
        clear:{
            trigger:{player:'phaseBegin'},
            forced:true,
            popup:false,
            content:function(){
                player.unmarkSkill('owusheng');
                delete player.storage.owusheng_count;
                delete player.storage.owusheng_first;
            },
        },
        draw:{
            audio:'owusheng',
            trigger:{player:'useCard'},
            forced:true,
            popup:false,
            filter:function(event,player){
                if(event.card.name!='sha') return false;
                if(event.skill!='owusheng_backup') return false;
                var num=event.cards?event.cards.length:0;
                return player.storage.owusheng_first==num;
            },
            content:function(){
                player.draw(2);
                delete player.storage.owusheng_first;
            },
        },
    },
    ai:{
        respondSha:true,
        fireAttack:true,
        skillTagFilter:function(player,tag){
            if(!player.countCards('hes')) return false;
        },
        order:function(item,player){
            if(player&&_status.event.type=='phase'){
                var max=0;
                if(lib.inpile_nature.some(i=>player.getUseValue({name:'sha',nature:i})>0)){
                    var temp=get.order({name:'sha'});
                    if(temp>0) max=temp;
                }
                if(max>0) max+=0.3;
                return max;
            }
            return 4;
        },
        result:{player:1},
    },
    mod:{
        targetInRange:function(card){
            if(card.name=='sha'&&card.cards&&card.cards.length>0) return true;
        },
    },
},
    oyijue:{
audio: 'ext:缘系列/audio:4',
    trigger:{source:'damageBegin2'},
    filter:function(event,player){
        return event.player.hp-event.num<=0;
    },
    forced:true,
    logTarget:'player',
    content:function(){
        'step 0'
        event.target=trigger.player;
        if(event.target.countCards('he')>0){
            event.target.chooseCard('义绝：是否交给'+get.translation(player)+'任意张牌？','he',[1,Infinity]).set('ai',function(card){
                var value=get.value(card);
                if(get.type(card)=='basic'){
                    if(card.name=='sha') return 5-value;
                    if(card.name=='shan') return 4-value;
                    if(card.name=='tao') return 0;
                    if(card.name=='jiu') return 3-value;
                }
                else if(get.type(card)=='equip') return 6-value;
                else if(get.type(card)=='trick') return 7-value;
                return 10-value;
            });
        }
        else event._result={bool:false};

        'step 1'
        event.cards=result.cards||[];
        if(result.bool) player.gain(event.cards,event.target,'giveAuto');

        'step 2'
        player.chooseControl('弃置同花色牌','防止此伤害',true).set('prompt','义绝：选择一项').set('ai',function(){
            var player=_status.event.player;
            var target=_status.event.getParent().target;
            var cards=_status.event.getParent().cards;
            if(cards.length==0) return '弃置同花色牌';
            var suits=[];
            for(var i=0;i<cards.length;i++) suits.push(get.suit(cards[i]));
            var toDiscard=player.getCards('h',function(card){
                return suits.includes(get.suit(card));
            });
            if(get.attitude(player,target)>0||toDiscard.length>2) return '防止此伤害';
            return '弃置同花色牌';
        });

        'step 3'
        if(result.control=='弃置同花色牌'){
            if(event.cards.length>0){
                var suits=[];
                for(var i=0;i<event.cards.length;i++) suits.push(get.suit(event.cards[i]));
                var toDiscard=player.getCards('h',function(card){
                    return suits.includes(get.suit(card));
                });
                if(toDiscard.length>0) player.discard(toDiscard);
            }
            event.target.addTempSkill('oyijue_ban',{player:'phaseEnd'});
            event.target.markSkillCharacter('oyijue_ban',player,'义绝','不能使用或打出任何手牌');
        }
        else{
            trigger.cancel();
            if(!_status.oyijue_effect) _status.oyijue_effect=[];
            _status.oyijue_effect.push([player,event.target]);

            player.addTempSkill('oyijue_effect','roundStart');
            event.target.addTempSkill('oyijue_effect','roundStart');
        }
    },
    subSkill:{
        ban:{
            charlotte:true,
            marktext:'义绝',
            intro:{content:'不能使用或打出任何手牌'},
            mod:{
                cardEnabled2:function(card,player){
                    if(get.position(card)=='h') return false;
                },
            },
            ai:{
                effect:{
                    target:function(card,player,target){
                        if(get.tag(card,'damage')) return [0,-999999];
                    },
                },
            },
        },
        effect:{
            charlotte:true,
            marktext:'义绝',
            intro:{content:'与对方互指取消'},
            trigger:{player:'useCardToBegin',target:'useCardToBegin'},
            forced:true,
            popup:false,
            onremove:function(player){
                player.unmarkSkill('oyijue_effect');
            },
            filter:function(event,player){
                if(!_status.oyijue_effect) return false;
                var target=player==event.player?event.target:event.player;
                if(player===target) return false;
                for(var i=0;i<_status.oyijue_effect.length;i++){
                    var pair=_status.oyijue_effect[i];
                    if((pair[0]==player&&pair[1]==target)||(pair[0]==target&&pair[1]==player)){
                        return true;
                    }
                }
                return false;
            },
            content:function(){
                var target=player==trigger.player?trigger.target:trigger.player;
                trigger.cancel();
                player.markSkill('oyijue_effect');
                player.storage.oyijue_effect_target=target;
            },
            intro:{
                content:function(storage,player){
                    var target=player.storage.oyijue_effect_target;
                    if(target) return '与'+get.translation(target)+'互指取消';
                    return '与对方互指取消';
                }
            },
            ai:{
                effect:{
                    player:function(card,player,target){
                        if(player===target) return;
                        if(!_status.oyijue_effect) return;
                        for(var i=0;i<_status.oyijue_effect.length;i++){
                            var pair=_status.oyijue_effect[i];
                            if((pair[0]==player&&pair[1]==target)||(pair[0]==target&&pair[1]==player)){
                                return 'zeroplayertarget';
                            }
                        }
                    },
                    target:function(card,player,target){
                        if(player===target) return;
                        if(!_status.oyijue_effect) return;
                        for(var i=0;i<_status.oyijue_effect.length;i++){
                            var pair=_status.oyijue_effect[i];
                            if((pair[0]==player&&pair[1]==target)||(pair[0]==target&&pair[1]==player)){
                                return 'zerotarget';
                            }
                        }
                    },
                },
            },
        },
    },
},
               ojiren: {
   audio: 'ext:缘系列/audio:2',
   enable: "phaseUse",
   limited: true,
   skillAnimation: true,
   animationColor: "metal",
   content: function() {
   	"step 0"
   	player.awakenSkill(event.name);
   	player.chat("激刃！");
   	"step 1"
   	player.line(game.players, "green");
   	game.log(player, "发动了限定技", "#g【激刃】");
   	"step 2"
   	game.addGlobalSkill("ojiren_global");
   },
   subSkill: {
   	global: {
   		mod: {
   			playerEnabled: function(card, player, target) {
   				if (get.subtype(card) != "equip1" && player == target) {
   					return false;
   				}
   			}
   		}
   	}
   },
   ai: {
   	order: 1,
   	result: {
   		player: function(player) {
   			if (player.hp <= 1) return 0;
   			var enemies = player.getEnemies();
   			var num = 0;
   			for (var i = 0; i < enemies.length; i++) {
   				if (enemies[i].countCards("h", function(card) {
   					return get.type(card) != "equip";
   				}) > 0) num++;
   			}
   			return num > 1 ? 3 : 0;
   		}
   	}
   }
},
// 决止 
ojuezhi: {
audio: 'ext:缘系列/audio:4',
  enable: 'phaseUse',
  usable: 2,
  filter: function(event, player) {
  	return player.countMark('ojuezhi_1') < 1 || player.countMark('ojuezhi_2') < 1;
  },
  content: function() {
  	'step 0'
  	var list = [];
  	if (player.countMark('ojuezhi_1') < 1) {
  		list.push('使用【决斗】，弃置非伤害牌');
  	}
  	if (player.countMark('ojuezhi_2') < 1) {
  		list.push('回复体力，弃置伤害牌');
  	}
  	
  	player.chooseControl(list).set('prompt', '决止：请选择一项');
  	'step 1'
  	if (result.control == '使用【决斗】，弃置非伤害牌') {
  		player.addMark('ojuezhi_1', 1, false);
  		event.choice = 1;
  	} else {
  		player.addMark('ojuezhi_2', 1, false);
  		event.choice = 2;
  	}
  	
  	player.addTempSkill('ojuezhi_clear', 'phaseUseEnd');
  	player.draw();
  	'step 2'
  	if (event.choice == 1) {
  		player.chooseTarget('请选择【决斗】的目标', true, function(card, player, target) {
  			return player.canUse('juedou', target, false);
  		}).set('ai', function(target) {
  			var player = _status.event.player;
  			return get.effect(target, {name: 'juedou'}, player, player);
  		});
  	} else {
  		player.recover();
  		event.goto(4);
  	}
  	'step 3'
  	if (result.bool && result.targets && result.targets.length > 0) {
  		player.useCard({name: 'juedou'}, result.targets[0], false);
  	}
  	var cards = player.getCards('h', function(card) {
  		return !get.tag(card, 'damage');
  	});
  	if (cards.length > 0) {
  		player.discard(cards);
  		game.log(player, '弃置了所有非伤害牌');
  	}
  	event.finish();
  	'step 4'
  	var cards = player.getCards('h', function(card) {
  		return get.tag(card, 'damage');
  	});
  	if (cards.length > 0) {
  		player.discard(cards);
  		game.log(player, '弃置了所有伤害牌');
  	}
  },
  subSkill: {
  	clear: {
  		charlotte: true,
  		onremove: function(player) {
  			player.removeMark('ojuezhi_1', player.countMark('ojuezhi_1'), false);
  			player.removeMark('ojuezhi_2', player.countMark('ojuezhi_2'), false);
  		}
  	}
  },
  ai: {
  	order: 7,
  	result: {
  		player: 1
  	}
  }
},
                olvezhen: {
	audio: 'ext:缘系列/audio:2',
	trigger: { player: 'phaseUseBegin' },
	filter: function(event, player) {
		return game.hasPlayer(function(current) {
			return current != player;
		});
	},
	direct: true,
	content: function() {
		'step 0'
		player.chooseBool(get.prompt('olvezhen', '令所有其他角色依次选择')).set('ai', function() {
			var player = _status.event.player;
			return game.hasPlayer(function(current) {
				return current != player && get.attitude(player, current) < 0;
			});
		});
		'step 1'
		if (!result.bool) {
			event.finish();
			return;
		}
		player.logSkill('olvezhen');
		if (!player.storage.olvezhen_count) player.storage.olvezhen_count = {};
		event.targets = game.filterPlayer(function(current) {
			return current != player;
		}).sortBySeat();
		event.index = 0;
		'step 2'
		if (event.index >= event.targets.length) {
			event.finish();
			return;
		}
		event.current = event.targets[event.index];
		event.index++;
		'step 3'
		if (!event.current.isIn()) {
			event.goto(2);
			return;
		}
		var count = player.storage.olvezhen_count[event.current.playerid] || 0;
		var nextX = count + 1;
		var choices = [];
		var choice1 = '展示' + get.cnNumber(nextX) + '张手牌';
		var choice2 = '令' + get.translation(player) + '对你使用一张【杀】';
		choices.push(choice1);
		choices.push(choice2);
		var enabled = true;
		if (event.current.countCards('h') < nextX) {
			enabled = false;
		}
		event.current.chooseControl(enabled ? choices : [choice2]).set('prompt', '掠阵：请选择一项').set('ai', function() {
			var player = _status.event.player;
			var source = _status.event.getParent().player;
			var count = source.storage.olvezhen_count[player.playerid] || 0;
			var nextX = count + 1;
			if (player.countCards('h') < nextX) return 0; 
			if (player.hp <= 1) {
				if (player.countCards('h', 'shan') > 0) return 1; 
				return 0; 
			}
			if (player.countCards('h') > nextX + 2) return 0;
			return 1;
		});
		'step 4'
		var count = player.storage.olvezhen_count[event.current.playerid] || 0;
		var nextX = count + 1;
		var choice1 = '展示' + get.cnNumber(nextX) + '张手牌';
		if (result.control == choice1) {
			player.storage.olvezhen_count[event.current.playerid] = nextX;
			event.current.chooseCard('掠阵：请展示' + get.cnNumber(nextX) + '张手牌', 'h', nextX, true).set('ai', function(card) {
				if (get.type(card) != 'basic') return 10 - get.value(card);
				return 5 - get.value(card);
			});
		} else {
			event._result = { bool: false };
		}
		'step 5'
		if (result.bool) {
			event.current.showCards(result.cards);
			game.delay(1.5);
			event.goto(2);
		} else {
			var sha = {
				name: 'sha',
				isCard: true
			};
			player.useCard(sha, event.current, false).set('addCount', false);
			event.goto(2);
		}
	}
},
ohengwei: {
	audio: 'ext:缘系列/audio:2',
	lockedSkill: true,
	group: ['ohengwei_damage', 'ohengwei_show', 'ohengwei_clear'],
	init: function(player) {
		player.storage.ohengwei_colors = [];
	},
	marktext: '威',
	intro: {
		content: function(storage) {
			if (!storage || !storage.length) return '无记录';
			return '本回合已展示颜色：' + storage.map(function(c) {
				return get.translation(c);
			}).join('、');
		}
	},
	subSkill: {
		damage: {
			trigger: { source: 'damageBegin1' },
			forced: true,
			filter: function(event, player) {
				return event.player != player;
			},
			content: function() {
				'step 0'
				event.target = trigger.player;
				if (event.target.countCards('h') > 0) {
					event.target.chooseCard('横威：展示一张手牌并交给' + get.translation(player) + '，否则此伤害+1', 'h').set('ai', function(card) {
						var num = _status.event.getTrigger().num;
						if (num >= 2) return get.value(card) < 4 ? 1 : 0;
						if (get.tag(card, 'save')) return 0;
						return 5 - get.value(card);
					});
				} else {
					event._result = { bool: false };
				}
				'step 1'
				if (result.bool) {
					event.target.showCards(result.cards);
					event.target.$giveAuto(result.cards, player);
					player.gain(result.cards, event.target, 'giveAuto');
					
					var color = get.color(result.cards[0]);
					if (color != 'none') {
						if (!player.storage.ohengwei_colors) player.storage.ohengwei_colors = [];
						
						if (!player.storage.ohengwei_colors.includes(color)) {
							player.storage.ohengwei_colors.push(color);
							player.markSkill('ohengwei');
							
							game.countPlayer(function(current) {
								if (current != player) {
									current.addSkill('ohengwei_ban');
									if (!current.storage.ohengwei_ban) current.storage.ohengwei_ban = [];
									if (!current.storage.ohengwei_ban.includes(color)) {
										current.storage.ohengwei_ban.push(color);
										current.markSkill('ohengwei_ban');
									}
								}
							});
							
							game.log('本回合已展示', get.translation(color), '牌，所有其他角色不能使用或打出该颜色手牌');
						}
					}
				} else {
					trigger.num++;
					game.log(player, '令伤害+1');
				}
			}
		},
		show: {
			trigger: { global: 'showCardsEnd' },
			forced: true,
			popup: false,
			filter: function(event, player) {
				return _status.currentPhase == player && event.cards && event.cards.length > 0;
			},
			content: function() {
				for (var i = 0; i < trigger.cards.length; i++) {
					var color = get.color(trigger.cards[i]);
					if (color != 'none' && !player.storage.ohengwei_colors.includes(color)) {
						player.storage.ohengwei_colors.push(color);
						player.markSkill('ohengwei');
						
						game.countPlayer(function(current) {
							if (current != player) {
								current.addSkill('ohengwei_ban');
								if (!current.storage.ohengwei_ban) current.storage.ohengwei_ban = [];
								if (!current.storage.ohengwei_ban.includes(color)) {
									current.storage.ohengwei_ban.push(color);
									current.markSkill('ohengwei_ban');
								}
							}
						});
						
						game.log('本回合已展示', get.translation(color), '牌，所有其他角色不能使用或打出该颜色手牌');
					}
				}
			}
		},
		clear: {
			trigger: { player: 'phaseEnd' },
			forced: true,
			silent: true,
			content: function() {
				player.storage.ohengwei_colors = [];
				player.unmarkSkill('ohengwei');
				
				game.countPlayer(function(current) {
					if (current != player) {
						current.removeSkill('ohengwei_ban');
						delete current.storage.ohengwei_ban;
						current.unmarkSkill('ohengwei_ban');
					}
				});
			}
		},
		ban: {
			marktext: '横威',
			intro: {
				content: function(storage) {
					if (!storage || !storage.length) return '无限制';
					return '不能使用或打出' + storage.map(function(c) {
						return get.translation(c);
					}).join('、') + '手牌';
				}
			},
			mod: {
				cardEnabled: function(card, player) {
					if (!player.storage.ohengwei_ban) return;
					var color = get.color(card);
					if (color == 'none') return;
					if (player.storage.ohengwei_ban.includes(color)) {
						return false;
					}
				},
				cardSavable: function(card, player) {
					if (!player.storage.ohengwei_ban) return;
					var color = get.color(card);
					if (color == 'none') return;
					if (player.storage.ohengwei_ban.includes(color)) {
						return false;
					}
				}
			},
			onremove: function(player) {
				delete player.storage.ohengwei_ban;
			}
		}
	},
	onremove: function(player) {
		delete player.storage.ohengwei_colors;
		player.unmarkSkill('ohengwei');
	}
},
                //缘檀石槐 by v
        olianzhan: {
    audio: 'ext:缘系列/audio:2',
    trigger: { player: 'useCardAfter' },
    filter: function(event, player) {
        if (event.card.name != 'sha') return false;
        if (!event.targets || event.targets.length != 1) return false;
        var num = get.number(event.card);
        if (!num) return false;
        
        var target = event.targets[0];
        if (!target || target.isDead() || !target.isIn()) return false;
        if (!player.canUse('sha', target, false)) return false;
        
        var hasValidCard = player.getCards('h').some(function(card) {
            return get.name(card, player) == 'sha' && get.number(card) > num;
        });
        if (!hasValidCard) return false;
        
        return true;
    },
    direct: true,
    content: function() {
        'step 0'
        event.target = trigger.targets[0];
        event.lastNumber = get.number(trigger.card);
        
        if (event.target.isDead() || !event.target.isIn() || !player.canUse('sha', event.target, false)) {
            event.finish();
            return;
        }
        
        player.chooseCard('h', '连斩：选择一张点数大于' + event.lastNumber + '的【杀】', function(card) {
            return get.name(card, player) == 'sha' && get.number(card) > event.lastNumber;
        }).set('ai', function(card) {
            var val = get.effect(event.target, card, player, player);
            val += get.number(card) / 10;
            return val;
        });
        
        'step 1'
        if (!result.bool) {
            event.finish();
            return;
        }
        
        player.logSkill('olianzhan', event.target);
        player.draw();
        player.useCard(result.cards[0], event.target, false).addCount = false;
    },
    ai: {
        threaten: 2,
        order: 7,
        result: {
            player: 1,
            target: -1
        }
    }
},
okoulve: {
    audio: 'ext:缘系列/audio:2',
    locked: true,
    trigger: { player: 'gainAfter' },
    filter: function(event, player) {
        var evt = event.getParent('phaseDraw');
        if (evt && evt.player == player) return false;
        return true;
    },
    direct: true,
    content: function() {
        'step 0'
        var cards = trigger.cards.filter(card => get.itemtype(card) == 'card');
        if (cards.length > 0) {
            player.logSkill('okoulve');
            player.addGaintag(cards, 'okoulve', false);
        }
    },
    mod: {
        ignoredHandcard: function(card, player) {
            if (card.hasGaintag('okoulve')) return true;
        },
        cardDiscardable: function(card, player, name) {
            if (name === 'phaseDiscard' && card.hasGaintag('okoulve')) {
                return false;
            }
            return true;
        },
        cardname: function(card, player) {
            if (get.itemtype(card) == 'card' && card.hasGaintag('okoulve')) return 'sha';
        },
        cardnature: function(card, player) {
            if (get.itemtype(card) == 'card' && card.hasGaintag('okoulve')) return false;
        },
    },
    group: ['okoulve_clear'],
    subSkill: {
        clear: {
            trigger: { player: ['useCard', 'respond'] },
            filter: function(event, player) {
                return event.cards && event.cards.some(card => card.hasGaintag('okoulve'));
            },
            direct: true,
            charlotte: true,
            content: function() {
                'step 0'
                var cards = trigger.cards.filter(card => card.hasGaintag('okoulve'));
                player.removeGaintag('okoulve', cards);
            }
        }
    },
    marktext: '寇',
    intro: {
        content: '寇掠牌不计入手牌上限，视为【杀】'
    },
    onremove: function(player) {
        player.removeGaintag('okoulve');
    }
},
               //孙十万 by v
       // 势众
    shizhong: {
    audio: 'ext:缘系列/audio:3',
    locked: true,
    forced: true,
    trigger: {
        player: ["phaseZhunbeiBegin", "phaseJieshuBegin"]
    },
    filter: function(event, player) {
        if (event.name === "phaseZhunbei") {
            var storage = player.storage.shizhong_show;
            if (!storage || !storage.length) return false;
            var remaining = player.getCards("h").filter(card => storage.includes(card));
            return remaining.length > 0;
        }
        return true;
    },
    content: function() {
        "step 0"
        event.isJieshu = (trigger.name === "phaseJieshu");
        event.x = 0;
        event.lastCount = 0;

        if (event.isJieshu) {
            player.draw();
        } else {
            var storage = player.storage.shizhong_show || [];
            var remaining = player.getCards("h").filter(card => storage.includes(card));
            event.x = remaining.length;
            event.lastCount = player.storage.shizhong_count || 0;
            player.draw(event.x);
        }
        "step 1"
        if (event.isJieshu) {
            if (player.countCards("h") > 0) {
                player.showHandcards(get.translation(player) + "发动了【势众】");
                var cards = player.getCards("h");
                cards.forEach(card => {
                    card.addGaintag("shizhong_tag");
                });
                player.storage.shizhong_show = cards;
                player.storage.shizhong_count = cards.length;
                player.markSkill("shizhong_show");
            } else {
                delete player.storage.shizhong_show;
                delete player.storage.shizhong_count;
                player.unmarkSkill("shizhong_show");
            }
        } else {
            if (event.x === event.lastCount) {
                player.addTempSkill("shizhong_damage", { player: "phaseEnd" });
                player.storage.shizhong_damage_mark = true;
                player.markSkill("shizhong_damage_mark");
            }
            var allCards = player.getCards("h");
            allCards.forEach(card => {
                card.removeGaintag("shizhong_tag");
            });
            delete player.storage.shizhong_show;
            delete player.storage.shizhong_count;
            player.unmarkSkill("shizhong_show");
        }
    },
    subSkill: {
        damage: {
            charlotte: true,
            forced: true,
            trigger: { source: "damageBegin1" },
            filter: function(event, player) { return event.num > 0; },
            content: function() { trigger.num = 100000; },
            onremove: function(player) {
                player.unmarkSkill("shizhong_damage_mark");
                delete player.storage.shizhong_damage_mark;
            }
        },
        tag: {
            mark: true,
            marktext: "势众",
            intro: { content: "势众牌" }
        },
        damage_mark: {
            mark: true,
            marktext: "势众 十万伤害",
            intro: { content: "本回合伤害值视为十万" },
            onremove: true
        },
        show: {
            mark: true,
            marktext: "势众",
            intro: { content: "回合外持有势众牌" }
        }
    },
    onremove: function(player) {
        player.unmarkSkill("shizhong_show");
        player.unmarkSkill("shizhong_damage_mark");
        delete player.storage.shizhong_show;
        delete player.storage.shizhong_count;
        delete player.storage.shizhong_damage_mark;
    },
    ai: { threaten: 1.2 },
    _priority: 0
},

            // 操微 
    caowei: {
    audio: 'ext:缘系列/audio:2',
    locked: true,
    forced: true,
    trigger: {
        player: "damageEnd"
    },
    content: function() {
        "step 0"
        var isTrick = function(card, player) {
            var type = get.type(card, player);
            return type === "trick" || type === "delay";
        };
        
        var hasBasic = player.countCards("he", card => get.type(card, player) === "basic") > 0;
        var hasTrick = player.countCards("he", card => isTrick(card, player)) > 0;
        var hasEquip = player.countCards("he", card => get.type(card, player) === "equip") > 0;

        if (!hasBasic && !hasTrick && !hasEquip) {
            event.finish();
            return;
        }

        var list = [];
        if (hasBasic) list.push("basic");
        if (hasTrick) list.push("trick");
        if (hasEquip) list.push("equip");

        event.typeList = list;

        if (list.length === 1) {
            event._result = {
                control: list[0]
            };
        } else {
            var displayMap = {
                "basic": "基本牌",
                "trick": "锦囊牌", 
                "equip": "装备牌"
            };
            var displayList = list.map(t => displayMap[t]);

            player.chooseControl(displayList)
                .set("prompt", "操微：请选择一个类别的所有牌重铸")
                .set("forced", true);
        }
        "step 1"
        var chosenType;
        
        if (result && result.control) {
            var typeMap = {
                "基本牌": "basic",
                "锦囊牌": "trick",
                "装备牌": "equip"
            };
            chosenType = typeMap[result.control] || result.control;
        } else {
            event.finish();
            return;
        }

        if (!chosenType) {
            event.finish();
            return;
        }

        var toRecast;
        if (chosenType === "trick") {
            toRecast = player.getCards("he", card => {
                var type = get.type(card, player);
                return type === "trick" || type === "delay";
            });
        } else {
            toRecast = player.getCards("he", card => get.type(card, player) === chosenType);
        }

        if (toRecast.length === 0) {
            event.finish();
            return;
        }

        player.logSkill("caowei");
        event.toRecast = toRecast;

        player.loseToDiscardpile(toRecast);
        "step 2"
        if (event.toRecast && event.toRecast.length > 0) {
            player.draw(event.toRecast.length);
        }
        "step 3"
        player.draw();
    },
    ai: {
        maixie: true,
        maixie_hp: true,
        threaten: 0.8
    },
    _priority: 0
},
        },
        translate:{
			bixian: '壁险',
			bixian_info: '锁定技，你成为过牌目标且体力未变化过的阶段结束时,你视为使用一张【决斗】。',
			jujun: '据峻',
			jujun_info: '锁定技，你成为过牌目标且体力变化过的阶段结束时，你视为使用一张【万箭齐发】。',
        	owusheng: '武圣',
			owusheng_info: '你可将任意张牌当无距离限制的【杀】使用或打出，此【杀】结算后，若你本回合首次以此数量转化牌，你摸两张牌且此【杀】不计入次数。',
			oyijue: '义绝',
			oyijue_info: '锁定技，你对一名角色造成伤害时，若此伤害会令其进入濒死状态，其选择是否交给你任意张牌，然后你选择一项:1.本回合其不能使用或打出牌，你弃置所有与这些牌花色相同的手牌；2.防止此伤害，本轮其与你使用牌指定对方为目标时,取消之。',
            ojiren: '激刃',
			ojiren_info: '限定技，出牌阶段，你可令所有角色本局游戏使用非武器牌不能指定自己为目标。',
			ojuezhi: '决止',
			ojuezhi_info: '出牌阶段每项限一次:1.你可摸一张牌，视为使用一张【决斗】然后弃置手牌中的所有非伤害牌；2.你可摸一张牌，回复1点体力，然后弃置手牌中的所有伤害牌。',
			olvezhen: '掠阵',
            olvezhen_info: '出牌阶段开始时，你可以令所有其他角色依次选择一项: 1.展示X张手牌（X为其选择此选项的次数) 2.令你视为对其使用一张不计入使用次数且无距离次数限制的【杀】。',
			ohengwei: '横威',
			ohengwei_info: '锁定技，当你对一名其他角色造成伤害时，除非其展示一张手牌并交给你，否则你令此伤害+1。你的回合内，其他角色不能使用与展示牌颜色相同的手牌直到本回合结束。',
			olianzhan: '连斩',
			olianzhan_info: '你使用指定唯一目标的有点数的【杀】结算结束后,你可对其使用一张无距离次数限制且点数更大的【杀】并摸一张牌。',
			okoulve: '寇掠',
			okoulve_info: '锁定技，你于摸牌阶段外获得的手牌不计入手牌上限且只能当【杀】使用或打出。',
			shizhong: '势众',
			shizhong_info: '锁定技,结束阶段,你摸一张牌并展示所有手牌；准备阶段，你摸X张牌（X为你手牌中剩余以此法展示的牌数），若X与你先前展示的牌数相等，本回合你造成伤害时，将伤害值改为十万！。',
			caowei: '操微',
			caowei_info: '锁定技，你受到伤害后，你重铸至少一个类别的所有牌并摸一张牌。',
			yuan_tanshihuai: "缘檀石槐",
        },
    },
    intro:"",
    author:"抖音诗筏",
    diskURL:"",
    forumURL:"",
    version:"1.0",
},files:{"character":[],"card":[],"skill":[]}}})