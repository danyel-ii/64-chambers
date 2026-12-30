import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { unzipSync } from "fflate";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(4500);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const thumb = page.locator(".mapCoverThumb");
  const cover = page.locator('.board [data-slot="C"] img');
  const current = () => thumb.getAttribute("src");

  await page.goto("http://127.0.0.1:4181/");
  await page.context().setOffline(true);
  await click("New map");
  await page.getByLabel("Map name (optional)").fill("Chess");
  await click("Open map");
  const automatic = await cover.getAttribute("src");
  assert(automatic.startsWith("data:image/jpeg;base64,"));
  await click("Switch map · Chess");
  await click("My maps");
  assert.equal(await current(), automatic);
  await click("Manage map · Chess");
  await click("Map cover");
  const choices = page.locator(".coverLibrary button");
  await choices.first().waitFor();
  assert.equal(await choices.count(), 7);
  const images = await choices
    .locator("img")
    .evaluateAll((items) => items.map((item) => item.src));
  assert.equal(new Set(images).size, 7);
  const option =
    (await choices.first().getAttribute("aria-pressed")) === "true"
      ? choices.nth(1)
      : choices.first();
  await option.click();
  const selected = await option.getAttribute("aria-label");
  await page.screenshot({ path: "../screenshots/cover-gallery.png" });
  await click("Save");
  await cover.waitFor();
  assert.notEqual(await cover.getAttribute("src"), automatic);
  await click("Switch map · Chess");
  await click("My maps");
  await page.waitForFunction(
    (src) =>
      document.querySelector(".mapCoverThumb")?.getAttribute("src") !== src,
    automatic,
  );
  const saved = await current();

  await page.context().setOffline(false);
  await page.reload();
  await page.waitForFunction(
    (src) =>
      document.querySelector(".mapCoverThumb")?.getAttribute("src") === src,
    saved,
  );
  await click("Manage map · Chess");
  await click("Export");
  const download = page.waitForEvent("download");
  await click("Export including images · .atlas");
  const archive = unzipSync(readFileSync(await (await download).path()));
  const map = JSON.parse(new TextDecoder().decode(archive["atlas.json"]));
  assert(map.media.cellImages.focal.assetId);
  assert.equal(Object.keys(archive).length, 2);

  await click("Switch map · Chess");
  await click("My maps");
  await click("Manage map · Chess");
  await click("Map cover");
  assert.equal(
    await page
      .getByRole("button", { name: selected, exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  const picker = page.waitForEvent("filechooser");
  await click("Choose photo");
  await (await picker).setFiles("../screenshots/home.png");
  await page.locator(".preview img").waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await click("Save");
  await cover.waitFor();
  await click("Switch map · Chess");
  await click("My maps");
  await page.waitForFunction(
    ({ saved, automatic }) => {
      const src = document.querySelector(".mapCoverThumb")?.getAttribute("src");
      return src && src !== saved && src !== automatic;
    },
    { saved, automatic },
  );
  await click("Manage map · Chess");
  await click("Map cover");
  page.once("dialog", (dialog) => dialog.accept());
  await click("Use automatic cover");
  await cover.waitFor();
  assert.equal(await cover.getAttribute("src"), automatic);
  console.log(
    "PASS seven offline covers, automatic fallback, persisted choice, bundle export, custom photo and reset",
  );
} finally {
  await browser.close();
}
