extends Control
## Main.gd — Plushie Atelier 루트.
## 뷰 스택(Title → Lobby → Shop/Care/MyHome/Codex/Gacha/Puzzle) · 모달(설정·출석) · 토스트 · 페이드 전환.

var view_root: Control = null
var modal_layer: Control = null
var toast_layer: Control = null
var fade_rect: ColorRect = null
var current_view: Control = null
var current_name := ""
var _modal: Control = null
var _toast: Control = null
var _busy := false


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	view_root = Control.new()
	view_root.name = "Views"
	view_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(view_root)
	view_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	modal_layer = Control.new()
	modal_layer.name = "ModalLayer"
	modal_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(modal_layer)
	modal_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	toast_layer = Control.new()
	toast_layer.name = "ToastLayer"
	toast_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(toast_layer)
	toast_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fade_rect = ColorRect.new()
	fade_rect.color = Color(0.05, 0.02, 0.015, 0.0)
	fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(fade_rect)
	fade_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	Sfx.play_bgm()
	change_view("title")


func change_view(name: String, arg = null) -> void:
	if _busy:
		return
	_busy = true
	close_modal()
	if current_view != null:
		current_view.queue_free()
		current_view = null
	fade_rect.color = Color(0.05, 0.02, 0.015, 0.85)
	var v: Control = null
	match name:
		"title":
			v = TitleView.new()
		"lobby":
			v = LobbyView.new()
		"shop":
			v = ShopView.new()
		"care":
			v = CareView.new()
		"myhome":
			v = MyHomeView.new()
		"codex":
			v = CodexView.new()
		"gacha":
			v = GachaView.new()
		"puzzle":
			v = PuzzleView.new()
		_:
			v = LobbyView.new()
	v.set("main", self)
	if arg != null:
		v.set("view_arg", arg)
	current_view = v
	current_name = name
	view_root.add_child(v)
	v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var tw := create_tween()
	tw.tween_property(fade_rect, "color:a", 0.0, 0.22)
	tw.tween_callback(func():
		_busy = false)


func is_modal_open() -> bool:
	return _modal != null and is_instance_valid(_modal)


func close_modal() -> void:
	if _modal != null and is_instance_valid(_modal):
		_modal.queue_free()
	_modal = null


func toast(msg: String, big: bool = false) -> void:
	if _toast != null and is_instance_valid(_toast):
		_toast.queue_free()
	var holder := Control.new()
	holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast_layer.add_child(holder)
	var w := 620.0
	var h := 108.0
	var y := 1180.0 if big else 1130.0
	Ui.tex_rect(holder, "res://assets/ui/bar_toast_ribbon.png", 360.0 - w * 0.5, y - h * 0.5, w, h)
	Ui.lbl(holder, msg, 360.0 - w * 0.5 + 40.0, y - h * 0.5 + 14.0, w - 80.0, h - 28.0, 26 if big else 23, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	holder.modulate = Color(1, 1, 1, 0)
	_toast = holder
	var tw := create_tween()
	tw.tween_property(holder, "modulate:a", 1.0, 0.16)
	tw.tween_interval(1.9)
	tw.tween_property(holder, "modulate:a", 0.0, 0.35)
	tw.tween_callback(func():
		if is_instance_valid(holder):
			holder.queue_free())


# ───────────────────────── 모달: 설정 ─────────────────────────
func open_settings() -> void:
	close_modal()
	var m := Control.new()
	m.mouse_filter = Control.MOUSE_FILTER_STOP
	modal_layer.add_child(m)
	m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_modal = m
	Ui.dim(m, 0.62, true)
	# 양피지 팝업 (실제 완성 프레임 900×1200 → 600×800 비율 유지)
	var pw := 600.0
	var ph := pw * 1200.0 / 900.0
	var px := 360.0 - pw * 0.5
	var py := 240.0
	Ui.tex_rect(m, "res://assets/ui/popup_parchment.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.lbl(m, GameData.t("set_title"), px + 60.0, py + 100.0, pw - 120.0, 70.0, 40, Color("#3a1c10"), GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER)
	Ui.lbl(m, GameData.t("set_sub"), px + 60.0, py + 168.0, pw - 120.0, 34.0, 18, Color("#6b4a2e"), GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER)
	var row_y := py + 236.0
	_setting_row(m, px + 70.0, row_y, pw - 140.0, GameData.t("set_sfx"), GameData.t("set_mute"), "muted")
	_setting_row(m, px + 70.0, row_y + 96.0, pw - 140.0, GameData.t("set_haptic"), "", "haptic")
	_setting_row(m, px + 70.0, row_y + 192.0, pw - 140.0, GameData.t("set_lang"), "", "lang")
	# 저장 초기화
	var reset_btn := Ui.pill_button(m, "res://assets/ui/btn_wait_leather.png", px + 110.0, py + 560.0, pw - 220.0, 84.0, GameData.t("set_reset"), Callable(self, "_on_reset_pressed"), 24, Ui.CREAM)
	reset_btn.name = "ResetBtn"
	# 닫기 (실제 라운드 X 버튼)
	Ui.icon_button(m, "res://assets/ui/btn_close_button.png", 360.0 - 56.0, py + ph - 150.0, 112.0, Callable(self, "close_modal"), "click")


func _setting_row(parent: Node, x: float, y: float, w: float, title_txt: String, desc_txt: String, key: String) -> void:
	Ui.tex_rect(parent, "res://assets/ui/panel_card_wide.png", x - 14.0, y, w + 28.0, 84.0)
	Ui.lbl(parent, title_txt, x + 8.0, y + 12.0, w * 0.55, 44.0, 26, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT)
	if desc_txt != "":
		Ui.lbl(parent, desc_txt, x + 8.0, y + 48.0, w * 0.55, 28.0, 18, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT)
	var val := ""
	if key == "lang":
		val = "EN" if GameData.lang_code() == "en" else "KO"
	else:
		val = GameData.t("set_on") if bool(GameData.save.get(key, false)) else GameData.t("set_off")
	var bw := 150.0
	var bh := 61.0
	var bx := x + w - bw - 12.0
	var by := y + 11.5
	var tex := "res://assets/ui/btn_gold_pearl.png" if key != "lang" and bool(GameData.save.get(key, false)) else "res://assets/ui/btn_wait_leather.png"
	Ui.pill_button(parent, tex, bx, by, bw, bh, val, func():
		_toggle_setting(key), 22, Ui.CREAM)


func _toggle_setting(key: String) -> void:
	if key == "lang":
		GameData.save["lang"] = "en" if GameData.lang_code() == "ko" else "ko"
	else:
		GameData.save[key] = not bool(GameData.save.get(key, false))
	GameData.save_now()
	if key == "muted":
		Sfx.sync_bgm()
	if current_view != null and current_view.has_method("on_language_changed"):
		current_view.call("on_language_changed")
	open_settings()


func _on_reset_pressed() -> void:
	var b := _modal.find_child("ResetBtn", true, false) if _modal != null else null
	if b is TextureButton and not bool(b.get_meta("armed", false)):
		b.set_meta("armed", true)
		Ui.set_pill_text(b as TextureButton, GameData.t("set_reset_confirm"))
		return
	GameData.reset_save()
	close_modal()
	toast(GameData.t("set_reset_done"))
	change_view("lobby")


# ───────────────────────── 모달: 출석·미션 ─────────────────────────
func open_daily() -> void:
	close_modal()
	var m := Control.new()
	m.mouse_filter = Control.MOUSE_FILTER_STOP
	modal_layer.add_child(m)
	m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_modal = m
	Ui.dim(m, 0.62, true)
	var pw := 600.0
	var ph := 800.0
	var px := 360.0 - pw * 0.5
	var py := 250.0
	Ui.tex_rect(m, "res://assets/ui/popup_gacha.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.lbl(m, GameData.t("daily_title"), px + 50.0, py + 96.0, pw - 100.0, 62.0, 36, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	Ui.lbl(m, GameData.t("daily_checkin_title"), px + 60.0, py + 168.0, pw - 120.0, 34.0, 22, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	# 7일 출석 7칸
	var day_now := GameData.checkin_next_day()
	var done_today := GameData.checkin_claimed_today()
	for i in range(7):
		var cw := 66.0
		var cx := px + 66.0 + float(i) * (cw + 6.0)
		var cy := py + 210.0
		var reached := i + 1 < day_now or (i + 1 == day_now and done_today)
		Ui.tex_rect(m, "res://assets/ui/chip_round.png", cx, cy, cw, cw, Color(1, 1, 1, 1.0 if reached else 0.55))
		Ui.lbl(m, "D%d" % (i + 1), cx, cy, cw, cw, 22, Ui.CREAM if reached else Ui.CREAM_DIM, GameData.font_serif)
	Ui.pill_button(m, "res://assets/ui/btn_burgundy_velvet.png", px + 150.0, py + 292.0, 300.0, 92.0, GameData.t("daily_claimed") if done_today else GameData.t("daily_claim"), Callable(self, "_on_claim_checkin"), 24, Ui.CREAM)
	Ui.lbl(m, GameData.t("daily_missions_title"), px + 60.0, py + 400.0, pw - 120.0, 34.0, 22, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	for i in range(GameData.DAILY_MISSIONS.size()):
		var mrow := py + 442.0 + float(i) * 76.0
		Ui.tex_rect(m, "res://assets/ui/panel_card_wide.png", px + 50.0, mrow, pw - 100.0, 66.0)
		var mdef: Dictionary = GameData.DAILY_MISSIONS[i]
		var prog := mini(GameData.mission_progress(i), int(mdef["target"]))
		Ui.lbl(m, GameData.t(str(mdef["i18n"])), px + 68.0, mrow + 4.0, 300.0, 58.0, 20, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT)
		Ui.lbl(m, "%d/%d" % [prog, int(mdef["target"])], px + 330.0, mrow + 4.0, 80.0, 58.0, 20, Ui.GOLD, GameData.font_serif)
		var done_m := GameData.mission_claimed(i)
		var ready_m := GameData.mission_ready(i)
		var lbl_t := GameData.t("daily_claimed_btn") if done_m else GameData.t("daily_claim_btn")
		var tx := "res://assets/ui/btn_wait_leather.png"
		if done_m:
			tx = "res://assets/ui/btn_wait_leather.png"
		elif ready_m:
			tx = "res://assets/ui/btn_gold_pearl.png"
		var idx: int = i
		var bb := Ui.pill_button(m, tx, px + pw - 160.0, mrow + 8.0, 96.0, 50.0, lbl_t, func():
			if GameData.claim_mission(idx):
				Sfx.play("coin")
				open_daily()
			else:
				toast(GameData.t("toast_locked_soon")), 18, Ui.CREAM)
		if not ready_m and not done_m:
			bb.modulate = Color(1, 1, 1, 0.6)
	# 완주 보너스
	Ui.lbl(m, GameData.t("daily_bonus_desc"), px + 60.0, py + 668.0, pw - 120.0, 30.0, 18, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER)
	Ui.icon_button(m, "res://assets/ui/btn_close_button.png", 360.0 - 50.0, py + ph - 140.0, 100.0, Callable(self, "close_modal"), "click")


func _on_claim_checkin() -> void:
	var d := GameData.claim_checkin()
	if d > 0:
		Sfx.play("chime")
		toast(GameData.reward_text(GameData.CHECKIN_REWARDS[d - 1]), true)
		open_daily()
	else:
		toast(GameData.t("daily_claimed"))


func on_language_changed() -> void:
	pass
