import hashlib
import io
import os
import stat
import struct
import tempfile
import zipfile
import zlib
from pathlib import Path

from .model import LIMIT, check, decode, encode, grid, now, uid

MB = 1024**2
EXT = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}


def atomic(path, data):
    path = Path(path)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        try:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
            f.close()
            os.replace(f.name, path)
        finally:
            Path(f.name).unlink(missing_ok=True)


def read(path, limit):
    with Path(path).open("rb") as f:
        check(os.fstat(f.fileno()).st_size <= limit)
        data = f.read(limit + 1)
        check(len(data) <= limit)
        return data


def load(path):
    return decode(read(path, LIMIT))


def save(path, a):
    a["updatedAt"] = now()
    atomic(path, encode(a))


def sha(b):
    return hashlib.sha256(b).hexdigest()


def side(path, h):
    return Path(str(path) + ".assets") / h


def install(path, a, blobs, backup=False):
    data = encode(a)
    for h, b in blobs.items():
        target = side(path, h)
        check(not target.parent.is_symlink())
        target.parent.mkdir(mode=0o700, exist_ok=True)
        check(sha(b) == h)
        atomic(target, b)
    if backup:
        dest = Path(str(path) + "." + uid() + ".bak.json")
        old = load(path)
        install(dest, old, collect(path, old, False))
    atomic(path, data)


def collect(path, a, required=True):
    out = {}
    for v in a.get("media", {}).get("assets", {}).values():
        h = v["sha256"]
        f = side(path, h)
        if not required and not f.exists():
            continue
        check(not f.is_symlink() and not f.parent.is_symlink())
        b = read(f, 15 * MB)
        verify(v, b)
        out[h] = b
    return out


def picture(b, raw=False):
    from PIL import Image, ImageOps

    im = Image.open(io.BytesIO(b))
    check(im.width * im.height <= 40000000 and not getattr(im, "is_animated", False))
    if raw:
        return ImageOps.exif_transpose(im)
    check(
        im.format in ("JPEG", "WEBP", "PNG")
        and not im.getexif()
        and "xmp" not in im.info
    )
    im.load()
    return im


def verify(v, b):
    check(len(b) == v["byteLength"] and sha(b) == v["sha256"])
    im = picture(b)
    check(
        im.size == (v["width"], v["height"])
        and "image/" + im.format.lower() == v["mimeType"]
    )


def remove(a, cell):
    m = a["media"]
    old = m["cellImages"].pop(cell)["assetId"]
    if not any(i["assetId"] == old for i in m["cellImages"].values()):
        del m["assets"][old]


def attach(a, cell, path, crop=None, alt=""):
    check(cell in {k for row in grid(a) for k, _ in row})
    im = picture(read(path, 15 * MB), True)
    w, h = im.size
    buf = io.BytesIO()
    clean = im.convert("RGB")
    clean.info.clear()
    clean.save(buf, "JPEG", quality=90)
    b = buf.getvalue()
    digest = sha(b)
    check(len(b) <= 15 * MB)
    m = a.setdefault("media", dict(assets={}, cellImages={}))
    if cell in m["cellImages"]:
        remove(a, cell)
    key = next((k for k, v in m["assets"].items() if v["sha256"] == digest), uid())
    m["assets"][key] = dict(
        width=w, height=h, byteLength=len(b), sha256=digest, mimeType="image/jpeg"
    )
    u, v = min(w, h) / w, min(w, h) / h
    c = dict(
        zip(
            ("x", "y", "width", "height"),
            crop or [(1 - u) / 2, (1 - v) / 2, u, v],
            strict=True,
        )
    )
    m["cellImages"][cell] = dict(assetId=key, crop=c, altText=alt)
    return {digest: b}


def names(a):
    return {
        f"media/{k}.{EXT[v['mimeType']]}": v
        for k, v in a.get("media", {}).get("assets", {}).items()
    }


def bundle(a, path):
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as z:
        z.writestr("atlas.json", encode(a))
        for name, v in names(a).items():
            check(out.tell() + v["byteLength"] <= 100 * MB)
            f = side(path, v["sha256"])
            check(not f.is_symlink() and not f.parent.is_symlink())
            b = read(f, 15 * MB)
            verify(v, b)
            z.writestr(name, b)
    check(out.tell() <= 100 * MB)
    return out.getvalue()


def unpack(path):
    data = read(path, 100 * MB)
    check(data[:4] == b"PK\x03\x04" and data[-22:-18] == b"PK\x05\x06")
    disk, cd, n, count, size, start, comment = struct.unpack_from(
        "<4H2LH", data, len(data) - 18
    )
    check(
        not (disk or cd or comment)
        and n == count
        and 1 <= n <= 82
        and start + size == len(data) - 22
    )
    pos = start
    for _ in range(n):
        check(data[pos : pos + 4] == b"PK\x01\x02")
        pos += 46 + sum(struct.unpack_from("<HHH", data, pos + 28))
    check(pos == len(data) - 22)
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        check(
            len(set(z.namelist())) == len(z.infolist()) == n
            and sum(i.file_size for i in z.infolist()) <= 200 * MB
        )
        pos = 0
        for i in sorted(z.infolist(), key=lambda i: i.header_offset):
            check(
                i.header_offset == pos
                and i.orig_filename == i.filename
                and i.flag_bits & ~2048 == 0
                and i.compress_type in (0, 8)
            )
            check(
                stat.S_IFMT(i.external_attr >> 16) in (0, stat.S_IFREG)
                and not i.external_attr & 0x18
            )
            check(i.file_size <= (LIMIT if i.filename == "atlas.json" else 15 * MB))
            flags, method = struct.unpack_from("<HH", data, pos + 6)
            check(
                (flags, method) == (i.flag_bits, i.compress_type)
                and struct.unpack_from("<3L", data, pos + 14)
                == (i.CRC, i.compress_size, i.file_size)
            )
            pos += 30 + sum(struct.unpack_from("<2H", data, pos + 26)) + i.compress_size
        check(pos == start)

        def get(name):
            info = z.getinfo(name)
            offset = info.header_offset
            n, extra = struct.unpack_from("<HH", data, offset + 26)
            check(data[offset + 30 : offset + 30 + n] == name.encode())
            begin = offset + 30 + n + extra
            raw = memoryview(data)[begin : begin + info.compress_size]
            if info.compress_type == zipfile.ZIP_DEFLATED:
                inflater = zlib.decompressobj(-15)
                b = inflater.decompress(raw, info.file_size + 1)
                check(inflater.eof and not inflater.unused_data)
            else:
                check(info.compress_size == info.file_size)
                b = bytes(raw)
            check(len(b) == info.file_size and zlib.crc32(b) == info.CRC)
            return b

        a = decode(get("atlas.json"))
        check(set(z.namelist()) == {"atlas.json", *names(a)})
        blobs = {}
        for name, v in names(a).items():
            b = get(name)
            verify(v, b)
            blobs[v["sha256"]] = b
        return a, blobs
