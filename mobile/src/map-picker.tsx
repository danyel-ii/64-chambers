import React from "react";
import { ArrowUpRight, Library, X } from "lucide-react";
import { displayName, type Shelf } from "./inventory";
import { type Atlas, type Copy } from "./model";
import { MapCoverThumb } from "./covers";
import { IconButton } from "./icon-button";

export function MapPicker({
  dialog,
  visible,
  onClose,
  docs,
  currentId,
  shelf,
  recentIds,
  t,
  open,
  home,
}: {
  dialog: React.RefObject<HTMLDialogElement | null>;
  visible: boolean;
  onClose: () => void;
  docs: Atlas[];
  currentId: string;
  shelf: Shelf;
  recentIds: string[];
  t: Copy;
  open: (id: string) => void;
  home: () => void;
}) {
  const active = docs.filter(
    (d) => d.id !== currentId && shelf.items[d.id] !== "archived",
  );
  const pinned = active.filter((d) => shelf.items[d.id] === "pinned");
  const available = active.filter((d) => shelf.items[d.id] !== "pinned");
  const ordered = [...new Set([...recentIds, ...available.map((d) => d.id)])];
  const byId = new Map(available.map((d) => [d.id, d]));
  const recent = ordered
    .flatMap((id) => {
      const map = byId.get(id);
      return map ? [map] : [];
    })
    .slice(0, 4);
  function rows(label: string, maps: Atlas[]) {
    return (
      maps.length > 0 && (
        <section>
          <h3 className="kicker">{label}</h3>
          {maps.map((d) => (
            <button
              key={d.id}
              className="line pickerMap"
              onClick={() => {
                dialog.current?.close();
                open(d.id);
              }}
            >
              <MapCoverThumb map={d} />
              <span>{displayName(d, t)}</span>
              <ArrowUpRight aria-hidden />
            </button>
          ))}
        </section>
      )
    );
  }
  return (
    <dialog
      ref={dialog}
      className="mapDialog mapPicker"
      aria-labelledby="mapPickerTitle"
      onClose={onClose}
    >
      {visible && (
        <>
          <div className="split">
            <h2 id="mapPickerTitle">{t.switchMap}</h2>
            <IconButton
              label={t.cancel}
              onClick={() => dialog.current?.close()}
            >
              <X aria-hidden />
            </IconButton>
          </div>
          {rows(t.pinnedMaps, pinned)}
          {rows(t.recentMaps, recent)}
          <button
            className="line"
            onClick={() => {
              dialog.current?.close();
              home();
            }}
          >
            <Library aria-hidden />
            <span>{t.home}</span>
            <ArrowUpRight aria-hidden />
          </button>
        </>
      )}
    </dialog>
  );
}
