/* ============================================================
 * 냥이 무쌍 · 몬스터 & 구역 & 무리(캠프) 데이터
 * 9-2차: 중앙 마을(0,0) + 서쪽 무인도 + 1~6구역 다구역 월드
 *  - 각 구역은 중심(cx,cz)·반지름(r)·고도(h)·바닥 HEX 색을 갖는다
 *  - gate: 마을 쪽 관문 좌표 / boss: 구역 안쪽 보스 제단 좌표
 *  - 9-3차 나무·재료, 9-5차 몬스터 24종은 이 구조에 그대로 얹으면 된다
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

/* ---------------- 6구역 월드 ---------------- */
NH_DATA.ZONES = [
  { id:1, name:'포자 버섯 초원', short:'1구역', lv:[1,6],
    lvLabel:'Lv.1~6', cx:0, cz:-66, r:30, h:0.85,
    color:'#70E000', sub:'#57CC99', floorA:'#70E000', floorB:'#57CC99',
    sky:'#a9e8c4', fog:'#cdf2dc', hemi:'#d8f6ff', ground:'#5fa878', gateColor:'#86EFAC',
    gate:{ x:0, z:-37 }, boss:{ x:0, z:-88 },
    respawn:'포자 초원의 슬라임과 고블린이 통통 튄다.',
    desc:'별빛 포자가 흩날리는 초원. 첫걸음이 되는 사냥터.' },

  { id:2, name:'안개 랜턴 유령 숲', short:'2구역', lv:[7,14],
    lvLabel:'Lv.7~14', cx:60, cz:-44, r:30, h:1.20,
    color:'#2D6A4F', sub:'#1B4332', floorA:'#2D6A4F', floorB:'#1B4332',
    sky:'#9fc4bd', fog:'#8fb4b0', hemi:'#bcd8e8', ground:'#416b57', gateColor:'#5EEAD4',
    gate:{ x:36.6, z:-26.9 }, boss:{ x:77.7, z:-57.0 },
    respawn:'안개가 짙은 숲. 랜턴 불빛이 길을 밝힌다.',
    desc:'이끼와 랜턴이 늘어진 딥그린 숲. 망령이 배회한다.' },

  { id:3, name:'수정 광맥 협곡', short:'3구역', lv:[15,24],
    lvLabel:'Lv.15~24', cx:98, cz:4, r:30, h:1.60,
    color:'#495057', sub:'#6C757D', floorA:'#495057', floorB:'#6C757D',
    sky:'#b9c3d6', fog:'#aab6c8', hemi:'#cfe0ff', ground:'#5b6472', gateColor:'#93C5FD',
    gate:{ x:69.0, z:2.8 }, boss:{ x:120.0, z:4.4 },
    respawn:'바위 협곡에 수정이 박혀 있다. 채굴꾼의 흔적.',
    desc:'슬레이트 절벽 사이로 푸른 수정 광맥이 뻗은 협곡.' },

  { id:4, name:'잿빛 화산 용암지대', short:'4구역', lv:[25,34],
    lvLabel:'Lv.25~34', cx:66, cz:58, r:30, h:1.40,
    color:'#2B2D42', sub:'#FF6B35', floorA:'#2B2D42', floorB:'#3A3D57',
    lava:'#FF6B35', lava2:'#FF9F1C',
    sky:'#c08a7a', fog:'#8f6b62', hemi:'#ffc9a8', ground:'#4a3f42', gateColor:'#FF9F1C',
    gate:{ x:44.2, z:38.9 }, boss:{ x:82.5, z:72.5 },
    respawn:'잿빛 바닥, 용암 균열이 지글거린다.',
    desc:'현무암 지대를 가로지르는 용암 균열. 불티가 튄다.' },

  { id:5, name:'서리 빙하 설원', short:'5구역', lv:[35,44],
    lvLabel:'Lv.35~44', cx:6, cz:88, r:30, h:1.90,
    color:'#F8F9FA', sub:'#A8DADC', floorA:'#F8F9FA', floorB:'#E4F1F5',
    ice:'#A8DADC',
    sky:'#cfe6f5', fog:'#d8ecf6', hemi:'#e8f6ff', ground:'#b9d3de', gateColor:'#BAE6FD',
    gate:{ x:4.0, z:59.1 }, boss:{ x:7.5, z:110.0 },
    respawn:'눈보라가 몰아친다. 빙판이 미끄럽다.',
    desc:'끝없이 펼쳐진 눈밭과 푸른 빙판. 서리 짐승의 영역.' },

  { id:6, name:'별빛 심연 성소', short:'6구역', lv:[45,50],
    lvLabel:'Lv.45~50+', cx:-26, cz:46, r:21, h:2.30,
    color:'#241B35', sub:'#FFD166', floorA:'#241B35', floorB:'#33264A',
    gold:'#FFD166',
    sky:'#4b3a6b', fog:'#3a2f55', hemi:'#c9b8ff', ground:'#2f2645', gateColor:'#FFD166',
    gate:{ x:-16.2, z:28.6 }, boss:{ x:-32.4, z:57.3 },
    respawn:'별가루가 내려앉는 심연 성소. 금빛 문양이 빛난다.',
    desc:'바다 끝 절벽 위, 자정보라 밤하늘 성소. 최종 사냥터.' }
];

/* ============================================================
 * 9-3차: 구역별 특색 나무 8종 & 고유 원목
 *  - kind: 노드 종류(world.addNode / Gather.hit 공용)
 *  - zone: 0=마을, 'island'=무인도, 1~6=구역
 *  - log: 벌목 시 드롭되는 재료 id · logName: 표시 이름
 * ============================================================ */
NH_DATA.TREES = [
  { kind:'oak',    name:'참나무',         zone:0,       log:'wood',       logName:'일반 목재',     logBeam:'#C79A5B' },
  { kind:'palm',   name:'야자수',         zone:'island', log:'log_palm',   logName:'야자 통나무',   logBeam:'#F4D35E' },
  { kind:'cherry', name:'솜사탕 벚꽃나무', zone:1,       log:'log_cherry', logName:'벚꽃 원목',     logBeam:'#FF9EC4' },
  { kind:'willow', name:'달빛 버드나무',   zone:2,       log:'log_willow', logName:'버드나무 원목', logBeam:'#8FD6C0' },
  { kind:'fossil', name:'화석 소나무',     zone:3,       log:'log_fossil', logName:'화석 원목',     logBeam:'#D6C7A1' },
  { kind:'maple',  name:'불꽃 단풍나무',   zone:4,       log:'log_flame',  logName:'화염 원목',     logBeam:'#FF9F1C' },
  { kind:'frost',  name:'서리 전나무',     zone:5,       log:'log_frost',  logName:'서리 원목',     logBeam:'#BAE6FD' },
  { kind:'star',   name:'별빛 고목',       zone:6,       log:'log_star',   logName:'별빛 원목',     logBeam:'#FFD166' }
];

/* 노드 종류 → 원목 재료·표시 이름 (hero/workers/ui 공용) */
NH_DATA.TREE_LOG = {};
NH_DATA.TREE_NAME = {};
for (const t of NH_DATA.TREES){ NH_DATA.TREE_LOG[t.kind] = t.log; NH_DATA.TREE_NAME[t.kind] = t.name; }

/* ============================================================
 * 9-3차: 구역별 채집 재료 (채집 노드에서 실제로 드롭된다)
 *  rock: 바위 채집 보너스 · ore: 광맥 채집 보너스 · bark: 나무 벌목 보너스
 * ============================================================ */
NH_DATA.ZONE_MATS = {
  1: { rock:'stone',      ore:'gem_sapphire', bark:'wild_herb',  extra:['berry','spore_cap'] },
  2: { rock:'ghost_moss', ore:'soul_shard',   bark:'ghost_moss', extra:['mushroom_spore','berry'] },
  3: { rock:'stone',      ore:'gem_ruby',     bark:'rusty_scrap', extra:['gem_sapphire'] },
  4: { rock:'obsidian',   ore:'sulfur',       bark:'sulfur',     extra:['rusty_scrap'] },
  5: { rock:'frost_crystal', ore:'gem_sapphire', bark:'frost_crystal', extra:['stone'] },
  6: { rock:'abyss_crystal', ore:'soul_shard', bark:'abyss_crystal', extra:['ghost_moss'] }
};

/* 구역 꼬리표 (HUD·지도 공용) */
NH_DATA.ZONE_OF_VILLAGE = { name:'마을 · 냥이 마을', color:'#74C69D' };
NH_DATA.ZONE_OF_FIELD   = { name:'들판 · 마을 외곽', color:'#95D5B2' };
NH_DATA.ZONE_OF_ISLAND  = { name:'무인도 · 보물섬', color:'#F4D35E' };

/* ============================================================
 * 9-5차: 1~6구역 24종 몬스터 로스터 (일반 18종 + 시그니처 상위 6종)
 *  - zone: 소속 구역 · lv: 그 개체의 기준 레벨(이름표 Lv.XX)
 *  - mats: 처치 시 1:1로 떨어지는 그 구역 고유 3D 재료(9-3차 재료와 연결)
 *  - signature: 전조 장판(0→100% 충전) 공격을 쓰는 상위 개체
 * ============================================================ */
NH_DATA.MONSTER_ROSTER = [
  /* ---------- 1구역 · 포자 버섯 초원 (Lv.1~6) ---------- */
  { id:'slime', name:'연두 슬라임', kind:'slime', zone:1, lv:1,
    hp:26, dmg:4, speed:2.1, radius:0.62, scale:1.0, color:'#8CE99A', apex:0.5, xpTier:0.85, gold:2,
    mats:['wild_herb', 'berry'], desc:'파스텔 연두 젤리. 통통 튀며 다가온다.' },
  { id:'mushroom_boy', name:'포자 버섯돌이', kind:'mushroom_boy', zone:1, lv:3,
    hp:46, dmg:6, speed:2.0, radius:0.66, scale:1.0, color:'#E8596B', apex:0.62, xpTier:1.0, gold:3,
    mats:['spore_cap', 'mushroom_spore'], desc:'붉은 갓에 흰 점박이. 보랏빛 포자를 터뜨린다.' },
  { id:'forest_goblin', name:'숲 고블린', kind:'forest_goblin', zone:1, lv:5,
    hp:56, dmg:7, speed:2.9, radius:0.6, scale:1.0, color:'#9BC96B', apex:0.6, xpTier:1.05, gold:3,
    mats:['wild_herb', 'goblin_badge'], desc:'짚모자에 나무 몽둥이. 초원 갱단의 말단.' },
  { id:'mushroom_king', name:'포자 대장 · 왕관 버섯', kind:'mushroom_king', zone:1, lv:6,
    hp:260, dmg:18, speed:1.9, radius:0.8, scale:1.0, color:'#C06BE8', apex:0.7, xpTier:5.0, gold:16,
    signature:true, pattern:'circle', mats:['spore_cap', 'spore_jelly', 'mushroom_spore'],
    desc:'거대한 보랏빛 갓에 금관. 포자 폭풍을 예고한다.' },

  /* ---------- 2구역 · 안개 랜턴 유령 숲 (Lv.7~14) ---------- */
  { id:'cloak_ghost', name:'망토 유령', kind:'wraith', zone:2, lv:7,
    hp:150, dmg:14, speed:2.6, radius:0.7, scale:1.0, color:'#A9C6E8', apex:0.9, xpTier:1.0, gold:6,
    mats:['ghost_moss', 'ghost_cloth'], desc:'안개를 끌고 다니는 망토 망령.' },
  { id:'mist_wisp', name:'안개 위습', kind:'mist_wisp', zone:2, lv:9,
    hp:130, dmg:16, speed:3.2, radius:0.58, scale:1.0, color:'#B9F5E4', apex:0.95, xpTier:1.0, gold:6,
    mats:['ghost_moss', 'soul_shard'], desc:'반투명 발광 구체. 안개 속에서 스르르 미끄러진다.' },
  { id:'lantern_imp', name:'랜턴 임프', kind:'lantern_imp', zone:2, lv:12,
    hp:190, dmg:18, speed:2.9, radius:0.62, scale:1.0, color:'#FF9F6B', apex:0.62, xpTier:1.1, gold:7,
    mats:['soul_orb', 'rusty_scrap'], desc:'호롱불을 든 장난꾸러기. 불티를 튀긴다.' },
  { id:'lantern_knight', name:'푸른불꽃 랜턴 기사', kind:'lantern_knight', zone:2, lv:14,
    hp:900, dmg:26, speed:2.2, radius:0.86, scale:1.16, color:'#7FE3FF', apex:0.9, xpTier:5.5, gold:42,
    signature:true, pattern:'cone', mats:['soul_shard', 'ghost_cloth', 'soul_orb'],
    desc:'푸른 불꽃을 든 유령 기사. 부채꼴 화염을 예고한다.' },

  /* ---------- 3구역 · 수정 광맥 협곡 (Lv.15~24) ---------- */
  { id:'stone_golem', name:'돌 골렘', kind:'golem', zone:3, lv:15,
    hp:300, dmg:22, speed:1.9, radius:0.8, scale:1.05, color:'#98A2B3', apex:0.66, xpTier:1.1, gold:10,
    mats:['stone', 'gem_emerald'], desc:'협곡 바위가 뭉쳐 걸어 다니는 골렘.' },
  { id:'mine_bat', name:'광산 박쥐', kind:'bat', zone:3, lv:18,
    hp:210, dmg:20, speed:3.6, radius:0.55, scale:1.0, color:'#8E9AE0', apex:0.95, xpTier:0.95, gold:9,
    mats:['gem_sapphire', 'rusty_scrap'], desc:'갱도 천장을 날아다니는 수정 박쥐.' },
  { id:'armor_mole', name:'철갑 두더지', kind:'mole', zone:3, lv:21,
    hp:380, dmg:25, speed:2.4, radius:0.72, scale:1.02, color:'#A88F7A', apex:0.6, xpTier:1.15, gold:11,
    mats:['rusty_scrap', 'stone'], desc:'철판 갑주를 두른 두더지. 드릴 발톱으로 파고든다.' },
  { id:'crystal_guardian', name:'수정 수호자', kind:'crystal_guardian', zone:3, lv:24,
    hp:1800, dmg:36, speed:2.1, radius:0.9, scale:1.16, color:'#7FD4FF', apex:0.9, xpTier:5.5, gold:64,
    signature:true, pattern:'circle', mats:['gem_sapphire', 'gem_ruby', 'rune_crystal'],
    desc:'사파이어·루비 수정을 띄운 거대 수호자.' },

  /* ---------- 4구역 · 잿빛 화산 용암지대 (Lv.25~34) ---------- */
  { id:'flame_slime', name:'용암불꽃 슬라임', kind:'flame_slime', zone:4, lv:25,
    hp:520, dmg:32, speed:2.2, radius:0.7, scale:1.05, color:'#FF7A3C', apex:0.5, xpTier:1.0, gold:16,
    mats:['sulfur', 'obsidian'], desc:'끓어오르는 용암 젤리. 머리에 불꽃이 붙어 있다.' },
  { id:'ash_imp', name:'잿빛 화산 임프', kind:'ash_imp', zone:4, lv:28,
    hp:460, dmg:35, speed:3.3, radius:0.6, scale:1.0, color:'#8E7F86', apex:0.62, xpTier:1.05, gold:17,
    mats:['sulfur', 'rusty_scrap'], desc:'재투성이 날개를 단 화산 임프.' },
  { id:'magma_lizard', name:'마그마 도마뱀', kind:'magma_lizard', zone:4, lv:31,
    hp:640, dmg:38, speed:2.9, radius:0.75, scale:1.03, color:'#C2410C', apex:0.6, xpTier:1.15, gold:18,
    mats:['obsidian', 'sulfur'], desc:'등껍질 틈으로 마그마가 흐르는 도마뱀.' },
  { id:'lava_giant', name:'흑요석 용암 거인', kind:'lava_giant', zone:4, lv:34,
    hp:3200, dmg:54, speed:1.8, radius:1.0, scale:1.2, color:'#2E2A38', apex:0.66, xpTier:6.0, gold:98,
    signature:true, pattern:'cone', mats:['obsidian', 'sulfur', 'ancient_gold_pile'],
    desc:'흑요석 몸에 용암이 갈라진 거인. 주먹을 예고한다.' },

  /* ---------- 5구역 · 서리 빙하 설원 (Lv.35~44) ---------- */
  { id:'snow_slime', name:'눈뭉치 슬라임', kind:'snow_slime', zone:5, lv:35,
    hp:900, dmg:44, speed:2.0, radius:0.7, scale:1.04, color:'#F6FBFF', apex:0.5, xpTier:1.0, gold:22,
    mats:['frost_crystal', 'stone'], desc:'눈을 뭉친 슬라임. 굴러가며 눈가루를 뿌린다.' },
  { id:'frost_wolf', name:'서리 늑대', kind:'wolf', zone:5, lv:38,
    hp:1050, dmg:50, speed:3.9, radius:0.7, scale:1.05, color:'#BFE3F2', apex:0.62, xpTier:1.1, gold:24,
    mats:['frost_crystal', 'rough_leather'], desc:'입김에 얼음 결정이 맺히는 설원 늑대.' },
  { id:'ice_spirit', name:'얼음 결정 정령', kind:'ice_spirit', zone:5, lv:41,
    hp:1200, dmg:54, speed:2.6, radius:0.66, scale:1.05, color:'#A8E6FF', apex:1.0, xpTier:1.2, gold:26,
    mats:['frost_crystal', 'gem_sapphire'], desc:'떠 있는 얼음 결정. 파편을 둘레에 띄운다.' },
  { id:'frost_yeti', name:'서리 빙하 설인', kind:'frost_yeti', zone:5, lv:44,
    hp:6200, dmg:72, speed:2.3, radius:1.05, scale:1.22, color:'#E8F4FF', apex:0.7, xpTier:6.0, gold:136,
    signature:true, pattern:'circle', mats:['frost_crystal', 'gem_sapphire', 'rough_leather'],
    desc:'설원을 걸어 다니는 거인. 지면을 얼려 찍어 내리친다.' },

  /* ---------- 6구역 · 별빛 심연 성소 (Lv.45~50+) ---------- */
  { id:'abyss_eye', name:'심연 눈알 구체', kind:'abyss_eye', zone:6, lv:45,
    hp:1600, dmg:60, speed:2.4, radius:0.7, scale:1.05, color:'#B48CFF', apex:1.0, xpTier:1.05, gold:30,
    mats:['abyss_crystal', 'soul_shard'], desc:'심연을 들여다보는 거대한 눈알 구체.' },
  { id:'star_cat', name:'별그림자 냥', kind:'starcat', zone:6, lv:47,
    hp:1750, dmg:66, speed:3.5, radius:0.7, scale:1.02, color:'#6FE3FF', apex:0.65, xpTier:1.1, gold:32,
    mats:['abyss_crystal', 'ghost_cloth'], desc:'별그림자로 빚은 고양이. 홀연히 사라졌다 나타난다.' },
  { id:'void_mage', name:'공허 마도사', kind:'void_mage', zone:6, lv:48,
    hp:1900, dmg:70, speed:2.5, radius:0.7, scale:1.06, color:'#8B5CF6', apex:0.9, xpTier:1.2, gold:34,
    ranged:true, reach:6.6, mats:['soul_shard', 'abyss_crystal'], desc:'공허 룬을 띄워 마법을 쏘는 마도사.' },
  { id:'abyss_executor', name:'별빛 심연 집행자', kind:'abyss_executor', zone:6, lv:50,
    hp:9500, dmg:96, speed:2.4, radius:1.1, scale:1.24, color:'#FFD166', apex:0.9, xpTier:6.5, gold:190,
    signature:true, pattern:'cone', mats:['abyss_crystal', 'rune_tablet', 'soul_shard'],
    desc:'금빛 별관을 쓴 성소의 집행자. 별빛 낙인을 예고한다.' }
];

/* 구역 → 24종 목록 (UI·검증·도감 공용) */
NH_DATA.MONSTERS_BY_ZONE = { 1:[], 2:[], 3:[], 4:[], 5:[], 6:[] };
for (const ro of NH_DATA.MONSTER_ROSTER) NH_DATA.MONSTERS_BY_ZONE[ro.zone].push(ro);

NH_DATA.ENEMIES = {
  /* 1구역 — 포자 버섯 초원 */
  slime:          { id:'slime',          name:'초록 슬라임',   kind:'slime',  hp:26,  dmg:4,  speed:2.1, radius:0.62, xp:4,  gold:2, scale:1.0,  color:'#7fe0a8', apex:0.5 },
  horn_slime:     { id:'horn_slime',     name:'뿔 슬라임',     kind:'slime',  hp:44,  dmg:6,  speed:2.3, radius:0.66, xp:6,  gold:3, scale:1.05, color:'#8ef0c0', apex:0.55 },
  goblin:         { id:'goblin',         name:'숲 고블린',     kind:'goblin', hp:52,  dmg:7,  speed:2.9, radius:0.6,  xp:7,  gold:3, scale:1.0,  color:'#8f7ad6', apex:0.55 },
  goblin_warrior: { id:'goblin_warrior', name:'고블린 전사',   kind:'goblin', hp:78,  dmg:11, speed:2.9, radius:0.62, xp:9,  gold:4, scale:1.03, color:'#9a7fe0', apex:0.6 },
  goblin_thrower: { id:'goblin_thrower', name:'투척 고블린',   kind:'goblin_thrower', hp:60, dmg:9, speed:2.4, radius:0.6, xp:8, gold:4, scale:1.0, color:'#7f8fd0', reach:6.2, ranged:true, apex:0.6 },
  goblin_chief:   { id:'goblin_chief',   name:'고블린 대장',   kind:'goblin', hp:260, dmg:18, speed:2.7, radius:0.72, xp:34, gold:16, scale:1.16, color:'#c86bd0', apex:0.66 },
  wolf:           { id:'wolf',           name:'그림 늑대',     kind:'wolf',   hp:70,  dmg:12, speed:3.6, radius:0.68, xp:11, gold:5, scale:1.05, color:'#9aa4b8', apex:0.62 },
  boar:           { id:'boar',           name:'별멧돼지',      kind:'boar',   hp:88,  dmg:10, speed:2.4, radius:0.75, xp:10, gold:4, scale:1.0,  color:'#ffa8c8', apex:0.6 },
  spore:          { id:'spore',          name:'포자 버섯',     kind:'spore',  hp:110, dmg:11, speed:2.0, radius:0.7,  xp:13, gold:5, scale:1.0,  color:'#63d6c0', apex:0.7 },
  bogcat:         { id:'bogcat',         name:'수렁 고양이',   kind:'bogcat', hp:150, dmg:14, speed:3.0, radius:0.65, xp:17, gold:6, scale:1.0,  color:'#6fa8b8', apex:0.6 },
  wraith:         { id:'wraith',         name:'폐허 망령',     kind:'wraith', hp:240, dmg:18, speed:2.6, radius:0.7,  xp:24, gold:8, scale:1.0,  color:'#a794ff', apex:0.9 },
  starcat:        { id:'starcat',        name:'별그림자 묘',   kind:'starcat',hp:330, dmg:22, speed:3.3, radius:0.7,  xp:32, gold:10, scale:1.0, color:'#7df9ff', apex:0.65 },

  /* 2구역 — 안개 랜턴 유령 숲 */
  mist_spore:     { id:'mist_spore',     name:'안개 포자',     kind:'spore',  hp:170, dmg:16, speed:2.1, radius:0.72, xp:26, gold:9,  scale:1.04, color:'#5fbfa8', apex:0.7 },
  lantern_wisp:   { id:'lantern_wisp',   name:'랜턴 도깨비불', kind:'wraith', hp:150, dmg:19, speed:3.2, radius:0.6,  xp:28, gold:10, scale:0.86, color:'#FFD166', apex:1.0 },

  /* 3구역 — 수정 광맥 협곡 */
  crystal_goblin: { id:'crystal_goblin', name:'수정 고블린',   kind:'goblin', hp:230, dmg:24, speed:3.2, radius:0.64, xp:38, gold:12, scale:1.06, color:'#7FD4FF', apex:0.6 },
  shard_wraith:   { id:'shard_wraith',   name:'수정 조각 망령',kind:'wraith', hp:300, dmg:27, speed:2.8, radius:0.7,  xp:44, gold:14, scale:1.0,  color:'#BFEFFF', apex:0.9 },

  /* 4구역 — 잿빛 화산 용암지대 */
  ember_wolf:     { id:'ember_wolf',     name:'불티 늑대',     kind:'wolf',   hp:430, dmg:34, speed:3.9, radius:0.7,  xp:62, gold:20, scale:1.08, color:'#FF6B35', apex:0.62 },
  magma_boar:     { id:'magma_boar',     name:'용암 멧돼지',   kind:'boar',   hp:560, dmg:38, speed:2.6, radius:0.78, xp:70, gold:22, scale:1.06, color:'#FF9F1C', apex:0.62 },
  ash_chief:      { id:'ash_chief',      name:'잿빛 대장',     kind:'goblin', hp:720, dmg:42, speed:2.8, radius:0.75, xp:86, gold:26, scale:1.18, color:'#C2410C', apex:0.66 },

  /* 5구역 — 서리 빙하 설원 */
  frost_cat:      { id:'frost_cat',      name:'서리 고양이',   kind:'bogcat', hp:820, dmg:46, speed:3.3, radius:0.68, xp:104, gold:30, scale:1.04, color:'#A8DADC', apex:0.62 },
  ice_wraith:     { id:'ice_wraith',     name:'얼음 망령',     kind:'wraith', hp:980, dmg:52, speed:2.8, radius:0.72, xp:118, gold:34, scale:1.06, color:'#E0F2FF', apex:0.95 },
  glacier_boar:   { id:'glacier_boar',   name:'빙하 멧돼지',   kind:'boar',   hp:1120, dmg:56, speed:2.5, radius:0.8, xp:126, gold:36, scale:1.1, color:'#CDE8F0', apex:0.62 },

  /* 6구역 — 별빛 심연 성소 */
  void_cat:       { id:'void_cat',       name:'심연 고양이',   kind:'starcat',hp:1500, dmg:64, speed:3.4, radius:0.72, xp:172, gold:48, scale:1.06, color:'#B98CFF', apex:0.68 },
  void_wraith:    { id:'void_wraith',    name:'별빛 망령',     kind:'wraith', hp:1750, dmg:70, speed:2.7, radius:0.74, xp:186, gold:52, scale:1.1,  color:'#FFD166', apex:1.0 },
  star_guard:     { id:'star_guard',     name:'성소 수호자',   kind:'goblin', hp:1900, dmg:74, speed:3.0, radius:0.76, xp:196, gold:56, scale:1.2,  color:'#8B5CF6', apex:0.68 }
};

/* 24종 로스터를 ENEMIES 사전에 등록 (같은 id의 옛 정의는 9-5차 정의로 교체) */
for (const ro of NH_DATA.MONSTER_ROSTER) NH_DATA.ENEMIES[ro.id] = Object.assign({}, ro);

/* 구역별 스폰 테이블 (무리 시스템의 대체·보조용 — 24종 로스터 기준) */
NH_DATA.SPAWNS = {
  1: [ { id:'slime', w:46 }, { id:'mushroom_boy', w:32 }, { id:'forest_goblin', w:22 } ],
  2: [ { id:'cloak_ghost', w:32 }, { id:'mist_wisp', w:30 }, { id:'lantern_imp', w:26 }, { id:'lantern_knight', w:4 } ],
  3: [ { id:'stone_golem', w:30 }, { id:'mine_bat', w:32 }, { id:'armor_mole', w:26 }, { id:'crystal_guardian', w:3 } ],
  4: [ { id:'flame_slime', w:32 }, { id:'ash_imp', w:30 }, { id:'magma_lizard', w:26 }, { id:'lava_giant', w:3 } ],
  5: [ { id:'snow_slime', w:30 }, { id:'frost_wolf', w:30 }, { id:'ice_spirit', w:28 }, { id:'frost_yeti', w:3 } ],
  6: [ { id:'abyss_eye', w:30 }, { id:'star_cat', w:30 }, { id:'void_mage', w:26 }, { id:'abyss_executor', w:4 } ]
};

/* ============================================================
 * 무리(캠프) 레벨 디자인 — 관문에서 보스 제단으로 갈수록 강해진다
 * mobs[].hp/dmg 는 기본 몬스터 대비 배율
 * ============================================================ */
NH_DATA.CAMPS = {
  1: [
    { id:'1-1', name:'포자 언덕', lv:1, x:-5.0, z:-46.8, r:3.8, landmark:'flag',
      mobs:[ { id:'slime', n:4, hp:1.0, dmg:1.0 } ] },
    { id:'1-2', name:'초원 벌판', lv:2, x:7.0, z:-56.6, r:3.8, landmark:'totem',
      mobs:[ { id:'mushroom_boy', n:3, hp:1.7, dmg:1.4 }, { id:'slime', n:2, hp:1.6, dmg:1.3 } ] },
    { id:'1-3', name:'고블린 텃밭', lv:4, x:-8.0, z:-66.4, r:3.8, landmark:'stones',
      mobs:[ { id:'forest_goblin', n:3, hp:2.3, dmg:1.9 }, { id:'mushroom_boy', n:2, hp:2.2, dmg:1.8 } ] },
    { id:'1-4', name:'포자 대장의 둥지', lv:5, x:6.0, z:-75.3, r:3.8, landmark:'campfire',
      mobs:[ { id:'forest_goblin', n:2, hp:2.9, dmg:2.1 }, { id:'mushroom_king', n:1, hp:3.4, dmg:1.5, sig:true } ] },
    { id:'1-5', name:'보스 제단', lv:6, x:0.0, z:-88.0, r:4.4, landmark:'altar',
      mobs:[ { id:'forest_goblin', n:2, hp:3.2, dmg:2.2 } ], boss:1 }
  ],
  2: [
    { id:'2-1', name:'랜턴 길목', lv:7, x:41.6, z:-36.7, r:3.8, landmark:'flag',
      mobs:[ { id:'cloak_ghost', n:2, hp:1.1, dmg:1.9 }, { id:'mist_wisp', n:2, hp:1.2, dmg:1.9 } ] },
    { id:'2-2', name:'안개 수풀', lv:9, x:56.6, z:-32.8, r:3.8, landmark:'totem',
      mobs:[ { id:'mist_wisp', n:2, hp:1.8, dmg:2.3 }, { id:'lantern_imp', n:2, hp:1.6, dmg:2.2 } ] },
    { id:'2-3', name:'이끼 고목', lv:11, x:55.6, z:-50.7, r:3.8, landmark:'stones',
      mobs:[ { id:'lantern_imp', n:3, hp:2.0, dmg:2.4 }, { id:'cloak_ghost', n:1, hp:2.2, dmg:2.4 } ] },
    { id:'2-4', name:'유령 숲 심부', lv:13, x:71.0, z:-44.6, r:3.8, landmark:'campfire',
      mobs:[ { id:'lantern_imp', n:2, hp:2.4, dmg:2.6 }, { id:'lantern_knight', n:1, hp:2.6, dmg:1.4, sig:true } ] },
    { id:'2-5', name:'여왕의 둥지', lv:14, x:77.7, z:-57.0, r:4.4, landmark:'altar',
      mobs:[ { id:'cloak_ghost', n:2, hp:2.2, dmg:2.6 } ], boss:2 }
  ],
  3: [
    { id:'3-1', name:'협곡 입구', lv:15, x:79.0, z:-1.9, r:3.8, landmark:'flag',
      mobs:[ { id:'stone_golem', n:2, hp:2.6, dmg:2.4 }, { id:'mine_bat', n:2, hp:3.2, dmg:2.4 } ] },
    { id:'3-2', name:'수정 군락', lv:18, x:88.4, z:10.4, r:3.8, landmark:'totem',
      mobs:[ { id:'mine_bat', n:3, hp:4.0, dmg:2.7 }, { id:'armor_mole', n:1, hp:3.4, dmg:2.7 } ] },
    { id:'3-3', name:'광맥 한복판', lv:20, x:98.7, z:-4.3, r:3.8, landmark:'stones',
      mobs:[ { id:'armor_mole', n:2, hp:4.2, dmg:2.9 }, { id:'stone_golem', n:2, hp:4.4, dmg:2.9 } ] },
    { id:'3-4', name:'협곡 심부', lv:22, x:107.1, z:10.0, r:3.8, landmark:'campfire',
      mobs:[ { id:'armor_mole', n:2, hp:4.6, dmg:3.1 }, { id:'crystal_guardian', n:1, hp:1.9, dmg:1.4, sig:true } ] },
    { id:'3-5', name:'수정 제단', lv:24, x:120.0, z:4.4, r:4.4, landmark:'altar',
      mobs:[ { id:'stone_golem', n:2, hp:4.4, dmg:3.0 } ], boss:3 }
  ],
  4: [
    { id:'4-1', name:'잿불 어귀', lv:25, x:54.9, z:41.6, r:3.8, landmark:'flag',
      mobs:[ { id:'flame_slime', n:3, hp:4.0, dmg:3.0 } ] },
    { id:'4-2', name:'용암 균열', lv:27, x:54.3, z:57.1, r:3.8, landmark:'totem',
      mobs:[ { id:'ash_imp', n:2, hp:5.0, dmg:3.2 }, { id:'flame_slime', n:2, hp:4.6, dmg:3.1 } ] },
    { id:'4-3', name:'현무암 지대', lv:30, x:71.6, z:52.3, r:3.8, landmark:'stones',
      mobs:[ { id:'magma_lizard', n:2, hp:5.6, dmg:3.4 }, { id:'ash_imp', n:2, hp:5.6, dmg:3.4 } ] },
    { id:'4-4', name:'용암 거인의 길', lv:32, x:69.0, z:68.6, r:3.8, landmark:'campfire',
      mobs:[ { id:'magma_lizard', n:2, hp:6.2, dmg:3.6 }, { id:'lava_giant', n:1, hp:2.2, dmg:1.3, sig:true } ] },
    { id:'4-5', name:'용암 제단', lv:34, x:82.5, z:72.5, r:4.4, landmark:'altar',
      mobs:[ { id:'flame_slime', n:2, hp:5.6, dmg:3.6 } ], boss:4 }
  ],
  5: [
    { id:'5-1', name:'눈길 어귀', lv:35, x:9.7, z:68.6, r:3.8, landmark:'flag',
      mobs:[ { id:'snow_slime', n:3, hp:5.6, dmg:3.4 } ] },
    { id:'5-2', name:'빙판 벌판', lv:37, x:-1.6, z:79.2, r:3.8, landmark:'totem',
      mobs:[ { id:'frost_wolf', n:2, hp:6.4, dmg:3.6 }, { id:'snow_slime', n:2, hp:6.2, dmg:3.5 } ] },
    { id:'5-3', name:'서리 숲', lv:40, x:14.0, z:87.9, r:3.8, landmark:'stones',
      mobs:[ { id:'ice_spirit', n:2, hp:6.6, dmg:3.8 }, { id:'frost_wolf', n:2, hp:6.2, dmg:3.6 } ] },
    { id:'5-4', name:'설인의 고개', lv:42, x:0.7, z:97.7, r:3.8, landmark:'campfire',
      mobs:[ { id:'ice_spirit', n:2, hp:7.2, dmg:4.2 }, { id:'frost_yeti', n:1, hp:1.5, dmg:1.3, sig:true } ] },
    { id:'5-5', name:'빙하 제단', lv:44, x:7.5, z:110.0, r:4.4, landmark:'altar',
      mobs:[ { id:'snow_slime', n:2, hp:6.6, dmg:4.0 } ], boss:5 }
  ],
  6: [
    { id:'6-1', name:'성소 어귀', lv:45, x:-15.2, z:37.1, r:3.8, landmark:'flag',
      mobs:[ { id:'abyss_eye', n:2, hp:6.6, dmg:4.2 }, { id:'star_cat', n:1, hp:6.6, dmg:4.2 } ] },
    { id:'6-2', name:'별가루 길', lv:46, x:-28.7, z:36.6, r:3.8, landmark:'totem',
      mobs:[ { id:'void_mage', n:2, hp:6.4, dmg:4.5 }, { id:'abyss_eye', n:1, hp:6.6, dmg:4.5 } ] },
    { id:'6-3', name:'심연 회랑', lv:48, x:-18.7, z:49.4, r:3.8, landmark:'stones',
      mobs:[ { id:'star_cat', n:2, hp:7.0, dmg:4.8 }, { id:'void_mage', n:1, hp:6.8, dmg:4.8 } ] },
    { id:'6-4', name:'금빛 문양', lv:49, x:-33.6, z:47.3, r:3.8, landmark:'campfire',
      mobs:[ { id:'void_mage', n:2, hp:7.2, dmg:5.2 }, { id:'abyss_executor', n:1, hp:1.25, dmg:1.15, sig:true } ] },
    { id:'6-5', name:'심연의 제단', lv:50, x:-32.4, z:57.3, r:4.4, landmark:'altar',
      mobs:[ { id:'abyss_eye', n:2, hp:6.8, dmg:5.0 } ], boss:6 }
  ]
};

/* 보스 — 구역별 필드 보스 (원/부채꼴/돌진 3종 장판) */
NH_DATA.BOSSES = {
  1: { id:'king_slime', name:'왕관 슬라임', title:'초원의 대왕', kind:'bossSlime', lv:6,
       hp:720, dmg:13, speed:1.9, radius:1.5, xp:120, gold:70, scale:1.0, color:'#7fe0a8',
       pattern:'mix', interval:3.4, gems:14, respawn:90, relicZone:1 },
  2: { id:'mushroom_queen', name:'독버섯 여왕', title:'버섯 늪의 주인', kind:'bossMushroom', lv:14,
       hp:1900, dmg:22, speed:1.7, radius:1.6, xp:320, gold:160, scale:1.0, color:'#b98cff',
       pattern:'mix', interval:2.9, gems:30, respawn:110, relicZone:2 },
  3: { id:'black_cat', name:'별을 삼킨 흑묘', title:'별빛 폐허의 지배자', kind:'bossCat', lv:24,
       hp:4200, dmg:34, speed:2.4, radius:1.7, xp:820, gold:420, scale:1.0, color:'#a794ff',
       pattern:'mix', interval:2.4, gems:60, respawn:140, relicZone:3 },
  4: { id:'lava_heart', name:'용암 심장', title:'잿빛 화산의 심장', kind:'bossSlime', lv:34,
       hp:8600, dmg:48, speed:2.0, radius:1.8, xp:1600, gold:820, scale:1.32, color:'#FF6B35',
       pattern:'mix', interval:2.2, gems:90, respawn:160, relicZone:4 },
  5: { id:'frost_leopard', name:'서리 표범', title:'빙하 설원의 사냥꾼', kind:'bossCat', lv:44,
       hp:16000, dmg:62, speed:2.8, radius:1.8, xp:2700, gold:1400, scale:1.28, color:'#A8DADC',
       pattern:'mix', interval:2.0, gems:120, respawn:180, relicZone:5 },
  6: { id:'abyss_warden', name:'심연의 별망령', title:'별빛 성소의 수호자', kind:'wraith', lv:50,
       hp:27000, dmg:82, speed:2.2, radius:1.9, xp:4300, gold:2200, scale:2.1, color:'#FFD166',
       pattern:'mix', interval:1.8, gems:160, respawn:200, relicZone:6 }
};

/* 전리품 종류 */
NH_DATA.LOOT = {
  gem:   { id:'gem',   name:'경험치 보석', color:'#5de3ff', size:0.22, value:'xp' },
  coin:  { id:'coin',  name:'골드',       color:'#ffd166', size:0.24, value:'gold' },
  stone: { id:'stone', name:'푸른 강화석', color:'#8fb3ff', size:0.2,  value:'blue' }
};
