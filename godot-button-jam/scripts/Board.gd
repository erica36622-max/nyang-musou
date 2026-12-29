extends RigidBody2D
## Board.gd — 판(plate). 진짜 Godot 2D 물리(RigidBody2D · custom_integrator)로 움직인다.
##  · 핀(단추)이 2개 이상 → freeze 정적(고정)
##  · 핀 1개 → 그 단추를 축으로 매달려 흔들림 (제약을 _integrate_forces 에서 매 스텝 보정)
##  · 핀 0개 → gravity 힘 + 초기 각속도로 빙글빙글 돌며 화면 아래로 추락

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

const SWING_DAMP := 0.90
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
	elif pins.size() == 1 and freeze:
		# 마지막 2번째 핀이 빠지면 이제 1핀 스윙 상태 — 고정을 풀고 매달리게
		freeze = false
		linear_velocity = Vector2.ZERO
		angular_velocity = 0.0


func is_frozen_hold() -> bool:
	return state_kind == "alive" and pins.size() >= 2


func apply_hold_freeze() -> void:
	## alive 상태에서 핀 수에 맞춰 freeze 를 재조정 (언두 복원 후 호출)
	if state_kind == "alive":
		var hold := pins.size() >= 2
		if freeze != hold:
			freeze = hold
		if hold:
			linear_velocity = Vector2.ZERO
			angular_velocity = 0.0
	elif state_kind == "falling":
		freeze = false


func start_fall() -> void:
	if state_kind != "alive":
		return
	state_kind = "falling"
	freeze = false
	thud = false
	var dir := 1.0 if randf() < 0.5 else -1.0
	angular_velocity = dir * randf_range(3.3, 6.6)      # ≈ ±0.055~0.11 rad/step
	linear_velocity = Vector2(randf_range(-84.0, 84.0), 30.0) * unit


func apply_jolt(ang_rad_per_s: float) -> void:
	## 실이 끊길 때 반대쪽 판에 토크(흔들림). 2핀 이상 고정된 판은 꿈쩍 않고, 1핀 판만 매달려 흔들린다.
	if state_kind != "alive" or freeze:
		return
	angular_velocity += ang_rad_per_s
	linear_velocity += Vector2(randf_range(-30.0, 30.0), randf_range(-30.0, 30.0)) * unit


func _integrate_forces(state: PhysicsDirectBodyState2D) -> void:
	if state_kind == "alive":
		if pins.size() == 1:
			# 1핀: 그 단추 자리(anchor)를 축으로 고정 — 회전은 자유, 이동은 묶는다
			var pl: Vector2 = pins[0]["local"]
			var pw: Vector2 = state.transform * pl
			var d: Vector2 = pins[0]["anchor"] - pw
			state.transform = Transform2D(state.transform.get_rotation(), state.transform.origin + d)
			state.linear_velocity = Vector2.ZERO
			state.angular_velocity *= SWING_DAMP
		else:
			state.linear_velocity = Vector2.ZERO
			state.angular_velocity = 0.0
	elif state_kind == "falling":
		# 진짜 중력 대신 질량 보정 가속(데모 GRAV 와 같은 낙하감) + 빙글 도는 각속도 유지
		state.apply_central_force(Vector2(0.0, fall_accel * mass))
		state.angular_velocity *= FALL_ANG_DAMP
		state.linear_velocity *= FALL_LIN_DAMP
