# 《냥이 무쌍》 11차 배치 G (?v=38) 리포트

- 라이브: **https://erica36622-max.github.io/nyang-musou/?v=38**
- 저장소: `work/gh-nyang-musou` (`main`, 최종 커밋 `9716c63`)
- 실측: 콘솔 에러 0 · 페이지 에러 0 · HTTP 4xx/5xx 0 (Playwright Chromium 430×860, GitHub Pages 실배포)
- 스크린샷: `downloads/nyang-musou-38/` (`live38_*`, `final_village.png`, `live38_map_fixed.png`)

## 1. GLB 마을 건물·성문 (적용)
| 위치 | 모델 | 비고 |
|---|---|---|
| 대장간 | `BlackSmithShop.glb` | 모루·가마솥·용광로 동반 |
| 상점/납품소 | `WizardShop.glb` | 유리 돔·망원경 |
| 마을 거리 빵집 | `Bakery.glb` | 종잇장 천막 숨김 + 구불구불 스트라이프 천막 + 케이크·도넛·컵케이크·빵·파이 진열 |
| 들판 | `Windmill.glb` | 높이 13.5m, 날개 회전 |
| 구역 관문 5곳 | `tower-square`+`tower-square-top-roof`+`wall`×3+`wall-corner`+`flag`+`gate` | 지붕 파스텔 민트/하늘 분리 |
| 6구역 최종 미로 | `wall-doorway`+`metal-gate` | 수호 처치 시 벽과 함께 사라짐 |
| 무인도 | `bridge-straight`×3 | 바다 위 돌다리 |
| 기타 | `rocks-large`×13 · `Fence_01`×2 · `tree-large` | 트라이플래너 암석 |

## 2. 재질·톤 규격 (적용)
- 트라이플래너(법선 직교) UV 셰이더: `tex_stone_clean` / `tex_roof_clean` / `tex_building_stucco` / `tex_wood_planks` / `tex_cliff_rock` + 법선 섭동(범프) — 대각선 줄무늬 0건
- 지붕 파스텔 틴트: 베이커리 `#e8a294`, 풍차 `#9ecfb8`, 대장간 `#a3a6c2`, 마법상점 `#c4ace6`
- 기와 `clearcoat 0.65 / roughness 0.22`, 천 `roughness 0.93`, 금속 `metalness 0.6`, 유리 `opacity 0.82`
- 파스텔 수정: `tex_crystal_ore` + `opacity 0.78` + 정점 그라데이션 + 글로우/`PointLight`
- 외곽선: BackSide 셸 셰이더 `#8a5a3b`, 뷰 공간 두께, 42~62 거리 페이드
- 톤: ACES `exposure 0.72`, 태양 `#fff3d6 1.45`, 반구광 `0.62`, 채움광/림라이트 분리, FOV 42, 카메라 거리 33.4
- `PMREMGenerator` 4면 광원 환경맵 + 재질 `envMapIntensity 0.5`

## 3. 신규 프롭 40종 (모두 배치 완료 · 실측 counts 전항 true)
- **1차**: 소원 우물 · 이정표 · 퀘스트 게시판 · 벤치(2) · 파스텔 정자 · 오크통/보급 상자(4) · 무기 거치대 · 캠프 텐트+모닥불 솥(2) · 고양이 수호 석상 · 룬 오벨리스크 · 상인 수레 · 아치 원목 다리+시냇물 · 마법 책장/물약 선반
- **2차**: 목재 망루 · 하트 연꽃 연못 · 룬 아치 게이트(4·5구역) · 고양이 우체통 · 꽃 화단(3) · 파라솔+선베드 · 대장간 용광로 · 보석 진열대 · 통나무 징검다리 · 축제 등불 기둥(2)
- **3차**: 유리 모래시계 · 천막 그네 · 2단 분수 · 별 망원경(2) · 용암 화로 · 얼음 이글루(얇은 얼음 벽돌 4단) · 생선 꼬치 캠프 · 발광 버섯 · 금화·루비 더미 · 절벽 전망 데크
- **4차**: 열리는 보물상자 · 수차 물레방아 · 조약돌 바닥 · 물결 모래 · 톱니 엘리베이터 · 레버 스위치 · 점프 버섯 · 워프 마법진 · 고양이 풍향계 · 수정 봉인 기둥
- 지붕 규격 `tiledRoof()`: 원목 처마 + 서까래 + 2단 겹침 기와 + 꼭대기 보석/원목 장식
- 동작: 우물 소원(골드/보석) · 벤치·정자·캠프 회복 · 워프 순간이동 · 레버 점등 · 트램폴린 바운스 · 상자 뚜껑 개폐 · 물레방아/풍향계/엘리베이터 회전 · 봉인 기둥 타격 파괴 · 통/상자 파괴 시 골드·캣닙 사탕 드롭

## 4. KayKit·Quaternius GLB 30종 (적용)
Dungeon 14 · City/Adv 6 · Quaternius 10 — 파스텔 웜 톤(`0xfff5ec`) 보정 + 공유 외곽선 + 보물상자/석주/트로피에 고양이 귀·발바닥 포인트.

## 5. UI·지도
- `css/v38.css`: 전 창을 크림 양피지 `#FFF9EE→#F7ECD9` + 코코아 2px(`#8C6D5A`) / 내부 1.5px(`#B59580`) + 종이 그레인 + 알약 버튼 + 34px 원형 닫기로 통일 (모달·시트·가방·슬롯·탭·HUD·하단 탭)
- `js/ui/v38map.js`: 일러스트 양피지 월드 지도 — 나침반(N), 파스텔 지형·모티프, 구름 미지 구역, 점선 경로, 모찌 냥이 마커, 2열 파스텔 이동 버튼, 잠금 표기

## 6. 성능 보호
- 점광원 48개 → 6개만 유지, 소형 메쉬 그림자/외곽선 생략 → 드로우콜 약 1,270
- 소프트웨어 렌더(swiftshader)에서 1 fps 수준(측정), 실기 GPU에서는 별도 확인 필요

## 7. 적용하지 못한 항목 (다음 배치 후보)
1. **KayKit/Quaternius 1픽셀 팔레트 UV → 정점 색 베이크 + Triplanar Box UV 재구성** (지시받은 리얼리티 상향의 핵심, 미적용)
2. **고양이 캐릭터 풀 스펙(`CAT_CHARACTER_SPEC_EV.md`)** — 얼굴 데칼·귀/꼬리 애니·망토 펄럭임·전신 털색 일괄 변경 등 미적용 (`js/art/cat.js`·`js/ui/thumbs.js` 그대로)
3. **추가 4팩 23종 배치** — `models/kaykit-food`, `quaternius-rts`, `quaternius-town`, `quaternius-fish` 파일만 복사됨, 배치·재질 미적용
4. GLB 건물 재질 분류 정밀화 — 일부 목재/벽 색이 진하거나 지붕 틴트가 어긋나는 곳 있음(스크린샷 `chk_forge.png` 등)
5. 이글루 벽돌 돌출·지붕/상자 고양이 귀 색·질감 일체화 미세 조정
6. 엘리베이터 실제 탑승, 트램폴린 물리 점프는 시각/간이 연출로만 구현
7. 헤드리스 소프트웨어 렌더에서 간헐적 WebGL 컨텍스트 손실 → 자동 새로고침(기존 world.js 핸들러) 발생. 실기 확인 필요
