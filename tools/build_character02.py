"""Rebuild the wardrobe character from cross sections and embedded game textures."""

import argparse
import math
from hashlib import sha256
from struct import pack

from model_geometry import Pi, clamp, cos, sin, lerp, tube, connect, parts, model_bytes
from model_glb import ASSETS, embedded_textures, finish

FILE = "character02.glb"
ATLAS_SIZE = {"head": (1536, 1024), "body": (1254, 1254)}
HEAD_TEXTURE = {
    "image/webp": "0f9c66bc03c1ca645c0a5a438a53a7b9805b6a031113d8f60d33859d884fdbc5",
    "image/png": "69300af8cb94465c16e5e6176a62d449fd4adf8578ef63eeaff187bfeb20eab4",
}


def head():
    # y, half-width of the face, cheek plane, temple, rear, nose projection
    face = [
        (102, 105, 954, 1120, 1320, 0),
        (135, 157, 901, 1120, 1330, 0),
        (184, 192, 868, 1113, 1345, 0),
        (268, 214, 846, 1108, 1375, 0),
        (321, 220, 838, 1108, 1401, 0),
        (356, 220, 832, 1115, 1397, 0),
        (385, 222, 832, 1124, 1390, 4),
        (413, 221, 845, 1127, 1385, 13),
        (433, 221, 849, 1129, 1381, 16),
        (459, 222, 845, 1131, 1371, 22),
        (486, 217, 839, 1132, 1364, 30),
        (517, 213, 839, 1130, 1350, 46),
        (546, 211, 841, 1123, 1335, 65),
        (561, 209, 844, 1119, 1325, 70),
        (574, 206, 844, 1117, 1322, 67),
        (586, 203, 837, 1113, 1312, 39),
        (596, 201, 826, 1107, 1300, 10),
        (622, 194, 819, 1100, 1283, 6),
        (637, 190, 813, 1096, 1270, 5),
        (651, 185, 829, 1086, 1261, 4),
        (669, 178, 822, 1078, 1241, 7),
        (687, 166, 826, 1062, 1220, 4),
        (706, 151, 836, 1034, 1188, 6),
        (727, 130, 837, 1005, 1156, 6),
        (751, 108, 833, 973, 1110, 8),
        (774, 81, 844, 945, 1050, 6),
        (793, 55, 859, 911, 995, 1),
        (801, 20, 890, 911, 933, 0),
        (802, 0, 912, 912, 912, 0),
    ]

    def pos(x, y, q):
        return (x * 0.216, 24 + (y - 33) * 0.216, (1125 - q) * 0.216)

    for sign in (-1, 1):
        for f in (1, -1):
            rings = []
            for y, width, front, temple, back, ridge in face:
                ring = []
                for t in (0, 0.10, 0.19, 0.27, 0.36, 0.45, 0.56, 0.67, 0.76, 0.84, 0.9, 0.95, 0.986, 1):
                    q = temple + ((front if f > 0 else back) - temple) * math.sqrt(1 - t * t)
                    if f > 0:
                        w = 0.35 if 535 <= y <= 590 else 0.265
                        q -= ridge * max(0, 1 - (t / w) ** 2) ** 1.55
                        q += 15 * math.exp(-(((y - 429) / 25) ** 2) - ((t - 0.45) / 0.22) ** 2)
                        q -= 12 * math.exp(-(((y - 518) / 54) ** 2) - ((t - 0.58) / 0.24) ** 2)
                        q -= 8 * math.exp(-(((y - 640) / 47) ** 2) - ((t - 0.29) / 0.22) ** 2)
                    tx = 410 + sign * width * t * 0.975
                    if f < 0:
                        tx = 410 + sign * min(133, width) * t
                    ring.append((pos(sign * width * t, y, q), (tx, clamp(y, 147, 797))))
                rings.append(ring)
            connect("Face", "SkinHead", rings, sign * f < 0)
        areas = [
            (475, 215, 1120, 17, 14),
            (505, 224, 1125, 26, 34),
            (533, 228, 1127, 24, 44),
            (556, 223, 1124, 24, 42),
            (583, 215, 1119, 20, 28),
            (593, 211, 1119, 9, 10),
        ]
        ear = [
            (24 + (y - 33) * 0.216, x * 0.216, (1125 - m) * 0.216, r * 0.216, d * 0.216)
            for y, x, m, r, d in areas
        ]

        def euv(i, f, u, v, x, y, z, o):
            return (1125 - z / 0.216, areas[i][0])

        tube("Ear" + str(sign), "SkinHead", ear, 6, euv, sign)

    # Layered curtain hair. The opening gets wider at the temples. The
    # profile projection follows the nape below the line of the jaw.
    #  y, outer width, foremost profile x, parting width/2, hair edge x, rear
    hair = [
        (34, 28, 1115, 0, 1115, 1160),
        (49, 96, 1030, 0, 1030, 1260),
        (67, 148, 993, 0, 993, 1340),
        (90, 175, 955, 0, 955, 1370),
        (127, 212, 897, 0, 897, 1410),
        (155, 245, 864, 12, 869, 1434),
        (189, 263, 836, 38, 870, 1449),
        (227, 276, 808, 62, 860, 1460),
        (297, 305, 789, 88, 858, 1486),
        (333, 319, 782, 106, 866, 1492),
        (365, 327, 794, 123, 878, 1492),
        (393, 327, 800, 150, 901, 1494),
        (423, 321, 836, 169, 941, 1495),
        (451, 314, 900, 190, 985, 1487),
        (478, 300, 997, 211, 1038, 1478),
        (511, 292, 1064, 220, 1085, 1466),
        (538, 285, 1024, 247, 1174, 1460),
        (574, 281, 1098, 244, 1178, 1457),
        (607, 266, 1118, 217, 1175, 1450),
        (640, 251, 1129, 192, 1176, 1441),
        (683, 230, 1159, 169, 1181, 1413),
        (712, 216, 1168, 158, 1184, 1409),
        (748, 195, 1180, 151, 1190, 1401),
        (773, 180, 1203, 143, 1215, 1381),
        (795, 154, 1231, 127, 1241, 1371),
        (818, 106, 1274, 92, 1281, 1361),
        (838, 13, 1320, 9, 1328, 1335),
    ]
    for side in (-1, 1):
        front = []
        rear = []
        for y, width, tip, gap, edge, back in hair:
            temple = max(1120, edge + 0.44 * (back - edge))
            if y < 140:
                temple = (tip + back) * 0.5
            ring = []
            for i in range(13):
                a = i * Pi / 24
                t = sin(a)
                u = gap + (width - gap) * t
                if y <= 127:
                    q = temple + (tip - temple) * cos(a)
                else:
                    k = max(0.07, 0.21 - 0.14 * clamp((y - 310) / 186, 0, 1))
                    volume = clamp((y - 127) / 64, 0, 1) * clamp((548 - y) / 101, 0, 1)
                    flat = temple + (edge - temple) * cos(a)
                    bend = (
                        lerp(edge, tip, math.sqrt(t / k))
                        if t <= k
                        else lerp(tip, temple, 1 - math.sqrt(max(0, 1 - ((t - k) / (1 - k)) ** 2)))
                    )
                    q = lerp(flat, bend, volume)
                # Centre part, with two distinct, softly peaked banks.
                peak = 15 * max(0, 1 - u / 62) * clamp((174 - y) / 110, 0, 1)
                q += 4 * sin(a * 8 + side) * sin(a * 2)
                p = pos(side * u, y + peak, q)
                tex = (400 + side * u * (0.97 - 0.046 * t * t), max(64, y + peak))
                ring.append((p, tex))
            front.append(ring)
            ring = []
            for i in range(13):
                a = i * Pi / 24
                u = width * sin(a)
                q = temple + (back - temple) * cos(a)
                peak = 15 * max(0, 1 - u / 62) * clamp((174 - y) / 110, 0, 1)
                sx = clamp(
                    temple + 0.87 * (q - temple), 1165 if y < 515 else 1204 if y < 732 else 1285, 1474
                )
                ring.append((pos(side * u, y + peak, q), (sx, clamp(y, 78, 743))))
            rear.append(ring)

        # Split the UV seam on the corner, without interpolating across the
        # gap between the two regions of the head atlas.
        def profile(row):
            out = []
            for pt, _ in row:
                x, y, z = pt
                y = (y - 24) / 0.216 + 33
                q = 1125 - z / 0.216
                sx = clamp(
                    q,
                    940
                    if y < 390
                    else 990
                    if y < 435
                    else 1056
                    if y < 480
                    else 1112
                    if y < 512
                    else 1204
                    if y < 728
                    else 1285,
                    1434,
                )
                out.append((pt, (sx, clamp(y, 81, 722))))
            return out

        for i in range(len(front) - 1):
            left, right = front[i : i + 2]
            margin = 13 if i < 9 else 9 if i < 13 else 1
            connect("Curtains", "Hair", [left[:margin], right[:margin]], side < 0)
            connect(
                "Curtains", "Hair", [profile(left[margin - 1 :]), profile(right[margin - 1 :])], side < 0
            )
        connect("Nape", "Hair", rear, side > 0)
        # Close the inner edge of the hair against the forehead and neck.
        fold = []
        for row in front:
            (x, y, z), _ = row[0]
            fold.append([((x * 0.83, y - 2, z - 9), (1204, 434)), (row[0][0], (1238, 463))])
        connect("Fringe", "Hair", fold, side < 0)
        for first in (0, -1):
            cap = [
                [(p, (1192 + j * 4, 113 + 5 * k)) for j, (p, uv) in enumerate(r[first])]
                for k, r in enumerate([front, rear])
            ]
            connect("Part", "Hair", cap, side < 0)
        # Short tapered tufts at the sides of the fringe.
        for k, lock in enumerate(
            (
                [(204, 87, 846, 30), (288, 108, 840, 24), (342, 122, 852, 16), (402, 141, 887, 1)],
                [(299, 210, 865, 41), (371, 218, 864, 35), (420, 240, 925, 27), (494, 262, 1032, 1)],
                [(390, 216, 983, 30), (458, 224, 1027, 23), (519, 219, 1046, 16), (577, 213, 1054, 2)],
            )
        ):

            def hair_uv(i, f, u, v, x, y, z, o):
                return (401 + side * min(274, lock[i][1] + u * lock[i][3] + 32), min(lock[i][0], 455))

            rows = [
                (24 + (y - 33) * 0.216, x * 0.216, (1125 - q) * 0.216, w * 0.216, 0.18 * w)
                for y, x, q, w in lock
            ]
            tube("Lock" + str(k) + "_" + str(side), "Hair", rows, 4, hair_uv, side)


def atlas(i, f, u, v, x, y, z, o):
    return ((339 if f > 0 else 913) + f * x * 0.959, y)


def polo():
    # V notch and stand collar, from the front and back neckline measurements.
    for f in (1, -1):
        bands = []
        for k in range(8):
            row = []
            for j in range(33):
                a = Pi * (j / 32 - 0.5)
                u = sin(a)
                v = cos(a)
                notch = 210 + 43 * v**4 + 37 * max(0, 1 - abs(u) * 3.25) if f > 0 else 210 - 2 * v
                y, rx, depth, z0 = [
                    (129, 29, 39, -6),
                    (169, 35, 41, -5),
                    (198, 37, 42, -5),
                    (notch, 39, 47 + 22 * v if f > 0 else 47, -4),
                    (notch + 1, 43, 51 + 22 * v if f > 0 else 51, -4),
                    (232 + v**4 * 64 if f > 0 else 234, 71, 72, -3),
                    (264 + v**4 * 42 if f > 0 else 263, 122, 77, -2),
                    (318, 114, 80, 0),
                ][k]
                x = u * rx
                sy = clamp(y, 194, 249) if k < 4 and f > 0 else y
                if f < 0 and k <= 3:
                    sy = 198
                if k <= 3:
                    tx = 340 + u * 30
                else:
                    tx = (339 if f > 0 else 913) + f * x * (0.85 if k < 7 else 0.97)
                row.append(((x, y, z0 + f * v * depth), (tx, sy)))
            bands.append(row)
        connect("Neck", "Skin", bands[:4], f < 0)
        connect("Yoke", "StripePolo", bands[3:], f < 0)
    # True folded tips extend above the striped chest on both sides.
    for s in (-1, 1):
        rows = []
        for inner, outer in [
            ((36, 210, 11), (42, 213, 0)),
            ((25, 235, 39), (62, 232, 18)),
            ((14, 250, 56), (59, 255, 41)),
            ((46, 274, 50), (51, 277, 45)),
        ]:
            rows.append(
                [((x * s, y, z), (340 + s * x, clamp(y, 214, 267))) for x, y, z in [inner, outer]]
            )
        connect("FoldedCollar", "StripePolo", rows, s < 0)
    torso = [
        (318, 0, 0, 114, 80),
        (345, 0, 0, 112, 81),
        (378, 0, 0, 109, 76),
        (401, 0, 0, 104, 72),
        (437, 0, 0, 95, 67),
        (468, 0, 0, 89, 64),
        (485, 0, 0, 86, 63),
        (496, 0, 0, 85, 62),
        (507, 0, 0, 81, 60),
    ]
    tube("TuckedPolo", "StripePolo", torso, 16, atlas, cap=(False, True))
    tube(
        "Belt",
        "Trim",
        [(504, 0, 0, 83, 62), (509, 0, 0, 86, 65), (528, 0, 0, 89, 67), (533, 0, 0, 87, 66)],
        16,
        atlas,
    )

    def buckle_uv(i, f, u, v, x, y, z, o):
        return (340 + 14 * u, y)

    tube(
        "Buckle",
        "Trim",
        [(511, 1, 65, 13, 3), (514, 1, 67, 14, 4), (531, 1, 67, 14, 4), (534, 1, 65, 13, 3)],
        6,
        buckle_uv,
    )


def arm(s):
    suffix = "_L" if s > 0 else "_R"
    # Tilt the sleeve and cuff toward the elbow so the stripes wrap the arm.
    for f in (1, -1):
        bands = []
        for i, (y, cx, r, depth, tilt) in enumerate(
            [
                (253, 96, 6, 13, 1),
                (267, 110, 19, 32, 4),
                (288, 125, 26, 45, 11),
                (319, 134, 34, 48, 17),
                (359, 148, 34, 46, 16),
                (399, 159, 33, 42, 16),
                (405, 160, 31, 40, 15),
                (419, 164, 29, 38, 14),
                (422, 165, 27, 36, 13),
            ]
        ):
            ring = []
            for j in range(13):
                a = (j / 12 - 0.5) * Pi
                u, v = sin(a), f * cos(a)
                x = cx + u * r
                yy = y - tilt * u
                ty = yy if i < 8 else yy - 5
                # Map the outer edge a few pixels inside the sleeve boundary.
                lim = 132 + (ty - 266) * 0.45 if ty > 266 else 65 + (ty - 232) * 1.94
                tx = min(cx + u * (r - 5), lim - 5)
                if i >= 6:
                    tx = min(tx, 182)
                ring.append(((x * s, yy, depth * v), ((339 if f > 0 else 913) + s * f * tx, ty)))
            bands.append(ring)
        connect("ShortSleeve" + suffix, "StripePolo", bands, s * f < 0)
        end = [((165 * s, 422, 0), (511, 415)) for _ in bands[-1]]
        connect("RibCuff" + suffix, "StripePolo", [bands[-1], end], s * f < 0)

    def skin_uv(i, f, u, v, x, y, z, o):
        return (339 + o[0] + u * o[1] * 0.82, clamp(y, 440, 596))

    tube(
        "Arm" + suffix,
        "Skin",
        [
            (391, 156, 0, 23, 26, 170, 13),
            (420, 163, -3, 23, 26, 170, 14),
            (447, 174, -4, 22, 25, 174, 16),
            (468, 181, -3, 25, 27, 181, 18),
            (489, 189, -1, 25, 27, 189, 19),
            (511, 197, 2, 23, 25, 196, 18),
            (543, 209, 8, 19, 21, 210, 15),
            (575, 217, 14, 15, 17, 217, 11),
            (599, 222, 21, 14, 16, 222, 9),
            (610, 222, 23, 15, 16, 222, 9),
        ],
        8,
        skin_uv,
        s,
    )

    def hand_uv(i, f, u, v, x, y, z, o):
        return (564 + u * 8, clamp(y, 606, 636))

    def tip_uv(i, f, u, v, x, y, z, o):
        return (573 + u * 3, clamp(y, 643, 680))

    tube(
        "Palm" + suffix,
        "Skin",
        [
            (590, 222, 19, 13, 16),
            (608, 224, 22, 17, 22),
            (628, 225, 22, 19, 27),
            (647, 227, 22, 18, 28),
            (657, 229, 22, 15, 26),
        ],
        8,
        hand_uv,
        s,
    )
    tube(
        "Thumb" + suffix,
        "Skin",
        [
            (619, 218, 40, 10, 9),
            (637, 215, 48, 10, 10),
            (659, 216, 54, 8, 9),
            (670, 218, 54, 7, 7),
            (674, 218, 54, 4, 4),
        ],
        5,
        hand_uv,
        s,
    )
    for i, name in enumerate(["Index", "Middle", "Ring", "Little"]):
        z = 42 - i * 13
        h = [59, 66, 61, 49][i]
        tube(
            name + suffix,
            "Skin",
            [
                (643, 228 + i, z, 10, 7.6),
                (660, 231 + i, z, 9, 7.4),
                (648 + 0.60 * h, 229 + i, z + 1, 8, 7.1),
                (648 + 0.9 * h, 224 + i, z + 3, 7, 6),
                (648 + h, 222 + i, z + 4, 4, 5),
            ],
            4,
            tip_uv,
            s,
        )


def trousers():
    tube(
        "HighWaist",
        "Denim",
        [
            (527, 0, 0, 88, 65),
            (542, 0, 0, 91, 67),
            (573, 0, -1, 102, 71),
            (614, 0, -3, 113, 77),
            (658, 0, -4, 120, 82),
            (691, 0, -4, 123, 84),
        ],
        16,
        atlas,
        cap=(True, False),
    )
    for side in (-1, 1):
        suffix = "_L" if side > 0 else "_R"
        for f in (1, -1):
            rings = []
            for idx, (y, cx, r, depth, cz, t) in enumerate(
                [
                    (691, 61.5, 61.5, 84, -4, 0),
                    (724, 63, 63, 82, -3, 0.43),
                    (756, 65, 65, 79, -1, 0.71),
                    (793, 68, 67, 78, 2, 1),
                    (842, 74, 66, 79, 8, 1),
                    (910, 80, 67, 79, 12, 1),
                    (970, 82, 69, 80, 8, 1),
                    (1034, 86, 71, 81, 4, 1),
                    (1089, 89, 75, 84, 5, 1),
                    (1110, 89, 76, 88, 8, 1),
                    (1125, 89, 76, 91, 10, 1),
                    (1136, 89, 74, 84, 10, 1),
                    (1153, 89, 75, 91, 13, 1),
                    (1172, 89, 68, 81, 14, 1),
                    (1187, 89, 63, 79, 15, 1),
                    (1198, 89, 54, 75, 12, 1),
                    (1201, 89, 45, 66, 12, 1),
                ]
            ):
                ring = []
                for j in range(13):
                    a = (j / 12 - 0.5) * Pi
                    u = sin(a)
                    waist = clamp((j - 4) * Pi / 16, 0, Pi / 2)
                    x = lerp(123 * sin(waist), cx + r * u, t)
                    z = cz + depth * f * lerp(cos(waist) * min(j / 4, 1), cos(a), t)
                    yy = y
                    if y >= 1089:
                        z += cos(a) * sin(a * 5 + side * y / 18) * 4
                        yy += 5 * cos(a) * sin(a * 3 + side * y / 15)
                    if y >= 1172:
                        yy -= max(0, y - 1172) * cos(a) ** 2 * (0.9 if f > 0 else 0.43)
                    if idx == 0:
                        yy += max(0, 4 - j) * 18
                    off = x * 0.96 if idx < 4 else cx + (r - 6) * u
                    uv = ((338 if f > 0 else 912) + side * f * off, min(yy, 1161 if f > 0 else 1175))
                    ring.append(((side * x, yy, z), uv))
                rings.append(ring)
            connect("WideLeg" + suffix, "Denim", rings, side * f < 0)

        def kicks(i, f, u, v, x, y, z, o):
            return (
                (428 + 29 * u, clamp(y, 1184, 1215)) if f == 1 else (1003 + 29 * u, clamp(y, 1190, 1215))
            )

        def sole(i, f, u, v, x, y, z, o):
            return (428 + 31 * u, clamp(y, 1215, 1226))

        shoe = [
            (1142, 89, 0, 35, 46),
            (1169, 90, 10, 36, 67),
            (1186, 90, 21, 36, 82),
            (1207, 90, 33, 38, 96),
            (1214, 90, 35, 39, 99),
        ]
        tube("Trainer" + suffix, "Sneaker", shoe, 10, kicks, side)
        tube(
            "Sole" + suffix,
            "Sneaker",
            [(1212, 90, 35, 40, 100), (1225, 90, 35, 40, 100), (1229, 90, 35, 39, 98)],
            10,
            sole,
            side,
        )


HEAD_MESH = "f1b6e51aceca6875ab8f5f9a858d13e1be1dd132bb2490fd2a4e097b019d7de3"


def geometry_id():
    """Include head positions and UVs, independent of the outfit atlas."""
    digest = sha256()
    for (name, mat), tris in parts.items():
        digest.update((name + "|" + mat).encode("ascii"))
        for tri in tris:
            for p, uv in tri:
                digest.update(pack("<5f", *p, *uv))
    return digest.hexdigest()


def texture_name(material):
    return "head" if material in ("SkinHead", "Hair") else "body"


def build():
    textures = embedded_textures(ASSETS / FILE)
    mime, head_bytes = textures["head"]
    if sha256(head_bytes).hexdigest() != HEAD_TEXTURE.get(mime):
        raise ValueError("The embedded head texture differs from the game asset.")
    parts.clear()
    head()
    if any(texture_name(material) != "head" for _, material in parts):
        raise ValueError("Every head component must use the head texture.")
    if geometry_id() != HEAD_MESH:
        raise ValueError("Head geometry or UV layout changed.")
    polo()
    arm(1)
    arm(-1)
    trousers()
    return model_bytes("Character02", 1.80 / 1205, 1229, textures, texture_name, ATLAS_SIZE)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare in memory with the game model")
    args = parser.parse_args()
    finish(FILE, build(), check=args.check)
