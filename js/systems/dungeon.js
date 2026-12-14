/* ============================================================
 * 냥이 무쌍 · 7차 업데이트: 던전 3부작
 *  4-1  석조 포털 입장 + 독립 3D 던전 필드(overworldGroup ↔ dungeonGroup)
 *  4-2  대기 라운지 — 허수아비 · 치유의 샘 · 3택 버프 제단 · 무기 거치대 · 철창 문
 *  4-3  보스 아레나 — 원형/부채꼴 2중 장판 · 50% 광폭화 · 보상 폭포수 · 귀환 포털
 * 던전은 오버월드 남쪽(z=300)의 평지(높이 0)에 따로 세운다. 지형 함수는 그대로 0을 돌려준다.
 * ============================================================ */
window.NH = window.NH || {};

/* ===================== 던전 보스 ===================== */
NH.DungeonBoss = class {
  constructor(pos, arena){
    this.isBoss = true;
    this.isDungeonBoss = true;
    this.custom = true;          /* Enemies.update 는 이 엔티티를 건드리지 않는다 (Dungeon 이 직접 갱신) */
    this.dungeon = true;
    this.alive = true;
    this.name = '심연의 수호묘';
    this.title = 'ABYSSAL WARDEN';
    this.arena = arena;
    const st = NH.Progress.state;
    const scale = NH_DATA.CURVE.enemyScale(st.level);
    this.maxHp = Math.round(11000 * scale);
    this.hp = this.maxHp;
    this.dmg = Math.round(14 + st.level * 0.6);
    this.radius = 1.9;
    this.speed = 2.15;
    this.level = st.level;
    this.def = { name: this.name, color: '#a894ff', kind: 'bossCat', gold: 0, gems: 0, xp: 0 };

    const built = NH.Monsters.build('bossCat', '#a894ff', 1.35);
    this.model = built;
    this.group = built.group;
    this.mats = built.mats;
    this.pos = new THREE.Vector3(pos.x, 0, pos.z);
    this.group.position.copy(this.pos);
    this.group.rotation.y = Math.PI;
    NH.World.scene.add(this.group);

    /* 그림자 · 발밑 링 */
    const sh = new THREE.Mesh(new THREE.CircleGeometry(this.radius * 1.35, 20),
      new THREE.MeshBasicMaterial({ color: 0x0a0a18, transparent: true, opacity: 0.32, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03;
    this.group.add(sh);
    const ring = new THREE.Mesh(new THREE.RingGeometry(this.radius * 1.1, this.radius * 1.42, 40),
      new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07;
    this.group.add(ring);
    this.auraRing = ring;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(this.radius * 1.6, this.radius * 1.9, 44),
      new THREE.MeshBasicMaterial({ color: '#a894ff', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.06;
    this.group.add(ring2);
    this.auraRing2 = ring2;

    const bbox = new THREE.Box3().setFromObject(this.group);
    this.topY = Math.max(2.2, bbox.max.y);

    this.t = 0;
    this.introT = 2.1;
    this.atkCd = 2.0;
    this.patternIdx = 0;
    this.pending = [];
    this.casting = false;
    this.enraged = false;
    this.contactCd = 0;
    this.flashT = 0;
    this.anim = 0;
    this.burnT = 0; this.burnTick = 0;
  }

  update(dt, elapsed){
    if (!this.alive) return;
    this.t += dt;
    const hero = NH.Hero;
    if (this.flashT > 0){ this.flashT -= dt; if (this.flashT <= 0) NH.Parts.unflash(this.mats); }
    /* 화상(유물) */
    if (this.burnT > 0){
      this.burnT -= dt; this.burnTick -= dt;
      if (this.burnTick <= 0){
        this.burnTick = 0.7;
        const bd = Math.max(1, Math.round(NH.Progress.baseAtk() * 0.35));
        this.hp -= bd;
        NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, this.topY * 0.8, 0)), bd, 'dmg', { color: '#ff9a3c' });
        if (this.hp <= 0){ this.die(); return; }
      }
    }
    const toH = new THREE.Vector3(hero.pos.x - this.pos.x, 0, hero.pos.z - this.pos.z);
    const dist = toH.length() || 0.001;
    toH.divideScalar(dist);
    const ang = Math.atan2(toH.x, toH.z);
    this.group.rotation.y = NH.Util.rotateTowards(this.group.rotation.y, ang, (this.casting ? 1.8 : 4.4) * dt);

    if (this.introT > 0){
      this.introT -= dt;
      if (this.introT <= 0) NH.UI.hint('붉은 장판이 가득 차면 폭발합니다 · 옆으로 피하세요', 3400);
      this.model.update(dt, { t: elapsed, moving: false, windup: 0, attackAnim: 0 });
      this.pulseRings(elapsed, dt);
      return;
    }

    /* 거리 유지 이동 */
    let moving = false;
    if (!this.casting){
      if (dist > 2.5){ this.pos.addScaledVector(toH, this.speed * dt); moving = true; }
      else if (dist < 1.5){ this.pos.addScaledVector(toH, -this.speed * 0.7 * dt); moving = true; }
    }
    this.pos.x = NH.Util.clamp(this.pos.x, this.arena.x0 + 1.8, this.arena.x1 - 1.8);
    this.pos.z = NH.Util.clamp(this.pos.z, this.arena.z0 + 1.8, this.arena.z1 - 1.8);

    /* 근접 할퀴기 */
    this.contactCd -= dt;
    if (!this.casting && dist < 3.4 && this.contactCd <= 0){
      this.contactCd = 1.45;
      this.anim = 0.001;
      hero.hit(this.dmg * 0.5, this.pos.clone());
      NH.FX.slashArc(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), ang, '#ff9ab4', { arc: 86, y: 0.5, size: 1.25, life: 0.22 });
      NH.Audio.swing(0.9);
    }

    /* 장판 패턴 */
    this.atkCd -= dt;
    if (this.atkCd <= 0 && !this.casting) this.beginPattern(ang);
    this.resolvePending(dt);

    const gy = NH.World.getGroundHeight(this.pos.x, this.pos.z);
    this.pos.y = gy;
    this.group.position.set(this.pos.x, gy, this.pos.z);
    if (this.anim > 0){ this.anim += dt / 0.32; if (this.anim >= 1) this.anim = 0; }
    const first = this.pending[0];
    const windup = this.casting && first && first.dur > 0 ? Math.min(1, 1 - first.left / first.dur) : 0;
    this.model.update(dt, { t: elapsed, moving, windup: this.casting ? windup : 0, attackAnim: this.anim });
    this.pulseRings(elapsed, dt);

    if (!this.enraged && this.hp < this.maxHp * 0.5) this.enrage();
  }

  pulseRings(elapsed, dt){
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
    if (this.auraRing){
      this.auraRing.material.opacity = (this.enraged ? 0.7 : 0.45) + pulse * 0.28;
      this.auraRing.rotation.z += dt * (this.enraged ? 1.5 : 0.8);
      this.auraRing.material.color.set(this.enraged ? '#ff1f3d' : '#ff3b5c');
    }
    if (this.auraRing2){
      this.auraRing2.material.opacity = 0.16 + pulse * 0.22;
      this.auraRing2.rotation.z -= dt * 0.6;
      this.auraRing2.material.color.set(this.enraged ? '#ff5d3c' : '#a894ff');
    }
  }

  beginPattern(ang){
    this.patternIdx++;
    this.casting = true;
    const hero = NH.Hero;
    const p2 = this.enraged;
    const mode = p2 ? (this.patternIdx % 3) : (this.patternIdx % 2);
    if (mode === 0){
      /* 원형 장판 — 플레이어 발밑 */
      this.addPending({
        kind: 'circle', x: hero.pos.x, z: hero.pos.z,
        radius: p2 ? 4.3 : 4.0, dur: p2 ? 0.95 : 1.2, power: 1.0
      });
    } else if (mode === 1){
      /* 부채꼴 장판 — 보스 정면 */
      this.addPending({
        kind: 'fan', x: this.pos.x, z: this.pos.z, ang: ang,
        radius: 9.6, half: 0.52, dur: p2 ? 0.8 : 1.05, power: 1.0
      });
      this.anim = 0.001;
    } else {
      /* 2중 장판 — 발밑 + 보스 쪽으로 밀린 두 번째 (0.45초 시차) */
      const bx = hero.pos.x - Math.sin(ang) * 3.4;
      const bz = hero.pos.z - Math.cos(ang) * 3.4;
      this.addPending({ kind: 'circle', x: hero.pos.x, z: hero.pos.z, radius: 3.5, dur: 1.0, power: 0.9 });
      this.addPending({ kind: 'circle', x: bx, z: bz, radius: 3.5, dur: 1.0, power: 0.9, delay: 0.45 });
      this.casting = true;
    }
    NH.Audio.bossRoar();
  }

  addPending(p){
    p.left = p.dur;
    p.tg = null;
    if (!p.delay) this.spawnTelegraph(p);
    this.pending.push(p);
  }

  /* 평면 부채꼴/원형 지오메트리 — +Z 를 중심으로 펼친다 */
  _wedgeGeo(r, half){
    const sh = new THREE.Shape();
    const n = 26;
    sh.moveTo(0, 0);
    for (let i = 0; i <= n; i++){
      const a = -half + (2 * half) * (i / n);
      sh.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    }
    sh.lineTo(0, 0);
    return new THREE.ShapeGeometry(sh);
  }

  spawnTelegraph(p){
    /* 0% -> 100% 로 차오르는 경고 장판 (던전 전용, 바닥 대비 강하게) */
    const isFan = p.kind === 'fan';
    const R = p.radius;
    const grp = new THREE.Group();
    const meshes = [];
    const mk = (scale, mat, y) => {
      const geo = isFan ? this._wedgeGeo(R * (scale || 1), p.half || 0.5) : new THREE.CircleGeometry(R * (scale || 1), 44);
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = Math.PI / 2;
      m.position.y = y;
      m.userData.noOutline = true;
      grp.add(m);
      meshes.push(m);
      return m;
    };
    const rimMat = new THREE.MeshBasicMaterial({ color: '#ff4d6a', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    mk(1.045, rimMat, 0.03);
    const baseMat = new THREE.MeshBasicMaterial({ color: '#3a020c', transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
    mk(1.0, baseMat, 0.045);
    const fillMat = new THREE.MeshBasicMaterial({ color: '#ff2440', transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    const fill = mk(1.0, fillMat, 0.058);
    if (isFan) fill.scale.set(0.02, 0.02, 1); else fill.scale.set(0.02, 0.02, 1);
    grp.position.set(p.x, 0, p.z);
    if (isFan) grp.rotation.y = p.ang;
    (NH.Dungeon.group || NH.World.scene).add(grp);
    p.tg = { group: grp, fill: fill, meshes: meshes, rimMat: rimMat, baseMat: baseMat, fillMat: fillMat };
  }

  disposeTg(p){
    if (!p.tg) return;
    const t = p.tg;
    if (t.group && t.group.parent) t.group.parent.remove(t.group);
    for (const m of (t.meshes || [])){
      try { m.geometry.dispose(); } catch (e){}
    }
    for (const m of [t.rimMat, t.baseMat, t.fillMat]){
      try { if (m) m.dispose(); } catch (e){}
    }
    p.tg = null;
  }

  resolvePending(dt){
    const hero = NH.Hero;
    let active = 0;
    for (let i = this.pending.length - 1; i >= 0; i--){
      const p = this.pending[i];
      if (p.delay > 0){
        p.delay -= dt;
        if (p.delay > 0){ active++; continue; }
        this.spawnTelegraph(p);
      }
      p.left -= dt;
      if (p.left > 0){
        active++;
        const kk = 1 - p.left / p.dur;
        if (p.tg){
          p.tg.fill.scale.set(Math.max(0.02, kk), Math.max(0.02, kk), 1);
          p.tg.fillMat.opacity = 0.5 + 0.25 * Math.abs(Math.sin(this.t * 16));
          p.tg.rimMat.opacity = 0.6 + 0.35 * Math.abs(Math.sin(this.t * 20));
          p.tg.baseMat.opacity = 0.5 + 0.12 * kk;
        }
        continue;
      }
      this.disposeTg(p);
      /* 폭발 */
      if (p.kind === 'circle'){
        if (Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z) < p.radius + hero.radius * 0.6){
          hero.hit(this.dmg * p.power, this.pos.clone());
        }
        NH.FX.ring(new THREE.Vector3(p.x, 0.12, p.z), '#ff3b5c', { to: p.radius, life: 0.42, from: 0.2 });
        NH.FX.spawnSparks(new THREE.Vector3(p.x, 0.5, p.z), '#ff7d9e', 24, { speed: 6, up: 5, life: 0.6 });
      } else {
        const d = Math.hypot(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
        const a = Math.atan2(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
        if (d < p.radius && Math.abs(NH.Util.angleDiff(p.ang, a)) < p.half) hero.hit(this.dmg * p.power, this.pos.clone());
        for (let k = 0; k < 16; k++){
          const t = k / 16;
          const px = this.pos.x + Math.sin(p.ang) * p.radius * t;
          const pz = this.pos.z + Math.cos(p.ang) * p.radius * t;
          NH.FX.spawnSparks(new THREE.Vector3(px, 0.55, pz), '#ff7d9e', 2, { speed: 1.6, up: 1.4, life: 0.4 });
        }
      }
      NH.World.shake(0.2);
      NH.Audio.smash();
      this.pending.splice(i, 1);
    }
    if (!active && this.casting){
      this.casting = false;
      this.atkCd = this.enraged ? 1.7 : 2.85;
    }
  }

  enrage(){
    this.enraged = true;
    this.speed *= 1.15;
    this.flashT = 0.3;
    NH.Parts.flash(this.mats, 0xff3b5c, 0.9);
    NH.UI.toast(this.name + ' 광폭화 · 장판이 2중으로 겹칩니다', 'warn');
    NH.Audio.bossRoar();
    NH.World.shake(0.34);
    NH.FX.ring(this.pos.clone(), '#ff3b5c', { to: 12, life: 0.8, from: 0.5 });
    NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), '#ff6b8a', 40, { speed: 7, up: 7, life: 0.9 });
  }

  damage(dmg, opts){
    if (!this.alive) return;
    opts = opts || {};
    this.hp -= dmg;
    NH.Parts.flash(this.mats, 0xffffff, 1.25);
    this.flashT = 0.08;
    const txt = NH.Util.fmt(Math.round(dmg));
    NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, this.topY + 0.4, 0)),
      (opts.label ? opts.label + ' ' : '') + txt, opts.crit ? 'crit' : 'dmg', { scale: opts.crit ? 1.25 : 1 });
    if (opts.crit) NH.Audio.crit(); else NH.Audio.hit();
    if (this.hp <= 0) this.die();
  }

  die(){
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    const pos = this.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
    NH.FX.spawnSparks(pos, '#a894ff', 70, { speed: 9, up: 9, life: 1.3 });
    NH.FX.spawnDebris(pos, '#c9b8ff', 20, { size: 1.9 });
    NH.FX.ring(this.pos.clone(), '#ffd166', { to: 12, life: 0.9, from: 0.4 });
    NH.World.shake(0.45);
    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    NH.Dungeon.onBossDead(this);
  }
};

/* ===================== 던전 ===================== */
NH.Dungeon = {
  active: false,
  built: false,
  phase: 'idle',                 /* idle | lounge | arena | cleared */
  scene: null,
  group: null,
  t: 0,
  walls: [],
  pillars: [],
  flames: [],
  buffs: {},
  altarUsed: false,
  springCd: 0,
  rackCd: 0,
  altarCd: 0,
  promptCd: 0,
  exitDwell: 0,
  boss: null,
  returnPortal: null,
  dummy: null,
  props: {},
  saved: null,
  lightBackup: null,
  dwell: {},

  L: {
    lounge:   { x0: -10, x1: 10, z0: 300, z1: 320 },
    corridor: { x0: -3.2, x1: 3.2, z0: 292, z1: 300 },
    arena:    { x0: -13, x1: 13, z0: 270, z1: 292 },
    spawn:    { x: 0, z: 317.0 },
    dummy:    { x: -4.9, z: 312.8 },
    spring:   { x: 4.9, z: 312.8 },
    altar:    { x: 0, z: 306.0 },
    rack:     { x: -7.7, z: 303.8 },
    gate:     { z: 300, half: 3.0 },
    boss:     { x: 0, z: 281.5 },
    portal:   { x: 0, z: 272.6 },
    town:     { x: 0, z: -5.8 }
  },

  BUFFS: [
    { id: 'atk',  stat: 'atk',  mul: 1.35, name: '격노의 문장', desc: '공격력 +35%',                color: '#FF6B6B' },
    { id: 'aspd', stat: 'aspd', mul: 1.30, name: '질풍의 문장', desc: '공격 속도 +30%',              color: '#67E8F9' },
    { id: 'move', stat: 'move', mul: 1.22, name: '그림자 문장', desc: '이동 속도 +22% · 치명타 +12%', color: '#A78BFA' }
  ],

  /* 허수아비를 적 타겟 목록에 등록 (죽지 않는 연습용) */
  ensureDummyTarget(){
    if (!this.dummy || !NH.Enemies) return;
    const list = NH.Enemies.list;
    for (let i = 0; i < list.length; i++) if (list[i] === this.dummy) return;
    list.push(this.dummy);
  },

  buffMul(kind){
    if (!this.active) return 1;
    return this.buffs[kind] || 1;
  },
  critBonus(){
    return (this.active && this.buffs.crit) ? this.buffs.crit : 0;
  },

  /* ============================================================
   * 생성
   * ============================================================ */
  init(){
    if (this.built) return this;
    this.scene = NH.World && NH.World.scene;
    if (!this.scene) return this;
    this.group = new THREE.Group();
    this.group.name = 'dungeonGroup';
    this.group.visible = false;
    this.scene.add(this.group);
    this._buildFloor();
    this._buildWalls();
    this._buildPillars();
    this._buildTorches();
    this._buildLounge();
    this._buildArena();
    this._buildTownPortal();
    this._bindModal();
    this.built = true;
    return this;
  },

  _floorTex(){
    if (this._ft) return this._ft;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#241f38'; g.fillRect(0, 0, 256, 256);
    const n = 4, s = 256 / n;
    for (let y = 0; y < n; y++){
      for (let x = 0; x < n; x++){
        const sh = 0.4 + Math.random() * 0.6;
        g.fillStyle = 'rgb(' + Math.round(56 + sh * 26) + ',' + Math.round(50 + sh * 22) + ',' + Math.round(82 + sh * 30) + ')';
        g.fillRect(x * s + 2.5, y * s + 2.5, s - 5, s - 5);
        g.fillStyle = 'rgba(255,255,255,.07)';
        g.fillRect(x * s + 4, y * s + 4, s - 8, 3);
      }
    }
    for (let i = 0; i < 700; i++){
      g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05).toFixed(3) + ')';
      g.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    this._ft = t;
    return t;
  },

  _floor(room, tint){
    const w = room.x1 - room.x0, d = room.z1 - room.z0;
    const tex = this._floorTex().clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, w / 4.2), Math.max(1, d / 4.2));
    const mat = new THREE.MeshToonMaterial({ color: new THREE.Color(tint || '#9d95cf'), map: tex, gradientMap: NH.Parts.gradientMap() });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((room.x0 + room.x1) / 2, 0.02, (room.z0 + room.z1) / 2);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  },

  _buildFloor(){
    this._floor(this.L.lounge, '#a49bd6');
    this._floor(this.L.corridor, '#8f88bd');
    this._floor(this.L.arena, '#9586c8');
    const rMat = new THREE.MeshBasicMaterial({ color: '#7c5cff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const r1 = new THREE.Mesh(new THREE.RingGeometry(5.4, 5.9, 48), rMat);
    r1.rotation.x = -Math.PI / 2; r1.position.set(0, 0.06, 281);
    this.group.add(r1);
    const r2 = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.45, 44), rMat.clone());
    r2.material.opacity = 0.34;
    r2.rotation.x = -Math.PI / 2; r2.position.set(0, 0.06, 281);
    this.group.add(r2);
    this.props.runeRing = r1;
    this.props.runeRing2 = r2;
    /* 남쪽 파라펫 너머 바닥 — 낮은 벽 아래로 보이드가 보이지 않게 */
    const ap = this._floor({ x0: -30, x1: 30, z0: 320.5, z1: 350 }, '#6a6490');
    ap.position.y = -0.03;
    const lr = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.75, 40),
      new THREE.MeshBasicMaterial({ color: '#67E8F9', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    lr.rotation.x = -Math.PI / 2; lr.position.set(0, 0.05, 311);
    this.group.add(lr);
    this.props.loungeRing = lr;
  },

  _addWall(x0, x1, z0, z1, h){
    const w = x1 - x0, d = z1 - z0, H = h || 5.4;
    const tex = NH.Parts.tex('brick').clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, w / 2.4), Math.max(1, H / 2.4));
    const mat = NH.Parts.clay('#6b6685', { roughness: 0.95, map: tex });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), mat);
    mesh.position.set((x0 + x1) / 2, H / 2 - 0.12, (z0 + z1) / 2);
    mesh.castShadow = true; mesh.receiveShadow = true;
    this.group.add(mesh);
    NH.Parts.addOutline(mesh, 0.5, 1.015);
    this.walls.push({ x0: x0, x1: x1, z0: z0, z1: z1 });
    return mesh;
  },

  _buildWalls(){
    const LOU = this.L.lounge, COR = this.L.corridor, AR = this.L.arena;
    const gm = this.L.gate.half;
    /* 카메라가 남쪽(아래)에서 보므로 남쪽 벽은 낮은 파라펫(1.1m), 안쪽 벽은 2.6m, 깊은 쪽은 5m */
    /* 라운지 */
    this._addWall(LOU.x0 - 1.2, LOU.x1 + 1.2, LOU.z1, LOU.z1 + 1.2, 1.1);
    this._addWall(LOU.x0 - 1.2, LOU.x0, LOU.z0 - 0.6, LOU.z1 + 1.2, 5.0);
    this._addWall(LOU.x1, LOU.x1 + 1.2, LOU.z0 - 0.6, LOU.z1 + 1.2, 5.0);
    this._addWall(LOU.x0 - 1.2, -gm, LOU.z0 - 0.6, LOU.z0 + 0.6, 2.6);
    this._addWall(gm, LOU.x1 + 1.2, LOU.z0 - 0.6, LOU.z0 + 0.6, 2.6);
    /* 통로 */
    this._addWall(COR.x0 - 1.2, COR.x0, COR.z0, COR.z1, 2.6);
    this._addWall(COR.x1, COR.x1 + 1.2, COR.z0, COR.z1, 2.6);
    /* 아레나 */
    this._addWall(AR.x0 - 1.2, AR.x0, AR.z0 - 0.6, AR.z1 + 0.6, 5.0);
    this._addWall(AR.x1, AR.x1 + 1.2, AR.z0 - 0.6, AR.z1 + 0.6, 5.0);
    this._addWall(AR.x0 - 1.2, AR.x1 + 1.2, AR.z0 - 1.2, AR.z0, 5.0);
    this._addWall(AR.x0 - 1.2, COR.x0, AR.z1, AR.z1 + 1.2, 1.2);
    this._addWall(COR.x1, AR.x1 + 1.2, AR.z1, AR.z1 + 1.2, 1.2);
  },

  _pillar(x, z){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#7b75a0', { roughness: 0.94, map: NH.Parts.tex('rock') });
    const stone2 = NH.Parts.clay('#5d5880', { roughness: 0.95 });
    const base = NH.Parts.cyl(1.02, 1.24, 0.46, stone2, 10); base.position.y = 0.23; g.add(base);
    const shaft = NH.Parts.cyl(0.6, 0.76, 4.3, stone, 10); shaft.position.y = 2.6; g.add(shaft);
    const cap = NH.Parts.box(1.48, 0.42, 1.48, stone2); cap.position.y = 4.9; g.add(cap);
    const trim = NH.Parts.torus(0.66, 0.075, NH.Parts.clay('#8f7fd6', { roughness: 0.6, emissive: '#5b46b8', emissiveIntensity: 0.5 }), 14);
    trim.position.y = 1.05; trim.rotation.x = Math.PI / 2; g.add(trim);
    NH.Parts.addOutline(g, 0.35, 1.03);
    g.position.set(x, 0, z);
    this.group.add(g);
    this.pillars.push({ x: x, z: z, r: 0.95 });
    return g;
  },

  _buildPillars(){
    this._pillar(-8.7, 303.0); this._pillar(8.7, 303.0);
    this._pillar(-8.7, 317.0); this._pillar(8.7, 317.0);
    this._pillar(-7.6, 276.5); this._pillar(7.6, 276.5);
    this._pillar(-7.6, 287.0); this._pillar(7.6, 287.0);
  },

  _torch(x, z, big){
    const g = new THREE.Group();
    const iron = NH.Parts.clay('#4a4666', { roughness: 0.7, metalness: 0.3 });
    const pole = NH.Parts.cyl(0.09, 0.13, 1.5, iron, 7); pole.position.y = 0.75; g.add(pole);
    const bowl = NH.Parts.cyl(0.36, 0.2, 0.3, iron, 10); bowl.position.y = 1.62; g.add(bowl);
    const flameMat = NH.Parts.clay(big ? '#ffb86b' : '#8fd7ff', { emissive: big ? '#ff7a1a' : '#22d3ee', emissiveIntensity: 2.0, roughness: 0.25, transparent: true, opacity: 0.94 });
    const flame = NH.Parts.cone(0.22, 0.62, flameMat, 7);
    flame.position.y = 1.98; flame.userData.noOutline = true; g.add(flame);
    const glow = NH.Parts.glowSprite(big ? '#ff9a3c' : '#5ce1ff', 2.6, 0.6);
    glow.position.y = 2.0; g.add(glow);
    NH.Parts.addOutline(g, 0.22, 1.04);
    g.position.set(x, 0, z);
    this.group.add(g);
    this.flames.push({ flame: flame, glow: glow, seed: Math.random() * 6.2, base: 0.9 + Math.random() * 0.2 });
    return g;
  },

  _buildTorches(){
    this._torch(-9.4, 305.2, false); this._torch(9.4, 305.2, false);
    this._torch(-9.4, 316.4, false); this._torch(9.4, 316.4, false);
    this._torch(-2.95, 296, false); this._torch(2.95, 296, false);
    this._torch(-11.4, 274.5, true); this._torch(11.4, 274.5, true);
    this._torch(-11.4, 288.0, true); this._torch(11.4, 288.0, true);
    /* 조명 3개만 (모바일 60FPS) */
    const la = new THREE.PointLight('#8b5cf6', 2.3, 30, 1.6);
    la.position.set(0, 6.2, 281); this.group.add(la);
    const ll = new THREE.PointLight('#7dd3fc', 2.0, 26, 1.6);
    ll.position.set(0, 5.6, 311); this.group.add(ll);
    const lc = new THREE.PointLight('#a78bfa', 1.3, 13, 1.8);
    lc.position.set(0, 4.0, 296); this.group.add(lc);
    this.props.lights = [la, ll, lc];
  },

  _buildLounge(){
    const L = this.L;
    /* 라운지 물체 원형 충돌체 (캐릭터가 올라타 겹치지 않게) */
    this.propCols = [
      { x: L.dummy.x, z: L.dummy.z, r: 0.62 },
      { x: L.spring.x, z: L.spring.z, r: 1.62 },
      { x: L.altar.x, z: L.altar.z, r: 1.42 },
      { x: L.rack.x, z: L.rack.z, r: 1.0 }
    ];
    /* ---- 연습용 허수아비 ---- */
    const dg = new THREE.Group();
    const wood = NH.Parts.clay('#8b6b46', { roughness: 0.9, map: NH.Parts.tex('bark') });
    const straw = NH.Parts.clay('#d9b971', { roughness: 0.95 });
    const post = NH.Parts.cyl(0.13, 0.17, 2.1, wood, 8); post.position.y = 1.05; dg.add(post);
    const cross = NH.Parts.box(1.9, 0.17, 0.17, wood); cross.position.y = 1.62; dg.add(cross);
    const torso = NH.Parts.cyl(0.36, 0.46, 0.92, straw, 12); torso.position.y = 1.18; dg.add(torso);
    const head = NH.Parts.sph(0.36, straw, 14); head.position.y = 1.92; head.scale.set(1, 1.05, 0.96); dg.add(head);
    const eyeMat = NH.Parts.clay('#2b2440', { roughness: 0.5 });
    for (const s of [-1, 1]){
      const e = NH.Parts.sph(0.062, eyeMat, 8); e.position.set(s * 0.13, 1.98, 0.3); dg.add(e);
    }
    const belt = NH.Parts.box(0.78, 0.12, 0.78, NH.Parts.clay('#a8603c', { roughness: 0.85 }));
    belt.position.y = 1.02; dg.add(belt);
    NH.Parts.addOutline(dg, 0.2, 1.04);
    dg.position.set(L.dummy.x, 0, L.dummy.z);
    dg.rotation.y = 0.5;
    this.group.add(dg);
    this.props.dummy = dg;
    /* 타겟 오브젝트 (죽지 않는 허수아비) */
    this.dummy = {
      pos: new THREE.Vector3(L.dummy.x, 0, L.dummy.z),
      radius: 0.72, alive: true, isBoss: false, isElite: false, custom: true, dungeon: true, isDummy: true,
      hp: 1, maxHp: 1, topY: 2.35, wobble: 0, def: { name: '연습용 허수아비', color: '#d9b971', kind: 'dummy' },
      name: '연습용 허수아비',
      update(dt){},
      damage(dmg, opts){
        NH.Dungeon.dummy.wobble = 1;
        NH.Hero.totalDamage += dmg;
        NH.Parts.flash([straw], 0xfff0c0, 0.9);
        NH.FX.floatText(new THREE.Vector3(L.dummy.x, 2.1, L.dummy.z), NH.Util.fmt(Math.round(dmg)), (opts && opts.crit) ? 'crit' : 'dmg');
        NH.FX.spawnSparks(new THREE.Vector3(L.dummy.x + (Math.random() - 0.5) * 0.5, 1.5, L.dummy.z + 0.3), '#ffe9b0', 4, { speed: 1.6, up: 2.2, life: 0.32 });
        if (NH.Audio) NH.Audio.wood();
      }
    };
    /* ---- 치유의 샘 ---- */
    const sg = new THREE.Group();
    const stone = NH.Parts.clay('#7f78a8', { roughness: 0.92, map: NH.Parts.tex('rock') });
    const basin = NH.Parts.cyl(1.55, 1.72, 0.44, stone, 16); basin.position.y = 0.22; sg.add(basin);
    const rim = NH.Parts.torus(1.5, 0.13, NH.Parts.clay('#9c90d8', { roughness: 0.8 }), 20);
    rim.position.y = 0.45; rim.rotation.x = Math.PI / 2; sg.add(rim);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.36, 28),
      new THREE.MeshBasicMaterial({ color: '#5ce1e6', transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.4; sg.add(water);
    this.props.springWater = water;
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const c = NH.Parts.cone(0.12, 0.42, NH.Parts.clay('#9ff7ff', { emissive: '#22d3ee', emissiveIntensity: 1.6, roughness: 0.25 }), 5);
      c.position.set(Math.cos(a) * 1.15, 0.62, Math.sin(a) * 1.15);
      c.userData.noOutline = true;
      sg.add(c);
    }
    const sglow = NH.Parts.glowSprite('#5ce1ff', 3.4, 0.42); sglow.position.y = 0.9; sg.add(sglow);
    NH.Parts.addOutline(sg, 0.35, 1.03);
    sg.position.set(L.spring.x, 0, L.spring.z);
    this.group.add(sg);
    this.props.spring = sg;

    /* ---- 3택 버프 제단 ---- */
    const ag = new THREE.Group();
    const base = NH.Parts.cyl(1.25, 1.42, 0.36, stone, 14); base.position.y = 0.18; ag.add(base);
    const col = NH.Parts.cyl(0.5, 0.62, 1.0, NH.Parts.clay('#5d5880', { roughness: 0.9 }), 10); col.position.y = 0.86; ag.add(col);
    const top = NH.Parts.box(1.7, 0.22, 1.0, stone); top.position.y = 1.45; ag.add(top);
    this.props.altarCrystals = [];
    this.BUFFS.forEach((b, i) => {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0),
        NH.Parts.clay(b.color, { emissive: b.color, emissiveIntensity: 1.5, roughness: 0.25, transparent: true, opacity: 0.95 }));
      c.position.set((i - 1) * 0.52, 1.95, 0);
      c.scale.set(0.8, 1.5, 0.8);
      ag.add(c);
      this.props.altarCrystals.push(c);
      const gl = NH.Parts.glowSprite(b.color, 1.5, 0.5);
      gl.position.copy(c.position); ag.add(gl);
      c.userData.glow = gl;
    });
    const aglow = NH.Parts.glowSprite('#a78bfa', 3.0, 0.38); aglow.position.y = 1.6; ag.add(aglow);
    this.props.altarGlow = aglow;
    NH.Parts.addOutline(ag, 0.3, 1.03);
    ag.position.set(L.altar.x, 0, L.altar.z);
    this.group.add(ag);
    this.props.altar = ag;

    /* ---- 무기 거치대 ---- */
    const rg = new THREE.Group();
    const wood2 = NH.Parts.clay('#8b6b46', { roughness: 0.9, map: NH.Parts.tex('bark') });
    for (const s of [-1, 1]){
      const p = NH.Parts.cyl(0.1, 0.13, 2.0, wood2, 7); p.position.set(s * 1.15, 1.0, 0); rg.add(p);
    }
    const beam = NH.Parts.box(2.5, 0.16, 0.16, wood2); beam.position.y = 1.95; rg.add(beam);
    const blade = NH.Parts.clay('#cdd7ee', { roughness: 0.35, metalness: 0.35 });
    for (let i = 0; i < 3; i++){
      const w = new THREE.Group();
      const b = NH.Parts.box(0.1, 1.1, 0.03, blade); b.position.y = 0.62; w.add(b);
      const guard = NH.Parts.box(0.34, 0.1, 0.08, NH.Parts.clay('#fbbf24', { roughness: 0.45, metalness: 0.3 })); guard.position.y = 0.06; w.add(guard);
      const grip = NH.Parts.cyl(0.05, 0.05, 0.34, NH.Parts.clay('#7a5230', { roughness: 0.9 }), 6); grip.position.y = -0.18; w.add(grip);
      w.position.set((i - 1) * 0.62, 0.78, 0.1);
      w.rotation.z = (i - 1) * 0.22;
      rg.add(w);
    }
    NH.Parts.addOutline(rg, 0.2, 1.04);
    rg.position.set(L.rack.x, 0, L.rack.z);
    rg.rotation.y = 1.1;
    this.group.add(rg);
    this.props.rack = rg;

    /* ---- 철창 문 ---- */
    const stone2 = NH.Parts.clay('#6b6685', { roughness: 0.95, map: NH.Parts.tex('brick') });
    for (const s of [-1, 1]){
      const jamb = NH.Parts.box(0.72, 5.2, 0.95, stone2);
      jamb.position.set(s * (L.gate.half + 0.36), 2.6, L.gate.z);
      this.group.add(jamb);
      NH.Parts.addOutline(jamb, 0.5, 1.02);
    }
    const lintel = NH.Parts.box(7.6, 0.8, 1.05, stone2);
    lintel.position.set(0, 5.1, L.gate.z);
    this.group.add(lintel);
    NH.Parts.addOutline(lintel, 0.5, 1.02);
    const bars = new THREE.Group();
    bars.position.set(0, 0, L.gate.z);
    const iron = NH.Parts.clay('#4b4767', { roughness: 0.6, metalness: 0.35 });
    for (let i = -3; i <= 3; i++){
      const bar = NH.Parts.cyl(0.1, 0.11, 4.3, iron, 6);
      bar.position.set(i * 0.84, 2.15, 0);
      bars.add(bar);
    }
    for (const y of [1.1, 3.3]){
      const hbar = NH.Parts.box(6.0, 0.15, 0.16, iron);
      hbar.position.set(0, y, 0); bars.add(hbar);
    }
    for (let i = -3; i <= 3; i++){
      const tip = NH.Parts.cone(0.1, 0.24, iron, 5);
      tip.position.set(i * 0.84, 4.42, 0); bars.add(tip);
    }
    NH.Parts.addOutline(bars, 0.09, 1.06);
    this.group.add(bars);
    this.props.gateBars = bars;
    this.props.gate = { open: false };
    this.gate = { open: false };
  },

  _buildArena(){
    const AR = this.L.arena;
    /* 부서진 석주 · 해골 장식 */
    const rubbleMat = NH.Parts.clay('#5a5478', { roughness: 0.95, map: NH.Parts.tex('rock') });
    for (let i = 0; i < 7; i++){
      const r = 0.25 + Math.random() * 0.4;
      const rock = NH.Parts.ico(r, rubbleMat, 0);
      rock.position.set(AR.x0 + 1.2 + Math.random() * (AR.x1 - AR.x0 - 2.4), r * 0.5, AR.z0 + 1.2 + Math.random() * (AR.z1 - AR.z0 - 2.4));
      rock.rotation.set(Math.random(), Math.random() * 3, Math.random());
      rock.scale.set(1.1, 0.7, 1);
      this.group.add(rock);
    }
    const bone = NH.Parts.clay('#efe6cf', { roughness: 0.7 });
    for (let i = 0; i < 5; i++){
      const skull = NH.Parts.sph(0.19, bone, 10);
      skull.scale.set(1, 0.88, 0.95);
      skull.position.set(-11 + Math.random() * 22, 0.17, 272 + Math.random() * 18);
      skull.rotation.y = Math.random() * 6;
      this.group.add(skull);
    }
    /* 보스 좌석 (북쪽 벽) */
    const throne = new THREE.Group();
    const tmat = NH.Parts.clay('#4b4569', { roughness: 0.92, map: NH.Parts.tex('rock') });
    const seat = NH.Parts.box(4.4, 0.6, 2.0, tmat); seat.position.y = 1.1; throne.add(seat);
    const back = NH.Parts.box(4.8, 3.6, 0.7, tmat); back.position.set(0, 3.0, -0.7); throne.add(back);
    for (const s of [-1, 1]){
      const arm = NH.Parts.box(0.5, 1.4, 1.8, tmat); arm.position.set(s * 2.3, 1.6, 0); throne.add(arm);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0),
      NH.Parts.clay('#c084fc', { emissive: '#a855f7', emissiveIntensity: 1.6, roughness: 0.25 }));
    gem.position.set(0, 4.2, -0.2); gem.scale.set(0.8, 1.5, 0.8); throne.add(gem);
    const tglow = NH.Parts.glowSprite('#c084fc', 4.0, 0.4); tglow.position.set(0, 4.2, -0.2); throne.add(tglow);
    NH.Parts.addOutline(throne, 0.4, 1.02);
    throne.position.set(0, 0, AR.z0 + 1.4);
    this.group.add(throne);
    this.props.throneGem = gem;

    /* ---- 귀환 포털 (보스 처치 후 활성) ---- */
    const pg = new THREE.Group();
    const frameMat = NH.Parts.clay('#6b6685', { roughness: 0.9, map: NH.Parts.tex('brick') });
    for (const s of [-1, 1]){
      const p = NH.Parts.cyl(0.32, 0.42, 4.0, frameMat, 8);
      p.position.set(s * 2.0, 2.0, 0); pg.add(p);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.2, 10, 34),
      NH.Parts.clay('#a78bfa', { emissive: '#7c3aed', emissiveIntensity: 1.3, roughness: 0.4, metalness: 0.2 }));
    ring.position.y = 2.5; pg.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32),
      new THREE.MeshBasicMaterial({ color: '#a78bfa', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    disc.position.y = 2.5; pg.add(disc);
    const swirl = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.7, 30),
      new THREE.MeshBasicMaterial({ color: '#e9d5ff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    swirl.position.y = 2.5; pg.add(swirl);
    const pbeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.5, 8, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: '#a78bfa', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    pbeam.position.y = 4.2; pg.add(pbeam);
    const pglow = NH.Parts.glowSprite('#c4b5fd', 5.0, 0.5); pglow.position.y = 2.5; pg.add(pglow);
    NH.Parts.addOutline(pg, 0.3, 1.02);
    pg.position.set(this.L.portal.x, 0, this.L.portal.z);
    pg.visible = false;
    this.group.add(pg);
    this.returnPortal = pg;
    this.props.portalDisc = disc;
    this.props.portalSwirl = swirl;
    this.props.portalGlow = pglow;
  },

  /* 마을 석조 포털 — 제단 뒤에 세운 아치 (오버월드 그룹) */
  _buildTownPortal(){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#6f6a92', { roughness: 0.92, map: NH.Parts.tex('brick') });
    for (const s of [-1, 1]){
      const p = NH.Parts.box(0.75, 4.6, 0.75, stone);
      p.position.set(s * 1.95, 2.3, 0); g.add(p);
    }
    const lintel = NH.Parts.box(4.7, 0.7, 0.85, stone);
    lintel.position.y = 4.6; g.add(lintel);
    const cap = NH.Parts.box(5.1, 0.3, 1.0, NH.Parts.clay('#5b5680', { roughness: 0.9 }));
    cap.position.y = 5.05; g.add(cap);
    const vortex = new THREE.Mesh(new THREE.CircleGeometry(1.6, 30),
      new THREE.MeshBasicMaterial({ color: '#a794ff', transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    vortex.position.set(0, 2.3, 0.02); g.add(vortex);
    const vring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.07, 8, 30),
      NH.Parts.clay('#c4b5fd', { emissive: '#8b5cf6', emissiveIntensity: 1.6, roughness: 0.3, transparent: true, opacity: 0.9 }));
    vring.position.set(0, 2.3, 0.05); g.add(vring);
    const glow = NH.Parts.glowSprite('#a794ff', 4.4, 0.4); glow.position.set(0, 2.3, 0.1); g.add(glow);
    NH.Parts.addOutline(g, 0.4, 1.02);
    g.position.set(this.L.town.x, 0, -8.2);
    const holder = NH.World.overworldGroup || NH.World.scene;
    holder.add(g);
    this.props.townVortex = vortex;
    this.props.townRing = vring;
    this.props.townGlow = glow;
  },

  /* 모달 [data-dg] 위임 */
  _bindModal(){
    const leave = document.getElementById('dgLeave');
    if (leave) leave.addEventListener('click', () => {
      if (!this.active) return;
      NH.UI.openModal('<h2>던전에서 나갈까요?</h2><p>진행 중인 전투와 던전 버프가 사라집니다.</p>' +
        '<button class="big-btn alt" data-dg="leave">나가기</button>' +
        '<button class="big-btn" data-act="closeModal" style="margin-top:8px">계속 싸우기</button>', '던전 탈출');
    });
    const card = document.getElementById('modalCard');
    if (!card) return;
    card.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dg]');
      if (!b) return;
      const act = b.dataset.dg;
      if (act === 'enter') this.enter();
      else if (act === 'buff') this.chooseBuff(b.dataset.id);
      else if (act === 'leave') this.exit();
      else if (act === 'leaveAsk'){
        NH.UI.openModal('<h2>던전에서 나갈까요?</h2><p>진행 중인 전투와 던전 버프가 사라집니다.</p>' +
          '<button class="big-btn alt" data-dg="leave">나가기</button>' +
          '<button class="big-btn" data-act="closeModal" style="margin-top:8px">계속 싸우기</button>', '던전 탈출');
      }
    });
  },

  /* ============================================================
   * 충돌 (던전 전용)
   * ============================================================ */
  _hitRect(x, z, r, w){
    const cx = x < w.x0 ? w.x0 : (x > w.x1 ? w.x1 : x);
    const cz = z < w.z0 ? w.z0 : (z > w.z1 ? w.z1 : z);
    const dx = x - cx, dz = z - cz;
    return dx * dx + dz * dz < r * r;
  },

  blocked(x, z, r){
    const R = r == null ? 0.42 : r;
    /* 8차: 라운지 물체(허수아비·샘·제단·거치대)도 충돌체로 막아 겹침 방지 */
    if (this.propCols){
      for (let i = 0; i < this.propCols.length; i++){
        const c = this.propCols[i];
        const dx = x - c.x, dz = z - c.z, rr = R + c.r;
        if (dx * dx + dz * dz < rr * rr) return true;
      }
    }
    if (x < -14.7 || x > 14.7 || z < 267.2 || z > 321.8) return true;
    for (let i = 0; i < this.walls.length; i++){
      if (this._hitRect(x, z, R, this.walls[i])) return true;
    }
    if (!this.gate.open && this._hitRect(x, z, R, { x0: -this.L.gate.half, x1: this.L.gate.half, z0: 299.45, z1: 300.55 })) return true;
    for (let i = 0; i < this.pillars.length; i++){
      const p = this.pillars[i];
      const dx = x - p.x, dz = z - p.z, rr = R + p.r;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    return false;
  },

  /* World.resolve 대체 — 벽 슬라이딩 (축 분리) */
  move(pos, radius, dx, dz){
    const r = radius || 0.42;
    const total = Math.hypot(dx, dz);
    const steps = Math.min(6, Math.max(1, Math.ceil(total / 0.26)));
    const sx = dx / steps, sz = dz / steps;
    for (let s = 0; s < steps; s++){
      const nx = pos.x + sx;
      if (!this.blocked(nx, pos.z, r)) pos.x = nx;
      const nz = pos.z + sz;
      if (!this.blocked(pos.x, nz, r)) pos.z = nz;
    }
    /* 끼임 탈출 */
    if (this.blocked(pos.x, pos.z, r * 0.85)){
      for (let ring = 1; ring <= 4; ring++){
        let moved = false;
        for (let i = 0; i < 12; i++){
          const a = (i / 12) * Math.PI * 2;
          const px = pos.x + Math.cos(a) * 0.3 * ring, pz = pos.z + Math.sin(a) * 0.3 * ring;
          if (!this.blocked(px, pz, r * 0.85)){ pos.x = px; pos.z = pz; moved = true; break; }
        }
        if (moved) break;
      }
    }
    return pos;
  },

  /* ============================================================
   * 진입 / 귀환
   * ============================================================ */
  enter(){
    if (this.active || !this.built) return false;
    NH.UI.closeModal();
    this.saved = { x: NH.Hero.pos.x, z: NH.Hero.pos.z };
    this.active = true;
    this.phase = 'lounge';
    this.buffs = {};
    this.altarUsed = false;
    this.springCd = 0;
    this.rackCd = 0;
    this.altarCd = 0;
    this.exitDwell = 0;
    this.dwell = {};
    this.gate.open = false;
    if (this.props.gateBars) this.props.gateBars.position.y = 0;
    this.clearBoss();
    this.resetAltarVisual();
    if (this.returnPortal) this.returnPortal.visible = false;

    NH.FX.clearAll();
    this.ensureDummyTarget();
    const h = NH.Hero;
    h.dead = false; h.returning = false; h.swimming = false;
    h.vel.set(0, 0, 0);
    h.hp = h.maxHp;
    h.invuln = 0.22;
    h.pos.set(this.L.spawn.x, 0, this.L.spawn.z);
    h.rig.root.position.set(h.pos.x, 0, h.pos.z);
    if (h.aura) h.aura.position.set(h.pos.x, 0.08, h.pos.z);
    if (h.auraLight) h.auraLight.position.set(h.pos.x, 1.3, h.pos.z);

    NH.World.overworldGroup.visible = false;
    this.group.visible = true;
    for (const e of NH.Enemies.list){ if (e.group) e.group.visible = false; }
    NH.Enemies.boss = null;
    if (NH.UI.hideBoss) NH.UI.hideBoss();

    this.applyAtmosphere();
    this.snapCamera();
    document.body.classList.add('dungeon-on');
    this.showHud();
    this.refreshBuffs();
    NH.UI.updateZone();
    NH.UI.updateAll();
    NH.Audio.teleport();
    NH.UI.toast('던전 · 심연의 회랑 입장', 'good');
    NH.UI.hint('허수아비로 연습 · 치유의 샘에서 회복 · 제단에서 버프 선택', 4600);
    NH.FX.ring(new THREE.Vector3(h.pos.x, 0.12, h.pos.z), '#a794ff', { to: 6, life: 0.8, from: 0.3 });
    NH.FX.spawnSparks(new THREE.Vector3(h.pos.x, 0.8, h.pos.z), '#c4b5fd', 26, { speed: 4, up: 5, life: 0.8 });
    return true;
  },

  exit(){
    if (!this.active) return false;
    if (NH.UI.modalOpen) NH.UI.closeModal();
    this.active = false;
    this.phase = 'idle';
    this.buffs = {};
    this.clearBoss();
    NH.FX.clearAll();
    if (this.dummy){
      const i = NH.Enemies.list.indexOf(this.dummy);
      if (i >= 0) NH.Enemies.list.splice(i, 1);
    }
    this.group.visible = false;
    NH.World.overworldGroup.visible = true;
    for (const e of NH.Enemies.list){ if (e.group) e.group.visible = true; }
    const h = NH.Hero;
    const gy = NH.World.getGroundHeight(this.L.town.x, this.L.town.z);
    h.dead = false; h.returning = false; h.swimming = false;
    h.vel.set(0, 0, 0);
    h.invuln = 0.4;
    if (h.hp < h.maxHp * 0.5) h.hp = Math.max(h.hp, h.maxHp * 0.5);
    h.pos.set(this.L.town.x, gy, this.L.town.z);
    h.rig.root.position.copy(h.pos);
    if (h.aura) h.aura.position.set(h.pos.x, 0.08, h.pos.z);
    if (h.auraLight) h.auraLight.position.set(h.pos.x, 1.3, h.pos.z);
    this.restoreAtmosphere();
    this.snapCamera();
    document.body.classList.remove('dungeon-on');
    if (NH.UI.hideBoss) NH.UI.hideBoss();
    this.hideHud();
    this.promptCd = NH.Game.elapsed + 6;
    NH.UI.updateZone();
    NH.UI.updateAll();
    NH.Audio.teleport();
    NH.UI.toast('마을로 안전하게 귀환했습니다', 'good');
    NH.FX.ring(h.pos.clone(), '#5ff0c6', { to: 5, life: 0.7, from: 0.3 });
    return true;
  },

  snapCamera(){
    const W = NH.World, h = NH.Hero;
    const gy = W.getGroundHeight(h.pos.x, h.pos.z);
    const focus = new THREE.Vector3(h.pos.x, gy + 0.85, h.pos.z - W.CAM.ahead);
    const off = new THREE.Vector3(0, Math.sin(W.CAM.pitch) * W.CAM.dist, Math.cos(W.CAM.pitch) * W.CAM.dist);
    W.camState.pos.copy(focus).add(off);
    W.camState.target.copy(focus);
    W.camState.dist = W.CAM.dist;
    W.camera.position.copy(W.camState.pos);
    W.camera.lookAt(W.camState.target);
  },

  applyAtmosphere(){
    const W = NH.World, S = W.scene;
    if (!this.lightBackup){
      this.lightBackup = {
        hemi: W.hemi ? W.hemi.intensity : 0.26,
        sun: W.sun ? W.sun.intensity : 0.6,
        hemiSky: W.hemi ? W.hemi.color.clone() : null,
        hemiGround: (W.hemi && W.hemi.groundColor) ? W.hemi.groundColor.clone() : null,
        density: S.fog ? S.fog.density : 0.0085
      };
    }
    if (S.fog){ S.fog.color.set('#171231'); S.fog.density = 0.026; }
    if (W.hemi){
      W.hemi.color.set('#8b7fe8');
      if (W.hemi.groundColor) W.hemi.groundColor.set('#2a2350');
      W.hemi.intensity = 0.6;
    }
    if (W.sun){ W.sun.intensity = 0.45; W.sun.color.set('#d8ccff'); }
    W.renderer.setClearColor(S.fog ? S.fog.color : 0x171231);
  },

  restoreAtmosphere(){
    const W = NH.World, S = W.scene, B = this.lightBackup;
    if (S.fog){ S.fog.color.set('#bfe6d8'); S.fog.density = B ? B.density : 0.0085; }
    if (W.hemi){
      if (B && B.hemiSky) W.hemi.color.copy(B.hemiSky);
      if (B && B.hemiGround && W.hemi.groundColor) W.hemi.groundColor.copy(B.hemiGround);
      W.hemi.intensity = B ? B.hemi : 0.26;
    }
    if (W.sun){ W.sun.intensity = B ? B.sun : 0.6; W.sun.color.set('#fff0cc'); }
    W.renderer.setClearColor(S.fog ? S.fog.color : 0xbfe6d8);
  },

  /* ============================================================
   * 보스
   * ============================================================ */
  startFight(){
    if (this.phase !== 'lounge') return null;
    this.phase = 'arena';
    const b = new NH.DungeonBoss(new THREE.Vector3(this.L.boss.x, 0, this.L.boss.z), this.L.arena);
    this.boss = b;
    NH.Enemies.list.push(b);
    NH.Enemies.boss = b;
    NH.UI.showBoss(b);
    this.showBossIntro(b);
    NH.Audio.bossRoar();
    NH.World.shake(0.36);
    NH.FX.ring(new THREE.Vector3(this.L.boss.x, 0.12, this.L.boss.z), '#a894ff', { to: 10, life: 1.0, from: 0.4 });
    NH.FX.beam(new THREE.Vector3(this.L.boss.x, 0, this.L.boss.z), '#a894ff', { height: 14, life: 1.1, r0: 0.4, r1: 2.0, opacity: 0.3 });
    document.body.classList.add('boss-on');
    return b;
  },

  clearBoss(){
    if (this.boss){
      const b = this.boss;
      for (const pp of (b.pending || [])) this.disposeTg(pp);
      b.pending = [];
      b.alive = false;
      if (b.group && b.group.parent) b.group.parent.remove(b.group);
      const i = NH.Enemies.list.indexOf(b);
      if (i >= 0) NH.Enemies.list.splice(i, 1);
      this.boss = null;
    }
    NH.Enemies.boss = null;
  },

  resetFight(){
    this.clearBoss();
    this.phase = 'lounge';
    this.exitDwell = 0;
    if (this.returnPortal) this.returnPortal.visible = false;
    if (NH.UI.hideBoss) NH.UI.hideBoss();
    document.body.classList.remove('boss-on');
  },

  respawnHero(){
    const h = NH.Hero;
    h.pos.set(this.L.spawn.x, 0, this.L.spawn.z);
    h.rig.root.position.set(h.pos.x, 0, h.pos.z);
    h.vel.set(0, 0, 0);
    h.returning = false;
    this.snapCamera();
    this.resetFight();
    NH.UI.hint('던전 입구에서 다시 시작합니다 · 버프는 유지됩니다', 3600);
  },

  onBossDead(boss){
    if (this.phase === 'cleared') return;
    this.phase = 'cleared';
    NH.Enemies.boss = null;
    if (NH.UI.hideBoss) NH.UI.hideBoss();
    document.body.classList.remove('boss-on');
    const st = NH.Progress.state;
    st.counters.dungeon = (st.counters.dungeon || 0) + 1;
    st.counters.boss = (st.counters.boss || 0) + 1;
    NH.Progress.dailyEvent('boss', 1);
    NH.Hero.addUltCharge(30);
    const gold = Math.round(1600 * (1 + st.level * 0.22));
    const gems = 45 + Math.floor(st.level * 1.6);
    NH.Progress.addGold(gold);
    NH.Progress.addGems(gems);
    NH.Progress.addXp(Math.round(420 * (1 + st.level * 0.2)));
    NH.Progress.save();
    NH.UI.toast('보스 처치 · 골드 +' + NH.Util.fmt(gold) + ' · 보석 +' + gems, 'gold');
    NH.UI.hint('보상 폭포수가 쏟아집니다 · 귀환 포털로 마을에 돌아가세요', 4200);
    this.rewardFountain(boss.pos.clone());
    NH.Game.schedule(1.1, () => this.spawnReturnPortal());
    this.refreshBuffs();
    this.setPhaseLabel('보스 처치 · 귀환');
  },

  rewardFountain(center){
    const types = ['ancient_gold_pile', 'gem_pink', 'gem_ruby', 'gem_sapphire', 'rune_tablet', 'golden_key',
      'crown_jelly_core', 'gold', 'xp_gem', 'gem_emerald', 'gold', 'gem_pink'];
    let wave = 0;
    const dropWave = () => {
      for (let i = 0; i < 5; i++){
        const a = Math.random() * Math.PI * 2;
        const rr = 0.6 + Math.random() * 1.8;
        const t = types[Math.floor(Math.random() * types.length)];
        const p = new THREE.Vector3(center.x + Math.cos(a) * rr, 2.0 + Math.random() * 1.6, center.z + Math.sin(a) * rr);
        NH.Loot._add(t, p);
      }
      NH.FX.spawnSparks(new THREE.Vector3(center.x, 0.7, center.z), '#ffe066', 12, { speed: 5, up: 8, life: 0.7 });
      NH.FX.ring(new THREE.Vector3(center.x, 0.12, center.z), '#ffd166', { to: 4 + wave, life: 0.5, from: 0.3 });
      wave++;
      if (wave < 5) NH.Game.schedule(0.26, dropWave);
    };
    dropWave();
  },

  spawnReturnPortal(){
    if (!this.returnPortal) return;
    this.returnPortal.visible = true;
    NH.FX.beam(new THREE.Vector3(this.L.portal.x, 0, this.L.portal.z), '#c4b5fd', { height: 10, life: 1.0, r0: 0.3, r1: 1.4, opacity: 0.28 });
    NH.FX.ring(new THREE.Vector3(this.L.portal.x, 0.12, this.L.portal.z), '#c4b5fd', { to: 7, life: 0.9, from: 0.3 });
    NH.Audio.teleport();
    NH.UI.toast('귀환 포털이 활성화되었습니다', 'good');
  },

  /* ============================================================
   * 매 프레임
   * ============================================================ */
  update(dt, elapsed){
    if (!this.built) return;
    if (!this.active){
      this.checkTownPortal();
      this.animateTown(dt, elapsed);
      return;
    }
    this.t += dt;
    this.animateFlames(dt, elapsed);
    const h = NH.Hero;
    if (!h || h.dead) return;

    /* 철창 문 자동 개방 */
    if (!this.gate.open && this.phase === 'lounge'){
      const d = Math.hypot(h.pos.x, h.pos.z - this.L.gate.z);
      if (d < 5.0 && h.pos.z > this.L.gate.z - 0.5 && h.pos.z < this.L.gate.z + 6.0) this.openGate();
    }
    if (this.gate.open && this.props.gateBars && this.props.gateBars.position.y < 4.25){
      this.props.gateBars.position.y = Math.min(4.25, this.props.gateBars.position.y + dt * 4.4);
    }

    /* 허수아비 반응 */
    this.tickDummy(dt);

    if (this.phase === 'lounge'){
      this.tickLounge(dt, elapsed);
      /* 보스방 진입 */
      if (h.pos.z < 293.2) this.startFight();
    } else if (this.phase === 'arena'){
      if (this.boss && this.boss.alive) this.boss.update(dt, elapsed);
    } else if (this.phase === 'cleared'){
      this.tickCleared(dt, elapsed);
    }

    /* 포털 연출 */
    if (this.returnPortal && this.returnPortal.visible){
      if (this.props.portalDisc) this.props.portalDisc.rotation.z += dt * 1.1;
      if (this.props.portalSwirl) this.props.portalSwirl.rotation.z -= dt * 1.8;
      if (this.props.portalGlow) this.props.portalGlow.material.opacity = 0.3 + Math.sin(elapsed * 3) * 0.12;
      if (this.props.runeRing) this.props.runeRing.material.opacity = 0.36 + Math.sin(elapsed * 2) * 0.16;
    }
    /* 아레나 룬 */
    if (this.props.runeRing2) this.props.runeRing2.rotation.z += dt * 0.18;
    if (this.props.throneGem) this.props.throneGem.rotation.y += dt * 0.7;
    if (this.props.loungeRing) this.props.loungeRing.rotation.z += dt * 0.1;
    /* 샘 물결 */
    if (this.props.springWater) this.props.springWater.material.opacity = 0.62 + Math.sin(elapsed * 2.4) * 0.1;
    /* 제단 크리스탈 */
    if (!this.altarUsed){
      (this.props.altarCrystals || []).forEach((c, i) => {
        c.rotation.y += dt * (0.9 + i * 0.2);
        c.position.y = 1.95 + Math.sin(elapsed * 1.8 + i) * 0.09;
        if (c.userData.glow) c.userData.glow.position.y = c.position.y;
      });
    }
    NH.World.renderer.setClearColor(NH.World.scene.fog ? NH.World.scene.fog.color : 0x171231);
  },

  tickDummy(dt){
    if (!this.props.dummy || !this.dummy) return;
    if (this.dummy.wobble > 0){
      this.dummy.wobble = Math.max(0, this.dummy.wobble - dt * 3);
      this.props.dummy.rotation.z = Math.sin(this.dummy.wobble * 26) * 0.13 * this.dummy.wobble;
    }
  },

  tickLounge(dt, elapsed){
    const h = NH.Hero;
    const L = this.L;
    /* 치유의 샘 */
    this.springCd = Math.max(0, this.springCd - dt);
    const ds = Math.hypot(h.pos.x - L.spring.x, h.pos.z - L.spring.z);
    if (ds < 2.2 && this.springCd <= 0 && h.hp < h.maxHp - 0.5){
      this.springCd = 6;
      h.hp = h.maxHp;
      NH.Audio.heal();
      NH.FX.ring(new THREE.Vector3(L.spring.x, 0.12, L.spring.z), '#5ff0c6', { to: 5, life: 0.8, from: 0.4 });
      NH.FX.spawnSparks(new THREE.Vector3(L.spring.x, 1.0, L.spring.z), '#9ff7ff', 26, { speed: 3, up: 5, life: 0.9 });
      NH.FX.floatText(h.pos.clone().add(new THREE.Vector3(0, 1.7, 0)), '+HP FULL', 'gain', { color: '#8ff8d6', size: 18 });
      NH.UI.toast('치유의 샘 · HP 완전 회복', 'good');
      NH.UI.updateBars();
    }
    /* 버프 제단 */
    if (!this.altarUsed && NH.Game.elapsed > this.altarCd && !NH.UI.modalOpen){
      const da = Math.hypot(h.pos.x - L.altar.x, h.pos.z - L.altar.z);
      if (da < 2.4 && !h.moving){
        this.dwell.altar = (this.dwell.altar || 0) + dt;
        if (this.dwell.altar > 0.45){
          this.dwell.altar = 0;
          this.altarCd = NH.Game.elapsed + 4;
          this.openBuffModal();
        }
      } else this.dwell.altar = 0;
    }
    /* 무기 거치대 */
    this.rackCd = Math.max(0, this.rackCd - dt);
    if (this.rackCd <= 0 && !NH.UI.modalOpen){
      const dr = Math.hypot(h.pos.x - L.rack.x, h.pos.z - L.rack.z);
      if (dr < 2.2 && !h.moving){
        this.dwell.rack = (this.dwell.rack || 0) + dt;
        if (this.dwell.rack > 0.5){
          this.dwell.rack = 0;
          this.rackCd = 5;
          this.openRackModal();
        }
      } else this.dwell.rack = 0;
    }
    if (this.props.springGlowHint === undefined) this.props.springGlowHint = true;
    if (ds < 2.2) NH.UI.hint('치유의 샘 · HP가 회복됩니다', 1200);
    else if (this.altarUsed && Math.hypot(h.pos.x - L.altar.x, h.pos.z - L.altar.z) < 2.4) NH.UI.hint('이미 문장을 새겼습니다', 1000);
  },

  tickCleared(dt, elapsed){
    const h = NH.Hero;
    const d = Math.hypot(h.pos.x - this.L.portal.x, h.pos.z - this.L.portal.z);
    if (d < 2.2){
      this.exitDwell += dt;
      NH.UI.hint('귀환 포털 · 잠시 머무르면 마을로 돌아갑니다', 900);
      if (this.exitDwell > 0.55) this.exit();
    } else this.exitDwell = 0;
  },

  openGate(){
    if (this.gate.open) return;
    this.gate.open = true;
    NH.Audio.ui();
    NH.Audio.smash();
    NH.World.shake(0.14);
    NH.FX.spawnSparks(new THREE.Vector3(0, 4.2, this.L.gate.z), '#9fb8ff', 14, { speed: 2, up: 3, life: 0.5 });
    NH.UI.toast('철창이 열렸습니다 · 보스의 기운이 느껴집니다', 'warn');
    this.setPhaseLabel('보스 아레나');
  },

  animateFlames(dt, elapsed){
    for (let i = 0; i < this.flames.length; i++){
      const f = this.flames[i];
      const k = 1 + Math.sin(elapsed * 9 + f.seed) * 0.1 + Math.sin(elapsed * 14.7 + f.seed * 2) * 0.06;
      f.flame.scale.set(f.base * (1.02 - (k - 0.9)), f.base * k, f.base * (1.02 - (k - 0.9)));
      f.glow.material.opacity = 0.42 + (k - 1) * 0.9;
    }
  },

  animateTown(dt, elapsed){
    if (!this.props.townVortex) return;
    this.props.townVortex.material.opacity = 0.34 + Math.sin(elapsed * 2.2) * 0.12;
    this.props.townVortex.rotation.z += dt * 0.5;
    this.props.townRing.rotation.z -= dt * 0.9;
    this.props.townGlow.material.opacity = 0.22 + Math.sin(elapsed * 2.8) * 0.1;
  },

  checkTownPortal(){
    if (!NH.Game.started || NH.Game.paused) return;
    if (NH.UI.modalOpen || NH.UI.sheetOpen) return;
    const h = NH.Hero;
    if (!h || h.dead) return;
    if (NH.Game.elapsed < this.promptCd) return;
    const d = Math.hypot(h.pos.x - this.L.town.x, h.pos.z - this.L.town.z);
    if (d < 1.9){
      this.promptCd = NH.Game.elapsed + 7;
      this.openEnterModal();
    }
  },

  /* ============================================================
   * 모달 / HUD
   * ============================================================ */
  _svg(kind, size){
    const S = 'stroke="#090d16" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const s = size || 26;
    let inner = '';
    if (kind === 'portal'){
      inner = '<path d="M5 21V9a7 7 0 0114 0v12" fill="none" stroke="#A794FF" stroke-width="3.4" ' + S + '/>' +
        '<path d="M8.6 21V9.4a3.4 3.4 0 016.8 0V21" fill="#7C3AED" ' + S + '/>' +
        '<circle cx="12" cy="12.4" r="1.6" fill="#E9D5FF" ' + S + '/>';
    } else if (kind === 'dummy'){
      inner = '<path d="M12 21v-9" stroke="#8B5A2B" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M5.6 12.6h12.8" stroke="#8B5A2B" stroke-width="2.8" stroke-linecap="round"/>' +
        '<rect x="8.4" y="9.2" width="7.2" height="6.4" rx="2" fill="#D9B971" ' + S + '/>' +
        '<circle cx="12" cy="6.4" r="3.2" fill="#F0D394" ' + S + '/>' +
        '<circle cx="10.8" cy="6.2" r=".6" fill="#2B2440"/><circle cx="13.2" cy="6.2" r=".6" fill="#2B2440"/>';
    } else if (kind === 'spring'){
      inner = '<path d="M4 14.6c0 2.6 3.6 4.6 8 4.6s8-2 8-4.6-3.6-4.6-8-4.6-8 2-8 4.6z" fill="#5CE1E6" ' + S + '/>' +
        '<path d="M8 10.4c0-2 1.8-3.6 4-3.6s4 1.6 4 3.6" fill="none" stroke="#0E7490" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M12 3.2c1.6 1.8 2.4 2.9 2.4 3.9a2.4 2.4 0 01-4.8 0c0-1 .8-2.1 2.4-3.9z" fill="#A5F3FC" ' + S + '/>';
    } else if (kind === 'altar'){
      inner = '<rect x="8.4" y="10.6" width="7.2" height="8" rx="1.6" fill="#C4B5FD" ' + S + '/>' +
        '<path d="M9.4 13.2h5.2M9.4 15.4h3.6" stroke="#4C1D95" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="6.6" cy="5.6" r="1.5" fill="#67E8F9" ' + S + '/>' +
        '<circle cx="17.4" cy="5.6" r="1.5" fill="#FF6B6B" ' + S + '/>' +
        '<circle cx="12" cy="4.6" r="2.2" fill="#FDE047" ' + S + '/>';
    } else if (kind === 'sword'){
      inner = '<g transform="rotate(42 12 12)"><path d="M10.6 2.4h2.8v12H10.6z" fill="#FF6B6B" ' + S + '/>' +
        '<path d="M8 14h8v2.4H8z" fill="#FBBF24" ' + S + '/><path d="M10.9 16.2h2.2v4h-2.2z" fill="#8B5A2B" ' + S + '/>' +
        '<circle cx="12" cy="21.2" r="1.4" fill="#FBBF24" ' + S + '/></g>';
    } else if (kind === 'bolt'){
      inner = '<path d="M13.6 2.6L6 13.4h4.4l-1.6 8 8-11.4h-4.6z" fill="#67E8F9" ' + S + '/>' +
        '<path d="M13.6 2.6l-2 6" stroke="#fff" stroke-width="1.4" opacity=".6"/>';
    } else if (kind === 'boot'){
      inner = '<path d="M7.4 3.4h4.2v7.2l4.6 3.4c1.4 1 2.2 2.2 2.2 3.6 0 1.4-1.2 2.4-2.8 2.4H7.4z" fill="#A78BFA" ' + S + '/>' +
        '<path d="M7.4 7.6h4.2" stroke="#4C1D95" stroke-width="1.8"/>' +
        '<path d="M12.4 12.2l-1.8 2.4 2.6 1.4" fill="none" stroke="#EDE9FE" stroke-width="1.6" stroke-linecap="round"/>';
    } else if (kind === 'boss'){
      inner = '<path d="M5.2 9.2L6.6 4l3.2 2.6L12 3.6l2.2 3L17.4 4l1.4 5.2" fill="#A78BFA" ' + S + '/>' +
        '<path d="M4.6 10.2h14.8v6.2c0 2-1.6 3.4-3.6 3.4H8.2c-2 0-3.6-1.4-3.6-3.4z" fill="#2B2440" ' + S + '/>' +
        '<circle cx="9" cy="13.4" r="1.5" fill="#FF5D78"/><circle cx="15" cy="13.4" r="1.5" fill="#FF5D78"/>';
    } else if (kind === 'reward'){
      inner = '<path d="M4 10.6l8-6.6 8 6.6v8.2a1.6 1.6 0 01-1.6 1.6H5.6A1.6 1.6 0 014 18.8z" fill="#FACC15" ' + S + '/>' +
        '<path d="M9.6 20.4v-5.2h4.8v5.2" fill="#FDE68A" ' + S + '/>' +
        '<path d="M12 3.4l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#FFF7CC"/>';
    } else if (kind === 'gate'){
      inner = '<path d="M4.6 4.6h14.8v16H4.6z" fill="#4B4767" ' + S + '/>' +
        '<path d="M8.4 4.6v16M12 4.6v16M15.6 4.6v16" stroke="#CBD5E1" stroke-width="1.8"/>';
    } else {
      inner = '<circle cx="12" cy="12" r="8" fill="#94A3B8" ' + S + '/>';
    }
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' + inner + '</svg>';
  },

  openEnterModal(){
    const row = (kind, title, sub) => '<div class="dg-step"><span class="ds-ico">' + this._svg(kind, 22) + '</span><b>' + title + '</b><small>' + sub + '</small></div>';
    NH.UI.openModal('<h2>석조 포털 · 심연의 회랑</h2>' +
      '<p>포털이 낮게 울린다 · 던전 전용 필드로 이동합니다<br><b style="color:#FFD166">권장 레벨 20 이상 · 장판을 피하지 않으면 위험합니다</b></p>' +
      '<div class="dg-steps">' +
      row('dummy', '4-2 대기 라운지', '허수아비 연습 · 치유의 샘 · 3택 버프 제단') +
      row('gate', '철창 문', '다가가면 보스 아레나로 통로가 열립니다') +
      row('boss', '4-3 보스', '원형·부채꼴 장판 · 50% 광폭화 2중 장판') +
      row('reward', '보상 폭포수', '3D 전리품 분수 · 귀환 포털로 마을 복귀') +
      '</div>' +
      '<button class="big-btn emerald" data-dg="enter" style="margin-top:10px">던전 입장</button>' +
      '<button class="big-btn" data-act="closeModal" style="margin-top:8px">나중에</button>', '심연의 회랑');
  },

  openBuffModal(){
    if (this.altarUsed) return;
    const cards = this.BUFFS.map(b => {
      const ico = b.id === 'atk' ? 'sword' : (b.id === 'aspd' ? 'bolt' : 'boot');
      return '<button class="dg-buff" data-dg="buff" data-id="' + b.id + '" style="--c:' + b.color + '">' +
        '<span class="dg-bi">' + this._svg(ico, 26) + '</span>' +
        '<b>' + b.name + '</b><small>' + b.desc + '</small></button>';
    }).join('');
    NH.UI.openModal('<h2>로그라이크 제단</h2><p>던전에서만 쓰는 문장 하나를 새기세요 · 1회 선택</p>' +
      '<div class="dg-buffs">' + cards + '</div>', '버프 제단');
    NH.Audio.ui();
  },

  chooseBuff(id){
    if (this.altarUsed) return;
    const b = this.BUFFS.find(x => x.id === id);
    if (!b) return;
    this.altarUsed = true;
    this.buffs[b.stat] = b.mul;
    if (b.stat === 'move') this.buffs.crit = 0.12;
    NH.UI.closeModal();
    NH.Audio.levelUp();
    NH.FX.beam(new THREE.Vector3(this.L.altar.x, 0, this.L.altar.z), b.color, { height: 11, life: 0.8, r0: 0.3, r1: 1.5 });
    NH.FX.ring(new THREE.Vector3(this.L.altar.x, 0.12, this.L.altar.z), b.color, { to: 6, life: 0.7, from: 0.4 });
    NH.FX.spawnSparks(new THREE.Vector3(this.L.altar.x, 1.9, this.L.altar.z), b.color, 26, { speed: 4, up: 5, life: 0.85 });
    NH.UI.toast(b.name + ' 선택 · ' + b.desc, 'gold');
    this.dimAltar(b.stat);
    this.refreshBuffs();
  },

  dimAltar(keep){
    (this.props.altarCrystals || []).forEach((c) => {
      c.material.opacity = 0.26;
      c.material.emissiveIntensity = 0.3;
      if (c.userData.glow) c.userData.glow.material.opacity = 0.08;
    });
    if (this.props.altarGlow) this.props.altarGlow.material.opacity = 0.1;
  },

  resetAltarVisual(){
    this.altarUsed = false;
    (this.props.altarCrystals || []).forEach((c) => {
      c.material.opacity = 0.95;
      c.material.emissiveIntensity = 1.5;
      if (c.userData.glow) c.userData.glow.material.opacity = 0.5;
      c.position.y = 1.95;
    });
    if (this.props.altarGlow) this.props.altarGlow.material.opacity = 0.38;
  },

  openRackModal(){
    const eq = NH.Progress.state.equipped.map(uid => NH.Progress.weaponByUid(uid)).filter(Boolean);
    const rows = eq.length ? eq.map(w => {
      const fam = NH_DATA.WEAPON.familyById(w.baseId);
      return '<div class="dg-wrow"><span class="dg-wi">' + NH.Icons.weapon(w.baseId, fam.tint, w.grade, 26) + '</span>' +
        '<b>' + NH_DATA.WEAPON.displayName(w) + '</b><em>+' + w.level + '</em></div>';
    }).join('') : '<p>장착된 무기가 없습니다</p>';
    NH.UI.openModal('<h2>무기 거치대</h2><p>지금 장비와 강화 상태를 확인하세요</p>' +
      '<div class="dg-wlist">' + rows + '</div>' +
      '<button class="big-btn emerald" data-act="goto" data-p="weapons" style="margin-top:10px">장비 탭 열기</button>' +
      '<button class="big-btn" data-act="closeModal" style="margin-top:8px">닫기</button>', '무기 거치대');
    NH.Audio.ui();
  },

  showBossIntro(b){
    const el = document.getElementById('bossIntro');
    if (!el) return;
    const n = document.getElementById('bossIntroName');
    const t = document.getElementById('bossIntroTitle');
    if (n) n.textContent = b.name;
    if (t) t.textContent = b.title || 'DUNGEON BOSS';
    el.classList.remove('hidden');
    el.classList.add('on');
    clearTimeout(this._introT);
    this._introT = setTimeout(() => { el.classList.remove('on'); el.classList.add('hidden'); }, 1500);
  },

  showHud(){
    const el = document.getElementById('dgHud');
    if (el) el.classList.remove('hidden');
    this.setPhaseLabel('대기 라운지');
  },
  hideHud(){
    const el = document.getElementById('dgHud');
    if (el) el.classList.add('hidden');
  },
  setPhaseLabel(txt){
    const el = document.getElementById('dgPhase');
    if (el) el.textContent = txt;
  },
  refreshBuffs(){
    const wrap = document.getElementById('dgBuffs');
    if (!wrap) return;
    const on = this.BUFFS.filter(b => this.buffs[b.stat]);
    if (!on.length){ wrap.innerHTML = ''; return; }
    wrap.innerHTML = on.map(b => '<span class="dg-bchip" style="--c:' + b.color + '">' + b.desc + '</span>').join('');
  },

  /* 던전 미니맵 */
  drawMinimap(ctx, hero, enemies, size){
    const S = size || 120;
    const dpr = 2;
    ctx.clearRect(0, 0, S * dpr, S * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = '#0B0A1A'; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); ctx.clip();
    const range = 26;
    const k = S / (range * 2);
    const cx = hero ? hero.pos.x : 0, cz = hero ? hero.pos.z : 311;
    const tx = x => S / 2 + (x - cx) * k;
    const tz = z => S / 2 + (z - cz) * k;
    const room = (r, fill) => {
      ctx.fillStyle = fill;
      ctx.fillRect(tx(r.x0), tz(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k);
      ctx.strokeStyle = 'rgba(167,148,255,.6)'; ctx.lineWidth = 1;
      ctx.strokeRect(tx(r.x0), tz(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k);
    };
    room(this.L.lounge, '#2b2550');
    room(this.L.arena, '#33275a');
    room(this.L.corridor, '#2b2550');
    /* 철창 */
    ctx.fillStyle = this.gate.open ? 'rgba(95,240,198,.55)' : '#8b86c8';
    ctx.fillRect(tx(-this.L.gate.half), tz(this.L.gate.z), this.L.gate.half * 2 * k, 1.6);
    /* 오브젝트 */
    const dot = (x, z, col, r) => {
      ctx.beginPath(); ctx.arc(tx(x), tz(z), r || 2.6, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.2; ctx.stroke();
    };
    dot(this.L.dummy.x, this.L.dummy.z, '#D9B971');
    dot(this.L.spring.x, this.L.spring.z, '#5CE1E6');
    dot(this.L.altar.x, this.L.altar.z, this.altarUsed ? '#6b6a8a' : '#A78BFA');
    if (this.returnPortal && this.returnPortal.visible) dot(this.L.portal.x, this.L.portal.z, '#C4B5FD', 3.2);
    /* 적 */
    for (const e of (enemies || [])){
      if (!e.alive || !e.dungeon) continue;
      if (e.isBoss){
        dot(e.pos.x, e.pos.z, '#DC2626', 4.4);
      } else if (!e.isDummy) dot(e.pos.x, e.pos.z, '#EF4444', 2.2);
    }
    /* 영웅 */
    if (hero){
      ctx.beginPath(); ctx.arc(tx(hero.pos.x), tz(hero.pos.z), 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFE066'; ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  },

  /* 테스트 훅 */
  debug: {
    enter(){ return NH.Dungeon.enter(); },
    exit(){ return NH.Dungeon.exit(); },
    state(){ const d = NH.Dungeon; return { active: d.active, phase: d.phase, buffs: d.buffs, gate: d.gate.open, altar: d.altarUsed, boss: d.boss ? { hp: d.boss.hp, max: d.boss.maxHp, enraged: d.boss.enraged } : null, portal: !!(d.returnPortal && d.returnPortal.visible), hero: { x: NH.Hero.pos.x, z: NH.Hero.pos.z } }; },
    openGate(){ NH.Dungeon.openGate(); },
    fight(){ return NH.Dungeon.startFight(); },
    killBoss(){ if (NH.Dungeon.boss) NH.Dungeon.boss.die(); },
    hurtBoss(p){ if (NH.Dungeon.boss) NH.Dungeon.boss.hp = NH.Dungeon.boss.maxHp * p; },
    teleport(x, z){ NH.Hero.pos.set(x, 0, z); NH.Hero.rig.root.position.set(x, 0, z); NH.Dungeon.snapCamera(); },
    fountain(){ NH.Dungeon.rewardFountain(new THREE.Vector3(NH.Dungeon.L.boss.x, 0, NH.Dungeon.L.boss.z)); },
    buff(id){ NH.Dungeon.chooseBuff(id); }
  }
};
