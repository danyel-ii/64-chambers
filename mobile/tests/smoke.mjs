import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { expo } = JSON.parse(readFileSync("app.json", "utf8"));
assert.equal(expo.name, "64 Chambers");
assert.equal(expo.android.package, "local.clarity.atlas");
assert.deepEqual(expo.platforms, ["android"]);
const title = "Enter the Harada (64 Chambers)";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const width of [360, 430]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:4181/");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.locator(".cover").waitFor();
    const heading = page.getByRole("heading", { name: title, exact: true });
    assert.equal(await page.title(), title);
    for (const lang of ["EN", "DE"]) {
      await click(lang);
      await heading.waitFor();
      assert.equal(await heading.textContent(), title);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (width === 360)
        await page.screenshot({
          path:
            lang === "EN"
              ? "../screenshots/home.png"
              : "../screenshots/home-de.png",
        });
    }
    await click("EN");
    await click("New map");
    await page.locator("textarea").fill("Exhibition");
    if (width === 360)
      await page.screenshot({ path: "../screenshots/setup.png" });
    await click("Open map");
    await page.keyboard.press("Escape");
    await page.getByText("Exhibition", { exact: true }).waitFor();
    await heading.waitFor();
    await page.reload();
    await page.getByText("Exhibition", { exact: true }).waitFor();
    await heading.waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log("PASS title, EN/DE, empty and saved library", width);
  }
} finally {
  await browser.close();
}
