class_name Ui
extends RefCounted
## Ui.gd — 공용 UI 빌더.
## 규칙: 9-slice StyleBoxTexture 로 글자를 조이는 방식 금지.
##   · 모든 버튼은 완성 이미지(TextureButton, 고정 비율) + 그 위에 얹는 별도 Label.
##   · 주요 버튼 최소 높이 72px, 보조 버튼 최소 높이 56px.
##   · 좌표는 720×1280 디자인 px 절대 배치.

const CREAM := Color("#f7e6c4")
const CREAM_DIM := Color("#d7bd90")
const GOLD := Color("#e8c27a")
const GOLD_DEEP := Color("#c79a55")
const BURGUNDY := Color("#5a1424")
const DARK := Color("#21100b")
const OUTLINE := Color(0.10, 0.045, 0.02, 0.92)


static func lbl(parent: Node, text: String, x: float, y: float, w: float, h: float, size: int, color: Color = CREAM, font: Font = null, align: int = HORIZONTAL_ALIGNMENT_CENTER, outline: int = 0, outline_col: Color = OUTLINE) -> Label:
	var l := Label.new()
	l.text = text
	var f: Font = font
	if f == null:
		f = GameData.font_kr_bold
	if f != null:
		l.add_theme_font_override("font", f)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	if outline > 0:
		l.add_theme_color_override("font_outline_color", outline_col)
		l.add_theme_constant_override("outline_size", outline)
	l.horizontal_alignment = align
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.autowrap_mode = TextServer.AUTOWRAP_OFF
	l.clip_text = false
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(l)
	l.position = Vector2(x, y)
	l.size = Vector2(w, h)
	return l


static func lbl_wrap(parent: Node, text: String, x: float, y: float, w: float, h: float, size: int, color: Color = CREAM, font: Font = null, align: int = HORIZONTAL_ALIGNMENT_CENTER, outline: int = 0) -> Label:
	var l := lbl(parent, text, x, y, w, h, size, color, font, align, outline)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l


static func tex_rect(parent: Node, path: String, x: float, y: float, w: float, h: float, mod: Color = Color(1, 1, 1, 1), keep_aspect: bool = false) -> TextureRect:
	var r := TextureRect.new()
	r.texture = GameData.tex(path)
	r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED if keep_aspect else TextureRect.STRETCH_SCALE
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.modulate = mod
	parent.add_child(r)
	r.position = Vector2(x, y)
	r.size = Vector2(w, h)
	return r


static func clean_rect(parent: Node, x: float, y: float, w: float, h: float) -> Control:
	var c := Control.new()
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(c)
	c.position = Vector2(x, y)
	c.size = Vector2(w, h)
	return c


static func aspect_h(path: String, w: float) -> float:
	var tx := GameData.tex(path)
	if tx == null or tx.get_width() <= 0:
		return w
	return w * float(tx.get_height()) / float(tx.get_width())


static func icon_button(parent: Node, path: String, x: float, y: float, sz: float, cb: Callable, sound: String = "click") -> TextureButton:
	var b := TextureButton.new()
	b.texture_normal = GameData.tex(path)
	b.ignore_texture_size = true
	b.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
	b.focus_mode = Control.FOCUS_NONE
	b.mouse_filter = Control.MOUSE_FILTER_STOP
	parent.add_child(b)
	b.position = Vector2(x, y)
	b.size = Vector2(sz, sz)
	_wire(b, cb, sound)
	return b


static func img_button(parent: Node, path: String, x: float, y: float, w: float, h: float, cb: Callable, sound: String = "click") -> TextureButton:
	## 완성 이미지 버튼 (비율 고정 크기 w×h 를 그대로 사용).
	var b := TextureButton.new()
	b.texture_normal = GameData.tex(path)
	b.ignore_texture_size = true
	b.stretch_mode = TextureButton.STRETCH_SCALE
	b.focus_mode = Control.FOCUS_NONE
	parent.add_child(b)
	b.position = Vector2(x, y)
	b.size = Vector2(w, h)
	_wire(b, cb, sound)
	return b


static func pill_button(parent: Node, tex_path: String, x: float, y: float, w: float, h: float, text: String, cb: Callable, font_size: int = 30, color: Color = CREAM, font: Font = null, sound: String = "click") -> TextureButton:
	## 완성 이미지 버튼 + 중앙 라벨(라벨은 버튼 위 별도 노드, 잘림 없음).
	var b := img_button(parent, tex_path, x, y, w, h, cb, sound)
	var l := lbl(parent, text, x, y, w, h, font_size, color, font, HORIZONTAL_ALIGNMENT_CENTER, 4, OUTLINE)
	b.set_meta("pill_label", l)
	return b


static func set_pill_text(b: TextureButton, text: String) -> void:
	if b == null:
		return
	var l = b.get_meta("pill_label", null)
	if l is Label:
		(l as Label).text = text


static func arrow_button(parent: Node, x: float, y: float, sz: float, right: bool, cb: Callable) -> TextureButton:
	var b := TextureButton.new()
	b.texture_normal = GameData.tex("res://assets/ui/btn_extra_back.png")
	b.ignore_texture_size = true
	b.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
	b.focus_mode = Control.FOCUS_NONE
	b.flip_h = right
	parent.add_child(b)
	b.position = Vector2(x, y)
	b.size = Vector2(sz, sz)
	_wire(b, cb, "page")
	return b


static func _wire(b: TextureButton, cb: Callable, sound: String) -> void:
	b.button_down.connect(func():
		b.modulate = Color(0.84, 0.80, 0.76, 1.0))
	b.button_up.connect(func():
		b.modulate = Color(1, 1, 1, 1))
	b.pressed.connect(func():
		Sfx.play(sound)
		cb.call())


static func dim(parent: Node, alpha: float = 0.55, stop: bool = false, color: Color = Color(0.06, 0.025, 0.02, 1.0)) -> ColorRect:
	var r := ColorRect.new()
	r.color = Color(color.r, color.g, color.b, alpha)
	r.mouse_filter = Control.MOUSE_FILTER_STOP if stop else Control.MOUSE_FILTER_IGNORE
	parent.add_child(r)
	r.position = Vector2.ZERO
	r.size = Vector2(720, 1280)
	return r


static func resource_bar(parent: Node, y: float = 28.0) -> Control:
	## 상단 통합 재화 바: 실제 bar_currency_hud 완성 이미지 + 실제 재화 아이콘 4종 + 값.
	var holder := clean_rect(parent, 14.0, y, 692.0, 110.0)
	holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tex_rect(holder, "res://assets/ui/bar_currency_hud.png", 0.0, 10.0, 692.0, 102.0)
	var vals := [
		["res://assets/ui/coin_brass.png", GameData.fmt_num(int(GameData.save.get("buttons", 0)))],
		["res://assets/ui/token_star.png", GameData.fmt_num(int(GameData.save.get("star_tokens", 0)))],
		["res://assets/ui/thread_gold.png", GameData.fmt_num(int(GameData.save.get("gold_thread", 0)))],
		["res://assets/ui/ticket_gacha.png", GameData.fmt_num(int(GameData.save.get("tickets", 0)))],
	]
	for i in range(4):
		var cx := 86.0 + float(i) * 162.0
		tex_rect(holder, str(vals[i][0]), cx - 68.0, 30.0, 54.0, 54.0)
		lbl(holder, str(vals[i][1]), cx - 12.0, 30.0, 100.0, 54.0, 27, CREAM, GameData.font_serif, HORIZONTAL_ALIGNMENT_LEFT, 4)
	return holder


static func stars_row(parent: Node, x: float, y: float, count: int, total: int = 3, sz: float = 56.0, gap: float = 6.0) -> void:
	for i in range(total):
		var p := "res://assets/ui/star_gold.png" if i < count else "res://assets/ui/star_empty.png"
		tex_rect(parent, p, x + float(i) * (sz + gap), y, sz, sz)


static func make_modal_button(parent: Node, tex_path: String, cx: float, cy: float, w: float, h: float, text: String, cb: Callable, fsize: int = 28, color: Color = CREAM) -> TextureButton:
	return pill_button(parent, tex_path, cx - w * 0.5, cy - h * 0.5, w, h, text, cb, fsize, color, null, "click")
