extends Control
## PuzzleHud.gd — Button Jam: Stitched 안의 수집 트레이 그리기.
##  · 상단(140~348): 뮤트 벨벳 상자 3칸 + 임시 구멍(5~8칸) — 전부 실제 텍스처(생성 패널)
##  · 콤보/피버 배지 · 토스트 · 3★ 클리어 색종이
##  · 하단 독(도구 버튼)과 상단 바는 PuzzleView 가 실제 TextureButton/Label 노드로 만든다.

const TRAY_TOP := 140.0
const TRAY_H := 208.0
const DOCK_H := 150.0
const BOX_H := 132.0
const SLOT_SZ := 52.0
const SLOT_GAP := 12.0
const HOLE_SZ := 46.0
const HOLE_GAP := 8.0
const BOX_ASPECT := 1.596

var playfield = null
var view = null

var _anim: Array = []           # 3 × {"lid": Anim, "out": Anim, "in": Anim, "pop": [Anim×3]}
var _hole_pop: Array = []
var toasts: Array = []
var _t := 0


class Anim:
	var v: float = 1.0


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_process(true)
	for i in range(3):
		_anim.append({"lid": Anim.new(), "out": Anim.new(), "in": Anim.new(), "pop": [Anim.new(), Anim.new(), Anim.new()]})
		_anim[i]["lid"].v = 0.0
	for i in range(8):
		_hole_pop.append(Anim.new())


func _anim_to(a: Anim, from_v: float, to_v: float, dur: float, trans: int = Tween.TRANS_BACK, ease_type: int = Tween.EASE_OUT) -> void:
	if a == null:
		return
	a.v = to_v
	var tw := create_tween()
	tw.tween_property(a, "v", to_v, dur).from(from_v).set_trans(trans).set_ease(ease_type)


func on_stage_built() -> void:
	for i in range(3):
		_anim[i]["lid"].v = 0.0
		_anim[i]["out"].v = 1.0
		_anim[i]["in"].v = 1.0
		for k in range(3):
			_anim[i]["pop"][k].v = 1.0
	for i in range(8):
		_hole_pop[i].v = 1.0
	queue_redraw()


func on_slot_pop(i: int, k: int) -> void:
	if i < 0 or i >= 3 or k < 0 or k >= 3:
		return
	_anim_to(_anim[i]["pop"][k], 0.0, 1.0, 0.32)


func on_hole_pop(k: int) -> void:
	if k < 0 or k >= _hole_pop.size():
		return
	_anim_to(_hole_pop[k], 0.0, 1.0, 0.32)


func on_box_close(i: int) -> void:
	if i < 0 or i >= 3:
		return
	_anim_to(_anim[i]["lid"], 1.0, 0.0, 0.32)


func on_box_out(i: int) -> void:
	if i < 0 or i >= 3:
		return
	_anim_to(_anim[i]["out"], 0.0, 1.0, 0.2, Tween.TRANS_QUAD, Tween.EASE_IN)


func on_box_in(i: int, has_next: bool) -> void:
	if i < 0 or i >= 3:
		return
	_anim[i]["lid"].v = 0.0
	_anim[i]["out"].v = 1.0
	for k in range(3):
		_anim[i]["pop"][k].v = 1.0
	if has_next:
		_anim_to(_anim[i]["in"], 0.0, 1.0, 0.26)
	else:
		_anim[i]["in"].v = 1.0


func on_undo_restored() -> void:
	for i in range(3):
		_anim[i]["lid"].v = 0.0
		_anim[i]["out"].v = 1.0
		_anim[i]["in"].v = 1.0
		for k in range(3):
			_anim[i]["pop"][k].v = 1.0
	queue_redraw()


func spawn_clear_confetti() -> void:
	var p := CPUParticles2D.new()
	p.emitting = false
	p.one_shot = true
	p.amount = 60
	p.lifetime = 2.4
	p.explosiveness = 0.85
	p.texture = GameData.tex("res://assets/fx/confetti.png")
	p.direction = Vector2(0.0, 1.0)
	p.spread = 32.0
	p.gravity = Vector2(0.0, 680.0)
	p.initial_velocity_min = 160.0
	p.initial_velocity_max = 480.0
	p.angular_velocity_min = -480.0
	p.angular_velocity_max = 480.0
	p.scale_amount_min = 0.45
	p.scale_amount_max = 0.95
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(size.x * 0.42, 8.0)
	var g := Gradient.new()
	g.colors = PackedColorArray([Color("#e8c27a"), Color("#c0556a"), Color("#9fc4b9"), Color("#f4e1bb"), Color("#b6a3ce"), Color("#e0c38c")])
	g.offsets = PackedFloat32Array([0.0, 0.2, 0.4, 0.55, 0.75, 1.0])
	p.color_initial_ramp = g
	p.position = Vector2(size.x * 0.5, 130.0)
	p.z_index = 50
	add_child(p)
	p.emitting = true
	var tm := get_tree().create_timer(2.8)
	var wr: WeakRef = weakref(p)
	tm.timeout.connect(func():
		var pp: Node = wr.get_ref()
		if pp != null and is_instance_valid(pp):
			pp.queue_free())


func toast(msg: String, big: bool = false) -> void:
	toasts.append({"msg": msg, "big": big, "t0": Time.get_ticks_msec(), "life": 2700.0 if big else 2300.0})
	while toasts.size() > 3:
		toasts.pop_front()


# ───────────────────────── 레이아웃 ─────────────────────────
func tray_top() -> float:
	return TRAY_TOP


func tray_bottom() -> float:
	return TRAY_TOP + TRAY_H


func dock_top() -> float:
	return size.y - DOCK_H


func play_rect() -> Rect2:
	return Rect2(0.0, tray_bottom(), size.x, maxf(40.0, dock_top() - tray_bottom()))


func box_rect(i: int) -> Rect2:
	var m := 12.0
	var gap := 10.0
	var w := (size.x - m * 2.0 - gap * 2.0) / 3.0
	return Rect2(m + float(i) * (w + gap), tray_top() + 6.0, w, BOX_H)


func box_slot_center(i: int, k: int) -> Vector2:
	var r := box_rect(i)
	return Vector2(r.position.x + r.size.x * 0.5 + float(k - 1) * (SLOT_SZ + SLOT_GAP), r.position.y + 72.0)


func box_center(i: int) -> Vector2:
	return box_rect(i).get_center()


func hole_center(k: int) -> Vector2:
	var cap := 5
	if playfield != null and playfield.run != null:
		cap = int(playfield.run["temp_cap"])
	var total := float(cap) * HOLE_SZ + float(cap - 1) * HOLE_GAP
	var start := size.x * 0.5 - total * 0.5 + HOLE_SZ * 0.5
	return Vector2(start + float(k) * (HOLE_SZ + HOLE_GAP), tray_top() + 176.0)


# ───────────────────────── process ─────────────────────────
func _process(_delta: float) -> void:
	_t = Time.get_ticks_msec()
	while toasts.size() > 0 and float(_t - int(toasts[0]["t0"])) > float(toasts[0]["life"]):
		toasts.pop_front()
	if is_visible_in_tree():
		queue_redraw()


# ───────────────────────── draw helpers ─────────────────────────
func _txt_shadow(font: Font, pos: Vector2, text: String, fsize: int, col: Color, align: int = HORIZONTAL_ALIGNMENT_LEFT, width: float = -1.0, ocol: Color = Color("#1f120c")) -> void:
	## 2026-12-30: 2px 어긋난 검정 그림자는 얇은 글자를 더 뭉개 보이게 했다 →
	## 진한 에스프레소 외곽선(3px) + 밝은 크림 글씨로 또렷하게.
	if font == null:
		return
	draw_string_outline(font, pos, text, align, width, fsize, 4, Color(ocol.r, ocol.g, ocol.b, 0.92 * col.a))
	draw_string(font, pos, text, align, width, fsize, col)


func _pill_center_text(rect: Rect2, text: String, fsize: int, col: Color, font: Font = null) -> void:
	if font == null:
		font = GameData.font_kr_bold
	var sz := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize)
	draw_string(font, Vector2(rect.position.x + (rect.size.x - sz.x) * 0.5, rect.position.y + rect.size.y * 0.5 + float(fsize) * 0.36), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, col)


func _draw() -> void:
	var f_title: Font = GameData.font_title_black
	var f_kr_b: Font = GameData.font_kr_bold
	var run = playfield.run if playfield != null else null
	# ── 상자 3칸 ──
	for i in range(3):
		_draw_box(i, run)
	# ── 임시 구멍 ──
	_draw_temp_row(run)
	# ── 콤보/피버 배지 ──
	if run != null and str(run["status"]) == "play":
		var fever: bool = float(run["fever_t"]) > 0.0
		var combo: int = int(run["combo"])
		var badge := ""
		if fever:
			badge = (("FEVER ×%d · " % combo) if combo >= 2 else "FEVER! · ") + GameData.t("combo_fever")
		elif combo >= 2:
			badge = GameData.t("combo_txt", {"n": combo})
		if badge != "":
			var bw: float = f_title.get_string_size(badge, HORIZONTAL_ALIGNMENT_LEFT, -1, 26).x + 64.0
			var br := Rect2(size.x * 0.5 - bw * 0.5, tray_bottom() + 8.0, bw, 52.0)
			var sb := StyleBoxFlat.new()
			sb.bg_color = Color(0.58, 0.30, 0.10, 0.95) if fever else Color(0.40, 0.11, 0.17, 0.94)
			sb.border_color = Color("#f2d59a") if fever else Color(0.90, 0.74, 0.46, 0.75)
			sb.set_border_width_all(2)
			sb.set_corner_radius_all(26)
			draw_style_box(sb, br)
			_pill_center_text(br, badge, 26, Color("#ffe2a6"), f_title)
	# ── 토스트 ──
	for i in range(toasts.size()):
		var tst: Dictionary = toasts[i]
		var age := float(_t - int(tst["t0"]))
		var life: float = float(tst["life"])
		var a := 1.0
		if age < 260.0:
			a = age / 260.0
		elif age > life - 420.0:
			a = clampf((life - age) / 420.0, 0.0, 1.0)
		var big: bool = bool(tst["big"])
		var fsize := 25 if big else 21
		var font: Font = f_title if big else f_kr_b
		var msg: String = str(tst["msg"])
		var tw: float = font.get_string_size(msg, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize).x + (56.0 if big else 44.0)
		tw = minf(tw, size.x - 40.0)
		var y := tray_bottom() + (76.0 if _combo_visible(run) else 14.0) + float(i) * 52.0
		var tr := Rect2(size.x * 0.5 - tw * 0.5, y - 24.0, tw, 48.0 if big else 42.0)
		var tsb := StyleBoxFlat.new()
		if big:
			tsb.bg_color = Color(0.36, 0.16, 0.055, 0.95)
			tsb.border_color = Color(0.95, 0.84, 0.60, 0.92)
		else:
			tsb.bg_color = Color(0.16, 0.06, 0.09, 0.93)
			tsb.border_color = Color(0.86, 0.72, 0.46, 0.60)
		tsb.set_border_width_all(2)
		tsb.set_corner_radius_all(22)
		draw_style_box(tsb, tr)
		_pill_center_text(tr, msg, fsize, Color(1.0, 0.90, 0.70, a), font)
	# ── 피버·콤보 금빛 가장자리 ──
	if run != null and (int(run["combo"]) >= 2 or float(run["fever_t"]) > 0.0):
		if run.get("edge_tex", null) != null:
			var ga := 0.42 + 0.20 * sin(float(_t) * 0.008)
			draw_texture_rect(run["edge_tex"], Rect2(0.0, 0.0, size.x, size.y), false, Color(1.0, 0.92, 0.76, ga))


func _combo_visible(run) -> bool:
	if run == null or str(run["status"]) != "play":
		return false
	return int(run["combo"]) >= 2 or float(run["fever_t"]) > 0.0


func _draw_box(i: int, run) -> void:
	var rect := box_rect(i)
	var c := rect.get_center()
	# 상자 완성 패널(그림자 패딩 포함 498×312)을 비율 유지해 그린다
	var dw := rect.size.x + 12.0
	var dh := dw / BOX_ASPECT
	var w := dw
	var h := dh
	var an: Dictionary = _anim[i]
	var off_x := 0.0
	var sc := 1.0
	var alpha := 1.0
	var outv: float = float(an["out"].v)
	var inv: float = float(an["in"].v)
	if outv < 1.0:
		off_x = -1.22 * w * outv
		sc = 1.0 - 0.1 * outv
		alpha = 1.0 - 0.85 * outv
	if inv < 1.0:
		off_x = 1.22 * w * (1.0 - inv)
		sc = 0.9 + 0.1 * inv
		alpha = 0.15 + 0.85 * inv

	var bx: Dictionary = {}
	if run != null and i < run["boxes"].size():
		bx = run["boxes"][i]
	var is_empty: bool = bx.is_empty() or bx["color"] == null or bx["state"] == "empty"
	draw_set_transform(c + Vector2(off_x, 0.0), 0.0, Vector2(sc, sc))
	if is_empty:
		var tex_e := GameData.tex("res://assets/ui/box_empty.png")
		if tex_e != null:
			draw_texture_rect(tex_e, Rect2(-w * 0.5, -h * 0.5, w, h), false, Color(1, 1, 1, alpha))
		if GameData.font_kr_bold != null:
			var dtxt: String = GameData.t("box_done")
			draw_string_outline(GameData.font_kr_bold, Vector2(-w * 0.5, -h * 0.5 + 42.0), dtxt, HORIZONTAL_ALIGNMENT_CENTER, w, 20, 4, Color(1.0, 0.93, 0.80, 0.55 * alpha))
			draw_string(GameData.font_kr_bold, Vector2(-w * 0.5, -h * 0.5 + 42.0), dtxt, HORIZONTAL_ALIGNMENT_CENTER, w, 20, Color(0.18, 0.106, 0.066, 0.96 * alpha))
		var slot_tex := GameData.tex("res://assets/ui/slot.png")
		if slot_tex != null:
			for k in range(3):
				var lc := box_slot_center(i, k) - c
				draw_texture_rect(slot_tex, Rect2(lc.x - SLOT_SZ * 0.42, lc.y - SLOT_SZ * 0.42, SLOT_SZ * 0.84, SLOT_SZ * 0.84), false, Color(1, 1, 1, 0.25 * alpha))
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
		return

	var col := str(bx["color"])
	var tex := GameData.tex("res://assets/ui/box_%s.png" % col)
	if tex != null:
		draw_texture_rect(tex, Rect2(-w * 0.5, -h * 0.5, w, h), false, Color(1, 1, 1, alpha))
	# 색 이름 태그
	_txt_shadow(GameData.font_kr_bold, Vector2(-w * 0.5, -h * 0.5 + 37.0), GameData.color_name(col), 19, Color(1.0, 0.969, 0.910, alpha), HORIZONTAL_ALIGNMENT_CENTER, w)
	# 슬롯 3칸
	var slot_tex2 := GameData.tex("res://assets/ui/slot.png")
	var slot_on := GameData.tex("res://assets/ui/slot_on.png")
	var filled: Array = bx["filled"]
	for k in range(3):
		var lc2 := box_slot_center(i, k) - c
		var sr := Rect2(lc2.x - SLOT_SZ * 0.5, lc2.y - SLOT_SZ * 0.5, SLOT_SZ, SLOT_SZ)
		if slot_tex2 != null:
			draw_texture_rect(slot_tex2, sr, false, Color(1, 1, 1, alpha))
		var has_btn := false
		var bcol := ""
		if k < filled.size() and run != null:
			var b = run["btn_by_id"].get(str(filled[k]))
			if b != null and b["state"] == "box":
				has_btn = true
				bcol = str(b["c"])
		if has_btn:
			if slot_on != null:
				draw_texture_rect(slot_on, sr.grow(3.0), false, Color(1, 1, 1, alpha))
			var pop: float = float(an["pop"][k].v)
			var psc: float = 1.0 + (1.0 - pop) * 0.55
			var rot: float = -(1.0 - pop) * 0.42
			var bi := GameData.tex("res://assets/puzzle/buttons/btn_%s.png" % bcol)
			if bi != null:
				draw_set_transform(c + Vector2(off_x, 0.0) + lc2, rot, Vector2(psc, psc) * sc)
				var bs := SLOT_SZ * 0.92
				draw_texture_rect(bi, Rect2(-bs * 0.5, -bs * 0.5, bs, bs), false, Color(1, 1, 1, alpha))
				draw_set_transform(c + Vector2(off_x, 0.0), 0.0, Vector2(sc, sc))
	# 뚜껑 닫힘
	var lid_tex := GameData.tex("res://assets/ui/box_lid.png")
	var lidv: float = float(an["lid"].v)
	if lid_tex != null and lidv > 0.001:
		var dy := lidv * 1.04 * h
		var lid_top := -h * 0.5 + dy
		var vis_y := maxf(-h * 0.5, lid_top)
		var vis_bottom := minf(h * 0.5, lid_top + h)
		var vh := vis_bottom - vis_y
		if vh > 0.5:
			var th := float(lid_tex.get_height())
			var tw2 := float(lid_tex.get_width())
			var sy := (vis_y - lid_top) / h * th
			draw_texture_rect_region(lid_tex, Rect2(-w * 0.5, vis_y, w, vh), Rect2(0.0, sy, tw2, vh / h * th), Color(1, 1, 1, alpha))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _draw_temp_row(run) -> void:
	var f_kr_b: Font = GameData.font_kr_bold
	var cap := 5
	var temp: Array = []
	if run != null:
		cap = int(run["temp_cap"])
		temp = run["temp"]
	var n := 0
	for x in temp:
		if x != null:
			n += 1
	var cy := tray_top() + 176.0
	var total := float(cap) * HOLE_SZ + float(cap - 1) * HOLE_GAP
	var gx := size.x * 0.5 - total * 0.5
	# 라벨 (왼쪽)
	_txt_shadow(f_kr_b, Vector2(gx - 10.0 - 128.0, cy + 10.0), GameData.t("temp_lab"), 19, Color("#fff2d6"), HORIZONTAL_ALIGNMENT_RIGHT, 128.0)
	var warn: bool = n >= cap - 1 and n > 0
	_txt_shadow(GameData.font_kr_bold, Vector2(gx + total + 14.0, cy + 10.0), "%d/%d" % [n, cap], 20, Color("#ffb59c") if warn else Color("#fbe7bd"))
	var hole_tex := GameData.tex("res://assets/ui/hole.png")
	var hole_on := GameData.tex("res://assets/ui/hole_on.png")
	for k in range(cap):
		var hc := hole_center(k)
		var hr := Rect2(hc.x - HOLE_SZ * 0.5, hc.y - HOLE_SZ * 0.5, HOLE_SZ, HOLE_SZ)
		if hole_tex != null:
			draw_texture_rect(hole_tex, hr, false)
		var id = temp[k] if k < temp.size() else null
		var b = null
		if id != null and run != null:
			b = run["btn_by_id"].get(str(id))
		if b != null and b["state"] == "temp":
			if hole_on != null:
				draw_texture_rect(hole_on, hr.grow(3.0), false)
			var pop: float = float(_hole_pop[k].v) if k < _hole_pop.size() else 1.0
			var psc: float = 1.0 + (1.0 - pop) * 0.55
			var rot: float = -(1.0 - pop) * 0.42
			var bi := GameData.tex("res://assets/puzzle/buttons/btn_%s.png" % str(b["c"]))
			if bi != null:
				var bs := HOLE_SZ * 0.9
				draw_set_transform(hc, rot, Vector2(psc, psc))
				draw_texture_rect(bi, Rect2(-bs * 0.5, -bs * 0.5, bs, bs), false)
				draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
		if warn:
			var pul := 0.55 + 0.35 * sin(float(_t) * 0.008)
			draw_arc(hc, HOLE_SZ * 0.5 + 2.0, 0.0, TAU, 28, Color(1.0, 0.42, 0.32, pul), 3.0, true)
