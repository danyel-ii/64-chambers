import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  Compass,
  Ellipsis,
  FileInput,
  FilePlus2,
  FileText,
  Grid3X3,
  HandHeart,
  HeartPulse,
  House,
  ImagePlus,
  Leaf,
  List,
  Palette,
  Plus,
  Shapes,
  Sprout,
  Sun,
  Users,
  Wallet,
  Upload,
  Trash2,
  NotebookPen,
  LayoutGrid,
} from "lucide-react";
import {
  Atlas,
  Copy,
  Slot,
  Pos,
  P,
  all,
  smart,
  steps,
  limit,
  counts,
  grid,
  status,
  value,
  path,
  actionPath,
  ready,
  context,
  flag,
  edit,
  fresh,
  clone,
  copy,
  blank,
  now,
  parse,
  languages,
  localDay,
  check,
} from "./model";
import * as io from "./io";
import { automaticCover, covers, MapCoverThumb } from "./covers";
import { IconButton } from "./icon-button";
import { MapPicker } from "./map-picker";
import { readMapPlace, type MapPlace } from "./map-place";
import {
  Inventory,
  readShelf,
  displayName,
  type Shelf,
  type Operation,
} from "./inventory";
import { Blobs, encode, decode, pack, unpack } from "./archive";
import { Media, attach, detach, thumbnails } from "./media";
import { details, html, markdown } from "./export";
import { Field, PracticePage, ScheduleEdit, Change } from "./practice";
import { turn, busy } from "./turn";
const icons = {
  Compass,
  BriefcaseBusiness,
  BookOpen,
  HandHeart,
  HeartPulse,
  Users,
  House,
  Wallet,
  Palette,
  Leaf,
  Sun,
  Sprout,
  Shapes,
};
const colors = ["sheet", "clay", "sage", "sky"];
type View =
  | "home"
  | "overview"
  | "setup"
  | "summary"
  | "edit"
  | "panel"
  | "action"
  | "menu"
  | "sheet"
  | "media"
  | "export"
  | "plan"
  | "self"
  | "diary"
  | "routines"
  | "collision";
type Page = {
  view: View;
  p?: Slot;
  q?: Pos;
  n?: number;
  k?: string;
  caption?: string;
  scroll?: number;
  focus?: string;
};
function Mini({ p }: { p: Slot }) {
  return (
    <div className="mini" aria-hidden>
      {all.map((x) => (
        <i key={x} className={p === x ? "on" : ""} />
      ))}
    </div>
  );
}
function Cover({ compact }: { compact: boolean }) {
  return (
    <div className={compact ? "cover coverRibbon" : "cover"} aria-hidden>
      <svg
        viewBox={compact ? "49 59 262 100" : "0 0 360 232"}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <clipPath id="frame">
            <path d="M56 17h248v198H56z" />
          </clipPath>
        </defs>
        <g clipPath="url(#frame)">
          <circle cx="209" cy="82" r="44" fill="var(--red)" />
          {Array.from({ length: 48 }, (_, i) => (
            <path
              key={i}
              d={`M5 ${125 + i * 2.7} Q70 ${52 + i * 4} 151 ${129 + i * 1.6} T345 ${62 + i * 3.4}`}
              stroke="var(--ink)"
              strokeWidth=".95"
            />
          ))}
        </g>
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            stroke="var(--ink)"
            strokeWidth=".75"
            d={`M56 ${17 + 66 * i}h248 M${56 + (248 / 3) * i} 17v198`}
          />
        ))}
        <path
          d="M20 115h17m-8-8v16m294-8h17m-8-8v16"
          stroke="var(--soft)"
          strokeWidth=".8"
        />
      </svg>
    </div>
  );
}
function Stats({ a, t }: { a: Atlas; t: Copy }) {
  const c = counts(a);
  return (
    <>
      <div className="split">
        <strong>{t.actions}</strong>
        <b>{c.complete} / 64</b>
      </div>
      <small>
        {t.setup} {c.setup}/{limit(a)} · {t.draft} {c.draft} · {t.review}{" "}
        {c.review}
      </small>
    </>
  );
}
let chain = Promise.resolve();
function persist(values: Record<string, string>) {
  const pending = chain.then(() => io.write(values));
  chain = pending.catch(() => {});
  return pending;
}
function App() {
  const [lang, setLang] = useState<"en" | "de">("en"),
    t = languages[lang];
  const [docs, setDocs] = useState<Atlas[]>([]),
    [bad, setBad] = useState<string[]>([]),
    [loading, setLoading] = useState(true);
  const [shelf, setShelf] = useState(() => readShelf(null));
  const [archived, setArchived] = useState(false);
  const [stack, setStack] = useState<Page[]>([{ view: "home" }]);
  const [forwardPages, setForwardPages] = useState<Page[]>([]);
  const page = stack[stack.length - 1],
    { view } = page,
    p = page.p || "C",
    q = page.q || "NW",
    n = page.n || 0;
  const [a, setAtlas] = useState(() => fresh()),
    current = useRef(a),
    pr = a.practice;
  const [blobs, setBlobs] = useState<Blobs>({}),
    [photos, setPhotos] = useState<Blobs>({});
  const [pending, setPending] = useState<{ a: Atlas; blobs: Blobs } | null>(
    null,
  );
  const [error, setError] = useState<keyof Copy | null>(null),
    [saving, setSaving] = useState(false);
  const [list, setList] = useState(false),
    [reduced, setReduced] = useState(false),
    [fit, setFit] = useState(true),
    [paper, setPaper] = useState("A4"),
    [include, setInclude] = useState(false);
  const [day, setDay] = useState(localDay());
  const [lastPlace, setLastPlace] = useState<MapPlace>();
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const picker = useRef<HTMLDialogElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const dirty = useRef(false),
    lock = useRef(false);
  function fail(e: unknown) {
    const message = e instanceof Error ? e.message : "";
    setError(
      message === "invalidDate" ||
        message === "version" ||
        message === "size" ||
        message === "io" ||
        message === "missing"
        ? message
        : "invalid",
    );
    scrollTo(0, 0);
  }
  async function refresh() {
    await chain;
    const r = await io.library();
    setDocs(r.docs);
    setBad(r.bad);
  }
  useEffect(() => {
    (async () => {
      if ((await io.read("lang")) === "de") setLang("de");
      setReduced((await io.read("motion")) === "1");
      setShelf(readShelf(await io.read("mapLibrary")));
      try {
        const ids: unknown = JSON.parse((await io.read("recentMaps")) || "[]");
        if (Array.isArray(ids))
          setRecentIds(
            ids
              .filter((id): id is string => typeof id === "string")
              .slice(0, 12),
          );
      } catch {
        // Fall back to the library's existing date order.
      }
      await refresh();
    })()
      .catch(fail)
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    const place: MapPlace | undefined =
      view === "panel" || view === "action"
        ? { view: "panel", p }
        : view === "diary" && pr
          ? { view: "diary", day }
          : undefined;
    if (!place) return;
    setLastPlace(place);
    persist({ ["place/" + a.id]: JSON.stringify(place) }).catch(fail);
  }, [a.id, view, p, day, Boolean(pr)]);
  function preference(k: string, v: string) {
    persist({ [k]: v }).catch(fail);
  }
  function assign(b: Atlas) {
    current.current = b;
    setAtlas(b);
  }
  function save(b: Atlas, extra: Blobs = {}) {
    const raw = JSON.stringify(b);
    parse(raw);
    const values: Blobs = { ["doc/" + b.id]: raw };
    for (const [h, s] of Object.entries(extra)) values["asset/" + h] = s;
    return persist(values);
  }
  const update: Change = (fn) => {
    const b = clone(current.current);
    fn(b);
    b.updatedAt = now();
    try {
      const task = save(b);
      assign(b);
      task.catch(() => {
        dirty.current = true;
        setError("io");
      });
    } catch (e) {
      fail(e);
    }
  };
  function move(next: Page[], restoring = false, upcoming: Page[] = []) {
    if (lock.current || busy()) return;
    if (dirty.current) {
      setError("io");
      return;
    }
    page.scroll = window.scrollY;
    const focused = document.activeElement?.getAttribute("data-focus");
    if (focused || !restoring) page.focus = focused || undefined;
    const target = next[next.length - 1];
    flushSync(() => {
      setError(null);
      setStack(next);
      setForwardPages(upcoming);
    });
    scrollTo(0, restoring ? target.scroll || 0 : 0);
    const focus =
      restoring && target.focus
        ? document.querySelector<HTMLElement>(
            '[data-focus="' + target.focus + '"]',
          )
        : null;
    (focus || document.querySelector<HTMLElement>("h1"))?.focus({
      preventScroll: true,
    });
    if (target.view === "home") {
      refresh().catch(fail);
    }
  }
  function go(view: View, args: Omit<Page, "view"> = {}) {
    move([...stack, { view, ...args }]);
  }
  function tab(view: View) {
    move([{ view: "home" }, { view }]);
  }
  function back() {
    if (lock.current || busy()) return true;
    if (dirty.current) {
      setError("io");
      return true;
    }
    const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
    if (dialog) {
      dialog.close();
      return true;
    }
    if (stack.length < 2) return false;
    const next = stack.slice(0, -1);
    const upcoming = view === "collision" ? [] : [page, ...forwardPages];
    const restore = () => move(next, true, upcoming);
    if (view === "panel") turn(p, true, restore, reduced || list);
    else restore();
    return true;
  }
  function forward() {
    const [target, ...remaining] = forwardPages;
    if (!target || lock.current || busy()) return;
    if (dirty.current) {
      setError("io");
      return;
    }
    const restore = () => move([...stack, target], true, remaining);
    if (
      target.view === "panel" &&
      target.p &&
      (view === "overview" || view === "panel")
    )
      turn(target.p, false, restore, reduced || list);
    else restore();
  }
  window.back = back;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        window.back();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  async function work(job: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setSaving(true);
    setError(null);
    try {
      await job();
    } catch (e) {
      fail(e);
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  async function open(
    b: Atlas,
    v: View = "overview",
    extra: Blobs = {},
    write = false,
    replace?: Atlas,
  ) {
    await chain;
    const allBlobs = { ...(await io.assets(b)), ...extra },
      thumbs = await thumbnails(b, allBlobs);
    if (replace) {
      const backup = copy(replace);
      backup.title = (replace.title || t.untitled) + " · " + t.recover;
      await save(backup);
    }
    if (write) await save(b, extra);
    const place = readMapPlace(
      await io.read("place/" + b.id),
      Boolean(b.practice),
    );
    if (dirty.current) throw Error("io");
    const opened = [b.id, ...recentIds.filter((id) => id !== b.id)].slice(
      0,
      12,
    );
    setRecentIds(opened);
    preference("recentMaps", JSON.stringify(opened));
    setLastPlace(place);
    setArchived(shelf.items[b.id] === "archived");
    setDay(localDay());
    assign(b);
    setBlobs(allBlobs);
    setPhotos(thumbs);
    setPending(null);
    lock.current = false;
    move([
      { view: "home" },
      ...(v === "overview" ? [] : [{ view: "overview" as const }]),
      v === "media"
        ? { view: v, k: "focal", caption: b.focalAspiration }
        : { view: v },
    ]);
  }
  async function storeShelf(next: Shelf) {
    await persist({ mapLibrary: JSON.stringify(next) });
    setShelf(next);
  }
  async function removeMap(id: string) {
    await chain;
    if (shelf.items[id]) {
      const items = { ...shelf.items };
      delete items[id];
      await storeShelf({ ...shelf, items });
    }
    await io.remove("doc/" + id);
    await io.remove("place/" + id);
    setDocs((prev) => prev.filter((d) => d.id !== id));
  }
  function duplicateMap(doc: Atlas) {
    const b = copy(doc);
    b.title = displayName(doc, t) + " · " + t.copy;
    return open(b, "overview", {}, true);
  }
  function manage(id: string, op: Operation, name = "") {
    work(async () => {
      // A quick switch can happen while the last editor write is still pending.
      await chain;
      if (dirty.current) throw Error("io");
      const raw = await io.read("doc/" + id);
      check(raw);
      const doc = parse(raw);
      check(doc.id === id);
      if (op === "delete") {
        await removeMap(id);
        return;
      }
      if (op === "rename") {
        doc.title = name.trim();
        doc.updatedAt = now();
        await save(doc);
        await refresh();
        return;
      }
      if (op === "duplicate") return duplicateMap(doc);
      return open(
        doc,
        op === "cover" ? "media" : op === "export" ? "export" : "overview",
      );
    });
  }
  function resumePlace(place: MapPlace) {
    if (place.view === "panel") openPanel(place.p);
    else {
      setDay(place.day);
      go("diary");
    }
  }
  function showMapPicker() {
    if (saving || busy()) return;
    flushSync(() => setPickerOpen(true));
    picker.current?.showModal();
    refresh().catch(fail);
  }
  function create(legacy = false) {
    work(() => open(fresh(legacy), "setup", {}, true));
  }
  async function importAtlas() {
    const b = await io.pick("import");
    if (!b) return;
    const incoming =
      b[0] === 80 ? await unpack(b) : { a: parse(decode(b)), blobs: {} };
    if ((await io.read("doc/" + incoming.a.id)) !== null) {
      setPending(incoming);
      lock.current = false;
      go("collision");
    } else await open(incoming.a, "overview", incoming.blobs, true);
  }
  function send(type: string) {
    work(async () => {
      if (type === "json")
        await io.output("atlas.json", encode(JSON.stringify(a)));
      else if (type === "atlas")
        await io.output("atlas.atlas", await pack(a, blobs));
      else if (type === "md")
        await io.output("atlas.md", encode(markdown(a, t)));
      else {
        if (include) check(!missing, "missing");
        await io.output(
          "atlas.html",
          encode(html(a, t, include ? photos : {}, paper)),
          type === "print",
        );
      }
    });
  }
  function line(text: string, onClick: () => void, key = text) {
    return (
      <button key={key} className="line" onClick={onClick}>
        <span>{text}</span>
        <ArrowUpRight />
      </button>
    );
  }
  const goal = pr ? t.goal : t.focus,
    area = pr ? t.area : t.domain;
  const total = limit(a),
    missing =
      Object.keys(a.media?.cellImages || {}).length >
      Object.keys(photos).length;
  const title = displayName(a, t);
  function media(k: string, caption: string) {
    return (
      <button
        className="secondary wide"
        onClick={() => go("media", { k, caption })}
      >
        <ImagePlus />
        {a.media?.cellImages[k] ? (photos[k] ? t.change : t.missing) : t.add}
      </button>
    );
  }
  function openPanel(slot: Slot) {
    if (dirty.current) {
      setError("io");
      return;
    }
    turn(slot, false, () => go("panel", { p: slot }), reduced || list);
  }
  function board(panel?: Slot, preview = false) {
    return (
      <div className={list && !preview ? "rows" : "board"}>
        {all.map((slot) => {
          const pos = panel && panel !== "C" ? panel : slot,
            d = pos === "C" ? null : a.domains[pos];
          const action =
            panel && panel !== "C" && slot !== "C"
              ? a.domains[panel].actions[slot]
              : null;
          const label = panel === "C" && slot !== "C";
          const field = pos === "C" ? 0 : P.indexOf(pos) + (label ? 1 : 9);
          const k = action
            ? actionPath(panel as Pos, slot as Pos)
            : path(field);
          const photo =
              photos[k] || (k === "focal" ? automaticCover(a.id) : undefined),
            alt = a.media?.cellImages[k]?.altText;
          const [symbol, tint] = d?.icon.split(":") || ["Compass", "sheet"];
          const Icon = Object.prototype.hasOwnProperty.call(icons, symbol)
            ? icons[symbol as keyof typeof icons]
            : Shapes;
          const st = action
            ? status(a, d!, action)
            : d?.needsReview && !label
              ? "review"
              : "";
          const name = action
            ? action.title ||
              action.statement ||
              (st === "empty" ? "" : t[st as "draft"])
            : d
              ? d.label || area
              : goal;
          const sub =
            action || label
              ? ""
              : d
                ? d.aspiration || (!pr ? t.state : "")
                : a.focalAspiration;
          const count =
            !panel && pos !== "C" ? counts(a, pos).complete + "/8" : "";
          const full = [
            name,
            sub,
            action?.statement,
            st === "empty" ? t.addAction : st ? t[st] : "",
            count,
            alt,
          ]
            .filter(Boolean)
            .join(" · ");
          function click() {
            if (action) go("action", { p: panel, q: slot as Pos });
            else if (!panel || (label && d?.label.trim())) openPanel(slot);
            else go("edit", { n: panel !== "C" && pr ? field - 8 : field });
          }
          if (list && !preview) return line(full, click, slot);
          return (
            <button
              key={slot}
              data-slot={slot}
              data-focus={slot}
              aria-label={full}
              onClick={click}
              className={[
                "card",
                slot === "C" ? "center" : "",
                photo ? "photo" : "",
                action ? "action" : "",
                action && st === "empty" && !photo ? "emptySlot" : "",
              ].join(" ")}
              style={
                {
                  "--tint":
                    "var(--" + (colors.includes(tint) ? tint : "sheet") + ")",
                } as React.CSSProperties
              }
            >
              {photo && <img src={photo} alt="" />}
              {action && st === "empty" ? (
                <Plus />
              ) : (
                <>
                  <span className="face">
                    {action ? (
                      <small className={photo ? "" : st}>
                        {st === "complete" ? <Check /> : st ? t[st] : ""}
                      </small>
                    ) : symbol !== "plain" && !photo ? (
                      <Icon />
                    ) : (
                      <i />
                    )}
                    <small>
                      {st === "review" && !action ? "! " : ""}
                      {count}
                    </small>
                  </span>
                  <span className="caption">
                    <b>{name}</b>
                    {sub && <em>{sub}</em>}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    );
  }
  function switchList() {
    return (
      <IconButton label={list ? t.grid : t.list} onClick={() => setList(!list)}>
        {list ? <LayoutGrid aria-hidden /> : <List aria-hidden />}
      </IconButton>
    );
  }
  function reviewState(pos: Pos) {
    const d = a.domains[pos];
    return d.needsReview ? (
      <>
        <div className="review">
          {t.review} · {d.aspiration}
        </div>
        <button
          className="link"
          disabled={!context(a, d)}
          onClick={() =>
            update((b) => {
              flag(b.domains[pos]);
              b.domains[pos].needsReview = false;
            })
          }
        >
          <Check />
          {t.reconfirm}
        </button>
      </>
    ) : null;
  }
  function setup() {
    const { kind, p: pos } = steps[n],
      d = pos === "C" ? null : a.domains[pos];
    const prompt = pr
      ? n === 0
        ? t.goalQ
        : n <= 8
          ? t.areaQ
          : t.note
      : t[kind];
    const ex = pr
      ? n === 0
        ? t.goalQEx
        : n <= 8
          ? t.areaQEx
          : ""
      : t[(kind + "Ex") as "labelEx"];
    const body = value(a, n);
    function step(i: number) {
      move([
        ...stack.slice(0, -1),
        i === total ? { view: "summary" } : { view: "setup", n: i },
      ]);
    }
    const linked = pr && kind === "label" ? n + 8 : n;
    return (
      <>
        <div className="split">
          <div className="kicker">
            {view === "setup"
              ? t.setup + " · " + (n + 1) + " / " + total
              : t.edit}
          </div>
          <Mini p={pos} />
        </div>
        {view === "setup" && n === 0 && (
          <label className="newMapName">
            {t.mapName}
            <input
              id="mapName"
              placeholder={t.mapHint}
              value={a.title}
              onChange={(e) => update((b) => (b.title = e.target.value))}
            />
          </label>
        )}
        {n > 0 && <p className="quote">{a.focalAspiration}</p>}
        {n > 8 && <b>{d?.label}</b>}
        <h1 tabIndex={-1}>
          {prompt.split("?")[0]}
          {prompt.includes("?") ? "?" : ""}
        </h1>
        <p>{prompt.split("?").slice(1).join("?")}</p>
        {kind === "label" && (
          <small>
            {P.filter((k) => k !== pos)
              .map((k) => a.domains[k].label)
              .filter(Boolean)
              .join(" · ")}
          </small>
        )}
        <Field
          label={n === 0 ? goal : n <= 8 ? area : pr ? t.note : t.state}
          value={body}
          set={(v) => update((b) => edit(b, n, v))}
        />
        {ex && <div className="example">{ex}</div>}
        {view === "setup" ? (
          <>
            <div className="row">
              <IconButton
                className="secondary"
                label={t.previousStep}
                disabled={n === 0}
                onClick={() => step(n - 1)}
              >
                <ArrowLeft aria-hidden />
              </IconButton>
              <IconButton
                className="primary"
                label={body.trim() ? t.next : t.skip}
                onClick={() => step(n + 1)}
              >
                <ArrowRight aria-hidden />
              </IconButton>
            </div>
            <button className="wide link" onClick={() => tab("overview")}>
              {t.open}
            </button>
          </>
        ) : (
          <button className="primary wide" onClick={back}>
            {t.save}
          </button>
        )}
        {pr && kind === "label" && d && (
          <Field
            label={t.note}
            value={d.aspiration}
            set={(v) => update((b) => edit(b, linked, v))}
          />
        )}
        {pos !== "C" && reviewState(pos)}
        {linked !== n && <h3>{area}</h3>}
        {media(path(n), body)}
        {linked !== n && (
          <>
            <h3>{t.cover}</h3>
            {media(path(linked), body + " · " + d?.aspiration)}
          </>
        )}
        {d && pos !== "C" && (
          <details>
            <summary>{t.icon}</summary>
            <div className="icons">
              {[...Object.keys(icons), "plain"].map((key, i) => {
                const Icon = icons[key as keyof typeof icons];
                return (
                  <button
                    key={key}
                    aria-label={t.icons.split(",")[i] || t.plain}
                    className={d.icon.split(":")[0] === key ? "chosen" : ""}
                    onClick={() =>
                      update(
                        (b) =>
                          (b.domains[pos].icon =
                            key + ":" + (d.icon.split(":")[1] || "sheet")),
                      )
                    }
                  >
                    {Icon ? <Icon /> : t.plain}
                  </button>
                );
              })}
            </div>
            <div className="icons wide">
              {colors.map((c, i) => (
                <button
                  key={c}
                  aria-label={t.colors.split(",")[i]}
                  style={{ background: "var(--" + c + ")" }}
                  onClick={() =>
                    update(
                      (b) =>
                        (b.domains[pos].icon =
                          (d.icon.split(":")[0] || "Shapes") + ":" + c),
                    )
                  }
                >
                  {d.icon.endsWith(":" + c) && <Check />}
                </button>
              ))}
            </div>
          </details>
        )}
        {!pr && kind === "label" && (
          <details>
            <summary>{t.suggestions}</summary>
            {t.examples}
          </details>
        )}
      </>
    );
  }
  function composer(pos: Pos) {
    const d = a.domains[pos],
      x = d.actions[q],
      k = pos + "/" + q,
      st = status(a, d, x);
    function write(
      field: (typeof smart)[number] | "statement" | "title",
      v: string,
    ) {
      update((b) => {
        const y = b.domains[pos].actions[q];
        if (field === "statement" || field === "title") y[field] = v;
        else y.smart[field] = v;
        if (field !== "title") y.confirmed = false;
        y.updatedAt = now();
      });
    }
    return (
      <>
        <div className="kicker">
          {t.workshop} · {t[st]}
        </div>
        <h1 tabIndex={-1}>{d.label || area}</h1>
        <p className="quote">{d.aspiration || a.focalAspiration}</p>
        <details>
          <summary>{goal}</summary>
          <p>{a.focalAspiration}</p>
        </details>
        {reviewState(pos)}
        <h2>{pr ? t.actQ : t.action}</h2>
        <p className="muted">{t.control}</p>
        <details>
          <summary>{t.suggestions}</summary>
          <p>{pr ? t.actQEx : t.actionEx}</p>
        </details>
        {pr && (
          <button
            className="link"
            onClick={() =>
              document
                .getElementById("writing")
                ?.querySelector("textarea")
                ?.focus()
            }
          >
            {t.quick} ↓
          </button>
        )}
        {smart.map((key, i) => (
          <Field
            key={key}
            label={
              "SMART"[i] +
              " · " +
              (pr && key === "relevant" ? t.areaHelp : t[key])
            }
            value={x.smart[key]}
            set={(v) => write(key, v)}
          />
        ))}
        <div id="writing">
          <Field
            label={t.statement}
            value={x.statement}
            set={(v) => write("statement", v)}
          />
        </div>
        <Field
          label={t.title + " (" + "optional" + ")"}
          value={x.title}
          set={(v) => write("title", v)}
        />
        {(!context(a, d) || d.needsReview) && (
          <p className="review">{pr ? t.context2 : t.context}</p>
        )}
        <label>
          <input
            type="checkbox"
            disabled={!ready(a, d, x)}
            checked={st === "complete"}
            onChange={(e) =>
              update((b) => {
                const y = b.domains[pos].actions[q];
                y.confirmed = e.target.checked;
                y.needsReview = false;
                y.updatedAt = now();
              })
            }
          />
          {pr ? t.confirm2 : t.confirm}
        </label>
        {pr && (x.statement.trim() || pr.schedule[k]) && (
          <ScheduleEdit pr={pr} k={k} update={update} t={t} />
        )}
        <button className="primary wide" onClick={back}>
          {t.save}
        </button>
        {media(actionPath(pos, q), x.statement)}
        <button
          className="danger"
          onClick={() => {
            if (confirm(t.delete + " · " + t.sure)) {
              update((b) => {
                b.domains[pos].actions[q] = { ...blank(), id: x.id };
                if (b.practice) delete b.practice.schedule[k];
                detach(b, actionPath(pos, q));
              });
              setPhotos((prev) => ({ ...prev, [actionPath(pos, q)]: "" }));
              back();
            }
          }}
        >
          <Trash2 />
          {t.delete}
        </button>
      </>
    );
  }
  function screen() {
    switch (view) {
      case "home":
        return (
          <>
            {!docs.length && !loading && <Cover compact={false} />}
            <h1 className="bookTitle" tabIndex={-1}>
              {t.app.slice(0, t.app.indexOf("("))}
              <span>{t.app.slice(t.app.indexOf("("))}</span>
            </h1>
            {!docs.length && !loading && <p className="quote">{t.method}</p>}
            {docs.length > 0 && <Cover compact />}
            <div className="mapActions">
              <IconButton
                className="primary"
                label={t.new}
                disabled={loading}
                onClick={() => create()}
              >
                <FilePlus2 aria-hidden />
              </IconButton>
              <IconButton
                className="secondary"
                label={t.import}
                disabled={loading}
                onClick={() => work(importAtlas)}
              >
                <FileInput aria-hidden />
              </IconButton>
            </div>
            {docs.length > 0 && (
              <Inventory
                docs={docs}
                t={t}
                lang={lang}
                shelf={shelf}
                setShelf={(next) => work(() => storeShelf(next))}
                act={manage}
                archived={archived}
                setArchived={setArchived}
                cover={(map) => <MapCoverThumb map={map} />}
              />
            )}
            {bad.map((k) =>
              line(
                t.invalid + " · " + t.recover,
                () => work(() => io.recover(k)),
                k,
              ),
            )}
            <details>
              <summary>{t.menu}</summary>
              {line(t.legacy, () => create(true))}
            </details>
          </>
        );
      case "collision":
        return (
          pending && (
            <>
              <h1 tabIndex={-1}>{t.collision}</h1>
              {line(t.cancel, back)}
              {line(t.copy, () =>
                work(() =>
                  open(copy(pending.a), "overview", pending.blobs, true),
                ),
              )}
              {line(t.replace, () => {
                if (confirm(t.sure))
                  work(async () => {
                    const old = docs.find((doc) => doc.id === pending.a.id);
                    check(old);
                    await open(pending.a, "overview", pending.blobs, true, old);
                  });
              })}
            </>
          )
        );
      case "setup":
      case "edit":
        return setup();
      case "overview":
        return (
          <>
            <div className="split">
              <span className="kicker">{t.overview}</span>
              <div className="tools">
                <IconButton
                  label={t.mapCover}
                  onClick={() =>
                    go("media", { k: "focal", caption: a.focalAspiration })
                  }
                >
                  <ImagePlus aria-hidden />
                </IconButton>
                {switchList()}
              </div>
            </div>
            <h1 tabIndex={-1}>{a.title || (pr ? t.goal : t.focus)}</h1>
            {lastPlace && (
              <button
                className="line resumePlace"
                onClick={() => resumePlace(lastPlace)}
              >
                <Bookmark aria-hidden />
                <span>
                  {t.resumePlace}
                  <small>
                    {lastPlace.view === "diary"
                      ? new Date(
                          lastPlace.day + "T12:00:00",
                        ).toLocaleDateString(lang, { dateStyle: "long" })
                      : lastPlace.p === "C"
                        ? goal
                        : a.domains[lastPlace.p].label || lastPlace.p}
                  </small>
                </span>
                <ArrowUpRight aria-hidden />
              </button>
            )}
            {a.focalAspiration && <p className="quote">{a.focalAspiration}</p>}
            {pr?.plan.target && (
              <small>
                {new Date(pr.plan.target + "T12:00:00").toLocaleDateString(
                  lang,
                  { dateStyle: "long" },
                )}
              </small>
            )}
            {board()}
            <Stats a={a} t={t} />
            {missing && <p className="review">{t.missing}</p>}
            {counts(a).setup < total &&
              line(t.resume, () =>
                go("setup", {
                  n: steps.findIndex((_, i) => !value(a, i).trim()),
                }),
              )}
            {line(t.summary, () => go("summary"))}
            {line(t.sheet, () => go("sheet"))}
          </>
        );
      case "summary":
        return (
          <>
            <h1 tabIndex={-1}>{t.summary}</h1>
            {board(undefined, true)}
            <button className="wide primary" onClick={() => tab("overview")}>
              {t.open}
            </button>
            {pr && line(t.plan, () => go("plan"))}
            {steps
              .slice(0, total)
              .map((s, i) =>
                line(
                  (s.p === "C" ? goal : i <= 8 ? area : t.state) +
                    " · " +
                    s.p +
                    "\n" +
                    (value(a, i) || "—"),
                  () => go("edit", { n: i }),
                  String(i),
                ),
              )}
            {P.map((pos) => (
              <React.Fragment key={pos}>
                {reviewState(pos)}
                {P.map((local) => {
                  const d = a.domains[pos],
                    x = d.actions[local];
                  return status(a, d, x) === "review"
                    ? line(
                        t.review + " · " + d.label + "\n" + x.statement,
                        () => go("action", { p: pos, q: local }),
                        local,
                      )
                    : null;
                })}
              </React.Fragment>
            ))}
          </>
        );
      case "panel": {
        const d = p === "C" ? null : a.domains[p];
        return (
          <>
            <div className="split">
              <span className="kicker">{d ? area : goal}</span>
              {switchList()}
            </div>
            <h1 tabIndex={-1}>{d ? d.label || area : goal}</h1>
            <p className="quote">
              {d ? d.aspiration || (!pr ? t.state : "") : a.focalAspiration}
            </p>
            {board(p)}
            {p !== "C" && reviewState(p)}
            {line(
              d ? (pr ? t.areaEdit : t.editDomain) : t.edit + " · " + goal,
              () => go("edit", { n: p === "C" ? 0 : 1 + P.indexOf(p) }),
            )}
            {d && p !== "C" && (
              <small>
                {t.actions} {counts(a, p).complete}/8
              </small>
            )}
          </>
        );
      }
      case "action":
        return composer(p as Pos);
      case "media":
        return (
          <Media
            a={a}
            k={page.k!}
            t={t}
            blobs={blobs}
            caption={page.caption || ""}
            illustrations={page.k === "focal" ? covers : undefined}
            fallback={page.k === "focal" ? automaticCover(a.id) : undefined}
            fail={fail}
            finish={(v, c, alt, s) =>
              work(async () => {
                const b = clone(a),
                  data = { ...blobs };
                if (v && c && s) {
                  attach(b, page.k!, v, c, alt || "");
                  data[v.sha256] = s;
                } else detach(b, page.k!);
                b.updatedAt = now();
                const thumbs = await thumbnails(b, data);
                await save(b, v && s ? { [v.sha256]: s } : {});
                setBlobs(data);
                setPhotos(thumbs);
                assign(b);
                lock.current = false;
                back();
              })
            }
          />
        );
      case "plan":
      case "self":
      case "diary":
      case "routines":
        return (
          <>
            <div className="kicker">Harada · {title}</div>
            <h1 tabIndex={-1}>{t[view]}</h1>
            <PracticePage
              a={a}
              t={t}
              update={update}
              view={view}
              day={day}
              setDay={setDay}
              go={go}
              open={(p, q) => go("action", { p, q })}
            />
          </>
        );
      case "menu":
        return (
          <>
            <h1 tabIndex={-1}>{t.menu}</h1>
            <Field
              label={t.rename}
              value={a.title}
              set={(v) => update((b) => (b.title = v))}
            />
            {line(t.home, () => move([{ view: "home" }]))}
            {line(t.overview, () => tab("overview"))}
            {line(t.summary, () => go("summary"))}
            {pr && line(t.self, () => go("self"))}
            {pr && line(t.routines, () => go("routines"))}
            {line(t.sheet, () => go("sheet"))}
            {line(t.export, () => go("export"))}
            {line(t.duplicate, () => work(() => duplicateMap(a)))}
            <label>
              <input
                type="checkbox"
                checked={reduced}
                onChange={(e) => {
                  setReduced(e.target.checked);
                  preference("motion", e.target.checked ? "1" : "0");
                }}
              />
              {t.reduced}
            </label>
            <button
              className="danger wide"
              onClick={() => {
                if (confirm(t.mapDelete + "\n" + title))
                  work(async () => {
                    await removeMap(a.id);
                    lock.current = false;
                    move([{ view: "home" }]);
                  });
              }}
            >
              <Trash2 />
              {t.delete}
            </button>
          </>
        );
      case "sheet":
        return (
          <>
            <h1 tabIndex={-1}>{t.sheet}</h1>
            <div className="tools">
              {switchList()}
              <button onClick={() => setFit(!fit)}>
                {fit ? t.zoom : t.fit}
              </button>
            </div>
            {!list && (
              <div className="scroll">
                <div className="sheet" style={{ width: fit ? "100%" : "300%" }}>
                  {grid(a).map(({ k, v, q }, i) => (
                    <div
                      key={k}
                      className={
                        (q === "C" ? "mid " : "") +
                        (Math.floor(i / 9) % 3 === 2 ? "edge" : "")
                      }
                    >
                      {v}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {details(a, t).map((r, i) => (
              <div className="line" key={i}>
                <small>{r.title}</small>
                <p>{r.text}</p>
              </div>
            ))}
          </>
        );
      case "export":
        return (
          <>
            <h1 tabIndex={-1}>{t.export}</h1>
            {line(t.bundle + " · .atlas", () => send("atlas"))}
            <p className="muted">{t.json}</p>
            {line("JSON", () => send("json"))}
            {line("Markdown", () => send("md"))}
            <h2>HTML</h2>
            <select
              aria-label={t.format}
              value={paper}
              onChange={(e) => setPaper(e.target.value)}
            >
              <option>A4</option>
              <option>A3</option>
            </select>
            <label>
              <input
                type="checkbox"
                checked={include}
                onChange={(e) => setInclude(e.target.checked)}
              />
              {t.bundle}
            </label>
            {line("HTML · " + (include ? t.bundle : t.text), () =>
              send("html"),
            )}
            {io.native && line(t.print, () => send("print"))}
          </>
        );
    }
  }
  const home = view === "home" || view === "collision";
  return (
    <>
      <header>
        <div className="bar">
          {(view !== "home" || forwardPages.length > 0) && (
            <div className="historyControls">
              <IconButton
                label={t.back}
                disabled={stack.length < 2 || saving}
                onClick={back}
              >
                <ArrowLeft aria-hidden />
              </IconButton>
              <IconButton
                label={t.forward}
                disabled={!forwardPages.length || saving}
                onClick={forward}
              >
                <ArrowRight aria-hidden />
              </IconButton>
            </div>
          )}
          {home ? (
            <div className="brand">{docs.length ? t.home : "64 Chambers"}</div>
          ) : (
            <button
              className="mapSwitch"
              onClick={showMapPicker}
              aria-haspopup="dialog"
              aria-label={t.switchMap + " · " + title}
            >
              <img
                src={photos.focal || automaticCover(a.id)}
                className="mapHeaderCover"
                alt=""
              />
              <strong>{title}</strong>
              <ChevronDown aria-hidden />
            </button>
          )}
          {(["en", "de"] as const).map((code) => (
            <button
              key={code}
              aria-pressed={lang === code}
              className={"lang " + (lang === code ? "on" : "")}
              onClick={() => {
                setLang(code);
                preference("lang", code);
              }}
            >
              {code.toUpperCase()}
            </button>
          ))}
          {!home && (
            <IconButton
              label={t.menu}
              onClick={() => (view === "menu" ? back() : go("menu"))}
            >
              <Ellipsis aria-hidden />
            </IconButton>
          )}
        </div>
        {error && (
          <div role="alert" className="bad">
            {t[error]}{" "}
            <button
              onClick={() => {
                if (dirty.current)
                  work(async () => {
                    await save(a);
                    dirty.current = false;
                  });
                else setError(null);
              }}
            >
              {dirty.current ? t.retry : "OK"}
            </button>
          </div>
        )}
        {(saving || loading) && <small role="status">{t.loading}</small>}
      </header>
      <MapPicker
        dialog={picker}
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        docs={docs}
        currentId={a.id}
        shelf={shelf}
        recentIds={recentIds}
        t={t}
        open={(id) => manage(id, "open")}
        home={() => move([{ view: "home" }])}
      />
      <main key={a.id + view + (page.n ?? "") + (page.p ?? "")} inert={saving}>
        {screen()}
      </main>
      {["overview", "panel", "plan", "diary", "sheet", "routines"].includes(
        view,
      ) && (
        <nav aria-label={t.navigation}>
          {(
            [
              "overview",
              ...(pr ? (["plan", "diary"] as const) : []),
              "sheet",
              "export",
            ] as const
          ).map((v) => {
            const Icon = {
              overview: Grid3X3,
              plan: NotebookPen,
              diary: CalendarDays,
              sheet: FileText,
              export: Upload,
            }[v];
            const label = {
              overview: t.overview,
              plan: t.planTab,
              diary: t.diaryTab,
              sheet: t.sheetTab,
              export: t.export,
            }[v];
            const active =
              view === v ||
              (view === "panel" && v === "overview") ||
              (view === "routines" && v === "diary");
            return (
              <IconButton
                key={v}
                label={label}
                aria-current={active ? "page" : undefined}
                className={active ? "on" : ""}
                onClick={() => {
                  if (view !== v) go(v);
                }}
              >
                <Icon aria-hidden />
              </IconButton>
            );
          })}
        </nav>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
