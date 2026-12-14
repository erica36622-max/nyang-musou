/* ============================================================
 * 냥이 무쌍 · 8차: 장비 시스템 (획득·장착·강화·분해 + 3D 외형 반영)
 * 무기 시스템(NH.Progress.state.weapons)은 그대로 두고,
 * 투구·갑옷·방패·망토·부적만 state.gear 에 따로 보관한다.
 * ============================================================ */
window.NH = window.NH || {};

NH.Gear = {
  SLOT_IDS: ['helmet', 'armor', 'shield', 'cape', 'charm'],

  ensure(){
    const s = NH.Progress.state;
    if (!s.gear || typeof s.gear !== 'object') s.gear = {};
    if (!Array.isArray(s.gear.owned)) s.gear.owned = [];
    if (!s.gear.eq || typeof s.gear.eq !== 'object') s.gear.eq = {};
    for (const id of this.SLOT_IDS){
      if (s.gear.eq[id] === undefined) s.gear.eq[id] = null;
    }
    return s.gear;
  },

  all(){ return this.ensure().owned; },
  byUid(uid){
    return this.ensure().owned.find(g => g.uid === uid) || null;
  },
  equipped(slot){ return this.ensure().eq[slot] || null; },
  equippedItem(slot){
    const inst = this.equipped(slot);
    return inst ? NH_DATA.GEAR.item(inst.baseId) : null;
  },
  /* 장착된 장비 인스턴스 맵 (3D 반영용) */
  equippedMap(){
    const out = {};
    for (const id of this.SLOT_IDS){
      const inst = this.equipped(id);
      if (inst) out[id] = inst;
    }
    return out;
  },

  /* ---------- 스탯 ---------- */
  stat(inst){
    const it = inst ? NH_DATA.GEAR.item(inst.baseId) : null;
    if (!it) return { atk: 0, hp: 0 };
    const k = 1 + 0.16 * ((inst.lv || 1) - 1);
    return { atk: Math.round((it.atk || 0) * k), hp: Math.round((it.hp || 0) * k) };
  },
  bonus(){
    const out = { atk: 0, hp: 0 };
    for (const id of this.SLOT_IDS){
      const st = this.stat(this.equipped(id));
      out.atk += st.atk;
      out.hp += st.hp;
    }
    return out;
  },
  /* 공격력 배율(장비 공격력 → %) */
  atkPct(){ return Math.min(0.6, this.bonus().atk * 0.006); },
  hpFlat(){ return this.bonus().hp; },

  /* ---------- 획득 ---------- */
  rollItem(zone, forceSlot){
    const z = Math.max(1, Math.min(3, zone || 1));
    const slot = forceSlot || this.SLOT_IDS[Math.floor(Math.random() * this.SLOT_IDS.length)];
    /* 구역이 높을수록 상위 티어 */
    const r = Math.random() + z * 0.14;
    let tier = 0;
    if (r > 1.15) tier = 3;
    else if (r > 0.85) tier = 2;
    else if (r > 0.55) tier = 1;
    const def = NH_DATA.GEAR.byTier(slot, tier);
    return { uid: NH.Util.uuid() + 'g', baseId: def.id, lv: 1, dye: 'base' };
  },

  grant(zone, opts){
    const o = opts || {};
    const G = this.ensure();
    const inst = this.rollItem(zone, o.slot);
    const def = NH_DATA.GEAR.item(inst.baseId);
    G.owned.push(inst);
    /* 자동 장착(빈 슬롯이거나 더 좋은 장비면) */
    const cur = this.stat(this.equipped(def.slot));
    const nw = this.stat(inst);
    if (!this.equipped(def.slot) || (nw.atk + nw.hp * 0.25) > (cur.atk + cur.hp * 0.25)){
      G.eq[def.slot] = inst;
      this.refresh();
    }
    if (!o.silent){
      const c = NH_DATA.GEAR.tierColor(def.tier);
      NH.UI.toast('장비 획득 · ' + def.name, 'gold');
      NH.FX.floatText(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), def.name, 'gain', { color: c, life: 1.4, size: 16 });
      NH.Audio.gachaReveal ? NH.Audio.gachaReveal(def.tier + 1) : null;
    }
    NH.Progress.save();
    if (NH.UI && NH.UI.updateAll) NH.UI.updateAll();
    return inst;
  },

  /* ---------- 장착 ---------- */
  equip(uid){
    const inst = this.byUid(uid);
    if (!inst) return false;
    const def = NH_DATA.GEAR.item(inst.baseId);
    this.ensure().eq[def.slot] = inst;
    NH.Audio.buy();
    this.refresh();
    NH.Progress.save();
    return true;
  },
  unequip(slot){
    this.ensure().eq[slot] = null;
    NH.Audio.ui();
    this.refresh();
    NH.Progress.save();
  },
  autoEquip(){
    const G = this.ensure();
    let n = 0;
    for (const id of this.SLOT_IDS){
      let best = null, bs = -1;
      for (const inst of G.owned){
        const def = NH_DATA.GEAR.item(inst.baseId);
        if (!def || def.slot !== id) continue;
        const st = this.stat(inst);
        const s = st.atk * 2 + st.hp;
        if (s > bs){ bs = s; best = inst; }
      }
      if (best && G.eq[id] !== best){ G.eq[id] = best; n++; }
    }
    /* 무기 최적 장착도 함께 */
    if (NH.Progress.autoEquip) NH.Progress.autoEquip();
    this.refresh();
    NH.Progress.save();
    return n;
  },

  /* ---------- 강화 / 분해 ---------- */
  upgradeCost(inst){
    const def = inst ? NH_DATA.GEAR.item(inst.baseId) : null;
    const lv = inst ? (inst.lv || 1) : 1;
    if (!def) return { gold: 99999 };
    return { gold: Math.round(120 * (1 + def.tier * 0.9) * Math.pow(1.24, lv - 1)) };
  },
  upgrade(uid){
    const inst = this.byUid(uid);
    if (!inst) return false;
    const s = NH.Progress.state;
    const c = this.upgradeCost(inst);
    if (s.gold < c.gold){
      NH.Audio.error();
      NH.UI.toast('골드가 부족합니다 (' + NH.Util.fmt(c.gold) + ' 필요)', 'warn');
      return false;
    }
    s.gold -= c.gold;
    inst.lv = (inst.lv || 1) + 1;
    NH.Audio.levelUp();
    this.refresh();
    NH.Progress.save();
    NH.UI.updateAll();
    return true;
  },
  dismantle(uid){
    const inst = this.byUid(uid);
    if (!inst) return 0;
    const G = this.ensure();
    const def = NH_DATA.GEAR.item(inst.baseId);
    const gold = Math.round(60 * (1 + def.tier) * (inst.lv || 1));
    for (const id of this.SLOT_IDS){
      if (G.eq[id] && G.eq[id].uid === uid) G.eq[id] = null;
    }
    G.owned = G.owned.filter(g => g.uid !== uid);
    NH.Progress.addGold(gold);
    this.refresh();
    NH.Progress.save();
    NH.UI.toast('분해 완료 · ' + NH.Util.fmt(gold) + ' 골드', 'good');
    return gold;
  },

  /* ---------- 장착 장비 대비 승강 비교 (9-7차) ---------- */
  compare(inst){
    const def = inst ? NH_DATA.GEAR.item(inst.baseId) : null;
    if (!def) return null;
    const G = this.ensure();
    const cur = G.eq[def.slot] || null;
    if (cur && cur.uid === inst.uid) return { slot: def.slot, self: true, equipped: cur };
    const P = NH.Progress;
    const before = { atk: P.attackPower(), hp: P.maxHp(), cp: P.cp() };
    G.eq[def.slot] = inst;
    const after = { atk: P.attackPower(), hp: P.maxHp(), cp: P.cp() };
    G.eq[def.slot] = cur;
    return {
      slot: def.slot, self: false, equipped: cur,
      curStat: this.stat(cur), newStat: this.stat(inst),
      dAtk: Math.round(after.atk - before.atk),
      dHp: Math.round(after.hp - before.hp),
      dCp: Math.round(after.cp - before.cp)
    };
  },

  /* ---------- 일괄 자동 분해 (9-7차) ---------- */
  /* 장착 장비 · 슬롯별 최고 장비는 남기고, 지정 등급 이하의 중복·하위 장비를 고른다 */
  bulkCandidates(maxTier){
    const G = this.ensure();
    const keep = {};
    /* 장착 중인 장비는 절대 건드리지 않는다 (구세이브의 uid 문자열도 허용) */
    for (const id of this.SLOT_IDS){
      const v = G.eq[id];
      if (!v) continue;
      const uid = typeof v === 'object' ? v.uid : v;
      if (uid) keep[uid] = 1;
    }
    for (const id of this.SLOT_IDS){
      let best = null, bs = -1;
      for (const inst of G.owned){
        const def = NH_DATA.GEAR.item(inst.baseId);
        if (!def || def.slot !== id) continue;
        const st = this.stat(inst);
        const sc = st.atk * 2 + st.hp;
        if (sc > bs){ bs = sc; best = inst; }
      }
      if (best) keep[best.uid] = 1;
    }
    return G.owned.filter(inst => {
      if (keep[inst.uid]) return false;
      const def = NH_DATA.GEAR.item(inst.baseId);
      return !!def && def.tier <= maxTier;
    });
  },
  bulkPlan(maxTier){
    const list = this.bulkCandidates(maxTier);
    let gold = 0, blue = 0;
    for (const inst of list){
      const def = NH_DATA.GEAR.item(inst.baseId);
      const lv = inst.lv || 1;
      gold += Math.round(60 * (1 + (def ? def.tier : 0)) * lv);
      blue += Math.max(1, Math.round((1 + (def ? def.tier : 0)) * lv * 0.4));
    }
    return { count: list.length, gold, blue, items: list };
  },
  bulkDismantle(maxTier){
    const plan = this.bulkPlan(maxTier);
    if (!plan.count) return plan;
    const G = this.ensure();
    const uidSet = {};
    for (const inst of plan.items) uidSet[inst.uid] = 1;
    G.owned = G.owned.filter(inst => !uidSet[inst.uid]);
    NH.Progress.state.gold += plan.gold;
    NH.Progress.state.blue += plan.blue;
    this.refresh();
    NH.Progress.save();
    return plan;
  },

  /* ---------- 9-8차: 장비 염색 ---------- */
  setDye(uid, dyeId){
    const inst = this.byUid(uid);
    if (!inst) return false;
    const dye = NH_DATA.WEAPON.dyeById(dyeId);
    if (inst.dye === dye.id) return false;
    inst.dye = dye.id;
    this.refresh();
    NH.Audio.buy();
    const def = NH_DATA.GEAR.item(inst.baseId);
    NH.UI.toast('🎨 ' + (def ? def.name : '장비') + ' · ' + dye.name + ' 염색', 'good');
    NH.UI.updateAll();
    NH.Progress.save();
    return true;
  },

  /* ---------- 3D 반영 ---------- */
  refresh(){
    const hero = NH.Hero;
    if (!hero || !hero.model) return;
    try {
      if (hero.model.applyGear) hero.model.applyGear(this.equippedMap());
      else if (NH.Knight && NH.Knight.applyGearVisual) NH.Knight.applyGearVisual(hero.model, this.equippedMap());
    } catch (e){ console.warn('gear refresh', e); }
  }
};
