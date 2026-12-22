import { lib, game, ui, get, ai, _status } from "noname";
export const type = "extension";
export default function(){
	return {
		name:"争雄袁绍",
		editable:true,
		connect:false,
		arenaReady:function(){
		},
		content:function(config,pack){
		},
		prepare:function(){
		},
		precontent:function(config){
		},
		help:{},
		config:{},
		package:{
			character:{
				character:{
					"袁绍":{
						sex:"male",
						group:"qun",
						hp:4,
						maxHp:4,
						skills:["zhengxiong","zongjian","zhihou"],
						img:"extension/争雄袁绍/袁绍.jpg",
					},
				},
				translate:{
					"袁绍":"袁绍",
					"争雄袁绍":"争雄袁绍",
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
				skill:{
					zhengxiong:{
						audio:2,
						trigger:{ global:"phaseUseBegin" },
						filter(event, player){
							return event.player != player;
						},
						async content(event, trigger, player){
							const target = trigger.player;
							const youMost = player.isMaxHandcard();
							const targetMost = target.isMaxHandcard();
							if(!youMost && !targetMost){
								return;
							}
							if(youMost){
								const result = await player.chooseCard("争雄：请选择任意张手牌", "h", [0, player.countCards("h")]).set("ai", () => 0).set("allowChooseAll", true).forResult();
								const chosen = result?.cards || [];
								if(chosen.length){
									await target.viewHandcards(player);
									const discardResult = await target.discardPlayerCard(player, "h", true).set("ai", (button) => {
										const card = button.link;
										if(get.event().chosen.includes(card)){
											return 0;
										}
										return get.value(card, player);
									}).set("chosen", chosen).forResult();
									if(discardResult?.bool){
										const discarded = discardResult.cards[0];
										if(!chosen.includes(discarded)){
											await player.draw(Math.min(chosen.length, 5));
										}
									}
								}
							}
							if(targetMost){
								await player.draw();
								if(player.countCards("h")){
									const result = await player.chooseCard("争雄：请展示一张手牌，视为对其使用", "h", true).set("ai", (card) => {
										return get.value(card) - 5;
									}).forResult();
									if(result?.bool){
										const card = result.cards[0];
										player.showCards(card, "争雄");
										await player.useCard(card, target);
									}
								}
							}
						},
						ai:{
							threaten:0.8
						}
					},
					zongjian:{
						audio:2,
						enable:"phaseUse",
						filter(event, player){
							const used = player.getStorage("zongjian_colors") || [];
							if(used.length >= 2){
								return false;
							}
							return player.hasCards("he", (card) => !used.includes(get.color(card)));
						},
						filterCard(card, player){
							const used = player.getStorage("zongjian_colors") || [];
							const color = get.color(card);
							if(used.includes(color)){
								return false;
							}
							const selected = ui.selected.cards;
							if(!selected.length){
								return true;
							}
							return get.color(card) == get.color(selected[0]);
						},
						selectCard:[1, 3],
						position:"he",
						complexCard:true,
						prompt:"纵箭：请弃置至多三张同颜色牌，当作【万箭齐发】使用",
						check(card){
							const player = _status.event.player;
							const targets = game.filterPlayer((current) => player.canUse("wanjian", current));
							let num = 0;
							for(const target of targets){
								num += get.sgn(get.effect(target, { name:"wanjian" }, player, player));
							}
							if(num < 0.5){
								return 0;
							}
							return 5 - get.value(card);
						},
						async content(event, trigger, player){
							const cards = event.cards;
							const color = get.color(cards[0]);
							const used = player.getStorage("zongjian_colors") || [];
							if(!used.includes(color)){
								used.add(color);
							}
							player.setStorage("zongjian_colors", used, true);
							player.markSkill("zongjian");
							const pileCards = get.cards(cards.length);
							const pool = cards.concat(pileCards);
							const expansion = player.addToExpansion(pool, player, "give");
							expansion.gaintag.add("zongjian_pool");
							game.log(player, "将", pool, "置于武将牌上作为牌池");
							const before = {};
							for(const p of game.players){
								before[p.playerid] = p.getHistory("damage").length;
							}
							const useResult = await player.chooseUseTarget({ name:"wanjian", isCard:true }, "纵箭：请选择【万箭齐发】的目标", "此牌无次数限制且不计入上限").set("addCount", false);
							const undamaged = game.players.filter((p) => p != player && p.getHistory("damage").length === before[p.playerid]);
							let remaining = player.getExpansions("zongjian_pool");
							for(const target of undamaged){
								if(!remaining.length){
									break;
								}
								const pick = await target.chooseCardButton("纵箭：请选择一张牌获得", remaining, true).set("ai", (button) => get.value(button.link, target)).forResult();
								if(pick?.bool && pick.links?.length){
									await target.gain({ cards:pick.links, animate:"gain2", gaintag:["zongjian_limit"] });
									remaining = remaining.filter((c) => !pick.links.includes(c));
								}
							}
							if(remaining.length){
								await player.gain({ cards:remaining, animate:"gain2", gaintag:["zongjian_limit"] });
							}
						},
						mod:{
							ignoredHandcard(card, player){
								if(card.hasGaintag("zongjian_limit")){
									return true;
								}
							}
						},
						group:["zongjian_reset", "zongjian_limit"],
						subSkill:{
							reset:{
								trigger:{ player:"phaseUseAfter" },
								silent:true,
								charlotte:true,
								async content(event, trigger, player){
									player.setStorage("zongjian_colors", [], true);
									player.unmarkSkill("zongjian");
								}
							},
							limit:{
								charlotte:true,
								silent:true,
								mod:{
									cardUsable(card, player, num){
										if(get.number(card) === "unsure" || card.cards?.some((card2) => card2.hasGaintag("zongjian_limit"))){
											return Infinity;
										}
									},
									ignoredHandcard(card, player){
										if(card.hasGaintag("zongjian_limit")){
											return true;
										}
									}
								},
								trigger:{ player:"useCard1" },
								filter(event, player){
									return event.addCount !== false && player.hasHistory("lose", (evt) => {
										if((evt.relatedEvent || evt.getParent()) !== event){
											return false;
										}
										return Object.values(evt.gaintag_map).flat().includes("zongjian_limit");
									});
								},
								firstDo:true,
								async content(event, trigger, player){
									trigger.addCount = false;
									const stat = player.getStat().card;
									const name = trigger.card.name;
									if(typeof stat[name] === "number"){
										stat[name]--;
									}
								}
							}
						},
						ai:{
							order:9,
							result:{
								player(player){
									if(player.getUseValue({ name:"wanjian" }) < 0){
										return 0;
									}
									return 1;
								}
							}
						}
					},
					zhihou:{
						audio:2,
						trigger:{ player:"phaseZhunbeiBegin" },
						filter(event, player){
							return game.hasPlayer((current) => current != player && current.group === "qun" && current.countCards("he") > 0);
						},
						async content(event, trigger, player){
							const targets = game.filterPlayer((current) => current != player && current.group === "qun" && current.countCards("he") > 0);
							const discardMap = [];
							for(const target of targets){
								const result = await target.chooseToDiscard("he", "制侯：请弃置一张牌").set("ai", (card) => {
									return get.value(card) - get.number(card) / 100;
								}).forResult();
								if(result?.bool && result.cards?.length){
									discardMap.push([target, result.cards[0]]);
								}
							}
							if(!discardMap.length){
								return;
							}
							discardMap.sort((a, b) => get.number(b[1]) - get.number(a[1]));
							const [maxTarget, maxCard] = discardMap[0];
							await player.gain(maxCard, "gain2");
							game.log(player, "获得了点数最大的", maxCard);
							if(get.position(maxCard) == "s" || player.getCards("h").includes(maxCard)){
								await lib.skill.zongjian.exec(maxTarget, 2);
							}
						},
						ai:{
							threaten:1.2
						}
					},
				},
				translate:{
					"zhengxiong":"争雄",
					"zhengxiong_info":"其他角色出牌阶段开始时，若你手牌数全场最多，你选择任意张手牌，其观看你手牌并弃置1张，若未弃置你选择牌，你摸选择牌数张牌至多为5。若其手牌数全场最多，你摸1张牌，并展示1张手牌视为对其使用此牌。",
					"zongjian":"纵箭",
					"zongjian_info":"出牌阶段每种颜色限1次，你可弃置至多3张同颜色牌，并弃置牌堆顶等量张牌，当作【万箭齐发】使用，此牌结算后，未受到此牌伤害角色，可选择其中X张牌获得，你获得其余牌，此牌无次数限制且不计入上限。（X为未受到此牌伤害角色总数）",
					"zhihou":"制侯",
					"zhihou_info":"你的回合开始时，你可令其他群雄角色弃置1张牌，点数最大牌你获得之，并令该角色发动1次弃置至多2张牌的“纵箭”。",
				},
			},
			intro:"争雄、纵箭、制侯。",
			author:"学习者",
			diskURL:"",
			forumURL:"",
			version:"1.0",
		},
		files:{
			character:["袁绍.jpg"],
			card:[],
			skill:[],
			audio:[],
		},
	};
};
