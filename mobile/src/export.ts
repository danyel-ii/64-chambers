import { Atlas, Copy, grid, smart, diary, plan, status } from "./model";
import { Blobs } from "./archive";
export function details(a: Atlas, t: Copy) {
  const rows: { k: string; title: string; text: string }[] = [];
  const add = (title: string, text: string, k = "") =>
    rows.push({ k, title, text });
  const cells = grid(a);
  for (const [i, c] of cells.entries()) {
    const { p, q, k, v } = c;
    const prefix = Math.floor(i / 9) + 1 + "." + ((i % 9) + 1) + " · ";
    if (p !== "C" && q !== "C") {
      const d = a.domains[p],
        x = d.actions[q];
      add(
        prefix + d.label + " · " + t[status(a, d, x)],
        [
          x.title,
          v,
          ...smart.map(
            (s) => x.smart[s] && s[0].toUpperCase() + " — " + x.smart[s],
          ),
        ]
          .filter(Boolean)
          .join("\n"),
        k,
      );
    } else
      add(
        prefix +
          (p === "C"
            ? q === "C"
              ? a.practice
                ? t.goal
                : t.focus
              : a.practice
                ? t.area
                : t.domain
            : a.practice
              ? t.area
              : t.state),
        [
          v,
          p !== "C" && a.practice ? a.domains[p].aspiration : "",
          p !== "C" && a.domains[p].needsReview ? t.review : "",
        ]
          .filter(Boolean)
          .join("\n"),
        k,
      );
  }
  const pr = a.practice;
  if (pr) {
    for (const k of plan) add(t[k], pr.plan[k]);
    pr.ratings.forEach((v, i) => {
      if (v) add(t.traits.split(";")[i], String(v));
    });
    for (const [k, s] of Object.entries(pr.schedule))
      add(k + " · " + t[s.mode], s.start + " " + (s.until || ""));
    for (const [day, d] of Object.entries(pr.days).sort()) {
      for (const [k, m] of Object.entries(d.marks))
        add(day + " · " + k + " · " + t[m.result], m.statement);
      for (const k of diary) add(day + " · " + t[k], d[k]);
    }
  }
  return rows;
}
export function markdown(a: Atlas, t: Copy) {
  return (
    "# " +
    a.title +
    "\n\n" +
    details(a, t)
      .map((r) => "## " + r.title + "\n\n" + r.text)
      .join("\n\n")
  );
}
const esc = (v: string) =>
  v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function html(a: Atlas, t: Copy, images: Blobs, paper: string) {
  const cells = grid(a),
    compact = cells.some((c) => c.v.length > 10 || c.v.includes("\n"));
  const table = cells
    .map(
      ({ v }, i) =>
        (i % 9 ? "" : "<tr>") +
        "<td>" +
        (compact && v ? Math.floor(i / 9) + 1 + "." + ((i % 9) + 1) : esc(v)) +
        "</td>" +
        (i % 9 === 8 ? "</tr>" : ""),
    )
    .join("");
  return (
    '<!doctype html><meta charset="utf-8"><style>@page{size:' +
    paper +
    " landscape;margin:12mm}body{font:12pt Helvetica,sans-serif;overflow-wrap:anywhere;white-space:pre-wrap}table{border-collapse:collapse;table-layout:fixed;width:100%;border:2pt solid}td{border:1px solid #999;text-align:center;height:" +
    (paper === "A4" ? 16 : 24) +
    "mm}td:nth-child(3n){border-right:2pt solid}tr:nth-child(3n) td{border-bottom:2pt solid}tr:nth-child(3n+2) td:nth-child(3n+2){font-weight:bold;outline:2pt solid;outline-offset:-2pt}h1{break-before:page}h3{break-after:avoid;border-top:1px solid;padding-top:8px}img{width:32mm}</style><table>" +
    table +
    "</table><h1>" +
    esc(a.title || t.app) +
    "</h1>" +
    details(a, t)
      .map(
        (r) =>
          "<h3>" +
          esc(r.title) +
          "</h3>" +
          (images[r.k]
            ? '<img alt="' +
              esc(a.media!.cellImages[r.k].altText) +
              '" src="' +
              images[r.k] +
              '">'
            : "") +
          "<p>" +
          esc(r.text) +
          "</p>",
      )
      .join("")
  );
}
