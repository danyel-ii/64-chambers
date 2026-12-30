import React, { useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowDownAZ,
  Clock3,
  Copy as Duplicate,
  Ellipsis,
  Image,
  Pin,
  PinOff,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { type Atlas, type Copy, counts, limit } from "./model";
import { IconButton } from "./icon-button";

export type Shelf = {
  order: "recent" | "alphabetical";
  items: Record<string, "pinned" | "archived">;
};
export type Operation =
  "open" | "export" | "duplicate" | "delete" | "rename" | "cover";

export function readShelf(raw: string | null): Shelf {
  const shelf: Shelf = { order: "recent", items: {} };
  try {
    const data = JSON.parse(raw || "{}");
    if (data?.order === "alphabetical") shelf.order = data.order;
    for (const [id, state] of Object.entries(data?.items || {})) {
      if (
        /^[a-f0-9-]{36}$/i.test(id) &&
        (state === "pinned" || state === "archived")
      )
        shelf.items[id] = state;
    }
  } catch {
    /* A broken preference must not hide a saved map. */
  }
  return shelf;
}
export function displayName(doc: Atlas, t: Copy) {
  return doc.title.trim() || doc.focalAspiration.trim() || t.untitled;
}
export function visibleMaps(
  docs: Atlas[],
  shelf: Shelf,
  archived: boolean,
  query: string,
  lang: string,
  t: Copy,
) {
  const fold = (v: string) =>
    v.normalize("NFKC").toLocaleLowerCase(lang).replaceAll("ß", "ss");
  const search = fold(query.trim());
  const pin = (d: Atlas) => Number(shelf.items[d.id] === "pinned");
  const collator = new Intl.Collator(lang, {
    numeric: true,
    sensitivity: "base",
  });
  return docs
    .filter(
      (d) =>
        (shelf.items[d.id] === "archived") === archived &&
        (!search ||
          fold(displayName(d, t)).includes(search) ||
          fold(d.focalAspiration).includes(search)),
    )
    .sort(
      (a, b) =>
        pin(b) - pin(a) ||
        (shelf.order === "alphabetical"
          ? collator.compare(displayName(a, t), displayName(b, t))
          : 0) ||
        Date.parse(b.updatedAt) - Date.parse(a.updatedAt) ||
        a.id.localeCompare(b.id),
    );
}

export function Inventory({
  docs,
  shelf,
  setShelf,
  t,
  lang,
  act,
  archived,
  setArchived,
  cover,
}: {
  docs: Atlas[];
  shelf: Shelf;
  setShelf: (s: Shelf) => void;
  t: Copy;
  lang: string;
  act: (id: string, op: Operation, name?: string) => void;
  archived: boolean;
  setArchived: (v: boolean) => void;
  cover: (map: Atlas) => React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [selected, select] = useState<Atlas | null>(null);
  const [name, setName] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const maps = visibleMaps(docs, shelf, archived, query, lang, t);
  const archiveCount = docs.filter(
    (d) => shelf.items[d.id] === "archived",
  ).length;
  const pinned = selected && shelf.items[selected.id] === "pinned";
  function close() {
    dialog.current?.close();
    select(null);
  }
  function updateState(state?: "pinned" | "archived") {
    if (!selected) return;
    const items = { ...shelf.items };
    if (state) items[selected.id] = state;
    else delete items[selected.id];
    setShelf({ ...shelf, items });
    close();
  }
  function action(op: Operation) {
    if (!selected) return;
    if (
      op === "delete" &&
      !confirm(t.mapDelete + "\n" + displayName(selected, t))
    )
      return;
    act(selected.id, op, name);
    if (op === "rename" || op === "duplicate") setQuery("");
    close();
  }
  return (
    <section className="inventory" aria-label={t.home}>
      <div className="shelfTabs">
        <button aria-pressed={!archived} onClick={() => setArchived(false)}>
          {t.activeMaps} <span>{docs.length - archiveCount}</span>
        </button>
        <button aria-pressed={archived} onClick={() => setArchived(true)}>
          {t.archivedMaps} <span>{archiveCount}</span>
        </button>
        <label className="sortMaps" title={t.sortMaps}>
          {shelf.order === "recent" ? <Clock3 /> : <ArrowDownAZ />}
          <span>{shelf.order === "recent" ? t.recent : "A–Z"}</span>
          <select
            aria-label={t.sortMaps}
            value={shelf.order}
            onChange={(e) =>
              setShelf({ ...shelf, order: e.target.value as Shelf["order"] })
            }
          >
            <option value="recent">{t.recent}</option>
            <option value="alphabetical">{t.alphabetical}</option>
          </select>
        </label>
      </div>
      <div className="mapSearch">
        <Search />
        <input
          autoComplete="off"
          type="search"
          aria-label={t.findMap}
          placeholder={t.findMap}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button aria-label={t.clearSearch} onClick={() => setQuery("")}>
            <X />
          </button>
        )}
      </div>
      <div aria-live="polite">
        {!maps.length && (
          <p className="muted">
            {query.trim() ? t.noMatches : archived ? t.noArchived : t.noActive}
          </p>
        )}
        {maps.map((d) => {
          const name = displayName(d, t),
            c = counts(d),
            isPinned = shelf.items[d.id] === "pinned";
          return (
            <div key={d.id} className="mapRow">
              <button
                className="mapOpen"
                data-focus={d.id}
                onClick={() => act(d.id, "open")}
              >
                {cover(d)}
                <span className="mapText">
                  <b>
                    {isPinned && <Pin className="pin" aria-label={t.pinMap} />}
                    {name}
                  </b>
                  {d.title.trim() &&
                    d.focalAspiration.trim() &&
                    d.focalAspiration.trim() !== name && (
                      <span className="mapGoal">{d.focalAspiration}</span>
                    )}
                  <small>
                    {t.setup} {c.setup}/{limit(d)} · {t.actions} {c.complete}/64
                  </small>
                </span>
                <time dateTime={d.updatedAt}>
                  {new Date(d.updatedAt).toLocaleDateString(lang, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>
              </button>
              <IconButton
                className="mapMore"
                label={t.manageMap + " · " + name}
                onClick={() => {
                  select(d);
                  setName(d.title);
                  dialog.current?.showModal();
                }}
              >
                <Ellipsis aria-hidden />
              </IconButton>
            </div>
          );
        })}
      </div>
      <dialog
        ref={dialog}
        className="mapDialog"
        aria-labelledby="manageTitle"
        onClose={() => select(null)}
      >
        {selected && (
          <>
            <div className="split">
              <strong className="kicker" id="manageTitle">
                {t.manageMap}
              </strong>
              <IconButton label={t.cancel} onClick={close}>
                <X aria-hidden />
              </IconButton>
            </div>
            <h2>{displayName(selected, t)}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                action("rename");
              }}
            >
              <label htmlFor="rename">{t.rename}</label>
              <div className="renameLine">
                <input
                  id="rename"
                  placeholder={t.mapHint}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <button className="primary" disabled={name === selected.title}>
                  {t.save}
                </button>
              </div>
            </form>
            {!archived && (
              <button
                className="line"
                onClick={() => updateState(pinned ? undefined : "pinned")}
              >
                {pinned ? t.unpinMap : t.pinMap}
                {pinned ? <PinOff /> : <Pin />}
              </button>
            )}
            <button className="line" onClick={() => action("cover")}>
              {t.mapCover}
              <Image />
            </button>
            <button className="line" onClick={() => action("duplicate")}>
              {t.duplicate}
              <Duplicate />
            </button>
            <button className="line" onClick={() => action("export")}>
              {t.export}
              <Upload />
            </button>
            <button
              className="line"
              onClick={() => updateState(archived ? undefined : "archived")}
            >
              {archived ? t.restoreMap : t.archiveMap}
              {archived ? <ArchiveRestore /> : <Archive />}
            </button>
            <button className="line danger" onClick={() => action("delete")}>
              {t.delete}
              <Trash2 />
            </button>
          </>
        )}
      </dialog>
    </section>
  );
}
