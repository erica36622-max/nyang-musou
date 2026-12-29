extends Control
## Modals.gd — 앤틱(ui_v19) 스킨 팝업 8종
##  · 타이틀/스테이지 선택 · 클리어(★) · 실패 · 상점(아이템 + 인앱 + 광고) · 봉인 상자 도감
##  · 출석·일일 미션 · 설정(SFX/햅틱/언어/초기화 2단계) · ??? 봉인 상자 언박싱
##  · 모든 버튼은 실제 Button 노드(터치 GUI), 배경/패널은 StyleBoxTexture(ui_v19 실사 스킨).

var main = null
var playfield = null
var sfx = null
var store = null

var current := ""
var _arg = null
var modal_back := ""
var intro_sel := 0
var _reset_armed := false

var _host: Control
var _unbox_panel = null
var _clear_stars: Array = []
var _codex_detail: Label = null

var _sb: Dictionary = {}


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	visible = false
	_host = Control.new()
	_host.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_host)
	_host.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_build_styleboxes()


func _build_styleboxes() -> void:
	_sb["card"] = _style_tex("res://assets/ui/panel_mahogany_card.png", 82.0, 82.0, 82.0, 82.0, 52.0, 54.0)
	_sb["parch"] = _style_tex("res://assets/ui/panel_order_parchment.png", 100.0, 100.0, 100.0, 100.0, 40.0, 40.0)
	_sb["gold"] = _style_tex("res://assets/ui/btn_gold_pearl.png", 130.0, 70.0, 130.0, 70.0, 44.0, 18.0)
	_sb["gold_h"] = _tex_variant(_sb["gold"], Color(1.07, 1.05, 1.0))
	_sb["gold_p"] = _tex_variant(_sb["gold"], Color(0.90, 0.86, 0.80))
	_sb["gold_d"] = _tex_variant(_sb["gold"], Color(0.62, 0.58, 0.52))
	_sb["leather"] = _style_tex("res://assets/ui/btn_wait_leather.png", 120.0, 56.0, 120.0, 56.0, 44.0, 18.0)
	_sb["leather_h"] = _tex_variant(_sb["leather"], Color(1.08, 1.06, 1.02))
	_sb["leather_p"] = _tex_variant(_sb["leather"], Color(0.9, 0.86, 0.8))
	_sb["leather_d"] = _tex_variant(_sb["leather"], Color(0.6, 0.56, 0.5))
	_sb["burg"] = _style_tex("res://assets/ui/btn_burgundy_velvet.png", 130.0, 70.0, 130.0, 70.0, 44.0, 18.0)
	_sb["burg_h"] = _tex_variant(_sb["burg"], Color(1.08, 1.05, 1.02))
	_sb["burg_p"] = _tex_variant(_sb["burg"], Color(0.88, 0.84, 0.80))
	_sb["burg_d"] = _tex_variant(_sb["burg"], Color(0.6, 0.56, 0.52))
	_sb["pill"] = _style_tex("res://assets/ui/hud_pill_bronze.png", 96.0, 60.0, 96.0, 60.0, 20.0, 6.0)
	_sb["dock"] = _style_tex("res://assets/ui/dock_walnut.png", 90.0, 36.0, 90.0, 36.0, 16.0, 8.0)


func _style_tex(path: String, ml: float, mt: float, mr: float, mb: float, cl: float = 0.0, ct: float = 0.0) -> StyleBoxTexture:
	var sb := StyleBoxTexture.new()
	sb.texture = GameData.tex(path)
	sb.texture_margin_left = ml
	sb.texture_margin_right = mr
	sb.texture_margin_top = mt
	sb.texture_margin_bottom = mb
	sb.content_margin_left = cl
	sb.content_margin_right = cl
	sb.content_margin_top = ct
	sb.content_margin_bottom = ct
	sb.axis_stretch_horizontal = StyleBoxTexture.AXIS_STRETCH_MODE_STRETCH
	sb.axis_stretch_vertical = StyleBoxTexture.AXIS_STRETCH_MODE_STRETCH
	return sb


func _tex_variant(src: StyleBoxTexture, mod: Color) -> StyleBoxTexture:
	var sb: StyleBoxTexture = src.duplicate()
	sb.modulate_color = mod
	return sb


func _flat(bg: Color, border: Color = Color(0, 0, 0, 0), radius: int = 24, bw: int = 0, pad: float = 0.0) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_corner_radius_all(radius)
	sb.content_margin_left = pad
	sb.content_margin_right = pad
	sb.content_margin_top = pad * 0.5
	sb.content_margin_bottom = pad * 0.5
	return sb


func _label(text: String, font: Font, fsize: int, col: Color, align: int = HORIZONTAL_ALIGNMENT_CENTER, wrap: bool = false) -> Label:
	var l := Label.new()
	l.text = text
	if font != null:
		l.add_theme_font_override("font", font)
	l.add_theme_font_size_override("font_size", fsize)
	l.add_theme_color_override("font_color", col)
	l.horizontal_alignment = align
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if wrap:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l


func _title_label(text: String, font: Font, fsize: int, col: Color) -> Label:
	var l := _label(text, font, fsize, col)
	l.add_theme_color_override("font_shadow_color", Color(0.1, 0.03, 0.015, 0.9))
	l.add_theme_constant_override("shadow_offset_x", 2)
	l.add_theme_constant_override("shadow_offset_y", 3)
	return l


func _vbox(sep: int = 12) -> VBoxContainer:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", sep)
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return v


func _hbox(sep: int = 12) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", sep)
	h.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return h


func _panel(sb: StyleBox) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", sb)
	return p


func _button(text: String, style: String, fcol: Color, cb: Callable, min_h: float = 86.0, fsize: int = 30) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(0.0, min_h)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.add_theme_stylebox_override("normal", _sb[style])
	b.add_theme_stylebox_override("hover", _sb.get(style + "_h", _sb[style]))
	b.add_theme_stylebox_override("pressed", _sb.get(style + "_p", _sb[style]))
	b.add_theme_stylebox_override("disabled", _sb.get(style + "_d", _sb[style]))
	b.add_theme_stylebox_override("focus", StyleBoxEmpty.new())
	b.add_theme_font_override("font", GameData.font_kr_bold)
	b.add_theme_font_size_override("font_size", fsize)
	for cn in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(cn, fcol)
	b.add_theme_color_override("font_disabled_color", Color(fcol.r, fcol.g, fcol.b, 0.40))
	if cb.is_valid():
		b.pressed.connect(cb)
	return b


func _mini_button(text: String, cb: Callable, enabled: bool = true, w: float = 150.0) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(w, 54.0)
	b.add_theme_stylebox_override("normal", _flat(Color(0.48, 0.16, 0.23, 1.0), Color(0.94, 0.78, 0.51, 0.6), 27, 2))
	b.add_theme_stylebox_override("hover", _flat(Color(0.56, 0.20, 0.28, 1.0), Color(0.94, 0.78, 0.51, 0.8), 27, 2))
	b.add_theme_stylebox_override("pressed", _flat(Color(0.38, 0.12, 0.18, 1.0), Color(0.94, 0.78, 0.51, 0.6), 27, 2))
	b.add_theme_stylebox_override("disabled", _flat(Color(0.22, 0.14, 0.17, 1.0), Color(0.6, 0.5, 0.4, 0.35), 27, 2))
	b.add_theme_stylebox_override("focus", StyleBoxEmpty.new())
	b.add_theme_font_override("font", GameData.font_kr_bold)
	b.add_theme_font_size_override("font_size", 22)
	for cn in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(cn, Color("#ffe6b8"))
	b.add_theme_color_override("font_disabled_color", Color(0.8, 0.72, 0.6, 0.45))
	b.disabled = not enabled
	if enabled and cb.is_valid():
		b.pressed.connect(cb)
	return b


func _chip(text: String) -> PanelContainer:
	var p := _panel(_flat(Color(0.08, 0.03, 0.04, 0.65), Color(0.84, 0.66, 0.38, 0.45), 22, 2))
	p.add_theme_stylebox_override("panel", _flat(Color(0.08, 0.03, 0.04, 0.65), Color(0.84, 0.66, 0.38, 0.45), 22, 2, 14.0))
	var l := _label(text, GameData.font_num, 24, Color("#ffe2a8"))
	l.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	p.add_child(l)
	return p


# ───────────────────────── open / close ─────────────────────────
func is_open() -> bool:
	return visible


func hide_all() -> void:
	visible = false
	current = ""
	_arg = null
	_reset_armed = false
	modal_back = ""
	if _unbox_panel != null:
		_unbox_panel.visible = false
	for c in _host.get_children():
		_host.remove_child(c)
		c.queue_free()
	queue_redraw()


func _open(name: String, arg = null) -> void:
	current = name
	_arg = arg
	visible = true
	for c in _host.get_children():
		_host.remove_child(c)
		c.queue_free()
	_clear_stars = []
	_codex_detail = null
	if name == "unbox":
		if _unbox_panel == null:
			_unbox_panel = load("res://scripts/UnboxPanel.gd").new()
			_unbox_panel.continue_pressed.connect(_on_unbox_continue)
			add_child(_unbox_panel)
			_unbox_panel.visible = false
		_unbox_panel.visible = true
		_unbox_panel.position = Vector2((size.x - 640.0) * 0.5, (size.y - 1150.0) * 0.5)
		_unbox_panel.size = Vector2(640.0, 1150.0)
		queue_redraw()
		return
	if _unbox_panel != null:
		_unbox_panel.visible = false
	var cc := CenterContainer.new()
	cc.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	cc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_host.add_child(cc)
	cc.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var panel: Control = null
	match name:
		"intro":
			panel = _build_intro()
		"clear":
			panel = _build_clear()
		"fail":
			panel = _build_fail()
		"shop":
			panel = _build_shop()
		"codex":
			panel = _build_codex()
		"daily":
			panel = _build_daily()
		"settings":
			panel = _build_settings()
	if panel != null:
		cc.add_child(panel)
	_post_open(name)
	queue_redraw()


func _draw() -> void:
	if visible:
		draw_rect(Rect2(Vector2.ZERO, size), Color(0.03, 0.012, 0.02, 0.84))


func _post_open(name: String) -> void:
	if name == "clear":
		# 별 팝 Tween (TRANS_BACK / EASE_OUT)
		for k in range(_clear_stars.size()):
			var tr: TextureRect = _clear_stars[k]
			var on: bool = k < int(playfield.run["stars"])
			if on:
				var tw := create_tween()
				tw.tween_interval(0.10 * k + 0.05)
				tw.tween_property(tr, "scale", Vector2.ONE, 0.42).from(Vector2(0.15, 0.15)).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			else:
				tr.modulate = Color(1, 1, 1, 0.45)


# ───────────────────────── public show_* ─────────────────────────
func show_intro(sel = -1) -> void:
	if sel == null or int(sel) < 0:
		intro_sel = clampi(mini(int(GameData.save.get("unlocked", 1)) - 1, GameData.stages.size() - 1), 0, maxi(0, GameData.stages.size() - 1))
	else:
		intro_sel = clampi(int(sel), 0, maxi(0, GameData.stages.size() - 1))
	modal_back = ""
	_open("intro")


func show_clear() -> void:
	_open("clear")


func show_fail() -> void:
	_open("fail")


func show_shop() -> void:
	modal_back = ""
	_open("shop")


func show_codex(from_intro: bool = false) -> void:
	modal_back = "intro" if from_intro else ""
	_open("codex", from_intro)


func show_daily() -> void:
	_open("daily")


func show_settings() -> void:
	_reset_armed = false
	_open("settings")


func refresh_language() -> void:
	if visible and current != "":
		_open(current, _arg)


# ───────────────────────── intro ─────────────────────────
func _build_intro() -> Control:
	var card := _panel(_sb["card"])
	card.custom_minimum_size = Vector2(690.0, 0.0)
	var v := _vbox(12)
	card.add_child(v)
	v.add_child(_title_label("Button Jam", GameData.font_title_black, 62, Color("#ffe2a6")))
	v.add_child(_label("STITCHED", GameData.font_serif, 24, Color("#d8b984")))
	# 사용법 3줄
	var hows := [[GameData.t("how1"), GameData.t("how1s")], [GameData.t("how2"), GameData.t("how2s")], [GameData.t("how3"), GameData.t("how3s")]]
	for i in range(3):
		var row := _panel(_flat(Color(0.063, 0.027, 0.04, 0.55), Color(0.84, 0.66, 0.38, 0.22), 18, 1, 0.0))
		var row_sb := _flat(Color(0.063, 0.027, 0.04, 0.55), Color(0.84, 0.66, 0.38, 0.22), 18, 1)
		row_sb.content_margin_left = 16.0
		row_sb.content_margin_right = 16.0
		row_sb.content_margin_top = 8.0
		row_sb.content_margin_bottom = 8.0
		row.add_theme_stylebox_override("panel", row_sb)
		var rh := _hbox(14)
		row.add_child(rh)
		var badge := _panel(_flat(Color(0.44, 0.10, 0.17, 1.0), Color(0.91, 0.76, 0.48, 0.55), 27, 2))
		badge.custom_minimum_size = Vector2(54.0, 54.0)
		badge.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		var bl := _label(str(i + 1), GameData.font_title, 24, Color("#ffe3a3"))
		badge.add_child(bl)
		rh.add_child(badge)
		var tv := _vbox(2)
		rh.add_child(tv)
		tv.add_child(_label(str(hows[i][0]), GameData.font_kr_bold, 22, Color("#e6d2ae"), HORIZONTAL_ALIGNMENT_LEFT))
		var sub := _label(str(hows[i][1]), GameData.font_kr, 17, Color("#b79c78"), HORIZONTAL_ALIGNMENT_LEFT, true)
		tv.add_child(sub)
		v.add_child(row)
	# 스테이지 선택
	var sel_row := _hbox(8)
	v.add_child(sel_row)
	for i in range(GameData.stages.size()):
		sel_row.add_child(_stage_chip(i))
	v.add_child(_label(GameData.t("intro_keys", {"k": int(GameData.save.get("keys", 0)), "c": GameData.save.get("plushies", []).size()}), GameData.font_kr_bold, 21, Color("#c9b08a")))
	v.add_child(_button(GameData.t("start_stage", {"n": intro_sel + 1}), "gold", Color("#3a2109"), func(): _on_intro_start()))
	var row2 := _hbox(10)
	v.add_child(row2)
	row2.add_child(_button(GameData.t("btn_daily"), "leather", Color("#f0dfc0"), func(): _on_hud_from_modal("daily"), 82.0, 24))
	row2.add_child(_button(GameData.t("btn_codex"), "leather", Color("#f0dfc0"), func(): show_codex(true), 82.0, 24))
	row2.add_child(_button(GameData.t("btn_settings"), "leather", Color("#f0dfc0"), func(): _on_hud_from_modal("settings"), 82.0, 24))
	return card


func _on_hud_from_modal(which: String) -> void:
	var from_intro: bool = current == "intro"
	modal_back = "intro" if from_intro else ""
	if sfx != null:
		sfx.play("click")
	if which == "daily":
		_open("daily")
	elif which == "settings":
		_reset_armed = false
		_open("settings")


func _stage_chip(i: int) -> Control:
	var st: Dictionary = GameData.stages[i]
	var locked: bool = i >= int(GameData.save.get("unlocked", 1))
	var sel: bool = i == intro_sel
	var b := Button.new()
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(120.0, 122.0)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var sbn := _flat(Color(0.17, 0.10, 0.14, 1.0), Color(1.0, 0.886, 0.627, 1.0) if sel else Color(0.84, 0.66, 0.38, 0.4), 20, 3 if sel else 2)
	b.add_theme_stylebox_override("normal", sbn)
	b.add_theme_stylebox_override("hover", sbn)
	b.add_theme_stylebox_override("pressed", sbn)
	b.add_theme_stylebox_override("focus", StyleBoxEmpty.new())
	if locked:
		b.modulate = Color(0.55, 0.52, 0.5, 1.0)
	b.pressed.connect(func(): _on_chip(i, locked))
	var vb := _vbox(2)
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	b.add_child(vb)
	vb.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	vb.add_child(_label(str(i + 1), GameData.font_num, 36, Color("#ffe2a6")))
	var nm := _label(GameData.stage_short_name(st), GameData.font_kr_bold, 16, Color("#c9b08a"))
	nm.clip_text = true
	vb.add_child(nm)
	var sh := _hbox(2)
	sh.alignment = BoxContainer.ALIGNMENT_CENTER
	sh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sh.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var bs: int = GameData.best_stars(str(int(st["id"])))
	for k in range(3):
		var tr := TextureRect.new()
		tr.texture = GameData.tex("res://assets/icons/star.png" if k < bs else "res://assets/icons/star_off.png")
		tr.custom_minimum_size = Vector2(22.0, 22.0)
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sh.add_child(tr)
	vb.add_child(sh)
	return b


func _on_chip(i: int, locked: bool) -> void:
	if sfx != null:
		sfx.play("click")
	if locked:
		if main != null:
			main.show_toast(GameData.t("t_locked"))
		return
	intro_sel = i
	_open("intro")


func _on_intro_start() -> void:
	if sfx != null:
		sfx.play("click")
	hide_all()
	if main != null:
		main.start_stage(intro_sel)


# ───────────────────────── clear ─────────────────────────
func _stat_card(name_txt: String, value_txt: String) -> PanelContainer:
	var p := _panel(_flat(Color(0.063, 0.027, 0.04, 0.6), Color(0.84, 0.66, 0.38, 0.25), 16, 1))
	var sb := _flat(Color(0.063, 0.027, 0.04, 0.6), Color(0.84, 0.66, 0.38, 0.25), 16, 1)
	sb.content_margin_left = 8.0
	sb.content_margin_right = 8.0
	sb.content_margin_top = 8.0
	sb.content_margin_bottom = 8.0
	p.add_theme_stylebox_override("panel", sb)
	p.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var vv := _vbox(2)
	p.add_child(vv)
	vv.add_child(_label(name_txt, GameData.font_kr, 18, Color("#c2aa84")))
	vv.add_child(_label(value_txt, GameData.font_num, 28, Color("#ffe2a6")))
	return p


func _keys_row() -> PanelContainer:
	var p := _panel(_flat(Color(0.063, 0.027, 0.04, 0.55), Color(0.84, 0.66, 0.38, 0.28), 18, 1))
	var sb := _flat(Color(0.063, 0.027, 0.04, 0.55), Color(0.84, 0.66, 0.38, 0.28), 18, 1)
	sb.content_margin_top = 8.0
	sb.content_margin_bottom = 8.0
	sb.content_margin_left = 12.0
	sb.content_margin_right = 12.0
	p.add_theme_stylebox_override("panel", sb)
	var h := _hbox(12)
	h.alignment = BoxContainer.ALIGNMENT_CENTER
	p.add_child(h)
	var keys: int = int(GameData.save.get("keys", 0))
	for i in range(3):
		var on: bool = i < keys
		var pip := _panel(_flat(Color(0.53, 0.39, 0.13, 1.0) if on else Color(0.16, 0.10, 0.12, 1.0), Color(1.0, 0.886, 0.627, 0.95) if on else Color(0.84, 0.66, 0.38, 0.35), 26, 2))
		pip.custom_minimum_size = Vector2(52.0, 52.0)
		var ico := TextureRect.new()
		ico.texture = GameData.tex("res://assets/icons/key.png")
		ico.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		ico.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		ico.custom_minimum_size = Vector2(30.0, 30.0)
		ico.self_modulate = Color(1, 1, 1, 1) if on else Color(0.55, 0.5, 0.42, 0.8)
		ico.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pip.add_child(ico)
		h.add_child(pip)
	var kl := _label(GameData.t("clear_keys", {"n": keys}), GameData.font_kr_bold, 22, Color("#ffe2a6"))
	kl.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	h.add_child(kl)
	return p


func _build_clear() -> Control:
	var run = playfield.run
	var stars: int = int(run["stars"])
	var st: Dictionary = run["stage"]
	var card := _panel(_sb["card"])
	card.custom_minimum_size = Vector2(690.0, 0.0)
	var v := _vbox(12)
	card.add_child(v)
	var head := _hbox(10)
	v.add_child(head)
	head.add_child(_title_label(GameData.t("clear_title"), GameData.font_title, 40, Color("#ffe2a8")))
	head.add_child(_chip("STAGE %d" % int(st["id"])))
	v.add_child(_label(GameData.stage_name(st), GameData.font_serif, 24, Color("#cbb086")))
	# 별 3개
	var sh := _hbox(18)
	sh.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(sh)
	for k in range(3):
		var tr := TextureRect.new()
		tr.texture = GameData.tex("res://assets/icons/star.png" if k < stars else "res://assets/icons/star_off.png")
		tr.custom_minimum_size = Vector2(84.0, 84.0)
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.pivot_offset = Vector2(42.0, 42.0)
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sh.add_child(tr)
		_clear_stars.append(tr)
	var note_key := "star_perfect" if stars >= 3 else ("star_clean" if stars == 2 else "star_clear")
	v.add_child(_label(GameData.t(note_key), GameData.font_kr_bold, 26, Color("#ffe2a6")))
	v.add_child(_label(GameData.t("star_hint"), GameData.font_kr, 17, Color("#b79c78")))
	v.add_child(_keys_row())
	var st_row := _hbox(8)
	v.add_child(st_row)
	st_row.add_child(_stat_card(GameData.t("st_score"), GameData.fmt_num(int(run["score"]))))
	st_row.add_child(_stat_card(GameData.t("st_boxes"), str(int(run["boxes_done"]))))
	st_row.add_child(_stat_card(GameData.t("st_time"), GameData.fmt_time(float(run["elapsed"]))))
	var act := "next"
	var go_text := GameData.t("clear_go_next")
	if int(GameData.save.get("keys", 0)) >= 3:
		act = "unbox"
		go_text = GameData.t("clear_go_box")
	elif int(run["idx"]) >= GameData.stages.size() - 1:
		act = "menu"
		go_text = GameData.t("clear_go_menu")
	v.add_child(_button(go_text, "gold", Color("#3a2109"), func(): _on_clear_go(act)))
	var row := _hbox(10)
	v.add_child(row)
	row.add_child(_button(GameData.t("btn_retry"), "burg", Color("#ffe6c4"), func(): _on_clear_retry()))
	row.add_child(_button(GameData.t("btn_menu"), "leather", Color("#f0dfc0"), func(): _on_clear_menu()))
	return card


func _on_clear_go(act: String) -> void:
	if sfx != null:
		sfx.play("click")
	var idx: int = int(playfield.run["idx"]) if playfield.run != null else 0
	hide_all()
	if act == "unbox":
		start_unbox()
	elif act == "next":
		if main != null:
			main.start_stage(idx + 1)
	else:
		show_intro(mini(int(GameData.save.get("unlocked", 1)) - 1, GameData.stages.size() - 1))


func _on_clear_retry() -> void:
	if sfx != null:
		sfx.play("click")
	var idx: int = int(playfield.run["idx"]) if playfield.run != null else 0
	hide_all()
	if main != null:
		main.start_stage(idx)


func _on_clear_menu() -> void:
	if sfx != null:
		sfx.play("click")
	show_intro(mini(int(GameData.save.get("unlocked", 1)) - 1, GameData.stages.size() - 1))


# ───────────────────────── fail ─────────────────────────
func _build_fail() -> Control:
	var run = playfield.run
	var card := _panel(_sb["card"])
	card.custom_minimum_size = Vector2(690.0, 0.0)
	var v := _vbox(12)
	card.add_child(v)
	v.add_child(_title_label(GameData.t("fail_title"), GameData.font_kr_bold, 36, Color("#ffe2a8")))
	v.add_child(_label(GameData.t("fail_sub"), GameData.font_serif, 22, Color("#cbb086")))
	var sc_v := _vbox(0)
	v.add_child(sc_v)
	sc_v.add_child(_label(GameData.t("st_score"), GameData.font_title, 18, Color("#d8b272")))
	sc_v.add_child(_label(GameData.fmt_num(int(run["score"])), GameData.font_num, 68, Color("#ffe9b8")))
	var st_row := _hbox(8)
	v.add_child(st_row)
	st_row.add_child(_stat_card(GameData.t("st_boxes"), str(int(run["boxes_done"]))))
	st_row.add_child(_stat_card(GameData.t("st_stage"), str(int(run["stage"]["id"]))))
	var can_undo: bool = int(GameData.save["items"].get("undo", 0)) > 0 and _has_undo_snapshot()
	if can_undo:
		v.add_child(_button(GameData.t("btn_undo_use"), "burg", Color("#ffe6c4"), func(): _on_fail_undo()))
	v.add_child(_button(GameData.t("btn_retry"), "gold", Color("#3a2109"), func(): _on_clear_retry()))
	v.add_child(_button(GameData.t("btn_menu"), "leather", Color("#f0dfc0"), func(): _on_clear_menu()))
	return card


func _has_undo_snapshot() -> bool:
	if playfield.run == null:
		return false
	for s in playfield.run["undo_stack"]:
		if s != null:
			return true
	return false


func _on_fail_undo() -> void:
	if sfx != null:
		sfx.play("click")
	if playfield.use_undo():
		if playfield.run != null and str(playfield.run["status"]) == "play":
			hide_all()


# ───────────────────────── shop ─────────────────────────
func _shop_card(icon_tex: Texture2D, icon_txt: String, icon_bg: Color, title_txt: String, desc_txt: String, cost_txt: String, btn_txt: String, btn_cb: Callable, btn_enabled: bool = true, coin_ico: bool = true) -> PanelContainer:
	var p := _panel(_flat(Color(0.16, 0.10, 0.13, 1.0), Color(0.84, 0.66, 0.38, 0.32), 20, 2))
	var sb := _flat(Color(0.16, 0.10, 0.13, 1.0), Color(0.84, 0.66, 0.38, 0.32), 20, 2)
	sb.content_margin_left = 12.0
	sb.content_margin_right = 12.0
	sb.content_margin_top = 10.0
	sb.content_margin_bottom = 10.0
	p.add_theme_stylebox_override("panel", sb)
	var h := _hbox(12)
	p.add_child(h)
	var gp := _panel(_flat(icon_bg, Color(0.91, 0.76, 0.48, 0.6), 18, 2))
	gp.custom_minimum_size = Vector2(72.0, 72.0)
	gp.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	if icon_tex != null:
		var tr := TextureRect.new()
		tr.texture = icon_tex
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		gp.add_child(tr)
	else:
		gp.add_child(_label(icon_txt, GameData.font_title, 22, Color("#ffe3a3")))
	h.add_child(gp)
	var tv := _vbox(2)
	tv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(tv)
	tv.add_child(_label(title_txt, GameData.font_kr_bold, 24, Color("#ffe8ba"), HORIZONTAL_ALIGNMENT_LEFT))
	tv.add_child(_label(desc_txt, GameData.font_kr, 17, Color("#c6ae88"), HORIZONTAL_ALIGNMENT_LEFT, true))
	var rv := _vbox(6)
	rv.alignment = BoxContainer.ALIGNMENT_CENTER
	rv.size_flags_horizontal = Control.SIZE_SHRINK_END
	h.add_child(rv)
	var ch := _hbox(4)
	ch.alignment = BoxContainer.ALIGNMENT_END
	rv.add_child(ch)
	if coin_ico:
		var ci := TextureRect.new()
		ci.texture = GameData.tex("res://assets/icons/coin.png")
		ci.custom_minimum_size = Vector2(24.0, 24.0)
		ci.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		ci.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		ci.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ch.add_child(ci)
	var cl := _label(cost_txt, GameData.font_num, 24, Color("#ffd98e"))
	cl.size_flags_horizontal = Control.SIZE_SHRINK_END
	ch.add_child(cl)
	var mb := _mini_button(btn_txt, btn_cb, btn_enabled)
	mb.size_flags_horizontal = Control.SIZE_SHRINK_END
	rv.add_child(mb)
	return p


func _build_shop() -> Control:
	var card := _panel(_sb["card"])
	card.custom_minimum_size = Vector2(700.0, 0.0)
	var v := _vbox(10)
	card.add_child(v)
	var head := _hbox(10)
	v.add_child(head)
	head.add_child(_title_label(GameData.t("shop_title"), GameData.font_title, 38, Color("#ffe2a8")))
	head.add_child(_chip("%s %s" % [GameData.t("shop_wallet"), GameData.fmt_num(int(GameData.save.get("coins", 0)))]))
	var coins: int = int(GameData.save.get("coins", 0))
	v.add_child(_shop_card(GameData.tex("res://assets/icons/scissors.png"), "", Color(0.54, 0.39, 0.13, 1.0),
		GameData.t("shop_sc_n"), GameData.t("shop_sc_d"), str(int(GameData.ITEM_COST["scissors"])),
		GameData.t("shop_buy"), func(): _buy_item("scissors", int(GameData.ITEM_COST["scissors"]), GameData.t("shop_sc_n")), coins >= int(GameData.ITEM_COST["scissors"])))
	v.add_child(_shop_card(GameData.tex("res://assets/icons/hole.png"), "", Color(0.49, 0.14, 0.21, 1.0),
		GameData.t("shop_hole_n"), GameData.t("shop_hole_d"), str(int(GameData.ITEM_COST["hole"])),
		GameData.t("shop_buy"), func(): _buy_item("hole", int(GameData.ITEM_COST["hole"]), GameData.t("shop_hole_n")), coins >= int(GameData.ITEM_COST["hole"])))
	v.add_child(_shop_card(GameData.tex("res://assets/icons/undo.png"), "", Color(0.49, 0.14, 0.21, 1.0),
		GameData.t("shop_undo_n"), GameData.t("shop_undo_d"), str(int(GameData.ITEM_COST["undo"])),
		GameData.t("shop_buy"), func(): _buy_item("undo", int(GameData.ITEM_COST["undo"]), GameData.t("shop_undo_n")), coins >= int(GameData.ITEM_COST["undo"])))
	v.add_child(_shop_card(GameData.tex("res://assets/icons/ad.png"), "", Color(0.17, 0.35, 0.28, 1.0),
		GameData.t("shop_ad_n"), GameData.t("shop_ad_d"), "+30",
		GameData.t("shop_watch"), func(): _on_ad_pressed(), true, false))
	# 인앱 상품 (StoreAdapter)
	v.add_child(_label(GameData.t("shop_pack_title"), GameData.font_kr_bold, 24, Color("#ffe2a8"), HORIZONTAL_ALIGNMENT_LEFT))
	var iap := [["com.stitchedno0.buttonjam.coins120", "shop_coin_n", "shop_coin_d", "res://assets/icons/coin.png"],
		["com.stitchedno0.buttonjam.scissors5", "shop_sc_n5", "shop_sc_d5", "res://assets/icons/scissors.png"]]
	for row in iap:
		var pid := str(row[0])
		var pname_key := str(row[1])
		var pdesc_key := str(row[2])
		var picon := str(row[3])
		var price := "—"
		if store != null:
			price = store.get_price_text(pid)
		var pname: String = GameData.t(pname_key)
		v.add_child(_shop_card(GameData.tex(picon), "", Color(0.30, 0.22, 0.46, 1.0),
			pname, GameData.t(pdesc_key), price,
			GameData.t("shop_buy"), func(): _on_iap_pressed(pid, pname), true, false))
	if store != null and store.is_test():
		v.add_child(_label(GameData.t("shop_test"), GameData.font_kr, 17, Color("#b79c78")))
	v.add_child(_button(GameData.t("btn_close"), "leather", Color("#f0dfc0"), func(): _close_or_back()))
	return card


func _buy_item(item: String, cost: int, nm: String) -> void:
	if sfx != null:
		sfx.play("click")
	if int(GameData.save.get("coins", 0)) < cost:
		if main != null:
			main.show_toast(GameData.t("t_need_coins"))
		return
	GameData.save["coins"] = int(GameData.save["coins"]) - cost
	GameData.save["items"][item] = int(GameData.save["items"].get(item, 0)) + 1
	GameData.save_now()
	if sfx != null:
		sfx.play("buy")
	if main != null:
		main.show_toast(GameData.t("t_bought", {"item": nm}))
	_open("shop")


func _on_ad_pressed() -> void:
	if sfx != null:
		sfx.play("click")
	if store == null:
		return
	if main != null:
		main.show_toast(GameData.t("t_ad_wait"))
	store.ad_finished.connect(_on_ad_done, CONNECT_ONE_SHOT)
	store.show_rewarded_ad()


func _on_ad_done(ok: bool) -> void:
	if not ok:
		return
	if sfx != null:
		sfx.play("buy")
	if main != null:
		main.show_toast(GameData.t("t_ad"))
	if current == "shop":
		_open("shop")


func _on_iap_pressed(pid: String, nm: String) -> void:
	if sfx != null:
		sfx.play("click")
	if store == null:
		return
	store.purchase_finished.connect(_on_iap_done.bind(nm), CONNECT_ONE_SHOT)
	store.buy(pid)


func _on_iap_done(_pid: String, ok: bool, nm: String) -> void:
	if not ok:
		if main != null:
			main.show_toast(GameData.t("t_need_coins"))
		return
	if sfx != null:
		sfx.play("buy")
	if main != null:
		main.show_toast(GameData.t("t_store_done", {"item": nm}))
	if current == "shop":
		_open("shop")


func _close_or_back() -> void:
	if sfx != null:
		sfx.play("click")
	if modal_back == "intro":
		modal_back = ""
		_open("intro")
	else:
		hide_all()


# ───────────────────────── codex ─────────────────────────
func _build_codex() -> Control:
	var card := _panel(_sb["card"])
	card.custom_minimum_size = Vector2(700.0, 0.0)
	var v := _vbox(10)
	card.add_child(v)
	var head := _hbox(10)
	v.add_child(head)
	head.add_child(_title_label(GameData.t("codex_title"), GameData.font_title, 38, Color("#ffe2a8")))
	head.add_child(_chip("%d / %d" % [GameData.save.get("plushies", []).size(), maxi(1, GameData.chars.size())]))
	v.add_child(_label(GameData.t("codex_sub"), GameData.font_serif, 21, Color("#cbb086")))
	v.add_child(_keys_row())
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_child(grid)
	var detail := _panel(_flat(Color(0.063, 0.027, 0.04, 0.62), Color(0.84, 0.66, 0.38, 0.25), 16, 1))
	var dsb := _flat(Color(0.063, 0.027, 0.04, 0.62), Color(0.84, 0.66, 0.38, 0.25), 16, 1)
	dsb.content_margin_left = 14.0
	dsb.content_margin_right = 14.0
	dsb.content_margin_top = 12.0
	dsb.content_margin_bottom = 12.0
	detail.add_theme_stylebox_override("panel", dsb)
	_codex_detail = _label(GameData.t("codex_locked_t"), GameData.font_kr, 20, Color("#dcc6a0"), HORIZONTAL_ALIGNMENT_CENTER, true)
	_codex_detail.custom_minimum_size = Vector2(0.0, 54.0)
	detail.add_child(_codex_detail)
	v.add_child(detail)
	for i in range(GameData.chars.size()):
		var c: Dictionary = GameData.chars[i]
		var got: bool = GameData.save.get("plushies", []).has(c["id"])
		var cell := Button.new()
		cell.focus_mode = Control.FOCUS_NONE
		cell.custom_minimum_size = Vector2(206.0, 152.0)
		cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var csb := _flat(Color(0.17, 0.10, 0.14, 1.0), Color(0.94, 0.78, 0.51, 0.75) if got else Color(0.84, 0.66, 0.38, 0.30), 18, 2)
		cell.add_theme_stylebox_override("normal", csb)
		cell.add_theme_stylebox_override("hover", csb)
		cell.add_theme_stylebox_override("pressed", csb)
		cell.add_theme_stylebox_override("focus", StyleBoxEmpty.new())
		cell.pressed.connect(func(): _on_codex_cell(i))
		var cv := _vbox(2)
		cv.mouse_filter = Control.MOUSE_FILTER_IGNORE
		cell.add_child(cv)
		cv.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		var art := TextureRect.new()
		art.texture = GameData.tex("res://" + str(c["file"]))
		art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		art.custom_minimum_size = Vector2(0.0, 96.0)
		art.size_flags_vertical = Control.SIZE_EXPAND_FILL
		art.mouse_filter = Control.MOUSE_FILTER_IGNORE
		if not got:
			art.self_modulate = Color(0.0, 0.0, 0.0, 0.96)
		cv.add_child(art)
		var nm := str(c.get("en", "")) if GameData.lang_code() == "en" else str(c.get("ko", ""))
		var nl := _label(nm if got else "???", GameData.font_kr_bold if got else GameData.font_title, 20, Color("#f4e1bb") if got else Color("#d8ac5e"))
		cv.add_child(nl)
		grid.add_child(cell)
	# 첫 칸 상세 채우기
	_on_codex_cell(-1)
	v.add_child(_button(GameData.t("btn_close"), "leather", Color("#f0dfc0"), func(): _close_or_back()))
	return card


func _on_codex_cell(i: int) -> void:
	if sfx != null:
		sfx.play("click")
	if _codex_detail == null:
		return
	var idx := i
	if idx < 0:
		idx = 0
	if idx >= GameData.chars.size():
		return
	var c: Dictionary = GameData.chars[idx]
	var got: bool = GameData.save.get("plushies", []).has(c["id"])
	if got:
		var nm := str(c.get("en", "")) if GameData.lang_code() == "en" else str(c.get("ko", ""))
		var tag_d: Dictionary = c.get("tag", {})
		var tg := str(tag_d.get("en", tag_d.get("ko", ""))) if GameData.lang_code() == "en" else str(tag_d.get("ko", ""))
		_codex_detail.text = GameData.t("codex_got_t", {"name": nm, "tag": tg})
	else:
		_codex_detail.text = GameData.t("codex_locked_t")


# ───────────────────────── daily (7일 출석 + 일일 미션) ─────────────────────────
func _build_daily() -> Control:
	GameData.ensure_daily()
	var card := _panel(_sb["card"])
	card.custom_minimum_size = Vector2(704.0, 0.0)
	var v := _vbox(10)
	card.add_child(v)
	var head := _hbox(10)
	v.add_child(head)
	head.add_child(_title_label(GameData.t("daily_title"), GameData.font_kr_bold, 40, Color("#ffe2a8")))
	head.add_child(_chip("%d/3" % _missions_claimed_count()))
	v.add_child(_label(GameData.t("daily_sub"), GameData.font_kr, 18, Color("#cbb086"), HORIZONTAL_ALIGNMENT_CENTER, true))

	# ── 7일 출석부 ──
	var ck_head := _hbox(8)
	v.add_child(ck_head)
	ck_head.add_child(_label(GameData.t("daily_checkin_title"), GameData.font_kr_bold, 26, Color("#ffe2a8"), HORIZONTAL_ALIGNMENT_LEFT))
	var claimed_today: bool = GameData.checkin_claimed_today()
	var cur_day: int = GameData.checkin_next_day()
	var row := _hbox(6)
	v.add_child(row)
	for d in range(1, 8):
		var is_today: bool = d == cur_day
		var is_done: bool = claimed_today and d <= cur_day
		var is_passed: bool = (not claimed_today) and cur_day > 1 and d < cur_day
		var fill := Color(0.54, 0.39, 0.13, 1.0) if is_done else (Color(0.36, 0.22, 0.10, 1.0) if is_today else Color(0.14, 0.09, 0.11, 1.0))
		var bord := Color(1.0, 0.886, 0.627, 0.95) if is_today else Color(0.84, 0.66, 0.38, 0.32)
		var dp := _panel(_flat(fill, bord, 14, 2 if is_today else 1))
		var dsb := _flat(fill, bord, 14, 2 if is_today else 1)
		dsb.content_margin_left = 2.0
		dsb.content_margin_right = 2.0
		dsb.content_margin_top = 8.0
		dsb.content_margin_bottom = 8.0
		dp.add_theme_stylebox_override("panel", dsb)
		dp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if not is_today and not is_done and not is_passed:
			dp.modulate = Color(0.72, 0.68, 0.64, 1.0)
		var dv := _vbox(2)
		dp.add_child(dv)
		dv.add_child(_label(GameData.t("daily_day", {"n": d}), GameData.font_num, 22, Color("#ffe2a6") if (is_today or is_done) else Color("#b79c78")))
		var rtxt: String = _reward_short(GameData.CHECKIN_REWARDS[d - 1])
		var rl := _label(rtxt, GameData.font_kr_bold, 14, Color("#f0dfc0") if (is_today or is_done) else Color("#8f7c62"), HORIZONTAL_ALIGNMENT_CENTER, true)
		dv.add_child(rl)
		row.add_child(dp)
	var claim_btn: Button
	if claimed_today:
		claim_btn = _button(GameData.t("daily_claimed"), "gold", Color("#3a2109"), Callable(), 80.0)
		claim_btn.disabled = true
	else:
		claim_btn = _button(GameData.t("daily_claim"), "gold", Color("#3a2109"), func(): _on_claim_checkin(), 80.0)
	v.add_child(claim_btn)

	# ── 일일 미션 3종 ──
	v.add_child(_label(GameData.t("daily_missions_title"), GameData.font_kr_bold, 26, Color("#ffe2a8"), HORIZONTAL_ALIGNMENT_LEFT))
	for i in range(GameData.DAILY_MISSIONS.size()):
		var m: Dictionary = GameData.DAILY_MISSIONS[i]
		var prog: int = mini(GameData.mission_progress(i), int(m["target"]))
		var target: int = int(m["target"])
		var claimed: bool = GameData.mission_claimed(i)
		var ready: bool = GameData.mission_ready(i) and not claimed
		var mp := _panel(_flat(Color(0.16, 0.10, 0.13, 1.0), Color(0.94, 0.78, 0.51, 0.7) if ready else Color(0.84, 0.66, 0.38, 0.3), 18, 2 if ready else 1))
		var msb := _flat(Color(0.16, 0.10, 0.13, 1.0), Color(0.94, 0.78, 0.51, 0.7) if ready else Color(0.84, 0.66, 0.38, 0.3), 18, 2 if ready else 1)
		msb.content_margin_left = 14.0
		msb.content_margin_right = 14.0
		msb.content_margin_top = 10.0
		msb.content_margin_bottom = 10.0
		mp.add_theme_stylebox_override("panel", msb)
		var mh := _hbox(10)
		mp.add_child(mh)
		var tv := _vbox(2)
		tv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		mh.add_child(tv)
		tv.add_child(_label(GameData.t(str(m["i18n"])), GameData.font_kr_bold, 24, Color("#ffe8ba"), HORIZONTAL_ALIGNMENT_LEFT))
		var rw_txt: String = GameData.reward_text(GameData.mission_reward(i))
		tv.add_child(_label("%s  ·  %s" % [GameData.t("daily_progress", {"a": prog, "b": target}), rw_txt], GameData.font_kr, 18, Color("#c6ae88"), HORIZONTAL_ALIGNMENT_LEFT))
		# 진행 바
		var bar_holder := Control.new()
		bar_holder.custom_minimum_size = Vector2(0.0, 16.0)
		bar_holder.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bar_holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tv.add_child(bar_holder)
		var ratio: float = float(prog) / float(maxi(1, target))
		var fill_bar := ColorRect.new()
		fill_bar.color = Color("#e8c27a") if not claimed else Color(0.55, 0.48, 0.36, 1.0)
		fill_bar.position = Vector2(0.0, 2.0)
		fill_bar.size = Vector2(maxf(8.0, 560.0 * ratio), 14.0)
		fill_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var bg_bar := ColorRect.new()
		bg_bar.color = Color(0.07, 0.04, 0.05, 0.9)
		bg_bar.position = Vector2.ZERO
		bg_bar.size = Vector2(560.0, 18.0)
		bg_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
		bar_holder.add_child(bg_bar)
		bar_holder.add_child(fill_bar)
		var mi := i
		if claimed:
			mh.add_child(_mini_button(GameData.t("daily_claimed_btn"), Callable(), false))
		elif ready:
			mh.add_child(_mini_button(GameData.t("daily_claim_btn"), func(): _on_claim_mission(mi), true))
		else:
			mh.add_child(_mini_button("%d/%d" % [prog, target], Callable(), false))
		v.add_child(mp)

	# ── 완주 보너스 ──
	var bonus_done: bool = GameData.bonus_claimed()
	var bonus_ready: bool = GameData.all_missions_claimed() and not bonus_done
	var bp := _panel(_flat(Color(0.36, 0.22, 0.08, 1.0) if bonus_ready else Color(0.16, 0.10, 0.13, 1.0), Color(1.0, 0.886, 0.627, 0.9) if bonus_ready else Color(0.84, 0.66, 0.38, 0.3), 18, 2 if bonus_ready else 1))
	var bsb2 := _flat(Color(0.36, 0.22, 0.08, 1.0) if bonus_ready else Color(0.16, 0.10, 0.13, 1.0), Color(1.0, 0.886, 0.627, 0.9) if bonus_ready else Color(0.84, 0.66, 0.38, 0.3), 18, 2 if bonus_ready else 1)
	bsb2.content_margin_left = 14.0
	bsb2.content_margin_right = 14.0
	bsb2.content_margin_top = 10.0
	bsb2.content_margin_bottom = 10.0
	bp.add_theme_stylebox_override("panel", bsb2)
	var bh := _hbox(10)
	bp.add_child(bh)
	var btv := _vbox(2)
	btv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bh.add_child(btv)
	btv.add_child(_label(GameData.t("daily_bonus_title"), GameData.font_kr_bold, 24, Color("#ffe8ba"), HORIZONTAL_ALIGNMENT_LEFT))
	btv.add_child(_label(GameData.t("daily_bonus_desc"), GameData.font_kr, 18, Color("#c6ae88"), HORIZONTAL_ALIGNMENT_LEFT))
	if bonus_done:
		bh.add_child(_mini_button(GameData.t("daily_claimed_btn"), Callable(), false))
	elif bonus_ready:
		bh.add_child(_mini_button(GameData.t("daily_claim_btn"), func(): _on_claim_bonus(), true))
	else:
		bh.add_child(_mini_button("%d/3" % _missions_claimed_count(), Callable(), false))
	v.add_child(bp)
	v.add_child(_button(GameData.t("btn_close"), "leather", Color("#f0dfc0"), func(): _close_or_back()))
	return card


func _missions_claimed_count() -> int:
	var n := 0
	for i in range(GameData.DAILY_MISSIONS.size()):
		if GameData.mission_claimed(i):
			n += 1
	return n


func _reward_short(rw: Dictionary) -> String:
	var parts: Array = []
	if rw.has("coins"):
		parts.append("+%d" % int(rw["coins"]))
	if rw.has("item"):
		parts.append("%s+%d" % [GameData.item_name(str(rw["item"])), int(rw.get("n", 1))])
	return "\n".join(PackedStringArray(parts))


func _on_claim_checkin() -> void:
	if sfx != null:
		sfx.play("click")
	var day: int = GameData.claim_checkin()
	if day > 0:
		if sfx != null:
			sfx.play("key")
		if main != null:
			main.show_toast(GameData.t("checkin_got", {"r": GameData.reward_text(GameData.CHECKIN_REWARDS[day - 1])}), true)
	_open("daily")


func _on_claim_mission(i: int) -> void:
	if sfx != null:
		sfx.play("click")
	if GameData.claim_mission(i):
		if sfx != null:
			sfx.play("buy")
		if main != null:
			main.show_toast(GameData.reward_text(GameData.mission_reward(i)))
	_open("daily")


func _on_claim_bonus() -> void:
	if sfx != null:
		sfx.play("click")
	if GameData.claim_daily_bonus():
		if sfx != null:
			sfx.play("unbox")
		if main != null:
			main.show_toast(GameData.reward_text(GameData.DAILY_BONUS), true)
	_open("daily")


# ───────────────────────── settings ─────────────────────────
func _setting_row(icon_path: String, title_txt: String, desc_txt: String, btn_txt: String, cb: Callable) -> PanelContainer:
	var p := _panel(_flat(Color(0.16, 0.10, 0.13, 1.0), Color(0.84, 0.66, 0.38, 0.32), 20, 2))
	var sb := _flat(Color(0.16, 0.10, 0.13, 1.0), Color(0.84, 0.66, 0.38, 0.32), 20, 2)
	sb.content_margin_left = 14.0
	sb.content_margin_right = 14.0
	sb.content_margin_top = 12.0
	sb.content_margin_bottom = 12.0
	p.add_theme_stylebox_override("panel", sb)
	var h := _hbox(14)
	p.add_child(h)
	var ico := TextureRect.new()
	ico.texture = GameData.tex(icon_path)
	ico.custom_minimum_size = Vector2(46.0, 46.0)
	ico.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ico.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ico.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	ico.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.add_child(ico)
	var tv := _vbox(2)
	tv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(tv)
	tv.add_child(_label(title_txt, GameData.font_kr_bold, 25, Color("#ffe8ba"), HORIZONTAL_ALIGNMENT_LEFT))
	tv.add_child(_label(desc_txt, GameData.font_kr, 17, Color("#c6ae88"), HORIZONTAL_ALIGNMENT_LEFT))
	var b := _mini_button(btn_txt, cb, true, 150.0)
	b.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	h.add_child(b)
	return p


func _build_settings() -> Control:
	var card := _panel(_sb["card"])
	card.custom_minimum_size = Vector2(690.0, 0.0)
	var v := _vbox(12)
	card.add_child(v)
	v.add_child(_title_label(GameData.t("set_title"), GameData.font_kr_bold, 42, Color("#ffe2a8")))
	v.add_child(_label(GameData.t("set_sub"), GameData.font_title, 20, Color("#cbb086")))
	var sfx_on: bool = not bool(GameData.save.get("muted", false))
	v.add_child(_setting_row("res://assets/icons/sound.png" if sfx_on else "res://assets/icons/mute.png",
		GameData.t("set_sfx"), GameData.t("set_sfx_d"), GameData.t("set_on") if sfx_on else GameData.t("set_off"),
		func(): _toggle_muted()))
	var hap_on: bool = bool(GameData.save.get("haptic", true))
	v.add_child(_setting_row("res://assets/icons/haptic.png",
		GameData.t("set_haptic"), GameData.t("set_haptic_d"), GameData.t("set_on") if hap_on else GameData.t("set_off"),
		func(): _toggle_haptic()))
	v.add_child(_setting_row("res://assets/icons/globe.png",
		GameData.t("set_lang"), GameData.t("set_lang_d"), "KO ⇄ EN",
		func(): _toggle_lang()))
	v.add_child(_label(GameData.t("set_reset_d"), GameData.font_kr, 17, Color("#c6ae88")))
	var rtxt: String = GameData.t("set_reset_confirm") if _reset_armed else GameData.t("set_reset")
	v.add_child(_button(rtxt, "burg", Color("#ffe6c4"), func(): _on_reset_pressed()))
	v.add_child(_button(GameData.t("btn_close"), "leather", Color("#f0dfc0"), func(): _close_or_back()))
	return card


func _toggle_muted() -> void:
	GameData.save["muted"] = not bool(GameData.save.get("muted", false))
	GameData.save_now()
	if sfx != null:
		sfx.play("click")
	_open("settings")


func _toggle_haptic() -> void:
	GameData.save["haptic"] = not bool(GameData.save.get("haptic", true))
	GameData.save_now()
	if sfx != null:
		sfx.play("click")
		sfx.vibrate(30)
	_open("settings")


func _toggle_lang() -> void:
	GameData.save["lang"] = "en" if GameData.lang_code() == "ko" else "ko"
	GameData.save_now()
	if sfx != null:
		sfx.play("click")
	if main != null:
		main.on_language_changed()
	_open("settings")


func _on_reset_pressed() -> void:
	if sfx != null:
		sfx.play("click")
	if not _reset_armed:
		_reset_armed = true
		_open("settings")
		return
	_reset_armed = false
	GameData.reset_save()
	if main != null:
		main.on_save_reset()
	hide_all()
	if main != null:
		main.show_toast(GameData.t("set_reset_done"))
		main.show_intro()


# ───────────────────────── unbox ─────────────────────────
func start_unbox() -> void:
	var pool0: Array = []
	for c in GameData.chars:
		if not GameData.save.get("plushies", []).has(c["id"]):
			pool0.append(c)
	var pool: Array = pool0 if pool0.size() > 0 else GameData.chars
	var pick: Dictionary = {}
	if pool.size() > 0:
		pick = pool[randi() % pool.size()]
	var is_new: bool = not pick.is_empty() and not GameData.save.get("plushies", []).has(pick["id"])
	GameData.save["keys"] = 0
	GameData.save_now()
	_open("unbox")
	var tex: Texture2D = null
	if not pick.is_empty():
		tex = GameData.tex("res://" + str(pick["file"]))
	_unbox_panel.setup(pick, tex, is_new)
	if pick.is_empty():
		return
	var tm1 := get_tree().create_timer(0.7)
	tm1.timeout.connect(func():
		if current != "unbox" or not is_instance_valid(_unbox_panel):
			return
		_unbox_panel.set_phase("shake")
		if sfx != null:
			sfx.play("wobble")
			sfx.vibrate(35))
	var tm2 := get_tree().create_timer(1.85)
	tm2.timeout.connect(func():
		if current != "unbox" or not is_instance_valid(_unbox_panel):
			return
		_unbox_panel.set_phase("reveal")
		if is_new:
			GameData.save["plushies"].append(pick["id"])
			GameData.save_now()
		if sfx != null:
			sfx.play("unbox"))


func _on_unbox_continue() -> void:
	if sfx != null:
		sfx.play("click")
	var idx: int = int(playfield.run["idx"]) if playfield.run != null else 0
	hide_all()
	if idx < GameData.stages.size() - 1:
		if main != null:
			main.start_stage(idx + 1)
	else:
		show_intro(GameData.stages.size() - 1)
