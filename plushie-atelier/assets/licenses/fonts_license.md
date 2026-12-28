# 폰트 라이선스 기록 — Plushie Atelier

> **기준 시점**: 2026-12-29 06:56 KST (실제 파일 다운로드·검증 완료 시점)
> **근거 규칙**: 마스터 12항(라이선스 확인)·41항(타이포그래피 역할 분리)·93항(게임 전용 글꼴 체계), ART_BIBLE §11, UI_STYLE_GUIDE §5
> **결론**: `assets/fonts/`에 저장된 9개 파일 전부 **SIL Open Font License 1.1(OFL-1.1)** — 상업 게임 임베딩·번들·재배포·수정 허용(폰트 *자체*의 단독 판매만 금지, 저작권 고지 + 라이선스 전문 동봉 조건). 유료·미확인 라이선스 폰트 없음.

---

## 1. 실제 저장된 파일 (크기·SHA-256 실측)

| 파일 (`assets/fonts/`) | 폰트 패밀리 / 스타일 | 크기 (B) | SHA-256 | 라이선스 원문 | 역할 |
|---|---|---:|---|---|---|
| `CinzelDecorative-Regular.ttf` | Cinzel Decorative Regular (w400) | 60,408 | `5b862be329103ad287a10f0a53e27a40e8cc519999253f1a0223e2dc330b10b8` | `OFL/CinzelDecorative-OFL.txt` | 영문 로고 보조·팝업 영문 제목 |
| `CinzelDecorative-Bold.ttf` | Cinzel Decorative Bold (w700) | 62,300 | `e854e68a388aa50d742a4415c1ae5c17a617ef7956c95a70021d0a4a44f20518` | 〃 | 영문 타이틀·버튼 라벨 |
| `CinzelDecorative-Black.ttf` | Cinzel Decorative Black (w900) | 62,692 | `a6c1eb3e228f639a98aafd8a8e8a035582dd50ad5f8a84e9dcbc8664e7457114` | 〃 | 영문 대형 타이틀 "PLUSHIE ATELIER" |
| `PlayfairDisplay[wght].ttf` | Playfair Display 가변 (wght 400~900) | 300,724 | `c40f2293766a503bc70cce9e512ef844a4ccb7cbcde792fe2ea31d191917d8d6` | `OFL/PlayfairDisplay-OFL.txt` | 세리프 보조(스테이지 번호·영문 부제·이탤릭 대체) |
| `MaruBuri-Regular.ttf` | MaruBuri Regular (w400) | 7,985,424 | `254abb4c131316e10a55e04495211f1df8cf68c9f58929375311a41af77c4b9b` | `OFL/MaruBuri-OFL.txt` | 한글 동화풍 명조 — 스토리·처방전·설명 원본(TTF 마스터) |
| `MaruBuri-Bold.ttf` | MaruBuri Bold (w700) | 8,286,724 | `092cb186de18d49adb55721257a63b33f0c9eebb3c7d495336082c3f1e7bdc0d` | 〃 | 한글 제목·팝업 제목 원본(TTF 마스터) |
| `MaruBuri-Regular.woff2` | MaruBuri Regular → WOFF2 변환본 | 821,884 | `240e4f8c034d21e5e51980035017e59cdf201eafdb9fad4f3bda6921805e116f` | 〃 | **웹 게임 기본 로드용** (TTF와 글리프 12,466자 동일) |
| `MaruBuri-Bold.woff2` | MaruBuri Bold → WOFF2 변환본 | 884,244 | `6cffdea187ea085848089c49c3f6397da12b6f3c5ae547178868158b8cd4d61b` | 〃 | **웹 게임 기본 로드용** |
| `PretendardVariable.woff2` | Pretendard Variable (wght 45~930, 가변) | 2,057,688 | `9599f12fd42fc0bce1cd50b47a0c022e108d7aa64dd0d1bb0ed44f3282d900b4` | `OFL/Pretendard-OFL.txt` | 한글 가독 본문·버튼 라벨·**고정폭 숫자(tnum)** |
| `fonts.css` | `@font-face` 8개 정의(위 파일 상대경로) | — | — | — | `index.html`에 `<link rel="stylesheet" href="assets/fonts/fonts.css">` |
| `_preview_fonts.png` | 렌더링 검증 미리보기(1400×900) | — | — | — | 검수용(게임 에셋 아님) |

**합계**: 폰트 파일 9개, 총 20,522,088 B(≈19.6 MiB). 그중 브라우저가 실제로 받는 웹 세트(woff2 4개 + Cinzel TTF 3개)는 **3,949,216 B(약 3.77 MiB)**.

---

## 2. 폰트별 상세 (출처·저작권·라이선스 확인 근거)

### 2.1 Cinzel Decorative — 영문 장식 타이틀 세리프
- **저작권/라이선스**: SIL Open Font License 1.1 (Google Fonts 배포본 `ofl/cinzeldecorative/OFL.txt` 원문 그대로 저장).
- **다운로드 출처** (2026-12-29 06:55 KST, HTTP 200 확인):
  - `https://raw.githubusercontent.com/google/fonts/main/ofl/cinzeldecorative/CinzelDecorative-Regular.ttf`
  - `https://raw.githubusercontent.com/google/fonts/main/ofl/cinzeldecorative/CinzelDecorative-Bold.ttf`
  - `https://raw.githubusercontent.com/google/fonts/main/ofl/cinzeldecorative/CinzelDecorative-Black.ttf`
  - 라이선스: `https://raw.githubusercontent.com/google/fonts/main/ofl/cinzeldecorative/OFL.txt` → `OFL/CinzelDecorative-OFL.txt` (4,393 B)
- **실측**: 글리프 353자, 라틴 전용(**한글 미지원**, `kr=False`), 숫자 0~9 지원, GSUB 피처 없음. 대문자 스몰캡 형태가 기본 디자인.
- **주의**: 한글 제목에 쓰지 말 것 — 한글은 `MaruBuri`로 폴백된다(ART_BIBLE §11 "한글에 영문 블랙레터 억지 혼합 금지"). 장식 과다를 피해서 **팝업 제목·영문 로고 보조·영문 스테이지 라벨**에만 사용.

### 2.2 Playfair Display — 보조 세리프
- **라이선스**: SIL OFL 1.1 (`OFL/PlayfairDisplay-OFL.txt`, 4,449 B).
- **출처**: `https://raw.githubusercontent.com/google/fonts/main/ofl/playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf`
- **실측**: 가변축 `wght 400~900`, 글리프 1,103자, 라틴 전용(한글 미지원), `dlig/liga/lnum/onum/smcp` 피처 보유(숫자 고정폭은 `lnum`+`tnum` 아님 → 숫자는 Pretendard 권장).

### 2.3 MaruBuri (마루 부리) — 한글 동화풍 명조 (제목·스토리)
- **저작권 표기(원문)**: `Copyright (c) 2010, NAVER Corporation (https://www.navercorp.com/) with Reserved Font Name Nanum, Naver Nanum, NanumGothic, Naver NanumGothic, NanumMyeongjo, Naver NanumMyeongjo, NanumBrush, Naver NanumBrush, NanumPen, Naver NanumPen, NanumGothicEco, Naver NanumGothicEco, NanumMyeongjoEco, Naver NanumMyeongjoEco, NanumGothicLight, Naver NanumGothicLight, NanumBarunGothic, Naver NanumBarunGothic, NanumSquareRound, NanumBarunPen, MaruBuri, NanumSquareNeo`
- **라이선스**: SIL Open Font License 1.1 — 네이버 고객센터 "나눔글꼴 라이선스 안내"(2026-12-29 열람, 페이지 내 "네이버 마루 부리 글꼴도 나눔 글꼴과 같은 오픈라이센스 폰트로 동일한 저작권 규정을 적용받습니다." 명시): `https://help.naver.com/service/30016/contents/18088?osType=PC&lang=ko` → `OFL/MaruBuri-OFL.txt` (5,054 B; 영문 OFL 1.1 전문 + 저작권 줄 + 출처 주석).
- **파일 출처**: 공식 배포본(네이버 글꼴모음) 바이너리를 그대로 담은 `item4/kfonts` 저장소 `packages/maruburi/src/` (2026-12-29 06:55 KST, HTTP 200; 파일명·패밀리명 `MaruBuri Regular / MaruBuri Bold` 확인):
  - `https://raw.githubusercontent.com/item4/kfonts/main/packages/maruburi/src/MaruBuri-Regular.ttf`
  - `https://raw.githubusercontent.com/item4/kfonts/main/packages/maruburi/src/MaruBuri-Bold.ttf`
- **실측**: 글리프 12,466자, 한글·영문·숫자 모두 지원, `liga`·`tnum`(고정폭 숫자) 피처 보유.
- **woff2 변환**: 위 공식 TTF 2개를 `fontTools` 4.68.0(`TTFont.flavor='woff2'`, brotli)으로 **포맷만 무손실 변환**(글리프 수 12,466 동일, 서브셋·외형 수정 없음). 7.99 MB → 0.82 MB(약 90% 절감), 8.29 MB → 0.88 MB.
- **사용 권장**: 팝업 제목·스토리·캐릭터 "박스 속 처방전"·이름표. 큰 제목에는 Bold, 본문에는 Regular.
- **Reserved Font Name 주의**: OFL 3조에 따라 폰트를 *수정*해 재배포할 때는 `MaruBuri` 이름을 쓸 수 없다. 현재 저장본은 원본 그대로(폰트명 변경 없음)이므로 문제없음 — 향후 서브셋을 만들면 이름을 바꿔야 한다.

### 2.4 Pretendard Variable — 한글 가독 본문 + 고정폭 숫자
- **라이선스**: SIL OFL 1.1 (`OFL/Pretendard-OFL.txt`, 4,816 B — 저장소 루트 `LICENSE` 원문).
- **출처**: `https://raw.githubusercontent.com/orioncactus/pretendard/main/packages/pretendard/dist/web/variable/woff2/PretendardVariable.woff2` (orioncactus/pretendard v1.3.9 트리, 2026-12-29 06:55 KST).
- **실측**: 글리프 14,757자, 가변축 `wght 45~930`, 한글·영문·숫자 지원, `tnum`·`pnum`·`dlig` 보유 → **재화·스테이지 숫자에 `font-variant-numeric: tabular-nums`** 적용 시 폭이 흔들리지 않음(93항 "안정적인 전용 숫자 스타일").
- **역할**: 일반 설명·버튼 라벨·HUD 숫자·튜토리얼·작은 보조 설명.

---

## 3. 역할 매핑 (41·93항 9역할 ↔ 폰트)

| 41항 역할 | 폰트 | 굵기 | 비고 |
|---|---|---|---|
| 게임 로고 | **별도 레터링 이미지** (`logo_plushie_atelier.png` 요청 — `docs/GEMINI_ASSET_REQUESTS.md` §7-E) | — | 폰트로 로고를 대신하지 않음(41항). 폰트는 로고 옆 부제에만 |
| 메인 제목(영문) | Cinzel Decorative | 700 / 900 | 라틴 전용 |
| 메인 제목·팝업 제목(한글) | MaruBuri | 700 | 동화풍 명조 |
| 일반 설명·스토리 | MaruBuri Regular / Pretendard Variable 400 | 400 | 스토리는 명조, 기능 설명은 본문 |
| 스테이지 숫자 | Pretendard Variable + `tabular-nums` | 600~700 | — |
| 재화 숫자 | Pretendard Variable + `tabular-nums` | 600 | 황동 명판 위 금빛 |
| 강조 문구 | MaruBuri Bold | 700 | — |
| 튜토리얼 | Pretendard Variable | 500 | 가독 우선 |
| 작은 보조 설명 | Pretendard Variable | 400 | — |

- 93항: 두꺼운 외곽선·과도한 그림자 금지. 제목에만 금박/음각 느낌(색 `#F5CE7A`, 그림자 최소).
- 텍스트를 이미지에 굽지 않는다(41항) — 동적 문자열은 모두 위 폰트로 렌더링.
- `@font-face` 정의는 `assets/fonts/fonts.css` 참조. 예:
  ```css
  @font-face{font-family:'MaruBuri';src:url('./MaruBuri-Regular.woff2') format('woff2'),url('./MaruBuri-Regular.ttf') format('truetype');font-weight:400;font-display:swap}
  ```

---

## 4. 검증 로그 (실제 실행 결과, 2026-12-29 06:56~06:58 KST)

- **로드 검증** — `PIL.ImageFont.truetype()` 48px 렌더 bbox:
  - CinzelDecorative-Regular `(0,10,684,58)` / Bold `(0,11,740,59)` / Black `(0,10,778,58)` — 정상
  - PlayfairDisplay[wght] `(0,13,555,60)` — 정상
  - MaruBuri-Regular `(0,9,1048,57)` / Bold `(0,9,1060,57)` — 정상(한글 샘플 "고딕 큐티 인형 공방…" 렌더)
  - PretendardVariable.woff2 — Pillow 13.0.0에서 **직접 로드·한글 렌더 성공**(미리보기 500px 줄)
- **fontTools 4.68.0** — 9개 파일 모두 파싱 성공. 글리프 수: Cinzel 353 / Playfair 1,103 / MaruBuri 12,466(TTF·woff2 동일) / Pretendard 14,757.
- **문자 커버리지** — 한글 샘플(`고딕큐티인형공방플러시아틀리에재화스테이지`) `kr=True`는 MaruBuri·Pretendard만 해당, Cinzel·Playfair는 `kr=False`(라틴 전용 확인). 숫자 `0-9`·영문은 9개 파일 전부 `True`.
- **미리보기** — `assets/fonts/_preview_fonts.png`(1400×900, 다크 `#231A17` 배경 + Warm Fairy Gold `#F5CE7A`·Cream Lace `#F6EBD8`)를 `read_file`로 직접 확인: 4개 패밀리 모두 깨짐·두부(□) 없이 렌더링됨.
- **미검수(정직 고지)**: 실제 `index.html`(브라우저)에서의 `@font-face` 적용·로드 시간은 아직 측정하지 않음 — 이번 작업의 쓰기 허용 경로 밖(`index.html` 수정 금지)이라 `fonts.css`만 제공함.

---

## 5. 남은 것 / 주의

- `index.html`에 `<link rel="stylesheet" href="assets/fonts/fonts.css">` 연결과 CSS 변수(`--font-title-en/kr`, `--font-body`) 적용은 **메인/빌드 담당 작업**에서 진행해야 함(이번 병렬 작업은 `index.html` 미수정).
- `GEMINI.md` §5 폴더 구조의 `fonts/ ⬜ 없음`, `licenses/ 비어 있음` 표기는 이 문서 작성 시점 기준으로 갱신 필요(병렬 작업 B 문서와 충돌하지 않도록 손대지 않음).
- 라이선스 원문은 `assets/fonts/OFL/`에 4개 파일로 동봉됨 → 게임 배포 시 `assets/fonts/OFL/`을 함께 번들하면 OFL 2조(저작권 고지·라이선스 동봉) 충족.
