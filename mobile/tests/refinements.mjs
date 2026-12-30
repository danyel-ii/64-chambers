import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 840 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(4500);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const picker = page.locator(".mapPicker[open]");
  const title = (name) => click("Switch map · " + name);
  const home = async (name) => {
    await title(name);
    await click("My maps");
  };
  const nav = page.getByRole("navigation");
  const openDiary = () =>
    nav.getByRole("button", { name: "Diary", exact: true }).click();
  const date = page.getByLabel("Date", { exact: true });
  await page.goto("http://127.0.0.1:4181/");

  const touch = await page.context().newCDPSession(page);
  const plus = button("New map");
  await plus.waitFor();
  const box = await plus.boundingBox();
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await plus.locator(".iconHelpText.shown").waitFor();
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert(await plus.isVisible());
  assert.equal(await page.locator("#mapName").count(), 0);
  await plus.tap();
  await page.getByLabel("Map name (optional)").fill("Chess");
  await click("Open map");
  assert(await page.locator(".mapHeaderCover").isVisible());
  await page.locator('[data-slot="NW"]').click();
  await home("Chess");
  await page.locator(".coverRibbon").waitFor();
  await click("Manage map · Chess");
  await click("Pin to top");

  await click("New map");
  await page.getByLabel("Map name (optional)").fill("School");
  await click("Open map");
  await openDiary();
  await date.fill("2025-03-07");
  await page
    .locator(".diaryWriting textarea")
    .last()
    .fill("Make room for a second draft.");
  await page.locator(".diaryHistory summary").click();
  await page
    .locator(".diaryEntry")
    .getByText("Make room for a second draft.")
    .waitFor();
  await page
    .locator(".diaryEntry")
    .evaluate((entry) => entry.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: "../screenshots/diary-notebook.png" });

  await title("School");
  assert(await picker.getByText("Pinned maps").isVisible());
  await page.screenshot({ path: "../screenshots/map-picker.png" });
  await picker.getByRole("button", { name: "Chess", exact: true }).click();
  const resume = page.getByRole("button", {
    name: /^Continue where you left off/,
  });
  await resume.getByText("NW").waitFor();
  await resume.click();
  assert.equal(await page.locator(".board button").count(), 9);

  await title("Chess");
  assert(await picker.getByText("Recent maps").isVisible());
  await picker.getByRole("button", { name: "School", exact: true }).click();
  await resume.click();
  assert.equal(await date.inputValue(), "2025-03-07");
  await page.reload();
  await page.locator(".mapOpen").filter({ hasText: "School" }).click();
  await resume.click();
  assert.equal(await date.inputValue(), "2025-03-07");
  assert.equal(
    await page.locator(".diaryWriting textarea").last().inputValue(),
    "Make room for a second draft.",
  );
  console.log(
    "PASS illustrated library, map headers, diary history, direct switching, per-map resume, and touch help",
  );
} finally {
  await browser.close();
}
