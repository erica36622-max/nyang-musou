# 🍎 APP STORE 체크리스트 — 《Button Jam: Stitched》 아이폰 출시 (초보자용)

> 이 문서는 **맥북 + Godot 4.3 + Xcode** 로 아이폰 앱을 App Store 에 올리는 순서를 하나씩 따라 할 수 있게 적은 것입니다.
> 서버에서는 Godot/Xcode 를 돌릴 수 없어 **실제 빌드·서명·업로드는 맥북에서** 해야 합니다.

---

## 0. 준비물 한눈에
| 준비물 | 비용 | 비고 |
|---|---|---|
| Mac (Apple Silicon/Intel, macOS 13+) | — | Xcode 15 이상 |
| Xcode (App Store 에서 무료 설치) | 무료 | 첫 실행 후 `Xcode → Settings → Accounts` 로 Apple ID 로그인 |
| Godot 4.3 Standard | 무료 | godotengine.org |
| **Apple Developer Program** 가입 | **연 $99** | 개인 계정도 가능(앱 이름은 계정명이 아니라 별도 상품명으로 표시) |
| 앱 이름 후보 | — | 예: `Button Jam: Stitched` (App Store 에서 중복 검색해 보기) |

---

## 1. Apple Developer 가입 & 앱 ID
1. <https://developer.apple.com/programs/enroll/> → **Enroll** → Apple ID 로 로그인 → 개인(Individual) 선택 → 결제.
   - 승인까지 보통 24~48시간(개인은 1~2일).
2. <https://developer.apple.com/account> → **Certificates, Identifiers & Profiles → Identifiers → +**.
   - Type: **App IDs** → App ID Prefix/Description 아무거나 → Bundle ID: **Explicit** → `com.stitchedno0.buttonjam`
   - Capabilities: 기본값(In-App Purchase 자동 포함)만으로 충분. **Save**.
3. (참고) 팀 ID 10자리는 <https://developer.apple.com/account> 우측 상단 → **Membership Details → Team ID**.

## 2. App Store Connect 에 앱 레코드 만들기
1. <https://appstoreconnect.apple.com> → **앱 → + → 새 앱**.
2. 입력:
   - 플랫폼: **iOS**
   - 이름: `Button Jam: Stitched`
   - 기본 언어: 한국어
   - 번들 ID: `com.stitchedno0.buttonjam`
   - SKU: `buttonjam-001`
   - 사용자 액세스: 전체 액세스
3. 앱 정보에서:
   - **카테고리**: 게임 → 퍼즐
   - **연령 등급**: 4+ 수준(폭력·성적 표현 없음, 광고·인앱 포함 체크)
   - **개인정보 처리방침 URL**: 필요(아래 5번)
   - **앱 심사 정보 → 메모**: "인앱 상품 ID는 com.stitchedno0.buttonjam.coins120 / .scissors5, .coins600 입니다."

## 3. 인앱 상품 등록 (App Store Connect → 앱 → 기능 → 앱 내 구입 → +)
| 표시 이름 | 제품 ID | 유형 | 가격 |
|---|---|---|---|
| 금화 120개 | `com.stitchedno0.buttonjam.coins120` | 소모품 | ₩1,200 (가격 선택) |
| 황금 가위 5개 | `com.stitchedno0.buttonjam.scissors5` | 소모품 | ₩3,300 |
| 금화 600개 | `com.stitchedno0.buttonjam.coins600` | 소모품 | ₩4,900 |

> 표시 이름·가격은 자유. **제품 ID 는 `scripts/StoreAdapter.gd` 의 `PRODUCTS` 와 글자 하나까지 같아야** 한다.
> 각 상품에 **스크린샷·설명·심사 메모**를 채워야 "준비 중(missing metadata)" 이 풀린다.

## 4. Godot iOS 내보내기 → Xcode 빌드 → TestFlight
1. **프리셋 준비**: `export_presets.cfg.template` 을 같은 폴더에 `export_presets.cfg` 로 복사하고, 안의 ①②③만 내 값으로:
   - ① `application/app_store_team_id` → 1번의 Team ID
   - ② `application/provisioning_profile_uuid_release` → 아래 Xcode 가 만든 프로파일 UUID(또는 에디터에서 프로파일 선택)
   - ③ `application/bundle_identifier` → 이미 `com.stitchedno0.buttonjam`
   - ⚠️ `export_presets.cfg` 는 **커밋하지 않는다**(`.gitignore` 에 있음).
2. **Godot 에디터**: 프로젝트 열기 → `프로젝트 → 내보내기 → iOS` 확인 → **iOS SDK 경로**(Xcode 를 설치했으면 자동) → **내보내기…** → `build/ios/ButtonJam.xcodeproj` 생성.
   - 처음 내보내기 시 Godot 이 iOS 익스포트 템플릿을 내려받습니다(인터넷 필요).
3. **Xcode**: `ButtonJam.xcodeproj` 열기 →
   - 왼쪽 프로젝트 → **Signing & Capabilities** → **Team** 선택, **Automatically manage signing** 체크 → Bundle Identifier 확인.
   - 상단 기기 선택에서 **Any iOS Device (arm64)** → `Product → Archive`.
   - Organizer 창 → **Distribute App → App Store Connect → Upload**.
4. **TestFlight**: 업로드 후(App Store Connect → TestFlight) 보통 10~30분 처리 끝나면 **내부 테스트**에 나(앱)을 추가해 아이폰에서 바로 설치해 볼 수 있다.
   - 아이폰 설정 → 개인정보 보호 및 보안 → 개발자 모드 ON(처음 1회) 이 필요할 수 있음.

## 5. 스크린샷 · 개인정보 · 확률 공개 (심사 전 필수)
- **스크린샷**: 6.7인치(1290×2796) 와 6.5인치(1242×2688) 최소 2장. 맥북 시뮬레이터(아이폰 15 Pro Max)에서 `⌘S` 로 저장.
  → 인기 화면: ① 타이틀 ② 플레이(상자 3칸+실+보드) ③ 판이 떨어지는 순간 ④ 클리어 ★★★ ⑤ 봉인 상자 언박싱(인형!).
- **개인정보 처리방침**: 게임은 온라인 전송·계정·광고ID 수집이 없음 → GitHub Pages 등에 간단한 문구 올리고 URL 제출:
  > "Button Jam: Stitched 는 어떠한 개인정보도 수집·전송하지 않습니다. 모든 진행 데이터는 기기 내부에만 저장됩니다. (광고/결제 SDK 를 연결하면 해당 SDK 의 방침을 추가하세요.)"
- **확률형 가상 아이템 공개(중요 — 심사 지침 3.1.1)**:
  > "봉인 상자(??? 봉인 상자)는 봉인 열쇠 3개를 모아 여는 무료 보상 상자이며, STITCHED NO.0 인형 11종이 **균등한 확률(각 1/11, 9.09%)**로 등장합니다. 유료 구매로 열쇠를 판매하지 않습니다."
  → 앱 설명란 또는 App Store Connect 의 "설명"에 이 문구를 넣으면 반려 사유를 막을 수 있다. (나중에 열쇠를 유료 판매하게 되면 확률 표·상세 공개가 추가로 필요)

## 6. 심사 제출 전 최종 점검
- [ ] `python3 tools/validate_project.py` → 0 errors
- [ ] 시뮬레이터에서 1~5 스테이지 클리어 · 언박싱 · 도감 · 상점(광고 테스트) · 출석/미션 · 설정(언어 KO/EN, 진동 토글, 초기화 2단계) 모두 동작
- [ ] 앱 아이콘에 알파 없음 (`assets/icon_1024.png` RGB 확인됨)
- [ ] 세로 고정(회전 안 됨) · 노치/다이나믹 아일랜드에서 HUD·독이 가리지 않음
- [ ] "심사 시연 계정" 불필요(로그인 없음)
- [ ] 버전 1.0.0, 빌드 번호 1
- [ ] **수출 규정(암호화)**: `앱 정보 → 수출 규정` 에서 "표준 암호화만 사용합니다" 체크
- [ ] App Store Connect → **심사를 위해 제출**

## 7. 실결제·실광고로 바꾸기 (나중에)
1. iOS 플러그인(예: StoreKit 래퍼 플러그인) 을 `godot-button-jam/ios/plugins/` 에 넣고 Godot 에디터 → 프로젝트 설정 → 플러그인 → iOS 활성화.
2. `scripts/StoreAdapter.gd` → `mode = "live"` 로 변경, `_live_purchase()` 와 `_live_ad()` 의 TODO 자리에 플러그인 호출 연결, 성공/실패 시그널을 `_on_store_purchase()` / `_on_ad_result()` 로 연결.
3. 실기기 샌드박스 테스터 계정으로 결제·복원·광고 보상 테스트 → 다시 Archive/Upload.
4. 광고를 붙이면 App Store Connect 에서 **광고 포함 여부**와 추적 앱(App Tracking Transparency) 설정을 켠다.

## 8. 막힐 때 자주 나오는 에러
| 증상 | 해결 |
|---|---|
| Xcode "Signing requires a development team" | Signing & Capabilities → Team 선택 |
| "Bundle ID already in use" | Bundle ID 를 `com.내이름.buttonjam` 으로 바꾸고 Godot `export_presets.cfg` + App Store Connect 앱 정보 모두 같은 값으로 |
| Godot 내보내기에서 "iOS SDK not found" | Xcode 설치 후 한 번 실행해서 라이선스 동의(`sudo xcodebuild -license accept`) |
| TestFlight 에 빌드가 안 보임 | 처리 중 10~30분 대기, 메일의 "수출 규정/개인정보" 경고를 먼저 해결 |
| 심사 반려 "확률 공개 누락" | 5번의 확률 공개 문구를 앱 설명에 추가 |
