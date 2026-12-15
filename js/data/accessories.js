/* ============================================================
 * 냥이 무쌍 · 11차 배치 D (?v=35) · 장신구 4슬롯 데이터
 *  - 반지(ring) · 목걸이(necklace) · 망토(cloak) · 부적(charm)
 *  - 4대 대표 세트: 붉은 냥이 광전사 · 집사 소환수 · 별빛 원소 · 황금 탐험가
 *  - 세트 2부위 / 4부위 시너지 (COMBAT_SKILLS_BUILD_SPEC.md)
 *  - 드롭 · 상점(보석) · 장착 UI 공용 데이터
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

NH_DATA.ACC = {
  SLOTS: [
    { id: 'ring',     name: '반지',   role: '공격 · 치명', short: '반지' },
    { id: 'necklace', name: '목걸이', role: '속성 · 쿨감', short: '목걸이' },
    { id: 'cloak',    name: '망토',   role: '생존 · 이동', short: '망토' },
    { id: 'charm',    name: '부적',   role: '특수 · 유틸', short: '부적' }
  ],

  /* 등급 색은 무기 등급 색을 그대로 재사용
     ?v=36: 배열과 같은 이름의 메서드가 서로를 덮어써 gradeName/gradeColor 가
     undefined 를 돌려주던 문제를 고친다 (장신구 탭 서브텍스트 'undefined' 노출) */
  GRADES: [0, 1, 2, 3],
  GRADE_NAMES: ['기본', '희귀', '영웅', '전설'],
  GRADE_COLORS: ['#b9c2d8', '#63b6ff', '#bf8bff', '#ffcf5c'],

  /* 대표 세트 4종 */
  SETS: {
    berserk: {
      id: 'berserk', name: '붉은 냥이 광전사', icon: '🩸', color: '#FF5D78',
      two: { text: '흡혈 +5%', lifesteal: 5 },
      four: { text: 'HP 50% 미만 시 공속 +30% · 공격력 +25%', lowHpAspd: 0.30, lowHpAtk: 0.25 }
    },
    butler: {
      id: 'butler', name: '집사 소환수', icon: '🐾', color: '#7DD3A0',
      two: { text: '펫 공격력 +35%', petAtk: 35 },
      four: { text: '펫 1마리 추가 출격(최대 4마리) · 펫 공속 +25%', petExtra: 1, petAspd: 25 }
    },
    starlight: {
      id: 'starlight', name: '별빛 원소', icon: '⚡', color: '#9B5DE5',
      two: { text: '속성 연쇄 피해 +40%', chainDmg: 0.40 },
      four: { text: '스킬 쿨타임 -20% · 스킬 사용 시 마법탄 2발', cdr: 20, skillBolts: 2 }
    },
    golden: {
      id: 'golden', name: '황금 탐험가', icon: '💎', color: '#FFC93C',
      two: { text: '이동속도 +15% · 자석 +2m', moveSpeed: 15, magnet: 2 },
      four: { text: '보스·상자 드롭률 +30% · 골드 +25%', drop: 30, gold: 25 }
    }
  },

  /* stat 키
   * atkPct(%) · crit(소수) · critDmg(%) · cdr(%) · elemDmg(%) · moveSpeed(%)
   * dodge(%) · reduce(%) · dashCd(%) · petAtk(%) · lifesteal(%) · gold(%) · drop(%) · magnet(m)
   */
  ITEMS: [
    /* ---------- 기본(무소속) · 초반 드롭 ---------- */
    { id: 'paw_ring',    slot: 'ring',     set: null, grade: 0, name: '발바닥 반지',   stats: { atkPct: 4, crit: 0.02 }, desc: '냥이 발바닥을 새긴 가느다란 은반지.' },
    { id: 'bell_choker', slot: 'necklace', set: null, grade: 0, name: '방울 목걸이',   stats: { cdr: 4, elemDmg: 4 },    desc: '딸랑딸랑, 작은 방울이 달린 가죽 목걸이.' },
    { id: 'mint_cape',   slot: 'cloak',    set: null, grade: 0, name: '민트 여행 망토', stats: { moveSpeed: 5, reduce: 2 },desc: '가볍게 휘날리는 민트빛 천 망토.' },
    { id: 'clover_tag',  slot: 'charm',    set: null, grade: 0, name: '네잎 부적',     stats: { gold: 6, lifesteal: 1 }, desc: '행운을 부르는 네잎 클로버 부적.' },

    /* ---------- 🩸 붉은 냥이 광전사 ---------- */
    { id: 'berserk_ring',     slot: 'ring',     set: 'berserk', grade: 2, name: '광전사의 송곳니 반지', stats: { atkPct: 9, crit: 0.04, critDmg: 8 }, desc: '송곳니를 깎아 만든 붉은 반지. 피가 끓는다.' },
    { id: 'berserk_necklace', slot: 'necklace', set: 'berserk', grade: 2, name: '핏빛 목걸이',       stats: { atkPct: 5, cdr: 6, lifesteal: 2 },      desc: '붉은 보석이 심장처럼 맥동하는 목걸이.' },
    { id: 'berserk_cloak',    slot: 'cloak',    set: 'berserk', grade: 2, name: '전투광 망토',       stats: { moveSpeed: 6, reduce: 4, atkPct: 3 },  desc: '찢어진 자락이 싸움을 부르는 붉은 망토.' },
    { id: 'berserk_charm',    slot: 'charm',    set: 'berserk', grade: 2, name: '투지의 부적',       stats: { lifesteal: 4, atkPct: 5 },             desc: '아무리 맞아도 물러서지 않게 해 주는 부적.' },

    /* ---------- 🐾 집사 소환수 ---------- */
    { id: 'butler_ring',      slot: 'ring',     set: 'butler', grade: 2, name: '집사 인장 반지',    stats: { petAtk: 12, atkPct: 4 },               desc: '집사 가문의 인장이 찍힌 반지.' },
    { id: 'butler_necklace',  slot: 'necklace', set: 'butler', grade: 2, name: '동료의 방울',       stats: { petAtk: 12, cdr: 5 },                  desc: '동료들의 이름이 하나씩 새겨진 방울 목걸이.' },
    { id: 'butler_cloak',     slot: 'cloak',    set: 'butler', grade: 2, name: '집사 제복 망토',    stats: { petAtk: 12, moveSpeed: 5 },            desc: '단정한 제복 위로 흐르는 짧은 망토.' },
    { id: 'butler_charm',     slot: 'charm',    set: 'butler', grade: 2, name: '간식 주머니 부적',  stats: { petAtk: 12, gold: 8 },                 desc: '동료들이 좋아하는 간식이 가득한 주머니.' },

    /* ---------- ⚡ 별빛 원소 ---------- */
    { id: 'star_ring',        slot: 'ring',     set: 'starlight', grade: 3, name: '별빛 고리',      stats: { elemDmg: 12, crit: 0.03 },             desc: '별가루가 박혀 은은하게 빛나는 고리.' },
    { id: 'star_necklace',    slot: 'necklace', set: 'starlight', grade: 3, name: '유성 목걸이',    stats: { elemDmg: 14, cdr: 10 },                desc: '작은 유성이 궤도를 도는 목걸이.' },
    { id: 'star_cloak',       slot: 'cloak',    set: 'starlight', grade: 3, name: '은하수 망토',    stats: { elemDmg: 10, moveSpeed: 7, dodge: 4 },desc: '별가루가 흘러내리는 남색 망토.' },
    { id: 'star_charm',       slot: 'charm',    set: 'starlight', grade: 3, name: '원소 결정 부적', stats: { elemDmg: 12, cdr: 6 },                 desc: '불·물·번개가 하나로 엉킨 결정 부적.' },

    /* ---------- 💎 황금 탐험가 ---------- */
    { id: 'gold_ring',        slot: 'ring',     set: 'golden', grade: 2, name: '황금 동전 반지',  stats: { gold: 14, atkPct: 4 },                 desc: '옛 왕국의 금화를 구부려 만든 반지.' },
    { id: 'gold_necklace',    slot: 'necklace', set: 'golden', grade: 2, name: '나침반 목걸이',   stats: { drop: 12, cdr: 5 },                    desc: '보물이 있는 쪽으로 바늘이 흔들린다.' },
    { id: 'gold_cloak',       slot: 'cloak',    set: 'golden', grade: 2, name: '탐험가의 외투',   stats: { moveSpeed: 9, dodge: 3 },              desc: '주머니가 잔뜩 달린 튼튼한 탐험 외투.' },
    { id: 'gold_charm',       slot: 'charm',    set: 'golden', grade: 2, name: '보물지도 부적',   stats: { gold: 10, drop: 10 },                  desc: '낡은 보물지도 조각을 코팅한 부적.' }
  ],

  byId(id){ for (const it of this.ITEMS) if (it.id === id) return it; return null; },
  slotById(id){ for (const s of this.SLOTS) if (s.id === id) return s; return null; },
  setById(id){ return id ? (this.SETS[id] || null) : null; },
  ofSlot(slot){ return this.ITEMS.filter(i => i.slot === slot); },
  ofSet(set){ return this.ITEMS.filter(i => i.set === set); },
  gradeColor(g){ return this.GRADE_COLORS[Math.max(0, Math.min(3, g | 0))]; },
  gradeName(g){ return this.GRADE_NAMES[Math.max(0, Math.min(3, g | 0))]; },
  /* 같은 세트 4부위를 모두 모았는지 판단할 때 쓰는 세트별 부위 수 */
  setPieces(set){ return this.ITEMS.filter(i => i.set === set).length || 4; },
  /* 상점 로테이션(하루 단위 · 날짜 시드) — 보석 구매 */
  shopList(dayKey){
    const all = this.ITEMS.filter(i => i.grade >= 2);
    let seed = 17;
    const s = String(dayKey || '');
    for (let i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) % 100000;
    const picks = [];
    const used = {};
    for (let i = 0; i < 4 && picks.length < all.length; i++){
      let idx = (seed + i * 7 + i * i * 3) % all.length;
      let guard = 0;
      while (used[idx] && guard++ < all.length) idx = (idx + 1) % all.length;
      used[idx] = 1;
      picks.push(all[idx]);
    }
    return picks;
  },
  price(it){
    if (!it) return { gems: 0 };
    return { gems: [18, 40, 70, 110][Math.max(0, Math.min(3, it.grade))] || 40 };
  }
};
