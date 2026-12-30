import React, { useState } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { Asset, Atlas, check, Copy, Crop, id, Ref } from "./model";
import { base64, binary, Blobs, dimensions, hash } from "./archive";
import { pick } from "./io";
export function detach(a: Atlas, key: string) {
  const m = a.media;
  if (!m) return;
  delete m.cellImages[key];
  const used = new Set(Object.values(m.cellImages).map((i) => i.assetId));
  for (const k of Object.keys(m.assets)) if (!used.has(k)) delete m.assets[k];
}
export function attach(
  a: Atlas,
  k: string,
  v: Asset,
  crop: Crop,
  altText: string,
) {
  const m = (a.media ??= { assets: {}, cellImages: {} });
  const assetId =
    Object.keys(m.assets).find((k) => m.assets[k].sha256 === v.sha256) || id();
  detach(a, k);
  m.assets[assetId] = v;
  m.cellImages[k] = { crop, assetId, altText };
}
export async function renderPhoto(
  s: string,
  mime: string,
  c?: Crop,
  size = 512,
) {
  const img = new Image();
  img.src = "data:" + mime + ";base64," + s;
  await img.decode();
  const w = img.naturalWidth,
    h = img.naturalHeight;
  check(w * h <= 40000000, "size");
  const canvas = document.createElement("canvas"),
    sw = c ? c.width * w : w,
    sh = c ? c.height * h : h;
  canvas.width = c ? size : w;
  canvas.height = c ? size : h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const length = Math.min(sw, sh);
  ctx.drawImage(
    img,
    c ? c.x * w + (sw - length) / 2 : 0,
    c ? c.y * h + (sh - length) / 2 : 0,
    c ? length : w,
    c ? length : h,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  const out = canvas.toDataURL("image/jpeg", 0.9);
  check(out.startsWith("data:image/jpeg"));
  canvas.width = 0;
  img.src = "";
  return out;
}
export async function thumbnails(a: Atlas, blobs: Blobs) {
  const result: Blobs = {};
  for (const [k, i] of Object.entries(a.media?.cellImages || {})) {
    const v = a.media!.assets[i.assetId],
      s = blobs[v.sha256];
    if (s) result[k] = await renderPhoto(s, v.mimeType, i.crop);
  }
  return result;
}
function square(v: Asset, z: number, x: number, y: number) {
  const l = Math.min(v.width, v.height) / z,
    w = l / v.width,
    h = l / v.height;
  return { x: x * (1 - w), y: y * (1 - h), width: w, height: h };
}
export function Media({
  a,
  k,
  t,
  blobs,
  caption,
  illustrations,
  fallback,
  finish,
  fail,
}: {
  a: Atlas;
  k: string;
  t: Copy;
  blobs: Blobs;
  caption: string;
  illustrations?: ReadonlyArray<{ label: keyof Copy; src: string }>;
  fallback?: string;
  finish: (v?: Asset, c?: Crop, alt?: string, s?: string) => void;
  fail: (e: unknown) => void;
}) {
  const ref: Ref | undefined = a.media?.cellImages[k],
    old = ref && a.media!.assets[ref.assetId];
  const [v, setV] = useState(old),
    [s, setS] = useState(old && blobs[old.sha256]),
    [alt, setAlt] = useState(ref?.altText || "");
  const [crop, setCrop] = useState(ref?.crop);
  const [busy, setBusy] = useState(false);
  const [illustration, setIllustration] = useState<string>();
  const currentCover = s ? "data:" + v?.mimeType + ";base64," + s : fallback;
  function saveIllustration(src: string) {
    const data = src.slice(src.indexOf(",") + 1);
    const bytes = binary(data);
    const asset = {
      ...dimensions(bytes),
      byteLength: bytes.length,
      sha256: hash(bytes),
    };
    if (
      !old ||
      old.sha256 === asset.sha256 ||
      confirm(t.change + " · " + t.sure)
    )
      finish(asset, { x: 0, y: 0, width: 1, height: 1 }, "", data);
  }
  async function choose(kind: "choose" | "camera") {
    setBusy(true);
    try {
      const b = await pick(kind);
      if (!b) return;
      const { mimeType } = dimensions(b, false);
      const data = (await renderPhoto(base64(b), mimeType)).split(",")[1],
        bytes = binary(data);
      const asset = {
        ...dimensions(bytes),
        byteLength: bytes.length,
        sha256: hash(bytes),
      };
      setIllustration(undefined);
      setV(asset);
      setS(data);
      setCrop(square(asset, 1, 0.5, 0.5));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  const z =
      v && crop
        ? Math.min(v.width, v.height) /
          Math.min(crop.width * v.width, crop.height * v.height)
        : 1,
    x = crop && crop.width < 1 ? crop.x / (1 - crop.width) : 0.5,
    y = crop && crop.height < 1 ? crop.y / (1 - crop.height) : 0.5;
  return (
    <>
      <h1>{illustrations ? t.mapCover : ref ? t.change : t.add}</h1>
      {illustrations && (
        <section>
          {(illustration || !s) && (
            <div className="coverPreview">
              <img src={illustration || fallback} alt="" />
            </div>
          )}
          <h2>{t.coverLibrary}</h2>
          <div className="coverLibrary">
            {illustrations.map(({ label, src }) => (
              <button
                key={label}
                type="button"
                aria-label={t[label]}
                title={t[label]}
                aria-pressed={src === (illustration || currentCover)}
                disabled={busy}
                onClick={() => setIllustration(src)}
              >
                <img src={src} alt="" />
              </button>
            ))}
          </div>
          {illustration && (
            <button
              className="primary wide"
              onClick={() => saveIllustration(illustration)}
            >
              {t.save}
            </button>
          )}
        </section>
      )}
      <div className="row">
        <button
          disabled={busy}
          className="secondary"
          onClick={() => choose("choose")}
        >
          <ImagePlus />
          {t.choose}
        </button>
        <button
          disabled={busy}
          className="secondary"
          onClick={() => choose("camera")}
        >
          <Camera />
          {t.camera}
        </button>
      </div>
      {busy && t.loading}
      {!illustration && v && s && crop ? (
        <>
          <div className="preview">
            <img
              alt={alt}
              src={"data:" + v.mimeType + ";base64," + s}
              style={{
                width: 100 / crop.width + "%",
                height: 100 / crop.height + "%",
                left: (-100 * crop.x) / crop.width + "%",
                top: (-100 * crop.y) / crop.height + "%",
              }}
            />
            <span>{caption}</span>
          </div>
          {[t.zoom, t.crop + " ↔", t.crop + " ↕"].map((label, i) => (
            <label className="rate" key={label}>
              {label}
              <input
                style={{ width: "66%", minHeight: 44, background: "none" }}
                type="range"
                min={i ? 0 : 1}
                max={i ? 1 : 6}
                step=".001"
                value={[z, x, y][i]}
                onChange={(e) => {
                  const n = +e.target.value;
                  setCrop(
                    square(
                      v,
                      i === 0 ? n : z,
                      i === 1 ? n : x,
                      i === 2 ? n : y,
                    ),
                  );
                }}
              />
            </label>
          ))}
          <label>
            {t.alt}
            <textarea value={alt} onChange={(e) => setAlt(e.target.value)} />
          </label>
          <button
            className="primary wide"
            disabled={busy}
            onClick={() => {
              if (
                !old ||
                old.sha256 === v.sha256 ||
                confirm(t.change + " · " + t.sure)
              )
                finish(v, crop, alt, s);
            }}
          >
            {t.save}
          </button>
        </>
      ) : (
        !illustration && old && !s && <p>{t.missing}</p>
      )}
      {old && (
        <button
          className="danger"
          onClick={() => {
            if (confirm(t.remove + " · " + t.sure)) finish();
          }}
        >
          <Trash2 />
          {illustrations ? t.autoCover : t.remove}
        </button>
      )}
    </>
  );
}
