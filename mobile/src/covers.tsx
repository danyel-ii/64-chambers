import React, { useEffect, useState } from "react";
import horizon from "../assets/covers/horizon.jpg";
import orbit from "../assets/covers/orbit.jpg";
import stairs from "../assets/covers/stairs.jpg";
import threads from "../assets/covers/threads.jpg";
import lattice from "../assets/covers/lattice.jpg";
import portal from "../assets/covers/portal.jpg";
import contour from "../assets/covers/contour.jpg";
import type { Atlas } from "./model";
import { read } from "./io";
import { renderPhoto } from "./media";

export const covers = [
  { label: "coverHorizon", src: horizon },
  { label: "coverOrbit", src: orbit },
  { label: "coverStairs", src: stairs },
  { label: "coverThreads", src: threads },
  { label: "coverLattice", src: lattice },
  { label: "coverPortal", src: portal },
  { label: "coverContour", src: contour },
] as const;

export function automaticCover(id: string) {
  return covers[parseInt(id.slice(0, 8), 16) % covers.length].src;
}

export function MapCoverThumb({ map }: { map: Atlas }) {
  const ref = map.media?.cellImages.focal;
  const asset = ref && map.media?.assets[ref.assetId];
  const crop = ref?.crop;
  const cropKey = crop && [crop.x, crop.y, crop.width, crop.height].join(",");
  const key = asset && asset.sha256 + "/" + cropKey;
  const [photo, setPhoto] = useState<{ key: string; src: string }>();

  useEffect(() => {
    if (!asset || !crop || !key) return;
    let active = true;
    async function load() {
      const bytes = await read("asset/" + asset!.sha256);
      if (!bytes || !active) return;
      const src = await renderPhoto(bytes, asset!.mimeType, crop, 112);
      if (active) setPhoto({ key: key!, src });
    }
    void load().catch(() => {
      // Keep the illustration when a referenced photo cannot be decoded.
    });
    return () => {
      active = false;
    };
  }, [key]); // The key describes the image bytes and the entire crop.

  return (
    <img
      className="mapCoverThumb"
      alt=""
      loading="lazy"
      src={photo && photo.key === key ? photo.src : automaticCover(map.id)}
    />
  );
}
