import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(4000);
  await page.goto("http://127.0.0.1:4181/");
  const click = (s) => page.getByText(s, { exact: true }).first().click();
  await page.getByRole("button", { name: "New map", exact: true }).click();
  await page.locator("textarea").fill("Safe copy");
  await click("Open map");
  await page.keyboard.press("Escape");
  await page.getByText("Safe copy", { exact: true }).waitFor();
  await page.evaluate(async () => {
    const db = await new Promise((r) => {
      const req = indexedDB.open("keyval-store");
      req.onsuccess = () => r(req.result);
    });
    await new Promise((r) => {
      const tx = db.transaction("keyval", "readwrite");
      tx.objectStore("keyval").put("{invalid", "doc/bad");
      tx.oncomplete = r;
    });
    db.close();
  });
  await page.reload();
  await page.getByText(/Recovery copy/).waitFor();
  await click("Safe copy");
  await page.getByRole("button", { name: "List", exact: true }).click();
  await page.getByText(/Long-term goal · Safe copy/).click();
  await page.getByText("Edit · Long-term goal", { exact: true }).click();
  await page.evaluate(() => {
    const run = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      IDBObjectStore.prototype.put = run;
      throw Error("test");
    };
  });
  await page.locator("textarea").fill("Retry draft");
  await click("Retry");
  await page.waitForTimeout(300);
  await page.reload();
  assert(
    (await page
      .getByText("Retry draft", { exact: true })
      .isVisible({ timeout: 3000 })) ||
      (await page
        .getByText("Retry draft", { exact: true })
        .waitFor()
        .then(() => true)),
  );
  console.log("PASS malformed recovery, list editing, write failure and retry");
} finally {
  await browser.close();
}
