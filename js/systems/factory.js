/* ============================================================
 * 냥이 무쌍 · 6-2차 2차 가공 공장 3종 (제재소 · 벽돌공장 · 용광로)
 * 투입존에 서면 0.08초마다 재료가 2차 베지어로 쇽쇽쇽 →
 * 1.5~1.9초 가공 → 진열대 2×5 = 10슬롯 적재 → 2.2m 자석 수거
 * ============================================================ */
window.NH = window.NH || {};

NH.Factory = {
  list: [],

  recipes: {
    sawmill:   { in: [{ k: 'wood', n: 3 }], out: 'plank', time: 1.6, name: '목재 판자', color: '#D9A05B' },
    brickkiln: { in: [{ k: 'stone', n: 3 }], out: 'brick', time: 1.5, name: '벽돌', color: '#C0563F' },
    smelter:   { in: [{ k: 'ore', n: 3 }, { k: 'wood', n: 1 }], out: 'iron_ingot', time: 1.9, name: '강철 괴', color: '#CBD5E1' }
  },

  init(){
    this.list = [];
    const lm = (NH.Progress.state && NH.Progress.state.landmarks) || {};
    for (const k in this.recipes){
      if (lm[k]) this.spawn(k);
    }
  },

  spawn(kind){
    if (!NH.World.factoryPos || !NH.World.factoryPos[kind]) return null;
    const R = this.recipes[kind];
    const P = NH.World.factoryPos[kind];
    const gy = NH.World.getGroundHeight(P.x, P.z);
    const g = NH.Props.factory(kind);
    g.position.set(P.x, gy, P.z);
    g.scale.setScalar(1.45);
    g.userData.baseScale = 1.45;
    /* 국소 +z(입구)가 마을 중앙을 향한다 */
    const rot = Math.atan2(-P.x, -P.z);
    g.rotation.y = rot;
    NH.World.scene.add(g);
    g.updateMatrixWorld(true);
    const u = g.userData;
    const toWorld = (x, y, z) => g.localToWorld(new THREE.Vector3(x, y, z));
    const inputPos = toWorld(0, 0, 2.4);
    const tablePos = toWorld(2.75, 0, 0.1);
    const mouth = toWorld(0, 1.05, 0.75);

    /* 진열대 2열 × 5행 = 10슬롯 */
    const slots = [];
    for (let i = 0; i < 10; i++){
      const col = i % 2, row = Math.floor(i / 2);
      const lx = 2.75 + (col ? 0.3 : -0.3);
      const lz = 0.1 - 0.48 + row * 0.24;
      slots.push({ idx: i, pos: toWorld(lx, 1.0, lz), mesh: null });
    }

    NH.World.obstacles.push({ type: 'circle', x: P.x, z: P.z, r: 2.1 });
    const b = {
      kind, recipe: R, group: g, u,
      x: P.x, z: P.z, y: gy, rot,
      input: { x: inputPos.x, z: inputPos.z, r: 1.5 },
      table: { x: tablePos.x, z: tablePos.z, r: 2.2 },
      mouth, slots,
      have: {}, processing: 0, feedAcc: 0, collectT: 0, popN: 0
    };
    this.list.push(b);
    return b;
  },

  freeSlot(b){
    for (const s of b.slots) if (!s.mesh) return s;
    return null;
  },
  count(b){
    let n = 0;
    for (const s of b.slots) if (s.mesh) n++;
    return n;
  },

  _mesh(type){
    try { return NH.Loot.defs[type].build(); } catch (e){ return null; }
  },

  _throw(b, kind){
    const hero = NH.Hero;
    const mesh = this._mesh(kind);
    if (!mesh) return;
    mesh.traverse(o => { if (o.isMesh) o.castShadow = false; });
    mesh.scale.setScalar(0.85);
    const from = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.0, hero.pos.z);
    const to = b.mouth.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.25, 0, (Math.random() - 0.5) * 0.25));
    mesh.position.copy(from);
    NH.World.scene.add(mesh);
    NH.Audio.pickup(0.9);
    NH.Fly.add(mesh, from, to, {
      dur: 0.08, spin: 10, bounce: b.u.table, pop: false,
      onArrive: () => {
        NH.FX.spawnSparks(to.clone(), b.recipe.color, 3, { speed: 1.4, up: 1.8, life: 0.25 });
      }
    });
  },

  _produce(b){
    const slot = this.freeSlot(b);
    if (!slot) return;
    const mesh = this._mesh(b.recipe.out);
    if (!mesh) return;
    mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
    mesh.rotation.y = b.rot;
    const from = b.mouth.clone();
    mesh.position.copy(from);
    NH.World.scene.add(mesh);
    NH.Fly.add(mesh, from, slot.pos, {
      dur: 0.34, spin: 5, arcK: 0.45, bounce: b.u.table,
      onArrive: () => {
        mesh.scale.setScalar(0.62);
        mesh.position.copy(slot.pos);
        mesh.rotation.set(0, b.rot, 0);
        slot.mesh = mesh;
        NH.FX.spawnSparks(slot.pos.clone(), b.recipe.color, 4, { speed: 1.4, up: 1.8, life: 0.3 });
      }
    });
    NH.UI.toast(b.recipe.name + ' 완성! 진열대에 놓였어요', 'gold');
  },

  _collect(b, slot){
    const mesh = slot.mesh;
    slot.mesh = null;
    if (!mesh) return;
    const hero = NH.Hero;
    const from = mesh.position.clone();
    const to = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.0, hero.pos.z);
    NH.Fly.add(mesh, from, to, {
      dur: 0.24, spin: 8, arcK: 0.3, pop: false,
      onArrive: () => {
        NH.Progress.addMat(b.recipe.out, 1);
        NH.Audio.playPop(b.popN++);
        NH.FX.floatText(to.clone().add(new THREE.Vector3(0, 0.3, 0)), '+1 ' + b.recipe.name, 'gold', { life: 0.6 });
      }
    });
    NH.FX.spawnSparks(from, b.recipe.color, 5, { speed: 1.6, up: 2, life: 0.3 });
  },

  topSlot(b){
    for (let i = b.slots.length - 1; i >= 0; i--) if (b.slots[i].mesh) return b.slots[i];
    return null;
  },

  update(dt, t){
    for (const b of this.list){
      const u = b.u;
      /* --- 가동 애니메이션 --- */
      for (const w of u.wheels) w.rotation.z += dt * 1.6;
      if (u.blade) u.blade.rotation.z += dt * 9;
      if (u.glowMat) u.glowMat.opacity = 0.45 + Math.sin(t * 6.2) * 0.18;
      if (u.fire) u.fire.material.opacity = 0.42 + Math.sin(t * 5.4) * 0.16;
      for (let i = 0; i < u.smoke.length; i++){
        const s = u.smoke[i];
        s.ph += dt * 0.85;
        const k = (s.ph * 0.5) % 1.4;
        s.sp.position.y = s.base + k;
        s.sp.position.x = Math.sin(s.ph * 1.5 + i) * 0.16;
        s.sp.material.opacity = 0.26 * Math.max(0, 1 - k / 1.4);
        const sc = 0.55 + k * 0.5;
        s.sp.scale.set(sc, sc, 1);
      }
      if (u.inRing) u.inRing.material.opacity = 0.34 + Math.sin(t * 2.6) * 0.14;

      if (!NH.Hero || NH.Hero.dead || !NH.Game.started) continue;
      const hp = NH.Hero.pos;
      const rec = b.recipe;

      /* --- 투입: 0.08초마다 재료 1개 --- */
      const dIn = Math.hypot(hp.x - b.input.x, hp.z - b.input.z);
      const ready = rec.in.every(i => (b.have[i.k] || 0) >= i.n);
      if (dIn < b.input.r && !ready){
        b.feedAcc += dt;
        let guard = 0;
        while (b.feedAcc >= 0.08 && guard++ < 6){
          const need = rec.in.find(i => (b.have[i.k] || 0) < i.n && NH.Progress.matCount(i.k) > 0);
          if (!need){ b.feedAcc = 0.08; break; }
          NH.Progress.takeMat(need.k, 1);
          b.have[need.k] = (b.have[need.k] || 0) + 1;
          b.feedAcc -= 0.08;
          this._throw(b, need.k);
        }
      } else if (dIn >= b.input.r){
        b.feedAcc = 0;
      }

      /* --- 가공 --- */
      if (rec.in.every(i => (b.have[i.k] || 0) >= i.n) && this.freeSlot(b)){
        b.processing += dt;
        if (b.processing >= rec.time){
          b.processing = 0;
          for (const i of rec.in) b.have[i.k] = (b.have[i.k] || 0) - i.n;
          this._produce(b);
        }
      } else {
        b.processing = Math.max(0, b.processing - dt * 2);
      }

      /* --- 수거: 진열대 2.2m 이내 --- */
      const dT = Math.hypot(hp.x - b.table.x, hp.z - b.table.z);
      if (dT < b.table.r){
        b.collectT += dt;
        if (b.collectT >= 0.16){
          b.collectT = 0;
          const s = this.topSlot(b);
          if (s) this._collect(b, s);
        }
      } else b.collectT = 0;
    }
  },

  reset(){
    for (const b of this.list){
      for (const s of b.slots) if (s.mesh) NH.World.scene.remove(s.mesh);
      NH.World.scene.remove(b.group);
    }
    this.list = [];
  }
};
