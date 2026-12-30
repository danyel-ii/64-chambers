import { get, keys, setMany, del } from "idb-keyval";
import { Atlas, check, parse, MB } from "./model";
import { base64, binary, Blobs, encode } from "./archive";
declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (s: string) => void };
    answer: (id: number, s: string | null, error?: string) => void;
    back: () => boolean;
  }
}
export const native =
  typeof window !== "undefined" && !!window.ReactNativeWebView;
let ticket = 0;
const waiting = new Map<
  number,
  { resolve: (s: string | null) => void; reject: (e: Error) => void }
>();
if (typeof window !== "undefined")
  window.answer = (id, s, error) => {
    const job = waiting.get(id);
    waiting.delete(id);
    if (error) job?.reject(Error(error));
    else job?.resolve(s);
  };
function call(op: string, data: unknown = null) {
  return new Promise<string | null>((resolve, reject) => {
    const id = ++ticket;
    waiting.set(id, { resolve, reject });
    window.ReactNativeWebView!.postMessage(JSON.stringify({ id, op, data }));
  });
}
export async function read(k: string): Promise<string | null> {
  return native ? call("read", k) : ((await get(k)) ?? null);
}
export async function write(values: Record<string, string>) {
  if (native) await call("write", values);
  else await setMany(Object.entries(values));
}
export async function remove(k: string) {
  if (native) await call("delete", k);
  else await del(k);
}
export async function library() {
  const ids: string[] = native
    ? JSON.parse((await call("keys"))!)
    : ((await keys()) as string[]);
  const docs: Atlas[] = [],
    bad: string[] = [];
  for (const k of ids.filter((k) => k.startsWith("doc/"))) {
    const raw = await read(k);
    try {
      const a = parse(raw!);
      check(k === "doc/" + a.id);
      docs.push(a);
    } catch {
      bad.push(k);
    }
  }
  return {
    docs: docs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    bad,
  };
}
export async function assets(a: Atlas) {
  const blobs: Blobs = {};
  for (const v of Object.values(a.media?.assets || {})) {
    const s = await read("asset/" + v.sha256);
    if (s) blobs[v.sha256] = s;
  }
  return blobs;
}
export async function pick(kind: "camera" | "choose" | "import") {
  if (native) {
    const s = await call(kind);
    return s ? binary(s) : null;
  }
  const file = await new Promise<File | undefined>((resolve) => {
    const el = document.createElement("input");
    el.type = "file";
    el.accept = kind === "import" ? ".json,.atlas" : "image/*";
    if (kind === "camera") el.capture = "environment";
    el.onchange = () => resolve(el.files?.[0]);
    el.oncancel = () => resolve(undefined);
    el.click();
  });
  if (!file) return null;
  check(file.size <= (kind === "import" ? 100 : 15) * MB, "size");
  return new Uint8Array(await file.arrayBuffer());
}
export async function output(name: string, bytes: Uint8Array, print = false) {
  if (native) {
    await call(print ? "print" : "share", { name, b: base64(bytes) });
    return;
  }
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(bytes)], {
      type: print ? "text/html" : "application/octet-stream",
    }),
  );
  if (print) window.open(a.href, "_blank", "noopener");
  else a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export async function recover(k: string) {
  await output("recovery.json", encode((await read(k))!));
}
