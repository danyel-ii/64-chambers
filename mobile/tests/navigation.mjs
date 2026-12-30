import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(4500);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const forward = button("Go forward");
  const back = button("Back");
  const nav = page.getByRole("navigation");
  const slot = page.locator('[data-slot="NW"]');
  await page.goto("http://127.0.0.1:4181/");
  await button("New map").click();
  await page.getByLabel("Map name (optional)").fill("Chess");
  await page
    .getByLabel("Long-term goal", { exact: true })
    .fill("Play a tournament");
  await button("Next").click();
  await button("Skip").click();
  await button("Previous step").click();
  await page.getByLabel("Supporting area", { exact: true }).fill("Openings");
  await button("Open map").click();
  await slot.click();
  await page.locator(".turn").first().waitFor({ state: "detached" });
  await page.getByRole("heading", { name: "Openings", exact: true }).waitFor();
  await back.click();
  await forward.click();
  await page.getByRole("heading", { name: "Openings", exact: true }).waitFor();
  await nav.getByRole("button", { name: "Diary", exact: true }).click();
  await page.locator("textarea").first().fill("Review a game");
  await back.click();
  await page.getByRole("heading", { name: "Openings", exact: true }).waitFor();
  await forward.click();
  assert.equal(
    await page.locator("textarea").first().inputValue(),
    "Review a game",
  );
  await back.click();
  await nav.getByRole("button", { name: "Plan", exact: true }).click();
  assert(await forward.isDisabled());
  await page.keyboard.press("Escape");
  await back.click();
  await back.click();
  await forward.click();
  await page.getByRole("heading", { name: "Chess", exact: true }).waitFor();
  await button("DE").click();
  assert(await button("Vorwärts").isEnabled());
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "PASS setup arrows, map and diary history, new path, home and German labels",
  );
} finally {
  await browser.close();
}
