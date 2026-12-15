/* ============================================================
 * 냥이 무쌍 · 성장/경제/장비/특성/건물/퀘스트/세이브
 * ============================================================ */
window.NH = window.NH || {};

NH.Progress = {
  state: null,
  WP: null,

  defaults(){
    const WP = NH_DATA.WEAPON;
    const starter = { uid: NH.Util.uuid(), baseId: 'churu_sword', grade: 'NORMAL', level: 1, dye: 'base', investedGold: 0, investedBlueStones: 0 };
    const traits = [];
    for (let i = 0; i < NH_DATA.TRAITS.SLOTS; i++){
      const t = NH_DATA.TRAITS.roll(Math.random);
      traits.push({ slotIndex: i, locked: false, rarity: t.rare, statType: t.stat, value: t.value });
    }
    return {
      v: 2, level: 1, xp: 0, gold: 120, blue: 3, gems: 300, wood: 0, ore: 0, apple: 0,
      stone: 0, hardwood: 0, coconut: 0, wheat: 0, bread: 0,
      stats: { atk:1, hp:1, aspd:1, crit:1, critDmg:1, lifesteal:1, speed:1, bag:1, magnet:1, gold:1 },
      weapons: [starter], equipped: [starter.uid, null, null, null, null, null],
      traits,
      buildings: { forge:0, warehouse:0, altar:0 },
      zoneMax: 1, bossKills: {}, bossReadyAt: {},
      questIdx: 0, questProg: 0,
      counters: { kill:0, wood:0, ore:0, settle:0, boss:0, merge:0, pull:0 },
      dailies: { day: '', kill: 0, pull: 0, boss: 0, claimed: {} },
      relics: [], pity: 0, pulls: 0, codex: [],
      muted: false, autoHunt: true, dmgNumbers: true, shake: true, lowFx: false,
      autoDisenchant: false, freePullDay: '', buffUntil: 0,
      invincible: false, lastSave: Date.now(), statBulk: 1, seenIntro: false,
      pads: {}, landmarks: {},
      /* 6-2차: 가공·전리품 재료 무한 적재 + 채집 도구 강화 */
      mats: {}, tools: { axe: 1, pickaxe: 1, scythe: 1 }, barn: { lv: 1, stored: {} }, trade: { order: 0, done: 0, cooldown: 0 },
      /* 8차: 장비(투구·갑옷·방패·망토·부적) + 펫 */
      gear: { owned: [], eq: { helmet: null, armor: null, shield: null, cape: null, charm: null } },
      pets: { owned: [], active: [], eggs: {} },
      dex: { pets: {}, monsters: {}, mats: {} },
      /* 9-4차: 땅 확장 4곳 · 고급 재료 소비처 */
      land: { unlocked: {}, spent: {}, alchemy: 0, armor: 0, rune: 0, bread: 0 },
      /* 9-10차: 순차 해금·미니게임 재화·간식 버프 */
      n10: { steps: {}, sparkle: 0, stamp: 0, buffs: { candy: 0, churu: 0, bait: 0 }, mg: { bellCd: 0, pawCd: 0, bellBest: 0, pawBest: 0, plays: 0 } },
      /* 9-13차: 가방/도우미/퀵슬롯/보물상자/임시 적재 */
      n13: { bagLv: 1, helper: 0, quick: {}, qcd: {}, temp: [], chest: {} },
      /* 11차 배치 D: 장신구 4슬롯 · 미용실 스킨 · 속성 연쇄 · 저스트 회피 기록 */
      b35: {
        acc: { owned: [], eq: { ring: null, necklace: null, cloak: null, charm: null } },
        shopBought: {},
        salon: { owned: { fur: [], eyes: [], hat: [], cape: [] }, sel: { fur: 'cream', eyes: 'round', hat: 'none', cape: 'none' } },
        chain: { count: 0, last: '' },
        jd: { count: 0 }
      },
      /* 11차 배치 E: 사다리 등반 · 미로 봉인 · 무한 수련탑 기록 */
      b36: { best: 0, floor: 1, shards: 0, seals: {}, rewards: {}, climbs: 0, runs: 0, finalKills: 0 }
    };
  },

  init(){
    this.WP = NH_DATA.WEAPON;
    let s = NH.Save.read();
    if (s) s = this.sanitize(s);
    else s = this.defaults();
    this.state = s;
    this.applySettings();
    const offline = this.offlineReward(s);
    return offline;
  },

  sanitize(raw){
    const d = this.defaults();
    if (!raw || typeof raw !== 'object') return d;
    const s = Object.assign({}, d, raw);
    s.level = NH.Util.safeInt(raw.level, 1, 1, 9999);
    s.xp = NH.Util.safeNum(raw.xp, 0);
    s.gold = NH.Util.safeNum(raw.gold, 0);
    s.blue = NH.Util.safeNum(raw.blue, 0);
    s.gems = NH.Util.safeNum(raw.gems, 300);
    s.wood = NH.Util.safeNum(raw.wood, 0);    s.ore = NH.Util.safeNum(raw.ore, 0);
    s.stone = NH.Util.safeNum(raw.stone, 0);
    s.hardwood = NH.Util.safeNum(raw.hardwood, 0);
    s.coconut = NH.Util.safeNum(raw.coconut, 0);
    s.wheat = NH.Util.safeNum(raw.wheat, 0);
    s.bread = NH.Util.safeNum(raw.bread, 0);
    s.apple = NH.Util.safeNum(raw.apple, 0);
    s.pity = NH.Util.safeInt(raw.pity, 0, 0, 999);
    s.pulls = NH.Util.safeInt(raw.pulls, 0, 0, 999999);
    /* 스탯 */
    s.stats = d.stats;
    if (raw.stats && typeof raw.stats === 'object'){
      for (const k in d.stats) s.stats[k] = NH.Util.safeInt(raw.stats[k], 1, 1, 500);
    }
    /* 무기 검증 */
    const validGrades = NH_DATA.WEAPON.GRADES.map(g => g.id);
    s.weapons = Array.isArray(raw.weapons) ? raw.weapons.filter(w => w && w.uid).map(w => {
      const baseId = NH_DATA.WEAPON.migrateId(w.baseId);
      return {
        uid: String(w.uid), baseId,
        grade: validGrades.indexOf(w.grade) >= 0 ? w.grade : 'NORMAL',
        level: NH.Util.safeInt(w.level, 1, 1, 999),
        dye: NH_DATA.WEAPON.dyeById(w.dye).id,
        investedGold: NH.Util.safeNum(w.investedGold, 0),
        investedBlueStones: NH.Util.safeNum(w.investedBlueStones, 0)
      };
    }) : [];
    if (!s.weapons.length) s.weapons = d.weapons;
    s.equipped = Array.isArray(raw.equipped) ? raw.equipped.slice(0, 6).map(uid => {
      return s.weapons.some(w => w.uid === uid) ? uid : null;
    }) : [null, null, null, null, null, null];
    while (s.equipped.length < 6) s.equipped.push(null);
    /* 특성 */
    s.traits = [];
    for (let i = 0; i < NH_DATA.TRAITS.SLOTS; i++){
      const t = (raw.traits && raw.traits[i]) || NH_DATA.TRAITS.roll(Math.random);
      s.traits.push({
        slotIndex: i, locked: !!t.locked,
        rarity: t.rarity || t.rare || 'NORMAL',
        statType: t.statType || t.stat || 'atk',
        value: NH.Util.safeNum(t.value, 0.06)
      });
    }
    s.buildings = { forge: 0, warehouse: 0, altar: 0 };
    if (raw.buildings) for (const k in s.buildings) s.buildings[k] = NH.Util.safeInt(raw.buildings[k], 0, 0, 5);
    s.bossKills = raw.bossKills && typeof raw.bossKills === 'object' ? raw.bossKills : {};
    s.bossReadyAt = raw.bossReadyAt && typeof raw.bossReadyAt === 'object' ? raw.bossReadyAt : {};
    s.zoneMax = NH.Util.safeInt(raw.zoneMax, 1, 1, 6);
    s.questIdx = NH.Util.safeInt(raw.questIdx, 0, 0, NH_DATA.QUESTS.length - 1);
    s.questProg = NH.Util.safeNum(raw.questProg, 0);
    s.counters = Object.assign({}, d.counters, raw.counters || {});
    for (const k in s.counters) s.counters[k] = NH.Util.safeNum(s.counters[k], 0);
    s.dailies = Object.assign({}, d.dailies, raw.dailies || {});
    s.relics = Array.isArray(raw.relics) ? raw.relics.filter(x => typeof x === 'string') : [];
    s.codex = Array.isArray(raw.codex) ? raw.codex.filter(x => typeof x === 'string') : [];
    /* 9-8차: 옛 무기 도감 id → 고양이 무기 id 로 매핑 (중복 제거) */
    s.codex = s.codex.map(id => NH_DATA.WEAPON.migrateId(id)).filter((id, i, arr) => arr.indexOf(id) === i);
    s.pads = (raw.pads && typeof raw.pads === 'object') ? raw.pads : {};
    s.landmarks = (raw.landmarks && typeof raw.landmarks === 'object') ? raw.landmarks : {};
    s.mats = (raw.mats && typeof raw.mats === 'object') ? raw.mats : {};
    for (const k in s.mats) s.mats[k] = NH.Util.safeNum(s.mats[k], 0);
    s.tools = { axe: 1, pickaxe: 1, scythe: 1 };
    if (raw.tools) for (const k in s.tools) s.tools[k] = NH.Util.safeInt(raw.tools[k], 1, 1, 10);
    s.barn = (raw.barn && typeof raw.barn === 'object') ? raw.barn : { lv: 1, stored: {} };
    s.barn.lv = NH.Util.safeInt(s.barn.lv, 1, 1, 5);
    s.barn.stored = (s.barn.stored && typeof s.barn.stored === 'object') ? s.barn.stored : {};
    s.trade = (raw.trade && typeof raw.trade === 'object') ? Object.assign({ order: 0, done: 0, cooldown: 0 }, raw.trade) : { order: 0, done: 0, cooldown: 0 };
    /* 8차: 장비 검증 */
    const gd = d.gear;
    s.gear = { owned: [], eq: { helmet: null, armor: null, shield: null, cape: null, charm: null } };
    if (raw.gear && typeof raw.gear === 'object'){
      if (Array.isArray(raw.gear.owned)){
        s.gear.owned = raw.gear.owned
          .filter(g => g && g.uid && NH_DATA.GEAR && NH_DATA.GEAR.item(g.baseId))
          .map(g => ({ uid: String(g.uid), baseId: g.baseId, lv: NH.Util.safeInt(g.lv, 1, 1, 99), dye: (NH_DATA.WEAPON && NH_DATA.WEAPON.dyeById) ? NH_DATA.WEAPON.dyeById(g.dye).id : 'base' }));
      }
      const src = raw.gear.eq && typeof raw.gear.eq === 'object' ? raw.gear.eq : {};
      for (const slot in s.gear.eq){
        const uid = src[slot];
        if (uid && s.gear.owned.some(g => g.uid === uid)) s.gear.eq[slot] = uid;
      }
    }
    /* 9-4차: 땅 확장 상태 검증 */
    s.land = { unlocked: {}, spent: {}, alchemy: 0, armor: 0, rune: 0, bread: 0 };
    if (raw.land && typeof raw.land === 'object'){
      const L = raw.land;
      if (L.unlocked && typeof L.unlocked === 'object') for (const k in L.unlocked) if (L.unlocked[k]) s.land.unlocked[k] = 1;
      if (L.spent && typeof L.spent === 'object'){
        for (const k in L.spent){
          if (!L.spent[k] || typeof L.spent[k] !== 'object') continue;
          s.land.spent[k] = {};
          for (const m in L.spent[k]) s.land.spent[k][m] = NH.Util.safeInt(L.spent[k][m], 0, 0, 9999);
        }
      }
      s.land.alchemy = NH.Util.safeInt(L.alchemy, 0, 0, 10);
      s.land.armor = NH.Util.safeInt(L.armor, 0, 0, 10);
      s.land.rune = NH.Util.safeInt(L.rune, 0, 0, 8);
      s.land.bread = NH.Util.safeInt(L.bread, 0, 0, 5);
    }
    /* 8차: 펫 검증 + 9-8차 알 10종 */
    s.pets = { owned: [], active: [], eggs: {} };
    const validPets = ['dragon', 'chick', 'slime'].concat((NH_DATA.CAT_PETS || []).map(p => p.id));
    if (raw.pets && typeof raw.pets === 'object'){
      if (Array.isArray(raw.pets.owned)) s.pets.owned = raw.pets.owned.filter(x => validPets.indexOf(x) >= 0);
      if (Array.isArray(raw.pets.active)) s.pets.active = raw.pets.active.filter(x => s.pets.owned.indexOf(x) >= 0).slice(0, 2);
      if (raw.pets.eggs && typeof raw.pets.eggs === 'object'){
        for (const k in raw.pets.eggs){
          if (!NH_DATA.PET_EGG_BY_ID || !NH_DATA.PET_EGG_BY_ID[k]) continue;
          const n = NH.Util.safeInt(raw.pets.eggs[k], 0, 0, 9999);
          if (n > 0) s.pets.eggs[k] = n;
        }
      }
    }
    /* 9-8차: 수집 도감 */
    s.dex = { pets: {}, monsters: {}, mats: {} };
    if (raw.dex && typeof raw.dex === 'object'){
      for (const cat of ['pets', 'monsters', 'mats']){
        if (raw.dex[cat] && typeof raw.dex[cat] === 'object'){
          for (const k in raw.dex[cat]) if (raw.dex[cat][k]) s.dex[cat][k] = 1;
        }
      }
    }
    /* 11차 배치 D: 장신구 · 미용실 스킨 검증 */
    const A35 = NH_DATA.ACC;
    s.b35 = { acc: { owned: [], eq: { ring: null, necklace: null, cloak: null, charm: null } }, shopBought: {}, salon: { owned: { fur: [], eyes: [], hat: [], cape: [] }, sel: { fur: 'cream', eyes: 'round', hat: 'none', cape: 'none' } }, chain: { count: 0, last: '' }, jd: { count: 0 } };
    if (raw.b35 && typeof raw.b35 === 'object'){
      const R = raw.b35;
      if (R.acc && Array.isArray(R.acc.owned)){
        const seenUid = {};
        s.b35.acc.owned = R.acc.owned.filter(a => a && a.uid && A35 && A35.byId(a.baseId) && !seenUid[a.uid]).map(a => { seenUid[a.uid] = 1; return { uid: String(a.uid), baseId: a.baseId, lv: NH.Util.safeInt(a.lv, 1, 1, 99) }; });
      }
      if (R.acc && R.acc.eq && typeof R.acc.eq === 'object'){
        for (const sl of A35.SLOTS){
          const uid = R.acc.eq[sl.id];
          if (uid && s.b35.acc.owned.some(a => a.uid === uid)) s.b35.acc.eq[sl.id] = uid;
        }
      }
      if (R.shopBought && typeof R.shopBought === 'object') for (const k in R.shopBought) if (R.shopBought[k]) s.b35.shopBought[k] = 1;
      if (R.salon && typeof R.salon === 'object'){
        for (const k of ['fur', 'eyes', 'hat', 'cape']){
          if (Array.isArray(R.salon.owned && R.salon.owned[k])) s.b35.salon.owned[k] = R.salon.owned[k].filter(x => typeof x === 'string');
          if (R.salon.sel && typeof R.salon.sel[k] === 'string') s.b35.salon.sel[k] = R.salon.sel[k];
        }
      }
      if (R.chain && typeof R.chain === 'object'){
        s.b35.chain.count = NH.Util.safeInt(R.chain.count, 0, 0, 99999999);
        s.b35.chain.last = typeof R.chain.last === 'string' ? R.chain.last : '';
      }
      if (R.jd && typeof R.jd === 'object') s.b35.jd.count = NH.Util.safeInt(R.jd.count, 0, 0, 99999999);
    }
    /* 이전 세이브의 도감 항목(무기)은 이미 s.codex 로 복원된다 */
    /* 9-8차: 보유 펫·무기는 도감에도 자동 등록 */
    for (const id of s.pets.owned) if (!s.dex.pets[id]) s.dex.pets[id] = 1;
    return s;
  },

  offlineReward(s){
    /* 9-13차: 오프라인/방치 보상 정산 규칙 (3분 미만 생략 · 12h/18h · 원목 60/h · 재화 120/h) */
    if (NH.P913 && NH.P913.computeOffline) return NH.P913.computeOffline(s);
    const now = Date.now();
    const elapsed = Math.max(0, (now - (s.lastSave || now)) / 1000);
    s.lastSave = now;
    if (elapsed < 120) return null;
    const mins = Math.min(240, elapsed / 60);
    const gold = Math.floor(mins * 22);
    const xp = Math.floor(mins * 16);
    return { mins: Math.floor(mins), gold, xp };
  },

  applySettings(){
    const s = this.state;
    NH.FX.daeDamage = s.dmgNumbers !== false;
    NH.World.shakeEnabled = s.shake !== false;
    /* 10차: 음소거는 마스터 게인까지 함께 반영 */
    if (NH.Audio && NH.Audio.setMuted) NH.Audio.setMuted(!!s.muted); else NH.Audio.muted = !!s.muted;
    NH.Input.autoHunt = s.autoHunt !== false;
  },

  save(reason){
    if (!this.state) return false;
    this.state.lastSave = Date.now();
    return NH.Save.write(this.state, reason || 'auto');
  },

  /* 10차: 중요 이벤트(구매/장착/강화/건설/가방 정산/보물상자/오프라인/튜토리얼 스킵) 즉시 저장
   *  - 5초 자동 저장과 별개로, 이벤트 직후 무조건 디스크에 내려놓는다.
   *  - 다중 탭 방어는 NH.Save.write가 판단(다른 탭의 최신 세이브를 덮지 않음). */
  flush(reason){
    return this.save(reason || 'flush');
  },
  saveStats(){ return NH.Save.status_all(); },

  /* ================= 파생 능력치 ================= */
  traitSum(stat){
    let v = 0;
    for (const t of this.state.traits) if (t.statType === stat) v += t.value;
    return v;
  },
  relicEffect(key){
    let v = 0;
    for (const id of this.state.relics){
      for (const zone in NH_DATA.RELICS){
        const r = NH_DATA.RELICS[zone].find(x => x.id === id);
        if (r && r.effect[key] != null) v += r.effect[key];
      }
    }
    return v;
  },
  petActive(i){ return this.state.buildings.altar > i; },
  petSum(key){
    let v = 0;
    for (let i = 0; i < NH_DATA.PETS.length; i++){
      if (this.petActive(i)) v += NH_DATA.PETS[i][key] || 0;
    }
    return v;
  },
  codexBonus(){ return this.state.codex.length * 0.01; },
  /* 9-8차: 수집 도감 영구 보너스 */
  dexBonus(){ return (NH.Codex && NH.Codex.bonus) ? NH.Codex.bonus() : { atkPct:0, hpPct:0, goldPct:0 }; },
  synergyBonus(){ return (NH.Synergy && NH.Synergy.bonus) ? NH.Synergy.bonus() : { aspd:0, crit:0, lifesteal:0, moveSpeed:0, atkPct:0 }; },
  baseAtk(){ return 10 + 4 * (this.state.level - 1); },
  /* 7차: 던전 버프 배율 (던전 안에서만 적용) */
  dungeonBuff(kind){
    const D = NH.Dungeon;
    return (D && D.active && D.buffs && D.buffs[kind]) ? D.buffs[kind] : 1;
  },
  /* 9-9차: 구역 버프 신단 보너스 (45초 · 종류별 1개) */
  shrine(kind){
    const W = NH.World;
    if (!W || !W.shrineBonus) return 0;
    return W.shrineBonus()[kind] || 0;
  },
  attackPower(){
    const base = this.baseAtk();
    const mastery = 0.08 * (this.state.stats.atk - 1);
    const traitAtk = this.traitSum('atk');
    const statue = (this.state.landmarks && this.state.landmarks.statue) ? 0.08 : 0;
    const landAtk = this.state.land ? (this.state.land.alchemy || 0) * 0.015 : 0;
    const breadBuff = (NH.Hero && NH.Hero.buffT > 0) ? 0.10 : 0;
    const global = 0.06 * this.state.buildings.forge + 0.05 * this.state.buildings.altar + this.codexBonus() + this.relicEffect('dmg') + statue + landAtk + breadBuff;
    const gearAtk = (NH.Gear && NH.Gear.atkPct) ? NH.Gear.atkPct() : 0;
    const petAtk = (NH.Pets && NH.Pets.bonus) ? (NH.Pets.bonus().atkMul - 1) : 0;
    const dexAtk = this.dexBonus().atkPct || 0;
    const synAtk = this.synergyBonus().atkPct || 0;
    /* 11차 D: 장신구 · 세트 · 저스트 회피 반격 버프 */
    const accAtk = (NH.P935 && NH.P935.atkBonus) ? NH.P935.atkBonus() : 0;
    /* 9-10차: 마따따비 츄르 — 25초 공격력 +15% */
    const churu = (NH.Nyang910 && NH.Nyang910.buffActive && NH.Nyang910.buffActive('churu')) ? 1.15 : 1;
    return base * (1 + mastery + traitAtk + global + gearAtk + petAtk + dexAtk + synAtk + accAtk) * this.dungeonBuff('atk') * (1 + this.shrine('atk')) * churu;
  },
  maxHp(){
    const s = this.state.stats.hp;
    const base = (100 + 22 * (s - 1)) * (1 + 0.06 * (s - 1));
    const gearHp = (NH.Gear && NH.Gear.hpFlat) ? NH.Gear.hpFlat() : 0;
    const petHp = (NH.Pets && NH.Pets.bonus) ? NH.Pets.bonus().hpMul : 1;
    const armorUp = this.state.land ? 1 + (this.state.land.armor || 0) * 0.025 : 1;
    const dexHp = 1 + (this.dexBonus().hpPct || 0);
    return Math.round((base * (1 + this.traitSum('hp') * 0 + this.relicEffect('hpPct') + this.traitSum('hp')) + gearHp) * petHp * armorUp * dexHp);
  },
  aspdMul(){
    const runeSpd = this.state.land ? (this.state.land.rune || 0) * 0.02 : 0;
    const petAspd = (NH.Pets && NH.Pets.bonus) ? (NH.Pets.bonus().aspd || 0) : 0;
    const syn = this.synergyBonus().aspd || 0;
    const v = 1 + 0.04 * (this.state.stats.aspd - 1) + this.traitSum('aspd') + this.relicEffect('aspd') + this.petSum('atk') * 0.8 + runeSpd + petAspd + syn;
    /* 9-10차: 캣닢 젤리 캔디 — 채집/공격 리듬 +10% */
    const candy = (NH.Nyang910 && NH.Nyang910.buffActive && NH.Nyang910.buffActive('candy')) ? 1.10 : 1;
    /* 9-11차: 베이커리 발판 리듬 버프 +12% */
    const rhythm = (NH.Nyang911 && NH.Nyang911.buffActive && NH.Nyang911.buffActive()) ? 1.12 : 1;
    /* 11차 D: 붉은 냥이 광전사 4세트(HP 50% 미만) 공속 증가 */
    const accAspd = (NH.P935 && NH.P935.aspdBonus) ? NH.P935.aspdBonus() : 0;
    return Math.min(3.4, v + accAspd) * this.dungeonBuff('aspd') * candy * rhythm;
  },
  critChance(){
    const dg = (NH.Dungeon && NH.Dungeon.active) ? NH.Dungeon.critBonus() : 0;
    const runeCrit = this.state.land ? (this.state.land.rune || 0) * 0.006 : 0;
    const petCrit = (NH.Pets && NH.Pets.bonus) ? (NH.Pets.bonus().crit || 0) : 0;
    const synCrit = this.synergyBonus().crit || 0;
    const accCrit = (NH.P935 && NH.P935.accStat) ? NH.P935.accStat('crit') : 0;
    return Math.min(1, 0.05 + 0.02 * (this.state.stats.crit - 1) + this.traitSum('crit') + dg + runeCrit + petCrit + synCrit + this.shrine('crit') + accCrit);
  },
  critMult(){
    const accCd = (NH.P935 && NH.P935.accStat) ? NH.P935.accStat('critDmg') / 100 : 0;
    return 1.6 + 0.08 * (this.state.stats.critDmg - 1) + this.traitSum('critDmg') + accCd;
  },
  lifesteal(){
    const petLs = (NH.Pets && NH.Pets.bonus) ? (NH.Pets.bonus().lifesteal || 0) : 0;
    const synLs = this.synergyBonus().lifesteal || 0;
    const accLs = (NH.P935 && NH.P935.accStat) ? NH.P935.accStat('lifesteal') / 100 : 0;
    return Math.min(0.35, 0.01 * (this.state.stats.lifesteal - 1) + this.traitSum('lifesteal') + this.relicEffect('lifesteal') + petLs + synLs + accLs);
  },
  moveSpeedMul(){
    const v = 1 + 0.03 * (this.state.stats.speed - 1) + this.traitSum('moveSpeed') + this.relicEffect('moveSpeed');
    const pet = (NH.Pets && NH.Pets.bonus) ? NH.Pets.bonus().moveMul : 1;
    const synMove = 1 + (this.synergyBonus().moveSpeed || 0);
    /* 9-10차: 캣닢 젤리 캔디 — 25초 이동속도 +18% */
    const candy = (NH.Nyang910 && NH.Nyang910.buffActive && NH.Nyang910.buffActive('candy')) ? 1.18 : 1;
    /* 9-11차: 베이커리 발판 리듬 버프 이동 +10% */
    const rhythm = (NH.Nyang911 && NH.Nyang911.buffActive && NH.Nyang911.buffActive()) ? 1.10 : 1;
    /* 9-13차: 설탕 별사탕(퀵슬롯) 이동 +12% */
    const star = (NH.P913 && NH.P913.starMul) ? NH.P913.starMul() : 1;
    const accMove = 1 + ((NH.P935 && NH.P935.accStat) ? NH.P935.accStat('moveSpeed') / 100 : 0);
    return Math.min(2.6, v) * this.dungeonBuff('move') * pet * synMove * (1 + this.shrine('move')) * candy * rhythm * star * accMove;
  },
  bagCap(){
    /* 9-13차: 기본 100칸 · 업그레이드당 +50 (100 → 150 → 200 → 250) */
    if (NH.P913 && NH.P913.bagCap) return NH.P913.bagCap();
    return Math.round(20 + 2 * (this.state.stats.bag - 1) + 4 * this.state.buildings.warehouse + this.traitSum('bag') + this.relicEffect('bag') + this.petSum('bag'));
  },
  magnetRange(){
    const accM = (NH.P935 && NH.P935.accStat) ? NH.P935.accStat('magnet') : 0;
    return 3.2 + 0.4 * (this.state.stats.magnet - 1) + 0.6 * this.state.buildings.warehouse + this.traitSum('magnet') + this.relicEffect('magnet') + this.petSum('magnet') + accM;
  },
  goldMul(){
    const petGold = (NH.Pets && NH.Pets.bonus) ? NH.Pets.bonus().goldMul : 1;
    const accGold = 1 + ((NH.P935 && NH.P935.accStat) ? NH.P935.accStat('gold') / 100 : 0);
    return (1 + 0.04 * (this.state.stats.gold - 1) + this.traitSum('gold') + (this.dexBonus().goldPct || 0)) * petGold * accGold;
  },
  xpMul(){
    const buff = this.state.buffUntil && Date.now() / 1000 < this.state.buffUntil ? 2 : 1;
    return (1 + this.traitSum('xp')) * buff;
  },
  doubleChance(){ return Math.min(0.75, 0.06 + this.traitSum('double') + this.relicEffect('double')); },
  tripleChance(){ return Math.min(0.35, 0.02 + this.traitSum('double') * 0.3); },
  damageReduction(){
    /* 11차 D: 장신구 피해 감소 */
    const acc = (NH.P935 && NH.P935.accStat) ? NH.P935.accStat('reduce') / 100 : 0;
    return Math.min(0.4, acc);
  },
  dashCooldown(){
    const accDash = (NH.P935 && NH.P935.accStat) ? NH.P935.accStat('dashCd') / 100 : 0;
    return 3.5 * (1 - Math.min(0.5, this.relicEffect('dashCd') + accDash));
  },
  weaponDps(w){ return this.WP.dps(w); },
  cp(){
    let wpn = 0;
    for (const uid of this.state.equipped){
      const w = this.weaponByUid(uid);
      if (w) wpn += this.WP.dps(w);
    }
    return Math.round(wpn * 14 + this.attackPower() * 6 + this.maxHp() * 0.5 + this.critChance() * 200 + this.lifesteal() * 800);
  },

  rollDamage(w){
    const crit = Math.random() < this.critChance();
    const base = this.attackPower() * this.WP.damage(w);
    const dmg = base * (crit ? this.critMult() : 1);
    const r = Math.random();
    let hits = 1;
    const tri = this.tripleChance();
    if (r < tri) hits = 3;
    else if (r < tri + this.doubleChance()) hits = 2;
    return { dmg, crit, hits };
  },

  /* ================= 재화 ================= */
  addGold(v, silent){
    this.state.gold += v;
    if (!silent) NH.UI.updateWallet();
    NH.UI.updateWallet();
  },
  addGems(v){ this.state.gems += v; NH.UI.updateWallet(); },
  addBlue(v){ this.state.blue += v; NH.UI.updateWallet(); },
  addXp(v){
    const s = this.state;
    s.xp += v;
    let leveled = 0;
    while (s.xp >= NH_DATA.CURVE.xpReq(s.level)){
      s.xp -= NH_DATA.CURVE.xpReq(s.level);
      s.level++;
      leveled++;
      if (leveled > 30) break;
    }
    if (leveled){
      NH.Audio.levelUp();
      NH.Hero.maxHp = this.maxHp();
      NH.Hero.hp = Math.min(NH.Hero.maxHp, NH.Hero.hp + NH.Hero.maxHp * 0.35);
      NH.Hero.levelUpFx();
      NH.UI.toast('⭐ 레벨 업! Lv.' + s.level + '  (CP ' + NH.Util.fmt(this.cp()) + ')', 'gold');
      NH.Progress.questEvent('level', leveled);
    }
    NH.UI.updateBars();
    return leveled;
  },
  addResource(type, v){
    const s = this.state;
    if (type === 'wood'){ s.wood += v; s.counters.wood += v; this.questEvent('wood', v); }
    else if (type === 'ore'){ s.ore += v; s.counters.ore += v; this.questEvent('ore', v); }
    else if (type === 'apple'){ s.apple = (s.apple || 0) + v; }
    else if (type === 'stone'){ s.stone = (s.stone || 0) + v; }
    else if (type === 'hardwood'){ s.hardwood = (s.hardwood || 0) + v; s.counters.wood += v; this.questEvent('wood', v); }
    else if (type === 'coconut'){ s.coconut = (s.coconut || 0) + v; }
    else if (type === 'wheat'){ s.wheat = (s.wheat || 0) + v; }
    else if (type === 'bread'){ s.bread = (s.bread || 0) + v; }
    else s.gold += v;
    NH.UI.updateWallet();
  },

  /* ================= 6-2차: 가공·전리품 재료 (무한 적재) ================= */
  matCount(type){
    if (!this.state) return 0;
    const s = this.state;
    /* 기존 자원 필드와 이름이 같은 재료는 그 필드를 쓴다 (wood/stone/ore/wheat 등) */
    if (s[type] != null && typeof s[type] === 'number') return s[type];
    return (s.mats && s.mats[type]) || 0;
  },
  addMat(type, v){
    if (!this.state) return;
    const s = this.state;
    s.mats = s.mats || {};
    s.mats[type] = (s.mats[type] || 0) + v;
    if (NH.Codex) NH.Codex.registerMat(type);
    NH.UI.updateWallet();
    return s.mats[type];
  },
  takeMat(type, v){
    const s = this.state;
    let need = v;
    if (s[type] != null && typeof s[type] === 'number'){
      const take = Math.min(need, s[type]);
      s[type] -= take; need -= take;
    }
    if (need > 0 && s.mats && s.mats[type]){
      const take = Math.min(need, s.mats[type]);
      s.mats[type] -= take; need -= take;
      if (s.mats[type] <= 0) delete s.mats[type];
    }
    NH.UI.updateWallet();
    return need === 0;
  },
  /* 도구 레벨 (채집 속도·보너스 확률) */
  toolLevel(kind){ return (this.state.tools && this.state.tools[kind]) || 1; },
  toolGatherMul(kind){
    const lv = this.toolLevel(kind);
    return 1 + (lv - 1) * 0.12;       /* Lv.10 → 2.08배 빠른 채집 */
  },
  toolBonus(kind){
    return Math.min(0.6, (this.toolLevel(kind) - 1) * 0.07);   /* 보너스 드롭 확률 */
  },
  toolCost(kind){
    const lv = this.toolLevel(kind);
    const base = kind === 'axe' ? { gold: 260, wood: 0, stone: 0 } : kind === 'pickaxe' ? { gold: 320, stone: 4, wood: 0 } : { gold: 300, wheat: 6, wood: 0 };
    return { gold: Math.round(base.gold * Math.pow(1.55, lv - 1)), wood: Math.round((base.wood || 0) * lv), stone: Math.round((base.stone || 0) * lv), wheat: Math.round((base.wheat || 0) * lv) };
  },
  upgradeTool(kind){
    const s = this.state;
    s.tools = s.tools || { axe: 1, pickaxe: 1, scythe: 1 };
    const lv = s.tools[kind] || 1;
    if (lv >= 10){ NH.Audio.error(); NH.UI.toast('이미 최고 레벨입니다', 'warn'); return false; }
    const c = this.toolCost(kind);
    if (s.gold < c.gold || (c.stone && (s.stone || 0) < c.stone) || (c.wheat && (s.wheat || 0) < c.wheat)){
      NH.Audio.error(); NH.UI.toast('재료가 부족합니다 (골드 ' + NH.Util.fmt(c.gold) + ')', 'warn'); return false;
    }
    s.gold -= c.gold;
    if (c.stone) s.stone -= c.stone;
    if (c.wheat) s.wheat -= c.wheat;
    s.tools[kind] = lv + 1;
    NH.Audio.buy();
    NH.UI.toast('도구 강화! ' + (kind === 'axe' ? '도끼' : kind === 'pickaxe' ? '곡괭이' : '낫') + ' Lv.' + s.tools[kind], 'good');
    NH.UI.updateWallet(); NH.UI.updateAll();
    this.save();
    return true;
  },

  /* ================= 능력치 강화 ================= */
  statCost(id, lv){
    const def = NH_DATA.STATS.find(s => s.id === id);
    const base = def.base;
    return NH_DATA.CURVE.statCost(base, lv);
  },
  buyStat(id, times, maxMode){
    const s = this.state;
    const def = NH_DATA.STATS.find(x => x.id === id);
    let count = 0, spent = 0;
    const limit = maxMode ? 500 : (times || 1);
    for (let i = 0; i < limit; i++){
      const lv = s.stats[id];
      if (lv >= def.cap) break;
      const cost = this.statCost(id, lv);
      if (s.gold < cost) break;
      s.gold -= cost; spent += cost;
      s.stats[id] = lv + 1;
      count++;
    }
    if (count > 0){
      NH.Hero.maxHp = this.maxHp();
      NH.Audio.buy();
      NH.UI.toast('⚔️ ' + def.name + ' +' + count + '  (CP ' + NH.Util.fmt(this.cp()) + ')', 'good');
      NH.UI.updateWallet(); NH.UI.updateBars();
      this.flush('stat-buy');
    } else {
      NH.Audio.error();
      NH.UI.toast('골드가 부족합니다', 'warn');
    }
    return count;
  },

  /* ================= 무기 ================= */
  weaponByUid(uid){ return this.state.weapons.find(w => w.uid === uid) || null; },
  equippedWeapons(){ return this.state.equipped.map(uid => this.weaponByUid(uid)).filter(Boolean); },
  ownedFamilies(){ return this.state.weapons.map(w => w.baseId); },

  addWeapon(baseId, grade, silent){
    baseId = this.WP.migrateId(baseId);
    const w = { uid: NH.Util.uuid(), baseId, grade, level: 1, dye: 'base', investedGold: 0, investedBlueStones: 0 };
    this.state.weapons.push(w);
    /* 신규 도감 보너스 */
    if (this.state.codex.indexOf(baseId) < 0){
      this.state.codex.push(baseId);
      if (!silent) NH.UI.toast('📖 도감 등록! ' + this.WP.familyById(baseId).name + ' → 공격력 +1% (영구)', 'gold');
    }
    /* 빈 슬롯 자동 장착: 빈 칸이 있고, 기존 최약체보다 강할 때만 */
    const slot = this.state.equipped.indexOf(null);
    const equipped = this.equippedWeapons();
    let weakest = null;
    for (const e of equipped) if (!weakest || this.WP.dps(e) < this.WP.dps(weakest)) weakest = e;
    if (slot >= 0 && equipped.length < 2){
      this.state.equipped[slot] = w.uid;
      NH.Hero.refreshWeapons(true);
    }
    return w;
  },

  equipWeapon(uid, slot){
    const w = this.weaponByUid(uid);
    if (!w) return false;
    const s = this.state;
    const target = slot == null ? -1 : slot;
    if (target >= 0){
      /* 같은 무기가 다른 슬롯에 있으면 교환 */
      const other = s.equipped.indexOf(uid);
      if (other >= 0 && other !== target) s.equipped[other] = s.equipped[target];
      s.equipped[target] = uid;
    } else {
      const empty = s.equipped.indexOf(null);
      if (empty < 0) { NH.UI.toast('슬롯이 가득 찼어요. 하나를 해제하세요', 'warn'); return false; }
      s.equipped[empty] = uid;
    }
    const before = this.cp();
    NH.Hero.refreshWeapons(true);
    NH.Hero.maxHp = this.maxHp();
    NH.UI.toast('🗡️ ' + this.WP.displayName(w) + ' 장착  (CP ' + NH.Util.fmt(before) + ' → ' + NH.Util.fmt(this.cp()) + ')', 'good');
    NH.UI.updateAll();
    this.flush('equip');
    return true;
  },
  unequipSlot(slot){
    const s = this.state;
    if (s.equipped.filter(Boolean).length <= 1){
      NH.UI.toast('최소 1개 무기는 장착해야 해요', 'warn');
      return false;
    }
    s.equipped[slot] = null;
    NH.Hero.refreshWeapons(true);
    NH.UI.updateAll();
    this.save();
    return true;
  },
  autoEquip(){
    const s = this.state;
    const sorted = s.weapons.slice().sort((a, b) => this.WP.dps(b) - this.WP.dps(a));
    s.equipped = [null, null, null, null, null, null];
    sorted.slice(0, 6).forEach((w, i) => { s.equipped[i] = w.uid; });
    NH.Hero.refreshWeapons(true);
    NH.Audio.buy();
    NH.UI.toast('✨ 최적 장착 완료!  CP ' + NH.Util.fmt(this.cp()), 'gold');
    NH.UI.updateAll();
    this.save();
  },
  upgradeWeapon(uid){
    const w = this.weaponByUid(uid);
    if (!w) return;
    const cost = this.WP.upgradeCost(w);
    /* 9-10차: 5강 이상은 대장간 단조 시설(3단계) 해금 + 강화당 목판 2개 */
    const target = w.level + 1;
    const needPlank = NH.Nyang910 && NH.Nyang910.plankForEnhance ? NH.Nyang910.plankForEnhance(target) : 0;
    if (needPlank > 0){
      if (!NH.Nyang910.unlocked('forge2')){
        NH.Audio.error(); NH.UI.toast('5강 이상 강화는 대장간 단조 시설 해금이 필요합니다 (목판 20 · 3단계)', 'warn'); return;
      }
      const have = NH.Progress.matCount('plank') || 0;
      if (have < needPlank){
        NH.Audio.error(); NH.UI.toast('목판이 ' + (needPlank - have) + '개 부족합니다 (필요 ' + needPlank + '장 · 제재소에서 제작)', 'warn'); return;
      }
    }
    if (this.state.gold < cost.gold || this.state.blue < cost.blue){
      NH.Audio.error(); NH.UI.toast('골드/강화석이 부족합니다', 'warn'); return;
    }
    if (needPlank > 0) NH.Progress.takeMat('plank', needPlank);
    this.state.gold -= cost.gold;
    this.state.blue -= cost.blue;
    w.level++;
    w.investedGold += cost.gold;
    w.investedBlueStones += cost.blue;
    NH.Hero.refreshWeapons(true);
    /* 10차: 강화 성공 팡파르 */
    NH.Audio.fanfare('forge');
    NH.UI.toast('🗡️ ' + this.WP.displayName(w) + ' Lv.' + w.level + '  (CP ' + NH.Util.fmt(this.cp()) + ')', 'good');
    NH.UI.updateAll();
    this.flush('enhance');
  },
  /* 9-8차: 무기 염색 (5색 컬러 스와치) — 즉시 3D 반영 + 저장 */
  setWeaponDye(uid, dyeId){
    const w = this.weaponByUid(uid);
    if (!w) return false;
    const dye = this.WP.dyeById(dyeId);
    if (w.dye === dye.id) return false;
    /* 9-10차: 염색은 제재대 확장(2단계) + 목판 2장 */
    const needPlank = (NH.Nyang910 && NH.Nyang910.plankForDye) ? NH.Nyang910.plankForDye() : 0;
    if (needPlank > 0 && (w.dye || 'base') === 'base' && dye.id !== 'base'){
      if (!NH.Nyang910.unlocked('saw2')){
        NH.Audio.error(); NH.UI.toast('염색은 제재대 확장 해금이 필요합니다 (목판 10 · 2단계)', 'warn'); return false;
      }
      const have = NH.Progress.matCount('plank') || 0;
      if (have < needPlank){
        NH.Audio.error(); NH.UI.toast('목판이 ' + (needPlank - have) + '개 부족합니다 (염색 1회 ' + needPlank + '장)', 'warn'); return false;
      }
      NH.Progress.takeMat('plank', needPlank);
    }
    w.dye = dye.id;
    try { NH.Hero.refreshWeapons(false); } catch (e){}
    NH.Audio.buy();
    NH.UI.toast('🎨 ' + this.WP.displayName(w) + ' · ' + dye.name + ' 염색', 'good');
    NH.UI.updateAll();
    this.save();
    return true;
  },

  /* 무손실 분해: Lv.1 + 100% 재화 환급 */
  downgradeWeapon(uid){
    const w = this.weaponByUid(uid);
    if (!w) return;
    const gold = Math.floor(w.investedGold), blue = Math.floor(w.investedBlueStones);
    w.level = 1; w.investedGold = 0; w.investedBlueStones = 0;
    this.state.gold += gold; this.state.blue += blue;
    NH.Hero.refreshWeapons(true);
    NH.Audio.buy();
    NH.UI.toast('♻️ 분해 완료: Lv.1로 초기화 · 🪙+' + gold + ' 🔷+' + blue + ' 100% 환급', 'good');
    NH.UI.updateAll();
    this.save();
  },
  disenchantWeapon(uid){
    const w = this.weaponByUid(uid);
    if (!w) return;
    if (this.state.equipped.indexOf(uid) >= 0){
      NH.UI.toast('장착 중인 무기는 분해할 수 없어요', 'warn'); return;
    }
    if (this.state.weapons.filter(x => x.uid !== uid).length < 1){
      NH.UI.toast('마지막 무기는 분해할 수 없어요', 'warn'); return;
    }
    const refund = Math.floor(30 * (1 + this.WP.GRADES.findIndex(g => g.id === w.grade) * 0.6) + w.investedGold);
    this.state.weapons = this.state.weapons.filter(x => x.uid !== uid);
    this.state.gold += refund;
    NH.UI.toast('🗑️ 분해: 🪙+' + refund, 'good');
    NH.UI.updateAll(); this.save();
  },
  /* 3개 합성 → 다음 등급 */
  mergeCandidates(){
    const groups = {};
    for (const w of this.state.weapons){
      if (this.state.equipped.indexOf(w.uid) >= 0) continue;
      const key = w.baseId + '|' + w.grade;
      (groups[key] = groups[key] || []).push(w);
    }
    const out = [];
    for (const k in groups){
      if (groups[k].length >= this.WP.MERGE_COUNT){
        const arr = groups[k];
        const gi = this.WP.GRADES.findIndex(g => g.id === arr[0].grade);
        if (gi >= this.WP.GRADES.length - 1) continue;
        out.push({ baseId: arr[0].baseId, grade: arr[0].grade, from: gi, to: this.WP.GRADES[gi + 1].id, items: arr });
      }
    }
    return out;
  },
  mergeAll(){
    let merged = 0, results = [];
    let guard = 0;
    while (guard++ < 30){
      const cands = this.mergeCandidates();
      if (!cands.length) break;
      const c = cands[0];
      const take = c.items.slice(0, 3);
      const uids = take.map(t => t.uid);
      this.state.weapons = this.state.weapons.filter(w => uids.indexOf(w.uid) < 0);
      const gold = take.reduce((a, b) => a + b.investedGold, 0);
      const blue = take.reduce((a, b) => a + b.investedBlueStones, 0);
      const nw = { uid: NH.Util.uuid(), baseId: c.baseId, grade: c.to, level: 1, investedGold: gold, investedBlueStones: blue };
      this.state.weapons.push(nw);
      results.push(nw);
      merged++;
      this.state.counters.merge++;
      this.questEvent('merge', 1);
    }
    if (merged){
      NH.Hero.refreshWeapons();
      NH.Audio.levelUp();
      NH.UI.toast('🔮 합성 성공 ×' + merged + ' → ' + results.map(r => this.WP.displayName(r)).join(', '), 'gold');
      NH.UI.updateAll(); this.save();
    } else {
      NH.Audio.error(); NH.UI.toast('합성할 3개 세트가 없어요 (장착 무기는 제외)', 'warn');
    }
    return merged;
  },

  /* 9-7차: 미장착 무기를 장착했을 때의 승강 비교 (빈 슬롯 → 가장 약한 장착 무기와 교체 가정) */
  compareWeapon(w){
    const s = this.state;
    if (!w) return null;
    if (s.equipped.indexOf(w.uid) >= 0) return { self: true };
    const empty = s.equipped.indexOf(null);
    let target = empty, cur = null;
    if (target < 0){
      let wi = 0, wd = Infinity;
      s.equipped.forEach((uid, i) => {
        const x = this.weaponByUid(uid);
        if (!x) return;
        const d = this.WP.dps(x);
        if (d < wd){ wd = d; wi = i; }
      });
      target = wi;
      cur = this.weaponByUid(s.equipped[wi]);
    }
    const before = this.cp();
    const bak = s.equipped[target];
    s.equipped[target] = w.uid;
    const after = this.cp();
    s.equipped[target] = bak;
    return {
      self: false, slot: target, empty: empty >= 0, cur,
      dCp: Math.round(after - before),
      dDps: this.WP.dps(w) - (cur ? this.WP.dps(cur) : 0),
      dAtk: this.WP.damage(w) - (cur ? this.WP.damage(cur) : 0),
      dInterval: (cur ? this.WP.interval(cur) : 0) - this.WP.interval(w)
    };
  },

  /* 9-7차: 지정 등급 이하 중복·하위 무기 일괄 분해 (장착·패밀리별 최고 무기는 보존) */
  weaponBulkCandidates(maxGradeIdx){
    const s = this.state;
    const keep = {};
    for (const uid of s.equipped) if (uid) keep[uid] = 1;
    /* 패밀리별 최고 DPS 1자루는 남긴다(도감·외형 수집 보전) */
    const bestUid = {};
    for (const w of s.weapons){
      const d = this.WP.dps(w);
      if (!bestUid[w.baseId] || d > bestUid[w.baseId].d) bestUid[w.baseId] = { uid: w.uid, d };
    }
    for (const k in bestUid) keep[bestUid[k].uid] = 1;
    const gi = w => this.WP.GRADES.findIndex(g => g.id === w.grade);
    return s.weapons.filter(w => !keep[w.uid] && gi(w) <= maxGradeIdx);
  },
  weaponBulkPlan(maxGradeIdx){
    const list = this.weaponBulkCandidates(maxGradeIdx);
    let gold = 0, blue = 0;
    for (const w of list){
      const gi = this.WP.GRADES.findIndex(g => g.id === w.grade);
      gold += Math.floor(30 * (1 + gi * 0.6) + (w.investedGold || 0));
      blue += Math.floor(1 + gi * 0.5 + (w.investedBlueStones || 0));
    }
    return { count: list.length, gold, blue, items: list };
  },
  weaponBulkDisenchant(maxGradeIdx){
    const plan = this.weaponBulkPlan(maxGradeIdx);
    if (!plan.count) return plan;
    const uidSet = {};
    for (const w of plan.items) uidSet[w.uid] = 1;
    this.state.weapons = this.state.weapons.filter(w => !uidSet[w.uid]);
    this.state.gold += plan.gold;
    this.state.blue += plan.blue;
    NH.Hero.refreshWeapons();
    NH.UI.updateAll();
    this.save();
    return plan;
  },

  /* ================= 가챠 (천장 70) ================= */
  pull(n){
    const s = this.state;
    const G = NH_DATA.GACHA;
    const isFree = n === 1 && s.freePullDay !== this.todayKey();
    const cost = n === 10 ? G.COST10 : G.COST1;
    if (!isFree && s.gems < cost){
      NH.Audio.error();
      NH.UI.toast('보석이 부족합니다 (필요 💎' + cost + ')', 'warn');
      return null;
    }
    if (isFree) s.freePullDay = this.todayKey();
    else s.gems -= cost;
    const results = [];
    for (let i = 0; i < n; i++){
      s.pulls++;
      s.pity++;
      s.counters.pull++;
      let grade;
      if (s.pity >= G.PITY){
        const pool = [this.WP.GRADES[4], this.WP.GRADES[5], this.WP.GRADES[6], this.WP.GRADES[7]];
        grade = NH.Util.weighted(pool.map(g => ({ g, w: g.weight + 5 }))).g.id;
        s.pity = 0;
      } else {
        grade = NH.Util.weighted(this.WP.GRADES.map(g => ({ g, w: g.weight }))).g.id;
        if (grade === 'LEGENDARY' || grade === 'ANCIENT' || grade === 'MYTHIC' || grade === 'EXOTIC') s.pity = 0;
      }
      const fam = NH.Util.pick(this.WP.FAMILIES.filter(f => !f.starter));
      const w = this.addWeapon(fam.id, grade, true);
      w.isNew = s.codex.indexOf(fam.id) < 0;
      results.push(w);
    }
    NH.Progress.questEvent('pull', n);
    NH.Progress.dailyEvent('pull', n);
    NH.Hero.refreshWeapons(true);
    NH.UI.updateWallet(); NH.UI.updateAll();
    this.flush('pull');
    return results;
  },
  todayKey(){
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  },

  /* ================= 특성 ================= */
  rerollTraits(){
    const s = this.state;
    const cost = NH_DATA.TRAITS.REROLL_COST;
    if (s.blue < cost){ NH.Audio.error(); NH.UI.toast('푸른 강화석이 부족합니다 (필요 🔷' + cost + ')', 'warn'); return; }
    s.blue -= cost;
    for (let i = 0; i < s.traits.length; i++){
      if (s.traits[i].locked) continue;
      const t = NH_DATA.TRAITS.roll(Math.random);
      s.traits[i] = { slotIndex: i, locked: false, rarity: t.rare, statType: t.stat, value: t.value };
    }
    NH.Audio.buy();
    NH.Hero.maxHp = this.maxHp();
    NH.UI.toast('✨ 특성 리롤 완료', 'good');
    NH.UI.updateAll(); this.save();
  },
  toggleTraitLock(i){
    const t = this.state.traits[i];
    if (!t) return;
    t.locked = !t.locked;
    NH.Audio.ui();
    NH.UI.updateAll(); this.save();
  },

  /* ================= 건물 ================= */
  buildingCost(id){
    const def = NH_DATA.BUILDINGS.find(b => b.id === id);
    const lv = this.state.buildings[id];
    if (lv >= def.max) return null;
    return def.costs[lv];
  },
  build(id){
    const s = this.state;
    const def = NH_DATA.BUILDINGS.find(b => b.id === id);
    const cost = this.buildingCost(id);
    if (!cost){ NH.Audio.error(); return; }
    if (s.wood < cost.wood || s.ore < (cost.ore || 0)){
      NH.Audio.error();
      NH.UI.toast('재료 부족: 🪵' + cost.wood + (cost.ore ? ' 🪨' + cost.ore : ''), 'warn');
      return;
    }
    s.wood -= cost.wood; s.ore -= (cost.ore || 0);
    s.buildings[id]++;
    NH.World.refreshBuilding(id, s.buildings[id]);
    NH.Audio.fanfare('build');
    NH.World.shake(0.12);
    NH.Hero.maxHp = this.maxHp();
    NH.UI.toast('🏗️ ' + def.name + ' Lv.' + s.buildings[id] + ' 완성! ' + def.effect, 'gold');
    this.questEvent('build', 1);
    NH.UI.updateAll(); this.flush('build');
  },
  builtCount(){ return Object.values(this.state.buildings).filter(v => v > 0).length; },
  autoDisenchantNew(){
    if (!this.state.autoDisenchant) return;
    const s = this.state;
    const keep = s.weapons.filter(w => s.equipped.indexOf(w.uid) >= 0 || (w.grade !== 'NORMAL' && w.grade !== 'FINE'));
    const removed = s.weapons.filter(w => keep.indexOf(w) < 0);
    if (!removed.length) return;
    let gold = 0;
    for (const w of removed) gold += Math.floor(30 * (1 + this.WP.GRADES.findIndex(g => g.id === w.grade) * 0.6) + w.investedGold);
    s.weapons = keep;
    s.gold += gold;
    if (gold) NH.UI.toast('🗑️ 자동 분해: 일반/고급 무기 → 🪙+' + gold, 'good');
  },

  /* ================= 퀘스트 ================= */
  quest(){ return NH_DATA.QUESTS[this.state.questIdx] || null; },
  questEvent(type, amount){
    const q = this.quest();
    if (!q) return;
    const s = this.state;
    let changed = false;
    if (type === 'boss'){
      if (q.type === 'boss' && q.target === amount){ s.questProg = 1; changed = true; }
    } else if (type === 'build'){
      if (q.type === 'build'){ s.questProg = this.builtCount(); changed = true; }
    } else if (q.type === type){
      s.questProg += amount; changed = true;
    }
    if (changed){
      this.checkQuest();
      NH.UI.updateQuest();
    }
  },
  checkQuest(){
    const q = this.quest();
    if (!q) return;
    const s = this.state;
    if (s.questProg >= q.target){
      /* 보상 */
      if (q.reward.gold) this.addGold(q.reward.gold);
      if (q.reward.gems) this.addGems(q.reward.gems);
      if (q.reward.blue) this.addBlue(q.reward.blue);
      if (q.reward.wood) this.addResource('wood', q.reward.wood);
      NH.Audio.levelUp();
      NH.UI.toast('🎯 퀘스트 완료! ' + q.text + ' → ' + this.rewardText(q.reward), 'gold');
      s.questIdx = Math.min(NH_DATA.QUESTS.length - 1, s.questIdx + 1);
      s.questProg = 0;
      if (s.questIdx === NH_DATA.QUESTS.length - 1 && s.questProg >= q.target){
        /* 마지막 퀘스트 완료 처리 */
      }
      NH.UI.updateQuest();
      NH.UI.updateAll();
      this.save();
    }
  },
  rewardText(r){
    const parts = [];
    if (r.gold) parts.push('🪙' + r.gold);
    if (r.gems) parts.push('💎' + r.gems);
    if (r.blue) parts.push('🔷' + r.blue);
    if (r.wood) parts.push('🪵' + r.wood);
    return parts.join(' ');
  },

  /* ================= 일일 미션 ================= */
  dailyEvent(type, n){
    const s = this.state;
    const today = this.todayKey();
    if (s.dailies.day !== today){ s.dailies = { day: today, kill: 0, pull: 0, boss: 0, claimed: {} }; }
    if (s.dailies[type] != null) s.dailies[type] += n;
  },
  claimDaily(id){
    const s = this.state;
    const today = this.todayKey();
    if (s.dailies.day !== today){ s.dailies = { day: today, kill: 0, pull: 0, boss: 0, claimed: {} }; }
    const d = NH_DATA.DAILY.find(x => x.id === id);
    if (!d || s.dailies.claimed[id]) return;
    const map = { d_kill: 'kill', d_pull: 'pull', d_boss: 'boss' };
    if ((s.dailies[map[id]] || 0) < d.target){ NH.Audio.error(); return; }
    s.dailies.claimed[id] = true;
    this.addGems(d.gems);
    NH.Audio.buy();
    NH.UI.toast('🎁 일일 미션 보상 💎+' + d.gems, 'gold');
    NH.UI.updateAll(); this.save();
  },

  /* ================= 구역 ================= */
  unlockZone(zone){
    const s = this.state;
    if (zone > s.zoneMax){
      s.zoneMax = zone;
      NH.World.setBarrierOpen(zone, true);
      NH.UI.toast('🔓 ' + NH_DATA.ZONES[zone - 1].name + ' 해금!', 'gold');
    }
  },
  bossReady(zone){
    const t = this.state.bossReadyAt[zone];
    if (!t) return true;
    return NH.Game.elapsed >= t;
  },
  bossRemain(zone){
    const t = this.state.bossReadyAt[zone];
    if (!t) return 0;
    return Math.max(0, t - NH.Game.elapsed);
  },
  applyRelic(id){
    this.state.relics.push(id);
    NH.Hero.maxHp = this.maxHp();
    NH.Audio.levelUp();
    NH.UI.toast('💠 유물 획득: ' + id, 'gold');
    NH.UI.updateAll(); this.save();
  },

  /* ================= 세이브 코드 ================= */
  exportCode(){
    try {
      const json = JSON.stringify(this.state);
      return btoa(unescape(encodeURIComponent(json)));
    } catch (e){ return ''; }
  },
  importCode(code){
    try {
      const json = decodeURIComponent(escape(atob(code.trim())));
      const raw = JSON.parse(json);
      this.state = this.sanitize(raw);
      this.applySettings();
      this.save();
      return true;
    } catch (e){ return false; }
  },
  reset(){
    NH.Save.clear();
    this.state = this.defaults();
    this.applySettings();
    /* 10차: 궤적 풀도 초기화 (새 모험에 이전 이펙트 잔상 남기지 않음) */
    try { if (NH.FX31) NH.FX31.reset(); } catch (e) {}
    this.save('new-game');
  }
};
