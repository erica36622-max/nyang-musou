extends Node
## GameData.gd — Plushie Atelier (STITCHED NO.0) 오토로드
## 데이터(스테이지·인형·폰트·텍스처 캐시) · 세이브(user://atelier_save.json) · i18n(KO/EN)
## · 재화(활동 단추·별 토큰·금실·가챠 티켓) · 돌보기 호감도 · 나만의 홈 · 봉인 열쇠/도감 · 별점.

const SAVE_PATH := "user://atelier_save.json"

# ── 퍼즐 상수 (360×480 design px) ──
const PW := 360.0
const PH := 480.0
const R := 24.0
const HITR := 32.0
const TEMP_BASE := 5
const TEMP_MAX := 8
const VIS_BOXES := 3
const COLORS := ["red", "blue", "green", "amber", "purple", "pink"]

const COLOR_INFO := {
	"red": {"ko": "더스티 로즈", "en": "DUSTY ROSE", "c": "#c48d95", "glow": "#e7b3b8"},
	"blue": {"ko": "슬레이트 블루", "en": "SLATE BLUE", "c": "#5d7896", "glow": "#9cb6d1"},
	"green": {"ko": "세이지 제이드", "en": "SAGE JADE", "c": "#6f8f73", "glow": "#a6c4a6"},
	"amber": {"ko": "샴페인 앰버", "en": "CHAMPAGNE AMBER", "c": "#b18f5d", "glow": "#e0c38c"},
	"purple": {"ko": "뮤트 라벤더", "en": "MUTED LAVENDER", "c": "#83719b", "glow": "#b6a3ce"},
	"pink": {"ko": "크림 펄", "en": "CREAM PEARL", "c": "#c9bca4", "glow": "#efe3c8"},
}
const THREAD_COLOR := {"gold": "#e2b768", "teal": "#9fc4b9", "rose": "#d99aa9"}
const ITEM_COST := {"scissors": 60, "hole": 40, "undo": 35}

# 7일 출석 보상 (D1..D7) — 보상은 활동 단추(buttons)·아이템
const CHECKIN_REWARDS := [
	{"buttons": 20},
	{"item": "undo", "n": 1},
	{"item": "hole", "n": 1},
	{"buttons": 30},
	{"item": "scissors", "n": 1},
	{"buttons": 40},
	{"buttons": 60, "item": "scissors", "n": 1},
]
const DAILY_MISSIONS := [
	{"key": "pluck", "target": 15, "reward_coins": 20, "i18n": "m_pluck"},
	{"key": "snip", "target": 2, "reward_item": "undo", "reward_n": 1, "i18n": "m_snip"},
	{"key": "clear", "target": 1, "reward_coins": 30, "i18n": "m_clear"},
]
const DAILY_BONUS := {"buttons": 50, "item": "scissors", "n": 1}

# 돌보기 (호감도)
const CARE_LEVEL_XP := 60
const CARE_MAX_LEVEL := 10
const CARE_ACTIONS := {
	"brush": {"ko": "빗질", "en": "Brush", "xp": 10, "daily": 3, "icon": "res://assets/ui/btn_care_pet.png"},
	"snack": {"ko": "간식", "en": "Snack", "xp": 25, "daily": 2, "icon": "res://assets/ui/btn_care_snack.png"},
	"outfit": {"ko": "진화실", "en": "Atelier", "xp": 0, "daily": 0, "icon": "res://assets/ui/btn_care_outfit.png"},
}

# 인형 등급(뽑기 연출 · 실제 확률 가중치) — NORMAL 64% · RARE 30% · SECRET 6%
const RARITY_INFO := {
	"normal": {"name": "NORMAL", "ko": "노멀", "rate": 64, "weight": 64.0, "glow": "#ffe2a0", "frame": "#d8b47a", "ink": "#3a2416", "fill": "#f3ddb0", "dark": "#7a5a34"},
	"rare": {"name": "RARE", "ko": "레어", "rate": 30, "weight": 30.0, "glow": "#9ccbf5", "frame": "#7fb0e0", "ink": "#122a44", "fill": "#c6dff8", "dark": "#2c5580"},
	"secret": {"name": "SECRET", "ko": "시크릿", "rate": 6, "weight": 6.0, "glow": "#ff6a7c", "frame": "#e0485c", "ink": "#fff1d8", "fill": "#7e1828", "dark": "#4a0c16"},
}
const CHAR_RARITY := {
	"odd": "normal", "bram": "normal", "moss": "normal", "sola": "normal", "rosy": "normal",
	"mist": "rare", "ruby": "rare", "nox": "rare", "lynx": "rare", "silva": "rare",
	"zero": "secret",
}
# 진화실 — 호감도 레벨에 따라 열리는 진화 단계(스킨 아트가 있는 인형은 실제 스킨으로 바뀐다)
const EVO_LEVELS := [1, 4, 7]
const EVO_ART := {"odd": {"2": "res://assets/evo/odd_s2.png", "3": "res://assets/evo/odd_s3.png"}}
const CARE_STRIP := {"odd": {"pet": "res://assets/care/care_pet_strip.png", "brush": "res://assets/care/care_brush_strip.png", "snack": "res://assets/care/care_snack_strip.png", "love": "res://assets/care/care_love_burst_strip.png"}}

# 나만의 홈 소품 5종
const ROOM_PROPS := [
	{"id": "clock", "ko": "태엽 괘종시계", "en": "Wind-up Clock", "icon": "res://assets/home/reno_clock.png"},
	{"id": "lights", "ko": "요정 전구", "en": "Fairy Lights", "icon": "res://assets/home/reno_lights.png"},
	{"id": "fireplace", "ko": "앤틱 미니 벽난로", "en": "Mini Fireplace", "icon": "res://assets/home/reno_fireplace.png"},
	{"id": "gramophone", "ko": "화롯불 축음기", "en": "Gramophone", "icon": "res://assets/home/reno_gramophone.png"},
	{"id": "tea", "ko": "오드 방석 & 찻상", "en": "Cushion & Tea Table", "icon": "res://assets/home/reno_cushion_tea.png"},
]
const ROOM_BONUS_PER_PROP := 8

# 앤틱 상점 (게임 재화 전용 — 별 토큰으로 교환)
const SHOP_ITEMS := [
	{"id": "buttons50", "ko": "활동 단추 50개", "en": "50 Activity Buttons", "desc_ko": "공방·상점 재화", "desc_en": "Atelier & shop currency", "cost_kind": "star_tokens", "cost": 1, "give": {"buttons": 50}, "icon": "res://assets/shop/shop_pouch.png"},
	{"id": "ticket1", "ko": "가챠 티켓 1장", "en": "1 Gacha Ticket", "desc_ko": "인형 상자 1회 열기", "desc_en": "Open one plushie box", "cost_kind": "buttons", "cost": 120, "give": {"tickets": 1}, "icon": "res://assets/shop/shop_ticket.png"},
	{"id": "thread10", "ko": "금실 10개", "en": "10 Gold Thread", "desc_ko": "돌보기·꾸미기 재료", "desc_en": "Care & decor material", "cost_kind": "buttons", "cost": 80, "give": {"gold_thread": 10}, "icon": "res://assets/shop/shop_potion.png"},
	{"id": "chest", "ko": "앤틱 보물 상자", "en": "Antique Chest", "desc_ko": "매일 1회 무료!", "desc_en": "Free once a day!", "cost_kind": "free_daily", "cost": 0, "give": {"gold_thread": 5, "tickets": 1}, "icon": "res://assets/shop/shop_chest.png"},
]

var stages: Array = []
var chars: Array = []
var save: Dictionary = {}

var font_title: Font
var font_title_black: Font
var font_serif: Font
var font_kr: Font
var font_kr_bold: Font
var _tex_cache: Dictionary = {}

const I18N := {
	"ko": {
		"title_play": "시작하기", "title_sub": "PLAY", "lang_toggle": "KO / EN",
		"lobby_stage": "스테이지", "dock_care": "돌보기", "dock_gacha": "뽑기칸", "dock_shop": "상점",
		"dock_codex": "진열장·도감", "dock_rank": "순위표", "dock_home": "공방 꾸미기",
		"lobby_lv": "Lv.{n} {name}", "lobby_greet": "오늘도 아틀리에에 불이 켜졌어요", "lobby_status": "호감 ♥ {n} · 오늘 돌보기 {a}/{b}",
		"shop_title": "앤틱 상점", "shop_sub": "ANTIQUE SHOP · 게임 재화 전용", "shop_wallet": "보유", "shop_buy": "교환",
		"shop_free": "무료 열기", "shop_done": "오늘 완료", "shop_need": "재화가 부족해요", "shop_bought": "{item} 교환 완료!",
		"back_lobby": "로비로", "close": "닫기",
		"care_title": "{name} 돌보기", "care_sub": "STITCHED NO.0 · 오늘도 꼭 안아 줄게요",
		"care_lv": "호감도 Lv.{n}", "care_xp": "{a}/{b} XP", "care_today": "오늘 {kind} {a}/{b}",
		"care_brush": "빗질 +10", "care_snack": "간식 +25", "care_outfit": "진화실", "care_prev": "이전 인형", "care_next": "다음 인형",
		"care_done": "오늘은 여기까지! 내일 다시 놀아 줘요", "care_levelup": "호감도 Lv.{n} 달성!", "care_xp_get": "{name} +{n} XP",
		"care_locked": "아직 만나지 못한 인형이에요 — 뽑기칸에서 봉인을 풀어 주세요",
		"care_evo": "진화 스킨은 호감도 Lv.4·7에서 열려요",
		"home_title": "나만의 홈", "home_sub": "공방을 꾸미면 아늑함이 올라가요",
		"home_bonus": "아늑함 {n}% · 퍼즐 점수 +{n}%", "home_on": "켜짐", "home_off": "꺼짐", "home_toggled_on": "{name} 켜짐", "home_toggled_off": "{name} 꺼짐",
		"codex_title": "진열장 · 도감", "codex_sub": "STITCHED NO.0 — {n}/{m} 수집", "codex_keys": "봉인 열쇠 {k}/3",
		"codex_locked": "???", "codex_locked_t": "봉인 열쇠 3개를 모아 뽑기칸에서 봉인을 풀면 깨어나요", "codex_got": "{name} · Lv.{n}",
		"codex_care": "돌보기로", "codex_tag": "한 줄 소개",
		"gacha_title": "인형 상자", "gacha_sub": "봉인 열쇠 3개 또는 가챠 티켓으로 열기",
		"gacha_open_keys": "봉인 상자 열기 · 열쇠 {k}/3", "gacha_open_ticket": "가챠 티켓으로 열기 · {n}장",
		"gacha_need": "열쇠 3개를 모으거나 가챠 티켓이 필요해요", "gacha_shake": "상자가 흔들리고 있어요…",
		"gacha_new": "새 인형!", "gacha_dupe": "다시 만났어요!", "gacha_reg": "STITCHED NO.0 — 도감 등록!",
		"gacha_again": "한 번 더", "gacha_shop": "상점", "gacha_collection": "도감에 등록",
		"puzzle_title": "스테이지", "puzzle_select": "스테이지 선택", "puzzle_start": "STAGE {n} 시작", "puzzle_locked": "아직 잠긴 스테이지예요",
		"puzzle_lobby": "로비로", "dock_sc": "황금 가위", "dock_hole": "구멍 +1", "dock_undo": "되돌리기",
		"temp_lab": "임시 구멍", "box_done": "완료",
		"stage_sub": "STAGE {n} · {name}", "st_stars": "별", "st_best": "최고 기록",
		"clear_title": "STAGE CLEAR", "clear_keys": "봉인 열쇠 {n}/3", "clear_score": "점수 {n}",
		"clear_go_next": "다음 스테이지", "clear_go_menu": "스테이지 선택", "clear_go_box": "봉인 상자 열기",
		"fail_title": "임시 구멍이 가득 찼어요!", "fail_sub": "실이 엉켜 버렸어요", "fail_retry": "다시 하기", "fail_undo": "되돌리기 사용",
		"star_perfect": "완벽한 바느질!", "star_clean": "깔끔한 바느질!", "star_clear": "클리어!",
		"star_hint": "★★★ = 되돌리기 0번 + 임시 구멍 여유",
		"btn_undo_use": "되돌리기 사용 (−1)",
		"how1": "단추를 탭해 뽑아요", "how1s": "같은 색 상자 3칸을 채우면 탁! 닫히고 새 상자 등장",
		"how2": "실은 팅~, 판은 우르르~ 쿵!", "how2s": "마지막 단추가 뽑히면 판이 떨어져 아래 단추가 드러나요",
		"how3": "황금 가위로 실을 싹둑!", "how3s": "실을 자르면 양끝 단추가 함께 뽑혀 연쇄 추락",
		"t_covered": "위 판에 가려진 단추예요", "t_thread": "실은 황금 가위로만 끊을 수 있어요",
		"t_sc_on": "팽팽한 실을 탭하거나 스와이프하면 싹둑!", "t_temp_warn": "임시 구멍이 거의 꽉 찼어요!",
		"t_temp_full": "임시 구멍이 가득 찼어요!", "t_no_undo": "지금은 되돌릴 수 없어요", "t_undo_done": "한 단계 되돌렸어요",
		"t_hole_add": "임시 구멍 +1칸", "t_hole_max": "임시 구멍은 8칸까지예요", "t_need_coins": "활동 단추가 부족해요",
		"t_bought": "{item} 구매 완료!", "t_fever": "콤보 피버! 보너스 흡입", "t_vortex": "보너스 흡입!",
		"combo_fever": "보너스 흡입", "combo_txt": "COMBO ×{n}",
		"f_tak": "탁!", "f_ting": "팅~", "f_snip": "싹둑!", "f_clack": "찰칵!", "f_crash": "쿵!",
		"item_scissors": "황금 가위", "item_hole": "임시 구멍", "item_undo": "되돌리기",
		"rw_coins": "활동 단추 +{n}", "rw_item": "{item} +{n}",
		"daily_title": "오늘의 아틀리에", "daily_checkin_title": "7일 출석부", "daily_claim": "오늘 출석 받기", "daily_claimed": "오늘 출석 완료!",
		"daily_day": "D{n}", "daily_missions_title": "오늘의 미션", "daily_bonus_title": "미션 완주 보너스", "daily_bonus_desc": "활동 단추 50 + 황금 가위 1개",
		"daily_claim_btn": "받기", "daily_claimed_btn": "받음", "m_pluck": "뮤트 단추 15개 뽑기", "m_snip": "실 2번 끊기", "m_clear": "스테이지 1개 클리어",
		"btn_daily": "출석·미션", "btn_settings": "설정",
		"set_title": "설정", "set_sub": "PLUSHIE ATELIER · STITCHED NO.0", "set_sfx": "소리", "set_mute": "효과음·음악",
		"set_haptic": "진동 (햅틱)", "set_lang": "언어", "set_reset": "저장 초기화", "set_reset_confirm": "한 번 더 누르면 초기화돼요",
		"set_reset_done": "저장을 초기화했어요", "set_on": "켜짐", "set_off": "꺼짐",
		"rank_title": "순위표", "rank_sub": "이번 주 아틀리에 명예의 전당", "rank_soon": "순위표는 다음 업데이트에서 열려요 — 지금 1위는 슬기님!",
		"toast_saved": "저장했어요", "toast_locked_soon": "다음 업데이트에서 열려요",
		"lobby_hearts": "호감 ♥ {n}", "lobby_care_today": "오늘 돌보기 {a}/{b}", "lobby_mail": "우편함",
		"shop_footer": "현금 결제·광고 없는 게임 재화 전용 상점", "shop_banner": "무료 보물 상자는 매일 자정에 새로고침돼요",
		"cur_btn": "단추 — 기본 재화 (스테이지·상점)", "cur_star": "별 토큰 — 중복 인형 보상",
		"cur_thread": "금실 — 공방·돌보기 재료", "cur_ticket": "티켓 — 인형 상자 1회 열기",
		"mail_title": "우편함", "mail_sub": "아틀리에 소식과 선물이 도착해요", "mail_empty": "새 소식이 없어요 — 선물이 오면 여기로!",
		"mail_gift_title": "오픈 기념 선물", "mail_gift_desc": "가챠 티켓 1장 + 활동 단추 100개", "mail_gift_claim": "받기", "mail_gift_claimed": "받음",
		"mail_gift_done": "오픈 기념 선물을 받았어요!", "mail_tip_title": "재화 한눈에",
		"rank_you": "나 · 슬기", "rank_note": "이번 주 아틀리에 명성 — 내 점수는 스테이지 최고 기록의 합이에요", "rank_score": "{n}점",
		"gacha_thinking": "두근두근…", "gacha_badge_rate": "{n}% 확률",
		"evo_title": "진화실", "evo_sub": "{name}의 성장 기록", "evo_tier1": "첫 바느질", "evo_tier2": "어엿한 봉제사", "evo_tier3": "아틀리에의 주인",
		"evo_req": "호감도 Lv.{n} 필요", "evo_ready": "달성!", "evo_current": "지금 모습", "evo_locked": "호감도 Lv.{n}에 열려요",
		"evo_soon": "이 인형의 2·3단계 스킨은 준비 중이에요", "evo_step": "{n}단계", "evo_hint": "호감도가 오르면 진화 스킨이 돌보기에 저절로 입혀져요",
		"care_react_pet": "쓰담쓰담!", "care_react_brush": "부드럽게 빗질~", "care_react_snack": "냠냠!",
		"hint1": "단추를 탭해 뽑아요 — 같은 색 3칸을 채우면 탁! 새 상자 등장", "hint2": "황금 가위로 실을 싹둑! — 양끝 단추가 함께 뽑혀요",
		"st_locked_sub": "아직 잠긴 스테이지예요",
	},
	"en": {
		"title_play": "PLAY", "title_sub": "시작하기", "lang_toggle": "EN / KO",
		"lobby_stage": "STAGE", "dock_care": "Care", "dock_gacha": "Gacha", "dock_shop": "Shop",
		"dock_codex": "Showcase", "dock_rank": "Ranking", "dock_home": "My Home",
		"lobby_lv": "Lv.{n} {name}", "lobby_greet": "The atelier lights are on again today", "lobby_status": "Hearts ♥ {n} · Care today {a}/{b}",
		"shop_title": "Antique Shop", "shop_sub": "ANTIQUE SHOP · IN-GAME CURRENCY ONLY", "shop_wallet": "Wallet", "shop_buy": "Trade",
		"shop_free": "Open Free", "shop_done": "Done Today", "shop_need": "Not enough currency", "shop_bought": "{item} acquired!",
		"back_lobby": "Lobby", "close": "Close",
		"care_title": "Care for {name}", "care_sub": "STITCHED NO.0 · Hug them every day",
		"care_lv": "Affection Lv.{n}", "care_xp": "{a}/{b} XP", "care_today": "Today {kind} {a}/{b}",
		"care_brush": "Brush +10", "care_snack": "Snack +25", "care_outfit": "Atelier", "care_prev": "Prev plushie", "care_next": "Next plushie",
		"care_done": "That's all for today! Come back tomorrow", "care_levelup": "Affection Lv.{n} reached!", "care_xp_get": "{name} +{n} XP",
		"care_locked": "You haven't met this plushie yet — unseal it in Gacha",
		"care_evo": "Evolution skins unlock at Affection Lv.4 and Lv.7",
		"home_title": "My Home", "home_sub": "Furnish your atelier to raise its coziness",
		"home_bonus": "Coziness {n}% · Puzzle score +{n}%", "home_on": "ON", "home_off": "OFF", "home_toggled_on": "{name} on", "home_toggled_off": "{name} off",
		"codex_title": "Showcase · Codex", "codex_sub": "STITCHED NO.0 — {n}/{m} collected", "codex_keys": "Seal Keys {k}/3",
		"codex_locked": "???", "codex_locked_t": "Collect 3 seal keys and unseal a box in Gacha to wake them", "codex_got": "{name} · Lv.{n}",
		"codex_care": "Care", "codex_tag": "About",
		"gacha_title": "Plushie Box", "gacha_sub": "Open with 3 seal keys or a gacha ticket",
		"gacha_open_keys": "Open Seal Box · Keys {k}/3", "gacha_open_ticket": "Open with Ticket · {n} left",
		"gacha_need": "You need 3 seal keys or a gacha ticket", "gacha_shake": "The box is shaking…",
		"gacha_new": "New plushie!", "gacha_dupe": "Reunited!", "gacha_reg": "STITCHED NO.0 — registered!",
		"gacha_again": "Open Again", "gacha_shop": "Shop", "gacha_collection": "Added to Codex",
		"puzzle_title": "Stage", "puzzle_select": "Stage Select", "puzzle_start": "Start Stage {n}", "puzzle_locked": "Still a locked stage",
		"puzzle_lobby": "Lobby", "dock_sc": "Scissors", "dock_hole": "Hole +1", "dock_undo": "Undo",
		"temp_lab": "Spare", "box_done": "DONE",
		"stage_sub": "STAGE {n} · {name}", "st_stars": "Stars", "st_best": "Best",
		"clear_title": "STAGE CLEAR", "clear_keys": "Seal Key {n}/3", "clear_score": "Score {n}",
		"clear_go_next": "Next Stage", "clear_go_menu": "Stage Select", "clear_go_box": "Open Seal Box",
		"fail_title": "Spare holes are full!", "fail_sub": "The thread got tangled", "fail_retry": "Retry", "fail_undo": "Use Undo",
		"star_perfect": "Perfect Stitching!", "star_clean": "Clean Stitching!", "star_clear": "Cleared!",
		"star_hint": "★★★ = no undo + spare holes kept roomy",
		"btn_undo_use": "Use Undo (−1)",
		"how1": "Tap a button to pluck it", "how1s": "Fill a matching box 3/3 — CLACK! the lid shuts, a new box slides in",
		"how2": "Threads twang~, plates CRASH down!", "how2s": "Pull the last button on a plate and it falls, revealing what was hidden",
		"how3": "Golden scissors — snip the thread!", "how3s": "Both tied buttons pop out at once and plates chain-fall",
		"t_covered": "Hidden under a plate", "t_thread": "Only golden scissors can cut a thread",
		"t_sc_on": "Tap or swipe a taut thread to snip!", "t_temp_warn": "Spare holes almost full!",
		"t_temp_full": "Spare holes are full!", "t_no_undo": "Can't undo right now", "t_undo_done": "One step undone",
		"t_hole_add": "Spare hole +1", "t_hole_max": "Max 8 spare holes", "t_need_coins": "Not enough buttons",
		"t_bought": "{item} purchased!", "t_fever": "Combo Fever! Bonus suction", "t_vortex": "Bonus suction!",
		"combo_fever": "Bonus Suction", "combo_txt": "COMBO ×{n}",
		"f_tak": "CLACK!", "f_ting": "TWANG~", "f_snip": "SNIP!", "f_clack": "CLICK!", "f_crash": "THUD!",
		"item_scissors": "Golden Scissors", "item_hole": "Spare Hole", "item_undo": "Undo",
		"rw_coins": "+{n} Buttons", "rw_item": "{item} +{n}",
		"daily_title": "Today's Atelier", "daily_checkin_title": "7-Day Check-in", "daily_claim": "Claim Today", "daily_claimed": "Checked in today!",
		"daily_day": "D{n}", "daily_missions_title": "Daily Missions", "daily_bonus_title": "All-Mission Bonus", "daily_bonus_desc": "50 Buttons + 1 Golden Scissors",
		"daily_claim_btn": "Claim", "daily_claimed_btn": "Done", "m_pluck": "Pluck 15 muted buttons", "m_snip": "Snip threads 2 times", "m_clear": "Clear 1 stage",
		"btn_daily": "Daily", "btn_settings": "Settings",
		"set_title": "Settings", "set_sub": "PLUSHIE ATELIER · STITCHED NO.0", "set_sfx": "Sound", "set_mute": "SFX & Music",
		"set_haptic": "Haptics", "set_lang": "Language", "set_reset": "Reset Save", "set_reset_confirm": "Tap again to erase",
		"set_reset_done": "Save data reset", "set_on": "ON", "set_off": "OFF",
		"rank_title": "Ranking", "rank_sub": "This week's atelier hall of fame", "rank_soon": "Ranking opens in a future update — Seulgi is #1 for now!",
		"toast_saved": "Saved", "toast_locked_soon": "Coming in a future update",
		"lobby_hearts": "Hearts ♥ {n}", "lobby_care_today": "Care today {a}/{b}", "lobby_mail": "Mailbox",
		"shop_footer": "In-game currency only — no real money, no ads", "shop_banner": "Free chest refreshes daily at midnight",
		"cur_btn": "Buttons — basic currency (stages, shop)", "cur_star": "Star tokens — duplicate plushie reward",
		"cur_thread": "Gold thread — care & decor material", "cur_ticket": "Ticket — opens one plushie box",
		"mail_title": "Mailbox", "mail_sub": "Atelier news and gifts arrive here", "mail_empty": "No news yet — gifts will land here!",
		"mail_gift_title": "Grand Opening Gift", "mail_gift_desc": "1 Gacha Ticket + 100 Activity Buttons", "mail_gift_claim": "Claim", "mail_gift_claimed": "Claimed",
		"mail_gift_done": "Welcome gift claimed!", "mail_tip_title": "Currency at a glance",
		"rank_you": "Me · Seulgi", "rank_note": "This week's atelier renown — your score is the sum of your stage bests", "rank_score": "{n} pts",
		"gacha_thinking": "Pitter-patter…", "gacha_badge_rate": "{n}% chance",
		"evo_title": "Evolution Atelier", "evo_sub": "{name}'s growth record", "evo_tier1": "First Stitch", "evo_tier2": "True Plushmaker", "evo_tier3": "Master of the Atelier",
		"evo_req": "Affection Lv.{n} required", "evo_ready": "Unlocked!", "evo_current": "Current look", "evo_locked": "Opens at Affection Lv.{n}",
		"evo_soon": "Tier 2·3 skins for this plushie are in the making", "evo_step": "Tier {n}", "evo_hint": "Higher affection unlocks evolved skins in Care automatically",
		"care_react_pet": "Pat pat!", "care_react_brush": "Soft brushing~", "care_react_snack": "Nom nom!",
		"hint1": "Tap a button to pluck it — fill 3 of a color: CLACK! a new box slides in", "hint2": "Golden scissors snip the thread — both tied buttons pop out!",
		"st_locked_sub": "Still a locked stage",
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
	# 2026-12-30: 마루부리(얇은 세리프)가 Godot 실기기에서 흐릿·가늘게 보여
	# 한글 UI 는 Pretendard(가변) 굵기 700/800 으로 교체. 영문 장식 타이틀은 Cinzel 유지.
	var base: FontFile = null
	if ResourceLoader.exists("res://assets/fonts/PretendardVariable.woff2"):
		var r = load("res://assets/fonts/PretendardVariable.woff2")
		if r is FontFile:
			base = r as FontFile
	if base != null:
		base.antialiasing = TextServer.FONT_ANTIALIASING_GRAY
		base.hinting = TextServer.HINTING_LIGHT
		base.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_AUTO
		base.generate_mipmaps = false
		base.allow_system_fallback = false
		font_kr = _var_font(base, 700)
		font_kr_bold = _var_font(base, 800)
	else:
		font_kr = load("res://assets/fonts/MaruBuri-Bold.ttf")
		font_kr_bold = font_kr
	font_title = load("res://assets/fonts/CinzelDecorative-Bold.ttf")
	font_title_black = load("res://assets/fonts/CinzelDecorative-Black.ttf")
	font_serif = load("res://assets/fonts/PlayfairDisplay.ttf")
	_add_fallback(font_title, font_kr_bold)
	_add_fallback(font_title_black, font_kr_bold)
	_add_fallback(font_serif, font_kr_bold)


func _var_font(base: Font, weight: int) -> Font:
	var fv := FontVariation.new()
	fv.base_font = base
	var ts := TextServerManager.get_primary_interface()
	var tag: int = 0
	if ts != null:
		tag = ts.name_to_tag("wght")
	if tag > 0:
		fv.variation_opentype = {tag: weight}
	else:
		var d := {"wght": weight}
		fv.variation_opentype = d
	return fv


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


func char_info(id: String) -> Dictionary:
	for c in chars:
		if str(c.get("id", "")) == id:
			return c
	return {}


func char_name(id: String) -> String:
	var c := char_info(id)
	if c.is_empty():
		return id
	return str(c.get("en", id)) if lang_code() == "en" else str(c.get("ko", id))


func char_tag(id: String) -> String:
	var c := char_info(id)
	if c.is_empty():
		return ""
	var tg = c.get("tag", {})
	if tg is Dictionary:
		return str(tg.get("en", "")) if lang_code() == "en" else str(tg.get("ko", ""))
	return str(tg)


func char_tex(id: String) -> Texture2D:
	return tex("res://assets/chars/%s.png" % id)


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


# ───────────────────────── save ─────────────────────────
func default_save() -> Dictionary:
	return {
		"v": 1, "lang": "ko", "muted": false, "haptic": true,
		"nick": "슬기", "level": 1,
		"buttons": 200, "star_tokens": 50, "gold_thread": 15, "tickets": 2,
		"items": {"scissors": 2, "hole": 1, "undo": 2},
		"keys": 0,
		"plushies": ["odd"],
		"care": {"odd": {"xp": 20, "level": 1}},
		"room": {"clock": true, "lights": true, "fireplace": false, "gramophone": false, "tea": true},
		"cleared": {}, "best": {}, "stars": {}, "lastStage": 0,
		"checkin": {"date": "", "day": 0},
		"daily": {"date": "", "pluck": 0, "snip": 0, "clear": 0, "claimed": [false, false, false], "bonus": false},
		"chest_claimed": "",
		"welcome_gift_claimed": false,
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
					if k in ["items", "care", "room", "cleared", "best", "stars"] and v is Dictionary:
						for ik in v.keys():
							d[k][ik] = v[ik]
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
	save["buttons"] = maxi(0, int(save.get("buttons", 200)))
	save["star_tokens"] = maxi(0, int(save.get("star_tokens", 50)))
	save["gold_thread"] = maxi(0, int(save.get("gold_thread", 15)))
	save["tickets"] = maxi(0, int(save.get("tickets", 2)))
	save["keys"] = clampi(int(save.get("keys", 0)), 0, 3)
	save["unlocked"] = maxi(1, int(save.get("unlocked", 1)))
	save["lastStage"] = maxi(0, int(save.get("lastStage", 0)))
	save["muted"] = bool(save.get("muted", false))
	save["haptic"] = bool(save.get("haptic", true))
	save["lang"] = "en" if str(save.get("lang", "ko")) == "en" else "ko"
	save["welcome_gift_claimed"] = bool(save.get("welcome_gift_claimed", false))
	for ik in ["scissors", "hole", "undo"]:
		save["items"][ik] = maxi(0, int(save["items"].get(ik, 0)))
	if not (save.get("plushies") is Array):
		save["plushies"] = ["odd"]
	for id in save["plushies"]:
		if not save["care"].has(str(id)):
			save["care"][str(id)] = {"xp": 0, "level": 1}
	for cid in save["best"].keys():
		save["best"][cid] = int(save["best"][cid])
	for cid in save["stars"].keys():
		save["stars"][cid] = clampi(int(save["stars"][cid]), 0, 3)
	for p in ROOM_PROPS:
		if not save["room"].has(p["id"]):
			save["room"][p["id"]] = false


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


# ───────────────────────── 등급 · 진화 · 우편 ─────────────────────────
func char_rarity(id: String) -> String:
	return str(CHAR_RARITY.get(id, "normal"))


func rarity_info(id: String) -> Dictionary:
	return RARITY_INFO.get(char_rarity(id), RARITY_INFO["normal"])


func _rarity_weight(id: String) -> float:
	var info: Dictionary = RARITY_INFO.get(char_rarity(id), RARITY_INFO["normal"])
	return float(info.get("weight", 1.0))


func _weighted_pick(ids: Array) -> String:
	var total := 0.0
	for cid in ids:
		total += _rarity_weight(str(cid))
	if total <= 0.0:
		return str(ids[randi() % ids.size()])
	var r := randf() * total
	for cid in ids:
		r -= _rarity_weight(str(cid))
		if r <= 0.0:
			return str(cid)
	return str(ids[ids.size() - 1])


func evo_stage_for_level(lv: int) -> int:
	## 호감도 레벨 → 진화 단계(1·2·3)
	var st := 1
	for i in range(EVO_LEVELS.size()):
		if lv >= int(EVO_LEVELS[i]):
			st = i + 1
	return st


func evo_art_path(id: String, stage: int) -> String:
	var d: Dictionary = EVO_ART.get(id, {})
	return str(d.get(str(stage), ""))


func char_art(id: String, lv: int = -1) -> Texture2D:
	## 돌보기·진화실 표시용: 진화 단계 스킨이 있으면 그 아트, 없으면 기본 누끼
	var level := lv
	if level < 0:
		level = int(care_of(id)["level"])
	var st := evo_stage_for_level(level)
	while st > 1:
		var ap := evo_art_path(id, st)
		if ap != "" and ResourceLoader.exists(ap):
			var t: Texture2D = tex(ap)
			if t != null:
				return t
		st -= 1
	return char_tex(id)


func has_welcome_gift() -> bool:
	return not bool(save.get("welcome_gift_claimed", false))


func claim_welcome_gift() -> Dictionary:
	## 오픈 기념 선물 — 1회 한정: 가챠 티켓 1장 + 활동 단추 100개
	if not has_welcome_gift():
		return {"ok": false}
	save["welcome_gift_claimed"] = true
	grant({"tickets": 1, "buttons": 100})
	return {"ok": true, "tickets": 1, "buttons": 100}


# ───────────────────────── economy ─────────────────────────
func add_buttons(n: int) -> void:
	save["buttons"] = maxi(0, int(save["buttons"]) + n)
	save_soon()


func add_coins(n: int) -> void:
	add_buttons(n)


func spend_currency(kind: String, n: int) -> bool:
	if kind == "free_daily":
		return true
	if int(save.get(kind, 0)) < n:
		return false
	save[kind] = int(save[kind]) - n
	save_now()
	return true


func add_item(item: String, n: int = 1) -> void:
	save["items"][item] = maxi(0, int(save["items"].get(item, 0)) + n)
	save_soon()


func grant(reward: Dictionary) -> void:
	if reward.has("coins"):
		save["buttons"] = int(save["buttons"]) + int(reward["coins"])
	if reward.has("buttons"):
		save["buttons"] = int(save["buttons"]) + int(reward["buttons"])
	if reward.has("star_tokens"):
		save["star_tokens"] = int(save["star_tokens"]) + int(reward["star_tokens"])
	if reward.has("gold_thread"):
		save["gold_thread"] = int(save["gold_thread"]) + int(reward["gold_thread"])
	if reward.has("tickets"):
		save["tickets"] = int(save["tickets"]) + int(reward["tickets"])
	if reward.has("item"):
		var it := str(reward["item"])
		save["items"][it] = int(save["items"].get(it, 0)) + int(reward.get("n", 1))
	save_now()


func reward_text(reward: Dictionary) -> String:
	var parts: Array = []
	if reward.has("coins"):
		parts.append(t("rw_coins", {"n": int(reward["coins"])}))
	if reward.has("buttons"):
		parts.append(t("rw_coins", {"n": int(reward["buttons"])}))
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
		save["buttons"] = int(save["buttons"]) + int(m["reward_coins"])
	if m.has("reward_item"):
		var it := str(m["reward_item"])
		save["items"][it] = int(save["items"].get(it, 0)) + int(m.get("reward_n", 1))
	save_now()
	return true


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


# ───────────────────────── 돌보기 ─────────────────────────
func is_owned(id: String) -> bool:
	return save["plushies"].has(id)


func owned_ids() -> Array:
	var out: Array = []
	for c in chars:
		if save["plushies"].has(str(c["id"])):
			out.append(str(c["id"]))
	if out.is_empty():
		out.append("odd")
	return out


func care_of(id: String) -> Dictionary:
	if not save["care"].has(id):
		save["care"][id] = {"xp": 0, "level": 1}
	var d: Dictionary = save["care"][id]
	return {"xp": int(d.get("xp", 0)), "level": int(d.get("level", 1))}


func care_today_count(id: String, kind: String) -> int:
	var key := "act_%s_%s" % [kind, today_str()]
	var c: Dictionary = save["care"].get(id, {})
	return int(c.get(key, 0))


func care_actions_left(id: String, kind: String) -> int:
	var conf: Dictionary = CARE_ACTIONS.get(kind, {})
	var daily: int = int(conf.get("daily", 0))
	return maxi(0, daily - care_today_count(id, kind))


func add_care_xp(id: String, n: int) -> Dictionary:
	var c: Dictionary = save["care"].get(id, {"xp": 0, "level": 1})
	var xp := int(c.get("xp", 0)) + n
	var lv := int(c.get("level", 1))
	var leveled := false
	while xp >= CARE_LEVEL_XP and lv < CARE_MAX_LEVEL:
		xp -= CARE_LEVEL_XP
		lv += 1
		leveled = true
	if lv >= CARE_MAX_LEVEL:
		xp = clampi(xp, 0, CARE_LEVEL_XP - 1)
	c["xp"] = xp
	c["level"] = lv
	save["care"][id] = c
	save_now()
	return {"level": lv, "xp": xp, "leveled": leveled}


func do_care(id: String, kind: String) -> Dictionary:
	## 돌보기 동작: 한도 확인 → XP 지급 → 오늘 횟수 기록
	var conf: Dictionary = CARE_ACTIONS.get(kind, {})
	if conf.is_empty():
		return {"ok": false}
	if kind == "outfit":
		return {"ok": false, "msg": t("care_evo")}
	if care_actions_left(id, kind) <= 0:
		return {"ok": false, "msg": t("care_done")}
	var key := "act_%s_%s" % [kind, today_str()]
	var c: Dictionary = save["care"].get(id, {"xp": 0, "level": 1})
	c[key] = int(c.get(key, 0)) + 1
	save["care"][id] = c
	var res := add_care_xp(id, int(conf["xp"]))
	save_now()
	return {"ok": true, "xp": int(conf["xp"]), "level": int(res["level"]), "leveled": bool(res["leveled"])}


func hearts_for_level(lv: int) -> int:
	return clampi(1 + lv / 2, 1, 5)


# ───────────────────────── 나만의 홈 ─────────────────────────
func room_on_count() -> int:
	var n := 0
	for p in ROOM_PROPS:
		if bool(save["room"].get(p["id"], false)):
			n += 1
	return n


func room_bonus_percent() -> int:
	return room_on_count() * ROOM_BONUS_PER_PROP


func toggle_room_prop(id: String) -> bool:
	var v := not bool(save["room"].get(id, false))
	save["room"][id] = v
	save_now()
	return v


# ───────────────────────── 뽑기 / 봉인 상자 ─────────────────────────
func can_free_chest() -> bool:
	return str(save.get("chest_claimed", "")) != today_str()


func chest_remaining() -> int:
	return 0 if can_free_chest() else 1


func gacha_can_open() -> bool:
	return int(save.get("keys", 0)) >= 3 or int(save.get("tickets", 0)) > 0


func open_seal_box() -> Dictionary:
	## 열쇠 3개(우선) 또는 티켓 1장으로 인형 1종 해금. 결과 딕셔너리 반환.
	if int(save.get("keys", 0)) >= 3:
		save["keys"] = int(save["keys"]) - 3
	elif int(save.get("tickets", 0)) > 0:
		save["tickets"] = int(save["tickets"]) - 1
	else:
		return {"ok": false, "msg": t("gacha_need")}
	var pool: Array = []
	var missing: Array = []
	for c in chars:
		var cid := str(c["id"])
		if cid == "odd":
			continue  # 오드는 기본 지급
		if save["plushies"].has(cid):
			pool.append(cid)
		else:
			missing.append(cid)
	var is_new := false
	var pick := "odd"
	if missing.size() > 0 and (randf() < 0.72 or pool.is_empty()):
		pick = _weighted_pick(missing)
		is_new = true
		save["plushies"].append(pick)
		if not save["care"].has(pick):
			save["care"][pick] = {"xp": 0, "level": 1}
	else:
		pick = _weighted_pick(pool)
		save["star_tokens"] = int(save["star_tokens"]) + 3
	save_now()
	return {"ok": true, "id": pick, "is_new": is_new, "rarity": char_rarity(pick)}


func buy_shop(item_id: String) -> Dictionary:
	for it in SHOP_ITEMS:
		if str(it["id"]) != item_id:
			continue
		var kind := str(it["cost_kind"])
		var cost := int(it["cost"])
		if kind == "free_daily":
			if not can_free_chest():
				return {"ok": false, "msg": t("shop_done")}
		elif not spend_currency(kind, cost):
			return {"ok": false, "msg": t("shop_need")}
		grant(it["give"])
		if kind == "free_daily":
			save["chest_claimed"] = today_str()
		save_now()
		return {"ok": true, "item": it, "msg": t("shop_bought", {"item": shop_item_name(it)})}
	return {"ok": false, "msg": t("shop_need")}


func shop_item_name(it: Dictionary) -> String:
	return str(it.get("en", "")) if lang_code() == "en" else str(it.get("ko", ""))


func shop_item_desc(it: Dictionary) -> String:
	return str(it.get("desc_en", "")) if lang_code() == "en" else str(it.get("desc_ko", ""))


# ───────────────────────── 퍼즐 보상 처리 ─────────────────────────
func finish_stage(idx: int, stars: int, score: int) -> Dictionary:
	var st: Dictionary = stages[clampi(idx, 0, stages.size() - 1)]
	var id := str(int(st["id"]))
	save["cleared"][id] = true
	var prev_best := int(save["best"].get(id, 0))
	if score > prev_best:
		save["best"][id] = score
	var prev_stars := best_stars(id)
	if stars > prev_stars:
		save["stars"][id] = stars
	save["unlocked"] = maxi(int(save.get("unlocked", 1)), mini(stages.size(), idx + 2))
	save["lastStage"] = idx
	save["keys"] = mini(3, int(save["keys"]) + 1)
	daily_progress_add("clear", 1)
	save_now()
	return {"new_best": score > prev_best, "new_stars": stars > prev_stars, "keys": int(save["keys"])}
