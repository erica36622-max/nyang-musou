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
  { id:1, name:'포자 버섯 초원', short:'1구역', lv:[1,10],
    lvLabel:'Lv.1~10', cx:0, cz:-66, r:30, h:0.85,
    color:'#70E000', sub:'#57CC99', floorA:'#70E000', floorB:'#57CC99',
    sky:'#a9e8c4', fog:'#cdf2dc', hemi:'#d8f6ff', ground:'#5fa878', gateColor:'#86EFAC',
    gate:{ x:0, z:-37 }, boss:{ x:0, z:-88 },
    respawn:'포자 초원의 슬라임과 고블린이 통통 튄다.',
    desc:'별빛 포자가 흩날리는 초원. 첫걸음이 되는 사냥터.' },

  { id:2, name:'안개 랜턴 유령 숲', short:'2구역', lv:[8,18],
    lvLabel:'Lv.8~18', cx:60, cz:-44, r:30, h:1.20,
    color:'#2D6A4F', sub:'#1B4332', floorA:'#2D6A4F', floorB:'#1B4332',
    sky:'#9fc4bd', fog:'#8fb4b0', hemi:'#bcd8e8', ground:'#416b57', gateColor:'#5EEAD4',
    gate:{ x:36.6, z:-26.9 }, boss:{ x:77.7, z:-57.0 },
    respawn:'안개가 짙은 숲. 랜턴 불빛이 길을 밝힌다.',
    desc:'이끼와 랜턴이 늘어진 딥그린 숲. 망령이 배회한다.' },

  { id:3, name:'수정 광맥 협곡', short:'3구역', lv:[10,22],
    lvLabel:'Lv.10~22', cx:98, cz:4, r:30, h:1.60,
    color:'#495057', sub:'#6C757D', floorA:'#495057', floorB:'#6C757D',
    sky:'#b9c3d6', fog:'#aab6c8', hemi:'#cfe0ff', ground:'#5b6472', gateColor:'#93C5FD',
    gate:{ x:69.0, z:2.8 }, boss:{ x:120.0, z:4.4 },
    respawn:'바위 협곡에 수정이 박혀 있다. 채굴꾼의 흔적.',
    desc:'슬레이트 절벽 사이로 푸른 수정 광맥이 뻗은 협곡.' },

  { id:4, name:'잿빛 화산 용암지대', short:'4구역', lv:[20,35],
    lvLabel:'Lv.20~35', cx:66, cz:58, r:30, h:1.40,
    color:'#2B2D42', sub:'#FF6B35', floorA:'#2B2D42', floorB:'#3A3D57',
    lava:'#FF6B35', lava2:'#FF9F1C',
    sky:'#c08a7a', fog:'#8f6b62', hemi:'#ffc9a8', ground:'#4a3f42', gateColor:'#FF9F1C',
    gate:{ x:44.2, z:38.9 }, boss:{ x:82.5, z:72.5 },
    respawn:'잿빛 바닥, 용암 균열이 지글거린다.',
    desc:'현무암 지대를 가로지르는 용암 균열. 불티가 튄다.' },

  { id:5, name:'서리 빙하 설원', short:'5구역', lv:[24,40],
    lvLabel:'Lv.24~40', cx:6, cz:88, r:30, h:1.90,
    color:'#F8F9FA', sub:'#A8DADC', floorA:'#F8F9FA', floorB:'#E4F1F5',
    ice:'#A8DADC',
    sky:'#cfe6f5', fog:'#d8ecf6', hemi:'#e8f6ff', ground:'#b9d3de', gateColor:'#BAE6FD',
    gate:{ x:4.0, z:59.1 }, boss:{ x:7.5, z:110.0 },
    respawn:'눈보라가 몰아친다. 빙판이 미끄럽다.',
    desc:'끝없이 펼쳐진 눈밭과 푸른 빙판. 서리 짐승의 영역.' },

  { id:6, name:'별빛 심연 성소', short:'6구역', lv:[35,50],
    lvLabel:'Lv.35~50+', cx:-26, cz:46, r:21, h:2.30,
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

/* 구역별 스폰 테이블 (무리 시스템의 대체·보조용) */
NH_DATA.SPAWNS = {
  1: [ { id:'slime', w:52 }, { id:'horn_slime', w:20 }, { id:'goblin', w:20 }, { id:'boar', w:8 } ],
  2: [ { id:'goblin', w:26 }, { id:'goblin_warrior', w:18 }, { id:'wolf', w:20 }, { id:'spore', w:20 }, { id:'mist_spore', w:10 }, { id:'lantern_wisp', w:6 } ],
  3: [ { id:'crystal_goblin', w:30 }, { id:'goblin_thrower', w:14 }, { id:'wolf', w:18 }, { id:'bogcat', w:18 }, { id:'shard_wraith', w:12 }, { id:'wraith', w:8 } ],
  4: [ { id:'ember_wolf', w:34 }, { id:'magma_boar', w:28 }, { id:'ash_chief', w:14 }, { id:'wraith', w:14 }, { id:'crystal_goblin', w:10 } ],
  5: [ { id:'frost_cat', w:34 }, { id:'ice_wraith', w:26 }, { id:'glacier_boar', w:22 }, { id:'starcat', w:18 } ],
  6: [ { id:'void_cat', w:32 }, { id:'void_wraith', w:30 }, { id:'star_guard', w:22 }, { id:'starcat', w:16 } ]
};

/* ============================================================
 * 무리(캠프) 레벨 디자인 — 관문에서 보스 제단으로 갈수록 강해진다
 * mobs[].hp/dmg 는 기본 몬스터 대비 배율
 * ============================================================ */
NH_DATA.CAMPS = {
  1: [
    { id:'1-1', name:'포자 언덕', lv:1, x:-5.0, z:-46.8, r:3.8, landmark:'flag',
      mobs:[ { id:'slime', n:4, hp:1.0, dmg:1.0 } ] },
    { id:'1-2', name:'초원 벌판', lv:3, x:7.0, z:-56.6, r:3.8, landmark:'totem',
      mobs:[ { id:'horn_slime', n:3, hp:1.8, dmg:1.5 }, { id:'goblin', n:2, hp:1.7, dmg:1.4 } ] },
    { id:'1-3', name:'고블린 텃밭', lv:5, x:-8.0, z:-66.4, r:3.8, landmark:'stones',
      mobs:[ { id:'goblin', n:3, hp:2.6, dmg:2.0 }, { id:'boar', n:2, hp:2.4, dmg:1.9 } ] },
    { id:'1-4', name:'늑대 소굴', lv:7, x:6.0, z:-75.3, r:3.8, landmark:'campfire',
      mobs:[ { id:'wolf', n:3, hp:3.4, dmg:2.2 }, { id:'goblin_chief', n:1, hp:7.5, dmg:2.6, elite:true } ] },
    { id:'1-5', name:'보스 제단', lv:9, x:0.0, z:-88.0, r:4.4, landmark:'altar',
      mobs:[ { id:'goblin_warrior', n:2, hp:3.2, dmg:2.2 } ], boss:1 }
  ],
  2: [
    { id:'2-1', name:'랜턴 길목', lv:8, x:41.6, z:-36.7, r:3.8, landmark:'flag',
      mobs:[ { id:'goblin', n:3, hp:3.0, dmg:2.0 }, { id:'mist_spore', n:1, hp:2.8, dmg:1.9 } ] },
    { id:'2-2', name:'안개 수풀', lv:10, x:56.6, z:-32.8, r:3.8, landmark:'totem',
      mobs:[ { id:'spore', n:2, hp:3.6, dmg:2.3 }, { id:'lantern_wisp', n:2, hp:3.0, dmg:2.2 } ] },
    { id:'2-3', name:'이끼 고목', lv:12, x:55.6, z:-50.7, r:3.8, landmark:'stones',
      mobs:[ { id:'bogcat', n:3, hp:3.8, dmg:2.4 }, { id:'wolf', n:1, hp:3.8, dmg:2.4 } ] },
    { id:'2-4', name:'유령 숲 심부', lv:15, x:71.0, z:-44.6, r:3.8, landmark:'campfire',
      mobs:[ { id:'wraith', n:2, hp:4.6, dmg:2.8 }, { id:'goblin_chief', n:1, hp:9.0, dmg:3.0, elite:true } ] },
    { id:'2-5', name:'여왕의 둥지', lv:17, x:77.7, z:-57.0, r:4.4, landmark:'altar',
      mobs:[ { id:'bogcat', n:2, hp:4.2, dmg:2.6 } ], boss:2 }
  ],
  3: [
    { id:'3-1', name:'협곡 입구', lv:11, x:79.0, z:-1.9, r:3.8, landmark:'flag',
      mobs:[ { id:'crystal_goblin', n:3, hp:4.0, dmg:2.5 } ] },
    { id:'3-2', name:'수정 군락', lv:14, x:88.4, z:10.4, r:3.8, landmark:'totem',
      mobs:[ { id:'shard_wraith', n:2, hp:4.4, dmg:2.7 }, { id:'bogcat', n:2, hp:4.2, dmg:2.6 } ] },
    { id:'3-3', name:'광맥 한복판', lv:17, x:98.7, z:-4.3, r:3.8, landmark:'stones',
      mobs:[ { id:'goblin_thrower', n:2, hp:5.0, dmg:2.9 }, { id:'crystal_goblin', n:2, hp:5.0, dmg:2.9 } ] },
    { id:'3-4', name:'협곡 심부', lv:20, x:107.1, z:10.0, r:3.8, landmark:'campfire',
      mobs:[ { id:'wraith', n:2, hp:5.4, dmg:3.1 }, { id:'goblin_chief', n:1, hp:10.0, dmg:3.3, elite:true } ] },
    { id:'3-5', name:'수정 제단', lv:22, x:120.0, z:4.4, r:4.4, landmark:'altar',
      mobs:[ { id:'shard_wraith', n:2, hp:5.0, dmg:3.0 } ], boss:3 }
  ],
  4: [
    { id:'4-1', name:'잿불 어귀', lv:21, x:54.9, z:41.6, r:3.8, landmark:'flag',
      mobs:[ { id:'ember_wolf', n:3, hp:5.2, dmg:3.0 } ] },
    { id:'4-2', name:'용암 균열', lv:25, x:54.3, z:57.1, r:3.8, landmark:'totem',
      mobs:[ { id:'magma_boar', n:2, hp:5.6, dmg:3.2 }, { id:'ember_wolf', n:2, hp:5.4, dmg:3.1 } ] },
    { id:'4-3', name:'현무암 지대', lv:29, x:71.6, z:52.3, r:3.8, landmark:'stones',
      mobs:[ { id:'ash_chief', n:2, hp:6.2, dmg:3.5 }, { id:'wraith', n:1, hp:6.0, dmg:3.4 } ] },
    { id:'4-4', name:'불티 협로', lv:33, x:69.0, z:68.6, r:3.8, landmark:'campfire',
      mobs:[ { id:'magma_boar', n:2, hp:7.0, dmg:3.8 }, { id:'goblin_chief', n:1, hp:12.0, dmg:4.0, elite:true } ] },
    { id:'4-5', name:'용암 제단', lv:35, x:82.5, z:72.5, r:4.4, landmark:'altar',
      mobs:[ { id:'ember_wolf', n:2, hp:6.6, dmg:3.6 } ], boss:4 }
  ],
  5: [
    { id:'5-1', name:'눈길 어귀', lv:25, x:9.7, z:68.6, r:3.8, landmark:'flag',
      mobs:[ { id:'frost_cat', n:3, hp:6.4, dmg:3.4 } ] },
    { id:'5-2', name:'빙판 벌판', lv:29, x:-1.6, z:79.2, r:3.8, landmark:'totem',
      mobs:[ { id:'glacier_boar', n:2, hp:6.8, dmg:3.6 }, { id:'frost_cat', n:2, hp:6.6, dmg:3.5 } ] },
    { id:'5-3', name:'서리 숲', lv:33, x:14.0, z:87.9, r:3.8, landmark:'stones',
      mobs:[ { id:'ice_wraith', n:2, hp:7.2, dmg:3.8 }, { id:'starcat', n:2, hp:7.0, dmg:3.6 } ] },
    { id:'5-4', name:'눈보라 고개', lv:37, x:0.7, z:97.7, r:3.8, landmark:'campfire',
      mobs:[ { id:'ice_wraith', n:2, hp:8.0, dmg:4.2 }, { id:'goblin_chief', n:1, hp:14.0, dmg:4.4, elite:true } ] },
    { id:'5-5', name:'빙하 제단', lv:40, x:7.5, z:110.0, r:4.4, landmark:'altar',
      mobs:[ { id:'glacier_boar', n:2, hp:7.6, dmg:4.0 } ], boss:5 }
  ],
  6: [
    { id:'6-1', name:'성소 어귀', lv:36, x:-15.2, z:37.1, r:3.8, landmark:'flag',
      mobs:[ { id:'void_cat', n:2, hp:8.0, dmg:4.2 }, { id:'star_guard', n:1, hp:8.0, dmg:4.2 } ] },
    { id:'6-2', name:'별가루 길', lv:40, x:-28.7, z:36.6, r:3.8, landmark:'totem',
      mobs:[ { id:'void_wraith', n:2, hp:8.6, dmg:4.5 }, { id:'void_cat', n:1, hp:8.6, dmg:4.5 } ] },
    { id:'6-3', name:'심연 회랑', lv:44, x:-18.7, z:49.4, r:3.8, landmark:'stones',
      mobs:[ { id:'star_guard', n:2, hp:9.4, dmg:4.8 }, { id:'void_wraith', n:1, hp:9.4, dmg:4.8 } ] },
    { id:'6-4', name:'금빛 문양', lv:47, x:-33.6, z:47.3, r:3.8, landmark:'campfire',
      mobs:[ { id:'void_cat', n:2, hp:10.5, dmg:5.2 }, { id:'goblin_chief', n:1, hp:18.0, dmg:5.4, elite:true } ] },
    { id:'6-5', name:'심연의 제단', lv:50, x:-32.4, z:57.3, r:4.4, landmark:'altar',
      mobs:[ { id:'void_wraith', n:2, hp:9.8, dmg:5.0 } ], boss:6 }
  ]
};

/* 보스 — 구역별 필드 보스 (원/부채꼴/돌진 3종 장판) */
NH_DATA.BOSSES = {
  1: { id:'king_slime', name:'왕관 슬라임', title:'초원의 대왕', kind:'bossSlime',
       hp:720, dmg:13, speed:1.9, radius:1.5, xp:120, gold:70, scale:1.0, color:'#7fe0a8',
       pattern:'mix', interval:3.4, gems:14, respawn:90, relicZone:1 },
  2: { id:'mushroom_queen', name:'독버섯 여왕', title:'버섯 늪의 주인', kind:'bossMushroom',
       hp:1900, dmg:22, speed:1.7, radius:1.6, xp:320, gold:160, scale:1.0, color:'#b98cff',
       pattern:'mix', interval:2.9, gems:30, respawn:110, relicZone:2 },
  3: { id:'black_cat', name:'별을 삼킨 흑묘', title:'별빛 폐허의 지배자', kind:'bossCat',
       hp:4200, dmg:34, speed:2.4, radius:1.7, xp:820, gold:420, scale:1.0, color:'#a794ff',
       pattern:'mix', interval:2.4, gems:60, respawn:140, relicZone:3 },
  4: { id:'lava_heart', name:'용암 심장', title:'잿빛 화산의 심장', kind:'bossSlime',
       hp:8600, dmg:48, speed:2.0, radius:1.8, xp:1600, gold:820, scale:1.32, color:'#FF6B35',
       pattern:'mix', interval:2.2, gems:90, respawn:160, relicZone:4 },
  5: { id:'frost_leopard', name:'서리 표범', title:'빙하 설원의 사냥꾼', kind:'bossCat',
       hp:16000, dmg:62, speed:2.8, radius:1.8, xp:2700, gold:1400, scale:1.28, color:'#A8DADC',
       pattern:'mix', interval:2.0, gems:120, respawn:180, relicZone:5 },
  6: { id:'abyss_warden', name:'심연의 별망령', title:'별빛 성소의 수호자', kind:'wraith',
       hp:27000, dmg:82, speed:2.2, radius:1.9, xp:4300, gold:2200, scale:2.1, color:'#FFD166',
       pattern:'mix', interval:1.8, gems:160, respawn:200, relicZone:6 }
};

/* 전리품 종류 */
NH_DATA.LOOT = {
  gem:   { id:'gem',   name:'경험치 보석', color:'#5de3ff', size:0.22, value:'xp' },
  coin:  { id:'coin',  name:'골드',       color:'#ffd166', size:0.24, value:'gold' },
  stone: { id:'stone', name:'푸른 강화석', color:'#8fb3ff', size:0.2,  value:'blue' }
};
