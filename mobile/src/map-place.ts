import { all, type Slot } from "./model";

export type MapPlace =
  { view: "panel"; p: Slot } | { view: "diary"; day: string };

export function readMapPlace(
  raw: string | null,
  hasDiary: boolean,
): MapPlace | undefined {
  try {
    const place = JSON.parse(raw || "null");
    if (place?.view === "panel" && all.includes(place.p)) {
      return { view: "panel", p: place.p };
    }
    if (
      hasDiary &&
      place?.view === "diary" &&
      typeof place.day === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(place.day) &&
      new Date(place.day).toISOString().slice(0, 10) === place.day
    ) {
      return { view: "diary", day: place.day };
    }
  } catch {
    // Invalid local navigation state does not affect the map.
  }
}
