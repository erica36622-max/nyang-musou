#!/usr/bin/env python3
"""validate_project.py — Plushie Atelier (Godot 4.8) 정적 검증기 (Godot 실행기 없이 0 오류 확인).

검사 항목
  A. 데이터(stages.json 5종 논리 검증 · chars_meta 11종 + 누끼 파일 존재 · 색→뮤트 단추 매핑)
  B. project.godot 필수 키(메인씬·오토로드 3개·720×1280·gl_compatibility·keep) · Main.tscn 스크립트 경로
  C. 모든 res:// 경로(리터럴 + 동적 패턴) 실물 존재 검사
  D. 에셋 실물 검사: PNG/JPG 유효 · WAV 피크<=0.65·클리핑 0·DC<0.01·44.1kHz · 아이콘 1024 · 스플래시
  E. GDScript 정적 검사: 탭 들여쓰기 · 괄호/따옴표 균형 · `:= null` 금지 · 중복 함수 · 공백 들여쓰기
  F. 교차 참조: GameData 함수를 prefix 없이 부른 곳 0 · GameData.* 멤버 실존 · i18n ko/en 키 완전 일치
     · view.call("...") 메서드 실존 · StyleBoxTexture(9-slice 글자 압착 원인) 0회
실패 시 종료코드 1.
"""
import json
import os
import re
import sys
import wave

import numpy as np
from PIL import Image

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


# ───────────────────────── A. 데이터 ─────────────────────────
def check_data():
    stages = json.loads(read("data/stages.json"))
    ok(isinstance(stages, list) and len(stages) == 5, "stages.json: 5 stages expected, got %d" % len(stages))
    colors = {"red", "blue", "green", "amber", "purple", "pink"}
    for st in stages:
        sid = st["id"]
        boards = {b["id"]: b for b in st["boards"]}
        btns = {b["id"]: b for b in st["buttons"]}
        ok(len(btns) == 3 * len(st["queue"]), "stage %d button count != 3*queue" % sid)
        for b in st["boards"]:
            ok(b["mat"] in ("oak", "velvet", "frame", "acrylic"), "stage %d board %s bad mat %s" % (sid, b["id"], b["mat"]))
            ok(os.path.exists(P("assets/puzzle/boards/s%d_%s.png" % (sid, b["id"]))), "stage %d board texture missing: %s" % (sid, b["id"]))
        for b in st["buttons"]:
            ok(b["c"] in colors, "stage %d btn %s color unknown %s" % (sid, b["id"], b["c"]))
            ok(b["b"] in boards, "stage %d btn %s references missing board %s" % (sid, b["id"], b["b"]))
        for c in st["queue"]:
            ok(c in colors, "stage %d queue color unknown %s" % (sid, c))
        for th in st["threads"]:
            ok(str(th[0]) in btns and str(th[1]) in btns, "stage %d thread references missing button" % sid)
    for c in ["red", "blue", "green", "amber", "purple", "pink"]:
        ok(os.path.exists(P("assets/puzzle/buttons/btn_%s.png" % c)), "muted button missing: %s" % c)
    chars = json.loads(read("data/chars_meta.json"))
    ok(isinstance(chars, list) and len(chars) == 11, "chars_meta: 11 plushies expected, got %d" % len(chars))
    for c in chars:
        ok(os.path.exists(P("assets/chars/%s.png" % c["id"])), "char cutout missing: %s" % c["id"])
        ok("ko" in c.get("tag", {}) and "en" in c.get("tag", {}), "char %s tag missing ko/en" % c["id"])


def check_stage_invariants():
    """2026-12-30 소프트락 방지 불변식:
    · 스테이지마다 생성되는 단추 수 == 3 × 상자 대기열(queue) 길이 (모든 상자가 정확히 3칸으로 채워짐)
    · 색별 단추 수 == 3 × 그 색이 대기열에 나오는 횟수
    · 모든 단추 좌표는 소속 판(board) 사각형 안
    · 실(thread) 양끝은 실제 존재하는 단추 id, 판 id 고유
    · 판이 하나라도 모든 핀을 잃으면 추락해야 하므로 모든 판에 단추가 최소 1개"""
    stages = json.loads(read("data/stages.json"))
    colors = {"red", "blue", "green", "amber", "purple", "pink"}
    for st in stages:
        sid = st["id"]
        queue = st["queue"]
        btns = st["buttons"]
        ok(len(btns) == 3 * len(queue), "stage %d: spawned buttons %d != 3 x queue %d (softlock!)" % (sid, len(btns), len(queue)))
        qc = {}
        for c in queue:
            qc[c] = qc.get(c, 0) + 1
        bc = {}
        for b in btns:
            bc[b["c"]] = bc.get(b["c"], 0) + 1
        ok(set(qc.keys()) == set(bc.keys()), "stage %d: queue colors %s != button colors %s" % (sid, sorted(qc), sorted(bc)))
        for c in sorted(set(qc) | set(bc)):
            ok(bc.get(c, 0) == 3 * qc.get(c, 0), "stage %d color %s: buttons %d != 3 x queue %d" % (sid, c, bc.get(c, 0), 3 * qc.get(c, 0)))
        board_ids = [b["id"] for b in st["boards"]]
        ok(len(board_ids) == len(set(board_ids)), "stage %d: duplicate board id %s" % (sid, board_ids))
        bmap = {b["id"]: b for b in st["boards"]}
        per_board = {bid: 0 for bid in board_ids}
        btn_ids = set()
        for b in btns:
            ok(b["id"] not in btn_ids, "stage %d: duplicate button id %s" % (sid, b["id"]))
            btn_ids.add(b["id"])
            ok(b["b"] in bmap, "stage %d: button %s references unknown board %s" % (sid, b["id"], b["b"]))
            if b["b"] in bmap:
                bd = bmap[b["b"]]
                per_board[bd["id"]] += 1
                ok(abs(b["x"] - bd["x"]) <= bd["w"] / 2.0 and abs(b["y"] - bd["y"]) <= bd["h"] / 2.0,
                   "stage %d: button %s (%s,%s) outside board %s rect" % (sid, b["id"], b["x"], b["y"], bd["id"]))
        for bid in board_ids:
            ok(per_board[bid] >= 1, "stage %d: board %s has no buttons to pin it (would float forever)" % (sid, bid))
        for th in st["threads"]:
            ok(str(th[0]) in btn_ids and str(th[1]) in btn_ids, "stage %d: thread %s references missing button" % (sid, th))
            ok(str(th[0]) != str(th[1]), "stage %d: thread %s loops on itself" % (sid, th))


# ───────────────────────── B. project / scene ─────────────────────────
def check_project():
    pg = read("project.godot")
    for key in ["run/main_scene=\"res://scenes/Main.tscn\"", "GameData=\"*res://scripts/GameData.gd\"",
                "Sfx=\"*res://scripts/Sfx.gd\"", "StoreAdapter=\"*res://scripts/StoreAdapter.gd\"",
                "viewport_width=720", "viewport_height=1280", "renderer/rendering_method=\"gl_compatibility\"",
                "window/stretch/mode=\"canvas_items\"", "window/stretch/aspect=\"keep\""]:
        ok(key in pg, "project.godot missing: %s" % key)
    ts = read("scenes/Main.tscn")
    m = re.search(r'path="res://([^"]+)"', ts)
    ok(m is not None and os.path.exists(P(m.group(1))), "Main.tscn script path missing")
    ok("Main.gd" in ts, "Main.tscn should attach Main.gd")


# ───────────────────────── C. res:// 경로 전수 ─────────────────────────
def _expand_pattern(path):
    # res://assets/title/frames/f_%03d.jpg 같은 동적 패턴 → glob 후보
    rel = path[len("res://"):] if path.startswith("res://") else path
    p = P(rel.replace("%03d", "*").replace("%02d", "*").replace("%s", "*").replace("%d", "*"))
    import glob
    return glob.glob(p)


def check_paths():
    gd_files = [f for f in sorted(os.listdir(P("scripts"))) if f.endswith(".gd")]
    pat = re.compile(r'res://[A-Za-z0-9_%\-./]+')
    n = 0
    for gf in gd_files:
        src = read("scripts/" + gf)
        for m in pat.finditer(src):
            path = m.group(0).rstrip(".")
            n += 1
            if "%" in path:
                cands = _expand_pattern(path)
                ok(len(cands) > 0, "%s: dynamic res path matched nothing: %s" % (gf, path))
                # 확장자까지 일치하는지
                ok(any(c.endswith(os.path.splitext(path)[1]) for c in cands), "%s: dynamic path ext mismatch: %s" % (gf, path))
            else:
                rel = path[len("res://"):] if path.startswith("res://") else path
                ok(os.path.exists(P(rel)), "%s: missing res path: %s" % (gf, path))
    ok(n > 80, "expected many res:// paths, found %d" % n)


# ───────────────────────── D. 에셋 실물 ─────────────────────────
def check_assets():
    # PNG/JPG
    cnt = 0
    for root, _dirs, files in os.walk(P("assets")):
        for fn in files:
            fp = os.path.join(root, fn)
            if fn.lower().endswith((".png", ".jpg", ".jpeg")):
                cnt += 1
                try:
                    im = Image.open(fp)
                    im.verify()
                    im2 = Image.open(fp)
                    ok(im2.width > 0 and im2.height > 0, "bad image: %s" % fn)
                except Exception as e:
                    ok(False, "invalid image %s: %s" % (fn, e))
    ok(cnt > 150, "expected many images, found %d" % cnt)
    # WAV 무결성
    wavs = sorted(f for f in os.listdir(P("assets/sfx")) if f.endswith(".wav"))
    ok(len(wavs) >= 20, "expected >=20 wavs, got %d" % len(wavs))
    worst = 0.0
    for fn in wavs:
        with wave.open(P("assets/sfx/" + fn), "rb") as w:
            sr = w.getframerate()
            nf = w.getnframes()
            ch = w.getnchannels()
            raw = w.readframes(nf)
        a = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
        peak = float(np.max(np.abs(a)))
        clipped = int(np.sum(np.abs(a) >= 0.999))
        dc = float(abs(a.mean()))
        dur = nf / sr
        worst = max(worst, peak)
        ok(sr == 44100, "%s: sample rate %d != 44100" % (fn, sr))
        ok(ch == 1, "%s: not mono" % fn)
        ok(peak <= 0.65, "%s: peak %.3f > 0.65" % (fn, peak))
        ok(peak <= 0.58, "%s: peak %.3f above soft target 0.55+margin" % (fn, peak), warn=True)
        ok(clipped == 0, "%s: %d clipped samples" % (fn, clipped))
        ok(dc < 0.01, "%s: dc offset %.4f" % (fn, dc))
        ok(0.03 <= dur <= 3.0, "%s: duration %.2fs unreasonable" % (fn, dur))
    ok(worst <= 0.60, "worst wav peak %.3f > 0.60" % worst)
    # 아이콘 / 스플래시
    ic = Image.open(P("assets/ui/icon_1024.png"))
    ok(ic.size == (1024, 1024), "icon_1024 must be 1024x1024, got %s" % (ic.size,))
    ok(os.path.exists(P("assets/ui/splash.png")), "splash missing")
    # 타이틀/로비 프레임 수
    ok(len([f for f in os.listdir(P("assets/title/frames")) if f.endswith(".jpg")]) >= 30, "title frames < 30")
    ok(len([f for f in os.listdir(P("assets/lobby/frames")) if f.endswith(".jpg")]) >= 38, "lobby frames < 38")
    # 판 텍스처 24장
    ok(len([f for f in os.listdir(P("assets/puzzle/boards")) if f.endswith(".png")]) == 24, "expected 24 board textures")


# ───────────────────────── E. GDScript 정적 검사 ─────────────────────────
def strip_strings(line):
    out = []
    i = 0
    q = None
    while i < len(line):
        c = line[i]
        if q is None:
            if c in "\"'":
                q = c
                out.append(" ")
            else:
                out.append(c)
        else:
            if c == "\\":
                i += 1
            elif c == q:
                q = None
        if q is not None or c in "\"'":
            if c not in "\"'":
                out.append(" ")
        i += 1
    return "".join(out)


def check_gdscript():
    gd_files = sorted(f for f in os.listdir(P("scripts")) if f.endswith(".gd"))
    ok(len(gd_files) >= 15, "expected >=15 scripts, got %d" % len(gd_files))
    for gf in gd_files:
        src = read("scripts/" + gf)
        lines = src.split("\n")
        # 탭 들여쓰기 (공백 들여쓰기 금지)
        for i, ln in enumerate(lines, 1):
            if re.match(r"^ +\S", ln):
                ok(False, "%s:%d space indentation (tabs required)" % (gf, i))
            if ln.rstrip() != ln:
                ok(False, "%s:%d trailing whitespace" % (gf, i), warn=True)
        # 괄호 / 따옴표 균형 (문자열 제거 후 누적)
        depth = {"(": 0, "[": 0, "{": 0}
        pairs = {")": "(", "]": "[", "}": "{"}
        for i, ln in enumerate(lines, 1):
            s = strip_strings(ln)
            s = s.split("#")[0]
            for ch in s:
                if ch in depth:
                    depth[ch] += 1
                elif ch in pairs:
                    depth[pairs[ch]] -= 1
                    if depth[pairs[ch]] < 0:
                        ok(False, "%s:%d unmatched closing %s" % (gf, i, ch))
        for k, v in depth.items():
            ok(v == 0, "%s: unbalanced %s (depth %d at EOF)" % (gf, k, v))
        # `:= null` 금지 (Godot 4 타입 추론 오류)
        ok(not re.search(r":=\s*null\b", src), "%s: ':= null' is invalid in GDScript" % gf)
        # 중복 함수
        funcs = re.findall(r"^func\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(", src, re.M)
        dup = set(f for f in funcs if funcs.count(f) > 1)
        ok(not dup, "%s: duplicate funcs %s" % (gf, sorted(dup)))
        # func 줄은 ':' 로 끝나야 함
        for i, ln in enumerate(lines, 1):
            if re.match(r"^(static\s+)?func\s+", ln) and not ln.rstrip().endswith(":"):
                ok(False, "%s:%d func line must end with ':'" % (gf, i))
        # StyleBoxTexture 금지 (9-slice 글자 압착의 원인)
        code_only = "\n".join(l.split("#")[0] for l in lines)
        ok("StyleBoxTexture" not in code_only, "%s: StyleBoxTexture is banned (crushes text)" % gf)


# ───────────────────────── F. 교차 참조 ─────────────────────────
def gd_defined_names(src):
    names = set()
    names |= set(re.findall(r"^(?:static\s+)?func\s+([A-Za-z_][A-Za-z0-9_]*)", src, re.M))
    names |= set(re.findall(r"^(?:const|var)\s+([A-Za-z_][A-Za-z0-9_]*)", src, re.M))
    names |= set(re.findall(r"^signal\s+([A-Za-z_][A-Za-z0-9_]*)", src, re.M))
    names |= set(re.findall(r"^class\s+([A-Za-z_][A-Za-z0-9_]*)", src, re.M))
    return names


def check_xref():
    gd_src = read("scripts/GameData.gd")
    gd_names = gd_defined_names(gd_src)
    gd_funcs = set(re.findall(r"^func\s+([A-Za-z_][A-Za-z0-9_]*)", gd_src, re.M))
    public_funcs = set(f for f in gd_funcs if not f.startswith("_") and f not in ("get", "set"))
    # 1) GameData 함수를 prefix 없이 호출한 곳 0
    for gf in sorted(os.listdir(P("scripts"))):
        if not gf.endswith(".gd") or gf == "GameData.gd":
            continue
        src = read("scripts/" + gf)
        for i, ln in enumerate(src.split("\n"), 1):
            code = ln.split("#")[0]
            for fn in public_funcs:
                for m in re.finditer(r"(?<![A-Za-z0-9_.])" + re.escape(fn) + r"\s*\(", code):
                    # 로컬 함수/메서드 정의는 제외
                    prefix = code[: m.start()].rstrip()
                    if re.search(r"func$", prefix) or re.search(r"static\s+func$", prefix):
                        continue
                    ok(False, "%s:%d bare call '%s(' — prefix with GameData." % (gf, i, fn))
    # 2) GameData.* 멤버 실존
    for gf in sorted(os.listdir(P("scripts"))):
        if not gf.endswith(".gd") or gf == "GameData.gd":
            continue
        src = read("scripts/" + gf)
        for ln in src.split("\n"):
            code = ln.split("#")[0]
            for m in re.finditer(r"GameData\.([A-Za-z_][A-Za-z0-9_]*)", code):
                nm = m.group(1)
                ok(nm in gd_names or nm in ("new",), "%s: GameData.%s is not defined in GameData.gd" % (gf, nm))
    # 3) i18n ko/en 키 완전 일치 + 사용 키 존재
    ko_block = gd_src.split('"ko": {')[1].split('\t"en": {')[0]
    en_block = gd_src.split('\t"en": {')[1].split("\n\t},\n}")[0]
    ko_keys = set(re.findall(r'"([a-z0-9_]+)":\s*"', ko_block))
    en_keys = set(re.findall(r'"([a-z0-9_]+)":\s*"', en_block))
    ok(ko_keys == en_keys, "i18n key mismatch: ko-en=%s en-ko=%s" % (sorted(ko_keys - en_keys), sorted(en_keys - ko_keys)))
    all_keys = ko_keys | en_keys
    used = set()
    for gf in sorted(os.listdir(P("scripts"))):
        if not gf.endswith(".gd"):
            continue
        src = read("scripts/" + gf)
        for m in re.finditer(r'\.t\(\s*"([a-z0-9_]+)"', src):
            used.add(m.group(1))
            ok(m.group(1) in all_keys, "%s: i18n key used but missing: %s" % (gf, m.group(1)))
        for m in re.finditer(r'"toast_locked_soon"|"toast_saved"', src):
            used.add(m.group(0).strip('"'))
    for k in ["m_pluck", "m_snip", "m_clear"]:
        ok(k in all_keys, "daily mission i18n missing: %s" % k)
    for k in ["item_scissors", "item_hole", "item_undo"]:
        ok(k in all_keys, "item i18n missing: %s" % k)
    ok("care_brush" in all_keys and "care_snack" in all_keys and "care_outfit" in all_keys, "care action i18n missing")
    # 4) view.call("...") 대상 메서드 실존 (모든 뷰 스크립트에서 검색)
    all_view_src = "\n".join(read("scripts/" + f) for f in os.listdir(P("scripts")) if f.endswith(".gd"))
    for gf in sorted(os.listdir(P("scripts"))):
        if not gf.endswith(".gd"):
            continue
        src = read("scripts/" + gf)
        for m in re.finditer(r'view\.call\(\s*"([a-z_][a-z0-9_]*)"', src):
            ok(re.search(r"^func\s+%s\s*\(" % m.group(1), all_view_src, re.M) is not None,
               "%s: view.call('%s') — method missing in view scripts" % (gf, m.group(1)))
    # 5) class_name 고유성 + Main 이 참조하는 뷰 클래스 존재
    classes = {}
    for gf in sorted(os.listdir(P("scripts"))):
        if not gf.endswith(".gd"):
            continue
        src = read("scripts/" + gf)
        m = re.search(r"^class_name\s+([A-Za-z_][A-Za-z0-9_]*)", src, re.M)
        if m:
            ok(m.group(1) not in classes, "duplicate class_name %s (%s & %s)" % (m.group(1), classes.get(m.group(1)), gf))
            classes[m.group(1)] = gf
    for cls in ["TitleView", "LobbyView", "ShopView", "CareView", "MyHomeView", "CodexView", "GachaView", "PuzzleView"]:
        ok(cls in classes, "required view class missing: %s" % cls)
    ok("Ui" in classes, "Ui helper class missing")
    ok("FrameAnim" in classes, "FrameAnim class missing")
    main_src = read("scripts/Main.gd")
    for m in re.finditer(r"=\s*([A-Z][A-Za-z]+View)\.new\(\)", main_src):
        ok(m.group(1) in classes, "Main.gd uses undefined view class %s" % m.group(1))
    # 6) 프리로드 스크립트 존재
    for gf in sorted(os.listdir(P("scripts"))):
        if not gf.endswith(".gd"):
            continue
        src = read("scripts/" + gf)
        for m in re.finditer(r'preload\("res://([^"]+)"\)', src):
            ok(os.path.exists(P(m.group(1))), "%s: preload missing %s" % (gf, m.group(1)))
    # 7) 테스트용: 일부러 넣은 최소 픽셀 확인(preview) — 생략


def main():
    check_data()
    check_stage_invariants()
    check_project()
    check_paths()
    check_assets()
    check_gdscript()
    check_xref()
    print("checks: %d" % CHECKS[0])
    if WARNS:
        print("WARNINGS (%d):" % len(WARNS))
        for w in WARNS[:40]:
            print("  ⚠", w)
    if ERRORS:
        print("ERRORS (%d):" % len(ERRORS))
        for e in ERRORS[:80]:
            print("  ✗", e)
        sys.exit(1)
    print("ALL CHECKS PASSED — 0 errors, %d warnings" % len(WARNS))


if __name__ == "__main__":
    main()
