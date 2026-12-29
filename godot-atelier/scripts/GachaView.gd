class_name GachaView
extends Control
## GachaView.gd — 뽑기칸 / 인형 상자 언박싱.
##  · 닫힌 격자무늬 마스터 상자(box_master_closed) → 두근두근 3박자 흔들림 + 등급 색 빛이 틈에서 새어 나옴
##    (NORMAL 크림 · RARE 슬레이트 블루 · SECRET 진홍+금) → 섬광 → '빈' 오픈 상자(box_empty_open)에
##    뽑힌 인형이 폴짝 튀어나오며 등장. 다른 인형 머리카락이 비치는 일 없음(빈 상자에 해당 인형만).
##  · 결과: 새 인형 → 도감 등록 / 중복 → 별 토큰 +3. 등급 배지(NORMAL/RARE/SECRET · 확률)를 이름 위에 표시.
##  · 열쇠 3개 또는 가챠 티켓 1장으로 열기.

var main = null
var view_arg = null
var _phase := "idle"      # idle | beats | reveal
var _result: Dictionary = {}
var _box: TextureRect = null
var _beat_glow: TextureRect = null
var _doll: TextureRect = null
var _doll_home := Vector2.ZERO
var _stardust: TextureRect = null

const BOX_X := 145.0
const BOX_Y := 246.0
const BOX_W := 430.0
const BOX_H := 410.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(720, 1280)
	build()


func build() -> void:
	for c in get_children():
		c.queue_free()
	_box = null
	_beat_glow = null
	_doll = null
	_stardust = null
	Ui.tex_rect(self, "res://assets/bg/gacha_bg.jpg", 0, 0, 720, 1280)
	Ui.dim(self, 0.24, false, Color(0.14, 0.08, 0.05, 1.0))
	Ui.resource_bar(self, 14.0)
	Ui.icon_button(self, "res://assets/ui/btn_extra_back.png", 14.0, 124.0, 72.0, Callable(self, "_on_back"), "page")
	Ui.lbl(self, GameData.t("back_lobby"), 8.0, 196.0, 84.0, 28.0, 16, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.lbl(self, GameData.t("gacha_title"), 96.0, 120.0, 360.0, 46.0, 30, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 4)
	Ui.lbl(self, GameData.t("gacha_sub"), 96.0, 166.0, 560.0, 28.0, 16, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_LEFT, 2)

	# 봉인 열쇠 · 티켓 현황
	Ui.tex_rect(self, "res://assets/ui/plate_nameplate.png", 60.0, 204.0, 600.0, 78.0, Color(1, 1, 1, 1), true)
	Ui.lbl(self, "%s  ·  %s %d" % [GameData.t("codex_keys", {"k": int(GameData.save.get("keys", 0))}), "티켓" if GameData.lang_code() == "ko" else "Tickets", int(GameData.save.get("tickets", 0))], 60.0, 204.0, 600.0, 78.0, 22, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)

	# ── 상자 무대 ──
	var shown_id := ""
	if _phase == "reveal" and not _result.is_empty():
		shown_id = str(_result.get("id", ""))
	var rinfo: Dictionary = GameData.rarity_info(shown_id) if shown_id != "" else {}
	var glow_col := Color(1.0, 0.78, 0.46, 0.20)
	var glow_a := 0.20
	if _phase == "reveal" and not rinfo.is_empty():
		glow_col = Color(str(rinfo["glow"]))
		glow_a = 0.55
	elif _phase == "beats" and not _result.is_empty():
		glow_col = Color(str(GameData.rarity_info(str(_result["id"]))["glow"]))
		glow_a = 0.30
	# 뒤쪽 은은한 등급 빛
	var back_glow := Ui.tex_rect(self, "res://assets/fx/glow.png", BOX_X - 70.0, BOX_Y - 20.0, BOX_W + 140.0, BOX_H + 90.0, Color(glow_col.r, glow_col.g, glow_col.b, glow_a))
	back_glow.name = "BackGlow"
	if _phase == "idle":
		var tw := back_glow.create_tween().set_loops()
		tw.tween_property(back_glow, "modulate:a", 0.30, 1.6).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
		tw.tween_property(back_glow, "modulate:a", 0.16, 1.6).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)

	if _phase == "reveal" and shown_id != "":
		# 빈 오픈 상자 위에 뽑힌 인형만 — 다른 인형 아트는 절대 섞이지 않는다
		Ui.tex_rect(self, "res://assets/ui/box_empty_open.png", BOX_X + 35.0, BOX_Y, 360.0, BOX_H, Color(1, 1, 1, 1), true)
		_doll = Ui.tex_rect(self, "res://assets/chars/%s.png" % shown_id, 360.0 - 116.0, BOX_Y + 84.0, 232.0, 232.0, Color(1, 1, 1, 1), true)
		_doll.name = "Doll"
		_doll.pivot_offset = Vector2(116.0, 212.0)
		_doll_home = _doll.position
		_stardust = Ui.tex_rect(self, "res://assets/fx/fx_stardust.png", 360.0 - 230.0, BOX_Y - 40.0, 460.0, 300.0, Color(1.0, 0.92, 0.66, 0.0), true)
		_stardust.name = "Stardust"
	else:
		_box = Ui.tex_rect(self, "res://assets/ui/box_master_closed.png", BOX_X, BOX_Y + 14.0, BOX_W, BOX_H - 28.0, Color(1, 1, 1, 1), true)
		_box.name = "Box"
		_box.pivot_offset = Vector2(BOX_W * 0.5, BOX_H * 0.55)
		if _phase == "idle":
			var tw2 := _box.create_tween().set_loops()
			tw2.tween_property(_box, "rotation", 0.022, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
			tw2.tween_property(_box, "rotation", -0.022, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
		# 뚜껑–몸통 틈에서 새어 나오는 등급 빛 (두근두근 박자마다 밝아진다)
		_beat_glow = Ui.tex_rect(self, "res://assets/fx/glow.png", BOX_X + 40.0, BOX_Y + 150.0, BOX_W - 80.0, 120.0, Color(glow_col.r, glow_col.g, glow_col.b, 0.0 if _phase == "beats" else 0.0))

	# ── 안내 / 결과 텍스트 블록 (676~850) ──
	if _phase == "reveal" and shown_id != "":
		_build_reveal(shown_id, rinfo)
	else:
		var hint := GameData.t("gacha_thinking") if _phase == "beats" else GameData.t("gacha_sub")
		Ui.lbl(self, hint, 60.0, 670.0, 600.0, 34.0, 20, Ui.CREAM_BRIGHT if _phase == "beats" else Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
		# 해금 현황 미니 도트 11개
		var total := GameData.chars.size()
		var dot := 36.0
		var gap := 8.0
		var x0 := 360.0 - (float(total) * dot + float(total - 1) * gap) * 0.5
		for i in range(total):
			var cid := str(GameData.chars[i]["id"])
			var owned := GameData.is_owned(cid)
			Ui.tex_rect(self, "res://assets/ui/chip_round.png", x0 + float(i) * (dot + gap), 730.0, dot, dot, Color(1, 1, 1, 1.0 if owned else 0.35))
			if owned:
				Ui.tex_rect(self, "res://assets/chars/%s.png" % cid, x0 + float(i) * (dot + gap) - 2.0, 728.0, dot + 4.0, dot + 4.0, Color(1, 1, 1, 1), true)

	# ── 주 버튼: 열기 ──
	var can_open := GameData.gacha_can_open()
	var open_txt := _open_label()
	var mw := 336.0
	var mh := mw * 229.0 / 503.0
	var mb := Ui.pill_button(self, "res://assets/ui/btn_burgundy_velvet.png", 360.0 - mw * 0.5, 930.0, mw, mh, open_txt, Callable(self, "_on_open"), 25, Ui.CREAM_BRIGHT, null, "click")
	if not can_open or _phase == "beats":
		mb.modulate = Color(0.68, 0.64, 0.62, 0.9)
	if _phase == "beats":
		mb.disabled = true

	# ── 보조 버튼: 상점 · 도감 ──
	var sw := 168.0
	var sh := sw * 198.0 / 488.0
	Ui.pill_button(self, "res://assets/ui/btn_wait_leather.png", 360.0 - sw - 8.0, 1096.0, sw, sh, GameData.t("gacha_shop"), Callable(self, "_on_shop"), 20, Ui.CREAM_BRIGHT)
	Ui.pill_button(self, "res://assets/ui/btn_wait_leather.png", 360.0 + 8.0, 1096.0, sw, sh, GameData.t("dock_codex"), Callable(self, "_on_codex"), 20, Ui.CREAM_BRIGHT)

	# ── 하단 안내 ──
	Ui.lbl(self, "봉인 열쇠는 스테이지 클리어마다 1개! 열쇠 3개 = 봉인 상자 1회" if GameData.lang_code() == "ko" else "Each stage clear gives 1 seal key — 3 keys = 1 seal box", 40.0, 1188.0, 640.0, 28.0, 15, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)
	Ui.lbl(self, "STITCHED NO.0 · Blind Box & Diorama", 40.0, 1226.0, 640.0, 28.0, 17, Color(0.92, 0.78, 0.52, 0.85), GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER, 3)


func _open_label() -> String:
	if int(GameData.save.get("keys", 0)) >= 3:
		return GameData.t("gacha_open_keys", {"k": int(GameData.save.get("keys", 0))})
	if int(GameData.save.get("tickets", 0)) > 0:
		return GameData.t("gacha_open_ticket", {"n": int(GameData.save.get("tickets", 0))})
	return GameData.t("gacha_need") if GameData.lang_code() == "ko" else "Need 3 keys or a ticket"


func _build_reveal(cid: String, rinfo: Dictionary) -> void:
	var is_new: bool = bool(_result.get("is_new", false))
	# 등급 배지 (NORMAL / RARE / SECRET) — 등급 색 판 + 등급 잉크색 글씨
	var badge_w := 236.0
	var bx := 360.0 - badge_w * 0.5
	var fill := Color(str(rinfo.get("fill", "#f3ddb0")))
	var ink := Color(str(rinfo.get("ink", "#3a2416")))
	var badge_txt := "%s · %s %d%%" % [str(rinfo.get("name", "NORMAL")), str(rinfo.get("ko", "노멀")), int(rinfo.get("rate", 64))]
	Ui.tex_rect(self, "res://assets/ui/panel_card_wide.png", bx - 10.0, 690.0, badge_w + 20.0, 40.0, Color(fill.r * 1.25, fill.g * 1.25, fill.b * 1.25, 1.0))
	Ui.lbl(self, badge_txt, bx, 690.0, badge_w, 40.0, 17, ink, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3, Color(1, 1, 1, 0.35))
	# 이름
	Ui.lbl(self, GameData.char_name(cid), 60.0, 738.0, 600.0, 54.0, 40, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 5)
	# 한 줄 소개
	Ui.lbl_wrap(self, GameData.char_tag(cid), 70.0, 796.0, 580.0, 44.0, 16, Ui.CREAM, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)
	# 등록 / 중복 안내
	var reg_txt := (GameData.t("gacha_new") + " · " + GameData.t("gacha_reg")) if is_new else (GameData.t("gacha_dupe") + " · " + ("별 토큰 +3" if GameData.lang_code() == "ko" else "Star tokens +3"))
	Ui.lbl(self, reg_txt, 60.0, 844.0, 600.0, 30.0, 17, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)


func _on_open() -> void:
	if _phase == "beats":
		return
	if not GameData.gacha_can_open():
		Sfx.play("wobble")
		main.toast(GameData.t("gacha_need"))
		return
	# 결과는 먼저 뽑아 두되(등급 빛 연출에 쓰려고), 화면에는 두근두근 연출 뒤에 공개한다
	var res: Dictionary = GameData.open_seal_box()
	if not bool(res.get("ok", false)):
		Sfx.play("wobble")
		main.toast(str(res.get("msg", GameData.t("gacha_need"))))
		return
	_result = res
	_phase = "beats"
	build()
	_play_beats()


func _play_beats() -> void:
	if _box == null or not is_instance_valid(_box):
		_reveal()
		return
	var box := _box
	var gl := _beat_glow
	var beats := [
		{"amp": 0.045, "dur": 0.12, "gap": 0.20, "glow": 0.42},
		{"amp": 0.075, "dur": 0.10, "gap": 0.15, "glow": 0.70},
		{"amp": 0.115, "dur": 0.09, "gap": 0.0, "glow": 1.0},
	]
	var tw := create_tween()
	for i in range(beats.size()):
		var b: Dictionary = beats[i]
		var amp: float = float(b["amp"])
		var dur: float = float(b["dur"])
		var gi: int = i
		tw.tween_callback(func(): Sfx.play("wobble", -8.0 + gi * 3.0))
		tw.tween_property(box, "rotation", amp, dur * 0.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
		tw.parallel().tween_property(box, "scale", Vector2(1.0 + 0.02 * (gi + 1), 1.0 + 0.02 * (gi + 1)), dur * 0.5)
		tw.tween_property(box, "rotation", -amp, dur * 0.5).set_trans(Tween.TRANS_SINE)
		tw.tween_property(box, "rotation", 0.0, dur * 0.4).set_trans(Tween.TRANS_SINE)
		if gl != null and is_instance_valid(gl):
			tw.parallel().tween_property(gl, "modulate:a", float(b["glow"]), dur * 0.9)
		if float(b["gap"]) > 0.0:
			tw.tween_interval(float(b["gap"]))
	tw.tween_callback(Callable(self, "_reveal"))


func _reveal() -> void:
	_phase = "reveal"
	build()
	var rinfo: Dictionary = GameData.rarity_info(str(_result.get("id", "")))
	# 1) 섬광 — 따뜻한 크림/등급색 한 번 번쩍
	var fl := ColorRect.new()
	fl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var flash_col := Color(str(rinfo.get("glow", "#ffe2a0")))
	fl.color = Color(flash_col.r, flash_col.g, flash_col.b, 0.0)
	add_child(fl)
	fl.position = Vector2.ZERO
	fl.size = Vector2(720, 1280)
	var twf := create_tween()
	twf.tween_property(fl, "color:a", 0.72, 0.07)
	twf.tween_property(fl, "color:a", 0.0, 0.26)
	var wrf: WeakRef = weakref(fl)
	twf.tween_callback(func():
		var ff = wrf.get_ref()
		if ff != null:
			ff.queue_free())
	# 2) 인형이 상자 안에서 폴짝 — TRANS_BACK + EASE_OUT 스프링
	if _doll != null and is_instance_valid(_doll):
		var doll := _doll
		doll.scale = Vector2(0.18, 0.18)
		doll.position = _doll_home + Vector2(0.0, 90.0)
		doll.modulate = Color(1, 1, 1, 0.0)
		var tw := create_tween()
		tw.set_parallel(true)
		tw.tween_property(doll, "modulate:a", 1.0, 0.12)
		tw.tween_property(doll, "scale", Vector2(1.0, 1.0), 0.46).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tw.tween_property(doll, "position", _doll_home, 0.46).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		# 작게 한 번 더 통통
		var tw2 := create_tween()
		tw2.tween_interval(0.50)
		tw2.tween_property(doll, "scale", Vector2(1.06, 0.95), 0.10).set_trans(Tween.TRANS_SINE)
		tw2.tween_property(doll, "scale", Vector2(1.0, 1.0), 0.22).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	if _stardust != null and is_instance_valid(_stardust):
		var sd := _stardust
		var tws := create_tween()
		tws.tween_property(sd, "modulate:a", 0.85, 0.18)
		tws.parallel().tween_property(sd, "scale", Vector2(1.12, 1.12), 0.5).set_trans(Tween.TRANS_SINE)
		tws.tween_property(sd, "modulate:a", 0.0, 0.5)
	# 3) 등급별 색종이 — RARE/SECRET 은 축하 색종이
	if str(GameData.char_rarity(str(_result.get("id", "")))) != "normal":
		_spawn_confetti(rinfo)
	Sfx.play("clear", -2.0)
	Sfx.play("chime", -4.0)
	Sfx.vibrate(40)


func _spawn_confetti(rinfo: Dictionary) -> void:
	var p := CPUParticles2D.new()
	p.emitting = false
	p.one_shot = true
	p.amount = 48
	p.lifetime = 1.9
	p.explosiveness = 0.9
	p.texture = GameData.tex("res://assets/fx/confetti.png")
	p.direction = Vector2(0.0, -1.0)
	p.spread = 70.0
	p.gravity = Vector2(0.0, 640.0)
	p.initial_velocity_min = 220.0
	p.initial_velocity_max = 520.0
	p.angular_velocity_min = -420.0
	p.angular_velocity_max = 420.0
	p.scale_amount_min = 0.4
	p.scale_amount_max = 0.9
	var g := Gradient.new()
	var c1 := Color(str(rinfo.get("glow", "#ffe2a0")))
	g.colors = PackedColorArray([c1, Color("#e8c27a"), Color("#fff1d0"), Color("#c0556a")])
	g.offsets = PackedFloat32Array([0.0, 0.35, 0.7, 1.0])
	p.color_initial_ramp = g
	p.position = Vector2(360.0, 320.0)
	p.z_index = 40
	add_child(p)
	p.emitting = true


func _on_shop() -> void:
	main.change_view("shop")


func _on_codex() -> void:
	main.change_view("codex")


func _on_back() -> void:
	main.change_view("lobby")


func on_language_changed() -> void:
	build()
