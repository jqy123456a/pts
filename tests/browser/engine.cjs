// 独立浏览器配置和临时本地服务，不接触玩家的真实存档。
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const express = require("../../游戏/resources/app/node_modules/express");
const root = path.resolve(__dirname, "../../游戏/resources/app");

module.exports = async function withEngine(inject, test) {
	const app = express();
	app.use("/Home", (_, res) => res.sendStatus(404));
	app.get("/checkFile", (req, res) => res.json({ success: true, data: req.query.fileName === "noname.js" ? "file" : null }));
	app.get("/getFileList", (_, res) => res.json({ success: true, data: { files: [], folders: [] } }));
	app.get("/mode/pts.js", (_, res) => {
		const mode = fs.readFileSync(path.join(root, "mode/pts.js"), "utf8");
		res.type("js").send(mode + "\n" + inject);
	});
	app.use(express.static(root, { dotfiles: "allow" }));
	const browser = await chromium.launch({ channel: "chrome" });
	const server = app.listen(0, "127.0.0.1");
	try {
		const page = await browser.newPage();
		await page.addInitScript(() => {
			localStorage.gplv3_noname_alerted = "true";
			localStorage["noname_0.9_directstart"] = "true";
		});
		await test(page, "http://127.0.0.1:" + server.address().port);
	} finally {
		server.close();
		await browser.close();
	}
};
