/* ============================================================
 * 냥이 무쌍 · 공통 건설 부지 (Construction Pad)
 * 3D 통나무/재료 '쇽쇽쇽' 포물선 납품 → 100% 시 건물 뿅! 완공
 * ============================================================ */
window.NH = window.NH || {};

NH.Construction = {
  pads: [],
  fly: [],

  defs(){
    return [
      {
        id: 'forge',
        label: '대장간 건설',
        color: '#F59E0B',
        r: 1.9,
        cost: [['wood', 15]],
        icon: 'hammer',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.buildings.forge = Math.max(1, s.buildings.forge || 0);
          NH.World.refreshBuilding('forge', s.buildings.forge);
          const b = NH.World.buildings.forge;
          if (b && b.mesh){
            b.mesh.scale.setScalar(0.01);
            pad.bounce = { mesh: b.mesh, t: 0, base: b.scale || 1 };
          }
          NH.World.spawnSmith();
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('⚒️ 대장간 완공! 대장간 앞에서 무기 제작·강화를 쓸 수 있어요', 'gold');
        }
      },
      {
        id: 'statue',
        label: '별빛 석상 건설',
        color: '#60A5FA',
        r: 1.7,
        cost: [['blue', 30], ['wood', 15], ['ore', 8]],
        icon: 'house',
        onComplete: () => {
          NH.Town.unlockStatue();
          NH.Progress.questEvent('build', 1);
        }
      },
      {
        id: 'wheatfield',
        label: '밀밭 부지',
        color: '#F2CE5A',
        r: 3.5,
        cost: [['wood', 10]],
        icon: 'wheat',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.landmarks = s.landmarks || {};
          s.landmarks.wheatfield = 1;
          const f = NH.Farm && NH.Farm.spawnField();
          if (f && f.tufts){
            f.tufts.scale.setScalar(0.01);
            pad.bounce = { mesh: f.tufts, t: 0, dur: 0.75 };
          }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('밀밭 완공! 칼을 휘둘러 밀을 수확하세요 (10초마다 재생)', 'gold');
        }
      },
      {
        id: 'bakery',
        label: '빵집 부지',
        color: '#FFB347',
        r: 2.7,
        cost: [['wood', 15], ['stone', 10]],
        icon: 'bread',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.landmarks = s.landmarks || {};
          s.landmarks.bakery = 1;
          const b = NH.Farm && NH.Farm.spawnBakery();
          if (b){
            b.group.scale.setScalar(0.01);
            pad.bounce = { mesh: b.group, t: 0, dur: 0.8, base: b.group.userData.baseScale || 1 };
          }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('🍞 빵집 완공! 투입존에 서면 밀 3개로 빵 1개를 구워요', 'gold');
        }
      },
      /* ================= 6-2차: 2차 가공 공장 3종 ================= */
      {
        id: 'sawmill', label: '제재소 부지', color: '#D9A05B', r: 2.2,
        cost: [['wood', 18], ['stone', 8]], icon: 'wheat',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.landmarks = s.landmarks || {}; s.landmarks.sawmill = 1;
          const b = NH.Factory && NH.Factory.spawn('sawmill');
          if (b) { b.group.scale.setScalar(0.01); pad.bounce = { mesh: b.group, t: 0, dur: 0.8, base: b.group.userData.baseScale || 1 }; }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('제재소 완공! 목재 3개 → 목재 판자 1개', 'gold');
        }
      },
      {
        id: 'brickkiln', label: '벽돌공장 부지', color: '#C0563F', r: 2.2,
        cost: [['wood', 10], ['stone', 16]], icon: 'hammer',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.landmarks = s.landmarks || {}; s.landmarks.brickkiln = 1;
          const b = NH.Factory && NH.Factory.spawn('brickkiln');
          if (b) { b.group.scale.setScalar(0.01); pad.bounce = { mesh: b.group, t: 0, dur: 0.8, base: b.group.userData.baseScale || 1 }; }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('벽돌공장 완공! 돌 3개 → 벽돌 1개', 'gold');
        }
      },
      {
        id: 'smelter', label: '용광로 부지', color: '#F97316', r: 2.2,
        cost: [['wood', 12], ['stone', 18], ['ore', 10]], icon: 'hammer',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.landmarks = s.landmarks || {}; s.landmarks.smelter = 1;
          const b = NH.Factory && NH.Factory.spawn('smelter');
          if (b) { b.group.scale.setScalar(0.01); pad.bounce = { mesh: b.group, t: 0, dur: 0.8, base: b.group.userData.baseScale || 1 }; }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('용광로 완공! 광석 3 + 목재 1 → 강철 괴 1', 'gold');
        }
      },
      /* ================= 6-2차: 일꾼 고양이 오두막 3종 ================= */
      {
        id: 'hut_lumber', label: '벌목꾼 오두막 부지', color: '#C8A06A', r: 2.0,
        cost: [['wood', 24]], icon: 'hammer',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.landmarks = s.landmarks || {}; s.landmarks.hut_lumber = 1;
          const h = NH.Workers && NH.Workers.spawnHut('lumber');
          if (h) { h.group.scale.setScalar(0.01); pad.bounce = { mesh: h.group, t: 0, dur: 0.8 }; }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('벌목꾼 고양이 오두막 완공! 주변 나무를 대신 베어요', 'gold');
        }
      },
      {
        id: 'hut_miner', label: '광부 오두막 부지', color: '#94A3B8', r: 2.0,
        cost: [['wood', 12], ['plank', 10]], icon: 'hammer',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.landmarks = s.landmarks || {}; s.landmarks.hut_miner = 1;
          const h = NH.Workers && NH.Workers.spawnHut('miner');
          if (h) { h.group.scale.setScalar(0.01); pad.bounce = { mesh: h.group, t: 0, dur: 0.8 }; }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('광부 고양이 오두막 완공! 바위·광석을 대신 캐요', 'gold');
        }
      },
      {
        id: 'hut_farmer', label: '농부 오두막 부지', color: '#FACC15', r: 2.0,
        cost: [['wood', 10], ['plank', 6], ['gold', 600]], icon: 'wheat',
        onComplete: (pad) => {
          const s = NH.Progress.state;
          s.landmarks = s.landmarks || {}; s.landmarks.hut_farmer = 1;
          const h = NH.Workers && NH.Workers.spawnHut('farmer');
          if (h) { h.group.scale.setScalar(0.01); pad.bounce = { mesh: h.group, t: 0, dur: 0.8 }; }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('농부 고양이 오두막 완공! 밀밭을 대신 수확해요', 'gold');
        }
      }
    ];
  },

  state(defId){
    const s = NH.Progress.state;
    s.pads = s.pads || {};
    if (!s.pads[defId]) s.pads[defId] = { spent: {} };
    if (!s.pads[defId].spent) s.pads[defId].spent = {};
    return s.pads[defId];
  },

  total(def){
    let n = 0;
    for (const c of def.cost) n += c[1];
    return n;
  },
  delivered(def){
    const st = this.state(def.id);
    let n = 0;
    for (const k in st.spent) n += st.spent[k] || 0;
    return Math.min(this.total(def), n);
  },
  isComplete(def){
    if (def.id === 'forge') return (NH.Progress.state.buildings.forge || 0) > 0;
    const lm = NH.Progress.state.landmarks || {};
    if (def.id === 'statue') return !!lm.statue;
    return !!lm[def.id];
  },

  init(){
    this.pads = [];
    for (const def of this.defs()){
      if (this.isComplete(def)) continue;
      /* 위치 */
      let pos;
      if (def.id === 'forge'){
        const b = NH.World.buildings.forge;
        pos = b ? { x: b.x, z: b.z } : { x: -3.9, z: 2.7 };
      } else if (def.id === 'wheatfield'){
        pos = { x: NH.World.farm.wheat.x, z: NH.World.farm.wheat.z };
      } else if (def.id === 'bakery'){
        pos = { x: NH.World.farm.bakery.x, z: NH.World.farm.bakery.z };
      } else if (NH.World.factoryPos && NH.World.factoryPos[def.id]){
        pos = NH.World.factoryPos[def.id];
      } else if (def.id.indexOf('hut_') === 0 && NH.World.hutPos && NH.World.hutPos[def.id.slice(4)]){
        pos = NH.World.hutPos[def.id.slice(4)];
      } else {
        const p = NH.World.town && NH.World.town.pad;
        pos = p ? { x: p.x, z: p.z } : { x: 2.55, z: -4.35 };
      }
      const y = NH.World.getGroundHeight(pos.x, pos.z);
      /* 9-1차: 밀밭 부지는 밀밭 흙바닥이 그대로 보이도록 홀로그램 판을 만들지 않는다 */
      const isWheat = def.id === 'wheatfield';
      let mesh = null;
      if (!isWheat){
        mesh = NH.Props.buildPad(def.color, def.icon);
        mesh.position.set(pos.x, y + 0.02, pos.z);
        if (def.id === 'bakery') mesh.scale.setScalar(1.9 / 1.35);
        else if (def.id.indexOf('hut_') === 0) mesh.scale.setScalar(0.82);
        NH.World.scene.add(mesh);
      }
      /* 진행 게이지 링 */
      const arcMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const arcGeo = new THREE.RingGeometry(1.5, 1.72, 48, 1);
      const arc = new THREE.Mesh(arcGeo, arcMat);
      arc.rotation.x = -Math.PI / 2;
      arc.position.set(pos.x, y + 0.06, pos.z);
      NH.World.scene.add(arc);
      /* 9-1차: 부지 앞쪽(광장 쪽) 납품 존 + 뒤쪽 차단 더미
         — 별빛 석상(광장 중앙 소품)과 밀밭은 더미 없이 기존 방식대로 */
      const fx = -pos.x, fz = -pos.z;
      const fl = Math.hypot(fx, fz) || 1;
      const dir = { x: fx / fl, z: fz / fl };
      const isStatue = def.id === 'statue';
      const isWheat2 = def.id === 'wheatfield';
      const front = isStatue ? { x: pos.x, z: pos.z, r: def.r } : {
        x: pos.x + dir.x * (def.r + 0.5),
        z: pos.z + dir.z * (def.r + 0.5),
        r: Math.max(1.5, def.r * 0.62)
      };
      let mark = null;
      if (!isStatue){
        mark = NH.Props.depositMark(def.color);
        mark.position.set(front.x, NH.World.getGroundHeight(front.x, front.z) + 0.02, front.z);
        NH.World.scene.add(mark);
      }
      /* 안쪽 진입 차단 충돌체 */
      let blockObs = null;
      if (!isStatue){
        const blockR = Math.max(0.85, def.r - 0.65);
        blockObs = { type: 'circle', x: pos.x, z: pos.z, r: blockR, _pad: def.id };
        NH.World.obstacles.push(blockObs);
      }
      /* 더미 4개: 앞쪽 납품 존을 비우고 뒤/옆을 막는다 (건물 부지만) */
      /* 9-12차: 거리 건물·제재소와 같은 큼직한 피라미드 묶음 크기로 통일 */
      const pileAngles = [70, 140, 220, 290];
      const piles = [];
      if (!isStatue && !isWheat2){
        for (let i = 0; i < pileAngles.length; i++){
          const a = Math.atan2(dir.x, dir.z) + pileAngles[i] * Math.PI / 180;
          const rr = def.r + 0.72;
          const px = pos.x + Math.sin(a) * rr, pz = pos.z + Math.cos(a) * rr;
          const pile = NH.Props.plotPile(i);
          pile.position.set(px, NH.World.getGroundHeight(px, pz), pz);
          pile.rotation.y = a + Math.PI / 2 + (Math.random() - 0.5) * 0.3;
          const PS = def.r > 2.6 ? 1.62 : 1.42;
          pile.scale.setScalar(PS);
          NH.World.scene.add(pile);
          const obs = { type: 'circle', x: px, z: pz, r: def.r > 2.6 ? 1.02 : 0.9, _pad: def.id };
          NH.World.obstacles.push(obs);
          piles.push({ mesh: pile, obs, t: 0 });
        }
        /* 9-12차: 부지 옆 목판 더미도 함께 — 큼직한 자재 적재 슬롯 */
        if (NH.Props911 && NH.Props911.plankStack && def.r > 2.4){
          const pa = Math.atan2(dir.x, dir.z) + Math.PI;
          const px = pos.x + Math.sin(pa) * (def.r + 0.8), pz = pos.z + Math.cos(pa) * (def.r + 0.8);
          const planks = NH.Props911.plankStack({ w: 1.35, d: 0.44, layers: 3 });
          planks.position.set(px, NH.World.getGroundHeight(px, pz), pz);
          planks.rotation.y = pa + Math.PI / 2;
          NH.World.scene.add(planks);
          NH.World.obstacles.push({ type: 'circle', x: px, z: pz, r: 0.82, _pad: def.id });
          piles.push({ mesh: planks, obs: null, t: 0, plank: true });
        }
      }
      const pad = {
        def, x: pos.x, z: pos.z, y, mesh, arc, arcGeo, dir, front, mark,
        blockObs, piles,
        acc: 0, bump: 0, bounce: null, done: false
      };
      this.pads.push(pad);
      this.updateArc(pad);
    }
  },

  updateArc(pad){
    const def = pad.def;
    const p = this.delivered(def) / this.total(def);
    const seg = 48;
    const n = Math.max(0, Math.round(seg * p));
    pad.arcGeo.setDrawRange(0, n * 6);
    pad.arc.visible = n > 0;
  },

  padAt(x, z){
    for (const p of this.pads){
      if (Math.hypot(x - p.x, z - p.z) < p.def.r) return p;
    }
    return null;
  },
  labelText(pad){
    const def = pad.def;
    /* 지금 필요한(아직 못 채운) 재료 하나만 짧게 */
    const st = this.state(def.id);
    for (const c of def.cost){
      const need = c[1], got = Math.min(need, st.spent[c[0]] || 0);
      if (got < need) return this.resName(c[0]) + ' ' + got + '/' + need;
    }
    return '완료';
  },
  resName(k){ return k === 'wood' ? '통나무' : k === 'blue' ? '청사진' : k === 'ore' ? '광석' : k === 'stone' ? '돌' : k === 'plank' ? '목재 판자' : k === 'gold' ? '골드' : k === 'wheat' ? '밀' : k; },

  /* 재료 1개 납품 */
  step(pad){
    const def = pad.def;
    const s = NH.Progress.state;
    const st = this.state(def.id);
    let kind = null, need = 0;
    for (const c of def.cost){
      const got = st.spent[c[0]] || 0;
      if (got < c[1] && NH.Progress.matCount(c[0]) > 0){ kind = c[0]; need = c[1]; break; }
    }
    if (!kind) return false;
    /* 골드는 동전 한 닢싹이 아니라 25개씩 뭉쳐 납품 (600골드 = 24회) */
    const chunk = kind === 'gold' ? Math.min(need - (st.spent[kind] || 0), 25, NH.Progress.matCount('gold')) : 1;
    NH.Progress.takeMat(kind, chunk);
    st.spent[kind] = (st.spent[kind] || 0) + chunk;
    this.updateArc(pad);
    NH.UI.updateWallet();
    this.spawnFly(pad, kind);
    /* 퀘스트 진행 */
    if (kind === 'wood') NH.Progress.questEvent('supply', 1);
    pad.bump = 1;
    if (chunk > 1) this.spawnFly(pad, kind);
    return true;
  },

  spawnFly(pad, kind){
    const hero = NH.Hero;
    let mesh;
    try {
      const type = kind === 'wood' ? 'wood' : kind === 'blue' ? 'stone_blue' : kind === 'stone' ? 'stone'
        : kind === 'plank' ? 'plank' : kind === 'gold' ? 'gold' : kind === 'wheat' ? 'wheat' : 'ore';
      mesh = NH.Loot.defs[type].build();
    } catch (e){
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 8), NH.Parts.clay('#8B5A2B'));
    }
    mesh.traverse(o => { if (o.isMesh) o.castShadow = false; });
    mesh.scale.setScalar(0.9);
    const from = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.0, hero.pos.z);
    const to = new THREE.Vector3(pad.x + (Math.random() - 0.5) * 0.9, pad.y + 0.5, pad.z + (Math.random() - 0.5) * 0.9);
    NH.World.scene.add(mesh);
    /* 공통 2차 베지어 · 0.28초 · 도착 시 bounceScale 1.18 + playPop */
    NH.Fly.add(mesh, from, to, {
      dur: 0.28, spin: 9, bounce: pad.mesh,
      onArrive: () => {
        const at = new THREE.Vector3(to.x, pad.y + 0.15, to.z);
        NH.FX.spawnSparks(at, kind === 'wood' ? '#C8A06A' : kind === 'blue' ? '#93C5FD' : '#CBD5E1', 6, { speed: 2.2, up: 2.6, life: 0.4 });
        NH.FX.spawnDebris(at, kind === 'wood' ? '#8B5A2B' : '#94A3B8', 3, { size: 0.7 });
        pad.bump = 1;
      }
    });
    pad.sndN = (pad.sndN || 0) + 1;
    /* 9-13차: 연속 납품 피드백 0.6초 간격 */
    if (!NH.P913 || NH.P913.fxGate()) NH.Audio.wood && NH.Audio.wood();
  },

  /* 부지 앞쪽(광장 쪽) 납품 존 안에 있는지 */
  inFront(pad, x, z){
    if (!pad || !pad.front) return false;
    return Math.hypot(x - pad.front.x, z - pad.front.z) < pad.front.r;
  },

  complete(pad){
    if (pad.done) return;
    pad.done = true;
    /* 부지 흔적 제거 */
    if (pad.mesh) NH.World.scene.remove(pad.mesh);
    NH.World.scene.remove(pad.arc);
    if (pad.mark) NH.World.scene.remove(pad.mark);
    /* 9-1차: 캐릭터가 건물 안에 갇히지 않게 앞쪽 안전 좌표로 부드럽게 밀어낸 뒤 '뿅!' 등장 */
    const hero = NH.Hero;
    const inside = hero && Math.hypot(hero.pos.x - pad.x, hero.pos.z - pad.z) < pad.def.r + 0.9;
    const strip = (obs) => {
      const i = NH.World.obstacles.indexOf(obs);
      if (i >= 0) NH.World.obstacles.splice(i, 1);
    };
    for (const pl of pad.piles){
      if (pl.obs) NH.FX.spawnDebris(new THREE.Vector3(pl.obs.x, pad.y + 0.4, pl.obs.z), '#B07D4F', 6, { size: 1.0 });
      NH.World.scene.remove(pl.mesh);
      if (pl.obs) strip(pl.obs);
    }
    pad.piles = [];
    if (pad.blockObs) strip(pad.blockObs);
    /* 연출 */
    const c = new THREE.Vector3(pad.x, pad.y + 0.2, pad.z);
    NH.FX.beam(c, '#FFFFFF', { height: 14, life: 1.1, r0: 0.6, r1: 2.8 });
    NH.FX.ring(c, '#FFD166', { to: 10, life: 0.9, from: 0.3 });
    NH.FX.spawnSparks(c.clone().setY(pad.y + 1.2), '#FFD166', 46, { speed: 7, up: 8, life: 1.1 });
    NH.FX.spawnSparks(c.clone().setY(pad.y + 0.6), '#FFFFFF', 26, { speed: 4, up: 5, life: 0.9 });
    NH.FX.ring(c, '#FFFFFF', { to: 6, life: 0.6, from: 0.2 });
    NH.Audio.levelUp();
    NH.World.shake(0.3);
    pad.def.onComplete(pad);
    /* 건물 '뿅!' 등장은 0.12초 뒤 시작 (밀어내기 후) */
    pad.popDelay = inside ? 0.26 : 0.12;
    if (pad.bounce) pad.bounce.delay = pad.popDelay;
    if (inside && hero){
      const sx = pad.front.x, sz = pad.front.z;
      pad.pushHero = { t: 0, dur: 0.34, from: hero.pos.clone(), to: new THREE.Vector3(sx, NH.World.getGroundHeight(sx, sz), sz) };
    }
    pad.bounceT = 0;
    NH.Progress.save();
  },

  update(dt, t){
    if (!this.pads.length) return;
    const hero = NH.Hero;
    for (const pad of this.pads){
      if (pad.done) continue;
      /* 홀로그램 애니메이션 */
      const u = (pad.mesh && pad.mesh.userData) || {};
      if (u.holo){ u.holo.rotation.y += dt * 0.8; u.holo.position.y = 1.05 + Math.sin(t * 1.7) * 0.08; }
      if (u.rim) u.rim.material.opacity = 0.6 + Math.sin(t * 2.4) * 0.25;
      if (u.disc) u.disc.material.opacity = 0.16 + Math.sin(t * 2) * 0.06;
      /* 납품 존 링 펄스 */
      if (pad.mark){
        const m = pad.mark.userData;
        m.ring.material.opacity = 0.35 + Math.abs(Math.sin(t * 2.2)) * 0.25;
        m.arrow.position.y = 0.55 + Math.sin(t * 2.6) * 0.12;
        m.arrow.rotation.y = t * 1.1;
      }
      /* 스케일 범프 */
      if (pad.bump > 0 && pad.mesh){
        pad.bump = Math.max(0, pad.bump - dt * 4);
        const k = 1 + Math.sin((1 - pad.bump) * Math.PI) * 0.06 * pad.bump;
        pad.mesh.scale.setScalar(k);
      }
      /* 플레이어가 부지 앞쪽 납품 존 안 → 자동 납품 (안쪽은 더미가 막는다) */
      const inside = hero && !hero.dead && NH.Game.started &&
        this.inFront(pad, hero.pos.x, hero.pos.z);
      if (inside){
        pad.acc += dt;
        if (pad.acc >= 0.08){
          pad.acc = 0;
          const ok = this.step(pad);
          if (!ok){ pad.acc = 0.08; }
        }
      } else {
        pad.acc = 0;
      }
      if (!pad.done && this.delivered(pad.def) >= this.total(pad.def)) this.complete(pad);
    }
    /* 날아가는 통나무 — NH.Fly 공용 베지어가 처리 (여기는 안전용 정리만) */
    this.fly = [];
    /* 완공 바운스 */
    for (const pad of this.pads){
      if (pad.bounce) this._bounce(pad, dt);
      if (pad.pushHero) this._push(pad, dt);
    }
  },

  /* 완공 시 캐릭터를 부지 앞쪽 안전 좌표로 부드럽게 밀어내기 */
  _push(pad, dt){
    const ph = pad.pushHero, hero = NH.Hero;
    if (!ph || !hero) return;
    ph.t += dt;
    const k = Math.min(1, ph.t / ph.dur);
    const e = k * k * (3 - 2 * k);
    hero.pos.x = ph.from.x + (ph.to.x - ph.from.x) * e;
    hero.pos.z = ph.from.z + (ph.to.z - ph.from.z) * e;
    hero.pos.y = NH.World.getGroundHeight(hero.pos.x, hero.pos.z);
    hero.vel.set(0, 0, 0);
    if (hero.rig && hero.rig.root) hero.rig.root.position.set(hero.pos.x, hero.pos.y, hero.pos.z);
    if (k >= 1){
      pad.pushHero = null;
      NH.FX.ring(new THREE.Vector3(hero.pos.x, hero.pos.y + 0.08, hero.pos.z), '#FFFDF7', { to: 3, life: 0.45, from: 0.2 });
    }
  },

  _bounce(pad, dt){
    const b = pad.bounce;
    if (b.delay > 0){ b.delay -= dt; return; }
    b.t += dt;
    const dur = b.dur || 0.75;
    const k = Math.min(1, b.t / dur);
    let sc;
    /* 0 → 1.15 → 1.0 '뿅!' */
    if (k < 0.55) sc = 1.15 * (k / 0.55);
    else sc = 1.15 - 0.15 * ((k - 0.55) / 0.45);
    const base = b.base == null ? 1 : b.base;
    b.mesh.scale.setScalar(Math.max(0.01, sc * base));
    if (k >= 1){ b.mesh.scale.setScalar(base); pad.bounce = null; }
  },

  reset(){
    for (const f of this.fly) NH.World.scene.remove(f.mesh);
    this.fly = [];
  }
};
