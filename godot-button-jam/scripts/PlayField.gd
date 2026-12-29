extends Node2D
## PlayField.gd — Button Jam: Stitched 게임 루프
##  · 판(plate) = RigidBody2D(Board.gd) 다층 물리 추락 · 단추(핀) 뽑기 · 실(Tension & Snip) · 황금 가위
##  · 상자 3칸 큐 + 임시 구멍(5~8칸) + 콤보 피버 보너스 흡입 + 되돌리기(언두 스냅샷)
##  · 점수/금화/별점(★★★) · 연출(FX · CPUParticles2D 실밥 조각 · 먼지 · 충격파 · 글린트)
##  · 렌더는 화면(논리) px 좌표계, 스테이지 데이터는 360×480 design 좌표(× s 매핑).

signal stage_cleared(stars: int)
signal stage_failed
signal resume_requested
signal toast_requested(msg: String, big: bool)

const PW := 360.0
const PH := 480.0
const R := 24.0
const HITR := 32.0
const PAD := 38.0
const TEMP_BASE := 5
const TEMP_MAX := 8
const VIS_BOXES := 3
const FALL_ACCEL_DESIGN := 2300.0
const BOARD_SCRIPT := preload("res://scripts/Board.gd")

var run = null
var s := 1.85
var origin := Vector2.ZERO
var play_rect := Rect2(0.0, 300.0, 720.0, 880.0)
var run_seq := 0

var hud = null
var modals = null
var sfx = null

var _soft_shadow: Texture2D
var _glow_tex: Texture2D
var _scissor_tex: Texture2D
var _thread_scrap_tex: Texture2D
var _confetti_tex: Texture2D

var ptr := {"down": false, "x": 0.0, "y": 0.0, "x0": 0.0, "y0": 0.0, "mode": "", "swipe": [], "inside": false}
var _last_toast_key := ""
var _last_toast_at := -100000


func _ready() -> void:
	_soft_shadow = GameData.tex("res://assets/fx/soft_shadow.png")
	_glow_tex = GameData.tex("res://assets/fx/glow.png")
	_scissor_tex = GameData.tex("res://assets/fx/scissors_cursor.png")
	_thread_scrap_tex = GameData.tex("res://assets/fx/thread_scrap.png")
	_confetti_tex = GameData.tex("res://assets/fx/confetti.png")
	set_process(true)
	set_physics_process(true)


func now_ms() -> int:
	return Time.get_ticks_msec()


# ───────────────────────── layout ─────────────────────────
func set_play_rect(rect: Rect2) -> void:
	if rect.size.x < 20.0 or rect.size.y < 20.0:
		return
	var ns := minf(rect.size.x / PW, rect.size.y / PH)
	var no := rect.position + (rect.size - Vector2(PW, PH) * ns) * 0.5
	play_rect = rect
	if absf(ns - s) < 0.001 and no.distance_to(origin) < 0.5:
		s = ns
		origin = no
		return
	var old_s := s
	var old_o := origin
	s = ns
	origin = no
	if run != null:
		_rescale_run(old_s, old_o)


func to_screen(v: Vector2) -> Vector2:
	return origin + v * s


func to_design(p: Vector2) -> Vector2:
	return (p - origin) / s


func _rescale_run(old_s: float, old_o: Vector2) -> void:
	var k := s / old_s
	if k <= 0.0001:
		return
	for bd in run["boards"]:
		bd.global_position = origin + (bd.global_position - old_o) * k
		bd.w *= k
		bd.h *= k
		bd.pad *= k
		bd.unit = s
		bd.fall_accel = FALL_ACCEL_DESIGN * s
		bd.linear_velocity *= k
		for p in bd.pins:
			p["local"] = Vector2(p["local"]) * k
			p["anchor"] = origin + (Vector2(p["anchor"]) - old_o) * k
	for btn in run["buttons"]:
		btn["lx"] = float(btn["lx"]) * k
		btn["ly"] = float(btn["ly"]) * k
		btn["x"] = origin.x + (float(btn["x"]) - old_o.x) * k
		btn["y"] = origin.y + (float(btn["y"]) - old_o.y) * k
		btn["anchor"] = origin + (Vector2(btn["anchor"]) - old_o) * k
		if btn["last_pos"] != null:
			btn["last_pos"] = origin + (Vector2(btn["last_pos"]) - old_o) * k
		var an = btn["anim"]
		if an != null:
			for kk in ["from", "to", "ctrl", "cur"]:
				an[kk] = origin + (Vector2(an[kk]) - old_o) * k
	for f in run["fx"]:
		f["pos"] = origin + (Vector2(f["pos"]) - old_o) * k
		if f.has("vel"):
			f["vel"] = Vector2(f["vel"]) * k
		if f.has("size"):
			f["size"] = float(f["size"]) * k
		if f.has("max_r"):
			f["max_r"] = float(f["max_r"]) * k
		if f.has("len"):
			f["len"] = float(f["len"]) * k
	# 상자/임시 구멍에 꽂힌 단추는 새 HUD 슬롯 중심으로 재고정
	for btn in run["buttons"]:
		if btn["state"] == "box":
			for i in range(run["boxes"].size()):
				var bx = run["boxes"][i]
				var idx: int = bx["filled"].find(btn["id"])
				if idx >= 0:
					btn["last_pos"] = slot_design(i, idx)
					break
		elif btn["state"] == "temp":
			btn["last_pos"] = hole_design(int(btn["temp_slot"]))


# ───────────────────────── helpers ─────────────────────────
func toast(msg: String, big: bool = false) -> void:
	toast_requested.emit(msg, big)


func toast_once(key: String, msg: String, gap: int = 1400) -> void:
	var n := now_ms()
	if key == _last_toast_key and n - _last_toast_at < gap:
		return
	_last_toast_key = key
	_last_toast_at = n
	toast(msg)


func vibrate(ms: int) -> void:
	if sfx != null:
		sfx.vibrate(ms)


func play_sfx(name: String, vol_db: float = 0.0) -> void:
	if sfx != null:
		sfx.play(name, vol_db)


func shake(amp: float, dur: float) -> void:
	if run == null:
		return
	var cur: Dictionary = run["shake"]
	var ts := now_ms()
	var left := 0.0
	if float(cur["t0"]) + float(cur["dur"]) > float(ts):
		left = float(cur["amp"]) * (1.0 - (float(ts) - float(cur["t0"])) / float(cur["dur"]))
	run["shake"] = {"amp": maxf(left, amp), "t0": ts, "dur": dur}


func after(ms: float, fn: Callable) -> void:
	if run == null:
		return
	var seq: int = int(run["seq"])
	run["timers"] = int(run["timers"]) + 1
	var tm := get_tree().create_timer(ms / 1000.0)
	tm.timeout.connect(func():
		if run == null or int(run.get("seq", -1)) != seq:
			return
		run["timers"] = maxi(0, int(run["timers"]) - 1)
		fn.call())


func slot_design(i: int, k: int) -> Vector2:
	if hud != null:
		return hud.box_slot_center(i, k)
	return to_screen(Vector2(PW * 0.5, -30.0))


func hole_design(k: int) -> Vector2:
	if hud != null:
		return hud.hole_center(k)
	return to_screen(Vector2(PW * 0.5, -20.0))


func box_center(i: int) -> Vector2:
	if hud != null:
		return hud.box_center(i)
	return to_screen(Vector2(PW * 0.5, -40.0))


# ───────────────────────── stage build ─────────────────────────
func clear_stage_nodes() -> void:
	if run != null:
		for bd in run["boards"]:
			if is_instance_valid(bd):
				bd.queue_free()
	for c in get_children():
		if c is CPUParticles2D:
			c.queue_free()
	run = null


func start_stage(idx: int) -> void:
	idx = clampi(idx, 0, GameData.stages.size() - 1)
	build_stage(idx)
	var st: Dictionary = run["stage"]
	GameData.save["lastStage"] = idx
	GameData.save_now()
	toast(GameData.t("stage_sub", {"n": int(st["id"]), "name": GameData.stage_name(st)}), true)
	play_sfx("slide")


func build_stage(idx: int) -> void:
	clear_stage_nodes()
	var st: Dictionary = GameData.stages[idx]
	run_seq += 1
	run = {
		"idx": idx, "stage": st, "seq": run_seq,
		"boards": [], "board_by_id": {}, "board_state": {}, "board_spec": {},
		"buttons": [], "btn_by_id": {}, "threads": [],
		"queue": [], "cursor": 0, "boxes": [], "temp": [], "temp_cap": TEMP_BASE,
		"vortex": {}, "anims": [], "fx": [], "timers": 0,
		"score": 0, "combo": 0, "combo_until": 0, "fever_t": 0.0, "boxes_done": 0,
		"scissors": false, "scissors_t": 0,
		"status": "play", "undo_stack": [], "t0": now_ms(), "elapsed": 0.0,
		"shake": {"amp": 0.0, "t0": 0, "dur": 1},
		"max_temp": 0, "undo_used": 0, "stars": 0,
	}
	for bd in st["boards"]:
		var bid := str(bd["id"])
		run["board_spec"][bid] = bd
		var node = _spawn_board(bd)
		run["boards"].append(node)
		run["board_by_id"][bid] = node
		run["board_state"][bid] = "alive"
	for bt in st["buttons"]:
		var bid2 := str(bt["b"])
		var spec: Dictionary = run["board_spec"][bid2]
		var bnode = run["board_by_id"].get(bid2)
		var lx := (float(bt["x"]) - float(spec["x"])) * s
		var ly := (float(bt["y"]) - float(spec["y"])) * s
		var anchor := to_screen(Vector2(float(bt["x"]), float(bt["y"])))
		var btn := {
			"id": str(bt["id"]), "board_id": bid2, "c": str(bt["c"]),
			"lx": lx, "ly": ly, "anchor": anchor,
			"x": anchor.x, "y": anchor.y, "state": "on", "anim": null, "last_pos": null, "temp_slot": -1,
		}
		run["btn_by_id"][btn["id"]] = btn
		run["buttons"].append(btn)
		if bnode != null:
			bnode.pin_add(btn["id"], Vector2(lx, ly), anchor)
	for th in st["threads"]:
		var a = run["btn_by_id"].get(str(th[0]))
		var b = run["btn_by_id"].get(str(th[1]))
		if a == null or b == null:
			continue
		run["threads"].append({"a": a, "b": b, "color": str(th[2]) if th.size() > 2 else "gold",
			"alive": true, "vib": 0.0, "seed": randf() * 10.0, "cut": false})
	run["queue"] = st["queue"].duplicate()
	for i in range(VIS_BOXES):
		var c = null
		if int(run["cursor"]) < run["queue"].size():
			c = run["queue"][int(run["cursor"])]
			run["cursor"] = int(run["cursor"]) + 1
		run["boxes"].append({"color": c, "filled": [], "state": "active" if c != null else "empty"})
	for i in range(TEMP_BASE):
		run["temp"].append(null)
	ptr["down"] = false
	ptr["mode"] = ""
	ptr["swipe"] = []
	if hud != null:
		hud.on_stage_built()
	queue_redraw()


func _spawn_board(spec: Dictionary):
	var b = BOARD_SCRIPT.new()
	b.board_id = str(spec["id"])
	b.layer = int(spec["layer"])
	b.mat = str(spec["mat"])
	b.w = float(spec["w"]) * s
	b.h = float(spec["h"]) * s
	b.pad = PAD * s
	b.unit = s
	b.fall_accel = FALL_ACCEL_DESIGN * s
	var st: Dictionary = run["stage"] if run != null else GameData.stages[0]
	b.tex = GameData.tex("res://assets/boards/s%d_%s.png" % [int(st["id"]), str(spec["id"])])
	b.position = to_screen(Vector2(float(spec["x"]), float(spec["y"])))
	add_child(b)
	return b


# ───────────────────────── fx ─────────────────────────
func spawn_sparks(pos: Vector2, n: int, color: Color, speed: float = 1.0) -> void:
	if run == null:
		return
	for i in range(n):
		var ang := randf() * TAU
		var sp := (0.5 + randf() * 1.5) * speed * 60.0 * s
		run["fx"].append({
			"t": "spark", "pos": pos, "vel": Vector2(cos(ang) * sp, sin(ang) * sp - 0.4 * 60.0 * s),
			"grav": 0.045 * 3600.0 * s, "life": 380.0 + randf() * 320.0, "t0": now_ms(),
			"color": color, "size": (1.3 + randf() * 2.0) * s,
		})


func spawn_ring(pos: Vector2, color: Color, max_r: float, life: float) -> void:
	if run == null:
		return
	run["fx"].append({"t": "ring", "pos": pos, "color": color, "max_r": max_r, "life": life, "t0": now_ms()})


func spawn_text(pos: Vector2, txt: String, size_d: float = 18.0, color: Color = Color(1.0, 0.902, 0.69, 1.0), life: float = 720.0, rise_d: float = 30.0) -> void:
	if run == null:
		return
	run["fx"].append({"t": "text", "pos": pos, "str": txt, "size": size_d * s, "color": color,
		"life": life, "rise": rise_d * s, "t0": now_ms()})


func spawn_slash(pos: Vector2, ang: float, len_d: float = 70.0, life: float = 330.0) -> void:
	if run == null:
		return
	run["fx"].append({"t": "slash", "pos": pos, "ang": ang, "len": len_d * s, "life": life, "t0": now_ms()})


func spawn_dust(pos: Vector2, n: int, color: Color = Color(0.54, 0.463, 0.376, 1.0)) -> void:
	if run == null:
		return
	for i in range(n):
		run["fx"].append({
			"t": "dust", "pos": pos + Vector2(randf_range(-30.0, 30.0), randf_range(-8.0, 8.0)) * s,
			"vel": Vector2(randf_range(-1.1, 1.1), randf_range(-1.3, -0.25)) * 60.0 * s,
			"life": 380.0 + randf() * 240.0, "t0": now_ms(),
			"size": (3.0 + randf() * 5.0) * s, "color": color,
		})


func spawn_sparkle(pos: Vector2) -> void:
	## 꽂힘 스펙큘러 반짝임(4갈래 별)
	if run == null:
		return
	run["fx"].append({"t": "sparkle", "pos": pos, "life": 320.0, "t0": now_ms(), "size": 30.0 * s})


func update_fx(delta: float) -> void:
	if run == null:
		return
	var ts := now_ms()
	var frame_k := delta * 60.0
	var keep: Array = []
	for f in run["fx"]:
		if float(ts - int(f["t0"])) >= float(f["life"]):
			continue
		if f["t"] == "spark":
			f["pos"] = Vector2(f["pos"]) + Vector2(f["vel"]) * delta
			var v: Vector2 = f["vel"]
			v.y += float(f["grav"]) * delta
			v.x *= pow(0.985, frame_k)
			f["vel"] = v
		elif f["t"] == "dust":
			f["pos"] = Vector2(f["pos"]) + Vector2(f["vel"]) * delta
			var v2: Vector2 = f["vel"]
			v2.y *= pow(0.985, frame_k)
			f["vel"] = v2
		keep.append(f)
	run["fx"] = keep


func _release_particle(p: Node, life: float) -> void:
	var tm := get_tree().create_timer(life + 0.35)
	tm.timeout.connect(func():
		if is_instance_valid(p):
			p.queue_free())


func spawn_thread_particles(pos: Vector2, col: Color) -> void:
	## 실 끊길 때 실밥 조각 파티클 (CPUParticles2D)
	var p := CPUParticles2D.new()
	p.emitting = false
	p.one_shot = true
	p.amount = 16
	p.lifetime = 0.55
	p.explosiveness = 0.95
	p.texture = _thread_scrap_tex
	p.direction = Vector2(0.0, -1.0)
	p.spread = 180.0
	p.gravity = Vector2(0.0, 520.0)
	p.initial_velocity_min = 90.0 * s
	p.initial_velocity_max = 290.0 * s
	p.angular_velocity_min = -420.0
	p.angular_velocity_max = 420.0
	p.scale_amount_min = 0.30 * s
	p.scale_amount_max = 0.62 * s
	p.color = col
	p.position = pos
	p.z_index = 6
	add_child(p)
	p.emitting = true
	_release_particle(p, 0.55)


func spawn_confetti(pos: Vector2, amount: int = 46, width_d: float = 320.0) -> void:
	## 3별 클리어 · 언박싱 축하용 색종이 (CPUParticles2D)
	var p := CPUParticles2D.new()
	p.emitting = false
	p.one_shot = true
	p.amount = amount
	p.lifetime = 2.2
	p.explosiveness = 0.9
	p.texture = _confetti_tex
	p.direction = Vector2(0.0, 1.0)
	p.spread = 38.0
	p.gravity = Vector2(0.0, 780.0)
	p.initial_velocity_min = 300.0
	p.initial_velocity_max = 720.0
	p.angular_velocity_min = -520.0
	p.angular_velocity_max = 520.0
	p.scale_amount_min = 0.45
	p.scale_amount_max = 0.95
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(width_d * s * 0.5, 6.0)
	var g := Gradient.new()
	g.colors = PackedColorArray([Color("#e8c27a"), Color("#d4536b"), Color("#7fd0c0"), Color("#f4e1bb"), Color("#b06fd8"), Color("#ffb14a")])
	g.offsets = PackedFloat32Array([0.0, 0.2, 0.4, 0.55, 0.75, 1.0])
	p.color_initial_ramp = g
	p.position = pos
	p.z_index = 8
	add_child(p)
	p.emitting = true
	_release_particle(p, 2.2)


func spawn_dust_burst(pos: Vector2) -> void:
	## 판 착지 충격파 + 먼지 (CPUParticles2D)
	var p := CPUParticles2D.new()
	p.emitting = false
	p.one_shot = true
	p.amount = 18
	p.lifetime = 0.7
	p.explosiveness = 0.9
	p.texture = GameData.tex("res://assets/fx/glow.png")
	p.direction = Vector2(0.0, -1.0)
	p.spread = 80.0
	p.gravity = Vector2(0.0, -90.0)
	p.initial_velocity_min = 60.0 * s
	p.initial_velocity_max = 240.0 * s
	p.scale_amount_min = 0.12 * s
	p.scale_amount_max = 0.34 * s
	p.color = Color(0.72, 0.62, 0.50, 0.55)
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(90.0 * s, 4.0)
	p.position = pos
	p.z_index = 4
	add_child(p)
	p.emitting = true
	_release_particle(p, 0.7)


# ───────────────────────── geometry / picking ─────────────────────────
func btn_world(btn: Dictionary) -> Vector2:
	if btn["anim"] != null:
		return Vector2(btn["anim"]["cur"])
	if btn["state"] == "on":
		var bnode = run["board_by_id"].get(btn["board_id"])
		if bnode != null and bnode.state_kind != "fallen":
			return bnode.global_transform * Vector2(float(btn["lx"]), float(btn["ly"]))
	if btn["last_pos"] != null:
		return Vector2(btn["last_pos"])
	return Vector2(float(btn["x"]), float(btn["y"]))


func board_contains(bnode, p: Vector2, margin: float) -> bool:
	if bnode == null or bnode.state_kind == "fallen":
		return false
	var local: Vector2 = bnode.global_transform.affine_inverse() * p
	return absf(local.x) <= bnode.w * 0.5 - margin and absf(local.y) <= bnode.h * 0.5 - margin


func is_covered(btn) -> bool:
	if btn == null or btn["state"] != "on":
		return false
	var bnode = run["board_by_id"].get(btn["board_id"])
	if bnode == null or bnode.state_kind != "alive":
		return false
	var p := btn_world(btn)
	for ob in run["boards"]:
		if ob == bnode or ob.state_kind != "alive" or ob.layer >= bnode.layer:
			continue
		if board_contains(ob, p, 2.0 * s):
			return true
	return false


func pick_button_at(p_design: Vector2) -> Variant:
	## 위 레이어(작은 layer 숫자)부터 픽업
	var p := to_screen(p_design)
	var layers: Array = []
	for bnode in run["boards"]:
		if bnode.state_kind == "alive" and not layers.has(bnode.layer):
			layers.append(bnode.layer)
	layers.sort()
	for layer_now in layers:
		for btn in run["buttons"]:
			if btn["state"] != "on":
				continue
			var bnode = run["board_by_id"].get(btn["board_id"])
			if bnode == null or bnode.state_kind != "alive" or bnode.layer != layer_now:
				continue
			if is_covered(btn):
				continue
			if btn_world(btn).distance_to(p) <= HITR * s:
				return btn
	return null


func covered_button_at(p_design: Vector2) -> Variant:
	var p := to_screen(p_design)
	for btn in run["buttons"]:
		if btn["state"] != "on":
			continue
		var bnode = run["board_by_id"].get(btn["board_id"])
		if bnode == null or bnode.state_kind != "alive":
			continue
		if not is_covered(btn):
			continue
		if btn_world(btn).distance_to(p) <= HITR * s:
			return btn
	return null


# ───────────────────────── undo ─────────────────────────
func _boxes_closing() -> bool:
	for bx in run["boxes"]:
		if bx["state"] == "closing":
			return true
	return false


func push_undo() -> void:
	if run == null:
		return
	var can: bool = run["anims"].is_empty() and not _boxes_closing() and int(run["timers"]) == 0
	if not can:
		run["undo_stack"].append(null)
		return
	var btn_states: Array = []
	for b in run["buttons"]:
		btn_states.append(b["state"])
	var boxes: Array = []
	for bx in run["boxes"]:
		boxes.append({"color": bx["color"], "filled": bx["filled"].duplicate(), "state": bx["state"]})
	var bstates: Array = []
	var bposes: Array = []
	for spec in run["stage"]["boards"]:
		var bid := str(spec["id"])
		bstates.append(str(run["board_state"].get(bid, "alive")))
		var bnode = run["board_by_id"].get(bid)
		if bnode != null:
			bposes.append({"p": bnode.global_position, "a": bnode.rotation})
		else:
			bposes.append({"p": to_screen(Vector2(float(spec["x"]), float(spec["y"]))), "a": 0.0})
	run["undo_stack"].append({
		"btn_states": btn_states, "boxes": boxes, "cursor": int(run["cursor"]),
		"temp": run["temp"].duplicate(), "temp_cap": int(run["temp_cap"]),
		"vortex": run["vortex"].duplicate(true),
		"score": int(run["score"]), "combo": int(run["combo"]), "combo_until": int(run["combo_until"]),
		"fever_t": float(run["fever_t"]), "boxes_done": int(run["boxes_done"]),
		"board_states": bstates, "board_poses": bposes,
	})
	while run["undo_stack"].size() > 60:
		run["undo_stack"].pop_front()


func do_undo() -> bool:
	if run == null:
		return false
	if not run["anims"].is_empty() or _boxes_closing() or int(run["timers"]) > 0:
		toast(GameData.t("t_no_undo"))
		return false
	var idx: int = run["undo_stack"].size() - 1
	while idx >= 0 and run["undo_stack"][idx] == null:
		idx -= 1
	if idx < 0:
		toast(GameData.t("t_no_undo"))
		return false
	var snap: Dictionary = run["undo_stack"][idx]
	run["undo_stack"].resize(idx)
	# 1) 모든 핀 제거
	for bnode in run["boards"]:
		bnode.pins.clear()
	# 2) 판 자세 복원 (떨어진 판은 다시 만들어 넣는다)
	var specs: Array = run["stage"]["boards"]
	for i in range(specs.size()):
		var spec: Dictionary = specs[i]
		var bid := str(spec["id"])
		var bs := str(snap["board_states"][i])
		var bp: Dictionary = snap["board_poses"][i]
		var bnode = run["board_by_id"].get(bid)
		if bs == "fallen":
			if bnode != null and is_instance_valid(bnode):
				run["boards"].erase(bnode)
				bnode.queue_free()
			run["board_by_id"][bid] = null
			run["board_state"][bid] = "fallen"
		else:
			if bnode == null or not is_instance_valid(bnode):
				bnode = _spawn_board(spec)
				run["boards"].append(bnode)
				run["board_by_id"][bid] = bnode
			bnode.state_kind = bs
			bnode.thud = false
			bnode.global_position = Vector2(bp["p"])
			bnode.rotation = float(bp["a"])
			bnode.linear_velocity = Vector2.ZERO
			bnode.angular_velocity = 0.0
			run["board_state"][bid] = bs
	# 3) 단추 상태 + 핀 복원
	for i in range(run["buttons"].size()):
		var btn = run["buttons"][i]
		var prev := str(snap["btn_states"][i])
		btn["anim"] = null
		btn["state"] = prev
		if prev == "on":
			btn["last_pos"] = null
			var bnode2 = run["board_by_id"].get(btn["board_id"])
			if bnode2 != null and bnode2.state_kind == "alive":
				bnode2.pin_add(btn["id"], Vector2(float(btn["lx"]), float(btn["ly"])), Vector2(btn["anchor"]))
	# 4) 판 freeze 재조정
	for bnode3 in run["boards"]:
		bnode3.apply_hold_freeze()
	# 5) 나머지 상태 복원
	var boxes: Array = []
	for bxs in snap["boxes"]:
		boxes.append({"color": bxs["color"], "filled": bxs["filled"].duplicate(), "state": bxs["state"]})
	run["boxes"] = boxes
	run["cursor"] = int(snap["cursor"])
	run["temp"] = snap["temp"].duplicate()
	run["temp_cap"] = int(snap["temp_cap"])
	run["vortex"] = snap["vortex"].duplicate(true)
	run["score"] = int(snap["score"])
	run["combo"] = int(snap["combo"])
	run["combo_until"] = int(snap["combo_until"])
	run["fever_t"] = float(snap["fever_t"])
	run["boxes_done"] = int(snap["boxes_done"])
	if hud != null:
		hud.on_undo_restored()
	if str(run["status"]) == "fail":
		run["status"] = "play"
		resume_requested.emit()
	play_sfx("click")
	queue_redraw()
	return true


func use_undo() -> bool:
	if run == null:
		return false
	if int(GameData.save["items"].get("undo", 0)) <= 0:
		if modals != null:
			modals.show_shop()
		return false
	if do_undo():
		GameData.save["items"]["undo"] = int(GameData.save["items"]["undo"]) - 1
		run["undo_used"] = int(run["undo_used"]) + 1
		GameData.save_now()
		toast(GameData.t("t_undo_done"))
		return true
	return false


# ───────────────────────── pluck / fly / arrive ─────────────────────────
func vortex_room(c: String) -> bool:
	var rem := 0
	for i in range(int(run["cursor"]), run["queue"].size()):
		if str(run["queue"][i]) == c:
			rem += 1
	var used := 0
	if run["vortex"].has(c):
		used = run["vortex"][c].size()
	return rem - used > 0


func try_pluck(btn, opts: Dictionary = {}) -> bool:
	if run == null or str(run["status"]) != "play":
		return false
	if btn == null or btn["state"] != "on":
		return false
	var bnode = run["board_by_id"].get(btn["board_id"])
	if bnode == null or bnode.state_kind != "alive":
		return false
	var force: bool = bool(opts.get("force", false))
	if not force and is_covered(btn):
		return false
	var target = null
	for i in range(run["boxes"].size()):
		var bx: Dictionary = run["boxes"][i]
		if bx["state"] == "active" and bx["color"] == btn["c"] and bx["filled"].size() < 3:
			target = {"type": "box", "i": i, "slot": bx["filled"].size()}
			break
	if target == null and float(run["fever_t"]) > 0.0 and vortex_room(str(btn["c"])):
		target = {"type": "vortex"}
	if target == null:
		var k := -1
		for i in range(run["temp"].size()):
			if run["temp"][i] == null:
				k = i
				break
		if k >= 0:
			target = {"type": "temp", "slot": k}
	if target == null:
		fail_game()
		return false
	push_undo()
	var from := btn_world(btn)
	bnode.pin_remove(str(btn["id"]))
	if bnode.state_kind == "falling" and str(run["board_state"].get(bnode.board_id, "alive")) == "alive":
		run["board_state"][bnode.board_id] = "falling"
		play_sfx("fall")
		vibrate(60)
		shake(6.0, 320.0)
		spawn_dust(bnode.global_position, 7, Color("#b08f6c"))
	for th in run["threads"]:
		if th["alive"] and (th["a"] == btn or th["b"] == btn):
			snap_thread(th, btn, from)
	var to := Vector2.ZERO
	if target["type"] == "box":
		run["boxes"][target["i"]]["filled"].append(btn["id"])
		to = slot_design(int(target["i"]), int(target["slot"]))
	elif target["type"] == "temp":
		run["temp"][int(target["slot"])] = btn["id"]
		to = hole_design(int(target["slot"]))
		_note_temp_usage()
	else:
		if not run["vortex"].has(btn["c"]):
			run["vortex"][btn["c"]] = []
		run["vortex"][btn["c"]].append(btn["id"])
		to = to_screen(Vector2(PW * 0.5 + randf_range(-46.0, 46.0), -28.0))
	start_fly(btn, from, to, target, float(opts.get("dur", 420.0)))
	play_sfx("pluck")
	vibrate(20)
	spawn_sparks(from, 6, Color(str(GameData.COLOR_INFO[btn["c"]]["glow"])), 1.1)
	GameData.daily_progress_add("pluck", 1)
	if run != null:
		run["max_temp"] = maxi(int(run["max_temp"]), _temp_used())
	queue_redraw()
	return true


func _temp_used() -> int:
	var n := 0
	for t in run["temp"]:
		if t != null:
			n += 1
	return n


func _note_temp_usage() -> void:
	var n := _temp_used()
	run["max_temp"] = maxi(int(run["max_temp"]), n)
	var cap := int(run["temp_cap"])
	if n >= cap - 1 and n > 0:
		toast_once("tempwarn", GameData.t("t_temp_warn"))


func snap_thread(th: Dictionary, pulled, from: Vector2) -> void:
	if not th["alive"]:
		return
	var other = th["b"] if th["a"] == pulled else th["a"]
	var pa := btn_world(th["a"])
	var pb := btn_world(th["b"])
	var mid: Vector2 = (pa + pb) * 0.5
	th["alive"] = false
	play_sfx("ting")
	vibrate(35)
	var tcol := Color(str(GameData.THREAD_COLOR.get(str(th["color"]), "#eab94e")))
	spawn_ring(mid, tcol, 44.0 * s, 480.0)
	spawn_text(mid + Vector2(0.0, -10.0 * s), GameData.t("f_ting"), 18.0, Color("#ffe0a0"), 700.0)
	spawn_thread_particles(mid, tcol)
	if other != null:
		var ob = run["board_by_id"].get(other["board_id"])
		if ob != null and ob.state_kind == "alive":
			jolt_board(ob, from)


func jolt_board(bnode, _pt: Vector2) -> void:
	if bnode == null or bnode.state_kind != "alive":
		return
	var mag := 1.02 if bnode.pins.size() <= 1 else 3.0
	if randf() < 0.5:
		mag = -mag
	bnode.apply_jolt(mag)
	bnode.jolt_t = now_ms()
	play_sfx("wobble")


func start_fly(btn: Dictionary, from: Vector2, to: Vector2, target: Dictionary, dur: float = 420.0) -> Dictionary:
	var is_box: bool = str(target["type"]) == "box"
	var ctrl: Vector2
	if is_box or str(target["type"]) == "temp":
		ctrl = Vector2((from.x + to.x) * 0.5 + (-26.0 if from.x < to.x else 26.0) * s,
			minf(from.y, to.y) - (78.0 if is_box else 54.0) * s)
	else:
		ctrl = Vector2(from.x + (to.x - from.x) * 0.25, from.y - 50.0 * s)
	var an := {
		"btn": btn, "target": target, "t0": now_ms(), "dur": dur,
		"from": from, "to": to, "ctrl": ctrl, "cur": from,
		"spin": (1.0 if randf() < 0.5 else -1.0) * randf_range(1.3, 2.0) * PI,
		"dir": 1.0 if randf() < 0.5 else -1.0,
		"turns": 1.4, "scale1": 0.60 if is_box else 0.64,
	}
	btn["anim"] = an
	btn["state"] = "fly"
	run["anims"].append(an)
	return an


func arrive(an: Dictionary) -> void:
	if run == null or not run["anims"].has(an):
		return
	run["anims"].erase(an)
	var btn: Dictionary = an["btn"]
	var tg: Dictionary = an["target"]
	btn["anim"] = null
	btn["last_pos"] = an["to"]
	var to: Vector2 = an["to"]
	if tg["type"] == "box":
		btn["state"] = "box"
		play_sfx("clack")
		vibrate(20)
		spawn_ring(to, Color(str(GameData.COLOR_INFO[btn["c"]]["glow"])), 18.0 * s, 320.0)
		spawn_sparks(to, 5, Color("#ffe2a0"), 0.6)
		spawn_sparkle(to)
		add_score(15 if float(run["fever_t"]) > 0.0 else 10)
		add_coins(1)
		if hud != null:
			hud.on_slot_pop(int(tg["i"]), int(tg["slot"]))
		check_box_complete(int(tg["i"]))
	elif tg["type"] == "temp":
		btn["state"] = "temp"
		btn["temp_slot"] = int(tg["slot"])
		play_sfx("clack2")
		vibrate(20)
		spawn_ring(to, Color("#c9a86a"), 14.0 * s, 260.0)
		add_score(2)
		if hud != null:
			hud.on_hole_pop(int(tg["slot"]))
	else:
		btn["state"] = "vortex"
		spawn_sparks(to + Vector2(0.0, 26.0 * s), 12, Color("#ffd76a"), 1.3)
		spawn_ring(to_screen(Vector2(PW * 0.5, 16.0)), Color("#ffd76a"), 36.0 * s, 420.0)
		spawn_text(to_screen(Vector2(PW * 0.5, 40.0)), GameData.t("t_vortex"), 15.0, Color("#ffe2a0"), 820.0)
		play_sfx("fever")
		add_score(25)
		add_coins(1)
	check_stage_end()
	queue_redraw()


func add_score(n: int) -> void:
	if run != null:
		run["score"] = int(run["score"]) + n


func add_coins(n: int) -> void:
	GameData.add_coins(n)


func check_box_complete(i: int) -> void:
	var bx: Dictionary = run["boxes"][i]
	if bx["state"] != "active" or bx["color"] == null:
		return
	if bx["filled"].size() != 3:
		return
	for id in bx["filled"]:
		var b = run["btn_by_id"].get(str(id))
		if b == null or b["state"] != "box":
			return
	complete_box(i)


func complete_box(i: int) -> void:
	var bx: Dictionary = run["boxes"][i]
	bx["state"] = "closing"
	play_sfx("box_close")
	vibrate(30)
	shake(3.5, 170.0)
	var c := box_center(i)
	spawn_text(c, GameData.t("f_tak"), 20.0, Color("#ffe2a0"), 640.0, 24.0)
	spawn_ring(c, Color("#ffd98c"), 46.0 * s, 400.0)
	run["score"] = int(run["score"]) + 25 + mini(int(run["combo"]), 8) * 5
	run["boxes_done"] = int(run["boxes_done"]) + 1
	run["combo"] = int(run["combo"]) + 1
	run["combo_until"] = now_ms() + 4200
	run["fever_t"] = 5.0
	add_coins(3)
	if int(run["combo"]) >= 2:
		play_sfx("fever")
		toast(GameData.t("t_fever"))
	else:
		play_sfx("key")
	if hud != null:
		hud.on_box_close(i)
	after(330.0, func():
		if hud != null:
			hud.on_box_out(i)
		play_sfx("slide"))
	after(540.0, func():
		var nxt = null
		if int(run["cursor"]) < run["queue"].size():
			nxt = run["queue"][int(run["cursor"])]
			run["cursor"] = int(run["cursor"]) + 1
		run["boxes"][i] = {"color": nxt, "filled": [], "state": "active" if nxt != null else "empty"}
		if hud != null:
			hud.on_box_in(i, nxt != null)
		after(170.0 if nxt != null else 30.0, func(): drain_color(i))
		after(440.0 if nxt != null else 120.0, func(): check_stage_end()))


func drain_color(i: int) -> void:
	if run == null:
		return
	var bx: Dictionary = run["boxes"][i]
	if bx["state"] != "active" or bx["color"] == null:
		return
	var c := str(bx["color"])
	if run["vortex"].has(c):
		var vx: Array = run["vortex"][c]
		while vx.size() > 0 and bx["filled"].size() < 3:
			var id = vx.pop_front()
			var btn = run["btn_by_id"].get(str(id))
			if btn == null or btn["state"] != "vortex":
				continue
			fly_to_box(btn, i, to_screen(Vector2(PW * 0.5, 0.0)))
		if vx.size() == 0:
			run["vortex"].erase(c)
	for k in range(run["temp"].size()):
		if bx["filled"].size() >= 3:
			break
		var id2 = run["temp"][k]
		if id2 == null:
			continue
		var btn2 = run["btn_by_id"].get(str(id2))
		if btn2 == null or btn2["c"] != c or btn2["state"] != "temp":
			continue
		var from: Vector2 = Vector2(btn2["last_pos"]) if btn2["last_pos"] != null else hole_design(k)
		run["temp"][k] = null
		fly_to_box(btn2, i, from)


func fly_to_box(btn: Dictionary, i: int, from: Vector2) -> void:
	var bx: Dictionary = run["boxes"][i]
	if bx["filled"].size() >= 3:
		return
	var slot: int = bx["filled"].size()
	bx["filled"].append(btn["id"])
	start_fly(btn, from, slot_design(i, slot), {"type": "box", "i": i, "slot": slot}, 360.0)
	play_sfx("pluck", -3.0)


# ───────────────────────── scissors ─────────────────────────
func toggle_scissors(force) -> void:
	if run == null or str(run["status"]) != "play":
		return
	var on: bool = (not bool(run["scissors"])) if force == null else bool(force)
	if on:
		if int(GameData.save["items"].get("scissors", 0)) <= 0:
			if modals != null:
				modals.show_shop()
			return
		run["scissors"] = true
		run["scissors_t"] = now_ms() + 9000
		toast(GameData.t("t_sc_on"))
		play_sfx("click")
	else:
		run["scissors"] = false
	queue_redraw()


func snip_thread(th: Dictionary, pt_design: Vector2) -> bool:
	if run == null or not bool(run["scissors"]) or str(run["status"]) != "play":
		return false
	if not bool(th["alive"]) or not thread_visible(th):
		return false
	if int(GameData.save["items"].get("scissors", 0)) <= 0:
		toggle_scissors(false)
		return false
	GameData.save["items"]["scissors"] = int(GameData.save["items"]["scissors"]) - 1
	th["alive"] = false
	th["cut"] = true
	play_sfx("snip")
	vibrate(45)
	shake(4.0, 130.0)
	var pt := to_screen(pt_design)
	spawn_slash(pt, -0.7 + randf_range(-0.2, 0.2), 74.0)
	spawn_sparks(pt, 12, Color("#ffe08a"), 1.5)
	spawn_text(pt + Vector2(0.0, -16.0 * s), GameData.t("f_snip"), 19.0, Color("#ffe6a8"), 720.0)
	spawn_thread_particles(pt, Color(str(GameData.THREAD_COLOR.get(str(th["color"]), "#eab94e"))))
	GameData.daily_progress_add("snip", 1)
	if int(GameData.save["items"].get("scissors", 0)) <= 0:
		toggle_scissors(false)
	else:
		GameData.save_now()
	var a = th["a"]
	var b = th["b"]
	if run != null:
		jolt_board(run["board_by_id"].get(a["board_id"]), pt_design)
		jolt_board(run["board_by_id"].get(b["board_id"]), pt_design)
		try_pluck(a, {"force": true})
		try_pluck(b, {"force": true})
	return true


# ───────────────────────── thread helpers ─────────────────────────
func thread_ctrl(pa: Vector2, pb: Vector2, th: Dictionary, ts: int) -> Vector2:
	var mx := (pa.x + pb.x) * 0.5
	var my := (pa.y + pb.y) * 0.5
	var dx := pb.x - pa.x
	var dy := pb.y - pa.y
	var ln := sqrt(dx * dx + dy * dy)
	if ln < 0.001:
		ln = 1.0
	var nx := -dy / ln
	var ny := dx / ln
	if ny < 0.0:
		nx = -nx
		ny = -ny
	var sag := clampf(ln * 0.07, 3.0 * s, 13.0 * s) + sin(float(ts) * 0.02 + float(th["seed"]) * 6.3) * float(th["vib"]) * s
	return Vector2(mx + nx * sag, my + ny * sag)


func thread_visible(th: Dictionary) -> bool:
	if not bool(th["alive"]):
		return false
	var a = th["a"]
	var b = th["b"]
	var ba = run["board_by_id"].get(a["board_id"])
	var bb = run["board_by_id"].get(b["board_id"])
	if ba == null or bb == null:
		return false
	if ba.state_kind != "alive" or bb.state_kind != "alive":
		return false
	if a["state"] != "on" or b["state"] != "on":
		return false
	if is_covered(a) or is_covered(b):
		return false
	return true


func thread_point(th: Dictionary, u: float, ts: int) -> Vector2:
	var pa := btn_world(th["a"])
	var pb := btn_world(th["b"])
	var c := thread_ctrl(pa, pb, th, ts)
	var m := 1.0 - u
	return Vector2(m * m * pa.x + 2.0 * m * u * c.x + u * u * pb.x,
		m * m * pa.y + 2.0 * m * u * c.y + u * u * pb.y)


func thread_poly(th: Dictionary, ts: int) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in range(17):
		pts.append(thread_point(th, float(i) / 16.0, ts))
	return pts


func dist_seg(p: Vector2, a: Vector2, b: Vector2) -> Array:
	var dx := b.x - a.x
	var dy := b.y - a.y
	var l2 := dx * dx + dy * dy
	if l2 < 1e-6:
		l2 = 1.0
	var u := clampf(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0.0, 1.0)
	var q := Vector2(a.x + dx * u, a.y + dy * u)
	return [p.distance_to(q), q]


func seg_intersect(a: Vector2, b: Vector2, c: Vector2, d: Vector2):
	var r := Vector2(b.x - a.x, b.y - a.y)
	var s2 := Vector2(d.x - c.x, d.y - c.y)
	var den := r.x * s2.y - r.y * s2.x
	if absf(den) < 1e-6:
		return null
	var t1 := ((c.x - a.x) * s2.y - (c.y - a.y) * s2.x) / den
	var u := ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den
	if t1 >= 0.0 and t1 <= 1.0 and u >= 0.0 and u <= 1.0:
		return Vector2(a.x + r.x * t1, a.y + r.y * t1)
	return null


func nearest_thread(p_design: Vector2, max_d: float) -> Variant:
	var best = null
	var bd := max_d
	var p := to_screen(p_design)
	var ts := now_ms()
	for th in run["threads"]:
		if not thread_visible(th):
			continue
		var pts := thread_poly(th, ts)
		for i in range(pts.size() - 1):
			var d = dist_seg(p, pts[i], pts[i + 1])
			var dd: float = float(d[0]) / s
			if dd < bd:
				bd = dd
				best = {"th": th, "pt": to_design(Vector2(d[1]))}
	return best


# ───────────────────────── fail / clear ─────────────────────────
func fail_game() -> void:
	if run == null or str(run["status"]) != "play":
		return
	run["status"] = "fail"
	run["scissors"] = false
	play_sfx("fail")
	shake(7.0, 320.0)
	toast(GameData.t("t_temp_full"))
	after(700.0, func():
		stage_failed.emit())


func check_stage_end() -> void:
	if run == null or str(run["status"]) != "play":
		return
	if not run["anims"].is_empty():
		return
	if _boxes_closing():
		return
	var specs: Array = run["stage"]["boards"]
	for spec in specs:
		if str(run["board_state"].get(str(spec["id"]), "alive")) != "fallen":
			return
	for btn in run["buttons"]:
		if btn["state"] != "box":
			return
	for t in run["temp"]:
		if t != null:
			return
	stage_clear()


func stage_clear() -> void:
	run["status"] = "clear"
	run["scissors"] = false
	shake(5.0, 260.0)
	var stars: int = GameData.calc_stars(int(run["max_temp"]), int(run["temp_cap"]), int(run["undo_used"]))
	run["stars"] = stars
	var st: Dictionary = run["stage"]
	var id := str(int(st["id"]))
	GameData.save["cleared"][id] = true
	GameData.save["best"][id] = maxi(int(GameData.save["best"].get(id, 0)), int(run["score"]))
	if not (GameData.save.get("stars") is Dictionary):
		GameData.save["stars"] = {}
	var prev_stars: int = int(GameData.save["stars"].get(id, 0))
	if stars > prev_stars:
		GameData.save["stars"][id] = stars
	GameData.save["unlocked"] = maxi(int(GameData.save["unlocked"]), mini(GameData.stages.size(), int(run["idx"]) + 2))
	GameData.save["lastStage"] = int(run["idx"])
	GameData.save["keys"] = mini(3, int(GameData.save["keys"]) + 1)
	GameData.daily_progress_add("clear", 1)
	GameData.save_now()
	play_sfx("key")
	if stars >= 3 and hud != null:
		hud.spawn_clear_confetti()
	after(820.0, func():
		stage_cleared.emit(stars))


func use_hole() -> bool:
	## 독의 '구멍 +1' 버튼
	if run == null or str(run["status"]) != "play":
		return false
	if int(GameData.save["items"].get("hole", 0)) <= 0:
		if modals != null:
			modals.show_shop()
		return false
	if int(run["temp_cap"]) >= TEMP_MAX:
		toast(GameData.t("t_hole_max"))
		return false
	GameData.save["items"]["hole"] = int(GameData.save["items"]["hole"]) - 1
	run["temp_cap"] = int(run["temp_cap"]) + 1
	run["temp"].append(null)
	for st in run["undo_stack"]:
		if st != null:
			st["temp_cap"] = int(st["temp_cap"]) + 1
			st["temp"].append(null)
	play_sfx("key")
	toast(GameData.t("t_hole_add"))
	GameData.save_now()
	queue_redraw()
	return true


# ───────────────────────── input ─────────────────────────
func _unhandled_input(event: InputEvent) -> void:
	if run == null:
		return
	if modals != null and modals.is_open():
		return
	if event is InputEventScreenTouch:
		var ev := event as InputEventScreenTouch
		if ev.pressed:
			_on_press(ev.position)
		else:
			_on_release()
	elif event is InputEventScreenDrag:
		var dr := event as InputEventScreenDrag
		_on_move(dr.position)


func _on_press(pos: Vector2) -> void:
	if run == null:
		return
	var p := to_design(pos)
	ptr["down"] = true
	ptr["x"] = p.x
	ptr["y"] = p.y
	ptr["x0"] = p.x
	ptr["y0"] = p.y
	ptr["mode"] = ""
	ptr["swipe"] = []
	ptr["inside"] = true
	if str(run["status"]) != "play":
		return
	if bool(run["scissors"]):
		var hit = nearest_thread(p, 22.0)
		if hit != null:
			if snip_thread(hit["th"], hit["pt"]):
				ptr["mode"] = "snipdone"
				return
		ptr["mode"] = "swipe"
		ptr["swipe"].append(p)
		return
	var bt = pick_button_at(p)
	if bt != null:
		ptr["mode"] = "pluck"
		try_pluck(bt)
		return
	var cov = covered_button_at(p)
	if cov != null:
		toast_once("cov", GameData.t("t_covered"))
		play_sfx("wobble")
		return
	var hit2 = nearest_thread(p, 14.0)
	if hit2 != null:
		hit2["th"]["vib"] = 5.0
		play_sfx("wobble")
		toast_once("thr", GameData.t("t_thread"))


func _on_move(pos: Vector2) -> void:
	if run == null:
		return
	var p := to_design(pos)
	ptr["x"] = p.x
	ptr["y"] = p.y
	ptr["inside"] = true
	if not bool(ptr["down"]) or str(run["status"]) != "play":
		return
	if str(ptr["mode"]) == "swipe" and bool(run["scissors"]):
		var swipe: Array = ptr["swipe"]
		var last := Vector2(ptr["x0"], ptr["y0"]) if swipe.is_empty() else Vector2(swipe[swipe.size() - 1])
		var now := p
		var last_s := to_screen(last)
		var now_s := to_screen(now)
		var cut := false
		var ts := now_ms()
		for th in run["threads"]:
			if not thread_visible(th):
				continue
			var pts := thread_poly(th, ts)
			for i in range(pts.size() - 1):
				var ix = seg_intersect(last_s, now_s, pts[i], pts[i + 1])
				if ix != null:
					if snip_thread(th, to_design(Vector2(ix))):
						cut = true
					break
			if cut:
				break
		if not cut:
			swipe.append(now)
			while swipe.size() > 24:
				swipe.pop_front()
		else:
			ptr["mode"] = "snipdone"
			ptr["swipe"] = []


func _on_release() -> void:
	ptr["down"] = false
	ptr["mode"] = ""
	ptr["swipe"] = []


# ───────────────────────── process / physics ─────────────────────────
func _process(delta: float) -> void:
	if run == null:
		position = Vector2.ZERO
		return
	# 화면 흔들림 (PlayField 노드 자체를 오프셋)
	var sc: Dictionary = run["shake"]
	var ts := now_ms()
	if float(sc["t0"]) + float(sc["dur"]) > float(ts):
		var pr := 1.0 - (float(ts) - float(sc["t0"])) / float(sc["dur"])
		var amp: float = float(sc["amp"]) * pr
		position = Vector2(randf_range(-amp, amp), randf_range(-amp, amp))
	else:
		position = Vector2.ZERO
	var dt_ms := delta * 1000.0
	if str(run["status"]) == "play":
		run["elapsed"] = float(run["elapsed"]) + dt_ms
	if float(run["fever_t"]) > 0.0:
		run["fever_t"] = maxf(0.0, float(run["fever_t"]) - delta)
	if int(run["combo"]) > 0 and float(run["fever_t"]) <= 0.0 and ts > int(run["combo_until"]):
		run["combo"] = 0
	if bool(run["scissors"]) and ts > int(run["scissors_t"]):
		toggle_scissors(false)
	for an in run["anims"].duplicate():
		if float(ts - int(an["t0"])) / maxf(1.0, float(an["dur"])) >= 1.0:
			arrive(an)
		if run == null:
			return
	for th in run["threads"]:
		if float(th["vib"]) > 0.05:
			th["vib"] = float(th["vib"]) * 0.93
	update_fx(delta)
	queue_redraw()


func _physics_process(_delta: float) -> void:
	if run == null:
		return
	for bnode in run["boards"].duplicate():
		if bnode.state_kind != "falling":
			continue
		var p: Vector2 = bnode.global_position
		var dy: float = (p.y - origin.y) / s
		if not bnode.thud and dy > PH * 0.82:
			bnode.thud = true
			play_sfx("thud")
			vibrate(60)
			shake(9.0, 300.0)
			var ground := Vector2(p.x, origin.y + PH * s - 4.0 * s)
			spawn_dust(ground, 12, Color("#b99a76"))
			spawn_dust_burst(ground)
			spawn_ring(ground, Color("#d8c09a"), 120.0 * s, 420.0)
			spawn_text(Vector2(p.x, origin.y + (PH - 24.0) * s), GameData.t("f_crash"), 21.0, Color("#f0cf98"), 760.0, 22.0)
		if dy - bnode.h / s > PH + 70.0:
			_board_fallen(bnode)


func _board_fallen(bnode) -> void:
	run["board_state"][bnode.board_id] = "fallen"
	run["boards"].erase(bnode)
	run["board_by_id"][bnode.board_id] = null
	bnode.queue_free()
	check_stage_end()


# ───────────────────────── drawing ─────────────────────────
func _draw_text_c(txt: String, center: Vector2, size_px: float, col: Color, outline_w: float, outline_col: Color) -> void:
	var f: Font = GameData.font_title_black
	if f == null:
		return
	var w := 520.0
	var pos := Vector2(center.x - w * 0.5, center.y + size_px * 0.35)
	if outline_w > 0.0:
		draw_string_outline(f, pos, txt, HORIZONTAL_ALIGNMENT_CENTER, w, int(round(size_px)), int(round(outline_w)), outline_col)
	draw_string(f, pos, txt, HORIZONTAL_ALIGNMENT_CENTER, w, int(round(size_px)), col)


func _draw() -> void:
	if run == null:
		return
	var ts := now_ms()
	var order: Array = run["boards"].duplicate()
	order.sort_custom(func(a, b): return a.layer > b.layer)
	for bnode in order:
		if not is_instance_valid(bnode) or bnode.tex == null:
			continue
		draw_set_transform(bnode.global_position, bnode.rotation, Vector2.ONE)
		draw_texture_rect(bnode.tex, Rect2(-(bnode.w * 0.5 + bnode.pad), -(bnode.h * 0.5 + bnode.pad), bnode.w + 2.0 * bnode.pad, bnode.h + 2.0 * bnode.pad), false)
		if bnode.state_kind == "alive":
			for btn in run["buttons"]:
				if btn["board_id"] != bnode.board_id or btn["state"] != "on":
					continue
				var w := btn_world(btn)
				var jl := clampf(1.0 - float(ts - int(bnode.jolt_t)) / 280.0, 0.0, 1.0)
				_draw_button(str(btn["c"]), w.x, w.y, R * s, {"rot": bnode.rotation, "lift": 0.12, "glow": 0.10 + jl * 0.55})
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	if bool(run["scissors"]):
		draw_rect(Rect2(-80.0, -80.0, (PW + 160.0) * s, (PH + 200.0) * s), Color(0.04, 0.016, 0.012, 0.32))
	for th in run["threads"]:
		if thread_visible(th):
			_draw_thread(th, ts)
	for an in run["anims"]:
		var p: float = clampf(float(ts - int(an["t0"])) / maxf(1.0, float(an["dur"])), 0.0, 1.0)
		var e: float = 2.0 * p * p if p < 0.5 else 1.0 - pow(-2.0 * p + 2.0, 2.0) * 0.5
		var m := 1.0 - e
		var fr: Vector2 = an["from"]
		var ct: Vector2 = an["ctrl"]
		var to: Vector2 = an["to"]
		var cur := Vector2(m * m * fr.x + 2.0 * m * e * ct.x + e * e * to.x, m * m * fr.y + 2.0 * m * e * ct.y + e * e * to.y)
		an["cur"] = cur
		var sc2 := lerpf(1.16, float(an["scale1"]), e)
		var phi := e * float(an["turns"]) * TAU * float(an["dir"])
		var rot := e * float(an["spin"])
		_draw_button(str(an["btn"]["c"]), cur.x, cur.y, R * s, {"phi": phi, "rot": rot, "scale": sc2,
			"lift": 1.0 - e * 0.6, "thick": R * s * 0.36, "thick_y": 2.4 * s, "glow": 0.85, "sheen": e})
	_draw_fx(ts)
	if bool(run["scissors"]) and bool(ptr["inside"]) and not bool(ptr["down"]):
		_draw_scissors_cursor(Vector2(float(ptr["x"]), float(ptr["y"])) * s + origin, ts)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _draw_thread(th: Dictionary, ts: int) -> void:
	var pa := btn_world(th["a"])
	var pb := btn_world(th["b"])
	var col := Color(str(GameData.THREAD_COLOR.get(str(th["color"]), "#eab94e")))
	var pts := thread_poly(th, ts)
	var scissors_on := bool(run["scissors"])
	# 실 2겹(밑실) — 살짝 어긋난 두 번째 베지어 가닥으로 꼬임 표현
	if scissors_on:
		var glow_a := 0.24 + 0.10 * sin(float(ts) * 0.01)
		draw_polyline(pts, Color(col.r, col.g, col.b, glow_a), 10.0 * s, true)
	draw_polyline(pts, Color(0.0, 0.0, 0.0, 0.55), 5.4 * s, true)
	draw_polyline(pts, col, (3.4 if scissors_on else 2.5) * s, true)
	# 두 번째 가닥: 수직으로 1.2px 오프셋한 얇은 밝은 실
	var pts2 := PackedVector2Array()
	for i in range(pts.size()):
		var q := pts[i]
		pts2.append(Vector2(q.x + 0.6 * s, q.y - 1.0 * s))
	draw_polyline(pts2, Color(1.0, 1.0, 1.0, 0.42), 0.9 * s, true)
	# 양끝 매듭 점
	draw_circle(pa, 3.0 * s, Color(0.0, 0.0, 0.0, 0.45))
	draw_circle(pa, 2.0 * s, col)
	draw_circle(pb, 3.0 * s, Color(0.0, 0.0, 0.0, 0.45))
	draw_circle(pb, 2.0 * s, col)


func _draw_button(col: String, x: float, y: float, r: float, o: Dictionary) -> void:
	var img: Texture2D = GameData.tex("res://assets/buttons/btn_%s.png" % col)
	if img == null:
		return
	var side: Texture2D = GameData.tex("res://assets/buttons/btn_%s_side.png" % col)
	var alpha: float = float(o.get("alpha", 1.0))
	var lift: float = float(o.get("lift", 0.0))
	# 드롭섀도 (lift 커질수록 커짐)
	if bool(o.get("shadow", true)) and _soft_shadow != null:
		var sh_r: float = r * 1.24
		var sh_pos := Vector2(x + (2.0 + lift * 12.0) * s, y + (4.0 + lift * 16.0) * s)
		draw_set_transform(sh_pos, 0.0, Vector2(1.0, 0.92))
		draw_texture_rect(_soft_shadow, Rect2(-sh_r, -sh_r, sh_r * 2.0, sh_r * 2.0), false, Color(1.0, 1.0, 1.0, 0.55 * (1.0 - 0.25 * lift) * alpha))
	var rot: float = float(o.get("rot", 0.0))
	var sc: float = float(o.get("scale", 1.0))
	var phi: float = float(o.get("phi", 0.0))
	var cos_p: float = maxf(0.16, absf(cos(phi)))
	var sin_p: float = sin(phi)
	var thick: float = float(o.get("thick", r * 0.12))
	var thick_y: float = float(o.get("thick_y", 2.4 * s))
	var m := Transform2D(rot, Vector2.ZERO) * Transform2D(Vector2(sc, 0.0), Vector2(0.0, sc), Vector2.ZERO) * Transform2D(Vector2(cos_p, 0.0), Vector2(-sin_p * 0.08, 1.0), Vector2.ZERO)
	m.origin = Vector2(x, y)
	draw_set_transform_matrix(m)
	var size := r * 2.0
	# 황동 옆면 두께 레이어 7겹 압출
	if side != null:
		for i in range(7, 0, -1):
			var f := float(i) / 7.0
			draw_texture_rect(side, Rect2(-r + sin_p * thick * f, -r + thick_y * f, size, size), false, Color(1.0, 1.0, 1.0, alpha))
	draw_texture_rect(img, Rect2(-r, -r, size, size), false, Color(1.0, 1.0, 1.0, alpha))
	# 스펙큘러 반짝임 (비행 중 sheen)
	var sheen: float = float(o.get("sheen", 0.0))
	if sheen > 0.0:
		var sa: float = sin(sheen * PI)
		var cx := -r * 0.32 + sin(sheen * 6.0) * r * 0.25
		draw_circle(Vector2(cx, -r * 0.34), r * 0.24 * sa, Color(1.0, 0.97, 0.88, 0.55 * sa))
	var gl: float = float(o.get("glow", 0.0))
	if gl > 0.0 and _glow_tex != null:
		var gr := r * 1.02
		draw_texture_rect(_glow_tex, Rect2(-gr, -gr, gr * 2.0, gr * 2.0), false, Color(1.0, 1.0, 1.0, 0.40 * gl * alpha))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _draw_fx(ts: int) -> void:
	for f in run["fx"]:
		var p: float = float(ts - int(f["t0"])) / maxf(1.0, float(f["life"]))
		if p < 0.0 or p > 1.0:
			continue
		var ty := str(f["t"])
		if ty == "spark":
			draw_circle(Vector2(f["pos"]), float(f["size"]) * (1.0 - p * 0.6), Color(f["color"], 1.0 - p))
		elif ty == "dust":
			draw_circle(Vector2(f["pos"]), float(f["size"]) * (0.6 + p), Color(f["color"], (1.0 - p) * 0.34))
		elif ty == "ring":
			var rr: float = lerpf(5.0 * s, float(f["max_r"]), 1.0 - pow(1.0 - p, 2.0))
			draw_arc(Vector2(f["pos"]), rr, 0.0, TAU, 40, Color(f["color"], pow(1.0 - p, 1.5)), maxf(0.6, (3.0 * (1.0 - p) + 0.6) * s), true)
		elif ty == "text":
			var a: float = p / 0.14 if p < 0.14 else 1.0 - pow(maxf(0.0, (p - 0.55) / 0.45), 2.0)
			var y2: float = Vector2(f["pos"]).y - float(f["rise"]) * (1.0 - pow(1.0 - p, 2.0))
			_draw_text_c(str(f["str"]), Vector2(Vector2(f["pos"]).x, y2), float(f["size"]), Color(f["color"], a), 4.5 * s, Color(0.086, 0.035, 0.016, 0.88 * a))
		elif ty == "slash":
			var sl_len: float = float(f["len"]) * minf(1.0, p * 4.0)
			var ang: float = float(f["ang"])
			var dirv := Vector2(cos(ang), sin(ang))
			var nrm := Vector2(-dirv.y, dirv.x)
			var c0 := Vector2(f["pos"])
			var wv: float = (3.2 * (1.0 - p) + 0.8) * s
			var poly := PackedVector2Array([c0 - dirv * sl_len * 0.5, c0 + nrm * wv, c0 + dirv * sl_len * 0.5, c0 - nrm * wv])
			draw_colored_polygon(poly, Color(1.0, 0.957, 0.80, (1.0 - p) * 0.85))
			var poly2 := PackedVector2Array([c0 - dirv * sl_len * 0.5, c0 + nrm * wv * 0.35, c0 + dirv * sl_len * 0.5, c0 - nrm * wv * 0.35])
			draw_colored_polygon(poly2, Color(1.0, 0.98, 0.92, (1.0 - p)))
		elif ty == "sparkle":
			var c := Vector2(f["pos"])
			var sz: float = float(f["size"]) * (0.4 + p * 0.9)
			var al: float = (1.0 - p)
			var d1 := Vector2(sz, 0.0)
			var d2 := Vector2(0.0, sz)
			var w2 := sz * 0.16
			draw_colored_polygon(PackedVector2Array([c - d1, c + Vector2(0, -w2), c + d2, c + Vector2(0, w2)]), Color(1.0, 0.97, 0.86, al))
			draw_colored_polygon(PackedVector2Array([c - d2, c + Vector2(w2, 0), c + d2, c + Vector2(-w2, 0)]), Color(1.0, 0.97, 0.86, al))
			draw_circle(c, sz * 0.22, Color(1.0, 1.0, 0.94, al))


func _draw_scissors_cursor(pos: Vector2, ts: int) -> void:
	if _scissor_tex == null:
		return
	var sz := 74.0 * s
	var rot := -0.5 + sin(float(ts) * 0.004) * 0.08
	draw_set_transform(pos, rot, Vector2.ONE)
	draw_texture_rect(_scissor_tex, Rect2(-sz * 0.5, -sz * 0.5, sz, sz), false)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
