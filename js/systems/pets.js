/* ============================================================
 * 냥이 무쌍 · 펫 시스템
 * 8차: 부화기 · 동행 AI · 자동 보조 (아기 용 · 황금 병아리 · 미니 슬라임)
 * 9-8차: 펫 알 10종 · 연계 펫 10종 · 4단계 등급(일반/희귀/영웅/전설)
 *        등급별 부화 연출·오라, 부화기/도감 UI 연동
 * ============================================================ */
window.NH = window.NH || {};

NH.Pets = {
  /* 기존 3종 (그대로 유지) */
  DEFS: [
    { id: 'dragon', name: '아기 용', color: '#FF8FA3', accent: '#FFD166', desc: '불꽃 브레스로 보조 공격', effect: '보조 공격', grade:'RARE', legacy:true },
    { id: 'chick', name: '황금 병아리', color: '#B5179E', accent: '#FFC300', desc: '주기적으로 골드를 물어온다', effect: '골드 생성', grade:'RARE', legacy:true },
    { id: 'slime', name: '미니 슬라임', color: '#48CAE4', accent: '#3A86FF', desc: '이동속도 +8% · 체력 +4%', effect: '이속 · 체력', grade:'NORMAL', legacy:true }
  ],

  slots: [],          /* 화면에 표시되는 펫 인스턴스 */
  nest: null,
  nestAcc: 0,
  nestEggs: [],
  _hintT: 0,
  _hatchAnim: null,

  ensure(){
    const s = NH.Progress.state;
    if (!s.pets || typeof s.pets !== 'object') s.pets = {};
    if (!Array.isArray(s.pets.owned)) s.pets.owned = [];
    if (!Array.isArray(s.pets.active)) s.pets.active = [];
    if (!s.pets.eggs || typeof s.pets.eggs !== 'object') s.pets.eggs = {};
    return s.pets;
  },
  owned(){ return this.ensure().owned; },
  isOwned(id){ return this.ensure().owned.indexOf(id) >= 0; },
  isActive(id){ return this.ensure().active.indexOf(id) >= 0; },
  /* 11차 D: 집사 소환수 4세트 — 최대 4마리 출격 (기본 2) */
  activeIds(){
    let max = 2;
    try { if (NH.P935 && NH.P935.setCounts && NH.P935.setCounts().butler >= 4) max = 4; } catch (e){}
    return this.ensure().active.slice(0, max);
  },
  def(id){
    return this.DEFS.find(d => d.id === id) || (NH_DATA.CAT_PET_BY_ID ? NH_DATA.CAT_PET_BY_ID[id] : null) || null;
  },
  allDefs(){
    return this.DEFS.concat(NH_DATA.CAT_PETS || []);
  },
  gradeOf(id){
    const d = this.def(id);
    return NH_DATA.petGrade(d ? d.grade : 'NORMAL');
  },

  /* ---------- 동행 보너스 (모든 활성 펫 합산) ---------- */
  bonus(){
    const ids = this.activeIds();
    const key = ids.join(',');
    if (this._bonusCache && this._bonusKey === key) return this._bonusCache;
    const out = { moveMul: 1, hpMul: 1, atkMul: 1, aspd: 0, crit: 0, lifesteal: 0, goldMul: 1, magnet: 0, bag: 0 };
    for (const id of ids){
      const d = this.def(id);
      if (!d) continue;
      if (id === 'slime'){ out.moveMul *= 1.08; out.hpMul *= 1.04; }
      if (id === 'dragon'){ out.atkMul *= 1.03; }
      const b = d.bonus || {};
      if (b.moveMul) out.moveMul *= b.moveMul;
      if (b.hpMul) out.hpMul *= b.hpMul;
      if (b.atkMul) out.atkMul *= b.atkMul;
      if (b.aspd) out.aspd += b.aspd;
      if (b.crit) out.crit += b.crit;
      if (b.lifesteal) out.lifesteal += b.lifesteal;
      if (b.goldMul) out.goldMul *= b.goldMul;
      if (b.magnet) out.magnet += b.magnet;
      if (b.bag) out.bag += b.bag;
    }
    this._bonusKey = key;
    this._bonusCache = out;
    return out;
  },

  /* ---------- 알 ---------- */
  eggCount(id){
    if (!NH.Progress || !NH.Progress.matCount) return 0;
    return NH.Progress.matCount(id);
  },
  addEgg(id, n){
    if (!NH_DATA.PET_EGG_BY_ID[id]) return 0;
    return NH.Progress.addMat(id, n == null ? 1 : n);
  },
  eggGradeOf(id){
    const e = NH_DATA.PET_EGG_BY_ID[id];
    return NH_DATA.petGrade(e ? e.grade : 'NORMAL');
  },

  /* ---------- 부화 ---------- */
  _hatchPet(petId, eggId){
    const d = this.def(petId);
    if (!d) return null;
    const G = this.ensure();
    if (G.owned.indexOf(petId) < 0) G.owned.push(petId);
    if (G.active.length < 2 && G.active.indexOf(petId) < 0) G.active.push(petId);
    /* 도감 등록 */
    if (NH.Codex) NH.Codex.registerPet(petId);
    const grade = NH_DATA.petGrade(d.grade);
    const pos = NH.Hero.pos.clone().add(new THREE.Vector3(0, 0.9, 0));
    NH.FX.ring(NH.Hero.pos.clone(), grade.color, { to: 3.4 + grade.ring * 0.5, life: 0.7, from: 0.25 });
    if (grade.ring >= 1) NH.FX.ring(NH.Hero.pos.clone(), grade.glow, { to: 5.0 + grade.ring * 0.6, life: 0.9, from: 0.4 });
    NH.FX.spawnSparks(pos, grade.color, 14 + grade.ring * 8, { speed: 2.6 + grade.ring * 0.6, up: 3.8, life: 0.8 });
    if (grade.ring >= 2){
      try { NH.FX.beam(NH.Hero.pos.clone(), grade.glow, { height: 7, life: 0.7, r0: 0.3, r1: 1.4 }); } catch (e){}
      NH.World.shake(grade.ring >= 3 ? 0.22 : 0.1);
    }
    NH.Audio.levelUp();
    NH.UI.toast(grade.name + ' 펫 부화! ' + d.name + ' · ' + (d.effect || d.desc), grade.ring >= 2 ? 'gold' : 'good');
    this.spawnVisuals();
    NH.UI.updateAll();
    NH.Progress.save();
    return d;
  },

  /* 알 하나 부화: 3D 알이 흔들린 뒤 깨지는 연출 */
  hatchEgg(eggId, opts){
    const o = opts || {};
    const egg = NH_DATA.PET_EGG_BY_ID[eggId];
    if (!egg) return null;
    if (this.eggCount(eggId) < 1){
      NH.Audio.error();
      NH.UI.toast('알이 없습니다 · 야생 몬스터를 처치해 모으세요', 'warn');
      return null;
    }
    const pet = this.def(egg.pet);
    if (pet && this.isOwned(pet.id) && !o.allowDup){
      /* 이미 보유 → 중복 부화는 골드로 환급 (부화기는 계속 사용 가능) */
      NH.Progress.takeMat(eggId, 1);
      const g = 40 + NH.Progress.state.level * 8;
      NH.Progress.addGold(g);
      NH.Audio.buy();
      NH.UI.toast(pet.name + ' 중복 부화 → 🪙' + NH.Util.fmt(g) + ' 환급', 'good');
      NH.Progress.save();
      return null;
    }
    /* 9-10차: 영웅·전설 알은 부화실(4단계) 해금 + 목판 3장 */
    const needPlank = (NH.Nyang910 && NH.Nyang910.plankForEgg) ? NH.Nyang910.plankForEgg(egg.grade) : 0;
    if (needPlank > 0){
      if (!NH.Nyang910.unlocked('hatch2')){
        NH.Audio.error();
        NH.UI.toast('영웅·전설 알 부화는 부화실 해금이 필요합니다 (목판 35 · 4단계)', 'warn');
        return null;
      }
      if (NH.Progress.matCount('plank') < needPlank){
        NH.Audio.error();
        NH.UI.toast('목판이 ' + (needPlank - NH.Progress.matCount('plank')) + '개 부족합니다 (상위 알 부화 ' + needPlank + '장)', 'warn');
        return null;
      }
      NH.Progress.takeMat('plank', needPlank);
    }
    NH.Progress.takeMat(eggId, 1);
    this._hintT = -6;   /* 부화 직후 부화기가 곧바로 다시 열리지 않게 */
    const grade = NH_DATA.petGrade(egg.grade);
    const near = this.nest && Math.hypot(NH.Hero.pos.x - this.nest.x, NH.Hero.pos.z - this.nest.z) < 7;
    const base = near
      ? new THREE.Vector3(this.nest.x, this.nest.y + 0.42, this.nest.z)
      : NH.Hero.pos.clone().add(new THREE.Vector3(0.55, 0.25, 0.55));
    let built = null;
    try { built = NH.PetArt.buildEgg(eggId, 1.5); } catch (e){ built = null; }
    this._hatchAnim = {
      built, t: 0, dur: 0.45 + grade.shake * 0.12, base,
      petId: egg.pet, grade
    };
    if (built){ built.group.position.copy(base); NH.World.scene.add(built.group); }
    NH.Audio.ui();
    NH.Progress.save();
    return egg;
  },

  _finishHatch(){
    const a = this._hatchAnim;
    if (!a) return;
    this._hatchAnim = null;
    if (a.built && a.built.group.parent) a.built.group.parent.remove(a.built.group);
    const egg = NH_DATA.PET_EGG_BY_ID[(NH_DATA.CAT_PETS.find(p => p.id === a.petId) || {}).egg];
    NH.FX.spawnSparks(a.base, a.grade.color, 18 + a.grade.ring * 8, { speed: 3, up: 4.2, life: 0.8 });
    NH.FX.ring(new THREE.Vector3(a.base.x, 0.08, a.base.z), a.grade.glow, { to: 2.8 + a.grade.ring * 0.4, life: 0.5, from: 0.2 });
    if (egg) NH.FX.spawnDebris(a.base, egg.shell, 4, { size: 0.8 });
    this._hatchPet(a.petId, egg ? egg.id : null);
    this.refreshNestEggs();
    if (NH.UI.modalOpen && NH.UI._hatchModal) this.openHatch(true);
  },

  /* 기존 API 호환: 점박이 알 → 3종 펫 */
  hatch(){
    const eggs = this.eggCount('pet_egg');
    if (eggs < 1){
      NH.Audio.error();
      NH.UI.toast('점박이 알이 필요합니다 (몬스터 드롭)', 'warn');
      return null;
    }
    const pool = this.DEFS.filter(d => !this.isOwned(d.id));
    if (!pool.length){
      NH.Audio.error();
      NH.UI.toast('기존 3종 펫을 이미 보유하고 있어요', 'warn');
      return null;
    }
    NH.Progress.takeMat('pet_egg', 1);
    const d = pool[Math.floor(Math.random() * pool.length)];
    return this._hatchPet(d.id, 'pet_egg');
  },

  toggleActive(id){
    const G = this.ensure();
    if (G.owned.indexOf(id) < 0) return;
    const i = G.active.indexOf(id);
    if (i >= 0) G.active.splice(i, 1);
    else {
      if (G.active.length >= 2) G.active.shift();
      G.active.push(id);
    }
    NH.Audio.ui();
    this.spawnVisuals();
    NH.Progress.save();
    if (NH.UI.modalOpen && NH.UI._hatchModal) this.openHatch(true);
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
        /* 9-12차: 필드에서 잘 보이도록 펫 체급 1.3배 */
        const PS = 1.3;
        built.group.scale.setScalar(PS);
        built.group.position.set(NH.Hero.pos.x + 0.9, NH.Hero.pos.y || 0, NH.Hero.pos.z + 0.9);
        scene.add(built.group);
        const def = this.def(id) || {};
        this.slots.push({
          id, built, def, scale: PS,
          x: NH.Hero.pos.x + 0.9, z: NH.Hero.pos.z + 0.9,
          t: Math.random() * 6, dmgT: 0.9 + i * 0.8, goldT: 3 + i
        });
      } catch (e){ console.warn('pet build', e); }
    });
  },

  update(dt, t){
    const hero = NH.Hero;
    if (!hero || !hero.pos) return;
    const G = this.ensure();
    if (G.active.length && !this.slots.length) this.spawnVisuals();
    if (!G.active.length && this.slots.length) this.spawnVisuals();

    /* 부화 연출 */
    if (this._hatchAnim){
      const a = this._hatchAnim;
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      if (a.built){
        a.built.update(dt, a.t * 2.2);
        const shake = Math.sin(a.t * (18 + a.grade.shake * 8)) * 0.09 * a.grade.shake * (0.4 + k);
        a.built.group.position.set(a.base.x + shake, a.base.y + Math.abs(Math.sin(a.t * 9)) * 0.05, a.base.z);
      }
      if (a.t >= a.dur) this._finishHatch();
    }

    const facing = hero.facing || 0;
    const n = Math.max(1, this.slots.length);
    /* 9-12차: 펫끼리 뭉치지 않게 넓게 — 뒤 2.15m · 좌우 1.15m 간격, 캐릭터 1.9m 최소 거리 */
    const BACK = 2.15, SIDE = 1.15, MIN_HERO = 1.9;
    this.slots.forEach((p, i) => {
      const spread = (i - (n - 1) / 2);
      const behindX = hero.pos.x - Math.sin(facing) * BACK + Math.cos(facing) * spread * SIDE;
      const behindZ = hero.pos.z - Math.cos(facing) * BACK - Math.sin(facing) * spread * SIDE;
      const dx = behindX - p.x, dz = behindZ - p.z;
      const d = Math.hypot(dx, dz);
      const speed = Math.min(9, 2.4 + d * 3.2);
      if (d > 0.12){
        p.x += dx / d * Math.min(d, speed * dt);
        p.z += dz / d * Math.min(d, speed * dt);
        p.moving = true;
      } else p.moving = false;
      /* 캐릭터 몸속 침투 방지: 최소 추종 반경 밖으로 밀어낸다 */
      const hx = p.x - hero.pos.x, hz = p.z - hero.pos.z;
      const hd = Math.hypot(hx, hz);
      if (hd < MIN_HERO){
        let ox = hx, oz = hz;
        if (hd < 0.001){ ox = -Math.sin(facing); oz = -Math.cos(facing); }
        const ol = Math.hypot(ox, oz) || 1;
        p.x = hero.pos.x + (ox / ol) * MIN_HERO;
        p.z = hero.pos.z + (oz / ol) * MIN_HERO;
      }
      const gy = NH.World.getGroundHeight(p.x, p.z);
      p.built.group.position.set(p.x, gy + (p.id === 'dragon' ? 0.24 : 0.02), p.z);
      const face = Math.atan2(hero.pos.x - p.x, hero.pos.z - p.z);
      p.built.group.rotation.y = NH.Util.rotateTowards(p.built.group.rotation.y, face, dt * 8);
      p.t += dt;
      p.built.update(dt, p.t, { moving: p.moving, baseY: p.built.group.position.y, scale: p.scale || 1 });

      /* ---------- 기존 3종 ---------- */
      if (p.id === 'dragon'){
        p.dmgT -= dt;
        if (p.dmgT <= 0){
          const tgt = NH.Enemies.nearest(hero.pos, 9);
          if (tgt && tgt.alive){
            p.dmgT = 2.4;
            this._bolt(p, tgt, 0.9, '#7DE3C3', 13);
          } else p.dmgT = 0.8;
        }
      }
      if (p.id === 'chick'){
        p.goldT -= dt;
        if (p.goldT <= 0){
          p.goldT = 7.5;
          this._gold(p, 8 + Math.round(NH.Progress.state.level * 1.6));
        }
      }
      /* ---------- 10종 연계 펫 ---------- */
      const era = p.def || {};
      if (era.assist === 'bolt'){
        p.dmgT -= dt;
        if (p.dmgT <= 0){
          const tgt = NH.Enemies.nearest(hero.pos, 9.5);
          if (tgt && tgt.alive){
            p.dmgT = era.interval || 2.8;
            const col = NH_DATA.petGrade(era.grade).color;
            this._bolt(p, tgt, era.dmgMul || 0.6, col, 12 + (era.dmgMul || 0.6) * 6);
          } else p.dmgT = 0.7;
        }
      } else if (era.assist === 'flame'){
        p.dmgT -= dt;
        if (p.dmgT <= 0){
          const tgt = NH.Enemies.nearest(hero.pos, 7.5);
          if (tgt && tgt.alive){
            p.dmgT = era.interval || 2.5;
            const dmg = NH.Progress.attackPower() * (era.dmgMul || 0.9) * ((NH.P935 && NH.P935.petMul) ? NH.P935.petMul() : 1);
            const at = new THREE.Vector3(tgt.pos.x, tgt.pos.z ? NH.World.getGroundHeight(tgt.pos.x, tgt.pos.z) + 0.1 : 0.1, tgt.pos.z);
            NH.FX.ring(at, '#FF5400', { to: 3.0, life: 0.45, from: 0.3 });
            NH.FX.spawnSparks(at.clone().add(new THREE.Vector3(0, 0.6, 0)), '#FFB703', 16, { speed: 3.4, up: 3.4, life: 0.6 });
            for (const e of NH.Enemies.inRadius(tgt.pos, 3.0)) NH.Enemies.damage(e, dmg, { crit: false, from: at });
          } else p.dmgT = 0.8;
        }
      } else if (era.assist === 'gold'){
        p.goldT -= dt;
        if (p.goldT <= 0){
          p.goldT = era.interval || 8;
          this._gold(p, 12 + Math.round(NH.Progress.state.level * 2.2));
        }
      }
    });

    this.updateNest(dt);
  },

  _bolt(p, tgt, mul, color, speed){
    const gy = NH.World.getGroundHeight(p.x, p.z);
    const from = new THREE.Vector3(p.x, gy + 0.5, p.z);
    const dir = new THREE.Vector3(tgt.pos.x - from.x, 0, tgt.pos.z - from.z).normalize();
    NH.Projectiles.spawn({
      from, vel: dir.multiplyScalar(speed), dmg: NH.Progress.attackPower() * mul * ((NH.P935 && NH.P935.petMul) ? NH.P935.petMul() : 1),
      crit: false, color, size: 0.85, life: 1.4, homing: 2.2, target: tgt, type: 'pet'
    });
    NH.FX.spawnSparks(from, color, 6, { speed: 2, up: 1.4, life: 0.3 });
  },
  _gold(p, amount){
    const gy = NH.World.getGroundHeight(p.x, p.z);
    try {
      NH.Loot._add('gold', new THREE.Vector3(p.x, gy + 0.7, p.z), amount);
      NH.FX.spawnSparks(new THREE.Vector3(p.x, gy + 0.5, p.z), '#FFE066', 8, { speed: 2, up: 2.4, life: 0.5 });
    } catch (e){}
  },

  /* ---------- 마을 펫 부화기 ---------- */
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

    const base = NH.Parts.cyl(0.72, 0.82, 0.22, stoneMat, 22);
    base.position.y = 0.11; g.add(base);
    const baseRim = NH.Parts.torus(0.73, 0.05, stoneMat, 24);
    baseRim.rotation.x = Math.PI / 2; baseRim.position.y = 0.22; g.add(baseRim);
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = NH.Parts.cyl(0.055, 0.065, 0.66, woodMat, 8);
      post.position.set(Math.cos(a) * 0.6, 0.55, Math.sin(a) * 0.6); g.add(post);
      const cap = NH.Parts.sph(0.075, woodMat, 8);
      cap.position.set(Math.cos(a) * 0.6, 0.9, Math.sin(a) * 0.6); g.add(cap);
    }
    const topRing = NH.Parts.torus(0.62, 0.055, woodMat, 26);
    topRing.rotation.x = Math.PI / 2; topRing.position.y = 0.9; g.add(topRing);
    const dome = NH.Parts.sph(0.6, amberMat, 22);
    dome.scale.set(1, 0.85, 1); dome.position.y = 0.72;
    dome.userData.noOutline = true; g.add(dome);
    const domeTop = NH.Parts.cone(0.16, 0.22, amberDeep, 12);
    domeTop.position.y = 1.28; g.add(domeTop);
    const domeFinial = NH.Parts.sph(0.07, goldMat, 10);
    domeFinial.position.y = 1.42; g.add(domeFinial);
    const coreRing = NH.Parts.torus(0.42, 0.035, tealMat, 26);
    coreRing.rotation.x = Math.PI / 2; coreRing.position.y = 0.34; g.add(coreRing);
    const coreRing2 = NH.Parts.torus(0.3, 0.026, tealMat, 24);
    coreRing2.rotation.x = Math.PI / 2; coreRing2.position.y = 0.3; g.add(coreRing2);
    const coreGlow = NH.Parts.glowSprite('#4CC9F0', 1.5, 0.35);
    coreGlow.position.y = 0.45; g.add(coreGlow);
    const sign = NH.Parts.cyl(0.03, 0.03, 0.5, woodMat, 6);
    sign.position.set(0, 0.26, -0.78); g.add(sign);
    const pl = NH.Parts.box(0.52, 0.2, 0.05, NH.Parts.clay('#FDE68A', { roughness: 0.7 }));
    pl.position.set(0, 0.5, -0.78); g.add(pl);
    NH.Parts.addOutline(g, 0.14, 1.05);
    g.position.set(spot[0], gy, spot[1]);
    g.rotation.y = Math.atan2(-spot[0], -spot[1]);
    W.scene.add(g);
    W.obstacles.push({ type: 'circle', x: spot[0], z: spot[1], r: 0.85 });
    this.nest = { group: g, x: spot[0], z: spot[1], y: gy, ring: coreRing, glow: coreGlow, t: 0, eggGroup: null };
    this.refreshNestEggs();
    return this.nest;
  },

  /* 보유한 알 중 등급 높은 3종을 3D로 전시 */
  refreshNestEggs(){
    const n = this.nest;
    if (!n || !n.group) return;
    if (n.eggGroup){ n.group.remove(n.eggGroup); n.eggGroup = null; }
    this.nestEggs = [];
    const owned = (NH_DATA.PET_EGGS || []).filter(e => this.eggCount(e.id) > 0);
    owned.sort((a, b) => (NH_DATA.petGrade(b.grade).ring - NH_DATA.petGrade(a.grade).ring));
    const list = owned.slice(0, 3);
    if (!list.length) return;
    const G = new THREE.Group();
    G.position.y = 0.3;
    list.forEach((e, i) => {
      const a = (i / Math.max(1, list.length)) * Math.PI * 2;
      let built;
      try { built = NH.PetArt.buildEgg(e.id, 0.86); } catch (err){ return; }
      built.group.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24);
      built.group.rotation.y = a;
      G.add(built.group);
      this.nestEggs.push(built);
    });
    n.group.add(G);
    n.eggGroup = G;
  },

  updateNest(dt){
    const n = this.nest;
    const hero = NH.Hero;
    if (!n || !hero || NH.Hero.dead || !NH.Game.started) return;
    n.t = (n.t || 0) + dt;
    if (n.ring){ n.ring.rotation.z = n.t * 0.8; n.ring.position.y = 0.34 + Math.sin(n.t * 1.6) * 0.02; }
    if (n.glow){ n.glow.material.opacity = 0.25 + Math.abs(Math.sin(n.t * 1.3)) * 0.22; }
    for (let i = 0; i < this.nestEggs.length; i++) this.nestEggs[i].update(dt, n.t + i * 1.7);
    const d = Math.hypot(hero.pos.x - n.x, hero.pos.z - n.z);
    if (d < 1.9 && !hero.moving && !NH.Input.locked && !(NH.Portal && NH.Portal.casting)){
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

  /* ---------- 부화기 UI ---------- */
  gradeBadge(gradeId){
    const g = NH_DATA.petGrade(gradeId);
    return '<span class="grade-badge" style="--g:' + g.color + ';--g2:' + g.color2 + '">' + g.name + '</span>';
  },

  openHatch(force){
    if (NH.UI.modalOpen && !force) return;
    NH.UI._hatchModal = true;
    const eggs = NH_DATA.PET_EGGS || [];
    let html = '<h2>펫 부화기</h2>' +
      '<p>알마다 다른 펫이 부화합니다. 최대 2마리가 함께 싸웁니다.</p>' +
      '<div class="egg-grid">';
    for (const e of eggs){
      const n = this.eggCount(e.id);
      const g = NH_DATA.petGrade(e.grade);
      const pet = this.def(e.pet);
      const ok = n > 0;
      html += '<button class="egg-card' + (ok ? '' : ' dim') + '" data-act="hatchEgg" data-id="' + e.id + '"' +
        ' style="--g:' + g.color + ';--g2:' + g.color2 + ';--shell:' + e.shell + '"' +
        (ok ? '' : ' disabled data-why="' + e.name + '이 없습니다 · ' + e.desc + '"') + '>' +
        '<span class="egg-ico">' + NH.UI.itemIcon(e.id) + '</span>' +
        '<span class="egg-n">' + e.name + '</span>' +
        this.gradeBadge(e.grade) +
        '<span class="egg-c">×' + n + '</span>' +
        '<span class="egg-pet">' + (pet ? pet.name : '') + '</span>' +
        '</button>';
    }
    html += '</div><div class="note">알은 구역 테마별로 드롭되고, 엘리트·보스는 희귀 이상 알을 확정 드롭합니다. 보유한 알은 부화기 위에 전시됩니다.</div>';

    /* 동행 (보유 펫) */
    html += '<div class="sec-title">동행 펫 (' + this.owned().length + ')</div>';
    const all = this.allDefs();
    if (!this.owned().length){
      html += '<div class="note">아직 보유한 펫이 없습니다. 알을 부화해 보세요.</div>';
    }
    for (const d of all){
      if (!this.isOwned(d.id)) continue;
      const on = this.isActive(d.id);
      const g = NH_DATA.petGrade(d.grade);
      html += '<div class="row pet-row" style="--g:' + g.color + '"><div class="ico" style="background:' + (d.color || '#94A3B8') + '22">' + this.petIcon(d.id) + '</div>' +
        '<div class="mid"><b>' + d.name + ' ' + this.gradeBadge(d.grade) + (on ? ' <span class="now">동행중</span>' : '') + '</b>' +
        '<small>' + (d.effect || d.desc) + '</small></div>' +
        '<button class="buy ' + (on ? 'can' : '') + '" data-act="petToggle" data-id="' + d.id + '">' + (on ? '해제' : '동행') + '</button></div>';
    }
    /* 기존 점박이 알 */
    const legacyEggs = this.eggCount('pet_egg');
    html += '<div class="sec-title">점박이 알 (기존 3종)</div>' +
      '<div class="row"><div class="ico">' + NH.UI.itemIcon('pet_egg') + '</div><div class="mid"><b>점박이 알 ×' + legacyEggs + '</b><small>아기 용 · 황금 병아리 · 미니 슬라임</small></div>' +
      '<button class="buy ' + (legacyEggs > 0 ? 'can' : 'cant') + '" data-act="petHatch"' + (legacyEggs > 0 ? '' : ' disabled data-why="점박이 알이 없습니다"') + '>부화</button></div>';
    html += '<div class="note">펫 등급은 일반 · 희귀 · 영웅 · 전설 4단계이며, 높은 등급일수록 부화 연출과 오라가 강해집니다.</div>';
    NH.UI.openModal(html, '펫 부화기');
  },

  petIcon(id){
    const K = 'stroke="#111827" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const d = this.def(id);
    if (!d) return '';
    const c1 = d.c1 || d.color || '#FFE5EC';
    const c2 = d.c2 || d.accent || '#FF758F';
    const c3 = d.c3 || d.accent || '#FFD166';
    if (id === 'dragon'){
      return '<svg viewBox="0 0 24 24"><path d="M6 15c0-3.4 2.6-6 6-6s6 2.6 6 6c0 2-1.4 3.4-3 3.4H9C7.4 18.4 6 17 6 15z" fill="#FF8FA3" ' + K + '/><path d="M9 9.2L10.4 6l1.6 2.6M15 9.2L13.6 6 12 8.6" fill="#FFD166" ' + K + '/><circle cx="10" cy="14.4" r="1.2" fill="#1f2937"/><circle cx="14" cy="14.4" r="1.2" fill="#1f2937"/></svg>';
    }
    if (id === 'chick'){
      return '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14.4" rx="6.4" ry="5.6" fill="#B5179E" ' + K + '/><circle cx="12" cy="9.4" r="3.6" fill="#E0AAFF" ' + K + '/><path d="M12 10.6l2.4 1.2-2.4 1.2z" fill="#FFC300" ' + K + '/><circle cx="10.6" cy="8.6" r="1" fill="#1f2937"/><circle cx="13.4" cy="8.6" r="1" fill="#1f2937"/></svg>';
    }
    if (id === 'slime'){
      return '<svg viewBox="0 0 24 24"><path d="M4.6 14.4c0-3.6 3.4-6.6 7.4-6.6s7.4 3 7.4 6.6c0 2.6-2.8 4.6-7.4 4.6s-7.4-2-7.4-4.6z" fill="#48CAE4" ' + K + '/><circle cx="9.6" cy="13.6" r="1.2" fill="#0f3d57"/><circle cx="14.4" cy="13.6" r="1.2" fill="#0f3d57"/><path d="M9.6 15.6c1.6 1.2 3.2 1.2 4.8 0" fill="none" stroke="#3A86FF" stroke-width="1.8" stroke-linecap="round"/></svg>';
    }
    /* 10종: 고양이 얼굴 + 모티프 */
    let motif = '';
    if (d.shape === 'sprout') motif = '<path d="M12 2.6l-2.4 2.2 2.4.6zM12 2.6l2.4 2.2-2.4.6z" fill="' + c2 + '" ' + K + '/><path d="M12 5.6V3.4" stroke="' + c2 + '" stroke-width="1.4"/>';
    else if (d.shape === 'berry') motif = '<path d="M6.6 6.4c0-2 2.4-3.2 5.4-3.2s5.4 1.2 5.4 3.2c0 1.8-2.4 3-5.4 3s-5.4-1.2-5.4-3z" fill="' + c2 + '" ' + K + '/><circle cx="10" cy="5.4" r=".6" fill="#FFF3B0"/><circle cx="14" cy="5.4" r=".6" fill="#FFF3B0"/>';
    else if (d.shape === 'honey') motif = '<path d="M7.4 8.2c0-1.4 2-2.4 4.6-2.4s4.6 1 4.6 2.4" fill="none" stroke="' + c2 + '" stroke-width="1.6"/><path d="M9 3.6l1.8 2.2M15 3.6l-1.8 2.2" stroke="' + c2 + '" stroke-width="1.6" stroke-linecap="round"/>';
    else if (d.shape === 'dew') motif = '<path d="M12 1.8c1.6 2 2.4 3.4 2.4 4.6A2.4 2.4 0 019.6 6.4c0-1.2.8-2.6 2.4-4.6z" fill="' + c3 + '" ' + K + '/>';
    else if (d.shape === 'lantern') motif = '<path d="M12 2.4l1.6 2.8-1.6 2-1.6-2z" fill="' + c3 + '" ' + K + '/><circle cx="12" cy="4.4" r=".7" fill="#fff"/>';
    else if (d.shape === 'mooncloud') motif = '<path d="M13.6 1.8a3 3 0 100 5.6 3.6 3.6 0 010-5.6z" fill="' + c3 + '" ' + K + '/>';
    else if (d.shape === 'ash') motif = '<path d="M9.4 5.2l1.2-3 1.4 2.4 1.4-2.4 1.2 3z" fill="' + c2 + '" ' + K + '/>';
    else if (d.shape === 'crystal') motif = '<path d="M12 1.8l1.8 4-1.8 1.6-1.8-1.6z" fill="' + c2 + '" ' + K + '/>';
    else if (d.shape === 'goldsand') motif = '<circle cx="12" cy="4.4" r="2.6" fill="' + c3 + '" ' + K + '/><circle cx="12" cy="4.4" r="1.2" fill="' + c2 + '"/>';
    else motif = '<path d="M12 1.6l1.3 2.8 2.8 1-2.8 1.2L12 9.4l-1.3-2.8-2.8-1.2 2.8-1z" fill="' + c3 + '" ' + K + '/>';
    return '<svg viewBox="0 0 24 24">' + motif +
      '<path d="M4.8 9.2l-1.4-3 3.2.8zM19.2 9.2l1.4-3-3.2.8z" fill="' + c1 + '" ' + K + '/>' +
      '<path d="M5.4 13.2c0-3.6 3-6.2 6.6-6.2s6.6 2.6 6.6 6.2c0 3.4-3 5.8-6.6 5.8s-6.6-2.4-6.6-5.8z" fill="' + c1 + '" ' + K + '/>' +
      '<circle cx="9.8" cy="12.8" r="1.2" fill="#1f2937"/><circle cx="14.2" cy="12.8" r="1.2" fill="#1f2937"/>' +
      '<path d="M10.8 15.4c.8.7 1.6.7 2.4 0" fill="none" stroke="' + c2 + '" stroke-width="1.4" stroke-linecap="round"/>' +
      '<circle cx="7.8" cy="15" r=".9" fill="' + c3 + '" opacity=".8"/><circle cx="16.2" cy="15" r=".9" fill="' + c3 + '" opacity=".8"/>' +
      '</svg>';
  },

  reset(){
    for (const s of this.slots) if (s.built && s.built.group.parent) s.built.group.parent.remove(s.built.group);
    this.slots = [];
    if (this.nest && this.nest.group){ NH.World.scene.remove(this.nest.group); this.nest = null; }
    this.nestEggs = [];
    this._hatchAnim = null;
  }
};
