// 固定 10,000 张地图，七种购物策略共用路线和分层随机流。运行 node tests/simulate_round2.mjs。
// 模拟玩家通过所有战斗，不估计胜率。每战扣 0/1/2 血的概率为 30/50/20%，至少保留 1 血。
// 商店和事件只计转化服务，战后抽取具体组合。不模拟出牌及通关率。每店至多刷新一次。
import { BAL } from '../游戏/resources/app/src/pts/balance.js';
import { enemyCount } from '../游戏/resources/app/src/pts/difficulty.js';
import { genMap } from '../游戏/resources/app/src/pts/map/gen.js';
import { restAtCamp, healAfterElite } from '../游戏/resources/app/src/pts/supply.js';
let seed = BAL.seed;
function rng() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2 ** 32; }
import { prepareReward, claimReward, initRewards, skillCandidates, refreshReward } from '../游戏/resources/app/src/pts/reward.js';
// --phase1 额外比较战后选择策略。转化按牌种均匀抽取，只需共享牌堆中的不同牌种。
const round6 = process.argv.includes('--round6');
const phase1 = round6 || process.argv.includes('--phase1');
const rewardDeck = 'bagua baiyin bingliang chitu cixiong dawan dilu fangtian guanshi guding guohe hanbing hualiu huogong jiedao jiu juedou jueying lebu muniu nanman qilin qinggang qinglong renwang sha shan shandian sha|fire sha|thunder shunshou tao taoyuan tengjia tiesuo wanjian wugu wuxie wuzhong zhangba zhuahuang zhuge zhuque zixin'.split(' ').map(id => id.replace('|','|heart|1|'));
import { lateShopDue, resolveLateShop, enterShop, refreshShop, refreshPrice, serviceQuote, tradeState, buyService } from '../游戏/resources/app/src/pts/shop.js';
import { drawEvent, applyEventOption, eventOptions } from '../游戏/resources/app/src/pts/events.js';
const N = 10000, fight = t => ['battle', 'elite'].includes(t);
function stream(x) { return () => { x = (x + 0x6D2B79F5) | 0; let z = x; z = Math.imul(z ^ z >>> 15, z | 1); z ^= z + Math.imul(z ^ z >>> 7, z | 61); return ((z ^ z >>> 14) >>> 0) / 2 ** 32; }; }
const roll = (x, l, a) => stream(x ^ Math.imul(l + 1, 0x9e3779b9) ^ Math.imul(a + 3, 0x85ebca6b));
const pick = (xs, r) => xs[Math.floor(r() * xs.length)], round = x => +x.toFixed(3);
const paths = [];
const metrics = { long5: 0, forced5: 0, adjacentElite: 0, shop13: 0, noCamp: 0 };
const routes = { forks:0, different:0, forcedElite:0, forcedChain:0, onlyCamp:0, unavoidable:0 };
for (let i = 0; i < N; i++) {
    const map = genMap(Math.floor(rng() * 2 ** 32), BAL), dice = map.layers.map(() => rng());
    let choices = map.layers[0], route = [], cells = [], long = false, forced = false, streak = 0, adjacent = false;
    let forcedElite = false, forcedChain = false, safe = choices;
    for (let l = 0; l < 15; l++) {
        if (l > 0 && l !== 8 && l < 14 && choices.length === 2) {
            routes.forks++;
            if (choices[0].type !== choices[1].type) routes.different++;
        }
        if (choices.every(n => n.type === 'elite')) {
            forcedElite = true;
            if (route.at(-1) === 'elite') forcedChain = true;
        }
        if (l === 13 && choices.every(n => n.type === 'rest')) routes.onlyCamp++;
        if (l > 0) safe = map.layers[l].filter(n => n.type !== 'elite' &&
            safe.some(prev => map.edges.includes([l-1,prev.c,n.c].join(','))));
        let a = choices[Math.floor(dice[l] * choices.length)];
        route.push(a.type);
        cells.push(a.c);
        choices = (map.layers[l + 1] || []).filter(b => map.edges.includes([l, a.c, b.c].join(',')));
        streak = fight(a.type) ? streak + 1 : 0;
        if (streak >= 5)
            long = true;
        if (streak === 4 && choices.every(b => fight(b.type)))
            forced = true;
        if (a.type === 'elite' && route[l - 1] === 'elite')
            adjacent = true;
        if (l === 12 && !choices.some(b => b.type === 'rest'))
            metrics.noCamp++;
    }
    routes.forcedElite += +forcedElite;
    routes.forcedChain += +forcedChain;
    routes.unavoidable += +!safe.length;
    metrics.long5 += +long;
    metrics.forced5 += +forced;
    metrics.adjacentElite += +adjacent;
    metrics.shop13 += +(route[12] === 'shop');
    paths.push({ route, x: map.seed, layers: map.layers, cells });
}
console.log('routes', N, JSON.stringify(metrics));
if (round6) console.log('route choices', JSON.stringify(routes));
const stats = ['draw', 'sha', 'maxHp', 'opening'], keys = ['skill', ...stats, 'heal', 'transform'];
function run({ route, x, layers, cells }, policy) {
    const s = { layers, gold: BAL.gold.start, hp: BAL.playerHp, hpMax: BAL.playerHp, skills: [], heroSkills: ['wusheng'], deck: rewardDeck };
    initRewards(s);
    const v = { income: s.gold, events: 0, evnet: 0, evhp: 0, evskill: 0, evconv: 0, spend: 0, fee: 0, buy: 0, stores: 0, refresh: 0, sale: 0, strong: 0, repeat: 0, empty: 0, extraSpend: 0, extraBuy: 0, extraStrong: 0, extraHeal: 0, extraPerm: 0 };
    keys.forEach(k => v[k] = 0);
    if (round6) Object.assign(v, { campVisits:0, campGold:0, campHealing:0, campOpening:0, lastElite:0,
        eliteRecovery:0, lastHealChoice:0, lastSkillChoice:0, eliteBossHp:0 });
    if (phase1) Object.assign(v, { rerolls:0, skipped:0, compensation:0, learned:0, offers:0, weak:0,
        conflicts:0, eliteOffers:0, eliteStrong:0, rewardGold:0, rewardHeal:0 });
    let seen = new Set(), perms = 0;
    const first = [1, 2].map(rank => route.findIndex((t,l) => enemyCount(t,l+1,x,rank) > 1));
    let wins = 0;
    for (let l = 0; l < 14; l++) {
        let t = route[l], g = s.gold, rand = a => roll(x, l, a);
        const add = ([a, b]) => s.gold += a + Math.floor(rand(1)() * (b - a + 1));
        if (fight(t)) {
            for (const [i, floor] of first.entries()) {
                if (floor !== l) continue;
                const group = i ? 'N2_10' : 'N1';
                v[group] = { floor: l+1, draw: s.bonuses.draw, sha: s.bonuses.sha,
                    neither: +!(s.bonuses.draw || s.bonuses.sha), hp: s.hp, skills: s.skills.length };
            }
            wins++;
            add(BAL.gold[t]);
            const z = rand(2)();
            const damage = round6 && t === 'elite' ? (z < .1 ? 0 : z < .55 ? 1 : z < .9 ? 2 : 3)
                : (z < .3 ? 0 : z < .8 ? 1 : 2);
            s.hp = Math.max(1, s.hp - damage);
            const recovery = healAfterElite(s,t,l);
            if (round6) v.eliteRecovery += recovery;
            s.rewardPending = { type: t };
            prepareReward(s, null, rand(3));
            if (wins === 2) {
                v.secondDraw = +s.rewardPending.options.some(o => o.key === 'draw');
            }
            let opts = s.rewardPending.options;
            // 代理偏好，不给牌的实战收益打分。三种策略共用地图、战损及商店随机流。
            const wanted = o => o.pairs?.find(p => ['tao','wuzhong','shunshou'].includes(p.to));
            const weak = () => s.hp >= 3 && !opts.some(o => ['draw','sha','maxHp','gold'].includes(o.key) ||
                ['excellent','strong'].includes(o.tier) || wanted(o));
            if (phase1 && policy !== 'random' && weak() && refreshReward(s, null, rand(18))) {
                v.rerolls++;
                opts = s.rewardPending.options;
            }
            let choice = (s.hp <= 2 && opts.find(o => o.key === 'heal')) || pick(opts, rand(4));
            if (phase1) {
                v.offers++;
                if (opts.some(o=>o.key==='maxHp') && opts.some(o=>o.key==='heal' && o.amount===1)) v.conflicts++;
                if (t === 'elite') {
                    v.eliteOffers++;
                    if (opts.some(o=>o.tier==='strong')) v.eliteStrong++;
                }
                v.weak += +weak();
                if (policy === 'skip' && weak()) {
                    choice = null;
                    v.skipped++;
                    v.compensation += BAL.rewards.skipGold[t];
                }
                if (choice?.key === 'transform') v.learned++;
                if (choice?.key === 'gold') v.rewardGold += choice.amount;
                if (choice?.key === 'heal') v.rewardHeal += choice.amount;
            }
            if (!claimReward(s, choice, null, choice && (wanted(choice) || choice.pairs?.[0])))
                throw Error('reward');
            if (round6 && t === 'elite' && l === 13) {
                v.lastElite++;
                v.lastHealChoice += +(choice?.key === 'heal');
                v.lastSkillChoice += +(choice?.key === 'skill');
                v.eliteBossHp = s.hp;
            }
            if (s.rewardHistory.refreshes > 2 || s.rewardPending) throw Error('refresh/settlement');
            s.deckEdit = null;
        }
        else if (t === 'rest') {
            const camp = restAtCamp(s,l);
            if (round6) {
                v.campVisits++;
                v.campGold += camp.gold || 0;
                v.campHealing += camp.heal || 0;
                v.campOpening += camp.opening || 0;
            }
        }
        else if (t === 'chest') {
            add(BAL.gold.chest);
            let r = rand(5);
            if (r() >= BAL.chest.deckProb) {
                let ids = skillCandidates(s.skills, s.heroSkills, 'common');
                if (ids.length)
                    s.skills.push(pick(ids, r));
                else
                    add(BAL.gold.battle);
            }
        }
        else if (t === 'event') {
            const ev = drawEvent(s, rand(6));
            if (seen.has(ev.id))
                v.repeat = 1;
            seen.add(ev.id);
            let before = s.hp, old = s.skills.length;
            let opts = eventOptions(s, ev).filter(o => o.ok && !['pass', 'leave'].includes(o.key));
            let key = opts.length ? pick(opts, rand(7)).key : null;
            applyEventOption(s, ev, key, rand(8));
            v.evnet += s.gold - g;
            v.evhp += s.hp - before;
            v.evskill += s.skills.length - old;
            v.evconv += +!!s.deckEdit;
            s.deckEdit = null;
        }
        if (s.gold >= g)
            v.income += s.gold - g;
        else
            v.events += g - s.gold;
        if (l === 8 || l === 12)
            v['pre' + (l + 1)] = s.gold;
        s.cur = { l, c: cells[l] };
        const special = lateShopDue(s);
        if (t === 'shop' || l === 8 || special) {
            v.stores++;
            const start = s.gold, rr = rand(9), decision = rand(10);
            let service = 0, prior = phase1 ? 'random' : policy === 'late' ? 'stat' : policy;
            if (special)
                resolveLateShop(s, true, null, rr);
            else
                enterShop(s, null, rr);
            for (let j = 0; j < 25; j++) {
                const stat = k => stats.includes(k);
                let opts = s.shopInv.items.filter(o => !o.sold && o.price <= s.gold && (o.key !== 'heal' || s.hp < s.hpMax) && !(o.key === 'sha' && s.skills.includes('paoxiao')));
                const q = serviceQuote(s);
                if (service < (policy === 'conv' ? 2 : 1) && s.gold >= q.price)
                    opts.push(q);
                if (policy === 'late' && l < 12)
                    opts = opts.filter(o => o.key === 'heal' && s.hp <= 2);
                const pref = o => prior === 'stat' ? stat(o.key) : prior === 'skill' ? o.key === 'skill' : prior === 'heal' ? o.key === 'heal' : prior === 'sale' ? o.discount : prior === 'conv' ? o.key === 'transform' : false;
                const good = opts.filter(pref);
                if (!good.length && s.gold >= refreshPrice(s.shopInv) + 200 && !s.shopInv.refreshes && !(policy === 'late' && l < 12) && (prior === 'stat' || prior === 'skill' || prior === 'sale' || !opts.length)) {
                    const cost = refreshPrice(s.shopInv);
                    if (refreshShop(s, null, rr)) {
                        v.fee += cost;
                        v.refresh++;
                        continue;
                    }
                }
                if (!opts.length)
                    break;
                let o = prior === 'random' ? pick(opts, decision) : (good.length ? good : opts).sort((a, b) => b.price - a.price)[0];
                if (o.key === 'transform') {
                    if (!buyService(s, o))
                        throw Error('service');
                    service++;
                    s.deckEdit = null;
                }
                else if (!tradeState(s, o))
                    throw Error('trade ' + o.key);
                v.buy++;
                v[o.key]++;
                if (o.discount)
                    v.sale++;
                if (o.tier === 'strong')
                    v.strong++;
                if (special) {
                    v.extraBuy++;
                    if (o.key === 'heal')
                        v.extraHeal++;
                    else if (o.key !== 'transform')
                        v.extraPerm++;
                    if (o.tier === 'strong')
                        v.extraStrong++;
                }
            }
            if (s.gold === start)
                v.empty++;
            v.spend += start - s.gold;
            if (special)
                v.extraSpend += start - s.gold;
            s.shopInv = null;
        }
        if (l === 8 || l === 12)
            v['post' + (l + 1)] = s.gold;
    }
    v.left = s.gold;
    v.rich = +(s.gold >= 350);
    v.hp = s.hp;
    v.skills = s.skills.length;
    v.finalDraw = s.bonuses.draw;
    v.secondDraw ??= 0;
    for (let k of stats) {
        v[k + 'Cap'] = +(k === 'maxHp' ? s.hpMax === BAL.playerHp + BAL.rewards.caps.maxHp : s.bonuses[k] === BAL.rewards.caps[k]);
        perms += v[k + 'Cap'];
    }
    v.all = +(perms === 4);
    v.peak = perms;
    if (v.income - v.events - v.spend !== v.left)
        throw Error('cash');
    return v;
}
const policies = round6 ? ['skip'] : phase1 ? ['random','refresh','skip'] : ['stat', 'skill', 'conv', 'heal', 'sale', 'late', 'random'];
function report(policy) {
    const rows = paths.map(p => run(p, policy));
    const avg = {};
    if (phase1) {
        const total = k => rows.reduce((a,v)=>a+v[k],0);
        if (round6) console.log('round6 totals',Object.fromEntries(['lastElite','lastHealChoice','lastSkillChoice','eliteBossHp',
            'eliteRecovery','campVisits','campOpening','campGold','campHealing','eliteOffers'].map(k=>[k,total(k)])));
        console.log(policy, 'panels', total('offers'), 'conflicts', total('conflicts'),
            'elite strong', total('eliteStrong'), '/', total('eliteOffers'));
    }
    for (const k of Object.keys(rows[0])) {
        if (typeof rows[0][k] === 'number') avg[k] = round(rows.reduce((a, v) => a + v[k], 0) / N);
    }
    if (policy === 'random') for (const group of ['N1','N2_10']) {
        const samples = rows.map(v => v[group]).filter(Boolean);
        const sums = {};
        for (const k of Object.keys(samples[0])) sums[k] = round(samples.reduce((a,v) => a+v[k],0) / samples.length);
        console.log('first multi before boss', group, samples.length, JSON.stringify(sums));
    }
    for (let k of ['pre9', 'post9', 'pre13', 'post13', 'left']) {
        let col = rows.map(v => v[k]).sort((a, b) => a - b);
        avg[k + 'Q'] = [col[1000], col[5000], col[9000]];
    }
    console.log(policy, JSON.stringify(avg));
}
for (const policy of policies)
    report(policy);
