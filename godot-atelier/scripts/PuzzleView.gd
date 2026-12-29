class_name PuzzleView
extends Control
## PuzzleView.gd — Plushie Atelier 「스테이지」 버튼 안에 내장된 《Button Jam: Stitched》 물리 퍼즐.
##  · 퍼즐 판에는 인형 노출 0% — 뮤트 앤틱 팔레트(벨벳 상자 6색·황동 프레임·실제 재질 판)만
##  · 배경 = 실제 아틀리에 재봉대 사진(puzzle_bg.jpg)
##  · 상단: 로비로(실제 금빛 화살) · 스테이지 명판 · 설정(실제 황동 기어)
##  · 하단 도구 4종: 황금 가위 · 구멍 +1 · 되돌리기 · 로비로 — 완성 이미지 알약 버튼(비율 고정) + 아이콘 + 아래 라벨
##  · 모달: 스테이지 선택 / CLEAR / FAIL — 실제 양피지·벨벳 팝업 프레임(9-slice 없음)

const FIELD_SCRIPT := preload("res://scripts/PuzzleField.gd")
const HUD_SCRIPT := preload("res://scripts/PuzzleHud.gd")

var main = null
var view_arg = null
var field = null
var hud = null
var _modal: Control = null
var _modal_kind := ""
var _title_lbl: Label = null
var _dock_btns: Array = []
var _dock_labels: Array = []
var _dock_icons: Array = []


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(720, 1280)
	Ui.tex_rect(self, "res://assets/bg/puzzle_bg.jpg", 0, 0, 720, 1280)
	# 2026-12-30: 판 뒤 어둠이 너무 무거워 아늑함과 안 어울린다는 지적 → 옅은 따뜻한 톤만 남긴다
	Ui.dim(self, 0.12, false, Color(0.16, 0.09, 0.05, 1.0))
	# 상단 바 어두운 띠 + 하단 도크 띠
	Ui.tex_rect(self, "res://assets/ui/bar_toast_ribbon.png", -10.0, 4.0, 740.0, 132.0, Color(1, 1, 1, 0.92))
	Ui.tex_rect(self, "res://assets/ui/dock_walnut.png", -4.0, 1122.0, 728.0, 168.0, Color(1, 1, 1, 1))

	hud = HUD_SCRIPT.new()
	hud.view = self
	add_child(hud)
	hud.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	field = FIELD_SCRIPT.new()
	field.hud = hud
	field.view = self
	add_child(field)
	hud.playfield = field
	field.set_play_rect(hud.play_rect())
	field.stage_cleared.connect(_on_cleared)
	field.stage_failed.connect(_on_failed)
	field.toast_requested.connect(func(msg, big): hud.toast(msg, big))
	field.resume_requested.connect(_on_resume)

	# ── 상단 바 ──
	Ui.icon_button(self, "res://assets/ui/btn_extra_back.png", 10.0, 18.0, 70.0, Callable(self, "_on_lobby"), "page")
	Ui.lbl(self, GameData.t("puzzle_lobby"), 2.0, 88.0, 86.0, 26.0, 15, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	var tw := 400.0
	var th := tw * 185.0 / 568.0
	Ui.tex_rect(self, "res://assets/ui/plate_nameplate.png", 360.0 - tw * 0.5, 2.0, tw, th, Color(1, 1, 1, 1), true)
	_title_lbl = Ui.lbl(self, "", 360.0 - tw * 0.5, 2.0, tw, th, 23, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	Ui.icon_button(self, "res://assets/ui/btn_settings_gear.png", 638.0, 18.0, 70.0, Callable(self, "_on_settings"), "click")

	# ── 하단 도구 4종 ──
	_build_dock()

	# 첫 진입: 마지막 스테이지 준비 + 스테이지 선택 모달
	var start_idx := clampi(int(GameData.save.get("lastStage", 0)), 0, GameData.stages.size() - 1)
	if int(GameData.save.get("unlocked", 1)) > 0:
		start_idx = clampi(start_idx, 0, int(GameData.save.get("unlocked", 1)) - 1)
	field.start_stage(start_idx)
	_update_title()
	show_stage_select()


func _build_dock() -> void:
	for c in _dock_btns:
		if is_instance_valid(c):
			c.queue_free()
	_dock_btns.clear()
	_dock_labels.clear()
	_dock_icons.clear()
	for i in range(4):
		var cx := float(i) * 180.0 + 90.0
		var w := 164.0
		var h := w * 198.0 / 488.0
		var y := 1160.0 - h * 0.5
		var b: TextureButton = null
		match i:
			0:
				b = Ui.img_button(self, "res://assets/ui/btn_wait_leather.png", cx - w * 0.5, y, w, h, Callable(self, "_on_scissors"), "click")
			1:
				b = Ui.img_button(self, "res://assets/ui/btn_wait_leather.png", cx - w * 0.5, y, w, h, Callable(self, "_on_hole"), "click")
			2:
				b = Ui.img_button(self, "res://assets/ui/btn_wait_leather.png", cx - w * 0.5, y, w, h, Callable(self, "_on_undo"), "click")
			3:
				b = Ui.img_button(self, "res://assets/ui/btn_wait_leather.png", cx - w * 0.5, y, w, h, Callable(self, "_on_lobby"), "page")
		_dock_btns.append(b)
		var icon: TextureRect = null
		if i == 0:
			icon = Ui.tex_rect(self, "res://assets/ui/icon_scissors.png", cx - 23.0, 1160.0 - 24.0, 46.0, 48.0, Color(1, 1, 1, 1), true)
		elif i == 1:
			icon = Ui.tex_rect(self, "res://assets/ui/hole_on.png", cx - 24.0, 1160.0 - 24.0, 48.0, 48.0, Color(1, 1, 1, 1), true)
		elif i == 2:
			icon = Ui.tex_rect(self, "res://assets/ui/icon_undo_ornate.png", cx - 25.0, 1160.0 - 26.0, 50.0, 52.0, Color(1, 1, 1, 1), true)
		else:
			icon = Ui.tex_rect(self, "res://assets/ui/btn_extra_back.png", cx - 25.0, 1160.0 - 25.0, 50.0, 50.0, Color(1, 1, 1, 1), true)
		_dock_icons.append(icon)
		var lab := Ui.lbl(self, "", cx - 88.0, 1188.0, 176.0, 30.0, 19, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
		_dock_labels.append(lab)
	refresh_dock()


func refresh_dock() -> void:
	if _dock_labels.size() < 4:
		return
	var sc_n := int(GameData.save["items"].get("scissors", 0))
	var hole_n := int(GameData.save["items"].get("hole", 0))
	var undo_n := int(GameData.save["items"].get("undo", 0))
	var sc_on: bool = field != null and field.run != null and bool(field.run.get("scissors", false))
	_dock_labels[0].text = "%s · %d" % [GameData.t("dock_sc"), sc_n]
	_dock_labels[1].text = "%s · %d" % [GameData.t("dock_hole"), hole_n]
	_dock_labels[2].text = "%s · %d" % [GameData.t("dock_undo"), undo_n]
	_dock_labels[3].text = GameData.t("puzzle_lobby")
	# 활성(가위 모드) 이면 황금 알약으로 교체
	var b0: TextureButton = _dock_btns[0]
	var want := "res://assets/ui/btn_gold_pearl.png" if sc_on else "res://assets/ui/btn_wait_leather.png"
	if b0.texture_normal != GameData.tex(want):
		b0.texture_normal = GameData.tex(want)
		var w := 164.0
		var h := w * (222.0 / 498.0 if sc_on else 198.0 / 488.0)
		b0.size = Vector2(w, h)
		b0.position = Vector2(90.0 - w * 0.5, 1160.0 - h * 0.5)
	for i in range(3):
		var dimmed := (i == 0 and sc_n <= 0 and not sc_on) or (i == 1 and hole_n <= 0) or (i == 2 and undo_n <= 0)
		_dock_btns[i].modulate = Color(0.72, 0.68, 0.64, 0.9) if dimmed else Color(1, 1, 1, 1)


func _update_title() -> void:
	if field == null or field.run == null:
		return
	var st: Dictionary = field.run["stage"]
	_title_lbl.text = GameData.t("stage_sub", {"n": int(st["id"]), "name": GameData.stage_name(st)})


# ───────────────────────── 모달 ─────────────────────────
func is_modal_open() -> bool:
	return _modal != null and is_instance_valid(_modal)


func close_modal() -> void:
	if _modal != null and is_instance_valid(_modal):
		_modal.queue_free()
	_modal = null
	_modal_kind = ""


func _new_modal() -> Control:
	close_modal()
	var m := Control.new()
	m.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(m)
	m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_modal = m
	Ui.dim(m, 0.62)
	return m


func show_stage_select() -> void:
	var m := _new_modal()
	_modal_kind = "select"
	var pw := 600.0
	var ph := 800.0
	var px := 360.0 - pw * 0.5
	var py := 232.0
	Ui.tex_rect(m, "res://assets/ui/popup_parchment.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	# 제목: 금빛 배너 명판 정중앙 — 짙은 에스프레소(#2E1B11) + 크림 하이라이트, 배너 안에 꼭 맞게
	Ui.banner_title(m, GameData.t("puzzle_select"), px, py, pw, 141.0, 26)
	var unlocked := int(GameData.save.get("unlocked", 1))
	var rw := 372.0
	var rx := 360.0 - rw * 0.5
	for i in range(GameData.stages.size()):
		var st: Dictionary = GameData.stages[i]
		var ry := py + 206.0 + float(i) * 78.0
		var locked := i + 1 > unlocked
		Ui.tex_rect(m, "res://assets/ui/panel_card_wide.png", rx, ry, rw, 72.0, Color(1, 1, 1, 0.98 if not locked else 0.50))
		if locked:
			# 잠긴 줄: 옅은 양피지 카드 위 — 짙은 에스프레소/세피아 글씨로 또렷하게
			Ui.lbl(m, "STAGE %d · %s" % [int(st["id"]), GameData.stage_name(st)], rx + 26.0, ry + 5.0, rw - 26.0 - 122.0, 34.0, 19, Ui.ESPRESSO_SOFT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 0)
			Ui.lbl(m, GameData.t("st_locked_sub"), rx + 26.0, ry + 37.0, rw - 26.0 - 122.0, 28.0, 14, Ui.SEPIA, GameData.font_kr, HORIZONTAL_ALIGNMENT_LEFT, 0)
		else:
			Ui.lbl(m, "STAGE %d · %s" % [int(st["id"]), GameData.stage_name(st)], rx + 26.0, ry + 5.0, rw - 26.0 - 122.0, 34.0, 19, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 3)
			var sub_txt := GameData.t("st_best") + " %d" % int(GameData.save["best"].get(str(int(st["id"])), 0))
			Ui.lbl(m, sub_txt, rx + 26.0, ry + 37.0, rw - 26.0 - 122.0, 28.0, 14, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_LEFT, 2)
		var got_stars := GameData.best_stars(str(int(st["id"])))
		Ui.stars_row(m, rx + rw - 114.0, ry + 18.0, got_stars if not locked else 0, 3, 34.0, 2.0)
		var hit := TextureButton.new()
		hit.texture_normal = null
		hit.ignore_texture_size = true
		hit.stretch_mode = TextureButton.STRETCH_SCALE
		hit.focus_mode = Control.FOCUS_NONE
		m.add_child(hit)
		hit.position = Vector2(rx, ry)
		hit.size = Vector2(rw, 72.0)
		var idx: int = i
		hit.pressed.connect(func(): _on_pick_stage(idx, locked))
	# 닫기 X: 양피지 프레임의 오른쪽 위 금빛 X 로제트 위에 투명 터치 영역 (아래 단추·장식과 겹침 0)
	Ui.popup_close(m, "parchment", px, py, pw, ph, Callable(self, "close_modal"), 84.0)
	# 조작 힌트 (팝업 아래 어두운 띠 위에) — 띠 안쪽 폭(512px) 안에 꼭 맞춰 넘침 0
	Ui.tex_rect(m, "res://assets/ui/bar_toast_ribbon.png", 40.0, 1044.0, 640.0, 92.0)
	Ui.lbl(m, GameData.t("hint1"), 104.0, 1051.0, 512.0, 36.0, 15, Ui.CREAM_BRIGHT, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.lbl(m, GameData.t("hint2"), 104.0, 1089.0, 512.0, 36.0, 15, Ui.CREAM_BRIGHT, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 3)


func _on_pick_stage(idx: int, locked: bool) -> void:
	if locked:
		Sfx.play("wobble")
		hud.toast(GameData.t("puzzle_locked"))
		return
	close_modal()
	field.start_stage(idx)
	_update_title()
	refresh_dock()
	Sfx.play("slide")


func _on_cleared(stars: int) -> void:
	var m := _new_modal()
	_modal_kind = "clear"
	var pw := 520.0
	var ph := pw * 1536.0 / 1102.0
	var px := 360.0 - pw * 0.5
	var py := 186.0
	Ui.tex_rect(m, "res://assets/ui/popup_success.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.banner_title(m, GameData.t("clear_title"), px, py, pw, 174.0, 22, GameData.font_title)
	Ui.popup_close(m, "success", px, py, pw, ph, Callable(self, "close_modal"), 84.0)
	# 별 3개
	var ss := 92.0
	var gap := 10.0
	var sx0 := 360.0 - (3.0 * ss + 2.0 * gap) * 0.5
	for i in range(3):
		var p := "res://assets/ui/star_gold.png" if i < stars else "res://assets/ui/star_empty.png"
		Ui.tex_rect(m, p, sx0 + float(i) * (ss + gap), py + 194.0 + (0.0 if i == 1 else 8.0), ss, ss, Color(1, 1, 1, 1), true)
	var comment := GameData.t("star_perfect") if stars >= 3 else (GameData.t("star_clean") if stars == 2 else GameData.t("star_clear"))
	Ui.lbl(m, comment, px + 60.0, py + 288.0, pw - 120.0, 38.0, 26, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	var run = field.run
	var score := int(run.get("score", 0)) if run != null else 0
	var bonus := int(run.get("clear_bonus", 0)) if run != null else 0
	Ui.lbl(m, GameData.t("clear_score", {"n": GameData.fmt_num(score)}), px + 60.0, py + 326.0, pw - 120.0, 34.0, 23, Ui.CREAM_BRIGHT, GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER, 3)
	if bonus > 0:
		Ui.lbl(m, ("홈 보너스 +%d%% · +%d" if GameData.lang_code() == "ko" else "Home bonus +%d%% · +%d") % [GameData.room_bonus_percent(), bonus], px + 60.0, py + 358.0, pw - 120.0, 26.0, 16, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)
	Ui.lbl(m, GameData.t("clear_keys", {"n": int(GameData.save.get("keys", 0))}), px + 60.0, py + 384.0, pw - 120.0, 30.0, 20, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.lbl(m, GameData.t("star_hint"), px + 50.0, py + 414.0, pw - 100.0, 24.0, 14, Ui.CREAM_DIM, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)

	var idx := int(run["idx"]) if run != null else 0
	var has_next := idx + 1 < GameData.stages.size()
	var bw := 252.0
	var bh := bw * 229.0 / 503.0
	if has_next:
		Ui.pill_button(m, "res://assets/ui/btn_burgundy_velvet.png", 360.0 - bw * 0.5, py + 442.0, bw, bh, GameData.t("clear_go_next"), func(): _on_clear_next(idx + 1), 23, Ui.CREAM)
	else:
		Ui.pill_button(m, "res://assets/ui/btn_burgundy_velvet.png", 360.0 - bw * 0.5, py + 442.0, bw, bh, GameData.t("clear_go_box"), func(): main.change_view("gacha"), 21, Ui.CREAM)
	var sw := 172.0
	var sh := sw * 198.0 / 488.0
	Ui.pill_button(m, "res://assets/ui/btn_wait_leather.png", 360.0 - sw - 7.0, py + 566.0, sw, sh, GameData.t("clear_go_menu"), func(): show_stage_select(), 19, Ui.CREAM)
	Ui.pill_button(m, "res://assets/ui/btn_wait_leather.png", 360.0 + 7.0, py + 566.0, sw, sh, GameData.t("clear_go_box"), func(): main.change_view("gacha"), 19, Ui.CREAM)


func _on_clear_next(next_idx: int) -> void:
	close_modal()
	field.start_stage(next_idx)
	_update_title()
	refresh_dock()


func _on_failed() -> void:
	var m := _new_modal()
	_modal_kind = "fail"
	var pw := 520.0
	var ph := pw * 1126.0 / 862.0
	var px := 360.0 - pw * 0.5
	var py := 210.0
	Ui.tex_rect(m, "res://assets/ui/popup_fail.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	Ui.popup_close(m, "fail", px, py, pw, ph, Callable(self, "close_modal"), 84.0)
	Ui.lbl(m, GameData.t("fail_title"), px + 70.0, py + 104.0, pw - 140.0, 44.0, 27, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	Ui.lbl(m, GameData.t("fail_sub"), px + 70.0, py + 150.0, pw - 140.0, 34.0, 21, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	var bw := 290.0
	var bh := bw * 222.0 / 498.0
	Ui.pill_button(m, "res://assets/ui/btn_burgundy_velvet.png", 360.0 - bw * 0.5, py + 196.0, bw, bh, GameData.t("fail_retry"), func(): _on_retry(), 25, Ui.CREAM)
	var sw := 186.0
	var sh := sw * 198.0 / 488.0
	var undo_n := int(GameData.save["items"].get("undo", 0))
	Ui.pill_button(m, "res://assets/ui/btn_gold_pearl.png" if undo_n > 0 else "res://assets/ui/btn_wait_leather.png", 360.0 - sw - 8.0, py + 336.0, sw, sh * 1.12, GameData.t("fail_undo"), func(): _on_fail_undo(), 18, Ui.CREAM)
	Ui.pill_button(m, "res://assets/ui/btn_wait_leather.png", 360.0 + 8.0, py + 336.0, sw, sh, GameData.t("clear_go_menu"), func(): show_stage_select(), 19, Ui.CREAM)


func _on_retry() -> void:
	close_modal()
	var idx := int(field.run["idx"]) if field.run != null else 0
	field.start_stage(idx)
	_update_title()
	refresh_dock()


func _on_fail_undo() -> void:
	close_modal()
	if not field.use_undo():
		pass
	refresh_dock()


func _on_resume() -> void:
	close_modal()
	refresh_dock()


func _on_settings() -> void:
	main.open_settings()


func _on_lobby() -> void:
	main.change_view("lobby")


func _on_scissors() -> void:
	if field == null:
		return
	var before: bool = field.run != null and bool(field.run.get("scissors", false))
	field.toggle_scissors(null)
	var after: bool = field.run != null and bool(field.run.get("scissors", false))
	if before == after and not after:
		refresh_dock()
		return
	refresh_dock()


func _on_hole() -> void:
	if field == null:
		return
	field.use_hole()
	refresh_dock()


func _on_undo() -> void:
	if field == null:
		return
	field.use_undo()
	refresh_dock()


func on_need_shop() -> void:
	Sfx.play("wobble")
	hud.toast(("도구가 다 떨어졌어요 — 상점에서 활동 단추로 교환하세요" if GameData.lang_code() == "ko" else "Out of tools — trade activity buttons in the Shop"))


func on_language_changed() -> void:
	_update_title()
	refresh_dock()
