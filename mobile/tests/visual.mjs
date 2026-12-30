import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const dir = mkdtempSync(tmpdir() + "/atlas-");
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  console.log(browser.version());
  await page.goto("http://127.0.0.1:4181/");
  const wait = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Import map", exact: true }).click();
  await (await wait).setFiles("../shared/fixtures/harada.en.json");
  await page.locator("[data-slot=NW]").waitFor();
  const cd = await page.context().newCDPSession(page);
  let frame = 0;
  const entries = [];
  cd.on("Page.screencastFrame", async (e) => {
    const path = dir + "/" + frame++ + ".jpg";
    writeFileSync(path, Buffer.from(e.data, "base64"));
    entries.push({ path, at: e.metadata.timestamp });
    await cd.send("Page.screencastFrameAck", { sessionId: e.sessionId });
  });
  await cd.send("Page.startScreencast", {
    format: "jpeg",
    quality: 94,
    everyNthFrame: 1,
  });
  await page.waitForTimeout(600);
  await page.locator("[data-slot=NW]").click();
  await page.waitForTimeout(1450);
  await page.getByLabel("Back", { exact: true }).click();
  await page.waitForTimeout(1000);
  await cd.send("Page.stopScreencast");
  writeFileSync(
    dir + "/frames.txt",
    entries
      .map(
        (item, i) =>
          "file '" +
          item.path +
          "'\nduration " +
          ((entries[i + 1]?.at || item.at + 0.5) - item.at),
      )
      .join("\n"),
  );
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    dir + "/frames.txt",
    "-vf",
    "fps=30,format=yuv420p",
    "-c:v",
    "libx264",
    "-movflags",
    "+faststart",
    "../screenshots/turn.mp4",
  ]);
  console.log(frame, "frames");
  const real = await page.screenshot();
  if (process.env.FOLIO_CSS) {
    const sample = await browser.newPage({
      viewport: { width: 920, height: 844 },
    });
    await sample.setContent(
      "<style>" +
        readFileSync(process.env.FOLIO_CSS, "utf8") +
        '</style><div style="width:530px"><aside><header><button>Folio<i></i></button></header><nav><button class="on">Journal</button><button>Desk</button></nav></aside><main><small>FOLIO · LOCAL CSS SAMPLE</small><h1>Open studio</h1><p>I open my first solo exhibition with twelve paintings.</p><div class="row"><button class="primary">New entry</button><button>Import</button></div><div style="margin-top:5em;border-top:1px solid;padding:18px 0"><h2>Comparison specimen</h2><p>Left column uses the local desktop stylesheet on sample text. The right side shows the running mobile worksheet.</p></div></main></div><img style="position:fixed;right:0;top:0;width:390px;border-left:1px solid var(--line)" src="data:image/png;base64,' +
        real.toString("base64") +
        '">',
    );
    await sample.screenshot({ path: "../screenshots/folio-comparison.png" });
  }
  for (const size of ["A3", "A4"])
    for (const kind of ["sparse", "long"])
      for (const client of ["python", "mobile"]) {
        const file = dir + "/" + size + kind;
        const doc = JSON.parse(
          readFileSync("../shared/fixtures/harada.en.json"),
        );
        doc.focalAspiration =
          kind === "long" ? "<script>" + "Grüße😃".repeat(800) + "fin" : "";
        if (kind === "sparse") {
          for (const d of Object.values(doc.domains)) {
            d.label = "";
            for (const x of Object.values(d.actions)) x.statement = "";
          }
        }
        writeFileSync(file + ".json", JSON.stringify(doc));
        if (client === "python") {
          execFileSync("../.venv/bin/python", [
            "-m",
            "clarity_atlas",
            "export",
            file + ".json",
            "--output",
            file + ".html",
            "--format",
            "html",
            "--paper",
            size,
          ]);
        } else {
          execFileSync("node_modules/.bin/tsx", [
            "-e",
            `import{html}from './src/export';import{languages}from './src/model';import fs from 'fs';fs.writeFileSync('${file}.html',html(JSON.parse(fs.readFileSync('${file}.json','utf8')),languages.en,{},'${size}'))`,
          ]);
        }
        await page.emulateMedia({ media: "print" });
        await page.setViewportSize({
          width: Math.floor((((size === "A3" ? 420 : 297) - 24) * 96) / 25.4),
          height: Math.floor((((size === "A3" ? 297 : 210) - 24) * 96) / 25.4),
        });
        await page.goto("file://" + file + ".html");
        assert.equal(await page.locator("td").count(), 81);
        assert.equal(await page.locator("script").count(), 0);
        assert(
          await page.evaluate(
            () =>
              document.querySelector("table").getBoundingClientRect().bottom <=
                innerHeight &&
              document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if (kind === "long")
          assert(
            (await page.locator("body").textContent()).includes(
              doc.focalAspiration,
            ),
          );
        console.log("PASS print CSS", size, kind, client);
      }
} finally {
  await browser.close();
}
