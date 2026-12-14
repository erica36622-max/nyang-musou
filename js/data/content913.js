/* ============================================================
 * 냥이 무쌍 · 9-13차 (?v=29) 콘텐츠 데이터
 *  - 가방(100 → 250) · 거점 공용 창고(300 → +150) 단계
 *  - 고양이 집사/도우미 3마리 · 운반량 8/12/18/25
 *  - 분해·환원(투입 가치 40~60%) 기초 소재 표
 *  - 필드 보물상자 보상표 + 신규 아이템 5종
 *  - 오프라인 보상(12h/18h · 1h 기준 원목 60 · 재화 120)
 *  - 소모품 퀵슬롯 3칸(쿨 6~10초)
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

/* ---------------- 가방 확장 사다리 (기본 100 · +50씩) ---------------- */
NH_DATA.BAG913 = {
  base: 100,
  step: 50,
  maxLv: 4,                       /* 100 → 150 → 200 → 250 */
  warnAt: 0.85,                   /* 85% 이상 경고 톤 */
  costs: [                        /* lv2 / lv3 / lv4 */
    { gold: 900,  wood: 40,  plank: 6 },
    { gold: 1800, wood: 90,  plank: 14 },
    { gold: 3200, wood: 160, plank: 26 }
  ]
};

/* ---------------- 거점 공용 창고 (기본 300 · +150씩) ---------------- */
NH_DATA.STORE913 = {
  base: 300,
  step: 150,
  maxLv: 5,                       /* 300 / 450 / 600 / 750 / 900 */
  costs: [
    { wood: 45, plank: 8 },
    { wood: 90, plank: 16 },
    { wood: 150, plank: 26 },
    { wood: 220, plank: 38 }
  ],
  tempSec: 15                     /* 100% 초과분 임시 적재 → 15초 뒤 창고/자원 */
};

/* ---------------- 고양이 도우미 (집사) ---------------- */
NH_DATA.HELPER913 = {
  maxCats: 3,
  term: 2.5,                      /* 사이클 작업 텀(초) */
  speed: 3.1,
  carryTiers: [8, 12, 18, 25],
  /* 6단계: 1마리 → 운반 12 → 2마리 → 운반 18 → 3마리 → 운반 25 */
  steps: [
    { id: 'h1', stage: 1, name: '도우미 1마리', cats: 1, carry: 8,
      cost: { wood: 40, plank: 6 }, effect: '바닥 드롭을 물어다 창고·납품처에 넣어요' },
    { id: 'h2', stage: 2, name: '운반 가방 확장', cats: 1, carry: 12,
      cost: { wood: 80, plank: 12 }, effect: '한 번에 12개까지 운반' },
    { id: 'h3', stage: 3, name: '도우미 2마리', cats: 2, carry: 12,
      cost: { plank: 20, iron_ingot: 1 }, effect: '두 마리가 번갈아 회수' },
    { id: 'h4', stage: 4, name: '운반 가방 확장', cats: 2, carry: 18,
      cost: { plank: 30, iron_ingot: 3 }, effect: '한 번에 18개까지 운반' },
    { id: 'h5', stage: 5, name: '도우미 3마리', cats: 3, carry: 18,
      cost: { plank: 45, iron_ingot: 5 }, effect: '세 마리가 동시에 회수' },
    { id: 'h6', stage: 6, name: '운반 가방 확장', cats: 3, carry: 25,
      cost: { plank: 60, iron_ingot: 8 }, effect: '한 번에 25개까지 운반' }
  ],
  /* 도우미 외형 단계 색 (가방·리본 포인트) */
  colors: ['#B5793C', '#C98A3E', '#D9A05B', '#E0B25E', '#EBC97F', '#F2D79B']
};

/* ---------------- 분해·환원 (투입 가치의 40~60%) ---------------- */
NH_DATA.SALVAGE913 = {
  ratio: [0.40, 0.60],            /* 환원 비율 범위 */
  /* 등급별 투입 가치 배수 (무기) */
  gradeValue: { NORMAL: 60, FINE: 140, RARE: 300, EPIC: 620, LEGENDARY: 1200, ANCIENT: 2100, MYTHIC: 3600, EXOTIC: 6000 },
  /* 패밀리 성향 → 기초 소재 */
  familyMat: {
    churu_sword: 'wood', fishbone_spear: 'wood', yarn_wand: 'jelly',
    paw_hammer: 'ore', whisker_dagger: 'ore', bell_staff: 'jelly',
    sushi_blade: 'wood', cream_ladle: 'jelly'
  },
  defaultMat: 'wood',
  matName: { wood: '목재', ore: '광석', jelly: '젤리' }
};

/* ---------------- 필드 보물상자 ---------------- */
NH_DATA.CHEST913 = {
  count: 14,
  cd: [60, 120],                  /* 개봉 후 재출현 60~120초 */
  dwell: 0.45,                    /* 접근 후 뚜껑 열림까지 */
  /* 보상: 원목·목판·젤리·신규 아이템 5종·재화 */
  rolls: [
    { id: 'wood',   w: 26, n: [4, 9] },
    { id: 'plank',  w: 14, n: [1, 3] },
    { id: 'jelly',  w: 16, n: [2, 5] },
    { id: 'gold',   w: 20, n: [60, 180] },
    { id: 'gems',   w: 6,  n: [6, 18] },
    { id: 'jelly_ribbon', w: 7, n: [1, 2] },
    { id: 'treasure_map', w: 5, n: [1, 1] },
    { id: 'silver_thread', w: 4, n: [1, 2] },
    { id: 'sugar_star', w: 4, n: [1, 2] },
    { id: 'nya_medal', w: 3, n: [1, 1] }
  ]
};

/* ---------------- 신규 아이템 5종 ---------------- */
NH_DATA.ITEM913 = [
  { id: 'jelly_ribbon',  name: '젤리 리본',     bag: 'jelly', val: 7,  color: '#F472B6', desc: '보물상자 리본. 납품 시 골드로 정산되는 소장품' },
  { id: 'treasure_map',  name: '보물 지도 조각', mat: 'treasure_map', val: 5, color: '#D9A05B', desc: '찢어진 지도 조각. 창고에 모아 두면 좋아요' },
  { id: 'silver_thread', name: '은빛 실패',     mat: 'silver_thread', val: 4, color: '#CBD5E1', desc: '반짝이는 은실. 분해하면 광석이 나와요' },
  { id: 'sugar_star',    name: '설탕 별사탕',   consumable: true, val: 3, color: '#FFD166', desc: '퀵슬롯 소모품 · 12초 이동 +12%' },
  { id: 'nya_medal',     name: '냥이 인장',     mat: 'nya_medal', val: 8, color: '#A78BFA', desc: '보물상자에서만 나오는 수집 인장' }
];
NH_DATA.ITEM913_BY_ID = {};
for (const it of NH_DATA.ITEM913) NH_DATA.ITEM913_BY_ID[it.id] = it;

/* ---------------- 소모품 퀵슬롯 (최대 3칸 · 쿨 6~10초) ---------------- */
NH_DATA.QUICK913 = [
  { id: 'catnip_candy', slot: 0, name: '캣닢 젤리 캔디', cd: 6,  buff: 'candy', dur: 25, color: '#A3E635' },
  { id: 'matatabi_churu', slot: 1, name: '마따따비 츄르', cd: 8, buff: 'churu', dur: 25, color: '#F97316' },
  { id: 'sugar_star', slot: 2, name: '설탕 별사탕', cd: 10, buff: 'star', dur: 12, color: '#FFD166' }
];

/* ---------------- 오프라인/방치 보상 ---------------- */
NH_DATA.OFFLINE913 = {
  minSec: 180,                    /* 3분 미만 생략 */
  capSec: 12 * 3600,              /* 기본 12시간 */
  capSecMill: 18 * 3600,          /* 제재소 해금 시 18시간 */
  perHour: { wood: 60, gold: 120, plank: [4, 6] },
  goldMul: [1.0, 1.5]
};
