import { skillCandidates, grantSkill, conflictsWith } from "../游戏/resources/app/src/pts/reward.js";
import { BAL } from "../游戏/resources/app/src/pts/balance.js";

let pass = 0, total = 0;
function t(name, cond) {
	total++;
	if (cond) { pass++; } else { console.error("FAIL: " + name); }
}

const sc = skillCandidates(["wushuang"], ["mashu"], "common");
t("skillCandidates 过滤已持有与英雄自带", !sc.includes("wushuang") && !sc.includes("mashu") && sc.includes("keji") && sc.includes("yingzi"));
const se = skillCandidates(["ganglie"], [], "elite");
t("skillCandidates 精英池", se.includes("yiji") && se.includes("zhiheng") && !se.includes("ganglie"));

BAL.conflict.push(["aaa", "bbb"]);
t("conflictsWith 命中", conflictsWith("aaa", "bbb") === true);
t("conflictsWith 未命中", conflictsWith("aaa", "ccc") === false);
t("conflictsWith 与自身不算", conflictsWith("aaa", "aaa") === false);
const g1 = { deck: [], skills: [], heroSkills: ["aaa"] };
t("grantSkill 冲突拒绝", grantSkill(g1, "bbb").ok === false);
BAL.conflict.pop();

const g2 = { deck: [], skills: [], heroSkills: ["mashu"] };
t("grantSkill 习得", grantSkill(g2, "yingzi").ok === true && g2.skills.length === 1);
t("grantSkill 英雄自带拒绝", grantSkill(g2, "mashu").ok === false);

console.log("reward tests: " + pass + "/" + total + " pass");
if (pass !== total) { process.exit(1); }
