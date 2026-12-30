import { zipSync } from "fflate";
import { Inflate } from "pako";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";
import { Atlas, Asset, MB, check, parse } from "./model";
export const hash = (b: Uint8Array) => bytesToHex(sha256(b));
export const encode = (v: string) => new TextEncoder().encode(v);
export const decode = (b: Uint8Array) =>
  new TextDecoder("utf-8", { fatal: true }).decode(b);
export function base64(b: Uint8Array) {
  let s = "";
  for (let i = 0; i < b.length; i += 24576)
    s += btoa(String.fromCharCode(...b.subarray(i, i + 24576)));
  return s;
}
export function binary(s: string) {
  const str = atob(s),
    b = new Uint8Array(str.length);
  for (let i = 0; i < b.length; i++) b[i] = str.charCodeAt(i);
  return b;
}
export function dimensions(b: Uint8Array, safe = true) {
  const d = new DataView(b.buffer, b.byteOffset, b.length),
    u = (i: number) => d.getUint16(i),
    l = (i: number) => d.getUint32(i),
    str = (i: number) => String.fromCharCode(...b.slice(i, i + 4));
  let width = 0,
    height = 0,
    mimeType = "";
  if (u(0) === 0xffd8) {
    mimeType = "image/jpeg";
    for (let i = 2; i < b.length;) {
      check(b[i++] === 255);
      while (b[i] === 255) i++;
      const t = b[i++];
      if (t === 218) break;
      const n = u(i);
      check(n >= 2 && i + n <= b.length);
      if (safe) check(t !== 225 && t !== 237 && t !== 254);
      if ([192, 193, 194].includes(t)) {
        height = u(i + 3);
        width = u(i + 5);
      }
      i += n;
    }
  } else if (l(0) === 0x89504e47 && l(4) === 0x0d0a1a0a && str(12) === "IHDR") {
    mimeType = "image/png";
    width = l(16);
    height = l(20);
    for (let i = 8; i < b.length; i += 12 + l(i))
      if (safe)
        check(!["eXIf", "iTXt", "tEXt", "zTXt", "acTL"].includes(str(i + 4)));
  } else if (str(0) === "RIFF" && str(8) === "WEBP") {
    mimeType = "image/webp";
    const le = (i: number) => b[i] + 256 * b[i + 1] + 65536 * b[i + 2];
    for (let i = 12; i < b.length;) {
      const t = str(i),
        n = d.getUint32(i + 4, true);
      if (safe) check(!["EXIF", "XMP ", "ANIM"].includes(t));
      if (t === "VP8X") {
        width = 1 + le(i + 12);
        height = 1 + le(i + 15);
      }
      if (t === "VP8 ") {
        width = d.getUint16(i + 14, true) & 16383;
        height = d.getUint16(i + 16, true) & 16383;
      }
      if (t === "VP8L") {
        const wh = d.getUint32(i + 9, true);
        width = 1 + (wh & 16383);
        height = 1 + ((wh >>> 14) & 16383);
      }
      i += 8 + n + (n % 2);
    }
  }
  check(width && height);
  check(width * height <= 40000000 && b.length <= 15 * MB, "size");
  return { width, height, mimeType };
}
export async function verify(b: Uint8Array, v: Asset) {
  const dim = dimensions(b);
  check(
    b.length === v.byteLength &&
      hash(b) === v.sha256 &&
      dim.width === v.width &&
      dim.height === v.height &&
      dim.mimeType === v.mimeType,
  );
  const img = new Image();
  img.src = "data:" + v.mimeType + ";base64," + base64(b);
  await img.decode();
  check(img.naturalWidth === v.width && img.naturalHeight === v.height);
  img.src = "";
}
function entries(a: Atlas) {
  return Object.entries(a.media?.assets || {}).map(([k, v]) => ({
    name:
      "media/" +
      k +
      "." +
      (v.mimeType === "image/jpeg" ? "jpg" : v.mimeType.slice(6)),
    v,
  }));
}
export type Blobs = Record<string, string>;
export async function pack(a: Atlas, blobs: Blobs) {
  const files: Record<string, Uint8Array> = {
    "atlas.json": encode(JSON.stringify(a)),
  };
  let total = files["atlas.json"].length;
  for (const { name, v } of entries(a)) {
    check(blobs[v.sha256], "missing");
    total += v.byteLength;
    check(total <= 100 * MB);
    const b = binary(blobs[v.sha256]);
    await verify(b, v);
    files[name] = b;
  }
  const z = zipSync(files, { level: 0 });
  check(z.length <= 100 * MB);
  return z;
}
const table = Array.from({ length: 256 }, (_, c) => {
  for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc(b: Uint8Array) {
  let c = -1;
  for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
function inflate(b: Uint8Array, size: number) {
  const out = new Uint8Array(size),
    stream = new Inflate({ raw: true, chunkSize: 32768 });
  let pos = 0;
  stream.onData = (chunk) => {
    check(chunk instanceof Uint8Array);
    check(pos + chunk.length <= size);
    out.set(chunk as Uint8Array, pos);
    pos += chunk.length;
  };
  check(stream.push(b, true) && !stream.err && pos === size);
  return out;
}
export async function unpack(b: Uint8Array) {
  const d = new DataView(b.buffer, b.byteOffset, b.length),
    u = (i: number) => d.getUint16(i, true),
    l = (i: number) => d.getUint32(i, true);
  const end = b.length - 22,
    start = l(end + 16),
    n = u(end + 10);
  check(
    b.length <= 100 * MB &&
      l(end) === 0x06054b50 &&
      !l(end + 4) &&
      !u(end + 20) &&
      n === u(end + 8) &&
      n >= 1 &&
      n <= 82 &&
      start + l(end + 12) === end,
  );
  const files = new Map<string, () => Uint8Array>();
  let i = start,
    total = 0;
  const ranges: number[][] = [];
  for (let j = 0; j < n; j++) {
    check(l(i) === 0x02014b50);
    const flags = u(i + 8),
      method = u(i + 10),
      sum = l(i + 16),
      len = l(i + 20),
      size = l(i + 24),
      attrs = l(i + 38),
      offset = l(i + 42);
    const name = decode(b.subarray(i + 46, i + 46 + u(i + 28)));
    total += size;
    check(
      !files.has(name) &&
        !(flags & ~2048) &&
        [0, 8].includes(method) &&
        !(attrs & 24) &&
        [0, 8].includes(attrs >>> 28) &&
        size <= (name === "atlas.json" ? 5 : 15) * MB &&
        total <= 200 * MB,
    );
    check(
      l(offset) === 0x04034b50 &&
        u(offset + 6) === flags &&
        u(offset + 8) === method &&
        l(offset + 14) === sum &&
        l(offset + 18) === len &&
        l(offset + 22) === size,
    );
    const data = offset + 30 + u(offset + 26) + u(offset + 28);
    check(
      decode(b.subarray(offset + 30, offset + 30 + u(offset + 26))) === name &&
        data + len <= start,
    );
    ranges.push([offset, data + len]);
    files.set(name, () => {
      const raw = b.subarray(data, data + len),
        bytes = method === 0 ? raw : inflate(raw, size);
      check(bytes.length === size && crc(bytes) === sum);
      return bytes;
    });
    i += 46 + u(i + 28) + u(i + 30) + u(i + 32);
  }
  let cursor = 0;
  for (const [from, to] of ranges.sort((a, b) => a[0] - b[0])) {
    check(cursor === from);
    cursor = to;
  }
  check(cursor === start && i === end && files.has("atlas.json"));
  const a = parse(decode(files.get("atlas.json")!())),
    blobs: Blobs = {};
  check(files.size === entries(a).length + 1);
  for (const { name, v } of entries(a)) {
    const read = files.get(name);
    check(read);
    const bytes = read();
    await verify(bytes, v);
    blobs[v.sha256] = base64(bytes);
  }
  return { a, blobs };
}
