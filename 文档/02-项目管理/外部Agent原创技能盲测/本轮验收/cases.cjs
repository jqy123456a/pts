'use strict';
// Aggregate per-question case modules (cases_qNN.cjs) into one list.
const fs = require('node:fs');
const path = require('node:path');
const CASES = [];
for (let i = 0; i < 10; i++) {
	const f = path.join(__dirname, `cases_q${String(i + 1).padStart(2, '0')}.cjs`);
	if (fs.existsSync(f)) CASES.push(...require(f).CASES);
}
module.exports = { CASES };
