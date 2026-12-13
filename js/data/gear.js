/* ============================================================
 * 냥이 무쌍 · 8차: 장비(투구·갑옷·방패·망토·부적) 데이터
 * 등급은 무기와 같은 8단계 색을 재사용한다.
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

NH_DATA.GEAR = {
  SLOTS: [
    { id: 'helmet', name: '투구', short: '투구' },
    { id: 'weapon', name: '무기', short: '무기' },
    { id: 'cape', name: '망토', short: '망토' },
    { id: 'armor', name: '갑옷', short: '갑옷' },
    { id: 'shield', name: '방패', short: '방패' },
    { id: 'charm', name: '부적', short: '부적' }
  ],

  /* 4단계 외형 티어 × 5부위 */
  ITEMS: {
    helmet: [
      { id: 'leather_cap', name: '가죽 두건', slot: 'helmet', tier: 0, shape: 'cap', color: '#B45309', hp: 12, atk: 0, desc: '가볍게 머리를 감싸는 두건' },
      { id: 'iron_helm', name: '철 투구', slot: 'helmet', tier: 1, shape: 'helm', color: '#7E889B', hp: 26, atk: 2, desc: '코바를 세운 튼튼한 철 투구' },
      { id: 'horn_helm', name: '뿔 투구', slot: 'helmet', tier: 2, shape: 'horn', color: '#8B77E8', hp: 44, atk: 5, desc: '황금 뿔이 솟은 전사의 투구' },
      { id: 'gold_crown', name: '별빛 왕관', slot: 'helmet', tier: 3, shape: 'crown', color: '#FBBF24', hp: 72, atk: 9, desc: '별빛이 흐르는 고양이 왕관' }
    ],
    armor: [
      { id: 'cloth_armor', name: '천 갑옷', slot: 'armor', tier: 0, shape: 'cloth', color: '#FFF7E8', tint: '#FFF7E8', hp: 16, atk: 0, desc: '부드러운 천으로 만든 갑옷' },
      { id: 'iron_armor', name: '철 갑옷', slot: 'armor', tier: 1, shape: 'plate', color: '#94A3B8', tint: '#E8EDF6', hp: 34, atk: 2, desc: '견갑이 달린 철판 갑옷' },
      { id: 'knight_armor', name: '기사 갑옷', slot: 'armor', tier: 2, shape: 'plate', color: '#7DD3FC', tint: '#DCEEFF', hp: 58, atk: 4, desc: '푸른 광택의 기사단 갑옷' },
      { id: 'gold_armor', name: '황금 성갑', slot: 'armor', tier: 3, shape: 'gold', color: '#FBBF24', tint: '#FFE9AE', hp: 92, atk: 7, desc: '빛을 머금은 황금 성갑' }
    ],
    shield: [
      { id: 'wood_shield', name: '나무 방패', slot: 'shield', tier: 0, color: '#B45309', hp: 10, atk: 0, desc: '가볍고 튼튼한 나무 방패' },
      { id: 'iron_shield', name: '철 방패', slot: 'shield', tier: 1, color: '#7E889B', hp: 22, atk: 1, desc: '가장자리를 두른 철 방패' },
      { id: 'spike_shield', name: '가시 방패', slot: 'shield', tier: 2, color: '#A78BFA', hp: 38, atk: 3, desc: '가시가 박힌 보라 방패' },
      { id: 'star_shield', name: '별 수호 방패', slot: 'shield', tier: 3, color: '#FBBF24', hp: 62, atk: 5, desc: '별빛이 감도는 수호 방패' }
    ],
    cape: [
      { id: 'cloth_cape', name: '여행 망토', slot: 'cape', tier: 0, color: '#92400E', hp: 8, atk: 0, desc: '여행자들이 두르는 망토' },
      { id: 'red_cape', name: '붉은 망토', slot: 'cape', tier: 1, color: '#B91C1C', hp: 18, atk: 1, desc: '기사단의 붉은 망토' },
      { id: 'violet_cape', name: '별의 망토', slot: 'cape', tier: 2, color: '#7C3AED', hp: 30, atk: 3, desc: '별가루가 흩날리는 망토' },
      { id: 'gold_cape', name: '황금 예복', slot: 'cape', tier: 3, color: '#F59E0B', hp: 48, atk: 4, desc: '황금실로 수놓은 예복 망토' }
    ],
    charm: [
      { id: 'clover_charm', name: '클로버 부적', slot: 'charm', tier: 0, color: '#4ADE80', hp: 4, atk: 1, desc: '행운을 부르는 네잎 클로버' },
      { id: 'star_charm', name: '별가루 부적', slot: 'charm', tier: 1, color: '#67E8F9', hp: 8, atk: 2, desc: '별가루를 담은 목걸이' },
      { id: 'moon_charm', name: '달빛 부적', slot: 'charm', tier: 2, color: '#C084FC', hp: 14, atk: 4, desc: '달빛을 담아 빛나는 부적' },
      { id: 'sun_charm', name: '태양 부적', slot: 'charm', tier: 3, color: '#FDE047', hp: 22, atk: 6, desc: '작은 태양을 품은 부적' }
    ]
  },

  /* 티어별 이름 */
  TIER_NAME: ['기본', '강화', '상급', '전설'],

  all(){
    const out = [];
    for (const slot in this.ITEMS){
      for (const it of this.ITEMS[slot]) out.push(it);
    }
    return out;
  },
  item(id){
    const groups = this.ITEMS;
    for (const slot in groups){
      const f = groups[slot].find(x => x.id === id);
      if (f) return f;
    }
    return null;
  },
  byTier(slot, tier){
    const arr = this.ITEMS[slot] || [];
    return arr[Math.max(0, Math.min(arr.length - 1, tier))];
  },
  /* 외형/등급 색 (티어 → 무기 등급 색 재사용) */
  tierColor(tier){
    const map = ['#b9c2d8', '#7fe0a8', '#63b6ff', '#bf8bff', '#ffcf5c'];
    return map[Math.max(0, Math.min(map.length - 1, tier))];
  }
};
