import json
import subprocess
import sys
import zipfile
from pathlib import Path

import pytest
from clarity_atlas import model as m
from clarity_atlas import render
from clarity_atlas import storage as s
from PIL import Image

root = Path(__file__).resolve().parents[2] / "shared"


def full():
    return s.load(root / "fixtures/complete.de.json")


def test_map():
    a = m.new(True)
    assert len(list(m.setup(a))) == 17 and m.counts(a)["empty"] == 64
    for i in range(17):
        m.edit(a, i, str(i))
    for p in m.P:
        for q in m.P:
            a["domains"][p]["actions"][q]["statement"] = p + q
    g = m.grid(a)
    assert len(set(k for row in g for k, _ in row)) == 81
    for i, p in enumerate(m.ALL):
        for j, q in enumerate(m.ALL):
            want = (
                ("0" if q == "C" else str(1 + m.P.index(q)))
                if p == "C"
                else (str(9 + m.P.index(p)) if q == "C" else p + q)
            )
            assert g[i // 3 * 3 + j // 3][i % 3 * 3 + j % 3][1] == want


def test_contract():
    for path in (root / "fixtures").glob("*.json"):
        a = s.load(path)
        assert m.decode(m.encode(a)) == a
    for path in (root / "fixtures/invalid").glob("*"):
        with pytest.raises(ValueError):
            s.load(path)
    a = full()
    assert m.counts(a)["complete"] == 64
    d = a["domains"]["NW"]
    x = d["actions"]["W"]
    x["smart"]["relevant"] = " \t"
    assert m.counts(a)["draft"] == 1
    m.edit(a, 1, "X")
    assert m.counts(a)["review"] == 8 and m.counts(a)["complete"] == 56
    m.edit(a, 0, "Y")
    assert m.counts(a)["review"] == 64 and x["statement"]
    assert not {r["id"] for r in m.records(a)} & {
        r["id"] for r in m.records(m.duplicate(a))
    }


def test_media(tmp_path):
    a = m.new(True)
    img = tmp_path / "ß.png"
    p = tmp_path / "a.json"
    z = tmp_path / "x.atlas"
    ex = Image.Exif()
    ex[274] = 6
    ex[270] = "secret"
    Image.new("RGB", (16, 20)).save(img, exif=ex)
    for row in m.grid(a):
        for k, _ in row:
            b = s.attach(a, k, img)
    assert len(a["media"]["assets"]) == 1 and len(a["media"]["cellImages"]) == 81
    im = s.picture(next(iter(b.values())))
    assert im.size == (20, 16) and not im.getexif()
    s.install(p, a, b)
    z.write_bytes(s.bundle(a, p))
    assert s.unpack(z) == (a, b)
    for key in list(a["media"]["cellImages"]):
        s.remove(a, key)
    assert not a["media"]["assets"]


@pytest.mark.parametrize("bad", ["../x", "atlas.json", "/file", "media/a.zip"])
def test_badzip(tmp_path, bad):
    p = tmp_path / "file"
    with zipfile.ZipFile(p, "w") as z:
        z.writestr("atlas.json", m.encode(full()))
        z.writestr(bad, b"x")
    with pytest.raises(ValueError):
        s.unpack(p)


def test_write(tmp_path, monkeypatch):
    p = tmp_path / "a"
    p.write_bytes(b"old")

    def fail(*args):
        raise OSError()

    monkeypatch.setattr(s.os, "replace", fail)
    with pytest.raises(OSError):
        s.atomic(p, b"new")
    assert p.read_bytes() == b"old"


def test_cli(tmp_path):
    p = tmp_path / "a"

    def run(cmd, inp):
        subprocess.run(
            [sys.executable, "-m", "clarity_atlas", *cmd],
            input=inp,
            text=True,
            check=True,
            capture_output=True,
        )

    run(["new", "--legacy", "--output", p], "A\n\n/back\nB\n")
    assert m.setup_count(s.load(p)) == 2
    run(["resume", p], "X\n" * 15)
    run(["actions", p, "--domain", "E"], "W\n" + "X\n" * 6 + "\ny\n")
    assert m.counts(s.load(p))["complete"] == 1


def test_print():
    a = full()
    a["title"] = "<script>"
    t = json.loads((root / "i18n/en.json").read_text())
    assert t.keys() == json.loads((root / "i18n/de.json").read_text()).keys()
    h = render.html(a, t, None, "A4", False)
    assert "<script>" not in h and h.count("<td>") == 81 and "Test SE · SE" in h


def test_practice():
    a = m.new()
    assert m.limit(a) == 9
    for i in range(9):
        m.edit(a, i, str(i))
    assert m.setup_count(a) == 9
    cells = [v for row in m.grid(a) for _, v in row]
    assert all(cells.count(str(i)) == 2 for i in range(1, 9))
    d = a["domains"]["N"]
    x = d["actions"]["S"]
    x.update(statement="Go", smart=dict.fromkeys(m.SMART, "OK"), confirmed=True)
    assert m.counts(a)["complete"] == 1
    m.edit(a, 2, "X")
    assert m.counts(a)["review"] == 1
    pr = a["practice"]
    pr["plan"]["target"] = "2027-02-29"
    with pytest.raises(ValueError):
        m.encode(a)
    for mode, expected in [
        ("daily", [False, True, True, True]),
        ("weekly", [False, True, False, True]),
        ("once", [False, True, False, False]),
    ]:
        assert [
            m.due(dict(start="2027-01-02", mode=mode), f"2027-01-0{i}")
            for i in (1, 2, 3, 9)
        ] == expected


def test_history(tmp_path):
    p = tmp_path / "a.json"
    a = s.load(root / "fixtures/harada.en.json")
    s.save(p, a)
    subprocess.run(
        [sys.executable, "-m", "clarity_atlas", "diary", p, "--date", "2027-01-08"],
        input="Studio\n1\nFree\nNice\nEarly\n",
        text=True,
        check=True,
    )
    b = s.load(p)
    days = b["practice"]["days"]
    assert len(days) == 2 and days["2027-01-08"]["again"] == "Early"
    assert days["2027-01-08"]["marks"]["NW/NW"]["result"] == "done"
    assert m.counts(a) == m.counts(b)


@pytest.mark.parametrize(
    "bad",
    [
        "symlink",
        "corrupt",
        "missing",
        "unreferenced",
        "wrong_hash",
        "oversize",
        "bad_crop",
        "bad_mime",
        "forged_dimensions",
    ],
)
def test_media_security(tmp_path, bad):
    p = tmp_path / "a.json"
    z = tmp_path / "file.atlas"
    img = tmp_path / "photo.png"
    Image.new("RGB", (16, 20)).save(img)
    a = m.new()
    b = next(iter(s.attach(a, "focal", img).values()))
    asset = next(iter(a["media"]["assets"].values()))
    info = zipfile.ZipInfo(next(iter(s.names(a))))
    if bad == "bad_mime":
        asset["mimeType"] = "image/png"
    if bad == "symlink":
        info.external_attr = 0o120777 << 16
    if bad == "unreferenced":
        a["media"]["cellImages"] = {}
    if bad == "wrong_hash":
        asset["sha256"] = "0" * 64
    if bad == "oversize":
        asset["byteLength"] = 17 * 1024**2
    if bad == "forged_dimensions":
        asset["height"] = 11
    if bad == "bad_crop":
        a["media"]["cellImages"]["focal"]["crop"]["x"] = 0.9
    if bad == "corrupt":
        b = b"bad"
        asset.update(byteLength=len(b), sha256=s.sha(b))
    with zipfile.ZipFile(z, "w") as archive:
        archive.writestr("atlas.json", json.dumps(a))
        if bad != "missing":
            archive.writestr(info, b)
    p.write_bytes(b"old")
    with pytest.raises((ValueError, OSError)):
        s.install(p, *s.unpack(z))
    assert p.read_bytes() == b"old"


def test_collision_and_removal(tmp_path):
    src = root / "fixtures/harada.de.json"
    p = tmp_path / "saved.json"
    old = m.new()
    s.install(p, old, {})

    def run(args, line):
        return subprocess.run(
            [sys.executable, "-m", "clarity_atlas", *args, "--lang", "en"],
            input=line,
            text=True,
            capture_output=True,
            check=True,
        )

    cmd = ["import", src, "--output", p]
    run(cmd, "\n")
    assert s.load(p) == old
    run(cmd, "1\n")
    cp = next(tmp_path.glob("saved-*.json"))
    assert s.load(cp)["id"] != s.load(src)["id"] and s.load(p) == old
    run(cmd, "2\ny\n")
    assert s.load(p) == s.load(src) and s.load(next(tmp_path.glob("*.bak.json"))) == old
    run(["delete", cp], "n\n")
    assert cp.exists()
    run(["delete", cp], "y\n")
    assert not cp.exists()


def test_confirmation_and_period():
    a = s.load(root / "fixtures/harada.de.json")
    pr = a["practice"]
    sched = pr["schedule"]["NW/NW"]
    sched["until"] = "2027-01-08"
    assert m.due(sched, "2027-01-08") and not m.due(sched, "2027-01-15")
    sched["until"] = "2026-01-01"
    with pytest.raises(ValueError):
        m.encode(a)
    d = a["domains"]["NW"]
    d["aspiration"] = ""
    assert m.ready(a, d, d["actions"]["NW"])
    d["label"] = ""
    assert not m.ready(a, d, d["actions"]["NW"])
