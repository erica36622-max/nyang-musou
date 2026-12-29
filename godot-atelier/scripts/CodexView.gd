class_name CodexView
extends Control
## CodexView.gd — 진열장 · 도감.
## STITCHED NO.0 11종 카드(실제 벨벳 카드 + 인형 누끼). 미해금은 ??? 실루엣.
## 해금된 인형을 탭하면 상세(이름·한 줄 소개·호감도) → "돌보기로".

var main = null
var view_arg = null
var _detail: Control = null
var _sel := ""


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(720, 1280)
	build()


func build() -> void:
	for c in get_children():
		c.queue_free()
	_detail = null
	Ui.tex_rect(self, "res://assets/bg/codex_bg.jpg", 0, 0, 720, 1280)
	Ui.dim(self, 0.48)
	Ui.resource_bar(self, 14.0)
	Ui.icon_button(self, "res://assets/ui/btn_extra_back.png", 14.0, 124.0, 72.0, Callable(self, "_on_back"), "page")
	Ui.lbl(self, GameData.t("back_lobby"), 8.0, 196.0, 84.0, 28.0, 16, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)

	var owned_n := 0
	for c in GameData.chars:
		if GameData.is_owned(str(c["id"])):
			owned_n += 1
	Ui.lbl(self, GameData.t("codex_title"), 96.0, 120.0, 360.0, 46.0, 30, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 4)
	Ui.lbl(self, GameData.t("codex_sub", {"n": owned_n, "m": GameData.chars.size()}), 96.0, 166.0, 360.0, 28.0, 16, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)
	# 봉인 열쇠 표시 (오른쪽)
	Ui.tex_rect(self, "res://assets/ui/plate_nameplate.png", 508.0, 124.0, 196.0, 64.0, Color(1, 1, 1, 1), true)
	Ui.lbl(self, GameData.t("codex_keys", {"k": int(GameData.save.get("keys", 0))}), 508.0, 124.0, 196.0, 64.0, 19, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)

	# 3 × 4 그리드
	var cw := 216.0
	var ch := 236.0
	var gx := 14.0
	var gy := 246.0
	var gapx := 14.0
	var gapy := 14.0
	for i in range(GameData.chars.size()):
		var c: Dictionary = GameData.chars[i]
		var cid := str(c["id"])
		var col := i % 3
		var row := i / 3
		var x := gx + float(col) * (cw + gapx)
		var y := gy + float(row) * (ch + gapy)
		var owned := GameData.is_owned(cid)
		Ui.tex_rect(self, "res://assets/ui/card_velvet.png", x, y, cw, ch)
		if owned:
			Ui.tex_rect(self, "res://assets/chars/%s.png" % cid, x + 28.0, y + 14.0, 160.0, 160.0, Color(1, 1, 1, 1), true)
			var lv := int(GameData.care_of(cid)["level"])
			Ui.lbl(self, GameData.char_name(cid), x + 10.0, y + 170.0, cw - 20.0, 34.0, 21, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
			Ui.lbl(self, "Lv.%d" % lv, x + 10.0, y + 200.0, cw - 20.0, 26.0, 15, Ui.GOLD, GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER, 2)
		else:
			Ui.tex_rect(self, "res://assets/chars/%s.png" % cid, x + 28.0, y + 14.0, 160.0, 160.0, Color(0.05, 0.03, 0.025, 0.86), true)
			Ui.lbl(self, GameData.t("codex_locked"), x + 10.0, y + 170.0, cw - 20.0, 34.0, 22, Ui.CREAM_DIM, GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER, 2)
			Ui.lbl(self, "SEALED", x + 10.0, y + 200.0, cw - 20.0, 26.0, 14, Color(0.82, 0.66, 0.44, 0.7), GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER, 2)
		# 클릭 영역 (투명 버튼)
		var hit := TextureButton.new()
		hit.texture_normal = null
		hit.ignore_texture_size = true
		hit.stretch_mode = TextureButton.STRETCH_SCALE
		hit.focus_mode = Control.FOCUS_NONE
		add_child(hit)
		hit.position = Vector2(x, y)
		hit.size = Vector2(cw, ch)
		hit.pressed.connect(func(): _on_cell(cid))
	Ui.lbl(self, GameData.t("codex_locked_t"), 40.0, 1246.0, 640.0, 26.0, 15, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)


func _on_cell(cid: String) -> void:
	if not GameData.is_owned(cid):
		Sfx.play("wobble")
		main.toast(GameData.t("codex_locked_t"))
		return
	Sfx.play("ui")
	_sel = cid
	_show_detail(cid)


func _show_detail(cid: String) -> void:
	if _detail != null and is_instance_valid(_detail):
		_detail.queue_free()
	var d := Control.new()
	d.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(d)
	d.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_detail = d
	Ui.dim(d, 0.62)
	var pw := 600.0
	var ph := 800.0
	var px := 360.0 - pw * 0.5
	var py := 250.0
	Ui.tex_rect(d, "res://assets/ui/popup_gacha.png", px, py, pw, ph, Color(1, 1, 1, 1), true)
	# 제목은 금빛 배너 명판 안 정중앙에 — 짙은 에스프레소(#2E1B11)
	Ui.banner_title(d, GameData.char_name(cid), px, py, pw, 147.0, 30)
	# 닫기 X 는 오른쪽 위 모서리로 (아래 "돌보기로" 버튼과 겹침 0)
	Ui.popup_close(d, "gacha", px, py, pw, ph, Callable(self, "_close_detail"), 84.0)
	# 등급 배지 (NORMAL / RARE / SECRET)
	var rinfo: Dictionary = GameData.rarity_info(cid)
	var rr := str(GameData.char_rarity(cid))
	var badge_txt := "%s · %s" % [str(rinfo["name"]), str(rinfo["ko"])]
	var bw0 := 168.0
	Ui.tex_rect(d, "res://assets/ui/panel_card_wide.png", 360.0 - bw0 * 0.5, py + 182.0, bw0, 34.0, Color(1, 1, 1, 1))
	Ui.lbl(d, badge_txt, 360.0 - bw0 * 0.5, py + 182.0, bw0, 34.0, 15, Ui.GOLD if rr != "secret" else Color("#ffb3a8"), GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.tex_rect(d, "res://assets/chars/%s.png" % cid, px + 150.0, py + 214.0, 300.0, 280.0, Color(1, 1, 1, 1), true)
	var care: Dictionary = GameData.care_of(cid)
	Ui.lbl(d, GameData.t("codex_got", {"name": GameData.char_name(cid), "n": int(care["level"])}), px + 60.0, py + 490.0, pw - 120.0, 32.0, 21, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.lbl_wrap(d, GameData.char_tag(cid), px + 60.0, py + 522.0, pw - 120.0, 56.0, 16, Ui.CREAM_BRIGHT, GameData.font_kr, HORIZONTAL_ALIGNMENT_CENTER, 2)
	var bw := 228.0
	var bh := bw * 229.0 / 503.0
	Ui.pill_button(d, "res://assets/ui/btn_burgundy_velvet.png", 360.0 - bw * 0.5, py + 578.0, bw, bh, GameData.t("codex_care"), func():
		main.change_view("care", cid), 22, Ui.CREAM)


func _close_detail() -> void:
	if _detail != null and is_instance_valid(_detail):
		_detail.queue_free()
	_detail = null


func _on_back() -> void:
	main.change_view("lobby")


func on_language_changed() -> void:
	build()
