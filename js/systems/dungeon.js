/* ============================================================
 * 냥이 무쌍 · 7차 업데이트: 던전 3부작
 *  4-1  석조 포털 입장 + 독립 3D 던전 필드(overworldGroup ↔ dungeonGroup)
 *  4-2  대기 라운지 — 회복 모닥불 · 상점/교환 · 정비소 · 안내 석상 · 보스 방 포털 (+ 허수아비·제단)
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
    this.speed = 2.3;
    this.level = st.level;
    this.lv = st.level;            /* 이름표 Lv 표기용 */
    this.def = { name: this.name, color: '#a894ff', kind: 'bossCat', gold: 0, gems: 0, xp: 0 };

    /* 9-6차: 주인공(SCALE 2.5 · 높이 약 4m) 대비 보스 체급 2.0배 이상.
       모델을 먼저 1배로 세워 실제 높이를 재고, 목표 높이에 맞춰 스케일을 계산한다. */
    const built = NH.Monsters.build('bossCat', '#a894ff', 1);
    this.model = built;
    this.group = built.group;
    this.mats = built.mats;
    const heroH = this.heroHeight();
    const bb0 = new THREE.Box3().setFromObject(this.group);
    const nativeTop = Math.max(1.0, bb0.max.y);
    const targetTop = Math.max(6.2, heroH * 2.05);
    const bodyK = NH.Util.clamp(targetTop / nativeTop, 1.3, 3.4);
    this.group.scale.setScalar(bodyK);
    this.bodyScale = bodyK;
    const bb1 = new THREE.Box3().setFromObject(this.group);
    /* 몸통 폭(그림자·링 제외)은 머리 높이의 약 0.62배 — 충돌 반경도 이에 맞춘다 */
    this.radius = NH.Util.clamp(bb1.max.y * 0.29, 2.0, 3.0);
    this.topY = Math.max(4.5, bb1.max.y);
    const inv = 1 / bodyK;              /* 그룹 스케일을 되돌려 월드 단위로 링을 그린다 */
    this.pos = new THREE.Vector3(pos.x, 0, pos.z);
    this.group.position.copy(this.pos);
    this.group.rotation.y = Math.PI;
    NH.World.scene.add(this.group);

    /* 그림자 · 발밑 링 — 커진 체급에 맞춰 반경도 함께 키운다 */
    const sh = new THREE.Mesh(new THREE.CircleGeometry(this.radius * 1.02 * inv, 26),
      new THREE.MeshBasicMaterial({ color: 0x0a0a18, transparent: true, opacity: 0.34, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03 * inv;
    this.group.add(sh);
    const ring = new THREE.Mesh(new THREE.RingGeometry(this.radius * 0.96 * inv, this.radius * 1.06 * inv, 44),
      new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07 * inv;
    this.group.add(ring);
    this.auraRing = ring;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(this.radius * 1.16 * inv, this.radius * 1.24 * inv, 48),
      new THREE.MeshBasicMaterial({ color: '#a894ff', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.06 * inv;
    this.group.add(ring2);
    this.auraRing2 = ring2;

    this.t = 0;
    this.introT = 2.4;
    this.atkCd = 2.2;
    this.patternIdx = 0;
    this.pending = [];
    this.hazards = [];
    this.casting = false;
    this.enraged = false;
    this.finale = false;
    this.phaseIdx = 0;
    this.contactCd = 0;
    this.flashT = 0;
    this.anim = 0;
    this.burnT = 0; this.burnTick = 0;
    this.elem = 'abyss';
  }

  heroHeight(){
    try {
      const bb = new THREE.Box3().setFromObject(NH.Hero.rig.root);
      return NH.Util.clamp(bb.max.y - Math.min(0, bb.min.y), 2.4, 6.0);
    } catch (e){ return 4.0; }
  }

  /* ---------- 속성 팔레트 (밝은 바닥·어두운 바닥 모두에서 읽히는 색) ---------- */
  static get ELEM(){
    return {
      abyss: { color: '#E45CFF', edge: '#FBE8FF', base: '#2B1140', label: '심연' },
      fire:  { color: '#FF6B1A', edge: '#FFD166', base: '#3A1206', label: '화염' },
      frost: { color: '#3FD0FF', edge: '#E6FBFF', base: '#0B2A3C', label: '서리' },
      bolt:  { color: '#FFC42E', edge: '#FFFBE6', base: '#3A2C05', label: '번개' },
      laser: { color: '#FF3B5C', edge: '#FFE4E6', base: '#3A0612', label: '심연 광선' }
    };
  }

  /* ---------- HP 구간별 페이즈 ---------- */
  static get PHASES(){
    /* 11차 C: HP 70% / 35%에서 패턴이 바뀌는 3단계 페이즈 */
    return [
      { hp: 1.00, name: '1페이즈', pool: ['abyss', 'frostFan', 'laser'], cd: 2.8,
        tell: '수호묘가 장판을 새깁니다 · 파스텔 경계선 밖으로 피하세요' },
      { hp: 0.70, name: '2페이즈', pool: ['fireFan', 'boltLine', 'abyssDual', 'dash', 'summon', 'frostRing'], cd: 2.3,
        tell: '2페이즈 · 십자 장판과 돌진, 수하 소환이 시작됩니다' },
      { hp: 0.35, name: '3페이즈', pool: ['shockwave', 'donut', 'chase', 'laser', 'fireFan', 'boltLine'], cd: 1.7,
        tell: '광폭화 · 3연속 충격파와 도넛 장판 · 대시로 피하세요' }
    ];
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
    this.tickHazards(dt);

    const toH = new THREE.Vector3(hero.pos.x - this.pos.x, 0, hero.pos.z - this.pos.z);
    const dist = toH.length() || 0.001;
    toH.divideScalar(dist);
    const ang = Math.atan2(toH.x, toH.z);
    this.group.rotation.y = NH.Util.rotateTowards(this.group.rotation.y, ang, (this.casting ? 1.6 : 3.6) * dt);

    if (this.introT > 0){
      this.introT -= dt;
      if (this.introT <= 0) NH.UI.hint('장판이 100% 차오르면 터집니다 · 원형은 옆으로, 직선은 좌우로 피하세요', 4200);
      this.model.update(dt, { t: elapsed, moving: false, windup: 0, attackAnim: 0 });
      this.pulseRings(elapsed, dt);
      return;
    }

    /* 거리 유지 이동 — 커진 몸집(radius)에 맞춰 간격을 잡는다 */
    /* 커진 몸집이 화면을 덮지 않도록, 보스는 조금 떨어져서 패턴을 쓰는 간격을 유지한다 */
    const nearGap = this.radius + 2.6, farGap = this.radius + 5.0;
    let moving = false;
    if (!this.casting){
      if (dist > farGap){ this.pos.addScaledVector(toH, this.speed * dt); moving = true; }
      else if (dist < nearGap){ this.pos.addScaledVector(toH, -this.speed * 0.7 * dt); moving = true; }
    }
    const pad = this.radius * 0.55 + 0.6;
    this.pos.x = NH.Util.clamp(this.pos.x, this.arena.x0 + pad, this.arena.x1 - pad);
    this.pos.z = NH.Util.clamp(this.pos.z, this.arena.z0 + pad, this.arena.z1 - pad);

    /* 11차 C: 돌진 패턴 — 예고 후 8m 고속 돌진 */
    if (this._dashPlan){
      const dp = this._dashPlan;
      dp.t -= dt;
      if (dp.t <= 0){
        dp.run = (dp.run || 0) + dt;
        const step = Math.min(dp.dist, dp.spd * dt);
        dp.dist -= step;
        this.pos.x += Math.sin(dp.ang) * step;
        this.pos.z += Math.cos(dp.ang) * step;
        NH.FX.spawnSparks(new THREE.Vector3(this.pos.x, 0.7, this.pos.z), '#FF9AB4', 3, { speed: 1.6, up: 2.2, life: 0.3 });
        const hd = Math.hypot(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
        if (hd < this.radius + (hero.radius || 0.86) + 0.6 && (dp.hitCd || 0) <= 0){
          dp.hitCd = 0.6;
          hero.hit(this.dmg * 1.15, this.pos.clone());
          NH.UI.hint('돌진 명중 · 대시로 피했어야 해요', 1400);
        }
        if (dp.hitCd > 0) dp.hitCd -= dt;
        if (dp.dist <= 0.01 || dp.run > 0.6) this._dashPlan = null;
      }
    }

    /* 근접 할퀴기 — 몸집에 맞춘 판정 반경 */
    this.contactCd -= dt;
    if (!this.casting && dist < this.radius + (hero.radius || 0.95) + 0.7 && this.contactCd <= 0){
      this.contactCd = 1.5;
      this.anim = 0.001;
      hero.hit(this.dmg * 0.5, this.pos.clone());
      NH.FX.slashArc(this.pos.clone().add(new THREE.Vector3(0, this.radius * 0.5, 0)), ang, '#ff9ab4', { arc: 86, y: 0.5, size: 1.5, life: 0.22 });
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
    this.tickBeams(dt);
    const first = this.pending.find(p => p.delay <= 0);
    const windup = this.casting && first && first.dur > 0 ? Math.min(1, 1 - first.left / first.dur) : 0;
    this.model.update(dt, { t: elapsed, moving, windup: this.casting ? windup : 0, attackAnim: this.anim });
    this.pulseRings(elapsed, dt);

    /* HP 구간 페이즈 */
    const ratio = this.hp / this.maxHp;
    const PH = NH.DungeonBoss.PHASES;
    for (let i = PH.length - 1; i >= 0; i--){
      if (ratio <= PH[i].hp && this.phaseIdx < i) this.setPhase(i);
    }
  }

  pulseRings(elapsed, dt){
    const E = (NH.DungeonBoss.ELEM[this.elem] || NH.DungeonBoss.ELEM.abyss);
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
    if (this.auraRing){
      this.auraRing.material.opacity = (this.finale ? 0.75 : 0.5) + pulse * 0.24;
      this.auraRing.rotation.z += dt * (this.finale ? 1.6 : 0.85);
      this.auraRing.material.color.set(this.finale ? '#FF1F3D' : (this.enraged ? '#FF6B1A' : '#ff3b5c'));
    }
    if (this.auraRing2){
      this.auraRing2.material.opacity = 0.16 + pulse * 0.24;
      this.auraRing2.rotation.z -= dt * 0.6;
      this.auraRing2.material.color.set(E.color);
    }
  }

  setPhase(i){
    if (this.phaseIdx >= i) return;
    this.phaseIdx = i;
    const PH = NH.DungeonBoss.PHASES[i];
    const E = (NH.DungeonBoss.ELEM[this.elem] || NH.DungeonBoss.ELEM.abyss);
    if (i >= 1 && !this.enraged){ this.enraged = true; this.speed *= 1.16; }   /* 2페이즈: 공속·이속 */
    if (i >= 2 && !this.finale){ this.finale = true; this.speed *= 1.14; }      /* 3페이즈: 광폭화 */
    this.flashT = 0.3;
    NH.Parts.flash(this.mats, 0xff3b5c, 0.85);
    NH.UI.toast(this.name + ' · ' + PH.name, i >= 2 ? 'warn' : 'gold');
    NH.UI.hint(PH.tell, 3200);
    if (this.casting){
      /* 페이즈 전환 순간: 굳어 있던 전조를 정리하고 마지막 장판만 남긴다 */
      for (const p of this.pending) this.disposeTg(p);
      this.pending = [];
      this.casting = false;
    }
    NH.Audio.bossRoar();
    NH.World.shake(0.34);
    NH.FX.ring(this.pos.clone(), '#ff3b5c', { to: this.radius * 5, life: 0.9, from: this.radius * 0.6 });
    NH.FX.ring(this.pos.clone(), E.color, { to: this.radius * 4, life: 0.7, from: this.radius * 0.4 });
    NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, this.topY * 0.5, 0)), '#ff6b8a', 46, { speed: 8, up: 8, life: 1.0 });
    /* 이번 페이즈의 속성을 발밑 링에 반영 */
    this.elem = ['abyss', 'fire', 'abyss'][i] || 'abyss';
  }

  /* ---------- 패턴 ---------- */
  beginPattern(ang){
    const PH = NH.DungeonBoss.PHASES[this.phaseIdx];
    this.patternIdx++;
    const key = PH.pool[this.patternIdx % PH.pool.length];
    this.castPattern(key, ang);
    return key;
  }

  castPattern(key, ang){
    this.casting = true;
    const hero = NH.Hero;
    const mul = 1 - this.phaseIdx * 0.07;      /* 페이즈가 올라갈수록 예고가 짧아진다 */
    const D = (d) => Math.max(0.62, d * mul);
    const spd = hero.speed || 6.9;
    /* 플레이어가 실제로 걸어서 빠져나올 수 있는 시간을 남긴다 (반경/속도 기반) */
    const need = (r) => Math.max(0.72, Math.min(1.5, r / spd * 0.82));

    if (key === 'abyss'){
      const r = 4.6;
      this.addPending({ kind: 'circle', elem: 'abyss', x: hero.pos.x, z: hero.pos.z, radius: r, dur: D(Math.max(1.05, need(r) + 0.35)), power: 1.0 });
    } else if (key === 'abyssDual'){
      const r = 4.0;
      const bx = hero.pos.x - Math.sin(ang) * 3.4;
      const bz = hero.pos.z - Math.cos(ang) * 3.4;
      this.addPending({ kind: 'circle', elem: 'abyss', x: hero.pos.x, z: hero.pos.z, radius: r, dur: D(1.15), power: 0.95 });
      this.addPending({ kind: 'circle', elem: 'frost', x: bx, z: bz, radius: 3.6, dur: D(1.1), power: 0.85, delay: 0.4 });
    } else if (key === 'frostFan'){
      this.addPending({ kind: 'fan', elem: 'frost', x: this.pos.x, z: this.pos.z, ang: ang, radius: 11.5, half: 0.52, dur: D(1.0), power: 0.95 });
      this.anim = 0.001;
    } else if (key === 'fireFan'){
      this.addPending({ kind: 'fan', elem: 'fire', x: this.pos.x, z: this.pos.z, ang: ang, radius: 10.5, half: 0.46, dur: D(1.0), power: 1.05 });
      this.anim = 0.001;
    } else if (key === 'boltLine'){
      this.addPending({ kind: 'line', elem: 'bolt', x: this.pos.x, z: this.pos.z, ang: ang, len: 16, width: 2.9, dur: D(1.0), power: 1.1 });
      this.anim = 0.001;
    } else if (key === 'laser'){
      this.addPending({ kind: 'line', elem: 'laser', x: this.pos.x, z: this.pos.z, ang: ang, len: 19, width: 2.2, dur: D(1.1), power: 1.35, laser: true });
      this.anim = 0.001;
    } else if (key === 'frostRing'){
      const r = 6.4;
      this.addPending({ kind: 'circle', elem: 'frost', x: hero.pos.x, z: hero.pos.z, radius: r, dur: D(1.15), power: 0.9, freeze: true });
    } else if (key === 'shockwave'){
      /* 3연속 충격파 — 작은 원 → 중간 원 → 큰 원 */
      const rings = [[4.2, 0.85], [6.2, 1.0], [8.4, 1.15]];
      rings.forEach((rr, i) => {
        this.addPending({ kind: 'circle', elem: 'abyss', x: this.pos.x, z: this.pos.z, radius: rr[0], dur: D(rr[1]), power: 0.8 + i * 0.12, delay: i * 0.5 });
      });
      this.anim = 0.001;
    } else if (key === 'donut'){
      /* 도넛형 안전지대 — 보스 바로 앞(반경 2.6m)만 안전, 바깥 2.6~7.6m 대폭발 */
      this.addPending({ kind: 'donut', elem: 'fire', x: this.pos.x, z: this.pos.z, radius: 7.6, inner: 2.6, dur: D(1.35), power: 1.25 });
      this.anim = 0.001;
    } else if (key === 'chase'){
      /* 플레이어 위치 추적 연속 장판 3발 (0.55초 간격) */
      for (let i = 0; i < 3; i++){
        this.addPending({ kind: 'circle', elem: 'bolt', x: hero.pos.x, z: hero.pos.z, radius: 2.7, dur: D(0.95), power: 0.9, delay: i * 0.55, follow: true });
      }
    } else if (key === 'dash'){
      /* 돌진 — 붉은 직선 예고 후 8m 고속 돌진 */
      this.addPending({ kind: 'line', elem: 'laser', x: this.pos.x, z: this.pos.z, ang: ang, len: 9.5, width: 2.4, dur: D(1.15), power: 0.1, dashTell: true });
      this._dashPlan = { t: D(1.15), ang: ang, dist: 8.2, spd: 26 };
      this.anim = 0.001;
    } else if (key === 'summon'){
      /* 수하 쫄몹 2~3마리 소환 */
      this.summonAdds(2 + (Math.random() < 0.5 ? 1 : 0));
    }
    NH.Audio.bossRoar();
  }

  addPending(p){
    p.left = p.dur;
    p.tg = null;
    if (!p.delay) this.spawnTelegraph(p);
    this.pending.push(p);
  }

  spawnTelegraph(p){
    const E = NH.DungeonBoss.ELEM[p.elem] || NH.DungeonBoss.ELEM.abyss;
    const opts = { kind: p.kind, charge: true, color: E.color, edge: E.edge, base: E.base, growFor: 0.9 };
    if (p.kind === 'fan'){
      opts.arc = p.half * 2;
      opts.rot = p.ang - Math.PI / 2 - p.half;   /* 부채꼴 중심을 보스→플레이어 방향에 맞춘다 */
      opts.width = 0;
    } else if (p.kind === 'line'){
      opts.width = p.width;
    }
    const radius = p.kind === 'line' ? p.len : p.radius;
    if (p.kind === 'donut'){
      opts.kind = 'circle';
      opts.color = '#FFB27A';
      opts.edge = '#FFE6C4';
    }
    p.tg = NH.FX.telegraph(new THREE.Vector3(p.x, 0, p.z), radius, p.dur, opts);
    if (p.tg && p.kind === 'line'){ p.tg.group.rotation.y = p.ang; }
    if (p.kind === 'donut'){
      /* 가운데 안전지대 표시 — 초록 파스텔 링 */
      const safe = new THREE.Mesh(new THREE.CircleGeometry(p.inner, 40),
        new THREE.MeshBasicMaterial({ color: '#B9F3C8', transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false }));
      safe.rotation.x = -Math.PI / 2; safe.position.set(p.x, 0.09, p.z);
      safe.userData.noOutline = true;
      (p.tg && p.tg.group ? p.tg.group : (NH.Dungeon.group || NH.World.scene)).add(safe);
      p.safeMesh = safe;
    }
  }

  disposeTg(p){
    if (!p.tg) return;
    NH.FX.killTelegraph(p.tg);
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
        if (p.follow){ const hp = NH.Hero.pos; p.x = hp.x; p.z = hp.z; }   /* 11차 C: 추적 장판 */
        this.spawnTelegraph(p);
      }
      p.left -= dt;
      if (p.left > 0){ active++; continue; }
      this.disposeTg(p);
      this.detonate(p);
      this.pending.splice(i, 1);
    }
    if (!active && this.casting){
      this.casting = false;
      const PH = NH.DungeonBoss.PHASES[this.phaseIdx];
      this.atkCd = PH.cd * (this.finale ? 0.82 : 1);
    }
  }

  /* 전조가 100% 찼을 때 실제 판정 */
  detonate(p){
    const hero = NH.Hero;
    const E = NH.DungeonBoss.ELEM[p.elem] || NH.DungeonBoss.ELEM.abyss;
    let hit = false;
    if (p.kind === 'circle'){
      hit = Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z) < p.radius + hero.radius * 0.55;
    } else if (p.kind === 'fan'){
      const d = Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z);
      const a = Math.atan2(hero.pos.x - p.x, hero.pos.z - p.z);
      hit = d < p.radius && Math.abs(NH.Util.angleDiff(p.ang, a)) < p.half + hero.radius / Math.max(0.8, d);
    } else if (p.kind === 'donut'){
      const d = Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z);
      hit = d > p.inner && d < p.radius;
    } else if (p.kind === 'line'){
      /* 직선: 진행축 거리 + 수직 거리로 판정 */
      const dx = hero.pos.x - p.x, dz = hero.pos.z - p.z;
      const along = dx * Math.sin(p.ang) + dz * Math.cos(p.ang);
      const side = Math.abs(dx * Math.cos(p.ang) - dz * Math.sin(p.ang));
      hit = along > -0.8 && along < p.len && side < p.width / 2 + hero.radius * 0.5;
    }

    if (hit){
      hero.hit(this.dmg * p.power, new THREE.Vector3(p.x, 0, p.z));
      this.applyStatus(p);
    }

    /* 판정 연출 */
    if (p.kind === 'donut'){
      NH.FX.ring(new THREE.Vector3(p.x, 0.12, p.z), E.color, { to: p.radius, life: 0.5, from: p.inner });
      NH.FX.ring(new THREE.Vector3(p.x, 0.14, p.z), '#FFFFFF', { to: p.inner * 0.96, life: 0.42, from: 0.2 });
      for (let k = 0; k < 26; k++){
        const a = k / 26 * Math.PI * 2;
        const rr = p.inner + Math.random() * (p.radius - p.inner);
        NH.FX.spawnSparks(new THREE.Vector3(p.x + Math.sin(a) * rr, 0.6, p.z + Math.cos(a) * rr), E.edge, 3, { speed: 3, up: 4, life: 0.5 });
      }
      this.addHazard(p.x, p.z, p.radius * 0.9, 'fire');
    } else if (p.kind === 'circle'){
      NH.FX.ring(new THREE.Vector3(p.x, 0.12, p.z), E.color, { to: p.radius, life: 0.45, from: 0.2 });
      NH.FX.ring(new THREE.Vector3(p.x, 0.14, p.z), '#FFFFFF', { to: p.radius * 0.82, life: 0.3, from: 0.15 });
      NH.FX.spawnSparks(new THREE.Vector3(p.x, 0.5, p.z), E.edge, 26, { speed: 6, up: 5, life: 0.6 });
      if (p.elem === 'fire') this.addHazard(p.x, p.z, p.radius * 0.72, 'fire');
      if (p.elem === 'frost') this.addHazard(p.x, p.z, p.radius * 0.8, 'ice');
    } else if (p.kind === 'fan'){
      for (let k = 0; k < 18; k++){
        const t = k / 18;
        const a = p.ang - p.half + p.half * 2 * t;
        const px = p.x + Math.sin(a) * p.radius * (0.4 + Math.random() * 0.6);
        const pz = p.z + Math.cos(a) * p.radius * (0.4 + Math.random() * 0.6);
        NH.FX.spawnSparks(new THREE.Vector3(px, 0.6, pz), E.edge, 3, { speed: 2.4, up: 2.4, life: 0.45 });
      }
      const tipX = p.x + Math.sin(p.ang) * p.radius * 0.85, tipZ = p.z + Math.cos(p.ang) * p.radius * 0.85;
      if (p.elem === 'fire') this.addHazard(tipX, tipZ, 4.2, 'fire');
      if (p.elem === 'frost') this.addHazard(tipX, tipZ, 4.4, 'ice');
    } else {
      /* 직선 — 광선 기둥을 잠깐 세우고 바닥을 태운다 */
      const cx = p.x + Math.sin(p.ang) * p.len * 0.5;
      const cz = p.z + Math.cos(p.ang) * p.len * 0.5;
      this.spawnLaserBeam(p);
      for (let k = 0; k < 20; k++){
        const t = k / 20;
        const px = p.x + Math.sin(p.ang) * p.len * t;
        const pz = p.z + Math.cos(p.ang) * p.len * t;
        NH.FX.spawnSparks(new THREE.Vector3(px, 0.5, pz), E.edge, 2, { speed: 1.4, up: 2.6, life: 0.4 });
      }
      if (p.elem === 'frost') this.addHazard(cx, cz, 3.6, 'ice');
      NH.FX.ring(new THREE.Vector3(cx, 0.12, cz), E.color, { to: p.len * 0.5, life: 0.4, from: 0.3 });
    }
    NH.World.shake(p.laser ? 0.34 : 0.2);
    NH.Audio.smash();
  }

  applyStatus(p){
    const h = NH.Hero;
    if (p.elem === 'fire'){
      h.burnT = Math.max(h.burnT || 0, 3.2);
      h.burnTick = Math.min(h.burnTick || 1, 0.5);
      NH.FX.floatText(h.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '화상', 'dmg', { color: '#FF9A3C', life: 0.9, size: 15 });
    } else if (p.elem === 'frost'){
      h.slowT = Math.max(h.slowT || 0, 3.0);
      if (p.freeze || Math.random() < 0.4){
        h.stunT = Math.max(h.stunT || 0, 0.9);
        NH.Parts.flash(h.mats, 0x9fe8ff, 0.8);
        NH.FX.floatText(h.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '결빙', 'dmg', { color: '#9FE8FF', life: 0.9, size: 15 });
      } else {
        NH.FX.floatText(h.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '둔화', 'dmg', { color: '#9FE8FF', life: 0.8, size: 14 });
      }
    } else if (p.elem === 'bolt'){
      h.stunT = Math.max(h.stunT || 0, 0.5);
      NH.FX.spawnSparks(h.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#FFF6B0', 18, { speed: 5, up: 5, life: 0.4 });
      NH.FX.floatText(h.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '감전', 'dmg', { color: '#FFE066', life: 0.8, size: 14 });
    } else if (p.elem === 'laser'){
      const away = new THREE.Vector3(h.pos.x - p.x, 0, h.pos.z - p.z).normalize();
      h.vel.addScaledVector(away, 6);
      NH.FX.floatText(h.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '관통', 'crit', { color: '#FF8FA3', life: 0.9, size: 16 });
    }
  }

  /* 직선 광선 기둥 (0.25초 번쩍) */
  spawnLaserBeam(p){
    const E = NH.DungeonBoss.ELEM[p.elem] || NH.DungeonBoss.ELEM.laser;
    const grp = new THREE.Group();
    const core = new THREE.Mesh(new THREE.PlaneGeometry(p.width * 0.55, p.len),
      new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }));
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(p.width * 1.02, p.len),
      new THREE.MeshBasicMaterial({ color: E.color, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    for (const m of [outer, core]){
      m.rotation.x = Math.PI / 2;
      m.position.set(0, 0.9, p.len / 2);
      m.userData.noOutline = true;
      grp.add(m);
    }
    const col = new THREE.Mesh(new THREE.BoxGeometry(p.width * 1.12, 0.05, p.len),
      new THREE.MeshBasicMaterial({ color: E.base, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    col.position.set(0, 0.045, p.len / 2);
    col.userData.noOutline = true;
    grp.add(col);
    grp.position.set(p.x, 0, p.z);
    grp.rotation.y = p.ang;
    (NH.Dungeon.group || NH.World.scene).add(grp);
    this.beams = this.beams || [];
    this.beams.push({ grp, life: 0.28, max: 0.28 });
  }

  tickBeams(dt){
    if (!this.beams) return;
    for (let i = this.beams.length - 1; i >= 0; i--){
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0){
        if (b.grp.parent) b.grp.parent.remove(b.grp);
        b.grp.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
        this.beams.splice(i, 1);
        continue;
      }
      const k = b.life / b.max;
      b.grp.children.forEach((m, idx) => { m.material.opacity = (idx === 0 ? 0.7 : 0.92) * k; });
      b.grp.scale.set(1 + (1 - k) * 0.25, 1, 1 + (1 - k) * 0.02);
    }
  }

  /* ---------- 바닥 잔류 장판 (화염/빙판) ---------- */
  addHazard(x, z, r, type){
    const E = type === 'fire' ? NH.DungeonBoss.ELEM.fire : NH.DungeonBoss.ELEM.frost;
    const grp = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 36),
      new THREE.MeshBasicMaterial({ color: E.color, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; disc.userData.noOutline = true;
    grp.add(disc);
    const rim = new THREE.Mesh(new THREE.RingGeometry(r * 0.93, r, 40),
      new THREE.MeshBasicMaterial({ color: type === 'fire' ? '#FFE0B0' : '#EAFBFF', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.07; rim.userData.noOutline = true;
    grp.add(rim);
    grp.position.set(x, 0, z);
    (NH.Dungeon.group || NH.World.scene).add(grp);
    this.hazards.push({ x, z, r, type, t: 3.2, tick: 0.6, grp, disc, rim });
  }

  tickHazards(dt){
    if (!this.hazards || !this.hazards.length) return;
    const h = NH.Hero;
    for (let i = this.hazards.length - 1; i >= 0; i--){
      const hz = this.hazards[i];
      hz.t -= dt; hz.tick -= dt;
      if (hz.t <= 0){ this.disposeHazard(hz); this.hazards.splice(i, 1); continue; }
      const fade = Math.min(1, hz.t / 0.6);
      hz.disc.material.opacity = 0.22 + 0.16 * Math.abs(Math.sin(this.t * 6)) + (hz.type === 'fire' ? 0.06 : 0);
      hz.rim.material.opacity = 0.6 * fade;
      const d = Math.hypot(h.pos.x - hz.x, h.pos.z - hz.z);
      if (d < hz.r && !h.dead){
        if (hz.type === 'fire') h.burnT = Math.max(h.burnT || 0, 1.4);
        else h.slowT = Math.max(h.slowT || 0, 0.9);
        if (hz.tick <= 0){
          hz.tick = 1.0;
          if (hz.type === 'fire') NH.Hero.hit(this.dmg * 0.3, new THREE.Vector3(hz.x, 0, hz.z));
        }
      }
    }
  }

  disposeHazard(hz){
    if (!hz || !hz.grp) return;
    if (hz.grp.parent) hz.grp.parent.remove(hz.grp);
    hz.grp.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
  }

  clearHazards(){
    for (const hz of (this.hazards || [])) this.disposeHazard(hz);
    this.hazards = [];
    for (const b of (this.beams || [])){
      if (b.grp.parent) b.grp.parent.remove(b.grp);
      b.grp.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
    }
    this.beams = [];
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
    for (const p of this.pending) this.disposeTg(p);
    this.pending = [];
    this.clearHazards();
    const pos = this.pos.clone().add(new THREE.Vector3(0, this.topY * 0.5, 0));
    NH.FX.spawnSparks(pos, '#a894ff', 80, { speed: 10, up: 10, life: 1.4 });
    NH.FX.spawnDebris(pos, '#c9b8ff', 24, { size: 2.2 });
    NH.FX.ring(this.pos.clone(), '#ffd166', { to: this.radius * 6, life: 1.0, from: 0.4 });
    NH.World.shake(0.5);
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

  /* 9-6차 라운지 5요소 동선: 중앙 통로(폭 2.6m×2)를 비우고 좤·우 두 열에
     회복 모닥불 · 상점/교환 · 펫/장비 정비 · 안내 석상, 그리고 북쪽 보스 방 포털을 둔다.
     각 설비 사이 간격은 2.5배 주인공(반경 0.95)이 끼지 않도록 5.4m 이상 확보. */
  L: {
    lounge:   { x0: -10, x1: 10, z0: 300, z1: 320 },
    corridor: { x0: -3.2, x1: 3.2, z0: 292, z1: 300 },
    arena:    { x0: -13, x1: 13, z0: 270, z1: 292 },
    spawn:    { x: 0, z: 317.4 },
    bonfire:  { x: -6.0, z: 316.2 },   /* 회복 모닥불 */
    shop:     { x: 6.0, z: 316.2 },    /* 상점 · 교환 */
    gear:     { x: -6.0, z: 305.4 },   /* 펫 · 장비 정비 */
    statue:   { x: 6.0, z: 305.4 },    /* 안내 표지 · 석상 */
    altar:    { x: -6.0, z: 311.0 },   /* 3택 버프 제단 */
    dummy:    { x: 0, z: 309.4 },      /* 연습용 허수아비 */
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
    /* 9-9차: 라운지 회복·가속 패드 */
    try { if (NH.World && NH.World.buildDungeonPads) NH.World.buildDungeonPads(this.group); } catch (e) { console.warn('dungeon pads', e); }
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

  /* ============================================================
   * 9-6차: 라운지 5요소 — 회복 모닥불 · 상점/교환 · 펫/장비 정비 · 안내 석상 · 보스 방 포털
   *  + 연습 허수아비 · 3택 버프 제단 (기존 기능 유지)
   * ============================================================ */
  _signTex(text, sub, bg, fg){
    const c = document.createElement('canvas');
    c.width = 256; c.height = 144;
    const g = c.getContext('2d');
    g.fillStyle = bg || '#2a2140';
    g.fillRect(0, 0, 256, 144);
    g.strokeStyle = fg || '#FFD166';
    g.lineWidth = 8;
    g.strokeRect(6, 6, 244, 132);
    g.fillStyle = fg || '#FFD166';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 46px system-ui, sans-serif';
    g.fillText(text, 128, sub ? 58 : 74);
    if (sub){
      g.font = 'bold 30px system-ui, sans-serif';
      g.fillStyle = '#FFFFFF';
      g.fillText(sub, 128, 104);
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  },

  _signBoard(text, sub, w, h, bg, fg){
    const grp = new THREE.Group();
    const frame = NH.Parts.clay('#6f4a28', { roughness: 0.9, map: NH.Parts.tex('bark') });
    const back = NH.Parts.box(w + 0.16, h + 0.16, 0.1, frame);
    grp.add(back);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: this._signTex(text, sub, bg, fg), transparent: true }));
    face.position.z = 0.062;
    face.userData.noOutline = true;
    grp.add(face);
    return grp;
  },

  _buildBonfire(){
    const L = this.L.bonfire;
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#8f89ad', { roughness: 0.95, map: NH.Parts.tex('rock') });
    for (let i = 0; i < 10; i++){
      const a = (i / 10) * Math.PI * 2;
      const r = NH.Parts.ico(0.26 + Math.random() * 0.09, stone, 0);
      r.position.set(Math.cos(a) * 1.02, 0.15, Math.sin(a) * 1.02);
      r.rotation.set(Math.random(), Math.random() * 3, Math.random());
      r.scale.set(1.15, 0.72, 1);
      g.add(r);
    }
    const logMat = NH.Parts.clay('#7a5230', { roughness: 0.9, map: NH.Parts.tex('bark') });
    for (let i = 0; i < 3; i++){
      const lg = new THREE.Group();
      const m = NH.Parts.cyl(0.1, 0.13, 1.3, logMat, 7);
      m.rotation.z = Math.PI / 2;
      lg.add(m);
      lg.rotation.y = (i / 3) * Math.PI;
      lg.position.y = 0.2;
      g.add(lg);
    }
    const ash = NH.Parts.cyl(0.62, 0.7, 0.1, NH.Parts.clay('#3a2b2b', { roughness: 1 }), 14);
    ash.position.y = 0.11; g.add(ash);
    const flameMat = NH.Parts.clay('#ffb347', { emissive: '#ff6a00', emissiveIntensity: 2.4, roughness: 0.25, transparent: true, opacity: 0.94 });
    this.props.bonfireFlames = [];
    const f1 = NH.Parts.cone(0.36, 1.25, flameMat, 8); f1.position.y = 0.72; f1.userData.noOutline = true; g.add(f1);
    const f2 = NH.Parts.cone(0.24, 0.9, flameMat.clone(), 7); f2.position.set(-0.2, 0.6, 0.1); f2.userData.noOutline = true; g.add(f2);
    const f3 = NH.Parts.cone(0.2, 0.72, flameMat.clone(), 7); f3.position.set(0.22, 0.55, -0.12); f3.userData.noOutline = true; g.add(f3);
    this.props.bonfireFlames.push(f1, f2, f3);
    const glow = NH.Parts.glowSprite('#ff9a3c', 4.2, 0.6); glow.position.y = 0.95; g.add(glow);
    this.props.bonfireGlow = glow;
    /* 이글거리는 불티 */
    this.props.bonfireEmbers = [];
    for (let i = 0; i < 5; i++){
      const s = NH.Parts.glowSprite('#ffd166', 0.28, 0.8);
      s.position.set((Math.random() - 0.5) * 0.5, 0.6, (Math.random() - 0.5) * 0.5);
      s.userData.seed = Math.random();
      g.add(s);
      this.props.bonfireEmbers.push(s);
    }
    NH.Parts.addOutline(g, 0.24, 1.04);
    const light = new THREE.PointLight('#ffa94d', 2.2, 16, 1.8);
    light.position.set(0, 1.7, 0);
    g.add(light);
    this.props.bonfireLight = light;
    g.position.set(L.x, 0, L.z);
    g.scale.setScalar(1.45);
    this.group.add(g);
    this.props.bonfire = g;
    /* 바닥 힐 링 */
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.78, 44),
      new THREE.MeshBasicMaterial({ color: '#ffb266', transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(L.x, 0.06, L.z);
    this.group.add(ring);
    this.props.bonfireRing = ring;
  },

  _buildShop(){
    const L = this.L.shop;
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#9a6b3f', { roughness: 0.88, map: NH.Parts.tex('bark') });
    const wood2 = NH.Parts.clay('#6f4a28', { roughness: 0.9 });
    /* 카운터 */
    const top = NH.Parts.box(2.7, 0.18, 1.0, wood); top.position.y = 1.02; g.add(top);
    const front = NH.Parts.box(2.7, 0.86, 0.14, wood2); front.position.set(0, 0.56, 0.44); g.add(front);
    for (const s of [-1, 1]){
      const leg = NH.Parts.box(0.16, 1.0, 0.8, wood2); leg.position.set(s * 1.24, 0.5, 0); g.add(leg);
      const post = NH.Parts.cyl(0.09, 0.11, 2.3, wood2, 7); post.position.set(s * 1.32, 1.15, -0.42); g.add(post);
    }
    /* 차양 (줄무늬) */
    const awn = new THREE.Group();
    const stripes = 6;
    for (let i = 0; i < stripes; i++){
      const m = NH.Parts.box(3.2 / stripes, 0.09, 1.7, NH.Parts.clay(i % 2 ? '#f4f1ff' : '#e8576f', { roughness: 0.85 }));
      m.position.set(-1.6 + (i + 0.5) * (3.2 / stripes), 0, 0);
      awn.add(m);
    }
    awn.position.set(0, 2.32, 0.06);
    awn.rotation.x = -0.16;
    g.add(awn);
    const lip = NH.Parts.box(3.24, 0.22, 0.1, NH.Parts.clay('#c9405a', { roughness: 0.85 }));
    lip.position.set(0, 2.16, 0.86); g.add(lip);
    /* 진열 상품 */
    const crate = NH.Parts.box(0.62, 0.5, 0.5, NH.Parts.clay('#c08a4a', { roughness: 0.9 }));
    crate.position.set(-0.95, 1.36, 0.02); g.add(crate);
    const barrel = NH.Parts.cyl(0.3, 0.34, 0.62, NH.Parts.clay('#8b5a2b', { roughness: 0.9 }), 12);
    barrel.position.set(0.95, 1.42, 0.02); g.add(barrel);
    const potionA = NH.Parts.sph(0.15, NH.Parts.clay('#67e8f9', { emissive: '#22d3ee', emissiveIntensity: 0.9, roughness: 0.3, transparent: true, opacity: 0.95 }), 10);
    potionA.position.set(-0.3, 1.26, 0.14); g.add(potionA);
    const potionB = potionA.clone(); potionB.material = potionA.material.clone();
    potionB.material.color.set('#ff9ad5'); potionB.material.emissive.set('#f472b6');
    potionB.position.set(0.02, 1.24, -0.12); g.add(potionB);
    const coins = NH.Parts.cyl(0.16, 0.16, 0.12, NH.Parts.clay('#fbbf24', { roughness: 0.35, metalness: 0.4 }), 12);
    coins.position.set(0.45, 1.2, 0.2); g.add(coins);
    /* 간판 */
    const sign = this._signBoard('상점 · 교환', 'SELL · TRADE', 1.9, 0.8, '#2a1b3d', '#FFD166');
    sign.position.set(0, 3.0, 0.1); g.add(sign);
    const sang = NH.Parts.glowSprite('#ffd166', 3.2, 0.3); sang.position.set(0, 2.9, 0.2); g.add(sang);
    NH.Parts.addOutline(g, 0.22, 1.03);
    g.position.set(L.x, 0, L.z);
    g.rotation.y = -0.5;
    g.scale.setScalar(1.5);
    this.group.add(g);
    this.props.shop = g;
  },

  _buildGearStation(){
    const L = this.L.gear;
    const g = new THREE.Group();
    const iron = NH.Parts.clay('#4a4666', { roughness: 0.55, metalness: 0.45 });
    const wood = NH.Parts.clay('#8b6b46', { roughness: 0.9, map: NH.Parts.tex('bark') });
    /* 모루 */
    const base = NH.Parts.box(0.8, 0.62, 0.6, NH.Parts.clay('#5d5880', { roughness: 0.9 })); base.position.set(-0.55, 0.31, 0); g.add(base);
    const anvil = NH.Parts.box(1.05, 0.34, 0.52, iron); anvil.position.set(-0.55, 0.78, 0); g.add(anvil);
    const horn = NH.Parts.cone(0.18, 0.5, iron, 8); horn.position.set(-0.05, 0.82, 0); horn.rotation.z = -Math.PI / 2; g.add(horn);
    /* 작업대 */
    const bench = NH.Parts.box(1.7, 0.16, 0.85, wood); bench.position.set(0.72, 0.98, 0); g.add(bench);
    for (const sx of [-1, 1]){
      for (const sz of [-1, 1]){
        const leg = NH.Parts.box(0.12, 0.98, 0.12, wood); leg.position.set(0.72 + sx * 0.72, 0.49, sz * 0.3); g.add(leg);
      }
    }
    /* 정비 중인 무기들 */
    const blade = NH.Parts.clay('#cdd7ee', { roughness: 0.32, metalness: 0.4 });
    for (let i = 0; i < 3; i++){
      const w = new THREE.Group();
      const b = NH.Parts.box(0.09, 1.05, 0.03, blade); b.position.y = 0.6; w.add(b);
      const guard = NH.Parts.box(0.32, 0.09, 0.08, NH.Parts.clay('#fbbf24', { roughness: 0.4, metalness: 0.4 })); guard.position.y = 0.06; w.add(guard);
      const grip = NH.Parts.cyl(0.05, 0.05, 0.32, wood, 6); grip.position.y = -0.16; w.add(grip);
      w.position.set(0.32 + i * 0.38, 1.08, -0.1);
      w.rotation.z = -0.18 + i * 0.18;
      g.add(w);
    }
    /* 동료 자리 — 쿠션 · 밥그릇 · 발자국 링 */
    const bed = NH.Parts.cyl(0.62, 0.66, 0.16, NH.Parts.clay('#a78bfa', { roughness: 0.95 }), 18);
    bed.position.set(1.95, 0.08, 0.85); g.add(bed);
    const bedIn = NH.Parts.cyl(0.5, 0.54, 0.1, NH.Parts.clay('#f3e8ff', { roughness: 1 }), 16);
    bedIn.position.set(1.95, 0.16, 0.85); g.add(bedIn);
    const bowl = NH.Parts.cyl(0.22, 0.18, 0.14, NH.Parts.clay('#94a3b8', { roughness: 0.6, metalness: 0.3 }), 12);
    bowl.position.set(2.45, 0.08, 0.2); g.add(bowl);
    const pawGlow = NH.Parts.glowSprite('#c4b5fd', 1.6, 0.32); pawGlow.position.set(1.95, 0.3, 0.85); g.add(pawGlow);
    /* 간판 */
    const sign = this._signBoard('정비소', 'GEAR · PET', 1.7, 0.8, '#1e2a3d', '#7FE3FF');
    sign.position.set(0.6, 2.5, 0.1); sign.rotation.y = 0.12; g.add(sign);
    for (const s of [-1, 1]){
      const post = NH.Parts.cyl(0.08, 0.1, 2.5, wood, 7); post.position.set(0.6 + s * 0.85, 1.25, 0.06); g.add(post);
    }
    NH.Parts.addOutline(g, 0.2, 1.03);
    g.position.set(L.x, 0, L.z);
    g.rotation.y = 0.45;
    g.scale.setScalar(1.45);
    this.group.add(g);
    this.props.gear = g;
  },

  _buildStatue(){
    const L = this.L.statue;
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#8b86ad', { roughness: 0.94, map: NH.Parts.tex('rock') });
    const dark = NH.Parts.clay('#5d5880', { roughness: 0.95 });
    const plinth = NH.Parts.cyl(0.9, 1.05, 0.5, dark, 14); plinth.position.y = 0.25; g.add(plinth);
    const plinth2 = NH.Parts.box(1.7, 0.34, 1.7, dark); plinth2.position.y = 0.62; g.add(plinth2);
    /* 고양이 석상 */
    const body = NH.Parts.capsule(0.34, 0.5, stone, 14); body.position.y = 1.32; g.add(body);
    const head = NH.Parts.sph(0.35, stone, 16); head.position.y = 1.86; g.add(head);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.16, 0.34, stone, 8); ear.position.set(s * 0.22, 2.16, 0); ear.rotation.z = s * 0.2; g.add(ear);
      const eye = NH.Parts.sph(0.055, NH.Parts.clay('#7fe3ff', { emissive: '#22d3ee', emissiveIntensity: 1.4, roughness: 0.3 }), 8);
      eye.position.set(s * 0.13, 1.9, 0.3); g.add(eye);
    }
    const plaque = NH.Parts.box(0.9, 0.28, 0.08, NH.Parts.clay('#3b3450', { roughness: 0.7 }));
    plaque.position.set(0, 0.95, 0.85); g.add(plaque);
    /* 안내 표지 */
    const sign = this._signBoard('던전 안내', '던전 라운지 · 5곳', 1.9, 0.95, '#241b35', '#E9D5FF');
    sign.position.set(1.5, 1.7, 0.2); sign.rotation.y = -0.35; g.add(sign);
    const post = NH.Parts.cyl(0.09, 0.11, 1.7, NH.Parts.clay('#6f4a28', { roughness: 0.9, map: NH.Parts.tex('bark') }), 7);
    post.position.set(1.5, 0.85, 0.2); g.add(post);
    const glow = NH.Parts.glowSprite('#c4b5fd', 3.0, 0.3); glow.position.set(0, 1.6, 0); g.add(glow);
    NH.Parts.addOutline(g, 0.22, 1.03);
    g.position.set(L.x, 0, L.z);
    g.rotation.y = -0.6;
    g.scale.setScalar(1.45);
    this.group.add(g);
    this.props.statue = g;
  },

  _buildBossPortalFrame(){
    /* 철창 위 보스 방 포털 아치 + 현판 */
    const z = this.L.gate.z - 0.5;
    const g = new THREE.Group();
    const archMat = NH.Parts.clay('#7c5cff', { emissive: '#5b21b6', emissiveIntensity: 1.1, roughness: 0.4, metalness: 0.2 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.2, 10, 28, Math.PI), archMat);
    arch.position.set(0, 4.3, 0);
    arch.userData.noOutline = true;
    g.add(arch);
    this.props.portalArch = arch;
    /* 아치 위 룬 결정 */
    this.props.portalRunes = [];
    for (let i = 0; i < 7; i++){
      const a = Math.PI * (i / 6);
      const r = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0),
        NH.Parts.clay('#c4b5fd', { emissive: '#8b5cf6', emissiveIntensity: 1.6, roughness: 0.3, transparent: true, opacity: 0.95 }));
      r.position.set(Math.cos(a) * 3.05, 4.3 + Math.sin(a) * 3.05, 0);
      r.userData.noOutline = true;
      g.add(r);
      this.props.portalRunes.push(r);
    }
    const glow = NH.Parts.glowSprite('#a78bfa', 5.5, 0.34); glow.position.set(0, 4.6, 0); g.add(glow);
    this.props.portalGlowTop = glow;
    /* 현판 */
    const sign = this._signBoard('보스 방', '심연의 수호묘', 2.4, 1.0, '#240d2e', '#FF8FA3');
    sign.position.set(0, 6.3, 0); g.add(sign);
    /* 포털 연출용 원반 (개방 시 밝아진다) */
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.9, 32),
      new THREE.MeshBasicMaterial({ color: '#a78bfa', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
    disc.position.set(0, 4.3, 0);
    disc.userData.noOutline = true;
    g.add(disc);
    this.props.portalDiscTop = disc;
    g.position.set(0, 0, z);
    this.group.add(g);
    this.props.bossPortal = g;
  },

  _buildLounge(){
    const L = this.L;
    /* 라운지 설비 원형 충돌체 — 2.5배 주인공이 끼지 않게 실반경보다 넉넉히 */
    this.propCols = [
      { x: L.bonfire.x, z: L.bonfire.z, r: 1.30 },
      { x: L.shop.x,    z: L.shop.z,    r: 1.70 },
      { x: L.gear.x,    z: L.gear.z,    r: 1.60 },
      { x: L.statue.x,  z: L.statue.z,  r: 1.20 },
      { x: L.altar.x,   z: L.altar.z,   r: 1.70 },
      { x: L.dummy.x,   z: L.dummy.z,   r: 0.75 }
    ];
    this._buildBonfire();
    this._buildShop();
    this._buildGearStation();
    this._buildStatue();
    this._buildBossPortalFrame();

    /* ---- 연습용 허수아비 (중앙 통로) ---- */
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
    /* 멀리서도 보이는 연습 표지 */
    const dsign = this._signBoard('연습', 'PRACTICE', 0.9, 0.5, '#2b2440', '#D9B971');
    dsign.position.set(0, 2.55, 0);
    dsign.scale.setScalar(0.85);
    dg.add(dsign);
    NH.Parts.addOutline(dg, 0.2, 1.04);
    dg.position.set(L.dummy.x, 0, L.dummy.z);
    dg.rotation.y = 0.5;
    dg.scale.setScalar(1.5);
    this.group.add(dg);
    this.props.dummy = dg;
    /* 타겟 오브젝트 (죽지 않는 허수아비) */
    this.dummy = {
      pos: new THREE.Vector3(L.dummy.x, 0, L.dummy.z),
      radius: 0.72, alive: true, isBoss: false, isElite: false, custom: true, dungeon: true, isDummy: true,
      hp: 1, maxHp: 1, topY: 2.9, wobble: 0, lv: NH.Progress.state.level,
      def: { name: '연습용 허수아비', color: '#d9b971', kind: 'dummy' },
      name: '연습용 허수아비',
      update(dt){},
      damage(dmg, opts){
        NH.Dungeon.dummy.wobble = 1;
        NH.Hero.totalDamage += dmg;
        NH.Parts.flash([straw], 0xfff0c0, 0.9);
        NH.FX.floatText(new THREE.Vector3(L.dummy.x, 2.4, L.dummy.z), NH.Util.fmt(Math.round(dmg)), (opts && opts.crit) ? 'crit' : 'dmg');
        NH.FX.spawnSparks(new THREE.Vector3(L.dummy.x + (Math.random() - 0.5) * 0.5, 1.5, L.dummy.z + 0.3), '#ffe9b0', 4, { speed: 1.6, up: 2.2, life: 0.32 });
        if (NH.Audio) NH.Audio.wood();
      }
    };

    /* ---- 3택 버프 제단 ---- */
    const ag = new THREE.Group();
    const stone2 = NH.Parts.clay('#7f78a8', { roughness: 0.92, map: NH.Parts.tex('rock') });
    const base = NH.Parts.cyl(1.25, 1.42, 0.36, stone2, 14); base.position.y = 0.18; ag.add(base);
    const col = NH.Parts.cyl(0.5, 0.62, 1.0, NH.Parts.clay('#5d5880', { roughness: 0.9 }), 10); col.position.y = 0.86; ag.add(col);
    const top = NH.Parts.box(1.7, 0.22, 1.0, stone2); top.position.y = 1.45; ag.add(top);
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
    const asign = this._signBoard('버프 제단', '3택 1', 1.1, 0.55, '#241b35', '#C4B5FD');
    asign.position.set(0, 2.5, 0); asign.scale.setScalar(0.9); ag.add(asign);
    NH.Parts.addOutline(ag, 0.3, 1.03);
    ag.position.set(L.altar.x, 0, L.altar.z);
    ag.scale.setScalar(1.35);
    this.group.add(ag);
    this.props.altar = ag;

    /* ---- 철창 문 ---- */
    const stone3 = NH.Parts.clay('#6b6685', { roughness: 0.95, map: NH.Parts.tex('brick') });
    for (const s of [-1, 1]){
      const jamb = NH.Parts.box(0.72, 5.2, 0.95, stone3);
      jamb.position.set(s * (L.gate.half + 0.36), 2.6, L.gate.z);
      this.group.add(jamb);
      NH.Parts.addOutline(jamb, 0.5, 1.02);
    }
    const lintel = NH.Parts.box(7.6, 0.8, 1.05, stone3);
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
   * 9-6차: 구역 전환·던전 입퇴장 시 잔여 장판·투사체·이펙트 일괄 정리
   * ============================================================ */
  /* 보스 전조 장판 회수 (던전 레벨 헬퍼) */
  disposeTg(p){
    if (!p || !p.tg) return;
    try { NH.FX.killTelegraph(p.tg); } catch (e){}
    p.tg = null;
  },

  purgeTransient(){
    try { if (NH.Projectiles && NH.Projectiles.clear) NH.Projectiles.clear(); } catch (e){}
    try { NH.FX.clearAll(); } catch (e){}
    /* 필드 몬스터의 예고 장판 참조 해제 (다른 구역에서 터지지 않게) */
    try {
      for (const e of (NH.Enemies.list || [])){
        if (!e) continue;
        if (e.tg){ e.tg = null; }
        e.pendingCircle = null;
        e.pendingCone = null;
        if (e.state === 'windup'){ e.state = 'chase'; e.windupT = 0; }
      }
    } catch (e){}
    /* 던전 보스 장판/광선/잔류 장판 */
    if (this.boss){
      for (const p of (this.boss.pending || [])) this.disposeTg(p);
      this.boss.pending = [];
      this.boss.casting = false;
      try { this.boss.clearHazards(); } catch (e){}
    }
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
    this.stationCd = {};
    this.gate.open = false;
    if (this.props.gateBars) this.props.gateBars.position.y = 0;
    this.clearBoss();
    this.resetAltarVisual();
    if (this.returnPortal) this.returnPortal.visible = false;

    /* 9-6차: 입장 시 이전 필드의 잔여 장판·투사체·이펙트를 일괄 정리 */
    this.purgeTransient();
    if (this.dummy) this.dummy.lv = NH.Progress.state.level;   /* 이름표 Lv 표기 동기화 */
    this.ensureDummyTarget();
    const h = NH.Hero;
    h.dead = false; h.returning = false; h.swimming = false;
    h.vel.set(0, 0, 0);
    h.hp = h.maxHp;
    h.invuln = 1.2;                 /* 던전 진입 직후 보호 프레임 */
    h.blink = 0;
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
    NH.UI.hint('회복 모닥불로 HP 회복 · 상점·정비소 · 제단에서 문장 선택 · 북쪽 보스 방 포털', 5200);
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
    this.purgeTransient();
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
    h.invuln = 0.9;                 /* 퇴장 직후 보호 프레임 */
    h.blink = 0;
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
    /* 11차 C: 아레나 진입 → 입구 철창 자동 닫힘 (처치 시 열림) */
    this.closeGate();
    NH.Audio.bossRoar();
    NH.World.shake(0.36);
    NH.FX.ring(new THREE.Vector3(this.L.boss.x, 0.12, this.L.boss.z), '#a894ff', { to: 10, life: 1.0, from: 0.4 });
    NH.FX.beam(new THREE.Vector3(this.L.boss.x, 0, this.L.boss.z), '#a894ff', { height: 14, life: 1.1, r0: 0.4, r1: 2.0, opacity: 0.3 });
    document.body.classList.add('boss-on');
    return b;
  },

  /* 11차 C: 보스전 진입 시 문 닫힘 / 처치 시 열림 */
  closeGate(){
    this.gate.open = false;
    if (this.props.gateBars) this.props.gateBars.position.y = Math.min(this.props.gateBars.position.y || 0, 0.01);
    NH.FX.spawnSparks(new THREE.Vector3(0, 1.2, this.L.gate.z), '#FFD9A8', 18, { speed: 2.4, up: 3, life: 0.5 });
    NH.World.shake(0.16);
    NH.Audio.smash && NH.Audio.smash();
  },

  /* 11차 C: 2페이즈 수하 소환 */
  summonAdds(n){
    const b = this.boss;
    if (!b) return;
    const pool = ['lantern_imp', 'cloak_ghost', 'mine_bat', 'slime'];
    b.adds = b.adds || [];
    for (let i = 0; i < n; i++){
      const a = Math.random() * Math.PI * 2;
      const rr = 3.6 + Math.random() * 2.2;
      const x = b.pos.x + Math.sin(a) * rr, z = b.pos.z + Math.cos(a) * rr;
      const id = pool[Math.floor(Math.random() * pool.length)];
      let e = null;
      try { e = NH.Enemies.spawnAt(id, x, z, false, false); } catch (err){}
      if (!e) continue;
      e.aggro = true;
      e.summoned = true;
      b.adds.push(e);
      NH.FX.ring(new THREE.Vector3(x, 0.12, z), '#C9A7FF', { to: 2.6, life: 0.5, from: 0.2 });
      NH.FX.spawnSparks(new THREE.Vector3(x, 0.8, z), '#E7D6FF', 12, { speed: 3, up: 4, life: 0.5 });
    }
    NH.UI.hint('보스가 수하를 불러냅니다', 1800);
  },

  clearBoss(){
    if (this.boss){
      const b = this.boss;
      for (const pp of (b.pending || [])) this.disposeTg(pp);
      b.pending = [];
      try { b.clearHazards(); } catch (e){}
      b.alive = false;
      for (const ad of (b.adds || [])){
        ad.alive = false;
        if (ad.group && ad.group.parent) ad.group.parent.remove(ad.group);
        const ai = NH.Enemies.list.indexOf(ad);
        if (ai >= 0) NH.Enemies.list.splice(ai, 1);
      }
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
    /* 11차 C: 처치 → 철창 열림 */
    this.openGate();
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
    if (this.props.gateBars){
      const target = this.gate.open ? 4.25 : 0;
      const cur = this.props.gateBars.position.y || 0;
      if (Math.abs(cur - target) > 0.01){
        this.props.gateBars.position.y = cur + (target - cur > 0 ? 1 : -1) * Math.min(Math.abs(target - cur), dt * 4.4);
      }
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
    /* 회복 모닥불 — 불꽃 흔들림 · 불티 · 열광 */
    const fl = this.props.bonfireFlames || [];
    for (let i = 0; i < fl.length; i++){
      const f = fl[i];
      const k = 1 + Math.sin(elapsed * 8.5 + i * 1.7) * 0.12 + Math.sin(elapsed * 13.3 + i) * 0.07;
      f.scale.set(1 - (k - 1) * 0.4, k, 1 - (k - 1) * 0.4);
    }
    if (this.props.bonfireGlow) this.props.bonfireGlow.material.opacity = 0.44 + Math.sin(elapsed * 6.2) * 0.14;
    if (this.props.bonfireLight) this.props.bonfireLight.intensity = 2.0 + Math.sin(elapsed * 7.7) * 0.35;
    (this.props.bonfireEmbers || []).forEach((e, i) => {
      const ph = (elapsed * 0.55 + e.userData.seed) % 1;
      e.position.y = 0.6 + ph * 2.3;
      e.position.x = Math.sin(elapsed * 1.7 + i) * 0.45;
      e.material.opacity = 0.85 * (1 - ph);
    });
    if (this.props.bonfireRing) this.props.bonfireRing.material.opacity = 0.24 + Math.abs(Math.sin(elapsed * 2.2)) * 0.18;
    /* 보스 방 포털 아치 */
    if (this.props.portalArch){
      this.props.portalArch.material.emissiveIntensity = this.gate.open ? 2.0 + Math.sin(elapsed * 4) * 0.5 : 0.9 + Math.sin(elapsed * 2) * 0.25;
      if (this.props.portalDiscTop) this.props.portalDiscTop.material.opacity = this.gate.open ? 0.42 + Math.sin(elapsed * 3) * 0.12 : 0.05;
      (this.props.portalRunes || []).forEach((r, i) => { r.rotation.y += dt * (0.8 + i * 0.12); r.position.y = 4.3 + Math.sin(Math.PI * (i / 6)) * 3.05 + Math.sin(elapsed * 2 + i) * 0.05; });
      if (this.props.portalGlowTop) this.props.portalGlowTop.material.opacity = this.gate.open ? 0.5 : 0.26;
    }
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
    const dist = (p) => Math.hypot(h.pos.x - p.x, h.pos.z - p.z);
    /* ---- 1) 회복 모닥불 ---- */
    this.springCd = Math.max(0, this.springCd - dt);
    const dBon = dist(L.bonfire);
    if (dBon < 3.4){
      if (h.hp < h.maxHp - 0.5) NH.UI.hint('회복 모닥불 · 가까이 서 있으면 HP가 회복됩니다', 1200);
      if (this.springCd <= 0){
        this.springCd = 0.85;
        const heal = Math.max(1, Math.round(h.maxHp * 0.12));
        const before = h.hp;
        h.heal(heal);
        if (h.hp > before){
          NH.FX.spawnSparks(new THREE.Vector3(L.bonfire.x, 1.0, L.bonfire.z), '#ffd166', 8, { speed: 2, up: 3.5, life: 0.7 });
          NH.FX.ring(new THREE.Vector3(h.pos.x, 0.12, h.pos.z), '#ffb266', { to: 2.6, life: 0.5, from: 0.3 });
        }
      }
      if (h.hp >= h.maxHp - 0.5 && this.springCd <= 0){
        this.springCd = 2.2;
        NH.UI.hint('HP가 가득 찼습니다 · 제단에서 문장을 고르세요', 1400);
      }
      if (Math.random() < dt * 6) NH.FX.spawnSparks(new THREE.Vector3(L.bonfire.x, 1.1, L.bonfire.z), '#ff9a3c', 2, { speed: 1.4, up: 3, life: 0.6 });
    }
    /* ---- 2) 상점 · 교환 ---- */
    this.tickStation(dt, 'shop', L.shop, 2.9, () => this.openShopStation());
    /* ---- 3) 펫 · 장비 정비 ---- */
    this.tickStation(dt, 'gear', L.gear, 2.9, () => this.openGearStation());
    /* ---- 4) 안내 표지 · 석상 ---- */
    this.tickStation(dt, 'statue', L.statue, 3.0, () => this.openGuideStation());
    /* ---- 5) 보스 방 포털(철창) ---- */
    const dGate = Math.hypot(h.pos.x - 0, h.pos.z - L.gate.z);
    if (dGate < 6.0) NH.UI.hint(this.gate.open ? '보스 방 포털이 열렸습니다 · 안으로 들어가세요' : '보스 방 포털 · 다가가면 철창이 열립니다', 1000);
    /* 버프 제단 */
    if (!this.altarUsed && NH.Game.elapsed > this.altarCd && !NH.UI.modalOpen){
      const da = dist(L.altar);
      if (da < 2.4 && !h.moving){
        this.dwell.altar = (this.dwell.altar || 0) + dt;
        if (this.dwell.altar > 0.45){
          this.dwell.altar = 0;
          this.altarCd = NH.Game.elapsed + 4;
          this.openBuffModal();
        }
      } else this.dwell.altar = 0;
    }
    if (this.altarUsed && dist(L.altar) < 2.4) NH.UI.hint('이미 문장을 새겼습니다', 1000);
  },

  /* 설비 근접 + 잠시 머무르면 모달 (자동 전투 중에도 조작 가능) */
  tickStation(dt, key, pos, radius, openFn){
    const h = NH.Hero;
    if (NH.UI.modalOpen) { this.dwell[key] = 0; return; }
    const d = Math.hypot(h.pos.x - pos.x, h.pos.z - pos.z);
    if (d > radius) { this.dwell[key] = 0; return; }
    const cd = this.stationCd && this.stationCd[key] ? this.stationCd[key] : 0;
    if (NH.Game.elapsed < cd) return;
    if (h.moving) { this.dwell[key] = 0; return; }
    this.dwell[key] = (this.dwell[key] || 0) + dt;
    if (this.dwell[key] > 0.4){
      this.dwell[key] = 0;
      this.stationCd = this.stationCd || {};
      this.stationCd[key] = NH.Game.elapsed + 6;
      openFn();
    }
  },

  openShopStation(){
    NH.Audio.ui();
    NH.FX.beam(new THREE.Vector3(this.L.shop.x, 0, this.L.shop.z), '#ffd166', { height: 6, life: 0.6, r0: 0.3, r1: 1.2, opacity: 0.25 });
    NH.UI.showMerchant('sell');
  },

  openGearStation(){
    NH.Audio.ui();
    NH.UI.openModal('<h2>정비소 · 장비와 동료</h2>' +
      '<p>무기를 손보고, 함께 싸우는 동료를 정비합니다.</p>' +
      '<div class="dg-steps">' +
      '<div class="dg-step"><span class="ds-ico">' + this._svg('sword', 22) + '</span><b>장비 정비</b><small>장착·강화·합성 · 지금 DPS를 올립니다</small></div>' +
      '<div class="dg-step"><span class="ds-ico">' + this._svg('reward', 22) + '</span><b>동료 정비</b><small>소환 제단 동료 확인 · 특성 슬롯 리롤</small></div>' +
      '</div>' +
      '<button class="big-btn emerald" data-act="goto" data-p="weapons">장비 정비</button>' +
      '<button class="big-btn alt" data-act="goto" data-p="traits" style="margin-top:8px">동료 · 특성</button>' +
      '<button class="big-btn" data-act="closeModal" style="margin-top:8px">닫기</button>', '정비소');
  },

  openGuideStation(){
    NH.Audio.ui();
    const st = NH.Progress.state;
    NH.UI.openModal('<h2>던전 안내 · 심연의 회랑</h2>' +
      '<p>대기 라운지의 다섯 곳을 돌면 보스전 준비가 끝납니다.</p>' +
      '<div class="dg-steps">' +
      '<div class="dg-step"><span class="ds-ico">' + this._svg('spring', 22) + '</span><b>회복 모닥불</b><small>가까이 서 있으면 HP가 계속 회복됩니다</small></div>' +
      '<div class="dg-step"><span class="ds-ico">' + this._svg('reward', 22) + '</span><b>상점 · 교환</b><small>재료 판매·교환·조합을 그 자리에서</small></div>' +
      '<div class="dg-step"><span class="ds-ico">' + this._svg('sword', 22) + '</span><b>정비소</b><small>장비와 동료를 정비합니다</small></div>' +
      '<div class="dg-step"><span class="ds-ico">' + this._svg('altar', 22) + '</span><b>버프 제단</b><small>던전 전용 문장 1개 선택</small></div>' +
      '<div class="dg-step"><span class="ds-ico">' + this._svg('portal', 22) + '</span><b>보스 방 포털</b><small>다가가면 철창이 열립니다</small></div>' +
      '</div>' +
      '<p style="margin-top:8px"><b style="color:#FFD166">권장 레벨 Lv.20+</b> · 내 레벨 Lv.' + st.level + ' · 보스 <b>심연의 수호묘</b><br>' +
      '장판이 100% 차오르면 터집니다 · 원형은 옆으로, 직선은 좌우로 피하세요</p>' +
      '<button class="big-btn" data-act="closeModal">닫기</button>', '던전 안내');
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
      row('spring', '회복 모닥불 · 상점 · 정비소', 'HP 회복 · 판매/교환 · 장비와 동료 정비') +
      row('altar', '버프 제단', '던전 전용 문장 3택 1 · 연습 허수아비') +
      row('gate', '보스 방 포털', '다가가면 철창이 열립니다') +
      row('boss', '9-6 보스 · 심연의 수호묘', '심연·화염·서리·번개·광선 · HP 구간 4페이즈') +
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
    dot(this.L.bonfire.x, this.L.bonfire.z, '#FFB266', 3.0);
    dot(this.L.shop.x, this.L.shop.z, '#FFD166', 2.8);
    dot(this.L.gear.x, this.L.gear.z, '#7FE3FF', 2.8);
    dot(this.L.statue.x, this.L.statue.z, '#E9D5FF', 2.6);
    dot(this.L.dummy.x, this.L.dummy.z, '#D9B971');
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
    state(){ const d = NH.Dungeon; return { active: d.active, phase: d.phase, buffs: d.buffs, gate: d.gate.open, altar: d.altarUsed,
      boss: d.boss ? { hp: Math.round(d.boss.hp), max: d.boss.maxHp, phase: d.boss.phaseIdx + 1, elem: d.boss.elem, enraged: d.boss.enraged, finale: d.boss.finale,
        radius: +d.boss.radius.toFixed(2), scale: +d.boss.bodyScale.toFixed(2), topY: +d.boss.topY.toFixed(2), pending: d.boss.pending.length,
        hazards: (d.boss.hazards || []).length } : null,
      portal: !!(d.returnPortal && d.returnPortal.visible), hero: { x: +NH.Hero.pos.x.toFixed(2), z: +NH.Hero.pos.z.toFixed(2), invuln: +NH.Hero.invuln.toFixed(2) } }; },
    purge(){ NH.Dungeon.purgeTransient(); return { pots: NH.Projectiles.list.length, tgs: NH.FX.telegraphs.length }; },
    cast(key){ if (!NH.Dungeon.boss) return null; NH.Dungeon.boss.castPattern(key, NH.Dungeon.boss.group.rotation.y); return key; },
    pendingInfo(){ const b = NH.Dungeon.boss; return b ? b.pending.map(p => ({ kind: p.kind, elem: p.elem, dur: +p.dur.toFixed(2), left: +p.left.toFixed(2), radius: p.radius || p.len, del: +(p.delay || 0).toFixed(2) })) : []; },
    props(){ const d = NH.Dungeon; return { cols: d.propCols, stations: ['bonfire', 'shop', 'gear', 'statue', 'altar', 'dummy'].map(k => ({ k, x: d.L[k].x, z: d.L[k].z })) }; },
    blockedAt(x, z, r){ return NH.Dungeon.blocked(x, z, r); },
    openGate(){ NH.Dungeon.openGate(); },
    fight(){ return NH.Dungeon.startFight(); },
    killBoss(){ if (NH.Dungeon.boss) NH.Dungeon.boss.die(); },
    hurtBoss(p){ if (NH.Dungeon.boss) NH.Dungeon.boss.hp = NH.Dungeon.boss.maxHp * p; },
    teleport(x, z){ NH.Hero.pos.set(x, 0, z); NH.Hero.rig.root.position.set(x, 0, z); NH.Dungeon.snapCamera(); },
    fountain(){ NH.Dungeon.rewardFountain(new THREE.Vector3(NH.Dungeon.L.boss.x, 0, NH.Dungeon.L.boss.z)); },
    buff(id){ NH.Dungeon.chooseBuff(id); }
  }
};
