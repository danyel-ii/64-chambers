import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("http://127.0.0.1:4181/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const maps = page.locator(".mapOpen");
  const names = () => maps.locator("b").allTextContents();
  const menu = async (name) => {
    await click("Manage map · " + name);
    await page.locator("dialog[open]").waitFor();
  };
  const switchMap = async (name) => {
    await click("Switch map · " + name);
    await click("My maps");
    await maps.first().waitFor();
  };
  const open = (name) => maps.filter({ hasText: name }).first().click();
  const search = page.getByRole("searchbox");
  const shot = async (n) => {
    await page.waitForTimeout(120);
    await page.screenshot({ path: "../screenshots/" + n + ".png" });
  };
  for (const [name, goal] of [
    ["Life goals", "Make time for the people I care about."],
    ["Chess", "Play my first classical tournament."],
    ["School", "Complete my final year with confidence."],
  ]) {
    await page.getByRole("button", { name: "New map", exact: true }).click();
    await page.getByLabel("Map name (optional)").fill(name);
    await page.locator("textarea").fill(goal);
    await switchMap(name);
    await page.locator(".mapOpen b").getByText(name, { exact: true }).waitFor();
  }
  assert.deepEqual(await names(), ["School", "Chess", "Life goals"]);
  await menu("Chess");
  await click("Pin to top");
  await page.locator(".pin").waitFor();
  assert.equal((await names())[0], "Chess");
  await page.getByLabel("Sort maps").selectOption("alphabetical");
  await page.waitForTimeout(150);
  assert.deepEqual(await names(), ["Chess", "Life goals", "School"]);
  await shot("inventory");
  await menu("School");
  await shot("manage-map");
  await page.keyboard.press("Escape");
  await search.fill("CLASSICAL");
  assert.deepEqual(await names(), ["Chess"]);
  await click("Clear search");
  await open("Chess");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Diary", exact: true })
    .click();
  await page.locator("textarea").first().fill("Analyse game");
  await switchMap("Chess");
  await open("School");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Diary", exact: true })
    .click();
  assert.equal(await page.locator("textarea").first().inputValue(), "");
  await switchMap("School");
  await menu("School");
  await page.getByLabel("Rename").fill("Schule · Grüße");
  await page.locator("dialog").getByText("Save", { exact: true }).click();
  await menu("Schule · Grüße");
  await page.locator("dialog").getByText("Archive", { exact: true }).click();
  await page.getByRole("button", { name: "Archive 1" }).waitFor();
  await page.reload();
  await maps.first().waitFor();
  assert.deepEqual(await names(), ["Chess", "Life goals"]);
  assert.equal(await page.getByLabel("Sort maps").inputValue(), "alphabetical");
  await click("Archive 1");
  await search.fill("GRÜSSE");
  assert.deepEqual(await names(), ["Schule · Grüße"]);
  await menu("Schule · Grüße");
  await click("Restore");
  await click("Active 3");
  await click("Clear search");
  await menu("Chess");
  await click("Duplicate");
  await page
    .getByRole("button", { name: "Switch map · Chess · Copy" })
    .waitFor();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Diary", exact: true })
    .click();
  assert.equal(
    await page.locator("textarea").first().inputValue(),
    "Analyse game",
  );
  await page.locator("textarea").first().fill("Separate");
  await switchMap("Chess · Copy");
  await open("Chess");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Diary", exact: true })
    .click();
  assert.equal(
    await page.locator("textarea").first().inputValue(),
    "Analyse game",
  );
  await switchMap("Chess");
  await menu("Chess · Copy");
  page.once("dialog", (d) => d.dismiss());
  await click("Delete");
  assert.equal(await maps.count(), 4);
  page.once("dialog", (d) => d.accept());
  await click("Delete");
  await page.getByRole("button", { name: "Active 3" }).waitFor();
  await menu("Chess");
  await click("Export");
  const download = page.waitForEvent("download");
  await click("JSON");
  const file = await download;
  const { readFileSync } = await import("node:fs");
  const doc = JSON.parse(readFileSync(await file.path()));
  assert.equal(doc.title, "Chess");
  assert(!("pinned" in doc));
  await switchMap("Chess");
  await click("DE");
  await page.setViewportSize({ width: 360, height: 800 });
  await shot("inventory-de");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await shot("inventory-dark");
  assert.deepEqual(errors, []);
  console.log(
    "PASS inventory, name and goal search, pin, sorting, archive, restore, isolated diary, copy, delete, export, DE, dark",
  );
} finally {
  await browser.close();
}
