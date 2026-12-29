extends RigidBody2D
## Board.gd — 판(plate). 다층 추락 퍼즐의 판 하나.
##
## 2026-12-30 긴급 수정(실기기 소프트락):
##   Godot 4.8 에서 custom_integrator=true 로 두고 _integrate_forces 안에서
##   state.linear_velocity / state.transform 을 바꿔도 본체가 전혀 움직이지 않았다
##   → 핀이 다 빠진 판이 제자리에 그대로 떠 있어(소파 방석처럼) 가려진 단추를 영영 못 뽑는 소프트락.
##   판은 다른 물체와 충돌하지 않으므로(충돌 레이어 0) 엔진 물리 적분을 끄고(body freeze 고정)
##   이 스크립트의 _physics_process 에서 직접 적분한다. → 항상 같은 결과, 어느 버전에서도 동작.
##
##  · 핀 2개 이상 → 고정
##  · 핀 1개     → 그 단추(anchor)를 축으로 진자처럼 매달려 흔들림
##  · 핀 0개     → gravity 가속 + 초기 각속도로 빙글빙글 돌며 화면 아래로 추락

var board_id := ""
var layer := 0
var mat := "oak"
var w := 0.0                    # 화면(논리) px
var h := 0.0
var state_kind := "alive"       # alive | falling | fallen
var pins: Array = []            # [{id: String, local: Vector2, anchor: Vector2}]
var tex: Texture2D = null
var pad := 0.0
var thud := false
var jolt_t := -1000000
var unit := 1.85                # design → 화면 배율
var fall_accel := 4200.0        # 추락 가속(px/s²)

var vel := Vector2.ZERO         # 자체 적분 선속도(px/s)
var ang_vel := 0.0              # 자체 적분 각속도(rad/s)
var swing_vel := 0.0            # 1핀 진자 각속도(rad/s)

const SWING_GRAV := 1200.0      # 진자 중력 가속(design px/s²)
const SWING_DAMP := 0.984       # 프레임당 감쇠(60fps 기준)
const SWING_MAX := 5.5          # 최대 스윙 각속도(rad/s)
const FALL_ANG_DAMP := 0.996
const FALL_LIN_DAMP := 0.996


func _init() -> void:
	freeze = true
	freeze_mode = RigidBody2D.FREEZE_MODE_STATIC
	gravity_scale = 0.0
	collision_layer = 0
	collision_mask = 0
	custom_integrator = true
	linear_damp = 0.0
	angular_damp = 0.0
	mass = 1.0


func _ready() -> void:
	set_physics_process(true)


func pin_add(id: String, local: Vector2, anchor: Vector2) -> void:
	pins.append({"id": id, "local": local, "anchor": anchor})


func pin_count() -> int:
	return pins.size()


func pin_remove(id: String) -> void:
	for i in range(pins.size()):
		if str(pins[i]["id"]) == id:
			pins.remove_at(i)
			break
	if state_kind != "alive":
		return
	if pins.size() == 0:
		start_fall()
	elif pins.size() == 1:
		# 마지막 2번째 핀이 빠지면 그 단추를 축으로 매달려 흔들린다
		vel = Vector2.ZERO
		swing_vel = 0.0


func is_frozen_hold() -> bool:
	return state_kind == "alive" and pins.size() >= 2


func apply_hold_freeze() -> void:
	## 언두 복원 후 자세/속도 정리
	if state_kind == "alive":
		if pins.size() >= 2:
			vel = Vector2.ZERO
			swing_vel = 0.0
			ang_vel = 0.0
	elif state_kind == "falling":
		pass


func reset_motion() -> void:
	vel = Vector2.ZERO
	ang_vel = 0.0
	swing_vel = 0.0


func start_fall() -> void:
	if state_kind != "alive":
		return
	state_kind = "falling"
	thud = false
	var dir := 1.0 if randf() < 0.5 else -1.0
	ang_vel = dir * randf_range(3.2, 6.2) + swing_vel * 0.4
	vel = Vector2(randf_range(-84.0, 84.0), 30.0) * unit
	swing_vel = 0.0


func apply_jolt(ang_rad_per_s: float) -> void:
	## 실이 끊길 때 반대쪽 판에 토크(흔들림). 2핀 이상 고정된 판은 꿈쩍 않고, 1핀 판만 매달려 흔들린다.
	if state_kind != "alive" or pins.size() != 1:
		return
	swing_vel = clampf(swing_vel + ang_rad_per_s, -SWING_MAX, SWING_MAX)


func _physics_process(delta: float) -> void:
	if state_kind == "alive":
		if pins.size() != 1:
			return
		var l: Vector2 = Vector2(pins[0]["local"])
		var anchor: Vector2 = Vector2(pins[0]["anchor"])
		var r: Vector2 = -l.rotated(rotation)          # 축 → 무게중심 벡터
		var inertia: float = (w * w + h * h) / 12.0 + l.length_squared()
		if inertia < 1.0:
			inertia = 1.0
		var grav: float = SWING_GRAV * unit
		var alpha: float = (r.x * grav) / inertia        # τ = r × F (F = (0, g))
		swing_vel = clampf(swing_vel + alpha * delta, -SWING_MAX, SWING_MAX)
		swing_vel *= pow(SWING_DAMP, delta * 60.0)
		rotation += swing_vel * delta
		global_position = anchor - l.rotated(rotation)
	elif state_kind == "falling":
		var dk: float = pow(FALL_LIN_DAMP, delta * 60.0)
		vel.y += fall_accel * delta
		vel *= dk
		ang_vel *= pow(FALL_ANG_DAMP, delta * 60.0)
		global_position += vel * delta
		rotation += ang_vel * delta
