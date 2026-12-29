class_name CareView
extends Control
## CareView.gd — 돌보기 (v15_375_care.png 재현).
## STITCHED NO.0 11종을 ◀ ▶ 로 넘기며 실제 돌보기 아이콘(하트 방석·봉제 가위·다이아 가운)으로
## 빗질(+10) · 간식(+25) · 진화실. 호감도 하트 5개 · 게이지(실제 gauge_track/fill).

var main = null
var view_arg = null
var _idx := 0
var _owned: Array = []
var _char_node: Control = null
var _hearts_row: Control = null
var _xp_text: Label = null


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
	Ui.lbl(self, GameData.t("back_lobby"), 8.0, 196.0, 84.0, 28.0, 16, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.lbl(self, GameData.t("care_title", {"name": GameData.char_name(cid)}), 96.0, 126.0, 440.0, 46.0, 30, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 4)
	Ui.lbl(self, "%d / %d · STITCHED NO.0" % [_idx + 1, GameData.owned_ids().size()], 96.0, 172.0, 560.0, 28.0, 16, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)

	# 호감도 하트 + 게이지
	var care: Dictionary = GameData.care_of(cid)
	var lv := int(care["level"])
	var xp := int(care["xp"])
	_hearts_row = Ui.clean_rect(self, 0.0, 214.0, 720.0, 56.0)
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
	var gy := 276.0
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
	_xp_text = Ui.lbl(self, "%s · %s" % [GameData.t("care_lv", {"n": lv}), GameData.t("care_xp", {"a": xp, "b": GameData.CARE_LEVEL_XP})], gx, gy, gw, gh, 22, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)

	# 인형 무대 (탭하면 쓰담쓰담)
	_char_node = Ui.clean_rect(self, 0.0, 360.0, 720.0, 470.0)
	Ui.tex_rect(_char_node, "res://assets/fx/glow.png", 110.0, 60.0, 500.0, 500.0, Color(1.0, 0.74, 0.42, 0.16))
	var tx := GameData.char_tex(cid)
	var ct := TextureRect.new()
	ct.texture = tx
	ct.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ct.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ct.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_char_node.add_child(ct)
	ct.position = Vector2(360.0 - 230.0, 12.0)
	ct.size = Vector2(460.0, 460.0)
	ct.name = "CharTex"
	_char_node.set_meta("char_tex", ct)
	_char_node.set_meta("glow", _char_node.get_child(0))
	var tw := create_tween().set_loops()
	tw.tween_property(ct, "position:y", 2.0, 1.4).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(ct, "position:y", 12.0, 1.4).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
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
	Ui.lbl(self, "%s · %s" % [GameData.t("care_today", {"kind": GameData.t("care_brush").split(" ")[0], "a": brush_left, "b": 3}), GameData.t("care_today", {"kind": GameData.t("care_snack").split(" ")[0], "a": snack_left, "b": 2})], 60.0, 832.0, 600.0, 30.0, 17, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)

	# 돌보기 도구 3종 (실제 아이콘 + 아래 라벨)
	var acts := ["brush", "snack", "outfit"]
	for i in range(3):
		var kind: String = acts[i]
		var conf: Dictionary = GameData.CARE_ACTIONS[kind]
		var cx := 126.0 + float(i) * 234.0
		var iy := 876.0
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
		Ui.lbl(self, lab, cx - 115.0, iy + 152.0, 230.0, 34.0, 21, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)

	# 인형 전환 ◀ ▶ / 인덱스
	var arrow_y := 1086.0
	Ui.arrow_button(self, 92.0, arrow_y, 92.0, false, Callable(self, "_on_prev"))
	Ui.arrow_button(self, 720.0 - 92.0 - 92.0, arrow_y, 92.0, true, Callable(self, "_on_next"))
	Ui.lbl(self, "%s  ·  %d / %d" % [GameData.char_name(cid), _idx + 1, _owned.size()], 190.0, arrow_y + 8.0, 340.0, 76.0, 30, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	var owned_total := maxi(1, GameData.chars.size())
	Ui.lbl(self, "STITCHED NO.0 · %d / %d 수집" % [_owned.size(), owned_total] if GameData.lang_code() == "ko" else "STITCHED NO.0 · %d / %d collected" % [_owned.size(), owned_total], 160.0, 1172.0, 400.0, 30.0, 16, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)


func _on_pet() -> void:
	Sfx.play("pat")
	Sfx.play("purr", -6.0)
	Sfx.vibrate(15)
	var ct = _char_node.get_meta("char_tex", null)
	if ct is TextureRect:
		var node := ct as TextureRect
		var tw := create_tween()
		tw.tween_property(node, "scale", Vector2(1.05, 0.95), 0.08).set_trans(Tween.TRANS_SINE)
		tw.tween_property(node, "scale", Vector2(1.0, 1.0), 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	# 작은 하트 버블
	var hb := Ui.tex_rect(_char_node, "res://assets/ui/heart_full.png", 340.0 + randf_range(-60.0, 60.0), 80.0, 46.0, 46.0)
	var tw2 := create_tween()
	tw2.set_parallel(true)
	tw2.tween_property(hb, "position:y", 10.0, 0.8).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	tw2.tween_property(hb, "modulate:a", 0.0, 0.8)
	tw2.chain().tween_callback(func():
		if is_instance_valid(hb):
			hb.queue_free())


func _on_action(kind: String) -> void:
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
	var ct = _char_node.get_meta("char_tex", null)
	if ct is TextureRect:
		var node := ct as TextureRect
		var tw := create_tween()
		tw.tween_property(node, "scale", Vector2(1.07, 1.07), 0.12).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tw.tween_property(node, "scale", Vector2(1.0, 1.0), 0.22).set_trans(Tween.TRANS_SINE)
	build()


func _on_prev() -> void:
	_idx = (_idx - 1 + _owned.size()) % maxi(1, _owned.size())
	Sfx.play("page")
	build()


func _on_next() -> void:
	_idx = (_idx + 1) % maxi(1, _owned.size())
	Sfx.play("page")
	build()


func _on_back() -> void:
	main.change_view("lobby")


func on_language_changed() -> void:
	build()
