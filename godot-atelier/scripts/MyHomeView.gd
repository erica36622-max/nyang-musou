class_name MyHomeView
extends Control
## MyHomeView.gd — 나만의 홈 / 공방 꾸미기 (v13-myhome-lp.png 재현).
## 실제 홈 배경(myhome_bg) + 실제 소품 누끼 5종(괘종시계·요정 전구·벽난로·축음기·방석&찻상)
## + 실제 토글 스위치(toggle_on/off). 켜진 소품 수 × 8% = 아늑함 → 퍼즐 점수 보너스.

## 2026-12-30 수정: myhome_bg 실제 방 원근(벽·걸레받이·헤링본 마룻바닥)에 맞춘 배치
##  · 요정 전구 = 천장 몰딩을 따라 벽 위쪽에 드리움
##  · 괘종시계 = 스탠드등과 오른쪽 창문 사이 벽면, 바닥에 딛고 섬
##  · 벽난로 = 왼쪽 마룻바닥(창문 아래 앞쪽), 축음기 = 오른쪽 앞 바닥, 방석&찻상 = 중앙 앞 바닥
##  [x, y, width]
const PROP_POS := {
	"clock": [478.0, 492.0, 78.0],
	"lights": [30.0, 286.0, 660.0],
	"fireplace": [44.0, 700.0, 172.0],
	"gramophone": [558.0, 618.0, 110.0],
	"tea": [250.0, 826.0, 222.0],
}
## 바닥에 닿는 소품의 접지 그림자 [가로 배율, 세로 높이, 알파, y 보정]
const PROP_SHADOW := {
	"clock": [1.5, 26.0, 0.62, -8.0],
	"fireplace": [1.18, 34.0, 0.62, -12.0],
	"gramophone": [1.5, 32.0, 0.62, -10.0],
	"tea": [1.08, 34.0, 0.58, -6.0],
}

var main = null
var view_arg = null
var _fx_t := 0.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(720, 1280)
	build()


func build() -> void:
	for c in get_children():
		c.queue_free()
	Ui.tex_rect(self, "res://assets/bg/myhome_bg.jpg", 0, 0, 720, 1280)
	Ui.dim(self, 0.16)
	# 하단 패널용 그라디언트
	var gtex := GradientTexture2D.new()
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(0.05, 0.02, 0.015, 0.0), Color(0.05, 0.02, 0.015, 0.90)])
	g.offsets = PackedFloat32Array([0.0, 1.0])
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
	grad.position = Vector2(0, 860)
	grad.size = Vector2(720, 420)

	# ── 켜진 소품 누끼 (배경 위에 겹침) ──
	#    바닥 소품은 '접지 그림자 → 소품' 순서로 깔아 공중에 뜬 느낌을 없앤다.
	for p in GameData.ROOM_PROPS:
		var pid := str(p["id"])
		if not bool(GameData.save["room"].get(pid, false)):
			continue
		var pos: Array = PROP_POS[pid]
		var tx := GameData.tex(str(p["icon"]))
		var w := float(pos[2])
		var h := w
		if tx != null and tx.get_width() > 0:
			h = w * float(tx.get_height()) / float(tx.get_width())
		if PROP_SHADOW.has(pid):
			var sh: Array = PROP_SHADOW[pid]
			var sw: float = w * float(sh[0])
			var shh: float = float(sh[1])
			Ui.tex_rect(self, "res://assets/fx/soft_shadow.png", float(pos[0]) + w * 0.5 - sw * 0.5, float(pos[1]) + h - shh * 0.55 + float(sh[3]), sw, shh, Color(1, 1, 1, float(sh[2])))
		var r := Ui.tex_rect(self, str(p["icon"]), float(pos[0]), float(pos[1]), w, h, Color(1, 1, 1, 0.98), false)
		if pid == "lights":
			r.modulate = Color(1.0, 0.96, 0.86, 0.95)
			var gl := Ui.tex_rect(self, "res://assets/fx/glow.png", float(pos[0]) - 40.0, float(pos[1]) - 30.0, w + 80.0, h + 120.0, Color(1.0, 0.78, 0.42, 0.14))
			var tw := gl.create_tween().set_loops()
			tw.tween_property(gl, "modulate:a", 0.30, 1.8).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
			tw.tween_property(gl, "modulate:a", 0.10, 1.8).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)

	Ui.resource_bar(self, 14.0)
	Ui.icon_button(self, "res://assets/ui/btn_extra_back.png", 14.0, 124.0, 72.0, Callable(self, "_on_back"), "page")
	Ui.lbl(self, GameData.t("back_lobby"), 8.0, 196.0, 84.0, 28.0, 16, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	Ui.lbl(self, GameData.t("home_title"), 96.0, 124.0, 400.0, 46.0, 30, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 4)
	Ui.lbl(self, GameData.t("home_sub"), 96.0, 172.0, 560.0, 28.0, 16, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)

	# 아늑함 보너스
	var bonus := GameData.room_bonus_percent()
	Ui.tex_rect(self, "res://assets/ui/panel_card_wide.png", 60.0, 212.0, 600.0, 84.0)
	Ui.lbl(self, GameData.t("home_bonus", {"n": bonus}), 80.0, 212.0, 560.0, 84.0, 24, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)

	# ── 소품 5종 토글 패널 ──
	var n := GameData.ROOM_PROPS.size()
	var col_w := 720.0 / float(n)
	for i in range(n):
		var p: Dictionary = GameData.ROOM_PROPS[i]
		var pid := str(p["id"])
		var cx := col_w * (float(i) + 0.5)
		var onn := bool(GameData.save["room"].get(pid, false))
		Ui.tex_rect(self, "res://assets/ui/chip_round.png", cx - 44.0, 1022.0, 88.0, 88.0, Color(1, 1, 1, 1.0 if onn else 0.45))
		Ui.tex_rect(self, str(p["icon"]), cx - 34.0, 1032.0, 68.0, 68.0, Color(1, 1, 1, 1.0 if onn else 0.55), true)
		var nm := str(p.get("en", "")) if GameData.lang_code() == "en" else str(p.get("ko", ""))
		Ui.lbl(self, nm, cx - 70.0, 1116.0, 140.0, 28.0, 15, Ui.CREAM if onn else Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)
		var tw2 := 64.0
		var th2 := 64.0 * 277.0 / 481.0
		var ttex := "res://assets/ui/toggle_on.png" if onn else "res://assets/ui/toggle_off.png"
		Ui.pill_button(self, ttex, cx - tw2 * 0.5, 1150.0, tw2, th2, "", func(): _on_toggle(pid), 16, Ui.CREAM, null, "click")
		Ui.lbl(self, GameData.t("home_on") if onn else GameData.t("home_off"), cx - 46.0, 1208.0, 92.0, 26.0, 15, Ui.GOLD if onn else Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)
	Ui.lbl(self, "켜진 소품은 방 안에 바로 나타나요 · 아늑함 1개당 퍼즐 점수 +8%" if GameData.lang_code() == "ko" else "Each prop appears in the room · +8% puzzle score per prop", 40.0, 1242.0, 640.0, 26.0, 15, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)


func _on_toggle(pid: String) -> void:
	var onn: bool = GameData.toggle_room_prop(pid)
	Sfx.play("key" if onn else "slide")
	var info := GameData.t("home_toggled_on" if onn else "home_toggled_off", {"name": pid})
	main.toast(info)
	build()


func _on_back() -> void:
	main.change_view("lobby")


func on_language_changed() -> void:
	build()
