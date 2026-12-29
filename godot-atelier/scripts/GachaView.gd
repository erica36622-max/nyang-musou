class_name GachaView
extends Control
## GachaView.gd — 뽑기칸 / 인형 상자 언박싱 (IMG_1409 재현).
## 실제 격자무늬 보물 상자 마스터(IMG_1358 누끼)와 제로 언박싱 상자(3C7B77B0 누끼),
## 오드 오픈 상자(box_ch01_open)를 사용. 열쇠 3개 또는 가챠 티켓 1장으로 열기.
## 결과: 새 인형 → 도감 등록 / 중복 → 별 토큰 +3.

var main = null
var view_arg = null
var _phase := "idle"      # idle | shake | reveal
var _result: Dictionary = {}
var _box: TextureRect = null
var _box_tex_path := ""
var _reveal_node: Control = null


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(720, 1280)
	build()


func build() -> void:
	for c in get_children():
		c.queue_free()
	_box = null
	_reveal_node = null
	Ui.tex_rect(self, "res://assets/bg/gacha_bg.jpg", 0, 0, 720, 1280)
	Ui.dim(self, 0.28)
	Ui.resource_bar(self, 14.0)
	Ui.icon_button(self, "res://assets/ui/btn_extra_back.png", 14.0, 124.0, 72.0, Callable(self, "_on_back"), "page")
	Ui.lbl(self, GameData.t("back_lobby"), 8.0, 196.0, 84.0, 28.0, 16, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.lbl(self, GameData.t("gacha_title"), 96.0, 120.0, 360.0, 46.0, 30, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 4)
	Ui.lbl(self, GameData.t("gacha_sub"), 96.0, 166.0, 560.0, 28.0, 16, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)

	# 봉인 열쇠 · 티켓 현황
	Ui.tex_rect(self, "res://assets/ui/plate_nameplate.png", 60.0, 204.0, 600.0, 78.0, Color(1, 1, 1, 1), true)
	Ui.lbl(self, "%s  ·  %s %d" % [GameData.t("codex_keys", {"k": int(GameData.save.get("keys", 0))}), "티켓" if GameData.lang_code() == "ko" else "Tickets", int(GameData.save.get("tickets", 0))], 60.0, 204.0, 600.0, 78.0, 22, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)

	# 상자 (중앙) — 실제 마스터 누끼
	var bw := 400.0
	var bx := 360.0 - bw * 0.5
	var by := 300.0
	var shown_id := ""
	if _phase == "reveal" and not _result.is_empty():
		shown_id = str(_result.get("id", ""))
	_box_tex_path = "res://assets/ui/box_master_closed.png"
	if _phase == "reveal":
		_box_tex_path = "res://assets/ui/box_zero_open.png" if shown_id == "zero" else "res://assets/boxes/box_ch01_open.png"
	Ui.tex_rect(self, "res://assets/fx/glow.png", bx - 60.0, by + 20.0, bw + 120.0, bw + 40.0, Color(1.0, 0.76, 0.44, 0.20 if _phase == "idle" else 0.38))
	_box = Ui.tex_rect(self, _box_tex_path, bx, by, bw, bw, Color(1, 1, 1, 1), true)
	_box.name = "Box"
	_box.pivot_offset = Vector2(bw * 0.5, bw * 0.9)
	if _phase == "idle":
		var tw := create_tween().set_loops()
		tw.tween_property(_box, "rotation", 0.025, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
		tw.tween_property(_box, "rotation", -0.025, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)

	# 안내 / 결과 텍스트 블록
	if _phase == "reveal" and not _result.is_empty():
		_build_reveal(shown_id)
	else:
		Ui.lbl(self, GameData.t("gacha_shake") if _phase == "shake" else GameData.t("gacha_sub"), 60.0, 716.0, 600.0, 34.0, 20, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
		# 해금 현황 미니 도트 11개
		var total := GameData.chars.size()
		var dot := 34.0
		var gap := 8.0
		var x0 := 360.0 - (float(total) * dot + float(total - 1) * gap) * 0.5
		for i in range(total):
			var cid := str(GameData.chars[i]["id"])
			var owned := GameData.is_owned(cid)
			Ui.tex_rect(self, "res://assets/ui/chip_round.png", x0 + float(i) * (dot + gap), 764.0, dot, dot, Color(1, 1, 1, 1.0 if owned else 0.35))
			if owned:
				Ui.tex_rect(self, "res://assets/chars/%s.png" % cid, x0 + float(i) * (dot + gap) - 2.0, 762.0, dot + 4.0, dot + 4.0, Color(1, 1, 1, 1), true)

	# 주 버튼: 열기
	var can_open := GameData.gacha_can_open()
	var open_txt := ""
	if int(GameData.save.get("keys", 0)) >= 3:
		open_txt = GameData.t("gacha_open_keys", {"k": int(GameData.save.get("keys", 0))})
	elif int(GameData.save.get("tickets", 0)) > 0:
		open_txt = GameData.t("gacha_open_ticket", {"n": int(GameData.save.get("tickets", 0))})
	else:
		open_txt = GameData.t("gacha_need") if GameData.lang_code() == "ko" else "Need 3 keys or a ticket"
	var mw := 380.0
	var mh := mw * 229.0 / 503.0
	var mb := Ui.pill_button(self, "res://assets/ui/btn_burgundy_velvet.png", 360.0 - mw * 0.5, 838.0, mw, mh, open_txt, Callable(self, "_on_open"), 27, Ui.CREAM, null, "click")
	if not can_open or _phase == "shake":
		mb.modulate = Color(0.68, 0.64, 0.62, 0.9)
	if _phase == "shake":
		mb.disabled = true

	# 보조 버튼: 상점 · 도감
	var sw := 190.0
	var sh := sw * 198.0 / 488.0
	Ui.pill_button(self, "res://assets/ui/btn_wait_leather.png", 360.0 - sw - 12.0, 1014.0, sw, sh, GameData.t("gacha_shop"), Callable(self, "_on_shop"), 22, Ui.CREAM)
	Ui.pill_button(self, "res://assets/ui/btn_wait_leather.png", 360.0 + 12.0, 1014.0, sw, sh, GameData.t("dock_codex"), Callable(self, "_on_codex"), 22, Ui.CREAM)

	# 하단 안내
	Ui.lbl(self, "봉인 열쇠는 스테이지 클리어마다 1개! 열쇠 3개 = 봉인 상자 1회" if GameData.lang_code() == "ko" else "Each stage clear gives 1 seal key — 3 keys = 1 seal box", 40.0, 1132.0, 640.0, 30.0, 17, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)
	Ui.lbl(self, "STITCHED NO.0 · Blind Box & Diorama", 40.0, 1180.0, 640.0, 30.0, 20, Color(0.92, 0.78, 0.52, 0.8), GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER, 3)


func _build_reveal(cid: String) -> void:
	var node := Ui.clean_rect(self, 0.0, 660.0, 720.0, 340.0)
	_reveal_node = node
	var is_new: bool = bool(_result.get("is_new", false))
	var title := GameData.t("gacha_new") if is_new else GameData.t("gacha_dupe")
	Ui.lbl(node, title, 60.0, 0.0, 600.0, 46.0, 34, Ui.GOLD if is_new else Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	Ui.lbl(node, GameData.char_name(cid), 60.0, 46.0, 600.0, 52.0, 40, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 5)
	Ui.lbl_wrap(node, GameData.char_tag(cid), 80.0, 100.0, 560.0, 70.0, 19, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)
	Ui.lbl(node, GameData.t("gacha_reg") if is_new else "별 토큰 +3", 60.0, 172.0, 600.0, 32.0, 20, Ui.GOLD, GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER, 3)
	# 결과 인형 미니 누끼
	Ui.tex_rect(node, "res://assets/chars/%s.png" % cid, 360.0 - 120.0, -260.0, 240.0, 240.0, Color(1, 1, 1, 1), true)
	# 반짝임
	Ui.tex_rect(node, "res://assets/fx/fx_stardust.png", 60.0, -220.0, 600.0, 220.0, Color(1.0, 0.9, 0.62, 0.55), true)


func _on_open() -> void:
	if _phase == "shake":
		return
	if not GameData.gacha_can_open():
		Sfx.play("wobble")
		main.toast(GameData.t("gacha_need"))
		return
	_phase = "shake"
	_result = {}
	build()
	Sfx.play("wobble")
	Sfx.play("unbox", -4.0)
	# 상자 흔들기 → 열림
	if _box != null and is_instance_valid(_box):
		var box:= _box
		var tw := create_tween()
		tw.tween_property(box, "rotation", 0.08, 0.10)
		tw.tween_property(box, "rotation", -0.09, 0.12)
		tw.tween_property(box, "rotation", 0.07, 0.12)
		tw.tween_property(box, "rotation", -0.05, 0.12)
		tw.tween_property(box, "rotation", 0.0, 0.10)
	var tm := get_tree().create_timer(0.85)
	tm.timeout.connect(Callable(self, "_reveal"))


func _reveal() -> void:
	var res: Dictionary = GameData.open_seal_box()
	if not bool(res.get("ok", false)):
		_phase = "idle"
		build()
		main.toast(str(res.get("msg", GameData.t("gacha_need"))))
		return
	_result = res
	_phase = "reveal"
	build()
	Sfx.play("clear", -2.0)
	Sfx.play("chime", -4.0)
	Sfx.vibrate(40)


func _on_shop() -> void:
	main.change_view("shop")


func _on_codex() -> void:
	main.change_view("codex")


func _on_back() -> void:
	main.change_view("lobby")


func on_language_changed() -> void:
	build()
