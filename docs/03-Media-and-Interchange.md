# Personal media and interchange

This companion document extends the main v1 model without changing the 81 fields.

## Storage and model

Add the following optional field to the Atlas document (absence is valid for text-only v1 files):
```ts
type MediaManifest = {
  assets: Record<string, {
    mimeType: "image/jpeg" | "image/png" | "image/webp";
    width: number;
    height: number;
    byteLength: number;
    sha256: string;
  }>;
  cellImages: Record<string, {
    assetId: string; // key in assets; UUID
    crop: { x: number; y: number; width: number; height: number };
    altText: string;
  }>;
};
```

Keys are stable semantic cell paths: focal, domain/{position}/label, domain/{position}/aspiration, domain/{position}/action/{position}; positions are NW, N, NE, W, E, SW, S, SE. Exactly 81 possible semantic paths. Only selected images have entries. All crop coordinates normalized to EXIF-oriented source dimensions in [0,1], width/height positive, rectangle fully inside source. Overview cell uses focal or its domain aspiration cover. Aspect-correct crop enforced in card preview. Keep crop independent of sanitized source asset; render square and other required sizes without stretching. Do not store device-specific absolute paths in JSON. Reordering, if later implemented, updates all affected cell media mappings atomically along with the entire domain.

Store assets in private local app storage. Import gallery files by explicitly selecting, copying and transcoding when needed (including HEIC to a supported format). Respect orientation, strip unnecessary metadata including location before retaining/exporting the sanitized copy. Preserve the full sanitized image separately from crop. No automatic uploads or analytics. Create derived thumbnails (e.g. 512px square) locally; regenerate rather than require export. A 15 MiB per-image and 40-megapixel decoded-image ceiling are suggested initial safety bounds, with clear localized errors and a downscale option. Enforce maximum archive and total expanded size separately. Deduplicate identical sanitized media by hash where practical. Delete unreferenced assets only when guaranteed not referenced by any other atlas or recovery snapshot. Test import failure and permissions denial.

## Portable format

- Plain JSON remains the lightweight text interchange; optionally retains media manifest metadata, but never claims to contain actual binary images. Warn explicitly that JSON-only exports do not include media. Import with missing referenced media remains editable and uses placeholder/icon; show missing media and allow reattachment. Offer a text-only export stripping the manifest if preferred.
- Full portable `.atlas` ZIP archives include `atlas.json` and `media/<assetId>.<ext>`; no extra executables, symlinks, device paths or nested archives. Extension derives from validated MIME. Asset IDs are UUIDs; validate before joining paths. Compute byte length and SHA-256 from sanitized asset bytes. Bundle import/export supported by both clients.
- The Python CLI accepts photos from explicitly specified local files, allowing crop configuration or default center crop; Python may use Pillow for safe decoding/transcoding and metadata stripping. Do not require Pillow for text-only commands. Add `media attach <atlas.json> --cell focal --image path.jpg`, `media remove`, and `media list` commands or equivalent interactive actions. Storage sidecar directory adjacent to the JSON is acceptable. Resolve associated assets relative to a documented portable sidecar location, never arbitrary paths from the manifest.
- The mobile app uses local file APIs and a platform photo picker, camera capture optional with permissions, crop preview, safe decoding and local thumbnails. Native APIs may be chosen for compatibility with the actual Expo SDK.
- HTML export offers optional embedded sanitized images or a text-only version. Export explicit crops and full text. Do not require network resources.

## Defensive import

Treat all inputs as untrusted data. Verify schema version, all IDs, paths, MIME signatures, image dimensions, byte counts/checksums, crop ranges and presence of referenced assets. Reject path traversal, absolute paths, duplicate names, symlinks, non-regular entries, nested archives, unexpected entries, encrypted archives, excessive files, decompression bombs and unsupported formats. Use bounded streaming extraction into staging rather than unsafe extract-all. Example initial caps: 100 MiB archive bytes, 200 MiB expanded total and at most 82 regular entries (81 media plus JSON); individual JSON remains bounded. Validate prior to commit; failed imports never modify saved state. Explicitly decide collisions via copy/replace/cancel as specified in the core brief. No automatic execution or network retrieval of embedded links.

## Localization

All media dialogs and accessibility labels support English and German: Add image / Bild hinzufügen; Choose photo / Foto auswählen; Take photo / Foto aufnehmen; Crop / Zuschneiden; Replace image / Bild ersetzen; Remove image / Bild entfernen; Missing image / Bild fehlt; Export including images / Mit Bildern exportieren; Export text only / Nur Text exportieren. User captions and alt text are never translated automatically.
