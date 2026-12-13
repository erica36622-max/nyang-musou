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
            pad.bounce = { mesh: b.mesh, t: 0 };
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
          if (f && f.patch){
            f.patch.scale.setScalar(0.01);
            pad.bounce = { mesh: f.patch, t: 0, dur: 0.75 };
          }
          NH.Progress.questEvent('build', 1);
          NH.UI.toast('🌾 밀밭 완공! 칼을 휘둘러 밀을 수확하세요 (10초마다 재생)', 'gold');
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
            pad.bounce = { mesh: b.group, t: 0, dur: 0.8 };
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
          if (b) { b.group.scale.setScalar(0.01); pad.bounce = { mesh: b.group, t: 0, dur: 0.8 }; }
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
          if (b) { b.group.scale.setScalar(0.01); pad.bounce = { mesh: b.group, t: 0, dur: 0.8 }; }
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
          if (b) { b.group.scale.setScalar(0.01); pad.bounce = { mesh: b.group, t: 0, dur: 0.8 }; }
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
      const mesh = NH.Props.buildPad(def.color, def.icon);
      mesh.position.set(pos.x, y + 0.02, pos.z);
      if (def.id === 'wheatfield' || def.id === 'bakery') mesh.scale.setScalar(1.9 / 1.35);
      else if (def.id.indexOf('hut_') === 0) mesh.scale.setScalar(0.82);
      NH.World.scene.add(mesh);
      /* 진행 게이지 링 */
      const arcMat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const arcGeo = new THREE.RingGeometry(1.5, 1.72, 48, 1);
      const arc = new THREE.Mesh(arcGeo, arcMat);
      arc.rotation.x = -Math.PI / 2;
      arc.position.set(pos.x, y + 0.06, pos.z);
      NH.World.scene.add(arc);
      const pad = {
        def, x: pos.x, z: pos.z, y, mesh, arc, arcGeo,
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
    NH.Audio.wood && NH.Audio.wood();
  },

  complete(pad){
    if (pad.done) return;
    pad.done = true;
    /* 부지 흔적 제거 */
    NH.World.scene.remove(pad.mesh);
    NH.World.scene.remove(pad.arc);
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
    pad.bounceT = 0;
    NH.Progress.save();
  },

  update(dt, t){
    if (!this.pads.length) return;
    const hero = NH.Hero;
    for (const pad of this.pads){
      if (pad.done) continue;
      /* 홀로그램 애니메이션 */
      const u = pad.mesh.userData || {};
      if (u.holo){ u.holo.rotation.y += dt * 0.8; u.holo.position.y = 1.05 + Math.sin(t * 1.7) * 0.08; }
      if (u.rim) u.rim.material.opacity = 0.6 + Math.sin(t * 2.4) * 0.25;
      if (u.disc) u.disc.material.opacity = 0.16 + Math.sin(t * 2) * 0.06;
      /* 스케일 범프 */
      if (pad.bump > 0){
        pad.bump = Math.max(0, pad.bump - dt * 4);
        const k = 1 + Math.sin((1 - pad.bump) * Math.PI) * 0.06 * pad.bump;
        pad.mesh.scale.setScalar(k);
      }
      /* 플레이어가 부지 안 → 자동 납품 */
      const inside = hero && !hero.dead && NH.Game.started &&
        Math.hypot(hero.pos.x - pad.x, hero.pos.z - pad.z) < pad.def.r - 0.1;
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
      if (!pad.bounce) continue;
      pad.bounce.t += dt;
      const dur = pad.bounce.dur || 0.75;
      const k = Math.min(1, pad.bounce.t / dur);
      let sc;
      if (k < 0.55) sc = 1.15 * (k / 0.55);
      else sc = 1.15 - 0.15 * ((k - 0.55) / 0.45);
      const base = pad.bounce.base == null ? 1 : pad.bounce.base;
      pad.bounce.mesh.scale.setScalar(Math.max(0.01, sc * base));
      if (k >= 1){ pad.bounce.mesh.scale.setScalar(base); pad.bounce = null; }
    }
  },

  reset(){
    for (const f of this.fly) NH.World.scene.remove(f.mesh);
    this.fly = [];
  }
};
