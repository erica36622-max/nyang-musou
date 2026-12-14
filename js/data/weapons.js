/* ============================================================
 * 냥냥 히어로 · 무기 데이터
 * 6종 무기 타입 / 8단계 등급 / 10개 무기 패밀리
 * 등급·패밀리 조합으로 무기 인스턴스가 생성된다.
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

NH_DATA.WEAPON = {
  TYPES: {
    DAGGER:   { id:'DAGGER',   name:'단검',   interval:0.42, range:2.45, motion:'slash', arc:110, icon:'🗡️', desc:'빠른 연속 베기' },
    SWORD:    { id:'SWORD',    name:'한손검', interval:0.68, range:3.28, motion:'slash', arc:100, icon:'⚔️', desc:'부채꼴 검기' },
    MACE:     { id:'MACE',     name:'둔기',   interval:1.05, range:3.0,  motion:'smash', arc:70,  icon:'🔨', desc:'강력한 내려치기' },
    CROSSBOW: { id:'CROSSBOW', name:'석궁',   interval:0.9,  range:8.6,  motion:'shot',  arc:0,   icon:'🏹', desc:'관통 화살', proj:{ speed:22, count:1, pierce:2 } },
    GUN:      { id:'GUN',      name:'마법총', interval:0.55, range:9.6,  motion:'shot',  arc:0,   icon:'🔫', desc:'속사 마탄', proj:{ speed:28, count:1, pierce:1 } },
    WAND:     { id:'WAND',     name:'마법봉', interval:0.8,  range:7.5,  motion:'cast',  arc:0,   icon:'🪄', desc:'유도 별빛 2발', proj:{ speed:15, count:2, pierce:1, spread:0.3, homing:1 } }
  },

  /* 8단계 등급 — weight 는 가챠 확률 가중치(%) */
  GRADES: [
    { id:'NORMAL',    name:'일반', mult:1.00, color:'#b9c2d8', weight:44.00, refund:1.0 },
    { id:'FINE',      name:'고급', mult:1.35, color:'#7fe0a8', weight:26.00, refund:1.0 },
    { id:'RARE',      name:'희귀', mult:1.80, color:'#63b6ff', weight:16.00, refund:1.0 },
    { id:'EPIC',      name:'영웅', mult:2.40, color:'#bf8bff', weight:9.00,  refund:1.0 },
    { id:'LEGENDARY', name:'전설', mult:3.20, color:'#ffcf5c', weight:3.60,  refund:1.0 },
    { id:'ANCIENT',   name:'고대', mult:4.20, color:'#ff9a5c', weight:1.10,  refund:1.0 },
    { id:'MYTHIC',    name:'신화', mult:5.50, color:'#ff6b9d', weight:0.25,  refund:1.0 },
    { id:'EXOTIC',    name:'초월', mult:7.20, color:'#7df9ff', weight:0.05,  refund:1.0 }
  ],

  FAMILIES: [
    { id:'wood_sword',    name:'나무 검',        type:'SWORD',    dmg:11, icon:'🗡️', tint:'#c8a06a', starter:true },
    { id:'tuna_dagger',   name:'참치 단검',      type:'DAGGER',   dmg:8,  icon:'🐟', tint:'#8fd3ff' },
    { id:'fish_blade',    name:'생선 대검',      type:'SWORD',    dmg:15, icon:'🐠', tint:'#ffd166' },
    { id:'moon_sword',    name:'달빛 검',        type:'SWORD',    dmg:17, icon:'⚔️', tint:'#a9c8ff' },
    { id:'claw_hammer',   name:'발톱 망치',      type:'MACE',     dmg:23, icon:'🔨', tint:'#ffb27a' },
    { id:'star_wand',     name:'별빛 지팡이',    type:'WAND',     dmg:12, icon:'🪄', tint:'#c8a2ff' },
    { id:'rainbow_bow',   name:'무지개 석궁',    type:'CROSSBOW', dmg:16, icon:'🏹', tint:'#7df9c8' },
    { id:'nyan_gun',      name:'냥냥 매직건',    type:'GUN',      dmg:10, icon:'🔫', tint:'#ff9ad5' },
    { id:'galaxy_scythe', name:'은하 낫',        type:'MACE',     dmg:27, icon:'🌙', tint:'#9c7bff' },
    { id:'salmon_great',  name:'성검 연어대검',  type:'SWORD',    dmg:31, icon:'🐟', tint:'#ff8f6b' },
    { id:'star_pistol',   name:'별똥 권총',      type:'GUN',      dmg:12, icon:'✨', tint:'#ffe066' }
  ],

  /* 무기 레벨당 피해 증가 */
  LV_STEP: 0.085,
  /* 무기 레벨업 비용: floor(base * growth^(lv-1)) · 등급 계수 */
  LV_COST_BASE: 45,
  LV_COST_GROWTH: 1.15,
  /* 같은 패밀리·등급 3개 → 다음 등급 1개 */
  MERGE_COUNT: 3,

  gradeById(id){ return this.GRADES.find(g => g.id === id) || this.GRADES[0]; },
  familyById(id){ return this.FAMILIES.find(f => f.id === id) || this.FAMILIES[0]; },
  typeOf(inst){ return this.TYPES[this.familyById(inst.baseId).type]; },
  /* 무기 인스턴스의 최종 공격력 */
  damage(inst){
    const fam = this.familyById(inst.baseId);
    const grade = this.gradeById(inst.grade);
    return fam.dmg * grade.mult * (1 + this.LV_STEP * (inst.level - 1));
  },
  interval(inst){ return this.typeOf(inst).interval; },
  range(inst){ return this.typeOf(inst).range; },
  dps(inst){ return this.damage(inst) / this.interval(inst); },
  upgradeCost(inst){
    const grade = this.gradeById(inst.grade);
    const gradeFactor = 1 + this.GRADES.indexOf(grade) * 0.55;
    return {
      gold: Math.floor(this.LV_COST_BASE * gradeFactor * Math.pow(this.LV_COST_GROWTH, inst.level - 1)),
      blue: Math.max(1, Math.floor((1 + this.GRADES.indexOf(grade) * 0.8) * Math.pow(1.09, inst.level - 1)))
    };
  },
  displayName(inst){
    const fam = this.familyById(inst.baseId);
    const grade = this.gradeById(inst.grade);
    return (grade.id === 'NORMAL' ? fam.name : grade.name + ' ' + fam.name);
  }
};

/* ---------------- 특성(Trait) ---------------- */
NH_DATA.TRAITS = {
  SLOTS: 5,
  RARITIES: [
    { id:'NORMAL',    name:'일반', color:'#b9c2d8', weight:46, mul:1.0 },
    { id:'FINE',      name:'고급', color:'#7fe0a8', weight:28, mul:1.45 },
    { id:'RARE',      name:'희귀', color:'#63b6ff', weight:16, mul:1.95 },
    { id:'EPIC',      name:'영웅', color:'#bf8bff', weight:8,  mul:2.6 },
    { id:'LEGENDARY', name:'전설', color:'#ffcf5c', weight:2,  mul:3.5 }
  ],
  POOL: [
    { id:'atk',        name:'공격력',      icon:'⚔️', base:0.06, fmt:'pct' },
    { id:'aspd',       name:'공격속도',    icon:'⚡', base:0.05, fmt:'pct' },
    { id:'crit',       name:'치명타',      icon:'🎯', base:0.035, fmt:'pct' },
    { id:'critDmg',    name:'치명타 피해', icon:'💥', base:0.10, fmt:'pct' },
    { id:'lifesteal',  name:'생명력 흡수', icon:'🩸', base:0.012, fmt:'pct' },
    { id:'moveSpeed',  name:'이동속도',    icon:'💨', base:0.05, fmt:'pct' },
    { id:'magnet',     name:'자석 범위',   icon:'🧲', base:0.7, fmt:'num' },
    { id:'bag',        name:'가방 용량',   icon:'🎒', base:2.5, fmt:'bag' },
    { id:'gold',       name:'골드 획득',   icon:'🪙', base:0.07, fmt:'pct' },
    { id:'xp',         name:'경험치 획득', icon:'⭐', base:0.07, fmt:'pct' },
    { id:'double',     name:'더블 어택',   icon:'✌️', base:0.03, fmt:'pct' }
  ],
  REROLL_COST: 8,
  roll(rng){
    const rar = NH.Util.weighted(this.RARITIES, rng);
    const st = this.POOL[Math.floor(rng() * this.POOL.length)];
    const value = +(st.base * rar.mul).toFixed(4);
    return { rare: rar.id, stat: st.id, value };
  },
  describe(t){
    const st = this.POOL.find(p => p.id === t.stat) || this.POOL[0];
    const rar = this.RARITIES.find(r => r.id === t.rare) || this.RARITIES[0];
    let v;
    if (st.fmt === 'pct') v = '+' + (t.value * 100).toFixed(1) + '%';
    else if (st.fmt === 'bag') v = '+' + Math.round(t.value);
    else v = '+' + t.value.toFixed(1);
    return { icon: st.icon, name: st.name, value: v, rareName: rar.name, color: rar.color, rarity: rar.id };
  }
};
