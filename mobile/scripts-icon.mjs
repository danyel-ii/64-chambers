import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
await page.setContent(
  "<style>body{margin:0}svg{display:block;width:100%}</style>" +
    readFileSync("assets/mark.svg", "utf8"),
);
await page.screenshot({ path: "assets/adaptive.png", omitBackground: true });
await page.addStyleTag({
  content: "body{background:#f8f6ef}svg{transform:scale(1.19)}",
});
await page.screenshot({ path: "assets/icon.png" });
await browser.close();
