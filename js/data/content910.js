/* ============================================================
 * 냥이 무쌍 · 9-10차 콘텐츠 데이터
 *  - 신규 상점 아이템 5종(골드 구매 · 실제 효과 연동)
 *  - 점증 비용/순차 해금 사다리 (나무토막 50 → 목판 10/20/35/50/65)
 *  - 필드 미니게임 2종 설정
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

/* ---------------- 신규 상점 아이템 5종 ---------------- */
NH_DATA.SHOP910 = [
  {
    id: 'catnip_candy', name: '캣닢 젤리 캔디', icon: 'catnip_candy', price: 120,
    kind: 'buff', dur: 25, color: '#A3E635',
    desc: '25초간 이동속도 +18% · 채집/공격 리듬 가속',
    detail: '냥이가 캣닢 젤리를 핥으면 발이 가벼워져요. 이동속도 +18%, 공격·채집 속도 +10% (25초)'
  },
  {
    id: 'matatabi_churu', name: '마따따비 츄르', icon: 'matatabi_churu', price: 150,
    kind: 'buff', dur: 25, color: '#F97316',
    desc: '25초간 공격력 +15% · 최대 체력 30% 즉시 회복',
    detail: '마따따비 향이 진한 츄르. 공격력 +15% (25초) + 지금 체력의 30% 즉시 회복'
  },
  {
    id: 'feather_bait', name: '고양이 깃털 낚시 미끼', icon: 'feather_bait', price: 80,
    kind: 'bait', dur: 300, color: '#38BDF8',
    desc: '5분간 수변·해변 낚시 보너스 드롭 · 황금 물고기 확률 ↑',
    detail: '수변·해변에서 물고기를 잡으면 보너스 드롭이 붙고, 황금 물고기 확률이 3배가 됩니다 (5분)'
  },
  {
    id: 'sparkle_bell', name: '반짝이 방울', icon: 'sparkle_bell', price: 200,
    kind: 'currency', cur: 'sparkle', n: 1, color: '#FFD166',
    desc: '상점 특별 교환·소장/장식 연계 재화',
    detail: '냥이 방울 리듬 미니게임 보상. 상점 특별 교환대에서 상위 재료·보석으로 교환하거나 마을 장식에 씁니다.'
  },
  {
    id: 'nyang_stamp', name: '냥이 우표', icon: 'nyang_stamp', price: 250,
    kind: 'currency', cur: 'stamp', n: 1, color: '#A78BFA',
    desc: '상점 교환·도감/진열 연계 수집 재화',
    detail: '숨은 발자국 미니게임 보상. 상점 교환·도감 진열에 쓰는 수집 재화입니다.'
  }
];

/* 특별 교환 (반짝이 방울 · 냥이 우표) */
NH_DATA.SPECIAL_EX = [
  { id: 'ex_bell_gem', cur: 'sparkle', n: 3, give: 'gems', giveN: 45, name: '보석 45', color: '#67E8F9' },
  { id: 'ex_bell_ruby', cur: 'sparkle', n: 5, give: 'gem_ruby', giveN: 1, name: '루비 원석 1', color: '#EF4444' },
  { id: 'ex_bell_iron', cur: 'sparkle', n: 2, give: 'iron_ingot', giveN: 1, name: '강철 괴 1', color: '#CBD5E1' },
  { id: 'ex_stamp_egg', cur: 'stamp', n: 4, give: 'pet_egg', giveN: 1, name: '점박이 알 1', color: '#F9A8D4' },
  { id: 'ex_stamp_rune', cur: 'stamp', n: 3, give: 'rune_tablet', giveN: 1, name: '룬 석판 1', color: '#A78BFA' },
  { id: 'ex_stamp_blue', cur: 'stamp', n: 2, give: 'blue', giveN: 12, name: '청사진 12', color: '#60A5FA' }
];

/* ---------------- 점증 비용 · 순차 해금 사다리 ---------------- */
/* 1단계: 나무토막 50 → 제재소 / 2단계부터 목판 10·20·35·50·65 + 부재료 + 선행 해금 */
NH_DATA.UNLOCK_STEPS = [
  {
    id: 'mill', stage: 1, name: '목재 제재소', color: '#D9A05B',
    cost: { log: 50 }, pre: [],
    effect: '제재소 3D 건물·발판·가공 UI 활성',
    desc: '채집한 나무토막(원목) 50개를 모아 마을 동쪽에 세우는 첫 시설. 여기서 목판을 제재합니다.'
  },
  {
    id: 'saw2', stage: 2, name: '제재대 확장', color: '#C1854A',
    cost: { plank: 10, wood: 20 }, pre: ['mill'],
    effect: '한 번에 목판 2장 제작(나무토막 9개) · 최대치 버튼 개방',
    desc: '제재대를 넓혀 한 번에 목판 2장을 켠다. 이후 모든 시설의 핵심 재료가 목판으로 바뀐다.'
  },
  {
    id: 'forge2', stage: 3, name: '대장간 단조 시설', color: '#F97316',
    cost: { plank: 20, ore: 15 }, pre: ['saw2'],
    effect: '무기 강화 Lv.5+ 개방 (강화마다 목판 2개 소모)',
    desc: '단조 풀무와 모루를 들인다. 무기를 5강 이상으로 벼리려면 목판이 받쳐 줘야 한다.'
  },
  {
    id: 'hatch2', stage: 4, name: '펫 알 부화실', color: '#9B5DE5',
    cost: { plank: 35, frost_crystal: 3 }, pre: ['forge2'],
    effect: '영웅·전설 등급 알 부화 개방 (부화마다 목판 3개)',
    desc: '온도 조절 부화실. 상위 등급 알은 목판으로 짠 보온 틀에서만 깨어난다.'
  },
  {
    id: 'shop2', stage: 5, name: '상점 특별 교환대', color: '#FFD166',
    cost: { plank: 50, gold: 1200 }, pre: ['hatch2'],
    effect: '반짝이 방울·냥이 우표 특별 교환 개방',
    desc: '수집 재화를 상위 재료로 바꾸는 특별 교환대. 목판 50장으로 진열대를 세운다.'
  },
  {
    id: 'gate2', stage: 6, name: '포탈·패드·신단 정비', color: '#A855F7',
    cost: { plank: 65, iron_ingot: 4 }, pre: ['shop2'],
    effect: '포탈·가속/회복 패드·버프 신단 효과 +20%',
    desc: '마을의 이동 장치와 신단을 목판 골조로 손본다. 귀환·가속·버프가 더 강해진다.'
  }
];

/* 제재소 제작 규칙 */
NH_DATA.MILL = {
  logsPerPlank: 5,
  logsPerPlank2: 9,      /* 제재대 확장 후: 9개 → 2장 */
  planksPer2: 2
};

/* ---------------- 필드 미니게임 2종 ---------------- */
NH_DATA.MINIGAME = {
  bell: {
    id: 'bell', name: '냥이 방울 리듬 두드리기', short: '방울 리듬',
    dur: 20, targets: 8, cd: 15, color: '#FFD166',
    rewardFull: { sparkle: [2, 3], gold: [120, 180] },
    partialMin: 4, rewardPart: { sparkle: [1, 1], gold: [60, 90] },
    desc: '20초 안에 방울 표적 8개를 두드려라! 8개 성공 시 반짝이 방울 2~3개 + 골드'
  },
  paw: {
    id: 'paw', name: '숨은 냥이 발자국 따라가기', short: '발자국 추적',
    dur: 30, steps: 6, cd: 15, color: '#FF8FAB',
    reward: { stamp: [1, 2], item: ['catnip_candy', 'matatabi_churu'] },
    desc: '30초 안에 바닥 발자국 6스텝을 따라 숨은 냥이 포켓에 도달! 냥이 우표 1~2개 + 간식 1개'
  }
};
