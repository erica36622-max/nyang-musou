#!/usr/bin/env python3
"""gen_ui.py — Button Jam: Stitched (Godot 4) UI · 아이콘 · 앱 아이콘 · 스플래시 생성기.

생성물
  assets/ui/box_{red,blue,green,amber,purple,pink}.png · box_empty.png · box_lid.png
  assets/ui/slot.png · slot_on.png · hole.png · hole_on.png · vignette.png · edge_glow.png
  assets/icons/*.png (coin key scissors hole undo box sound mute gift gear star star_off ad haptic globe)
  assets/fx/scissors_cursor.png · confetti.png
  assets/icon_1024.png · assets/splash.png
"""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
A = os.path.join(ROOT, "assets")

COLORS6 = ["red", "blue", "green", "amber", "purple", "pink"]
BOX_COL = {
    "red": ("#e2455a", "#b3182b", "#4a0810"),
    "blue": ("#4a78e8", "#1f45b0", "#0a1740"),
    "green": ("#35b980", "#127a4c", "#06301c"),
    "amber": ("#ffc14a", "#d08610", "#5a3206"),
    "purple": ("#a468e8", "#6a2fa8", "#2a0e4a"),
    "pink": ("#ffb8cc", "#d8809a", "#6a2a3e"),
}
GOLD = (232, 194, 122)


def hx(c, a=255):
    c = c.lstrip("#")
    return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), a)


def rgb(c):
    c = c.lstrip("#")
    return np.array([int(c[0:2], 16) / 255.0, int(c[2:4], 16) / 255.0, int(c[4:6], 16) / 255.0], np.float32)


def vgrad(w, h, stops, horizontal=False):
    """stops [(pos, #hex, alpha)] -> RGBA array"""
    t = (np.arange(w, dtype=np.float32)[None, :] / max(1, w - 1) * np.ones((h, 1), np.float32)) if horizontal \
        else (np.arange(h, dtype=np.float32)[:, None] / max(1, h - 1) * np.ones((1, w), np.float32))
    ts = [s[0] for s in stops]
    out = np.zeros((h, w, 4), np.float32)
    for c in range(3):
        out[..., c] = np.interp(t, ts, [rgb(s[1])[c] for s in stops])
    out[..., 3] = np.interp(t, ts, [s[2] / 255.0 for s in stops])
    return out


def rounded_mask(w, h, x, y, rw, rh, rad, ss=1):
    im = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([x * ss, y * ss, (x + rw) * ss - 1, (y + rh) * ss - 1], radius=rad * ss, fill=255)
    if ss > 1:
        im = im.resize((w, h), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255.0


def blur_arr(arr, r):
    im = Image.fromarray(np.clip(arr * 255, 0, 255).astype(np.uint8), "L")
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255.0


def save_rgba(arr, path):
    Image.fromarray(np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8), "RGBA").save(path, optimize=True)


def comp(dst, rgb_arr, a):
    """source-over onto dst (h,w,4) straight alpha"""
    a = np.clip(a, 0, 1)[..., None]
    da = dst[..., 3:4]
    dc = dst[..., :3]
    na = a + da * (1 - a)
    nc = np.where(na > 1e-6, (rgb_arr * a + dc * da * (1 - a)) / np.maximum(na, 1e-6), 0)
    dst[..., :3] = nc
    dst[..., 3] = na[..., 0]


# ───────────────────────── boxes / slots / holes ─────────────────────────
def gen_boxes():
    W, H = 450, 264          # logical 225 × 132 (2 px per logical px)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # box radius 22 logical → 44 px
    mask = rounded_mask(W, H, 0, 0, W, H, 44, 2)
    t = np.clip(yy / 24.0 * 0.55, 0, 1)            # radial from top center
    dx = (xx - W / 2) / (W * 0.62)
    dy = (yy - 0) / (H * 1.25)
    rd = np.clip(np.sqrt(dx * dx + dy * dy) * 1.05, 0, 1)
    for c, (cL, cC, cD) in BOX_COL.items():
        rgb_arr = np.zeros((H, W, 3), np.float32)
        stops = [0.0, 0.44, 1.0]
        cols = [rgb(cL), rgb(cC), rgb(cD)]
        for ch in range(3):
            rgb_arr[..., ch] = np.interp(rd, stops, [cols[0][ch], cols[1][ch], cols[2][ch]])
        arr = np.zeros((H, W, 4), np.float32)
        arr[..., :3] = rgb_arr
        arr[..., 3] = 1.0
        # inner shadow (inset)
        inner_dark = np.clip(1 - blur_arr(mask, 16) * 1.15, 0, 1) * 0.45
        comp(arr, np.zeros((H, W, 3), np.float32), inner_dark * mask)
        # top gloss (155deg white .18 -> 0 at 32%)
        tt = np.clip((xx * 0.42 + yy * 0.9) / (W * 0.42 + H * 0.9), 0, 1)
        ga = np.clip(0.18 * (1 - tt / 0.34), 0, 1)
        comp(arr, np.ones((H, W, 3), np.float32), ga * mask)
        # gold border (4.5px)
        edge = np.clip(mask - rounded_mask(W, H, 4.5, 4.5, W - 9, H - 9, 40, 2), 0, 1)
        comp(arr, np.broadcast_to(rgb("#e8c27a"), (H, W, 3)), edge * 0.92 * mask)
        # top rim highlight
        rim = np.clip(rounded_mask(W, H, 4.5, 4.5, W - 9, H - 9, 40, 2) - rounded_mask(W, H, 9, 9, W - 18, H - 18, 36, 2), 0, 1)
        comp(arr, np.ones((H, W, 3), np.float32), rim * 0.20 * mask)
        arr[..., 3] = mask
        save_rgba(arr, os.path.join(A, "ui", "box_%s.png" % c))
    # empty box
    arr = np.zeros((H, W, 4), np.float32)
    arr[..., :3] = 0.075 + rd[..., None] * 0.03
    arr[..., 3] = mask
    # dashed border
    dash = Image.new("L", (W, H), 0)
    dd = ImageDraw.Draw(dash)
    per = [(10, 10, W - 10, H - 10, 40)]
    x0, y0, x1, y1, rr = per[0]
    pts = []
    for cx, cy, a0, a1 in [(x1 - rr, y0 + rr, -90, 0), (x1 - rr, y1 - rr, 0, 90), (x0 + rr, y1 - rr, 90, 180), (x0 + rr, y0 + rr, 180, 270)]:
        for i in range(25):
            a = math.radians(a0 + (a1 - a0) * i / 24)
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    on = True
    rem = 14.0
    for i in range(len(pts) - 1):
        p0 = np.array(pts[i]); p1 = np.array(pts[(i + 1) % len(pts)])
        seg = p1 - p0; L = float(np.hypot(*seg))
        if L < 1e-3:
            continue
        dirv = seg / L; pos = 0.0
        while pos < L:
            st = min(rem, L - pos)
            if on:
                dd.line([tuple(p0 + dirv * pos), tuple(p0 + dirv * (pos + st))], fill=255, width=4)
            pos += st; rem -= st
            if rem <= 1e-3:
                on = not on; rem = 14.0 if on else 10.0
    da = np.asarray(dash, np.float32) / 255.0
    comp(arr, np.broadcast_to(rgb("#c8a56e"), (H, W, 3)), da * 0.34 * mask)
    arr[..., 3] = mask
    save_rgba(arr, os.path.join(A, "ui", "box_empty.png"))
    # lid (box_lid)
    arr = vgrad(W, H, [(0, "#5a3018", 255), (0.5, "#32180a", 255), (0.78, "#221008", 255), (1, "#180b05", 255)])[::-1]
    # (vgrad top→bottom: 0 at top) -> keep as is
    arr = vgrad(W, H, [(0.0, "#5a3018", 255), (0.5, "#32180a", 255), (0.82, "#221008", 255), (1.0, "#1a0c06", 255)])
    arr[..., 3] = mask
    rim = np.clip(mask - rounded_mask(W, H, 5, 5, W - 10, H - 10, 40, 2), 0, 1)
    comp(arr, np.broadcast_to(rgb("#ffdca0"), (H, W, 3)), rim * 0.35)
    comp(arr, np.zeros((H, W, 3), np.float32), np.clip(rounded_mask(W, H, 3, 3, W - 6, H - 6, 42, 2) - mask, 0, 1) * 0.0)
    # center gold band
    gy = H // 2
    band = np.zeros((H, W), np.float32)
    xs = np.arange(W, dtype=np.float32)
    fade = np.clip(np.minimum(xs - 26, (W - 26) - xs) / 90.0, 0, 1)
    band[gy - 7:gy + 7, :] = fade[None, :]
    band = np.clip(band, 0, 1) * mask
    comp(arr, np.broadcast_to(rgb("#e8c27a"), (H, W, 3)), band * 0.85)
    save_rgba(arr, os.path.join(A, "ui", "box_lid.png"))


def gen_slot_n_hole():
    for name, bg in [("slot", None), ("hole", None)]:
        n = 104                 # logical 52 px
        yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
        d = np.sqrt((xx - n / 2) ** 2 + (yy - n / 2) ** 2) / (n / 2.0)
        arr = np.zeros((n, n, 4), np.float32)
        # radial: center #120708 -> #1e0d0b 62% -> #3a1c12 100%
        cols = [(0.0, "#120708"), (0.62, "#1e0d0b"), (1.0, "#34180f")]
        for ch in range(3):
            arr[..., ch] = np.interp(np.clip(d, 0, 1), [c[0] for c in cols], [rgb(c[1])[ch] for c in cols])
        a = np.clip((1.02 - d) * n / 2.0, 0, 1)          # AA circle
        arr[..., 3] = a
        # inner top shadow
        sh = np.clip(1 - (d - 0.55) * 2.0, 0, 1) * 0.35 * (yy < n / 2)
        comp(arr, np.zeros((n, n, 3), np.float32), sh * a)
        # gold border ring 3px
        ring = np.clip(1 - np.abs(d - 0.95) / 0.055, 0, 1)
        comp(arr, np.broadcast_to(rgb("#e8c27a"), (n, n, 3)), ring * 0.55)
        save_rgba(arr, os.path.join(A, "ui", "%s.png" % name))
        # on state: glow ring
        glow = np.clip(1 - np.abs(d - 0.92) / 0.13, 0, 1) ** 1.6 * 0.85
        ring2 = np.clip(1 - np.abs(d - 0.95) / 0.06, 0, 1)
        arr2 = np.zeros((n, n, 4), np.float32)
        arr2[..., 0] = 1.0; arr2[..., 1] = 0.886; arr2[..., 2] = 0.627
        arr2[..., 3] = np.clip(np.maximum(glow, ring2), 0, 1)
        save_rgba(arr2, os.path.join(A, "ui", "%s_on.png" % name))


# ───────────────────────── full-screen overlays ─────────────────────────
def gen_overlays():
    W, H = 720, 1280
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # vignette
    nx = (xx / W - 0.5) * 2.0
    ny = (yy / H - 0.42) * 2.0
    r = np.sqrt(nx * nx * 0.75 + ny * ny * 0.85)
    a = np.clip((r - 0.52) / 0.78, 0, 1) ** 1.5 * 0.60
    arr = np.zeros((H, W, 4), np.float32)
    arr[..., 0] = 0.024; arr[..., 1] = 0.008; arr[..., 2] = 0.004
    arr[..., 3] = a
    save_rgba(arr, os.path.join(A, "ui", "vignette.png"))
    # golden edge glow (fever / combo)
    d = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy))
    a = np.exp(-d / 78.0) * 0.85 + np.exp(-d / 22.0) * 0.25
    arr = np.zeros((H, W, 4), np.float32)
    arr[..., 0] = 1.0; arr[..., 1] = 0.80; arr[..., 2] = 0.42
    arr[..., 3] = np.clip(a, 0, 1)
    save_rgba(arr, os.path.join(A, "ui", "edge_glow.png"))


# ───────────────────────── icons (24-unit grid → 96 px) ─────────────────────────
def _icon_canvas():
    return Image.new("RGBA", (384, 384), (0, 0, 0, 0))     # 16 px per unit, downscale ×4 → 96


def _st(d, pts, width=2.0, col=GOLD + (255,), cap=True, closed=False):
    S = 16
    P = [(x * S, y * S) for x, y in pts]
    w = int(round(width * S))
    if closed:
        P = P + [P[0]]
    d.line(P, fill=col, width=w, joint="curve")
    if cap:
        r = w / 2.0
        for p in (P if closed else [P[0], P[-1]]):
            d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col)


def _circ(d, cx, cy, r, width=2.0, col=GOLD + (255,), fill=None):
    S = 16
    bb = [(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S]
    if fill is not None:
        d.ellipse(bb, fill=fill)
    if width > 0:
        d.ellipse(bb, outline=col, width=int(round(width * S)))


def _arc(d, cx, cy, r, a0, a1, width=2.0, col=GOLD + (255,)):
    S = 16
    bb = [(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S]
    d.arc(bb, a0, a1, fill=col, width=int(round(width * S)))


def _dot(d, cx, cy, r, col=GOLD + (255,)):
    S = 16
    d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=col)


def _finish(im, name):
    out = im.resize((96, 96), Image.LANCZOS)
    out.save(os.path.join(A, "icons", name), optimize=True)


def gen_icons():
    os.makedirs(os.path.join(A, "icons"), exist_ok=True)
    G = GOLD + (255,)
    # coin
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _circ(d, 12, 12, 9); _circ(d, 12, 12, 5.2); 
    for x, y in [(12, 9), (12, 15), (9, 12), (15, 12)]: _dot(d, x, y, 1.05)
    _finish(im, "coin.png")
    # key
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _circ(d, 7.5, 12, 4); _st(d, [(11.5, 12), (21, 12)]); _st(d, [(17, 12), (17, 16)]); _st(d, [(20, 12), (20, 15)])
    _finish(im, "key.png")
    # scissors
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _circ(d, 6, 6.5, 2.9); _circ(d, 6, 17.5, 2.9)
    _st(d, [(8.4, 8.2), (20.5, 16.5)]); _st(d, [(8.4, 15.8), (20.5, 7.5)]); _st(d, [(14.2, 11.9), (20.5, 12)])
    _finish(im, "scissors.png")
    # hole (+)
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _circ(d, 12, 12, 7.5); _st(d, [(12, 8.5), (12, 15.5)]); _st(d, [(8.5, 12), (15.5, 12)])
    _finish(im, "hole.png")
    # undo
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _st(d, [(8.5, 5.5), (4, 10)]); _st(d, [(4, 10), (8.5, 14.5)])
    _st(d, [(4.5, 10), (13.7, 10)]); _arc(d, 13.7, 13.2, 3.2, -90, 90)
    _st(d, [(13.7, 16.4), (13.7, 19.5)])
    _finish(im, "undo.png")
    # box
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _st(d, [(4, 9.2), (12, 5.2), (20, 9.2), (20, 17.4), (12, 21.4), (4, 17.4)], closed=True)
    _st(d, [(4, 9.2), (12, 13.2), (20, 9.2)]); _st(d, [(12, 13.2), (12, 21.4)])
    _arc(d, 10.0, 8.9, 2.0, 180, 360); _arc(d, 14.0, 8.9, 2.0, 180, 360)
    _finish(im, "box.png")
    # sound
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _st(d, [(4, 9.5), (7.5, 9.5), (12, 5.5), (12, 18.5), (7.5, 14), (4, 14)], closed=True)
    _arc(d, 15.0, 12, 4.2, -55, 55); _arc(d, 15.5, 12, 7.6, -55, 55)
    _finish(im, "sound.png")
    # mute
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _st(d, [(4, 9.5), (7.5, 9.5), (12, 5.5), (12, 18.5), (7.5, 14), (4, 14)], closed=True)
    _st(d, [(16, 9.5), (21, 14.5)]); _st(d, [(21, 9.5), (16, 14.5)])
    _finish(im, "mute.png")
    # gift
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _st(d, [(4, 9), (20, 9), (20, 20), (4, 20)], closed=True)
    _st(d, [(3, 5.5), (21, 5.5), (21, 9), (3, 9)], closed=True)
    _st(d, [(12, 5.5), (12, 20)])
    _arc(d, 9.5, 4.3, 2.6, 150, 390); _arc(d, 14.5, 4.3, 2.6, 150, 390)
    _finish(im, "gift.png")
    # gear
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _circ(d, 12, 12, 6.2); _circ(d, 12, 12, 2.4)
    for k in range(8):
        a = k * math.pi / 4
        _st(d, [(12 + 6.2 * math.cos(a), 12 + 6.2 * math.sin(a)), (12 + 9.2 * math.cos(a), 12 + 9.2 * math.sin(a))], 3.0)
    _finish(im, "gear.png")
    # stars
    def star_pts(cx, cy, R, r, n=5):
        pts = []
        for i in range(n * 2):
            a = -math.pi / 2 + i * math.pi / n
            rr = R if i % 2 == 0 else r
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        return pts
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    S = 16
    d.polygon([(x * S, y * S) for x, y in star_pts(12, 12.6, 9.4, 4.2)], fill=G)
    _finish(im, "star.png")
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _st(d, star_pts(12, 12.6, 9.4, 4.2), 1.8, closed=True)
    _finish(im, "star_off.png")
    # ad (play triangle in rounded square)
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _st(d, [(4.5, 5), (19.5, 5), (19.5, 19), (4.5, 19)], 2.0, closed=True)
    d.polygon([(10 * S, 8.6 * S), (16.5 * S, 12 * S), (10 * S, 15.4 * S)], fill=G)
    _finish(im, "ad.png")
    # haptic (phone + waves)
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _st(d, [(8.5, 3.5), (15.5, 3.5), (15.5, 20.5), (8.5, 20.5)], 2.0, closed=True)
    _st(d, [(12, 18), (12, 18.2)], 1.6)
    _st(d, [(5, 8.5), (3.4, 12), (5, 15.5)], 1.6); _st(d, [(19, 8.5), (20.6, 12), (19, 15.5)], 1.6)
    _finish(im, "haptic.png")
    # globe (language)
    im = _icon_canvas(); d = ImageDraw.Draw(im)
    _circ(d, 12, 12, 8.6)
    S = 16
    d.ellipse([7.2 * S, 3.4 * S, 16.8 * S, 20.6 * S], outline=G, width=int(1.8 * S))
    _st(d, [(3.4, 12), (20.6, 12)], 1.8); _st(d, [(5.2, 7.2), (18.8, 7.2)], 1.4); _st(d, [(5.2, 16.8), (18.8, 16.8)], 1.4)
    _finish(im, "globe.png")
    print("icons ok")


# ───────────────────────── fx: scissors cursor, confetti ─────────────────────────
def gen_fx2():
    n = 128
    S = 5.2
    im = Image.new("RGBA", (n * 2, n * 2), (0, 0, 0, 0))      # 2× supersample
    d = ImageDraw.Draw(im)
    def P(x, y):
        return ((x + 12) * S * 2, (y + 12) * S * 2)
    # blades
    for pts in [[(2, -1), (10, 5)], [(2, 7), (10, 1)]]:
        d.line([P(*pts[0]), P(*pts[1])], fill=(40, 18, 6, 230), width=int(2.6 * S * 2))
    for pts in [[(2, -1), (10, 5)], [(2, 7), (10, 1)]]:
        d.line([P(*pts[0]), P(*pts[1])], fill=(255, 227, 160, 255), width=int(1.4 * S * 2))
    # rings
    for cx, cy in [(-4.6, -1.4), (-4.6, 5.4)]:
        c = P(cx, cy)
        r = 2.7 * S * 2
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], outline=(40, 18, 6, 230), width=int(2.4 * S * 2))
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], outline=(255, 227, 160, 255), width=int(1.2 * S * 2))
    im = im.resize((n, n), Image.LANCZOS)
    im.save(os.path.join(A, "fx", "scissors_cursor.png"), optimize=True)
    # confetti piece (white so modulate / color works)
    c = Image.new("RGBA", (32, 48), (0, 0, 0, 0))
    ImageDraw.Draw(c).rounded_rectangle([2, 2, 29, 45], radius=6, fill=(255, 255, 255, 255))
    c.save(os.path.join(A, "fx", "confetti.png"), optimize=True)
    print("fx2 ok")


# ───────────────────────── app icon 1024 & splash ─────────────────────────
def _cover(im, w, h):
    im = im.convert("RGBA")
    s = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * s + 0.5), int(im.height * s + 0.5)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def _drop_shadow(im, blur=26, off=(14, 22), alpha=150):
    a = im.split()[3].point(lambda v: int(v * alpha / 255.0))
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 255), (0, 0), a)
    big = Image.new("RGBA", (im.width + 160, im.height + 160), (0, 0, 0, 0))
    big.alpha_composite(sh, (80, 80))
    big = big.filter(ImageFilter.GaussianBlur(blur))
    return big, (off[0] - 80, off[1] - 80)


def gen_app_icon():
    S = 1024
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    r = np.sqrt(((xx - S * 0.45) / S) ** 2 + ((yy - S * 0.38) / S) ** 2) / 0.78
    r = np.clip(r, 0, 1)
    stops = [(0.0, "#5a1f2e"), (0.45, "#33101c"), (1.0, "#12060a")]
    arr = np.zeros((S, S, 4), np.float32)
    for c in range(3):
        arr[..., c] = np.interp(r, [s[0] for s in stops], [rgb(s[1])[c] for s in stops])
    arr[..., 3] = 1.0
    # subtle velvet speckle
    rng = np.random.default_rng(7)
    sp = rng.random((S // 2, S // 2)).astype(np.float32)
    sp = np.repeat(np.repeat(sp, 2, 0), 2, 1)[:S, :S]
    arr[..., :3] = np.clip(arr[..., :3] + (sp[..., None] - 0.5) * 0.035, 0, 1)
    ic = Image.fromarray(np.clip(arr * 255, 0, 255).astype(np.uint8), "RGBA")
    # gold frame (rounded square)
    frame = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle([26, 26, S - 27, S - 27], radius=186, outline=(214, 170, 88, 255), width=26)
    fd.rounded_rectangle([54, 54, S - 55, S - 55], radius=160, outline=(255, 232, 170, 120), width=8)
    # gradient sheen over the frame
    fg = vgrad(S, S, [(0, "#fff0c4", 110), (0.4, "#c89a4c", 30), (1, "#4a3212", 120)], horizontal=False)
    fm = np.asarray(frame.split()[3], np.float32) / 255.0
    frgb = np.asarray(frame, np.float32) / 255.0
    base = np.asarray(ic, np.float32) / 255.0
    comp(base, np.asarray(frame, np.float32)[..., :3] / 255.0, fm * 0.92)
    ic = Image.fromarray(np.clip(base * 255, 0, 255).astype(np.uint8), "RGBA")

    # gold ring behind the hero button
    ring = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rd.ellipse([S / 2 - 372, S / 2 - 372, S / 2 + 372, S / 2 + 372], outline=(236, 200, 122, 255), width=22)
    rd.ellipse([S / 2 - 340, S / 2 - 340, S / 2 + 340, S / 2 + 340], outline=(120, 84, 30, 200), width=6)
    ring = ring.filter(ImageFilter.GaussianBlur(1.2))
    ic.alpha_composite(ring)

    def place(btn_file, size, cx, cy, rot):
        b = Image.open(os.path.join(A, "buttons", btn_file)).convert("RGBA").resize((size, size), Image.LANCZOS)
        if rot:
            b = b.rotate(rot, expand=True, resample=Image.BICUBIC)
        # brass thickness: dark silhouette shifted
        sil = Image.new("RGBA", b.size, (0, 0, 0, 0))
        a = b.split()[3]
        grad = vgrad(b.width, b.height, [(0, "#8a6528", 255), (1, "#2a1a08", 255)])
        gim = Image.fromarray(np.clip(grad * 255, 0, 255).astype(np.uint8), "RGBA")
        sil.paste(gim, (0, 0), a)
        big, off = _drop_shadow(sil, blur=int(size * 0.05) + 8, off=(int(size * 0.03) + 6, int(size * 0.05) + 8), alpha=160)
        ic.alpha_composite(big, (int(cx - size / 2) + off[0], int(cy - size / 2) + off[1]))
        for i in range(int(size * 0.035), 0, -1):
            ic.alpha_composite(sil, (int(cx - size / 2) + int(i * 0.55), int(cy - size / 2) + int(i * 0.9)))
        ic.alpha_composite(b, (int(cx - size / 2), int(cy - size / 2)))

    place("btn_blue.png", 360, 250, 760, 14)
    place("btn_green.png", 360, 782, 270, -12)
    place("btn_red.png", 580, 512, 520, -6)
    # sparkles
    sp_im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sp_im)
    for (cx, cy, rr) in [(210, 250, 34), (800, 760, 30), (830, 420, 16), (180, 590, 14)]:
        pts = []
        for i in range(8):
            a = i * math.pi / 4
            R = rr if i % 2 == 0 else rr * 0.22
            pts.append((cx + R * math.cos(a), cy + R * math.sin(a)))
        sd.polygon(pts, fill=(255, 244, 210, 235))
    ic.alpha_composite(sp_im.filter(ImageFilter.GaussianBlur(0.8)))
    ic.convert("RGB").save(os.path.join(A, "icon_1024.png"), optimize=True)
    print("icon_1024 ok")


def gen_splash():
    W, H = 720, 1280
    bg = _cover(Image.open(os.path.join(A, "bg.jpg")), W, H)
    arr = np.asarray(bg, np.float32) / 255.0
    arr[..., :3] *= 0.42
    ic = Image.fromarray(np.clip(arr * 255, 0, 255).astype(np.uint8), "RGBA")
    # vignette
    vig = Image.open(os.path.join(A, "ui", "vignette.png")).convert("RGBA")
    ic.alpha_composite(vig)
    # gold ring + ruby button emblem
    ring = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    cx, cy = W // 2, 520
    rd.ellipse([cx - 168, cy - 168, cx + 168, cy + 168], outline=(236, 200, 122, 235), width=10)
    rd.ellipse([cx - 150, cy - 150, cx + 150, cy + 150], outline=(120, 84, 30, 170), width=3)
    ic.alpha_composite(ring)
    b = Image.open(os.path.join(A, "buttons", "btn_red.png")).convert("RGBA").resize((250, 250), Image.LANCZOS).rotate(-6, expand=True, resample=Image.BICUBIC)
    big, off = _drop_shadow(b, blur=18, off=(8, 14), alpha=170)
    ic.alpha_composite(big, (cx - 250 // 2 + off[0], cy - 250 // 2 + off[1]))
    ic.alpha_composite(b, (cx - b.width // 2, cy - b.height // 2))
    for (bf, sz, bx, by, rot) in [("btn_green.png", 120, cx - 150, cy + 120, 12), ("btn_blue.png", 120, cx + 150, cy + 120, -12)]:
        s = Image.open(os.path.join(A, "buttons", bf)).convert("RGBA").resize((sz, sz), Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC)
        ic.alpha_composite(s, (bx - s.width // 2, by - s.height // 2))
    # title text
    f_title = ImageFont.truetype(os.path.join(A, "fonts", "CinzelDecorative-Black.ttf"), 86)
    f_sub = ImageFont.truetype(os.path.join(A, "fonts", "PlayfairDisplay.ttf"), 30)
    f_small = ImageFont.truetype(os.path.join(A, "fonts", "MaruBuri-Bold.ttf"), 22)

    def center_text(text, font, y, fill, spacing=0, shadow=True):
        # measure with spacing (advance widths)
        widths = [font.getlength(ch) for ch in text]
        total = sum(widths) + spacing * (len(text) - 1)
        x = (W - total) / 2
        draw = ImageDraw.Draw(ic)
        for ch, wch in zip(text, widths):
            if shadow:
                draw.text((x + 4, y + 5), ch, font=font, fill=(20, 8, 4, 210))
                draw.text((x, y), ch, font=font, fill=fill)
            else:
                draw.text((x, y), ch, font=font, fill=fill)
            x += wch + spacing

    center_text("Button Jam", f_title, 700, (255, 226, 166, 255), spacing=2)
    center_text("STITCHED", f_sub, 822, (216, 185, 132, 255), spacing=14)
    # divider line
    d = ImageDraw.Draw(ic)
    d.line([(W / 2 - 130, 900), (W / 2 + 130, 900)], fill=(232, 194, 122, 140), width=2)
    center_text("STITCHED NO.0", f_small, 920, (200, 170, 120, 230), spacing=6, shadow=False)
    ic.convert("RGB").save(os.path.join(A, "splash.png"), optimize=True)
    print("splash ok")


if __name__ == "__main__":
    gen_boxes()
    gen_slot_n_hole()
    gen_overlays()
    gen_icons()
    gen_fx2()
    gen_app_icon()
    gen_splash()
