class_name LobbyView
extends Control
## LobbyView.gd — Plushie Atelier 메인 로비 (v13-lobby.png 충실 재현).
##  · 로비 루프(Odd 가 벨벳 쿠션 위에서 움직이는 5초 mp4 → 8fps 프레임)
##  · 상단 재화 바(실제 황동 bar) + 소리/우편/설정
##  · 좌측 프로필 카드(실제 profile_card_frame + Lv.1 슬기 + 돌보기 현황)
##  · 중앙 하단 큰 벨벳 "스테이지" 버튼 → Button Jam: Stitched 퍼즐
##  · 하단 6아이콘 독: 돌보기 · 뽑기칸 · 상점 · 진열장·도감 · 순위표 · 공방 꾸미기

var main = null
var view_arg = null
var _stage_btn: TextureButton = null


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(720, 1280)
	build()


func build() -> void:
	for c in get_children():
		c.queue_free()
	var anim := FrameAnim.new()
	add_child(anim)
	anim.position = Vector2.ZERO
	anim.size = Vector2(720, 1280)
	anim.setup("res://assets/lobby/frames", 40, 8.0)
	anim.mouse_filter = Control.MOUSE_FILTER_IGNORE

	# 하단 가독성용 어두운 그라디언트
	var gtex := GradientTexture2D.new()
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(0.05, 0.02, 0.015, 0.0), Color(0.05, 0.02, 0.015, 0.78), Color(0.05, 0.02, 0.015, 0.92)])
	g.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	gtex.gradient = g
	gtex.fill_from = Vector2(0.5, 0.0)
	gtex.fill_to = Vector2(0.5, 1.0)
	gtex.width = 8
	gtex.height = 256
	var grad := TextureRect.new()
	grad.texture = gtex
	grad.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	grad.stretch_mode = TextureRect.STRETCH_SCALE
	grad.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(grad)
	grad.position = Vector2(0, 880)
	grad.size = Vector2(720, 400)

	# ── 상단 재화 바 ──
	Ui.resource_bar(self, 20.0)

	# ── 우상단 소리·우편·설정 ──
	var sound_txt := "소리 ON" if not bool(GameData.save.get("muted", false)) else "소리 OFF"
	if GameData.lang_code() == "en":
		sound_txt = "Sound ON" if not bool(GameData.save.get("muted", false)) else "Sound OFF"
	Ui.pill_button(self, "res://assets/ui/btn_wait_leather.png", 566.0, 132.0, 140.0, 57.0, sound_txt, Callable(self, "_on_sound"), 19, Ui.CREAM, null, "ui")
	# 밝은 레이스·전구 위에서도 또렷하게: 아이콘 뒤 부드러운 어두운 원형 그림자
	Ui.soft_backing(self, 480.0 + 39.0, 124.0 + 39.0, 118.0, 0.68)
	Ui.soft_backing(self, 396.0 + 39.0, 124.0 + 39.0, 118.0, 0.68)
	Ui.icon_button(self, "res://assets/ui/btn_extra_mail.png", 480.0, 124.0, 78.0, Callable(self, "_on_mail"))
	Ui.icon_button(self, "res://assets/ui/btn_settings_gear.png", 396.0, 124.0, 78.0, Callable(self, "_on_settings"))
	if GameData.has_welcome_gift():
		# 오픈 기념 선물 미수령 표시 (빨간 하트 점)
		Ui.tex_rect(self, "res://assets/ui/heart_full.png", 480.0 + 52.0, 124.0 - 6.0, 32.0, 32.0, Color(1.0, 0.42, 0.42, 1.0), true)

	# ── 좌측 프로필 카드 ──
	var px := 18.0
	var py := 142.0
	var pw := 312.0
	var ph := pw * 551.0 / 1077.0
	Ui.tex_rect(self, "res://assets/ui/profile_card_frame.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	# 원형 아바타 자리(프레임 왼쪽 원) — 오드 컷아웃
	Ui.tex_rect(self, "res://assets/chars/odd.png", px + 22.0, py + 18.0, ph * 0.62, ph * 0.62, Color(1, 1, 1, 1), true)
	# 글자 블록은 아바타 원(오른쪽 테두리) 바깥, 카드 오른쪽 벨벳 안쪽(px+160..px+298)에만 들어가게 3줄로 나눈다
	var tx0 := px + 160.0
	var tw0 := pw - 172.0
	Ui.lbl(self, GameData.t("lobby_lv", {"n": int(GameData.save.get("level", 1)), "name": str(GameData.save.get("nick", "슬기"))}), tx0, py + 28.0, tw0, 34.0, 21, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 3)
	var odd_care: Dictionary = GameData.care_of("odd")
	Ui.lbl(self, GameData.t("lobby_hearts", {"n": GameData.hearts_for_level(int(odd_care["level"]))}), tx0, py + 62.0, tw0, 26.0, 15, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)
	Ui.lbl(self, GameData.t("lobby_care_today", {"a": GameData.care_actions_left("odd", "brush") + GameData.care_actions_left("odd", "snack"), "b": 5}), tx0, py + 88.0, tw0, 26.0, 15, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)

	# ── 출석·미션 버튼 (프로필 아래) ──
	Ui.pill_button(self, "res://assets/ui/btn_wait_leather.png", px, py + ph + 12.0, 176.0, 71.5, GameData.t("btn_daily"), Callable(self, "_on_daily"), 21, Ui.CREAM)
	if GameData.has_daily_claim():
		Ui.tex_rect(self, "res://assets/ui/toggle_on.png", px + 176.0 - 8.0, py + ph + 4.0, 26.0, 26.0)

	# ── 스테이지 버튼 ──
	var bw := 448.0
	var bh := Ui.aspect_h("res://assets/ui/btn_start_wide.png", bw)
	var bx := 360.0 - bw * 0.5
	var by := 922.0
	var glow := Ui.tex_rect(self, "res://assets/fx/glow.png", bx - 70.0, by - 40.0, bw + 140.0, bh + 100.0, Color(1.0, 0.72, 0.40, 0.20))
	var tw := glow.create_tween().set_loops()
	tw.tween_property(glow, "modulate:a", 0.38, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(glow, "modulate:a", 0.14, 1.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_stage_btn = Ui.pill_button(self, "res://assets/ui/btn_start_wide.png", bx, by, bw, bh, GameData.t("lobby_stage"), Callable(self, "_on_stage"), 42, Ui.CREAM)
	_stage_btn.pivot_offset = Vector2(bw * 0.5, bh * 0.5)
	var tw2 := _stage_btn.create_tween().set_loops()
	tw2.tween_property(_stage_btn, "scale", Vector2(1.025, 1.025), 1.3).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw2.tween_property(_stage_btn, "scale", Vector2(1.0, 1.0), 1.3).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)

	# ── 하단 독 6종 ──
	var dock := [
		["res://assets/ui/btn_lobby_care.png", GameData.t("dock_care"), Callable(self, "_on_care")],
		["res://assets/ui/btn_extra_gacha.png", GameData.t("dock_gacha"), Callable(self, "_on_gacha")],
		["res://assets/ui/btn_extra_shop.png", GameData.t("dock_shop"), Callable(self, "_on_shop")],
		["res://assets/ui/btn_codex_book.png", GameData.t("dock_codex"), Callable(self, "_on_codex")],
		["res://assets/ui/btn_lobby_rank.png", GameData.t("dock_rank"), Callable(self, "_on_rank")],
		["res://assets/ui/btn_lobby_renovation.png", GameData.t("dock_home"), Callable(self, "_on_home")],
	]
	for i in range(6):
		var cx := float(i) * 120.0 + 60.0
		var iy := 1100.0
		Ui.icon_button(self, str(dock[i][0]), cx - 47.0, iy, 94.0, dock[i][2], "click")
		var dl := Ui.lbl(self, str(dock[i][1]), cx - 64.0, iy + 95.0, 128.0, 34.0, 20, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4, Color(0.08, 0.035, 0.015, 0.96))
		Ui.lbl_shadow(dl, Color(0, 0, 0, 0.6), Vector2(0, 2), 0)
	# 뽑기칸 알림 점(열쇠 3개 모임 → 반짝)
	if int(GameData.save.get("keys", 0)) >= 3:
		Ui.tex_rect(self, "res://assets/ui/toggle_on.png", 60.0 + 70.0, 1096.0, 24.0, 24.0)
	Ui.lbl(self, GameData.t("lobby_greet"), 60.0, 1250.0, 600.0, 24.0, 16, Color(0.86, 0.72, 0.5, 0.8), GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)


func on_language_changed() -> void:
	build()


func _on_sound() -> void:
	GameData.save["muted"] = not bool(GameData.save.get("muted", false))
	GameData.save_now()
	Sfx.sync_bgm()
	build()


func _on_mail() -> void:
	main.open_mail()


func _on_settings() -> void:
	main.open_settings()


func _on_daily() -> void:
	main.open_daily()


func _on_stage() -> void:
	Sfx.play("page")
	main.change_view("puzzle")


func _on_care() -> void:
	main.change_view("care")


func _on_gacha() -> void:
	main.change_view("gacha")


func _on_shop() -> void:
	main.change_view("shop")


func _on_codex() -> void:
	main.change_view("codex")


func _on_rank() -> void:
	main.open_rank()


func _on_home() -> void:
	main.change_view("myhome")
