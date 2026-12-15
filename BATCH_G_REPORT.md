# 《냥이 무쌍》 11차 배치 G (?v=38) 리포트

- 라이브: **https://erica36622-max.github.io/nyang-musou/?v=38**
- 저장소: `work/gh-nyang-musou`
- 신규 파일: `js/world/v38world.js` · `js/world/v38props.js` · `js/world/v38props2.js` · `js/world/v38kaykit.js` · `js/ui/v38map.js` · `js/systems/p938.js` · `css/v38.css`
- 신규 에셋: `assets/models/*.glb`(23) · `assets/models/Textures/colormap.png` · `assets/tex_stone_clean.png` · `tex_roof_clean.png` · `models/kaykit*`(30) · `models/quaternius`(10)

## 1. GLB 마을 건물 · 성문
- 대장간 → `BlackSmithShop.glb`, 상점 → `WizardShop.glb`, 거리 빵집 → `Bakery.glb`(구운 천막 숨김 + 구불구불 스트라이프 천막 + 케이크/도넛/컵케이크/빵/파이 진열)
- 풍차 `Windmill.glb`(높이 13.5, 날개 회전) · 모루 `Anvil.glb` · 가마솥 `Cauldron.glb`
- 구역 관문 5곳: `tower-square` + `tower-square-top-roof`(파스텔 민트/하늘 분리) + `wall` 3칸 + `wall-corner` + `flag` + 열린 문짝 `gate`
- 6구역 최종 미로: `wall-doorway` + `metal-gate`(실버 메탈) — 수호 처치 시 벽과 함께 사라짐
- 무인도로 놓인 돌다리 `bridge-straight` 3경간, 큰 바위 `rocks-large` 13개, 울타리 `Fence_01`

## 2. 재질 규격
- 트라이플래너(법선 기준 직교) UV 셰이더 — 대각선 줄무늬 0건, 크림-베이지 석조(`tex_stone_clean`)
- 지붕 파스텔 틴트 분리: 베이커리 살구 코랄 `#e8a294`, 풍차 세이지 민트 `#9ecfb8`, 대장간 슬레이트 라벤더 `#a3a6c2`, 마법상점 연보라 `#c4ace6`
- 바위 `tex_cliff_rock`, 유적 `tex_dungeon_stone`, 나무 `tex_wood_planks`, 통나무 `tex_tree_bark`
- 기와 `clearcoat 0.65 / roughness 0.22`, 천 `roughness 0.93`, 금속 `metalness 0.6`, 유리 `opacity 0.82`
- 파스텔 수정: `tex_crystal_ore` + `opacity 0.78` + 정점 그라데이션 + `PointLight`/글로우
- BackSide 셸 외곽선 셰이더 `#8a5a3b`(뷰 공간 두께 · 42~62 페이드)

## 3. 신규 프롭 40종
- 1차 10종: 소원 우물 · 이정표/퀘스트 게시판 · 벤치/정자 · 오크통/보급 상자 · 무기 거치대 · 캠프 텐트/모닥불 솥 · 수호 석상/룬 오벨리스크 · 상인 수레 · 아치 원목 다리 · 마법 책장/물약 선반
- 2차 10종: 목재 망루 · 하트 연꽃 연못 · 룬 아치 게이트 · 고양이 우체통 · 꽃 화단 · 파라솔/선베드 · 용광로 · 보석 진열대 · 통나무 징검다리 · 축제 등불 기둥
- 3차 10종: 모래시계 · 천막 그네 · 2단 분수 · 별 망원경 · 용암 화로 · 얼음 이글루 · 생선 꼬치 캠프 · 발광 버섯 · 보물 더미 · 절벽 전망 데크
- 4차 10종: 열리는 보물상자 · 수차 물레방아 · 조약돌 바닥 · 물결 모래 · 톱니 엘리베이터 · 레버 스위치 · 점프 버섯 · 워프 마법진 · 고양이 풍향계 · 수정 봉인 기둥
- 지붕 규격: 얇은 단일 원뿔 금지 → 두툼한 원목 처마 + 2단 겹침 기와 + 꼭대기 보석/원목 장식(`tiledRoof`)

## 4. KayKit · Quaternius GLB 30종
- Dungeon 14 + City/Adv 6 + Quaternius RPG/장비/다리 10 — 파스텔 웜 톤 보정 + 공유 외곽선 + 고양이 귀/발바닥 포인트

## 5. UI · 지도
- 전 창(모달·시트·가방·슬롯·버튼·HUD·하단 탭)을 크림 양피지 + 코코아 외곽선 토큰으로 통일 (`css/v38.css`)
- 일러스트 양피지 월드 지도(`v38map.js`): 나침반 · 파스텔 지형 · 구름 미지 구역 · 점선 경로 · 모찌 냥이 마커 · 2열 파스텔 이동 버튼

## 6. 톤
- ACES 톤매핑 `exposure 0.72` · 태양 `#fff3d6 1.45` · 반구광 `0.62` · 채움광/림라이트 분리 · FOV 42 · 카메라 거리 33.4
- `PMREMGenerator` 환경 반사(RoomEnvironment 유사 4면 광원) + `envMapIntensity 0.5`

## 남은 항목 (?v=39 후보)
- KayKit/Quaternius 1픽셀 팔레트 UV → 정점 색 베이크 + Triplanar Box UV 재구성
- cat character spec(`CAT_CHARACTER_SPEC_EV.md`) — 얼굴 데칼·귀/꼬리 애니·망토 펄럭임·전신 털색 변경
- `kaykit-food` · `quaternius-rts` · `quaternius-town` · `quaternius-fish` 4팩(23종) 배치
- 이글루 얇은 얼음 벽돌 미세 돌출 튜닝, 지붕·상자 고양이 귀 색/질감 일체화 마감
