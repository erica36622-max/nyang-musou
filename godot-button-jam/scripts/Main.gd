extends Control
## Main.gd — Button Jam: Stitched 메인 컨트롤러.
##  _ready() 에서 레이어를 코드로 구성한다:
##    Background(TextureRect · bg.jpg) → Vignette → Sfx → StoreAdapter → PlayField(Node2D, 판 물리·그리기)
##    → HudLayer(CanvasLayer 5 · Hud.gd 커스텀 HUD) → ModalLayer(CanvasLayer 10 · Modals.gd 팝업)
##  · 아이폰 노치/다이나믹 아일랜드: DisplayServer.get_display_safe_area() 인셋을 HUD·독/플레이영역에 반영
##  · 화면 비율(720×1280 · expand)이 달라져도 재레이아웃(플레이필드는 배율 재계산)

var bg: TextureRect = null
var vignette: TextureRect = null
var playfield = null
var hud = null
var modals = null
var sfx = null
var store = null

var _layout_retries := 0


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_build_layers()
	_wire()
	var vs := get_viewport()
	if vs != null and not vs.size_changed.is_connected(_on_viewport_resized):
		vs.size_changed.connect(_on_viewport_resized)
	call_deferred("_initial_setup")


func _build_layers() -> void:
	bg = TextureRect.new()
	bg.texture = GameData.tex("res://assets/bg.jpg")
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	vignette = TextureRect.new()
	vignette.texture = GameData.tex("res://assets/ui/vignette.png")
	vignette.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	vignette.stretch_mode = TextureRect.STRETCH_SCALE
	vignette.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vignette.modulate = Color(1, 1, 1, 0.9)
	add_child(vignette)
	vignette.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	sfx = load("res://scripts/Sfx.gd").new()
	sfx.name = "Sfx"
	add_child(sfx)

	store = load("res://scripts/StoreAdapter.gd").new()
	store.name = "StoreAdapter"
	add_child(store)

	playfield = load("res://scripts/PlayField.gd").new()
	playfield.name = "PlayField"
	add_child(playfield)

	var hud_layer := CanvasLayer.new()
	hud_layer.name = "HudLayer"
	hud_layer.layer = 5
	add_child(hud_layer)
	hud = load("res://scripts/Hud.gd").new()
	hud.name = "Hud"
	hud_layer.add_child(hud)

	var modal_layer := CanvasLayer.new()
	modal_layer.name = "ModalLayer"
	modal_layer.layer = 10
	add_child(modal_layer)
	modals = load("res://scripts/Modals.gd").new()
	modals.name = "Modals"
	modal_layer.add_child(modals)


func _wire() -> void:
	playfield.hud = hud
	playfield.modals = modals
	playfield.sfx = sfx
	hud.main = self
	hud.playfield = playfield
	modals.main = self
	modals.playfield = playfield
	modals.sfx = sfx
	modals.store = store
	playfield.stage_cleared.connect(_on_stage_cleared)
	playfield.stage_failed.connect(_on_stage_failed)
	playfield.resume_requested.connect(_on_resume_requested)
	playfield.toast_requested.connect(_on_toast_requested)


func _initial_setup() -> void:
	_layout()
	modals.show_intro()


func _on_viewport_resized() -> void:
	_layout_retries = 0
	_layout()


func _layout() -> void:
	# 첫 프레임에는 Control 레이아웃이 아직 안 끝났을 수 있어, 크기가 잡힐 때까지 다음 프레임에 재시도한다.
	if hud == null or hud.size.x < 10.0 or hud.size.y < 10.0:
		if _layout_retries < 40:
			_layout_retries += 1
			call_deferred("_layout")
		return
	var vp := size
	if vp.x < 10.0 or vp.y < 10.0:
		vp = get_viewport_rect().size
	# 세이프 에어리어 (아이폰 노치 · 다이나믹 아일랜드 · 홈 인디케이터)
	var st := 0.0
	var sb := 0.0
	if OS.has_feature("ios") or OS.has_feature("android"):
		var win := DisplayServer.window_get_size()
		var safe := DisplayServer.get_display_safe_area()
		if win.y > 0 and safe.size.y > 0:
			var k := vp.y / float(win.y)
			st = maxf(0.0, float(safe.position.y) * k)
			sb = maxf(0.0, float(win.y - safe.position.y - safe.size.y) * k)
	hud.set_safe_area(st, sb)
	playfield.set_play_rect(hud.play_rect())


func is_modal_open() -> bool:
	return modals != null and modals.is_open()


# ── HUD 동작 ──
func on_hud_action(action: String) -> void:
	match action:
		"brand":
			if playfield.run != null and str(playfield.run["status"]) == "play":
				playfield.run["status"] = "paused"
			sfx.play("click")
			var sel: int = int(GameData.save.get("lastStage", 0))
			if sel <= 0:
				sel = clampi(mini(int(GameData.save.get("unlocked", 1)) - 1, GameData.stages.size() - 1), 0, GameData.stages.size() - 1)
			modals.show_intro(sel)
		"coin":
			sfx.play("click")
			modals.show_shop()
		"daily":
			sfx.play("click")
			modals.show_daily()
		"settings":
			sfx.play("click")
			modals.show_settings()
		"codex":
			sfx.play("click")
			modals.show_codex(false)
		"sc":
			sfx.play("click")
			playfield.toggle_scissors(null)
		"hole":
			sfx.play("click")
			playfield.use_hole()
		"undo":
			sfx.play("click")
			playfield.use_undo()


# ── PlayField 신호 ──
func _on_stage_cleared(_stars: int) -> void:
	modals.show_clear()


func _on_stage_failed() -> void:
	modals.show_fail()


func _on_resume_requested() -> void:
	modals.hide_all()


func _on_toast_requested(msg: String, big: bool) -> void:
	hud.toast(msg, big)


# ── Modals / 공용 ──
func start_stage(idx: int) -> void:
	modals.hide_all()
	playfield.start_stage(idx)


func show_intro(sel = -1) -> void:
	modals.show_intro(sel)


func show_toast(msg: String, big: bool = false) -> void:
	hud.toast(msg, big)


func on_language_changed() -> void:
	hud.queue_redraw()
	if modals.is_open():
		modals.refresh_language()


func on_save_reset() -> void:
	playfield.clear_stage_nodes()
	modals.hide_all()
