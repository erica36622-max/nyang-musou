class_name Ui
extends RefCounted
## Ui.gd — 공용 UI 빌더.
## 규칙: 9-slice StyleBoxTexture 로 글자를 조이는 방식 금지.
##   · 모든 버튼은 완성 이미지(TextureButton, 고정 비율) + 그 위에 얹는 별도 Label.
##   · 주요 버튼 최소 높이 72px, 보조 버튼 최소 높이 56px.
##   · 좌표는 720×1280 디자인 px 절대 배치.
##   · 2026-12-30 가독성 개편: 한글 폰트 Pretendard(굵게), 밝은 판엔 짙은 에스프레소 글씨,
##     모든 팝업은 '금빛 배너 안 제목' + '오른쪽 위 모서리 닫기 X' 규칙을 따른다.

const CREAM := Color("#f7e6c4")
const CREAM_DIM := Color("#d7bd90")
const CREAM_BRIGHT := Color("#fff7e8")
const GOLD := Color("#e8c27a")
const GOLD_DEEP := Color("#c79a55")
const BURGUNDY := Color("#5a1424")
const DARK := Color("#21100b")
const ESPRESSO := Color("#2e1b11")
const ESPRESSO_SOFT := Color("#4e3426")
const SEPIA := Color("#6e503e")
const INK := Color("#1f120c")
const OUTLINE := Color(0.10, 0.045, 0.02, 0.92)

## 팝업 프레임별 '오른쪽 위 모서리' 닫기 버튼의 원화 좌표 [원화폭, 원화높이, x, y]
const CLOSE_ANCHOR := {
	# [원화폭, 원화높이, x, y, 아이콘 표시 여부] — parchment 는 원화 모서리에 이미 금빛 X 로제트가 있어 투명 터치 영역만 얹는다
	"parchment": [570.0, 760.0, 492.0, 178.0, false],
	"gacha": [570.0, 760.0, 518.0, 126.0, true],
	"success": [545.0, 760.0, 500.0, 122.0, true],
	"fail": [581.0, 759.0, 528.0, 108.0, true],
}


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


static func lbl_wrap(parent: Node, text: String, x: float, y: float, w: float, h: float, size: int, color: Color = CREAM, font: Font = null, align: int = HORIZONTAL_ALIGNMENT_CENTER, outline: int = 0, outline_col: Color = OUTLINE) -> Label:
	var l := lbl(parent, text, x, y, w, h, size, color, font, align, outline, outline_col)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l


static func lbl_shadow(l: Label, col: Color = Color(0, 0, 0, 0.72), off: Vector2 = Vector2(0, 2), blur: int = 0) -> Label:
	## 라벨에 부드러운 그림자 — 밝은 배경·금장 위 글씨 가독성 보강
	if l == null:
		return l
	l.add_theme_color_override("font_shadow_color", col)
	l.add_theme_constant_override("shadow_offset_x", int(off.x))
	l.add_theme_constant_override("shadow_offset_y", int(off.y))
	l.add_theme_constant_override("shadow_outline_size", blur)
	return l


static func banner_title(parent: Node, text: String, px: float, py: float, pw: float, center_y_in_frame: float, size: int = 28, font: Font = null, w: float = -1.0) -> Label:
	## 금빛 배너 명판 정중앙 제목 — 짙은 에스프레소(#2E1B11) + 은은한 크림 하이라이트
	var lw := w if w > 0.0 else pw - 130.0
	var h := float(size) + 26.0
	var l := lbl(parent, text, px + (pw - lw) * 0.5, py + center_y_in_frame - h * 0.5, lw, h, size, ESPRESSO, font if font != null else GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2, Color(1.0, 0.93, 0.78, 0.55))
	lbl_shadow(l, Color(1.0, 0.97, 0.86, 0.35), Vector2(0, 1), 0)
	return l


static func popup_close(parent: Node, kind: String, px: float, py: float, pw: float, ph: float, cb: Callable, sz: float = 90.0) -> TextureButton:
	## 모든 팝업 공통: 오른쪽 위 모서리 원형 X 로제트 (아래쪽 버튼과 절대 겹치지 않게)
	var a: Array = CLOSE_ANCHOR.get(kind, CLOSE_ANCHOR["parchment"])
	var kx: float = pw / float(a[0])
	var ky: float = ph / float(a[1])
	var cx: float = px + float(a[2]) * kx
	var cy: float = py + float(a[3]) * ky
	if a.size() > 4 and not bool(a[4]):
		var hit := TextureButton.new()
		hit.texture_normal = null
		hit.ignore_texture_size = true
		hit.stretch_mode = TextureButton.STRETCH_SCALE
		hit.focus_mode = Control.FOCUS_NONE
		parent.add_child(hit)
		hit.position = Vector2(cx - sz * 0.5, cy - sz * 0.5)
		hit.size = Vector2(sz, sz)
		hit.pressed.connect(func():
			Sfx.play("click")
			cb.call())
		return hit
	return icon_button(parent, "res://assets/ui/btn_close_button.png", cx - sz * 0.5, cy - sz * 0.5, sz, cb, "click")


static func soft_backing(parent: Node, cx: float, cy: float, sz: float, alpha: float = 0.62) -> TextureRect:
	## 밝은 배경 위 아이콘 뒤의 부드러운 어두운 원형 그림자
	return tex_rect(parent, "res://assets/fx/glow.png", cx - sz * 0.5, cy - sz * 0.5, sz, sz, Color(0.05, 0.025, 0.015, alpha))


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
	## 아이콘과 숫자 사이 간격 10px, 숫자는 짙은 외곽선으로 또렷하게.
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
		var cx := 78.0 + float(i) * 152.0
		tex_rect(holder, str(vals[i][0]), cx, 36.0, 46.0, 46.0, Color(1, 1, 1, 1), true)
		var l := lbl(holder, str(vals[i][1]), cx + 54.0, 34.0, 88.0, 50.0, 25, CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 4, Color(0.09, 0.04, 0.02, 0.95))
		lbl_shadow(l, Color(0, 0, 0, 0.55), Vector2(0, 1), 0)
	return holder


static func stars_row(parent: Node, x: float, y: float, count: int, total: int = 3, sz: float = 56.0, gap: float = 6.0) -> void:
	for i in range(total):
		var p := "res://assets/ui/star_gold.png" if i < count else "res://assets/ui/star_empty.png"
		tex_rect(parent, p, x + float(i) * (sz + gap), y, sz, sz)


static func make_modal_button(parent: Node, tex_path: String, cx: float, cy: float, w: float, h: float, text: String, cb: Callable, fsize: int = 28, color: Color = CREAM) -> TextureButton:
	return pill_button(parent, tex_path, cx - w * 0.5, cy - h * 0.5, w, h, text, cb, fsize, color, null, "click")
