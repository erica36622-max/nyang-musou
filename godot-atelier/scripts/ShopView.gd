class_name ShopView
extends Control
## ShopView.gd — 앤틱 상점 (v13-shop.png 충실 재현).
## 실제 상점 배경(shop_bg) + 실제 아이템 아이콘(보따리·티켓·금실병·보물상자)
## + 실제 월넛 카드(panel_card_wide) + 완성 이미지 벨벳 버튼(btn_burgundy_velvet, 2.2:1 비율 고정).

var main = null
var view_arg = null


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(720, 1280)
	build()


func build() -> void:
	for c in get_children():
		c.queue_free()
	Ui.tex_rect(self, "res://assets/bg/shop_bg.jpg", 0, 0, 720, 1280)
	Ui.dim(self, 0.30)
	Ui.resource_bar(self, 16.0)

	# 헤더 : 뒤로 + 타이틀 명판
	Ui.icon_button(self, "res://assets/ui/btn_extra_back.png", 16.0, 128.0, 72.0, Callable(self, "_on_back"), "page")
	Ui.lbl(self, GameData.t("back_lobby"), 10.0, 200.0, 84.0, 28.0, 16, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	var tw := 400.0
	var th := tw * 185.0 / 568.0
	Ui.tex_rect(self, "res://assets/ui/plate_nameplate.png", 360.0 - tw * 0.5, 122.0, tw, th, Color(1, 1, 1, 1), true)
	Ui.lbl(self, GameData.t("shop_title"), 360.0 - tw * 0.5, 122.0 + 8.0, tw, th - 16.0, 32, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 4)
	Ui.lbl(self, GameData.t("shop_sub"), 110.0, 252.0, 500.0, 30.0, 16, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 2)

	# 아이템 카드 4종
	var cy := 296.0
	for i in range(GameData.SHOP_ITEMS.size()):
		var it: Dictionary = GameData.SHOP_ITEMS[i]
		_build_card(it, 16.0, cy + float(i) * 164.0, 688.0, 150.0)

	# 하단 안내 — 한 줄로 짧고 또렷하게
	Ui.lbl(self, GameData.t("shop_footer"), 40.0, 990.0, 640.0, 30.0, 16, Ui.CREAM_BRIGHT, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 3)
	# 하단 금빛 배너: 밝은 금장 위에는 짙은 에스프레소(#2E1B11) 글씨 한 줄, 좌우 여백 충분히
	Ui.tex_rect(self, "res://assets/ui/panel_dark.png", 60.0, 1042.0, 600.0, 116.0)
	var bl := Ui.lbl(self, GameData.t("shop_banner"), 104.0, 1042.0, 512.0, 116.0, 20, Ui.ESPRESSO, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_CENTER, 0)
	Ui.lbl_shadow(bl, Color(1.0, 0.95, 0.82, 0.45), Vector2(0, 1), 0)


func _build_card(it: Dictionary, x: float, y: float, w: float, h: float) -> void:
	Ui.tex_rect(self, "res://assets/ui/panel_card_wide.png", x, y, w, h)
	Ui.tex_rect(self, str(it["icon"]), x + 20.0, y + 16.0, 118.0, 118.0, Color(1, 1, 1, 1), true)
	Ui.lbl(self, GameData.shop_item_name(it), x + 148.0, y + 16.0, 340.0, 42.0, 26, Ui.CREAM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 3)
	Ui.lbl(self, GameData.shop_item_desc(it), x + 148.0, y + 58.0, 350.0, 36.0, 16, Ui.CREAM_DIM, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)
	var rw := []
	if it["give"].has("buttons"):
		rw.append("활동 단추 +%d" % int(it["give"]["buttons"]) if GameData.lang_code() == "ko" else "Buttons +%d" % int(it["give"]["buttons"]))
	if it["give"].has("gold_thread"):
		rw.append("금실 +%d" % int(it["give"]["gold_thread"]) if GameData.lang_code() == "ko" else "Thread +%d" % int(it["give"]["gold_thread"]))
	if it["give"].has("tickets"):
		rw.append("티켓 +%d" % int(it["give"]["tickets"]) if GameData.lang_code() == "ko" else "Ticket +%d" % int(it["give"]["tickets"]))
	Ui.lbl(self, " · ".join(PackedStringArray(rw)), x + 148.0, y + 96.0, 350.0, 36.0, 18, Ui.GOLD, GameData.font_kr_bold, HORIZONTAL_ALIGNMENT_LEFT, 2)

	# 가격 문구
	var cost_txt := ""
	var can := true
	var kind := str(it["cost_kind"])
	var cost := int(it["cost"])
	if kind == "free_daily":
		if GameData.can_free_chest():
			cost_txt = GameData.t("shop_free")
		else:
			cost_txt = GameData.t("shop_done")
			can = false
	elif kind == "star_tokens":
		cost_txt = (("별 토큰 %d" if GameData.lang_code() == "ko" else "Star %d") % cost)
		can = int(GameData.save.get("star_tokens", 0)) >= cost
	elif kind == "buttons":
		cost_txt = (("단추 %d" if GameData.lang_code() == "ko" else "Btn %d") % cost)
		can = int(GameData.save.get("buttons", 0)) >= cost
	var bw := 178.0
	var bh := bw * 229.0 / 503.0
	var bx := x + w - bw - 14.0
	var by := y + (h - bh) * 0.5
	var iid: String = str(it["id"])
	var b := Ui.pill_button(self, "res://assets/ui/btn_burgundy_velvet.png", bx, by, bw, bh, cost_txt, func():
		_on_buy(iid), 22, Ui.CREAM, null, "click")
	if not can:
		b.modulate = Color(0.72, 0.68, 0.66, 0.9)


func _on_buy(item_id: String) -> void:
	var res: Dictionary = GameData.buy_shop(item_id)
	if bool(res.get("ok", false)):
		Sfx.play("buy")
		Sfx.play("coin", -4.0)
		main.toast(str(res.get("msg", "")), true)
		build()
	else:
		Sfx.play("wobble")
		main.toast(str(res.get("msg", GameData.t("shop_need"))))


func _on_back() -> void:
	main.change_view("lobby")


func on_language_changed() -> void:
	build()
