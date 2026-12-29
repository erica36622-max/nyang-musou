class_name FrameAnim
extends TextureRect
## FrameAnim.gd — 경량 프레임 시퀀스 루프 재생기 (JPEG/PNG 시퀀스 → 부드러운 배경 애니메이션).
## Godot 4 는 GIF 를 재생하지 않으므로 mp4/GIF 를 8fps 프레임으로 미리 추출해 둔 것을 돌린다.

var frames: Array = []
var fps := 8.0
var _t := 0.0
var _i := 0
var _acc := 0.0


func setup(dir_path: String, count: int, fps_in: float = 8.0) -> void:
	fps = maxf(1.0, fps_in)
	frames.clear()
	for i in range(1, count + 1):
		var p := "%s/f_%03d.jpg" % [dir_path, i]
		var tx = GameData.tex(p)
		if tx != null:
			frames.append(tx)
	if frames.size() > 0:
		texture = frames[0]
	expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	stretch_mode = TextureRect.STRETCH_SCALE
	set_process(true)


func _process(delta: float) -> void:
	if frames.size() <= 1:
		return
	_acc += delta * fps
	while _acc >= 1.0:
		_acc -= 1.0
		_i = (_i + 1) % frames.size()
		texture = frames[_i]
