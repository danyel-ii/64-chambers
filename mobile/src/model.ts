import schema from "../../shared/atlas.schema.json";
import Ajv from "ajv";
import en from "../../shared/i18n/en.json";
import de from "../../shared/i18n/de.json";
export const languages = { en, de };
export type Copy = typeof en;
export const P = ["NW", "N", "NE", "W", "E", "SW", "S", "SE"] as const;
export type Pos = (typeof P)[number];
export type Slot = Pos | "C";
export const all: Slot[] = ["NW", "N", "NE", "W", "C", "E", "SW", "S", "SE"];
export const smart = [
  "specific",
  "measurable",
  "achievable",
  "relevant",
  "timeBound",
] as const;
type Fields = Record<(typeof smart)[number], string>;
export type Action = {
  id: string;
  title: string;
  statement: string;
  confirmed: boolean;
  needsReview: boolean;
  updatedAt: string;
  smart: Fields;
};
export type Domain = {
  id: string;
  label: string;
  aspiration: string;
  icon: string;
  needsReview: boolean;
  actions: Record<Pos, Action>;
};
export type Asset = {
  width: number;
  height: number;
  sha256: string;
  mimeType: string;
  byteLength: number;
};
export type Crop = { x: number; y: number; width: number; height: number };
export type Ref = { assetId: string; crop: Crop; altText: string };
export type Atlas = {
  id: string;
  schemaVersion: 1 | 2;
  practice?: Practice;
  title: string;
  focalAspiration: string;
  domains: Record<Pos, Domain>;
  createdAt: string;
  updatedAt: string;
  media?: { assets: Record<string, Asset>; cellImages: Record<string, Ref> };
};
export function check(value: unknown, msg = "invalid"): asserts value {
  if (!value) throw Error(msg);
}
export const MB = 1048576,
  now = () => new Date().toISOString();
export function id() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(
    bytes,
    (v, i) =>
      ([4, 6, 8, 10].includes(i) ? "-" : "") + v.toString(16).padStart(2, "0"),
  ).join("");
}
function map<T>(fn: () => T) {
  return Object.fromEntries(P.map((k) => [k, fn()])) as Record<Pos, T>;
}
export function blank(): Action {
  return {
    id: id(),
    title: "",
    statement: "",
    confirmed: false,
    needsReview: false,
    updatedAt: now(),
    smart: {
      specific: "",
      measurable: "",
      achievable: "",
      relevant: "",
      timeBound: "",
    },
  };
}
export function fresh(legacy = false): Atlas {
  return {
    id: id(),
    schemaVersion: legacy ? 1 : 2,
    ...(legacy ? {} : { practice: practice() }),
    title: "",
    focalAspiration: "",
    domains: map(() => ({
      id: id(),
      label: "",
      aspiration: "",
      icon: "",
      needsReview: false,
      actions: map(blank),
    })),
    createdAt: now(),
    updatedAt: now(),
  };
}
export function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}
export function copy(a: Atlas) {
  const b = clone(a);
  b.id = id();
  b.createdAt = b.updatedAt = now();
  for (const d of Object.values(b.domains)) {
    d.id = id();
    for (const x of Object.values(d.actions)) x.id = id();
  }
  return b;
}
const validate = new Ajv({ strict: false }).compile(schema);
export function parse(text: string): Atlas {
  check(new TextEncoder().encode(text).length <= 5 * MB);
  // JSON.parse alone silently keeps only the last copy of a repeated key.
  const scopes: Set<string>[] = [];
  const tokens = /"(?:[^"\\]|\\.)*"\s*:?|[{}]/g;
  for (const [token] of text.matchAll(tokens)) {
    if (token === "{") {
      check(scopes.length < 32);
      scopes.push(new Set());
    } else if (token === "}") scopes.pop();
    else if (token.endsWith(":")) {
      const name = JSON.parse(token.slice(0, -1)),
        keys = scopes[scopes.length - 1];
      check(keys && !keys.has(name));
      keys.add(name);
    }
  }
  const a: Atlas = JSON.parse(text);
  if (typeof a?.schemaVersion === "number" && a.schemaVersion > 2)
    throw Error("version");
  check(validate(a));
  const seen = new Set<string>();
  function unique(k: string) {
    check(!seen.has(k.toLowerCase()));
    seen.add(k.toLowerCase());
  }
  function date(s: string) {
    check(
      Number(s.slice(0, 4)) > 0 &&
        new Date(s).toISOString().slice(0, 19) === s.slice(0, 19),
    );
  }
  if (a.practice)
    for (const s of Object.values(a.practice.schedule))
      if (s.until)
        check(
          s.until >= s.start &&
            new Date(s.until).toISOString().slice(0, 10) === s.until,
          "invalidDate",
        );
  if (a.practice)
    for (const day of [
      a.practice.plan.target,
      ...Object.keys(a.practice.days),
      ...Object.values(a.practice.schedule).map((v) => v.start),
    ])
      if (day)
        check(
          Number(day.slice(0, 4)) > 0 &&
            new Date(day).toISOString().slice(0, 10) === day,
        );
  unique(a.id);
  date(a.createdAt);
  date(a.updatedAt);
  for (const d of Object.values(a.domains)) {
    unique(d.id);
    for (const x of Object.values(d.actions)) {
      unique(x.id);
      date(x.updatedAt);
    }
  }
  if (a.media) {
    const { assets, cellImages } = a.media;
    const refs = new Set(Object.values(cellImages).map((i) => i.assetId));
    check(refs.size === Object.keys(assets).length);
    for (const [k, v] of Object.entries(assets)) {
      unique(k);
      check(refs.has(k) && v.width * v.height <= 40000000);
    }
    for (const { crop: c } of Object.values(cellImages))
      check(c.x + c.width <= 1 && c.y + c.height <= 1);
  }
  return a;
}
export const steps = [
  { kind: "focal", p: "C" },
  ...P.map((p) => ({ kind: "label", p })),
  ...P.map((p) => ({ kind: "aspiration", p })),
] as { kind: "focal" | "label" | "aspiration"; p: Slot }[];
export function value(a: Atlas, n: number) {
  const { p, kind } = steps[n];
  return p === "C" || kind === "focal" ? a.focalAspiration : a.domains[p][kind];
}
export function path(n: number) {
  const { p, kind } = steps[n];
  return n ? "domain/" + p + "/" + kind : "focal";
}
export const actionPath = (p: Pos, q: Pos) => "domain/" + p + "/action/" + q;
const filled = (v: string) => !!v.trim();
const parts = (x: Action) => [x.statement, ...Object.values(x.smart)];
const used = (x: Action) => [x.title, ...parts(x)].some(filled);
export const context = (a: Atlas, d: Domain) =>
  [a.focalAspiration, d.label, a.practice ? "ok" : d.aspiration].every(filled);
export const ready = (a: Atlas, d: Domain, x: Action) =>
  context(a, d) && !d.needsReview && parts(x).every(filled);
export function status(a: Atlas, d: Domain, x: Action) {
  if (!used(x)) return "empty";
  if (d.needsReview || x.needsReview) return "review";
  return x.confirmed && ready(a, d, x) ? "complete" : "draft";
}
export function counts(a: Atlas, p?: Pos) {
  const c = {
    setup: steps.slice(0, limit(a)).filter((_, n) => filled(value(a, n)))
      .length,
    draft: 0,
    complete: 0,
    review: 0,
    empty: 0,
  };
  for (const d of p ? [a.domains[p]] : Object.values(a.domains))
    for (const x of Object.values(d.actions)) c[status(a, d, x)]++;
  return c;
}
export function flag(d: Domain) {
  for (const x of Object.values(d.actions))
    if (used(x)) {
      x.needsReview = true;
      x.updatedAt = now();
    }
}
export function edit(a: Atlas, n: number, v: string) {
  if (value(a, n) === v) return;
  const { kind, p } = steps[n];
  if (p === "C" || kind === "focal") a.focalAspiration = v;
  else a.domains[p][kind] = v;
  for (const d of p === "C" ? Object.values(a.domains) : [a.domains[p]]) {
    if (kind !== "aspiration" && filled(d.aspiration)) d.needsReview = true;
    flag(d);
  }
}
export function grid(a: Atlas) {
  return Array.from({ length: 81 }, (_, i) => {
    const r = Math.floor(i / 9),
      c = i % 9,
      p = all[Math.floor(r / 3) * 3 + Math.floor(c / 3)],
      q = all[(r % 3) * 3 + (c % 3)];
    const n = p === "C" ? (q === "C" ? 0 : 1 + P.indexOf(q)) : 9 + P.indexOf(p);
    return p !== "C" && q !== "C"
      ? { p, q, k: actionPath(p, q), v: a.domains[p].actions[q].statement }
      : {
          p,
          q,
          k: path(n),
          v: a.practice && p !== "C" ? a.domains[p].label : value(a, n),
        };
  });
}
export const limit = (a: Atlas) => (a.practice ? 9 : 17);
export const plan = [
  "target",
  "why",
  "benefits",
  "levels",
  "milestones",
  "mind",
  "skill",
  "health",
  "life",
  "support",
] as const;
export const diary = ["morning", "actual", "good", "again"] as const;
export const modes = ["daily", "weekly", "once"] as const;
export type Schedule = {
  start: string;
  until?: string;
  mode: (typeof modes)[number];
};
export type Day = Record<(typeof diary)[number], string> & {
  marks: Record<string, { statement: string; result: "done" | "missed" }>;
};
export type Practice = {
  plan: Record<(typeof plan)[number], string>;
  ratings: number[];
  days: Record<string, Day>;
  schedule: Record<string, Schedule>;
};
export function newDay(): Day {
  return { marks: {}, morning: "", actual: "", good: "", again: "" };
}
function practice(): Practice {
  return {
    plan: {
      target: "",
      why: "",
      benefits: "",
      levels: "",
      milestones: "",
      mind: "",
      skill: "",
      health: "",
      life: "",
      support: "",
    },
    ratings: Array(33).fill(0),
    days: {},
    schedule: {},
  };
}
export function localDay(date = new Date()) {
  return new Date(+date - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
export function due(s: Schedule, day: string) {
  if (s.until && s.until < day) return false;
  const delta = (Date.parse(day) - Date.parse(s.start)) / 86400000;
  return (
    delta >= 0 &&
    (delta === 0 ||
      s.mode === "daily" ||
      (s.mode === "weekly" && delta % 7 === 0))
  );
}
