extends Node
## Sfx.gd — 부드러운 ASMR WAV 재생 풀 + 아틀리에 왈츠 BGM + 햅틱 가드.

const NAMES := ["click", "tap", "btn", "ui", "pluck", "pop", "clack", "clack2", "box_close", "slide", "ting", "snip",
	"wobble", "fall", "thud", "fever", "key", "unbox", "clear", "fail", "buy", "pat", "purr",
	"brush", "coin", "page", "chime"]
const POOL_SIZE := 8

var _streams: Dictionary = {}
var _players: Array = []
var _next := 0
var _bgm: AudioStreamPlayer = null


func _ready() -> void:
	for n in NAMES:
		var p := "res://assets/sfx/%s.wav" % n
		if ResourceLoader.exists(p):
			var st = load(p)
			if st is AudioStream:
				_streams[n] = st
	for i in range(POOL_SIZE):
		var pl := AudioStreamPlayer.new()
		add_child(pl)
		_players.append(pl)
	_bgm = AudioStreamPlayer.new()
	_bgm.volume_db = -9.0
	add_child(_bgm)
	var bp := "res://assets/bgm/bgm_atelier_waltz.mp3"
	if ResourceLoader.exists(bp):
		var bs = load(bp)
		if bs is AudioStream:
			if bs is AudioStreamMP3:
				bs.loop = true
			_bgm.stream = bs


func play(name: String, vol_db: float = 0.0) -> void:
	if bool(GameData.save.get("muted", false)):
		return
	if not _streams.has(name):
		return
	if _players.is_empty():
		return
	var pl: AudioStreamPlayer = _players[_next]
	_next = (_next + 1) % _players.size()
	pl.stream = _streams[name]
	pl.volume_db = vol_db
	pl.play()


func play_bgm() -> void:
	if _bgm == null or _bgm.stream == null:
		return
	if bool(GameData.save.get("muted", false)):
		return
	if not _bgm.playing:
		_bgm.play()


func sync_bgm() -> void:
	if _bgm == null or _bgm.stream == null:
		return
	if bool(GameData.save.get("muted", false)):
		if _bgm.playing:
			_bgm.stop()
	elif not _bgm.playing:
		_bgm.play()


func vibrate(ms: int) -> void:
	if not bool(GameData.save.get("haptic", true)):
		return
	if OS.has_feature("android") or OS.has_feature("ios"):
		Input.vibrate_handheld(ms)
