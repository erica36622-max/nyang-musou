class_name CareView
extends Control
## CareView.gd — 돌보기.
## STITCHED NO.0 11종을 ◀ ▶ 로 넘기며 실제 돌보기 아이콘으로 빗질(+10) · 간식(+25) · 진화실.
##  · 2026-12-30: 인형이 완전히 정지해 있던 문제 → 아이들 호흡(둥실·숨쉬기·좌우 기울임) 상시 재생.
##  · 오드는 실제 돌보기 6프레임 스트립(care_pet/brush/snack_strip)이 있어 쓰다듬기·빗질·간식에
##    진짜 표정 변화 애니메이션이 재생된다. 다른 인형은 정지 누끼 + 스쿼시&스트레치 반응.
##  · 진화실 버튼 → 진짜로 열리는 진화실 패널(호감도 Lv.1·4·7 단계, 오드는 실제 2·3단계 진화 스킨).
##  · 호감도 레벨이 오르면 돌보기·진화실의 인형 그림이 진화 스킨으로 저절로 바뀐다.

const STRIP_FRAMES := 6
const STRIP_FRAME_SEC := 0.105

var main = null
var view_arg = null
var _idx := 0
var _owned: Array = []
var _char_node: Control = null
var _char_rect: TextureRect = null
var _hearts_row: Control = null
var _xp_text: Label = null
var _idle_tw: Tween = null
var _glow_rect: TextureRect = null
var _glow_tw: Tween = null
var _pending_react := ""
var _reacting := false
var _evo_modal: Control = null
var _evo_tier := 1
var _base_tex: Texture2D = null
var _strip_atlas: AtlasTexture = null


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	_owned = GameData.owned_ids()
	_idx = 0
	if view_arg != null:
		var want := str(view_arg)
		var k := _owned.find(want)
		if k >= 0:
			_idx = k
	build()


func _cur_id() -> String:
	if _owned.is_empty():
		return "odd"
	return str(_owned[clampi(_idx, 0, _owned.size() - 1)])


func build() -> void:
	for c in get_children():
		c.queue_free()
	_char_rect = null
	_idle_tw = null
	_glow_tw = null
	_idle_tw = null
	_owned = GameData.owned_ids()
	_idx = clampi(_idx, 0, maxi(0, _owned.size() - 1))
	var cid := _cur_id()

	Ui.tex_rect(self, "res://assets/bg/care_bg.jpg", 0, 0, 720, 1280)
	Ui.dim(self, 0.25)
	var gtex := GradientTexture2D.new()
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(0.05, 0.02, 0.015, 0.0), Color(0.05, 0.02, 0.015, 0.86)])
	g.offsets = PackedFloat32Array([0.0, 1.0])
	gtex.gradient = g
	gtex.fill_from = Vector2(0.5, 0.0)
	gtex.fill_to = Vector2(0.5, 1.0)
	gtex.width = 8
	gtex.height = 256
	var grad := TextureRect.new()
	grad.texture = gtex
	grad.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	grad.stretch_mode = TextureRect.STRETCH_SCALE
	grad.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(grad)
	grad.position = Vector2(0, 760)
	grad.size = Vector2(720, 520)

	Ui.resource_bar(self, 14.0)

	# 헤더
	Ui.icon_button(self, "res://assets/ui/btn_extra_back.png", 14.0, 124.0, 72.0, Callable(self, "_on_back"), "page")
	Ui.lbl(self, GameData.t("back_lobby"), 8.0, 196.0, 84.0, 28.0, 16, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.lbl(self, GameData.t("care_title", {"name": GameData.char_name(cid)}), 96.0, 124.0, 440.0, 46.0, 30, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 4)
	Ui.lbl(self, "%d / %d · STITCHED NO.0" % [_idx + 1, GameData.owned_ids().size()], 96.0, 170.0, 560.0, 28.0, 16, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_LEFT, 2)

	# 호감도 하트 + 게이지
	var care: Dictionary = GameData.care_of(cid)
	var lv := int(care["level"])
	var xp := int(care["xp"])
	_hearts_row = Ui.clean_rect(self, 0.0, 206.0, 720.0, 56.0)
	var hearts := GameData.hearts_for_level(lv)
	var hs := 46.0
	var gap := 8.0
	var hx0 := 360.0 - (5.0 * hs + 4.0 * gap) * 0.5
	for i in range(5):
		var hp := "res://assets/ui/heart_full.png" if i < hearts else "res://assets/ui/heart_empty.png"
		Ui.tex_rect(_hearts_row, hp, hx0 + float(i) * (hs + gap), 2.0, hs, hs, Color(1, 1, 1, 1), true)

	var gw := 600.0
	var gh := gw * 187.0 / 998.0
	var gx := 360.0 - gw * 0.5
	var gy := 266.0
	Ui.tex_rect(self, "res://assets/ui/gauge_track.png", gx, gy, gw, gh, Color(1, 1, 1, 1), true)
	var pct := clampf(float(xp) / float(GameData.CARE_LEVEL_XP), 0.0, 1.0)
	var clip := Control.new()
	clip.clip_contents = true
	clip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(clip)
	clip.position = Vector2(gx + 14.0, gy + 8.0)
	clip.size = Vector2(maxf(6.0, (gw - 28.0) * pct), gh - 16.0)
	var fill := TextureRect.new()
	fill.texture = GameData.tex("res://assets/ui/gauge_fill.png")
	fill.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	fill.stretch_mode = TextureRect.STRETCH_SCALE
	fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	clip.add_child(fill)
	fill.position = Vector2.ZERO
	fill.size = Vector2(gw - 28.0, gh - 16.0)
	_xp_text = Ui.lbl(self, "%s · %s" % [GameData.t("care_lv", {"n": lv}), GameData.t("care_xp", {"a": xp, "b": GameData.CARE_LEVEL_XP})], gx, gy, gw, gh, 22, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)

	# 인형 무대 (탭하면 쓰담쓰담)
	_char_node = Ui.clean_rect(self, 0.0, 344.0, 720.0, 486.0)
	_glow_rect = Ui.tex_rect(_char_node, "res://assets/fx/glow.png", 110.0, 44.0, 500.0, 500.0, Color(1.0, 0.74, 0.42, 0.18))
	_glow_tw = _glow_rect.create_tween().set_loops()
	_glow_tw.tween_property(_glow_rect, "modulate:a", 0.30, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_glow_tw.tween_property(_glow_rect, "modulate:a", 0.14, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	var tx: Texture2D = GameData.char_art(cid, lv)
	_base_tex = tx
	var ct := TextureRect.new()
	ct.texture = tx
	ct.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ct.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ct.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_char_node.add_child(ct)
	ct.position = Vector2(130.0, 12.0)
	ct.size = Vector2(460.0, 460.0)
	ct.name = "CharTex"
	_char_rect = ct
	_char_node.set_meta("char_tex", ct)
	_char_node.set_meta("glow", _glow_rect)
	var hit := TextureButton.new()
	hit.texture_normal = null
	hit.ignore_texture_size = true
	hit.stretch_mode = TextureButton.STRETCH_SCALE
	hit.focus_mode = Control.FOCUS_NONE
	_char_node.add_child(hit)
	hit.position = Vector2(160.0, 20.0)
	hit.size = Vector2(400.0, 420.0)
	hit.pressed.connect(func(): _on_pet())

	# 오늘의 한도 안내
	var brush_left := GameData.care_actions_left(cid, "brush")
	var snack_left := GameData.care_actions_left(cid, "snack")
	Ui.lbl(self, "%s · %s" % [GameData.t("care_today", {"kind": GameData.t("care_brush").split(" ")[0], "a": brush_left, "b": 3}), GameData.t("care_today", {"kind": GameData.t("care_snack").split(" ")[0], "a": snack_left, "b": 2})], 60.0, 828.0, 600.0, 30.0, 17, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)

	# 돌보기 도구 3종 (실제 아이콘 + 아래 라벨)
	var acts := ["brush", "snack", "outfit"]
	for i in range(3):
		var kind: String = acts[i]
		var conf: Dictionary = GameData.CARE_ACTIONS[kind]
		var cx := 126.0 + float(i) * 234.0
		var iy := 872.0
		Ui.soft_backing(self, cx, iy + 76.0, 200.0, 0.42)
		var b := Ui.icon_button(self, str(conf["icon"]), cx - 76.0, iy, 152.0, func(): _on_action(kind), "click")
		if kind != "outfit" and GameData.care_actions_left(cid, kind) <= 0:
			b.modulate = Color(0.62, 0.58, 0.56, 0.9)
		var lab := ""
		if kind == "brush":
			lab = GameData.t("care_brush") + " (%d)" % brush_left
		elif kind == "snack":
			lab = GameData.t("care_snack") + (" (%d)" % snack_left)
		else:
			lab = GameData.t("care_outfit")
		Ui.lbl(self, lab, cx - 115.0, iy + 150.0, 230.0, 34.0, 21, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)

	# 인형 전환 ◀ ▶ / 인덱스
	var arrow_y := 1086.0
	Ui.arrow_button(self, 92.0, arrow_y, 92.0, false, Callable(self, "_on_prev"))
	Ui.arrow_button(self, 720.0 - 92.0 - 92.0, arrow_y, 92.0, true, Callable(self, "_on_next"))
	Ui.lbl(self, "%s  ·  %d / %d" % [GameData.char_name(cid), _idx + 1, _owned.size()], 190.0, arrow_y + 8.0, 340.0, 76.0, 30, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	var owned_total := maxi(1, GameData.chars.size())
	Ui.lbl(self, "STITCHED NO.0 · %d / %d 수집" % [_owned.size(), owned_total] if GameData.lang_code() == "ko" else "STITCHED NO.0 · %d / %d collected" % [_owned.size(), owned_total], 160.0, 1172.0, 400.0, 30.0, 16, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)

	# build 직후: 반응 애니메이션이 예약돼 있으면 그것부터, 아니면 아이들 호흡 시작
	if _pending_react != "":
		var k2 := _pending_react
		_pending_react = ""
		_play_react(k2)
	else:
		_start_idle()


# ───────────────────────── 움직임 ─────────────────────────
func _stop_idle() -> void:
	if _idle_tw != null and _idle_tw.is_valid():
		_idle_tw.kill()
	_idle_tw = null


func _start_idle() -> void:
	_stop_idle()
	if _char_rect == null or not is_instance_valid(_char_rect):
		return
	_reacting = false
	_char_rect.pivot_offset = Vector2(230.0, 410.0)   # 발밑 기준 — 숨쉴 때 위로만 부풀고 아래는 고정
	_char_rect.rotation = 0.0
	_char_rect.scale = Vector2(1.0, 1.0)
	_idle_tw = _char_rect.create_tween().set_loops()
	# 들이쉬기: 살짝 커지며 둥실 + 오른쪽으로 살랑
	_idle_tw.tween_property(_char_rect, "scale", Vector2(1.025, 0.972), 1.15).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_idle_tw.parallel().tween_property(_char_rect, "position:y", 0.0, 1.15).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_idle_tw.parallel().tween_property(_char_rect, "rotation", 0.026, 1.15).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	# 내쉬기: 제자리로 내려오며 왼쪽으로 살랑
	_idle_tw.tween_property(_char_rect, "scale", Vector2(0.985, 1.02), 1.35).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_idle_tw.parallel().tween_property(_char_rect, "position:y", 12.0, 1.35).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_idle_tw.parallel().tween_property(_char_rect, "rotation", -0.026, 1.35).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	# 가운데로
	_idle_tw.tween_property(_char_rect, "scale", Vector2(1.0, 1.0), 0.9).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_idle_tw.parallel().tween_property(_char_rect, "rotation", 0.0, 0.9).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)


func _play_strip(strip_path: String, on_done: Callable) -> bool:
	if _char_rect == null or not is_instance_valid(_char_rect):
		return false
	var tx: Texture2D = GameData.tex(strip_path)
	if tx == null or tx.get_width() <= 0:
		return false
	var fw: float = float(tx.get_width()) / float(STRIP_FRAMES)
	var fh: float = float(tx.get_height())
	var atlas := AtlasTexture.new()
	atlas.atlas = tx
	atlas.region = Rect2(0.0, 0.0, fw, fh)
	_strip_atlas = atlas
	_char_rect.texture = atlas
	var tw := _char_rect.create_tween()
	for i in range(1, STRIP_FRAMES):
		var idx: int = i
		tw.tween_interval(STRIP_FRAME_SEC)
		tw.tween_callback(func(): _set_strip_frame(fw, fh, idx))
	tw.tween_callback(func(): _finish_strip(on_done))
	return true


func _set_strip_frame(fw: float, fh: float, i: int) -> void:
	if _strip_atlas != null:
		_strip_atlas.region = Rect2(fw * float(i), 0.0, fw, fh)


func _finish_strip(on_done: Callable) -> void:
	_strip_atlas = null
	if _char_rect != null and is_instance_valid(_char_rect):
		_char_rect.texture = _base_tex
	if on_done.is_valid():
		on_done.call()


func _play_react(kind: String) -> void:
	if _char_rect == null or not is_instance_valid(_char_rect):
		return
	_stop_idle()
	_reacting = true
	var cid := _cur_id()
	_char_rect.pivot_offset = Vector2(230.0, 410.0)
	_char_rect.rotation = 0.0
	_char_rect.scale = Vector2(1.0, 1.0)
	var strips: Dictionary = GameData.CARE_STRIP.get(cid, {})
	var strip_path := str(strips.get(kind, ""))
	var strip_ok := false
	if strip_path != "" and ResourceLoader.exists(strip_path):
		strip_ok = _play_strip(strip_path, Callable(self, "_start_idle"))
	if not strip_ok:
		# 정지 누끼 인형: 스쿼시 & 스트레치 + 통통 튀기
		var tw := _char_rect.create_tween()
		if kind == "pet":
			tw.tween_property(_char_rect, "scale", Vector2(1.07, 0.93), 0.09).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
			tw.tween_property(_char_rect, "scale", Vector2(0.97, 1.05), 0.12).set_trans(Tween.TRANS_SINE)
			tw.tween_property(_char_rect, "scale", Vector2(1.0, 1.0), 0.20).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		elif kind == "brush":
			tw.tween_property(_char_rect, "rotation", 0.05, 0.10).set_trans(Tween.TRANS_SINE)
			tw.tween_property(_char_rect, "rotation", -0.05, 0.14).set_trans(Tween.TRANS_SINE)
			tw.tween_property(_char_rect, "rotation", 0.035, 0.12).set_trans(Tween.TRANS_SINE)
			tw.tween_property(_char_rect, "rotation", 0.0, 0.14).set_trans(Tween.TRANS_SINE)
		elif kind == "snack":
			tw.tween_property(_char_rect, "position:y", -26.0, 0.12).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
			tw.parallel().tween_property(_char_rect, "scale", Vector2(0.96, 1.06), 0.12)
			tw.tween_property(_char_rect, "position:y", 12.0, 0.16).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
			tw.parallel().tween_property(_char_rect, "scale", Vector2(1.05, 0.95), 0.16)
			tw.tween_property(_char_rect, "scale", Vector2(1.0, 1.0), 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		else:
			tw.tween_property(_char_rect, "scale", Vector2(1.06, 1.06), 0.14).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			tw.tween_property(_char_rect, "scale", Vector2(1.0, 1.0), 0.22).set_trans(Tween.TRANS_SINE)
		tw.tween_callback(Callable(self, "_start_idle"))
	# 반응 문구 + 하트
	var key := "care_react_" + kind
	if key in ["care_react_pet", "care_react_brush", "care_react_snack"]:
		_spawn_react_text(GameData.t(key))
	if kind == "pet" or kind == "snack" or kind == "love":
		_spawn_heart_burst(3 if kind == "love" else 2)


func _spawn_react_text(txt: String) -> void:
	if _char_node == null or not is_instance_valid(_char_node):
		return
	var l := Ui.lbl(_char_node, txt, 160.0, 30.0, 400.0, 44.0, 28, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	l.pivot_offset = Vector2(200.0, 22.0)
	var tw := l.create_tween()
	tw.set_parallel(true)
	tw.tween_property(l, "position:y", -14.0, 0.85).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	tw.tween_property(l, "modulate:a", 0.0, 0.85).set_ease(Tween.EASE_IN)
	var wr: WeakRef = weakref(l)
	tw.chain().tween_callback(func():
		var ll = wr.get_ref()
		if ll != null:
			ll.queue_free())


func _spawn_heart_burst(n: int) -> void:
	if _char_node == null or not is_instance_valid(_char_node):
		return
	for i in range(n):
		var hx := 340.0 + randf_range(-70.0, 70.0)
		var hb := Ui.tex_rect(_char_node, "res://assets/ui/heart_full.png", hx, 96.0, 46.0, 46.0, Color(1, 1, 1, 1), true)
		var delay: float = 0.10 * float(i)
		var tw := hb.create_tween()
		tw.tween_interval(delay)
		tw.set_parallel(true)
		tw.tween_property(hb, "position:y", 10.0 - 20.0 * float(i), 0.8).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
		tw.tween_property(hb, "modulate:a", 0.0, 0.8)
		var wrh: WeakRef = weakref(hb)
		tw.chain().tween_callback(func():
			var hh = wrh.get_ref()
			if hh != null:
				hh.queue_free())


func _on_pet() -> void:
	if _reacting:
		return
	Sfx.play("pat")
	Sfx.play("purr", -6.0)
	Sfx.vibrate(15)
	_play_react("pet")


func _on_action(kind: String) -> void:
	if kind == "outfit":
		Sfx.play("click")
		_open_evo()
		return
	var cid := _cur_id()
	var res: Dictionary = GameData.do_care(cid, kind)
	if not bool(res.get("ok", false)):
		Sfx.play("wobble")
		main.toast(str(res.get("msg", GameData.t("care_done"))))
		return
	Sfx.play("brush" if kind == "brush" else "chime")
	Sfx.vibrate(20)
	if bool(res.get("leveled", false)):
		Sfx.play("fever", -3.0)
		main.toast(GameData.t("care_levelup", {"n": int(res["level"])}), true)
		_pending_react = "love"
	else:
		_pending_react = kind
	build()


# ───────────────────────── 진화실 ─────────────────────────
func _close_evo() -> void:
	if _evo_modal != null and is_instance_valid(_evo_modal):
		_evo_modal.queue_free()
	_evo_modal = null


func _open_evo() -> void:
	_close_evo()
	var cid := _cur_id()
	var care: Dictionary = GameData.care_of(cid)
	var lv := int(care["level"])
	if _evo_tier < 1 or _evo_tier > 3:
		_evo_tier = GameData.evo_stage_for_level(lv)
	var d := Control.new()
	d.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(d)
	d.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_evo_modal = d
	Ui.dim(d, 0.64, true)
	var pw := 600.0
	var ph := 800.0
	var px := 360.0 - pw * 0.5
	var py := 236.0
	Ui.tex_rect(d, "res://assets/ui/popup_gacha.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.banner_title(d, GameData.t("evo_title"), px, py, pw, 147.0, 26)
	Ui.popup_close(d, "gacha", px, py, pw, ph, Callable(self, "_close_evo"), 86.0)
	Ui.lbl(d, GameData.t("evo_sub", {"name": GameData.char_name(cid)}), px + 110.0, py + 190.0, pw - 220.0, 26.0, 14, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)

	# 단계 탭 3개
	for i in range(3):
		var st: int = i + 1
		var bx := px + 110.0 + float(i) * 116.0
		var sel: bool = st == _evo_tier
		var tex := "res://assets/ui/btn_gold_pearl.png" if sel else "res://assets/ui/btn_wait_leather.png"
		var b := Ui.pill_button(d, tex, bx, py + 224.0, 108.0, 46.0, GameData.t("evo_step", {"n": st}), func(): _evo_pick(st), 16, Ui.CREAM_BRIGHT if not sel else Ui.ESPRESSO)
		if not sel:
			b.modulate = Color(1, 1, 1, 0.95)

	# 미리보기
	var tier_lv: int = int(GameData.EVO_LEVELS[clampi(_evo_tier - 1, 0, 2)])
	var unlocked: bool = lv >= tier_lv
	var art_path := GameData.evo_art_path(cid, _evo_tier)
	var has_art := art_path != "" and ResourceLoader.exists(art_path)
	var show_tex: Texture2D = null
	if has_art:
		show_tex = GameData.tex(art_path)
	else:
		show_tex = GameData.char_tex(cid)
	# 단계별 빛무리 색
	var glow_list: Array = [Color(1.0, 0.78, 0.46), Color(1.0, 0.86, 0.55), Color(0.86, 0.62, 0.95)]
	var glow_c: Color = glow_list[clampi(_evo_tier - 1, 0, 2)]
	Ui.tex_rect(d, "res://assets/fx/glow.png", 360.0 - 180.0, py + 276.0, 360.0, 300.0, Color(glow_c.r, glow_c.g, glow_c.b, 0.34 if unlocked else 0.12))
	var modc := Color(1, 1, 1, 1) if unlocked else Color(0.34, 0.30, 0.34, 0.9)
	var prev := TextureRect.new()
	prev.texture = show_tex
	prev.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	prev.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	prev.mouse_filter = Control.MOUSE_FILTER_IGNORE
	prev.modulate = modc
	d.add_child(prev)
	prev.position = Vector2(360.0 - 118.0, py + 288.0)
	prev.size = Vector2(236.0, 236.0)

	# 단계 이름·조건
	var tname := GameData.t("evo_tier%d" % _evo_tier)
	Ui.lbl(d, "%s · %s" % [GameData.t("evo_step", {"n": _evo_tier}), tname], px + 110.0, py + 536.0, pw - 220.0, 34.0, 21, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	var req_txt := ""
	var req_col := Ui.CREAM_DIM
	if unlocked:
		req_txt = GameData.t("evo_ready") if _evo_tier > 1 else GameData.t("evo_current")
		req_col = Ui.GOLD
	else:
		req_txt = GameData.t("evo_locked", {"n": tier_lv})
		req_col = Ui.CREAM_DIM
	Ui.lbl(d, req_txt, px + 110.0, py + 570.0, pw - 220.0, 28.0, 16, req_col, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	var extra := ""
	if not has_art and _evo_tier > 1:
		extra = GameData.t("evo_soon")
	elif not unlocked:
		extra = GameData.t("evo_req", {"n": tier_lv})
	else:
		extra = GameData.t("evo_hint")
	Ui.lbl_wrap(d, extra, px + 120.0, py + 600.0, pw - 240.0, 56.0, 14, Ui.CREAM_BRIGHT if has_art and unlocked and _evo_tier > 1 else Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)
	Ui.lbl(d, "%s · %s" % [GameData.t("care_lv", {"n": lv}), GameData.t("care_xp", {"a": int(care["xp"]), "b": GameData.CARE_LEVEL_XP})], px + 110.0, py + 648.0, pw - 220.0, 26.0, 14, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)


func _evo_pick(stage: int) -> void:
	_evo_tier = clampi(stage, 1, 3)
	Sfx.play("tap")
	_open_evo()


# ───────────────────────── 전환 ─────────────────────────
func _on_prev() -> void:
	_idx = (_idx - 1 + _owned.size()) % maxi(1, _owned.size())
	Sfx.play("page")
	_close_evo()
	_evo_tier = 0
	build()


func _on_next() -> void:
	_idx = (_idx + 1) % maxi(1, _owned.size())
	Sfx.play("page")
	_close_evo()
	_evo_tier = 0
	build()


func _on_back() -> void:
	main.change_view("lobby")


func on_language_changed() -> void:
	build()
