// 固定 10,000 张地图，七种购物策略共用路线和分层随机流。运行 node tests/simulate_round2.mjs。
// 模拟玩家通过所有战斗，不估计胜率。每战扣 0/1/2 血的概率为 30/50/20%，至少保留 1 血。
// 只计转化费用、技能和属性，不模拟出牌、转化组合及其对胜率的影响。每店至多刷新一次。
import { BAL } from '../游戏/resources/app/src/pts/balance.js';
import { genMap } from '../游戏/resources/app/src/pts/map/gen.js';
let seed = BAL.seed;
function rng() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2 ** 32; }
import { prepareReward, claimReward, initRewards, skillCandidates } from '../游戏/resources/app/src/pts/reward.js';
import { lateShopDue, resolveLateShop, enterShop, refreshShop, refreshPrice, serviceQuote, tradeState, buyService } from '../游戏/resources/app/src/pts/shop.js';
import { drawEvent, applyEventOption, eventOptions } from '../游戏/resources/app/src/pts/events.js';
const N = 10000, fight = t => ['battle', 'elite'].includes(t);
function stream(x) { return () => { x = (x + 0x6D2B79F5) | 0; let z = x; z = Math.imul(z ^ z >>> 15, z | 1); z ^= z + Math.imul(z ^ z >>> 7, z | 61); return ((z ^ z >>> 14) >>> 0) / 2 ** 32; }; }
const roll = (x, l, a) => stream(x ^ Math.imul(l + 1, 0x9e3779b9) ^ Math.imul(a + 3, 0x85ebca6b));
const pick = (xs, r) => xs[Math.floor(r() * xs.length)], round = x => +x.toFixed(3);
const paths = [];
const metrics = { long5: 0, forced5: 0, adjacentElite: 0, shop13: 0, noCamp: 0 };
for (let i = 0; i < N; i++) {
    const map = genMap(Math.floor(rng() * 2 ** 32), BAL), dice = map.layers.map(() => rng());
    let choices = map.layers[0], route = [], cells = [], long = false, forced = false, streak = 0, adjacent = false;
    for (let l = 0; l < 15; l++) {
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
    metrics.long5 += +long;
    metrics.forced5 += +forced;
    metrics.adjacentElite += +adjacent;
    metrics.shop13 += +(route[12] === 'shop');
    paths.push({ route, x: map.seed, layers: map.layers, cells });
}
console.log('routes', N, JSON.stringify(metrics));
const stats = ['draw', 'sha', 'maxHp', 'opening'], keys = ['skill', ...stats, 'heal', 'transform'];
function run({ route, x, layers, cells }, policy) {
    const s = { layers, gold: BAL.gold.start, hp: BAL.playerHp, hpMax: BAL.playerHp, skills: [], heroSkills: ['wusheng'], deck: ['sha'] };
    initRewards(s);
    const v = { income: s.gold, events: 0, evnet: 0, evhp: 0, evskill: 0, evconv: 0, spend: 0, fee: 0, buy: 0, stores: 0, refresh: 0, sale: 0, strong: 0, repeat: 0, empty: 0, extraSpend: 0, extraBuy: 0, extraStrong: 0, extraHeal: 0, extraPerm: 0 };
    keys.forEach(k => v[k] = 0);
    let seen = new Set(), perms = 0;
    for (let l = 0; l < 14; l++) {
        let t = route[l], g = s.gold, rand = a => roll(x, l, a);
        const add = ([a, b]) => s.gold += a + Math.floor(rand(1)() * (b - a + 1));
        if (fight(t)) {
            add(BAL.gold[t]);
            const z = rand(2)();
            s.hp = Math.max(1, s.hp - (z < .3 ? 0 : z < .8 ? 1 : 2));
            s.rewardPending = { type: t };
            prepareReward(s, null, rand(3));
            let opts = s.rewardPending.options, choice = (s.hp <= 2 && opts.find(o => o.key === 'heal')) || pick(opts, rand(4));
            if (!claimReward(s, choice))
                throw Error('reward');
            s.deckEdit = null;
        }
        else if (t === 'rest') {
            s.hp = Math.min(s.hpMax, s.hp + BAL.rest.heal);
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
            let service = 0, prior = policy === 'late' ? 'stat' : policy;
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
const policies = ['stat', 'skill', 'conv', 'heal', 'sale', 'late', 'random'];
function report(policy) {
    const rows = paths.map(p => run(p, policy));
    const avg = {};
    for (const k of Object.keys(rows[0]))
        avg[k] = round(rows.reduce((a, v) => a + v[k], 0) / N);
    for (let k of ['pre9', 'post9', 'pre13', 'post13', 'left']) {
        let col = rows.map(v => v[k]).sort((a, b) => a - b);
        avg[k + 'Q'] = [col[1000], col[5000], col[9000]];
    }
    console.log(policy, JSON.stringify(avg));
}
for (const policy of policies)
    report(policy);
