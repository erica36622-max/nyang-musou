#!/usr/bin/env python3
"""gen_boards.py — Button Jam: Stitched (Godot 4) 정적 텍스처 생성기.

데모(game.js)의 paintBoard / paintOak / paintVelvet / paintFrame / paintAcrylic 와
makeSide(단추 황동 옆면 실루엣)를 numpy + PIL 로 그대로 포팅해
  assets/boards/s{stage}_{board}.png  (판 1장당 1 텍스처, 2px/design unit)
  assets/buttons/btn_{color}_side.png (황동 3D 두께 옆면 실루엣)
  assets/fx/soft_shadow.png · glow.png (방사형 그림자/글로우)
를 만든다. 실행: python3 tools/gen_boards.py (저장소 루트 기준 상대경로 없음 — 이 파일 위치 기준)
"""
import json
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PAD = 38.0          # design px padding around the board sprite
SS = 2              # supersample (work at 4 px/design -> final 2 px/design)

COLORS6 = ["red", "blue", "green", "amber", "purple", "pink"]


# ───────────────────────── basic numpy canvas helpers ─────────────────────────
class Canvas:
    def __init__(self, w, h):
        self.w = int(w)
        self.h = int(h)
        self.arr = np.zeros((self.h, self.w, 4), np.float32)   # straight alpha rgba 0..1

    def over(self, rgb, a):
        """source-over: rgb (h,w,3) or (3,), a (h,w) float 0..1"""
        if isinstance(rgb, tuple):
            rgb = np.broadcast_to(np.array(rgb, np.float32), (self.h, self.w, 3))
        rgb = rgb.astype(np.float32)
        if np.ndim(a) == 0:
            a = np.full((self.h, self.w), a, np.float32)
        a = np.clip(a, 0.0, 1.0)[..., None]
        da = self.arr[..., 3:4]
        dc = self.arr[..., :3]
        na = a + da * (1.0 - a)
        nc = np.where(na > 1e-6, (rgb * a + dc * da * (1.0 - a)) / np.maximum(na, 1e-6), 0.0)
        self.arr[..., :3] = nc
        self.arr[..., 3] = na[..., 0]

    def image(self, downsample=SS):
        im = Image.fromarray(np.clip(self.arr * 255.0 + 0.5, 0, 255).astype(np.uint8), "RGBA")
        if downsample and downsample > 1:
            im = im.resize((self.w // downsample, self.h // downsample), Image.LANCZOS)
        return im


def _rgb(hx):
    hx = hx.lstrip("#")
    return (int(hx[0:2], 16) / 255.0, int(hx[2:4], 16) / 255.0, int(hx[4:6], 16) / 255.0)


def grad(t, stops):
    """t: array in 0..1; stops: [(pos, rgb tuple, alpha)] -> (rgb (h,w,3), a (h,w))"""
    t = np.clip(t, 0.0, 1.0)
    ts = [s[0] for s in stops]
    h, w = t.shape
    out = np.zeros((h, w, 3), np.float32)
    for c in range(3):
        vals = [s[1][c] for s in stops]
        out[..., c] = np.interp(t, ts, vals)
    a = np.interp(t, ts, [s[2] for s in stops])
    return out, a.astype(np.float32)


def lin_t(cv, x0, y0, x1, y1):
    yy, xx = np.mgrid[0:cv.h, 0:cv.w].astype(np.float32)
    dx, dy = x1 - x0, y1 - y0
    den = dx * dx + dy * dy
    if den < 1e-6:
        return np.zeros((cv.h, cv.w), np.float32)
    return ((xx - x0) * dx + (yy - y0) * dy) / den


def rad_t(cv, cx, cy, r0, r1):
    yy, xx = np.mgrid[0:cv.h, 0:cv.w].astype(np.float32)
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    return (d - r0) / max(1e-6, (r1 - r0))


def mask_from(fn):
    """fn(draw) draws on an 'L' image; returns float mask"""
    return fn


def rr_mask(cv, x, y, rw, rh, rad):
    im = Image.new("L", (cv.w, cv.h), 0)
    d = ImageDraw.Draw(im)
    rad = max(0.0, min(rad, rw / 2.0, rh / 2.0))
    d.rounded_rectangle([round(x), round(y), round(x + rw - 1), round(y + rh - 1)], radius=round(rad), fill=255)
    return np.asarray(im, np.float32) / 255.0


def rr_stroke(cv, x, y, rw, rh, rad, width):
    im = Image.new("L", (cv.w, cv.h), 0)
    d = ImageDraw.Draw(im)
    rad = max(0.0, min(rad, rw / 2.0, rh / 2.0))
    d.rounded_rectangle([round(x), round(y), round(x + rw - 1), round(y + rh - 1)], radius=round(rad),
                        outline=255, width=max(1, round(width)))
    return np.asarray(im, np.float32) / 255.0


def ellipse_mask(cv, cx, cy, rx, ry, rot=0.0):
    yy, xx = np.mgrid[0:cv.h, 0:cv.w].astype(np.float32)
    dx, dy = xx - cx, yy - cy
    c, s = math.cos(rot), math.sin(rot)
    lx = dx * c + dy * s
    ly = -dx * s + dy * c
    return (np.abs(lx) / max(rx, 0.01)) ** 2 + (np.abs(ly) / max(ry, 0.01)) ** 2 <= 1.0


def circle_mask(cv, cx, cy, r):
    yy, xx = np.mgrid[0:cv.h, 0:cv.w].astype(np.float32)
    return ((xx - cx) ** 2 + (yy - cy) ** 2) <= r * r


def ellipse_stroke(cv, cx, cy, rx, ry, width, rot=0.0):
    outer = ellipse_mask(cv, cx, cy, rx, ry, rot)
    inner_rx = max(0.01, rx - width)
    inner_ry = max(0.01, ry - width)
    inner = ellipse_mask(cv, cx, cy, inner_rx, inner_ry, rot)
    return np.clip(outer.astype(np.float32) - inner.astype(np.float32), 0, 1)


def rrect_path(x, y, rw, rh, rad, step=1.0):
    """dense polyline of rounded-rect perimeter (design units)"""
    pts = []
    rad = min(rad, rw / 2.0, rh / 2.0)
    arcs = [
        (x + rw - rad, y + rad, rad, -90, 0),
        (x + rw - rad, y + rh - rad, rad, 0, 90),
        (x + rad, y + rh - rad, rad, 90, 180),
        (x + rad, y + rad, rad, 180, 270),
    ]
    for cx, cy, r, a0, a1 in arcs:
        n = max(2, int(abs(a1 - a0) / 90.0 * max(2, int(r * math.pi / 2 / step))))
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def draw_dashed(cv, pts, dash, gap, width, rgb, alpha, closed=True):
    """draw dashed polyline onto canvas using an L mask (design unit coords)"""
    im = Image.new("L", (cv.w, cv.h), 0)
    d = ImageDraw.Draw(im)
    if closed:
        pts = list(pts) + [pts[0]]
    # cumulative length
    dist = 0.0
    on = True
    seg_rem = dash
    for i in range(len(pts) - 1):
        p0 = np.array(pts[i], np.float32)
        p1 = np.array(pts[i + 1], np.float32)
        seg = p1 - p0
        L = float(np.hypot(*seg))
        if L <= 1e-6:
            continue
        dirv = seg / L
        pos = 0.0
        while pos < L:
            step = min(seg_rem, L - pos)
            if on:
                a = p0 + dirv * pos
                b = p0 + dirv * (pos + step)
                d.line([tuple(a), tuple(b)], fill=255, width=max(1, round(width)))
            pos += step
            seg_rem -= step
            if seg_rem <= 1e-6:
                on = not on
                seg_rem = dash if on else gap
    m = np.asarray(im, np.float32) / 255.0
    cv.over(rgb, m * alpha)


def bezier_pts(p0, c1, c2, p3, n=24):
    pts = []
    for i in range(n + 1):
        t = i / n
        m = 1 - t
        x = m ** 3 * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t ** 3 * p3[0]
        y = m ** 3 * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t ** 3 * p3[1]
        pts.append((x, y))
    return pts


def stroke_poly(cv, pts, width, rgb, alpha):
    im = Image.new("L", (cv.w, cv.h), 0)
    d = ImageDraw.Draw(im)
    w = max(1, round(width))
    d.line(pts, fill=255, width=w, joint="curve")
    # round caps
    r = w / 2.0
    for p in (pts[0], pts[-1]):
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=255)
    m = np.asarray(im, np.float32) / 255.0
    cv.over(rgb, m * alpha)


def study(cv, cx, cy, r):
    """small glossy brass stud (radial 3 stop) at design coords"""
    t = rad_t(cv, cx - 1.3, cy - 1.3, 0.3, r * 1.15)
    rgb, a = grad(t, [(0.0, _rgb("#ffe9b6"), 1.0), (0.5, _rgb("#b98d44"), 1.0), (1.0, _rgb("#4b3312"), 1.0)])
    m = circle_mask(cv, cx, cy, r)
    cv.over(rgb, m * a)
    ring = ellipse_stroke(cv, cx, cy, r, r, max(1.0, r * 0.22))
    cv.over((0.0, 0.0, 0.0), ring * 0.5)


def rosette(cv, cx, cy, r):
    t = rad_t(cv, cx - 1.4, cy - 1.4, 0.4, r * 1.45)
    rgb, a = grad(t, [(0.0, _rgb("#fff0c4"), 1.0), (0.55, _rgb("#c79a4c"), 1.0), (1.0, _rgb("#5a3d16"), 1.0)])
    m = circle_mask(cv, cx, cy, r)
    cv.over(rgb, m * a)
    ring = ellipse_stroke(cv, cx, cy, r, r, max(1.0, r * 0.2))
    cv.over(_rgb("#281806"), ring * 0.55)


# ───────────────────────── material painters (design coords; cv is padded) ─────────────────────────
def paint_oak(cv, ox, oy, w, h, rn, U):
    # base gradient (0,0)->(0.3w,h)
    t = lin_t(cv, ox, oy, ox + w * 0.3, oy + h)
    rgb, a = grad(t, [(0.0, _rgb("#5c381f"), 1.0), (0.45, _rgb("#442813"), 1.0), (1.0, _rgb("#2b170b"), 1.0)])
    m = rr_mask(cv, ox, oy, w, h, 13 * U)
    cv.over(rgb, m * a)
    # wood grains — accumulate all strokes into two shared masks, then composite once (fast)
    dark_im = Image.new("L", (cv.w, cv.h), 0)
    light_im = Image.new("L", (cv.w, cv.h), 0)
    dd = ImageDraw.Draw(dark_im)
    dl = ImageDraw.Draw(light_im)
    n = int(round((w + h) / 13.0))
    for i in range(n):
        y0 = oy + rn.random() * h
        wob = (rn.random() - 0.5) * 20 * U
        pts = bezier_pts((ox - 6 * U, y0), (ox + w * 0.33, y0 + wob), (ox + w * 0.66, y0 - wob),
                         (ox + w + 6 * U, y0 + (rn.random() - 0.5) * 14 * U), 20)
        lw = max(1, round((0.7 + rn.random() * 2.2) * U))
        target = dd if rn.random() < 0.55 else dl
        target.line(pts, fill=255, width=lw, joint="curve")
    for i in range(2):
        kx = ox + w * (0.18 + rn.random() * 0.64)
        ky = oy + h * (0.2 + rn.random() * 0.6)
        for r in range(13, 0, -3):
            bb = [kx - r * U, ky - r * 0.58 * U, kx + r * U, ky + r * 0.58 * U]
            dd.ellipse(bb, outline=255, width=max(1, round(1.2 * U)))
    dm = np.asarray(dark_im, np.float32) / 255.0
    lm = np.asarray(light_im, np.float32) / 255.0
    cv.over((14 / 255.0, 7 / 255.0, 3 / 255.0), dm * 0.34 * m)
    cv.over((170 / 255.0, 116 / 255.0, 64 / 255.0), lm * 0.14 * m)
    # highlight
    t2 = lin_t(cv, ox, oy, ox + w * 0.55, oy + h * 0.42)
    rgb2, a2 = grad(t2, [(0.0, _rgb("#ffd091"), 0.20), (1.0, _rgb("#ffd091"), 0.0)])
    cv.over(rgb2, m * a2)
    # inner strokes
    cv.over((0, 0, 0), rr_stroke(cv, ox + 6.5 * U, oy + 6.5 * U, w - 13 * U, h - 13 * U, 9 * U, 1.4 * U) * 0.42)
    cv.over(_rgb("#ffcd8c"), rr_stroke(cv, ox + 8 * U, oy + 8 * U, w - 16 * U, h - 16 * U, 8 * U, 1.0 * U) * 0.09)
    if w / U > 90 and h / U > 80:
        for sx, sy in [(18, 18), (w / U - 18, 18), (18, h / U - 18), (w / U - 18, h / U - 18)]:
            study(cv, ox + sx * U, oy + sy * U, 3.6 * U)


_VELVET_SRC = None


def velvet_grain(cv, ox, oy, w, h, U):
    global _VELVET_SRC
    if _VELVET_SRC is None:
        tile = 96 * U
        rng = random.Random(1234)
        im = Image.new("RGBA", (int(tile), int(tile)), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        for _ in range(1500):
            x = rng.random() * tile
            y = rng.random() * tile
            s = (0.5 + rng.random() * 1.0) * U
            if rng.random() < 0.5:
                d.rectangle([x, y, x + s, y + s], fill=(0, 0, 0, 115))
            else:
                d.rectangle([x, y, x + s, y + s], fill=(255, 190, 190, 66))
        _VELVET_SRC = np.asarray(im, np.float32) / 255.0
    th, tw = _VELVET_SRC.shape[:2]
    out = np.zeros((cv.h, cv.w, 4), np.float32)
    x0, y0 = int(ox), int(oy)
    yend = min(cv.h, y0 + int(h))
    xend = min(cv.w, x0 + int(w))
    ys = np.arange(y0, yend) % th
    xs = np.arange(x0, xend) % tw
    patch = _VELVET_SRC[np.ix_(ys, xs)]
    out[y0:yend, x0:xend] = patch
    return out


def paint_velvet(cv, ox, oy, w, h, rn, U):
    t = rad_t(cv, ox + w * 0.5, oy + h * 0.5, 3 * U, max(w, h) * 0.72)
    rgb, a = grad(t, [(0.0, _rgb("#7f2033"), 1.0), (0.5, _rgb("#531422"), 1.0), (1.0, _rgb("#2a0810"), 1.0)])
    m = rr_mask(cv, ox, oy, w, h, 13 * U)
    cv.over(rgb, m * a)
    g = velvet_grain(cv, ox, oy, w, h, U)
    cv.over(g[..., :3], g[..., 3] * m * 0.30)
    # inner shadow bands
    cv.over((0, 0, 0), rr_stroke(cv, ox + 7 * U, oy + 7 * U, w - 14 * U, h - 14 * U, 10 * U, 14 * U) * m * 0.18)
    cv.over((0, 0, 0), rr_stroke(cv, ox + 2.5 * U, oy + 2.5 * U, w - 5 * U, h - 5 * U, 12 * U, 8 * U) * m * 0.16)
    # gold stitch (dashed)
    pts = [(ox + px * U, oy + py * U) for px, py in rrect_path(9.5, 9.5, w / U - 19, h / U - 19, 8)]
    draw_dashed(cv, pts, 6 * U, 4.5 * U, 1.6 * U, _rgb("#f0ce8c"), 0.82)
    # highlight
    t2 = lin_t(cv, ox, oy, ox + w * 0.5, oy + h * 0.4)
    rgb2, a2 = grad(t2, [(0.0, _rgb("#ffdcd2"), 0.16), (1.0, _rgb("#ffdcd2"), 0.0)])
    cv.over(rgb2, m * a2)


def paint_frame(cv, ox, oy, w, h, rn, U):
    t = lin_t(cv, ox, oy, ox + w, oy + h)
    stops = [(0.0, _rgb("#f6dfa0")), (0.2, _rgb("#c1944a")), (0.42, _rgb("#7c5624")),
             (0.62, _rgb("#d4ae62")), (0.82, _rgb("#8a6329")), (1.0, _rgb("#4a3212"))]
    rgb, a = grad(t, [(p, c, 1.0) for p, c in stops])
    m = rr_mask(cv, ox, oy, w, h, 13 * U)
    cv.over(rgb, m * a)
    B = 13 * U
    pts = [(ox + px * U, oy + py * U) for px, py in rrect_path(B * 0.52 / U, B * 0.52 / U,
                                                                 w / U - B * 1.04 / U, h / U - B * 1.04 / U, 10)]
    draw_dashed(cv, pts, 2 * U, 4 * U, 1.2 * U, _rgb("#321e08"), 0.5)
    for cx, cy in [(B * 0.98, B * 0.98), (w - B * 0.98, B * 0.98), (B * 0.98, h - B * 0.98), (w - B * 0.98, h - B * 0.98)]:
        rosette(cv, ox + cx, oy + cy, 4.8 * U)
    # recessed inner panel
    in_x, in_y, in_w, in_h = ox + B, oy + B, w - 2 * B, h - 2 * B
    pm = rr_mask(cv, in_x, in_y, in_w, in_h, 8 * U)
    tp = lin_t(cv, in_x, in_y, in_x + in_w, in_y + in_h)
    rgbp, ap = grad(tp, [(0.0, _rgb("#401a26"), 1.0), (0.5, _rgb("#28101c"), 1.0), (1.0, _rgb("#12070d"), 1.0)])
    cv.over(rgbp, pm * ap)
    cv.over((0, 0, 0), rr_stroke(cv, in_x, in_y, in_w, in_h, 8 * U, 3 * U) * 0.75)
    cv.over(_rgb("#e8c27a"), rr_stroke(cv, in_x + 3.5 * U, in_y + 3.5 * U, in_w - 7 * U, in_h - 7 * U, 6 * U, 1.0 * U) * 0.32)
    th = lin_t(cv, in_x, in_y, in_x + in_w * 0.6, in_y + in_h * 0.7)
    rgbh, ah = grad(th, [(0.0, _rgb("#ffe1c8"), 0.16), (1.0, _rgb("#ffe1c8"), 0.0)])
    cv.over(rgbh, pm * ah)


def paint_acrylic(cv, ox, oy, w, h, rn, U):
    m = rr_mask(cv, ox, oy, w, h, 13 * U)
    cv.over((165 / 255.0, 200 / 255.0, 222 / 255.0), m * 0.16)
    tl = lin_t(cv, ox, oy, ox + w * 0.65, oy + h * 0.85)
    rgbl, al = grad(tl, [(0.0, (1, 1, 1), 0.30), (0.3, (1, 1, 1), 0.05),
                         (0.58, _rgb("#b9dcf2"), 0.16), (1.0, _rgb("#6e96af"), 0.05)])
    cv.over(rgbl, m * al)
    # diagonal sheen stripes rotated -0.6 rad
    yy, xx = np.mgrid[0:cv.h, 0:cv.w].astype(np.float32)
    cx, cy = ox + w / 2.0, oy + h / 2.0
    ang = -0.6
    u = (xx - cx) * math.cos(ang) + (yy - cy) * math.sin(ang)
    v = -(xx - cx) * math.sin(ang) + (yy - cy) * math.cos(ang)
    lim = h * 1.3
    for off, wd, al2 in [(-0.42 * w, 0.12 * w, 0.14), (-0.16 * w, 0.05 * w, 0.22),
                         (0.16 * w, 0.20 * w, 0.09), (0.42 * w, 0.04 * w, 0.16)]:
        d = (u - off) / max(wd, 1e-3)
        stripe_a = np.clip(1.0 - np.abs(2.0 * d), 0.0, 1.0) * al2
        stripe_a = stripe_a * (np.abs(v) < lim)
        cv.over((1, 1, 1), stripe_a * m)
    cv.over(_rgb("#e6f5ff"), rr_stroke(cv, ox + 3 * U, oy + 3 * U, w - 6 * U, h - 6 * U, 11 * U, 6 * U) * 0.16)
    for cx2, cy2 in [(18, 18), (w / U - 18, 18), (18, h / U - 18), (w / U - 18, h / U - 18)]:
        px, py = ox + cx2 * U, oy + cy2 * U
        t2 = rad_t(cv, px - 1 * U, py - 1 * U, 0.3 * U, 3.6 * U)
        rgbb, ab = grad(t2, [(0.0, _rgb("#fff2cf"), 1.0), (0.5, _rgb("#b08e52"), 1.0), (1.0, _rgb("#3e2c10"), 1.0)])
        cv.over(rgbb, circle_mask(cv, px, py, 3.1 * U) * ab)


def side_colors(mat):
    if mat == "oak":
        return [(0.0, _rgb("#3c2211"), 1.0), (1.0, _rgb("#190c05"), 1.0)]
    if mat == "velvet":
        return [(0.0, _rgb("#3f0d18"), 1.0), (1.0, _rgb("#170407"), 1.0)]
    if mat == "frame":
        return [(0.0, _rgb("#c9a254"), 1.0), (0.5, _rgb("#8a6528"), 1.0), (1.0, _rgb("#46300f"), 1.0)]
    return [(0.0, _rgb("#a0c3d7"), 0.66), (0.5, _rgb("#6e8ca0"), 0.60), (1.0, _rgb("#324b5c"), 0.62)]


def make_board_texture(w_d, h_d, mat, seed, px_per_unit=2):
    """returns PIL RGBA image ((w+2PAD)*px_per_unit, (h+2PAD)*px_per_unit)"""
    U = px_per_unit * SS
    cw = int(round((w_d + 2 * PAD) * U))
    ch = int(round((h_d + 2 * PAD) * U))
    cv = Canvas(cw, ch)
    ox, oy = PAD * U, PAD * U
    w, h = w_d * U, h_d * U
    rn = random.Random(seed)
    TH = {"oak": 12, "velvet": 10, "frame": 14, "acrylic": 9}.get(mat, 10) * U
    RR = 13 * U
    # baked soft drop shadow (stacked rings, k=14..1)
    for k in range(14, 0, -1):
        e = k * 0.85 * U
        m = rr_mask(cv, ox + 7 * U - e, oy + 12 * U - e, w + 2 * e, h + 2 * e, RR + e * 0.5)
        cv.over((0, 0, 0), m * 0.034)
    # extruded side (i = TH .. 1)
    steps = int(round(TH))
    for i in range(steps, 0, -1):
        m = rr_mask(cv, ox + i * 0.5, oy + i * 0.68, w, h, RR)
        t = lin_t(cv, ox, oy, ox + w, oy + h)
        rgb, a = grad(t, side_colors(mat))
        cv.over(rgb, m * a)
    # top face clipped
    top = Canvas(cw, ch)
    if mat == "oak":
        paint_oak(top, ox, oy, w, h, rn, U)
    elif mat == "velvet":
        paint_velvet(top, ox, oy, w, h, rn, U)
    elif mat == "frame":
        paint_frame(top, ox, oy, w, h, rn, U)
    else:
        paint_acrylic(top, ox, oy, w, h, rn, U)
    clip = rr_mask(cv, ox, oy, w, h, RR)
    # multiply top by clip: where clip=0 → no draw
    cv.over(top.arr[..., :3], top.arr[..., 3] * clip)
    # bevel edge highlight stroke
    bm = rr_stroke(cv, ox + 1.2 * U, oy + 1.2 * U, w - 2.4 * U, h - 2.4 * U, RR - 1 * U, 2.6 * U)
    tb = lin_t(cv, ox, oy, ox + w, oy + h)
    if mat == "acrylic":
        rgb, a = grad(tb, [(0.0, (1, 1, 1), 0.85), (0.4, _rgb("#bee1f5"), 0.25), (1.0, _rgb("#5a82a0"), 0.55)])
    else:
        rgb, a = grad(tb, [(0.0, _rgb("#ffeec8"), 0.55), (0.35, _rgb("#ffdcaa"), 0.06), (1.0, (0, 0, 0), 0.5)])
    cv.over(rgb, bm * a)
    return cv.image(SS)


def gen_boards():
    stages = json.load(open(os.path.join(ROOT, "data", "stages.json"), encoding="utf-8"))
    out = os.path.join(ROOT, "assets", "boards")
    os.makedirs(out, exist_ok=True)
    manifest = {}
    for st in stages:
        for bd in st["boards"]:
            seed = st["id"] * 1000 + sum(ord(c) for c in bd["id"])
            im = make_board_texture(bd["w"], bd["h"], bd["mat"], seed)
            name = "s%d_%s.png" % (st["id"], bd["id"])
            im.save(os.path.join(out, name), optimize=True)
            manifest[name] = {"stage": st["id"], "id": bd["id"], "mat": bd["mat"], "w": bd["w"], "h": bd["h"],
                              "px": list(im.size)}
            print("board", name, im.size, bd["mat"])
    json.dump(manifest, open(os.path.join(out, "boards_meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


# ───────────────────────── button brass side silhouettes ─────────────────────────
def gen_button_sides():
    out = os.path.join(ROOT, "assets", "buttons")
    import glob
    for c in COLORS6:
        src = os.path.join(out, "btn_%s.png" % c)
        im = Image.open(src).convert("RGBA").resize((128, 128), Image.LANCZOS)
        a = np.asarray(im, np.float32) / 255.0
        alpha = a[..., 3]
        yy, xx = np.mgrid[0:128, 0:128].astype(np.float32)
        t = (xx + yy) / 254.0
        stops = [(0.0, _rgb("#a37a34")), (0.45, _rgb("#6b4a1c")), (1.0, _rgb("#2a1a08"))]
        rgb, _ = grad(t, [(p, cc, 1.0) for p, cc in stops])
        res = np.zeros((128, 128, 4), np.float32)
        res[..., :3] = rgb
        res[..., 3] = alpha
        Image.fromarray(np.clip(res * 255.0 + 0.5, 0, 255).astype(np.uint8), "RGBA").save(
            os.path.join(out, "btn_%s_side.png" % c), optimize=True)
    print("button sides ok")


# ───────────────────────── fx textures ─────────────────────────
def gen_fx():
    out = os.path.join(ROOT, "assets", "fx")
    os.makedirs(out, exist_ok=True)
    # soft shadow: radial profile 1 → 1 (normalized), modulate alpha in engine
    n = 160
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    d = np.sqrt((xx - (n - 1) / 2) ** 2 + (yy - (n - 1) / 2) ** 2) / (n / 2.0 - 1)
    a = np.where(d <= 0.62, 1.0 - (1.0 - 0.34 / 0.55) * (d / 0.62), np.clip((1.0 - d) / 0.38, 0, 1) * (0.34 / 0.55))
    a = np.clip(a, 0, 1) * (d <= 1.0)
    img = np.zeros((n, n, 4), np.float32)
    img[..., 3] = a
    Image.fromarray((img * 255).astype(np.uint8), "RGBA").save(os.path.join(out, "soft_shadow.png"))
    # glow (warm white radial)
    n = 160
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    d = np.sqrt((xx - (n - 1) / 2) ** 2 + (yy - (n - 1) / 2) ** 2) / (n / 2.0 - 1)
    a = np.clip(1.0 - d, 0, 1) ** 2.2
    img = np.ones((n, n, 4), np.float32)
    img[..., 0] = 1.0
    img[..., 1] = 240 / 255.0
    img[..., 2] = 210 / 255.0
    img[..., 3] = a
    Image.fromarray(np.clip(img * 255, 0, 255).astype(np.uint8), "RGBA").save(os.path.join(out, "glow.png"))
    # thread scrap (tiny yarn knot, 32x32)
    n = 32
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([2, 4, 30, 26], fill=(255, 255, 255, 255))
    d.arc([2, 4, 30, 26], 200, 340, fill=(190, 190, 190, 255), width=4)
    d.ellipse([10, 9, 22, 21], fill=(235, 235, 235, 255))
    im.save(os.path.join(out, "thread_scrap.png"))
    print("fx ok")


if __name__ == "__main__":
    gen_boards()
    gen_button_sides()
    gen_fx()
