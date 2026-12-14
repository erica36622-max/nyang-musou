/* ============================================================
 * 냥냥 히어로 · 무기 데이터
 * 9-8차: 고양이 콘셉트 무기 10종 / 5색 컬러 스와치 염색
 *  - 기존 세이브의 무기 baseId는 LEGACY 표로 새 고양이 무기로 자동 매핑된다
 *  - 등급(8단계)·패밀리 조합으로 무기 인스턴스가 생성된다
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

NH_DATA.WEAPON = {
  TYPES: {
    DAGGER:   { id:'DAGGER',   name:'단검',   interval:0.42, range:2.45, motion:'slash', arc:110, desc:'빠른 연속 베기' },
    SWORD:    { id:'SWORD',    name:'한손검', interval:0.68, range:3.28, motion:'slash', arc:100, desc:'부채꼴 검기' },
    MACE:     { id:'MACE',     name:'둔기',   interval:1.05, range:3.0,  motion:'smash', arc:70,  desc:'강력한 내려치기' },
    SPEAR:    { id:'SPEAR',    name:'창',     interval:0.78, range:4.55, motion:'slash', arc:52,  desc:'길게 찌르는 관통 창' },
    WHIP:     { id:'WHIP',     name:'채찍',   interval:0.72, range:4.15, motion:'slash', arc:168, desc:'넓게 휘두르는 채찍' },
    WAND:     { id:'WAND',     name:'마법봉', interval:0.8,  range:7.5,  motion:'cast',  arc:0,   desc:'유도 별빛 2발', proj:{ speed:15, count:2, pierce:1, spread:0.3, homing:1 } },
    /* 구세이브 호환용(더 이상 가챠에 등장하지 않음) */
    CROSSBOW: { id:'CROSSBOW', name:'석궁',   interval:0.9,  range:8.6,  motion:'shot',  arc:0,   desc:'관통 화살', proj:{ speed:22, count:1, pierce:2 } },
    GUN:      { id:'GUN',      name:'마법총', interval:0.55, range:9.6,  motion:'shot',  arc:0,   desc:'속사 마탄', proj:{ speed:28, count:1, pierce:1 } }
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

  /* ============================================================
   * 고양이 콘셉트 무기 10종
   *  c1 = 주 색(날/몸통) · c2 = 보조(가드/장식) · c3 = 포인트(광택/코어)
   *  shape = 3D 실루엣 키 (js/art/cat.js buildWeapon)
   * ============================================================ */
  FAMILIES: [
    { id:'churu_sword',       name:'츄르검',        type:'SWORD',  dmg:12, shape:'churu',      cat:true, starter:true, elem:'fire',   fx:'standard',
      c1:'#FF758F', c2:'#FF9E6D', c3:'#FFF8F0', tint:'#FF758F', icon:'churu',
      desc:'통통한 츄르 파우치 검신. 딸기·연어·크림 팁이 달린 기본 무기.' },
    { id:'claw_sword',        name:'발톱검',        type:'DAGGER', dmg:9,  shape:'claw',       cat:true, elem:'thunder', fx:'light',
      c1:'#E2E8F0', c2:'#94A3B8', c3:'#FF8FAB', tint:'#E2E8F0', icon:'claw',
      desc:'3단 발톱 칼날 · 꾹꾹이 젤리 가드의 초고속 단검.' },
    { id:'catnip_greatsword', name:'캣닢 대검',     type:'SWORD',  dmg:27, shape:'catnip',     cat:true, intervalMul:1.16, rangeMul:1.12, elem:'nature', fx:'heavy',
      c1:'#52B788', c2:'#A7C957', c3:'#7C4D25', tint:'#52B788', icon:'catnip',
      desc:'묵직한 캣닢 잎·줄기 광폭 검신. 느리지만 한 방이 강하다.' },
    { id:'fishbone_spear',    name:'생선가시 창',   type:'SPEAR',  dmg:16, shape:'fishbone',   cat:true, intervalMul:0.95, elem:'water', fx:'long',
      c1:'#48CAE4', c2:'#F7EFE2', c3:'#FFB703', tint:'#48CAE4', icon:'fishbone',
      desc:'생선 뼈마디 창날 + 꼬리 장식. 길게 찌르는 관통 창.' },
    { id:'starbell_wand',     name:'별빛 방울봉',   type:'WAND',   dmg:13, shape:'starbell',   cat:true, elem:'star', fx:'ranged',
      c1:'#9B5DE5', c2:'#FFD166', c3:'#4CC9F0', tint:'#9B5DE5', icon:'starbell',
      desc:'둥근 방울·별 코어가 달린 무쌍 마법봉. 별빛이 적을 쫓는다.' },
    { id:'scratcher_saw',     name:'스크래처 톱검', type:'SWORD',  dmg:14, shape:'scratcher',  cat:true, intervalMul:0.9, elem:'nature', fx:'standard',
      c1:'#D4A373', c2:'#A97142', c3:'#E63946', tint:'#D4A373', icon:'scratcher',
      desc:'긁기 판자 톱니 결이 살아있는 거친 칼날.' },
    { id:'paw_hammer',        name:'솜방망이 망치', type:'MACE',   dmg:24, shape:'pawhammer',  cat:true, elem:'star', fx:'heavy',
      c1:'#FF8FAB', c2:'#FFF8F0', c3:'#7C4D25', tint:'#FF8FAB', icon:'pawhammer',
      desc:'커다란 분홍 젤리 펀치 헤드 + 목재 손잡이. 내려치면 퐁.' },
    { id:'mackerel_katana',   name:'고등어 태도',   type:'SWORD',  dmg:18, shape:'mackerel',   cat:true, intervalMul:0.84, elem:'water', fx:'standard',
      c1:'#4EA8DE', c2:'#64DFDF', c3:'#334155', tint:'#4EA8DE', icon:'mackerel',
      desc:'길고 날렵한 등지느러미·줄무늬 검신. 빠른 연격.' },
    { id:'moon_fishing_whip', name:'달빛 낚싯대 채찍', type:'WHIP', dmg:17, shape:'moonwhip',   cat:true, elem:'star', fx:'long',
      c1:'#90E0EF', c2:'#FFD166', c3:'#5E60CE', tint:'#90E0EF', icon:'moonwhip',
      desc:'구부러지는 낚싯대와 반짝이는 미끼 추. 넓게 휘두른다.' },
    { id:'abyss_cat_blade',   name:'심연의 흑묘검', type:'SWORD',  dmg:34, shape:'abyssblade', cat:true, intervalMul:1.1, rangeMul:1.06, elem:'fire', fx:'heavy',
      c1:'#3A2E5C', c2:'#C77DFF', c3:'#FF5400', tint:'#3A2E5C', icon:'abyssblade',
      desc:'짙은 자정·보라 코어에 붉은 엣지가 빛나는 최상위 무쌍 검.' }
  ],

  /* ============================================================
   * 9-14차: 무기 속성 5종 — 궤적 색 + 고유 입자
   *  (기본은 무기 계열(family)에 고정, 염색과 무관하게 전투 가독성 유지)
   * ============================================================ */
  ELEMENTS: {
    fire:    { id:'fire',    name:'불꽃', a:'#FF758F', b:'#FB923C', c:'#FBBF24', desc:'오렌지·코랄 코어 + 상승 불똥' },
    water:   { id:'water',   name:'물결', a:'#38BDF8', b:'#2DD4BF', c:'#BAE6FD', desc:'스카이·민트 + 사방 물방울' },
    thunder: { id:'thunder', name:'번개', a:'#FDE047', b:'#C4B5FD', c:'#FFFBEB', desc:'옐로·라벤더 + 지그재그 스파크' },
    nature:  { id:'nature',  name:'자연', a:'#059669', b:'#A3E635', c:'#FFFBEB', desc:'에메랄드·라임 + 회전 잎·포자' },
    star:    { id:'star',    name:'별빛', a:'#FF8FAB', b:'#FBBF24', c:'#FFFDF7', desc:'파스텔 골드·화이트 + 별 마름모' }
  },
  /* 무기 공격 궤적 5종: light(단검 X자) · standard(부채꼴) · heavy(반원) · long(리본) · ranged(발사체)' */
  FX_SHAPES: {
    light:    { id:'light',    name:'X자 교차 베기', life:0.10 },
    standard: { id:'standard', name:'부채꼴 호',      life:0.14 },
    heavy:    { id:'heavy',    name:'넓은 반원 호',   life:0.22 },
    long:     { id:'long',     name:'리본 아크',      life:0.16 },
    ranged:   { id:'ranged',   name:'발사체 꼬리',    life:0.16 }
  },
  elemOf(inst){ const fam = this.familyById(inst && inst.baseId); return (fam && fam.elem) || 'star'; },
  fxOf(inst){ const fam = this.familyById(inst && inst.baseId); return (fam && fam.fx) || 'standard'; },

  /* 구세이브(9-7 이전) 무기 → 고양이 무기 자동 매핑 */
  LEGACY: {
    wood_sword: 'churu_sword', tuna_dagger: 'claw_sword', fish_blade: 'fishbone_spear',
    moon_sword: 'mackerel_katana', claw_hammer: 'paw_hammer', star_wand: 'starbell_wand',
    rainbow_bow: 'moon_fishing_whip', nyan_gun: 'scratcher_saw', galaxy_scythe: 'abyss_cat_blade',
    salmon_great: 'catnip_greatsword', star_pistol: 'starbell_wand'
  },
  migrateId(id){
    if (this.FAMILIES.some(f => f.id === id)) return id;
    return this.LEGACY[id] || 'churu_sword';
  },

  /* ============================================================
   * 컬러 스와치 5종 + 기본(원래 색)
   * ============================================================ */
  DYES: [
    { id:'base',       name:'기본',           c1:null,      c2:null,      c3:null,      swatch:['#FF758F', '#FFD166'] },
    { id:'strawberry', name:'딸기크림 핑크',  c1:'#FF758F', c2:'#FFC2D1', c3:'#FFF8F0', swatch:['#FF758F', '#FFC2D1'] },
    { id:'cheese',     name:'치즈태비 골드',  c1:'#FFB703', c2:'#FB8500', c3:'#FFF3B0', swatch:['#FFB703', '#FB8500'] },
    { id:'mint',       name:'러시안블루·박하', c1:'#48CAE4', c2:'#52B788', c3:'#CAF0F8', swatch:['#48CAE4', '#52B788'] },
    { id:'violet',     name:'심연 바이올렛',  c1:'#9B5DE5', c2:'#3A2E5C', c3:'#C77DFF', swatch:['#9B5DE5', '#3A2E5C'] },
    { id:'snow',       name:'눈송이 화이트',  c1:'#F8F9FA', c2:'#334155', c3:'#90E0EF', swatch:['#F8F9FA', '#334155'] }
  ],
  dyeById(id){ return this.DYES.find(d => d.id === id) || this.DYES[0]; },
  /* 무기 인스턴스의 실제 3색 (염색 반영) */
  colorsOf(inst){
    const fam = this.familyById(inst && inst.baseId);
    const dye = this.dyeById(inst && inst.dye);
    return {
      c1: dye.c1 || fam.c1 || fam.tint || '#c8a06a',
      c2: dye.c2 || fam.c2 || fam.tint || '#c8a06a',
      c3: dye.c3 || fam.c3 || '#FFD166'
    };
  },

  /* 무기 레벨당 피해 증가 */
  LV_STEP: 0.085,
  LV_COST_BASE: 45,
  LV_COST_GROWTH: 1.15,
  MERGE_COUNT: 3,

  gradeById(id){ return this.GRADES.find(g => g.id === id) || this.GRADES[0]; },
  familyById(id){
    const mid = this.migrateId(id);
    return this.FAMILIES.find(f => f.id === mid) || this.FAMILIES[0];
  },
  typeOf(inst){ return this.TYPES[this.familyById(inst.baseId).type] || this.TYPES.SWORD; },
  damage(inst){
    const fam = this.familyById(inst.baseId);
    const grade = this.gradeById(inst.grade);
    return fam.dmg * grade.mult * (1 + this.LV_STEP * (inst.level - 1));
  },
  interval(inst){
    const fam = this.familyById(inst.baseId);
    return this.typeOf(inst).interval * (fam.intervalMul || 1);
  },
  range(inst){
    const fam = this.familyById(inst.baseId);
    return this.typeOf(inst).range * (fam.rangeMul || 1);
  },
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
