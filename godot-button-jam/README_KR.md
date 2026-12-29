# 🧵 Button Jam: Stitched — Godot 4 정식 프로젝트 (v1.0)

> **한 줄 소개**: 앤틱 작업대 위 **실사 보석 단추 6종**을 뽑아 색 벨벳 상자에 꽂고,
> **팽팽한 색실(Tension & Snip)**을 끊어 **진짜 Godot 2D 물리(RigidBody2D) 판**을 빙글 돌며
> 우르르~ 쿵! 떨어뜨리는 720×1280 세로 퍼즐. 독점 IP **STITCHED NO.0 인형 11종**은
> **봉인 열쇠 3/3 → `???` 봉인 상자 언박싱**과 도감에서만 등장한다(게임판 노출 0%).

---

## ⚠️ 가장 먼저 읽어 주세요 (정직한 한계)

- 이 프로젝트는 **서버에서 정적 검증만 마친 상태**로 전달됩니다.
  서버에는 **Godot 실행기·Xcode 가 없어** 실제 구동·빌드·서명·앱스토어 업로드는 **슬기님 맥북에서** 마무리해야 합니다.
- 서버에서 수행한 검증: GDScript 9개 파일 **실제 문법 파서(gdparse/gdtoolkit 4.8) 0 오류**,
  `res://` 경로·에셋 실물(PNG/JPG/WAV)·`project.godot`/`Main.tscn` 참조·데이터(stages.json 논리 풀이 가능)·i18n ko/en 키 일치
  — **자체 검증기 1,207개 체크 0 오류** (`python3 tools/validate_project.py`).
- 즉 **"문법·참조·데이터·에셋은 확실히 맞다"** 이고, **"첫 실제 실행 화면·손맛은 맥북 Godot 4 에서 확인"** 이 남아 있습니다.
  처음 열었을 때 빨간 에러가 뜨면 그 메시지를 `CLAUDE_HANDOFF.md` 와 함께 클로드에 그대로 붙여 주세요.

---

## ▶️ 3줄 실행 가이드 (처음 하는 분용)

1. **GitHub Desktop** 에서 `Fetch origin` → `Pull` (또는 이미 폴더가 있으면 그냥 열기).
2. **Godot 4.3** (무료) 실행 → **Import(가져오기)** → `godot-button-jam/project.godot` 선택 → **Import & Edit**.
   (첫 임포트 때 이미지·폰트를 `.godot/imported` 로 변환하느라 몇 초~십여 초 걸립니다. 하단 진행률이 끝날 때까지 기다리세요.)
3. 오른쪽 위 **▶ (F5)** 버튼 → `scenes/Main.tscn` 이 바로 실행됩니다. 타이틀에서 `STAGE 1 시작`!

- macOS 는 `http://godotengine.org/download` → **Godot 4.3 Standard** (설치 없이 zip 실행). 한국어 UI: `Editor → Editor Settings → Interface → Editor → Editor Language → 한국어`.
- 맥북 키보드/마우스로 할 때: 마우스 클릭이 터치로 자동 변환됩니다(`emulate_touch_from_mouse=true`).
  모바일에서 진동(햅틱)은 아이폰·안드로이드 실기기에서만 동작하고, 맥북에서는 조용히 무시됩니다.

---

## 🎮 조작 한눈에

| 하는 일 | 조작 |
|---|---|
| 단추 뽑기 | 단추 탭 |
| 가려진 단추 안내 | 위 판에 가린 단추 탭 → "위 판에 가려진 단추예요" 토스트 |
| **황금 가위** | 독(下) `황금 가위` 탭 → **실을 탭** 또는 **스와이프로 그어 싹둑!** (양끝 단추 동시 뽑힘 · 9초 제한 · 1회당 1개 소모) |
| 임시 구멍 +1 | 독 `구멍 +1` (최대 8칸) |
| 되돌리기 | 독 `되돌리기` (직전 뽑기 한 단계 복원 · 실패 모달에서 `되돌리기 사용`으로 부활) |
| 상점 | 상단 금화 알약 탭 |
| 출석·미션 | 상단 선물 아이콘 (빨간 점 = 받을 보상 있음) |
| 설정 | 상단 톱니 아이콘 (효과음·진동·언어·저장 초기화 2단계 확인) |
| 스테이지 선택 | 좌측 상단 **Button Jam** 로고 탭 |

---

## ✨ 이번 정식판에 들어간 것

### 핵심 퍼즐 (웹 데모 100% 포팅 + 강화)
- **물리 판**: 판 = 진짜 `RigidBody2D`(custom_integrator) — 핀(단추) 2개↑ 고정 · **1개면 그 단추를 축으로 매달려 흔들** · **0개면 각속도 토크로 빙글빙글 돌며 추락** → 화면 아래로 나가면 `queue_free()` → 아래층 단추 가림 해제.
- **실(Tension & Snip)**: 팽팽한 베지어 **2겹 가닥** + 양끝 매듭 점. 끝 단추를 뽑으면 `팅~` 스냅 + **실밥 조각 파티클(CPUParticles2D)** + 반대쪽 판 반동 흔들림. 황금 가위로 싹둑 → 사선 섬광·금가루·양끝 동시 뽑힘·연쇄 추락.
- **상자 3칸 큐 + 임시 구멍(5~8칸) + 콤보 피버**: 상자 완성 → `탁!` **뚜껑이 TRANS_BACK 탄성으로 닫힘** → 왼쪽으로 슬라이드 아웃 → 새 상자 탄성 슬라이드 인 → **드레인**(보너스 vortex → 임시 구멍 순서로 흡입, 연쇄 완성). 5초 피버 중에는 큐에 남은 색이 **금빛 vortex** 로 흡입.
- **보석 단추 3D 두께**: 실사 스프라이트 + **황동 옆면 실루엣 7겹 압출** + 회전(rotateY 원근 압축·미러 셰어) + 이동 하이라이트(sheen) + lift 비례 드롭섀도 + 글로우.
- **다층 판 4소재**: `oak` 다크 오크(결·옹이·황동 스터드) / `velvet` 벨벳(노이즈·금실 박음질 점선) / `frame` 금장 프레임(로제트·칠보 패널) / `acrylic` **반투명 아크릴**(아래층 단추가 비쳐 보임) — 24장 전부 **오프라인 사전 렌더 텍스처**(2px/design unit).

### 최고급 손맛·연출
- 단추 비행: 2차 베지어 경로 + 스핀 + scale + phi 회전 + **스펙큘러 반짝임(sheen)** → 꽂힘 순간 **4갈래 스파클** + 슬롯 팝(Tween `TRANS_BACK`/`EASE_OUT`).
- **콤보·피버 금빛 화면 가장자리 글로우**(`edge_glow.png` 펄스) — 상자 2연속 완성 이상부터.
- 판 착지: `쿵!` 텍스트 + 먼지 + **충격파 링 + CPUParticles2D 먼지 버스트** + 흔들림(PlayField 오프셋).
- **3★ 클리어 색종이 파티클**(CPUParticles2D 70장 · 6색 랜덤 그라디언트).
- 아이폰 **햅틱**(`Input.vibrate_handheld`, OS 가드): 단추 뽑기 20ms · 찰칵 20ms · `팅~` 35ms · `싹둑!` 45ms · 상자 닫힘 30ms · 판 추락/착지 60ms.
- **아이폰 노치·다이나믹 아일랜드 세이프 에어리어**: `DisplayServer.get_display_safe_area()` 인셋을 HUD·독·플레이영역에 반영(375×667 ~ 최신 아이폰 모두). 720×1280 기준 `canvas_items` + `expand` 로 화면 비율이 달라도 자동 재레이아웃.

### 리텐션 (신규)
- **3별 평가 ★/★★/★★★**: 되돌리기 0회 + 임시 구멍 최대 점유 ≤ (칸수−2) → ★★★ / 되돌리기 0회 또는 ≤ (칸수−1) → ★★ / 클리어 → ★. 스테이지별 최고 별 수 저장, 스테이지 선택 칩에 별 3개 표시, 클리어 모달 별 팝 애니메이션.
- **7일 출석 보상**: D1 금화 20 → D2 되돌리기 → D3 임시 구멍 → D4 금화 30 → D5 황금 가위 → D6 금화 40 → D7 금화 60 + 황금 가위. 연속 출석이 끊기면 D1부터 다시, 날짜가 바뀌면 자동으로 받을 수 있게 열립니다.
- **일일 미션 3종**(날짜 변경 자동 리셋): 단추 15개 뽑기(+금화 20) · 실 2번 끊기(되돌리기 +1) · 스테이지 1개 클리어(+금화 30) → **모두 완료 보너스 금화 50 + 황금 가위 1**.
- **설정 모달**: 효과음 ON/OFF · 진동(햅틱) ON/OFF · 언어 KO↔EN · **저장 초기화(2단계 확인: 한 번 더 누르면 초기화)**.
- 상점: 아이템 3종 + **보상형 광고(+30 금화)** + **인앱 상품 2종(금화 120 / 황금 가위 5)** — 지금은 `StoreAdapter` **가상 결제 테스트 모드**(실제 청구 없음).

### 앱스토어(iOS) 출시 패키지
| 파일 | 설명 |
|---|---|
| `export_presets.cfg.template` | iOS 내보내기 프리셋 템플릿 (Bundle ID `com.stitchedno0.buttonjam` · Portrait · 아이콘/스플래시 지정 · ①②③만 채우면 됨) |
| `assets/icon_1024.png` | 1024×1024 앱 아이콘 (실사 루비·에메랄드·사파이어 단추 + 앤틱 금장 프레임, 알파 없음) |
| `assets/splash.png` | 720×1280 런치 스플래시 (월넛 배경 + 타이틀 엠블럼) — `project.godot` boot_splash 에 연결됨 |
| `scripts/StoreAdapter.gd` | 인앱 결제(App Store IAP) · 보상형 광고 어댑터. `mode="test"` → 가상 재화 / `mode="live"` + 플러그인 한 줄 연결로 실결제 전환 |
| `APP_STORE_CHECKLIST_KR.md` | 애플 개발자 등록 → 서명 → TestFlight → 심사 제출까지 초보자용 단계별 안내 |

> ⚠️ 이 게임의 봉인 상자 언박싱은 **확률형 가상 아이템**입니다. App Store 심사 지침상 **확률 공개**가 필요합니다 → `APP_STORE_CHECKLIST_KR.md` 6번 항목에 넣는 문구를 준비해 두었습니다(11종 균등 1/11).

---

## 🗂 폴더 구조

```
godot-button-jam/
├─ project.godot                   720×1280 · canvas_items/expand · GL Compatibility · Linear 필터 · Portrait · GameData 오토로드
├─ icon.svg · .gitignore
├─ export_presets.cfg.template     iOS 내보내기 프리셋 템플릿
├─ README_KR.md                    ← 이 파일
├─ CLAUDE_HANDOFF.md               ← 클로드/다른 AI 인계서 (구조·규칙·이어 고칠 때 프롬프트)
├─ APP_STORE_CHECKLIST_KR.md       ← 애플 출시 단계별 체크리스트
├─ scenes/Main.tscn                루트 Control + scripts/Main.gd
├─ scripts/                        (총 4,607줄 · gdparse 0 오류)
│   ├─ GameData.gd   (오토로드) 데이터·세이브(user://save.json)·i18n(KO/EN)·별점·출석·일일 미션·폰트/텍스처 캐시
│   ├─ Main.gd       레이어 구성·세이프에어리어·HUD 동작 라우팅·화면 전환
│   ├─ PlayField.gd  게임 루프 핵심: 판/단추/실/상자 큐/피버/언두/별점/FX/파티클/그리기/입력
│   ├─ Board.gd      판 RigidBody2D (핀 고정→1핀 스윙→0핀 추락, custom_integrator)
│   ├─ Hud.gd        상단 HUD·벨벳 상자 3칸·임시 구멍·콤보/피버 배지·토스트·하단 독 (커스텀 드로잉 + Tween)
│   ├─ Modals.gd     타이틀/스테이지 선택·클리어(★)·실패·상점·도감·출석·미션·설정 팝업 8종 (ui_v19 StyleBox)
│   ├─ UnboxPanel.gd ??? 봉인 상자 언박싱 (양피지·빛살·글로우·인형 팝·색종이)
│   ├─ Sfx.gd        사전 합성 WAV 18종 재생 풀 + 햅틱 안전 가드
│   └─ StoreAdapter.gd 인앱 결제/보상형 광고 어댑터 (test ↔ live)
├─ data/
│   ├─ stages.json                 스테이지 1~5 (데모 stages.js 그대로 포팅 — 9/12/15/18/21단추, 실 1/3/3/4/5개)
│   ├─ chars_meta.json             STITCHED NO.0 11종 메타(이름·태그·파일)
│   └─ buttons_meta.json           보석 단추 6종 메타(4구멍 좌표·색)
├─ assets/
│   ├─ bg.jpg                      월넛 원목 작업대 실사 배경 (756×1344)
│   ├─ buttons/btn_*.png + btn_*_side.png   보석 단추 256×256 칼누끼 + 황동 옆면 실루엣
│   ├─ boards/s{스테이지}_{판}.png   판 24장 사전 렌더(소재별 두께·베벨·드롭섀도·아크릴 투명)
│   ├─ ui/                         ui_v19 실사 스킨 8종 + box_* 6색·box_empty·box_lid·slot·hole·vignette·edge_glow
│   ├─ icons/                      coin·key·scissors·hole·undo·box·sound·mute·gift·gear·star·star_off·ad·haptic·globe
│   ├─ fx/                         soft_shadow·glow·scissors_cursor·thread_scrap·confetti
│   ├─ chars/                      STITCHED NO.0 11종 384px (언박싱·도감 전용!)
│   ├─ fonts/                      MaruBuri(R/B)·CinzelDecorative(Bold/Black)·PlayfairDisplay + OFL 라이선스
│   ├─ sfx/                        pluck·pop·clack·clack2·box_close·slide·ting·snip·wobble·fall·thud·fever·key·unbox·clear·fail·click·buy (.wav)
│   ├─ icon_1024.png · splash.png  앱스토어 아이콘 · 런치 스플래시
├─ tools/
│   ├─ build_assets(gen_boards.py · gen_ui.py · gen_sfx.py)  Python 자산 생성기(데모 paintBoard·WebAudio 합성 포팅)
│   └─ validate_project.py         정적 검증기 (gdparse + 경로 + 에셋 실물 + 데이터 풀이 + 교차참조 + i18n)
└─ .gitignore                      .godot/ · build/ · export_presets.cfg(서명 포함) 제외
```

---

## 🔧 검증 (서버에서 실행한 것)

```
$ python3 tools/validate_project.py
checks run : 1207
warnings   : 0
errors     : 0
RESULT: ALL OK — 0 errors
```

- `gdparse`(gdtoolkit 4.8) 로 `scripts/*.gd` **9개 파일 전부 실제 GDScript 문법 파싱 통과**.
- `res://` 리터럴 + 동적 경로(버튼 6색×2, 판 24장, 인형 11종, 아이콘 15, FX 5, UI 15, SFX 18, 폰트 5) 전부 실물 확인.
- WAV 18개: 44.1kHz · 16-bit mono · 재생 길이 > 0 확인. PNG/JPG: 아이콘 1024×1024 · 스플래시 720×1280 · 단추 256×256 RGBA.
- 스테이지 1~5: 색 수·큐 일치, 판 내부 배치, 같은 층 비겹침, 그리디 단조 풀이 **완전 풀이 가능** 확인.
- `GameData.*` · `hud.*` · `playfield.*` · `modals.*` · `sfx.*` · `store.*` · `main.*` 멤버 교차 참조, 시그널 선언/연결, **i18n ko/en 키 100% 일치**.
- ❌ 여전히 **불가능한 것(서버에 실행기 없음)**: 실제 Godot 렌더링 화면 확인, 물리 손맛, iOS 빌드/서명/업로드, 실기기 햅틱.

---

## 🧰 자주 쓰는 값 바꾸기 (빠른 메모)

| 바꾸고 싶은 것 | 위치 |
|---|---|
| 아이템 가격 (가위 60 · 구멍 40 · 되돌리기 35) | `scripts/GameData.gd` → `ITEM_COST` |
| 출석 7일 보상 | `scripts/GameData.gd` → `CHECKIN_REWARDS` |
| 일일 미션 목표·보상 | `scripts/GameData.gd` → `DAILY_MISSIONS` · `DAILY_BONUS` |
| 별점 규칙 | `scripts/GameData.gd` → `calc_stars()` |
| 상점 인앱 상품 ID·가격 | `scripts/StoreAdapter.gd` → `PRODUCTS` |
| 스테이지 배치 | `data/stages.json` (design 360×480 좌표) → `python3 tools/validate_project.py` 로 검증 |
| 상자 상단 여백·독 높이 등 HUD 비율 | `scripts/Hud.gd` 상단 상수 (`TRAY_BASE`, `TRAY_H`, `DOCK_H`, `BOX_H` …) |
| 저장 파일 | 실행 중: `user://save.json` (macOS: `~/Library/Application Support/Godot/app_userdata/Button Jam Stitched/save.json`) |

---

## 📜 라이선스 메모
- 폰트: MaruBuri · Cinzel Decorative · Playfair Display — SIL Open Font License 1.1 (`assets/fonts/OFL/`).
- 나머지 이미지·사운드·코드: STITCHED NO.0 / Button Jam: Stitched 프로젝트 자체 제작물(이 폴더에서 파생·생성).
