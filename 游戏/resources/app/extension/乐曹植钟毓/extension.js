import { lib, game, ui, get, ai, _status } from "noname";
export const type = "extension";
export default function(){
	return {
		name:"乐曹植钟毓",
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
					"乐曹植":{
						sex:"male",
						group:"wei",
						hp:3,
						maxHp:3,
						skills:["yue_fuyue","yue_wenlan"],
						img:"image/character/yue_caozhi.jpg",
					},
					"钟毓":{
						sex:"male",
						group:"wei",
						hp:3,
						maxHp:3,
						skills:["zy_zhidui","zy_jiesi"],
						img:"image/character/dc_zhongyu.jpg",
					},
				},
				translate:{
					"乐曹植":"乐曹植",
					"乐曹植_prefix":"乐",
					"钟毓":"钟毓",
					"乐曹植钟毓":"乐曹植钟毓",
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
					yue_fuyue:{
						mod:{
							ignoredHandcard(card, player){
								if(get.info("yue_fuyue").hasFuyueTag(card)){
									return true;
								}
							},
							cardDiscardable(card, player, name){
								if(name === "phaseDiscard" && get.info("yue_fuyue").hasFuyueTag(card)){
									return false;
								}
							}
						},
						audio:2,
						hiddenCard(player, name){
							return player.hasCards("hs", (card) => card.hasGaintag(`eternal_yue_fuyue_${name}`));
						},
						enable:["chooseToUse"],
						filter(event, player){
							return player.hasCards("hs", (card) => {
								const name = get.info("yue_fuyue").getFuyueName(card);
								if(!name){
									return false;
								}
								const vcard = get.autoViewAs({ name }, "unsure");
								return event.filterCard(vcard, player, event);
							});
						},
						viewAs(cards2, player){
							if(cards2.length){
								var name = get.info("yue_fuyue").getFuyueName(cards2[0]), nature = null;
								if(name){
									return { name, nature };
								}
							}
							return null;
						},
						prompt(event, player){
							return `将“赋”牌当该牌所拥有的任意一种牌名使用`;
						},
						position:"hs",
						filterCard(card, player, event){
							event = event || _status.event;
							const filter = event._backup.filterCard;
							const name = get.info("yue_fuyue").getFuyueName(card);
							if(!name){
								return false;
							}
							return filter(get.autoViewAs({ name }, "unsure"), player, event);
						},
						check(card){
							const player = get.player(), name = get.info("yue_fuyue").getFuyueName(card);
							if(!name){
								return 0;
							}
							if(_status.event.type != "phase"){
								return 1;
							}
							return player.getUseValue({ name }) + 0.1;
						},
						getFuyueName(card){
							const skill = `eternal_yue_fuyue_`;
							let tag = card.gaintag?.find((tag2) => tag2.startsWith(skill));
							if(tag){
								return tag.slice(skill.length);
							}
							return null;
						},
						hasFuyueTag(card){
							return card.gaintag?.some((tag) => tag.startsWith(`eternal_yue_fuyue_`));
						},
						markAsFu(card, player){
							const name = lib.inpile.filter((name2) => get.type(name2) != "equip" && card.name != name2).randomGet();
							const skill = `eternal_yue_fuyue_`;
							let tag = card.gaintag?.find((tag2) => tag2.startsWith(skill));
							if(tag){
								player.removeGaintag(tag, card);
							}
							if(name){
								tag = `${skill}${name}`;
								game.addTempTag(`yue_fuyue_${name}`, `赋(${get.translation(name)})`);
								player.addGaintag(card, tag);
							}
						},
						group:["yue_fuyue_start"],
						subSkill:{
							start:{
								audio:"yue_fuyue",
								trigger:{
									global:"phaseBefore",
									player:"enterGame"
								},
								filter(event, player){
									return event.name !== "phase" || game.phaseNumber === 0;
								},
								forced:true,
								locked:true,
								async content(event, trigger, player){
									const { markAsFu, hasFuyueTag } = get.info("yue_fuyue");
									const cards2 = player.getCards("h").filter((card) => !hasFuyueTag(card));
									cards2.forEach((card) => {
										markAsFu(card, player);
									});
								}
							}
						},
						ai:{
							threaten:1.5,
							order:11,
							result:{ player:1 },
							respondSha:true,
							respondShan:true,
							skillTagFilter(player, tag){
								const fuCards = player.getCards("hs", (card) => get.info("yue_fuyue").hasFuyueTag(card));
								let name;
								if(tag === "respondSha"){
									name = "sha";
								} else if(tag === "respondShan"){
									name = "shan";
								} else {
									return false;
								}
								return fuCards.some((card) => get.info("yue_fuyue").getFuyueName(card) === name);
							}
						}
					},
					yue_wenlan:{
						init(player, skill){
							player.addSkill(skill + "_mark");
						},
						onremove(player, skill){
							player.removeSkill(skill + "_mark");
						},
						audio:2,
						trigger:{ player:["useCardAfter", "respondAfter"] },
						filter(event, player){
							const evts = game.getAllGlobalHistory("everything", (evt) => ["useCard", "respond"].includes(evt.name) && evt.player == player && get.type(evt.card) != "delay", event);
							if(evts.length < 2){
								return false;
							}
							if(evts.indexOf(event) % 2 !== 1){
								return false;
							}
							const { isFuyueCard, getNames } = get.info("yue_wenlan");
							const bool1 = isFuyueCard(event, player);
							const lastEvt = evts.at(-2);
							const bool2 = isFuyueCard(lastEvt, player);
							const names1 = getNames(event, player);
							const names2 = getNames(lastEvt, player);
							return bool1 && bool2 && names1.containsSome(...names2) || player.hasCards("h");
						},
						forced:true,
						locked:false,
						async content(event, trigger, player){
							const evts = game.getAllGlobalHistory("everything", (evt) => ["useCard", "respond"].includes(evt.name) && evt.player == player && get.type(evt.card) != "delay", trigger);
							const { markAsFu } = get.info("yue_fuyue");
							const { isFuyueCard, getNames } = get.info(event.name);
							const bool1 = isFuyueCard(trigger, player);
							const lastEvt = evts.at(-2);
							const bool2 = isFuyueCard(lastEvt, player);
							const names1 = getNames(trigger, player);
							const names2 = getNames(lastEvt, player);
							if(bool1 && bool2 && names1.containsSome(...names2)){
								const num = names1.length + names2.length;
								const cards2 = [];
								const names = [];
								for(let i = 0; i < num; i++){
									const card = get.cardPile2((cardx) => {
										return !cards2.includes(cardx) && !names.includes(cardx.name) && (names1.includes(cardx.name) || names2.includes(cardx.name));
									});
									if(card){
										cards2.push(card);
										names.push(card.name);
									} else {
										continue;
									}
								}
								if(cards2.length > 0){
									await player.gain({
										cards:cards2,
										animate:"draw"
									});
									player.getCards("h", (card) => cards2.includes(card)).forEach((card) => markAsFu(card, player));
								}
							} else if(player.hasCards("h")){
								const result = await player.chooseCard({
									prompt:`文澜：选择任意张手牌标记为“赋”或替换“赋”牌名`,
									position:"h",
									selectCard:[1, Infinity],
									allowChooseAll:true,
									forced:true
								}).set("ai", (card) => 5 - get.value(card)).forResult();
								if(result?.bool && result.cards?.length){
									for(const card of result.cards){
										markAsFu(card, player);
									}
								}
							}
						},
						ai:{
							combo:"yue_fuyue",
							threaten:1.2
						},
						getNames(event, player){
							const skill = `eternal_yue_fuyue_`;
							const evtx = player.getAllHistory(
								"lose",
								(evtx2) => evtx2.getParent() === event && Object.keys(evtx2.gaintag_map).some((i) => {
									return evtx2.gaintag_map[i].some((tag) => tag.startsWith(skill));
								})
							)?.[0];
							if(!evtx){
								return [];
							}
							const list = Object.keys(evtx.gaintag_map).reduce((sum, i) => {
								const tag = evtx.gaintag_map[i].find((tag2) => tag2.startsWith(skill));
								if(tag){
									sum.add(tag.slice(skill.length));
								}
								return sum;
							}, []);
							return list.addArray([event.card.name, event.cards[0].name]);
						},
						isFuyueCard(event, player){
							const skill = `eternal_yue_fuyue_`;
							return player.hasAllHistory(
								"lose",
								(evtx) => evtx.getParent() === event && event.cards.length == 1 && Object.keys(evtx.gaintag_map).some((i) => {
									return evtx.gaintag_map[i].some((tag) => tag.startsWith(skill));
								})
							);
						},
						subSkill:{
							mark:{
								charlotte:true,
								init(player, skill){
									const evts = game.getAllGlobalHistory("everything", (evt) => ["useCard", "respond"].includes(evt.name) && evt.player == player && get.type(evt.card) != "delay");
									if(evts.length){
										const evt = evts.at(-1);
										const { isFuyueCard, getNames } = get.info("yue_wenlan");
										const bool = isFuyueCard(evt, player);
										const names = getNames(evt, player);
										player.setStorage(skill, { bool, names }, true);
									}
								},
								onremove(player, skill){
									delete player.storage[skill];
									player.removeTip(skill);
								},
								trigger:{ player:["useCard1", "respond"] },
								forced:true,
								popup:false,
								firstDo:true,
								filter(event, player){
									return get.type(event.card) != "delay";
								},
								async content(event, trigger, player){
									const { isFuyueCard, getNames } = get.info("yue_wenlan");
									const bool = isFuyueCard(trigger, player);
									const names = getNames(trigger, player);
									player.setStorage(event.name, { bool, names }, true);
									if(bool){
										player.addTip(
											event.name,
											`${get.translation(event.name)} ${player.getStorage(event.name, { bool:false, names:[] }).names.map((name) => get.translation(name)).join("、")}`
										);
									} else {
										player.removeTip(event.name);
									}
								},
								intro:{
									content(storage = { bool:false, names:[] }, player){
										if(storage?.bool){
											return `<br><li>使用的上一张牌为“赋”<li>牌名：${storage.names.map((name) => get.translation(name)).join("、")}`;
										}
										return "寥落纸上数言";
									}
								}
							}
						}
					},
					zy_zhidui:{
						audio:2,
						init(player){
							player.addSkill("zy_zhidui_mark");
						},
						onremove(player){
							player.removeSkill("zy_zhidui_mark");
						},
						trigger:{ player:"useCard" },
						filter(event, player){
							const history = game.getAllGlobalHistory("useCard");
							const index = history.indexOf(event);
							return index >= 1;
						},
						async cost(event, trigger, player){
							const history = game.getAllGlobalHistory("useCard");
							const index = history.indexOf(trigger);
							if(index < 1){
								return;
							}
							const bool1 = get.cardNameLength(trigger.card) === get.cardNameLength(history[index - 1].card);
							const bool2 = get.type2(trigger.card) === get.type2(history[index - 1].card);
							if(bool1 && bool2){
								const result = await player.chooseControl({
									prompt:get.prompt2(event.skill),
									controls:["摸两张牌", `令${get.translation(trigger.card)}不计入次数`],
									ai(){
										const { player:player2, controls } = get.event();
										const usable = player2.getCardUsable(get.event().getTrigger().card);
										if(usable <= 0){
											return controls[1];
										}
										return controls[0];
									}
								}).forResult();
								if(typeof result?.control === "string"){
									event.result = {
										bool:true,
										cost_data:result.control
									};
								}
							} else if(!bool1 && !bool2){
								event.result = {
									bool:true,
									cost_data:"tempBan"
								};
							}
						},
						async content(event, trigger, player){
							const link = event.cost_data;
							if(link === "摸两张牌"){
								await player.draw({ num:2 });
							}
							if(link === `令${get.translation(trigger.card)}不计入次数`){
								if(trigger.addCount !== false){
									trigger.addCount = false;
									const stat = player.getStat().card;
									const name = trigger.card.name;
									if(typeof stat[name] === "number"){
										stat[name]--;
									}
								}
							}
							if(link === "tempBan"){
								player.tempBanSkill(event.name);
							}
						},
						locked:false,
						mod:{
							aiOrder(player, card, num){
								if(typeof card === "object"){
									const history = game.getAllGlobalHistory("useCard");
									if(!history.length){
										return;
									}
									const evt = history[history.length - 1];
									if(evt?.card && get.cardNameLength(evt.card) === get.cardNameLength(card) && get.type(evt.card) === get.type2(card)){
										return num + 114514;
									}
								}
							}
						},
						subSkill:{
							mark:{
								charlotte:true,
								init(player, skill){
									const history = game.getAllGlobalHistory("useCard");
									const length = history.length;
									if(!length){
										return;
									}
									const card = history[length - 1].card;
									player.storage[skill] = card;
									player.markSkill(skill);
									game.broadcastAll(
										(player2, type) => {
											if(player2.marks.zy_zhidui_mark){
												player2.marks.zy_zhidui_mark.firstChild.innerHTML = get.translation(type).slice(0, 1);
											}
										},
										player,
										get.type2(card)
									);
								},
								onremove(player, skill){
									delete player.storage[skill];
								},
								intro:{
									markcount(storage, player){
										return get.cardNameLength(storage);
									},
									content(storage, player){
										let str = "";
										str += `<li>类型：${get.translation(get.type2(storage))}`;
										str += `<br><li>牌名字数：${get.cardNameLength(storage)}`;
										return str;
									}
								},
								silent:true,
								trigger:{ global:"useCard1" },
								async content(event, trigger, player){
									lib.skill[event.name].init(player, event.name);
								}
							}
						}
					},
					zy_jiesi:{
						audio:2,
						enable:"phaseUse",
						usable:1,
						onChooseToUse(event){
							if(!game.online && !event.zy_jiesi){
								event.set(
									"zy_jiesi",
									["cardPile", "discardPile"].map((pos) => Array.from(ui[pos].childNodes)).flat().map((card) => get.cardNameLength(card)).unique().sort()
								);
							}
						},
						chooseButton:{
							dialog(event, player){
								return ui.create.dialog("###捷思###", get.translation("zy_jiesi_info"));
							},
							chooseControl(event, player){
								const list = event.zy_jiesi.slice();
								list.push("cancel2");
								return list;
							},
							check(event, player){
								const sortlist = [4, 1, 2, 3, 5];
								const list = event.zy_jiesi.slice();
								const history = game.getAllGlobalHistory("useCard");
								const index = history.length - 1;
								if(index > 0){
									const num = get.cardNameLength(history[index].card);
									game.log(num);
									if(list.includes(num)){
										return num - 1;
									}
								}
								return list.sort((a, b) => {
									return sortlist.indexOf(a) - sortlist.indexOf(b);
								})[0] - 1;
							},
							backup(result, player){
								return {
									audio:"zy_jiesi",
									len:result.control,
									async content(event, trigger, player2){
										const len = get.info(event.name).len;
										const card = get.cardPile((cardx) => get.cardNameLength(cardx) === len);
										if(!card){
											player2.chat(`一张${len}字牌都没有？！`);
											return;
										}
										await player2.gain(card, "gain2");
										const skill = "zy_jiesi_used";
										player2.addTempSkill(skill, { player:["phaseUseAfter", "phaseChange"] });
										const bool = !player2.getStorage(skill).some((cardx) => cardx.name === card.name);
										player2.markAuto(skill, card);
										if(bool){
											const result2 = await player2.chooseToDiscard(`捷思：是否弃置${len}张牌，然后重置此技能？`, len, "he").set("ai", (card2) => get.event().goon ? 6.5 - get.value(card2) : 0).set("goon", player2.countCards("he", (card2) => 6 - get.value(card2)) >= Math.min(2, len)).forResult();
											if(result2?.bool){
												delete player2.getStat().skill.zy_jiesi;
											}
										}
									}
								};
							}
						},
						locked:false,
						mod:{
							aiOrder(player, card, num){
								if(typeof card === "object"){
									if(get.type(card) === "equip"){
										return num - 3;
									}
								}
							}
						},
						subSkill:{
							backup:{},
							used:{
								charlotte:true,
								onremove:true,
								intro:{
									content:(storage) => `获得过的牌名：${storage.map((card) => get.translation(card.name)).unique()}`
								}
							}
						},
						ai:{
							order:7,
							result:{
								player:1
							}
						}
					},
				},
				translate:{
					"yue_fuyue":"赋乐",
					"yue_fuyue_info":"锁定技。①游戏开始时，你将手牌标记为“赋”。②你的“赋”牌不计入手牌上限。③当你标记手牌为“赋”时，你令其随机获得另一种非装备牌牌名。④你使用“赋”牌时可选择使用该牌所拥有的任意一种牌名。",
					"yue_wenlan":"文澜",
					"yue_wenlan_info":"当你每使用或打出两张牌结算结束后，若这两张牌均为“赋”且包含相同牌名，则你从牌堆中获得这两张“赋”包含牌名的牌各一张并标记为“赋”；否则你选择任意张手牌，随机变更其中的“赋”获得的牌名并将其余牌标记为“赋”。",
					"zy_zhidui":"智对",
					"zy_zhidui_info":"你使用牌时，若与上一张被使用的牌牌名字数与类型皆相同，你可选择一项执行：1.摸两张牌；2.令此牌不计入次数限制。若皆不同此技能本回合失效。",
					"zy_jiesi":"捷思",
					"zy_jiesi_info":"出牌阶段限一次，你可以获得一张指定牌名字数的牌，若本阶段未以此法获得过该牌名，你可弃置此牌牌名字数张牌，令此技能视为未发动过。",
				},
			},
			intro:"乐曹植（文澜、赋乐）与钟毓（智对、捷思）自包含版",
			author:"学习者",
			diskURL:"",
			forumURL:"",
			version:"1.0",
		},
		files:{
			character:[],
			card:[],
			skill:[],
			audio:[],
		},
	};
};
