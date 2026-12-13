/* ============================================================
 * 냥냥 히어로 · 몬스터 & 구역 & 무리(캠프) 데이터
 * 일반 몬스터 상태머신: Idle → Chase → Windup → Attack → Recover
 * 구역은 단계별 무리(캠프)로 나뉘고, 무리 단위로 어그로·리스폰된다.
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

NH_DATA.ZONES = [
  { id:1, name:'초원 숲',  short:'1구역', gateZ:-34,  color:'#7fe0a8', sky:'#9fe8d8', fog:'#bff0e0',
    desc:'별빛이 내려앉는 초원. 슬라임 무리가 통통 튄다.' },
  { id:2, name:'버섯 늪',  short:'2구역', gateZ:-68,  color:'#63d6c0', sky:'#4a7fa8', fog:'#5a8fa8',
    desc:'독버섯이 피어난 축축한 늪. 발밑이 무겁다.' },
  { id:3, name:'별빛 폐허', short:'3구역', gateZ:-104, color:'#a794ff', sky:'#2a2a5e', fog:'#3b3a72',
    desc:'별이 부서진 폐허. 흑묘의 그림자가 배회한다.' }
];

NH_DATA.ENEMIES = {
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
  starcat:        { id:'starcat',        name:'별그림자 묘',   kind:'starcat',hp:330, dmg:22, speed:3.3, radius:0.7,  xp:32, gold:10, scale:1.0, color:'#7df9ff', apex:0.65 }
};

/* 구역별 스폰 테이블 (무리 시스템의 대체·보조용) */
NH_DATA.SPAWNS = {
  1: [ { id:'slime', w:60 }, { id:'goblin', w:32 }, { id:'boar', w:8 } ],
  2: [ { id:'boar', w:34 }, { id:'goblin', w:26 }, { id:'spore', w:28 }, { id:'bogcat', w:12 } ],
  3: [ { id:'bogcat', w:24 }, { id:'wraith', w:36 }, { id:'starcat', w:40 } ]
};

/* ============================================================
 * 무리(캠프) 레벨 디자인 — 베이스캠프에서 가까운 순서로 단계 상승
 * mobs[].hp/dmg 는 기본 몬스터 대비 배율
 * ============================================================ */
NH_DATA.CAMPS = {
  1: [
    { id:'1-1', name:'초원 입구', lv:1, x:0, z:-13, r:3.6, landmark:'flag',
      mobs:[ { id:'slime', n:4, hp:1.0, dmg:1.0 } ] },
    { id:'1-2', name:'덤불 지대', lv:3, x:-11, z:-19, r:4.0, landmark:'totem',
      mobs:[ { id:'horn_slime', n:3, hp:1.8, dmg:1.5 }, { id:'goblin', n:2, hp:1.8, dmg:1.5 } ] },
    { id:'1-3', name:'벌목지 외곽', lv:4, x:11, z:-24, r:4.2, landmark:'stones',
      mobs:[ { id:'goblin_warrior', n:4, hp:3.0, dmg:2.2 }, { id:'goblin_thrower', n:1, hp:3.0, dmg:2.2 } ] },
    { id:'1-4', name:'늑대 소굴', lv:6, x:-12, z:-29, r:4.4, landmark:'campfire',
      mobs:[ { id:'wolf', n:3, hp:4.5, dmg:2.6 }, { id:'goblin_chief', n:1, hp:10, dmg:3.0, elite:true } ] },
    { id:'1-5', name:'보스 제단', lv:7, x:0, z:-31, r:4.2, landmark:'altar',
      mobs:[ { id:'goblin_warrior', n:2, hp:3.6, dmg:2.4 } ], boss:1 }
  ],
  2: [
    { id:'2-1', name:'늪 입구', lv:8, x:0, z:-40, r:3.6, landmark:'flag',
      mobs:[ { id:'boar', n:3, hp:3.4, dmg:2.2 }, { id:'spore', n:1, hp:3.0, dmg:2.0 } ] },
    { id:'2-2', name:'포자 밭', lv:9, x:-12, z:-47, r:4.0, landmark:'totem',
      mobs:[ { id:'spore', n:2, hp:4.2, dmg:2.6 }, { id:'bogcat', n:2, hp:3.6, dmg:2.4 } ] },
    { id:'2-3', name:'수렁 둥지', lv:10, x:12, z:-53, r:4.2, landmark:'stones',
      mobs:[ { id:'bogcat', n:4, hp:4.6, dmg:2.8 } ] },
    { id:'2-4', name:'썩은 고목', lv:11, x:-9, z:-60, r:4.4, landmark:'campfire',
      mobs:[ { id:'bogcat', n:3, hp:5.2, dmg:3.0 }, { id:'spore', n:1, hp:10, dmg:3.4, elite:true } ] },
    { id:'2-5', name:'여왕의 둥지', lv:12, x:0, z:-64, r:4.2, landmark:'altar',
      mobs:[ { id:'bogcat', n:2, hp:4.4, dmg:2.8 } ], boss:2 }
  ],
  3: [
    { id:'3-1', name:'잿불 입구', lv:13, x:0, z:-74, r:3.6, landmark:'flag',
      mobs:[ { id:'bogcat', n:3, hp:5.0, dmg:3.0 } ] },
    { id:'3-2', name:'망령의 길', lv:14, x:-12, z:-80, r:4.0, landmark:'totem',
      mobs:[ { id:'wraith', n:3, hp:4.4, dmg:2.8 } ] },
    { id:'3-3', name:'별그림자 소굴', lv:15, x:12, z:-86, r:4.2, landmark:'stones',
      mobs:[ { id:'starcat', n:3, hp:4.0, dmg:2.6 } ] },
    { id:'3-4', name:'폐허 심부', lv:16, x:-9, z:-94, r:4.4, landmark:'campfire',
      mobs:[ { id:'wraith', n:2, hp:5.2, dmg:3.2 }, { id:'starcat', n:2, hp:4.6, dmg:3.0 },
             { id:'wraith', n:1, hp:10, dmg:3.4, elite:true } ] },
    { id:'3-5', name:'흑묘의 제단', lv:17, x:0, z:-100, r:4.2, landmark:'altar',
      mobs:[ { id:'starcat', n:2, hp:5.0, dmg:3.0 } ], boss:3 }
  ]
};

/* 보스 — zone 별 필드 보스 (3종 장판: 원/부채꼴/돌진) */
NH_DATA.BOSSES = {
  1: { id:'king_slime', name:'왕관 슬라임', title:'초원의 대왕', kind:'bossSlime',
       hp:720, dmg:13, speed:1.9, radius:1.5, xp:120, gold:70, scale:1.0, color:'#7fe0a8',
       pattern:'mix', interval:3.4, gems:14, respawn:90, relicZone:1 },
  2: { id:'mushroom_queen', name:'독버섯 여왕', title:'버섯 늪의 주인', kind:'bossMushroom',
       hp:1900, dmg:22, speed:1.7, radius:1.6, xp:320, gold:160, scale:1.0, color:'#b98cff',
       pattern:'mix', interval:2.9, gems:30, respawn:110, relicZone:2 },
  3: { id:'black_cat', name:'별을 삼킨 흑묘', title:'별빛 폐허의 지배자', kind:'bossCat',
       hp:4200, dmg:34, speed:2.4, radius:1.7, xp:820, gold:420, scale:1.0, color:'#a794ff',
       pattern:'mix', interval:2.4, gems:60, respawn:140, relicZone:3 }
};

/* 전리품 종류 */
NH_DATA.LOOT = {
  gem:   { id:'gem',   name:'경험치 보석', color:'#5de3ff', size:0.22, value:'xp' },
  coin:  { id:'coin',  name:'골드',       color:'#ffd166', size:0.24, value:'gold' },
  stone: { id:'stone', name:'푸른 강화석', color:'#8fb3ff', size:0.2,  value:'blue' }
};
