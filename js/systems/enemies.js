/* ============================================================
 * 냥이 무쌍 · 몬스터 매니저 (FSM·분리·상태이상·보스 패턴)
 * ============================================================ */
window.NH = window.NH || {};

NH.Enemy = class {
  constructor(def, zone, x, z, isBoss){
    this.def = def; this.zone = zone; this.isBoss = !!isBoss;
    this.pos = new THREE.Vector3(x, 0, z);
    this.home = this.pos.clone();
    this.radius = def.radius;
    const scale = NH_DATA.CURVE.enemyScale(NH.Progress.state.level);
    this.maxHp = Math.round(def.hp * scale * (isBoss ? 1 : 1));
    this.hp = this.maxHp;
    this.dmg = def.dmg;
    this.speed = def.speed;
    this.alive = true;
    this.state = 'idle';
    this.timer = Math.random() * 0.6;
    this.windupT = 0;
    this.attackAnim = 0;
    this.flashT = 0;
    this.slowT = 0; this.stunT = 0; this.burnT = 0; this.burnTick = 0;
    this.knockVel = new THREE.Vector3();
    this.facing = Math.random() * 6;
    this.telegraph = null;
    this.pattern = def.pattern || 'circle';
    this.patternIdx = 0;
    this.enraged = false;
    const built = NH.Monsters.build(def.kind, def.color, def.scale * (isBoss ? 1 : 1));
    this.model = built;
    this.group = built.group;
    this.mats = built.mats;
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.facing;
    /* 블롭 그림자 */
    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(this.radius * 1.25, 16),
      new THREE.MeshBasicMaterial({ color: 0x0a1420, transparent: true, opacity: 0.26, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02;
    this.group.add(sh);
    NH.World.scene.add(this.group);
  }

  knock(dir, force){
    this.knockVel.addScaledVector(dir, force);
  }

  update(dt, elapsed){
    if (!this.alive) return;
    const hero = NH.Hero;
    const toHero = new THREE.Vector3(hero.pos.x - this.pos.x, 0, hero.pos.z - this.pos.z);
    const dist = toHero.length();
    if (dist > 0.001) toHero.normalize();

    /* 상태이상 */
    if (this.burnT > 0){
      this.burnT -= dt; this.burnTick -= dt;
      if (this.burnTick <= 0){
        this.burnTick = 0.7;
        const bd = Math.max(1, Math.round(NH.Progress.baseAtk() * 0.35));
        this.hp -= bd;
        NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), '🔥' + bd, 'dmg');
        NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), '#ff8a3c', 4, { speed: 1.5, up: 2, life: 0.3 });
        if (this.hp <= 0){ this.die(); return; }
      }
    }
    if (this.slowT > 0) this.slowT -= dt;
    if (this.stunT > 0){
      this.stunT -= dt;
      if (Math.random() < dt * 6) NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), '⭐', 'dmg');
    }
    if (this.flashT > 0){
      this.flashT -= dt;
      if (this.flashT <= 0) NH.Parts.unflash(this.mats);
    }
    /* 넉백 */
    if (this.knockVel.lengthSq() > 0.01){
      this.pos.addScaledVector(this.knockVel, dt);
      this.knockVel.multiplyScalar(Math.pow(0.02, dt));
    }

    const speedMul = (this.slowT > 0 ? 0.5 : 1) * (this.enraged ? 1.25 : 1);
    let moving = false;

    if (hero.dead){
      this.state = 'idle';
    } else if (this.state === 'idle'){
      this.timer -= dt;
      if (dist < (this.isBoss ? 18 : 13) || this.aggro){
        this.state = 'chase';
        this.aggro = true;
      } else if (this.timer <= 0){
        this.timer = 2 + Math.random() * 2;
        this.wander = new THREE.Vector3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4);
      }
    } else if (this.state === 'chase'){
      const reach = this.isBoss ? 4.2 : 1.6;
      if (this.stunT <= 0){
        if (dist > reach){
          const spd = this.speed * speedMul;
          this.pos.addScaledVector(toHero, spd * dt);
          moving = true;
          this.facing = Math.atan2(toHero.x, toHero.z);
        } else {
          this.state = 'windup';
          this.windupT = this.isBoss ? 1.0 : 0.42;
          this.timer = 0;
          if (this.isBoss) this.beginBossTelegraph();
        }
      }
      /* 리쉬: 너무 멀어지면 복귀 */
      if (!this.isBoss && Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) > 28){
        this.aggro = false; this.state = 'idle';
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.5);
      }
    } else if (this.state === 'windup'){
      this.windupT -= dt;
      this.facing = Math.atan2(toHero.x, toHero.z);
      if (this.windupT <= 0){
        this.state = 'attack';
        this.attackAnim = 0.001;
        this.doAttack(dist);
      }
    } else if (this.state === 'attack'){
      this.attackAnim += dt / 0.28;
      if (this.attackAnim >= 1){
        this.attackAnim = 0;
        this.state = 'recover';
        this.timer = this.isBoss ? (this.enraged ? 0.5 : 1.0) : 0.55;
        if (this.telegraph){ /* 전조 정리 */ }
      }
    } else if (this.state === 'recover'){
      this.timer -= dt;
      if (this.timer <= 0) this.state = 'chase';
    }

    /* 분리력 (겹침 방지) */
    for (const o of NH.Enemies.list){
      if (o === this || !o.alive) continue;
      const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z;
      const d2 = dx * dx + dz * dz;
      const rr = (this.radius + o.radius) * 0.92;
      if (d2 < rr * rr && d2 > 0.0001){
        const d = Math.sqrt(d2);
        const push = (rr - d) * 0.5;
        this.pos.x += (dx / d) * push;
        this.pos.z += (dz / d) * push;
        if (o.isBoss){ this.pos.x += (dx / d) * push; this.pos.z += (dz / d) * push; }
      }
    }
    /* 장애물 회피 (3방향 스티어링) */
    if (NH.World.blockedAt(this.pos.x, this.pos.z, this.radius * 0.9)){
      const left = new THREE.Vector3(-toHero.z, 0, toHero.x).multiplyScalar(this.speed * dt * 1.4);
      this.pos.add(left);
    }
    /* 경계 */
    this.pos.x = NH.Util.clamp(this.pos.x, NH.World.bounds.minX + 2, NH.World.bounds.maxX - 2);
    this.pos.z = NH.Util.clamp(this.pos.z, NH.World.bounds.minZ + 2, NH.World.bounds.maxZ - 2);

    /* 모델 */
    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = NH.Util.rotateTowards(this.group.rotation.y, this.facing, 8 * dt);
    this.model.update(dt, {
      t: elapsed, moving, windup: this.state === 'windup' ? 1 - this.windupT / (this.isBoss ? 1.0 : 0.42) : 0,
      attackAnim: this.attackAnim
    });
    /* 광폭화 색 */
    if (this.isBoss && !this.enraged && this.hp < this.maxHp * 0.5){
      this.enraged = true;
      NH.Parts.flash(this.mats, 0xff3b5c, 0.8);
      NH.UI.toast('⚠️ ' + this.def.name + ' 광폭화!', 'warn');
      NH.Audio.bossRoar();
    }
  }

  beginBossTelegraph(){
    const hero = NH.Hero;
    const pat = this.pattern;
    const useCone = pat === 'cone' || (pat === 'mix' && this.patternIdx % 3 === 1);
    const at = useCone ? this.pos.clone() : hero.pos.clone();
    if (useCone){
      const ang = Math.atan2(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
      this.pendingCone = { ang, radius: 7.5, half: 0.55 };
      this.tg = NH.FX.telegraph(at, 7.5, 1.0, { arc: 1.1, rot: -ang, color: '#ff3b5c' });
    } else {
      this.pendingCircle = { x: hero.pos.x, z: hero.pos.z, radius: 4.6 };
      this.tg = NH.FX.telegraph(new THREE.Vector3(hero.pos.x, 0, hero.pos.z), 4.6, 1.0, { color: '#ff3b5c' });
    }
    NH.Audio.bossRoar();
  }

  doAttack(dist){
    const hero = NH.Hero;
    if (this.isBoss){
      if (this.pendingCone){
        const { ang, radius, half } = this.pendingCone;
        const d = Math.hypot(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
        const a = Math.atan2(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
        if (d < radius && Math.abs(NH.Util.angleDiff(ang, a)) < half){
          hero.hit(this.dmg, this.pos.clone());
        }
        /* 브레스 연출 */
        for (let i = 0; i < 14; i++){
          const t = i / 14;
          const px = this.pos.x + Math.sin(ang) * radius * t, pz = this.pos.z + Math.cos(ang) * radius * t;
          NH.FX.spawnSparks(new THREE.Vector3(px, 0.6, pz), '#ff7d9e', 3, { speed: 1.5, up: 1.2, life: 0.4 });
        }
        this.pendingCone = null;
      } else if (this.pendingCircle){
        const { x, z, radius } = this.pendingCircle;
        if (Math.hypot(hero.pos.x - x, hero.pos.z - z) < radius) hero.hit(this.dmg * 1.2, this.pos.clone());
        NH.FX.ring(new THREE.Vector3(x, 0.1, z), '#ff3b5c', { to: radius, life: 0.4, from: 0.2 });
        NH.FX.spawnSparks(new THREE.Vector3(x, 0.5, z), '#ff7d9e', 22, { speed: 6, up: 5, life: 0.6 });
        this.pendingCircle = null;
        NH.World.shake(0.18);
      }
      this.patternIdx++;
      /* 돌진 패턴 */
      if (this.pattern === 'mix' && this.patternIdx % 3 === 0){
        const dir = new THREE.Vector3(hero.pos.x - this.pos.x, 0, hero.pos.z - this.pos.z).normalize();
        this.knockVel.copy(dir).multiplyScalar(14);
      }
    } else {
      if (dist < this.def.radius + 1.4) hero.hit(this.dmg, this.pos.clone());
      NH.FX.slashArc(this.pos.clone(), this.facing, '#ff7d9e', { arc: 70, y: 0.6, size: 0.7, life: 0.2 });
    }
  }

  damage(dmg, opts){
    if (!this.alive) return;
    opts = opts || {};
    this.hp -= dmg;
    NH.Parts.flash(this.mats, 0xffffff, 1.3);
    this.flashT = 0.08;
    if (opts.knock){
      const dir = new THREE.Vector3(this.pos.x - NH.Hero.pos.x, 0, this.pos.z - NH.Hero.pos.z).normalize();
      this.knock(dir, opts.knock);
    }
    const txt = NH.Util.fmt(Math.round(dmg));
    NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, this.isBoss ? 2.6 : 1.2, 0)),
      (opts.label ? opts.label + ' ' : '') + txt, opts.crit ? 'crit' : 'dmg', { scale: opts.crit ? 1.25 : 1 });
    if (opts.crit) NH.Audio.crit(); else NH.Audio.hit();
    if (this.hp <= 0) this.die();
  }

  die(){
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    NH.World.scene.remove(this.group);
    const pos = this.pos.clone().add(new THREE.Vector3(0, 0.6, 0));
    NH.FX.spawnSparks(pos, this.def.color, this.isBoss ? 60 : 16, { speed: this.isBoss ? 8 : 4, up: this.isBoss ? 8 : 4, life: this.isBoss ? 1.2 : 0.6 });
    NH.FX.spawnDebris(pos, this.def.color, this.isBoss ? 18 : 5, { size: this.isBoss ? 1.8 : 1 });
    /* 전리품 */
    const dropCount = this.isBoss ? 8 : NH.Util.randInt(1, 2);
    for (let i = 0; i < dropCount; i++){
      const r = Math.random();
      const type = r < 0.56 ? 'gem' : r < 0.9 ? 'coin' : 'stone';
      NH.Loot.spawn(type, this.pos.clone());
    }
    if (this.isBoss) NH.Enemies.onBossKilled(this);
    else NH.Enemies.onKilled(this);
  }
};

NH.Enemies = {
  list: [],
  boss: null,
  spawnTimer: 1.2,
  MAX: 22,
  lastZone: 1,

  spawnTimerInit(){ this.spawnTimer = 1.0; },

  update(dt, elapsed){
    /* 스폰 */
    const hero = NH.Hero;
    this.spawnTimer -= dt;
    const zone = hero.pos.z > -34 ? 1 : hero.pos.z > -68 ? 2 : 3;
    if (zone !== this.lastZone){ this.lastZone = zone; }
    if (this.spawnTimer <= 0){
      this.spawnTimer = 1.1 + Math.random() * 1.2;
      const aliveCount = this.list.filter(e => e.alive).length;
      if (aliveCount < this.MAX && !hero.dead){
        const n = Math.random() < 0.35 ? 2 : 1;
        for (let i = 0; i < n; i++) this.spawnOne(zone);
      }
    }
    for (const e of this.list) e.update(dt, elapsed);
    /* 사망 정리 */
    for (let i = this.list.length - 1; i >= 0; i--){
      if (!this.list[i].alive) this.list.splice(i, 1);
    }
  },

  spawnOne(zone){
    const table = NH_DATA.SPAWNS[zone];
    const defId = NH.Util.weighted(table).id;
    const def = NH_DATA.ENEMIES[defId];
    const hero = NH.Hero;
    /* 카메라 시야 밖 + 장애물 없는 곳 */
    for (let tries = 0; tries < 12; tries++){
      const ang = Math.random() * Math.PI * 2;
      const r = 7 + Math.random() * 6.5;
      const x = hero.pos.x + Math.cos(ang) * r;
      const z = hero.pos.z + Math.sin(ang) * r;
      if (x < NH.World.bounds.minX + 3 || x > NH.World.bounds.maxX - 3) continue;
      if (z < NH.World.bounds.minZ + 3 || z > NH.World.bounds.maxZ - 3) continue;
      if (Math.hypot(x, z) < 12) continue;
      if (NH.World.blockedAt(x, z, def.radius + 0.6)) continue;
      /* 카메라 뒤(플레이어 뒤쪽) 스폰 금지 — 화면에 갑자기 크게 보임 */
      if (z > hero.pos.z + 4.5) continue;
      const camP = NH.World.camera.position;
      if (Math.hypot(x - camP.x, z - camP.z) < 7) continue;
      /* 잠긴 장벽 반대편 금지 */
      for (const b of NH.World.barriers){
        if (b.locked && (z < b.z) !== (hero.pos.z < b.z)) { continue; }
      }
      const zoneOfSpot = z > -34 ? 1 : z > -68 ? 2 : 3;
      if (zoneOfSpot !== zone) continue;
      const e = new NH.Enemy(def, zone, x, z, false);
      this.list.push(e);
      return e;
    }
    return null;
  },

  spawnAt(defId, x, z, isBoss){
    const zone = x == null ? 1 : (z > -34 ? 1 : z > -68 ? 2 : 3);
    const def = NH_DATA.ENEMIES[defId] || defId;
    const e = new NH.Enemy(def, zone, x, z, isBoss);
    this.list.push(e);
    return e;
  },

  spawnBoss(zone){
    if (this.boss && this.boss.alive) return this.boss;
    const def = NH_DATA.BOSSES[zone];
    const hero = NH.Hero;
    const z = Math.max(NH.World.bounds.minZ + 12, hero.pos.z - 8);
    const b = new NH.Enemy(def, zone, hero.pos.x, z, true);
    b.aggro = true;
    this.boss = b;
    this.list.push(b);
    NH.UI.showBoss(b);
    NH.Audio.bossRoar();
    NH.World.shake(0.25);
    NH.UI.toast('👑 ' + def.name + ' 등장!', 'warn');
    return b;
  },

  onKilled(e){
    const st = NH.Progress.state;
    st.counters.kill++;
    st.counters.zoneKill = (st.counters.zoneKill || 0) + 1;
    NH.Progress.questEvent('kill', 1);
    NH.Progress.dailyEvent('kill', 1);
    NH.Hero.addUltCharge(5);
    NH.UI.updateQuest();
  },

  onBossKilled(boss){
    const st = NH.Progress.state;
    const zone = boss.zone;
    st.bossKills[zone] = (st.bossKills[zone] || 0) + 1;
    st.counters.boss++;
    NH.Progress.dailyEvent('boss', 1);
    NH.Progress.questEvent('boss', zone);
    /* 보상 */
    NH.Hero.addUltCharge(25);
    NH.Progress.addGems(boss.def.gems);
    NH.Progress.addGold(boss.def.gold);
    st.bossReadyAt[zone] = NH.Game.elapsed + boss.def.respawn;
    /* 구역 해금 */
    const nextZone = zone + 1;
    if (nextZone <= 3) NH.Progress.unlockZone(nextZone);
    if (NH.UI.hideBoss) NH.UI.hideBoss();
    NH.World.shake(0.4);
    NH.FX.ring(boss.pos.clone(), '#ffd166', { to: 10, life: 0.9, from: 0.5 });
    NH.UI.toast('🏆 ' + boss.def.name + ' 처치! 보석 +' + boss.def.gems, 'gold');
    this.boss = null;
    /* 유물 3택1 (첫 처치) */
    const relics = NH_DATA.RELICS[zone];
    const owned = st.relics;
    const choices = relics.filter(r => owned.indexOf(r.id) < 0);
    if (choices.length){
      NH.Game.schedule(0.9, () => NH.UI.showRelicChoice(zone, choices.slice(0, 3)));
    }
    NH.Progress.save();
  },

  /* ---------- 데미지 처리 (피흡·상태이상) ---------- */
  damage(e, dmg, opts){
    if (!e || !e.alive) return;
    opts = opts || {};
    e.damage(dmg, opts);
    const ls = NH.Progress.lifesteal();
    if (ls > 0 && NH.Hero.hp < NH.Hero.maxHp){
      NH.Hero.hp = Math.min(NH.Hero.maxHp, NH.Hero.hp + dmg * ls);
      if (Math.random() < 0.25) NH.FX.floatText(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '+' + Math.round(dmg * ls), 'gain', { life: 0.5 });
    }
    /* 유물 상태이상 */
    if (NH.Progress.relicEffect('burn') > 0){ e.burnT = Math.max(e.burnT, 3); }
    if (NH.Progress.relicEffect('frost') > 0 && Math.random() < 0.35) e.slowT = Math.max(e.slowT, 2);
    if (e.alive && NH.UI && NH.UI.updateBars && NH.Enemies.boss === e) NH.UI.updateBars();
  },

  /* ---------- 타겟팅 ---------- */
  nearest(pos, range){
    let best = null, bd = range * range;
    for (const e of this.list){
      if (!e.alive) continue;
      const dx = e.pos.x - pos.x, dz = e.pos.z - pos.z;
      const d = dx * dx + dz * dz;
      if (d < bd){ bd = d; best = e; }
    }
    return best;
  },
  inCone(pos, range, ang, half){
    const out = [];
    for (const e of this.list){
      if (!e.alive) continue;
      const dx = e.pos.x - pos.x, dz = e.pos.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d > range + e.radius) continue;
      const a = Math.atan2(dx, dz);
      if (Math.abs(NH.Util.angleDiff(ang, a)) <= half + e.radius / Math.max(0.6, d)) out.push(e);
    }
    return out;
  },
  inRadius(pos, r){
    const out = [];
    for (const e of this.list) if (e.alive && Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) <= r) out.push(e);
    return out;
  },
  resetAggro(){
    for (const e of this.list){ e.aggro = false; e.state = 'idle'; }
    if (this.boss){ this.boss.hp = this.boss.maxHp; this.boss.aggro = false; }
  },
  clearAll(){
    for (const e of this.list){ if (e.group) NH.World.scene.remove(e.group); }
    this.list = []; this.boss = null;
  }
};
