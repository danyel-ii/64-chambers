import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
try {
  for (const width of [360, 430]) {
    const lang = width === 360 ? "en" : "de",
      de = lang === "de";
    const page = await browser.newPage({
      viewport: { width, height: width === 360 ? 800 : 932 },
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(4000);
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("request", (req) => {
      if (
        /^https?:/.test(req.url()) &&
        !req.url().startsWith("http://127.0.0.1:4181/")
      )
        errors.push(req.url());
    });
    const pause = (ms) => page.waitForTimeout(ms);
    const shot = async (name, fullPage = false) => {
      await pause(100);
      await page.screenshot({
        path: "../screenshots/" + name + "-" + lang + ".png",
        fullPage,
      });
    };
    const click = (text) =>
      page.getByText(text, { exact: true }).first().click();
    const slot = (p) => page.locator('[data-slot="' + p + '"]');
    const back = async () => {
      await page.keyboard.press("Escape");
      await pause(510);
    };
    const file = async (text, path) => {
      const wait = page.waitForEvent("filechooser");
      await page.getByRole("button", { name: text, exact: true }).click();
      await (await wait).setFiles(path);
    };
    const check = async () => {
      assert.equal(await page.locator(".board button").count(), 9);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert(
        await page
          .locator(".card")
          .evaluateAll((cards) =>
            cards.every((c) => Math.abs(c.offsetWidth - c.offsetHeight) < 2),
          ),
      );
    };
    await page.goto("http://127.0.0.1:4181/");
    await page.context().setOffline(true);
    if (de) await click("DE");
    const fixture = "../shared/fixtures/harada." + lang + ".json",
      a = JSON.parse(readFileSync(fixture));
    await file(de ? "Zielkarte importieren" : "Import map", fixture);
    await slot("C").waitFor();
    await check();
    await shot("overview");
    for (const s of ["NW", "N", "NE", "W", "C", "E", "SW", "S", "SE"]) {
      await slot(s).click();
      await pause(500);
      const heading = await page.locator("h1").innerText();
      assert.equal(
        heading,
        s === "C"
          ? de
            ? "Langfristiges Ziel"
            : "Long-term goal"
          : a.domains[s].label,
      );
      await check();
      if (s === "C") {
        await shot("center");
        await page.emulateMedia({ reducedMotion: "reduce" });
        for (const p of Object.keys(a.domains)) {
          await slot(p).click();
          assert.equal(
            await page.locator("h1").innerText(),
            a.domains[p].label,
          );
          await page.keyboard.press("Escape");
        }
        await page.emulateMedia({ reducedMotion: "no-preference" });
      }
      if (s === "NW") {
        await shot("outer");
        await slot("NW").click();
        await shot("smart", true);
        await page.locator("textarea").first().fill("Change · Grüße 🌿");
        assert.equal(
          await page.locator("input[type=checkbox]").isChecked(),
          false,
        );
        await page.locator("input[type=checkbox]").check();
        await back();
        await slot("C").click();
        await page
          .getByText(de ? "Bild hinzufügen" : "Add image", { exact: true })
          .last()
          .click();
        await file(
          de ? "Foto auswählen" : "Choose photo",
          "../screenshots/home.png",
        );
        await page.locator(".preview img").waitFor();
        await page.locator("input[type=range]").first().fill("1.25");
        await shot("media");
        await click(de ? "Speichern" : "Save");
        await page.locator(".preview").waitFor({ state: "detached" });
        await back();
      }
      await back();
      await check();
    }
    await shot("cover");
    await page
      .getByRole("navigation")
      .getByRole("button", { name: de ? "Tagebuch" : "Diary", exact: true })
      .click();
    await page.locator("input[type=date]").fill("2027-01-08");
    await click(de ? "Erledigt" : "Done");
    await page.locator("textarea").first().fill("Studio · 日記");
    await shot("diary");
    await page
      .getByRole("navigation")
      .getByRole("button", { name: "Plan", exact: true })
      .click();
    await shot("plan");
    await page
      .getByRole("navigation")
      .getByRole("button", { name: de ? "Exportieren" : "Export", exact: true })
      .click();
    const download = page.waitForEvent("download");
    await click(
      (de ? "Mit Bildern exportieren" : "Export including images") +
        " · .atlas",
    );
    await (await download).saveAs("/tmp/mobile-" + lang + ".atlas");
    await page.context().setOffline(false);
    await page.reload();
    await click(a.title);
    await slot("NW").waitFor();
    assert.equal(await slot("NW").locator("img").count(), 1);
    await page.emulateMedia({ colorScheme: "dark" });
    await shot("dark");
    await page.close();
    console.log("PASS", width, lang);
  }
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await browser.close();
}
