import { encodeCard, decodeCard, deckFromTuples, count, kindsOf } from "../游戏/resources/app/src/pts/deck.js";

let pass = 0, total = 0;
function t(name, cond) {
	total++;
	if (cond) { pass++; } else { console.error("FAIL: " + name); }
}

t("encodeCard 基本", encodeCard("sha", "spade", 7) === "sha|spade|7");
t("encodeCard 带 nature", encodeCard("sha", "spade", 7, "fire") === "sha|spade|7|fire");
t("decodeCard 3段", JSON.stringify(decodeCard("tao|heart|3")) === JSON.stringify(["tao", "heart", "3", null]));
t("decodeCard 4段", JSON.stringify(decodeCard("sha|spade|7|fire")) === JSON.stringify(["sha", "spade", "7", "fire"]));
const dt = deckFromTuples([["spade", 7, "sha", "fire"], ["heart", 1, "tao"], ["club", 12, "sha"]]);
t("deckFromTuples 元组→牌串", dt[0] === "sha|spade|7|fire" && dt[1] === "tao|heart|1" && dt.length === 3);
t("count", count(["sha|spade|7", "sha|club|9", "tao|heart|1"], "sha") === 2);
t("kindsOf", JSON.stringify(kindsOf(["sha|spade|7", "sha|club|9|thunder", "tao|heart|1"])).includes("sha") && kindsOf(["tao|heart|1"]).length === 1);

console.log("deck tests: " + pass + "/" + total + " pass");
if (pass !== total) { process.exit(1); }
