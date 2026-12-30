import copy
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from jsonschema import Draft7Validator

HERE = Path(__file__).parent
validator = Draft7Validator(json.loads((HERE / "atlas.schema.json").read_text()))
P = "NW N NE W E SW S SE".split()
ALL = P[:4] + ["C"] + P[4:]
SMART = "specific measurable achievable relevant timeBound".split()
LIMIT = 5 * 1024**2


def now():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def uid():
    return str(uuid4())


def blank():
    return dict(
        id=uid(),
        title="",
        statement="",
        smart=dict.fromkeys(SMART, ""),
        confirmed=False,
        needsReview=False,
        updatedAt=now(),
    )


PLAN = "target why benefits levels milestones mind skill health life support".split()
DIARY = "morning actual good again".split()


def new(legacy=False):
    return dict(
        schemaVersion=1 if legacy else 2,
        **(
            {}
            if legacy
            else dict(
                practice=dict(
                    plan=dict.fromkeys(PLAN, ""), ratings=[0] * 33, schedule={}, days={}
                )
            )
        ),
        id=uid(),
        title="",
        focalAspiration="",
        domains={
            p: dict(
                id=uid(),
                label="",
                icon="",
                aspiration="",
                needsReview=False,
                actions={q: blank() for q in P},
            )
            for p in P
        },
        createdAt=now(),
        updatedAt=now(),
    )


def records(a):
    yield a
    for d in a["domains"].values():
        yield d
        yield from d["actions"].values()


def duplicate(a):
    a = copy.deepcopy(a)
    for r in records(a):
        r["id"] = uid()
    a["createdAt"] = a["updatedAt"] = now()
    return a


def check(ok):
    if not ok:
        raise ValueError("invalid")


def validate(a):
    check(type(a) == dict)
    if type(a.get("schemaVersion")) == int and a["schemaVersion"] > 2:
        raise ValueError("version")
    check(validator.is_valid(a))
    if "practice" in a:
        pr = a["practice"]
        for v in pr["schedule"].values():
            if "until" in v:
                check(
                    datetime.fromisoformat(v["until"])
                    >= datetime.fromisoformat(v["start"])
                )
        for day in [
            *pr["days"],
            *(v["start"] for v in pr["schedule"].values()),
            pr["plan"]["target"],
        ]:
            if day:
                datetime.fromisoformat(day)
    seen = set()
    for r in records(a):
        key = r["id"].lower()
        check(key not in seen)
        seen.add(key)
        for k in ("createdAt", "updatedAt"):
            if k in r:
                datetime.fromisoformat(r[k])
    m = a.get("media", {})
    assets = m.get("assets", {})
    refs = m.get("cellImages", {})
    check(set(assets) == {i["assetId"] for i in refs.values()})
    for key, v in assets.items():
        check(key.lower() not in seen and v["width"] * v["height"] <= 40000000)
        seen.add(key.lower())
        check(all(type(v[k]) == int for k in ["width", "height", "byteLength"]))
    for i in refs.values():
        c = i["crop"]
        check(c["x"] + c["width"] <= 1 and c["y"] + c["height"] <= 1)
    return a


def encode(a):
    b = json.dumps(
        validate(a), ensure_ascii=False, allow_nan=False, separators=(",", ":")
    ).encode()
    check(len(b) <= LIMIT)
    return b


def decode(b):
    check(len(b) <= LIMIT)

    def unique(pairs):
        check(len(pairs) == len(dict(pairs)))
        return dict(pairs)

    a = validate(json.loads(b.decode(), object_pairs_hook=unique))
    encode(a)
    return a


def fields(a):
    yield "focal", a, "focalAspiration", "C"
    for field in ("label", "aspiration"):
        for p in P:
            yield field, a["domains"][p], field, p


def setup(a):
    return iter(list(fields(a))[: 9 if "practice" in a else 17])


def limit(a):
    return 9 if "practice" in a else 17


def due(schedule, day):
    if schedule.get("until", day) < day:
        return False
    delta = (
        datetime.fromisoformat(day) - datetime.fromisoformat(schedule["start"])
    ).days
    return delta >= 0 and (
        delta == 0
        or schedule["mode"] == "daily"
        or schedule["mode"] == "weekly"
        and delta % 7 == 0
    )


def filled(v):
    return bool(v.strip().strip("\ufeff").strip())


def setup_count(a):
    return sum(filled(r[k]) for _, r, k, _ in setup(a))


def parts(x):
    return [x["statement"], *(x["smart"][k] for k in SMART)]


def used(x):
    return any(map(filled, [x["title"], *parts(x)]))


def ready(a, d, x):
    return not d["needsReview"] and all(
        map(
            filled,
            [
                a["focalAspiration"],
                d["label"],
                ("OK" if "practice" in a else d["aspiration"]),
                *parts(x),
            ],
        )
    )


def status(a, d, x):
    if not used(x):
        return "empty"
    if x["needsReview"] or d["needsReview"]:
        return "review"
    return "complete" if x["confirmed"] and ready(a, d, x) else "draft"


def counts(a):
    return Counter(
        status(a, d, x) for d in a["domains"].values() for x in d["actions"].values()
    )


def edit(a, n, value):
    kind, r, k, p = list(fields(a))[n]
    if r[k] == value:
        return
    r[k] = value
    for d in [r] if n else a["domains"].values():
        if kind != "aspiration" and filled(d["aspiration"]):
            d["needsReview"] = True
        for x in d["actions"].values():
            if used(x):
                x["needsReview"] = True
                x["updatedAt"] = now()


def grid(a):
    rows = [[None] * 9 for _ in range(9)]
    for i, p in enumerate(ALL):
        for j, q in enumerate(ALL):
            if p == "C":
                cell = (
                    ("focal", a["focalAspiration"])
                    if q == "C"
                    else (f"domain/{q}/label", a["domains"][q]["label"])
                )
            else:
                d = a["domains"][p]
                cell = (
                    (
                        f"domain/{p}/aspiration",
                        d["label"] if "practice" in a else d["aspiration"],
                    )
                    if q == "C"
                    else (f"domain/{p}/action/{q}", d["actions"][q]["statement"])
                )
            rows[i // 3 * 3 + j // 3][i % 3 * 3 + j % 3] = cell
    return rows
