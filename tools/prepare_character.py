"""
Bereitet die gezeichnete Spielfigur für das Spiel auf (optionales Hilfsskript).

Eingabe (assets-src/charakter/):
  cloudi_charakter.png        Einzelpose
  cloudi_charakter_walk.png   4 Laufbilder im 2 × 2 Raster

Ablauf: Kunstpixel-Raster erkennen, jedes Kunstpixel in der Mitte abtasten (macht weich
hochskalierte Pixelkunst wieder scharf), blauen Hintergrund entfernen, Frames zuschneiden
und mit doppelten Kunstpixeln in die Spritesheets setzen. Füsse auf FOOT_Y, Kopfmitte auf ANCHOR_X.

Ausgabe (public/assets/final/): nimbus_run.png, nimbus_jump.png, nimbus_fall.png,
nimbus_land.png, nimbus_hurt.png

Aufruf:  python3 tools/prepare_character.py
Benötigt Python 3 mit Pillow und numpy (pip3 install pillow numpy).
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src" / "charakter"
OUT = ROOT / "public" / "assets" / "final"

FRAME_W, FRAME_H = 144, 128  # muss zu src/config/assetSpec.js passen
SCALE = 2  # ein Kunstpixel = 2 × 2 Bildpixel
ANCHOR_X = 79  # Kopfmitte (= Mitte der Kollisionsbox)
FOOT_Y = 126  # Unterkante der Schuhe
BG = np.array([105, 195, 248])  # Hintergrundblau der Zeichnungen


def fit_grid(profile, p0, spread):
    """Rasterabstand und Versatz, bei denen die meisten Farbkanten auf Rastergrenzen liegen."""
    best = (-1, p0, 0)
    n = len(profile)
    for p in np.arange(p0 - spread, p0 + spread, 0.002):
        for ph in np.arange(0, p, 0.5):
            idx = np.round(np.arange(ph, n - 1, p)).astype(int)
            s = profile[idx].sum() / len(idx)
            if s > best[0]:
                best = (s, p, ph)
    return best[1], best[2]


def to_native(path, p0, spread):
    im = np.array(Image.open(path).convert("RGB")).astype(int)
    blue = np.abs(im - BG).sum(2) < 60
    ys, xs = np.where(blue)
    crop = im[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    ex = (np.abs(np.diff(crop, axis=1)).sum(2) > 60).sum(0).astype(float)
    ey = (np.abs(np.diff(crop, axis=0)).sum(2) > 60).sum(1).astype(float)
    px, phx = fit_grid(ex, p0, spread)
    py, phy = fit_grid(ey, p0, spread)
    cx = np.arange(phx - px / 2, crop.shape[1], px)
    cy = np.arange(phy - py / 2, crop.shape[0], py)
    cx = cx[(cx >= 0) & (cx < crop.shape[1])]
    cy = cy[(cy >= 0) & (cy < crop.shape[0])]
    r = max(1, int(px * 0.2))
    out = np.zeros((len(cy), len(cx), 4), np.uint8)
    for j, y in enumerate(cy):
        for i, x in enumerate(cx):
            yy, xx = int(y), int(x)
            c = np.median(crop[max(0, yy - r) : yy + r + 1, max(0, xx - r) : xx + r + 1].reshape(-1, 3), axis=0)
            out[j, i, :3] = c
            out[j, i, 3] = 0 if np.abs(c - BG).sum() < 70 else 255
    return clean(out)


def components(alpha):
    """Zusammenhängende sichtbare Bereiche: Liste von Pixel-Listen."""
    h, w = alpha.shape
    seen = np.zeros_like(alpha, bool)
    comps = []
    for y in range(h):
        for x in range(w):
            if alpha[y, x] and not seen[y, x]:
                stack, comp = [(y, x)], []
                seen[y, x] = True
                while stack:
                    cy, cx = stack.pop()
                    comp.append((cy, cx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and alpha[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            stack.append((ny, nx))
                comps.append(comp)
    return comps


def clean(img):
    """Bläuliche Randpixel und kleine Splitter entfernen."""
    a = img[..., 3] > 0
    rgb = img[..., :3].astype(int)
    bluish = (rgb[..., 2] > rgb[..., 0] + 35) & (rgb[..., 2] > rgb[..., 1] + 10)
    # nur am Rand der Figur (neben Transparenz)
    pad = np.pad(~a, 1, constant_values=True)
    edge = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
    img[bluish & edge & a, 3] = 0
    for comp in components(img[..., 3] > 0):
        if len(comp) < 8:
            for y, x in comp:
                img[y, x, 3] = 0
    return img


def crop_alpha(img):
    ys, xs = np.where(img[..., 3] > 0)
    return img[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]


def head_center_x(img):
    """Mitte der weissen Wolke (ohne grünes Band) im oberen Teil des Bilds."""
    h = img.shape[0]
    rgb = img[: int(h * 0.55), :, :3].astype(int)
    white = (rgb.min(2) > 190) & (img[: int(h * 0.55), :, 3] > 0)
    xs = np.where(white)[1]
    return xs.mean()


def split_walk(img):
    """Die vier Laufbilder (2 × 2) trennen: grosse Bereiche nach Quadrant gruppieren."""
    h, w = img.shape[:2]
    frames = [[] for _ in range(4)]
    for comp in components(img[..., 3] > 0):
        ys = [p[0] for p in comp]
        xs = [p[1] for p in comp]
        q = (1 if np.mean(ys) > h / 2 else 0) * 2 + (1 if np.mean(xs) > w / 2 else 0)
        frames[q].extend(comp)
    out = []
    for comp in frames:
        f = np.zeros_like(img)
        for y, x in comp:
            f[y, x] = img[y, x]
        out.append(crop_alpha(f))
    return out


def x_eyes(img):
    """Treffer-Pose: dunkle Augen durch kleine X ersetzen."""
    img = img.copy()
    h = img.shape[0]
    rgb = img[..., :3].astype(int)
    dark = (rgb.sum(2) < 200) & (img[..., 3] > 0)
    white = rgb.min(2) > 190
    eyes = []
    for comp in components(dark):
        ys = [p[0] for p in comp]
        xs = [p[1] for p in comp]
        if len(comp) > 20 or min(ys) < h * 0.2 or max(ys) > h * 0.6:
            continue
        y0, y1, x0, x1 = min(ys), max(ys), min(xs), max(xs)
        ring = white[max(0, y0 - 1) : y1 + 2, max(0, x0 - 1) : x1 + 2]
        if ring.mean() > 0.45:
            eyes.append((y0, y1, x0, x1))
    fill = np.array([248, 249, 252, 255], np.uint8)
    ink = np.array([20, 22, 40, 255], np.uint8)
    for y0, y1, x0, x1 in eyes:
        img[y0 : y1 + 1, x0 : x1 + 1] = fill
        cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
        for d in range(-2, 2):
            for yy, xx in ((cy + d, cx + d), (cy + d, cx - d - 1)):
                if 0 <= yy < h and 0 <= xx < img.shape[1]:
                    img[yy, xx] = ink
    return img


def place(art, sink=0):
    """Kunstpixel-Bild verdoppeln und auf den Frame setzen (Kopfmitte, Füsse)."""
    big = np.array(Image.fromarray(art).resize((art.shape[1] * SCALE, art.shape[0] * SCALE), Image.NEAREST))
    frame = np.zeros((FRAME_H, FRAME_W, 4), np.uint8)
    x = int(round(ANCHOR_X - head_center_x(art) * SCALE - SCALE / 2))
    y = FOOT_Y - big.shape[0] + sink
    ys, xs = np.where(big[..., 3] > 0)
    for name, cut in (("links", -(x + xs.min())), ("oben", -(y + ys.min())), ("rechts", x + xs.max() + 1 - FRAME_W)):
        if cut > 0:
            print(f"  Hinweis: Figur ragt {cut} px nach {name} aus dem Frame")
    sx0, sy0 = max(0, -x), max(0, -y)
    dx0, dy0 = max(0, x), max(0, y)
    w = min(big.shape[1] - sx0, FRAME_W - dx0)
    h = min(big.shape[0] - sy0, FRAME_H - dy0)
    frame[dy0 : dy0 + h, dx0 : dx0 + w] = big[sy0 : sy0 + h, sx0 : sx0 + w]
    return frame


def sheet(frames):
    return Image.fromarray(np.concatenate(frames, axis=1))


# ---------------------------------------------------------------------------
# Rig: Körper, Beine und Schuhe getrennt, damit die Beine richtig laufen können.
# Koordinaten in Kunstpixeln der Einzelpose (68 × 61, Schuhsohle auf Zeile 60).

INK = np.array([20, 22, 40, 255], np.uint8)
LEG = np.array([200, 204, 218, 255], np.uint8)
LEG_HI = np.array([240, 242, 250, 255], np.uint8)
HIP_BACK, HIP_FRONT = (30, 36), (43, 36)  # (x, y), wo die Beine aus der Wolke kommen
CENTER = (37, 37)  # Bezugspunkt der Fussbahnen
ANKLE_F, ANKLE_B = (45, 45), (21, 39)  # Knöchel der beiden gezeichneten Schuhe
PAD_X, PAD_TOP = 8, 3  # Rand der Arbeitsfläche
CANVAS_W, CANVAS_H = 68 + 2 * PAD_X, 61 + PAD_TOP
GROUND = CANVAS_H - 1  # unterste Zeile = Sohle
NONE, BODY, LEGS, SHOE = 0, 1, 2, 3


def flood(mask, seed):
    """4-zusammenhängender Bereich von mask, der seed (y, x) enthält."""
    out = np.zeros_like(mask)
    stack = [seed]
    while stack:
        y, x = stack.pop()
        if 0 <= y < mask.shape[0] and 0 <= x < mask.shape[1] and mask[y, x] and not out[y, x]:
            out[y, x] = True
            stack += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    return out


def split_parts(single):
    """Einzelpose in Körper, vorderen Schuh (flach) und hinteren Schuh (hochgekickt) zerlegen."""
    h, w = single.shape[:2]
    yy, xx = np.mgrid[:h, :w]
    a = single[..., 3] > 0
    back = flood(a & (yy >= 31) & ((xx <= 21) | ((xx <= 24) & (yy >= 43))), (45, 10))
    front = a & (((yy >= 44) & (xx >= 38)) | ((yy >= 40) & (xx >= 48)))
    body = a & (yy <= 36) & ~back
    for comp in components(body):  # Reste der alten Beine (kleine Splitter) entfernen
        if len(comp) < 15:
            for y, x in comp:
                body[y, x] = False

    def cut(mask, anchor):
        img = np.where(mask[..., None], single, 0).astype(np.uint8)
        ys, xs = np.where(mask)
        y0, x0 = ys.min(), xs.min()
        return img[y0 : ys.max() + 1, x0 : xs.max() + 1], (anchor[0] - x0, anchor[1] - y0)

    return np.where(body[..., None], single, 0).astype(np.uint8), cut(front, ANKLE_F), cut(back, ANKLE_B)


def rotate_part(part, deg):
    """Schuh um den Knöchel drehen (8-fach vergrössert drehen, dann zurück: bleibt pixelig)."""
    img, (ax, ay) = part
    if deg == 0:
        return img, (ax, ay)
    pad = 24
    big = np.zeros((img.shape[0] + 2 * pad, img.shape[1] + 2 * pad, 4), np.uint8)
    big[pad : pad + img.shape[0], pad : pad + img.shape[1]] = img
    k = 8
    up = Image.fromarray(big).resize((big.shape[1] * k, big.shape[0] * k), Image.NEAREST)
    cx, cy = (ax + pad + 0.5) * k, (ay + pad + 0.5) * k
    rot = up.rotate(deg, resample=Image.NEAREST, center=(cx, cy))
    out = np.array(rot.resize((big.shape[1], big.shape[0]), Image.NEAREST))
    ys, xs = np.where(out[..., 3] > 0)
    y0, x0 = ys.min(), xs.min()
    return out[y0 : ys.max() + 1, x0 : xs.max() + 1], (ax + pad - x0, ay + pad - y0)


def stamp(canvas, labels, img, x, y, label, shade=1.0):
    """img mit linker oberer Ecke auf (x, y) setzen (nur sichtbare Pixel)."""
    h, w = img.shape[:2]
    for j in range(h):
        for i in range(w):
            if img[j, i, 3] == 0:
                continue
            cy, cx = y + j, x + i
            if 0 <= cy < canvas.shape[0] and 0 <= cx < canvas.shape[1]:
                px = img[j, i].astype(float)
                px[:3] *= shade
                canvas[cy, cx] = px.astype(np.uint8)
                labels[cy, cx] = label


def draw_leg(canvas, labels, hip, ankle, shade=1.0):
    """Gummibein als Kurve mit Knie nach vorne: dunkle Kontur, helle Füllung."""
    (hx, hy), (ax, ay) = hip, ankle
    length = max(1.0, np.hypot(ax - hx, ay - hy))
    bend = max(0.0, 13 - length) * 0.45 + 1.0  # kurzes Bein = stärker gebeugt
    mx, my = (hx + ax) / 2 + bend, (hy + ay) / 2 - bend * 0.3
    pts = []
    for t in np.linspace(0, 1, 40):
        x = (1 - t) ** 2 * hx + 2 * (1 - t) * t * mx + t * t * ax
        y = (1 - t) ** 2 * hy + 2 * (1 - t) * t * my + t * t * ay
        pts.append((x, y))
    for radius, color in ((2.7, INK), (1.7, LEG), (0.6, LEG_HI)):
        c = color.astype(float)
        c[:3] *= shade
        for x, y in pts:
            for cy in range(int(y - 3), int(y + 4)):
                for cx in range(int(x - 3), int(x + 4)):
                    if (cx - x + 0.5) ** 2 + (cy - y + 0.5) ** 2 <= radius * radius and 0 <= cy < canvas.shape[0] and 0 <= cx < canvas.shape[1]:
                        canvas[cy, cx] = c.astype(np.uint8)
                        labels[cy, cx] = LEGS


def foot(parts, spec):
    """spec = (dx, dy | 'g', sprite 'F'/'B', Drehung): Schuhbild, Knöchel, Lage auf der Fläche."""
    dx, dy, which, deg = spec
    img, (ax, ay) = rotate_part(parts[which], deg)
    kx = CENTER[0] + PAD_X + dx
    if dy == "g":  # Sohle auf den Boden
        ky = GROUND - (img.shape[0] - 1 - ay)
    else:
        ky = CENTER[1] + PAD_TOP + dy
    return img, (kx, ky), (kx - ax, ky - ay)


def compose(body, parts, near, far, bob=0):
    """Ein Frame: hinteres Bein und Schuh, Körper, vorderes Bein und Schuh. Gibt Bild und Ebenen."""
    canvas = np.zeros((CANVAS_H, CANVAS_W, 4), np.uint8)
    labels = np.zeros((CANVAS_H, CANVAS_W), np.uint8)
    hip_far = (HIP_BACK[0] + PAD_X, HIP_BACK[1] + PAD_TOP + bob)
    hip_near = (HIP_FRONT[0] + PAD_X, HIP_FRONT[1] + PAD_TOP + bob)
    img, ankle, pos = foot(parts, far)
    draw_leg(canvas, labels, hip_far, ankle, 0.86)
    stamp(canvas, labels, img, *pos, SHOE, 0.86)
    stamp(canvas, labels, body, PAD_X, PAD_TOP + bob, BODY)
    img, ankle, pos = foot(parts, near)
    draw_leg(canvas, labels, hip_near, ankle)
    stamp(canvas, labels, img, *pos, SHOE)
    return canvas, labels


# Fussbahn eines Schritts (8 Phasen). Abstand zum Bezugspunkt, 'g' = auf dem Boden,
# F = flacher Schuh, B = hochgekickter Schuh, Drehung in Grad (positiv = Spitze hoch).
STRIDE = [
    (8, "g", "F", 10),  # 0 aufsetzen mit der Ferse
    (7, "g", "F", 0),  # 1 tragen
    (2, "g", "F", 0),  # 2 unter dem Körper
    (-4, "g", "F", -14),  # 3 Ferse hebt ab
    (-11, 6, "F", -40),  # 4 abstossen
    (-16, 2, "B", 0),  # 5 hinten hochgekickt
    (-6, 0, "F", -32),  # 6 nach vorne schwingen, Knie hoch
    (5, 3, "F", 16),  # 7 nach vorne greifen
]
BOB = [0, 1, 1, -1, 0, 1, 1, -1]  # Körper sinkt beim Tragen, steigt beim Abstossen


def run_frames(body, parts):
    n = len(STRIDE)
    return [compose(body, parts, STRIDE[k], STRIDE[(k + n // 2) % n], BOB[k]) for k in range(n)]


def shoes_only(canvas, labels):
    return np.where((labels == SHOE)[..., None], canvas, 0).astype(np.uint8)


def save_pair(name, composed):
    """Spritesheet plus passende Schuh-Ebene (wird im Spiel je nach Schuh eingefärbt)."""
    full = [place(c) for c, _ in composed]
    shoes = [place_like(c, shoes_only(c, l)) for c, l in composed]
    sheet(full).save(OUT / f"{name}.png")
    sheet(shoes).save(OUT / f"{name}_shoes.png")


def place_like(ref, art):
    """art genau wie ref setzen (gleicher Versatz), auch wenn art selbst keine Wolke hat."""
    big = np.array(Image.fromarray(art).resize((art.shape[1] * SCALE, art.shape[0] * SCALE), Image.NEAREST))
    frame = np.zeros((FRAME_H, FRAME_W, 4), np.uint8)
    x = int(round(ANCHOR_X - head_center_x(ref) * SCALE - SCALE / 2))
    y = FOOT_Y - big.shape[0]
    sx0, sy0 = max(0, -x), max(0, -y)
    dx0, dy0 = max(0, x), max(0, y)
    w = min(big.shape[1] - sx0, FRAME_W - dx0)
    h = min(big.shape[0] - sy0, FRAME_H - dy0)
    frame[dy0 : dy0 + h, dx0 : dx0 + w] = big[sy0 : sy0 + h, sx0 : sx0 + w]
    return frame


def main():
    single = crop_alpha(to_native(SRC / "cloudi_charakter.png", 20.4, 1.2))
    print(f"Einzelpose {single.shape[1]} × {single.shape[0]} Kunstpixel")
    body, front, back = split_parts(single)
    parts = {"F": front, "B": back}

    save_pair("nimbus_run", run_frames(body, parts))
    save_pair(
        "nimbus_jump",
        [
            compose(body, parts, (8, 6, "F", 8), (-15, 2, "B", 0), -1),  # Absprung
            compose(body, parts, (7, 2, "F", 22), (-8, -1, "B", -40), -2),  # Steigen, Beine angezogen
        ],
    )
    save_pair("nimbus_fall", [compose(body, parts, (4, 8, "F", -12), (-7, 7, "F", -24), 0)])
    save_pair("nimbus_land", [compose(body, parts, (7, "g", "F", 0), (-6, "g", "F", 0), 3)])
    save_pair("nimbus_hurt", [compose(x_eyes(body), parts, (9, 5, "F", 25), (-14, 2, "B", 15), 0)])
    print("Gespeichert in", OUT)


if __name__ == "__main__":
    main()
