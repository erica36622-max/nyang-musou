/* ============================================================
 * 냥이 무쌍 · 9-8차: 수집 도감(Codex) + 영구 스탯 보너스
 *  - 무기 10종 / 펫 / 몬스터 / 재료 4계열 수집 진행도
 *  - 25% · 50% · 75% · 100% 마일스톤마다 영구 보너스 누적
 *  - 보너스는 공격력·최대 체력·골드 획득에 영구 적용된다
 * ============================================================ */
window.NH = window.NH || {};

NH.Codex = {
  MATS: [
    'wood', 'hardwood', 'stone', 'ore', 'wheat', 'apple', 'coconut', 'berry', 'pine_resin', 'wool', 'honey',
    'log_palm', 'log_cherry', 'log_willow', 'log_fossil', 'log_flame', 'log_frost', 'log_star',
    'ghost_moss', 'soul_shard', 'obsidian', 'sulfur', 'frost_crystal', 'abyss_crystal', 'wild_herb',
    'spore_cap', 'spore_jelly', 'mushroom_spore', 'soul_orb', 'ghost_cloth', 'rusty_scrap', 'rough_leather',
    'goblin_badge', 'rune_crystal', 'slime_core', 'crown_jelly_core', 'ancient_gold_pile',
    'gem_ruby', 'gem_sapphire', 'gem_emerald', 'gem_pink', 'rune_tablet', 'pet_egg', 'golden_key',
    'plank', 'brick', 'iron_ingot', 'bread', 'elixir', 'trait_stone'
  ],

  MILESTONES: [0.25, 0.5, 0.75, 1.0],
  _bonusCache: null,
  _bonusKey: '',

  ensure(){
    const s = NH.Progress.state;
    if (!s.dex || typeof s.dex !== 'object') s.dex = { pets:{}, monsters:{}, mats:{} };
    if (!s.dex.pets || typeof s.dex.pets !== 'object') s.dex.pets = {};
    if (!s.dex.monsters || typeof s.dex.monsters !== 'object') s.dex.monsters = {};
    if (!s.dex.mats || typeof s.dex.mats !== 'object') s.dex.mats = {};
    if (!Array.isArray(s.codex)) s.codex = [];
    return s.dex;
  },

  /* ---------- 등록 ---------- */
  registerWeapon(baseId){
    const s = NH.Progress.state;
    const id = NH_DATA.WEAPON.migrateId(baseId);
    if (s.codex.indexOf(id) < 0){
      s.codex.push(id);
      return true;
    }
    return false;
  },
  registerPet(id){
    if (!NH_DATA.CAT_PET_BY_ID[id] && !NH.Pets.DEFS.some(d => d.id === id)) return false;
    const d = this.ensure();
    if (d.pets[id]) return false;
    d.pets[id] = 1;
    return true;
  },
  registerMonster(id){
    if (!id) return false;
    const d = this.ensure();
    const key = String(id);
    if (d.monsters[key]) return false;
    d.monsters[key] = 1;
    return true;
  },
  registerMat(type){
    if (!type) return false;
    if (this.MATS.indexOf(type) < 0) return false;
    const d = this.ensure();
    if (d.mats[type]) return false;
    d.mats[type] = 1;
    return true;
  },

  /* ---------- 진행도 ---------- */
  weaponList(){ return NH_DATA.WEAPON.FAMILIES; },
  petList(){ return NH.Pets.allDefs(); },
  monsterList(){
    if (this._monsterList) return this._monsterList;
    const out = [];
    const seen = {};
    for (const id in NH_DATA.ENEMIES){
      const e = NH_DATA.ENEMIES[id];
      if (!e) continue;
      const key = (e.id || id);
      if (seen[key]) continue;
      seen[key] = 1;
      out.push({ id: key, name: e.name || key });
    }
    for (const z in NH_DATA.BOSSES){
      const b = NH_DATA.BOSSES[z];
      if (b && b.id && !seen[b.id]){ seen[b.id] = 1; out.push({ id: b.id, name: b.name || b.id, boss: true }); }
    }
    this._monsterList = out;
    return out;
  },
  matList(){
    return this.MATS.filter(t => NH.UI.itemName(t) !== t || t === 'wood').map(t => ({ id: t, name: NH.UI.itemName(t) }));
  },

  ownedCounts(){
    const s = NH.Progress.state;
    const d = this.ensure();
    return {
      weapons: s.codex.filter(id => NH_DATA.WEAPON.FAMILIES.some(f => f.id === id)).length,
      pets: (function(){
        const set = {};
        for (const k in d.pets) set[k] = 1;
        for (const id of (s.pets && s.pets.owned ? s.pets.owned : [])) set[id] = 1;
        return Object.keys(set).length;
      })(),
      monsters: Object.keys(d.monsters).length,
      mats: Object.keys(d.mats).length
    };
  },

  cats(){
    const o = this.ownedCounts();
    return [
      { key:'weapons',  name:'무기 도감', icon:'sword', color:'#93C5FD', owned:o.weapons,  total:this.weaponList().length },
      { key:'pets',     name:'펫 도감',   icon:'paw',   color:'#F9A8C0', owned:o.pets,     total:this.petList().length },
      { key:'monsters', name:'몬스터 도감', icon:'skull', color:'#A78BFA', owned:o.monsters, total:this.monsterList().length },
      { key:'mats',     name:'재료 도감', icon:'leaf',  color:'#86EFAC', owned:o.mats,     total:this.matList().length }
    ];
  },

  milestonesOf(owned, total){
    const pct = total > 0 ? owned / total : 0;
    let n = 0;
    for (const m of this.MILESTONES) if (pct + 1e-6 >= m) n++;
    return n;
  },

  /* ---------- 영구 보너스 ---------- */
  bonus(){
    if (!NH.Progress || !NH.Progress.state) return { atkPct: 0, hpPct: 0, goldPct: 0 };
    const o = this.ownedCounts();
    const key = o.weapons + '|' + o.pets + '|' + o.monsters + '|' + o.mats;
    if (this._bonusCache && key === this._bonusKey) return this._bonusCache;
    const cats = this.cats();
    let atk = 0, hp = 0, gold = 0, steps = 0;
    for (const c of cats){
      const n = this.milestonesOf(c.owned, c.total);
      steps += n;
      if (c.key === 'weapons'){
        atk += c.owned * 0.004 + n * 0.010;
      } else if (c.key === 'pets'){
        hp  += c.owned * 0.006 + n * 0.012;
        atk += n * 0.004;
      } else if (c.key === 'monsters'){
        atk += c.owned * 0.0012 + n * 0.006;
      } else if (c.key === 'mats'){
        gold += c.owned * 0.002 + n * 0.010;
      }
    }
    if (steps >= 16){ atk += 0.05; hp += 0.05; gold += 0.05; }
    /* 11차 C: 세트 도감 보너스 — 무기 타입(검·단검·창·둔기 등) 한 세트를 모두 모으면 +2% 공격력 */
    try {
      const sets = this.sets();
      for (const k in sets){
        const st = sets[k];
        if (st.total > 1 && st.owned >= st.total) atk += 0.02;
      }
    } catch (e){}
    this._bonusKey = key;
    this._bonusCache = { atkPct: atk, hpPct: hp, goldPct: gold, steps };
    return this._bonusCache;
  },
  /* 세트(무기 타입) 진행도 — 완성 시 +2% 공격력 */
  sets(){
    const out = {};
    const fams = (NH_DATA.WEAPON && NH_DATA.WEAPON.FAMILIES) || [];
    const owned = (NH.Progress.state.codex || []);
    for (const f of fams){
      const k = f.type || 'ETC';
      if (!out[k]) out[k] = { total: 0, owned: 0, name: (NH_DATA.WEAPON.TYPES[k] || {}).name || k };
      out[k].total++;
      if (owned.indexOf(f.id) >= 0) out[k].owned++;
    }
    return out;
  },
  setBonusPct(){
    const sets = this.sets();
    let n = 0;
    for (const k in sets) if (sets[k].total > 1 && sets[k].owned >= sets[k].total) n++;
    return n * 0.02;
  },
  atkPct(){ return this.bonus().atkPct; },
  hpPct(){ return this.bonus().hpPct; },
  goldPct(){ return this.bonus().goldPct; },

  reset(){ /* 세이브 초기화 시 상태는 Progress.defaults()가 새로 만든다 */ }
};
