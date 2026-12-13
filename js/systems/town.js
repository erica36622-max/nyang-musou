/* ============================================================
 * 냥이 무쌍 · 마을 제작소 (납품소 · 오브 변환기 · 청사진 건설)
 * ============================================================ */
window.NH = window.NH || {};

NH.Town = {
  delivering: false,
  queue: [],
  flying: [],
  coins: [],
  standItems: [],
  standSlot: 0,
  acc: null,
  padProg: 0,
  padAccT: 0,
  convertFly: [],

  /* ---------- 납품소 ---------- */
  inZone(zone, pad){
    if (!zone || !NH.Hero) return false;
    const p = NH.Hero.pos;
    return Math.hypot(p.x - zone.x, p.z - zone.z) < (zone.r + (pad || 0));
  },

  tryDelivery(){
    if (!NH.World.town || !NH.World.town.delivery) return;
    if (NH.Loot.bag.length === 0) return;
    this.startDelivery();
  },

  startDelivery(){
    if (this.delivering) return;
    if (!NH.Loot.bag.length) return;
    this.delivering = true;
    NH.Loot.settling = true;
    this.queue = NH.Loot.bag.slice();
    this.acc = { gold: 0, blue: 0, xp: 0, weapon: 0 };
    this.deliverT = 0;
    this.deliverIdx = 0;
    this.doneT = 0;
    NH.Audio.settle();
    const st = NH.World.town.delivery.stand;
    for (let i = 0; i < 3; i++){
      NH.FX.ring(new THREE.Vector3(st.x, (NH.Hero.pos.y || 0) + 0.1, st.z), '#FFD166', { to: 3.6, life: 0.5, from: 0.3 });
    }
  },

  /* 한 물품 3D 메시 생성 */
  _meshFor(type){
    const def = NH.Loot.defs[type];
    let mesh;
    try { mesh = def && def.build ? def.build() : null; } catch (e) { mesh = null; }
    if (!mesh){
      mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), NH.Parts.clay('#9AA3C4'));
    }
    mesh.traverse(o => { if (o.isMesh) o.castShadow = false; });
    return mesh;
  },

  _rewardFor(bagType, value){
    const a = this.acc;
    if (bagType === 'orb') a.xp += value * 3;
    else if (bagType === 'blue') a.blue += value;
    else if (bagType === 'stone') a.blue += value * 2;
    else if (bagType === 'scroll') a.weapon++;
    else if (bagType === 'core'){ a.blue += value; a.xp += value * 8; }
    else if (bagType === 'meat' || bagType === 'jelly' || bagType === 'berry' || bagType === 'shell' || bagType === 'fish') a.gold += value * 4;
    else a.blue += value;
  },

  deliverStep(){
    const item = NH.Loot.bag.shift();
    if (!item) return;
    NH.UI.updateBag();
    this._rewardFor(item.bag || item.type, item.value || 1);
    const hero = NH.Hero;
    const zone = NH.World.town.delivery;
    const st = zone.stand;
    const sx = st.x + (Math.random() - 0.5) * 1.5;
    const sz = st.z + (Math.random() - 0.5) * 0.6;
    const sy = NH.World.getGroundHeight(sx, sz) + 1.05;
    const mesh = this._meshFor(item.type);
    mesh.scale.setScalar(0.85);
    const from = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.0, hero.pos.z);
    const to = new THREE.Vector3(sx, sy, sz);
    mesh.traverse(o => { if (o.isMesh) o.castShadow = false; });
    NH.World.scene.add(mesh);
    /* 공통 2차 베지어 납품 비행 (0.28초 · bounceScale 1.18 · playPop) */
    NH.Fly.add(mesh, from, to, {
      dur: 0.28 + Math.random() * 0.06, spin: 9, pop: true,
      bounce: NH.World.buildings.warehouse && NH.World.buildings.warehouse.mesh,
      onArrive: () => {
        mesh.scale.setScalar(0.6);
        mesh.position.copy(to);
        mesh.rotation.set(0, Math.random() * 6, 0);
        NH.World.scene.add(mesh);
        this.standItems.push({ mesh, t: 0 });
        if (this.standItems.length > 7){
          const old = this.standItems.shift();
          NH.World.scene.remove(old.mesh);
        }
        NH.FX.spawnSparks(to.clone(), '#FFD166', 3, { speed: 1.4, up: 1.6, life: 0.3 });
        this.spillCoins(to);
      }
    });
    NH.Audio.pickup(1.1 + Math.random() * 0.3);
  },

  /* 빵 고가 정산 (납품소에서 bread → 골드) */
  deliverBread(dt){
    const s = NH.Progress.state;
    if ((s.bread || 0) <= 0) return;
    this.breadT = (this.breadT || 0) + dt;
    if (this.breadT < 0.14) return;
    this.breadT = 0;
    s.bread--;
    const gold = Math.round(45 * NH.Progress.goldMul());
    NH.Progress.addGold(gold, true);
    const st = NH.World.town.delivery.stand;
    const to = new THREE.Vector3(st.x + (Math.random() - 0.5) * 1.2, NH.World.getGroundHeight(st.x, st.z) + 1.05, st.z + (Math.random() - 0.5) * 0.5);
    let mesh;
    try { mesh = NH.Loot.defs.bread.build(); } catch (e) { mesh = null; }
    if (mesh){
      mesh.scale.setScalar(0.8);
      NH.World.scene.add(mesh);
      const from = new THREE.Vector3(NH.Hero.pos.x, (NH.Hero.pos.y || 0) + 1.0, NH.Hero.pos.z);
      NH.Fly.add(mesh, from, to, {
        dur: 0.28, spin: 7,
        onArrive: () => { NH.FX.spawnSparks(to.clone(), '#FFD166', 4, { speed: 1.6, up: 2, life: 0.3 }); }
      });
    }
    NH.UI.floatText && NH.UI.floatText(new THREE.Vector3(NH.Hero.pos.x, (NH.Hero.pos.y || 0) + 1.6, NH.Hero.pos.z), '+' + gold + ' 골드', '#FFD166');
    NH.UI.updateWallet();
    NH.Audio.coin(1.15);
  },

  /* 납품 완료 정산 */
  finishDelivery(){
    const a = this.acc;
    const goldGain = Math.round(a.gold * NH.Progress.goldMul());
    const xpGain = Math.round(a.xp * NH.Progress.xpMul());
    if (goldGain) NH.Progress.addGold(goldGain, true);
    if (a.blue) NH.Progress.addBlue(a.blue);
    if (xpGain) NH.Progress.addXp(xpGain);
    for (let i = 0; i < a.weapon; i++){
      const fam = NH.Util.weighted(NH_DATA.WEAPON.FAMILIES.map(f => ({ id: f.id, w: 1 }))).id;
      NH.Progress.addWeapon(fam, 'RARE', true);
    }
    NH.Progress.questEvent('settle', 1);
    NH.UI.updateWallet();
    NH.UI.updateBag();
    NH.UI.updateAll();
    NH.Audio.coin(1.1);
    NH.FX.ring(new THREE.Vector3(NH.Hero.pos.x, (NH.Hero.pos.y || 0) + 0.1, NH.Hero.pos.z), '#5ff0c6', { to: 6, life: 0.7, from: 0.4 });
    /* 컬러 플로팅 텍스트 (검은 배너 없음 · 0 항목 제외) */
    const gains = [];
    if (goldGain > 0) gains.push({ text: '+' + NH.Util.fmt(goldGain) + ' 골드', color: '#FFD166' });
    if (xpGain > 0) gains.push({ text: '+' + NH.Util.fmt(xpGain) + ' EXP', color: '#7DE3FF' });
    if (a.blue > 0) gains.push({ text: '+' + a.blue + ' 청사진', color: '#93C5FD' });
    if (a.weapon > 0) gains.push({ text: '무기 +' + a.weapon, color: '#C084FC' });
    const stand = NH.World.town.delivery.stand;
    NH.UI.floatGain(gains, new THREE.Vector3(stand.x, NH.World.getGroundHeight(stand.x, stand.z) + 1.9, stand.z));
    NH.Progress.save();
    this.delivering = false;
    NH.Loot.settling = false;
    /* 진열대 물품 정리 */
    this.standT = 0;
  },

  /* ---------- 오브 변환기 ---------- */
  recipes: [
    { id: 'orb_red', name: '붉은 오브', icon: '#EF4444', from: [['orb_orange', 5]], give: 'orb_red', desc: '주황 오브 5개 → 붉은 오브 1개 (XP 2배)' },
    { id: 'orb_soul', name: '소울 오브', icon: '#10B981', from: [['orb_red', 3]], give: 'orb_soul', desc: '붉은 오브 3개 → 소울 오브 1개' },
    { id: 'elixir', name: '영웅 엘릭서', icon: '#F59E0B', from: [['berry', 3], ['shell', 2]], give: 'elixir', desc: '베리 3 + 조개 2 → 영웅 엘릭서' },
    { id: 'orb_white', name: '백색 오브', icon: '#F8FAFC', from: [['orb_soul', 2], ['orb_red', 1]], give: 'orb_white', desc: '소울 오브 2 + 붉은 오브 1 → 백색 오브' }
  ],

  countBag(type){
    let n = 0;
    for (const it of NH.Loot.bag) if (it.type === type) n++;
    return n;
  },
  canConvert(r){
    for (const f of r.from) if (this.countBag(f[0]) < f[1]) return false;
    return true;
  },
  convert(id){
    const r = this.recipes.find(x => x.id === id);
    if (!r) return;
    if (!this.canConvert(r)){ NH.Audio.error(); NH.UI.toast('재료가 부족합니다', 'warn'); return; }
    /* 재료 제거 */
    for (const f of r.from){
      let need = f[1];
      for (let i = NH.Loot.bag.length - 1; i >= 0 && need > 0; i--){
        if (NH.Loot.bag[i].type === f[0]){ NH.Loot.bag.splice(i, 1); need--; }
      }
    }
    /* 결과물 */
    if (NH.Loot.bag.length >= NH.Progress.bagCap()){
      NH.Loot.bag.push({ type: r.give, value: 1, bag: r.give === 'elixir' ? 'elixir' : 'orb' });
    } else {
      NH.Loot.bag.push({ type: r.give, value: 1, bag: r.give === 'elixir' ? 'elixir' : 'orb' });
    }
    const c = NH.World.town ? NH.World.town.converter : null;
    if (c){
      const base = c.position.clone();
      NH.FX.ring(new THREE.Vector3(base.x, base.y + 0.08, base.z), '#C084FC', { to: 4.2, life: 0.7, from: 0.3 });
      NH.FX.beam(new THREE.Vector3(base.x, base.y + 0.1, base.z), r.icon, { height: 7, life: 0.8, r0: 0.35, r1: 1.4 });
      NH.FX.spawnSparks(new THREE.Vector3(base.x, base.y + 1.2, base.z), r.icon, 22, { speed: 4, up: 5, life: 0.7 });
    }
    NH.Audio.buy();
    NH.UI.updateBag();
    NH.UI.toast('🔮 변환 완료! ' + r.name + ' 1개', 'good');
    if (NH.UI.reopenConverter) NH.UI.reopenConverter();
    NH.Progress.save();
  },

  /* ============================================================
   * 6-2차: 상인 — 재료 판매 · 자원 교환
   * ============================================================ */
  SELL: {
    rusty_scrap: 6, rough_leather: 8, ghost_cloth: 14, soul_orb: 18, spore_cap: 5, spore_jelly: 12,
    mushroom_spore: 9, slime_core: 10, goblin_badge: 30, rune_crystal: 35, iron_ingot: 24, plank: 12,
    brick: 14, wool: 10, honey: 20, pine_resin: 8, crown_jelly_core: 90, ancient_gold_pile: 120,
    gem_ruby: 60, gem_sapphire: 60, gem_emerald: 60, gem_pink: 50, rune_tablet: 80, pet_egg: 55,
    golden_key: 70, wild_herb: 6, jelly: 6, meat: 8, scroll_wpn: 40, stone_blue: 12, crystal_green: 10,
    trait_stone: 22, hero_shard: 40, boss_core: 80, elixir: 60, bread: 20, fish: 10, golden_fish: 40,
    shell: 5, berry: 4, stone: 3, apple: 3, coconut: 5, wheat: 4, hardwood: 6, wood: 4, ore: 5,
    key_dungeon: 120
  },
  sellPrice(type){
    const base = this.SELL[type] || 4;
    return Math.round(base * NH.Progress.goldMul());
  },

  /* 가방 1개 또는 창고 전량 판매 */
  sell(type, all){
    const price = this.sellPrice(type);
    let n = 0, sum = 0;
    const bag = NH.Loot.bag;
    for (let i = bag.length - 1; i >= 0 && (all || n < 1); i--){
      if (bag[i].type === type){ bag.splice(i, 1); n++; sum += price; }
    }
    if (!n && NH.Progress.matCount(type) > 0){
      const have = NH.Progress.matCount(type);
      const take = all ? have : 1;
      NH.Progress.takeMat(type, take);
      n = take; sum = price * take;
    }
    if (!n){ NH.Audio.error(); NH.UI.toast('판매할 재료가 없습니다', 'warn'); return; }
    NH.Progress.addGold(sum, true);
    NH.Audio.coin(1.2);
    NH.UI.floatText && NH.UI.floatText(new THREE.Vector3(NH.Hero.pos.x, (NH.Hero.pos.y || 0) + 1.6, NH.Hero.pos.z), '+' + NH.Util.fmt(sum) + ' 골드', '#FFD166');
    NH.UI.updateBag(); NH.UI.updateWallet(); NH.UI.updateAll();
    NH.Progress.save();
    return sum;
  },

  exchanges: [
    { id: 'ex_scrap', from: [['rusty_scrap', 5]], give: 'iron_ingot', n: 1, color: '#CBD5E1', desc: '녹슨 쇠조각 5 → 강철 괴 1 (제련 대체)' },
    { id: 'ex_plank', from: [['wood', 4], ['pine_resin', 1]], give: 'plank', n: 1, color: '#D9A05B', desc: '목재 4 + 송진 1 → 목재 판자 1' },
    { id: 'ex_brick', from: [['stone', 4]], give: 'brick', n: 1, color: '#C0563F', desc: '돌 4 → 벽돌 1' },
    { id: 'ex_spore', from: [['spore_cap', 4]], give: 'spore_jelly', n: 1, color: '#34D399', desc: '발광 포자 캡 4 → 포자 젤리 1' },
    { id: 'ex_soulgem', from: [['soul_orb', 3]], give: 'gem_sapphire', n: 1, color: '#38BDF8', desc: '영혼 구슬 3 → 사파이어 원석 1' },
    { id: 'ex_rainbow', from: [['gem_ruby', 1], ['gem_sapphire', 1], ['gem_emerald', 1]], give: 'gem_pink', n: 1, color: '#EC4899', desc: '루비+사파이어+에메랄드 각 1 → 핑크 원석 1' },
    { id: 'ex_badge', from: [['rough_leather', 3], ['rusty_scrap', 3]], give: 'goblin_badge', n: 1, color: '#FACC15', desc: '거친 가죽 3 + 녹슨 쇠조각 3 → 고블린 훈장 1' },
    { id: 'ex_forge', from: [['plank', 6], ['brick', 6]], give: 'iron_ingot', n: 2, color: '#94A3B8', desc: '목재 판자 6 + 벽돌 6 → 강철 괴 2' }
  ],
  canExchange(r){
    for (const f of r.from) if (NH.Progress.matCount(f[0]) < f[1]) return false;
    return true;
  },
  exchange(id){
    const r = this.exchanges.find(x => x.id === id);
    if (!r) return;
    if (!this.canExchange(r)){ NH.Audio.error(); NH.UI.toast('재료가 부족합니다', 'warn'); return; }
    for (const f of r.from) NH.Progress.takeMat(f[0], f[1]);
    NH.Progress.addMat(r.give, r.n);
    NH.Audio.buy();
    NH.UI.toast(this.merchName(r.give) + ' ×' + r.n + ' 교환 완료', 'good');
    NH.UI.updateAll();
    NH.Progress.save();
  },
  merchName(t){ return (NH.UI && NH.UI.itemName) ? NH.UI.itemName(t) : t; },

  /* ---------- 청사진 건설 부지 ---------- */
  padCost(){ return { blue: 30, wood: 15, ore: 8 }; },
  padReady(){
    const s = NH.Progress.state;
    const c = this.padCost();
    return s.blue >= c.blue && s.wood >= c.wood && s.ore >= c.ore;
  },
  padTick(dt){
    if (!NH.World.town || !NH.World.town.pad) return;
    if (NH.Progress.state.landmarks && NH.Progress.state.landmarks.statue) return;
    if (!NH.Game || !NH.Game.started) return;
    const inPad = this.inZone(NH.World.town.pad, 0.15);
    if (!inPad){ this.padAccT = 0; return; }
    if (this.padProg >= 100) return;
    /* 재료 자동 투입 (0.22초마다 1개) */
    this.padAccT += dt;
    if (this.padAccT < 0.2) return;
    this.padAccT = 0;
    this.padSpent = this.padSpent || { blue: 0, wood: 0, ore: 0 };
    const s = NH.Progress.state;
    const c = this.padCost();
    let kind = null;
    if (this.padSpent.blue < c.blue && s.blue > 0) kind = 'blue';
    else if (this.padSpent.wood < c.wood && s.wood > 0) kind = 'wood';
    else if (this.padSpent.ore < c.ore && s.ore > 0) kind = 'ore';
    if (!kind) return;
    s[kind]--;
    this.padSpent[kind]++;
    const total = c.blue + c.wood + c.ore;
    const spent = this.padSpent.blue + this.padSpent.wood + this.padSpent.ore;
    this.padProg = Math.min(100, spent / total * 100);
    NH.UI.updateWallet();
    const p = NH.World.town.pad;
    const mesh = this._meshFor(kind === 'blue' ? 'stone_blue' : kind === 'wood' ? 'wood' : 'ore');
    mesh.scale.setScalar(0.7);
    mesh.position.set(NH.Hero.pos.x, (NH.Hero.pos.y || 0) + 0.9, NH.Hero.pos.z);
    NH.World.scene.add(mesh);
    const ty = NH.World.getGroundHeight(p.x, p.z) + 0.9;
    this.flying.push({
      mesh, t: 0, dur: 0.34, from: mesh.position.clone(),
      to: new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.8, ty, p.z + (Math.random() - 0.5) * 0.8),
      spin: 6, type: 'build'
    });
    NH.Audio.pickup(0.9);
    if (spent >= total) this.unlockStatue();
  },

  unlockStatue(){
    const s = NH.Progress.state;
    s.landmarks = s.landmarks || {};
    if (s.landmarks.statue) return;
    s.landmarks.statue = 1;
    NH.World.spawnStatue();
    NH.FX.beam(new THREE.Vector3(NH.World.town.pad.x, NH.World.getGroundHeight(NH.World.town.pad.x, NH.World.town.pad.z) + 0.1, NH.World.town.pad.z), '#FFD166', { height: 12, life: 1.2, r0: 0.5, r1: 2.4 });
    NH.FX.ring(new THREE.Vector3(NH.World.town.pad.x, NH.World.getGroundHeight(NH.World.town.pad.x, NH.World.town.pad.z) + 0.1, NH.World.town.pad.z), '#FFD166', { to: 9, life: 0.9 });
    NH.Audio.levelUp();
    NH.UI.toast('🏛️ 별빛 석상 건설 완료! 공격력 +8% (영구)', 'gold');
    NH.Progress.save();
  },

  /* ---------- 매 프레임 ---------- */
  update(dt, t){
    /* 납품 대기열 */
    if (this.delivering){
      this.deliverT += dt;
      while (NH.Loot.bag.length > 0 && this.deliverT >= 0.08){
        this.deliverT -= 0.08;
        this.deliverIdx++;
        this.deliverStep();
      }
      if (!NH.Loot.bag.length && !this.flying.length && !this.doneT){ this.doneT = t; }
      if (this.doneT && t - this.doneT > 0.35){ this.doneT = 0; this.finishDelivery(); }
    }
    /* 날아가는 물품 — NH.Fly 공용 베지어가 처리 (안전용 정리만) */
    this.flying = [];
    /* 진열대 물품 수명 */
    for (let i = this.standItems.length - 1; i >= 0; i--){
      const s = this.standItems[i];
      s.t += dt;
      if (s.t > 2.6){
        NH.World.scene.remove(s.mesh);
        this.standItems.splice(i, 1);
      } else if (s.t > 2.0){
        s.mesh.scale.setScalar(0.6 * (1 - (s.t - 2.0) / 0.6));
      }
    }
    /* 동전 비산 */
    for (let i = this.coins.length - 1; i >= 0; i--){
      const c = this.coins[i];
      c.t += dt;
      const k = Math.min(1, c.t / c.dur);
      c.mesh.position.x = c.from.x + (c.to.x - c.from.x) * k;
      c.mesh.position.z = c.from.z + (c.to.z - c.from.z) * k;
      c.mesh.position.y = c.from.y + Math.sin(Math.PI * k) * 0.9 + (c.to.y - c.from.y) * k;
      c.mesh.rotation.z += dt * 12;
      if (k >= 1){
        NH.World.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }
    /* 납품소 존 진입 시 자동 납품 */
    if (!this.delivering && NH.Hero && !NH.Hero.dead && NH.Game.started){
      if (this.inZone(NH.World.town.delivery, 0) && NH.Loot.bag.length > 0) this.tryDelivery();
    }
    /* 빵 고가 정산 */
    if (NH.Hero && !NH.Hero.dead && NH.Game.started && this.inZone(NH.World.town.delivery, 0.3)){
      this.deliverBread(dt);
    }
  },

  spillCoins(at){
    const n = 2;
    for (let i = 0; i < n; i++){
      let mesh;
      try { mesh = NH.Loot.defs.gold.build(); } catch (e) { mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 10), NH.Parts.clay('#FFC93C')); }
      mesh.position.copy(at);
      mesh.scale.setScalar(0.7);
      NH.World.scene.add(mesh);
      this.coins.push({
        mesh, t: 0, dur: 0.55 + Math.random() * 0.2,
        from: at.clone(),
        to: new THREE.Vector3(NH.Hero.pos.x + (Math.random() - 0.5) * 0.6, (NH.Hero.pos.y || 0) + 1.0, NH.Hero.pos.z + (Math.random() - 0.5) * 0.6)
      });
      if (i === 0) NH.Audio.coin(1.2);
    }
  },

  reset(){
    for (const f of this.flying) NH.World.scene.remove(f.mesh);
    for (const s of this.standItems) NH.World.scene.remove(s.mesh);
    for (const c of this.coins) NH.World.scene.remove(c.mesh);
    this.flying = []; this.standItems = []; this.coins = [];
    this.delivering = false; NH.Loot.settling = false;
  }
};
