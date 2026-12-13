/* ============================================================
 * 냥이 무쌍 · 6-1차 농장: 밀밭(칼질 수확) + 빵집(자동 제빵 루프)
 * - 밀밭: 5 × 6 = 30개 황금빛 3D 밀, 검기 원호로 개별 수확, 10초 자연 재생
 * - 빵집: 화덕 투입존 → 밀 3개 = 빵 1개 / 1.5초 자동 생산 → 진열대 2열 × 5행
 * ============================================================ */
window.NH = window.NH || {};

NH.Farm = {
  field: null,
  bake: null,
  flyWheat: [],
  prods: [],

  init(){
    this.field = null;
    this.bake = null;
    this.flyWheat = [];
    this.prods = [];
    this.soil = null;
    this._gc = [new THREE.Color('#6FCB5C'), new THREE.Color('#8FE07A'), new THREE.Color('#BFD96A')];
    this._gd = [new THREE.Color('#E6C047'), new THREE.Color('#D9AE3F'), new THREE.Color('#F7D96B')];
    const s = NH.Progress.state;
    s.landmarks = s.landmarks || {};
    /* 9-1차: 해금 전에도 빈 밭(나무 프레임 + 흙이랑)은 보인다 */
    this.spawnSoil();
    if (s.landmarks.wheatfield) this.spawnField();
    if (s.landmarks.bakery) this.spawnBakery();
  },

  /* -------------------- 빈 밭 (흙이랑 + 나무 프레임) -------------------- */
  spawnSoil(){
    if (this.soil) return this.soil;
    const W = NH.World.farm.wheat;
    const gy = NH.World.getGroundHeight(W.x, W.z);
    const patch = NH.Props.wheatPatch(W.w, W.d);
    patch.position.set(W.x, gy + 0.02, W.z);
    NH.World.scene.add(patch);
    this.soil = patch;
    return patch;
  },

  /* ============================================================
   * 밀밭
   * ============================================================ */
  spawnField(){
    if (this.field) return this.field;
    const W = NH.World.farm.wheat;
    const gy = NH.World.getGroundHeight(W.x, W.z);
    const patch = this.spawnSoil();
    /* 해금 후: 바닥을 빽빽한 밀 이삭으로 깔아 풍성하게 */
    const tufts = NH.Props.wheatTufts(420, W.w, W.d);
    tufts.position.set(W.x, gy + 0.06, W.z);
    NH.World.scene.add(tufts);

    const plants = [];
    const cols = 6, rows = 7;
    const sx = W.w / cols, sz = W.d / rows;
    for (let r = 0; r < rows; r++){
      for (let c = 0; c < cols; c++){
        const x = W.x - W.w / 2 + sx * (c + 0.5) + (Math.random() - 0.5) * 0.14;
        const z = W.z - W.d / 2 + sz * (r + 0.5) + (Math.random() - 0.5) * 0.14;
        const g = NH.Props.wheatPlant();
        g.position.set(x, NH.World.getGroundHeight(x, z) + 0.16, z);
        g.rotation.y = Math.random() * 6;
        g.scale.setScalar(0.94 + Math.random() * 0.16);
        NH.World.scene.add(g);
        plants.push({
          x, z, group: g, u: g.userData,
          isCut: false, cutAt: 0, growP: 1, cutFx: null, sway: Math.random() * 6
        });
      }
    }
    this.field = { x: W.x, z: W.z, w: W.w, d: W.d, plants, patch, tufts };
    return this.field;
  },

  inField(pos){
    const f = this.field;
    if (!f || !pos) return false;
    return Math.abs(pos.x - f.x) < f.w / 2 + 0.6 && Math.abs(pos.z - f.z) < f.d / 2 + 0.6;
  },

  standingCount(){
    if (!this.field) return 0;
    let n = 0;
    for (const p of this.field.plants) if (!p.isCut) n++;
    return n;
  },

  nearestWheat(pos, range){
    const f = this.field;
    if (!f) return null;
    let best = null, bd = range * range;
    for (const p of f.plants){
      if (p.isCut) continue;
      const dx = p.x - pos.x, dz = p.z - pos.z;
      const d = dx * dx + dz * dz;
      if (d < bd){ bd = d; best = p; }
    }
    return best;
  },

  /* 검기 원호 안의 밀만 개별적으로 벤다 */
  cutArc(pos, ang, half, reach){
    const f = this.field;
    if (!f) return 0;
    let n = 0;
    for (const p of f.plants){
      if (p.isCut) continue;
      const dx = p.x - pos.x, dz = p.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d > reach + 0.45) continue;
      let da = Math.atan2(dx, dz) - ang;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) > half + 0.16) continue;
      this.cutPlant(p);
      n++;
      if (n >= 7) break;
    }
    return n;
  },

  cutPlant(p){
    if (p.isCut) return;
    p.isCut = true;
    p.cutAt = NH.Game ? NH.Game.elapsed : 0;
    p.growP = 0;
    const u = p.u;
    u.grow.visible = false;
    u.base.visible = true;
    /* 잘린 상단 메쉬 1개가 사선으로 튕겨 0.3초 회전 후 회수 */
    const top = u.cutTop;
    top.visible = true;
    top.position.set(0, 1.0, 0);
    top.rotation.set(0, 0, 0);
    p.cutFx = {
      t: 0, dur: 0.3,
      vx: (Math.random() - 0.5) * 1.8, vy: 2.4 + Math.random() * 1.2, vz: (Math.random() - 0.5) * 1.8,
      spin: 8 + Math.random() * 6
    };
    const y = p.group.position.y;
    /* 지푸라기 파티클 */
    NH.FX.spawnDebris(new THREE.Vector3(p.x, y + 0.8, p.z), '#E8C24C', 5, { size: 0.7 });
    NH.FX.spawnSparks(new THREE.Vector3(p.x, y + 0.9, p.z), '#FFE9A8', 6, { speed: 2.4, up: 3, life: 0.4 });
    NH.Audio.wood();
    /* 3D 밀 다발 드롭 */
    NH.Loot._add('wheat', new THREE.Vector3(p.x, y + 0.5, p.z), 1);
  },

  _updateField(dt){
    const f = this.field;
    if (!f) return;
    const now = NH.Game ? NH.Game.elapsed : 0;
    for (const p of f.plants){
      const u = p.u;
      /* 잘린 상단 튕김 */
      if (p.cutFx){
        const fx = p.cutFx;
        fx.t += dt;
        fx.vy -= 20 * dt;
        u.cutTop.position.x += fx.vx * dt;
        u.cutTop.position.y += fx.vy * dt;
        u.cutTop.position.z += fx.vz * dt;
        u.cutTop.rotation.x += fx.spin * dt;
        u.cutTop.rotation.z += fx.spin * 0.6 * dt;
        if (fx.t >= fx.dur){
          u.cutTop.visible = false;
          p.cutFx = null;
        }
      }
      if (!p.isCut){
        /* 살아있는 밀: 바람에 살랑 */
        p.sway += dt;
        u.grow.rotation.z = Math.sin(p.sway * 1.6) * 0.035;
        continue;
      }
      /* 10초에 걸쳐 초록 새싹 → 연두 줄기 → 황금빛 다 자란 밀 */
      p.growP = Math.min(1, p.growP + dt / 10);
      const e = p.growP;
      u.grow.visible = true;
      u.base.visible = e < 0.995;
      u.grow.scale.set(0.55 + 0.45 * e, 0.2 + 0.8 * e, 0.55 + 0.45 * e);
      u.stalkMat.color.copy(this._gc[0]).lerp(this._gd[0], e);
      u.leafMat.color.copy(this._gc[1]).lerp(this._gd[1], e);
      u.earMat.color.copy(this._gc[2]).lerp(this._gd[2], e);
      u.ear.visible = e > 0.5;
      if (e >= 1){
        p.isCut = false;
        u.base.visible = false;
        u.grow.scale.set(1, 1, 1);
        u.ear.visible = true;
        u.grow.rotation.z = 0;
        NH.FX.spawnSparks(new THREE.Vector3(p.x, p.group.position.y + 0.9, p.z), '#F7D96B', 5, { speed: 1.6, up: 2.4, life: 0.4 });
      }
    }
  },

  /* ============================================================
   * 빵집 (제빵 화덕)
   * ============================================================ */
  spawnBakery(){
    if (this.bake) return this.bake;
    const B = NH.World.farm.bakery;
    const gy = NH.World.getGroundHeight(B.x, B.z);
    const g = NH.Props.bakery();
    /* 9-1차: 입구(국소 +z)가 마을 광장을 향한다 */
    const rot = Math.atan2(-B.x, -B.z);
    g.scale.setScalar(1.12);
    g.userData.baseScale = 1.12;
    g.position.set(B.x, gy, B.z);
    g.rotation.y = rot;
    NH.World.scene.add(g);
    g.updateMatrixWorld(true);
    const u = g.userData;
    const toWorld = (x, y, z) => g.localToWorld(new THREE.Vector3(x, y, z));

    const inputPos = toWorld(0, 0, 2.35);
    const tablePos = toWorld(3.15, 0, 0.1);
    const mouthPos = toWorld(0, 1.0, 1.2);

    /* 진열대 2열 × 5행 = 10슬롯 (로컬 좌표) */
    const slots = [];
    for (let i = 0; i < 10; i++){
      const col = i % 2, row = Math.floor(i / 2);
      const lx = 3.15 + (col ? 0.34 : -0.34);
      const lz = 0.1 - 0.48 + row * 0.24;
      slots.push({ idx: i, local: new THREE.Vector3(lx, 0.99, lz), pos: toWorld(lx, 0.99, lz), mesh: null });
    }

    /* 투입존 / 진열대 충돌체 (건물 몸체) */
    NH.World.obstacles.push({ type: 'circle', x: B.x, z: B.z, r: 1.9 });

    this.bake = {
      group: g, u, x: B.x, z: B.z, y: gy, rot,
      input: { x: inputPos.x, z: inputPos.z, r: 1.5 },
      table: { x: tablePos.x, z: tablePos.z, r: 2.2 },
      mouth: mouthPos, slots,
      buffer: 0, bakeT: 0, feedAcc: 0, collectT: 0, popN: 0,
      smokeT: 0
    };
    return this.bake;
  },

  countWheat(){
    let n = NH.Progress.state.wheat || 0;
    for (const it of NH.Loot.bag) if (it.type === 'wheat') n++;
    return n;
  },
  takeWheat(){
    const bag = NH.Loot.bag;
    for (let i = bag.length - 1; i >= 0; i--){
      if (bag[i].type === 'wheat'){ bag.splice(i, 1); NH.UI.updateBag(); return true; }
    }
    if ((NH.Progress.state.wheat || 0) > 0){
      NH.Progress.state.wheat--;
      NH.UI.updateWallet();
      return true;
    }
    return false;
  },

  freeSlot(){
    if (!this.bake) return null;
    for (const s of this.bake.slots) if (!s.mesh) return s;
    return null;
  },
  breadCount(){
    if (!this.bake) return 0;
    let n = 0;
    for (const s of this.bake.slots) if (s.mesh) n++;
    return n;
  },

  _updateBakery(dt, t){
    const b = this.bake;
    if (!b) return;
    const u = b.u;
    /* 연기 파티클 */
    for (let i = 0; i < u.smoke.length; i++){
      const s = u.smoke[i];
      s.ph += dt * 0.9;
      s.sp.position.y = s.base + ((s.ph * 0.5) % 1.4);
      s.sp.position.x = Math.sin(s.ph * 1.6 + i) * 0.16;
      s.sp.material.opacity = 0.3 * Math.max(0, 1 - ((s.ph * 0.5) % 1.4) / 1.4);
      const k = 0.55 + ((s.ph * 0.5) % 1.4) * 0.5;
      s.sp.scale.set(k, k, 1);
    }
    /* 화덕 불빛·입구 */
    u.emberMat.opacity = 0.4 + Math.sin(t * 5.2) * 0.16;
    u.mouthGlow.material.opacity = 0.45 + Math.sin(t * 4.1) * 0.12;
    /* 진행 게이지 */
    const p = Math.min(1, b.bakeT / 1.5);
    u.gFill.scale.x = Math.max(0.001, p);
    u.gFill.position.x = -0.53 * (1 - p);
    u.gBread.position.y = Math.sin(t * 3) * 0.03;
    u.gBread.visible = b.buffer >= 3 || p > 0;
    u.inRing.material.opacity = 0.35 + Math.sin(t * 2.6) * 0.14;

    if (!NH.Hero || NH.Hero.dead || !NH.Game.started) return;
    const hp = NH.Hero.pos;

    /* --- 투입: 0.08초마다 밀 1개가 2차 베지어로 화덕 안으로 --- */
    const dIn = Math.hypot(hp.x - b.input.x, hp.z - b.input.z);
    if (dIn < b.input.r){
      b.feedAcc += dt;
      let guard = 0;
      while (b.feedAcc >= 0.08 && guard++ < 6){
        if (!this.takeWheat()){ b.feedAcc = 0.08; break; }
        b.feedAcc -= 0.08;
        this._throwWheat();
      }
    } else {
      b.feedAcc = 0;
    }

    /* --- 제빵: 밀 3개 → 빵 1개 · 1.5초마다 --- */
    if (b.buffer >= 3 && this.freeSlot()){
      b.bakeT += dt;
      if (b.bakeT >= 1.5){
        b.bakeT = 0;
        b.buffer -= 3;
        this._produceBread();
      }
    } else if (b.buffer < 3){
      b.bakeT = Math.max(0, b.bakeT - dt * 2);
    }

    /* --- 수거: 진열대 2.2m 이내 → 슬롯 역순 자석 수거 --- */
    const dTb = Math.hypot(hp.x - b.table.x, hp.z - b.table.z);
    if (dTb < b.table.r){
      b.collectT += dt;
      if (b.collectT >= 0.16){
        b.collectT = 0;
        const s = this.topBreadSlot();
        if (s) this._collectBread(s);
      }
    } else b.collectT = 0;
  },

  topBreadSlot(){
    const b = this.bake;
    if (!b) return null;
    for (let i = b.slots.length - 1; i >= 0; i--) if (b.slots[i].mesh) return b.slots[i];
    return null;
  },

  _throwWheat(){
    const b = this.bake;
    const hero = NH.Hero;
    let mesh;
    try { mesh = NH.Loot.defs.wheat.build(); } catch (e){ mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.5, 5), NH.Parts.clay('#F2CE5A')); }
    if (!mesh.parent) NH.World.scene.add(mesh);
    mesh.scale.setScalar(0.8);
    const from = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.0, hero.pos.z);
    const to = b.mouth.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.05, (Math.random() - 0.5) * 0.3));
    mesh.position.copy(from);
    NH.Audio.pickup(0.9);
    NH.Fly.add(mesh, from, to, {
      dur: 0.28, spin: 12, bounce: b.u.oven, pop: true,
      onArrive: () => { b.buffer++; }
    });
  },

  _produceBread(){
    const b = this.bake;
    const slot = this.freeSlot();
    if (!slot) return;
    let mesh;
    try { mesh = NH.Loot.defs.bread.build(); } catch (e){ mesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), NH.Parts.clay('#C98A3E')); }
    if (!mesh.parent) NH.World.scene.add(mesh);
    mesh.scale.setScalar(1);
    mesh.rotation.y = b.rot;
    const from = b.mouth.clone();
    mesh.position.copy(from);
    NH.Fly.add(mesh, from, slot.pos, {
      dur: 0.34, spin: 5, arcK: 0.5, bounce: b.u.oven,
      onArrive: () => {
        mesh.scale.setScalar(0.62);
        mesh.position.copy(slot.pos);
        mesh.rotation.set(0, b.rot, 0);
        slot.mesh = mesh;
        NH.FX.spawnSparks(slot.pos.clone(), '#FFD166', 4, { speed: 1.4, up: 1.8, life: 0.3 });
      }
    });
    NH.UI.toast('🍞 빵 완성! 진열대에 놓였어요', 'gold');
  },

  _collectBread(slot){
    const b = this.bake;
    const mesh = slot.mesh;
    slot.mesh = null;
    if (!mesh) return;
    const hero = NH.Hero;
    const from = mesh.position.clone();
    const to = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.0, hero.pos.z);
    NH.Fly.add(mesh, from, to, {
      dur: 0.24, spin: 8, arcK: 0.35, pop: false,
      onArrive: () => {
        NH.Progress.addResource('bread', 1);
        NH.Audio.playPop(b.popN++);
        NH.FX.floatText(to.clone().add(new THREE.Vector3(0, 0.3, 0)), '+1 🍞', 'gold', { life: 0.6 });
      }
    });
    NH.FX.spawnSparks(from, '#FFE9A8', 5, { speed: 1.6, up: 2, life: 0.3 });
  },

  update(dt, t){
    this._updateField(dt);
    this._updateBakery(dt, t || 0);
  },

  /* ---------- 저장/리셋 ---------- */
  save(){
    const s = NH.Progress.state;
    s.landmarks = s.landmarks || {};
    if (this.field) s.landmarks.wheatfield = 1;
    if (this.bake) s.landmarks.bakery = 1;
  },

  reset(){
    if (this.field){
      for (const p of this.field.plants) NH.World.scene.remove(p.group);
      if (this.field.tufts) NH.World.scene.remove(this.field.tufts);
      this.field = null;
    }
    if (this.soil){ NH.World.scene.remove(this.soil); this.soil = null; }
    if (this.bake){
      for (const s of this.bake.slots) if (s.mesh) NH.World.scene.remove(s.mesh);
      NH.World.scene.remove(this.bake.group);
      this.bake = null;
    }
  }
};
