/* ============================================================
 * 냥냥 히어로 · 몬스터 & 구역 데이터
 * 일반 몬스터 상태머신: Idle → Chase → Windup → Attack → Recover
 * 보스는 바닥 전조(원/부채꼴) 1초 후 실제 판정
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

NH_DATA.ZONES = [
  { id:1, name:'초원 숲',  short:'1구역', gateZ:-34,  color:'#7fe0a8', sky:'#9fe8d8', fog:'#bff0e0',
    desc:'별빛이 내려앉는 초원. 슬라임이 통통 튄다.' },
  { id:2, name:'버섯 늪',  short:'2구역', gateZ:-68,  color:'#63d6c0', sky:'#4a7fa8', fog:'#5a8fa8',
    desc:'독버섯이 피어난 축축한 늪. 발밑이 무겁다.' },
  { id:3, name:'별빛 폐허', short:'3구역', gateZ:-104, color:'#a794ff', sky:'#2a2a5e', fog:'#3b3a72',
    desc:'별이 부서진 폐허. 흑묘의 그림자가 배회한다.' }
];

NH_DATA.ENEMIES = {
  slime:    { id:'slime',    name:'초록 슬라임', kind:'slime',  hp:26,  dmg:4,  speed:2.1, radius:0.62, xp:4,  gold:2, scale:1.0, color:'#7fe0a8', apex:0.5 },
  goblin:   { id:'goblin',   name:'다크 고블린', kind:'goblin', hp:52,  dmg:7,  speed:2.9, radius:0.6,  xp:7,  gold:3, scale:1.0, color:'#8f7ad6', apex:0.55 },
  boar:     { id:'boar',     name:'별멧돼지',   kind:'boar',   hp:88,  dmg:10, speed:2.4, radius:0.75, xp:10, gold:4, scale:1.0, color:'#ffa8c8', apex:0.6 },
  spore:    { id:'spore',    name:'포자 버섯',  kind:'spore',  hp:110, dmg:11, speed:2.0, radius:0.7,  xp:13, gold:5, scale:1.0, color:'#63d6c0', apex:0.7 },
  bogcat:   { id:'bogcat',   name:'수렁 고양이', kind:'bogcat', hp:150, dmg:14, speed:3.0, radius:0.65, xp:17, gold:6, scale:1.0, color:'#6fa8b8', apex:0.6 },
  wraith:   { id:'wraith',   name:'폐허 망령',  kind:'wraith', hp:240, dmg:18, speed:2.6, radius:0.7,  xp:24, gold:8, scale:1.0, color:'#a794ff', apex:0.9 },
  starcat:  { id:'starcat',  name:'별그림자 묘', kind:'starcat', hp:330, dmg:22, speed:3.3, radius:0.7, xp:32, gold:10, scale:1.0, color:'#7df9ff', apex:0.65 }
};

/* 구역별 스폰 테이블 */
NH_DATA.SPAWNS = {
  1: [ { id:'slime', w:60 }, { id:'goblin', w:32 }, { id:'boar', w:8 } ],
  2: [ { id:'boar', w:34 }, { id:'goblin', w:26 }, { id:'spore', w:28 }, { id:'bogcat', w:12 } ],
  3: [ { id:'bogcat', w:24 }, { id:'wraith', w:36 }, { id:'starcat', w:40 } ]
};

/* 보스 — zone 별 필드 보스 */
NH_DATA.BOSSES = {
  1: { id:'king_slime', name:'왕관 슬라임', title:'초원의 대왕', kind:'bossSlime',
       hp:720, dmg:13, speed:1.9, radius:1.5, xp:120, gold:70, scale:1.0, color:'#7fe0a8',
       pattern:'circle', interval:3.4, gems:14, respawn:90, relicZone:1 },
  2: { id:'mushroom_queen', name:'독버섯 여왕', title:'버섯 늪의 주인', kind:'bossMushroom',
       hp:1900, dmg:22, speed:1.7, radius:1.6, xp:320, gold:160, scale:1.0, color:'#b98cff',
       pattern:'cone', interval:2.9, gems:30, respawn:110, relicZone:2 },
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
