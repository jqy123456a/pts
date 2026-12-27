/* 爬塔杀数值初版 —— 与《需求文档》§5/《规范文档》§4 对齐;
 * 全部可调项唯一入口,实现时不再硬编码。 */
export const BAL = {
	seed: 20261023,
	map: {
		layers: 15,
		minNodes: 2,
		maxNodes: 4,
		maxSlope: 1,
		branchProb: 0.5,
	},
	fixed: {
		1: "battle",
		9: "chest",
		15: "boss",
	},
	nodeProb: {
		battle: 0.44,
		event: 0.2,
		elite: 0.14,
		rest: 0.1,
		shop: 0.12,
	},
	/* 末段(最后一层)的权重,中间按层线性插值 —— 越深越凶:
	 * 精英从 14% 涨到 32%,商店从 12% 压到 2%,篝火略降。 */
	nodeProbLate: {
		battle: 0.44,
		event: 0.16,
		elite: 0.32,
		rest: 0.06,
		shop: 0.02,
	},
	eliteMinLayer: 6, /* 精英只放中期之后(15 层的 40% 起);早期只出普通战斗 */
	playerHp: 4,
	openingHand: 4,
	// 敌方每多一名副将，给玩家一次性补给。重新布阵时计算，不写入局内存档。
	support: { hand: 1, armor: 1, maxGuards: 2, drawTurns: [0, 2, 3] },
	enemy: {
		// 从 1 开始计层。每个窗口内只增援一次，全局由地图种子决定。
		reinforcements: [[5, 7], [11, 14]],
		firstNormalN1: [6, 8],
		eliteThird: 13,
		leaderHp: { battle: 0, elite: 1, boss: 2 },
		guardHp: -1,
		guardHand: -1,
		// 每档只新增一条规则，文字和战斗读取同一组门槛。
		ranks: [
			{ label: "标准规则", effect: "base" },
			{ label: "敌方主将起手牌 +1", effect: "leaderHand" },
			{ label: "精英、首领主将体力 +1", effect: "specialHp" },
			{ label: "普通战主将也获得体力 +1", effect: "normalHp" },
			{ label: "敌方副将起手牌 +1", effect: "guardHand" },
			{ label: "精英、首领主将每阶段可多出 1 张杀", effect: "specialSha" },
			{ label: "普通战主将也可多出 1 张杀", effect: "normalSha" },
			{ label: "敌方副将体力 +1", effect: "guardHp" },
			{ label: "精英、首领主将获得「无双」", effect: "specialWushuang" },
			{ label: "所有主将和最终首领的副将获得「无双」", effect: "leaderAndBossWushuang" },
		],
	},
	gold: {
		start: 99,
		battle: [75, 125],
		elite: [150, 225],
		chest: [0, 50],
	},
	rest: { heal: 3, fullGold: 25, bossOpening: 1 },
	lastEliteHeal: 1,
	shop: {
		prices: { heal: 50, common: 150, excellent: 250, strong: 450, opening: 200, maxHp: 300, sha: 350, draw: 500 },
		skillSlots: [
			{ common: 75, excellent: 20, strong: 5 },
			{ common: 30, excellent: 55, strong: 15 },
			{ common: 10, excellent: 45, strong: 45 },
		],
		stats: { opening: 40, maxHp: 25, sha: 20, draw: 15 },
		flex: { common: 10, excellent: 25, strong: 25, stat: 40 },
		discount: { 9: 40, 8: 35, 7: 20, 5: 5 },
		refresh: { start: 50, step: 25, cap: 150 },
		strongAfterMisses: 2,
	},
	deck: {
		afterMisses: 3,
		price: { start: 60, step: 20, cap: 160 },
	},
	// 战后与商店共用属性上限和技能。宝箱和事件另用下方 skills。
	rewards: {
		refreshLimit: 2,
		skipGold: { battle: 20, elite: 40 },
		caps: { opening: 3, draw: 1, sha: 1, maxHp: 2 },
		skillAfterMisses: 2,
		strongAfterMisses: 4,
		battle: {
			weights: { skill: 23, opening: 13, draw: 5, sha: 7, maxHp: 10, heal: 11, gold: 9, transform: 22 },
			tier: { common: 60, excellent: 30, strong: 10 },
			heal: { 1: 50, 2: 40, full: 10 },
			gold: { 50: 40, 100: 45, 150: 15 },
		},
		elite: {
			weights: { skill: 28, opening: 9, draw: 8, sha: 8, maxHp: 12, heal: 8, gold: 6, transform: 21 },
			tier: { common: 15, excellent: 55, strong: 30 },
			heal: { 1: 10, 2: 50, full: 40 },
			gold: { 100: 35, 150: 45, 200: 20 },
		},
		skills: {
			common: [
				"mashu", "lieren", "jiuchi", "qiangxi",
				"qianxun", "kongcheng", "zhichi", "danlao",
				"keji", "lianying", "tiandu", "zongshi",
				"jianxiong", "fankui", "zhiyu", "beige",
				"qicai", "huoji", "guicai", "lianhuan",
			],
			excellent: [
				"wusheng", "tieji", "tianyi", "duanbing",
				"qingguo", "yizhong", "bazhen", "kanpo",
				"jizhi", "guanxing", "luoshen", "jiang",
				"ganglie", "yiji", "leiji", "mingzhe",
				"qixi", "guose", "duanliang", "guidao",
			],
			strong: [
				"wushuang", "paoxiao", "liegong", "luanji",
				"longdan", "xinfu_fuyin", "feiying", "weimu",
				"yingzi", "zhiheng", "biyue", "xingshang",
				"kuanggu", "qingnang", "tianxiang", "jijiu",
				"qianxi", "mozhi", "aocai", "gongxin",
			],
		},
	},
	chest: { deckProb: 0.6, gold: [0, 50] },
	skills: {
		common: ["wushuang", "mashu", "keji", "yingzi"],
		elite: ["ganglie", "yiji", "fankui", "zhiheng"],
		boss: ["jianxiong", "paoxiao"],
	},
	conflict: [],
	heroPool: ["caocao", "liubei", "sunquan", "zhangfei", "guanyu", "zhaoyun", "zhouyu", "simayi", "zhugeliang", "diaochan"],
};
