import base64
import io
from html import escape

from .model import SMART, P, grid, status
from .storage import collect, picture


def entries(a, t):
    ids = {
        k: f"{i + 1}.{j + 1}"
        for i, row in enumerate(grid(a))
        for j, (k, _) in enumerate(row)
    }
    yield (
        "focal",
        ids["focal"] + " " + t["goal" if "practice" in a else "focus"],
        a["focalAspiration"],
    )
    for p in P:
        d = a["domains"][p]
        base = f"domain/{p}/"
        for field, key in [("label", "domain"), ("aspiration", "state")]:
            if "practice" in a:
                key = "area" if field == "label" else "note"
            k = base + field
            yield (
                k,
                ids[k]
                + " "
                + p
                + " "
                + t[key]
                + (
                    " · " + t["review"]
                    if field == "aspiration" and d["needsReview"]
                    else ""
                ),
                (d["label"] + "\n" if field == "aspiration" and "practice" in a else "")
                + d[field],
            )
        for q in P:
            x = d["actions"][q]
            k = base + "action/" + q
            yield (
                k,
                ids[k] + " " + q + " · " + t[status(a, d, x)],
                "\n".join(
                    filter(
                        None,
                        [
                            x["title"],
                            x["statement"],
                            *[
                                s[0].upper() + " — " + x["smart"][s]
                                for s in SMART
                                if x["smart"][s]
                            ],
                        ],
                    )
                ),
            )

    if "practice" in a:
        pr = a["practice"]
        for k, v in pr["plan"].items():
            yield "", t[k], v
        for label, rating in zip(t["traits"].split(";"), pr["ratings"]):
            if rating:
                yield "", label, str(rating)
        for k, v in pr["schedule"].items():
            yield "", k + " " + t[v["mode"]], v["start"] + " " + v.get("until", "")
        for date, d in sorted(pr["days"].items()):
            for k, v in d["marks"].items():
                yield "", date + " " + k + " " + t[v["result"]], v["statement"]
            for k in ("morning", "actual", "good", "again"):
                yield "", date + " " + t[k], d[k]


def listing(a, t):
    return (
        "# "
        + a["title"]
        + "\n\n"
        + "\n\n".join(
            "## " + title + "\n\n" + value for _, title, value in entries(a, t)
        )
    )


def terminal(a, t):
    for r, row in enumerate(grid(a)):
        if r % 3 == 0:
            print("=" * 62)
        print(
            " || ".join(
                " | ".join(
                    f"{r + 1}.{j + 1}" if row[j][1] else "   " for j in range(c, c + 3)
                )
                for c in (0, 3, 6)
            )
        )
    print("=" * 62)
    print(listing(a, t))


def html(a, t, path, size, images):
    blobs = collect(path, a) if images else {}

    def photo(k):
        if not images or k not in a.get("media", {}).get("cellImages", {}):
            return ""
        ref = a["media"]["cellImages"][k]
        v = a["media"]["assets"][ref["assetId"]]
        im = picture(blobs[v["sha256"]])
        c = ref["crop"]
        w, h = im.size
        x, y = c["x"] * w, c["y"] * h
        im = im.crop(
            (
                int(x),
                int(y),
                min(w, int(x + c["width"] * w) + 1),
                min(h, int(y + c["height"] * h) + 1),
            )
        )
        im.thumbnail((480, 480))
        out = io.BytesIO()
        im.save(out, "PNG")
        return (
            '<img alt="'
            + escape(ref["altText"])
            + '" src="data:image/png;base64,'
            + base64.b64encode(out.getvalue()).decode()
            + '">'
        )

    head = """<!doctype html><meta charset="utf-8"><style>
 @page{size:SIZE landscape;margin:12mm}body{font:12pt Helvetica,sans-serif;color:#171714}
 table{width:100%;table-layout:fixed;border-collapse:collapse;border:2pt solid}
 td{height:HEIGHTmm;border:1px solid #999;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere}
 td:nth-child(3n){border-right:2pt solid}tr:nth-child(3n) td{border-bottom:2pt solid}
 tr:nth-child(3n+2) td:nth-child(3n+2){font-weight:bold;outline:2pt solid;outline-offset:-2pt}
 article{break-before:page}p,h1,h3{white-space:pre-wrap;overflow-wrap:anywhere}h3{break-after:avoid;border-top:1px solid;padding-top:8px}img{width:32mm}
 </style>""".replace("SIZE", size).replace("HEIGHT", "24" if size == "A3" else "16")
    compact = any(len(v) > 10 or "\n" in v for row in grid(a) for _, v in row)
    table = "".join(
        "<tr>"
        + "".join(
            "<td>" + (f"{r + 1}.{j + 1}" if compact and v else escape(v)) + "</td>"
            for j, (_, v) in enumerate(row)
        )
        + "</tr>"
        for r, row in enumerate(grid(a))
    )
    return (
        head
        + "<table>"
        + table
        + "</table><article><h1>"
        + escape(a["title"])
        + "</h1>"
        + "".join(
            "<h3>" + escape(title) + "</h3>" + photo(k) + "<p>" + escape(v) + "</p>"
            for k, title, v in entries(a, t)
        )
        + "</article>"
    )
