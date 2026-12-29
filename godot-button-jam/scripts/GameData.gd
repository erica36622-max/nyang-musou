extends Node
## GameData.gd — Button Jam: Stitched 오토로드
## 데이터(스테이지·인형·폰트·텍스처 캐시) · 세이브(user://save.json) · i18n(KO/EN) · 별점 · 7일 출석 · 일일 미션.

const SAVE_PATH := "user://save.json"

# ── 게임 상수 (design px 기준 — 데모 game.js 와 동일) ──
const PW := 360.0
const PH := 480.0
const R := 24.0
const HITR := 32.0
const TEMP_BASE := 5
const TEMP_MAX := 8
const VIS_BOXES := 3
const COLORS := ["red", "blue", "green", "amber", "purple", "pink"]

const COLOR_INFO := {
	"red": {"ko": "루비", "en": "RUBY", "c": "#b3182b", "cL": "#e2455a", "cD": "#4a0810", "glow": "#ff5a6a"},
	"blue": {"ko": "사파이어", "en": "SAPPHIRE", "c": "#1f45b0", "cL": "#4a78e8", "cD": "#0a1740", "glow": "#5b8cff"},
	"green": {"ko": "에메랄드", "en": "EMERALD", "c": "#127a4c", "cL": "#35b980", "cD": "#06301c", "glow": "#3fe89a"},
	"amber": {"ko": "토파즈", "en": "TOPAZ", "c": "#d08610", "cL": "#ffc14a", "cD": "#5a3206", "glow": "#ffcc55"},
	"purple": {"ko": "자수정", "en": "AMETHYST", "c": "#6a2fa8", "cL": "#a468e8", "cD": "#2a0e4a", "glow": "#b57bff"},
	"pink": {"ko": "로즈쿼츠", "en": "ROSE QUARTZ", "c": "#d8809a", "cL": "#ffb8cc", "cD": "#6a2a3e", "glow": "#ffb0c8"},
}
const THREAD_COLOR := {"gold": "#eab94e", "teal": "#3ec7b2", "rose": "#e2668e"}
const ITEM_COST := {"scissors": 60, "hole": 40, "undo": 35}

# 7일 출석 보상 (D1..D7)
const CHECKIN_REWARDS := [
	{"coins": 20},
	{"item": "undo", "n": 1},
	{"item": "hole", "n": 1},
	{"coins": 30},
	{"item": "scissors", "n": 1},
	{"coins": 40},
	{"coins": 60, "item": "scissors", "n": 1},
]
# 일일 미션 3종 + 완주 보너스
const DAILY_MISSIONS := [
	{"key": "pluck", "target": 15, "reward_coins": 20, "i18n": "m_pluck"},
	{"key": "snip", "target": 2, "reward_item": "undo", "reward_n": 1, "i18n": "m_snip"},
	{"key": "clear", "target": 1, "reward_coins": 30, "i18n": "m_clear"},
]
const DAILY_BONUS := {"coins": 50, "item": "scissors", "n": 1}

var stages: Array = []
var chars: Array = []
var save: Dictionary = {}

var font_title: Font
var font_title_black: Font
var font_serif: Font
var font_kr: Font
var font_kr_bold: Font
var font_num: Font

var _tex_cache: Dictionary = {}

# ── i18n ──
const I18N := {
	"ko": {
		"how1": "단추를 탭해 뽑아요", "how1s": "같은 색 상자 3칸을 채우면 탁! 닫히고 새 상자 등장",
		"how2": "실은 팅~, 판은 우르르~ 쿵!", "how2s": "마지막 단추가 뽑히면 판이 떨어져 아래 단추가 드러나요",
		"how3": "황금 가위로 실을 싹둑!", "how3s": "실을 자르면 양끝 단추가 함께 뽑혀 연쇄 추락",
		"btn_codex": "봉인 상자 도감", "btn_continue": "계속하기", "btn_retry": "다시 하기", "btn_menu": "스테이지 선택", "btn_close": "닫기",
		"btn_undo_use": "되돌리기 사용 (−1)", "start_stage": "STAGE {n} 시작",
		"dock_sc": "황금 가위", "dock_hole": "구멍 +1", "dock_undo": "되돌리기", "dock_codex": "봉인 상자",
		"temp_lab": "임시 구멍", "box_done": "완료",
		"stage_sub": "STAGE {n} · {name}",
		"t_covered": "위 판에 가려진 단추예요", "t_thread": "실은 황금 가위로만 끊을 수 있어요",
		"t_sc_on": "팽팽한 실을 탭하거나 스와이프 → 싹둑!",
		"t_temp_warn": "임시 구멍이 거의 꽉 찼어요!", "t_temp_full": "임시 구멍이 가득 찼어요!",
		"t_no_undo": "지금은 되돌릴 수 없어요", "t_undo_done": "한 단계 되돌렸어요",
		"t_hole_add": "임시 구멍 +1칸", "t_hole_max": "임시 구멍은 8칸까지예요",
		"t_need_coins": "금화가 부족해요", "t_bought": "{item} 구매 완료!", "t_ad": "금화 +30 받았어요",
		"t_fever": "콤보 피버! 보너스 흡입", "t_vortex": "보너스 흡입!", "t_locked": "아직 잠긴 스테이지예요",
		"combo_fever": "보너스 흡입", "combo_txt": "COMBO ×{n}",
		"f_tak": "탁!", "f_ting": "팅~", "f_snip": "싹둑!", "f_clack": "찰칵!", "f_crash": "쿵!",
		"st_score": "점수", "st_boxes": "완성 상자", "st_time": "시간", "st_stage": "스테이지", "st_stars": "별",
		"clear_title": "STAGE CLEAR", "clear_keys": "봉인 열쇠 {n}/3", "clear_go_box": "봉인 상자 열기", "clear_go_next": "다음 스테이지", "clear_go_menu": "스테이지 선택",
		"fail_title": "임시 구멍이 가득 찼어요!", "fail_sub": "실이 엉켜 버렸어요",
		"shop_title": "아틀리에 상점", "shop_wallet": "보유 금화",
		"shop_sc_n": "황금 가위", "shop_sc_d": "실을 싹둑! 양끝 단추가 함께 뽑혀요", "shop_hole_n": "임시 구멍 +1", "shop_hole_d": "이번 판 임시 구멍 1칸 추가 (최대 8칸)",
		"shop_undo_n": "되돌리기", "shop_undo_d": "직전에 뽑은 단추를 되돌려요", "shop_ad_n": "광고 보고 금화 받기", "shop_ad_d": "짧은 광고 체험 후 금화 +30",
		"shop_own": "보유 {n}", "shop_buy": "구매", "shop_watch": "보기",
		"shop_pack_title": "보석 상자 (인앱)", "shop_coin_n": "금화 120개", "shop_coin_d": "상점에서 쓸 금화를 채워요",
		"shop_sc_n5": "황금 가위 5개", "shop_sc_d5": "실을 싹둑! 5번 더", "shop_test": "가상 결제 테스트 모드 — 실제 청구 없음",
		"t_store_done": "{item} 받았어요!", "t_ad_wait": "광고 재생 중…",
		"codex_title": "봉인 상자", "codex_sub": "열쇠 3개를 모으면 인형이 깨어나요", "codex_keys": "봉인 열쇠 {n}/3",
		"codex_locked_t": "??? — 열쇠 3개를 모아 봉인을 풀면 깨어나요.", "codex_got_t": "{name} · {tag}",
		"unbox_title": "??? 봉인 상자", "unbox_reg": "STITCHED NO.0 — 도감 등록!", "unbox_s1": "상자가 흔들리고 있어요…", "unbox_s2": "봉인이 풀렸어요!", "unbox_new": "새 인형!", "unbox_dupe": "이미 만난 인형 — 다시 만났어요!",
		"intro_keys": "봉인 열쇠 {k}/3 · 봉인 상자 {c}/11",
		"star_perfect": "완벽한 바느질!", "star_clean": "깔끔한 바느질!", "star_clear": "클리어!", "star_new": "새 기록!",
		"star_hint": "★★★ = 되돌리기 0번 + 임시 구멍 여유",
		"daily_title": "오늘의 아틀리에", "daily_sub": "7일 출석 · 매일 미션 3종 · 날짜가 바뀌면 자동 초기화",
		"daily_checkin_title": "7일 출석부", "daily_claim": "오늘 출석 받기", "daily_claimed": "오늘 출석 완료!", "daily_day": "D{n}",
		"daily_missions_title": "오늘의 미션", "daily_bonus_title": "미션 완주 보너스", "daily_bonus_desc": "금화 50 + 황금 가위 1개",
		"daily_claim_btn": "받기", "daily_claimed_btn": "받음", "daily_progress": "{a}/{b}",
		"m_pluck": "보석 단추 15개 뽑기", "m_snip": "실 2번 끊기", "m_clear": "스테이지 1개 클리어",
		"rw_coins": "금화 +{n}", "rw_item": "{item} +{n}", "item_scissors": "황금 가위", "item_hole": "임시 구멍", "item_undo": "되돌리기",
		"checkin_got": "출석 보상: {r}",
		"btn_daily": "출석·미션", "btn_settings": "설정",
		"set_title": "설정", "set_sub": "BUTTON JAM · STITCHED",
		"set_sfx": "효과음", "set_sfx_d": "탭·스냅·추락 사운드", "set_haptic": "진동 (햅틱)", "set_haptic_d": "단추 뽑기·스냅·쿵! 진동",
		"set_lang": "언어", "set_lang_d": "KO ↔ EN", "set_on": "켜짐", "set_off": "꺼짐",
		"set_reset": "저장 초기화", "set_reset_confirm": "한 번 더 누르면 초기화돼요", "set_reset_done": "저장을 초기화했어요", "set_reset_d": "금화·아이템·도감·진행이 사라져요",
	},
	"en": {
		"how1": "Tap a gem button to pluck it", "how1s": "Fill a matching box 3/3 — CLACK! the lid shuts, a new box slides in",
		"how2": "Threads twang~, plates CRASH down!", "how2s": "Pull the last button on a plate and it falls, revealing what was hidden",
		"how3": "Golden scissors — snip the thread!", "how3s": "Both tied buttons pop out at once and plates chain-fall",
		"btn_codex": "Seal Box Codex", "btn_continue": "Continue", "btn_retry": "Retry", "btn_menu": "Stage Select", "btn_close": "Close",
		"btn_undo_use": "Use Undo (−1)", "start_stage": "Start Stage {n}",
		"dock_sc": "Scissors", "dock_hole": "Hole +1", "dock_undo": "Undo", "dock_codex": "Seal Box",
		"temp_lab": "Spare", "box_done": "DONE",
		"stage_sub": "STAGE {n} · {name}",
		"t_covered": "Hidden under a plate", "t_thread": "Only golden scissors can cut a thread",
		"t_sc_on": "Tap or swipe a taut thread to snip!",
		"t_temp_warn": "Spare holes almost full!", "t_temp_full": "Spare holes are full!",
		"t_no_undo": "Can't undo right now", "t_undo_done": "One step undone",
		"t_hole_add": "Spare hole +1", "t_hole_max": "Max 8 spare holes",
		"t_need_coins": "Not enough coins", "t_bought": "{item} purchased!", "t_ad": "+30 coins received",
		"t_fever": "Combo Fever! Bonus suction", "t_vortex": "Bonus suction!", "t_locked": "Still a locked stage",
		"combo_fever": "Bonus Suction", "combo_txt": "COMBO ×{n}",
		"f_tak": "CLACK!", "f_ting": "TWANG~", "f_snip": "SNIP!", "f_clack": "CLICK!", "f_crash": "THUD!",
		"st_score": "SCORE", "st_boxes": "BOXES", "st_time": "TIME", "st_stage": "STAGE", "st_stars": "STARS",
		"clear_title": "STAGE CLEAR", "clear_keys": "Seal Key {n}/3", "clear_go_box": "Open Seal Box", "clear_go_next": "Next Stage", "clear_go_menu": "Stage Select",
		"fail_title": "Spare holes are full!", "fail_sub": "The thread got tangled",
		"shop_title": "Atelier Shop", "shop_wallet": "Coins",
		"shop_sc_n": "Golden Scissors", "shop_sc_d": "Snip a thread — both tied buttons pop out", "shop_hole_n": "Spare Hole +1", "shop_hole_d": "Add 1 spare hole this run (max 8)",
		"shop_undo_n": "Undo", "shop_undo_d": "Take back the last plucked button", "shop_ad_n": "Watch Ad for Coins", "shop_ad_d": "Short ad trial, then +30 coins",
		"shop_own": "Own {n}", "shop_buy": "Buy", "shop_watch": "Watch",
		"shop_pack_title": "Gem Box (In-App)", "shop_coin_n": "120 Coins", "shop_coin_d": "Top up coins for the shop",
		"shop_sc_n5": "5 Golden Scissors", "shop_sc_d5": "Snip! 5 more", "shop_test": "Virtual purchase TEST mode — no real charge",
		"t_store_done": "{item} received!", "t_ad_wait": "Playing ad…",
		"codex_title": "Seal Box", "codex_sub": "Collect 3 keys to wake a plushie", "codex_keys": "Seal Key {n}/3",
		"codex_locked_t": "??? — collect 3 keys to break the seal.", "codex_got_t": "{name} · {tag}",
		"unbox_title": "??? Sealed Box", "unbox_reg": "STITCHED NO.0 — registered!", "unbox_s1": "The box is shaking…", "unbox_s2": "The seal is broken!", "unbox_new": "New plushie!", "unbox_dupe": "A plushie you already met — reunited!",
		"intro_keys": "Seal Keys {k}/3 · Seal Box {c}/11",
		"star_perfect": "Perfect Stitching!", "star_clean": "Clean Stitching!", "star_clear": "Cleared!", "star_new": "New Best!",
		"star_hint": "★★★ = no undo + spare holes kept roomy",
		"daily_title": "Today's Atelier", "daily_sub": "7-day check-in · 3 daily missions · resets each day",
		"daily_checkin_title": "7-Day Check-in", "daily_claim": "Claim Today", "daily_claimed": "Checked in today!", "daily_day": "D{n}",
		"daily_missions_title": "Daily Missions", "daily_bonus_title": "All-Mission Bonus", "daily_bonus_desc": "50 Coins + 1 Golden Scissors",
		"daily_claim_btn": "Claim", "daily_claimed_btn": "Done", "daily_progress": "{a}/{b}",
		"m_pluck": "Pluck 15 gem buttons", "m_snip": "Snip threads 2 times", "m_clear": "Clear 1 stage",
		"rw_coins": "+{n} Coins", "rw_item": "{item} +{n}", "item_scissors": "Scissors", "item_hole": "Spare Hole", "item_undo": "Undo",
		"checkin_got": "Check-in reward: {r}",
		"btn_daily": "Daily", "btn_settings": "Settings",
		"set_title": "Settings", "set_sub": "BUTTON JAM · STITCHED",
		"set_sfx": "Sound FX", "set_sfx_d": "Tap · snap · crash sounds", "set_haptic": "Haptics", "set_haptic_d": "Vibrate on pluck · snap · thud",
		"set_lang": "Language", "set_lang_d": "KO ↔ EN", "set_on": "ON", "set_off": "OFF",
		"set_reset": "Reset Save", "set_reset_confirm": "Tap again to erase", "set_reset_done": "Save data reset", "set_reset_d": "Coins, items, codex and progress will be lost",
	},
}


func _ready() -> void:
	load_data()
	load_fonts()
	load_save()


func load_data() -> void:
	stages = _read_json("res://data/stages.json")
	chars = _read_json("res://data/chars_meta.json")


func _read_json(path: String):
	if not FileAccess.file_exists(path):
		return []
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		return []
	var res = JSON.parse_string(f.get_as_text())
	if res == null:
		return []
	return res


func load_fonts() -> void:
	font_kr = load("res://assets/fonts/MaruBuri-Regular.ttf")
	font_kr_bold = load("res://assets/fonts/MaruBuri-Bold.ttf")
	font_title = load("res://assets/fonts/CinzelDecorative-Bold.ttf")
	font_title_black = load("res://assets/fonts/CinzelDecorative-Black.ttf")
	font_serif = load("res://assets/fonts/PlayfairDisplay.ttf")
	font_num = font_serif
	_add_fallback(font_title, font_kr_bold)
	_add_fallback(font_title_black, font_kr_bold)
	_add_fallback(font_serif, font_kr)
	_add_fallback(font_num, font_kr_bold)


func _add_fallback(f: Font, fb: Font) -> void:
	if f == null or fb == null:
		return
	if f is FontFile:
		var arr: Array[Font] = []
		for old in f.fallbacks:
			if old != null:
				arr.append(old)
		if not arr.has(fb):
			arr.append(fb)
		f.fallbacks = arr


func tex(path: String) -> Texture2D:
	if _tex_cache.has(path):
		return _tex_cache[path]
	var t: Texture2D = null
	if ResourceLoader.exists(path):
		var r = load(path)
		if r is Texture2D:
			t = r
	_tex_cache[path] = t
	return t


func t(key: String, vars: Dictionary = {}) -> String:
	var lang: String = str(save.get("lang", "ko"))
	var s := ""
	if I18N.has(lang) and I18N[lang].has(key):
		s = I18N[lang][key]
	elif I18N["ko"].has(key):
		s = I18N["ko"][key]
	else:
		s = key
	for k in vars.keys():
		s = s.replace("{" + str(k) + "}", str(vars[k]))
	return s


func lang_code() -> String:
	return "en" if str(save.get("lang", "ko")) == "en" else "ko"


func stage_name(st: Dictionary) -> String:
	return str(st.get("en", "")) if lang_code() == "en" else str(st.get("ko", ""))


func stage_short_name(st: Dictionary) -> String:
	return str(st.get("enS", "")) if lang_code() == "en" else str(st.get("koS", ""))


func color_name(c: String) -> String:
	var info: Dictionary = COLOR_INFO.get(c, {})
	return str(info.get("en", c)) if lang_code() == "en" else str(info.get("ko", c))


func item_name(item: String) -> String:
	return t("item_" + item)


func fmt_num(n: int) -> String:
	var s := str(n)
	var neg := s.begins_with("-")
	if neg:
		s = s.substr(1)
	var out := ""
	var cnt := 0
	for i in range(s.length() - 1, -1, -1):
		out = s[i] + out
		cnt += 1
		if cnt % 3 == 0 and i > 0:
			out = "," + out
	return ("-" if neg else "") + out


func fmt_time(ms: float) -> String:
	var sec := int(maxf(0.0, ms / 1000.0))
	return "%d:%02d" % [sec / 60, sec % 60]


# ───────────────────────── save ─────────────────────────
func default_save() -> Dictionary:
	return {
		"v": 2, "lang": "ko", "muted": false, "haptic": true,
		"coins": 40, "items": {"scissors": 2, "hole": 1, "undo": 2},
		"keys": 0, "plushies": [], "unlocked": 1, "cleared": {}, "best": {}, "stars": {}, "lastStage": 0,
		"checkin": {"date": "", "day": 0},
		"daily": {"date": "", "pluck": 0, "snip": 0, "clear": 0, "claimed": [false, false, false], "bonus": false},
	}


func load_save() -> void:
	save = default_save()
	if FileAccess.file_exists(SAVE_PATH):
		var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
		if f != null:
			var parsed = JSON.parse_string(f.get_as_text())
			if parsed is Dictionary:
				var d := default_save()
				for k in parsed.keys():
					var v = parsed[k]
					if k == "items" and v is Dictionary:
						for ik in v.keys():
							if d["items"].has(ik):
								d["items"][ik] = int(v[ik])
					elif k == "checkin" and v is Dictionary:
						d["checkin"]["date"] = str(v.get("date", ""))
						d["checkin"]["day"] = int(v.get("day", 0))
					elif k == "daily" and v is Dictionary:
						var dd: Dictionary = d["daily"]
						dd["date"] = str(v.get("date", ""))
						dd["pluck"] = int(v.get("pluck", 0))
						dd["snip"] = int(v.get("snip", 0))
						dd["clear"] = int(v.get("clear", 0))
						var cl = v.get("claimed", [false, false, false])
						if cl is Array and cl.size() >= 3:
							dd["claimed"] = [bool(cl[0]), bool(cl[1]), bool(cl[2])]
						dd["bonus"] = bool(v.get("bonus", false))
					elif d.has(k):
						d[k] = v
				save = d
	_sanitize()
	ensure_daily()


func _sanitize() -> void:
	save["coins"] = int(save.get("coins", 40))
	save["keys"] = clampi(int(save.get("keys", 0)), 0, 3)
	save["unlocked"] = maxi(1, int(save.get("unlocked", 1)))
	save["lastStage"] = maxi(0, int(save.get("lastStage", 0)))
	save["muted"] = bool(save.get("muted", false))
	save["haptic"] = bool(save.get("haptic", true))
	save["lang"] = "en" if str(save.get("lang", "ko")) == "en" else "ko"
	for ik in ["scissors", "hole", "undo"]:
		save["items"][ik] = maxi(0, int(save["items"].get(ik, 0)))
	if not (save.get("plushies") is Array):
		save["plushies"] = []
	if not (save.get("cleared") is Dictionary):
		save["cleared"] = {}
	if not (save.get("best") is Dictionary):
		save["best"] = {}
	if not (save.get("stars") is Dictionary):
		save["stars"] = {}
	for cid in save["best"].keys():
		save["best"][cid] = int(save["best"][cid])
	for cid in save["stars"].keys():
		save["stars"][cid] = clampi(int(save["stars"][cid]), 0, 3)


func save_now() -> void:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(save, "  "))


func save_soon() -> void:
	save_now()


func reset_save() -> void:
	var keep_lang := str(save.get("lang", "ko"))
	save = default_save()
	save["lang"] = keep_lang
	ensure_daily()
	save_now()


# ───────────────────────── economy ─────────────────────────
func add_coins(n: int) -> void:
	save["coins"] = maxi(0, int(save["coins"]) + n)
	save_soon()


func add_item(item: String, n: int = 1) -> void:
	save["items"][item] = maxi(0, int(save["items"].get(item, 0)) + n)
	save_soon()


func grant(reward: Dictionary) -> void:
	if reward.has("coins"):
		save["coins"] = int(save["coins"]) + int(reward["coins"])
	if reward.has("item"):
		var it := str(reward["item"])
		save["items"][it] = int(save["items"].get(it, 0)) + int(reward.get("n", 1))
	save_now()


func reward_text(reward: Dictionary) -> String:
	var parts: Array = []
	if reward.has("coins"):
		parts.append(t("rw_coins", {"n": int(reward["coins"])}))
	if reward.has("item"):
		parts.append(t("rw_item", {"item": item_name(str(reward["item"])), "n": int(reward.get("n", 1))}))
	return " + ".join(PackedStringArray(parts))


# ───────────────────────── date helpers ─────────────────────────
func today_str() -> String:
	var d := Time.get_date_dict_from_system()
	return "%04d-%02d-%02d" % [int(d["year"]), int(d["month"]), int(d["day"])]


func yesterday_str() -> String:
	var d := Time.get_date_dict_from_system()
	var dict := {"year": int(d["year"]), "month": int(d["month"]), "day": int(d["day"]), "hour": 12, "minute": 0, "second": 0}
	var unix := Time.get_unix_time_from_datetime_dict(dict)
	var yd := Time.get_date_dict_from_unix_time(unix - 86400)
	return "%04d-%02d-%02d" % [int(yd["year"]), int(yd["month"]), int(yd["day"])]


# ───────────────────────── daily missions ─────────────────────────
func ensure_daily() -> void:
	var today := today_str()
	if not (save.get("daily") is Dictionary):
		save["daily"] = default_save()["daily"]
	if str(save["daily"].get("date", "")) != today:
		save["daily"] = {"date": today, "pluck": 0, "snip": 0, "clear": 0, "claimed": [false, false, false], "bonus": false}


func daily_progress_add(key: String, n: int = 1) -> void:
	ensure_daily()
	save["daily"][key] = int(save["daily"].get(key, 0)) + n
	save_now()


func mission_progress(i: int) -> int:
	ensure_daily()
	if i < 0 or i >= DAILY_MISSIONS.size():
		return 0
	return int(save["daily"].get(str(DAILY_MISSIONS[i]["key"]), 0))


func mission_claimed(i: int) -> bool:
	ensure_daily()
	var cl = save["daily"].get("claimed", [false, false, false])
	return i >= 0 and i < cl.size() and bool(cl[i])


func mission_ready(i: int) -> bool:
	if i < 0 or i >= DAILY_MISSIONS.size():
		return false
	return mission_progress(i) >= int(DAILY_MISSIONS[i]["target"])


func claim_mission(i: int) -> bool:
	ensure_daily()
	if i < 0 or i >= DAILY_MISSIONS.size():
		return false
	if mission_claimed(i) or not mission_ready(i):
		return false
	save["daily"]["claimed"][i] = true
	var m: Dictionary = DAILY_MISSIONS[i]
	if m.has("reward_coins"):
		save["coins"] = int(save["coins"]) + int(m["reward_coins"])
	if m.has("reward_item"):
		var it := str(m["reward_item"])
		save["items"][it] = int(save["items"].get(it, 0)) + int(m.get("reward_n", 1))
	save_now()
	return true


func mission_reward(i: int) -> Dictionary:
	var m: Dictionary = DAILY_MISSIONS[i]
	var rw := {}
	if m.has("reward_coins"):
		rw["coins"] = int(m["reward_coins"])
	if m.has("reward_item"):
		rw["item"] = str(m["reward_item"])
		rw["n"] = int(m.get("reward_n", 1))
	return rw


func all_missions_claimed() -> bool:
	ensure_daily()
	var cl = save["daily"].get("claimed", [false, false, false])
	if cl.size() < DAILY_MISSIONS.size():
		return false
	for i in range(DAILY_MISSIONS.size()):
		if not bool(cl[i]):
			return false
	return true


func bonus_claimed() -> bool:
	ensure_daily()
	return bool(save["daily"].get("bonus", false))


func claim_daily_bonus() -> bool:
	ensure_daily()
	if bonus_claimed() or not all_missions_claimed():
		return false
	save["daily"]["bonus"] = true
	grant(DAILY_BONUS)
	return true


# ───────────────────────── 7-day check-in ─────────────────────────
func checkin_claimed_today() -> bool:
	return str(save.get("checkin", {}).get("date", "")) == today_str()


func checkin_next_day() -> int:
	var ck = save.get("checkin", {})
	if str(ck.get("date", "")) == today_str():
		return clampi(int(ck.get("day", 1)), 1, 7)
	var prev_day := int(ck.get("day", 0))
	if str(ck.get("date", "")) == yesterday_str() and prev_day >= 1:
		return 1 if prev_day >= 7 else prev_day + 1
	return 1


func claim_checkin() -> int:
	if checkin_claimed_today():
		return 0
	var day := checkin_next_day()
	save["checkin"] = {"date": today_str(), "day": day}
	grant(CHECKIN_REWARDS[day - 1])
	save_now()
	return day


func has_daily_claim() -> bool:
	# HUD 빨간 점 표시용: 출석 안 했거나, 받을 미션/보너스가 있음
	if not checkin_claimed_today():
		return true
	ensure_daily()
	for i in range(DAILY_MISSIONS.size()):
		if mission_ready(i) and not mission_claimed(i):
			return true
	if all_missions_claimed() and not bonus_claimed():
		return true
	return false


# ───────────────────────── stars ─────────────────────────
func calc_stars(max_temp: int, temp_cap: int, undo_used: int) -> int:
	if undo_used == 0 and max_temp <= temp_cap - 2:
		return 3
	if undo_used == 0 or max_temp <= temp_cap - 1:
		return 2
	return 1


func best_stars(stage_id: String) -> int:
	if save.get("stars") is Dictionary:
		return int(save["stars"].get(stage_id, 0))
	return 0
