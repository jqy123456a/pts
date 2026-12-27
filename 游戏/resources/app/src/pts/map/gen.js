/* 爬塔杀地图生成 —— 游走路径法(《规范文档》§5.2);
 * 产出: {layers, edges};layers[l] = [{c,col,type}],edges = ["l,c1,c2"] 字符串数组。 */

function mulberry32(a) {
	return function () {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}


export function genMap(rawSeed, bal) {

	let seed = rawSeed >>> 0;
	for (let attempt = 0; attempt < 16; attempt++) {
		const result = _generate(seed, bal);
		if (result) {
			result.seed = seed;
			return result;
		}
		seed = (seed + 0x9e3779b9) >>> 0;
	}
	throw new Error("pts map gen: failed after retries, seed=" + seed);
}

function _generate(seed, bal) {
	const rnd = mulberry32(seed);
	const L = bal.map.layers;
	const minN = bal.map.minNodes;
	const maxN = bal.map.maxNodes;
	const slope = bal.map.maxSlope;

	// 1) 每层节点:居中列位(设计文档:蛇形居中、端点少;base 由 n 确定,任两层斜接必通)
	const layers = [];
	for (let l = 0; l < L; l++) {
		const n = minN + Math.floor(rnd() * (maxN - minN + 1));
		layers.push(Array.from({length: n}, (_, c) => ({ c, col: c, type: null })));
	}

	// 2) 节点类型:固定层 + 其余按层加权(越深越凶;精英≥eliteMinLayer,同层至多1)
	//    权重在 nodeProb(首层) 与 nodeProbLate(末层) 之间线性插值,再归一化。
	const weightsAt = (idx) => {
		const late = bal.nodeProbLate || bal.nodeProb;
		const t = (idx - 1) / Math.max(1, L - 1);
		const w = {};
		let sum = 0;
		for (const k in bal.nodeProb) {
			let v = bal.nodeProb[k] * (1 - t) + (late[k] === undefined ? bal.nodeProb[k] : late[k]) * t;
			if (k === "elite" && idx < bal.eliteMinLayer) {
				v = 0;
			}
			w[k] = v;
			sum += v;
		}
		for (const k in w) {
			w[k] = sum > 0 ? w[k] / sum : 0;
		}
		return w;
	};
	for (let l = 0; l < L; l++) {
		const idx = l + 1;
		for (const node of layers[l]) {
			node.type = bal.fixed[idx] || null;
		}
	}
	let eliteUsed = null;
	for (let l = 0; l < L; l++) {
		const idx = l + 1;
		if (bal.fixed[idx]) {
			continue;
		}
		eliteUsed = false;
		const w = weightsAt(idx);
		for (const node of layers[l]) {
			if (node.type) {
				continue;
			}
			const r = rnd();
			let acc = 0;
			let chosen = null;
			for (const k in w) {
				acc += w[k];
				if (r < acc) {
					chosen = k;
					break;
				}
			}
			if (!chosen) {
				chosen = "battle";
			}
			if (chosen === "elite" && (idx < bal.eliteMinLayer || eliteUsed)) {
				chosen = "battle";
			}
			if (chosen === "elite") {
				eliteUsed = true;
			}
			node.type = chosen;
		}
	}

	// 三节点层左右随机靠齐。放在类型抽取后，布局随机数不会影响初始节点配比。
	for (const row of layers) {
		const base = Math.floor((4 - row.length) / 2 + rnd());
		for (const node of row) node.col = base + node.c;
	}

	// 3) 边:先给下层每节点分配 1 入边(合并,按出度最小均衡选源),
	//    再保底每节点 1 出边,再按 branchProb 分叉;全程出度 ≤2
	const walked = new Set();
	const edgeKey = (l, c1, c2) => l + "," + c1 + "," + c2;
	const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
	for (let l = 0; l < L - 1; l++) {
		const nextLayer = layers[l + 1];
		const outdeg = {};
		// 边缘可选的来源较少，先连它们。相同出度的来源随机选择，避免总向左连。
		const targets = nextLayer.map(node => ({
			node, sources: layers[l].filter(a => Math.abs(a.col - node.col) <= slope), tie: rnd(),
		}));
		targets.sort((a, b) => a.sources.length - b.sources.length || a.tie - b.tie);
		for (const { node: n2, sources } of targets) {
			const degree = a => outdeg[a.c] || 0;
			const min = Math.min(...sources.map(degree));
			if (min >= 2) return null;
			const best = pick(sources.filter(a => degree(a) === min));
			walked.add(edgeKey(l, best.c, n2.c));
			outdeg[best.c] = (outdeg[best.c] || 0) + 1;
		}
		// 出边保底 + 分叉
		for (const node of layers[l]) {
			const cand = nextLayer.filter((n2) => Math.abs(n2.col - node.col) <= slope);
			if (!cand.length) {
				return null;
			}
			if ((outdeg[node.c] || 0) === 0) {
				const n2 = pick(cand);
				walked.add(edgeKey(l, node.c, n2.c));
				outdeg[node.c] = 1;
			}
			if ((outdeg[node.c] || 0) < 2 && cand.length >= 2 && rnd() < bal.map.branchProb) {
				const first = cand.find(b => walked.has(edgeKey(l, node.c, b.c)));
				const different = cand.filter(b => b.type !== first.type);
				const second = pick(different.length ? different : cand.filter(b => b !== first));
				walked.add(edgeKey(l, node.c, second.c));
			}
		}
	}

	// 每条路线在首领前都能选择篝火。优先共用已有篝火，保留其他出口。
	const from = L - 3;
	if (from >= 0 && !bal.fixed[L - 1]) {
		const row = layers[from + 1];
		const exits = layers[from].map(a => {
			const key = b => edgeKey(from, a.c, b.c);
			const out = row.filter(b => walked.has(key(b)));
			const options = out.length === 2 ? out : row.filter(b => Math.abs(b.col - a.col) <= slope);
			return { key, out, options };
		});
		// 先照顾没有空余出口或选择较少的节点。
		exits.sort((a, b) => a.options.length - b.options.length);
		for (const { key, out, options } of exits) {
			if (out.some(b => b.type === "rest")) continue;
			const camp = options.find(b => b.type === "rest") ||
				options.find(b => b.type === "battle" && !out.includes(b)) ||
				options.find(b => b.type === "battle") || out[0];
			camp.type = "rest";
			walked.add(key(camp));
		}
	}
	// 固定层及首领前的篝火保持不动。只交换节点类型，不增加或删除战斗。
	const pairs = [];
	const neighbors = new Map();
	for (let l = 1; l < L - 2; l++) {
		if (bal.fixed[l + 1]) continue;
		for (const b of layers[l]) neighbors.set(b, []);
		for (const a of layers[l - 1]) {
			const out = layers[l].filter(b => walked.has(edgeKey(l - 1, a.c, b.c)));
			if (out.length !== 2) continue;
			const [x, y] = out;
			neighbors.get(x).push(y);
			neighbors.get(y).push(x);
			pairs.push({ l, out });
		}
	}
	const battle = node => node.type === "battle";
	for (const { l, out } of pairs) {
		if (!out.every(battle)) continue;
		// 先在同层，再在邻近三层内找替换项。精英不跨层，共用出口不能造成新的双普通战。
		for (let distance = 0; distance <= 3; distance++) {
			const rows = distance ? [layers[l - distance], layers[l + distance]] : [layers[l]];
			const options = rows.filter(Boolean).flat().filter(b =>
				neighbors.has(b) && !battle(b) && (!distance || b.type !== "elite") &&
				!neighbors.get(b).some(battle)
			);
			if (!options.length) continue;
			const other = pick(options);
			const target = pick(out);
			target.type = other.type;
			other.type = "battle";
			break;
		}
	}
	// 合流处取到达该点的最长连战。只增补合法出口，不删除原有边或替换精英。
	// 第十四层已有篝火保障，第十五层固定首领。
	const streak = new Map();
	const combat = node => battle(node) || node.type === "elite";
	for (let l = 0; l < L - 3; l++) {
		const next = layers[l + 1];
		const outgoing = a => next.filter(b => walked.has(edgeKey(l, a.c, b.c)));
		const incoming = b => layers[l].filter(a => walked.has(edgeKey(l, a.c, b.c))).length;
		const count = a => combat(a) ? (streak.get(a) || 0) + 1 : 0;
		function connectSupply(a) {
			const exits = outgoing(a);
			if (count(a) < 3 || exits.length !== 1 || !combat(exits[0])) return;
			const alt = next.filter(b => !combat(b) && Math.abs(b.col - a.col) <= slope)
				.sort((x, y) => incoming(x) - incoming(y))[0];
			if (alt) walked.add(edgeKey(l, a.c, alt.c));
		}
		if (!bal.fixed[l + 2]) {
			for (const a of layers[l]) {
				connectSupply(a);
				const exits = outgoing(a);
				if (count(a) >= 4 && exits.every(combat)) {
					const camp = exits.find(battle);
					if (camp) camp.type = "rest";
				}
			}
			// 后处理的分支可能刚刚产生可共用的篝火，补查同层较早的节点。
			for (const a of layers[l]) connectSupply(a);
		}
		for (const a of layers[l]) {
			for (const b of outgoing(a)) streak.set(b, Math.max(streak.get(b) || 0, count(a)));
		}
	}
	// 只补边，不移动节点。先从终点反推每个节点起最长的普通/精英连战。
	const exitsOf = (l, a) => layers[l + 1].filter(b => walked.has(edgeKey(l, a.c, b.c)));
	const tail = new Map();
	for (let l = L - 2; l >= 0; l--) {
		for (const a of layers[l]) {
			const longest = Math.max(0, ...exitsOf(l, a).map(b => tail.get(b) || 0));
			tail.set(a, combat(a) ? longest + 1 : 0);
		}
	}
	// 顺向更新最长前缀，计入刚补的边。连接两段战斗时总长不得超过四场。
	streak.clear();
	for (let l = 0; l <= L - 3; l++) {
		for (const a of layers[l]) {
			const out = exitsOf(l, a);
			const count = combat(a) ? (streak.get(a) || 0) + 1 : 0;
			// 补边可能让下游节点首次达到三连战，沿用原来的补给出口保护。
			if (out.length === 1 && (out[0].type === "elite" || (count >= 3 && combat(out[0])) ||
				(l === L - 3 && out[0].type === "rest"))) {
				const legal = layers[l + 1].filter(b => b.type !== out[0].type &&
					Math.abs(a.col - b.col) <= slope && (!combat(b) || count + tail.get(b) <= 4));
				const alt = out[0].type === "rest" ? legal.find(b => b.type !== "elite") || legal[0]
					: legal.find(b => !combat(b)) || legal.find(b => b.type === "battle");
				if (alt) {
					walked.add(edgeKey(l, a.c, alt.c));
					out.push(alt);
				}
			}
			for (const b of out) streak.set(b, Math.max(streak.get(b) || 0, count));
		}
	}
	return { layers, edges: Array.from(walked) };
}
