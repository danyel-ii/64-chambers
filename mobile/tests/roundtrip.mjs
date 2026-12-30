import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const lang of ["en", "de"]) {
    const page = await browser.newPage({
      viewport: { width: 360, height: 800 },
    });
    page.setDefaultTimeout(4000);
    await page.goto("http://127.0.0.1:4181/");
    const file = "/tmp/python-" + lang + ".atlas";
    async function load() {
      const wait = page.waitForEvent("filechooser");
      await page
        .getByRole("button", { name: "Import map", exact: true })
        .click();
      await (await wait).setFiles(file);
    }
    await load();
    await page.locator("[data-slot=NW] img").waitFor();
    await page.locator("[data-slot=NW]").dblclick({ delay: 20 });
    await page.waitForTimeout(600);
    assert.equal(
      await page.locator("h1").innerText(),
      lang === "en" ? "Body of work" : "Werkreihe",
    );
    await page.keyboard.press("Escape");
    await page.waitForTimeout(550);
    await page
      .getByRole("navigation")
      .getByRole("button", { name: "Export", exact: true })
      .click();
    const download = page.waitForEvent("download");
    await page.getByText("Export including images · .atlas").click();
    const after = unzipSync(readFileSync(await (await download).path()));
    const before = unzipSync(readFileSync(file));
    assert.deepEqual(
      JSON.parse(new TextDecoder().decode(before["atlas.json"])),
      JSON.parse(new TextDecoder().decode(after["atlas.json"])),
    );
    for (const name in before)
      if (name !== "atlas.json") assert.deepEqual(before[name], after[name]);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await load();
    await page.getByText("Cancel").click();
    await load();
    await page.getByText("Copy", { exact: true }).click();
    await page.locator("[data-slot=NW] img").waitFor();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    assert.equal(await page.locator("button.mapOpen:visible").count(), 2);
    await page.close();
    console.log("PASS Python → mobile → ZIP, rapid tap, cancel and copy", lang);
  }
} finally {
  await browser.close();
}
