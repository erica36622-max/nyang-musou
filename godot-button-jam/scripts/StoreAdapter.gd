extends Node
## StoreAdapter.gd — 인앱 결제(App Store In-App Purchase) · 보상형 광고 어댑터.
##
## 지금은 `mode = "test"` (가상 재화 테스트 모드)로 동작한다: 실제 청구·광고 없이
## 짧은 지연 후 성공 콜백을 호출해 UI·경제 흐름을 그대로 검증할 수 있다.
##
## ── 실서비스 전환 방법 (맥북 + Xcode) ──────────────────────────────────────
## 1) App Store Connect → 앱 → 앱 내 구입 에서 아래 PRODUCTS 의 id 와 같은 상품을 만든다.
## 2) iOS 플러그인(예: godot-ios-plugins 의 InAppStore / StoreKit2 래퍼)을 추가하고
##    프로젝트 설정 → Export → iOS → Plugins 에 체크한다.
## 3) `mode` 를 "live" 로 바꾸고, 아래 `_live_purchase()` · `_live_ad()` 안의
##    TODO 주석 자리에 플러그인 호출을 한 줄씩 꽂는다. 나머지 게임 코드는 그대로다.
## 4) `signal purchase_finished(id, ok)` · `signal ad_finished(ok)` 만 유지하면
##    상점(Modals.gd) 은 수정 없이 실결제·실광고로 전환된다.

signal purchase_finished(product_id: String, ok: bool)
signal ad_finished(ok: bool)

## 모드: "test"(가상 재화 테스트 · 기본값) | "live"(실제 스토어)
var mode: String = "test"

## 상품 카탈로그 — id 는 App Store Connect 콘솔의 제품 ID 와 1:1 로 같아야 한다.
var PRODUCTS: Dictionary = {
	"com.stitchedno0.buttonjam.coins120": {
		"kind": "coins", "amount": 120, "price": "₩1,200",
		"sdk_price": "$0.99",
	},
	"com.stitchedno0.buttonjam.scissors5": {
		"kind": "scissors", "amount": 5, "price": "₩3,300",
		"sdk_price": "$2.99",
	},
	"com.stitchedno0.buttonjam.coins600": {
		"kind": "coins", "amount": 600, "price": "₩4,900",
		"sdk_price": "$4.99",
	},
}

## 보상형 광고 1회 시청 보상 (금화 +30)
const AD_REWARD_COINS := 30

var _busy := false
var _store_ready := false


func _ready() -> void:
	# 실서비스에서는 여기서 StoreKit 초기화를 호출한다.
	_store_ready = true


func is_test() -> bool:
	return mode != "live"


func is_ready() -> bool:
	return _store_ready


func get_price_text(product_id: String) -> String:
	if not PRODUCTS.has(product_id):
		return ""
	var p: Dictionary = PRODUCTS[product_id]
	if is_test():
		return "%s (테스트)" % str(p.get("price", ""))
	# TODO(ios): 실서비스에서는 스토어가 돌려준 로컬 통화 가격 문자열로 교체한다.
	return str(p.get("price", ""))


func buy(product_id: String) -> void:
	if _busy:
		return
	if not PRODUCTS.has(product_id):
		purchase_finished.emit(product_id, false)
		return
	_busy = true
	if is_test():
		# ── 테스트 모드: 0.45초 뒤 성공 (실제 청구 없음) ──
		var t := get_tree().create_timer(0.45)
		t.timeout.connect(func():
			_busy = false
			_grant_product(product_id)
			purchase_finished.emit(product_id, true))
	else:
		_live_purchase(product_id)


func _live_purchase(product_id: String) -> void:
	# TODO(ios): StoreKit 플러그인 호출로 교체.
	# 예) var sk = get_node("/root/InAppStore") ; sk.purchase(product_id)
	#     구매 성공 시그널 → _on_store_purchase(product_id, true) 연결
	#     실패/취소 시그널 → _on_store_purchase(product_id, false)
	# 아래는 플러그인이 없을 때 안전하게 실패로 돌려보내는 가드다.
	push_warning("StoreAdapter: live 모드인데 StoreKit 플러그인이 연결되지 않았습니다.")
	_busy = false
	purchase_finished.emit(product_id, false)


func _on_store_purchase(product_id: String, ok: bool) -> void:
	_busy = false
	if ok:
		_grant_product(product_id)
	purchase_finished.emit(product_id, ok)


func _grant_product(product_id: String) -> void:
	if not PRODUCTS.has(product_id):
		return
	var p: Dictionary = PRODUCTS[product_id]
	if str(p.get("kind", "")) == "coins":
		GameData.add_coins(int(p.get("amount", 0)))
	elif str(p.get("kind", "")) == "scissors":
		GameData.add_item("scissors", int(p.get("amount", 0)))
	GameData.save_now()


func show_rewarded_ad() -> void:
	if _busy:
		return
	_busy = true
	if is_test():
		# ── 테스트 모드: 1.2초 "광고 재생" 흉내 뒤 보상 ──
		var t := get_tree().create_timer(1.2)
		t.timeout.connect(func():
			_busy = false
			GameData.add_coins(AD_REWARD_COINS)
			GameData.save_now()
			ad_finished.emit(true))
	else:
		_live_ad()


func _live_ad() -> void:
	# TODO(ios): 보상형 광고 플러그인(예: poing-godot-admob) 호출로 교체.
	# 예) var ad = get_node("/root/AdMob") ; ad.load_rewarded() ; ad.show_rewarded()
	#     보상 수령 시그널 → _on_ad_result(true) 연결
	push_warning("StoreAdapter: live 모드인데 광고 플러그인이 연결되지 않았습니다.")
	_busy = false
	ad_finished.emit(false)


func _on_ad_result(ok: bool) -> void:
	_busy = false
	if ok:
		GameData.add_coins(AD_REWARD_COINS)
		GameData.save_now()
	ad_finished.emit(ok)


func restore_purchases() -> void:
	# TODO(ios): StoreKit restoreCompletedTransactions → 소모성 상품은 복원 대상 아님.
	if is_test():
		purchase_finished.emit("restore", true)
