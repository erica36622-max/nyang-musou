/* ============================================================
 * 냥이 무쌍 · 11차 배치 D (?v=35)
 *  - 무기 고유 액티브 스킬 6종 (쿨타임 · 이펙트 · 자동 시전)
 *  - 장신구 4슬롯 (반지·목걸이·망토·부적) + 4대 세트 시너지 + 드롭/상점/장착 UI
 *  - 속성 연쇄 콤보 (물+번개 · 불+자연 · 불+물 · 별빛+아무속성)
 *  - 저스트 회피 (전조 직전 대시 → 무적 + 슬로모션 + 반격 버프)
 *  - 냥이 미용실 (모자 · 망토 · 털색 · 눈 모양 교체 → 필드/마네킹 즉시 반영)
 *  - 적 처치 쓰러짐 연출
 * ============================================================ */
window.NH = window.NH || {};

NH.P935 = {
  version: 35,
  _skillCd: 0,
  _skillFlash: 0,
  _corpses: [],
  _bleedTick: 0,
  _chainCd: {},
  _lastCombo: '',
  _comboFlash: 0,
  jdBuff: { t: 0, atk: 0.5 },
  _jdHint: 0,
  _autoT: 0,

  /* ---------------- 무기 고유 스킬 6종 ---------------- */
  SKILLS: {
    whirl:  { id: 'whirl',  name: '회오리 베기',      cd: 9,  types: ['SWORD'],              icon: '🌀', desc: '반경 3.8m 3연속 회전 베기 · 총 240%' },
    shadow: { id: 'shadow', name: '그림자 3연타',     cd: 7,  types: ['DAGGER'],            icon: '🗡', desc: '전방 4.5m 돌진 후 3연타 · 치명타 +35%' },
    quake:  { id: 'quake',  name: '대지 쾅!',         cd: 11, types: ['MACE'],              icon: '🔨', desc: '전방 3.4m 내려찍기 · 260% + 기절 1.8초' },
    meteor: { id: 'meteor', name: '별빛 운석',        cd: 12, types: ['WAND'],              icon: '☄', desc: '타겟 반경 4.0m 운석 3발 · 280% + 화상 3초' },
    pierce: { id: 'pierce', name: '초승달 꿰뚫기',    cd: 8,  types: ['SPEAR', 'WHIP'],     icon: '🌙', desc: '전방 직선 6.5m 관통 · 220% + 출혈 4초' },
    volley: { id: 'volley', name: '유성 연사',        cd: 8,  types: ['CROSSBOW', 'GUN'],   icon: '✨', desc: '전방 5연발 관통 마탄 · 200%' }
  },
  skillFor(typeId){
    for (const k in this.SKILLS){
      if (this.SKILLS[k].types.indexOf(typeId) >= 0) return this.SKILLS[k];
    }
    return this.SKILLS.whirl;
  },
  mainWeapon(){
    const hero = NH.Hero;
    const w = (hero && hero.weaponList && hero.weaponList[0]) || null;
    return w;
  },
  currentSkill(){
    const w = this.mainWeapon();
    if (!w) return this.SKILLS.whirl;
    const type = NH_DATA.WEAPON.typeOf(w);
    return this.skillFor(type && type.id);
  },
  skillCdr(){
    /* accStat('cdr') 가 4세트 쿨감까지 합산해서 돌려준다 (%) */
    return Math.min(0.45, this.accStat('cdr') / 100);
  },
  skillCdMax(){ return Math.max(2.4, this.currentSkill().cd * (1 - this.skillCdr())); },
  skillReady(){ return this._skillCd <= 0; },

  /* ---------------- 상태 접근 ---------------- */
  st(){
    const s = NH.Progress && NH.Progress.state;
    if (!s) return { acc: { owned: [], eq: {} }, salon: { owned: {}, sel: {} }, chain: { count: 0 }, jd: { count: 0 } };
    if (!s.b35 || typeof s.b35 !== 'object') s.b35 = {};
    const b = s.b35;
    if (!b.acc || typeof b.acc !== 'object') b.acc = { owned: [], eq: {} };
    if (!Array.isArray(b.acc.owned)) b.acc.owned = [];
    if (!b.acc.eq || typeof b.acc.eq !== 'object') b.acc.eq = {};
    for (const sl of NH_DATA.ACC.SLOTS) if (!(sl.id in b.acc.eq)) b.acc.eq[sl.id] = null;
    if (!b.salon || typeof b.salon !== 'object') b.salon = {};
    if (!b.salon.owned || typeof b.salon.owned !== 'object') b.salon.owned = {};
    for (const k of ['fur', 'eyes', 'hat', 'cape']) if (!Array.isArray(b.salon.owned[k])) b.salon.owned[k] = [];
    if (!b.salon.sel || typeof b.salon.sel !== 'object') b.salon.sel = {};
    if (!b.chain || typeof b.chain !== 'object') b.chain = { count: 0, last: '' };
    if (!b.jd || typeof b.jd !== 'object') b.jd = { count: 0 };
    return b;
  },

  /* ---------------- 초기화 ---------------- */
  init(){
    try { this.buildSkillBtn(); } catch (e){ console.warn('skill btn', e); }
    try { this.buildSalonProp(); } catch (e){ console.warn('salon prop', e); }
    try { this.buildChainChip(); } catch (e){ console.warn('chain chip', e); }
    try { if (NH.Hero && NH.Hero.model) this.applySkin(NH.Hero.model); } catch (e){ console.warn('skin', e); }
    try { this.ensureStarterAccessory(); } catch (e){ console.warn('acc starter', e); }
    try { this.hookInv(); } catch (e){ console.warn('inv hook', e); }
    try { this.hookModal(); } catch (e){ console.warn('modal hook', e); }
    this.updateSkillUI(0);
  },

  /* ============================================================
   * 1) 무기 고유 스킬 — 버튼 · 시전 · 판정
   * ============================================================ */
  buildSkillBtn(){
    if (this.skBtn) return;
    const b = document.createElement('button');
    b.id = 'skillBtn';
    b.className = 'skill-btn';
    b.setAttribute('aria-label', '무기 스킬');
    /* ?v=41: 회오리 아이콘을 SVG로 직접 넣는다 (이모지 + font-size:0 조합으로 아이콘이 사라지던 문제) */
    const SWIRL = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">' +
      '<path d="M12 12.4c-1.4-1.4-1.2-3.8.6-4.6 2-1 4.4.3 4.6 2.6.3 3-2.2 5.6-5.2 5.6-3.6 0-6.2-2.8-6.2-6.2" fill="none" stroke="#8fc7b4" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M12 12.4c1.4-1.4 1.2-3.8-.6-4.6" fill="none" stroke="#b8e6d6" stroke-width="2.2" stroke-linecap="round"/></svg>';
    b.innerHTML = '<svg viewBox="0 0 100 100" class="sk-sweep"><circle cx="50" cy="50" r="44" id="skArc"></circle></svg>' +
      '<i class="cd-mask"></i><span class="sk-ico" id="skillIco">' + SWIRL + '</span>' +
      '<span class="cd-num" id="skillCd"></span><span class="sk-label" id="skillName">회오리 베기</span>';
    (document.getElementById('app') || document.body).appendChild(b);
    this.skBtn = b;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      NH.Audio.resume();
      this.tryCast(true);
    });
  },

  updateSkillUI(dt){
    const btn = this.skBtn;
    if (!btn) return;
    const def = this.currentSkill();
    const max = this.skillCdMax();
    if (this._skillCd > 0) this._skillCd = Math.max(0, this._skillCd - (dt || 0));
    const k = max > 0 ? Math.max(0, Math.min(1, this._skillCd / max)) : 0;
    const ico = btn.querySelector('#skillIco');
    const nm = btn.querySelector('#skillName');
    const cd = btn.querySelector('#skillCd');
    const arc = btn.querySelector('#skArc');
    if (ico && !ico.querySelector('svg')) ico.textContent = def.icon;   /* ?v=41: SVG 아이콘 유지 */
    if (nm) nm.textContent = def.name;
    if (cd) cd.textContent = this._skillCd > 0 ? this._skillCd.toFixed(1) : '';
    if (arc){
      const C = 2 * Math.PI * 44;
      arc.style.strokeDasharray = C.toFixed(1);
      arc.style.strokeDashoffset = (C * k).toFixed(1);
    }
    btn.classList.toggle('ready', this._skillCd <= 0 && !this._casting);
    btn.classList.toggle('cool', this._skillCd > 0);
  },

  tryCast(manual){
    const hero = NH.Hero;
    if (!hero || hero.dead || !NH.Game || !NH.Game.started) return false;
    if (NH.Dungeon && NH.Dungeon.active && NH.Dungeon.phase === 'lounge') return false;
    if (this._skillCd > 0) {
      if (manual) NH.Audio.error();
      return false;
    }
    const def = this.currentSkill();
    const tgt = NH.Enemies.nearest(hero.pos, 8.5);
    if (!tgt && !manual) return false;
    this._skillCd = this.skillCdMax();
    this.castSkill(def, tgt);
    return true;
  },

  /* 판정 유틸 */
  _lineHit(origin, ang, len, width){
    const out = [];
    const sx = Math.sin(ang), cz = Math.cos(ang);
    for (const e of NH.Enemies.list){
      if (!e.alive) continue;
      const dx = e.pos.x - origin.x, dz = e.pos.z - origin.z;
      const along = dx * sx + dz * cz;
      const side = Math.abs(dx * cz - dz * sx);
      if (along > -0.6 && along < len && side < width / 2 + e.radius * 0.7) out.push({ e, along });
    }
    out.sort((a, b) => a.along - b.along);
    return out.map(o => o.e);
  },
  _elemDmg(elem){
    /* 장신구 속성 피해(%) + 별빛 2세트 연쇄 피해 보정 */
    return 1 + this.accStat('elemDmg') / 100;
  },
  hit(e, mult, opts){
    if (!e || !e.alive) return 0;
    opts = opts || {};
    const hero = NH.Hero;
    const base = NH.Progress.attackPower() * mult;
    let crit = opts.crit != null ? !!opts.crit : Math.random() < (NH.Progress.critChance() + (opts.critBonus || 0));
    let dmg = base * (crit ? NH.Progress.critMult() : 1);
    if (opts.elem) dmg *= this._elemDmg(opts.elem);
    NH.Enemies.damage(e, dmg, {
      crit, from: hero.pos.clone(), sound: opts.sound || 'slash', heavy: !!opts.heavy,
      elem: opts.elem || null, noChain: !!opts.noChain
    });
    return dmg;
  },

  castSkill(def, tgt){
    const hero = NH.Hero;
    const ang = tgt ? Math.atan2(tgt.pos.x - hero.pos.x, tgt.pos.z - hero.pos.z) : hero.facing;
    hero.facing = ang; hero.targetFacing = ang;
    if (hero.rig) hero.rig.root.rotation.y = ang;
    const elem = (function(w){
      try { return w ? NH.FX14.elemOf(w) : 'star'; } catch (e){ return 'star'; }
    })(this.mainWeapon());
    this._casting = def.id;
    this._skillFlash = 0.35;
    NH.Util.vibrate(18);
    if (NH.Audio && NH.Audio.skill) { try { NH.Audio.skill(); } catch (e){} }
    else { try { NH.Audio.swish && NH.Audio.swish(1.1); } catch (e){} }
    NH.UI.toast(def.icon + ' ' + def.name + '!', 'gold');

    const done = () => { this._casting = null; };
    if (def.id === 'whirl'){
      hero.model.attack('slash');
      for (let i = 0; i < 3; i++){
        const a = ang + i * (Math.PI * 2 / 3);
        NH.Game.schedule(i * 0.16, () => {
          NH.FX.slashArc(hero.pos.clone(), a, '#FFD166', { arc: 320, y: 0.9, size: 1.7, tilt: 0.4, life: 0.24 });
          if (i === 0) NH.FX.ring(hero.pos.clone(), '#FFE9A8', { to: 4.2, life: 0.34, from: 0.5 });
          const hits = NH.Enemies.inRadius(hero.pos, 3.8);
          for (const e of hits){
            this.hit(e, 0.8, { elem, sound: 'slash', knock: 1.2 });
            try { const d = new THREE.Vector3(e.pos.x - hero.pos.x, 0, e.pos.z - hero.pos.z).normalize(); e.knock(d, 1.2); } catch (err){}
          }
          if (i === 2) done();
        });
      }
    } else if (def.id === 'shadow'){
      /* 전방 4.5m 순간 돌진 + 가장 가까운 적 3연타 */
      const from = hero.pos.clone();
      const dest = new THREE.Vector3(hero.pos.x + Math.sin(ang) * 4.5, hero.pos.y, hero.pos.z + Math.cos(ang) * 4.5);
      NH.FX.spawnSparks(from.clone().add(new THREE.Vector3(0, 0.8, 0)), '#7C3AED', 9, { speed: 3, up: 2, life: 0.4 });
      NH.Hero.pos.x = dest.x; NH.Hero.pos.z = dest.z;
      try { NH.World.resolve(NH.Hero.pos, NH.Hero.radius, 0, 0); } catch (e){}
      NH.Hero.invuln = Math.max(NH.Hero.invuln, 0.35);
      NH.FX.spawnSparks(dest.clone().add(new THREE.Vector3(0, 0.8, 0)), '#C4B5FD', 10, { speed: 3.4, up: 2.4, life: 0.45 });
      NH.World.shake(0.08);
      for (let i = 0; i < 3; i++){
        NH.Game.schedule(0.08 + i * 0.11, () => {
          const e = NH.Enemies.nearest(NH.Hero.pos, 3.4) || tgt;
          NH.FX.slashArc(NH.Hero.pos.clone(), ang + (i - 1) * 0.5, '#9B5DE5', { arc: 120, y: 0.95, size: 1.25, tilt: 0.5, life: 0.2 });
          if (e && e.alive) this.hit(e, 0.85, { elem, critBonus: 0.35, sound: 'slash' });
          if (i === 2) done();
        });
      }
    } else if (def.id === 'quake'){
      hero.model.attack('smash');
      NH.Game.schedule(0.12, () => {
        const c = new THREE.Vector3(hero.pos.x + Math.sin(ang) * 2.0, hero.pos.y, hero.pos.z + Math.cos(ang) * 2.0);
        NH.FX.ring(c.clone(), '#FFCF5C', { to: 4.6, life: 0.5, from: 0.4 });
        NH.FX.ring(hero.pos.clone(), '#FFE9A8', { to: 3.0, life: 0.35, from: 0.3 });
        NH.FX.spawnDebris(c.clone().add(new THREE.Vector3(0, 0.2, 0)), '#8A6A45', 6, { size: 1.4 });
        NH.World.shake(0.34); NH.World.shakeHit && NH.World.shakeHit('heavy', 1.3);
        const hits = NH.Enemies.inCone(hero.pos, 3.9, ang, 1.15);
        for (const e of hits){
          this.hit(e, 2.6, { elem, sound: 'blunt', heavy: true });
          e.stunT = Math.max(e.stunT || 0, 1.8);
          NH.FX.floatText(e.pos.clone().add(new THREE.Vector3(0, e.topY + 0.5, 0)), '기절!', 'dmg', { color: '#FFD166', size: 12, life: 0.7 });
        }
        done();
      });
    } else if (def.id === 'meteor'){
      const target = tgt ? tgt.pos.clone() : new THREE.Vector3(hero.pos.x + Math.sin(ang) * 4, hero.pos.y, hero.pos.z + Math.cos(ang) * 4);
      for (let i = 0; i < 3; i++){
        const off = new THREE.Vector3((Math.random() - 0.5) * 3.0, 0, (Math.random() - 0.5) * 3.0);
        const spot = target.clone().add(off);
        spot.y = NH.World.getGroundHeight(spot.x, spot.z);
        const tg = NH.FX.telegraph(spot.clone(), 2.0, 0.45, { kind: 'circle', color: '#9B5DE5', edge: '#F5E8FF', base: '#2B1140', charge: true });
        NH.Game.schedule(0.45 + i * 0.12, () => {
          if (tg) NH.FX.killTelegraph(tg);
          NH.FX.ring(spot.clone(), '#9B5DE5', { to: 4.4, life: 0.5, from: 0.3 });
          NH.FX.spawnSparks(spot.clone().add(new THREE.Vector3(0, 1.0, 0)), '#C4B5FD', 12, { speed: 4.5, up: 6, life: 0.6 });
          NH.FX.beam(spot.clone(), '#B388FF', { height: 8, life: 0.4, r0: 0.25, r1: 0.9, opacity: 0.35 });
          NH.World.shake(0.16);
          for (const e of NH.Enemies.inRadius(spot, 4.0)){
            this.hit(e, 2.8, { elem: 'star', sound: 'magic', heavy: true });
            e.burnT = Math.max(e.burnT || 0, 3);
          }
          if (i === 2) done();
        });
      }
    } else if (def.id === 'pierce'){
      hero.model.attack('slash');
      const len = 6.5, width = 1.7;
      const c = hero.pos.clone().add(new THREE.Vector3(Math.sin(ang) * len / 2, 0.9, Math.cos(ang) * len / 2));
      NH.FX.slashArc(hero.pos.clone(), ang, '#A8E6CF', { arc: 26, y: 0.95, size: 2.0, tilt: 0.1, life: 0.3 });
      NH.FX.beam(c, '#D8FFF1', { height: 0.6, life: 0.28, r0: 0.3, r1: 0.6, opacity: 0.25 });
      const hits = this._lineHit(hero.pos, ang, len, width);
      for (const e of hits){
        this.hit(e, 2.2, { elem, sound: 'pierce', heavy: true });
        e.bleedT = Math.max(e.bleedT || 0, 4);
      }
      NH.World.shake(0.1);
      done();
    } else if (def.id === 'volley'){
      hero.model.attack('shot');
      const from = hero.pos.clone().add(new THREE.Vector3(Math.sin(ang) * 0.7, 1.0, Math.cos(ang) * 0.7));
      for (let i = 0; i < 5; i++){
        const a = ang + (i - 2) * 0.14;
        NH.Projectiles.spawn({
          from: from.clone(), vel: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(20),
          dmg: NH.Progress.attackPower() * 2.0, crit: Math.random() < NH.Progress.critChance(), pierce: 2,
          color: '#7DF9FF', size: 1.25, elem: 'star'
        });
      }
      NH.FX.spawnSparks(from, '#7DF9FF', 10, { speed: 3, up: 1.6, life: 0.3 });
      NH.Audio.shot();
      NH.Game.schedule(0.1, done);
    } else {
      done();
    }

    /* 별빛 원소 4세트: 스킬 사용 시 마법탄 2발 추가 */
    try {
      if (this.setCounts().starlight >= 4){
        const n = NH_DATA.ACC.SETS.starlight.four.skillBolts || 2;
        for (let i = 0; i < n; i++){
          const a = ang + (i ? 0.3 : -0.3);
          NH.Projectiles.spawn({
            from: hero.pos.clone().add(new THREE.Vector3(0, 1.0, 0)),
            vel: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(17),
            dmg: NH.Progress.attackPower() * 0.9, crit: false, pierce: 0, color: '#B388FF', size: 1.1, elem: 'star'
          });
        }
      }
    } catch (e){}
    if (NH.Game && NH.Game.hitStopTrigger) NH.Game.hitStopTrigger('skill', 0.045);
  },

  /* ============================================================
   * 2) 장신구 4슬롯
   * ============================================================ */
  ensureStarterAccessory(){
    const b = this.st();
    if (!b.acc.owned.length){
      this.grantAcc('paw_ring', true);
      this.grantAcc('clover_tag', true);
    }
  },
  accOwned(){ return this.st().acc.owned; },
  accById(uid){ return this.st().acc.owned.find(a => a.uid === uid) || null; },
  accDef(inst){ return inst ? NH_DATA.ACC.byId(inst.baseId) : null; },
  equippedAcc(){ return this.st().acc.eq; },
  equippedAccDefs(){
    const eq = this.equippedAcc();
    const out = {};
    for (const sl of NH_DATA.ACC.SLOTS){
      const inst = eq[sl.id] ? this.accById(eq[sl.id]) : null;
      out[sl.id] = { inst, def: this.accDef(inst) };
    }
    return out;
  },
  grantAcc(itemId, silent){
    const def = NH_DATA.ACC.byId(itemId);
    if (!def) return null;
    const b = this.st();
    const inst = { uid: NH.Util.uuid(), baseId: itemId, lv: 1 };
    b.acc.owned.push(inst);
    /* 처음 얻은 장신구는 자동 장착 (빈 슬롯이면) */
    if (!b.acc.eq[def.slot]) b.acc.eq[def.slot] = inst.uid;
    try { if (NH.Progress && NH.Progress.save) NH.Progress.save('acc'); } catch (e){}
    if (!silent){
      NH.UI.toast('💍 장신구 획득 · ' + def.name + ' (' + NH_DATA.ACC.gradeName(def.grade) + ')', 'gold');
      NH.FX.ring(NH.Hero.pos.clone(), NH_DATA.ACC.gradeColor(def.grade), { to: 3.4, life: 0.55, from: 0.3 });
      NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), NH_DATA.ACC.gradeColor(def.grade), 14, { speed: 2.4, up: 3, life: 0.5 });
    }
    return inst;
  },
  equipAcc(uid){
    const inst = this.accById(uid);
    if (!inst) return false;
    const def = this.accDef(inst);
    if (!def) return false;
    this.st().acc.eq[def.slot] = uid;
    this.trySave();
    this.refreshStats();
    return true;
  },
  unequipAcc(slot){
    this.st().acc.eq[slot] = null;
    this.trySave();
    this.refreshStats();
  },
  /* 장신구 판매/분해 — 골드 환급 */
  scrapAcc(uid){
    const b = this.st();
    const i = b.acc.owned.findIndex(a => a.uid === uid);
    if (i < 0) return 0;
    const def = this.accDef(b.acc.owned[i]);
    for (const sl of NH_DATA.ACC.SLOTS) if (b.acc.eq[sl.id] === uid) b.acc.eq[sl.id] = null;
    b.acc.owned.splice(i, 1);
    const gold = [80, 220, 460, 900][def ? Math.min(3, def.grade) : 0] || 80;
    NH.Progress.addGold(gold);
    this.trySave();
    this.refreshStats();
    return gold;
  },
  trySave(){ try { NH.Progress.save('b35'); } catch (e){} },
  refreshStats(){
    try { if (NH.Hero && NH.Hero.model) this.applySkin(NH.Hero.model); } catch (e){}
    try { NH.UI.updateBars && NH.UI.updateBars(); } catch (e){}
    try { NH.UI.updateWallet && NH.UI.updateWallet(); } catch (e){}
    try { if (NH.InvUI && NH.InvUI.open){ NH.InvUI.render(); } } catch (e){}
    try { if (NH.Hero && NH.Hero.refreshWeapons) NH.Hero.refreshWeapons(false); } catch (e){}
  },
  /* 장신구 능력치 합산 */
  accStat(key){
    const eq = this.equippedAccDefs();
    let v = 0;
    for (const sl in eq){
      const d = eq[sl].def;
      if (d && d.stats && d.stats[key]) v += d.stats[key];
    }
    const sets = this.setCounts();
    for (const sid in sets){
      const S = NH_DATA.ACC.SETS[sid];
      if (!S) continue;
      const n = sets[sid];
      if (n >= 2 && S.two && S.two[key]) v += S.two[key];
      if (n >= 4 && S.four && S.four[key]) v += S.four[key];
    }
    return v;
  },
  setCounts(){
    const eq = this.equippedAccDefs();
    const out = { berserk: 0, butler: 0, starlight: 0, golden: 0 };
    for (const sl in eq){
      const d = eq[sl].def;
      if (d && d.set && out[d.set] != null) out[d.set]++;
    }
    return out;
  },
  lowHpBonus(){
    const h = NH.Hero;
    const sets = this.setCounts();
    if (sets.berserk < 4 || !h) return { atk: 0, aspd: 0 };
    if (h.hp > h.maxHp * 0.5) return { atk: 0, aspd: 0 };
    const F = NH_DATA.ACC.SETS.berserk.four;
    return { atk: F.lowHpAtk, aspd: F.lowHpAspd };
  },
  atkBonus(){
    /* Progress.attackPower() 가 더해 쓰는 외부 배율 */
    const low = this.lowHpBonus();
    const jd = (this.jdBuff.t > 0) ? this.jdBuff.atk : 0;
    return this.accStat('atkPct') / 100 + low.atk + jd;
  },
  aspdBonus(){ return this.lowHpBonus().aspd; },
  /* 펫 공격력 배율 (집사 세트) */
  petMul(){ return 1 + this.accStat('petAtk') / 100; },

  /* 드롭 — 일반 0.6% · 정예 32% · 보스 확정 */
  maybeDropAccessory(e){
    if (!e) return null;
    let chance = 0;
    if (e.isBoss) chance = 1;
    else if (e.isElite || e.ambush) chance = 0.32;
    else chance = 0.006;
    const zb = this.accStat('drop') / 100;
    chance *= (1 + zb);
    if (Math.random() >= chance) return null;
    const pool = NH_DATA.ACC.ITEMS.slice();
    /* 보스·정예는 세트 장비 위주, 일반은 기본/세트 혼합 */
    const weighted = pool.map(it => {
      let w = 1;
      if (it.set) w = e.isBoss ? 10 : (e.isElite || e.ambush) ? 6 : 1.2;
      if (it.grade >= 3 && !e.isBoss) w *= 0.25;
      return { it, w };
    });
    const pick = NH.Util.weighted ? NH.Util.weighted(weighted).it : weighted[Math.floor(Math.random() * weighted.length)].it;
    return this.grantAcc(pick.id);
  },

  /* 상점 — 하루 4종 */
  shopList(){
    const d = new Date();
    const key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    return { key, items: NH_DATA.ACC.shopList(key) };
  },
  buyAcc(id){
    const def = NH_DATA.ACC.byId(id);
    if (!def) return false;
    const price = NH_DATA.ACC.price(def);
    const b = this.st();
    if (b.shopBought && b.shopBought[id]) { NH.UI.toast('오늘은 이미 구매했습니다', 'warn'); return false; }
    if (NH.Progress.state.gems < price.gems){
      NH.UI.toast('보석이 부족합니다 · 💎' + price.gems + ' 필요', 'warn');
      NH.Audio.error();
      return false;
    }
    NH.Progress.state.gems -= price.gems;
    b.shopBought = b.shopBought || {};
    b.shopBought[id] = 1;
    this.grantAcc(id);
    NH.UI.updateWallet && NH.UI.updateWallet();
    this.trySave();
    return true;
  },

  /* 장신구 탭 렌더 (인벤토리 안) */
  renderAccGrid(){
    const A = NH_DATA.ACC;
    const b = this.st();
    const eq = this.equippedAccDefs();
    const sets = this.setCounts();
    let html = '<div class="acc-slots">';
    for (const sl of A.SLOTS){
      const cur = eq[sl.id];
      const col = cur.def ? A.gradeColor(cur.def.grade) : '#D9C6B0';
      html += '<button class="acc-slot' + (cur.def ? ' filled' : '') + '" data-act="accSlot" data-slot="' + sl.id + '" style="--ac:' + col + '">' +
        '<i class="as-ico">' + this.accIcon(sl.id, 26) + '</i>' +
        '<b>' + (cur.def ? cur.def.name : sl.name) + '</b>' +
        '<em>' + (cur.def ? this.statLine(cur.def) : sl.role) + '</em></button>';
    }
    html += '</div>';

    /* 세트 시너지 */
    const active = Object.keys(sets).filter(k => sets[k] > 0);
    if (active.length){
      html += '<div class="acc-sets">';
      for (const sid of active){
        const S = A.SETS[sid];
        const n = sets[sid];
        html += '<div class="acc-set' + (n >= 4 ? ' on4' : n >= 2 ? ' on2' : '') + '" style="--sc:' + S.color + '">' +
          '<b>' + S.icon + ' ' + S.name + ' <em>' + n + '/4</em></b>' +
          '<span class="' + (n >= 2 ? 'on' : '') + '">2세트 · ' + S.two.text + '</span>' +
          '<span class="' + (n >= 4 ? 'on' : '') + '">4세트 · ' + S.four.text + '</span></div>';
      }
      html += '</div>';
    }

    /* 보유 목록 */
    const owned = b.acc.owned.slice().sort((x, y) => {
      const dx = this.accDef(x), dy = this.accDef(y);
      return (dy ? dy.grade : 0) - (dx ? dx.grade : 0);
    });
    html += '<div class="acc-sec">보유 장신구 <em>' + owned.length + '</em></div>';
    html += '<div class="acc-grid">';
    for (const inst of owned){
      const def = this.accDef(inst);
      if (!def) continue;
      const on = Object.keys(b.acc.eq).some(k => b.acc.eq[k] === inst.uid);
      html += '<button class="acc-cell' + (on ? ' on' : '') + '" data-act="accItem" data-uid="' + inst.uid + '" style="--ac:' + A.gradeColor(def.grade) + '">' +
        '<i class="ac-ico">' + this.accIcon(def.slot, 30) + '</i>' +
        '<b>' + def.name + '</b><em>' + A.gradeName(def.grade) + '</em>' +
        (on ? '<i class="ac-eq">E</i>' : '') + '</button>';
    }
    html += '</div>';
    if (!owned.length) html += '<div class="inv-empty">보유 장신구가 없습니다</div>';

    /* 상점 */
    const shop = this.shopList();
    html += '<div class="acc-sec">💎 장신구 상점 <em>매일 교체</em></div><div class="acc-shop">';
    for (const it of shop.items){
      const price = A.price(it);
      const bought = !!(b.shopBought && b.shopBought[it.id]);
      html += '<div class="acc-buy" style="--ac:' + A.gradeColor(it.grade) + '">' +
        '<b>' + it.name + '</b><em>' + this.statLine(it) + '</em>' +
        '<button data-act="accBuy" data-id="' + it.id + '" class="' + (bought ? 'done' : '') + '"' + (bought ? ' disabled' : '') + '>' +
        (bought ? '구매 완료' : '💎 ' + price.gems) + '</button></div>';
    }
    html += '</div>';
    return html + '<div class="inv-pad"></div>';
  },
  statLine(def){
    if (!def || !def.stats) return '';
    const N = { atkPct: '공격', crit: '치명', critDmg: '치피', cdr: '쿨감', elemDmg: '속성', moveSpeed: '이동', dodge: '회피', reduce: '피해감소', dashCd: '대시', petAtk: '펫공격', lifesteal: '흡혈', gold: '골드', drop: '드롭', magnet: '자석' };
    const out = [];
    for (const k in def.stats){
      const v = def.stats[k];
      if (!v) continue;
      const pct = (k === 'crit') ? (v * 100).toFixed(0) + '%' : (k === 'magnet' ? '+' + v + 'm' : '+' + v + '%');
      out.push((N[k] || k) + ' ' + pct);
    }
    return out.join(' · ');
  },
  accIcon(slot, size){
    const K = 'stroke="#3D2E24" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const svg = (inner) => '<svg viewBox="0 0 24 24" width="' + (size || 24) + '" height="' + (size || 24) + '">' + inner + '</svg>';
    switch (slot){
      case 'ring': return svg('<circle cx="12" cy="14" r="6.2" fill="none" stroke="#F5B82E" stroke-width="3"/><path d="M12 3.2l2.6 3.4h-5.2z" fill="#7DF9FF" ' + K + '/>');
      case 'necklace': return svg('<path d="M5.4 4.6c0 6 3 9.4 6.6 9.4s6.6-3.4 6.6-9.4" fill="none" ' + K + '/><path d="M12 13.4l2.6 3-2.6 3.4-2.6-3.4z" fill="#FF8FAB" ' + K + '/>');
      case 'cloak': return svg('<path d="M8.4 4.4h7.2l3.2 15.4c-4.6 1.6-9 1.6-13.6 0z" fill="#9B5DE5" ' + K + '/>');
      case 'charm': return svg('<path d="M12 3.2l2.4 4.4 4.8.8-3.4 3.6.8 5.2L12 15l-4.6 2.2.8-5.2L4.8 8.4l4.8-.8z" fill="#FFD166" ' + K + '/>');
      default: return svg('<circle cx="12" cy="12" r="8" fill="#CBD5E1" ' + K + '/>');
    }
  },

  /* ============================================================
   * 3) 속성 연쇄 콤보
   * ============================================================ */
  ELEM_NAME: { fire: '불', water: '물', thunder: '번개', nature: '자연', star: '별빛' },
  ELEM_COLOR: { fire: '#FF7A1A', water: '#4CC9F0', thunder: '#FFD166', nature: '#52B788', star: '#B388FF' },
  chainOnHit(e, opts){
    if (!e || !e.alive || !opts || !opts.elem || opts.noChain) return;
    const elem = opts.elem;
    if (!this.ELEM_NAME[elem]) return;
    const now = NH.Game ? NH.Game.elapsed : 0;
    if (!e.b35) e.b35 = { elem: null, t: 0, cd: 0 };
    const st = e.b35;
    if (st.cd > 0) st.cd = Math.max(0, st.cd - 0);   /* 쿨은 update에서 감소 */
    const has = !!st.elem && st.t > 0 && st.elem !== elem;
    if (has && (st.cd || 0) <= 0){
      this.triggerCombo(e, st.elem, elem);
      st.elem = elem; st.t = 3.5; st.cd = 2.5;
      return;
    }
    /* 같은 속성이면 지속시간만 갱신 · 다른 속성은 새 상태로 교체 */
    st.elem = elem; st.t = 3.5;
  },
  triggerCombo(e, a, b){
    const pair = [a, b].sort().join('+');
    const sets = this.setCounts();
    const bonus = 1 + (sets.starlight >= 2 ? NH_DATA.ACC.SETS.starlight.two.chainDmg : 0);
    const b35 = this.st();
    const sp = e.pos.clone();
    const gy = NH.World.getGroundHeight(sp.x, sp.z);
    let name = '', color = '#FFF3B0', detail = '';
    if (pair === 'thunder+water'){
      name = '감전 연쇄'; color = '#8FE9FF'; detail = '번개 150% · 0.8초 경직';
      NH.FX.ring(new THREE.Vector3(sp.x, gy + 0.06, sp.z), color, { to: 5.2, life: 0.55, from: 0.4 });
      if (NH.FX14) NH.FX14.bolt(sp.x, gy + 1.0, sp.z, Math.random() * 6.28, color, 4.2, 0.3);
      const list = NH.Enemies.inRadius(sp, 4.5).slice(0, 4);
      for (const t of list){
        this.hit(t, 0.65 * bonus, { elem: 'thunder', crit: false, sound: 'magic', noChain: true });
        t.stunT = Math.max(t.stunT || 0, 0.8);
        if (NH.FX14) NH.FX14.bolt(t.pos.x, t.pos.y + 0.9, t.pos.z, Math.random() * 6.28, color, 3.0, 0.24);
      }
    } else if (pair === 'fire+nature'){
      name = '연쇄 폭발'; color = '#FF9A3C'; detail = '광역 화염 200% · 방어력 -20%';
      NH.FX.ring(new THREE.Vector3(sp.x, gy + 0.06, sp.z), color, { to: 4.6, life: 0.5, from: 0.35 });
      NH.FX.spawnSparks(sp.clone().add(new THREE.Vector3(0, 0.8, 0)), color, 14, { speed: 5.2, up: 4.5, life: 0.6 });
      NH.FX.spawnDebris(sp.clone().add(new THREE.Vector3(0, 0.3, 0)), '#6B4620', 8, { size: 1.2 });
      for (const t of NH.Enemies.inRadius(sp, 3.5)){
        this.hit(t, 0.75 * bonus, { elem: 'fire', sound: 'blunt', noChain: true });
        t.defDownT = Math.max(t.defDownT || 0, 4);
      }
      NH.World.shake(0.2);
    } else if (pair === 'fire+water'){
      name = '뜨거운 수증기'; color = '#D8F6FF'; detail = '적 명중·공속 -25% · HP 3% 회복';
      NH.FX.ring(new THREE.Vector3(sp.x, gy + 0.06, sp.z), '#FFFFFF', { to: 4.8, life: 0.6, from: 0.3 });
      NH.FX.spawnSparks(sp.clone().add(new THREE.Vector3(0, 0.9, 0)), '#E8FBFF', 12, { speed: 2.4, up: 4.2, life: 0.8 });
      for (const t of NH.Enemies.inRadius(sp, 4.0)){
        t.slowT = Math.max(t.slowT || 0, 4);
        t.aspdDownT = Math.max(t.aspdDownT || 0, 4);
      }
      const heal = Math.max(2, NH.Hero.maxHp * 0.03);
      NH.Hero.hp = Math.min(NH.Hero.maxHp, NH.Hero.hp + heal);
      NH.FX.floatText(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '+' + Math.round(heal) + ' HP', 'heal', { color: '#BFF7D8', life: 0.6 });
    } else if (pair.indexOf('star+') === 0){
      name = '별빛 공명'; color = '#C4B5FD'; detail = '속성 지속 초기화 · 확정 치명타 130%';
      NH.FX.ring(new THREE.Vector3(sp.x, gy + 0.06, sp.z), color, { to: 3.8, life: 0.5, from: 0.3 });
      NH.FX.spawnSparks(sp.clone().add(new THREE.Vector3(0, 1.0, 0)), color, 12, { speed: 3.4, up: 5, life: 0.55 });
      this.hit(e, 0.55 * bonus, { elem: 'star', crit: true, sound: 'crit', noChain: true });
      if (e.b35) e.b35.t = 3.5;
    } else {
      return;
    }
    /* 기록 · 연출 */
    b35.chain.count = (b35.chain.count || 0) + 1;
    b35.chain.last = name;    this._lastCombo = name;
    this._comboFlash = 1.8;
    NH.FX.floatText(sp.clone().add(new THREE.Vector3(0, (e.topY || 1) + 0.9, 0)), name + '!', 'crit', { color, size: 17, life: 1.0, scale: 1.2 });
    NH.UI.toast('⚡ ' + name + ' · ' + detail, 'gold');
    if (NH.Audio && NH.Audio.impact) NH.Audio.impact('crit', { heavy: true });
    this.updateChainChip();
  },
  buildChainChip(){
    if (this.chainChip) return;
    const d = document.createElement('div');
    d.id = 'chainChip';
    d.className = 'chain-chip hidden';
    (document.getElementById('app') || document.body).appendChild(d);
    this.chainChip = d;
  },
  updateChainChip(){
    const el = this.chainChip;
    if (!el) return;
    const c = this.st().chain;
    if (!c.count){ el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.innerHTML = '<b>⚡ ' + (this._lastCombo || c.last || '연쇄') + '</b><em>' + c.count + '</em>';
    el.classList.add('pop');
    setTimeout(() => { el.classList.remove('pop'); }, 380);
  },

  /* ============================================================
   * 4) 저스트 회피
   * ============================================================ */
  threatNear(){
    const h = NH.Hero;
    if (!h) return null;
    for (const e of NH.Enemies.list){
      if (!e.alive || e.state !== 'windup') continue;
      const w = e.windupT || 0;
      if (w <= 0 || w > 0.46) continue;
      if (e.pendingCircle){
        const c = e.pendingCircle;
        if (Math.hypot(h.pos.x - c.x, h.pos.z - c.z) < (c.radius || 4.6) + h.radius) return e;
      }
      if (e.pendingCone){
        const c = e.pendingCone;
        const d = Math.hypot(h.pos.x - e.pos.x, h.pos.z - e.pos.z);
        if (d < (c.radius || 7.2)){
          const a = Math.atan2(h.pos.x - e.pos.x, h.pos.z - e.pos.z);
          if (Math.abs(NH.Util.angleDiff(c.ang, a)) <= (c.half || 0.55) + 0.1) return e;
        }
      }
      if (e.pendingLine){
        const pl = e.pendingLine;
        const dx = h.pos.x - pl.x, dz = h.pos.z - pl.z;
        const along = dx * Math.sin(pl.ang) + dz * Math.cos(pl.ang);
        const side = Math.abs(dx * Math.cos(pl.ang) - dz * Math.sin(pl.ang));
        if (along > -0.8 && along < (pl.len || 14) && side < (pl.width || 2.6) / 2 + h.radius) return e;
      }
      /* 전조 장판이 아직 없더라도 보스 windup 마지막 순간이면 인정 */
      if (e.isBoss || e.isSig){
        const d = Math.hypot(h.pos.x - e.pos.x, h.pos.z - e.pos.z);
        if (d < 6.5) return e;
      }
    }
    return null;
  },
  /* Hero 대시 시작 시 호출 — 성공하면 true */
  onDash(){
    const h = NH.Hero;
    if (!h) return false;
    const threat = this.threatNear();
    if (!threat) return false;
    const b = this.st();
    b.jd.count = (b.jd.count || 0) + 1;
    this.jdBuff.t = 4.0;
    this._jdHint = 1.6;
    try { h.invuln = Math.max(h.invuln, 1.1); } catch (e){}
    if (NH.Game){ NH.Game.slowT = Math.max(NH.Game.slowT || 0, 0.62); NH.Game.slowScale = 0.34; }
    const p = h.pos.clone().add(new THREE.Vector3(0, 1.0, 0));
    NH.FX.ring(h.pos.clone(), '#FFF3B0', { to: 5.4, life: 0.6, from: 0.3 });
    NH.FX.ring(h.pos.clone(), '#8FE9FF', { to: 3.4, life: 0.4, from: 0.2 });
    NH.FX.spawnSparks(p, '#FFF3B0', 14, { speed: 5.2, up: 3.4, life: 0.6 });
    NH.FX.floatText(p.clone().add(new THREE.Vector3(0, 1.1, 0)), 'JUST DODGE!', 'crit', { color: '#FFF3B0', size: 19, life: 1.1, scale: 1.3 });
    NH.UI.toast('✨ 저스트 회피! 무적 1.1초 · 반격 공격력 +50% (4초)', 'gold');
    if (NH.Audio && NH.Audio.impact) NH.Audio.impact('crit', { heavy: true });
    NH.Util.vibrate([20, 30, 40]);
    if (NH.Game && NH.Game.hitStopTrigger) NH.Game.hitStopTrigger('justdodge', 0.06);
    return true;
  },
  timeScale(){
    return (NH.Game && NH.Game.slowT > 0) ? (NH.Game.slowScale || 0.34) : 1;
  },

  /* ============================================================
   * 5) 적 처치 쓰러짐 연출
   * ============================================================ */
  deathFx(e){
    if (!e || !e.group) { try { NH.World.scene.remove(e.group); } catch (err){} return; }
    const pos = e.pos.clone();
    const dir = new THREE.Vector3(pos.x - NH.Hero.pos.x, 0, pos.z - NH.Hero.pos.z);
    if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
    dir.normalize();
    const g = e.group;
    this._corpses.push({
      group: g, t: 0, dur: e.isBoss ? 1.2 : 0.62,
      dirx: dir.x, dirz: dir.z, spin: (Math.random() < 0.5 ? -1 : 1) * (e.isBoss ? 0.5 : 1.4),
      baseY: g.position.y, baseScale: g.scale.x || 1, big: !!e.isBoss
    });
    /* 쓰러지는 순간 파티클 (늦게 사라지는 잔불) */
    NH.FX.spawnSparks(pos.clone().add(new THREE.Vector3(0, 0.5, 0)), e.def.color, e.isBoss ? 30 : 10, { speed: 2.4, up: 2.6, life: 0.7 });
  },
  updateCorpses(dt){
    for (let i = this._corpses.length - 1; i >= 0; i--){
      const c = this._corpses[i];
      c.t += dt;
      const k = Math.min(1, c.t / c.dur);
      const e = 1 - Math.pow(1 - k, 3);
      const g = c.group;
      if (!g) { this._corpses.splice(i, 1); continue; }
      g.rotation.z = c.dirx * c.spin * e * 0.9;
      g.rotation.x = c.dirz * c.spin * e * 0.9;
      g.position.y = c.baseY - e * (c.big ? 0.5 : 0.12);
      const sc = 1 - e * (c.big ? 0.18 : 0.34);
      g.scale.setScalar((c.baseScale || 1) * sc);
      if (c.t >= c.dur){
        try {
          NH.FX.spawnSparks(new THREE.Vector3(g.position.x, g.position.y + 0.3, g.position.z), '#FFFFFF', c.big ? 14 : 5, { speed: 1.8, up: 1.8, life: 0.35 });
          NH.World.scene.remove(g);
        } catch (err){}
        this._corpses.splice(i, 1);
      }
    }
  },

  /* ============================================================
   * 6) 냥이 미용실
   * ============================================================ */
  SKIN: {
    fur: [
      { id: 'cream',  name: '크림',     free: true, c1: '#FFF3E2', c2: '#F1DDC2', c3: '#EFC083' },
      { id: 'peach',  name: '복숭아',   gold: 900,  c1: '#FFE3D3', c2: '#F7C9B4', c3: '#F2A98F' },
      { id: 'gray',   name: '안개 회색', gold: 1200, c1: '#E6E3E0', c2: '#CFCAC5', c3: '#B3ADA6' },
      { id: 'calico', name: '삼색',     gold: 1800, c1: '#FFF6EA', c2: '#E7C6A8', c3: '#C98B5A' },
      { id: 'pink',   name: '딸기 우유', gems: 45,   c1: '#FFE4EC', c2: '#FFC9D8', c3: '#FF9EBB' },
      { id: 'night',  name: '밤하늘',   gems: 60,   c1: '#4B4A6A', c2: '#3A3956', c3: '#7C77A8' }
    ],
    eyes: [
      { id: 'round',  name: '동글',  free: true, sx: 0.93, sy: 1.02 },
      { id: 'sharp',  name: '샤프',  gold: 700,  sx: 1.02, sy: 0.72 },
      { id: 'sleepy', name: '졸림',  gold: 900,  sx: 1.06, sy: 0.55 },
      { id: 'star',   name: '별빛',  gems: 40,   sx: 1.0, sy: 1.12 }
    ],
    hat: [
      { id: 'none',   name: '없음',    free: true },
      { id: 'beret',  name: '베레모',  gold: 1200 },
      { id: 'flower', name: '꽃 왕관', gold: 1600 },
      { id: 'ribbon', name: '리본',    gold: 800 },
      { id: 'wizard', name: '마법사',  gems: 50 },
      { id: 'crown',  name: '황금 왕관', gems: 90 }
    ],
    cape: [
      /* ?v=40: 기본 망토 = 빨간 망토(#e23e57, CAT_CHARACTER_SPEC §6 기본값).
         기존에는 '없음'이 첫 항목이라 기본값이 망토 미착용이었고, 7주름 정렬이
         화면에 보이지 않았다. '없음'은 그대로 선택지로 남긴다. */
      { id: 'red',    name: '빨강',    free: true, c: '#e23e57' },
      { id: 'none',   name: '없음',    free: true },
      { id: 'travel', name: '여행',    free: true, c: '#92400E' },
      { id: 'pink',   name: '분홍',    gold: 1100, c: '#FF8FAB' },
      { id: 'star',   name: '별빛',    gems: 55,  c: '#5B4B9A' },
      { id: 'gold',   name: '황금',    gems: 80,  c: '#F59E0B' }
    ]
  },
  skinOwned(kind, id){
    const b = this.st();
    const list = (b.salon.owned && b.salon.owned[kind]) || [];
    if (list.indexOf(id) >= 0) return true;
    const def = (this.SKIN[kind] || []).find(o => o.id === id);
    return !!(def && def.free);
  },
  skinSel(kind){
    const b = this.st();
    return (b.salon.sel && b.salon.sel[kind]) || ((this.SKIN[kind][0] || {}).id);
  },
  setSkin(kind, id){
    const def = (this.SKIN[kind] || []).find(o => o.id === id);
    if (!def) return false;
    if (!this.skinOwned(kind, id)){
      const st = NH.Progress.state;
      if (def.gems){
        if (st.gems < def.gems){ NH.UI.toast('보석이 부족합니다 · 💎' + def.gems, 'warn'); NH.Audio.error(); return false; }
        st.gems -= def.gems;
      } else if (def.gold){
        if (st.gold < def.gold){ NH.UI.toast('골드가 부족합니다 · ' + NH.Util.fmt(def.gold) + ' 필요', 'warn'); NH.Audio.error(); return false; }
        st.gold -= def.gold;
      }
      const b = this.st();
      if (!b.salon.owned[kind]) b.salon.owned[kind] = [];
      b.salon.owned[kind].push(id);
      NH.UI.toast('✨ ' + def.name + ' 스킨을 구매했습니다', 'gold');
      NH.Audio.buy();
    }
    const b = this.st();
    b.salon.sel = b.salon.sel || {};
    b.salon.sel[kind] = id;
    this.trySave();
    try { this.applySkin(NH.Hero.model); } catch (e){}
    try { if (NH.InvUI && NH.InvUI.open && NH.InvUI.previewModel) this.applySkin(NH.InvUI.previewModel); } catch (e){}
    try { NH.UI.updateWallet && NH.UI.updateWallet(); } catch (e){}
    if (NH.Audio) NH.Audio.ui();
    this.renderSalon();
    return true;
  },

  applySkin(model){
    if (!model || !model.rig) return;
    if (model.userData && model.userData.b35Skin === this._skinKey()) return;
    const M = model.skinParts && model.skinParts.M;
    const sel = {
      fur: this.skinSel('fur'), eyes: this.skinSel('eyes'),
      hat: this.skinSel('hat'), cape: this.skinSel('cape')
    };
    try {
      const fdef = this.SKIN.fur.find(o => o.id === sel.fur) || this.SKIN.fur[0];
      if (M){
        if (M.fur) M.fur.color = new THREE.Color(fdef.c1);
        if (M.furD) M.furD.color = new THREE.Color(fdef.c2);
        if (M.stripe) M.stripe.color = new THREE.Color(fdef.c3);
        if (M.muzzle) M.muzzle.color = new THREE.Color('#FFFAF1');
      }
      /* 눈 모양 */
      const edef = this.SKIN.eyes.find(o => o.id === sel.eyes) || this.SKIN.eyes[0];
      const eyes = model.skinParts && model.skinParts.eyes;
      if (eyes && eyes.length){
        for (const e of eyes){
          e.scale.set(0.93 * (edef.sx || 1), 1.02 * (edef.sy || 1), 0.62);
        }
      }
      /* 망토 색 */
      const cdef = this.SKIN.cape.find(o => o.id === sel.cape) || this.SKIN.cape[0];
      const cape = model.rig.cape;
      if (cape && cape.material){
        if (cdef.id === 'none') cape.visible = false;
        else { cape.visible = true; cape.material.color = new THREE.Color(cdef.c); }
      }
      /* 모자 — 헤드 그룹에 붙였다 뗀다 */
      const headG = model.rig.headG;
      if (headG){
        if (model._b35Hat){ headG.remove(model._b35Hat); model._b35Hat = null; }
        const hat = this.buildHat(sel.hat);
        if (hat){ hat.position.set(0, 0.30, -0.02); headG.add(hat); model._b35Hat = hat; }
      }
      model.userData = model.userData || {};
      model.userData.b35Skin = this._skinKey();
    } catch (e){ console.warn('applySkin', e); }
  },
  _skinKey(){
    return [this.skinSel('fur'), this.skinSel('eyes'), this.skinSel('hat'), this.skinSel('cape')].join('|');
  },
  buildHat(id){
    const P = NH.Parts;
    const clay = (c, o) => P.clay(c, o || {});
    if (!id || id === 'none') return null;
    const g = new THREE.Group();
    if (id === 'beret'){
      const m = P.sph(0.34, clay('#E86A7A', { roughness: 0.8 }), 16);
      m.scale.set(1.15, 0.55, 1.1); m.position.y = 0.06; g.add(m);
      const tip = P.sph(0.06, clay('#C6445A', { roughness: 0.8 }), 8);
      tip.position.set(0.02, 0.16, 0); g.add(tip);
      P.addOutline(g, 0.16, 1.04);
    } else if (id === 'flower'){
      const ring = P.torus(0.30, 0.05, clay('#7BC96F', { roughness: 0.8 }), 18);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; g.add(ring);
      for (let i = 0; i < 6; i++){
        const a = (i / 6) * Math.PI * 2;
        const f = P.sph(0.075, clay(i % 2 ? '#FFB3C6' : '#FFF1B8', { roughness: 0.7 }), 10);
        f.position.set(Math.cos(a) * 0.28, 0.09, Math.sin(a) * 0.28);
        f.scale.set(1, 0.8, 1);
        g.add(f);
        const core = P.sph(0.03, clay('#FFD166', { roughness: 0.5, emissive: '#FFD166', emissiveIntensity: 0.4 }), 8);
        core.position.set(Math.cos(a) * 0.28, 0.13, Math.sin(a) * 0.28);
        g.add(core);
      }
      P.addOutline(g, 0.12, 1.04);
    } else if (id === 'ribbon'){
      for (const s of [-1, 1]){
        const bow = P.sph(0.14, clay('#FF8FAB', { roughness: 0.75 }), 12);
        bow.scale.set(1.5, 0.9, 0.45); bow.position.set(s * 0.19, 0.08, 0.04);
        bow.rotation.z = s * 0.3;
        g.add(bow);
      }
      const knot = P.sph(0.07, clay('#E86A7A', { roughness: 0.75 }), 10);
      knot.position.set(0, 0.08, 0.08); g.add(knot);
      P.addOutline(g, 0.14, 1.05);
    } else if (id === 'wizard'){
      const cone = P.cone(0.34, 0.74, clay('#5B4B9A', { roughness: 0.8 }), 14);
      cone.position.y = 0.3; g.add(cone);
      const brim = P.cyl(0.40, 0.40, 0.05, clay('#4A3D80', { roughness: 0.8 }), 16);
      brim.position.y = -0.01; g.add(brim);
      const star = P.star(0.11, clay('#FFD166', { roughness: 0.35, emissive: '#FFD166', emissiveIntensity: 0.7 }), 0.03);
      star.position.set(0.02, 0.30, 0.28); g.add(star);
      const glow = P.glowSprite('#FFD166', 1.0, 0.35); glow.position.set(0.02, 0.30, 0.28); g.add(glow);
      P.addOutline(g, 0.18, 1.04);
    } else if (id === 'crown'){
      const band = P.cyl(0.30, 0.31, 0.10, clay('#F6C445', { roughness: 0.28, metalness: 0.6 }), 16);
      band.position.y = 0.02; g.add(band);
      for (let i = 0; i < 5; i++){
        const a = (i / 5) * Math.PI * 2;
        const spike = P.cone(0.075, 0.22, clay('#FFD166', { roughness: 0.25, metalness: 0.65 }), 6);
        spike.position.set(Math.cos(a) * 0.27, 0.14, Math.sin(a) * 0.27);
        g.add(spike);
        const gem = P.sph(0.045, clay(i % 2 ? '#FF5D78' : '#7DF9FF', { roughness: 0.2, emissive: i % 2 ? '#FF5D78' : '#7DF9FF', emissiveIntensity: 0.7 }), 8);
        gem.position.set(Math.cos(a) * 0.27, 0.09, Math.sin(a) * 0.27);
        g.add(gem);
      }
      P.addOutline(g, 0.14, 1.05);
    }
    return g;
  },

  buildSalonProp(){
    if (this.salonProp) return;
    const W = NH.World;
    if (!W || !W.scene) return;
    const G = (x, z) => W.getGroundHeight(x, z);
    let x = -6.2, z = -13.4;
    try { const p = W._freeSpot ? W._freeSpot(-6.2, -13.4, 1.6, 8) : null; if (p){ x = p.x; z = p.z; } } catch (e){}
    const g = new THREE.Group();
    const clay = (c, o) => NH.Parts.clay(c, o || {});
    /* 바닥 러그 */
    const rug = NH.Parts.cyl(2.0, 2.1, 0.06, clay('#FFD9E4', { roughness: 0.95 }), 24);
    rug.position.y = 0.03; g.add(rug);
    /* 목재 부스 */
    const floor = NH.Parts.cyl(1.35, 1.45, 0.22, clay('#C99A6A', { roughness: 0.9 }), 20);
    floor.position.y = 0.14; g.add(floor);
    /* 거울 (분홍 테두리 타원) */
    const frame = NH.Parts.torus(0.68, 0.07, clay('#F7A8BE', { roughness: 0.7 }), 22);
    frame.position.set(0, 1.28, -0.55); g.add(frame);
    const glass = NH.Parts.cyl(0.66, 0.66, 0.05, clay('#E8FBFF', { roughness: 0.15, metalness: 0.35 }), 22);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(0, 1.28, -0.53); g.add(glass);
    const shine = NH.Parts.box(0.42, 0.06, 0.02, clay('#FFFFFF', { roughness: 0.3 }));
    shine.position.set(-0.16, 1.52, -0.50); shine.rotation.z = 0.5; g.add(shine);
    /* 기둥 2개 + 분홍 차양 */
    for (const s of [-1, 1]){
      const post = NH.Parts.cyl(0.07, 0.08, 1.9, clay('#B07D4F', { roughness: 0.9 }), 7);
      post.position.set(s * 1.15, 0.95, -0.4); g.add(post);
    }
    for (let i = 0; i < 5; i++){
      const strip = NH.Parts.box(0.52, 0.05, 1.5, clay(i % 2 ? '#FFF3F7' : '#FF9EBB', { roughness: 0.8 }));
      strip.position.set(-1.04 + i * 0.52, 1.95, -0.35);
      strip.rotation.z = 0.06;
      g.add(strip);
    }
    /* 미용 고양이 NPC풍 조형 */
    const cat = new THREE.Group();
    const body = NH.Parts.sph(0.30, clay('#FFF3E2', { roughness: 0.7 }), 14);
    body.position.y = 0.42; body.scale.set(1, 1.05, 0.92); cat.add(body);
    const head = NH.Parts.sph(0.26, clay('#FFF3E2', { roughness: 0.7 }), 14);
    head.position.y = 0.82; cat.add(head);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.09, 0.18, clay('#FFF3E2', { roughness: 0.7 }), 8);
      ear.position.set(s * 0.15, 1.02, 0); cat.add(ear);
      const eye = NH.Parts.sph(0.035, clay('#3D2E24', { roughness: 0.5 }), 8);
      eye.position.set(s * 0.09, 0.85, 0.22); cat.add(eye);
    }
    const nose = NH.Parts.sph(0.035, clay('#FF8FAB', { roughness: 0.6 }), 8);
    nose.position.set(0, 0.79, 0.25); cat.add(nose);
    /* 가위를 든 앞발 */
    const scissors = NH.Parts.box(0.05, 0.34, 0.03, clay('#DCE2EA', { roughness: 0.25, metalness: 0.7 }));
    scissors.position.set(0.34, 0.62, 0.12); scissors.rotation.z = 0.4; cat.add(scissors);
    NH.Parts.addOutline(cat, 0.16, 1.05);
    cat.position.set(0, 0.24, 0.35);
    cat.rotation.y = 0.1;
    g.add(cat);
    /* 간판 */
    const sign = NH.Parts.box(1.5, 0.44, 0.08, clay('#FFF3F7', { roughness: 0.8 }));
    sign.position.set(0, 2.28, -0.35); g.add(sign);
    const signTrim = NH.Parts.box(1.56, 0.5, 0.04, clay('#FF9EBB', { roughness: 0.8 }));
    signTrim.position.set(0, 2.28, -0.40); g.add(signTrim);
    /* 가위 배지 */
    const badge = NH.Parts.torus(0.14, 0.035, clay('#FFD166', { roughness: 0.4, metalness: 0.4 }), 14);
    badge.position.set(0, 2.28, -0.30); g.add(badge);
    NH.Parts.addOutline(g, 0.2, 1.04);
    g.position.set(x, G(x, z), z);
    g.rotation.y = Math.atan2(-x, -z);
    g.traverse(o => { if (o.isMesh && !o.userData.isOutline) { o.castShadow = true; o.receiveShadow = true; } });
    W.scene.add(g);
    this.salonProp = g;
    /* 상호작용 발판 (거점과 같은 방식) */
    try {
      const pad = NH.Props.hubPad('#FF9EBB', 'paw');
      pad.position.set(x + Math.sin(g.rotation.y + Math.PI) * 1.9, G(x, z), z + Math.cos(g.rotation.y + Math.PI) * 1.9);
      pad.visible = false;
      W.scene.add(pad);
      const px = pad.position.x, pz = pad.position.z;
      W.hubPads = W.hubPads || [];
      W.hubPads.push({
        id: 'salon', action: 'salon', label: '냥이 미용실', color: '#FF9EBB',
        x: px, z: pz, y: G(px, pz), r: 1.6, group: pad, dwell: 0, armed: true, spin: Math.random() * 6.28
      });
    } catch (e){ console.warn('salon pad', e); }
    this.salonAt = { x, z };
  },

  salonDom(){
    if (this.salonWrap) return this.salonWrap;
    const w = document.createElement('div');
    w.id = 'salonWrap';
    w.className = 'salon-wrap hidden';
    w.innerHTML = '<div class="salon-frame"><button class="salon-x" aria-label="닫기">' +
      '<svg viewBox="0 0 24 24"><path d="M6.8 6.8l10.4 10.4M17.2 6.8L6.8 17.2" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg></button>' +
      '<div class="salon-ribbon">💇 냥이 미용실</div><div class="salon-body" id="salonBody"></div></div>';
    (document.getElementById('app') || document.body).appendChild(w);
    w.addEventListener('click', (e) => { if (e.target === w) this.closeSalon(); });
    w.querySelector('.salon-x').addEventListener('click', () => this.closeSalon());
    w.querySelector('#salonBody').addEventListener('click', (e) => {
      const b = e.target.closest('[data-skin]');
      if (!b) return;
      this.setSkin(b.dataset.kind, b.dataset.skin);
    });
    this.salonWrap = w;
    return w;
  },
  openSalon(){
    const w = this.salonDom();
    w.classList.remove('hidden');
    NH.Input.locked = true;
    if (NH.UI){ NH.UI.modalOpen = true; NH.UI.invOpen = false; if (NH.UI.el && NH.UI.el.joy) NH.UI.el.joy.classList.add('hidden'); }
    NH.Input.move.x = 0; NH.Input.move.y = 0;
    this.renderSalon();
    NH.Audio.ui();
  },
  closeSalon(){
    if (this.salonWrap) this.salonWrap.classList.add('hidden');
    if (NH.UI){
      NH.UI.modalOpen = false;
      const others = !!document.querySelector('#invModal:not(.hidden)');
      NH.Input.locked = others || !!NH.UI.sheetOpen || !!NH.UI.worldMapOpen;
      if (others) NH.UI.invOpen = true;
    }
  },
  renderSalon(){
    const body = this.salonWrap && this.salonWrap.querySelector('#salonBody');
    if (!body) return;
    const st = NH.Progress.state;
    let html = '<div class="salon-wallet">🪙 ' + NH.Util.fmt(st.gold) + ' · 💎 ' + NH.Util.fmt(st.gems) + '</div>';
    html += '<div class="salon-preview"><b>지금 내 냥이</b><span>' +
      this.SKIN.fur.find(o => o.id === this.skinSel('fur')).name + ' 털 · ' +
      this.SKIN.eyes.find(o => o.id === this.skinSel('eyes')).name + ' 눈 · ' +
      this.SKIN.hat.find(o => o.id === this.skinSel('hat')).name + ' · ' +
      this.SKIN.cape.find(o => o.id === this.skinSel('cape')).name + ' 망토</span></div>';
    html += this.salonPreviewSVG();
    const group = (kind, title) => {
      let h = '<div class="salon-sec">' + title + '</div><div class="salon-grid">';
      for (const o of this.SKIN[kind]){
        const owned = this.skinOwned(kind, o.id);
        const on = this.skinSel(kind) === o.id;
        const price = o.free ? '보유' : (o.gems ? '💎 ' + o.gems : '🪙 ' + NH.Util.fmt(o.gold));
        h += '<button class="salon-item' + (on ? ' on' : '') + (owned ? '' : ' locked') + '" data-kind="' + kind + '" data-skin="' + o.id + '"' +
          (o.c1 ? ' style="--sw:' + o.c1 + '"' : '') + '>' +
          '<i class="si-swatch"' + (o.c1 ? ' style="background:' + o.c1 + ';border-color:' + (o.c3 || o.c2 || '#3D2E24') + '"' : '') + '>' + this.skinGlyph(kind, o.id) + '</i>' +
          '<b>' + o.name + '</b><em>' + (on ? '착용 중' : owned ? '착용' : price) + '</em></button>';
      }
      return h + '</div>';
    };
    html += group('fur', '털색');
    html += group('eyes', '눈 모양');
    html += group('hat', '모자');
    html += group('cape', '망토');
    html += '<div class="note">구매한 스킨은 마네킹과 필드의 냥이에 바로 적용됩니다.</div>';
    html += '<button class="big-btn alt" data-act="salonClose">닫기</button>';
    body.innerHTML = html;
  },
  skinGlyph(kind, id){
    const G = { none: '—', beret: '🎩', flower: '🌸', ribbon: '🎀', wizard: '🧙', crown: '👑', round: '◉', sharp: '◈', sleepy: '⌣', star: '★', travel: '🧣', pink: '🎀', gold: '✨' };
    return G[id] || (kind === 'fur' ? '🐱' : '•');
  },
  /* 2D 미리보기 — 선택한 털색·눈·모자·망토가 바로 보이게 */
  salonPreviewSVG(){
    const f = this.SKIN.fur.find(o => o.id === this.skinSel('fur')) || this.SKIN.fur[0];
    const e = this.SKIN.eyes.find(o => o.id === this.skinSel('eyes')) || this.SKIN.eyes[0];
    const h = this.SKIN.hat.find(o => o.id === this.skinSel('hat')) || this.SKIN.hat[0];
    const c = this.SKIN.cape.find(o => o.id === this.skinSel('cape')) || this.SKIN.cape[0];
    const eyeSx = (e.sx || 1) * 8.2, eyeSy = (e.sy || 1) * 10.4;
    const capePath = c.id === 'none' ? '' : '<path d="M38 78 q22 12 44 0 l10 34 q-32 10 -64 0 z" fill="' + c.c + '" opacity=".92"/>';
    const hatGlyph = h.id === 'none' ? '' : '<text x="60" y="30" font-size="22" text-anchor="middle">' + this.skinGlyph('hat', h.id) + '</text>';
    return '<div class="salon-cat"><svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<ellipse cx="60" cy="112" rx="30" ry="6" fill="rgba(90,60,40,.12)"/>' +
      capePath +
      '<ellipse cx="60" cy="72" rx="30" ry="27" fill="' + f.c2 + '"/>' +
      '<path d="M38 48 L32 22 L54 38 Z" fill="' + f.c1 + '" stroke="rgba(120,85,60,.35)" stroke-width="1.5"/>' +
      '<path d="M82 48 L88 22 L66 38 Z" fill="' + f.c1 + '" stroke="rgba(120,85,60,.35)" stroke-width="1.5"/>' +
      '<path d="M40 44 L37 30 L50 40 Z" fill="#F6A79C"/><path d="M80 44 L83 30 L70 40 Z" fill="#F6A79C"/>' +
      '<ellipse cx="60" cy="58" rx="32" ry="28" fill="' + f.c1 + '" stroke="rgba(120,85,60,.28)" stroke-width="1.5"/>' +
      '<path d="M60 36 q-3 10 0 16 q3 -6 0 -16" fill="' + f.c3 + '" opacity=".7"/>' +
      '<ellipse cx="48" cy="58" rx="' + eyeSx + '" ry="' + eyeSy + '" fill="#2E2117"/>' +
      '<ellipse cx="72" cy="58" rx="' + eyeSx + '" ry="' + eyeSy + '" fill="#2E2117"/>' +
      '<circle cx="45.6" cy="54" r="2.4" fill="#FFFFFF"/><circle cx="69.6" cy="54" r="2.4" fill="#FFFFFF"/>' +
      '<ellipse cx="60" cy="70" rx="10" ry="7" fill="#FFFAF1"/>' +
      '<ellipse cx="36" cy="70" rx="6" ry="4" fill="#FFB2B8" opacity=".65"/>' +
      '<ellipse cx="84" cy="70" rx="6" ry="4" fill="#FFB2B8" opacity=".65"/>' +
      '<ellipse cx="60" cy="68" rx="3.4" ry="2.6" fill="#EF9A93"/>' +
      '<path d="M55 74 q5 4 10 0" fill="none" stroke="#43301F" stroke-width="1.6" stroke-linecap="round"/>' +
      hatGlyph +
      '</svg></div>';
  },

  /* ============================================================
   * 7) 인벤토리 / 모달 연동
   * ============================================================ */
  hookInv(){
    const I = NH.InvUI;
    if (!I || I._b35) return;
    I._b35 = true;
    /* 장신구 탭 렌더 */
    const origRender = I.render;
    I.render = function(){
      origRender.call(this);
      if (!this.open) return;
      const body = document.getElementById('invBody');
      if (!body) return;
      if (this.tab === 'acc') body.innerHTML = NH.P935.renderAccGrid();
      this.syncTabs && this.syncTabs();
      /* 미용실 버튼 */
      let sb = document.getElementById('salonBtn');
      if (!sb){
        const wrap = document.querySelector('#invModal .inv-canvas-wrap');
        if (wrap){
          sb = document.createElement('button');
          sb.id = 'salonBtn';
          sb.className = 'salon-link';
          sb.innerHTML = '💇 미용실';
          sb.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); NH.P935.openSalon(); });
          wrap.appendChild(sb);
        }
      }
    };
    /* 탭 클릭 확장 */
    const wrap = document.getElementById('invModal');
    if (wrap){
      wrap.addEventListener('click', (e) => {
        const t = e.target.closest('[data-invtab]');
        if (!t) return;
        const v = t.dataset.invtab;
        if (v === 'acc') { I.tab = 'acc'; I.render(); }
      }, true);
      wrap.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act="accSlot"],[data-act="accItem"],[data-act="accBuy"]');
        if (!b) return;
        e.preventDefault();
        e.stopPropagation();
        const act = b.dataset.act;
        if (act === 'accSlot'){
          const slot = b.dataset.slot;
          const cur = NH.P935.equippedAcc()[slot];
          if (cur) NH.P935.unequipAcc(slot);
          else NH.UI.toast('아래 보유 장신구를 탭해 장착하세요', 'warn');
          I.render();
          return;
        }
        if (act === 'accItem'){
          NH.P935.showAcc(b.dataset.uid);
          return;
        }
        if (act === 'accBuy'){
          if (NH.P935.buyAcc(b.dataset.id)) I.render();
          return;
        }
      }, true);
    }
  },
  showAcc(uid){
    const inst = this.accById(uid);
    if (!inst) return;
    const def = this.accDef(inst);
    if (!def) return;
    const A = NH_DATA.ACC;
    const eq = this.equippedAcc();
    const on = eq[def.slot] === uid;
    const col = A.gradeColor(def.grade);
    let html = '<div class="acc-detail" style="--ac:' + col + '">' +
      '<div class="ad-head"><span class="ad-ico">' + this.accIcon(def.slot, 40) + '</span>' +
      '<div><h2 style="text-align:left;margin:0">' + def.name + '</h2>' +
      '<div class="ad-sub" style="color:' + col + '">' + (A.slotById(def.slot) || {}).name + ' · ' + A.gradeName(def.grade) +
      (def.set ? ' · ' + A.SETS[def.set].icon + ' ' + A.SETS[def.set].name : '') + '</div></div></div>' +
      '<div class="ad-stats">' + this.statLine(def) + '</div>' +
      '<div class="note">' + def.desc + '</div>';
    if (def.set){
      const S = A.SETS[def.set];
      const n = this.setCounts()[def.set] || 0;
      html += '<div class="ad-set" style="--sc:' + S.color + '">' +
        '<b>' + S.icon + ' ' + S.name + ' <em>' + n + '/4</em></b>' +
        '<span class="' + (n >= 2 ? 'on' : '') + '">2세트 · ' + S.two.text + '</span>' +
        '<span class="' + (n >= 4 ? 'on' : '') + '">4세트 · ' + S.four.text + '</span></div>';
    }
    html += on
      ? '<button class="big-btn alt" data-act="accUn" data-slot="' + def.slot + '">장착 해제</button>'
      : '<button class="big-btn" data-act="accEq" data-uid="' + uid + '">장착하기</button>';
    html += '<button class="mini-btn" style="width:100%;margin-top:8px" data-act="accScrap" data-uid="' + uid + '">분해하기 (골드 환급)</button>';
    html += '</div>';
    NH.UI.openModal(html, def.name);
  },
  hookModal(){
    if (!NH.UI || NH.UI._b35Modal) return;
    NH.UI._b35Modal = true;
    const orig = NH.UI.onModalClick;
    NH.UI.onModalClick = function(e){
      const b = e.target.closest('[data-act]');
      const act = b ? b.dataset.act : null;
      if (act === 'accEq'){
        NH.P935.equipAcc(b.dataset.uid);
        NH.UI.closeModal();
        if (NH.InvUI && NH.InvUI.open) NH.InvUI.render();
        NH.UI.toast('장신구를 착용했습니다', 'good');
        return;
      }
      if (act === 'accUn'){
        NH.P935.unequipAcc(b.dataset.slot);
        NH.UI.closeModal();
        if (NH.InvUI && NH.InvUI.open) NH.InvUI.render();
        return;
      }
      if (act === 'accScrap'){
        const g = NH.P935.scrapAcc(b.dataset.uid);
        NH.UI.closeModal();
        if (NH.InvUI && NH.InvUI.open) NH.InvUI.render();
        NH.UI.toast('분해 완료 · ' + NH.Util.fmt(g) + ' 골드', 'gold');
        return;
      }
      if (act === 'salonClose'){ NH.P935.closeSalon(); return; }
      return orig.call(this, e);
    };
  },

  /* ============================================================
   * 8) 프레임 업데이트
   * ============================================================ */
  update(dt){
    this.updateSkillUI(dt);
    if (this._skillFlash > 0) this._skillFlash -= dt;
    if (this.jdBuff.t > 0) this.jdBuff.t = Math.max(0, this.jdBuff.t - dt);
    if (this._comboFlash > 0) this._comboFlash = Math.max(0, this._comboFlash - dt);
    if (NH.Game && NH.Game.slowT > 0) NH.Game.slowT = Math.max(0, NH.Game.slowT - dt);
    /* 연쇄 쿨 · 상태 지속시간 */
    for (const e of NH.Enemies.list){
      if (!e.b35) continue;
      if (e.b35.t > 0) e.b35.t = Math.max(0, e.b35.t - dt);
      if (e.b35.cd > 0) e.b35.cd = Math.max(0, e.b35.cd - dt);
      if (e.defDownT > 0) e.defDownT = Math.max(0, e.defDownT - dt);
      if (e.aspdDownT > 0) e.aspdDownT = Math.max(0, e.aspdDownT - dt);
      if (e.bleedT > 0){
        e.bleedT = Math.max(0, e.bleedT - dt);
        e.bleedTick = (e.bleedTick || 0) - dt;
        if (e.bleedTick <= 0 && e.alive){
          e.bleedTick = 0.8;
          const d = NH.Progress.attackPower() * 0.22;
          NH.Enemies.damage(e, d, { crit: false, from: NH.Hero.pos.clone(), sound: 'slash', noChain: true });
          NH.FX.floatText(e.pos.clone().add(new THREE.Vector3(0, e.topY + 0.2, 0)), '출혈', 'dmg', { color: '#FF6B6B', size: 11, life: 0.5 });
        }
      }
    }
    this.updateCorpses(dt);
    /* 전투 중 자동 시전 (AUTO ON) */
    if (NH.Game && NH.Game.started && NH.Input.autoHunt && !NH.Input.locked &&
        !(NH.Dungeon && NH.Dungeon.active) && NH.Hero && !NH.Hero.dead && !NH.Hero.swimming){
      this._autoT = (this._autoT || 0) - dt;
      if (this._autoT <= 0 && this._skillCd <= 0){
        const tgt = NH.Enemies.nearest(NH.Hero.pos, 6.2);
        if (tgt) { this._autoT = 0.4; this.tryCast(false); }
        else this._autoT = 0.25;
      }
    }
    /* 연쇄 칩 자동 숨김 */
    if (this.chainChip && this._comboFlash <= 0) this.chainChip.classList.add('hidden');
    /* 미용실 근처 힌트 */
    if (this._jdHint > 0) this._jdHint -= dt;
  },

  /* 검증용 */
  status(){
    const b = this.st();
    return {
      version: 35,
      skill: this.currentSkill().name,
      skillCd: +this._skillCd.toFixed(2),
      skillCdMax: +this.skillCdMax().toFixed(2),
      acc: {
        owned: b.acc.owned.length,
        eq: JSON.parse(JSON.stringify(b.acc.eq)),
        sets: this.setCounts(),
        atkPct: this.accStat('atkPct'),
        elemDmg: this.accStat('elemDmg'),
        cdr: this.accStat('cdr')
      },
      chain: { count: b.chain.count || 0, last: b.chain.last || '' },
      jd: { count: b.jd.count || 0, buffT: +this.jdBuff.t.toFixed(2) },
      salon: { sel: b.salon.sel, owned: Object.keys(b.salon.owned || {}).map(k => k + ':' + (b.salon.owned[k] || []).length) },
      corpses: this._corpses.length
    };
  }
};
