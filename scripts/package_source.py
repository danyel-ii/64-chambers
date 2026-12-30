"""Pack source and evidence without build caches, virtual environments or signing files."""

from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
parts = [
    "README.md",
    "AGENTS.md",
    "PLAN.md",
    ".gitignore",
    "docs",
    "reference",
    "scripts",
    "shared",
    "screenshots",
    "python/clarity_atlas",
    "python/tests",
    "python/pyproject.toml",
    "mobile/src",
    "mobile/assets",
    "mobile/tests",
    "mobile/App.tsx",
    "mobile/app.json",
    "mobile/build.mjs",
    "mobile/scripts-icon.mjs",
    "mobile/package.json",
    "mobile/package-lock.json",
    "mobile/tsconfig.json",
    "mobile/eslint.config.mjs",
]
out = root / "delivery" / "64-Chambers-source.zip"
out.parent.mkdir(exist_ok=True)
with ZipFile(out, "w", compression=ZIP_DEFLATED) as z:
    for name in parts:
        path = root / name
        for f in sorted(path.rglob("*")) if path.is_dir() else [path]:
            if f.is_file() and not set(f.parts).intersection(
                {"__pycache__", ".pytest_cache", ".DS_Store", ".ruff_cache"}
            ):
                z.write(f, "64-Chambers/" + str(f.relative_to(root)))
with ZipFile(out) as z:
    assert z.testzip() is None
    print(len(z.namelist()), "files")
