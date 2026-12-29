#!/usr/bin/env python3
"""validate_project.py — Button Jam: Stitched (Godot 4) 정적 검증기 (Godot 실행기 없이 0 오류 확인).

검사 항목
  A. JSON 데이터(stages.json · chars_meta · buttons_meta · boards_meta) + 스테이지 논리(데모 validate_stages 이식)
  B. project.godot 필수 키 · Main.tscn ext_resource · export_presets.cfg.template
  C. res:// 경로 전수 검사 (명시 리터럴 + 버튼/판/폰트/SFX 동적 패턴 확장)
  D. 에셋 실물 검사 (PNG/JPG/WAV 유효성 · 1024 아이콘 · splash)
  E. GDScript 정적 검사: 탭 들여쓰기 · 괄호/따옴표 균형 · `:= null` 금지 · 중복 함수 · 공백 들여쓰기
  F. 교차 참조: GameData.* 멤버 · 객체 메서드(hud/playfield/modals/sfx/store/main) · emit_signal · i18n 키(ko/en 완전 일치)
실패 시 종료코드 1.
"""
import json
import math
import os
import re
import shutil
import subprocess
import sys
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ERRORS = []
WARNS = []
CHECKS = [0]


def ok(cond, msg, warn=False):
    CHECKS[0] += 1
    if not cond:
        (WARNS if warn else ERRORS).append(msg)
    return bool(cond)


def P(rel):
    return os.path.join(ROOT, rel)


def read(rel):
    with open(P(rel), encoding="utf-8") as f:
        return f.read()


# ───────────────────────── A. 스테이지 데이터 ─────────────────────────
def check_stages():
    stages = json.loads(read("data/stages.json"))
    ok(isinstance(stages, list) and len(stages) == 5, "stages.json: 5 stages expected, got %d" % len(stages))
    R = 24.0
    MIN_SPACING = 54.0

    def in_board(b, x, y, margin=0.0):
        return abs(x - b["x"]) <= b["w"] / 2 - margin and abs(y - b["y"]) <= b["h"] / 2 - margin

    colors = {"red", "blue", "green", "amber", "purple", "pink"}
    for st in stages:
        sid = st["id"]
        boards = {b["id"]: b for b in st["boards"]}
        btns = {b["id"]: b for b in st["buttons"]}
        for b in st["boards"]:
            ok(b["mat"] in ("oak", "velvet", "frame", "acrylic"), "stage %d board %s bad mat %s" % (sid, b["id"], b["mat"]))
        ids = [b["id"] for b in st["buttons"]]
        ok(len(ids) == len(set(ids)), "stage %d duplicate button ids" % sid)
        ok(len(st["buttons"]) == 3 * len(st["queue"]), "stage %d button count != 3*queue" % sid)
        qcnt = {}
        for c in st["queue"]:
            ok(c in colors, "stage %d queue color %s unknown" % (sid, c))
            qcnt[c] = qcnt.get(c, 0) + 1
        cnt = {}
        for b in st["buttons"]:
            ok(b["c"] in colors, "stage %d btn %s color unknown" % (sid, b["id"]))
            ok(b["b"] in boards, "stage %d btn %s references missing board %s" % (sid, b["id"], b["b"]))
            cnt[b["c"]] = cnt.get(b["c"], 0) + 1
        for c, n in cnt.items():
            ok(n == 3 * qcnt.get(c, 0), "stage %d color %s count %d != 3*queue %d" % (sid, c, n, 3 * qcnt.get(c, 0)))
        # same-layer overlap
        bl = st["boards"]
        for i in range(len(bl)):
            for j in range(i + 1, len(bl)):
                a, b = bl[i], bl[j]
                if a["layer"] == b["layer"]:
                    ov = abs(a["x"] - b["x"]) < (a["w"] + b["w"]) / 2 - 0.5 and abs(a["y"] - b["y"]) < (a["h"] + b["h"]) / 2 - 0.5
                    ok(not ov, "stage %d same-layer overlap %s/%s" % (sid, a["id"], b["id"]))
        for bid, btn in btns.items():
            ok(in_board(boards[btn["b"]], btn["x"], btn["y"], R + 2), "stage %d btn %s outside its board" % (sid, bid))
        for t in st["threads"]:
            ok(t[0] in btns and t[1] in btns, "stage %d thread endpoint missing %s" % (sid, t))
            ok(t[2] in ("gold", "teal", "rose"), "stage %d thread color bad %s" % (sid, t[2]))
        # greedy solvability
        alive = set(boards.keys())
        on = set(btns.keys())

        def covered(bid):
            btn = btns[bid]
            for oid in alive:
                ob = boards[oid]
                if ob["layer"] < boards[btn["b"]]["layer"] and in_board(ob, btn["x"], btn["y"]):
                    return oid
            return None

        guard = 0
        while on and guard < 200:
            guard += 1
            avail = [b for b in on if not covered(b)]
            if not avail:
                ok(False, "stage %d STUCK with %d buttons left" % (sid, len(on)))
                break
            for b in avail:
                on.discard(b)
            for oid in list(alive):
                if not any(btns[b]["b"] == oid for b in on):
                    alive.discard(oid)
        ok(not on, "stage %d not fully solvable" % sid)
    return stages


# ───────────────────────── B. project.godot · Main.tscn · export template ─────────────────────────
def check_project():
    txt = read("project.godot")
    need = [
        "config_version=5",
        'run/main_scene="res://scenes/Main.tscn"',
        "window/size/viewport_width=720",
        "window/size/viewport_height=1280",
        'window/stretch/mode="canvas_items"',
        'window/stretch/aspect="expand"',
        'renderer/rendering_method="gl_compatibility"',
        "textures/canvas_textures/default_texture_filter=1",
        "window/handheld/orientation=1",
        'GameData="*res://scripts/GameData.gd"',
    ]
    for n in need:
        ok(n in txt, "project.godot missing: %s" % n)
    m = re.search(r'boot_splash/image="(res://[^"]+)"', txt)
    ok(m is not None and os.path.exists(P(m.group(1)[6:])), "boot splash image missing")
    m2 = re.search(r'config/icon="(res://[^"]+)"', txt)
    ok(m2 is not None and os.path.exists(P(m2.group(1)[6:])), "config icon missing")
    # .tscn
    tscn = read("scenes/Main.tscn")
    ok("format=3" in tscn, "Main.tscn format not 3")
    for m in re.finditer(r'path="res://([^"]+)"', tscn):
        ok(os.path.exists(P(m.group(1))), "Main.tscn ext_resource missing: %s" % m.group(1))
    ok('type="Control"' in tscn, "Main.tscn root should be Control")
    # export template
    et = read("export_presets.cfg.template")
    for n in ['platform="iOS"', 'com.stitchedno0.buttonjam', 'application/icon_1024x1024="res://assets/icon_1024.png"',
              'portrait', 'include_filter="data/*.json"']:
        ok(n.lower() in et.lower(), "export template missing: %s" % n)


# ───────────────────────── C/D. 경로 · 에셋 실물 ─────────────────────────
def check_assets():
    stages = json.loads(read("data/stages.json"))
    chars = json.loads(read("data/chars_meta.json"))
    # every res:// literal in scripts/tscn/project
    folders = ["scripts", "scenes"]
    texts = [("project.godot", read("project.godot")), ("scenes/Main.tscn", read("scenes/Main.tscn"))]
    for fn in sorted(os.listdir(P("scripts"))):
        if fn.endswith(".gd"):
            texts.append(("scripts/" + fn, read("scripts/" + fn)))
    lit_re = re.compile(r'"(res://[^"{}%]+)"')
    for name, txt in texts:
        for m in lit_re.finditer(txt):
            path = m.group(1)[6:].rstrip("/")
            ok(os.path.exists(P(path)), "%s → missing res path: %s" % (name, path))
    # dynamic patterns
    for c in ["red", "blue", "green", "amber", "purple", "pink"]:
        for suffix in ["", "_side"]:
            p = "assets/buttons/btn_%s%s.png" % (c, suffix)
            ok(os.path.exists(P(p)), "missing " + p)
        ok(os.path.exists(P("assets/ui/box_%s.png" % c)), "missing box_" + c)
    for st in stages:
        for b in st["boards"]:
            p = "assets/boards/s%d_%s.png" % (st["id"], b["id"])
            ok(os.path.exists(P(p)), "missing board tex " + p)
    for c in chars:
        ok(os.path.exists(P(c["file"])), "missing char " + c["file"])
    for ic in ["coin", "key", "scissors", "hole", "undo", "box", "sound", "mute", "gift", "gear", "star", "star_off", "ad", "haptic", "globe"]:
        ok(os.path.exists(P("assets/icons/%s.png" % ic)), "missing icon " + ic)
    for fx in ["soft_shadow", "glow", "scissors_cursor", "thread_scrap", "confetti"]:
        ok(os.path.exists(P("assets/fx/%s.png" % fx)), "missing fx " + fx)
    for sfxn in ["pluck", "pop", "clack", "clack2", "box_close", "slide", "ting", "snip", "wobble", "fall",
                 "thud", "fever", "key", "unbox", "clear", "fail", "click", "buy"]:
        p = P("assets/sfx/%s.wav" % sfxn)
        if ok(os.path.exists(p), "missing sfx " + sfxn):
            try:
                with wave.open(p) as w:
                    ok(w.getnchannels() == 1 and w.getsampwidth() == 2 and w.getframerate() == 44100 and w.getnframes() > 500,
                       "bad wav " + sfxn)
            except Exception as e:
                ok(False, "wav open fail %s: %s" % (sfxn, e))
    for f in ["MaruBuri-Regular.ttf", "MaruBuri-Bold.ttf", "CinzelDecorative-Bold.ttf", "CinzelDecorative-Black.ttf", "PlayfairDisplay.ttf"]:
        ok(os.path.exists(P("assets/fonts/" + f)), "missing font " + f)
    for ui in ["panel_mahogany_card", "panel_order_parchment", "btn_gold_pearl", "btn_wait_leather",
               "btn_burgundy_velvet", "hud_pill_bronze", "dock_walnut", "box_empty", "box_lid", "slot", "slot_on",
               "hole", "hole_on", "vignette", "edge_glow"]:
        ok(os.path.exists(P("assets/ui/%s.png" % ui)), "missing ui " + ui)
    for f in ["bg.jpg", "icon_1024.png", "splash.png"]:
        ok(os.path.exists(P("assets/" + f)), "missing asset " + f)
    # PNG/JPG magic + sizes via PIL if available
    try:
        from PIL import Image
        im = Image.open(P("assets/icon_1024.png"))
        ok(im.size == (1024, 1024), "icon_1024 size %s" % (im.size,))
        im = Image.open(P("assets/splash.png"))
        ok(im.size[0] == 720 and im.size[1] == 1280, "splash size %s" % (im.size,))
        for c in ["red", "blue", "green", "amber", "purple", "pink"]:
            im = Image.open(P("assets/buttons/btn_%s.png" % c))
            ok(im.size == (256, 256) and im.mode == "RGBA", "btn %s size/mode %s %s" % (c, im.size, im.mode))
        im = Image.open(P("assets/bg.jpg"))
        ok(im.size[0] >= 700, "bg.jpg too small")
    except ImportError:
        WARNS.append("PIL not available — skipped image size checks")


# ───────────────────────── E. GDScript 정적 검사 ─────────────────────────
def strip_code(line):
    """remove strings & comments (keep code around them)"""
    out = []
    i = 0
    in_s = None
    while i < len(line):
        ch = line[i]
        if in_s:
            if ch == "\\" and i + 1 < len(line):
                i += 2
                continue
            if ch == in_s:
                in_s = None
                out.append('""')
            i += 1
            continue
        if ch == "#":
            break
        if ch in ('"', "'"):
            in_s = ch
            i += 1
            continue
        out.append(ch)
        i += 1
    return "".join(out), in_s


def check_gd():
    scripts = sorted(f for f in os.listdir(P("scripts")) if f.endswith(".gd"))
    funcs = {}
    members = {}
    for fn in scripts:
        rel = "scripts/" + fn
        txt = read(rel)
        lines = txt.split("\n")
        ok(txt.startswith("extends "), "%s: first line must be extends" % rel)
        depth = 0
        fnames = []
        vnames = set()
        for ln, raw in enumerate(lines, 1):
            if raw.strip() == "":
                continue
            # indentation: tabs only
            lead = raw[:len(raw) - len(raw.lstrip(" \t"))]
            if " " in lead:
                ERRORS.append("%s:%d space-indented line (tabs only)" % (rel, ln))
            if raw.rstrip() != raw:
                WARNS.append("%s:%d trailing whitespace" % (rel, ln))
            code, unclosed = strip_code(raw)
            if unclosed is not None:
                ERRORS.append("%s:%d unterminated string" % (rel, ln))
            # brackets balance (per line — allow continuation: track file-level)
            depth += code.count("(") + code.count("[") + code.count("{") - code.count(")") - code.count("]") - code.count("}")
            if depth < 0:
                ERRORS.append("%s:%d negative bracket depth" % (rel, ln))
                depth = 0
            s = code.strip()
            if ":=" in s and re.search(r':=\s*null\b', s):
                ERRORS.append("%s:%d `:= null` invalid in GDScript (use `= null`)" % (rel, ln))
            m = re.match(r'^(?:static\s+)?func\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(', s)
            if m:
                fnames.append(m.group(1))
            m = re.match(r'^(?:const|var)\s+([A-Za-z_][A-Za-z0-9_]*)', s)
            if m:
                vnames.add(m.group(1))
            m = re.match(r'^signal\s+([A-Za-z_][A-Za-z0-9_]*)', s)
            if m:
                vnames.add(m.group(1))
            m = re.match(r'^class\s+([A-Za-z_][A-Za-z0-9_]*)', s)
            if m:
                vnames.add(m.group(1))
            if raw.startswith(" ") and raw.strip():
                pass
        if depth != 0:
            ERRORS.append("%s: unbalanced brackets at EOF (depth %d)" % (rel, depth))
        dup = set(x for x in fnames if fnames.count(x) > 1)
        ok(not dup, "%s: duplicate funcs %s" % (rel, dup))
        funcs[fn] = fnames
        members[fn] = set(fnames) | vnames
        # calls to own _private funcs
        for m in re.finditer(r'(?<![\.\w])(_[A-Za-z_][A-Za-z0-9_]*)\s*\(', txt):
            nm = m.group(1)
            if nm not in fnames and nm not in ("__init__",):
                ERRORS.append("%s: call to undefined private func %s()" % (rel, nm))
        # emit_signal declared
        for m in re.finditer(r'emit_signal\(\s*"([a-z_0-9]+)"', txt):
            ok(re.search(r'^signal\s+%s\b' % m.group(1), txt, re.M) is not None,
               "%s: emit_signal('%s') has no matching signal declaration" % (rel, m.group(1)))
        # connect targets in same file
        for m in re.finditer(r'\.connect\(\s*([A-Za-z_][A-Za-z0-9_]*)\s*[,)]', txt):
            nm = m.group(1)
            if nm not in fnames and nm not in ("_on_ad_done", "cb", "fn"):
                ERRORS.append("%s: .connect(%s) not defined in file" % (rel, nm))
    return funcs, members


# ───────────────────────── F. 교차 참조 ─────────────────────────
GD_BUILTIN_MEMBERS = set("""queue_redraw add_child remove_child get_children get_tree create_tween move_child
set_anchors_and_offsets_preset set_anchors_preset set_process set_physics_process queue_free call_deferred
get_viewport get_parent is_inside_tree emit_signal connect disconnect has_method get position size visible
modulate self_modulate queue_sort show hide add_theme_stylebox_override add_theme_font_override
add_theme_font_size_override add_theme_color_override add_theme_constant_override mouse_filter z_index
custom_minimum_size name text disabled focus_mode pressed set_meta set_position set_size global_position
rotation text_changed anchor_bottom anchor_right draw_rect rect_position modulate_color add_font_override
grab_focus get_global_transform get_rect""".split())


def check_crossref(funcs, members):
    gd_members = members["GameData.gd"]
    # I18N keys
    gtxt = read("scripts/GameData.gd")
    i18n_start = gtxt.index("const I18N := {")
    i18n_end = gtxt.index("\n}\n", i18n_start)
    block = gtxt[i18n_start:i18n_end]
    ko_part = block[:block.index('"en": {')]
    en_part = block[block.index('"en": {'):]
    ko_keys = set(re.findall(r'"([a-z0-9_]+)":', ko_part)) - {"ko", "en"}
    en_keys = set(re.findall(r'"([a-z0-9_]+)":', en_part)) - {"ko", "en"}
    ok(ko_keys == en_keys, "i18n ko/en key mismatch: %s" % (sorted(ko_keys ^ en_keys),))
    keys = ko_keys

    var_to_script = {
        "Main.gd": {"playfield": "PlayField.gd", "hud": "Hud.gd", "modals": "Modals.gd", "sfx": "Sfx.gd", "store": "StoreAdapter.gd", "GameData": "GameData.gd"},
        "PlayField.gd": {"hud": "Hud.gd", "modals": "Modals.gd", "sfx": "Sfx.gd", "GameData": "GameData.gd"},
        "Hud.gd": {"main": "Main.gd", "playfield": "PlayField.gd", "GameData": "GameData.gd"},
        "Modals.gd": {"main": "Main.gd", "playfield": "PlayField.gd", "sfx": "Sfx.gd", "store": "StoreAdapter.gd", "GameData": "GameData.gd", "_unbox_panel": "UnboxPanel.gd"},
        "UnboxPanel.gd": {"GameData": "GameData.gd"},
        "StoreAdapter.gd": {"GameData": "GameData.gd"},
        "Board.gd": {},
        "Sfx.gd": {"GameData": "GameData.gd"},
    }
    KEY_HINTS = ["shop_coin_n", "shop_coin_d", "shop_sc_n5", "shop_sc_d5", "m_pluck", "m_snip", "m_clear",
                 "star_perfect", "star_clean", "star_clear", "item_scissors", "item_hole", "item_undo", "daily_day"]
    for k in KEY_HINTS:
        ok(k in keys, "i18n key missing: " + k)
    for fn in sorted(var_to_script.keys()):
        rel = "scripts/" + fn
        txt = read(rel)
        targets = var_to_script[fn]
        # strip comment lines for scanning
        for ln, raw in enumerate(txt.split("\n"), 1):
            code, _ = strip_code(raw)
            if not code.strip():
                continue
            # GameData.t("literal")
            for m in re.finditer(r'\b(?:GameData|t)\(\s*"([a-z0-9_]+)"', code):
                k = m.group(1)
                if fn == "GameData.gd":
                    continue
                if k in keys or k in ("res://",):  # ignore non-i18n
                    pass
            for m in re.finditer(r'(?:GameData\.)?\bt\(\s*"([a-z][a-z0-9_]+)"', code):
                k = m.group(1)
                if fn == "GameData.gd":
                    continue
                # only flag if it looks like an i18n key call (GameData.t(...)) — `t(` alone ambiguous
                if "GameData.t(" in code and k not in keys:
                    ERRORS.append("%s:%d i18n key not found: %s" % (rel, ln, k))
            # object member refs
            for m in re.finditer(r'\b([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)\b', code):
                var, attr = m.group(1), m.group(2)
                if var in targets:
                    scr = targets[var]
                    if attr in ("new", "instantiate", "get", "call"):
                        continue
                    if var == "GameData":
                        ok(attr in gd_members, "%s:%d GameData.%s not defined in GameData.gd" % (rel, ln, attr))
                    elif scr == fn:
                        continue
                    else:
                        ok(attr in members.get(scr, set()) or attr in GD_BUILTIN_MEMBERS,
                           "%s:%d %s.%s not found on %s" % (rel, ln, var, attr, scr))
    # signals connected cross-module
    pf = read("scripts/PlayField.gd")
    for sig in ["stage_cleared", "stage_failed", "resume_requested", "toast_requested"]:
        ok(("signal " + sig) in pf, "PlayField missing signal " + sig)
        ok(("." + sig + ".connect(") in read("scripts/Main.gd"), "Main does not connect playfield." + sig)
    ok("continue_pressed" in read("scripts/UnboxPanel.gd") and ".continue_pressed.connect(" in read("scripts/Modals.gd"), "unbox signal wiring")


def check_gdparse():
    """gdtoolkit(gdparse) 가 설치돼 있으면 모든 .gd 를 실제 GDScript 문법으로 파싱한다."""
    exe = shutil.which("gdparse")
    if exe is None:
        for cand in ("/workspace/.local/bin/gdparse", os.path.expanduser("~/.local/bin/gdparse")):
            if os.path.exists(cand):
                exe = cand
                break
    if exe is None:
        WARNS.append("gdparse(gdtoolkit) 미설치 — 자체 문법 검사만 수행")
        return
    for fn in sorted(f for f in os.listdir(P("scripts")) if f.endswith(".gd")):
        r = subprocess.run([exe, P("scripts/" + fn)], capture_output=True, text=True)
        ok(r.returncode == 0, "gdparse syntax error in %s: %s" % (fn, (r.stderr or r.stdout).strip()[:300]))


def main():
    check_gdparse()
    check_stages()
    check_project()
    check_assets()
    funcs, members = check_gd()
    check_crossref(funcs, members)
    print("checks run : %d" % CHECKS[0])
    print("warnings   : %d" % len(WARNS))
    for w in WARNS[:40]:
        print("  warn:", w)
    print("errors     : %d" % len(ERRORS))
    for e in ERRORS[:80]:
        print("  ERR :", e)
    print("\nRESULT:", "ALL OK — 0 errors" if not ERRORS else "FAILED")
    sys.exit(0 if not ERRORS else 1)


if __name__ == "__main__":
    main()
