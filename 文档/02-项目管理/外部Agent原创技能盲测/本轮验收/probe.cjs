'use strict';
const L = require('./runner_lib.cjs');

const driverCode = `
  const P = game.players;
  const info = P.map(p => ({
    name: p.name, hp: p.hp, maxHp: p.maxHp, hand: p.countCards("h"),
    skills: p.getSkills(false, false, false).slice(),
    all: p.getSkills("invisible").slice(),
    side: p.side, statLen: p.stat.length,
  }));
  __out.actual = {
    n: P.length, info,
    cardPile: ui.cardPile.childNodes.length,
    discard: ui.discardPile.childNodes.length,
    discardIs: ui.discardPile.id,
    ordering: !!ui.ordering,
    hasHookmap: Object.keys(lib.hookmap).length,
    mode: get.mode(),
    round: game.roundNumber,
    phase: _status.currentPhase && _status.currentPhase.name,
    me: game.me && game.me.name,
    hero: game.ptsHero && game.ptsHero.name,
    ptsStatePending: !!(window._status ? null : null),
  };
`;

(async () => {
	const browser = await L.launch();
	try {
		const fixture = L.buildFixture({
			i: 0,
			j: 0,
			setup: {},
			source: L.readDraft(L.DRAFT_DIR, 0),
			text: L.QUESTIONS[0].text,
			driverCode,
		});
		const t0 = Date.now();
		const { result, pageErrors } = await L.execute(browser, fixture, { timeout: 60000 });
		console.log('elapsed ms', Date.now() - t0);
		console.log('pageErrors', pageErrors.slice(0, 5));
		console.log(JSON.stringify(result, null, 2).slice(0, 6000));
	} finally {
		await browser.close();
	}
})().catch(e => {
	console.error(e);
	process.exitCode = 1;
});
