import argparse
import json
import os
import sys
from pathlib import Path

from . import model as m
from . import render
from . import storage as store

pref = Path(os.environ.get("ATLAS_PREF", Path.home() / ".clarity-atlas-lang"))


def language(code):
    global t, lang
    lang = code
    t = json.loads((m.HERE / (code + ".json")).read_text())


def ask(prompt=""):
    while True:
        v = input(prompt + " > ")
        if v == "/quit":
            raise EOFError
        if v not in ["/en", "/de"]:
            return v
        language(v[1:])
        store.atomic(pref, lang.encode())
        print(t["help"])


def yes(key):
    return ask(t[key] + " [" + t["yes"] + "/" + t["no"] + "]").strip().lower() in (
        t["yes"].lower(),
        t["yes"][0].lower(),
    )


def answer(old):
    if old:
        print("›", old)
    v = ask()
    if v == "/clear":
        return "" if yes("sure") else old
    return v.replace("\\n", "\n") if v else old


def prompt(stage):
    print(t[stage])
    print(t[stage + "Ex"])


def summary(a):
    for n, (_, r, k, p) in enumerate(m.fields(a)):
        print(
            n + 1,
            p,
            t["note"] if n >= m.limit(a) else "",
            r[k] or "—",
            t["review"] if k == "aspiration" and r["needsReview"] else "",
        )
    c = m.counts(a)
    print(
        f"{m.setup_count(a)}/{m.limit(a)} · {t['actions']} {c['complete']}/64 · {t['draft']} {c['draft']} · {t['review']} {c['review']}"
    )


def setup(a, path, n, one=False):
    while 0 <= n < (17 if one else m.limit(a)):
        stage, r, k, p = list(m.fields(a))[n]
        print((t["note"] if n >= m.limit(a) else f"{n + 1}/{m.limit(a)}") + f" · {p}")
        print(
            "\n".join(
                " ".join("■" if q == p else "·" for q in m.ALL[i : i + 3])
                for i in (0, 3, 6)
            )
        )
        if n:
            print(a["focalAspiration"])
        if stage == "label":
            print(" · ".join(d["label"] for d in a["domains"].values() if d["label"]))
        if stage == "aspiration":
            print(r["label"])
        if "practice" in a and n >= 9:
            print(t["note"])
        else:
            prompt(("goalQ" if n == 0 else "areaQ") if "practice" in a else stage)
        v = answer(r[k])
        if v == "/back":
            n -= 1
            continue
        if v != r[k]:
            m.edit(a, n, v)
            store.save(path, a)
        if one:
            break
        n += 1
    summary(a)


def action(a, path, p, q):
    d = a["domains"][p]
    x = d["actions"][q]
    print(a["focalAspiration"], d["label"], d["aspiration"], sep="\n")
    prompt("actQ" if "practice" in a else "action")
    print(t["control"])
    fields = [(x["smart"], k) for k in m.SMART] + [(x, "statement"), (x, "title")]
    i = 0
    while 0 <= i < len(fields):
        r, k = fields[i]
        print(t["areaHelp" if k == "relevant" and "practice" in a else k])
        v = answer(r[k])
        if v == "/back":
            i -= 1
            continue
        if v != r[k]:
            r[k] = v
            if k != "title":
                x["confirmed"] = False
            x["updatedAt"] = m.now()
            store.save(path, a)
        i += 1
    if i < 0:
        return
    if m.ready(a, d, x):
        print(x["statement"])
        if yes("confirm2" if "practice" in a else "confirm"):
            x.update(confirmed=True, needsReview=False, updatedAt=m.now())
            store.save(path, a)
    else:
        print(
            t["context2" if "practice" in a else "context"]
            if d["needsReview"]
            or not all(
                map(
                    m.filled,
                    [
                        a["focalAspiration"],
                        d["label"],
                        "OK" if "practice" in a else d["aspiration"],
                    ],
                )
            )
            else t["draft"]
        )


def actions(a, path, p):
    print(" ".join(m.P))
    p = p or ask(t["select"]).upper()
    if p not in m.P:
        return
    d = a["domains"][p]
    while True:
        print(d["label"], d["aspiration"])
        for q in m.P:
            x = d["actions"][q]
            print(q, t[m.status(a, d, x)], x["statement"])
        q = ask(t["slot"] + " (- = " + t["delete"] + ", -NW …)").upper()
        if not q or q == "/BACK":
            return
        if q in m.P:
            action(a, path, p, q)
        elif q.startswith("-") and q[1:] in m.P and yes("sure"):
            x = d["actions"][q[1:]]
            if "practice" in a:
                a["practice"]["schedule"].pop(p + "/" + q[1:], None)
            x.update(m.blank() | {"id": x["id"]})
            store.save(path, a)


def review(a, path):
    for p in m.P:
        d = a["domains"][p]
        if d["needsReview"]:
            print(a["focalAspiration"], p, d["label"], d["aspiration"])
            if all(
                map(
                    m.filled,
                    [
                        a["focalAspiration"],
                        d["label"],
                        "OK" if "practice" in a else d["aspiration"],
                    ],
                )
            ) and yes("reconfirm"):
                for x in d["actions"].values():
                    if m.used(x):
                        x["needsReview"] = True
                d["needsReview"] = False
                store.save(path, a)
        for q, x in d["actions"].items():
            if m.status(a, d, x) == "review":
                print(p, q, d["aspiration"], *m.parts(x), sep="\n")
                if m.ready(a, d, x) and yes(
                    "confirm2" if "practice" in a else "confirm"
                ):
                    x.update(confirmed=True, needsReview=False, updatedAt=m.now())
                    store.save(path, a)
    summary(a)


def menu(a, path):
    while True:
        v = ask(
            " · ".join(
                f"{i} " + t[k]
                for i, k in enumerate(
                    ["back", "edit", "actions", "review", "resume", "rename", "lang"]
                )
            )
        )
        if v == "1":
            summary(a)
            k = ask(t["number"])
            if k.isdecimal() and 1 <= int(k) <= 17:
                setup(a, path, int(k) - 1, True)
        elif v == "2":
            actions(a, path, None)
        elif v == "3":
            review(a, path)
        elif v == "4":
            setup(a, path, 0)
        elif v == "5":
            a["title"] = answer(a["title"])
            store.save(path, a)
        elif v == "6":
            language("de" if lang == "en" else "en")
            store.atomic(pref, lang.encode())
        else:
            return


def parser():
    ap = argparse.ArgumentParser(description=t["app"]+" · "+t["help"], add_help=False)

    def options(p):
        p.add_argument("-h", "--help", action="help", help=t["help"])
        p.add_argument(
            "--lang", choices=["en", "de"], help=t["lang"], default=argparse.SUPPRESS
        )

    options(ap)
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in "plan self schedule diary new resume show actions edit review export import validate media duplicate delete".split():
        p = sub.add_parser(name, help=t[name], add_help=False)
        options(p)
        if name == "new":
            p.add_argument("--legacy", action="store_true", help=t["legacy"])
        if name == "diary":
            p.add_argument("--date", help=t["date"])
        if name == "media":
            p.add_argument(
                "op",
                choices=["attach", "remove", "list"],
                help=t["attach"] + " / " + t["remove"] + " / " + t["list"],
            )
            for key, label in [("cell", "cell"), ("image", "choose"), ("alt", "alt")]:
                p.add_argument("--" + key, help=t[label], default="")
            p.add_argument("--crop", type=float, nargs=4, help=t["crop"])
        if name != "new":
            p.add_argument("path", type=Path, help=t["file"])
        if name in ["new", "import", "export", "duplicate"]:
            p.add_argument("--output", type=Path, required=True, help=t["output"])
        if name == "actions":
            p.add_argument("--domain", choices=m.P, help=t["domain"])
        if name == "export":
            p.add_argument(
                "--format",
                choices=["json", "markdown", "html", "bundle"],
                required=True,
                help=t["format"],
            )
            p.add_argument("--images", action="store_true", help=t["bundle"])
            p.add_argument("--paper", choices=["A3", "A4"], default="A4")
    return ap


def run(o):
    cmd = o.cmd
    path = getattr(o, "path", None)
    out = getattr(o, "output", None)
    if cmd in ["new", "resume", "actions", "edit", "review"]:
        print(t["help"])
    if cmd in ["new", "import", "duplicate"]:
        blobs = {}
        if cmd == "new":
            a = m.new(o.legacy)
        elif path.suffix.lower() == ".atlas" and cmd == "import":
            a, blobs = store.unpack(path)
        else:
            a = store.load(path)
            blobs = store.collect(path, a, False)
            if cmd == "duplicate":
                a = m.duplicate(a)
        if out.exists():
            store.load(out)
            v = ask(t["collision"] + " 1 " + t["copy"] + " 2 " + t["replace"])
            if v == "1":
                out = out.with_name(out.stem + "-" + m.uid() + ".json")
                print(out)
                a = m.duplicate(a)
            elif v != "2" or not yes("sure"):
                return
        store.install(out, a, blobs, out.exists())
        if cmd == "new":
            setup(a, out, 0)
        elif len(blobs) < len(a.get("media", {}).get("assets", {})):
            print(t["missing"])
        return
    if cmd == "validate" and path.suffix.lower() == ".atlas":
        store.unpack(path)
        print("OK")
        return
    a = store.load(path)
    if cmd in ("plan", "self", "schedule", "diary"):
        practice(a, path, cmd, getattr(o, "date", None))
    elif cmd == "validate":
        store.collect(path, a, False)
        if any(
            not store.side(path, v["sha256"]).exists()
            for v in a.get("media", {}).get("assets", {}).values()
        ):
            print(t["missing"])
        print("OK")
    elif cmd == "resume":
        setup(
            a,
            path,
            next(
                (i for i, (_, r, k, _) in enumerate(m.setup(a)) if not m.filled(r[k])),
                m.limit(a),
            ),
        )
    elif cmd == "actions":
        actions(a, path, o.domain)
    elif cmd == "show":
        summary(a)
        render.terminal(a, t)
    elif cmd == "edit":
        menu(a, path)
    elif cmd == "review":
        review(a, path)
    elif cmd == "delete":
        if yes("sure"):
            path.unlink()
    elif cmd == "media":
        if o.op == "list":
            for k, i in a.get("media", {}).get("cellImages", {}).items():
                print(
                    k,
                    i["altText"],
                    i["crop"],
                    ""
                    if store.side(
                        path, a["media"]["assets"][i["assetId"]]["sha256"]
                    ).exists()
                    else t["missing"],
                )
        elif o.op == "remove":
            if yes("sure"):
                store.remove(a, o.cell)
                store.save(path, a)
        elif o.cell not in a.get("media", {}).get("cellImages", {}) or yes("sure"):
            blobs = store.attach(a, o.cell, o.image, o.crop, o.alt)
            a["updatedAt"] = m.now()
            store.install(path, a, blobs)
    elif cmd == "export":
        m.check(path.resolve() != out.resolve())
        if out.exists() and not yes("sure"):
            return
        if o.format == "html":
            b = render.html(a, t, path, o.paper, o.images).encode()
        elif o.format == "markdown":
            b = render.listing(a, t).encode()
        elif o.format == "bundle":
            b = store.bundle(a, path)
        else:
            print(t["json"])
            b = m.encode(a)
        store.atomic(out, b)


def main():
    try:
        code = pref.read_text().strip() if pref.exists() else "en"
        pre = argparse.ArgumentParser(add_help=False)
        pre.add_argument("--lang")
        code = pre.parse_known_args()[0].lang or code
        language("de" if code == "de" else "en")
        run(parser().parse_args())
    except (KeyboardInterrupt, EOFError):
        print()
        return 0
    except Exception as e:
        key = (
            "version"
            if str(e) == "version"
            else "io"
            if isinstance(e, (OSError, ImportError))
            else "invalid"
        )
        print(globals().get("t", {}).get(key, key), file=sys.stderr)
        return 1


def practice(a, path, cmd, day):
    from datetime import date

    if "practice" not in a:
        print(t["legacy"])
        return
    pr = a["practice"]

    def form(record, keys):
        for key in keys:
            if key == "mind":
                print(t["analysis"])
            print(t[key])
            v = answer(record[key])
            if v == "/back":
                return
            if key == "target" and v:
                date.fromisoformat(v)
            record[key] = v
            store.save(path, a)

    if cmd == "plan":
        print(a["focalAspiration"])
        form(pr["plan"], m.PLAN)
    elif cmd == "self":
        print(t["ratings"])
        for i in range(33):
            v = ask(t["traits"].split(";")[i] + " [" + str(pr["ratings"][i]) + "]")
            if v == "/back":
                return
            if v:
                pr["ratings"][i] = int(v)
                store.save(path, a)
    elif cmd == "schedule":
        print(t["hint"])
        for p, d in a["domains"].items():
            for q, x in d["actions"].items():
                k = p + "/" + q
                if x["statement"].strip() or k in pr["schedule"]:
                    current = pr["schedule"].get(k)
                    print(
                        k,
                        x["statement"],
                        t[current["mode"]]
                        + " "
                        + current["start"]
                        + " "
                        + current.get("until", "")
                        if current
                        else "",
                    )
        k = ask("NW/N …").upper()
        if not k:
            return
        p, q = k.split("/")
        m.check(
            a["domains"][p]["actions"][q]["statement"].strip() or k in pr["schedule"]
        )
        modes = ["off", "once", "daily", "weekly"]
        v = ask(" · ".join(str(i) + " " + t[k] for i, k in enumerate(modes)))
        if v == "0" and yes("sure"):
            pr["schedule"].pop(k, None)
        elif v in ["1", "2", "3"]:
            pr["schedule"][k] = dict(
                mode=modes[int(v)],
                start=ask(t["start"] + " YYYY-MM-DD") or date.today().isoformat(),
            )
            if v != "1":
                end = ask(t["until"] + " YYYY-MM-DD")
                if end:
                    pr["schedule"][k]["until"] = end
        store.save(path, a)
    else:
        day = day or date.today().isoformat()
        date.fromisoformat(day)
        d = pr["days"].setdefault(day, dict(marks={}, **dict.fromkeys(m.DIARY, "")))
        print(day, t["diary"])
        form(d, ["morning"])
        for k in sorted(
            set(d["marks"]) | {k for k, v in pr["schedule"].items() if m.due(v, day)}
        ):
            p, q = k.split("/")
            x = a["domains"][p]["actions"][q]
            mark = d["marks"].get(k)
            statement = mark["statement"] if mark else x["statement"]
            print(k, statement, t[mark["result"] if mark else "unset"])
            v = ask("1 " + t["done"] + " 2 " + t["missed"] + " 0 " + t["unset"])
            if v in ["1", "2"]:
                d["marks"][k] = dict(
                    statement=statement, result="done" if v == "1" else "missed"
                )
            elif v == "0" and yes("sure"):
                d["marks"].pop(k, None)
            store.save(path, a)
        form(d, m.DIARY[1:])
