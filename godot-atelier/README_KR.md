# 🧸 Plushie Atelier (STITCHED NO.0) — Godot 4.8 프로젝트

> **맥북 실행 3줄 가이드**
>
> 1. GitHub Desktop에서 `Fetch origin` (저장소 `erica36622-max/nyang-musou`)
> 2. Godot 4 → **Import** → `nyang-musou/godot-atelier/project.godot` 선택
> 3. **▶ (F5)** 실행 — 타이틀 → 로비 → 스테이지(Button Jam: Stitched 내장)

---

## 무엇을 만들었나

기존 `godot-button-jam` 의 Python 도형·네온 UI·9-slice 글자 압착·찢어지는 효과음을 전부 버리고,
**실제 《Plushie Atelier》 아트 방향(짙은 월넛 + 버건디 퀼팅 벨벳 + 앤틱 황동 + 촛불 + Odd & Zero)** 을
실사 마스터 에셋 그대로 Godot 4.8 프로젝트로 다시 세운 본편 기반 빌드입니다.

| 화면 | 스크립트 | 내용 |
|---|---|---|
| **타이틀** | `TitleView.gd` | `title_master_9x16.mp4` → 8fps 프레임 루프(32장, 540×960 JPG). 금빛 로고 + Odd & Zero, 촛불 글로우 호흡 트윈, 완성 이미지 벨벳 **"시작하기"**(`btn_start_wide.png` 3.27:1 비율 그대로, 560×171), 하단 `KO / EN` |
| **로비** | `LobbyView.gd` | `lobby_odd_ambient.mp4` → 8fps 루프(40장). 상단 재화 바(활동 단추·별 토큰·금실·가챠 티켓), 소리/우편/설정, 프로필 카드(`profile_card_frame.png` + `Lv.1 슬기`), 출석·미션, 중앙 **스테이지** 벨벳 버튼, 하단 6아이콘 독(돌보기·뽑기칸·상점·진열장·도감·순위표·공방 꾸미기) |
| **앤틱 상점** | `ShopView.gd` | `shop_bg` + 실제 아이템 아이콘 4종 + 월넛 카드, 완성 벨벳 버튼(`btn_burgundy_velvet.png`, 2.2:1). 별 토큰→활동 단추, 활동 단추→가챠 티켓/금실, 하루 1회 무료 보물 상자 |
| **돌보기** | `CareView.gd` | STITCHED NO.0 11종 중 해금된 인형을 ◀ ▶ 전환. 하트 5개(실제 `heart_full/empty`), 게이지(`gauge_track/fill`), 빗질(+10)·간식(+25)·진화실, 탭하면 쓰담쓰담(하트 버블·푸르르) |
| **나만의 홈** | `MyHomeView.gd` | `myhome_bg` + 실제 소품 누끼 5종(괘종시계·요정 전구·벽난로·축음기·방석&찻상) 토글(`toggle_on/off`). 켜진 소품 1개당 아늑함 +8% → 퍼즐 점수 보너스 |
| **진열장·도감** | `CodexView.gd` | 11종 벨벳 카드. 미해금은 `???` 실루엣, 해금은 누끼+이름+호감도 → 상세 팝업 → "돌보기로" |
| **뽑기칸** | `GachaView.gd` | 실제 격자무늬 보물 상자(신규 마스터 `IMG_1358` 누끼)와 제로 언박싱 상자(`3C7B77B0` 누끼). 열쇠 3개 또는 티켓 1장 → 흔들림 → 열림 → 새 인형/중복(별 토큰 +3) |
| **스테이지 (퍼즐)** | `PuzzleView.gd` · `PuzzleField.gd` · `PuzzleHud.gd` · `Board.gd` | **Button Jam: Stitched** 물리 퍼즐을 스테이지 버튼에 내장. 퍼즐 판에 **인형 노출 0%** |

### 내장 퍼즐 《Button Jam: Stitched》
- `RigidBody2D` 판(2+핀 고정 / 1핀 그네 / 0핀 토크 추락) · `Board.gd` 의 `_integrate_forces` 물리
- **뮤트 앤틱 팔레트**: 승인된 `v2_buttons_muted.png` 6종을 **원형 컷아웃 + 4개 바느질 구멍 투명 펀칭**해 256×256 RGBA 로 슬라이스 (`assets/puzzle/buttons/btn_<color>.png`). 네온 아님.
- **상자 3칸**: 딥 버건디 벨벳 / 슬레이트 / 세이지 / 샴페인 앰버(황동) / 라벤더 / 크림 펄 — 실제 아틀리에 사진(IMG_1385)의 퀼팅 벨벳·황동 필리그리 질감을 착색해 만든 패널 + 황동 테두리
- **판(plate) 24장**: 실제 마호가니/가죽 질감(oak·frame+황동 림), 실제 퀼팅 벨벳(velvet), 진주 양피지(acrylic) — `assets/puzzle/boards/`
- 실(Tension & Snip) · **황금 가위** 탭/스와이프 절단 · 임시 구멍 5~8칸 · 콤보 피버 보너스 흡입 · 되돌리기 스냅샷 · 3★ 별점 · 스테이지 5종(원작 데이터 그대로)
- 하단 도구 4종(`황금 가위` · `구멍 +1` · `되돌리기` · `로비로`): **완성 이미지 알약 버튼(비율 고정) + 아이콘 + 버튼 아래 라벨**. 글자가 프레임에 잘리는 9-slice 없음.
- 모달: 스테이지 선택(`popup_parchment.png`) / CLEAR(`popup_success.png`) / FAIL(`popup_fail.png`) — 전부 완성 이미지.

## 오디오 (`tools/gen_soft_sfx.py`)
기존의 찢어지고 "퍽퍽거리는" 합성음을 전면 교체.
- 24종 WAV (44.1 kHz · 16-bit mono): click, pluck, pop, clack, clack2, box_close, slide, ting, snip, wobble, fall, thud, fever, key, unbox, clear, fail, buy, pat, purr, brush, coin, page, chime
- **최대 피크 0.500 (<= 0.55 목표)** · 클리핑 샘플 0 · DC 오프셋 < 0.001 · 5–15ms 한(hann) 공격 + 지수 릴리즈 · 2차 버터워스 저역통과(나무/클릭 <= 3.0 kHz, 차임 <= 4.5 kHz)
- BGM: `assets/bgm/bgm_atelier_waltz.mp3` (실제 아틀리에 왈츠), 설정에서 음소거 가능

## 기술 규칙
- `720×1280` 세로 · `canvas_items` + `keep` (논리 해상도 항상 720×1280) · `gl_compatibility` · Godot 4.8
- 오토로드: `GameData`(세이브·i18n·재화·돌보기·홈·뽑기) · `Sfx` · `StoreAdapter`(테스트 모드)
- **StyleBoxTexture(9-slice) 0개** — 모든 버튼은 완성 이미지 `TextureButton`(고정 비율) + 별도 `Label`
- 주요 버튼 높이 127~171px, 보조 57~81px. 라벨 `autowrap_mode = OFF`, `outline_size` 2~5
- `GameData` 함수는 항상 `GameData.` 접두사로 호출 (기존 `Modals.gd:325` 식 누락 0건)
- 세이브: `user://atelier_save.json`

## 검증 (Godot 실행기 없는 서버 기준 — 정적 검증 + 실에셋 합성 목업)
```
python3 tools/validate_project.py   # 1,580+ checks → ALL CHECKS PASSED (0 errors, 0 warnings)
gdparse scripts/*.gd                # gdtoolkit 파서: 전 .gd 통과 (0 syntax error)
gdlint  scripts/*.gd                # 실질 오류 0 (남은 건 줄 길이 스타일 경고뿐)
python3 tools/gen_soft_sfx.py       # 24 sounds, max peak 0.500, clipped 0
python3 tools/render_previews.py    # ../godot-atelier-previews/*.png
```
- `validate_project.py`: 스테이지 논리 · 모든 `res://` 경로(리터럴+동적 패턴) 실물 존재 · PNG/JPG 유효 · WAV 피크/클리핑/DC/샘플레이트 · GDScript 들여쓰기/괄호/`:= null`/중복 함수 · `GameData.` 누락 호출 0 · `GameData.*` 멤버 실존 · i18n ko/en 키 완전 일치 · `view.call` 대상 메서드 실존 · `StyleBoxTexture` 금지
- **한계**: 이 서버엔 Godot 바이너리가 없어 실제 런타임 스크린샷은 없습니다. 위 목업은 GDScript 와 같은 좌표·같은 텍스처·같은 폰트로 PIL 이 합성한 **레이아웃 검수용** 이미지입니다.
- 미리보기: `products/plushie-atelier/godot-atelier-previews/preview_all_screens.png`, `preview_buttons_cutout.png`, `preview_title_check.png`, `preview_lobby_check.png`, `preview_puzzle_check.png`, `preview_stage_select.png`, `preview_clear_modal.png`, `preview_shop_check.png`, `preview_care_check.png`, `preview_myhome_check.png`, `preview_codex_check.png`, `preview_gacha_check.png`

## 폴더
```
godot-atelier/
  project.godot  scenes/Main.tscn  README_KR.md
  scripts/  GameData Sfx StoreAdapter Ui FrameAnim Main
            TitleView LobbyView ShopView CareView MyHomeView CodexView GachaView
            PuzzleView PuzzleField PuzzleHud Board
  data/     stages.json (스테이지 5)  chars_meta.json (STITCHED NO.0 11종)
  assets/   title/frames  lobby/frames  chars  ui  puzzle/{buttons,boards}  home  shop  boxes  bg  fx  sfx  bgm  fonts
  tools/    build_assets.py  gen_soft_sfx.py  validate_project.py  render_previews.py
```

## 다시 빌드하기 (선택)
마스터 원본(첨부 2026-12-30 · `products/plushie-atelier/assets/`)이 있는 서버에서:
```
python3 tools/build_assets.py && python3 tools/gen_soft_sfx.py && python3 tools/validate_project.py
```

---

## 2026-12-30 긴급 수정 (실기기 스크린샷 피드백 반영)

### 1) 치명 버그 — 스테이지 소프트락 (판이 안 떨어짐) ✅ 수정
- **증상**: 핀을 다 뽑은 판(핀 0개)이 제자리에 그대로 떠 있어 가려진 단추를 영영 못 뽑음 → 상자 2칸이 남은 채 진행 불가.
- **원인**: Godot 4.8 에서 `custom_integrator = true` 로 두고 `_integrate_forces` 안에서 `state.linear_velocity`/`state.transform` 을 바꿔도 본체에 반영되지 않음(속도만 0.996씩 감소, 위치 변화 0).
- **수정**: `Board.gd` — 엔진 적분을 끄고(freeze 고정) `_physics_process` 에서 직접 적분. 2+핀 고정 / 1핀은 핀을 축으로 진자 스윙(중력 토크·감쇠) / 0핀은 중력 가속 + 초기 각속도로 추락. `tools/validate_project.py` 에 **스테이지 불변식** 추가(단추 수 == 3 × queue, 색별 단추 수 == 3 × queue 횟수, 모든 단추가 판 사각형 안, 실 끝점 존재, 판마다 단추 ≥1).
- Godot 4.8.0 headless 자동 플레이로 **5개 스테이지 전부 클리어** 확인.

### 2) 가독성 · UI
- **한글 폰트 교체**: MaruBuri(얇은 세리프) → **Pretendard Variable**(wght 700/800, `assets/fonts/PretendardVariable.woff2`). `project.godot [gui]` 에 폰트 오버샘플링·그레이 AA·라이트 힌팅·서브픽셀 설정 추가.
- **모든 팝업 공통 규칙**: 금빛 배너 명판 **안** 정중앙 제목(짙은 에스프레소 `#2E1B11` + 크림 하이라이트), 닫기 X 는 **오른쪽 위 모서리**(`Ui.popup_close`). 양피지 프레임은 원화 모서리의 금빛 X 로제트 위에 투명 터치 영역만.
  - 스테이지 선택: 제목 배너 안, 잠긴 줄은 짙은 에스프레소/세피아 글씨, 하단 조작 힌트 2줄이 리본 안(512px)에 꼭 맞음, 닫기 X 위치 정리.
  - 도감 상세: 제목 배너 안, 닫기가 "돌보기로" 버튼과 겹치지 않게 우상단으로, 등급 배지 추가.
  - 설정·출석·순위표·우편함·CLEAR·FAIL 전부 같은 규칙.
- **퍼즐 HUD**: 상자 라벨 `#FFF7E8` + `#1F120C` 외곽선, 완료 상자 문구 짙은 에스프레소, 배경 어둠 0.30→0.12(따뜻한 톤).
- **판 재질**: velvet 판의 퀼팅 쿠션(빨간 소파 방석처럼 보임) 폐기 → 납작한 버건디 매트 원단 + 금실 점선 박음질(`tools/build_assets.py`).
- **되돌리기 아이콘**: 평면 화살표 → 앤틱 금장 메달리온(`assets/ui/icon_undo_ornate.png`, 이미지 생성 후 누끼).
- **로비**: 프로필 카드 글씨 3줄로 정리(카드 안), 설정·우편 아이콘 뒤 어두운 원형 그림자, 하단 독 라벨 20px + 외곽선, `STAGE` 자막 제거, 재화 바 아이콘–숫자 간격/외곽선, 우편 아이콘에 선물 알림 하트 점.
- **상점**: 하단 밝은 금장 배너에 짙은 에스프레소 한 줄, 카드 설명·푸터 짧게 정리, 재화 안내.
- **뽑기칸**: 빈 오픈 상자 신규 생성(`assets/ui/box_empty_open.png`, 인형 없음) + 뽑힌 인형만 안에 배치, 3박자 두근두근(점점 빠르고 크게, 등급 색 빛이 틈에서), 섬광 → 빈 상자 + 인형 스프링 팝, 등급 배지(NORMAL/RARE/SECRET·확률), 텍스트/버튼 겹침 0. 뽑기 확률은 등급 가중치(64/30/6)로 실제 반영.
- **돌보기**: 아이들 호흡(둥실·숨쉬기·기울임) 상시 재생, 쓰다듬기·빗질·간식 반응. **오드는 실제 6프레임 스트립**(`assets/care/care_*_strip.png`) 재생, 다른 인형은 스쿼시&스트레치. **진화실** 버튼 → 실제 패널(1·4·7단계, 오드는 진화 스킨 `assets/evo/odd_s2.png`·`odd_s3.png`, 해금 시 돌보기 그림이 자동으로 바뀜).
- **나만의 홈**: 소품 누끼 정리(반투명 가장자리 색 번짐·미세 잔점 제거), 실제 방 원근에 맞춘 좌표 + 바닥 접지 그림자.
- **우편함(신규)**: 오픈 기념 선물(가챠 티켓 1장 + 활동 단추 100개, 1회, 받기 전 로비 우편 아이콘에 빨간 하트 점) + 재화 한눈에(단추·별 토큰·금실·티켓).
- **순위표(신규)**: 내 스테이지 최고 기록 합으로 순위 표시.

### 3) 사운드 (`tools/gen_soft_sfx.py`)
- `click`·`tap`·`btn`·`ui`·`pluck`·`pop`·`clack`·`clack2` 재설계 — 40~85ms, 900~1400Hz 기본음 + 은은한 2·3배음, 560Hz 이하 먹먹함 제거, 피크 ≤ 0.45, 27종 WAV.

### 4) 이번 수정의 실제 검증 (Godot 4.8.stable headless)
- `Godot_v4.8-stable_linux.x86_64 --headless --import` → 스크립트/리소스 오류 0
- 전 화면·전 모달 순회 스모크(설정·출석·우편·순위표·상점·돌보기·진화실·뽑기 두근두근→공개·도감 상세·홈·스테이지 선택·CLEAR·FAIL) → 런타임 오류 0
- 5개 스테이지 자동 플레이 → 전부 clear (3★)
- `python3 tools/validate_project.py` → 0 errors, 0 warnings · `gdparse scripts/*.gd` 전부 통과
