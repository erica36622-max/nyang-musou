/* ============================================================
 * 냥이 무쌍 · 콘텐츠 데이터 (건물·상점·퀘스트·유물·일일미션·곡선)
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

/* ============================================================
 * 9-4차: 주인공(고양이 기사 SCALE 2.5) 기준 체급 동기화표
 *  - 몬스터·주민·소품·상자를 주인공 대비 어색하지 않은 비율로 키운다
 *  - 길 폭·관문 폭·사거리·충돌 반경 보정도 이 값을 기준으로 한다
 * ============================================================ */
NH_DATA.BODY = {
  hero: 2.5,
  monster: 1.62,      /* 일반 몬스터 시각 배율 */
  monRadius: 1.34,    /* 몬스터 충돌 반경 배율 */
  monReach: 1.45,     /* 몬스터 근접 사거리 배율 */
  boss: 1.5,          /* 보스 추가 배율 (기존 1.3 → 1.5) */
  elite: 1.46,        /* 엘리트 추가 배율 (기존 1.4) */
  npc: 1.42,          /* 마을 주민 = 주인공의 약 0.65~0.85 */
  prop: 1.35,         /* 마을 소품(상자·통·장작·항아리) */
  chest: 1.55,        /* 필드 보물상자 */
  campfire: 1.16,     /* 광장 모닥불 */
  gateW: 14.2,        /* 관문 폭 */
  pathW: 3.6,         /* 골목·길 폭 */
  playerR: 0.95       /* 주인공 충돌 반경 */
};

/* ---------------- 성장 곡선 ---------------- */
NH_DATA.CURVE = {
  /* 9-5차: 레벨업 필요 경험치 점증 곡선
   *   RequiredXP = (baseExp * growthRate^(Lv-1) + linearStep * (Lv-1)) * XP_MUL
   *   · 저레벨(1~10)은 지수항이 작아 경쾌하게, 고레벨(30~50+)은 지수+선형이 함께 커져
   *     한 레벨의 무게가 확실히 늘어난다. 기존 세이브(level/xp)는 그대로 이어진다.
   * 9-11차: 초반 레벨업이 너무 빠르다는 피드백 → 필요 경험치 2.35배 완만화
   *   (처치 XP는 기존 기준을 유지해 실제 레벨업 속도만 2.2~2.5배 느려진다) */
  /* 11차 C: 지수형 1.45배 곡선 — Lv.1→2는 가볍고(235), Lv.3은 Lv.1의 약 2.1배(494)로 묵직하게.
     처치 XP도 같은 base를 쓰므로 레벨당 필요 처치 수는 일정하게 유지된다. */
  XP_BASE: 100, XP_GROWTH: 1.45, XP_LINEAR: 0, XP_MUL: 2.35,
  xpReqBase(lv){
    const L = Math.max(0, (lv | 0) - 1);
    return Math.floor(this.XP_BASE * Math.pow(this.XP_GROWTH, L) + this.XP_LINEAR * L);
  },
  xpReq(lv){ return Math.floor(this.xpReqBase(lv) * this.XP_MUL); },
  /* 몬스터 1마리 처치 기본 XP — 같은 레벨 기준 약 15마리로 1레벨(완만화 이전 기준 유지) */
  killXp(lv, mult){ return Math.max(1, Math.round(this.xpReqBase(lv) / 15 * (mult == null ? 1 : mult))); },
  /* UpgradeCost = floor(base * 1.15^(Lv-1)) */
  statCost(base, lv){ return Math.floor(base * Math.pow(1.15, Math.max(0, lv - 1))); },
  enemyScale(lv){ return 1 + 0.22 * (Math.max(1, lv) - 1); },
  zoneScale: { 1: 1.0, 2: 3.1, 3: 6.4, 4: 11.5, 5: 19.0, 6: 30.0 }
};

/* ============================================================
 * 9-5차: 몬스터 레벨 vs 플레이어 레벨 밸런스
 *  - 적정(±2): 가장 효율 좋은 파밍 구간 (XP·골드 +12%)
 *  - 높은 구역(+3~): 내 피해 감소 / 받는 피해 증가 → 진입 주의
 *  - 낮은 구역(-3~): XP·골드 감소 → 위 구역으로 갈 이유를 만든다
 * ============================================================ */
NH_DATA.BALANCE = {
  okBand: 2, warnDiff: 3, dangerDiff: 6,
  hiDmgPerLv: 0.06, hiMinDmg: 0.25,
  takenPerLv: 0.05, takenMax: 1.9,
  lowXpPerLv: 0.14, lowXpMin: 0.35,
  lowGoldPerLv: 0.10, lowGoldMin: 0.40,
  okBonus: 0.12
};
NH_DATA.balance = function(playerLv, monLv){
  const B = NH_DATA.BALANCE;
  const pl = Math.max(1, playerLv | 0), ml = Math.max(1, monLv | 0);
  const diff = ml - pl;                     /* +면 몬스터가 높다 */
  let dmg = 1, taken = 1, xp = 1, gold = 1, state = 'ok';
  if (diff > B.okBand){
    const over = diff - B.okBand;
    dmg = Math.max(B.hiMinDmg, 1 - B.hiDmgPerLv * over);
    taken = Math.min(B.takenMax, 1 + B.takenPerLv * over);
    state = diff >= B.dangerDiff ? 'danger' : 'warn';
  } else if (diff < -B.okBand){
    const under = -diff - B.okBand;
    xp = Math.max(B.lowXpMin, 1 - B.lowXpPerLv * under);
    gold = Math.max(B.lowGoldMin, 1 - B.lowGoldPerLv * under);
    state = 'easy';
  } else {
    xp = 1 + B.okBonus;
    gold = 1 + B.okBonus * 0.5;
    state = 'ok';
  }
  return { diff, dmg, taken, xp, gold, state };
};
NH_DATA.balanceColor = function(state){
  return state === 'danger' ? '#FF3B5C' : state === 'warn' ? '#FFA24C' : state === 'easy' ? '#7FD8C0' : '#FFE066';
};
NH_DATA.balanceLabel = function(state){
  return state === 'danger' ? '위험' : state === 'warn' ? '주의' : state === 'easy' ? '쉬움' : '적정';
};

/* ---------------- 능력치 ---------------- */
NH_DATA.STATS = [
  { id:'atk',       name:'공격력',      icon:'⚔️', base:55, desc:'기본 공격력 +8%',           step:0.08, cap:99,  kind:'pct' },
  { id:'hp',        name:'최대 체력',   icon:'❤️', base:50, desc:'최대 체력 +20 (그리고 +6%)', step:0.06, cap:99,  kind:'hp' },
  { id:'aspd',      name:'공격 속도',   icon:'⚡', base:60, desc:'공격 속도 +4%',             step:0.04, cap:99,  kind:'pct' },
  { id:'crit',      name:'치명타 확률', icon:'🎯', base:70, desc:'치명타 +2% (최대 100%)',     step:0.02, cap:48, kind:'pct' },
  { id:'critDmg',   name:'치명타 피해', icon:'💥', base:80, desc:'치명타 피해 +8%',           step:0.08, cap:99,  kind:'pct' },
  { id:'lifesteal', name:'생명력 흡수', icon:'🩸', base:90, desc:'흡혈 +1% (최대 30%)',        step:0.01, cap:30, kind:'pct' },
  { id:'speed',     name:'이동 속도',   icon:'💨', base:45, desc:'이동 속도 +3% (최대 2.5배)', step:0.03, cap:99,  kind:'pct' },
  { id:'bag',       name:'가방 용량',   icon:'🎒', base:65, desc:'전리품 가방 +2칸',           step:2,    cap:200, kind:'flat' },
  { id:'magnet',    name:'자석 범위',   icon:'🧲', base:55, desc:'자석 범위 +0.4m',            step:0.4,  cap:99,  kind:'flat' },
  { id:'gold',      name:'골드 획득',   icon:'🪙', base:75, desc:'골드 획득 +4%',              step:0.04, cap:99,  kind:'pct' }
];

/* ---------------- 건물 ---------------- */
NH_DATA.BUILDINGS = [
  { id:'forge', name:'대장간', icon:'🔨', max:5, effect:'공격력 +6% / Lv',
    desc:'뜨거운 용광로에서 검을 벼린다. 공격력이 영구히 오른다.',
    costs:[{wood:10,ore:0},{wood:25,ore:6},{wood:60,ore:20},{wood:150,ore:50},{wood:340,ore:120}] },
  { id:'warehouse', name:'창고', icon:'📦', max:4, effect:'가방 +4칸 · 자석 +0.6m / Lv',
    desc:'전리품을 더 많이 담고, 더 멀리서 끌어온다.',
    costs:[{wood:12,ore:0},{wood:30,ore:8},{wood:75,ore:26},{wood:180,ore:70}] },
  { id:'altar', name:'소환 제단', icon:'🔮', max:3, effect:'동료 펫 소환 · 전체 피해 +5% / Lv',
    desc:'별빛 제단. 단계마다 동료 냥이가 함께 싸운다.',
    costs:[{wood:20,ore:10},{wood:55,ore:30},{wood:140,ore:80}] }
];

/* ---------------- 동료 펫 (제단 단계로 해금) ---------------- */
NH_DATA.PETS = [
  { id:'mini_nyang', name:'미니 냥이', icon:'🐾', atk:0,    magnet:2.0,  bag:4,  desc:'자석 +2m · 가방 +4' },
  { id:'star_cat',   name:'별고양이', icon:'⭐', atk:0.10, magnet:0,    bag:0,  desc:'전체 피해 +10%' },
  { id:'bear_pal',   name:'곰돌이 도우미', icon:'🐻', atk:0, magnet:1.0, bag:2, desc:'공격속도 +8% · 자석 +1m' }
];

/* ---------------- 유물 (보스 첫 처치 3택1) ---------------- */
NH_DATA.RELICS = {
  1: [
    { id:'storm_blade', name:'폭풍의 검', icon:'🌪️', desc:'공격 속도 +20%', effect:{ aspd:0.20 } },
    { id:'guard_shield', name:'수호의 방패', icon:'🛡️', desc:'최대 체력 +25%', effect:{ hpPct:0.25 } },
    { id:'greed_magnet', name:'탐욕의 자석', icon:'🧲', desc:'자석 +3m · 가방 +6칸', effect:{ magnet:3, bag:6 } }
  ],
  2: [
    { id:'flame_heart', name:'화염 심장', icon:'🔥', desc:'공격 시 3초 화상 부여', effect:{ burn:1 } },
    { id:'frost_claw', name:'서리 발톱', icon:'❄️', desc:'공격 시 40% 확률 빙결 둔화', effect:{ frost:1 } },
    { id:'gale_boots', name:'질풍의 장화', icon:'👟', desc:'이동 속도 +20% · 대시 쿨 -20%', effect:{ moveSpeed:0.20, dashCd:0.20 } }
  ],
  3: [
    { id:'star_crown', name:'별의 왕관', icon:'👑', desc:'전체 피해 +35%', effect:{ dmg:0.35 } },
    { id:'endless_sword', name:'무쌍의 검', icon:'🗡️', desc:'더블 어택 +15%', effect:{ double:0.15 } },
    { id:'eternal_heart', name:'영원의 심장', icon:'💖', desc:'흡혈 +8%', effect:{ lifesteal:0.08 } }
  ],
  4: [
    { id:'magma_core', name:'용암 심장석', icon:'🔥', desc:'공격 시 3초 화상 · 전체 피해 +12%', effect:{ burn:1, dmg:0.12 } },
    { id:'basalt_armor', name:'현무암 갑주', icon:'🛡️', desc:'최대 체력 +30%', effect:{ hpPct:0.30 } },
    { id:'fire_step', name:'불꽃 발걸음', icon:'👟', desc:'이동 속도 +18% · 대시 쿨 -18%', effect:{ moveSpeed:0.18, dashCd:0.18 } }
  ],
  5: [
    { id:'frost_heart', name:'빙하 심장', icon:'❄️', desc:'공격 시 40% 빙결 둔화 · 전체 피해 +12%', effect:{ frost:1, dmg:0.12 } },
    { id:'glacier_plate', name:'빙벽 판금', icon:'🛡️', desc:'최대 체력 +35%', effect:{ hpPct:0.35 } },
    { id:'snow_hunter', name:'설원 사냥꾼', icon:'⚡', desc:'공격 속도 +22%', effect:{ aspd:0.22 } }
  ],
  6: [
    { id:'abyss_crown', name:'심연의 왕관', icon:'👑', desc:'전체 피해 +45%', effect:{ dmg:0.45 } },
    { id:'star_veil', name:'별빛 장막', icon:'💖', desc:'흡혈 +10% · 최대 체력 +15%', effect:{ lifesteal:0.10, hpPct:0.15 } },
    { id:'void_edge', name:'공허의 날', icon:'🗡️', desc:'더블 어택 +18% · 이동 속도 +10%', effect:{ double:0.18, moveSpeed:0.10 } }
  ]
};

/* ---------------- 상점 ---------------- */
NH_DATA.SHOP = [
  { id:'wood20', name:'목재 20개', icon:'🪵', cost:{gem:10}, give:{wood:20}, desc:'건물을 지을 때 쓰는 목재' },
  { id:'ore10',  name:'광석 10개', icon:'🪨', cost:{gem:12}, give:{ore:10},  desc:'상위 건물에 쓰는 광석' },
  { id:'blue8',  name:'푸른 강화석 8개', icon:'🔷', cost:{gem:10}, give:{blue:8}, desc:'특성 리롤·무기 강화' },
  { id:'gold250', name:'골드 250', icon:'🪙', cost:{gem:8},  give:{gold:250}, desc:'능력치 강화에 쓰는 골드' },
  { id:'regen',  name:'즉시 리젠', icon:'🌱', cost:{gem:6},  give:{respawn:1}, desc:'나무·광석을 모두 다시 자라게' },
  { id:'heal',   name:'전체 회복', icon:'💗', cost:{gem:3},  give:{heal:1},   desc:'HP를 즉시 가득 채운다' },
  { id:'buff',   name:'축복 (20분 XP 2배)', icon:'✨', cost:{gem:15}, give:{buff:1}, desc:'20분 동안 경험치 2배' }
];

/* ---------------- 퀘스트 (미니 퀘스트 가이드, 순차 진행) ---------------- */
NH_DATA.QUESTS = [
  { id:'q1',  text:'슬라임·고블린 12마리 처치', type:'kill',  target:12, reward:{gold:150,gems:10} },
  { id:'q2',  text:'나무 8개 캐기 (다가가면 자동 채집)', type:'wood', target:8, reward:{blue:6,gold:80} },
  { id:'q3',  text:'대장간 부지에 통나무 납품', type:'supply', target:15, reward:{gems:40} },
  { id:'q4',  text:'전리품 가방 1회 정산 (마을 빛의 원)', type:'settle', target:1, reward:{gold:200} },
  { id:'q5',  text:'1구역 보스 「왕관 슬라임」 처치', type:'boss', target:1, reward:{gems:120,blue:15} },
  { id:'q6',  text:'광석 10개 캐기 (2구역)',     type:'ore',  target:10, reward:{gems:30,wood:30} },
  { id:'q7',  text:'창고 짓기',                  type:'build', target:2,  reward:{gems:40} },
  { id:'q8',  text:'무기 3개 합성 (장비 탭)',     type:'merge', target:1,  reward:{gems:60} },
  { id:'q9',  text:'2구역 보스 「독버섯 여왕」 처치', type:'boss', target:2, reward:{gems:200,blue:30} },
  { id:'q10', text:'3구역 보스 「별을 삼킨 흑묘」 처치', type:'boss', target:3, reward:{gems:400,blue:60} },
  { id:'q11', text:'4구역 보스 「용암 심장」 처치', type:'boss', target:4, reward:{gems:600,blue:90} },
  { id:'q12', text:'5구역 보스 「서리 표범」 처치', type:'boss', target:5, reward:{gems:900,blue:130} },
  { id:'q13', text:'6구역 보스 「심연의 별망령」 처치', type:'boss', target:6, reward:{gems:1400,blue:200} }
];

/* ---------------- 일일 미션 ---------------- */
NH_DATA.DAILY = [
  { id:'d_kill', text:'몬스터 50마리 처치', type:'kill', target:50, gems:30 },
  { id:'d_pull', text:'무기 뽑기 3회',     type:'pull', target:3,  gems:20 },
  { id:'d_boss', text:'보스 1마리 처치',   type:'boss', target:1,  gems:40 }
];

/* ---------------- 가챠 설정 ---------------- */
NH_DATA.GACHA = {
  COST1: 25,
  COST10: 220,
  /* 11차 C: 천장 60회 (전설 확정) */
  PITY: 60,
  FREE_DAILY: 1
};

/* ---------------- 던전(보스 레이드 예약 시간) ---------------- */
NH_DATA.DUNGEON = {
  raidCd: 45
};
