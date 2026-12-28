# Plushie Atelier — 오디오 v2 라이선스·제작 기록 (`audio_v2_license.md`)

> 갱신: 2026-12-29 (KST) · 병렬 작업 「🎶 Plushie Atelier 타이틀 BGM·찰진 SFX v2」
> 대상: `assets/audio/bgm_title_musicbox.wav` (+ `.mp3`) · `assets/audio/sfx_v2/*.wav` (11종)
> 빌드 스크립트: `src/build_audio_v2.py` · 검증: `python3 src/build_audio_v2.py --verify`
> 기존 v1 패키지(`assets/audio/bgm/*`, `assets/audio/sfx/*`, `src/build_audio.py`, `audio_license.md`)는 **손대지 않았다**.

---

## 1. 한눈에 — AI 생성 vs 프로시저럴 합성 (정직 표기)

| 구분 | 파일 | 생성 방식 | 한 줄 요약 |
|---|---|---|---|
| **타이틀 BGM 1곡** | `assets/audio/bgm_title_musicbox.wav` (+ `.mp3` 편의 사본) | **AI 음악 생성** (media-generation `music` 명령) + Python 후처리 | 오르골·하프·첼레스타 58.896초 연주곡 원본 → 앞뒤 무음 트리밍·equal-power 루프 크로스페이드·정규화한 **55.713초 루프** |
| **SFX v2 11종** | `assets/audio/sfx_v2/sfx_*.wav` | **AI 미사용 · Python(numpy/scipy) 프로시저럴 물리 기반 + FM 합성** | FM 벨·오르골 빗살·Karplus-Strong 하프·저역 펀치 처프·tanh 포화·고역 스파클 핑·합성 잔향 IR. 샘플·녹음·외부 음원 0 |

- **SFX v2에는 AI가 전혀 쓰이지 않았다.** 사람 목소리·녹음·저작권 있는 샘플·루프 라이브러리가 하나도 들어 있지 않으며, 모두 이 저장소의 `src/build_audio_v2.py` 코드가 합성한 순수 계산 음원이다.
- 타이틀 BGM만 AI 생성물이다. 음악의 작곡·연주·음색 자체는 AI가 만들었고, 스크립트는 **음을 합성하지 않고 후처리만** 한다.

### 1.1 타이틀 BGM 원본 (AI 생성 그대로, 무가공)

| 항목 | 값 |
|---|---|
| 원본 파일 | `downloads/plushie_atelier_bgm_title_ai_raw_source.mp3` (워크스페이스 루트 기준) |
| 크기·해시 | 1,421,312 B · SHA-256 앞 16자리 `5fd2e77f7d6c229d` |
| 포맷 | MP3 48 kHz 스테레오 · 192 kbps · **58.896초** |
| 피크 / RMS | −0.60 dBFS / −16.66 dBFS (클리핑 0) |
| 가사 | **없음 (연주곡)** — 요청문에 "Instrumental only, no vocals" 명시, `music` 반환에 `lyrics` 필드 없음, 반환 `seconds: 59` |
| 생성 도구 | `media-generation` 스킬의 `music "<prompt>" --out <path>` (1회 호출) |
| 실측 음악 특성 | 템포 **79.5 BPM · 3/4 왈츠**(온셋 자기상관 최강 지연 0.755초) · 조성 중심 **F 메이저 계열**(F·G·A♯·C·D) |
| 보관 위치 | 경로 화이트리스트(아래 §5)에 따라 원본은 `downloads/`에 두었다. `assets/audio/bgm/`으로 옮기는 것은 선택 사항이며, 스크립트는 `downloads/…` → `assets/audio/bgm/bgm_title_musicbox_ai_raw_source.mp3` 순으로 자동 탐색한다. |

**생성 요청문(원문):**

> Instrumental only, no vocals, no lyrics. A 60-second title screen theme for a gothic-cute antique doll atelier puzzle game. Sparkling music box melody over warm gentle harp arpeggios and celesta bells, soft string pad, delicate waltz lilt, whimsical, mysterious yet cute and cozy fairy-tale antique doll workshop mood, bright with a touch of wonder, mid tempo, clean loopable ending. Exactly 60 seconds.

### 1.2 BGM 후처리 내역 (스크립트가 한 일 — 음악은 합성하지 않음)

1. ffmpeg로 48 kHz MP3 → **44.1 kHz 스테레오 float**로 디코딩.
2. **앞무음 트림**: 1 ms RMS 프레임에서 첫 가청 프레임(−70 dBFS) 직전(−1.5 ms 가드)까지 **0.159초** 제거.
3. **뒤무음 트림**: 마지막 가청 프레임(−62 dBFS) + 0.10초 = **58.136초** 지점에서 자름. (트림 후 길이 57.977초)
4. **심리스 루프 크로스페이드**: 실측 템포 기준 **1마디 = 3박 = 2.264초**를 겹침 길이 N으로 잡고, 곡 꼬리 `a[L−N … L]`을 곡 앞머리 `a[0 … N]`에 **equal-power(sin/cos) 커브**로 겹쳤다.
   - `out = a[0 … L−N]`, `out[0:N] = a[0:N]·sin(½πu) + a[L−N:L]·cos(½πu)`
   - 따라서 `out[-1] = a[L−N−1] → out[0] = a[L−N]` 로 **원음 파형이 그대로 연속**된다(컷·클릭 없음).
   - 결과 루프 길이 = 57.977 − 2.264 = **55.713초**.
5. 피크를 **−1.00 dBFS**로 정규화(클리핑 0), 16-bit PCM WAV 저장 → 같은 WAV를 `libmp3lame 192 kbps`로 재인코딩해 `.mp3` 편의 사본 생성.

**루프 이음새 실측**

| 항목 | 값 | 해석 |
|---|---:|---|
| 루프 경계 파형 스텝 `max‖out[0]−out[-1]‖` | **−62.06 dBFS** | 인접 샘플 수준(정수 16-bit 약 1–2 LSB) |
| 경계 스텝 ÷ 직전 50 ms 인접 샘플 스텝 RMS | **−1.97 dB** | 경계 스텝이 local 스텝 RMS보다 오히려 작음 → 점프 없음 |
| 끝 100 ms RMS / 첫 100 ms RMS | −41.5 dBFS / −43.2 dBFS | 레벨 연속(차 1.7 dB) |
| 루프 시작 직후 흐름 | −43 → −49 dB(약 0.4초) → −38 → −26 dB(약 1.9초) → −14 dB | 원곡 앞머리의 조용한 도입부(숨 고르기)가 자연스럽게 살아나고 첫 주제가 들어온다 |
| 루프 종료 직전 흐름 | −19 → −22 → −29 → −35 → −41 dB | 원곡 마지막 화음의 자연 감쇠가 앞머리로 이어진다 |

**루프 사용 메타**

| 항목 | 값 |
|---|---|
| loop | `true` (무한 반복) |
| loopStart / loopEnd | `0` / 파일 끝(전체 55.713초 구간, 별도 루프 포인트 없음) |
| 파일 자체 페이드 | 없음(루프용). 게임에서 정지·전환 시 0.3~0.5초 페이드 권장 |
| 재생 권장 | Web Audio `decodeAudioData()` → `AudioBufferSourceNode.loop = true` (**WAV 사용 — 샘플 단위 무갭**) |
| `.mp3` 주의 | 편의 사본(192 kbps, 1.31 MB). MP3 인코더 지연/패딩 때문에 `<audio loop>`에서 미세한 갭이 생길 수 있음 → 루프는 **WAV** 사용 |
| 타이틀 BGM 권장 게인 | 0.45~0.55 (RMS −16.84 dBFS 기준). 클리어 팡파르·시크릿 리빌 시 −6 dB 덕킹(0.2~0.3초 램프) 후 복귀 |

---

## 2. 파일 인벤토리 · 실측 검증표

모든 WAV는 **44.1 kHz / 16-bit PCM / 스테레오**, TPDF 디더, **클리핑 0**. 수치는 `python3 src/build_audio_v2.py --verify` 실측값(2026-12-29).

### 2.1 타이틀 BGM (`assets/audio/`)

| 파일 | 방식 | 길이(s) | 피크 dBFS | RMS dBFS | 클립 | 크기 | SHA-256 앞 16 |
|---|---|---:|---:|---:|---:|---:|---|
| `bgm_title_musicbox.wav` ← **루프 마스터** | AI 생성 + 후처리 | 55.713 | **−1.00** | −16.84 | 0 | 9,827,788 B (9,597.4 KB) | `0968c99eabba61d2` |
| `bgm_title_musicbox.mp3` (편의 사본) | 위 WAV 192 kbps 재인코딩 | 55.713 | −1.29 | −17.10 | 0 | 1,338,557 B (1,307.2 KB) | `0a76f448cd679d16` |

### 2.2 SFX v2 (`assets/audio/sfx_v2/`) — 전부 Python 합성 (AI 0%)

| 파일 | 용도 | 길이(s) | 피크 dBFS | RMS dBFS | 클립 | 앞/뒤 무음(ms) | 피크 도달(ms) | 스펙트럼 무게중심 | 4–16 kHz 에너지 | 크기 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `sfx_btn_tap_crisp.wav` | 버튼 탭 | 0.118 | −2.00 | −19.56 | 0 | 0.0 / 9.1 | 5.5 | 2,495 Hz | 18.5 % | 20,860 B |
| `sfx_match_pop_punch.wav` | 퍼즐 매치 | 0.280 | −1.50 | −17.39 | 0 | 0.0 / 2.9 | 51.2 | 4,598 Hz | **49.7 %** | 49,436 B |
| `sfx_combo_sparkle_1.wav` | 1콤보 | 0.850 | −1.80 | −19.25 | 0 | 0.0 / 9.8 | 102.3 | 2,598 Hz | 22.1 % | 149,984 B |
| `sfx_combo_sparkle_2.wav` | 2콤보 | 1.000 | −1.60 | −19.19 | 0 | 0.0 / 14.4 | 127.5 | 3,002 Hz | 29.2 % | 176,444 B |
| `sfx_combo_sparkle_3.wav` | 3콤보+ | 1.350 | −1.50 | −19.18 | 0 | 0.0 / 11.9 | 191.5 | 4,601 Hz | 32.9 % | 238,184 B |
| `sfx_stage_clear_fanfare.wav` | 스테이지 클리어 | 3.050 | −1.50 | −22.21 | 0 | 0.0 / 21.2 | 1,115.0 | 2,966 Hz | 23.4 % | 538,064 B |
| `sfx_gacha_pull_start.wav` | 뽑기 시작 | 0.700 | −1.80 | −15.27 | 0 | 0.0 / 0.7 | 653.6 | 5,837 Hz | 54.4 % | 123,524 B |
| `sfx_gacha_drumroll.wav` | 뽑기 드럼롤 | 1.600 | −2.00 | −18.53 | 0 | 0.0 / 1.4 | 1,327.3 | 2,137 Hz | 19.2 % | 282,284 B |
| `sfx_gacha_secret_reveal.wav` | 시크릿 리빌 | 2.600 | −1.50 | −20.77 | 0 | 0.1 / 18.5 | 528.5 | 4,515 Hz | 44.2 % | 458,684 B |
| `sfx_mail_claim.wav` | 우편함 보상 수령 | 0.900 | −1.80 | −18.91 | 0 | 0.0 / 14.4 | 84.2 | 2,997 Hz | 20.3 % | 158,804 B |
| `sfx_pet_giggle.wav` | 인형 쓰다듬기 | 0.450 | −2.20 | −16.48 | 0 | 0.0 / 5.1 | 87.3 | 2,084 Hz | 10.7 % | 79,424 B |

> "피크 도달(ms)"은 파일 전체에서 진폭 최대 지점의 시각이다. 차임·아르페지오처럼 음이 이어 붙는 소리는 마지막 음에서 피크가 오므로(예: 2콤보 127 ms) 크게 보이는 것이 정상이며, 첫 타격은 0–5 ms 안에 이미 소리가 시작된다.

**SHA-256 앞 16자리 (재빌드 동일성 확인용)**

| 파일 | 해시 |
|---|---|
| `sfx_btn_tap_crisp.wav` | `6e76acb0a6ce282e` |
| `sfx_match_pop_punch.wav` | `72419188f2f9a065` |
| `sfx_combo_sparkle_1.wav` | `0b3894fe9ff64faa` |
| `sfx_combo_sparkle_2.wav` | `1e9ef2802ea3197f` |
| `sfx_combo_sparkle_3.wav` | `18ee5905b3f0f5d1` |
| `sfx_stage_clear_fanfare.wav` | `26d46303751f93f2` |
| `sfx_gacha_pull_start.wav` | `384854e040226a0d` |
| `sfx_gacha_drumroll.wav` | `deb8133f4b6fd5cc` |
| `sfx_gacha_secret_reveal.wav` | `1e8aa00dd2adea2c` |
| `sfx_mail_claim.wav` | `344ec228b1e23270` |
| `sfx_pet_giggle.wav` | `5aa04c416ef26cf4` |

---

## 3. SFX v2 설계 노트 (왜 v1보다 "찰지는지")

사용자 피드백: **"콤보나 맞출때 효과음 너무 밋밋"**. v2는 모든 타격음에 아래 4겹을 기본으로 깔았다.

1. **저역 펀치 처프 + tanh 포화** — 230→70 Hz 급강하 사인을 `tanh(1.9x)`로 눌러 배음을 채운 "톡" (쫀득함).
2. **밴드패스 노이즈 트랜지언트** — 1.9~13 kHz를 0.12~4 ms 감쇠로 때리는 "펀치" 클릭 (시원함).
3. **FM 벨/글로켄슈필 + 오르골 빗살** — 비조화 바 파셜(2.756·5.404·8.933배)과 강성 파셜(6.27·11.3배)로 영롱한 배음 (화려함).
4. **스테레오 랜덤 패닝 고역 스파클 핑** — 4.2~15.5 kHz 미세 핑 수십 개를 좌우로 흩뿌린 "반짝이는 고역 하모닉" (스파클). 합성 잔향 IR(스테레오)을 더해 공간감을 준다.

| # | 파일 | 타임라인 설계 | 사용 기법 |
|---|---|---|---|
| 1 | `sfx_btn_tap_crisp` | 0 ms: 210→440 Hz 팝 + 나무 모달(420·760·1250·2050·3150·4600 Hz) + 황동 클릭(3650·5260·7390·9650·12350 Hz) + 2.4–13 kHz 트랜지언트 → tanh → 5.2–15 kHz 공기층. 60 ms 안에 −50 dB 이하로 감쇠. | 모달 공명 · 처프 · tanh · 노이즈 틱 |
| 2 | `sfx_match_pop_punch` | 0 ms: 230→70 Hz 펀치 + 56 Hz 서브 + 540 Hz 탄력 보잉(30 Hz 흔들림) + 1.9–10 kHz 펀치 노이즈 + 유리 스파클 핑 8개(3136→12455 Hz, 0–40 ms 간격) → tanh → 스파클 공기층. | 펀치 처프 · 탄력 FM 보잉 · 유리 핑 |
| 3 | `sfx_combo_sparkle_1` | C5(523.25) → E5(659.25) → G5(783.99), 48 ms 간격 상승. 각 음마다 FM 벨 + 한 옥타브 위 배음층 + 오르골 빗살, 135·185 ms에 G6·C7 스파클 핑. | FM 벨 · 옥타브 배음 · 오르골 빗살 · 스파클 구름 26개 |
| 4 | `sfx_combo_sparkle_2` | D5(587.33) → F#5(739.99) → A5(880) → D6(1174.66), 40 ms 간격. D4·F#4 하프 플럭 저음 지지, 165·215 ms에 A6·D7 핑. | 위 + Karplus-Strong 하프 |
| 5 | `sfx_combo_sparkle_3` | E5 → G#5 → B5 → E6 → G#6, 34 ms 간격 아르페지오. **165 ms 황금 폭발**(저역 펀치 + 2.5–12 kHz 버스트 + 글로켄슈필 5음 화음) → 440 ms부터 내려오는 황금 캐스케이드 → 스파클 64개. | FM 벨 · 글로켄슈필 · 펀치 · 스파클 |
| 6 | `sfx_stage_clear_fanfare` | 0–0.56 s 가속 태엽 틱(황동 톱니, 80→30 ms 간격, 크레셴도) → 0.56–0.74 s 스프링 즈윕(260→2100 Hz) → 0.56–1.16 s 하프 글리산도 C4→C7 → 0.74/0.86/0.98 s 벨 3연타(C·E·G) → **1.10 s 메인 화음**(글로켄슈필 C 메이저 6음 + 오르골 5음 + 황동 종 2개 + 58 Hz 펀치) → 1.26–2.10 s 잔향 반짝임 핑 8개 + 스파클 80개. 실측 16구간 포락선 −37→−16 dB(히트)→−46 dB. | 태엽 모달 · 글리산도 · FM 벨 · 글로켄슈필 · 스파클 |
| 7 | `sfx_gacha_pull_start` | 0 ms 황동 걸쇠 찰칵(2180–8750 Hz 모달 + 노이즈 + 150 Hz thunk) → 42 ms 두 번째 텅 → 75–700 ms 기대감 상승: 240→1900 Hz 지수 스윕 + 가속 트레몰로(7→26 Hz) + 2.2–12 kHz 라이저 + 상승 트윙클 6개(가속). | 모달 · 지수 스윕 · 트레몰로 · 라이저 |
| 8 | `sfx_gacha_drumroll` | 두드림 간격 118→43 ms로 가속, 크레셴도. 각 타격 = 저역 thump + 나무/종이 상자 모달(178·286·430·680 Hz) + 슬랩 노이즈. 아래에 110→147 Hz 상승 현악 패드 + 가속 트레몰로(5→17 Hz) + 고역 심머 라이저 + 55 Hz 저역 스웰. 실측 포락선 −26→−15 dB. | 가속 타격열 · 상승 패드 · 트레몰로 |
| 9 | `sfx_gacha_secret_reveal` | 0 ms 깊은 임팩트(176→46 Hz) + **깊은 화음 패드**(C2·C3·G3·C4·E4·G4) → 35–440 ms 하프 글리산도 C4→C7 (18음) → **500 ms 리빌 히트**: 글로켄슈필 C 메이저 7음 + 황동 종 2개(C6·G6) + 52 Hz 펀치 → 0.68–1.86 s 잔향 반짝이는 종 핑 9개 + 스파클 165개(스테레오). | KS 하프 글리산도 · FM 벨 · 황동 종 · 스파클 |
| 10 | `sfx_mail_claim` | 0 ms 코인 "딩"(B5 987.77) → 72 ms 코인 "동"(E6 1318.51) + 황동 종 E6 → 145–270 ms 짤랑 핑 4개(2637→5274 Hz) → 스파클 26개. | FM 벨 · 오르골 빗살 · 황동 종 · 스파클 |
| 11 | `sfx_pet_giggle` | 0 ms E6 → 85 ms A6 귀여운 딩동(짧은 τ 0.11 s) → 155/205/250 ms 상승 부블 3연발(880→1175→1568 Hz, 35 % 처프) → 짤랑 방울 4개 → 270→150 Hz 작은 "포프". | FM 벨 · 처프 부블 · 스파클 핑 |

---

## 4. 라이선스 · 상업적 사용

- **타이틀 BGM**: 이 프로젝트를 위해 **media-generation `music` 명령으로 새로 생성**한 오리지널 연주곡. 외부 상용 음원·저작권 있는 멜로디·샘플을 사용하지 않았다. 게임 및 프로젝트 홍보물에 무제한 사용 가능, 출처 표기 의무 없음, 이 저장소와 함께 재배포 가능.
- **SFX v2 11종**: 100 % 이 저장소의 `src/build_audio_v2.py` 코드로 합성한 계산 음원. 제3자 샘플·녹음·라이브러리 0, AI 0. 상업적 사용·수정·배포 제한 없음, 출처 표기 의무 없음.
- 음원이 아닌 **재료**(사인파, 노이즈, 수학적 공명 모델)만 사용했으므로 별도 권리자에게 허락을 구할 대상이 없다.

---

## 5. 경로 경계 (병렬 작업 충돌 방지)

이 작업이 **쓰기**한 경로는 아래뿐이다(계획서 화이트리스트 준수):

- `assets/audio/bgm_title_musicbox.wav`, `assets/audio/bgm_title_musicbox.mp3`
- `assets/audio/sfx_v2/*.wav` (11종)
- `src/build_audio_v2.py`
- `assets/licenses/audio_v2_license.md` (이 문서)
- `downloads/plushie_atelier_bgm_title_ai_raw_source.mp3` (AI 원본 — 워크스페이스 공용 다운로드 폴더)

기존 `assets/audio/bgm/`, `assets/audio/sfx/`, `src/build_audio.py`, `assets/licenses/audio_license.md`(v1)는 수정하지 않았다.

---

## 6. 재빌드 · 검증 명령

```bash
cd products/plushie-atelier
python3 src/build_audio_v2.py            # BGM 후처리 + SFX 11종 빌드 + 검증 표 (실패 시 exit 1)
python3 src/build_audio_v2.py --verify   # 기존 산출물만 검증
python3 src/build_audio_v2.py --bgm      # BGM만
python3 src/build_audio_v2.py --sfx      # SFX만
```

- 검증 항목: 파일 존재, 44.1 kHz / 2ch / 16-bit, 클리핑 0, BGM 피크 −1.0 dBFS ±0.15, BGM 길이 50–65초, SFX 피크 −2.5~−1.5 dBFS, SFX 길이 목표 ±0.02초, 앞무음 20 ms 이하, mp3 길이 = WAV 길이.
- 전부 결정적(고정 시드)이라 재빌드하면 같은 파일이 나온다(MP3 인코더 버전이 같을 때 해시 동일).
- 의존: `numpy`, `scipy`, `ffmpeg`(디코딩·MP3 인코딩), AI 원본 `downloads/plushie_atelier_bgm_title_ai_raw_source.mp3`.
