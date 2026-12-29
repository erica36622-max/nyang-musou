extends Control
## Hud.gd — 상단 HUD · 벨벳 상자 큐 3칸 · 임시 구멍(5~8칸) · 콤보/피버 배지 · 토스트 · 하단 독(황금 가위/구멍+1/되돌리기/봉인 상자)
##  · 전부 커스텀 드로잉(_draw) + Tween 탄성 애니메이션(TRANS_BACK/EASE_OUT)
##  · 노치/다이나믹 아일랜드 세이프 에어리어(set_safe_area)만큼 위·아래를 비워 그린다.

const HUD_H := 92.0
const TRAY_BASE := 92.0
const TRAY_H := 208.0
const DOCK_H := 116.0
const BOX_H := 132.0
const SLOT_SZ := 52.0
const SLOT_GAP := 12.0
const HOLE_SZ := 46.0
const HOLE_GAP := 8.0

var main = null
var playfield = null

var safe_top := 0.0
var safe_bottom := 0.0

var _sb_pill: StyleBoxTexture
var _sb_dock: StyleBoxTexture
var _sb_gold: StyleBoxTexture
var _sb_leather: StyleBoxTexture

var _anim: Array = []           # 3 × {"lid": Anim, "out": Anim, "in": Anim, "pop": [Anim×3]}
var _hole_pop: Array = []
var toasts: Array = []
var _toast_seq := 0
var _t := 0


class Anim:
	var v: float = 1.0


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_process(true)
	_sb_pill = _mk_sb("res://assets/ui/hud_pill_bronze.png", 96.0, 60.0)
	_sb_dock = _mk_sb("res://assets/ui/dock_walnut.png", 90.0, 36.0)
	_sb_gold = _mk_sb("res://assets/ui/btn_gold_pearl.png", 130.0, 70.0)
	_sb_leather = _mk_sb("res://assets/ui/btn_wait_leather.png", 120.0, 54.0)
	for i in range(3):
		_anim.append({"lid": Anim.new(), "out": Anim.new(), "in": Anim.new(), "pop": [Anim.new(), Anim.new(), Anim.new()]})
		_anim[i]["lid"].v = 0.0
	for i in range(8):
		_hole_pop.append(Anim.new())


func _mk_sb(path: String, mx: float, my: float) -> StyleBoxTexture:
	var sb := StyleBoxTexture.new()
	sb.texture = GameData.tex(path)
	sb.texture_margin_left = mx
	sb.texture_margin_right = mx
	sb.texture_margin_top = my
	sb.texture_margin_bottom = my
	sb.axis_stretch_horizontal = StyleBoxTexture.AXIS_STRETCH_MODE_STRETCH
	sb.axis_stretch_vertical = StyleBoxTexture.AXIS_STRETCH_MODE_STRETCH
	return sb


func set_safe_area(top: float, bottom: float) -> void:
	safe_top = clampf(top, 0.0, 120.0)
	safe_bottom = clampf(bottom, 0.0, 120.0)
	queue_redraw()


# ───────────────────────── 애니메이션 (PlayField 콜백) ─────────────────────────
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
	## 3★ 클리어 축하 색종이 (CPUParticles2D · Hud 레이어)
	var p := CPUParticles2D.new()
	p.emitting = false
	p.one_shot = true
	p.amount = 70
	p.lifetime = 2.4
	p.explosiveness = 0.85
	p.texture = GameData.tex("res://assets/fx/confetti.png")
	p.direction = Vector2(0.0, 1.0)
	p.spread = 32.0
	p.gravity = Vector2(0.0, 720.0)
	p.initial_velocity_min = 180.0
	p.initial_velocity_max = 520.0
	p.angular_velocity_min = -540.0
	p.angular_velocity_max = 540.0
	p.scale_amount_min = 0.45
	p.scale_amount_max = 0.95
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(size.x * 0.42, 8.0)
	var g := Gradient.new()
	g.colors = PackedColorArray([Color("#e8c27a"), Color("#d4536b"), Color("#7fd0c0"), Color("#f4e1bb"), Color("#b06fd8"), Color("#ffb14a")])
	g.offsets = PackedFloat32Array([0.0, 0.2, 0.4, 0.55, 0.75, 1.0])
	p.color_initial_ramp = g
	p.position = Vector2(size.x * 0.5, -10.0)
	p.z_index = 50
	add_child(p)
	p.emitting = true
	var tm := get_tree().create_timer(2.8)
	tm.timeout.connect(func():
		if is_instance_valid(p):
			p.queue_free())


# ───────────────────────── 토스트 ─────────────────────────
func toast(msg: String, big: bool = false) -> void:
	_toast_seq += 1
	toasts.append({"msg": msg, "big": big, "t0": Time.get_ticks_msec(), "life": 2900.0 if big else 2400.0})
	while toasts.size() > 3:
		toasts.pop_front()


# ───────────────────────── 레이아웃 ─────────────────────────
func hud_top() -> float:
	return safe_top


func tray_top() -> float:
	return TRAY_BASE + safe_top


func tray_bottom() -> float:
	return TRAY_BASE + TRAY_H + safe_top


func dock_top() -> float:
	return size.y - DOCK_H - safe_bottom


func play_rect() -> Rect2:
	return Rect2(0.0, tray_bottom(), size.x, maxf(40.0, dock_top() - tray_bottom()))


func box_rect(i: int) -> Rect2:
	var m := 12.0
	var gap := 10.0
	var w := (size.x - m * 2.0 - gap * 2.0) / 3.0
	return Rect2(m + float(i) * (w + gap), tray_top() + 8.0, w, BOX_H)


func box_slot_center(i: int, k: int) -> Vector2:
	var r := box_rect(i)
	return Vector2(r.position.x + r.size.x * 0.5 + float(k - 1) * (SLOT_SZ + SLOT_GAP), r.position.y + 92.0)


func box_center(i: int) -> Vector2:
	return box_rect(i).get_center()


func hole_center(k: int) -> Vector2:
	var cap := 5
	if playfield != null and playfield.run != null:
		cap = int(playfield.run["temp_cap"])
	var total := float(cap) * HOLE_SZ + float(cap - 1) * HOLE_GAP
	var start := size.x * 0.5 - total * 0.5 + HOLE_SZ * 0.5
	return Vector2(start + float(k) * (HOLE_SZ + HOLE_GAP), tray_top() + 178.0)


func brand_rect() -> Rect2:
	return Rect2(0.0, safe_top, 300.0, HUD_H)


func pill_rects() -> Dictionary:
	var h := 60.0
	var y := safe_top + 16.0
	var x := size.x - 12.0
	var out := {}
	var specs := [["gear", 76.0], ["gift", 76.0], ["coin", 132.0], ["key", 104.0]]
	for sp in specs:
		x -= float(sp[1])
		out[sp[0]] = Rect2(x, y, float(sp[1]), h)
		x -= 8.0
	return out


func dock_rect(i: int) -> Rect2:
	var m := 12.0
	var gap := 8.0
	var w := (size.x - m * 2.0 - gap * 3.0) / 4.0
	return Rect2(m + float(i) * (w + gap), dock_top() + 8.0, w, 88.0)


# ───────────────────────── 입력 ─────────────────────────
func _input(event: InputEvent) -> void:
	if main == null or not visible:
		return
	if main.is_modal_open():
		return
	var pos := Vector2(-1.0, -1.0)
	if event is InputEventScreenTouch:
		var st := event as InputEventScreenTouch
		if st.pressed:
			pos = st.position
	if pos.x < 0.0:
		return
	var act := _hit(pos)
	if act != "":
		get_viewport().set_input_as_handled()
		main.on_hud_action(act)


func _hit(pos: Vector2) -> String:
	if brand_rect().has_point(pos):
		return "brand"
	var pr := pill_rects()
	if pr["key"].has_point(pos):
		return "key"
	if pr["coin"].has_point(pos):
		return "coin"
	if pr["gift"].has_point(pos):
		return "daily"
	if pr["gear"].has_point(pos):
		return "settings"
	# 트레이(상자·임시 구멍) 영역은 게임 입력으로 넘기지 않는다
	if pos.y >= tray_top() and pos.y <= tray_bottom():
		return "tray"
	var names := ["sc", "hole", "undo", "codex"]
	for i in range(4):
		if dock_rect(i).has_point(pos):
			return names[i]
	return ""


# ───────────────────────── process ─────────────────────────
func _process(_delta: float) -> void:
	_t = Time.get_ticks_msec()
	var changed := false
	while toasts.size() > 0 and float(_t - int(toasts[0]["t0"])) > float(toasts[0]["life"]):
		toasts.pop_front()
		changed = true
	if changed or is_visible_in_tree():
		queue_redraw()


# ───────────────────────── draw helpers ─────────────────────────
func _txt(font: Font, pos: Vector2, text: String, fsize: int, col: Color, align: int = HORIZONTAL_ALIGNMENT_LEFT, width: float = -1.0) -> void:
	if font == null:
		return
	draw_string(font, pos, text, align, width, fsize, col)


func _txt_shadow(font: Font, pos: Vector2, text: String, fsize: int, col: Color, align: int = HORIZONTAL_ALIGNMENT_LEFT, width: float = -1.0) -> void:
	if font == null:
		return
	draw_string(font, pos + Vector2(2.0, 3.0), text, align, width, fsize, Color(0.0, 0.0, 0.0, 0.78))
	draw_string(font, pos, text, align, width, fsize, col)


func _icon(tex: Texture2D, r: Rect2, mod: Color = Color(1, 1, 1, 1)) -> void:
	if tex == null:
		return
	draw_texture_rect(tex, r, false, mod)


func _pill_center_text(rect: Rect2, text: String, fsize: int, col: Color, font: Font = null) -> void:
	if font == null:
		font = GameData.font_kr_bold
	var sz := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize)
	draw_string(font, Vector2(rect.position.x + (rect.size.x - sz.x) * 0.5, rect.position.y + rect.size.y * 0.5 + float(fsize) * 0.36), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, col)


func _draw() -> void:
	var f_title: Font = GameData.font_title_black
	var f_serif: Font = GameData.font_serif
	var f_kr_b: Font = GameData.font_kr_bold
	var run = playfield.run if playfield != null else null

	# ── 상단 HUD ──
	var by := safe_top
	_txt_shadow(f_title, Vector2(18.0, by + 48.0), "Button Jam", 36, Color("#e8c27a"))
	var sub := "STITCHED"
	if run != null:
		var st: Dictionary = run["stage"]
		sub = GameData.t("stage_sub", {"n": int(st["id"]), "name": GameData.stage_name(st)})
	_txt_shadow(f_serif, Vector2(20.0, by + 78.0), sub, 19, Color("#cdb389"))
	var pr := pill_rects()
	# key
	draw_style_box(_sb_pill, pr["key"])
	if int(GameData.save.get("keys", 0)) >= 2:
		var pul := 0.45 + 0.35 * sin(float(_t) * 0.006)
		_icon(GameData.tex("res://assets/fx/glow.png"), pr["key"].grow(14.0), Color(1.0, 0.82, 0.45, pul * 0.55))
		draw_style_box(_sb_pill, pr["key"])
	_icon(GameData.tex("res://assets/icons/key.png"), Rect2(pr["key"].position.x + 14.0, pr["key"].position.y + 14.0, 32.0, 32.0))
	_txt(f_kr_b, Vector2(pr["key"].position.x + 50.0, pr["key"].position.y + 40.0), "%d/3" % int(GameData.save.get("keys", 0)), 24, Color("#f6e7c8"))
	# coin
	draw_style_box(_sb_pill, pr["coin"])
	_icon(GameData.tex("res://assets/icons/coin.png"), Rect2(pr["coin"].position.x + 12.0, pr["coin"].position.y + 14.0, 32.0, 32.0))
	_txt(f_kr_b, Vector2(pr["coin"].position.x + 46.0, pr["coin"].position.y + 40.0), GameData.fmt_num(int(GameData.save.get("coins", 0))), 24, Color("#f6e7c8"))
	# gift (출석·미션)
	draw_style_box(_sb_pill, pr["gift"])
	_icon(GameData.tex("res://assets/icons/gift.png"), Rect2(pr["gift"].position.x + 22.0, pr["gift"].position.y + 14.0, 32.0, 32.0))
	if GameData.has_daily_claim():
		draw_circle(Vector2(pr["gift"].position.x + pr["gift"].size.x - 16.0, pr["gift"].position.y + 14.0), 10.0, Color("#ff4d5e"))
	# gear (설정)
	draw_style_box(_sb_pill, pr["gear"])
	_icon(GameData.tex("res://assets/icons/gear.png"), Rect2(pr["gear"].position.x + 22.0, pr["gear"].position.y + 14.0, 32.0, 32.0))

	# ── 벨벳 상자 3칸 ──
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
			badge = ("FEVER ×%d · " % combo if combo >= 2 else "FEVER! · ") + GameData.t("combo_fever")
		elif combo >= 2:
			badge = GameData.t("combo_txt", {"n": combo})
		if badge != "":
			var bw: float = f_title.get_string_size(badge, HORIZONTAL_ALIGNMENT_LEFT, -1, 27).x + 72.0
			var br := Rect2(size.x * 0.5 - bw * 0.5, tray_bottom() + 10.0, bw, 56.0)
			var sb := StyleBoxFlat.new()
			sb.bg_color = Color(0.59, 0.28, 0.05, 0.96) if fever else Color(0.47, 0.11, 0.17, 0.94)
			sb.border_color = Color("#ffe3a0") if fever else Color(0.94, 0.77, 0.47, 0.75)
			sb.set_border_width_all(2)
			sb.set_corner_radius_all(28)
			draw_style_box(sb, br)
			_pill_center_text(br, badge, 27, Color("#ffe2a6"), f_title)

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
		var fsize := 27 if big else 22
		var font: Font = f_title if big else f_kr_b
		var msg: String = str(tst["msg"])
		var tw: float = font.get_string_size(msg, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize).x + (56.0 if big else 44.0)
		tw = minf(tw, size.x - 40.0)
		var y := tray_bottom() + (78.0 if _combo_visible(run) else 12.0) + float(i) * 54.0
		var tr := Rect2(size.x * 0.5 - tw * 0.5, y - 26.0, tw, 52.0 if big else 44.0)
		var tsb := StyleBoxFlat.new()
		if big:
			tsb.bg_color = Color(0.47, 0.235, 0.063, 0.96)
			tsb.border_color = Color(1.0, 0.886, 0.627, 0.92)
		else:
			tsb.bg_color = Color(0.17, 0.063, 0.094, 0.94)
			tsb.border_color = Color(0.91, 0.76, 0.48, 0.60)
		tsb.set_border_width_all(2)
		tsb.set_corner_radius_all(24)
		draw_style_box(tsb, tr)
		_pill_center_text(tr, msg, fsize, Color(1.0, 0.90, 0.70, a), font)

	# ── 하단 독 ──
	draw_style_box(_sb_dock, Rect2(0.0, dock_top(), size.x, DOCK_H + safe_bottom))
	_draw_dock(run)

	# ── 피버·콤보 금빛 화면 가장자리 글로우 ──
	if run != null and (int(run["combo"]) >= 2 or float(run["fever_t"]) > 0.0):
		var eglow := GameData.tex("res://assets/ui/edge_glow.png")
		if eglow != null:
			var ga := 0.50 + 0.25 * sin(float(_t) * 0.008)
			draw_texture_rect(eglow, Rect2(Vector2.ZERO, size), false, Color(1.0, 1.0, 1.0, ga))


func _combo_visible(run) -> bool:
	if run == null or str(run["status"]) != "play":
		return false
	return int(run["combo"]) >= 2 or float(run["fever_t"]) > 0.0


func _draw_box(i: int, run) -> void:
	var rect := box_rect(i)
	var c := rect.get_center()
	var w := rect.size.x
	var h := rect.size.y
	var an: Dictionary = _anim[i]
	var off_x := 0.0
	var sc := 1.0
	var alpha := 1.0
	var outv: float = float(an["out"].v)
	var inv: float = float(an["in"].v)
	if outv < 1.0:
		# 왼쪽으로 슬라이드 아웃
		off_x = -1.22 * w * outv
		sc = 1.0 - 0.1 * outv
		alpha = 1.0 - 0.85 * outv
	if inv < 1.0:
		# 오른쪽에서 슬라이드 인
		off_x = 1.22 * w * (1.0 - inv)
		sc = 0.9 + 0.1 * inv
		alpha = 0.15 + 0.85 * inv

	var bx: Dictionary = {}
	if run != null and i < run["boxes"].size():
		bx = run["boxes"][i]
	var is_empty: bool = bx.is_empty() or bx["state"] == "empty" or bx["color"] == null
	draw_set_transform(c + Vector2(off_x, 0.0), 0.0, Vector2(sc, sc))
	if is_empty:
		var tex_e := GameData.tex("res://assets/ui/box_empty.png")
		if tex_e != null:
			draw_texture_rect(tex_e, Rect2(-w * 0.5, -h * 0.5, w, h), false, Color(1, 1, 1, alpha))
		var f_t: Font = GameData.font_title
		if f_t != null:
			draw_string(f_t, Vector2(-w * 0.5, -h * 0.5 + 44.0), GameData.t("box_done"), HORIZONTAL_ALIGNMENT_CENTER, w, 22, Color(0.86, 0.75, 0.55, 0.5 * alpha))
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
	# 이름 태그
	_txt_shadow(GameData.font_kr_bold, Vector2(-w * 0.5, -h * 0.5 + 36.0), GameData.color_name(col), 22, Color(1.0, 0.925, 0.80, alpha), HORIZONTAL_ALIGNMENT_CENTER, w)
	# 슬롯 3칸 + 꽂힌 단추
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
			var bi := GameData.tex("res://assets/buttons/btn_%s.png" % bcol)
			if bi != null:
				draw_set_transform(c + Vector2(off_x, 0.0) + lc2, rot, Vector2(psc, psc) * sc)
				var bs := SLOT_SZ * 0.88
				draw_texture_rect(bi, Rect2(-bs * 0.5, -bs * 0.5, bs, bs), false, Color(1, 1, 1, alpha))
				draw_set_transform(c + Vector2(off_x, 0.0), 0.0, Vector2(sc, sc))
	# 뚜껑 닫힘 (lid.v: 1 → 0 으로 떨어지며 오버슈트)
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
	var cy := tray_top() + 178.0
	var total := float(cap) * HOLE_SZ + float(cap - 1) * HOLE_GAP
	var gx := size.x * 0.5 - total * 0.5
	# 라벨
	_txt_shadow(f_kr_b, Vector2(gx - 24.0 - 130.0, cy + 9.0), GameData.t("temp_lab"), 22, Color("#d8c39d"), HORIZONTAL_ALIGNMENT_RIGHT, 130.0)
	# 카운트
	var warn: bool = n >= cap - 1 and n > 0
	_txt_shadow(GameData.font_num, Vector2(gx + total + 22.0, cy + 10.0), "%d/%d" % [n, cap], 24, Color("#ff9c7a") if warn else Color("#e6cf9f"))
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
			var bi := GameData.tex("res://assets/buttons/btn_%s.png" % str(b["c"]))
			if bi != null:
				var bs := HOLE_SZ * 0.86
				draw_set_transform(hc, rot, Vector2(psc, psc))
				draw_texture_rect(bi, Rect2(-bs * 0.5, -bs * 0.5, bs, bs), false)
				draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
		if warn:
			var pul := 0.55 + 0.35 * sin(float(_t) * 0.008)
			draw_arc(hc, HOLE_SZ * 0.5 + 2.0, 0.0, TAU, 28, Color(1.0, 0.42, 0.32, pul), 3.0, true)


func _draw_dock(run) -> void:
	var f_kr_b: Font = GameData.font_kr_bold
	var labels := [GameData.t("dock_sc"), GameData.t("dock_hole"), GameData.t("dock_undo"), GameData.t("dock_codex")]
	var icons := ["res://assets/icons/scissors.png", "res://assets/icons/hole.png", "res://assets/icons/undo.png", "res://assets/icons/box.png"]
	var counts := [int(GameData.save["items"].get("scissors", 0)), int(GameData.save["items"].get("hole", 0)), int(GameData.save["items"].get("undo", 0)), int(GameData.save.get("plushies", []).size())]
	var badges := [str(counts[0]), str(counts[1]), str(counts[2]), "%d/%d" % [counts[3], maxi(1, GameData.chars.size())]]
	var sc_on: bool = run != null and bool(run["scissors"])
	for i in range(4):
		var r := dock_rect(i)
		var active: bool = (i == 0 and sc_on)
		var sb: StyleBoxTexture = _sb_gold if active else _sb_leather
		draw_style_box(sb, r)
		var fcol := Color("#3a2109") if active else Color("#f2dfbc")
		var icol := Color(0.35, 0.20, 0.03, 1.0) if active else Color(1, 1, 1, 1)
		_icon(GameData.tex(str(icons[i])), Rect2(r.position.x + r.size.x * 0.5 - 19.0, r.position.y + 12.0, 38.0, 38.0), icol)
		draw_string(f_kr_b, Vector2(r.position.x, r.position.y + 76.0), str(labels[i]), HORIZONTAL_ALIGNMENT_CENTER, r.size.x, 21, fcol)
		# 뱃지
		var btxt: String = str(badges[i])
		var bw: float = maxf(34.0, f_kr_b.get_string_size(btxt, HORIZONTAL_ALIGNMENT_LEFT, -1, 18).x + 18.0)
		var brect := Rect2(r.position.x + r.size.x - bw - 6.0, r.position.y + 4.0, bw, 28.0)
		var bsb := StyleBoxFlat.new()
		bsb.bg_color = Color(0.35, 0.20, 0.03, 0.95) if active else Color(0.54, 0.11, 0.19, 0.95)
		bsb.border_color = Color(0.94, 0.78, 0.51, 0.7)
		bsb.set_border_width_all(1)
		bsb.set_corner_radius_all(14)
		draw_style_box(bsb, brect)
		var dim := 0.55 if (i < 3 and int(counts[i]) <= 0) else 1.0
		draw_string(f_kr_b, Vector2(brect.position.x, brect.position.y + 21.0), btxt, HORIZONTAL_ALIGNMENT_CENTER, brect.size.x, 18, Color(1.0, 0.9, 0.7, dim))
