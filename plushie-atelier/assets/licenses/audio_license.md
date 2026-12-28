# Plushie Atelier — 오디오 라이선스·제작 기록 (`audio_license.md`)

> 갱신: 2026-12-29 (KST) · 병렬 작업 C (오디오 패키지)
> 대상: `assets/audio/bgm/*`, `assets/audio/sfx/*` · 빌드 스크립트: `src/build_audio.py`
> 규칙 근거: 마스터 규칙 15(사운드 분위기)·50(공간감·디테일)·51(믹싱)·52(캐릭터 고유 사운드)·75(인형 상자 개봉 사운드)

---

## 1. 한눈에 — AI 생성 vs 프로시저럴 합성 (정직 표기)

| 구분 | 파일 | 생성 방식 | 한 줄 요약 |
|---|---|---|---|
| **BGM 1곡** | `bgm/bgm_atelier_waltz.wav` (+ `.mp3`) | **AI 음악 생성** (media-generation `music` 명령) + Python 후처리 | 오르골·첼레스타·피치카토 왈츠 72.0초 원본 → 앞무음 순환 제거·루프 경계 연속화·정규화한 70.356초 루프 |
| **SFX 15종** | `sfx/sfx_*.wav` | **AI 미사용 · Python(numpy/scipy) 프로시저럴 물리 기반 합성** | 모달 공명 + 글라이드 사인 + 밴드패스 노이즈 + 합성 잔향 IR 컨볼루션. 샘플·녹음·외부 음원 0 |

- BGM만 AI 생성물이고, **SFX에는 AI가 전혀 쓰이지 않았다**. SFX 파일에는 사람 목소리·녹음·저작권 있는 샘플·루프 라이브러리가 **하나도 들어 있지 않다**(모두 이 저장소의 `src/build_audio.py` 코드로 합성).
- BGM 원본(AI 생성 그대로, 손대지 않은 소스): `bgm/bgm_atelier_waltz_ai_raw_source.mp3`
  - 72.000초 · 48 kHz 스테레오 · 192 kbps MP3 · 1,735,808 B · **가사 없음(연주곡: 요청문에 "Instrumental only, no vocals")**
  - 생성 도구: `media-generation` 스킬의 `music --prompt ... --out ...` (1회 호출, 결과 `seconds: 72`, `lyrics` 필드 없음 = 보컬 없음)
  - 생성 요청문(원문): *"Instrumental only, no vocals. A whimsical gothic-cute music box waltz for a cozy antique plush doll atelier at twilight. Instruments: music box (main melody), celesta, pizzicato strings, soft glockenspiel, a gentle glint of harpsichord, very soft bowed cello pad. 3/4 waltz time, around 84 BPM, key of A minor with warm major lifts. Mood: slightly eerie, mysterious, but warm, sweet and adorable — Victorian toy workshop, candlelight, velvet ribbons and brass buttons. No horror, no screaming, no heavy drums, no jump scares, no dark drone. Keep it light, delicate, charming and loop-friendly (clean musical phrase ending). Around 75 seconds long."*
  - 실측 템포: 약 80 BPM(박 0.75초), 3/4 박자, A 마이너 계열 · 피크 −0.66 dBFS(원본) · RMS −16.5 dBFS
  - 이 원본 파일은 **게임에서 직접 쓰지 않는다**(가공 전 증빙·재빌드용 보관).

---

## 2. 파일 인벤토리 · 실측 검증표

모두 **44.1 kHz / 16-bit PCM / 스테레오 WAV**, TPDF 디더 적용, **클리핑 0**. 검증: `python3 src/build_audio.py --verify` (ffmpeg/ffprobe + scipy `wavefile` 실측).

### BGM (`assets/audio/bgm/`)

| 파일 | 방식 | 길이(s) | 피크 dBFS | RMS dBFS | 클립 | 앞/뒤 무음(ms) | 크기 |
|---|---|---:|---:|---:|---:|---:|---:|
| `bgm_atelier_waltz.wav` ← **루프 마스터** | AI 생성 + 후처리 | 70.356 | −1.00 | −16.75 | 0 | 15.6 / 3.6 | 12.4 MB |
| `bgm_atelier_waltz.mp3` (편의 사본) | 위 WAV를 192 kbps 재인코딩 | 70.356 | −1.27 | −17.01 | 0 | 15.8 / 3.7 | 1.65 MB |
| `bgm_atelier_waltz_ai_raw_source.mp3` (원본) | AI 생성 원본, 무가공 | 72.000 | −0.66 | −16.50 | 0 | 600 / — | 1.74 MB |

**BGM 후처리 내역 (스크립트가 한 일 — 음악은 합성하지 않음):**
1. ffmpeg로 48 kHz MP3 → 44.1 kHz 스테레오 float로 디코딩.
2. 앞머리 무음 **0.636초**를 제거하고, 그와 같은 길이의 꼬리 감쇠 구간을 맨 앞으로 **순환 배치**하며 raised-cosine으로 감쇠.
   → 결과 루프는 70.356초. 마지막 샘플과 첫 샘플이 원음 그대로 이어짐(인접 샘플 스텝 **−87.8 dBFS**, int16 차이 1 LSB) — 클릭·컷 없음.
3. 피크를 **−1.00 dBFS**로 정규화(클리핑 0).
4. WAV 저장 → 같은 WAV를 `libmp3lame 192 kbps`로 mp3 사본 인코딩.
5. 루프 감상 흐름: 0.00초(꼬리 잔향 −64 dBFS에서 페이드) → 0.644초 첫 음 → 68.9초경 마지막 화음 → 70.0초까지 자연 감쇠 → 루프.
   (음악 본체 약 68.3초 + 자연 감쇠·숨 고르기 약 2초. 컷 없이 원곡의 마무리 코드가 자연스럽게 식은 뒤 처음으로 돌아간다.)

**루프 사용 메타**

| 항목 | 값 |
|---|---|
| loop | `true` (무한 반복) |
| loopStart / loopEnd | `0` / 파일 끝 (전체 구간) |
| 페이드 인/아웃 | 파일 자체에 불필요한 페이드 없음(루프용). 게임에서 정지·전환 시 0.3~0.5초 페이드 권장 |
| 재생 권장 | Web Audio `decodeAudioData()` → `AudioBufferSourceNode` `loop = true` (**WAV 사용 — 샘플 단위 완전 무갭**) |
| 주의 | `.mp3`는 편의 사본. MP3 인코더 지연/패딩 때문에 `<audio loop>` 등에서 미세한 갭이 생길 수 있음 → 루프는 **WAV** 사용 |
| BGM 채널 권장 게인 | 0.40~0.50 (RMS −16.75 dBFS 기준). 성공 화음·보상 팬파레 재생 시 **−6 dB 덕킹(0.2~0.3초 램프)** 후 복귀 (규칙 51) |

### SFX (`assets/audio/sfx/`) — 전부 Python 합성 (AI 0%)

| 파일 | 용도 | 주 소재 설계 | 길이(s) | 피크 dBFS | RMS dBFS | 클립 | 앞/뒤 무음(ms) | 크기 |
|---|---|---|---:|---:|---:|---:|---:|---:|
| `sfx_btn_wood.wav` | 나무/금속 버튼 클릭 (일반 UI 탭) | 나무 공명 430/780/1220/1900 Hz + 금속 틱 3.9k/5.4k + 1.4–6 kHz 노이즈 어택 | 0.272 | −3.00 | −22.33 | 0 | 0.0 / 10.3 | 47 KB |
| `sfx_btn_brass.wav` | 황동 버튼/잠금 클릭 | 2단: 황동 판스프링(2.05/3.32/4.88/6.26/7.9 kHz) → 48 ms 뒤 낮은 걸쇠 '톡'(520/980/1680 Hz) | 0.378 | −3.00 | −23.37 | 0 | 0.0 / 13.7 | 65 KB |
| `sfx_item_button.wav` | 단추 조각 이동/부딪힘 | 30 ms 미끄럼 노이즈 → 45 ms에 레진 단추 '톡'(880 Hz 피치 세틀 + 1660/2640/3900 Hz) | 0.286 | −3.00 | −22.58 | 0 | 1.6 / 13.4 | 49 KB |
| `sfx_item_cloth.wav` | 천/리본 부드러운 마찰음 | 3대역 노이즈(420–2600 / 3000–7800 / 110–520 Hz)+28 Hz 불규칙 플러터, 실크 스위시 살짝 | 0.608 | −3.00 | −19.66 | 0 | 2.0 / 15.1 | 105 KB |
| `sfx_item_crystal.wav` | 맑은 유리/크리스털 충돌음 | C7(2093 Hz) 비배음 파셜 6개(1·1.42·2.09·2.76·3.41·4.93×) + 3.5‰ 비팅, 13 ms 두 번째 접촉 | 1.147 | −3.00 | −21.55 | 0 | 0.1 / 13.2 | 198 KB |
| `sfx_item_bell.wav` | 작은 황동 종소리 | E6(1318.5 Hz) 벨 파셜(hum 0.5·prime 1·tierce 1.19·quint 1.5·nominal 2·2.53·3.01·4.1·5.4×) + 비팅 + 채굴 틱 | 1.731 | −3.00 | −23.61 | 0 | 0.0 / 14.1 | 298 KB |
| `sfx_item_scissors.wav` | 재봉사 가위 찰칵 | 62 ms 날 마찰 스윕 노이즈(3.2–11 kHz) → 맞닿는 순간 금속 링(3050/4720/6820/9150 Hz)+클릭 | 0.342 | −3.00 | −24.57 | 0 | 2.0 / 11.5 | 59 KB |
| `sfx_plush_land.wav` | 봉제인형 푹신한 착지음 | 132→62 Hz 글라이드 쿵 + 70–600 Hz 퍼프 + 0.7–2.2 kHz 바람 + 천 러스틀 테일 (고역 억제) | 0.511 | −3.00 | −19.84 | 0 | 0.2 / 12.4 | 88 KB |
| `sfx_match_chime.wav` | 퍼즐 성공 맑은 오르골 화음 | **A4·C5·E5·A5·E6 (A 마이너 토닉, 음정 고정)** 오르골 음색(기음+2·3배음+6.27× 팅 파셜+빗살 틱), 12 ms 스트럼 | 1.954 | −3.00 | −23.05 | 0 | 0.1 / 15.6 | 337 KB |
| `sfx_combo_up.wav` | 콤보 상승 아르페지오 | **A4→E5→A5→C6→E6→A6** 55 ms 간격 상승, 음량 점증 (음정 고정) | 1.808 | −3.00 | −20.76 | 0 | 0.1 / 20.1 | 312 KB |
| `sfx_fail_soft.wav` | 짧고 귀여운 실패 하강음 | **E5→C5→A4** 장난감 목소리(약간 처지는 3~6% 글라이드 + 2·3배음), 마지막에 작은 '푸' | 1.261 | −3.00 | −18.33 | 0 | 0.1 / 13.9 | 217 KB |
| `sfx_box_land.wav` | 인형 상자 착지 (묵직한 종이/나무) | 74→46 Hz 서브 쿵 + 나무 상자 모드(128/205/318/476/690 Hz) + 200–1700 Hz 종이 슬랩 + 지지직 종이 플러터 | 0.661 | −3.00 | −19.95 | 0 | 0.0 / 13.4 | 114 KB |
| `sfx_box_latch.wav` | 황동 잠금장치 해제 | 2단 클릭: 0 ms 걸쇠 들림(2.4/3.7/5.3/7.1 kHz) → 62 ms 스프링 풀림(1850/2960/4400 Hz + 920 Hz 잔 스프링·26 Hz 트레몰로) | 0.392 | −3.00 | −20.92 | 0 | 0.1 / 14.4 | 68 KB |
| `sfx_box_open.wav` | 뚜껑 열림 (경첩) | 스틱-슬립 경첩 삐걱(단조 상승 388→560 Hz, 펄스 24→30 Hz) + 천/종이 마찰 + 0.64 s 뚜껑 멈춤 '툭'+황동 핑 | 0.953 | −3.00 | −18.01 | 0 | 2.0 / 10.0 | 164 KB |
| `sfx_reward_fanfare.wav` | 태엽+종소리 보상 확정 화음 | 14연 태엽 톱니 클릭(간격 85→36 ms 가속) → 스프링 '즈윕' → **C 메이저 화음(C5·E5·G5·C6·E6·G6·C7) 오르골 + G6 황동 종 + 글로켄슈필 3음 반짝(음정 고정)** | 2.534 | −3.00 | −23.89 | 0 | 0.1 / 17.3 | 437 KB |

- **정규화**: 모든 SFX 피크 정확히 **−3.00 dBFS**(디더 후 int16 기준 재측정 −3.00), 클리핑 샘플 0개.
- **무음 트리밍**: 피크 −57 dB(절대 −60 dBFS) 아래 구간을 무음으로 보고 앞뒤 2 ms 패드만 남기고 절단. 이후 0.5 ms(어택 보호)·15 ms(테일) raised-cosine 페이드 → 앞 0~2 ms, 뒤 10~20 ms(절대 −60 dBFS 기준)만 비가청 구간. **불필요한 앞뒤 무음 없음.**
- **공간감(규칙 50)**: 모든 SFX에 **합성 잔향 IR 컨볼루션**(작은 목공방·벨벳 상자, RT60 0.25~0.90 s, 프리딜레이 6 ms, 대역 90~9000 Hz, 좌우 다른 IR로 자연스러운 스테레오 폭)을 **웨트 5~24%**로 은은하게 섞음. 드라이는 센터 유지(런타임 패닝 여지 있음).

---

## 3. 라이선스 · 상업적 사용

| 항목 | 내용 |
|---|---|
| 상업적 사용 | **가능.** Plushie Atelier 프로젝트의 상업적 제작·배포(앱스토어/스토어 등록, 인앱 사용, 스토어 미리보기·마케팅 영상·스크린샷 영상, 소셜 게시물)에 **추가 비용·로열티 없이** 사용 가능. |
| 출처 | BGM: 이 프로젝트를 위해 `media-generation`의 AI 음악 생성(`music`)으로 새로 생성(2026-12-29). SFX: 이 프로젝트의 `src/build_audio.py`로 새로 합성. |
| 제3자 저작물 | **없음.** 외부 샘플 팩·녹음·사운드폰트·유료 라이브러리·저작권 있는 멜로디 인용 없음. |
| AI 생성물 고지 | BGM 1곡은 생성형 AI 출력물이다. 같은 도구로 다른 사용자가 비슷한 결과를 얻을 수 있어 **배타성(독점성)은 보증할 수 없다**. 일반적인 서비스 이용 조건상 출력물 사용이 허용되나, 스토어 출시 전 **실기기 청취 QA 및 최종 약관 확인**을 권장한다. |
| 저작권 표기 | 게임 크레딧(설정/정보 화면 등)에는 "BGM: AI 생성(Plushie Atelier), SFX: 프로시저럴 합성(Plushie Atelier, `build_audio.py`)"로 표기하면 충분하다. |
| 수정·재생성 | 자유. SFX는 `src/build_audio.py`의 파라미터를 고쳐 언제든 재합성 가능(결정적 시드 → 같은 결과). BGM 후처리도 원본 소스만 있으면 재실행 가능. |
| 파일 배포 | 산출물(`assets/audio/`)은 상용 앱 번들에 포함 가능. `_ai_raw_source.mp3`는 번들에서 제외 권장(증빙용). |

---

## 4. 사운드 분위기 정합 (규칙 15·52·75)

- **분위기**: "기묘하지만 따뜻하고 귀여운" 고딕 큐티 인형 공방 — 오르골·첼레스타·피치카토·작은 종·하프·은은한 왈츠. **과도한 공포·음산한 저음 드론 없음**(BGM 프롬프트에서 명시적으로 금지, SFX는 전부 귀여운 소재음 위주).
- **소재 구분(50항)**: 단추(레진)·나무 버튼·황동·천/리본·크리스털·황동 종·가위·봉제(푹신)·두꺼운 종이/나무 상자·경첩·태엽 — 각기 다른 파셜·노이즈 대역으로 구분됨. 동일 전자음 반복 없음.
- **상자 개봉 4단(75항)**: `sfx_box_land`(착지) → `sfx_item_cloth`(리본 해제) → `sfx_box_latch`(잠금장치) → `sfx_box_open`(뚜껑·경첩) → `sfx_match_chime`/`sfx_reward_fanfare`(확정 화음). 단계별 다른 소리.
- **음정 고정 SFX(규칙 50 "음정이 중요한 음악적 효과음")**: `sfx_match_chime`, `sfx_combo_up`, `sfx_fail_soft`, `sfx_reward_fanfare` — 런타임에서도 **피치 변주 금지**.
- **피치 변주 허용(규칙 50의 2~5%)**: `sfx_btn_wood`, `sfx_btn_brass`, `sfx_item_button`, `sfx_item_cloth`, `sfx_item_crystal`, `sfx_item_bell`, `sfx_item_scissors`, `sfx_plush_land`, `sfx_box_land` — 반복 재생 시 ±2~5% 무작위 playbackRate 권장.

---

## 5. 게임 연결 메타 (믹싱 51항 — 런타임 참고값)

| 채널 | 파일 | 권장 게인(0~1) | 트리거 제안 |
|---|---|---:|---|
| **BGM** | `bgm_atelier_waltz.wav` (loop) | 0.45 | 모든 화면(타이틀·퍼즐·도감). Reward/Success 시 −6 dB 덕킹 0.25 s 램프 후 복귀 |
| **UI** | `sfx_btn_wood.wav` | 0.65 | 일반 버튼 탭(설정·닫기 등) |
| **UI** | `sfx_btn_brass.wav` | 0.65 | 황동 버튼·잠금형 버튼 |
| **Puzzle SFX** | `sfx_item_button.wav` | 0.75 | 단추 조각 선택/이동 |
| **Puzzle SFX** | `sfx_item_cloth.wav` | 0.75 | 리본·천 조각 이동, 리본 해제 |
| **Puzzle SFX** | `sfx_item_crystal.wav` | 0.70 | 크리스털 조각 이동/충돌 |
| **Puzzle SFX** | `sfx_item_bell.wav` | 0.65 | 방울 조각 이동/충돌 |
| **Puzzle SFX** | `sfx_item_scissors.wav` | 0.70 | 재봉사 가위 조각 충돌 |
| **Puzzle SFX** | `sfx_plush_land.wav` | 0.80 | 조각 안착·인형 착지 |
| **Puzzle SFX / Reward** | `sfx_match_chime.wav` | 0.80 | 3개 매치 성공(동시 매치 수만큼 60 ms 간격 스태거 권장) |
| **Puzzle SFX** | `sfx_combo_up.wav` | 0.85 | 콤보 2 이상 상승 |
| **Puzzle SFX** | `sfx_fail_soft.wav` | 0.75 | 잘못된 이동·이동 횟수 소진 |
| **Reward / Character** | `sfx_box_land.wav` | 0.85 | 인형 상자 등장·착지 |
| **Reward** | `sfx_box_latch.wav` | 0.85 | 잠금장치 해제 |
| **Reward** | `sfx_box_open.wav` | 0.80 | 뚜껑 열림(경첩) |
| **Reward** | `sfx_reward_fanfare.wav` | 0.85 | 보상 확정 화음(팬파레 2.53초) |

- **동시 중첩 방지(50항)**: 같은 파일의 최소 재시작 간격을 파일 길이의 1/3 이하로만 겹치게 제한(예: 매치 화음 ≥ 150 ms, 벨·크리스털 ≥ 120 ms).
- **타이밍 동기화(50항)**: `sfx_match_chime`은 타일 팝 애니메이션 시작 +0~30 ms, `sfx_box_latch`는 리본 풀림 뒤/잠금 해제 프레임에, `sfx_box_open`의 '툭'은 0.64초 지점(뚜껑 90° 도달)에 맞춘다.
- **현재 상태**: `index.html`은 아직 Web Audio 절차 합성(`musicBox()`/`tone()`)으로 임시 재생 중이며 이 파일들을 참조하지 않는다 — 이 패키지는 음원 확보분으로, 통합(로더·Audio Manager 교체)은 별도 작업에서 진행.

---

## 6. 재빌드 · 검증 명령

```bash
cd products/plushie-atelier
python3 src/build_audio.py            # BGM 후처리 + SFX 15종 빌드 + 검증 표 출력
python3 src/build_audio.py --verify   # 기존 파일만 검증
python3 src/build_audio.py --sfx      # SFX만 다시 합성
python3 src/build_audio.py --bgm      # BGM만 다시 후처리 (원본 소스 필요)
```

- 의존: Python 3 + numpy + scipy, ffmpeg/ffprobe(디코딩·mp3 인코딩용).
- 결정적(고정 시드) — 같은 코드로 다시 빌드하면 같은 SFX가 나온다.
- 2026-12-29 검증 결과: 파일 17개(루프 마스터 WAV 1, mp3 사본 1, 원본 소스 1, SFX 15) 모두 존재 · 헤더/길이 정상 · **클리핑 0** · SFX 전부 피크 −3.00 dBFS · 앞뒤 무음 최대 20.1 ms(`sfx_combo_up` 꼬리).
