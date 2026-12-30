import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  all,
  P,
  parse,
  fresh,
  steps,
  edit,
  grid,
  counts,
  copy,
  languages,
} from "../src/model";
const fixture = (name: string) =>
  parse(readFileSync("../shared/fixtures/" + name + ".json", "utf8"));
test("mapping before motion", () => {
  const a = fresh(true);
  assert.equal(steps.length, 17);
  assert.equal(counts(a).empty, 64);
  steps.forEach((_, n) => edit(a, n, String(n)));
  for (const p of P)
    for (const q of P) a.domains[p].actions[q].statement = p + q;
  const cells = grid(a);
  assert.equal(new Set(cells.map((c) => c.k)).size, 81);
  all.forEach((p, i) =>
    all.forEach((q, j) =>
      assert.equal(
        cells[
          (Math.floor(i / 3) * 3 + Math.floor(j / 3)) * 9 +
            (i % 3) * 3 +
            (j % 3)
        ].v,
        p === "C"
          ? q === "C"
            ? "0"
            : String(P.indexOf(q) + 1)
          : q === "C"
            ? String(P.indexOf(p) + 9)
            : p + q,
      ),
    ),
  );
});
test("fixtures and review", () => {
  for (const name of ["partial.en", "complete.en", "complete.de"]) {
    const a = fixture(name);
    assert.deepEqual(parse(JSON.stringify(a)), a);
    assert.notEqual(copy(a).domains.N.actions.W.id, a.domains.N.actions.W.id);
  }
  for (const name of ["future", "missing"])
    assert.throws(() => fixture("invalid/" + name));
  const a = fixture("complete.en");
  assert.equal(counts(a).complete, 64);
  a.domains.N.actions.S.smart.specific = " ";
  assert.equal(counts(a).draft, 1);
  edit(a, 2, "X");
  assert.equal(counts(a).review, 8);
  edit(a, 0, "Y");
  assert.equal(counts(a).review, 64);
  assert.deepEqual(Object.keys(languages.de), Object.keys(languages.en));
});
test("Harada mirrored centers", () => {
  const a = fresh();
  steps.slice(0, 9).forEach((_, n) => edit(a, n, String(n)));
  assert.equal(counts(a).setup, 9);
  for (const p of P)
    assert.equal(grid(a).filter((c) => c.v === a.domains[p].label).length, 2);
  assert.deepEqual(parse(JSON.stringify(a)), a);
});
import { due, newDay, limit } from "../src/model";
import { unpack, pack, encode } from "../src/archive";
import { zipSync } from "fflate";
import { attach, detach } from "../src/media";
import { html } from "../src/export";
test("calendar, language, history and confirmation", () => {
  const a = fixture("harada.en"),
    pr = a.practice!;
  assert.equal(limit(a), 9);
  assert.equal(counts(a).complete, 1);
  for (const [mode, expected] of [
    ["once", [false, true, false, false]],
    ["daily", [false, true, true, true]],
    ["weekly", [false, true, false, true]],
  ] as const) {
    assert.deepEqual(
      [1, 2, 3, 9].map((n) =>
        due({ start: "2027-01-02", mode }, "2027-01-0" + n),
      ),
      expected,
    );
  }
  pr.days["2027-01-08"] = newDay();
  a.domains.NW.actions.NW.statement = "new";
  delete pr.schedule["NW/NW"];
  assert.notEqual(pr.days["2027-01-01"].marks["NW/NW"].statement, "new");
  assert.equal(counts(a).complete, 1);
  pr.plan.target = "2027-02-29";
  assert.throws(() => parse(JSON.stringify(a)));
});
test("media paths, all covers, removal and deduplication", () => {
  const a = fresh();
  const v = {
    sha256: "b".repeat(64),
    mimeType: "image/jpeg",
    width: 200,
    height: 200,
    byteLength: 1,
  };
  for (const { k } of grid(a))
    attach(a, k, v, { x: 0, y: 0, width: 1, height: 1 }, "Ä");
  assert.equal(Object.keys(a.media!.assets).length, 1);
  assert.equal(Object.keys(a.media!.cellImages).length, 81);
  parse(JSON.stringify(a));
  for (const { k } of grid(a)) detach(a, k);
  assert.equal(Object.keys(a.media!.assets).length, 0);
});
test("portable archives and print", async () => {
  const a = fixture("harada.de");
  a.title = "<img onerror=alert()>";
  const bytes = await pack(a, {});
  assert.deepEqual((await unpack(bytes)).a, a);
  const doc = encode(JSON.stringify(a));
  assert.deepEqual(
    (await unpack(zipSync({ "atlas.json": doc }, { level: 6 }))).a,
    a,
  );
  for (const bad of ["../asset", "/absolute", "other.zip", "media/extra.jpg"])
    await assert.rejects(unpack(zipSync({ "atlas.json": doc, [bad]: doc })));
  const bad = bytes.slice();
  bad[6] = 1;
  await assert.rejects(unpack(bad));
  const altered = bytes.slice();
  altered[55] ^= 1;
  await assert.rejects(unpack(altered));
  const result = html(a, languages.de, {}, "A4");
  assert.equal(result.split("<td>").length - 1, 81);
  assert(!result.includes(a.title));
  assert(result.includes("Freitag"));
});
test("calendar bounds and duplicate fields", () => {
  const a = fresh();
  const week = {
    mode: "weekly" as const,
    start: "2027-01-01",
    until: "2027-01-15",
  };
  assert(due(week, "2027-01-15"));
  assert(!due(week, "2027-01-22"));
  a.practice!.schedule["N/W"] = { ...week, until: "2026-01-01" };
  assert.throws(() => parse(JSON.stringify(a)));
  assert.throws(() =>
    parse(JSON.stringify(fresh()).replace('{"id":', '{"id":"other","id":')),
  );
});

import { visibleMaps, readShelf, displayName } from "../src/inventory";
test("inventory keeps independent IDs, optional titles, duplicate names and arbitrary goals", () => {
  const a = fresh(),
    b = fresh(),
    c = fresh();
  a.title = b.title = "Chess";
  a.focalAspiration = "Grüße aus Berlin";
  b.focalAspiration = "Study an opening";
  c.focalAspiration = "Anything";
  const docs = [a, b, c],
    t = languages.en;
  const before = JSON.stringify(docs);
  const shelf = readShelf(
    JSON.stringify({
      order: "alphabetical",
      items: { [b.id]: "pinned", [a.id]: "archived" },
    }),
  );
  assert.deepEqual(visibleMaps(docs, shelf, false, "", "en", t), [b, c]);
  assert.deepEqual(
    visibleMaps(docs, shelf, true, "GRÜSSE", "de", languages.de),
    [a],
  );
  assert.deepEqual(visibleMaps(docs, shelf, false, "open", "en", t), [b]);
  assert.equal(displayName(c, t), "Anything");
  assert.equal(
    visibleMaps(docs, readShelf("{bad json"), false, "", "en", t).length,
    3,
  );
  assert.equal(JSON.stringify(docs), before);
});
