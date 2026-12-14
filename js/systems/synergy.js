/* ============================================================
 * 냥이 무쌍 · 9-8차: 무기 · 펫 · 특성 시너지 패시브
 *  - 장착 무기(10종) + 동행 펫(10종) + 특성 조합을 읽어 시너지를 발동
 *  - 상시 보너스(공속·치명타·흡혈·이속·공격력) + 적중 시 발동 패시브
 *    (연쇄 번개 · 화염 파동 · 서리 둔화 · 흡혈 · 강타 · 별빛 추가탄)
 * ============================================================ */
window.NH = window.NH || {};

NH.Synergy = {
  _cd: {},          /* 패시브별 남은 쿨타임 */
  _hitCount: 0,
  _cacheKey: '',
  _cache: null,

  equipInfo(){
    const st = NH.Progress && NH.Progress.state;
    if (!st) return { fams: [], types: [], pets: [], petsN: 0, critTraits: 0 };
    const fams = [];
    const types = [];
    for (const uid of st.equipped){
      const w = NH.Progress.weaponByUid(uid);
      if (!w) continue;
      const fam = NH_DATA.WEAPON.familyById(w.baseId);
      const type = NH_DATA.WEAPON.typeOf(w);
      fams.push(fam.id);
      if (types.indexOf(type.id) < 0) types.push(type.id);
    }
    const pets = (NH.Pets ? NH.Pets.activeIds() : []);
    let critTraits = 0;
    for (const t of (st.traits || [])) if (t.statType === 'crit' && t.value > 0) critTraits++;
    return { fams, types, pets, petsN: pets.length, critTraits };
  },

  /* 시너지 정의 — check / bonus / proc */
  DEFS: [
    { id:'food_cat', name:'츄르·생선 콤보', icon:'churu_sword', color:'#FF9E6D',
      desc:'츄르·생선 계열 무기 + 고양이 펫 → 공격속도 +10% · 치명타 +4%',
      check(e){ return e.petsN > 0 && e.fams.some(f => ['churu_sword', 'fishbone_spear', 'mackerel_katana'].indexOf(f) >= 0); },
      bonus:{ aspd:0.10, crit:0.04 } },
    { id:'claw_crystal', name:'발톱·수정 번개', icon:'claw_sword', color:'#8FE6FF',
      desc:'발톱검 + 수정/심연 펫 → 공속 +6% · 적중 시 연쇄 번개',
      check(e){ return e.fams.indexOf('claw_sword') >= 0 && e.pets.some(p => ['pet_crystal', 'pet_abyssstar'].indexOf(p) >= 0); },
      bonus:{ aspd:0.06 }, proc:'chain', procCd:0.8 },
    { id:'flame_great', name:'캣닢 화염 파동', icon:'catnip_greatsword', color:'#FF8A3D',
      desc:'캣닢 대검 + 화산/랜턴 펫 → 공격력 +8% · 적중 시 화염 파동',
      check(e){ return e.fams.indexOf('catnip_greatsword') >= 0 && e.pets.some(p => ['pet_ashpaw', 'pet_lantern'].indexOf(p) >= 0); },
      bonus:{ atkPct:0.08 }, proc:'flame', procCd:1.4 },
    { id:'moon_frost', name:'달빛 서리', icon:'moon_fishing_whip', color:'#90E0EF',
      desc:'달빛 낚싯대 + 달빛/이슬 펫 → 이동속도 +8% · 적중 시 서리 둔화',
      check(e){ return e.fams.indexOf('moon_fishing_whip') >= 0 && e.pets.some(p => ['pet_mooncloud', 'pet_dewdrop'].indexOf(p) >= 0); },
      bonus:{ moveSpeed:0.08 }, proc:'frost', procCd:0.5 },
    { id:'abyss_vamp', name:'심연 흡혈', icon:'abyss_cat_blade', color:'#C77DFF',
      desc:'심연의 흑묘검 + 심연별냥 → 공격력 +8% · 흡혈 +3%',
      check(e){ return e.fams.indexOf('abyss_cat_blade') >= 0 && e.pets.indexOf('pet_abyssstar') >= 0; },
      bonus:{ atkPct:0.08, lifesteal:0.03 } },
    { id:'hammer_paw', name:'솜방울 강타', icon:'paw_hammer', color:'#FF8FAB',
      desc:'솜방망이 망치 + 꿀벌/딸기 펫 → 공격력 +6% · 3타마다 강타',
      check(e){ return e.fams.indexOf('paw_hammer') >= 0 && e.pets.some(p => ['pet_honeypump', 'pet_strawberry'].indexOf(p) >= 0); },
      bonus:{ atkPct:0.06 }, proc:'smash', procCd:0 },
    { id:'crit_trio', name:'치명 3연', icon:'scratcher_saw', color:'#F87171',
      desc:'스크래처 톱검 + 치명타 특성 3개 이상 → 치명타 +8% · 공속 +5%',
      check(e){ return e.fams.indexOf('scratcher_saw') >= 0 && e.critTraits >= 3; },
      bonus:{ crit:0.08, aspd:0.05 } },
    { id:'star_bell', name:'별빛 방울', icon:'starbell_wand', color:'#C084FC',
      desc:'별빛 방울봉 + 달빛/랜턴 펫 → 공격력 +5% · 적중 시 별빛 추가탄',
      check(e){ return e.fams.indexOf('starbell_wand') >= 0 && e.pets.some(p => ['pet_mooncloud', 'pet_lantern'].indexOf(p) >= 0); },
      bonus:{ atkPct:0.05, aspd:0.04 }, proc:'star', procCd:2.0 }
  ],

  active(){
    const now = NH.Game ? NH.Game.elapsed : 0;
    if (this._cache && now - (this._lastCalc || -9) < 0.25){
      const key0 = this._cacheKey;
      /* 장착이 바뀌면 즉시 재계산: 장비 uid 목록을 키에 포함 */
      const st = NH.Progress && NH.Progress.state;
      const qk = st ? st.equipped.join(',') + '|' + (st.pets ? st.pets.active.join(',') : '') : '';
      if (qk === this._equipQk) return this._cache;
    }
    const e = this.equipInfo();
    this._equipQk = NH.Progress.state ? NH.Progress.state.equipped.join(',') + '|' + NH.Progress.state.pets.active.join(',') : '';
    this._lastCalc = now;
    const key = e.fams.join(',') + '|' + e.pets.join(',') + '|' + e.critTraits + '|' + e.petsN;
    if (key === this._cacheKey && this._cache) return this._cache;
    const out = [];
    for (const d of this.DEFS){
      try { if (d.check(e)) out.push(d); } catch (err){}
    }
    this._cacheKey = key;
    this._cache = out;
    return out;
  },
  has(id){ return this.active().some(s => s.id === id); },

  bonus(){
    const out = { aspd:0, crit:0, lifesteal:0, moveSpeed:0, atkPct:0 };
    for (const s of this.active()){
      const b = s.bonus || {};
      for (const k in b) out[k] = (out[k] || 0) + b[k];
    }
    return out;
  },

  /* ---------- 적중 시 발동 ---------- */
  onHit(enemy, dmg, opts){
    if (!enemy || !enemy.alive) return;
    this._hitCount++;
    const list = this.active();
    if (!list.length) return;
    const now = NH.Game ? NH.Game.elapsed : 0;
    for (const s of list){
      if (!s.proc) continue;
      const cd = this._cd[s.id] || 0;
      if (now < cd) continue;
      if (s.proc === 'smash' && this._hitCount % 3 !== 0) continue;
      this._cd[s.id] = now + (s.procCd || 1);
      try { this._proc(s, enemy, dmg); } catch (e){}
    }
  },

  _proc(s, enemy, dmg){
    const hero = NH.Hero;
    const pos = enemy.pos.clone();
    const gy = NH.World.getGroundHeight(pos.x, pos.z);
    if (s.proc === 'chain'){
      /* 연쇄 번개: 주변 2마리에게 45% 피해 */
      const targets = NH.Enemies.inRadius(pos, 5.2).filter(e => e !== enemy).slice(0, 2);
      let from = pos.clone().add(new THREE.Vector3(0, 1.1, 0));
      NH.FX.spawnSparks(from, '#8FE6FF', 12, { speed: 3.4, up: 2.4, life: 0.35 });
      for (const t of targets){
        const to = t.pos.clone().add(new THREE.Vector3(0, 1.0, 0));
        /* 번개 줄기: 두 점 사이에 짧은 스파크를 흩뿌린다 */
        for (let k = 1; k <= 4; k++){
          const p = from.clone().lerp(to, k / 5);
          NH.FX.spawnSparks(p, '#4CC9F0', 2, { speed: 0.6, up: 0.4, life: 0.22 });
        }
        NH.Enemies.damage(t, dmg * 0.45, { crit: false, from: pos, label: 'CHAIN' });
        from = to;
      }
      NH.Audio.crit();
    } else if (s.proc === 'flame'){
      /* 화염 파동: 반경 2.6m 35% 피해 */
      const at = new THREE.Vector3(pos.x, gy + 0.08, pos.z);
      NH.FX.ring(at, '#FF5400', { to: 2.8, life: 0.42, from: 0.25 });
      NH.FX.spawnSparks(at.clone().add(new THREE.Vector3(0, 0.5, 0)), '#FFB703', 14, { speed: 3.2, up: 3.2, life: 0.5 });
      for (const e of NH.Enemies.inRadius(pos, 2.6)){
        if (e === enemy) continue;
        NH.Enemies.damage(e, dmg * 0.35, { crit: false, from: pos, label: 'FLAME' });
      }
      NH.Enemies.damage(enemy, dmg * 0.25, { crit: false, from: pos, label: 'FLAME' });
    } else if (s.proc === 'frost'){
      enemy.slowT = Math.max(enemy.slowT || 0, 2.0);
      const at = new THREE.Vector3(pos.x, gy + 0.1, pos.z);
      NH.FX.ring(at, '#90E0EF', { to: 1.8, life: 0.35, from: 0.2 });
      NH.FX.spawnSparks(at.clone().add(new THREE.Vector3(0, 0.6, 0)), '#CAF0F8', 8, { speed: 1.8, up: 2.2, life: 0.4 });
      NH.Enemies.damage(enemy, dmg * 0.12, { crit: false, from: pos, label: 'FROST' });
    } else if (s.proc === 'smash'){
      NH.Enemies.damage(enemy, dmg * 0.55, { crit: true, from: pos, knock: 3.4, label: 'SMASH' });
      NH.FX.ring(new THREE.Vector3(pos.x, gy + 0.08, pos.z), '#FF8FAB', { to: 2.4, life: 0.32, from: 0.2 });
      NH.World.shake(0.05);
    } else if (s.proc === 'star'){
      const tgt = NH.Enemies.nearest(hero.pos, 10);
      if (tgt){
        const from = hero.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
        const dir = new THREE.Vector3(tgt.pos.x - from.x, 0, tgt.pos.z - from.z).normalize();
        NH.Projectiles.spawn({
          from, vel: dir.multiplyScalar(14), dmg: dmg * 0.5, crit: false,
          color: '#FFD166', size: 0.9, life: 1.0, homing: 3, target: tgt
        });
        NH.FX.spawnSparks(from, '#FFD166', 6, { speed: 2, up: 1.6, life: 0.3 });
      }
    }
  },

  reset(){ this._cd = {}; this._hitCount = 0; this._cacheKey = ''; this._cache = null; }
};
