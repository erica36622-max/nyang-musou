extends Control
## UnboxPanel.gd — ??? 봉인 상자 언박싱 (STITCHED NO.0 인형 11종은 여기서만 보인다!)
##  · 양피지 패널 · 흔들리는 선물 상자 → 봉인 해제(빛살·글로우·인형 팝) → 색종이
##  · 인형 노출 0% 규칙: 이 패널과 도감(Modals) 밖에서는 인형 텍스처가 게임판에 절대 나오지 않는다.

signal continue_pressed

const PW_PANEL := 640.0
const PH_PANEL := 1150.0

var phase := "sealed"          # sealed | shake | reveal
var char: Dictionary = {}
var char_tex: Texture2D = null
var char_new := false
var status_text := ""
var _t0 := 0
var _phase_t0 := 0
var _btn: Button
var _sb_parch: StyleBoxTexture
var _sb_gold: StyleBoxTexture
var _confetti: Array = []
var _glow_tex: Texture2D
var _cf_tex: Texture2D


func _ready() -> void:
	custom_minimum_size = Vector2(PW_PANEL, PH_PANEL)
	mouse_filter = Control.MOUSE_FILTER_STOP
	_glow_tex = GameData.tex("res://assets/fx/glow.png")
	_cf_tex = GameData.tex("res://assets/fx/confetti.png")
	_sb_parch = StyleBoxTexture.new()
	_sb_parch.texture = GameData.tex("res://assets/ui/panel_order_parchment.png")
	_sb_parch.texture_margin_left = 96.0
	_sb_parch.texture_margin_right = 96.0
	_sb_parch.texture_margin_top = 96.0
	_sb_parch.texture_margin_bottom = 96.0
	_sb_parch.axis_stretch_horizontal = StyleBoxTexture.AXIS_STRETCH_MODE_STRETCH
	_sb_parch.axis_stretch_vertical = StyleBoxTexture.AXIS_STRETCH_MODE_STRETCH
	_sb_gold = StyleBoxTexture.new()
	_sb_gold.texture = GameData.tex("res://assets/ui/btn_gold_pearl.png")
	_sb_gold.texture_margin_left = 130.0
	_sb_gold.texture_margin_right = 130.0
	_sb_gold.texture_margin_top = 70.0
	_sb_gold.texture_margin_bottom = 70.0
	_sb_gold.axis_stretch_horizontal = StyleBoxTexture.AXIS_STRETCH_MODE_STRETCH
	_sb_gold.axis_stretch_vertical = StyleBoxTexture.AXIS_STRETCH_MODE_STRETCH
	_btn = Button.new()
	_btn.text = ""
	_btn.focus_mode = Control.FOCUS_NONE
	_btn.add_theme_stylebox_override("normal", _sb_gold)
	_btn.add_theme_stylebox_override("hover", _sb_gold)
	_btn.add_theme_stylebox_override("pressed", _sb_gold)
	_btn.add_theme_stylebox_override("disabled", _sb_gold)
	_btn.add_theme_stylebox_override("focus", StyleBoxEmpty.new())
	_btn.add_theme_font_override("font", GameData.font_kr_bold)
	_btn.add_theme_font_size_override("font_size", 32)
	for cn in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		_btn.add_theme_color_override(cn, Color("#3a2109"))
	_btn.add_theme_color_override("font_disabled_color", Color(0.23, 0.13, 0.04, 0.55))
	_btn.anchor_left = 0.5
	_btn.anchor_right = 0.5
	_btn.anchor_top = 1.0
	_btn.anchor_bottom = 1.0
	_btn.offset_left = -240.0
	_btn.offset_right = 240.0
	_btn.offset_top = -168.0
	_btn.offset_bottom = -92.0
	_btn.pressed.connect(func(): continue_pressed.emit())
	add_child(_btn)
	_t0 = Time.get_ticks_msec()
	_phase_t0 = _t0


func setup(c: Dictionary, c_tex: Texture2D, is_new: bool) -> void:
	char = c
	char_tex = c_tex
	char_new = is_new
	phase = "sealed"
	status_text = GameData.t("unbox_s1")
	_confetti = []
	_t0 = Time.get_ticks_msec()
	_phase_t0 = _t0
	_btn.disabled = true
	_btn.text = GameData.t("btn_continue")
	if c.is_empty():
		status_text = GameData.t("unbox_s2")
		_btn.disabled = false
	queue_redraw()


func set_phase(p: String) -> void:
	phase = p
	_phase_t0 = Time.get_ticks_msec()
	if p == "reveal":
		status_text = GameData.t("unbox_s2") + " " + GameData.t("unbox_new") if char_new else GameData.t("unbox_dupe")
		_btn.disabled = false
		_spawn_confetti()
	queue_redraw()


func _spawn_confetti() -> void:
	_confetti = []
	var cols := [Color("#e8c27a"), Color("#d4536b"), Color("#7fd0c0"), Color("#f4e1bb"), Color("#b06fd8"), Color("#ffb14a")]
	for i in range(34):
		_confetti.append({
			"x": randf_range(30.0, PW_PANEL - 30.0), "y0": randf_range(-60.0, -10.0),
			"col": cols[i % cols.size()], "delay": randf_range(0.0, 0.5), "dur": randf_range(1.5, 2.3),
			"rot0": randf_range(-1.5, 1.5), "spin": randf_range(-9.0, 9.0), "size": randf_range(16.0, 26.0),
		})


func _process(_delta: float) -> void:
	if is_visible_in_tree():
		queue_redraw()


func _draw() -> void:
	var now := Time.get_ticks_msec()
	# 패널 배경(양피지)
	if _sb_parch.texture != null:
		draw_style_box(_sb_parch, Rect2(Vector2.ZERO, size))
	var f_title: Font = GameData.font_title
	var f_kr_b: Font = GameData.font_kr_bold
	var f_kr: Font = GameData.font_kr
	var w := size.x
	# 타이틀
	draw_string(f_kr_b, Vector2(0.0, 118.0), GameData.t("unbox_title"), HORIZONTAL_ALIGNMENT_CENTER, w, 44, Color("#5a1c12"))
	draw_string(f_title, Vector2(0.0, 166.0), "STITCHED NO.0", HORIZONTAL_ALIGNMENT_CENTER, w, 24, Color("#8a5a34"))

	var cx := w * 0.5
	var cy := 470.0
	if phase == "sealed" or phase == "shake":
		var since := float(now - _phase_t0) / 1000.0
		if phase == "shake":
			# 뒤 글로우 펄스
			if _glow_tex != null:
				var gp := 0.5 + 0.5 * sin(since * 9.0)
				draw_texture_rect(_glow_tex, Rect2(cx - 230.0, cy - 210.0, 460.0, 420.0), false, Color(1.0, 0.82, 0.45, 0.30 + 0.25 * gp))
			var rot := sin(since * 16.0) * 0.09 * clampf(1.2 - since * 0.3, 0.0, 1.0)
			var dy := absf(sin(since * 9.0)) * -10.0
			_draw_gift(Vector2(cx, cy + dy), rot, f_title)
		else:
			_draw_gift(Vector2(cx, cy), 0.0, f_title)
	else:
		var since2 := float(now - _phase_t0) / 1000.0
		# 빛살
		var rot2 := since2 * 0.35
		for i in range(24):
			var a0 := rot2 + float(i) * TAU / 24.0
			var a1 := a0 + 0.13
			var al := 0.20 if i % 2 == 0 else 0.10
			draw_colored_polygon(PackedVector2Array([
				Vector2(cx, cy),
				Vector2(cx + cos(a0) * 330.0, cy + sin(a0) * 330.0),
				Vector2(cx + cos(a1) * 330.0, cy + sin(a1) * 330.0),
			]), Color(1.0, 0.82, 0.46, al))
		if _glow_tex != null:
			draw_texture_rect(_glow_tex, Rect2(cx - 210.0, cy - 210.0, 420.0, 420.0), false, Color(1.0, 0.90, 0.62, 0.85))
		# 인형 팝 (TRANS_BACK 감각의 오버슈트)
		var p := clampf((float(now - _phase_t0)) / 650.0, 0.0, 1.0)
		var e := _ease_out_back(p)
		var sz: float = 310.0 * maxf(0.01, e)
		if char_tex != null:
			draw_texture_rect(char_tex, Rect2(cx - sz * 0.5, cy - 170.0 - sz * 0.5 + 170.0, sz, sz), false)
		var name_txt := str(char.get("en", "")) if GameData.lang_code() == "en" else str(char.get("ko", ""))
		var en_txt := str(char.get("en", ""))
		var tag_d: Dictionary = char.get("tag", {})
		var tag_txt := str(tag_d.get("en", tag_d.get("ko", ""))) if GameData.lang_code() == "en" else str(tag_d.get("ko", ""))
		draw_string(f_kr_b, Vector2(0.0, cy + 225.0), name_txt, HORIZONTAL_ALIGNMENT_CENTER, w, 46, Color("#4a150c"))
		draw_string(f_title, Vector2(0.0, cy + 266.0), en_txt, HORIZONTAL_ALIGNMENT_CENTER, w, 22, Color("#8a5326"))
		draw_multiline_string(f_kr, Vector2(48.0, cy + 304.0), tag_txt, HORIZONTAL_ALIGNMENT_CENTER, w - 96.0, 23, 3, Color("#5c3a22"))
		draw_string(f_title, Vector2(0.0, cy + 404.0), GameData.t("unbox_reg"), HORIZONTAL_ALIGNMENT_CENTER, w, 21, Color("#9a5a16"))

	# 상태 문구
	draw_string(f_kr, Vector2(0.0, size.y - 205.0), status_text, HORIZONTAL_ALIGNMENT_CENTER, w, 24, Color("#6d4424"))

	# 색종이
	for cf in _confetti:
		var t := (float(now - _phase_t0) / 1000.0 - float(cf["delay"])) / float(cf["dur"])
		if t < 0.0 or t > 1.0:
			continue
		var y: float = float(cf["y0"]) + 1050.0 * t
		var x: float = float(cf["x"]) + sin(t * 9.0 + float(cf["rot0"])) * 22.0
		var rot3: float = float(cf["rot0"]) + t * float(cf["spin"])
		var csz: float = float(cf["size"])
		draw_set_transform(Vector2(x, y), rot3, Vector2.ONE)
		if _cf_tex != null:
			draw_texture_rect(_cf_tex, Rect2(-csz * 0.25, -csz * 0.5, csz * 0.5, csz), false, Color(cf["col"], 1.0))
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _ease_out_back(p: float) -> float:
	var c1 := 1.70158
	var c3 := c1 + 1.0
	var x := p - 1.0
	return 1.0 + c3 * x * x * x + c1 * x * x


func _draw_gift(c: Vector2, rot: float, f_title: Font) -> void:
	draw_set_transform(c, rot, Vector2.ONE)
	var body := Rect2(-84.0, -22.0, 168.0, 122.0)
	var sb_body := StyleBoxFlat.new()
	sb_body.bg_color = Color("#7a1c31")
	sb_body.border_color = Color("#d9b06a")
	sb_body.set_border_width_all(4)
	sb_body.set_corner_radius_all(10)
	draw_style_box(sb_body, body)
	var lid := Rect2(-92.0, -62.0, 184.0, 42.0)
	var sb_lid := StyleBoxFlat.new()
	sb_lid.bg_color = Color("#982a41")
	sb_lid.border_color = Color("#e8c27a")
	sb_lid.set_border_width_all(4)
	sb_lid.set_corner_radius_all(9)
	draw_style_box(sb_lid, lid)
	# 리본 (세로) + 리본 가로 하이라이트
	draw_rect(Rect2(-11.0, -62.0, 22.0, 162.0), Color("#e8c27a"))
	draw_rect(Rect2(-11.0, -62.0, 6.0, 162.0), Color(1.0, 0.92, 0.70, 0.55))
	# 리본 나비
	draw_arc(Vector2(-20.0, -68.0), 22.0, 0.2, 3.0, 16, Color("#e8c27a"), 8.0, true)
	draw_arc(Vector2(20.0, -68.0), 22.0, 0.14, 2.94, 16, Color("#e8c27a"), 8.0, true)
	draw_string(f_title, Vector2(-40.0, 70.0), "?", HORIZONTAL_ALIGNMENT_CENTER, 80.0, 92, Color("#f6d693"))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
