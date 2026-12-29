# 🤝 CLAUDE HANDOFF — 《Button Jam: Stitched》 Godot 4 정식 프로젝트

> 맥북의 **Claude Code** 로 이어서 고칠 때 가장 먼저 읽는 문서.
> 이 프로젝트는 **Godot 실행기 없이 작성 + 정적 검증만 거친 상태**다. 첫 구동은 반드시 맥북의 **Godot 4.3 (GL Compatibility)** 에서 한다.

---

## 0. 바로 붙여 넣는 프롬프트 (첫 구동 · 에러 잡기)

```
godot-button-jam 폴더는 Godot 4.3 프로젝트야. CLAUDE_HANDOFF.md 를 먼저 읽어.
(1) Godot 에디터에서 project.godot 을 열고 ▶ 실행했을 때 콘솔에 뜬 에러/워닝을 전부 읽고 고쳐 줘.
(2) 실행 후 ① 타이틀 → STAGE 1 시작 → 단추 3개 뽑아 상자 1개 완성 → 판 추락 → 클리어 ★ 모달
    ② 상점(광고 +30, 가위 구매) ③ 출석·미션(출석 받기) ④ 설정(언어 KO↔EN, 진동 토글) ⑤ 도감
    ⑥ 스테이지 1~5 흐름을 순서대로 확인하고, 화면이 잘리거나 겹치는 곳을 스크린샷으로 짚어서 고쳐 줘.
(3) 고친 뒤 python3 tools/validate_project.py 가 0 오류인지 다시 확인해 줘.
```

## 1. 이어서 고칠 때 헤매지 않기 위한 구조 요약

```
Main.tscn (root Control, anchor full)
└─ Main.gd  ── _ready() 에서 모든 레이어를 코드로 구성
   ├─ Background   TextureRect(bg.jpg, keep-aspect-covered) + Vignette(ui/vignette.png)
   ├─ Sfx          scripts/Sfx.gd           WAV 18종 AudioStreamPlayer 8개 풀 + vibrate()
   ├─ StoreAdapter scripts/StoreAdapter.gd  IAP/광고 어댑터 (mode "test" ↔ "live")
   ├─ PlayField    Node2D  scripts/PlayField.gd  ← 게임 로직·물리·그리기 전부
   │    └─ Board  RigidBody2D × N (scripts/Board.gd)  ← 판 물리 본체(화면 px 좌표계)
   │    └─ CPUParticles2D (실밥 조각·먼지 버스트) — 생성 후 타이머로 queue_free
   ├─ HudLayer (CanvasLayer 5) → Hud.gd (Control, mouse_filter IGNORE)   커스텀 _draw HUD
   └─ ModalLayer (CanvasLayer 10) → Modals.gd (Control, mouse_filter STOP)  팝업 8종 + UnboxPanel 자식
```

### 좌표계 규칙 (중요)
- 뷰포트는 **720×1280 논리 px**(`canvas_items` + `expand` → 세로는 화면 비율 따라 1280~1600).
- 스테이지 데이터(`data/stages.json`)는 웹 데모와 같은 **360×480 design 좌표**.
  PlayField 가 `s = min(play_w/360, play_h/480)` 와 `origin`(design 0,0 의 화면 위치)로 매핑한다: `to_screen(d) = origin + d*s`, `to_design(p) = (p-origin)/s`.
- **물리(RigidBody2D)는 화면 px 좌표**에서 돈다. 판 크기 `w,h`·핀 `local,anchor`·버튼 `lx,ly` 모두 screen px. `s` 가 바뀌면(화면 회전/리사이즈) `PlayField._rescale_run()` 이 전부 재스케일한다.
- `layer` 는 **숫자가 작을수록 위**(0 = 맨 위). `is_covered` 는 `ob.layer < bd.layer` 인 살아있는 판이 버튼 중심을 덮으면 가림. 그리기도 layer 내림차순 → 0이 마지막에 그려져 위에 보인다.

### 물리 (Board.gd · RigidBody2D · custom_integrator = true)
- `freeze=true` + `pin ≥ 2` → 고정.
- `pin == 1` → `freeze=false`, `_integrate_forces` 에서 매 스텝 핀의 `anchor`(처음 단추 위치)로 판을 되끌어 `linear_velocity=0`, `angular_velocity *= 0.90` → 매달려 흔들림(스윙).
- `pin == 0` → `start_fall()`: `state_kind="falling"`, 초기 `angular_velocity=±3.3~6.6 rad/s`, `linear_velocity=(±84,30)*unit`.
  falling 은 `_integrate_forces` 에서 `state.apply_central_force(Vector2(0, fall_accel*mass))` (`fall_accel = 2300*s`) — 데모 Matter.js 낙하감(≈0.64px/step²·design) 과 동일.
- `PlayField._physics_process` 가 falling 판의 design y 를 보고 `PH*0.82` 통과 시 `쿵!`(사운드·햄·먼지·충격파), `y - h > PH+70` 이면 `queue_free()` + `board_by_id[id]=null` + `board_state[id]="fallen"`.
- **언두**: 떨어진 판은 다시 `_spawn_board(spec)` 로 재생성한다(`do_undo` 참고). 스냅샷 키: `btn_states, boxes, cursor, temp, temp_cap, vortex, score, combo, combo_until, fever_t, boxes_done, board_states, board_poses`.

### 입력
- `project.godot [input_devices]`: `emulate_touch_from_mouse=true`, `emulate_mouse_from_touch=false`.
  → **모든 조작은 `InputEventScreenTouch` / `InputEventScreenDrag` 하나로 통일** (데스크톱 마우스는 터치로 변환됨).
  - `Hud._input()` → 상단 알약·독 버튼 히트 시 `main.on_hud_action(name)` 후 `set_input_as_handled()`.
  - `PlayField._unhandled_input()` → 나머지 화면 터치(단추·실·스와이프).
  - 팝업이 열려 있으면(`modals.is_open()`) 둘 다 무시하고, Modals 루트(mouse_filter STOP)가 터치를 먹는다.
- **마우스 이벤트를 따로 처리하지 말 것** (중복 발동).

### Tween 탄성 애니메이션 (Hud.gd)
- `class Anim: var v: float = 1.0` — RefCounted 더미 속성을 `create_tween().tween_property(a,"v",to,dur).from(from).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)` 로 굴린다.
- `_anim[i] = {lid, out, in, pop[3]}` — `lid.v` 는 **0=숨김** (1→0 으로 떨어뜨려 오버슈트), 나머지 `v` 는 **1=안정**(0→1). 실패해도 안전한 값으로 초기화되어 있다.
- `_anim_to(a, from_v, to_v, dur, trans, ease)` 모든 애니메이션의 단일 진입점.

### 저장 (user://save.json) — `GameData.save`
```
{v:2, lang:"ko"|"en", muted, haptic, coins, items:{scissors,hole,undo},
 keys(0..3), plushies:[id...], unlocked(1..5), cleared:{id:true}, best:{id:int}, stars:{id:1..3}, lastStage,
 checkin:{date:"YYYY-MM-DD", day:1..7},
 daily:{date, pluck, snip, clear, claimed:[b,b,b], bonus}}
```
- 날짜 비교는 `GameData.today_str()` / `yesterday_str()` (시스템 로컬 날짜). `ensure_daily()` 가 날짜가 다르면 daily 를 리셋.
- 스키마를 바꿀 때는 `default_save()` 와 `_sanitize()` · `load_save()` 를 함께 고치고 `v` 를 올린다.

### i18n
- `GameData.I18N` = `{"ko": {...}, "en": {...}}` — **두 언어 키 집합이 반드시 같아야** 한다(`tools/validate_project.py` 가 검사).
- 새 문자열은 `GameData.t("key")` / `t("key", {"n": 3})`. 인형 이름·태그는 `data/chars_meta.json`, 스테이지 이름은 `data/stages.json`.

### 연출·파티클
- `PlayField.spawn_*` : sparks(반짝이 점) · ring · text(외곽선 글자) · slash · dust · sparkle(4갈래 별) · `spawn_thread_particles`(실밥 조각 CPUParticles2D) · `spawn_dust_burst`(판 착지 먼지) · `spawn_confetti`.
- `Hud.spawn_clear_confetti()` — 3★ 클리어 색종이(70장, Hud 레이어).
- UnboxPanel 내부에서 색종이는 수동 그리기(34장 비행).
- 파티클 노드는 `_release_particle(p, life)` 로 `life+0.35s` 뒤 `queue_free`.

### UI 스킨 (ui_v19)
- 패널: `StyleBoxTexture` — `panel_mahogany_card.png`(margin 82, content 52/54) · `panel_order_parchment.png`(margin 100).
- 버튼: `btn_gold_pearl.png`(130/70) · `btn_wait_leather.png`(120/56) · `btn_burgundy_velvet.png`(130/70) · hover/pressed 는 `duplicate()` + `modulate_color`.
- HUD 알약 `hud_pill_bronze.png`(96/60) · 독 `dock_walnut.png`(90/36).
- 아이콘: `assets/icons/*.png` 96×96 (금색 스트로크, 활성 시 `modulate` 로 어둡게).

### 인형 노출 0% 규칙 (반드시 유지)
- `assets/chars/*.png` 는 **UnboxPanel(언박싱) · 도감(Modals._build_codex) · 스테이지 선택 아님** 외에는 절대 그리지 않는다. 게임판(PlayField)·Hud 에서 참조 금지.

### StoreAdapter (실결제 전환)
- `scripts/StoreAdapter.gd`: `mode = "test"` → `buy()` 0.45초 후 성공, `show_rewarded_ad()` 1.2초 후 +30 코인.
- `mode = "live"` 로 바꾸고 `_live_purchase()` · `_live_ad()` 안의 TODO 자리에 iOS 플러그인(StoreKit 래퍼 / AdMob 등) 호출을 한 줄씩 꽂는다.
  시그널 `purchase_finished(product_id, ok)` · `ad_finished(ok)` 만 유지하면 `Modals._build_shop` 은 수정 없이 동작.
- App Store Connect 제품 ID 와 `PRODUCTS` 키를 일치시킬 것:
  `com.stitchedno0.buttonjam.coins120` · `com.stitchedno0.buttonjam.scissors5` · `com.stitchedno0.buttonjam.coins600`(카탈로그만 있고 상점 UI 는 앞 2개만 노출).

### 세이프 에어리어
- `Main._layout()`: iOS/Android 에서 `DisplayServer.get_display_safe_area()` 와 `window_get_size()` 로 상·하 인셋을 논리 px 로 환산 → `Hud.set_safe_area(top, bottom)`.
- Hud 지오메트리(`tray_top/tray_bottom/dock_top/play_rect/box_rect/slot_center/hole_center/dock_rect`)가 전부 세이프 인셋 반영. PlayField 는 `hud.play_rect()` 로 배치(창 크기 변경 시 `Viewport.size_changed` → `_layout()`).

---

## 2. 자주 하는 수정 레시피

| 하고 싶은 것 | 건드릴 곳 |
|---|---|
| 새 스테이지 추가 | `data/stages.json` 에 스테이지 객체 추가(id, ko/en, koS/enS, queue, boards, buttons, threads) → `python3 tools/validate_project.py` (그리디 풀이 검사 통과해야 함) → `assets/boards/s{id}_{판}.png` 생성은 `python3 tools/gen_boards.py` 재실행. `GameData.stages` 는 자동 로드. 단, 클리어 화면의 스테이지 칩은 `stages.size()` 로 자동 확장됨(HUD `unlocked` 상한도 `stages.size()`). |
| 새 인형 추가 | `data/chars_meta.json` 에 항목 추가 + `assets/chars/{id}.png`(384px). `GameData.chars` 자동. 도감 그리드(3열) 자동 확장. |
| 새 보석 색 | `GameData.COLORS` · `COLOR_INFO` · `assets/buttons/btn_{c}.png(+_side)` · `assets/ui/box_{c}.png` · `chars` 영향 없음. 스테이지에서 사용. |
| 새 효과음 | `tools/gen_sfx.py` 에 합성 추가(또는 wav 직접) → `Sfx.NAMES` 에 이름 추가 → `play_sfx("name")`. |
| 별점 기준 변경 | `GameData.calc_stars()`. (현재: undo 0 && max_temp ≤ cap−2 → 3★, undo 0 || max_temp ≤ cap−1 → 2★, else 1★) |
| 출석·미션 보상 변경 | `GameData.CHECKIN_REWARDS` · `DAILY_MISSIONS` · `DAILY_BONUS` (i18n `rw_*` 재사용). |
| 텍스트(한국어/영어) | `GameData.I18N` 두 언어 모두 수정 (키 집합 일치 유지). |

## 3. 작업 후 반드시 돌릴 것
```
python3 tools/validate_project.py     # 0 errors 여야 함 (gdparse + 경로/에셋/데이터/교차참조/i18n)
```
Godot 에디터에서 열었을 때는 **디버거 콘솔의 에러 0 / 경고 최소화**까지 확인한다.

## 4. 알려진 한계 · 다음 사람이 확인할 것 (우선순위)
1. **실제 첫 구동 미확인** — Godot 4.3 에서 처음 열었을 때 `.ttf` 임포트·autoload 순서·`FontFile.fallbacks` 동작(한글 제목 폰트)을 확인.
2. **레이아웃 실측 미확인** — 720×1280(405×720 창) / 아이폰 375×667·390×844·430×932 비율에서 팝업(특히 `daily` 7칸 행, `codex` 11칸 그리드, `shop` 6행)이 화면을 넘지 않는지 확인. 넘치면 `card.custom_minimum_size`·폰트 크기·`separation` 을 줄인다.
3. **물리 손맛** — 1핀 스윙 각도/감쇠(`Board.SWING_DAMP 0.90`), 추락 가속(`FALL_ACCEL_DESIGN 2300`)·초기 각속도(±3.3~6.6 rad/s)는 데모 수치를 px/s 단위로 환산한 값. 필요하면 실측 후 조정.
4. **Tween on RefCounted(Anim)** — Godot 4.3 에서 `tween_property(RefCounted, "v", ...)` 가 동작하지 않으면(가능성 낮음) Hud 의 `_anim_to` 를 시간 기반 수식으로 바꾸면 된다(초기값이 이미 "안정" 상태라 깨져도 화면은 정상).
5. **아이콘·스플래시** — `assets/icon_1024.png` 는 알파 없음(RGB) 확인 완료. iOS 는 1024 아이콘에 알파 금지 규칙을 따름.
6. **확률 공개** — 봉인 상자 언박싱(인형 11종 균등)은 App Store 확률 공개 대상 → `APP_STORE_CHECKLIST_KR.md` 문구 사용.
7. **git** — `export_presets.cfg`(서명 정보) 와 `.godot/`, `build/` 는 커밋 금지(`.gitignore` 에 있음).

## 5. 이 프로젝트를 만든 자산 생성기 (Python)
- `tools/gen_boards.py` — 판 텍스처 24장·단추 옆면 6장·soft_shadow·glow·thread_scrap (데모 `paintBoard` 포팅, 2px/design unit · 4× 슈퍼샘플). 실행 ~2분.
- `tools/gen_ui.py` — box 6색·box_empty·box_lid·slot/hole(+on)·vignette·edge_glow·아이콘 15·scissors_cursor·confetti·icon_1024·splash.
- `tools/gen_sfx.py` — WAV 18종(데모 Web Audio 합성 정의 포팅: tone/noise + biquad).
- `tools/validate_project.py` — 정적 검증기.
> 텍스처·사운드는 **이미 생성되어 저장소에 들어 있음**. 바꿀 때만 스크립트를 다시 돌린다(같은 시드 → 같은 결과).
