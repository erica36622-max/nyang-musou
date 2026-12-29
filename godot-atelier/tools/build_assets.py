#!/usr/bin/env python3
"""build_assets.py — Plushie Atelier (Godot 4) 실사 에셋 파이프라인.

원본 마스터(첨부 2026-12-30 + 제품 assets/)에서 Godot 프로젝트용 텍스처를 생성한다.
  · 타이틀/로비 애니메이션 루프 프레임 (mp4 → 경량 JPG 시퀀스, 8fps)
  · 승인된 v2_buttons_muted.png 6종 → 256×256 RGBA, 4개 바느질 구멍 투명 펀칭
  · 판(plate) 텍스처 22장 — 실제 아틀리에 사진(IMG_1385)의 월넛·버건디 벨벳·황동 크롭 재질
  · 벨벳 상자 패널 6색 + 빈 상자 + 뚜껑, 슬롯/구멍 웰, 카드/모달 패널
  · 배경 변형(돌보기·뽑기칸·도감), 앱 아이콘, 스플래시, 신규 마스터 누끼(상자 2종)
  · 대용량 실사 PNG 경량 최적화
"""
import os
import shutil
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = "/workspace/work-tmp"
PRODUCT = "/workspace/products/plushie-atelier"
ATT = "/workspace/attachments/2026-12-30"


def P(*a):
    return os.path.join(ROOT, *a)


# ───────────────────────── 공통 헬퍼 ─────────────────────────
def load_rgba(path):
    return Image.open(path).convert("RGBA")


def cover(img, w, h):
    """비율 유지 크롭-커버 리사이즈."""
    sw, sh = img.size
    k = max(w / sw, h / sh)
    nw, nh = int(round(sw * k)), int(round(sh * k))
    im = img.resize((nw, nh), Image.LANCZOS)
    x0, y0 = (nw - w) // 2, (nh - h) // 2
    return im.crop((x0, y0, x0 + w, y0 + h))


def fit(img, w, h):
    """비율 유지 컨테인(여백 투명)."""
    sw, sh = img.size
    k = min(w / sw, h / sh)
    nw, nh = max(1, int(round(sw * k))), max(1, int(round(sh * k)))
    im = img.resize((nw, nh), Image.LANCZOS)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.alpha_composite(im, ((w - nw) // 2, (h - nh) // 2))
    return out


def rounded_mask(w, h, r, ss=4):
    m = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((0, 0, w * ss - 1, h * ss - 1), radius=int(r * ss), fill=255)
    return m.resize((w, h), Image.LANCZOS)


def colorize(src, target, contrast=0.34, lo=0.55, hi=1.45):
    """실사 텍스처의 명암 디테일을 유지한 채 목표 색조로 착색."""
    g = np.asarray(src.convert("L")).astype(np.float32) / 255.0
    m, s = g.mean(), g.std() + 1e-4
    n = np.clip((g - m) / s, -2.2, 2.2)
    v = np.clip(1.0 + contrast * n, lo, hi)
    tgt = np.array(target, np.float32) / 255.0
    out = np.clip(tgt[None, None, :] * v[..., None], 0, 1)
    return Image.fromarray((out * 255).astype(np.uint8), "RGB")


def shade(img, left_top=0.18, edge=0.42, bottom=0.22):
    """상단 하이라이트·가장자리 비네트·하단 음영."""
    a = np.asarray(img.convert("RGB")).astype(np.float32) / 255.0
    h, w, _ = a.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xx = (xx / max(1, w - 1)) * 2 - 1
    yy = (yy / max(1, h - 1)) * 2 - 1
    r = np.sqrt(np.clip(xx * xx + yy * yy, 0, 2))
    vig = 1.0 - edge * np.clip((r - 0.45) / 0.9, 0, 1) ** 1.6
    top = 1.0 + left_top * np.clip(-yy, 0, 1) * np.clip(0.6 - xx * 0.5, 0, 1)
    bot = 1.0 - bottom * np.clip(yy, 0, 1)
    a = a * (vig * top * bot)[..., None]
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), "RGB")


def drop_shadow(img, blur=10, offset=(0, 6), alpha=140):
    """여백을 붙여 부드러운 드롭섀도를 뒤에 깐다."""
    w, h = img.size
    pad = blur * 2 + max(abs(offset[0]), abs(offset[1]))
    out = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", out.size, (0, 0, 0, 0))
    a = img.split()[3].point(lambda v: int(v * alpha / 255))
    sh.paste((8, 4, 2, 255), (pad + offset[0], pad + offset[1]), a)
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    out.alpha_composite(sh)
    out.alpha_composite(img, (pad, pad))
    return out


# ───────────────────────── 마스터 소스 ─────────────────────────
def load_sources():
    bench = Image.open(PRODUCT + "/assets/backgrounds/empty_atelier_wide_v2_bg_raw.png").convert("RGB") if False else Image.open(SRC + "/src_atelier_bench.jpg").convert("RGB")
    brass = Image.open(SRC + "/src_brass.jpg").convert("RGB")
    buttons = Image.open(SRC + "/src_buttons_muted.png").convert("RGB")
    return bench, brass, buttons


BENCH, BRASS, BUTTONS = load_sources()
CUSHION = BENCH.crop((232, 872, 528, 1002))          # 실제 퀼팅 벨벳 쿠션
WOOD = BENCH.crop((40, 1015, 250, 1072))             # 실제 월넛 테이블 상판
WOOD_DARK = BENCH.crop((560, 720, 750, 1000))        # 캐비닛 진한 월넛(세로 패널)
BRASS_TEX = BRASS.crop((300, 930, 1000, 1040))       # 실제 황동 필리그리 (흰 배경 제외)
_MAHOG = Image.open(PRODUCT + "/godot-button-jam/assets/ui/panel_mahogany_card.png").convert("RGB")
MAHOG = _MAHOG.crop((72, 66, 438, 244))              # 실제 마호가니/가죽 패널 내부 질감
WOOD_DARK = MAHOG
_PARCH = Image.open(PRODUCT + "/assets/ui/popups/popup_parchment.png").convert("RGB")
PEARL_TEX = _PARCH.crop((200, 380, 700, 950))        # 양피지/크림 리넨 질감


def tile_fill(crop, w, h, scale=1.0, blur=1.0):
    """실사 재질 크롭을 상하·좌우 반전 타일링으로 늘려 판 전체 질감 생성(이음매 없음)."""
    cw, ch = crop.size
    tw, th = max(8, int(cw * scale)), max(8, int(ch * scale))
    t = crop.resize((tw, th), Image.LANCZOS)
    t_v = t.transpose(Image.FLIP_TOP_BOTTOM)
    out = Image.new("RGB", (w, h))
    row = 0
    y = 0
    while y < h:
        src_row = t_v if (row % 2 == 1) else t
        src_mir = src_row.transpose(Image.FLIP_LEFT_RIGHT)
        x = 0
        col = 0
        while x < w:
            out.paste(src_mir if (col % 2 == 1) else src_row, (x, y))
            x += tw
            col += 1
        y += th
        row += 1
    out = out.crop((0, 0, w, h))
    if blur > 0:
        out = out.filter(ImageFilter.GaussianBlur(blur))
    return out


# ───────────────────────── 1. 루프 프레임 ─────────────────────────
def build_frames():
    jobs = [
        (PRODUCT + "/assets/videos/title_master_9x16.mp4", P("assets/title/frames"), 8, 540, 960, 24),
        (PRODUCT + "/assets/videos/lobby_odd_ambient.mp4", P("assets/lobby/frames"), 8, 540, 960, 40),
    ]
    for src, out, fps, w, h, want in jobs:
        os.makedirs(out, exist_ok=True)
        for f in os.listdir(out):
            os.remove(os.path.join(out, f))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf",
                        "fps=%d,scale=%d:%d" % (fps, w, h), "-q:v", "4",
                        os.path.join(out, "f_%03d.jpg")], check=True)
        n = len(os.listdir(out))
        print("frames", os.path.basename(os.path.dirname(out)), n)
        assert n >= want - 1, (out, n)


# ───────────────────────── 2. 뮤트 단추 6종 ─────────────────────────
MUTED_BOXES = [
    ("red", (102, 127, 396, 430), (249, 228, 42, 42)),
    ("blue", (425, 127, 720, 431), (572, 233, 44, 42)),
    ("green", (101, 451, 396, 752), (248, 561, 38, 44)),
    ("amber", (419, 451, 721, 757), (570, 562, 44, 44)),
    ("purple", (98, 773, 396, 1074), (247, 885, 38, 44)),
    ("pink", (420, 773, 721, 1075), (572, 876, 44, 44)),
]


def build_muted_buttons():
    out_dir = P("assets/puzzle/buttons")
    os.makedirs(out_dir, exist_ok=True)
    ss = 4
    for cid, (x0, y0, x1, y1), (hx, hy, sx, sy) in MUTED_BOXES:
        cx, cy = (x0 + x1) / 2.0, (y0 + y1) / 2.0
        r = min(x1 - x0, y1 - y0) / 2.0 - 1.0
        size = 304
        crop = Image.new("RGB", (size, size), (255, 255, 255))
        bx0 = int(round(cx - size / 2))
        by0 = int(round(cy - size / 2))
        crop.paste(BUTTONS.crop((bx0, by0, bx0 + size, by0 + size)), (0, 0))
        crop = crop.resize((256, 256), Image.LANCZOS)
        # 원형 디스크 피팅으로 흰 배경·접촉 그림자 제거 (황동 림은 어둡고 채도 있음)
        from scipy import ndimage
        a = np.asarray(crop).astype(np.float32)
        lum = a.mean(axis=2)
        sat = a.max(axis=2) - a.min(axis=2)
        strong = (lum < 165.0) | (sat > 42.0)
        lab, nlab = ndimage.label(strong)
        if nlab > 0:
            sizes = ndimage.sum(strong, lab, range(1, nlab + 1))
            strong = lab == (1 + int(np.argmax(sizes)))
        ys, xs = np.where(strong)
        dcx = (xs.min() + xs.max()) / 2.0
        dcy = (ys.min() + ys.max()) / 2.0
        rad = min(xs.max() - xs.min(), ys.max() - ys.min()) / 2.0 - 4.2
        ss = 4
        m = Image.new("L", (256 * ss, 256 * ss), 0)
        md = ImageDraw.Draw(m)
        cx_s, cy_s, r_s = dcx * ss, dcy * ss, rad * ss
        md.ellipse((cx_s - r_s, cy_s - r_s, cx_s + r_s, cy_s + r_s), fill=255)
        for ox in (0, sx):
            for oy in (0, sy):
                px = (hx + ox - bx0) / size * 256 * ss
                py = (hy + oy - by0) / size * 256 * ss
                hr = 8.6 / size * 256 * ss
                md.ellipse((px - hr, py - hr, px + hr, py + hr), fill=0)
        m = m.resize((256, 256), Image.LANCZOS)
        alpha = np.asarray(m).astype(np.float32) / 255.0
        rgba = np.dstack([np.asarray(crop), (alpha * 255).astype(np.uint8)])
        crop = Image.fromarray(rgba, "RGBA")
        crop.save(os.path.join(out_dir, "btn_%s.png" % cid), optimize=True)
    print("muted buttons 6")


# ───────────────────────── 3. 판(plate) 텍스처 ─────────────────────────
MAT_STYLE = {
    "oak":    {"tex": WOOD, "tint": (140, 100, 64), "rim": False, "stitch": False, "bevel": 1.0},
    # 2026-12-30 수정: 퀼팅 쿠션(CUSHION) 크롭은 '빨간 소파 방석'처럼 보였음 →
    # 납작하고 매트한 버건디 펠트/가죽 판재(MAHOG 미세 결) + 금실 박음질 테두리로 교체.
    "velvet": {"tex": MAHOG, "tint": (98, 32, 46), "rim": False, "stitch": True, "bevel": 0.9},
    "frame":  {"tex": WOOD_DARK, "tint": (92, 64, 42), "rim": True, "stitch": False, "bevel": 0.8},
    "acrylic": {"tex": PEARL_TEX, "tint": (212, 200, 178), "rim": False, "stitch": False, "bevel": 1.3},
}


def brass_rim(size, thickness, radius):
    """둥근 사각 황동 테두리 레이어(실제 황동 질감)."""
    w, h = size
    ss = 2
    outer = Image.new("L", (w * ss, h * ss), 0)
    ImageDraw.Draw(outer).rounded_rectangle((0, 0, w * ss - 1, h * ss - 1), radius=int(radius * ss), fill=255)
    inner = Image.new("L", (w * ss, h * ss), 0)
    t = int(thickness * ss)
    ImageDraw.Draw(inner).rounded_rectangle((t, t, w * ss - 1 - t, h * ss - 1 - t), radius=max(1, int((radius - thickness) * ss)), fill=255)
    ring = Image.fromarray(np.clip(np.asarray(outer, np.int16) - np.asarray(inner, np.int16), 0, 255).astype(np.uint8))
    ring = ring.resize((w, h), Image.LANCZOS)
    tex = colorize(cover(BRASS_TEX, w, h), (176, 136, 82), contrast=0.42, lo=0.5, hi=1.6)
    rim = tex.convert("RGBA")
    rim.putalpha(ring)
    return rim, inner.resize((w, h), Image.LANCZOS)


def make_board(w_d, h_d, mat):
    style = MAT_STYLE[mat]
    pad = 38  # design px (양쪽)
    W = int((w_d + pad * 2) * 2)
    H = int((h_d + pad * 2) * 2)
    PAD = pad * 2
    bw, bh = int(w_d * 2), int(h_d * 2)
    inner = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    if mat == "velvet":
        # 납작한 버건디 매트 원단 판 — 결이 잔잔하고 음영 기복이 없어 '판재'로 읽힌다
        base_tex = tile_fill(MAHOG, bw, bh, scale=1.55, blur=0.7)
        mat_img = colorize(base_tex, style["tint"], contrast=0.10, lo=0.86, hi=1.14)
        mat_img = shade(mat_img, 0.14, 0.30, 0.16)
    elif mat in ("oak", "frame"):
        sc = 1.7 if mat == "oak" else 1.5
        base_tex = tile_fill(MAHOG, bw, bh, scale=sc, blur=0.5)
        mat_img = colorize(base_tex, style["tint"], contrast=0.26, lo=0.66, hi=1.3)
        mat_img = shade(mat_img, 0.20, 0.36, 0.20)
    else:
        mat_img = colorize(cover(style["tex"], bw, bh), style["tint"], contrast=0.30, lo=0.62, hi=1.32)
        mat_img = shade(mat_img, 0.20, 0.36, 0.20)
    radius = 34
    mask = rounded_mask(bw, bh, radius)
    body = mat_img.convert("RGBA")
    body.putalpha(mask)
    # 베벨(상단 밝은 선 + 하단 어두운 선)
    bev = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bev)
    bd.rounded_rectangle((2, 2, bw - 3, bh - 3), radius=radius, outline=(255, 240, 210, int(70 * style["bevel"])), width=3)
    bd.rounded_rectangle((0, 0, bw - 1, bh - 1), radius=radius, outline=(20, 10, 6, 200), width=4)
    bd.line((radius, bh - 4, bw - radius, bh - 4), fill=(10, 4, 2, 120), width=6)
    body.alpha_composite(bev)
    if style["stitch"]:
        st = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
        sd = ImageDraw.Draw(st)
        inset = 16
        # 안쪽 얇은 재봉선(어두운 홈) + 바깥 점선 박음질(밝은 금실) — 납작한 원단 판 느낌
        sd.rounded_rectangle((inset + 8, inset + 8, bw - inset - 9, bh - inset - 9), radius=max(4, radius - 12), outline=(24, 8, 12, 150), width=3)
        dash = 20
        step = 40
        x = inset + radius * 0.5
        while x < bw - inset - radius * 0.5:
            sd.line((x, inset, min(x + dash, bw - inset), inset), fill=(236, 200, 132, 150), width=4)
            sd.line((x, bh - inset, min(x + dash, bw - inset), bh - inset), fill=(236, 200, 132, 120), width=4)
            x += step
        y = inset + radius * 0.5
        while y < bh - inset - radius * 0.5:
            sd.line((inset, y, inset, min(y + dash, bh - inset)), fill=(236, 200, 132, 140), width=4)
            sd.line((bw - inset, y, bw - inset, min(y + dash, bh - inset)), fill=(236, 200, 132, 115), width=4)
            y += step
        st.putalpha(Image.fromarray(np.minimum(np.asarray(st.split()[3]), np.asarray(mask))))
        body.alpha_composite(st)
    inner.alpha_composite(body)
    if style["rim"]:
        rim, rim_in = brass_rim((bw, bh), 18, radius)
        inner.alpha_composite(rim)
        # 내부 그림자
        sh = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((18, 18, bw - 19, bh - 19), radius=radius - 14, outline=(12, 6, 3, 150), width=6)
        sh.putalpha(Image.fromarray(np.minimum(np.asarray(sh.split()[3]), np.asarray(rim_in))))
        inner.alpha_composite(sh)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    a = inner.split()[3].point(lambda v: int(v * 0.55))
    sh.paste((6, 3, 1, 255), (PAD, PAD + 10), a)
    sh = sh.filter(ImageFilter.GaussianBlur(12))
    canvas.alpha_composite(sh)
    canvas.alpha_composite(inner, (PAD, PAD))
    return canvas


def build_boards():
    import json
    stages = json.load(open(P("data/stages.json")))
    out = P("assets/puzzle/boards")
    os.makedirs(out, exist_ok=True)
    n = 0
    for st in stages:
        for b in st["boards"]:
            img = make_board(b["w"], b["h"], b["mat"])
            img.save(os.path.join(out, "s%d_%s.png" % (st["id"], b["id"])), optimize=True)
            n += 1
    print("boards", n)


# ───────────────────────── 4. 벨벳 패널 / 상자 / 슬롯 ─────────────────────────
PANEL_COLORS = {
    "red":    {"target": (112, 34, 52), "tex": "velvet"},
    "blue":   {"target": (102, 122, 148), "tex": "velvet"},
    "green":  {"target": (126, 150, 120), "tex": "velvet"},
    "amber":  {"target": (178, 146, 96), "tex": "brass"},
    "purple": {"target": (142, 124, 162), "tex": "velvet"},
    "pink":   {"target": (206, 190, 162), "tex": "pearl"},
}


def make_panel(w, h, target, tex_kind="velvet", radius=30, rim_w=7, contrast=0.30, shadow=True, alpha=255):
    bw, bh = w, h
    if tex_kind == "velvet":
        base = colorize(cover(CUSHION, bw, bh), target, contrast=contrast, lo=0.6, hi=1.4)
    elif tex_kind == "brass":
        base = colorize(tile_fill(BRASS_TEX, bw, bh, scale=0.62, blur=0.6), target, contrast=0.34, lo=0.6, hi=1.42)
    elif tex_kind == "wood":
        base = colorize(tile_fill(MAHOG, bw, bh, scale=1.35, blur=0.5), target, contrast=0.22, lo=0.66, hi=1.25)
    else:
        base = colorize(tile_fill(PEARL_TEX, bw, bh, scale=0.9, blur=0.5), target, contrast=0.14, lo=0.8, hi=1.2)
    base = shade(base, 0.22, 0.42, 0.22)
    mask = rounded_mask(bw, bh, radius)
    body = base.convert("RGBA")
    body.putalpha(mask)
    rim, rim_in = brass_rim((bw, bh), rim_w, radius)
    body.alpha_composite(rim)
    d = ImageDraw.Draw(body)
    d.rounded_rectangle((1, 1, bw - 2, bh - 2), radius=radius, outline=(18, 9, 5, 230), width=2)
    # 안쪽 어두운 선
    d.rounded_rectangle((rim_w, rim_w, bw - 1 - rim_w, bh - 1 - rim_w), radius=max(1, radius - rim_w + 2), outline=(16, 8, 4, 150), width=2)
    if alpha < 255:
        body.putalpha(body.split()[3].point(lambda v: int(v * alpha / 255)))
    if shadow:
        return drop_shadow(body, blur=9, offset=(0, 6), alpha=130)
    return body


def build_boxes():
    out = P("assets/ui")
    for cid, info in PANEL_COLORS.items():
        img = make_panel(450, 264, info["target"], info["tex"], radius=30, rim_w=7)
        img.save(os.path.join(out, "box_%s.png" % cid), optimize=True)
    # 빈 상자: 어두운 월넛 + 점선 테두리
    base = colorize(tile_fill(MAHOG, 450, 264, scale=0.9, blur=0.5), (126, 92, 64), contrast=0.2, lo=0.68, hi=1.22)
    base = shade(base, 0.1, 0.5, 0.2)
    body = base.convert("RGBA")
    body.putalpha(rounded_mask(450, 264, 30))
    lim = Image.new("RGBA", body.size, (0, 0, 0, 0))
    ImageDraw.Draw(lim).rounded_rectangle((14, 20, 435, 243), radius=22, outline=(150, 120, 82, 120), width=4)
    body.alpha_composite(lim)
    ImageDraw.Draw(body).rounded_rectangle((1, 1, 448, 262), radius=30, outline=(18, 9, 5, 220), width=3)
    drop_shadow(body, 9, (0, 6), 120).save(os.path.join(out, "box_empty.png"), optimize=True)
    # 뚜껑: 상단 벨벳 밴드 + 밑면 그림자 그라디언트 (기존 규격과 동일한 슬라이스 방식용)
    lid = Image.new("RGBA", (450, 264), (0, 0, 0, 0))
    grad = Image.new("RGBA", (450, 264), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for y in range(264):
        t = y / 263.0
        if t < 0.80:
            a = 255
        else:
            a = int(255 * max(0.0, 1.0 - (t - 0.80) / 0.20))
        gd.line((0, y, 450, y), fill=(78, 22, 36, a))
    lid.alpha_composite(grad)
    # 뚜껑에도 벨벳 질감
    v = colorize(cover(CUSHION, 450, 264), (112, 34, 52), 0.3, 0.6, 1.4)
    vm = v.convert("RGBA")
    vm.putalpha(Image.fromarray(np.minimum(np.asarray(grad.split()[3]), np.asarray(rounded_mask(450, 264, 30)))))
    lid = Image.new("RGBA", (450, 264), (0, 0, 0, 0))
    lid.alpha_composite(vm)
    ld = ImageDraw.Draw(lid)
    ld.rounded_rectangle((1, 1, 448, 262), radius=30, outline=(190, 150, 92, 220), width=5)
    ld.rectangle((6, 0, 443, 14), fill=(126, 44, 58, 255))
    ld.line((6, 15, 443, 15), fill=(200, 160, 100, 200), width=3)
    lid.save(os.path.join(out, "box_lid.png"), optimize=True)
    # 슬롯 웰 / 임시 구멍 (원형)
    for name, target, rim_c in [("slot", (54, 22, 28), (176, 136, 82)), ("hole", (32, 16, 12), (150, 112, 66))]:
        S = 104
        ss = 4
        big = S * ss
        img = colorize(cover(CUSHION, big, big), target, 0.25, 0.5, 1.2).convert("RGBA")
        m = Image.new("L", (big, big), 0)
        ImageDraw.Draw(m).ellipse((6 * ss, 6 * ss, big - 6 * ss, big - 6 * ss), fill=255)
        img.putalpha(m)
        rim = colorize(cover(BRASS_TEX, big, big), rim_c, 0.4, 0.5, 1.55).convert("RGBA")
        ring = Image.new("L", (big, big), 0)
        rd = ImageDraw.Draw(ring)
        rd.ellipse((6 * ss, 6 * ss, big - 6 * ss, big - 6 * ss), fill=255)
        rd.ellipse((16 * ss, 16 * ss, big - 16 * ss, big - 16 * ss), fill=0)
        rim.putalpha(ring)
        img.alpha_composite(rim)
        inner_sh = Image.new("L", (big, big), 0)
        ImageDraw.Draw(inner_sh).ellipse((16 * ss, 16 * ss, big - 16 * ss, big - 16 * ss), outline=255, width=5 * ss)
        sh = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        sh.paste((0, 0, 0, 150), (0, 0), inner_sh.filter(ImageFilter.GaussianBlur(2 * ss)))
        img.alpha_composite(sh)
        img = img.resize((S, S), Image.LANCZOS)
        img.save(os.path.join(out, "%s.png" % name), optimize=True)
        # 켜짐 상태: 밝은 금빛 링 + 글로우
        on = colorize(cover(BRASS_TEX, big, big), (236, 196, 120), 0.4, 0.6, 1.7).convert("RGBA")
        ring2 = Image.new("L", (big, big), 0)
        r2 = ImageDraw.Draw(ring2)
        r2.ellipse((3 * ss, 3 * ss, big - 3 * ss, big - 3 * ss), fill=255)
        r2.ellipse((15 * ss, 15 * ss, big - 15 * ss, big - 15 * ss), fill=0)
        on.putalpha(ring2)
        glow = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        glow.paste((255, 214, 130, 150), (0, 0), ring2.filter(ImageFilter.GaussianBlur(5 * ss)))
        glow.alpha_composite(on)
        glow.resize((S, S), Image.LANCZOS).save(os.path.join(out, "%s_on.png" % name), optimize=True)
    print("boxes + lid + slot/hole done")


# ───────────────────────── 5. 카드/모달 패널, 배경, 아이콘 ─────────────────────────
def build_panels_and_bgs():
    ui = P("assets/ui")
    # 상점 가로 카드 (실제 월넛 + 황동 테두리)
    make_panel(690, 150, (104, 70, 48), "wood", radius=18, rim_w=4).save(os.path.join(ui, "panel_card_wide.png"), optimize=True)
    # 도감 카드 (벨벳 쿼드)
    make_panel(230, 250, (96, 32, 48), "velvet", radius=22, rim_w=5).save(os.path.join(ui, "card_velvet.png"), optimize=True)
    # 보조 패널 (설정/안내)
    make_panel(620, 120, (150, 118, 72), "brass", radius=20, rim_w=4, contrast=0.2).save(os.path.join(ui, "panel_dark.png"), optimize=True)
    # 상단 리소스 바 (실제 bar_currency_hud 를 살짝 밝게) — 파일 그대로 사용
    # 벨벳 빈 슬롯/배지용 작은 원형 패널
    make_panel(96, 96, (60, 52, 42), "wood", radius=48, rim_w=4, contrast=0.2).save(os.path.join(ui, "chip_round.png"), optimize=True)

    bg = P("assets/bg")
    os.makedirs(bg, exist_ok=True)

    def save_jpg(img, name, q=80):
        img.convert("RGB").save(os.path.join(bg, name), quality=q, optimize=True)

    # 퍼즐 배경: 실제 재봉대 사진 (756×1344) → 720×1280, 어둡게
    pz = cover(Image.open(SRC + "/src_puzzle_bg.png").convert("RGB"), 720, 1280)
    pz = ImageEnhance.Brightness(pz).enhance(0.62)
    save_jpg(pz, "puzzle_bg.jpg", 78)
    # 돌보기 배경: 로비 아틀리에 흐림+어둡게
    lobby = Image.open(PRODUCT + "/assets/backgrounds/lobby_bg.png").convert("RGB")
    care = lobby.filter(ImageFilter.GaussianBlur(3))
    care = ImageEnhance.Brightness(care).enhance(0.42)
    save_jpg(cover(care, 720, 1280), "care_bg.jpg", 80)
    # 뽑기칸 배경
    load = Image.open(PRODUCT + "/assets/backgrounds/loading_bg.png").convert("RGB")
    gacha = ImageEnhance.Brightness(load.filter(ImageFilter.GaussianBlur(1.5))).enhance(0.62)
    save_jpg(cover(gacha, 720, 1280), "gacha_bg.jpg", 78)
    # 도감 배경: showcase_bg (실제 진열장) 어둡게
    sc = Image.open(PRODUCT + "/assets/backgrounds/showcase_bg.png").convert("RGB")
    sc = ImageEnhance.Brightness(sc).enhance(0.5)
    save_jpg(cover(sc, 720, 1280), "codex_bg.jpg", 78)
    # 홈 배경
    home = Image.open(PRODUCT + "/assets/backgrounds/my_home_room_9x16.png").convert("RGB")
    save_jpg(cover(home, 720, 1280), "myhome_bg.jpg", 82)
    # 상점 배경
    shop = Image.open(PRODUCT + "/assets/shop/shop_bg.jpg").convert("RGB")
    save_jpg(cover(shop, 720, 1280), "shop_bg.jpg", 80)

    # 앱 아이콘 1024 : 실제 황동 하트 단추(86CFF669) on 벨벳
    coin = Image.open(ATT + "/86CFF669-F7C3-410C-A2BF-2301B500AD1B-b8471f92203c4f18bc68eaf34f810ac6.gif")
    coin.seek(0)
    coin = coin.convert("RGB")
    ca = np.asarray(coin).astype(np.float32)
    # 흰 배경 제거(밝고 저채도 → 알파)
    lum = ca.mean(axis=2)
    sat = ca.max(axis=2) - ca.min(axis=2)
    alpha = np.clip((235 - lum) / 40.0 + sat / 60.0, 0, 1)
    rgba = np.dstack([ca, alpha * 255]).astype(np.uint8)
    coin_rgba = Image.fromarray(rgba, "RGBA")
    bb = coin_rgba.getbbox()
    coin_rgba = coin_rgba.crop(bb)
    icon = Image.new("RGBA", (1024, 1024), (0, 0, 0, 255))
    vbg = shade(colorize(cover(CUSHION, 1024, 1024), (84, 24, 38), 0.35, 0.55, 1.45), 0.15, 0.5, 0.3).convert("RGBA")
    icon.alpha_composite(vbg)
    ic = fit(coin_rgba, 800, 800)
    sh = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    sh.paste((0, 0, 0, 160), ((1024 - 800) // 2 + 16, (1024 - 800) // 2 + 28), ic.split()[3])
    icon.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)))
    icon.alpha_composite(ic, ((1024 - 800) // 2, (1024 - 800) // 2 - 10))
    icon.convert("RGB").save(os.path.join(ui, "icon_1024.png"), optimize=True)

    # 스플래시: 타이틀 프레임 1
    tf = P("assets/title/frames/f_001.jpg")
    if os.path.exists(tf):
        Image.open(tf).convert("RGB").save(os.path.join(ui, "splash.png"), optimize=True)
    print("panels/bg/icon done")


# ───────────────────────── 6. 신규 마스터 누끼(상자) ─────────────────────────
def cutout_white(src_path, out_name, max_side=560):
    im = Image.open(src_path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    lum = a.mean(axis=2)
    sat = a.max(axis=2) - a.min(axis=2)
    # 배경: 밝은 회백색(저채도) — 배경 점수
    bg = np.clip((lum - 222.0) / 22.0, 0, 1) * np.clip((34.0 - sat) / 22.0, 0, 1)
    # 플러드필로 바깥 배경만 제거
    from scipy import ndimage
    seed = bg > 0.4
    lab, _ = ndimage.label(seed)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outer = np.isin(lab, list(border))
    fg = (~outer).astype(np.float32)
    fg = ndimage.binary_fill_holes(fg > 0.5).astype(np.float32)
    alpha = ndimage.gaussian_filter(fg, 1.0)
    alpha = np.clip((alpha - 0.18) / 0.64, 0, 1)
    rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    bb = out.getbbox()
    out = out.crop(bb)
    w, h = out.size
    k = min(1.0, max_side / max(w, h))
    out = out.resize((int(w * k), int(h * k)), Image.LANCZOS)
    out.save(P("assets/ui", out_name), optimize=True)


# ───────────────────────── 6b. 2026-12-30 신규 누끼(빈 오픈 상자 · 장식 되돌리기 아이콘) ─────────────────────────
def cutout_pure_white(src_path, out_path, max_side=560, pad=2):
    """순백 배경 생성 이미지 → 테두리 플러드필로 배경 제거 + 가장자리 색 번짐, RGBA 저장."""
    from scipy import ndimage
    im = Image.open(src_path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    lum = a.mean(axis=2)
    sat = a.max(axis=2) - a.min(axis=2)
    # AI 생성 원본에 물체 안쪽 틈이 순백으로 그려진 경우(상자 뚜껑–몸통 사이) → 위·아래 색으로 세로 보간해 틈 그림자로
    wh0 = (lum > 234.0) & (sat < 17.0)
    l0, n0 = ndimage.label(wh0)
    b0 = set(int(v) for v in np.unique(np.concatenate([l0[0], l0[-1], l0[:, 0], l0[:, -1]])))
    for wi in range(1, n0 + 1):
        if wi in b0:
            continue
        m = l0 == wi
        sz = int(m.sum())
        if sz < 12 or sz > 4000:
            continue
        ys, xs = np.where(m)
        for x in np.unique(xs):
            cy = np.where(m[:, x])[0]
            y_top, y_bot = int(cy.min()), int(cy.max())
            c_top = a[max(0, y_top - 3), x].copy()
            c_bot = a[min(a.shape[0] - 1, y_bot + 3), x].copy()
            for k, y in enumerate(range(y_top, y_bot + 1)):
                t = (k + 1) / (len(cy) + 1)
                a[y, x] = c_top * (1.0 - t) + c_bot * t
    lum = a.mean(axis=2)
    sat = a.max(axis=2) - a.min(axis=2)
    seed = (lum > 232.0) & (sat < 26.0)
    lab, _ = ndimage.label(seed)
    border = set(int(v) for v in np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outer = np.isin(lab, list(border))
    fg = ~outer
    lab2, n2 = ndimage.label(fg)
    if n2 > 1:
        sizes2 = ndimage.sum(fg, lab2, range(1, n2 + 1))
        fg = lab2 == (int(np.argmax(sizes2)) + 1)
    fg = ndimage.binary_opening(fg, iterations=1)
    # 순백 슬릿(뚜껑–몸통 사이 틈 등)은 배경과 색으로 이어져 있어도 배경으로 본다 (크림색 티슈는 순백이 아님).
    # 닫힘(closing) 연산은 좁은 틈을 다시 메워 흰 줄을 만들므로 쓰지 않는다.
    wh = (lum > 240.0) & (sat < 15.0)
    fg = fg & ~wh
    alpha = ndimage.gaussian_filter(fg.astype(np.float32), 0.9)
    alpha = np.clip((alpha - 0.12) / 0.70, 0, 1)
    # 반투명 가장자리 색 번짐(흰 테두리 제거): 불투명 픽셀 색을 가장자리로 전파
    solid = alpha >= 0.97
    if solid.any():
        ind = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
        rgb_fill = a[ind[0], ind[1]]
        w = np.clip((0.97 - alpha) / 0.97, 0, 1)[..., None]
        a = a * (1.0 - w) + rgb_fill * w
    out = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255.0]).astype(np.uint8), "RGBA")
    bb = out.getbbox()
    if bb:
        out = out.crop(bb)
    w0, h0 = out.size
    k = min(1.0, max_side / max(w0, h0))
    out = out.resize((max(1, int(round(w0 * k))), max(1, int(round(h0 * k)))), Image.LANCZOS)
    if pad > 0:
        canvas = Image.new("RGBA", (out.width + pad * 2, out.height + pad * 2), (0, 0, 0, 0))
        canvas.alpha_composite(out, (pad, pad))
        out = canvas
    out.save(out_path, optimize=True)
    return out.size


def build_generated_cutouts():
    ui = P("assets/ui")
    # 빈 오픈 상자(인형 없음) — 뽑기 결과 연출용. 인형은 빈 상자 안에 따로 얹는다.
    raw_box = os.path.join(ui, "box_empty_open_raw.png")
    if os.path.exists(raw_box):
        sz = cutout_pure_white(raw_box, os.path.join(ui, "box_empty_open.png"), 560)
        print("box_empty_open", sz)
    # 장식 되돌리기 아이콘 — 하단 독의 다른 아이콘들과 같은 앤틱 금장 메달리온 스타일
    raw_undo = os.path.join(ui, "icon_undo_ornate_raw.png")
    if os.path.exists(raw_undo):
        tmp = os.path.join(ui, "_undo_tmp.png")
        cutout_pure_white(raw_undo, tmp, 256, pad=0)
        im = Image.open(tmp).convert("RGBA")
        fit(im, 256, 256).save(os.path.join(ui, "icon_undo_ornate.png"), optimize=True)
        os.remove(tmp)
        print("icon_undo_ornate 256")


# ───────────────────────── 6c. 나만의 홈 소품 누끼 정리(헤일로·잔여 픽셀 제거) ─────────────────────────
HOME_PROPS = ["reno_clock", "reno_lights", "reno_fireplace", "reno_gramophone", "reno_cushion_tea"]


def clean_prop(im, floor=0.06, min_blob=40):
    """소품 누끼 정리: 반투명 가장자리 색 번짐(흰 헤일로) + 미세 잔여 픽셀(스펙) 제거 + 타이트 크롭."""
    from scipy import ndimage
    a = np.asarray(im.convert("RGBA")).astype(np.float32) / 255.0
    rgb = a[..., :3].copy()
    al = a[..., 3].copy()
    solid = al >= 0.94
    if solid.any():
        ind = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
        fill = rgb[ind[0], ind[1]]
        w = np.clip((0.94 - al) / 0.94, 0.0, 1.0)[..., None]
        rgb = rgb * (1.0 - w) + fill * w
    # 아주 옅은 안개(al < floor) 제거
    al = np.where(al < floor, 0.0, al)
    # 고립 스펙(작은 연결요소) 제거
    mask = al > 0.10
    lab, n = ndimage.label(mask)
    if n > 1:
        sizes = ndimage.sum(mask, lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[1:] = sizes >= min_blob
        al = np.where(keep[lab], al, 0.0)
    out = Image.fromarray(np.dstack([np.clip(rgb * 255.0, 0, 255), np.clip(al * 255.0, 0, 255)]).astype(np.uint8), "RGBA")
    bb = out.getbbox()
    if bb:
        out = out.crop(bb)
    return out


def build_home_props():
    d = P("assets/home")
    for n in HOME_PROPS:
        fp = os.path.join(d, n + ".png")
        if not os.path.exists(fp):
            continue
        im = Image.open(fp).convert("RGBA")
        before = im.size
        out = clean_prop(im)
        if max(out.size) > 640:
            k = 640 / max(out.size)
            out = out.resize((int(out.width * k), int(out.height * k)), Image.LANCZOS)
        out.save(fp, optimize=True)
        print("home prop", n, before, "->", out.size)


# ───────────────────────── 7. 대용량 PNG 최적화 ─────────────────────────
OPT_RULES = [
    ("assets/ui/btn_start_wide.png", 900),
    ("assets/ui/title_logo.png", 600),
    ("assets/ui/profile_card_frame.png", 720),
    ("assets/ui/popup_parchment.png", 760),
    ("assets/ui/popup_gacha.png", 760),
    ("assets/ui/popup_success.png", 760),
    ("assets/ui/popup_fail.png", 760),
    ("assets/ui/popup_start.png", 760),
    ("assets/ui/panel_mahogany_card.png", 640),
    ("assets/ui/hud_pill_bronze.png", 480),
    ("assets/ui/dock_walnut.png", 520),
    ("assets/ui/btn_burgundy_velvet.png", 503),
    ("assets/ui/btn_gold_pearl.png", 498),
    ("assets/ui/btn_wait_leather.png", 488),
    ("assets/ui/bar_currency_hud.png", 990),
    ("assets/ui/plate_nameplate.png", 568),
    ("assets/ui/gauge_track.png", 700),
    ("assets/ui/gauge_fill.png", 700),
    ("assets/ui/bar_toast_ribbon.png", 700),
]
ICON_RULES = ["btn_lobby_care", "btn_lobby_stage", "btn_lobby_rank", "btn_lobby_renovation", "btn_extra_shop",
              "btn_extra_gacha", "btn_extra_mail", "btn_extra_back", "btn_extra_pause", "btn_settings_gear",
              "btn_close_button", "btn_codex_book", "btn_care_pet", "btn_care_snack", "btn_care_outfit",
              "btn_start_velvet", "coin_brass", "token_star", "thread_gold", "ticket_gacha",
              "star_gold", "star_empty", "heart_full", "heart_empty", "toggle_on", "toggle_off"]
BOX_RULES = ["box_ch01_closed", "box_ch01_open", "box_ch02_closed", "box_ch02_open", "box_ch03_closed", "box_ch03_open"]


def optimize_all():
    for rel, mx in OPT_RULES:
        fp = P(rel)
        if not os.path.exists(fp):
            continue
        im = Image.open(fp).convert("RGBA")
        if max(im.size) > mx:
            k = mx / max(im.size)
            im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
        im.save(fp, optimize=True)
    for n in ICON_RULES:
        fp = P("assets/ui/%s.png" % n)
        if not os.path.exists(fp):
            continue
        im = Image.open(fp).convert("RGBA")
        # 내용 bbox 기준 정사각 패딩 256
        bb = im.getbbox()
        if bb:
            im = im.crop(bb)
        im = fit(im, 256, 256)
        im.save(fp, optimize=True)
    for n in BOX_RULES:
        fp = P("assets/boxes/%s.png" % n)
        if not os.path.exists(fp):
            continue
        im = Image.open(fp).convert("RGBA")
        if max(im.size) > 560:
            k = 560 / max(im.size)
            im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
        im.save(fp, optimize=True)
    for n in ["reno_clock", "reno_lights", "reno_fireplace", "reno_gramophone", "reno_cushion_tea"]:
        fp = P("assets/home/%s.png" % n)
        im = Image.open(fp).convert("RGBA")
        if max(im.size) > 640:
            k = 640 / max(im.size)
            im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
        im.save(fp, optimize=True)
    for n in ["shop_pouch", "shop_ticket", "shop_potion", "shop_chest"]:
        fp = P("assets/shop/%s.png" % n)
        im = Image.open(fp).convert("RGBA").crop(Image.open(fp).convert("RGBA").getbbox())
        fit(im, 256, 256).save(fp, optimize=True)
    for n in ["fx_stardust", "fx_combo_burst", "fx_real_fabric_burst", "fx_v2_glass_shards", "fx_fever_golden_aura"]:
        fp = P("assets/fx/%s.png" % n)
        if os.path.exists(fp):
            im = Image.open(fp).convert("RGBA")
            if max(im.size) > 256:
                k = 256 / max(im.size)
                im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
            im.save(fp, optimize=True)
        # 실사 대형 FX는 용량 과다 → 제외
    for big in ["fx_real_fabric_burst", "fx_combo_burst", "fx_fever_golden_aura"]:
        fp = P("assets/fx/%s.png" % big)
        if os.path.exists(fp):
            os.remove(fp)
    # shop bg 은 bg/ 로 통일
    for fp in [P("assets/shop/shop_bg.jpg")]:
        if os.path.exists(fp):
            os.remove(fp)
    print("optimize done")


def main():
    build_frames()
    build_muted_buttons()
    build_boards()
    build_boxes()
    build_panels_and_bgs()
    cutout_white(SRC + "/src_box_closed.jpg", "box_master_closed.png", 560)
    cutout_white(SRC + "/src_zero_box.jpg", "box_zero_open.png", 560)
    build_generated_cutouts()
    build_home_props()
    optimize_all()
    print("ALL DONE", ROOT)


if __name__ == "__main__":
    main()
