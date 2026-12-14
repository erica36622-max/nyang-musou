/* ============================================================
 * 냥이 무쌍 · 9-11차 마을 거리 건물 3종 데이터
 *  - 냥이 베이커리(츄르 카페) → 냥이 우체국(전령 초소) → 냥이 잡화점(젤리 공방)
 *  - 선행: 목재 제재소 해금 → 베이커리 → 우체국 → 잡화점 (점증 순차 해금)
 *  - 발판 효과·쿨타임·안내 문구·상징색
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

NH_DATA.STREET911 = [
  {
    id: 'bakery', kind: 'bakery', stage: 1,
    name: '냥이 베이커리', sub: '츄르 카페',
    color: '#FF8FAB', deep: '#FF5D8F', soft: '#FFE3E8',
    pre: ['mill'],
    cost: { plank: 10, log: 60 },
    cd: 12, buff: 18, heal: 0.09,
    effect: '체력 9% 회복 + 채집·이동 리듬 버프 18초',
    detail: '따뜻한 크림과 로즈 링이 퍼지며 체력이 차오르고, 18초 동안 채집·이동 리듬이 12% 빨라집니다. 캣닢 젤리 캔디·마따따비 츄르 힌트도 함께 알려 줍니다.',
    tip: '따끈한 빵 냄새 · 발판에 서면 체력과 손놀림이 살아나요'
  },
  {
    id: 'post', kind: 'post', stage: 2,
    name: '냥이 우체국', sub: '전령 초소',
    color: '#3F8F7A', deep: '#2F6E5C', soft: '#E4F7F1',
    pre: ['bakery'],
    cost: { plank: 20, log: 100, spore_jelly: 50 },
    cd: 8,
    effect: '퀘스트·탐험·미니게임 동선 안내',
    detail: '전령이 지금 가야 할 곳을 발바닥 길로 안내합니다. 진행 중인 퀘스트, 방울 리듬(20초), 숨은 발자국(30초), 던전 포털 중 가장 가까운 동선을 짚어 줍니다.',
    tip: '전령 초소 · 발판에 서면 깃발과 종이 울리며 동선을 알려 줘요'
  },
  {
    id: 'store', kind: 'store', stage: 3,
    name: '냥이 잡화점', sub: '젤리 공방',
    color: '#B4711A', deep: '#8A530F', soft: '#FFF3D6',
    pre: ['post'],
    cost: { plank: 35, log: 150 },
    alt: { sparkle: 2, stamp: 1 },
    cd: 10,
    effect: '신규 아이템 5종 교환·활용 안내 + 젤리 연계 피드백',
    detail: '캣닢 젤리 캔디·마따따비 츄르·깃털 미끼·반짝이 방울·냥이 우표의 쓰임을 한 번에 정리해 주고, 포자 젤리를 반짝이 방울로 바꾸는 교환소를 열어 줍니다.',
    tip: '젤리 공방 · 발판에 서면 진열대가 반짝이며 교환 안내가 떠요'
  }
];

NH_DATA.STREET911_BY_ID = {};
for (const d of NH_DATA.STREET911) NH_DATA.STREET911_BY_ID[d.id] = d;

/* 신규 아이템 5종 활용 안내 (잡화점 발판) */
NH_DATA.STREET911_GUIDE = [
  { icon: 'catnip_candy', text: '캣닢 젤리 캔디 120골드 · 25초 이동 +18%' },
  { icon: 'matatabi_churu', text: '마따따비 츄르 150골드 · 25초 공격 +15% · 체력 30%' },
  { icon: 'feather_bait', text: '깃털 낚시 미끼 80골드 · 5분 수변 보너스 드롭' },
  { icon: 'sparkle_bell', text: '반짝이 방울 200골드 · 특별 교환 재화' },
  { icon: 'nyang_stamp', text: '냥이 우표 250골드 · 교환·도감 수집 재화' }
];
