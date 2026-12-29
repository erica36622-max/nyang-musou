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
