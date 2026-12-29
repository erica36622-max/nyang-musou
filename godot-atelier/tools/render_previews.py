#!/usr/bin/env python3
"""render_previews.py — Godot 없이 화면 구성·버튼 잘림·팔레트를 눈으로 검수하는 목업 미리보기.
GDScript 의 좌표 상수(720×1280)와 같은 배치로 실제 프로젝트 텍스처·폰트만 PIL 로 합성한다.
결과: previews/*.png (preview_title_check, preview_lobby_check, preview_puzzle_check,
      preview_shop_care_home_codex_gacha, preview_buttons_cutout, preview_stage_select)
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(os.path.dirname(ROOT), "godot-atelier-previews")
os.makedirs(OUT, exist_ok=True)

W, H = 720, 1280
CREAM = (247, 230, 196, 255)
CREAM_DIM = (215, 189, 144, 255)
CREAM_BRIGHT = (255, 247, 232, 255)
GOLD = (232, 194, 122, 255)
ESPRESSO = (46, 27, 17, 255)
ESPRESSO_SOFT = (78, 52, 38, 255)
SEPIA = (110, 80, 62, 255)
OUTLINE = (26, 11, 5, 235)

_fonts = {}
_texc = {}


def tex(rel):
    if rel not in _texc:
        p = os.path.join(ROOT, rel)
        if not os.path.exists(p):
            print("MISSING", rel)
            _texc[rel] = None
        else:
            _texc[rel] = Image.open(p).convert("RGBA")
    return _texc[rel]


def font(name, size):
    key = (name, size)
    if key not in _fonts:
        fp = os.path.join(ROOT, "assets/fonts", name)
        f = ImageFont.truetype(fp, size)
        if name.endswith(".woff2"):
            try:
                f.set_variation_by_name("Bold")
            except Exception:
                pass
        _fonts[key] = f
    return _fonts[key]


# 2026-12-30: 한글 UI 폰트를 Pretendard(굵기 700~800)로 교체 — Godot 도 같은 폰트를 쓴다
F_KR = "PretendardVariable.woff2"
F_SERIF = "PlayfairDisplay.ttf"
F_TITLE = "CinzelDecorative-Black.ttf"
F_TITLE_B = "CinzelDecorative-Bold.ttf"


def canvas():
    return Image.new("RGBA", (W, H), (18, 9, 6, 255))


def put(cv, src, x, y, w=None, h=None, keep=False, alpha=1.0):
    """Ui.tex_rect 동치: keep=True → KEEP_ASPECT_CENTERED, 아니면 SCALE."""
    if isinstance(src, str):
        im = tex(src)
    else:
        im = src
    if im is None:
        return
    if w is None:
        w = im.width
    if h is None:
        h = int(round(w * im.height / im.width))
    w, h = int(round(w)), int(round(h))
    if keep:
        k = min(w / im.width, h / im.height)
        nw, nh = max(1, int(im.width * k)), max(1, int(im.height * k))
        im2 = im.resize((nw, nh), Image.LANCZOS)
        if alpha < 1.0:
            a = im2.split()[3].point(lambda v: int(v * alpha))
            im2.putalpha(a)
        cv.alpha_composite(im2, (int(round(x + (w - nw) / 2)), int(round(y + (h - nh) / 2))))
    else:
        im2 = im.resize((w, h), Image.LANCZOS)
        if alpha < 1.0:
            a = im2.split()[3].point(lambda v: int(v * alpha))
            im2.putalpha(a)
        cv.alpha_composite(im2, (int(round(x)), int(round(y))))


def aspect_h(rel, w):
    im = tex(rel)
    if im is None:
        return w
    return w * im.height / im.width


def text(cv, s, x, y, w, h, size, color=CREAM, fnt=F_KR, align="c", outline=0, ocol=OUTLINE):
    d = ImageDraw.Draw(cv)
    f = font(fnt, size)
    bb = d.textbbox((0, 0), s, font=f, stroke_width=outline)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    if align == "c":
        tx = x + (w - tw) / 2 - bb[0]
    elif align == "l":
        tx = x - bb[0]
    else:
        tx = x + w - tw - bb[0]
    ty = y + (h - th) / 2 - bb[1]
    if outline > 0:
        d.text((tx, ty), s, font=f, fill=color, stroke_width=outline, stroke_fill=ocol)
    else:
        d.text((tx, ty), s, font=f, fill=color)


def pill(cv, tex_path, x, y, w, h, label="", fsize=28, color=CREAM, alpha=1.0):
    put(cv, tex_path, x, y, w, h, alpha=alpha)
    if label:
        text(cv, label, x, y, w, h, fsize, color, F_KR, "c", 4)


def bar(cv, y):
    put(cv, "assets/ui/bar_currency_hud.png", 14, y, 692, 102)
    vals = [("coin_brass.png", "200"), ("token_star.png", "50"), ("thread_gold.png", "15"), ("ticket_gacha.png", "2")]
    for i, (ic, v) in enumerate(vals):
        cx = 78 + i * 152
        put(cv, "assets/ui/" + ic, cx, y + 36, 46, 46, keep=True)
        text(cv, v, cx + 54, y + 34, 88, 50, 25, CREAM_BRIGHT, F_KR, "l", 4)


def bg_grad(cv, y0, alpha_top=0.0, alpha_bot=0.9):
    g = Image.new("RGBA", (W, H - y0), (0, 0, 0, 0))
    d = ImageDraw.Draw(g)
    for yy in range(H - y0):
        t = yy / max(1, H - y0 - 1)
        a = int(255 * (alpha_top + (alpha_bot - alpha_top) * t))
        d.line((0, yy, W, yy), fill=(13, 5, 4, a))
    cv.alpha_composite(g, (0, y0))


# ───────────────────────── 화면들 ─────────────────────────
def screen_title():
    cv = canvas()
    put(cv, "assets/title/frames/f_001.jpg", 0, 0, 720, 1280)
    # 글로우
    gl = tex("assets/fx/glow.png")
    if gl:
        a = gl.copy()
        arr = np.asarray(a).astype(np.float32)
        arr[..., 3] *= 0.18
        a = Image.fromarray(arr.astype(np.uint8))
        a = a.resize((600, 420), Image.LANCZOS)
        cv.alpha_composite(a, (60, 40))
    bg_grad(cv, 880, 0.0, 0.86)
    bw = 560.0
    bh = aspect_h("assets/ui/btn_start_wide.png", bw)
    pill(cv, "assets/ui/btn_start_wide.png", 360 - bw / 2, 985, bw, bh, "시작하기", 46, CREAM)
    text(cv, "STITCHED NO.0", 160, 985 + bh + 2, 400, 28, 18, (240, 204, 143, 230), F_SERIF, "c", 3)
    lw = 176.0
    lh = lw * 198 / 488
    pill(cv, "assets/ui/btn_wait_leather.png", 360 - lw / 2, 1192, lw, lh, "KO / EN", 20, CREAM)
    return cv


def screen_lobby():
    cv = canvas()
    put(cv, "assets/lobby/frames/f_001.jpg", 0, 0, 720, 1280)
    bg_grad(cv, 880, 0.0, 0.92)
    bar(cv, 20)
    pill(cv, "assets/ui/btn_wait_leather.png", 566, 132, 140, 57, "소리 ON", 19)
    # 아이콘 뒤 부드러운 어두운 원형 그림자
    for gx in (480, 396):
        g = tex("assets/fx/glow.png")
        if g:
            arr = np.asarray(g).astype(np.float32).copy()
            arr[..., :3] = [13, 6, 4]
            arr[..., 3] *= 0.68
            g2 = Image.fromarray(arr.astype(np.uint8)).resize((118, 118), Image.LANCZOS)
            cv.alpha_composite(g2, (gx + 39 - 59, 124 + 39 - 59))
    put(cv, "assets/ui/btn_extra_mail.png", 480, 124, 78, 78, keep=True)
    put(cv, "assets/ui/btn_settings_gear.png", 396, 124, 78, 78, keep=True)
    put(cv, "assets/ui/heart_full.png", 480 + 52, 124 - 6, 32, 32, keep=True)
    px, py, pw = 18.0, 142.0, 312.0
    ph = pw * 551 / 1077
    put(cv, "assets/ui/profile_card_frame.png", px, py, pw, ph, keep=True)
    put(cv, "assets/chars/odd.png", px + 22, py + 18, ph * 0.62, ph * 0.62, keep=True)
    text(cv, "Lv.1 슬기", px + 160, py + 28, pw - 172, 34, 21, CREAM_BRIGHT, F_KR, "l", 3)
    text(cv, "호감 ♥ 3", px + 160, py + 62, pw - 172, 26, 15, GOLD, F_KR, "l", 2)
    text(cv, "오늘 돌보기 5/5", px + 160, py + 88, pw - 172, 26, 15, CREAM_DIM, F_KR, "l", 2)
    pill(cv, "assets/ui/btn_wait_leather.png", px, py + ph + 12, 176, 71.5, "출석·미션", 21)
    put(cv, "assets/ui/toggle_on.png", px + 176 - 8, py + ph + 4, 26, 26, keep=True)
    # 스테이지
    bw = 448.0
    bh = aspect_h("assets/ui/btn_start_wide.png", bw)
    bx, by = 360 - bw / 2, 922
    pill(cv, "assets/ui/btn_start_wide.png", bx, by, bw, bh, "스테이지", 42)
    # 독
    dock = [("btn_lobby_care.png", "돌보기"), ("btn_extra_gacha.png", "뽑기칸"), ("btn_extra_shop.png", "상점"),
            ("btn_codex_book.png", "진열장·도감"), ("btn_lobby_rank.png", "순위표"), ("btn_lobby_renovation.png", "공방 꾸미기")]
    for i, (ic, lab) in enumerate(dock):
        cx = i * 120 + 60
        put(cv, "assets/ui/" + ic, cx - 47, 1100, 94, 94, keep=True)
        text(cv, lab, cx - 64, 1195, 128, 34, 20, CREAM_BRIGHT, F_KR, "c", 4)
    text(cv, "오늘도 아틀리에에 불이 켜졌어요", 60, 1250, 600, 24, 16, (220, 184, 128, 205), F_KR, "c", 2)
    return cv


def round_panel_box(cv, i, col, filled=0):
    """PuzzleHud._draw_box 와 같은 좌표."""
    m, gap = 12.0, 10.0
    bw = (W - m * 2 - gap * 2) / 3
    rx, ry = m + i * (bw + gap), 146
    dw = bw + 12
    dh = dw / 1.596
    put(cv, "assets/ui/box_%s.png" % col, rx - 6, ry - 6, dw, dh)
    cname = {"red": "더스티 로즈", "blue": "슬레이트 블루", "green": "세이지 제이드", "amber": "샴페인 앰버", "purple": "뮤트 라벤더", "pink": "크림 펄"}.get(col, col)
    text(cv, cname, rx, ry + 2, bw, 30, 19, CREAM_BRIGHT, F_KR, "c", 4, (31, 18, 12, 235))
    # 슬롯 3칸
    for k in range(3):
        cx = rx + bw / 2 + (k - 1) * (52 + 12)
        cy = ry + 72
        on = k < filled
        put(cv, "assets/ui/slot_on.png" if on else "assets/ui/slot.png", cx - 26, cy - 26, 52, 52)
        if on:
            put(cv, "assets/puzzle/buttons/btn_%s.png" % col, cx - 24, cy - 24, 48, 48, keep=True)


def screen_puzzle():
    cv = canvas()
    put(cv, "assets/bg/puzzle_bg.jpg", 0, 0, 720, 1280)
    dimc = Image.new("RGBA", (W, H), (41, 23, 13, 31))
    cv.alpha_composite(dimc)
    put(cv, "assets/ui/bar_toast_ribbon.png", -10, 4, 740, 132, alpha=0.92)
    put(cv, "assets/ui/dock_walnut.png", -4, 1122, 728, 168)
    # 상단 바
    put(cv, "assets/ui/btn_extra_back.png", 10, 18, 70, 70, keep=True)
    text(cv, "로비로", 2, 88, 86, 26, 15, CREAM, F_KR, "c", 3)
    tw = 400.0
    th = tw * 185 / 568
    put(cv, "assets/ui/plate_nameplate.png", 360 - tw / 2, 2, tw, th, keep=True)
    text(cv, "STAGE 1 · 첫 바느질", 360 - tw / 2, 2, tw, th, 23, CREAM, F_KR, "c", 4)
    put(cv, "assets/ui/btn_settings_gear.png", 638, 18, 70, 70, keep=True)

    # 무대: 스테이지 1 판·단추 (실제 좌표: s = min(720/360, 782/480)=1.608, origin=(70.5, 348))
    s = min(720 / 360.0, (1130 - 348) / 480.0)
    ox, oy = (720 - 360 * s) / 2, 348 + ((1130 - 348) - 480 * s) / 2
    stage = json.load(open(os.path.join(ROOT, "data/stages.json")))[0]
    for b in stage["boards"]:
        t = tex("assets/puzzle/boards/s1_%s.png" % b["id"])
        pad = 38
        bx = ox + b["x"] * s
        by = oy + b["y"] * s
        w = (b["w"] + pad * 2) * s
        h = (b["h"] + pad * 2) * s
        put(cv, t, bx - w / 2, by - h / 2, w, h)
    for bt in stage["buttons"]:
        cxp = ox + bt["x"] * s
        cyp = oy + bt["y"] * s
        r = 24 * s
        put(cv, "assets/puzzle/buttons/btn_%s.png" % bt["c"], cxp - r, cyp - r, r * 2, r * 2)
    # 실 (금실)
    for th_ in stage["threads"]:
        a = next(x for x in stage["buttons"] if x["id"] == th_[0])
        b = next(x for x in stage["buttons"] if x["id"] == th_[1])
        d = ImageDraw.Draw(cv)
        d.line((ox + a["x"] * s, oy + a["y"] * s, ox + b["x"] * s, oy + b["y"] * s), fill=(60, 36, 16, 230), width=int(5.5 * s))
        d.line((ox + a["x"] * s, oy + a["y"] * s, ox + b["x"] * s, oy + b["y"] * s), fill=(226, 183, 104, 255), width=int(3.4 * s))
    # 트레이
    round_panel_box(cv, 0, "red", 2)
    round_panel_box(cv, 1, "blue", 1)
    round_panel_box(cv, 2, "green", 0)
    # 임시 구멍 5칸
    cap, hs, hg = 5, 46, 8
    total = cap * hs + (cap - 1) * hg
    gx = 360 - total / 2
    cy = 140 + 176
    text(cv, "임시 구멍", gx - 10 - 128, cy, 128, 30, 19, (216, 195, 157, 255), F_KR, "r", 2)
    text(cv, "1/5", gx + total + 14, cy, 70, 30, 22, (230, 207, 159, 255), F_SERIF, "l", 2)
    for k in range(cap):
        hx = gx + k * (hs + hg)
        put(cv, "assets/ui/hole.png", hx, cy - 23, 46, 46)
        if k == 0:
            put(cv, "assets/ui/hole_on.png", hx - 3, cy - 26, 52, 52)
            put(cv, "assets/puzzle/buttons/btn_amber.png", hx + 2, cy - 21, 42, 42, keep=True)
    # 도크 4종
    dock = [("icon_scissors.png", "황금 가위 · 2", False), ("hole_on.png", "구멍 +1 · 1", False), ("icon_undo.png", "되돌리기 · 2", False), ("btn_extra_back.png", "로비로", False)]
    for i, (ic, lab, active) in enumerate(dock):
        cx = i * 180 + 90
        w = 164.0
        h = w * 198 / 488
        pill(cv, "assets/ui/btn_wait_leather.png", cx - w / 2, 1160 - h / 2, w, h, "")
        if i == 0:
            put(cv, "assets/ui/icon_scissors.png", cx - 23, 1160 - 24, 46, 48, keep=True)
        elif i == 1:
            put(cv, "assets/ui/hole_on.png", cx - 24, 1160 - 24, 48, 48, keep=True)
        elif i == 2:
            put(cv, "assets/ui/icon_undo_ornate.png", cx - 25, 1160 - 26, 50, 52, keep=True)
        else:
            put(cv, "assets/ui/btn_extra_back.png", cx - 25, 1160 - 25, 50, 50, keep=True)
        text(cv, lab, cx - 88, 1188, 176, 30, 19, CREAM, F_KR, "c", 3)
    return cv


def screen_select_modal():
    cv = screen_puzzle()
    sm = Image.new("RGBA", (W, H), (10, 5, 4, 0))
    ImageDraw.Draw(sm).rectangle((0, 0, W, H), fill=(10, 5, 4, 158))
    cv.alpha_composite(sm)
    px, py, pw, ph = 60, 232, 600, 800
    put(cv, "assets/ui/popup_parchment.png", px, py, pw, ph, keep=True)
    # 제목: 금빛 배너 명판 정중앙 — 짙은 에스프레소 + 크림 하이라이트
    text(cv, "스테이지 선택", px + 130, py + 141 - 26, pw - 260, 52, 26, ESPRESSO, F_KR, "c", 2, (255, 237, 199, 140))
    stages = json.load(open(os.path.join(ROOT, "data/stages.json")))
    rw = 372.0
    rx = 360 - rw / 2
    for i, st in enumerate(stages):
        ry = py + 206 + i * 78
        unlocked = (i == 0)
        put(cv, "assets/ui/panel_card_wide.png", rx, ry, rw, 72, alpha=0.98 if unlocked else 0.50)
        if unlocked:
            text(cv, "STAGE %d · %s" % (st["id"], st["ko"]), rx + 26, ry + 5, rw - 148, 34, 19, CREAM_BRIGHT, F_KR, "l", 3)
            text(cv, "최고 기록 0", rx + 26, ry + 37, rw - 148, 28, 14, CREAM_DIM, F_KR, "l", 2)
        else:
            text(cv, "STAGE %d · %s" % (st["id"], st["ko"]), rx + 26, ry + 5, rw - 148, 34, 19, ESPRESSO_SOFT, F_KR, "l", 0)
            text(cv, "아직 잠긴 스테이지예요", rx + 26, ry + 37, rw - 148, 28, 14, SEPIA, F_KR, "l", 0)
        for k in range(3):
            put(cv, "assets/ui/star_empty.png", rx + rw - 114 + k * 36, ry + 18, 34, 34, keep=True)
    put(cv, "assets/ui/bar_toast_ribbon.png", 40, 1044, 640, 92)
    text(cv, "단추를 탭해 뽑아요 — 같은 색 3칸을 채우면 탁! 새 상자 등장", 104, 1051, 512, 36, 15, CREAM_BRIGHT, F_KR, "c", 3)
    text(cv, "황금 가위로 실을 싹둑! — 양끝 단추가 함께 뽑혀요", 104, 1089, 512, 36, 15, CREAM_BRIGHT, F_KR, "c", 3)
    return cv


def screen_shop():
    cv = canvas()
    put(cv, "assets/bg/shop_bg.jpg", 0, 0, 720, 1280)
    cv.alpha_composite(Image.new("RGBA", (W, H), (10, 5, 4, 77)))
    bar(cv, 16)
    put(cv, "assets/ui/btn_extra_back.png", 16, 128, 72, 72, keep=True)
    text(cv, "로비로", 10, 200, 84, 28, 16, CREAM, F_KR, "c", 3)
    tw = 400.0
    th = tw * 185 / 568
    put(cv, "assets/ui/plate_nameplate.png", 360 - tw / 2, 122, tw, th, keep=True)
    text(cv, "앤틱 상점", 360 - tw / 2, 130, tw, th - 16, 32, CREAM, F_KR, "c", 4)
    text(cv, "ANTIQUE SHOP · 게임 재화 전용", 110, 252, 500, 30, 16, CREAM_DIM, F_KR, "c", 2)
    items = [("shop_pouch.png", "활동 단추 50개", "공방·상점 재화", "활동 단추 +50", "별 토큰 1"),
             ("shop_ticket.png", "가챠 티켓 1장", "인형 상자 1회 열기", "티켓 +1", "단추 120"),
             ("shop_potion.png", "금실 10개", "돌보기·꾸미기 재료", "금실 +10", "단추 80"),
             ("shop_chest.png", "앤틱 보물 상자", "매일 1회 무료!", "금실 +5 · 티켓 +1", "무료 열기")]
    for i, (ic, title, desc, rw, cost) in enumerate(items):
        y = 296 + i * 164
        x, w, h = 16, 688, 150
        put(cv, "assets/ui/panel_card_wide.png", x, y, w, h)
        put(cv, "assets/shop/" + ic, x + 20, y + 16, 118, 118, keep=True)
        text(cv, title, x + 148, y + 16, 340, 42, 26, CREAM, F_KR, "l", 3)
        text(cv, desc, x + 148, y + 58, 350, 36, 16, CREAM_DIM, F_KR, "l", 2)
        text(cv, rw, x + 148, y + 96, 350, 36, 18, GOLD, F_KR, "l", 2)
        bw = 178.0
        bh = bw * 229 / 503
        pill(cv, "assets/ui/btn_burgundy_velvet.png", x + w - bw - 14, y + (h - bh) / 2, bw, bh, cost, 22)
    text(cv, "현금 결제·광고 없는 게임 재화 전용 상점", 40, 990, 640, 30, 16, CREAM_BRIGHT, F_KR, "c", 3)
    put(cv, "assets/ui/panel_dark.png", 60, 1042, 600, 116)
    text(cv, "무료 보물 상자는 매일 자정에 새로고침돼요", 104, 1042, 512, 116, 20, ESPRESSO, F_KR, "c", 0)
    return cv


def screen_care():
    cv = canvas()
    put(cv, "assets/bg/care_bg.jpg", 0, 0, 720, 1280)
    cv.alpha_composite(Image.new("RGBA", (W, H), (10, 5, 4, 64)))
    bg_grad(cv, 760, 0.0, 0.86)
    bar(cv, 14)
    put(cv, "assets/ui/btn_extra_back.png", 14, 124, 72, 72, keep=True)
    text(cv, "로비로", 8, 196, 84, 28, 16, CREAM, F_KR, "c", 3)
    text(cv, "오드 돌보기", 96, 126, 440, 46, 30, CREAM, F_KR, "l", 4)
    text(cv, "1 / 1 · STITCHED NO.0", 96, 172, 560, 28, 16, CREAM_DIM, F_KR, "l", 2)
    hs, gap = 46.0, 8.0
    hx0 = 360 - (5 * hs + 4 * gap) / 2
    for i in range(5):
        put(cv, "assets/ui/heart_full.png" if i < 2 else "assets/ui/heart_empty.png", hx0 + i * (hs + gap), 216, hs, hs, keep=True)
    gw = 600.0
    gh = gw * 187 / 998
    gx, gy = 360 - gw / 2, 276
    put(cv, "assets/ui/gauge_track.png", gx, gy, gw, gh, keep=True)
    # fill 33%
    fill = tex("assets/ui/gauge_fill.png").resize((int(gw - 28), int(gh - 16)), Image.LANCZOS)
    clipw = int((gw - 28) * 0.33)
    cv.alpha_composite(fill.crop((0, 0, clipw, fill.height)), (int(gx + 14), int(gy + 8)))
    text(cv, "호감도 Lv.1 · 20/60 XP", gx, gy, gw, gh, 22, CREAM, F_KR, "c", 4)
    # 캐릭터 (96px 크기 러너와 같은 자리 — CareView._char_node y344 + ct(130,12))
    g = tex("assets/fx/glow.png")
    if g:
        arr = np.asarray(g).astype(np.float32).copy()
        arr[..., :3] = [255, 189, 107]
        arr[..., 3] *= 0.22
        cv.alpha_composite(Image.fromarray(arr.astype(np.uint8)).resize((500, 500), Image.LANCZOS), (110, 344 + 44))
    put(cv, "assets/chars/odd.png", 130, 344 + 12, 460, 460, keep=True)
    text(cv, "오늘 빗질 3/3 · 오늘 간식 2/2", 60, 832, 600, 30, 17, CREAM_DIM, F_KR, "c", 2)
    acts = [("btn_care_pet.png", "빗질 +10 (3)"), ("btn_care_snack.png", "간식 +25 (2)"), ("btn_care_outfit.png", "진화실")]
    for i, (ic, lab) in enumerate(acts):
        cx = 126 + i * 234
        put(cv, "assets/ui/" + ic, cx - 76, 876, 152, 152, keep=True)
        text(cv, lab, cx - 115, 1028, 230, 34, 21, CREAM, F_KR, "c", 3)
    put(cv, "assets/ui/btn_extra_back.png", 92, 1086, 92, 92, keep=True)
    b = tex("assets/ui/btn_extra_back.png").transpose(Image.FLIP_LEFT_RIGHT)
    put(cv, b, 720 - 92 - 92, 1086, 92, 92, keep=True)
    text(cv, "오드 · 1 / 1", 190, 1094, 340, 76, 30, CREAM, F_KR, "c", 4)
    text(cv, "STITCHED NO.0 · 1 / 11 수집", 160, 1172, 400, 30, 16, CREAM_DIM, F_KR, "c", 2)
    return cv


def screen_home():
    cv = canvas()
    put(cv, "assets/bg/myhome_bg.jpg", 0, 0, 720, 1280)
    cv.alpha_composite(Image.new("RGBA", (W, H), (10, 5, 4, 41)))
    bg_grad(cv, 860, 0.0, 0.9)
    # 켜진 소품 (lights, clock, tea) — MyHomeView.PROP_POS 와 동일 좌표 + 접지 그림자
    def prop(rel, x, y, w, sh=None):
        im = tex(rel)
        h = w * im.height / im.width
        if sh:
            sw_, shh, al_, dy_ = sh
            s_im = tex("assets/fx/soft_shadow.png")
            s2 = s_im.resize((int(w * sw_), int(shh)), Image.LANCZOS)
            a2 = s2.split()[3].point(lambda v: int(v * al_))
            s2.putalpha(a2)
            cv.alpha_composite(s2, (int(x + w * 0.5 - w * sw_ * 0.5), int(y + h - shh * 0.55 + dy_)))
        put(cv, rel, x, y, w, None)
    prop("assets/home/reno_lights.png", 30, 286, 660)
    prop("assets/home/reno_clock.png", 478, 492, 78, (1.5, 26.0, 0.62, -8.0))
    prop("assets/home/reno_cushion_tea.png", 250, 826, 222, (1.08, 34.0, 0.58, -6.0))
    bar(cv, 14)
    put(cv, "assets/ui/btn_extra_back.png", 14, 124, 72, 72, keep=True)
    text(cv, "로비로", 8, 196, 84, 28, 16, CREAM, F_KR, "c", 3)
    text(cv, "나만의 홈", 96, 124, 400, 46, 30, CREAM, F_KR, "l", 4)
    text(cv, "공방을 꾸미면 아늑함이 올라가요", 96, 172, 560, 28, 16, CREAM_DIM, F_KR, "l", 2)
    put(cv, "assets/ui/panel_card_wide.png", 60, 212, 600, 84)
    text(cv, "아늑함 24% · 퍼즐 점수 +24%", 80, 212, 560, 84, 24, GOLD, F_KR, "c", 4)
    props = [("reno_clock.png", "태엽 괘종시계", True), ("reno_lights.png", "요정 전구", True), ("reno_fireplace.png", "앤틱 미니 벽난로", False),
             ("reno_gramophone.png", "화롯불 축음기", False), ("reno_cushion_tea.png", "오드 방석 & 찻상", True)]
    col_w = 720 / 5
    for i, (ic, nm, on) in enumerate(props):
        cx = col_w * (i + 0.5)
        put(cv, "assets/ui/chip_round.png", cx - 44, 1022, 88, 88, alpha=1.0 if on else 0.45)
        put(cv, "assets/home/" + ic, cx - 34, 1032, 68, 68, keep=True, alpha=1.0 if on else 0.55)
        text(cv, nm, cx - 70, 1116, 140, 28, 15, CREAM if on else CREAM_DIM, F_KR, "c", 2)
        tw2 = 64.0
        th2 = tw2 * 277 / 481
        put(cv, "assets/ui/toggle_on.png" if on else "assets/ui/toggle_off.png", cx - tw2 / 2, 1150, tw2, th2, keep=True)
        text(cv, "켜짐" if on else "꺼짐", cx - 46, 1208, 92, 26, 15, GOLD if on else CREAM_DIM, F_KR, "c", 2)
    return cv


def screen_codex():
    cv = canvas()
    put(cv, "assets/bg/codex_bg.jpg", 0, 0, 720, 1280)
    cv.alpha_composite(Image.new("RGBA", (W, H), (10, 5, 4, 122)))
    bar(cv, 14)
    put(cv, "assets/ui/btn_extra_back.png", 14, 124, 72, 72, keep=True)
    text(cv, "로비로", 8, 196, 84, 28, 16, CREAM, F_KR, "c", 3)
    text(cv, "진열장 · 도감", 96, 120, 360, 46, 30, CREAM, F_KR, "l", 4)
    text(cv, "STITCHED NO.0 — 3/11 수집", 96, 166, 360, 28, 16, CREAM_DIM, F_KR, "l", 2)
    put(cv, "assets/ui/plate_nameplate.png", 508, 124, 196, 64, keep=True)
    text(cv, "봉인 열쇠 1/3", 508, 124, 196, 64, 19, GOLD, F_KR, "c", 3)
    chars = json.load(open(os.path.join(ROOT, "data/chars_meta.json")))
    owned = {"odd", "mist", "moss"}
    cw, ch, gx, gy, gapx, gapy = 216.0, 236.0, 14.0, 246.0, 14.0, 14.0
    for i, c in enumerate(chars):
        x = gx + (i % 3) * (cw + gapx)
        y = gy + (i // 3) * (ch + gapy)
        put(cv, "assets/ui/card_velvet.png", x, y, cw, ch)
        if c["id"] in owned:
            put(cv, "assets/chars/%s.png" % c["id"], x + 28, y + 14, 160, 160, keep=True)
            text(cv, c["ko"], x + 10, y + 170, cw - 20, 34, 21, CREAM, F_KR, "c", 3)
            text(cv, "Lv.1", x + 10, y + 200, cw - 20, 26, 15, GOLD, F_SERIF, "c", 2)
        else:
            sil = tex("assets/chars/%s.png" % c["id"]).copy()
            arr = np.asarray(sil).astype(np.float32)
            arr[..., :3] = [13, 8, 6]
            arr[..., 3] *= 0.86
            put(cv, Image.fromarray(arr.astype(np.uint8)), x + 28, y + 14, 160, 160, keep=True)
            text(cv, "???", x + 10, y + 170, cw - 20, 34, 22, CREAM_DIM, F_SERIF, "c", 2)
            text(cv, "SEALED", x + 10, y + 200, cw - 20, 26, 14, (209, 168, 112, 180), F_SERIF, "c", 2)
    return cv


def screen_gacha():
    cv = canvas()
    put(cv, "assets/bg/gacha_bg.jpg", 0, 0, 720, 1280)
    cv.alpha_composite(Image.new("RGBA", (W, H), (36, 20, 13, 61)))
    bar(cv, 14)
    put(cv, "assets/ui/btn_extra_back.png", 14, 124, 72, 72, keep=True)
    text(cv, "로비로", 8, 196, 84, 28, 16, CREAM_BRIGHT, F_KR, "c", 3)
    text(cv, "인형 상자", 96, 120, 360, 46, 30, CREAM_BRIGHT, F_KR, "l", 4)
    text(cv, "봉인 열쇠 3개 또는 가챠 티켓으로 열기", 96, 166, 560, 28, 16, CREAM_DIM, F_KR, "l", 2)
    put(cv, "assets/ui/plate_nameplate.png", 60, 204, 600, 78, keep=True)
    text(cv, "봉인 열쇠 1/3  ·  티켓 2", 60, 204, 600, 78, 22, CREAM_BRIGHT, F_KR, "c", 4)
    # 상자 무대 (BOX_X 145, BOX_Y 246, 430x410)
    g = tex("assets/fx/glow.png")
    if g:
        arr = np.asarray(g).astype(np.float32).copy()
        arr[..., :3] = [255, 199, 117]
        arr[..., 3] *= 0.24
        cv.alpha_composite(Image.fromarray(arr.astype(np.uint8)).resize((570, 500), Image.LANCZOS), (75, 226))
    put(cv, "assets/ui/box_master_closed.png", 145, 246 + 14, 430, 410 - 28, keep=True)
    text(cv, "봉인 열쇠 3개 또는 가챠 티켓으로 열기", 60, 670, 600, 34, 20, CREAM_DIM, F_KR, "c", 3)
    chars = json.load(open(os.path.join(ROOT, "data/chars_meta.json")))
    owned = {"odd"}
    dot, gap = 36.0, 8.0
    x0 = 360 - (len(chars) * dot + (len(chars) - 1) * gap) / 2
    for i, c in enumerate(chars):
        put(cv, "assets/ui/chip_round.png", x0 + i * (dot + gap), 730, dot, dot, alpha=1.0 if c["id"] in owned else 0.35)
        if c["id"] in owned:
            put(cv, "assets/chars/%s.png" % c["id"], x0 + i * (dot + gap) - 2, 728, dot + 4, dot + 4, keep=True)
    mw = 336.0
    mh = mw * 229 / 503
    pill(cv, "assets/ui/btn_burgundy_velvet.png", 360 - mw / 2, 930, mw, mh, "가챠 티켓으로 열기 · 2장", 25)
    sw = 168.0
    sh = sw * 198 / 488
    pill(cv, "assets/ui/btn_wait_leather.png", 360 - sw - 8, 1096, sw, sh, "상점", 20)
    pill(cv, "assets/ui/btn_wait_leather.png", 360 + 8, 1096, sw, sh, "진열장·도감", 20)
    text(cv, "봉인 열쇠는 스테이지 클리어마다 1개! 열쇠 3개 = 봉인 상자 1회", 40, 1188, 640, 28, 15, CREAM_DIM, F_KR, "c", 2)
    text(cv, "STITCHED NO.0 · Blind Box & Diorama", 40, 1226, 640, 28, 17, (235, 199, 133, 220), F_SERIF, "c", 3)
    return cv


def screen_gacha_reveal():
    """RARE 등급 결과 공개 화면 — 빈 오픈 상자 + 뽑힌 인형 + 등급 배지."""
    cv = screen_gacha()
    # 텍스트/버튼 영역을 지우기 위해 배경·상단만 다시 그린 상태로 재구성
    cv = canvas()
    put(cv, "assets/bg/gacha_bg.jpg", 0, 0, 720, 1280)
    cv.alpha_composite(Image.new("RGBA", (W, H), (36, 20, 13, 61)))
    bar(cv, 14)
    put(cv, "assets/ui/btn_extra_back.png", 14, 124, 72, 72, keep=True)
    text(cv, "로비로", 8, 196, 84, 28, 16, CREAM_BRIGHT, F_KR, "c", 3)
    text(cv, "인형 상자", 96, 120, 360, 46, 30, CREAM_BRIGHT, F_KR, "l", 4)
    text(cv, "봉인 열쇠 3개 또는 가챠 티켓으로 열기", 96, 166, 560, 28, 16, CREAM_DIM, F_KR, "l", 2)
    put(cv, "assets/ui/plate_nameplate.png", 60, 204, 600, 78, keep=True)
    text(cv, "봉인 열쇠 1/3  ·  티켓 2", 60, 204, 600, 78, 22, CREAM_BRIGHT, F_KR, "c", 4)
    g = tex("assets/fx/glow.png")
    if g:
        arr = np.asarray(g).astype(np.float32).copy()
        arr[..., :3] = [156, 203, 245]
        arr[..., 3] *= 0.50
        cv.alpha_composite(Image.fromarray(arr.astype(np.uint8)).resize((570, 500), Image.LANCZOS), (75, 226))
    put(cv, "assets/ui/box_empty_open.png", 145 + 35, 246, 360, 410, keep=True)
    put(cv, "assets/chars/mist.png", 360 - 116, 246 + 84, 232, 232, keep=True)
    # 등급 배지 (RARE 슬레이트 블루 계열)
    bw0 = 256.0
    put(cv, "assets/ui/panel_card_wide.png", 360 - bw0 / 2, 690, bw0, 40)
    bcol = Image.new("RGBA", (int(bw0), 40), (198 * 1.25, 223 * 1.25, 248 * 1.25, 255)) if False else None
    text(cv, "RARE · 레어 30%", 360 - bw0 / 2, 690, bw0, 40, 17, (18, 42, 68, 255), F_KR, "c", 3, (255, 255, 255, 90))
    text(cv, "미스트", 60, 738, 600, 54, 40, CREAM_BRIGHT, F_KR, "c", 5)
    text(cv, "아이스블루 젤리 헤어와 얼음 수정 외뿔", 70, 796, 580, 44, 16, CREAM, F_KR, "c", 2)
    text(cv, "새 인형! · STITCHED NO.0 — 도감 등록!", 60, 844, 600, 30, 17, GOLD, F_KR, "c", 3)
    mw = 336.0
    mh = mw * 229 / 503
    pill(cv, "assets/ui/btn_burgundy_velvet.png", 360 - mw / 2, 930, mw, mh, "가챠 티켓으로 열기 · 1장", 25)
    sw = 168.0
    sh = sw * 198 / 488
    pill(cv, "assets/ui/btn_wait_leather.png", 360 - sw - 8, 1096, sw, sh, "상점", 20)
    pill(cv, "assets/ui/btn_wait_leather.png", 360 + 8, 1096, sw, sh, "진열장·도감", 20)
    return cv


def screen_clear_modal():
    cv = screen_puzzle()
    cv.alpha_composite(Image.new("RGBA", (W, H), (10, 5, 4, 158)))
    pw = 520.0
    ph = pw * 1536 / 1102
    px, py = 360 - pw / 2, 186
    put(cv, "assets/ui/popup_success.png", px, py, pw, ph, keep=True)
    # 금빛 명판 안에 짙은 에스프레소 제목 + 오른쪽 위 닫기
    text(cv, "STAGE CLEAR", px + 130, py + 174 - 22, pw - 260, 44, 22, ESPRESSO, F_TITLE, "c", 2, (255, 237, 199, 140))
    put(cv, "assets/ui/btn_close_button.png", px + 500 * pw / 545 - 42, py + 122 * ph / 760 - 42, 84, 84, keep=True)
    ss, gap = 92.0, 10.0
    sx0 = 360 - (3 * ss + 2 * gap) / 2
    for i in range(3):
        put(cv, "assets/ui/star_gold.png" if i < 3 else "assets/ui/star_empty.png", sx0 + i * (ss + gap), py + 194 + (0 if i == 1 else 8), ss, ss, keep=True)
    text(cv, "완벽한 바느질!", px + 60, py + 288, pw - 120, 38, 26, CREAM_BRIGHT, F_KR, "c", 4)
    text(cv, "점수 1,240", px + 60, py + 326, pw - 120, 34, 23, CREAM_BRIGHT, F_KR, "c", 3)
    text(cv, "홈 보너스 +24% · +297", px + 60, py + 358, pw - 120, 26, 16, GOLD, F_KR, "c", 2)
    text(cv, "봉인 열쇠 2/3", px + 60, py + 384, pw - 120, 30, 20, GOLD, F_KR, "c", 3)
    text(cv, "★★★ = 되돌리기 0번 + 임시 구멍 여유", px + 50, py + 414, pw - 100, 24, 14, CREAM_DIM, F_KR, "c", 2)
    bw = 252.0
    bh = bw * 229 / 503
    pill(cv, "assets/ui/btn_burgundy_velvet.png", 360 - bw / 2, py + 442, bw, bh, "다음 스테이지", 23)
    sw = 172.0
    sh = sw * 198 / 488
    pill(cv, "assets/ui/btn_wait_leather.png", 360 - sw - 7, py + 566, sw, sh, "스테이지 선택", 19)
    pill(cv, "assets/ui/btn_wait_leather.png", 360 + 7, py + 566, sw, sh, "봉인 상자 열기", 19)
    return cv


def preview_buttons():
    """preview_buttons_cutout.png — 뮤트 단추 6종 컷아웃 + 구멍 뚫림 확인 + v13 로비 비교."""
    cols, rows = 6, 1
    cell = 230
    W2, H2 = cols * cell, cell + 300 + 60
    out = Image.new("RGBA", (W2, H2), (24, 12, 8, 255))
    # 체크무늬 배경 위에 올려 구멍이 뚫렸는지 확인
    d = ImageDraw.Draw(out)
    for yy in range(0, cell, 23):
        for xx in range(0, W2, 23):
            if (xx // 23 + yy // 23) % 2 == 0:
                d.rectangle((xx, yy, xx + 22, yy + 22), fill=(60, 38, 26, 255))
    names = ["red", "blue", "green", "amber", "purple", "pink"]
    for i, n in enumerate(names):
        im = tex("assets/puzzle/buttons/btn_%s.png" % n).resize((210, 210), Image.LANCZOS)
        out.alpha_composite(im, (i * cell + 10, 10))
        text(out, n, i * cell + 10, 214, 210, 16, 15, (240, 210, 150, 255), F_SERIF, "c")
    # 아래: v13-lobby 와 현재 에셋 팔레트 비교
    ref = os.path.join("/workspace/products/plushie-atelier/shots", "v13-lobby.png")
    if os.path.exists(ref):
        r = Image.open(ref).convert("RGBA")
        r.thumbnail((360, 640))
        out.alpha_composite(r, (10, 240))
    lob = screen_lobby()
    lob.thumbnail((360, 640))
    out.alpha_composite(lob, (380, 240))
    ttl = screen_title()
    ttl.thumbnail((360, 640))
    out.alpha_composite(ttl, (750, 240))
    pz = screen_puzzle()
    pz.thumbnail((360, 640))
    out.alpha_composite(pz, (1120, 240))
    text(out, "v13-lobby (레퍼런스)", 10, H2 - 18, 360, 18, 14, (240, 210, 150, 255), F_KR, "l")
    text(out, "새 Godot 로비", 380, H2 - 18, 360, 18, 14, (240, 210, 150, 255), F_KR, "l")
    text(out, "새 Godot 타이틀", 750, H2 - 18, 360, 18, 14, (240, 210, 150, 255), F_KR, "l")
    text(out, "새 Godot 스테이지(퍼즐)", 1120, H2 - 18, 360, 18, 14, (240, 210, 150, 255), F_KR, "l")
    return out


def main():
    screens = {
        "preview_title_check.png": screen_title(),
        "preview_lobby_check.png": screen_lobby(),
        "preview_puzzle_check.png": screen_puzzle(),
        "preview_stage_select.png": screen_select_modal(),
        "preview_clear_modal.png": screen_clear_modal(),
        "preview_shop_check.png": screen_shop(),
        "preview_care_check.png": screen_care(),
        "preview_myhome_check.png": screen_home(),
        "preview_codex_check.png": screen_codex(),
        "preview_gacha_check.png": screen_gacha(),
        "preview_gacha_reveal.png": screen_gacha_reveal(),
    }
    for name, im in screens.items():
        im.convert("RGB").save(os.path.join(OUT, name))
    preview_buttons().convert("RGB").save(os.path.join(OUT, "preview_buttons_cutout.png"))
    # 8종 한 장 요약
    names = ["preview_title_check.png", "preview_lobby_check.png", "preview_shop_check.png", "preview_care_check.png",
             "preview_myhome_check.png", "preview_codex_check.png", "preview_gacha_check.png", "preview_puzzle_check.png"]
    grid = Image.new("RGB", (4 * 360, 2 * 650), (20, 10, 8))
    for i, n in enumerate(names):
        im = Image.open(os.path.join(OUT, n)).resize((360, 640), Image.LANCZOS)
        grid.paste(im, ((i % 4) * 360, (i // 4) * 650))
    grid.save(os.path.join(OUT, "preview_all_screens.png"))
    print("previews written to", OUT)


if __name__ == "__main__":
    main()
