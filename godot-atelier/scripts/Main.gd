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
	var tw := holder.create_tween()
	tw.tween_property(holder, "modulate:a", 1.0, 0.16)
	tw.tween_interval(1.9)
	tw.tween_property(holder, "modulate:a", 0.0, 0.35)
	tw.tween_callback(func():
		if is_instance_valid(holder):
			holder.queue_free())


# ───────────────────────── 모달 공통 헬퍼 ─────────────────────────
func _begin_modal(dim_alpha: float = 0.62) -> Control:
	close_modal()
	var m := Control.new()
	m.mouse_filter = Control.MOUSE_FILTER_STOP
	modal_layer.add_child(m)
	m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_modal = m
	Ui.dim(m, dim_alpha, true)
	return m


# ───────────────────────── 모달: 설정 ─────────────────────────
func open_settings() -> void:
	var m := _begin_modal()
	# 양피지 팝업 (실제 완성 프레임 570×760 → 600×800 비율 유지)
	var pw := 600.0
	var ph := 800.0
	var px := 360.0 - pw * 0.5
	var py := 232.0
	Ui.tex_rect(m, "res://assets/ui/popup_parchment.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.banner_title(m, GameData.t("set_title"), px, py, pw, 141.0, 26)
	Ui.popup_close(m, "parchment", px, py, pw, ph, Callable(self, "close_modal"), 84.0)
	Ui.lbl(m, GameData.t("set_sub"), px + 70.0, py + 170.0, pw - 140.0, 26.0, 14, Ui.SEPIA, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER)
	var rx := px + 116.0
	var rw := 368.0
	var row_y := py + 204.0
	_setting_row(m, rx, row_y, rw, GameData.t("set_sfx"), GameData.t("set_mute"), "muted")
	_setting_row(m, rx, row_y + 90.0, rw, GameData.t("set_haptic"), "", "haptic")
	_setting_row(m, rx, row_y + 180.0, rw, GameData.t("set_lang"), "", "lang")
	# 저장 초기화
	var reset_w := 300.0
	var reset_btn := Ui.pill_button(m, "res://assets/ui/btn_wait_leather.png", 360.0 - reset_w * 0.5, py + 486.0, reset_w, 84.0, GameData.t("set_reset"), Callable(self, "_on_reset_pressed"), 22, Ui.CREAM)
	reset_btn.name = "ResetBtn"
	# 재화 도움말 한 줄
	Ui.lbl(m, GameData.t("cur_btn"), px + 110.0, py + 580.0, pw - 220.0, 24.0, 13, Ui.SEPIA, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER)
	Ui.lbl(m, GameData.t("cur_ticket"), px + 110.0, py + 604.0, pw - 220.0, 24.0, 13, Ui.SEPIA, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER)


func _setting_row(parent: Node, x: float, y: float, w: float, title_txt: String, desc_txt: String, key: String) -> void:
	Ui.tex_rect(parent, "res://assets/ui/panel_card_wide.png", x, y, w, 82.0)
	var tw0: float = w - 132.0
	Ui.lbl(parent, title_txt, x + 14.0, y + (10.0 if desc_txt != "" else 18.0), tw0, 36.0, 22, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 3)
	if desc_txt != "":
		Ui.lbl(parent, desc_txt, x + 14.0, y + 44.0, tw0, 26.0, 15, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_LEFT, 2)
	var val := ""
	if key == "lang":
		val = "EN" if GameData.lang_code() == "en" else "KO"
	else:
		val = GameData.t("set_on") if bool(GameData.save.get(key, false)) else GameData.t("set_off")
	var bw := 112.0
	var bh := 58.0
	var bx := x + w - bw - 8.0
	var by := y + 12.0
	var tex := "res://assets/ui/btn_gold_pearl.png" if key != "lang" and bool(GameData.save.get(key, false)) else "res://assets/ui/btn_wait_leather.png"
	Ui.pill_button(parent, tex, bx, by, bw, bh, val, func():
		_toggle_setting(key), 20, Ui.CREAM, null, "btn")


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
	var m := _begin_modal()
	var pw := 600.0
	var ph := 800.0
	var px := 360.0 - pw * 0.5
	var py := 236.0
	Ui.tex_rect(m, "res://assets/ui/popup_gacha.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.banner_title(m, GameData.t("daily_title"), px, py, pw, 147.0, 26)
	Ui.popup_close(m, "gacha", px, py, pw, ph, Callable(self, "close_modal"), 86.0)
	Ui.lbl(m, GameData.t("daily_checkin_title"), px + 110.0, py + 196.0, pw - 220.0, 30.0, 20, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	# 7일 출석 7칸 (팝업 안쪽 폭 360 안에 꼭 맞게)
	var day_now := GameData.checkin_next_day()
	var done_today := GameData.checkin_claimed_today()
	var cw := 46.0
	var cgap := 4.0
	var x0 := 360.0 - (7.0 * cw + 6.0 * cgap) * 0.5
	for i in range(7):
		var cx := x0 + float(i) * (cw + cgap)
		var cy := py + 230.0
		var reached := i + 1 < day_now or (i + 1 == day_now and done_today)
		Ui.tex_rect(m, "res://assets/ui/chip_round.png", cx, cy, cw, cw, Color(1, 1, 1, 1.0 if reached else 0.5))
		Ui.lbl(m, "D%d" % (i + 1), cx, cy, cw, cw, 17, Ui.CREAM_BRIGHT if reached else Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)
	Ui.pill_button(m, "res://assets/ui/btn_burgundy_velvet.png", 360.0 - 112.0, py + 288.0, 224.0, 100.0, GameData.t("daily_claimed") if done_today else GameData.t("daily_claim"), Callable(self, "_on_claim_checkin"), 20, Ui.CREAM)
	Ui.lbl(m, GameData.t("daily_missions_title"), px + 110.0, py + 398.0, pw - 220.0, 30.0, 20, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	for i in range(GameData.DAILY_MISSIONS.size()):
		var mrow := py + 434.0 + float(i) * 68.0
		Ui.tex_rect(m, "res://assets/ui/panel_card_wide.png", px + 108.0, mrow, pw - 216.0, 62.0)
		var mdef: Dictionary = GameData.DAILY_MISSIONS[i]
		var prog := mini(GameData.mission_progress(i), int(mdef["target"]))
		Ui.lbl(m, GameData.t(str(mdef["i18n"])), px + 122.0, mrow + 4.0, 210.0, 54.0, 17, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 3)
		Ui.lbl(m, "%d/%d" % [prog, int(mdef["target"])], px + 318.0, mrow + 4.0, 60.0, 54.0, 17, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
		var done_m := GameData.mission_claimed(i)
		var ready_m := GameData.mission_ready(i)
		var lbl_t := GameData.t("daily_claimed_btn") if done_m else GameData.t("daily_claim_btn")
		var tx := "res://assets/ui/btn_wait_leather.png"
		if done_m:
			tx = "res://assets/ui/btn_wait_leather.png"
		elif ready_m:
			tx = "res://assets/ui/btn_gold_pearl.png"
		var idx: int = i
		var bb := Ui.pill_button(m, tx, px + 386.0, mrow + 9.0, 92.0, 44.0, lbl_t, func():
			if GameData.claim_mission(idx):
				Sfx.play("coin")
				open_daily()
			else:
				toast(GameData.t("toast_locked_soon")), 15, Ui.CREAM)
		if not ready_m and not done_m:
			bb.modulate = Color(1, 1, 1, 0.55)
	# 완주 보너스
	Ui.lbl(m, GameData.t("daily_bonus_desc"), px + 100.0, py + 640.0, pw - 200.0, 28.0, 15, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)


func _on_claim_checkin() -> void:
	var d := GameData.claim_checkin()
	if d > 0:
		Sfx.play("chime")
		toast(GameData.reward_text(GameData.CHECKIN_REWARDS[d - 1]), true)
		open_daily()
	else:
		toast(GameData.t("daily_claimed"))


# ───────────────────────── 모달: 우편함 (오픈 기념 선물 + 재화 안내) ─────────────────────────
func open_mail() -> void:
	var m := _begin_modal()
	var pw := 600.0
	var ph := 800.0
	var px := 360.0 - pw * 0.5
	var py := 236.0
	Ui.tex_rect(m, "res://assets/ui/popup_gacha.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.banner_title(m, GameData.t("mail_title"), px, py, pw, 147.0, 26)
	Ui.popup_close(m, "gacha", px, py, pw, ph, Callable(self, "close_modal"), 86.0)
	Ui.lbl(m, GameData.t("mail_sub"), px + 110.0, py + 194.0, pw - 220.0, 28.0, 15, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)

	# 오픈 기념 선물 카드
	var gx := px + 108.0
	var gw := pw - 216.0
	Ui.tex_rect(m, "res://assets/ui/panel_card_wide.png", gx, py + 232.0, gw, 142.0)
	Ui.lbl(m, GameData.t("mail_gift_title"), gx + 18.0, py + 242.0, gw - 150.0, 36.0, 22, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 3)
	Ui.lbl_wrap(m, GameData.t("mail_gift_desc"), gx + 18.0, py + 280.0, gw - 150.0, 52.0, 15, Ui.CREAM_BRIGHT, GameData.font_kr, HORIZONTAL_ALIGNMENT_LEFT, 2)
	Ui.lbl(m, GameData.t("mail_gift_done") if not GameData.has_welcome_gift() else "", gx + 18.0, py + 336.0, gw - 150.0, 26.0, 14, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)
	var can_gift: bool = GameData.has_welcome_gift()
	var gb := Ui.pill_button(m, "res://assets/ui/btn_burgundy_velvet.png" if can_gift else "res://assets/ui/btn_wait_leather.png", gx + gw - 128.0, py + 270.0, 116.0, 64.0, GameData.t("mail_gift_claim") if can_gift else GameData.t("mail_gift_claimed"), Callable(self, "_on_claim_gift"), 20, Ui.CREAM if can_gift else Ui.CREAM_DIM)
	if not can_gift:
		gb.disabled = true
		gb.modulate = Color(0.86, 0.82, 0.78, 0.95)

	# 재화 한눈에 (짧은 1줄 설명 4종)
	Ui.tex_rect(m, "res://assets/ui/panel_card_wide.png", gx, py + 392.0, gw, 252.0)
	Ui.lbl(m, GameData.t("mail_tip_title"), gx + 18.0, py + 400.0, gw - 36.0, 30.0, 18, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 3)
	var tips := [["res://assets/ui/coin_brass.png", "cur_btn"], ["res://assets/ui/token_star.png", "cur_star"], ["res://assets/ui/thread_gold.png", "cur_thread"], ["res://assets/ui/ticket_gacha.png", "cur_ticket"]]
	for i in range(4):
		var ty := py + 436.0 + float(i) * 50.0
		Ui.tex_rect(m, str(tips[i][0]), gx + 16.0, ty, 38.0, 38.0, Color(1, 1, 1, 1), true)
		Ui.lbl(m, GameData.t(str(tips[i][1])), gx + 64.0, ty - 2.0, gw - 80.0, 42.0, 14, Ui.CREAM_BRIGHT, GameData.font_kr, HORIZONTAL_ALIGNMENT_LEFT, 2)


func _on_claim_gift() -> void:
	var res: Dictionary = GameData.claim_welcome_gift()
	if bool(res.get("ok", false)):
		Sfx.play("chime")
		toast(GameData.t("mail_gift_done"), true)
	else:
		Sfx.play("wobble")
	open_mail()


# ───────────────────────── 모달: 순위표 ─────────────────────────
func open_rank() -> void:
	var m := _begin_modal()
	var pw := 600.0
	var ph := 800.0
	var px := 360.0 - pw * 0.5
	var py := 236.0
	Ui.tex_rect(m, "res://assets/ui/popup_gacha.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.banner_title(m, GameData.t("rank_title"), px, py, pw, 147.0, 26)
	Ui.popup_close(m, "gacha", px, py, pw, ph, Callable(self, "close_modal"), 86.0)
	Ui.lbl(m, GameData.t("rank_sub"), px + 110.0, py + 194.0, pw - 220.0, 28.0, 15, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	var my_score := 0
	for st in GameData.stages:
		my_score += int(GameData.save["best"].get(str(int(st["id"])), 0))
	var rows := [
		{"name": "라벤더 여우", "lv": 8, "score": 4820, "me": false},
		{"name": "금실 고양이", "lv": 6, "score": 3610, "me": false},
		{"name": "단추 곰돌이", "lv": 5, "score": 2480, "me": false},
		{"name": "타탄 토끼", "lv": 4, "score": 1290, "me": false},
		{"name": "앤틱 올빼미", "lv": 3, "score": 640, "me": false},
		{"name": GameData.t("rank_you"), "lv": int(GameData.save.get("level", 1)), "score": my_score, "me": true},
	]
	rows.sort_custom(func(a, b): return int(a["score"]) > int(b["score"]))
	var gx := px + 108.0
	var gw := pw - 216.0
	var my_rank := 1
	for i in range(rows.size()):
		if bool(rows[i]["me"]):
			my_rank = i + 1
	for i in range(rows.size()):
		var r: Dictionary = rows[i]
		var ry := py + 234.0 + float(i) * 54.0
		var is_me: bool = bool(r["me"])
		Ui.tex_rect(m, "res://assets/ui/panel_card_wide.png", gx, ry, gw, 50.0, Color(1.25, 1.18, 1.02, 1.0) if is_me else Color(1, 1, 1, 0.94))
		Ui.lbl(m, "%d" % (i + 1), gx + 10.0, ry, 34.0, 50.0, 22, Ui.GOLD if i < 3 else Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
		Ui.lbl(m, str(r["name"]), gx + 48.0, ry, 160.0, 50.0, 18, Ui.GOLD if is_me else Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 3)
		Ui.lbl(m, "Lv.%d" % int(r["lv"]), gx + 208.0, ry, 60.0, 50.0, 14, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_LEFT, 2)
		Ui.lbl(m, GameData.t("rank_score", {"n": GameData.fmt_num(int(r["score"]))}), gx + 262.0, ry, gw - 272.0, 50.0, 17, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_RIGHT, 3)
	Ui.lbl_wrap(m, GameData.t("rank_note"), px + 110.0, py + 572.0, pw - 220.0, 50.0, 13, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)
	Ui.lbl(m, "%d / %d" % [my_rank, rows.size()], px + 110.0, py + 624.0, pw - 220.0, 30.0, 16, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)


func on_language_changed() -> void:
	pass
