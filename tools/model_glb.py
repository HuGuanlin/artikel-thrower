"""GLB 2.0 I/O for the game's self-contained, single-buffer models."""

from __future__ import annotations

import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "models"
BUILD = ROOT / "build"
WEBP = "EXT_texture_webp"


def parse_glb(blob: bytes) -> tuple[dict, bytes]:
    """Accept the two-chunk layout used by the shipped game assets."""
    if len(blob) < 28:
        raise ValueError("Incomplete GLB")
    tag, version, length, meta_size, meta_type = struct.unpack_from("<4sIII4s", blob)
    end = 20 + meta_size
    if (
        tag != b"glTF"
        or version != 2
        or length != len(blob)
        or meta_type != b"JSON"
        or end + 8 > length
        or meta_size % 4
    ):
        raise ValueError("Invalid GLB header")
    size, bin_type = struct.unpack_from("<I4s", blob, end)
    if bin_type != b"BIN\0" or size % 4 or end + 8 + size != length:
        raise ValueError("Invalid GLB binary chunk")
    doc = json.loads(blob[20:end])
    data = blob[end + 8 :]
    if doc.get("buffers") != [{"byteLength": size}]:
        raise ValueError("Expected one embedded buffer")
    for view in doc["bufferViews"]:
        start = view.get("byteOffset", 0)
        if (
            view["buffer"] != 0
            or start < 0
            or start % 4
            or view["byteLength"] <= 0
            or start + view["byteLength"] > size
        ):
            raise ValueError("Incorrect buffer range")
    return doc, data


def pack_glb(doc: dict, data: bytes) -> bytes:
    data = bytes(data) + bytes(-len(data) % 4)
    doc["buffers"] = [{"byteLength": len(data)}]
    meta = json.dumps(doc, separators=(",", ":"), allow_nan=False).encode("utf-8")
    meta += b" " * (-len(meta) % 4)
    header = struct.pack("<4sIII4s", b"glTF", 2, 28 + len(meta) + len(data), len(meta), b"JSON")
    return header + meta + struct.pack("<I4s", len(data), b"BIN\0") + data


def embedded_textures(model: Path) -> dict[str, tuple[str, bytes]]:
    """Reuse the two in-game textures in memory. No image codec is needed."""
    doc, data = parse_glb(model.read_bytes())
    textures = {}
    for image in doc["images"]:
        name = image["name"]
        if name in textures:
            raise ValueError(f"Duplicate texture {name}")
        view = doc["bufferViews"][image["bufferView"]]
        start = view.get("byteOffset", 0)
        raw = data[start : start + view["byteLength"]]
        mime = image["mimeType"]
        if mime == "image/webp":
            valid = raw.startswith(b"RIFF") and raw[8:12] == b"WEBP"
        elif mime == "image/png":
            valid = raw.startswith(b"\x89PNG\r\n\x1a\n")
        else:
            valid = False
        if not valid:
            raise ValueError(f"Invalid embedded texture {name}")
        textures[name] = (mime, raw)
    if set(textures) != {"body", "head"}:
        raise ValueError("Expected the embedded body and head textures")
    return textures


def finish(filename: str, blob: bytes, *, check: bool) -> None:
    """Check the freshly built model in memory, or write a local build."""
    doc, data = parse_glb(blob)
    if check:
        expected, binary = parse_glb((ASSETS / filename).read_bytes())
        # JSON spelling, decimal zeros and spacing can differ across exporters.
        for key in doc.keys() | expected.keys():
            if doc.get(key) != expected.get(key):
                raise ValueError(f"{filename} metadata mismatch in {key}")
        if binary != data:
            bad = []
            for i, view in enumerate(doc["bufferViews"]):
                pos = view.get("byteOffset", 0)
                region = slice(pos, pos + view["byteLength"])
                if binary[region] != data[region]:
                    bad.append(i)
            raise ValueError(f"{filename} binary mismatch, changed buffer views {bad}")
        print(f"{filename}: metadata and binary match, {len(doc['meshes'])} meshes")
        return
    BUILD.mkdir(parents=True, exist_ok=True)
    target = BUILD / filename
    if target.resolve() == (ASSETS / filename).resolve():
        raise ValueError("Build path must not point at the source asset")
    target.write_bytes(blob)
    print(f"build/{filename}: {len(doc['meshes'])} meshes, {len(blob)} bytes")
