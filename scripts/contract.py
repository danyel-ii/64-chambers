import json
import shutil
from pathlib import Path

root = Path(__file__).resolve().parents[1]
shared = root / "shared"


def write(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")


P = "NW N NE W E SW S SE".split()


def obj(**props):
    return dict(
        type="object",
        properties=props,
        required=list(props),
        additionalProperties=False,
    )


def positions(value):
    return obj(**dict.fromkeys(P, value))


def table(pattern, value):
    return dict(
        type="object",
        patternProperties={pattern: value},
        additionalProperties=False,
        maxProperties=81,
    )


def ref(name):
    return {"$ref": "#/definitions/" + name}


s = {"type": "string"}
b = {"type": "boolean"}
uuid = "^[a-f0-9A-F]{8}(-[a-f0-9A-F]{4}){3}-[a-f0-9A-F]{12}$"
uid = dict(s, pattern=uuid)
date = dict(s, pattern=r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,9})?Z$")
integer = dict(type="integer", minimum=1, maximum=40000000)
unit = dict(type="number", minimum=0, maximum=1)
side = dict(unit, exclusiveMinimum=0)
action = obj(
    id=uid,
    title=s,
    statement=s,
    smart=obj(
        **dict.fromkeys("specific measurable achievable relevant timeBound".split(), s)
    ),
    confirmed=b,
    needsReview=b,
    updatedAt=date,
)
domain = obj(
    id=uid,
    label=s,
    icon=s,
    aspiration=s,
    needsReview=b,
    actions=positions(ref("action")),
)
asset = obj(
    mimeType={"enum": ["image/jpeg", "image/png", "image/webp"]},
    width=integer,
    height=integer,
    byteLength=dict(integer, maximum=15 * 1024**2),
    sha256=dict(s, pattern="^[a-f0-9]{64}$"),
)
image = obj(assetId=uid, altText=s, crop=obj(x=unit, y=unit, width=side, height=side))
p = "(" + "|".join(P) + ")"
schema = obj(
    schemaVersion={"const": 1},
    id=uid,
    title=s,
    focalAspiration=s,
    domains=positions(ref("domain")),
    createdAt=date,
    updatedAt=date,
)
schema["properties"]["media"] = obj(
    assets=table(uuid, asset),
    cellImages=table(f"^(focal|domain/{p}/(label|aspiration|action/{p}))$", image),
)
schema.update(definitions=dict(domain=domain, action=action))
schema["$schema"] = "http://json-schema.org/draft-07/schema#"
day = r"^[0-9]{4}-[0-9]{2}-[0-9]{2}$"
slot = "^" + p + "/" + p + "$"
plan = obj(
    **dict.fromkeys(
        "why benefits levels milestones mind skill health life support".split(), s
    ),
    target=dict(s, pattern="^$|" + day),
)
mark = obj(statement=s, result={"enum": ["done", "missed"]})
journal = obj(morning=s, actual=s, good=s, again=s, marks=table(slot, mark))
practice = obj(
    plan=plan,
    ratings=dict(
        type="array",
        minItems=33,
        maxItems=33,
        items=dict(type="integer", minimum=0, maximum=10),
    ),
    schedule=table(
        slot,
        obj(mode={"enum": ["daily", "weekly", "once"]}, start=dict(s, pattern=day)),
    ),
    days=dict(table(day, journal), maxProperties=20000),
)
practice["properties"]["schedule"]["patternProperties"][slot]["properties"]["until"] = (
    dict(s, pattern=day)
)
schema["properties"].update(schemaVersion={"enum": [1, 2]}, practice=practice)
schema.update(
    {
        "if": {"properties": {"schemaVersion": {"const": 2}}},
        "then": {"required": ["practice"]},
        "else": {"not": {"required": ["practice"]}},
    }
)
write(shared / "atlas.schema.json", schema)
rows = [
    line.split("|")
    for line in next((root / "docs").glob("01-*")).read_text().splitlines()
    if line.startswith(
        (
            "| 1 —",
            "| 2 —",
            "| 3 —",
            "| 4 —",
            "| Example |",
            "| Specific |",
            "| Measurable |",
            "| Achievable |",
            "| Relevant /",
            "| Time-bound |",
        )
    )
]
keys = "focal focalEx label labelEx aspiration aspirationEx action actionEx specific measurable achievable relevant timeBound".split()
for j, lang in enumerate(["en", "de"]):
    data = {
        key: row[2 + j].strip().replace("**", "")
        for key, row in zip(keys, rows, strict=True)
    }
    for line in (root / "scripts/copy.txt").read_text().splitlines():
        key, en, de = line.split("|")
        assert key not in data
        data[key] = [en, de][j]
    write(shared / f"i18n/{lang}.json", data)
for path in [shared / "atlas.schema.json", *(shared / "i18n").glob("*.json")]:
    shutil.copy(path, root / "python/clarity_atlas")
