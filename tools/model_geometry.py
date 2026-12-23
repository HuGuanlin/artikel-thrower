"""Cross-section meshes and textured glTF output. +Y is up, +Z faces forward."""

import math
from collections import defaultdict

import numpy as np

from model_glb import WEBP, pack_glb

Pi = math.pi
sin, cos = math.sin, math.cos


def clamp(x, a, b):
    return max(a, min(b, x))


def lerp(x, y, t):
    return x * (1 - t) + y * t


parts = defaultdict(list)


def triangle(name, mat, a, b, c, flip=False):
    parts[(name, mat)].append((a, c, b) if flip else (a, b, c))


def quad(name, mat, a, b, c, d, flip=False):
    triangle(name, mat, a, b, c, flip)
    triangle(name, mat, c, d, a, flip)


def connect(name, mat, rows, flip=False):
    for r1, r2 in zip(rows, rows[1:]):
        for i in range(len(r1) - 1):
            selected = mat if isinstance(mat, str) else mat(r1[i], r2[i], r1[i + 1], r2[i + 1])
            quad(name, selected, r1[i], r2[i], r2[i + 1], r1[i + 1], flip)


def tube(name, mat, rows, steps, mapper, side=1, cap=(True, True)):
    # Cross-sections are listed from the top down, in the coordinates of the
    # front elevation. A distinct reverse UV strip wraps the back of each piece.
    for face in (1, -1):
        bands = []
        for index, (y, cx, cz, rx, rz, *other) in enumerate(rows):
            ring = []
            for j in range(steps + 1):
                a = Pi * (j / steps - 0.5)
                u, v = sin(a), face * cos(a)
                x, z = cx + rx * u, cz + rz * v
                p = (x * side, y, z)
                uv = mapper(index, face, u, v, x, y, z, other)
                ring.append((p, uv))
            bands.append(ring)
        connect(name, mat, bands, face * side < 0)
        for which, start in [(0, True), (-1, False)]:
            if not cap[which]:
                continue
            ring = bands[which]
            row = rows[which]
            center = ((row[1] * side, row[0], row[2]), ring[len(ring) // 2][1])
            for j in range(steps):
                triangle(name, mat, center, ring[j], ring[j + 1], (face * side < 0) != start)


def model_bytes(character, scale, ground, textures, atlas, dimensions):
    """Assemble meshes by material and convert artist units to metres."""
    raw = bytearray()
    obj = dict(
        asset={"version": "2.0", "generator": "Artikel wardrobe / calibrated profile loft"},
        images=[],
        textures=[],
        materials=[],
        meshes=[],
        nodes=[dict(name=character, children=[])],
        accessors=[],
        bufferViews=[],
        scenes=[{"nodes": [0]}],
        scene=0,
        samplers=[dict(wrapS=33071, wrapT=33071, magFilter=9729, minFilter=9987)],
    )

    def append(key, item):
        n = len(obj[key])
        obj[key].append(item)
        return n

    def view(data):
        raw.extend(bytes(-len(raw) % 4))
        off = len(raw)
        raw.extend(data)
        return append("bufferViews", dict(buffer=0, byteOffset=off, byteLength=len(data)))

    def attr(data, width=3, index=False):
        values = np.asarray(data, dtype="<u2" if index else "<f4").reshape(-1, width)
        descriptor = dict(
            bufferView=view(values.tobytes()),
            componentType=5123 if index else 5126,
            type={1: "SCALAR", 2: "VEC2", 3: "VEC3"}[width],
            count=len(values),
        )
        if width == 3:
            descriptor.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
        return append("accessors", descriptor)

    sheets = sorted({atlas(mat) for _, mat in parts})
    for name in sheets:
        mime, binary = textures[name]
        index = append("images", dict(name=name, bufferView=view(binary), mimeType=mime))
        if mime == "image/webp":
            # No PNG fallback in the game GLB. Keep its explicit WebP support.
            obj["extensionsUsed"] = obj["extensionsRequired"] = [WEBP]
            append("textures", dict(sampler=0, extensions={WEBP: {"source": index}}))
        else:
            append("textures", dict(sampler=0, source=index))
    mats = {}
    for name in dict.fromkeys(mat for _, mat in parts):
        tex = sheets.index(atlas(name))
        mats[name] = append(
            "materials",
            dict(
                name=name,
                doubleSided=True,
                pbrMetallicRoughness=dict(
                    baseColorTexture=dict(index=tex), metallicFactor=0, roughnessFactor=0.94
                ),
            ),
        )

    def pos(p):
        return tuple(round(d * scale, 6) for d in [p[0], ground - p[1], p[2]])

    normals = defaultdict(lambda: np.zeros(3))
    surfaces = defaultdict(list)
    for key, triangles in parts.items():
        for tri in triangles:
            t = [(pos(p), tc) for p, tc in tri]
            a, b, c = (np.array(q[0]) for q in t)
            cross = np.cross(b - a, c - a)
            if np.linalg.norm(cross) < 1e-10:
                continue
            for loc, tc in t:
                normals[loc] += cross / np.linalg.norm(cross)
            surfaces[key].append(t)
    for (name, mat), tris in surfaces.items():
        ids = {}
        index = []
        points = []
        norms = []
        tex = []
        u, v = dimensions[atlas(mat)]
        for t in tris:
            for p, st in t:
                if (p, st) not in ids:
                    ids[p, st] = len(points)
                    points.append(p)
                    n = normals[p]
                    norms.append(n / np.linalg.norm(n) if np.linalg.norm(n) > 1e-5 else [0, 1, 0])
                    tex.append((st[0] / u, st[1] / v))
                index.append(ids[p, st])
        geometry = dict(POSITION=attr(points), NORMAL=attr(norms), TEXCOORD_0=attr(tex, 2))
        primitive = dict(attributes=geometry, indices=attr(index, 1, True), material=mats[mat])
        mesh = append("meshes", dict(name=name, primitives=[primitive]))
        obj["nodes"][0]["children"].append(append("nodes", dict(name=name, mesh=mesh)))
    return pack_glb(obj, raw)
