"""Run after the Playwright browser suite."""

import tempfile
from pathlib import Path

from clarity_atlas import storage as store

with tempfile.TemporaryDirectory() as d:
    for lang in ["en", "de"]:
        path = Path(d) / "a.json"
        a, blobs = store.unpack(Path("/tmp/mobile-" + lang + ".atlas"))
        assert a["practice"]["days"]["2027-01-08"]["morning"] == "Studio · 日記"
        assert (
            a["domains"]["NW"]["actions"]["NW"]["smart"]["specific"]
            == "Change · Grüße 🌿"
        )
        assert a["media"]["cellImages"]["domain/NW/aspiration"]["crop"]["width"] < 1
        store.install(path, a, blobs)
        out = Path("/tmp/python-" + lang + ".atlas")
        out.write_bytes(store.bundle(a, path))
        assert store.unpack(out) == (a, blobs)
        print("Roundtrip", lang, len(blobs))
