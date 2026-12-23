"""Generate the first-person hand and its preview. Millimetres in, glTF metres out."""

import argparse

import numpy as np
from scipy import ndimage
from scipy.spatial import ConvexHull

from model_glb import finish, pack_glb


def v(*values):
    return np.asarray(values, dtype=float)


def unit(x):
    a = np.asarray(x)
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1.0e-10)


def color(hexcode):
    x = np.array(list(bytes.fromhex(hexcode))) / 255
    return np.where(x < 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


materials = [("PlayerSkin", "865037", 0.88), ("NaturalNails", "bb8267", 0.47), ("Paper", "fff4dd", 0.94)]
parts = []


def normals(p, faces):
    t = p[faces]
    n = unit(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]))
    smooth = np.zeros_like(p)
    for k in range(3):
        np.add.at(smooth, faces[:, k], n)
    return unit(smooth)


def tube(pts, rad, across, sides, values, tall=1):
    """Rings in parallel sections with a consistent transverse axis."""
    p = np.asarray(pts, float)
    tang = unit(np.diff(p, axis=0))
    tang = unit(np.vstack([tang[0], tang[:-1] + tang[1:], tang[-1]]))
    pos = []
    faces = []
    tone = []
    for j, (center, r, axis) in enumerate(zip(p, rad, tang)):
        guide = across[j] if np.ndim(across) == 2 else across
        e = unit(np.cross(axis, guide))
        w = np.cross(e, axis)
        a, b = r if isinstance(r, tuple) else (r, r * tall)
        for i in range(sides):
            c = i * (2 * np.pi / sides)
            pos.append(center + np.cos(c) * a * w + np.sin(c) * b * e)
            tone.append(values[j])
            if j:
                current = i + j * sides
                adjacent = j * sides + (i + 1) % sides
                faces.extend(
                    [
                        (current - sides, adjacent - sides, current),
                        (current, adjacent - sides, adjacent),
                    ]
                )
    for i in range(1, sides - 1):
        k = (len(p) - 1) * sides
        faces.extend([(0, i + 1, i), (k, k + i, k + i + 1)])
    pos = np.array(pos)
    faces = np.array(faces)
    return pos, faces, normals(pos, faces), np.array(tone)


def forearm():
    # Seven cuff rings in proximal-to-distal order. The forearm supinates
    # towards the wrist, then flattens into the cupped metacarpal arch.
    points = [
        (234, -167, 178),
        (182, -129, 139),
        (137, -97, 109),
        (107, -76, 86),
        (87, -64, 70),
        (76, -58, 61),
        (68, -55, 54),
        (61, -53, 48),
        (50, -51, 38),
        (33, -49, 26),
        (17, -47, 13),
        (4, -45, 3),
        (-4, -43, -3),
        (-9, -42, -7),
    ]
    radii = [
        (43, 39),
        (40, 36),
        (34, 30),
        (30, 24),
        (29, 21),
        (30, 21),
        (29, 20),
        (31, 20),
        (36, 21),
        (39, 19),
        (40, 17),
        (39, 15),
        (36, 13),
        (27, 9),
    ]
    tone = [0.9, 0.97, 0.98, 0.96, 0.93, 1, 0.87, 0.94, 0.98, 0.93, 0.91, 0.92, 0.89, 0.73]
    guide = [(0.59, k, -0.8) for k in np.linspace(-0.27, 0.1, len(points))]
    p, f, _, t = tube(points, radii, guide, 14, tone)
    for j in range(len(points)):
        for i in range(14):
            angle = i * 2 * np.pi / 14
            width, depth = np.cos(angle), np.sin(angle)
            k = j * 14 + i
            # A small ulnar styloid near the wrist and the two palmar pads.
            if j in (4, 5, 6) and i in (0, 7):
                p[k] += width * v(0.59, 0.02, -0.8) * [0.4, 2.4, 0.8][j - 4]
            if j >= 7:
                arch = min(1, (j - 7) * 0.26)
                p[k, 1] += arch * (5.2 * width**2 - 1.2)
                if 8 <= j <= 11 and depth < 0:
                    p[k, 1] += max(width, 0) * 7
                t[k] *= 1 - 0.16 * max(-depth, 0) * arch
                if j >= 10 and width < 0:
                    p[k] += v(12, 1, 9) * width**2 * min(1, (j - 9) * 0.5)
    parts.append(("Forearm_Palm", 0, (p, f, normals(p, f), t), None))


def nail(skin):
    # Follow the same three dorsal edges as the finger. A 0.13 mm lift
    # prevents z-fighting without letting a nail hover off the fingertip.
    p, _, n, _ = skin
    pos = []
    faces = []
    tone = []
    for j, (row, w, shade) in enumerate(
        [(9, 0.58, 0.67), (10, 0.98, 0.91), (11, 0.99, 1), (12, 0.67, 1)]
    ):
        middle = 10 * row
        for i, a in enumerate((middle + 9, middle, middle + 1)):
            pos.append(p[middle] * (1 - w) + p[a] * w + n[a] * 0.13)
            tone.append(shade * (1.0 if i == 1 else 0.92))
            if i and j:
                k = j * 3 + i
                faces.extend([(k - 4, k - 3, k - 1), (k - 1, k - 3, k)])
    pos = np.array(pos)
    faces = np.array(faces)
    return pos, faces, normals(pos, faces), np.array(tone)


def digit(pts, r, dorsal, thumb):
    a, b, c, d = np.asarray(pts, float)
    tip = unit(d - c)
    root = a + (v(3, -11, 15) if thumb else v(16, -4, 12))
    samples = [
        root,
        a,
        0.53 * a + 0.47 * b,
        b + unit(a - b) * r * 0.55,
        b,
        b + unit(c - b) * r * 0.52,
        c + unit(b - c) * r * 0.48,
        c,
        c + tip * r * 0.27,
        d - tip * r * 1.49,
        d - tip * r * 1.25,
        d - tip * r * 0.61,
        d - tip * r * 0.35,
        d,
    ]
    widths = np.array(
        [0.98, 1.4, 1.12, 0.96, 1.01, 0.92, 0.85, 0.89, 0.82, 0.79, 0.8, 0.785, 0.665, 0.31]
    )
    if thumb:
        widths[:6] = [1.18, 1.68, 1.46, 1.21, 1.16, 1.02]
    shade = [0.94, 0.97, 0.98, 0.94, 0.72, 0.95, 0.97, 0.78, 0.94, 0.99, 0.98, 0.99, 0.98, 0.94]
    # Transport the nail plane back through the knuckles instead of using
    # a shared world axis. This keeps pronation continuous through release.
    tang = unit(np.diff(samples, axis=0))
    tang = unit(np.vstack([tang[0], tang[:-1] + tang[1:], tang[-1]]))
    guide = np.zeros_like(tang)
    for j in reversed(range(len(tang))):
        side = np.cross(tang[j], dorsal)
        dorsal = guide[j] = unit(np.cross(side, tang[j]))
    skin = tube(samples, r * widths, guide, 10, shade, 0.96)
    _, _, _, t = skin
    for row in (3, 4, 5, 6, 7, 8):
        for col in (3, 4, 5, 6, 7):
            t[row * 10 + col] *= 0.91 if row in (4, 7) else 0.97
    return skin, nail(skin)


def fingers():
    # The outer fingers curl into the palm while the thumb opposes the index.
    # The second pose opens all five fingers during the release.
    fingers = [
        (
            "Index",
            9.7,
            [(-24, -35, -26), (-44, -8, -16), (-41, 13, -11), (-30, 28, -7)],
            [(-30, 21, -12), (-16, 16, -3), (-9, 16, 2)],
            (-1, 0.35, -0.3),
        ),
        (
            "Middle",
            10,
            [(-16, -44, -8), (-40, -18, 12), (-37, 10, 19), (-24, 24, 21)],
            [(-36, 17, -6), (-25, 13, 1), (-13, 15, 3)],
            (-0.87, 0.42, 0.55),
        ),
        (
            "Ring",
            9.3,
            [(0, -44, 8), (-24, -25, 31), (-21, -3, 38), (-8, 10, 39)],
            [(-34, 12, 4), (-20, 10, 5), (-13, 13, 3)],
            (-0.45, 0.25, 1),
        ),
        (
            "Little",
            8.1,
            [(18, -39, 23), (2, -22, 37), (5, -6, 41), (15, 5, 35)],
            [(-24, 7, 5), (-15, 8, 5), (-11, 10, 4)],
            (0.04, 0.31, 1),
        ),
        (
            "Thumb",
            11.9,
            [(47, -39, 12), (48, -17, -10), (45, 8, -14), (26, 27, -16)],
            [(-15, 15, -24), (-16, 14, -14), (-11, 17, -10)],
            (0.7, 0.44, -0.92),
        ),
    ]
    for name, r, closed, offsets, dorsal in fingers:
        bones = np.linalg.norm(np.diff(closed, axis=0), axis=1)
        opened = np.cumsum(np.vstack([closed[0], unit(offsets) * bones[:, None]]), axis=0)
        release = (0.2, 0.3, -1) if name == "Thumb" else (-0.22, -1, 0.6)
        shapes = [digit(closed, r, dorsal, name == "Thumb"), digit(opened, r, release, name == "Thumb")]
        for j in [0, 1]:
            parts.append((name + ("_Nail" if j else ""), j, shapes[0][j], shapes[1][j]))


def crumple():
    rng = np.random.default_rng(42)
    # Put an actual paper vertex on each terminal finger pad. Without
    # these anchors the random creases can dip away from the contact points.
    pads = []
    for _, material, (p, _, _, _), pose in parts:
        if material != 0:
            continue
        pad = p[90:130] if pose else p[140:182]
        pads.append(pad[np.argmin(np.linalg.norm(pad, axis=1))])
    vertices = unit(rng.normal(size=(106, 3)))
    vertices = vertices[(vertices @ unit(pads).T).max(axis=1) < 0.97]
    vertices = np.vstack([unit(pads), vertices])
    faces = ConvexHull(vertices).simplices
    points = vertices * rng.uniform(32.8, 39.4, (len(vertices), 1))
    points[: len(pads)] = pads
    pos = []
    tone = []
    for tri in faces:
        a, b, c = points[tri]
        if np.dot(a, np.cross(b - a, c - a)) < 0:
            b, c = c, b
        center = (a + b + c) / 3
        if rng.random() < 0.54:
            crease = center * rng.uniform(0.79, 0.94)
            pos.extend([a, b, crease, b, c, crease, c, a, crease])
            tone.extend([1, 1, 0.54] * 3)
        else:
            pos.extend([a, b, c])
            tone.extend([1] * 3)
    p = np.array(pos)
    f = np.arange(len(p)).reshape(-1, 3)
    parts.append(("PaperBall", 2, (p, f, normals(p, f), np.array(tone)), None))


def knuckles():
    # Sample the union of the palm and the five metacarpals into a small
    # temporary volume. Its filtered outer normals hide hard seams where
    # the independently articulated fingers meet the common palm.
    for extended in (False, True):
        skin = [(pose if extended and pose else base) for _, m, base, pose in parts if m == 0]
        volume = np.zeros((104, 84, 86), dtype=bool)

        def vox(p):
            return p / 1.8 + v(54, 58, 43)

        for j, (p, _, _, _) in enumerate(skin):
            rings = vox(p).reshape(-1, 14 if j == 0 else 10, 3)
            if j == 0:
                rings = rings[6:]
            else:
                rings = rings[:6]
            fraction = np.linspace(0, 1, 16)[:, None, None, None]
            slices = (rings[:-1] * (1 - fraction) + rings[1:] * fraction).reshape(-1, rings.shape[1], 3)
            centers = slices.mean(axis=1, keepdims=True)
            for u in np.linspace(0, 1, 12):
                shell = slices * (1 - u) + np.roll(slices, 1, axis=1) * u
                samples = (centers + (shell - centers) * fraction).reshape(-1, 3)
                ind = np.clip(samples.round().astype(int), 0, np.array(volume.shape) - 1)
                volume[tuple(ind.T)] = True
        field = np.gradient(-ndimage.gaussian_filter(volume.astype(float), 6.4))
        for j, (p, _, n, t) in enumerate(skin):
            if j == 0 and extended:
                continue
            strength = (
                np.repeat([0] * 8 + [0.25, 0.7, 0.94, 1, 1, 1], 14)
                if not j
                else np.repeat([1, 1, 0.92, 0.35], 10)
            )
            k = len(strength)
            q = vox(p[:k]).T
            soft = unit(np.array([ndimage.map_coordinates(axis, q, order=1) for axis in field]).T)
            n[:k] = unit(n[:k] * (1 - strength[:, None]) + soft * strength[:, None])
            if not extended:
                t[:k] += strength * (0.94 - t[:k])


def build(grip_only=False):
    parts.clear()
    forearm()
    fingers()
    if not grip_only:
        crumple()
    knuckles()
    # Roll the right palm up to expose the four fingers to the camera. All
    # vertices, including both poses and the paper, share this rigid frame.
    ya, pi = 0.4, 0.16
    cy, sy = np.cos(ya), np.sin(ya)
    cp, sp = np.cos(pi), np.sin(pi)
    rotate = v((cy, 0, -sy), (0, 1, 0), (sy, 0, cy)) @ v((1, 0, 0), (0, cp, sp), (0, -sp, cp))
    for name, _, base, release in parts:
        for geometry in (base, release):
            if geometry is None:
                continue
            p, f, n, _ = geometry
            p[:] = p @ rotate
            n[:] = n @ rotate
            if name == "Forearm_Palm":
                # Bring the proximal end down toward the lower-right corner.
                for j, drop in enumerate([56, 39, 22, 12, 6, 3, 1]):
                    p[14 * j : 14 * j + 14, 1] -= drop
                n[:] = normals(p, f)


def model_bytes():
    data = bytearray()
    scene = {
        "asset": {"version": "2.0", "generator": "Wort / hand model"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "RightHand", "children": []}],
        "meshes": [],
        "materials": [],
        "buffers": [],
        "bufferViews": [],
        "accessors": [],
    }
    for name, col, roughness in materials[: 1 + max(part[1] for part in parts)]:
        scene["materials"].append(
            {
                "name": name,
                "pbrMetallicRoughness": {
                    "baseColorFactor": [*color(col), 1],
                    "metallicFactor": 0,
                    "roughnessFactor": roughness,
                },
            }
        )

    def acc(values, index=False, position=False):
        k = len(scene["accessors"])
        a = np.array(values, dtype="<u2" if index else "<f4")
        block = a.tobytes()
        scene["bufferViews"].append(
            {
                "buffer": 0,
                "byteOffset": len(data),
                "byteLength": len(block),
                "target": 34963 if index else 34962,
            }
        )
        data.extend(block)
        data.extend(bytes(-len(data) % 4))
        item = {
            "bufferView": k,
            "componentType": 5123 if index else 5126,
            "count": int(a.size if index else len(a)),
            "type": "SCALAR" if index else "VEC3",
        }
        if position:
            item.update(min=a.min(axis=0).tolist(), max=a.max(axis=0).tolist())
        scene["accessors"].append(item)
        return k

    for name, mat, (p, f, n, tone), morph in parts:
        prim = {
            "attributes": {
                "POSITION": acc(p * 0.001, position=True),
                "NORMAL": acc(n),
                "COLOR_0": acc(np.tile(np.minimum(1, tone[:, None]), (1, 3))),
            },
            "indices": acc(f, True),
            "material": mat,
        }
        mesh = {"name": name, "primitives": [prim]}
        if morph:
            p2, _, n2, _ = morph
            prim["targets"] = [{"POSITION": acc((p2 - p) * 0.001, position=True), "NORMAL": acc(n2 - n)}]
            mesh.update(weights=[0], extras={"targetNames": ["Release"]})
        (scene["scenes"][0]["nodes"] if name == "PaperBall" else scene["nodes"][0]["children"]).append(
            len(scene["nodes"])
        )
        scene["nodes"].append({"name": name, "mesh": len(scene["meshes"])})
        scene["meshes"].append(mesh)
    return pack_glb(scene, data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--grip-only", action="store_true", help="Only the hand used in gameplay")
    group.add_argument("--preview-only", action="store_true", help="Only the hand and preview prop")
    parser.add_argument("--check", action="store_true", help="Compare in memory with the game models")
    args = parser.parse_args()
    for filename, grip_only in [("player-hand.glb", True), ("preview-hand.glb", False)]:
        if (args.grip_only and not grip_only) or (args.preview_only and grip_only):
            continue
        build(grip_only)
        finish(filename, model_bytes(), check=args.check)


if __name__ == "__main__":
    main()
