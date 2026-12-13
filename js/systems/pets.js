/* ============================================================
 * 냥이 무쌍 · 8차: 펫 시스템 (부화기 · 3종 동행 AI · 자동 보조)
 * 아기 용(보조 공격) · 황금 병아리(골드) · 미니 슬라임(이속/체력)
 * ============================================================ */
window.NH = window.NH || {};

NH.Pets = {
  DEFS: [
    { id: 'dragon', name: '아기 용', color: '#FF8FA3', accent: '#FFD166', desc: '불꽃 브레스로 보조 공격', effect: '보조 공격' },
    { id: 'chick', name: '황금 병아리', color: '#B5179E', accent: '#FFC300', desc: '주기적으로 골드를 물어온다', effect: '골드 생성' },
    { id: 'slime', name: '미니 슬라임', color: '#48CAE4', accent: '#3A86FF', desc: '이동속도 +8% · 체력 +4%', effect: '이속 · 체력' }
  ],

  slots: [],          /* 화면에 표시되는 펫 인스턴스 */
  nest: null,
  nestAcc: 0,
  _hintT: 0,

  ensure(){
    const s = NH.Progress.state;
    if (!s.pets || typeof s.pets !== 'object') s.pets = {};
    if (!Array.isArray(s.pets.owned)) s.pets.owned = [];
    if (!Array.isArray(s.pets.active)) s.pets.active = [];
    return s.pets;
  },
  owned(){ return this.ensure().owned; },
  isOwned(id){ return this.ensure().owned.indexOf(id) >= 0; },
  isActive(id){ return this.ensure().active.indexOf(id) >= 0; },
  def(id){ return this.DEFS.find(d => d.id === id) || null; },
  activeIds(){ return this.ensure().active.slice(0, 2); },

  bonus(){
    const out = { moveMul: 1, hpMul: 1, atkMul: 1 };
    if (this.isActive('slime')){ out.moveMul *= 1.08; out.hpMul *= 1.04; }
    if (this.isActive('dragon')){ out.atkMul *= 1.03; }
    if (this.isActive('chick')){ out.atkMul *= 1.0; }
    return out;
  },

  /* ---------- 부화 ---------- */
  hatch(){
    const eggs = NH.Progress.matCount ? NH.Progress.matCount('pet_egg') : 0;
    if (eggs < 1){
      NH.Audio.error();
      NH.UI.toast('점박이 알이 필요합니다 (몬스터 드롭)', 'warn');
      return null;
    }
    const pool = this.DEFS.filter(d => !this.isOwned(d.id));
    if (!pool.length){
      NH.Audio.error();
      NH.UI.toast('모든 펫을 이미 보유하고 있어요', 'warn');
      return null;
    }
    NH.Progress.takeMat('pet_egg', 1);
    const d = pool[Math.floor(Math.random() * pool.length)];
    this.ensure().owned.push(d.id);
    if (!this.isActive(d.id)) this.ensure().active.push(d.id);
    NH.Audio.levelUp();
    NH.FX.ring(NH.Hero.pos.clone(), d.color, { to: 4.2, life: 0.6, from: 0.3 });
    NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), d.color, 24, { speed: 3.4, up: 4.4, life: 0.75 });
    NH.UI.toast('펫 부화! ' + d.name, 'gold');
    this.spawnVisuals();
    NH.Progress.save();
    this.openHatch();
    return d;
  },

  toggleActive(id){
    const G = this.ensure();
    const i = G.active.indexOf(id);
    if (i >= 0) G.active.splice(i, 1);
    else {
      if (G.active.length >= 2) G.active.shift();
      G.active.push(id);
    }
    NH.Audio.ui();
    this.spawnVisuals();
    NH.Progress.save();
    this.openHatch();
  },

  /* ---------- 3D 동행 ---------- */
  spawnVisuals(){
    const scene = NH.World && NH.World.scene;
    if (!scene) return;
    for (const s of this.slots) if (s.built && s.built.group.parent) s.built.group.parent.remove(s.built.group);
    this.slots = [];
    const ids = this.activeIds();
    ids.forEach((id, i) => {
      const d = this.def(id);
      if (!d) return;
      try {
        const built = NH.PetArt.build(id);
        built.group.position.set(NH.Hero.pos.x + 0.9, NH.Hero.pos.y || 0, NH.Hero.pos.z + 0.9);
        scene.add(built.group);
        this.slots.push({ id, built, x: NH.Hero.pos.x + 0.9, z: NH.Hero.pos.z + 0.9, t: Math.random() * 6, dmgT: 1.2 + i * 0.8, goldT: 4 + i });
      } catch (e){ console.warn('pet build', e); }
    });
  },

  update(dt, t){
    const hero = NH.Hero;
    if (!hero || !hero.pos) return;
    const G = this.ensure();
    if (G.active.length && !this.slots.length) this.spawnVisuals();
    if (!G.active.length && this.slots.length) this.spawnVisuals();

    const facing = hero.facing || 0;
    const n = Math.max(1, this.slots.length);
    this.slots.forEach((p, i) => {
      const spread = (i - (n - 1) / 2);
      const behindX = hero.pos.x - Math.sin(facing) * 1.15 + Math.cos(facing) * spread * 0.75;
      const behindZ = hero.pos.z - Math.cos(facing) * 1.15 - Math.sin(facing) * spread * 0.75;
      const dx = behindX - p.x, dz = behindZ - p.z;
      const d = Math.hypot(dx, dz);
      const speed = Math.min(9, 2.4 + d * 3.2);
      if (d > 0.12){
        p.x += dx / d * Math.min(d, speed * dt);
        p.z += dz / d * Math.min(d, speed * dt);
        p.moving = true;
      } else p.moving = false;
      const gy = NH.World.getGroundHeight(p.x, p.z);
      p.built.group.position.set(p.x, gy + (p.id === 'dragon' ? 0.24 : 0.02), p.z);
      const face = Math.atan2(hero.pos.x - p.x, hero.pos.z - p.z);
      p.built.group.rotation.y = NH.Util.rotateTowards(p.built.group.rotation.y, face, dt * 8);
      p.t += dt;
      p.built.update(dt, p.t, { moving: p.moving, baseY: p.built.group.position.y });

      /* 아기 용: 불꽃 브레스 보조 공격 */
      if (p.id === 'dragon'){
        p.dmgT -= dt;
        if (p.dmgT <= 0){
          const tgt = NH.Enemies.nearest(hero.pos, 9);
          if (tgt && tgt.alive){
            p.dmgT = 2.4;
            const from = new THREE.Vector3(p.x, gy + 0.5, p.z);
            const dir = new THREE.Vector3(tgt.pos.x - from.x, 0, tgt.pos.z - from.z).normalize();
            NH.Projectiles.spawn({
              from, vel: dir.multiplyScalar(13), dmg: NH.Progress.attackPower() * 0.9,
              crit: false, color: '#7DE3C3', size: 0.85, life: 1.4, homing: 2.2, target: tgt, type: 'pet'
            });
            NH.FX.spawnSparks(from, '#9BF6DC', 6, { speed: 2, up: 1.4, life: 0.3 });
          } else p.dmgT = 0.8;
        }
      }
      /* 황금 병아리: 골드 물어오기 */
      if (p.id === 'chick'){
        p.goldT -= dt;
        if (p.goldT <= 0){
          p.goldT = 7.5;
          try {
            NH.Loot._add('gold', new THREE.Vector3(p.x, gy + 0.7, p.z), 8 + Math.round(NH.Progress.state.level * 1.6));
            NH.FX.spawnSparks(new THREE.Vector3(p.x, gy + 0.5, p.z), '#FFE066', 8, { speed: 2, up: 2.4, life: 0.5 });
          } catch (e){}
        }
      }
    });

    /* 부화기 접근 안내 */
    this.updateNest(dt);
  },

  /* ---------- 마을 펫 부화기 (크림석 받침 + 목재 프레임 + 호박 인큐베이터) ---------- */
  spawnNest(){
    if (this.nest) return this.nest;
    const W = NH.World;
    const cands = [[4.6, 4.4], [-4.6, 4.4], [4.4, -4.4], [-4.4, -4.4]];
    let spot = cands[0];
    for (const c of cands){
      if (!W.blockedAt(c[0], c[1], 1.4) && !W.spawnBlocked(c[0], c[1])){ spot = c; break; }
    }
    const g = new THREE.Group();
    const gy = W.getGroundHeight(spot[0], spot[1]);
    const stoneMat = NH.Parts.clay('#EFE6D5', { roughness: 0.82, map: NH.Parts.tex('rock') });
    const woodMat = NH.Parts.clay('#9C6644', { roughness: 0.78, map: NH.Parts.tex('bark') });
    const amberMat = NH.Parts.clay('#FFB703', { roughness: 0.28, transparent: true, opacity: 0.55, emissive: '#FB8500', emissiveIntensity: 0.35 });
    const amberDeep = NH.Parts.clay('#FB8500', { roughness: 0.3 });
    const tealMat = NH.Parts.clay('#4CC9F0', { roughness: 0.3, emissive: '#4CC9F0', emissiveIntensity: 0.6 });
    const goldMat = NH.Parts.clay('#FFD166', { roughness: 0.3, metalness: 0.35 });

    /* 크림석 받침 */
    const base = NH.Parts.cyl(0.72, 0.82, 0.22, stoneMat, 22);
    base.position.y = 0.11;
    g.add(base);
    const baseRim = NH.Parts.torus(0.73, 0.05, stoneMat, 24);
    baseRim.rotation.x = Math.PI / 2; baseRim.position.y = 0.22;
    g.add(baseRim);
    /* 목재 프레임 4기둥 */
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = NH.Parts.cyl(0.055, 0.065, 0.66, woodMat, 8);
      post.position.set(Math.cos(a) * 0.6, 0.55, Math.sin(a) * 0.6);
      g.add(post);
      const cap = NH.Parts.sph(0.075, woodMat, 8);
      cap.position.set(Math.cos(a) * 0.6, 0.9, Math.sin(a) * 0.6);
      g.add(cap);
    }
    /* 목재 상단 링 */
    const topRing = NH.Parts.torus(0.62, 0.055, woodMat, 26);
    topRing.rotation.x = Math.PI / 2; topRing.position.y = 0.9;
    g.add(topRing);
    /* 호박 인큐베이터 돔 */
    const dome = NH.Parts.sph(0.6, amberMat, 22);
    dome.scale.set(1, 0.85, 1);
    dome.position.y = 0.72;
    dome.userData.noOutline = true;
    g.add(dome);
    const domeTop = NH.Parts.cone(0.16, 0.22, amberDeep, 12);
    domeTop.position.y = 1.28;
    g.add(domeTop);
    const domeFinial = NH.Parts.sph(0.07, goldMat, 10);
    domeFinial.position.y = 1.42;
    g.add(domeFinial);
    /* 청록 코어 링 */
    const coreRing = NH.Parts.torus(0.42, 0.035, tealMat, 26);
    coreRing.rotation.x = Math.PI / 2; coreRing.position.y = 0.34;
    g.add(coreRing);
    const coreRing2 = NH.Parts.torus(0.3, 0.026, tealMat, 24);
    coreRing2.rotation.x = Math.PI / 2; coreRing2.position.y = 0.3;
    g.add(coreRing2);
    const coreGlow = NH.Parts.glowSprite('#4CC9F0', 1.5, 0.35);
    coreGlow.position.y = 0.45;
    g.add(coreGlow);
    /* 점박이 알 3개 (속성 무늬) */
    const eggShell = NH.Parts.clay('#FFF8EB', { roughness: 0.45 });
    const pats = ['#FF758F', '#4CC9F0', '#A855F7'];
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2;
      const egg = new THREE.Group();
      egg.position.set(Math.cos(a) * 0.24, 0.31, Math.sin(a) * 0.24);
      egg.rotation.y = a;
      const shell = NH.Parts.sph(0.155, eggShell, 16);
      shell.scale.set(1, 1.3, 1);
      egg.add(shell);
      for (let k = 0; k < 3; k++){
        const dot = NH.Parts.sph(0.028, NH.Parts.clay(pats[i], { roughness: 0.5 }), 8);
        const aa = (k / 3) * Math.PI * 2;
        dot.position.set(Math.cos(aa) * 0.11, -0.06 + k * 0.07, Math.sin(aa) * 0.11 + 0.06);
        dot.scale.set(1, 1, 0.5);
        egg.add(dot);
      }
      const spark = NH.Parts.glowSprite('#FFE66D', 0.5, 0.55);
      spark.position.set(0, 0.1, 0.08);
      egg.add(spark);
      g.add(egg);
    }
    /* 작은 표지 */
    const sign = NH.Parts.cyl(0.03, 0.03, 0.5, woodMat, 6);
    sign.position.set(0, 0.26, -0.78); g.add(sign);
    const pl = NH.Parts.box(0.52, 0.2, 0.05, NH.Parts.clay('#FDE68A', { roughness: 0.7 }));
    pl.position.set(0, 0.5, -0.78); g.add(pl);
    NH.Parts.addOutline(g, 0.14, 1.05);
    g.position.set(spot[0], gy, spot[1]);
    g.rotation.y = Math.atan2(-spot[0], -spot[1]);
    W.scene.add(g);
    W.obstacles.push({ type: 'circle', x: spot[0], z: spot[1], r: 0.85 });
    this.nest = { group: g, x: spot[0], z: spot[1], y: gy, ring: coreRing, glow: coreGlow, t: 0 };
    return this.nest;
  },

  updateNest(dt){
    const n = this.nest;
    const hero = NH.Hero;
    if (!n || !hero || NH.Hero.dead || !NH.Game.started) return;
    /* 코어 링 회전 + 호박 돔 발광 */
    n.t = (n.t || 0) + dt;
    if (n.ring){ n.ring.rotation.z = n.t * 0.8; n.ring.position.y = 0.34 + Math.sin(n.t * 1.6) * 0.02; }
    if (n.glow){ n.glow.material.opacity = 0.25 + Math.abs(Math.sin(n.t * 1.3)) * 0.22; }
    const d = Math.hypot(hero.pos.x - n.x, hero.pos.z - n.z);
    if (d < 1.9 && !hero.moving && !NH.Input.locked){
      this._hintT += dt;
      if (this._hintT > 0.9){
        this._hintT = -2.5;
        this.openHatch();
      }
    } else {
      this._hintT = Math.max(-2.5, this._hintT - dt * 0.5);
    }
    if (d < 3.4 && this._hintT > -0.4){
      NH.UI.hint('펫 부화기 · 다가가면 부화 메뉴가 열립니다', 900);
    }
  },

  openHatch(){
    if (NH.UI.modalOpen) return;
    const eggs = NH.Progress.matCount ? NH.Progress.matCount('pet_egg') : 0;
    let html = '<h2>펫 부화기</h2><p>점박이 알로 펫을 부화하고, 최대 2마리가 함께 싸웁니다.</p>';
    html += '<div class="pet-egg-row"><span class="pet-egg-ico">' + NH.UI.itemIcon('pet_egg') + '</span><b>점박이 알 ×' + eggs + '</b></div>';
    for (const d of this.DEFS){
      const owned = this.isOwned(d.id);
      const on = this.isActive(d.id);
      html += '<div class="row"><div class="ico" style="background:' + d.color + '22">' + this.petIcon(d.id) + '</div>' +
        '<div class="mid"><b>' + d.name + (on ? ' <span class="now">동행중</span>' : '') + '</b><small>' + d.desc + '</small></div>' +
        (owned
          ? '<button class="buy ' + (on ? 'can' : '') + '" data-act="petToggle" data-id="' + d.id + '">' + (on ? '해제' : '동행') + '</button>'
          : '<button class="buy cant" disabled>미보유</button>') + '</div>';
    }
    html += '<button class="big-btn alt" data-act="petHatch"' + (eggs > 0 ? '' : ' disabled data-why="점박이 알이 없습니다 · 몬스터 드롭으로 모으세요"') + ' style="margin-top:8px">알 부화하기 (알 1개)</button>';
    html += '<div class="note" style="margin-top:6px">알은 몬스터·보스·상자에서 드롭됩니다. 부화한 펫은 플레이어를 따라다니며 자동으로 도와줍니다.</div>';
    NH.UI.openModal(html, '펫 부화기');
  },

  petIcon(id){
    const K = 'stroke="#111827" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    if (id === 'dragon') return '<svg viewBox="0 0 24 24"><path d="M6 15c0-3.4 2.6-6 6-6s6 2.6 6 6c0 2-1.4 3.4-3 3.4H9C7.4 18.4 6 17 6 15z" fill="#FF8FA3" ' + K + '/><path d="M9 9.2L10.4 6l1.6 2.6M15 9.2L13.6 6 12 8.6" fill="#FFD166" ' + K + '/><circle cx="10" cy="14.4" r="1.2" fill="#1f2937"/><circle cx="14" cy="14.4" r="1.2" fill="#1f2937"/></svg>';
    if (id === 'chick') return '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14.4" rx="6.4" ry="5.6" fill="#B5179E" ' + K + '/><circle cx="12" cy="9.4" r="3.6" fill="#E0AAFF" ' + K + '/><path d="M12 10.6l2.4 1.2-2.4 1.2z" fill="#FFC300" ' + K + '/><circle cx="10.6" cy="8.6" r="1" fill="#1f2937"/><circle cx="13.4" cy="8.6" r="1" fill="#1f2937"/></svg>';
    return '<svg viewBox="0 0 24 24"><path d="M4.6 14.4c0-3.6 3.4-6.6 7.4-6.6s7.4 3 7.4 6.6c0 2.6-2.8 4.6-7.4 4.6s-7.4-2-7.4-4.6z" fill="#48CAE4" ' + K + '/><circle cx="9.6" cy="13.6" r="1.2" fill="#0f3d57"/><circle cx="14.4" cy="13.6" r="1.2" fill="#0f3d57"/><path d="M9.6 15.6c1.6 1.2 3.2 1.2 4.8 0" fill="none" stroke="#3A86FF" stroke-width="1.8" stroke-linecap="round"/></svg>';
  },

  reset(){
    for (const s of this.slots) if (s.built && s.built.group.parent) s.built.group.parent.remove(s.built.group);
    this.slots = [];
    if (this.nest && this.nest.group){ NH.World.scene.remove(this.nest.group); this.nest = null; }
  }
};
