class_name TitleView
extends Control
## TitleView.gd — 최초 화면. 실제 Plushie Atelier 키아트(Odd & Zero + 금빛 로고) 애니메이션 루프.
##  · 전체 화면 프레임 루프(8fps, mp4→jpg 시퀀스)
##  · 따뜻한 촛불 글로우 호흡 트윈
##  · 완성 이미지 벨벳 버튼 "시작하기" (btn_start_wide.png, 3.27:1 비율 그대로, 9-slice 없음)
##  · 하단 KO/EN 토글

var main = null
var view_arg = null
var _btn: TextureButton = null
var _lang_btn: TextureButton = null
var _glow_a: TextureRect = null
var _glow_b: TextureRect = null
var _fade: TextureRect = null


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(720, 1280)
	build()


func build() -> void:
	for c in get_children():
		c.queue_free()
	# 1) 타이틀 키아트 루프 (720×1280)
	var anim := FrameAnim.new()
	anim.name = "TitleLoop"
	add_child(anim)
	anim.position = Vector2.ZERO
	anim.size = Vector2(720, 1280)
	anim.setup("res://assets/title/frames", 32, 8.0)
	anim.mouse_filter = Control.MOUSE_FILTER_IGNORE

	# 2) 로고 주변 은은한 촛불 글로우 (호흡)
	_glow_a = Ui.tex_rect(self, "res://assets/fx/glow.png", 60.0, 40.0, 600.0, 420.0, Color(1.0, 0.78, 0.45, 0.16))
	_glow_b = Ui.tex_rect(self, "res://assets/fx/glow.png", 360.0, 1000.0, 600.0, 520.0, Color(1.0, 0.72, 0.42, 0.12))
	var tw := create_tween().set_loops()
	tw.tween_property(_glow_a, "modulate:a", 0.30, 2.4).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(_glow_a, "modulate:a", 0.12, 2.4).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	var tw2 := create_tween().set_loops()
	tw2.tween_property(_glow_b, "modulate:a", 0.22, 1.9).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw2.tween_property(_glow_b, "modulate:a", 0.09, 1.9).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)

	# 3) 하단 페이드(버튼 가독성)
	var grad := TextureRect.new()
	var gtex := GradientTexture2D.new()
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(0.05, 0.02, 0.015, 0.0), Color(0.05, 0.02, 0.015, 0.82)])
	g.offsets = PackedFloat32Array([0.0, 1.0])
	gtex.gradient = g
	gtex.fill_from = Vector2(0.5, 0.0)
	gtex.fill_to = Vector2(0.5, 1.0)
	gtex.width = 8
	gtex.height = 256
	grad.texture = gtex
	grad.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	grad.stretch_mode = TextureRect.STRETCH_SCALE
	grad.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(grad)
	grad.position = Vector2(0, 880)
	grad.size = Vector2(720, 400)

	# 4) 시작하기 — 완성 이미지 벨벳 버튼 (비율 유지 560×171, 최소 높이 171px)
	var bw := 560.0
	var bh := Ui.aspect_h("res://assets/ui/btn_start_wide.png", bw)
	var bx := 360.0 - bw * 0.5
	var by := 985.0
	_btn = Ui.pill_button(self, "res://assets/ui/btn_start_wide.png", bx, by, bw, bh, GameData.t("title_play"), Callable(self, "_on_play"), 46, Ui.CREAM)
	_btn.pivot_offset = Vector2(bw * 0.5, bh * 0.5)
	var tw3 := create_tween().set_loops()
	tw3.tween_property(_btn, "scale", Vector2(1.028, 1.028), 1.35).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw3.tween_property(_btn, "scale", Vector2(1.0, 1.0), 1.35).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	Ui.lbl(self, "STITCHED NO.0", 160.0, by + bh + 2.0, 400.0, 28.0, 18, Color(0.94, 0.80, 0.56, 0.9), GameData.font_serif, HORIZONTAL_ALIGNMENT_CENTER, 3)

	# 5) 하단 KO/EN 토글 (소형 완성 이미지 가죽 알약)
	var lw := 176.0
	var lh := lw * 198.0 / 488.0
	_lang_btn = Ui.pill_button(self, "res://assets/ui/btn_wait_leather.png", 360.0 - lw * 0.5, 1192.0, lw, lh, "KO / EN" if GameData.lang_code() == "ko" else "EN / KO", Callable(self, "_on_lang"), 20, Ui.CREAM)


func _on_play() -> void:
	Sfx.play("chime")
	main.change_view("lobby")


func _on_lang() -> void:
	GameData.save["lang"] = "en" if GameData.lang_code() == "ko" else "ko"
	GameData.save_now()
	build()


func on_language_changed() -> void:
	build()
