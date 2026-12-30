import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(4000);
  const click = (s) => page.getByText(s, { exact: true }).first().click();
  const back = () => page.keyboard.press("Escape");
  const input = () => page.locator("textarea").first();
  const slot = (p) => page.locator("[data-slot=" + p + "]").click();
  const btn = (s) => page.getByRole("button", { name: s, exact: true }).click();
  await page.goto("http://127.0.0.1:4181/");
  await page.getByRole("button", { name: "New map", exact: true }).click();
  await input().fill("Studio 🌿");
  await click("DE");
  assert.equal(await input().inputValue(), "Studio 🌿");
  await btn("Weiter");
  await btn("Überspringen");
  await btn("Vorheriger Schritt");
  await input().fill("Bilder");
  await click("EN");
  for (let i = 1; i <= 8; i++) {
    if (i > 1) await input().fill("Area " + i);
    await btn("Next");
  }
  await click("Open map");
  await slot("NW");
  await slot("W");
  const inputs = page.locator("textarea");
  for (let i = 0; i < 6; i++) await inputs.nth(i).fill("Study " + i);
  await page.locator("input[type=checkbox]").check();
  await page.locator("select").selectOption("weekly");
  await page.locator("input[type=date]").first().fill("2027-01-01");
  await page.locator("input[type=date]").last().fill("2027-01-15");
  await click("Save");
  await back();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Diary", exact: true })
    .click();
  await page.locator("input[type=date]").fill("2027-01-08");
  await click("Done");
  await input().fill("Paint");
  await click("Routine sheet · 1");
  await page.getByRole("button", { name: /Weekly/ }).click();
  await page.getByText("✓", { exact: true }).waitFor();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Plan", exact: true })
    .click();
  await click("Self-reliance · 33");
  assert.equal(await page.locator("select").count(), 33);
  await page.locator("select").first().selectOption("8");
  await back();
  await input().fill("My reason");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Overview", exact: true })
    .click();
  await slot("C");
  await slot("C");
  await input().fill("Revised");
  await click("Save");
  await back();
  await page.getByText(/Review needed 1/).waitFor();
  await click("DE");
  await page.waitForTimeout(300);
  await page.reload();
  await click("Revised");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Tagebuch", exact: true })
    .click();
  await page.locator("input[type=date]").fill("2027-01-08");
  assert.equal(await input().inputValue(), "Paint");
  await btn("Menü");
  page.once("dialog", (d) => d.dismiss());
  await click("Löschen");
  page.once("dialog", (d) => d.accept());
  await click("Löschen");
  await page
    .getByRole("button", { name: "Neue Zielkarte", exact: true })
    .click();
  console.log(
    "PASS new, skip, back, 9 answers, SMART, weekly, diary, self, review, persistence, language, delete",
  );
} finally {
  await browser.close();
}
