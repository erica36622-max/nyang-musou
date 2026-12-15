/* ============================================================
 * 냥이 무쌍 · 몬스터 매니저 (FSM·무리(캠프)·분리·상태이상·보스 패턴)
 * 4차: 단계별 무리 캠프 · 어그로 공유 · 12m 리쉬 · 8~12초 무리 리스폰
 * ============================================================ */
window.NH = window.NH || {};

NH.Enemy = class {
  constructor(def, zone, x, z, a, b){
    let opts = {};
    if (a && typeof a === 'object') opts = a;
    else { opts.isBoss = !!a; opts.isElite = !!b; }
    this.def = def; this.zone = zone; this.isBoss = !!opts.isBoss; this.isElite = !!opts.isElite && !opts.isBoss;
    /* 9-5차: 시그니처 상위 개체(전조 장판 사용) · 개체 레벨 */
    this.isSig = !this.isBoss && (!!opts.isSig || !!def.signature);
    this.ambush = !this.isBoss && !!opts.ambush;
    this.lv = Math.max(1, opts.lv || def.lv || (NH_DATA.ZONES[zone - 1] ? NH_DATA.ZONES[zone - 1].lv[0] : 1));
    this.camp = opts.camp || null;
    this.pos = new THREE.Vector3(x, 0, z);
    this.home = this.pos.clone();
    const BODY = NH_DATA.BODY || { monster: 1.62, monRadius: 1.34 };
    /* 9-4차: 주인공 2.5배 체급에 맞춰 몬스터 몸집·충돌 반경을 함께 키운다 */
    this.radius = def.radius * (this.isElite ? 1.25 : 1) * (this.isSig ? 1.15 : 1) * BODY.monRadius;
    const scale = NH_DATA.CURVE.enemyScale(NH.Progress.state.level);
    const eliteHp = this.isElite ? (this.ambush ? 3.4 : 2.3) : 1;
    /* 11차 C: 일반 몹 2~4방 컷 밸런스 — 1구역 ×2.5, 2구역 이상 ×2.3 (원킬 방지) */
    const hitBal = this.isBoss ? 1 : (this.isElite ? 1.18 : (zone <= 1 ? 2.5 : 2.3));
    this.maxHp = Math.round(def.hp * scale * eliteHp * hitBal * (opts.hpMul || 1));
    this.hp = this.maxHp;
    this.dmg = def.dmg * (this.isElite ? 1.25 : 1) * (opts.dmgMul || 1);
    this.name = (this.ambush ? '현상수배 ' : (this.isElite ? '엘리트 ' : '')) + def.name;
    this.speed = def.speed * (this.isElite ? 0.92 : 1);
    this.alive = true;
    this.state = 'idle';
    this.timer = Math.random() * 0.6;
    /* 9-1차: 리쉬 복귀 타임아웃·정체 감지 (MISS 무한 굳음 방지) */
    this.returnT = 0;
    this.returnStuck = 0;
    this.returnLast = new THREE.Vector3(x, 0, z);
    this.returnMax = 2.5;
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
    /* 크기 차별화: 일반 1.0 · 엘리트 1.46 · 시그니처 1.45 · 보스 1.5 (모델 자체가 큼) — 9-4차 주인공 대비 1.62배 동기화 */
    const sizeMul = this.isBoss ? BODY.boss : (this.isSig ? 1.2 : (this.isElite ? BODY.elite : 1));
    this.sizeMul = sizeMul;
    this.bodyScale = (def.scale || 1) * sizeMul * BODY.monster;
    const built = NH.Monsters.build(def.kind, def.color, this.bodyScale, { elite: this.isElite, boss: this.isBoss, sig: this.isSig, lv: this.lv });
    this.model = built;
    this.group = built.group;
    this.mats = built.mats;
    /* 11차 C: 파스텔 과노출로 물빠져 보이던 몹 색을 한 단계 또렷하게 (채도 +14%, 명도 -3%) */
    try {
      for (const m of this.mats){
        if (!m || !m.color || !m.color.getHSL) continue;
        const hsl = { h: 0, s: 0, l: 0 };
        m.color.getHSL(hsl);
        if (hsl.l > 0.94) continue;                 /* 흰 하이라이트는 건드리지 않음 */
        m.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.14 + 0.03), Math.max(0.04, hsl.l * 0.97));
      }
    } catch (e){}
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.facing;
    /* 블롭 그림자 (9-5차: 지오메트리·재질 공유 — 스폰/해제 반복에도 GPU 자원이 쌓이지 않게) */
    const shGeo = NH.Parts.geo('eshadow' + this.radius.toFixed(2), () => new THREE.CircleGeometry(this.radius * 1.25, 16));
    const sh = new THREE.Mesh(shGeo, NH.Enemies.sharedMat('shadow', 0x0a1420, { transparent: true, opacity: 0.34, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02;
    this.group.add(sh);
    /* 엘리트·시그니처·보스 발밑 링 */
    if (isBossLike(this)){
      const ringCol = this.isBoss ? '#ff2f4e' : (this.isSig ? '#FFD166' : '#b088ff');
      const ring = new THREE.Mesh(
        NH.Parts.geo('ering' + this.radius.toFixed(2), () => new THREE.RingGeometry(this.radius * 1.15, this.radius * 1.5, 36)),
        NH.Enemies.sharedMat('ring' + ringCol, ringCol, { transparent: true, opacity: this.isBoss ? 0.65 : 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
      this.group.add(ring);
      this.auraRing = ring;
      /* 9-10차: 프리즘(상위 개체) 발밑 3색 마커 — 카툰 그림자 대비 선명화 */
      if (this.isSig){
        const cols = ['#FF4D6D', '#FFE600', '#3A86FF'];
        for (let i = 0; i < 3; i++){
          const rr = new THREE.Mesh(
            NH.Parts.geo('eprism' + i + this.radius.toFixed(2), () => new THREE.RingGeometry(this.radius * (1.56 + i * 0.05), this.radius * (1.62 + i * 0.05), 30)),
            NH.Enemies.sharedMat('prism' + i, cols[i], { transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
          );
          rr.rotation.x = -Math.PI / 2; rr.position.y = 0.045;
          this.group.add(rr);
        }
      }
      if (this.isBoss){
        const ring2 = new THREE.Mesh(
          NH.Parts.geo('ering2' + this.radius.toFixed(2), () => new THREE.RingGeometry(this.radius * 1.7, this.radius * 1.95, 40)),
          NH.Enemies.sharedMat('ring2', '#ff7a5c', { transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.05;
        this.group.add(ring2);
        this.auraRing2 = ring2;
      }
    }
    /* 엘리트 머리 위 뿔 */
    if (this.isElite){
      const crown = new THREE.Group();
      crown.position.y = 1.55 * sizeMul;
      for (let i = 0; i < 3; i++){
        const horn = NH.Parts.cone(0.055, 0.26, NH.Parts.clay('#c8a2ff', { emissive: '#a070ff', emissiveIntensity: 0.8, roughness: 0.4 }), 5);
        horn.position.set((i - 1) * 0.16, 0.1, 0);
        horn.rotation.z = (i - 1) * -0.35;
        crown.add(horn);
      }
      this.group.add(crown);
      this.eliteCrown = crown;
    }
    /* 머리 위 HP바 앵커 높이 */
    const bbox = new THREE.Box3().setFromObject(this.group);
    this.topY = Math.max(1.2, bbox.max.y);
    /* 시그니처 상위 개체: 머리 위에서 도는 금빛 표식 (topY 확정 후 배치) */
    if (this.isSig){
      const inv = 1 / (this.group.scale.x || 1);
      const mark = new THREE.Group();
      mark.position.y = (this.topY + 0.5) * inv;
      mark.scale.setScalar(inv);
      for (let i = 0; i < 2; i++){
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.26 - i * 0.07, 0.024, 6, 18),
          new THREE.MeshBasicMaterial({ color: i ? '#FFF1B8' : '#FFD166', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        ring.rotation.x = Math.PI / 2 + i * 0.5;
        mark.add(ring);
      }
      this.group.add(mark);
      this.sigMark = mark;
    }
    NH.World.scene.add(this.group);
    function isBossLike(e){ return e.isBoss || e.isElite || e.isSig; }
  }

  knock(dir, force){
    this.knockVel.addScaledVector(dir, force);
  }

  /* 같은 무리 몬스터에게 어그로 전파 */
  shareAggro(){
    if (!this.camp) return;
    const list = this.camp.members || [];
    for (const m of list){
      if (!m || m === this || !m.alive) continue;
      if (Math.hypot(m.pos.x - this.pos.x, m.pos.z - this.pos.z) < 14){
        m.aggro = true;
        if (m.state === 'idle' || m.state === 'return') m.state = 'chase';
      }
    }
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
        NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, this.topY * 0.8, 0)), '🔥' + bd, 'dmg');
        NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), '#ff8a3c', 4, { speed: 1.5, up: 2, life: 0.3 });
        if (this.hp <= 0){ this.die(); return; }
      }
    }
    if (this.slowT > 0) this.slowT -= dt;
    if (this.aspdDownT > 0) this.aspdDownT -= dt;
    if (this.defDownT > 0) this.defDownT -= dt;
    if (this.stunT > 0){
      this.stunT -= dt;
      if (Math.random() < dt * 6) NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, this.topY * 0.9, 0)), '⭐', 'dmg');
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
    const BODYR = NH_DATA.BODY || { monReach: 1.45 };
    const reach = this.isBoss ? 4.2 * 1.28 : (this.def.reach || 1.6) * BODYR.monReach * (this.isSig ? 1.4 : 1);

    /* 무리 리쉬 거리: 거점에서 9m 이상 벌어지면 즉시 복귀 */
    const leash = this.camp ? this.camp.def : null;
    if (leash && !this.isBoss){
      const dh = Math.hypot(this.pos.x - leash.x, this.pos.z - leash.z);
      if (dh > 9 && this.state !== 'return'){
        this.state = 'return'; this.aggro = false;
        this.invulnReturn = true;
        this.clearTelegraph();
      }
    }
    /* 플레이어가 마을 안전구역에 있으면 즉시 타겟 해제 */
    const heroInSafe = Math.hypot(hero.pos.x, hero.pos.z) < NH.World.SAFE_R;
    if (heroInSafe && !this.isBoss){
      this.aggro = false;
      if (this.state !== 'return'){ this.state = 'return'; }
    }
    if (this.aggro && this.state === 'return' && !heroInSafe) this.state = 'chase';
    /* 9-1차: return 상태가 아닌데 무적 플래그가 남아 있으면 즉시 해제 */
    if (this.invulnReturn && this.state !== 'return') this.invulnReturn = false;

    if (hero.dead){
      this.state = 'idle';
    } else if (this.state === 'idle'){
      this.timer -= dt;
      /* 5.5m 안으로 들어왔을 때만 반응 (그 밖에서는 먼저 덤비지 않음) */
      const aggroRange = this.isBoss ? 12 : 5.5;
      if (!heroInSafe && dist < aggroRange){
        this.state = 'chase';
        if (!this.aggro){
          this.aggro = true;
          NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, this.topY + 0.5, 0)), '!', 'dmg', { color: '#FFE066', life: 0.8, size: 26, vy: 1.6 });
        }
      } else if (this.timer <= 0){
        this.timer = 2 + Math.random() * 2.6;
        /* home 반경 3m 안에서만 서성거림 */
        const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * 2.4;
        this.wander = new THREE.Vector3(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r);
        this.wanderT = 2.4;
      }
      /* 서성거리기 이동 */
      if (this.wanderT > 0 && !this.aggro){
        this.wanderT -= dt;
        const wx = this.wander.x - this.pos.x, wz = this.wander.z - this.pos.z;
        const wd = Math.hypot(wx, wz);
        if (wd > 0.2){
          const sp = this.speed * 0.32;
          this.pos.x += wx / wd * sp * dt;
          this.pos.z += wz / wd * sp * dt;
          this.facing = Math.atan2(wx, wz);
          moving = true;
        }
        /* home 3m 클램프 */
        const hx = this.pos.x - this.home.x, hz = this.pos.z - this.home.z;
        const hd = Math.hypot(hx, hz);
        if (hd > 3){ this.pos.x = this.home.x + hx / hd * 3; this.pos.z = this.home.z + hz / hd * 3; }
      }
    } else if (this.state === 'return'){
      const toHome = new THREE.Vector3(this.home.x - this.pos.x, 0, this.home.z - this.pos.z);
      const dhome = toHome.length();
      /* 9-1차: 계단·절벽에 끼어 복귀하지 못하면 2.5초 뒤 스폰 지점으로 리셋 */
      this.returnT += dt;
      if (dhome > 0.25){
        const moved = Math.hypot(this.pos.x - this.returnLast.x, this.pos.z - this.returnLast.z);
        this.returnStuck = moved < 0.02 ? this.returnStuck + dt : 0;
        if (this.returnT % 0.3 < dt) this.returnLast.set(this.pos.x, 0, this.pos.z);
      } else {
        this.returnStuck = 0;
      }
      if (this.returnT > this.returnMax || this.returnStuck > 0.6){
        this.finishReturn();
      } else if (dhome < 1.2){
        this.state = 'idle';
        this.returnT = 0; this.returnStuck = 0;
        this.hp = this.maxHp;
        this.aggro = false;
        this.invulnReturn = false;
        this.wanderT = 0;
      } else {
        toHome.normalize();
        this.pos.addScaledVector(toHome, this.speed * 2.6 * dt);
        this.facing = Math.atan2(toHome.x, toHome.z);
        moving = true;
      }
    } else if (this.state === 'chase'){
      if (this.stunT <= 0){
        if (dist > reach){
          const spd = this.speed * speedMul;
          this.pos.addScaledVector(toHero, spd * dt);
          moving = true;
          this.facing = Math.atan2(toHero.x, toHero.z);
        } else {
          this.state = 'windup';
          this.windupT = this.isBoss ? 1.0 : (this.isSig ? 1.2 : 0.42);
          /* 11차 D: 뜨거운 수증기 — 공속 -25%면 전조가 길어진다 */
          if (this.aspdDownT > 0) this.windupT *= 1.33;
          this.windupMax = this.windupT;
          this.timer = 0;
          if (this.isBoss) this.beginBossTelegraph();
          else if (this.isSig) this.beginSigTelegraph();
        }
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
      }
    } else if (this.state === 'recover'){
      this.timer -= dt;
      if (this.timer <= 0) this.state = 'chase';
    }

    /* 분리력 (겹침 방지) — 부드러운 상호 밀어내기 (작은 개체가 더 많이 밀린다) */
    for (const o of NH.Enemies.list){
      if (o === this || !o.alive) continue;
      let dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z;
      const d2 = dx * dx + dz * dz;
      const minD = (this.radius + o.radius) * 0.94;
      if (d2 >= minD * minD) continue;
      let d = Math.sqrt(d2);
      if (d < 0.0001){
        const ra = Math.random() * Math.PI * 2;
        dx = Math.cos(ra); dz = Math.sin(ra); d = 1;
      }
      const overlap = (minD - d) * 0.5;
      const wO = (o.radius * o.radius) / (this.radius * this.radius + o.radius * o.radius + 0.0001);
      const heavy = (o.isBoss || o.isSig) ? 0.22 : 1;
      this.pos.x += (dx / d) * overlap * (0.5 + wO) * heavy;
      this.pos.z += (dz / d) * overlap * (0.5 + wO) * heavy;
    }
    /* 장애물 회피 (3방향 스티어링) */
    if (NH.World.blockedAt(this.pos.x, this.pos.z, this.radius * 0.9)){
      const left = new THREE.Vector3(-toHero.z, 0, toHero.x).multiplyScalar(this.speed * dt * 1.4);
      this.pos.add(left);
    }
    /* 경계 */
    this.pos.x = NH.Util.clamp(this.pos.x, NH.World.bounds.minX + 2, NH.World.bounds.maxX - 2);
    this.pos.z = NH.Util.clamp(this.pos.z, NH.World.bounds.minZ + 2, NH.World.bounds.maxZ - 2);
    /* 마을 절대 안전구역: 어떤 몬스터도 들어올 수 없음 (밀어내기 + 리쉬) */
    const dc0 = Math.hypot(this.pos.x, this.pos.z);
    const safeR = NH.World.SAFE_R + this.radius;
    if (dc0 < safeR && dc0 > 0.001){
      const k = safeR / dc0;
      this.pos.x *= k; this.pos.z *= k;
      this.aggro = false;
      if (this.state !== 'return') this.state = 'return';
      this.clearTelegraph();
    }
    /* 몬스터는 깊은 물에 들어가지 못한다 (얕은 물까지만 추격) */
    if (!this.isBoss && NH.World.waterDepth(this.pos.x, this.pos.z) > 0.45){
      const cx = NH.World.getCoastlineX(this.pos.z);
      this.pos.x = Math.max(this.pos.x, cx - 5.0);
    }

    /* 모델 */
    const gy = NH.World.getGroundHeight(this.pos.x, this.pos.z);
    this.pos.y = gy;
    this.group.position.set(this.pos.x, gy, this.pos.z);
    /* 9-12차: 보행 리듬 — 실제 이동 여부·속도에 맞춰 상하 바운스·좌우 흔들림 */
    this.walkPhase = (this.walkPhase || Math.random() * 6) + dt * (moving ? (this.isBoss ? 6.4 : 9.4) : 2.0);
    const bobAmp = moving ? (this.isBoss ? 0.085 : 0.055) : 0.012;
    this.group.position.y = gy + Math.abs(Math.sin(this.walkPhase)) * bobAmp;
    this.group.rotation.z = Math.sin(this.walkPhase) * (moving ? 0.028 : 0.006);
    this.group.rotation.y = NH.Util.rotateTowards(this.group.rotation.y, this.facing, 8 * dt);
    this.model.update(dt, {
      t: elapsed, moving, windup: this.state === 'windup' ? 1 - this.windupT / (this.windupMax || 0.42) : 0,
      attackAnim: this.attackAnim
    });
    if (this.sigMark) this.sigMark.rotation.y += dt * 1.6;
    /* 발밑 링 펄스 */
    if (this.auraRing){
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2 + this.facing);
      this.auraRing.material.opacity = (this.isBoss ? 0.45 : 0.3) + pulse * 0.3;
      this.auraRing.rotation.z += dt * (this.isBoss ? 0.9 : 0.6);
      if (this.auraRing2){
        this.auraRing2.material.opacity = 0.16 + pulse * 0.2;
        this.auraRing2.rotation.z -= dt * 0.5;
      }
    }
    if (this.eliteCrown) this.eliteCrown.rotation.y += dt * 1.4;
    /* 광폭화 색 */
    if (this.isBoss && !this.enraged && this.hp < this.maxHp * 0.5){
      this.enraged = true;
      NH.Parts.flash(this.mats, 0xff3b5c, 0.8);
      NH.UI.toast('⚠️ ' + this.def.name + ' 광폭화!', 'warn');
      NH.Audio.bossRoar();
    }
  }

  /* 9-1차: 복귀 실패(계단·절벽 끼임) 시 스폰 지점으로 리셋하고 무적 해제 */
  finishReturn(){
    let sx = this.home.x, sz = this.home.z;
    if (NH.World && NH.World.blockedAt(sx, sz, this.radius * 0.9)){
      for (let i = 0; i < 12; i++){
        const a = (i / 12) * Math.PI * 2;
        const r = 1.2 + (i % 3) * 0.9;
        const nx = this.home.x + Math.cos(a) * r;
        const nz = this.home.z + Math.sin(a) * r;
        if (!NH.World.blockedAt(nx, nz, this.radius * 0.9)){ sx = nx; sz = nz; break; }
      }
    }
    this.pos.set(sx, NH.World ? NH.World.getGroundHeight(sx, sz) : 0, sz);
    if (this.group) this.group.position.copy(this.pos);
    this.clearTelegraph();
    this.state = 'idle';
    this.aggro = false;
    this.invulnReturn = false;
    this.hp = this.maxHp;
    this.returnT = 0;
    this.returnStuck = 0;
    this.windupT = 0;
    if (NH.FX){
      const rp = this.pos.clone();
      rp.y = this.pos.y + 0.06;
      NH.FX.ring(rp, '#9AA2C8', { to: 1.6, life: 0.35, from: 0.2 });
    }
  }

  /* 9-6차: 구역별 속성 팔레트 — 전조 장판이 밝은 바닥(설원)·어두운 바닥(심연) 양쪽에서 읽히게 */
  tgStyle(zone){
    const T = {
      1: { color: '#B983FF', edge: '#F3E8FF', base: '#2B1140' },
      2: { color: '#7FE3FF', edge: '#EAFDFF', base: '#0B2430' },
      3: { color: '#93C5FD', edge: '#EFF6FF', base: '#152238' },
      4: { color: '#FF6B1A', edge: '#FFD166', base: '#3A1206' },
      5: { color: '#3FD0FF', edge: '#E6FBFF', base: '#0B2A3C' },
      6: { color: '#C084FC', edge: '#F5E8FF', base: '#240D2E' }
    };
    return T[zone] || T[1];
  }

  beginBossTelegraph(){
    const hero = NH.Hero;
    const pat = this.pattern;
    const S = this.tgStyle(this.zone);
    const mode = pat === 'mix' ? (this.patternIdx % 3) : (pat === 'line' ? 2 : (pat === 'cone' ? 1 : 0));
    const dur = this.windupT || 1.0;
    const gy = this.pos.y || NH.World.getGroundHeight(this.pos.x, this.pos.z);
    if (mode === 2){
      /* 직선 — 보스 → 플레이어 방향으로 길게 */
      const ang = Math.atan2(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
      const len = 18, width = 3.0;
      this.pendingLine = { x: this.pos.x, z: this.pos.z, ang, len, width };
      this.tg = NH.FX.telegraph(new THREE.Vector3(this.pos.x, gy, this.pos.z), len, dur,
        { kind: 'line', width, charge: true, color: S.color, edge: S.edge, base: S.base, growFor: 0.9, lift: 1.0 });
      if (this.tg) this.tg.group.rotation.y = ang;
    } else if (mode === 1){
      const ang = Math.atan2(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
      const half = 0.55, radius = 8.4;
      this.pendingCone = { ang, radius, half };
      this.tg = NH.FX.telegraph(new THREE.Vector3(this.pos.x, gy, this.pos.z), radius, dur,
        { kind: 'fan', arc: half * 2, rot: ang - Math.PI / 2 - half, charge: true, color: S.color, edge: S.edge, base: S.base, growFor: 0.9, lift: 0.85 });
    } else {
      this.pendingCircle = { x: hero.pos.x, z: hero.pos.z, radius: 4.8 };
      this.tg = NH.FX.telegraph(new THREE.Vector3(hero.pos.x, NH.World.getGroundHeight(hero.pos.x, hero.pos.z), hero.pos.z), 4.8, dur,
        { kind: 'circle', charge: true, color: S.color, edge: S.edge, base: S.base, growFor: 0.9, lift: 0.85 });
    }
    NH.Audio.bossRoar();
  }

  /* 9-5차: 시그니처 상위 개체 전조 장판 — 0%→100% 충전 예고 후 발동 */
  beginSigTelegraph(){
    const hero = NH.Hero;
    const pat = this.def.pattern || 'circle';
    const S = this.tgStyle(this.zone);
    let mode = pat === 'cone' ? 1 : 0;
    /* 9-6차: 패턴이 반복되면 세 번째마다 직선 예고를 섞어 단조로움을 없앤다 */
    if (this.patternIdx % 3 === 2) mode = 2;
    const dur = this.windupT || 1.2;
    const gy = this.pos.y || NH.World.getGroundHeight(this.pos.x, this.pos.z);
    if (mode === 2){
      const ang = Math.atan2(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
      const len = 14, width = 2.6;
      this.pendingLine = { x: this.pos.x, z: this.pos.z, ang, len, width };
      this.tg = NH.FX.telegraph(new THREE.Vector3(this.pos.x, gy, this.pos.z), len, dur,
        { kind: 'line', width, charge: true, color: S.color, edge: S.edge, base: S.base, growFor: 0.9, lift: 0.95 });
      if (this.tg) this.tg.group.rotation.y = ang;
    } else if (mode === 1){
      const ang = Math.atan2(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
      const radius = 7.2, half = 0.52;
      this.pendingCone = { ang, radius, half };
      this.tg = NH.FX.telegraph(new THREE.Vector3(this.pos.x, gy, this.pos.z), radius, dur,
        { kind: 'fan', arc: half * 2, rot: ang - Math.PI / 2 - half, charge: true, color: S.color, edge: S.edge, base: S.base, growFor: 0.9, lift: 0.75 });
    } else {
      const px = hero.pos.x, pz = hero.pos.z;
      const radius = 4.6;
      this.pendingCircle = { x: px, z: pz, radius };
      this.tg = NH.FX.telegraph(new THREE.Vector3(px, NH.World.getGroundHeight(px, pz), pz), radius, dur,
        { kind: 'circle', charge: true, color: S.color, edge: S.edge, base: S.base, growFor: 0.9, lift: 0.75 });
    }
    NH.Audio.bossRoar();
  }

  /* 예고 장판 회수 (복귀·사망·구역 이탈) */
  clearTelegraph(){
    if (this.tg){ try { NH.FX.killTelegraph(this.tg); } catch (e){} this.tg = null; }
    this.pendingCircle = null; this.pendingCone = null; this.pendingLine = null;
  }

  /* 레벨 차이로 인해 이 몬스터에게 받는 피해 배율 */
  takenMul(){
    const st = NH.Progress && NH.Progress.state;
    if (!st || this.isBoss) return 1;
    return NH_DATA.balance(st.level, this.lv).taken;
  }

  doAttack(dist){
    const hero = NH.Hero;
    if (this.isBoss || this.isSig){
      const zoneCol = (NH_DATA.ZONES[this.zone - 1] || {}).gateColor || '#FF7D9E';
      if (this.pendingLine){
        const pl = this.pendingLine;
        const dx = hero.pos.x - pl.x, dz = hero.pos.z - pl.z;
        const along = dx * Math.sin(pl.ang) + dz * Math.cos(pl.ang);
        const side = Math.abs(dx * Math.cos(pl.ang) - dz * Math.sin(pl.ang));
        if (along > -0.8 && along < pl.len && side < pl.width / 2 + hero.radius * 0.5){
          hero.hit(this.dmg * 1.3 * this.takenMul(), new THREE.Vector3(pl.x, 0, pl.z));
          hero.stunT = Math.max(hero.stunT || 0, 0.3);
        }
        for (let i = 0; i < 16; i++){
          const t = i / 16;
          const px = pl.x + Math.sin(pl.ang) * pl.len * t, pz = pl.z + Math.cos(pl.ang) * pl.len * t;
          NH.FX.spawnSparks(new THREE.Vector3(px, 0.6, pz), zoneCol, 3, { speed: 1.6, up: 2.6, life: 0.4 });
        }
        this.pendingLine = null;
        NH.World.shake(0.22);
      } else if (this.pendingCone){
        const { ang, radius, half } = this.pendingCone;
        const d = Math.hypot(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
        const a = Math.atan2(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z);
        if (d < radius && Math.abs(NH.Util.angleDiff(ang, a)) < half){
          hero.hit(this.dmg * this.takenMul(), this.pos.clone());
        }
        for (let i = 0; i < 14; i++){
          const t = i / 14;
          const px = this.pos.x + Math.sin(ang) * radius * t, pz = this.pos.z + Math.cos(ang) * radius * t;
          NH.FX.spawnSparks(new THREE.Vector3(px, 0.6, pz), zoneCol, 3, { speed: 1.5, up: 1.2, life: 0.4 });
        }
        this.pendingCone = null;
      } else if (this.pendingCircle){
        const { x, z, radius } = this.pendingCircle;
        if (Math.hypot(hero.pos.x - x, hero.pos.z - z) < radius) hero.hit(this.dmg * (this.isBoss ? 1.2 : 1.0) * this.takenMul(), this.pos.clone());
        NH.FX.ring(new THREE.Vector3(x, 0.1, z), '#ff3b5c', { to: radius, life: 0.4, from: 0.2 });
        NH.FX.ring(new THREE.Vector3(x, 0.12, z), zoneCol, { to: radius * 0.8, life: 0.3, from: 0.15 });
        NH.FX.spawnSparks(new THREE.Vector3(x, 0.5, z), zoneCol, 22, { speed: 6, up: 5, life: 0.6 });
        this.pendingCircle = null;
        NH.World.shake(0.18);
      }
      this.patternIdx++;
      /* 돌진 패턴 */
      if (this.pattern === 'mix' && this.patternIdx % 3 === 0){
        const dir = new THREE.Vector3(hero.pos.x - this.pos.x, 0, hero.pos.z - this.pos.z).normalize();
        this.knockVel.copy(dir).multiplyScalar(14);
      }
    } else if (this.def.ranged){
      /* 투척 고블린: 돌을 던진다 */
      if (dist < (this.def.reach || 6.2) + 1.2){
        const dir = new THREE.Vector3(hero.pos.x - this.pos.x, 0.05, hero.pos.z - this.pos.z).normalize();
        NH.Projectiles.spawn({
          from: this.pos.clone().add(new THREE.Vector3(0, 0.9, 0)),
          vel: dir.multiplyScalar(13), dmg: this.dmg, friendly: false,
          color: '#c8a06a', size: 0.95, life: 2.2
        });
        NH.Audio.shot();
      }
    } else {
      if (dist < this.radius + (hero.radius || 0.95) + 0.45) hero.hit(this.dmg, this.pos.clone());
      NH.FX.slashArc(this.pos.clone(), this.facing, '#ff7d9e', { arc: 70, y: 0.6, size: 0.7, life: 0.2 });
    }
  }

  damage(dmg, opts){
    if (!this.alive) return;
    opts = opts || {};
    /* 9-5차: 레벨 차이 보정 — 내 레벨보다 높은 몬스터는 피해가 깎인다 */
    let dealt = dmg;
    const st = NH.Progress && NH.Progress.state;
    if (st && !this.isBoss){
      const bal = NH_DATA.balance(st.level, this.lv);
      dealt = dmg * bal.dmg;
      if (bal.dmg < 0.86 && !this._resistShown){
        this._resistShown = true;
        NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, this.topY + 0.9, 0)),
          'Lv차이 · 피해 -' + Math.round((1 - bal.dmg) * 100) + '%', 'dmg', { color: '#9AA2C8', life: 1.0, size: 12 });
      }
    }
    /* 11차 D: 연쇄 폭발 — 방어력 -20% (받는 피해 +20%) */
    if (this.defDownT > 0) dealt *= 1.2;
    this.hp -= dealt;
    /* 9-9차: 아이보리 하이라이트 플래시 (#FFFBEB) */
    NH.Parts.flash(this.mats, 0xFFFBEB, 1.45);
    this.flashT = 0.09;
    this.hitSquash = 1;
    if (opts.knock){
      const dir = new THREE.Vector3(this.pos.x - NH.Hero.pos.x, 0, this.pos.z - NH.Hero.pos.z).normalize();
      this.knock(dir, opts.knock);
    }
    const txt = NH.Util.fmt(Math.round(dealt));
    NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, this.topY + 0.35, 0)),
      (opts.label ? opts.label + ' ' : '') + txt, opts.crit ? 'crit' : 'dmg', { scale: opts.crit ? 1.25 : 1 });
    /* 10차: 타격음 — 무기 종류(베기·둔기·찌르기·원거리)와 치명타를 구분 */
    const soundKind = opts.sound || (opts.heavy ? 'blunt' : (NH.Hero && NH.Hero.swingSound) || 'slash');
    NH.Audio.impact(opts.crit ? 'crit' : soundKind, { heavy: !!opts.heavy, boss: !!this.isBoss });
    /* 10차: 타격감 3종 — 히트스톱(0.032초) + 감싈 카메라 쉐이크 (강한 타격만) */
    const killed = this.hp <= 0;
    const strong = !!opts.crit || killed || !!this.isBoss || !!opts.heavy;
    if (strong){
      if (NH.Game && NH.Game.hitStopTrigger)
        NH.Game.hitStopTrigger(killed ? 'kill' : (opts.crit ? 'crit' : (this.isBoss ? 'boss' : 'heavy')), 0.032);
      if (NH.World && NH.World.shakeHit)
        NH.World.shakeHit(opts.crit ? 'crit' : (killed ? 'kill' : 'heavy'), this.isBoss ? 1.4 : 1);
    }
    /* 무리 어그로 공유 */
    this.shareAggro();
    if (this.hp <= 0) this.die();
  }

  die(){
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    this.clearTelegraph();
    /* 11차 D: 즉시 삭제 대신 쓰러지는 연출 후 제거 */
    if (NH.P935 && NH.P935.deathFx) { try { NH.P935.deathFx(this); } catch (e){ NH.World.scene.remove(this.group); } }
    else NH.World.scene.remove(this.group);
    /* 11차 D: 장신구 드롭 */
    if (NH.P935 && NH.P935.maybeDropAccessory){
      try { NH.P935.maybeDropAccessory(this); } catch (e){}
    }
    const pos = this.pos.clone().add(new THREE.Vector3(0, 0.6, 0));
    NH.FX.spawnSparks(pos, this.def.color, this.isBoss ? 60 : this.isElite ? 30 : 16, { speed: this.isBoss ? 8 : 4, up: this.isBoss ? 8 : 4, life: this.isBoss ? 1.2 : 0.6 });
    NH.FX.spawnDebris(pos, this.def.color, this.isBoss ? 18 : 5, { size: this.isBoss ? 1.8 : 1 });
    /* 8차: 장비 드롭 (일반 드물게 · 엘리트 종종 · 보스 확정) */
    try {
      if (NH.Gear){
        const zi = NH.World.zoneAt(this.pos.x, this.pos.z);
        const zone = zi > 0 ? Math.min(3, zi) : 1;
        if (this.isBoss || this.isElite){ NH.Gear.grant(zone, { silent: false }); }
        else if (Math.random() < 0.03){ NH.Gear.grant(zone, { silent: false }); }
      }
    } catch (e){}
    /* 전리품 — 9-5차: 구역 테마 재료 1:1 드롭 + 종류별 부산물 */
    const kd = this.def.kind || '';
    const gemSet = ['gem_ruby', 'gem_sapphire', 'gem_emerald'];
    const randGem = () => gemSet[Math.floor(Math.random() * gemSet.length)];
    const drop = (t, v) => NH.Loot._add(t, this.pos.clone(), v == null ? undefined : v);
    const mats = this.def.mats || [];
    if (this.isBoss){
      drop('crown_jelly_core', 3);
      drop('ancient_gold_pile', 5);
      drop('gem_pink');
      drop(randGem());
      drop(randGem());
      drop('gold', 40);
      drop('gold', 30);
      drop('xp_gem', 12);
      drop('rune_tablet');
    } else {
      /* 이 몬스터 = 그 구역 재료의 출처 (최소 1개 확정, 시그니처는 다량) */
      if (mats.length){
        drop(mats[0]);
        if (Math.random() < (this.isSig ? 0.95 : 0.42)) drop(mats[1 + ((Math.random() * Math.max(1, mats.length - 1)) | 0)] || mats[0]);
        if (this.isSig){ drop(mats[0]); drop(mats[mats.length - 1]); }
      }
      if (kd === 'slime' || kd === 'flame_slime' || kd === 'snow_slime' || kd === 'bossSlime'){
        if (Math.random() < 0.35) drop('slime_core');
        drop('jelly');
      } else if (kd === 'wraith' || kd === 'mist_wisp' || kd === 'abyss_eye' || kd === 'void_mage'){
        drop('soul_orb');
        if (Math.random() < 0.32) drop('ghost_cloth');
      } else if (kd === 'golem' || kd === 'bat' || kd === 'mole' || kd === 'crystal_guardian'){
        drop('rusty_scrap');
        if (Math.random() < 0.4) drop('stone');
      } else if (kd === 'wolf' || kd === 'magma_lizard' || kd === 'lava_giant' || kd === 'boar' || kd === 'bogcat'){
        drop('meat');
        if (Math.random() < 0.5) drop('rough_leather');
      } else if (kd === 'mushroom_boy' || kd === 'mushroom_king' || kd === 'spore'){
        drop('spore_cap');
        if (Math.random() < 0.3) drop('mushroom_spore');
      } else if (kd === 'forest_goblin' || kd === 'goblin' || kd === 'goblin_thrower'){
        drop('rusty_scrap');
        if (Math.random() < 0.45) drop('goblin_badge');
      } else if (kd === 'starcat'){
        drop('soul_orb');
        if (Math.random() < 0.3) drop('ghost_cloth');
      } else if (kd === 'lantern_imp' || kd === 'ash_imp' || kd === 'lantern_knight'){
        drop('soul_orb');
        if (Math.random() < 0.3) drop('rusty_scrap');
      } else {
        if (Math.random() < 0.5) drop('xp_gem');
      }
      drop('gold', Math.max(2, Math.round((this.def.gold || 2) * 0.4)));
      if (Math.random() < (this.isSig ? 0.9 : 0.22)) drop('xp_gem');
      /* 9-9차: 드롭률 신단 버프 — 확률로 재료/보석 1개 추가 */
      const dropB = (NH.World && NH.World.dropChance) ? NH.World.dropChance() : 0;
      if (dropB > 0 && Math.random() < dropB){
        if (mats.length) drop(mats[Math.floor(Math.random() * mats.length)]);
        else if (Math.random() < 0.5) drop('xp_gem');
        if (NH.FX) NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), '#FFD166', 8, { speed: 2.2, up: 3, life: 0.45 });
      }
    }
    /* 정예: 보상 3배 + 장비 드롭 */
    if (this.isElite){
      NH.Progress.addGold(Math.round(this.def.gold * 3));
      NH.UI.toast('💜 엘리트 ' + this.def.name + ' 처치! 보상 3배', 'gold');
      if (Math.random() < 0.75) NH.Loot._add('scroll_wpn', this.pos.clone());
      if (Math.random() < 0.4) NH.Loot._add('blueprint', this.pos.clone());
    }
    /* 9-8차: 구역 테마별 펫 알 드롭 + 기습 엘리트 보상 */
    try {
      const zi = NH.World.zoneAt(this.pos.x, this.pos.z);
      const zone = zi > 0 ? zi : 1;
      const eggs = (NH_DATA.PET_EGGS || []).filter(e => (e.zones || []).indexOf(zone) >= 0);
      const dropEgg = (forceRare) => {
        if (!eggs.length) return;
        let pool = eggs;
        if (forceRare){
          pool = eggs.filter(e => NH_DATA.petGrade(e.grade).ring >= 1);
          if (!pool.length) pool = eggs;
        }
        const w = e => [10, 4, 1.6, 0.5][NH_DATA.petGrade(e.grade).ring] || 1;
        const pick = NH.Util.weighted(pool.map(e => ({ e, w: w(e) }))).e;
        drop(pick.id);
      };
      if (this.isBoss){ dropEgg(true); dropEgg(true); }
      else {
        const chance = this.ambush ? 1 : this.isSig ? 0.16 : this.isElite ? 0.45 : 0.014;
        if (Math.random() < chance) dropEgg(this.ambush || this.isElite);
      }
      if (this.ambush){
        const gems = 6 + Math.round((this.lv || 1) * 0.9) + Math.floor(Math.random() * 5);
        NH.Progress.addGems(gems);
        drop('gold', 30 + (this.lv || 1) * 4);
        drop('gem_pink');
        if (Math.random() < 0.55) drop('rune_tablet');
        drop('blueprint');
        NH.UI.toast('🩸 현상수배 엘리트 처치! 💎' + gems + ' · 희귀 알 · 고급 재료', 'gold');
        NH.FX.ring(this.pos.clone(), '#FFD166', { to: 7.5, life: 0.8, from: 0.4 });
      }
    } catch (err){}
    if (this.isBoss) NH.Enemies.onBossKilled(this);
    else NH.Enemies.onKilled(this);
    /* 9-4차: 보스·엘리트 처치 시 거대 보물상자 등장 */
    if (NH.Destruct && NH.Destruct.onKill) NH.Destruct.onKill(this);
    /* 9-5차: 회수한 재질·지오메트리를 풀로 돌려준다 */
    if (NH.Monsters && NH.Monsters.release) NH.Monsters.release(this.mats);
  }
};

NH.Enemies = {
  list: [],
  boss: null,
  camps: [],
  campsReady: false,
  spawnTimer: 1.2,
  MAX: 46,
  lastZone: 1,
  /* 9-8차: 연속 처치 랠리 → 구역 엘리트 기습 */
  RALLY: { count: 0, need: 8, last: -99, window: 4.5, cdUntil: 0, ambush: 0 },
  _ambushMark: null,
  /* 9-5차: 몬스터가 공유하는 기본 재질 (그림자·발밑 링) — 개체 해제와 무관하게 1개만 유지 */
  _sharedMats: {},
  sharedMat(key, color, opts){
    const k = key + '|' + (typeof color === 'number' ? color.toString(16) : color);
    if (!this._sharedMats[k]) this._sharedMats[k] = new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(color) }, opts || {}));
    return this._sharedMats[k];
  },

  spawnTimerInit(){ this.spawnTimer = 1.0; },

  initCamps(){
    this.camps = [];
    for (let zi = 1; zi <= NH_DATA.ZONES.length; zi++){
      const arr = NH_DATA.CAMPS[zi] || [];
      for (const c of arr){
        const camp = { def: c, zone: zi, state: 'idle', members: [], respawnAt: 0, land: null };
        /* 거점 랜드마크는 World._camps()가 이미 세웠다 (중복 생성 방지) */
        this.camps.push(camp);
      }
    }
    this.campsReady = true;
  },

  campTotal(camp){
    let n = 0;
    for (const m of camp.def.mobs) n += m.n;
    return n;
  },

  spawnCamp(camp){
    const d = camp.def;
    const members = [];
    let idx = 0;
    const total = Math.max(1, this.campTotal(camp));
    for (const m of d.mobs){
      const def = NH_DATA.ENEMIES[m.id];
      if (!def) continue;
      for (let i = 0; i < m.n; i++){
        const a = (idx / total) * Math.PI * 2 + Math.random() * 0.5;
        const rr = d.r * (0.35 + Math.random() * 0.5);
        let x = d.x + Math.cos(a) * rr;
        let z = d.z + Math.sin(a) * rr;
        /* 계단·진입로 구역에는 몹을 세우지 않는다 */
        if (NH.World.isInStairZone(x, z)){
          x += (x >= (d.x) ? 1 : -1) * 4.2;
          z += (z >= d.z ? 1 : -1) * 1.6;
        }
        const e = new NH.Enemy(def, camp.zone, x, z, {
          isElite: !!m.elite, isSig: !!m.sig || !!def.signature, lv: d.lv || def.lv,
          hpMul: m.hp, dmgMul: m.dmg, camp
        });
        this.list.push(e);
        members.push(e);
        idx++;
      }
    }
    camp.members = members;
    /* 소환 링 이펙트 */
    NH.FX.ring(new THREE.Vector3(d.x, 0.12, d.z), '#ffd166', { to: d.r, life: 0.7, from: 0.3 });
    NH.FX.ring(new THREE.Vector3(d.x, 0.1, d.z), '#ffe9b0', { to: d.r * 0.6, life: 0.5, from: 0.2 });
    for (let i = 0; i < 10; i++){
      NH.FX.spawnSparks(new THREE.Vector3(d.x + (Math.random() - 0.5) * d.r * 1.6, 0.5, d.z + (Math.random() - 0.5) * d.r * 1.6),
        '#ffe9b0', 3, { speed: 2, up: 3.5, life: 0.55 });
    }
    return members;
  },

  campTick(dt, elapsed){
    if (NH.Dungeon && NH.Dungeon.active) return;
    if (!this.camps.length) return;
    const hero = NH.Hero;
    for (const camp of this.camps){
      const d = camp.def;
      if (!NH.World.unlockedZone(camp.zone)) continue;
      /* 9-5차: 멀리 떨어진 무리는 정리 — 원격 구역 몬스터가 쌓여 프레임·GPU를 잡아먹지 않게 */
      const campDist = Math.hypot(hero.pos.x - d.x, hero.pos.z - d.z);
      if (campDist > 62 && camp.members.length){
        for (const m of camp.members){
          if (m && m.alive){
            m.alive = false;
            NH.World.scene.remove(m.group);
            if (NH.Monsters && NH.Monsters.release) NH.Monsters.release(m.mats);
          }
        }
        camp.members = [];
        camp.state = 'idle';
        continue;
      }
      const alive = camp.members.filter(e => e.alive).length;
      if (alive > 0){ camp.state = 'active'; continue; }
      if (camp.state === 'active'){
        camp.state = 'dead';
        camp.respawnAt = elapsed + 8 + Math.random() * 4;
        camp.members = [];
        NH.FX.ring(new THREE.Vector3(d.x, 0.1, d.z), '#ff9a5c', { to: d.r * 0.8, life: 0.5, from: 0.2 });
      }
      const near = Math.hypot(hero.pos.x - d.x, hero.pos.z - d.z) < 48;
      if (near && !hero.dead && (camp.state === 'idle' || (camp.state === 'dead' && elapsed >= camp.respawnAt))){
        if (this.list.filter(e => e.alive).length >= this.MAX) continue;
        this.spawnCamp(camp);
        camp.state = 'active';
      }
    }
  },

  /* 9-6차: 구역 전환·던전 입장 시 남은 예고 장판 정리 */
  clearTransient(){
    for (const e of this.list){
      if (!e) continue;
      if (e.tg){ try { NH.FX.killTelegraph(e.tg); } catch (err){} e.tg = null; }
      if (e.pendingCircle || e.pendingCone || e.pendingLine){
        e.pendingCircle = null; e.pendingCone = null; e.pendingLine = null;
      }
      if (e.state === 'windup'){ e.state = 'chase'; e.windupT = 0; }
    }
  },

  update(dt, elapsed){
    const hero = NH.Hero;
    if (!this.campsReady) this.initCamps();
    /* 랠리 게이지 감쇠 */
    const R = this.RALLY;
    if (R.count > 0 && elapsed - R.last > R.window){
      R.count = 0;
      if (NH.UI && NH.UI.updateRally) NH.UI.updateRally(0, R.need, R);
    }
    const inDungeon = !!(NH.Dungeon && NH.Dungeon.active);
    if (!inDungeon) this.campTick(dt, elapsed);
    for (const e of this.list){
      if (e.custom) continue;                     /* 던전 보스·허수아비는 Dungeon 이 직접 갱신 */
      if (inDungeon && !e.dungeon) continue;      /* 던전에 있는 동안 오버월드 몬스터 AI 정지 */
      e.update(dt, elapsed);
    }
    for (let i = this.list.length - 1; i >= 0; i--){
      if (!this.list[i].alive) this.list.splice(i, 1);
    }
  },

  spawnOne(zone){
    const table = NH_DATA.SPAWNS[zone];
    const defId = NH.Util.weighted(table).id;
    const def = NH_DATA.ENEMIES[defId];
    const hero = NH.Hero;
    for (let tries = 0; tries < 12; tries++){
      const ang = Math.random() * Math.PI * 2;
      const r = 7 + Math.random() * 6.5;
      const x = hero.pos.x + Math.cos(ang) * r;
      const z = hero.pos.z + Math.sin(ang) * r;
      if (x < NH.World.bounds.minX + 3 || x > NH.World.bounds.maxX - 3) continue;
      if (z < NH.World.bounds.minZ + 3 || z > NH.World.bounds.maxZ - 3) continue;
      if (Math.hypot(x, z) < NH.World.SAFE_R + 5) continue;
      if (NH.World.waterDepth(x, z) > 0.3) continue;
      if (NH.World.blockedAt(x, z, def.radius + 0.6)) continue;
      if (z > hero.pos.z + 4.5) continue;
      const camP = NH.World.camera.position;
      if (Math.hypot(x - camP.x, z - camP.z) < 7) continue;
      const zoneOfSpot = NH.World.zoneAt(x, z);
      if (zoneOfSpot !== zone) continue;
      const e = new NH.Enemy(def, zone, x, z, false, false);
      this.list.push(e);
      return e;
    }
    return null;
  },

  spawnAt(defId, x, z, isBoss, isElite){
    const zi0 = NH.World.zoneAt(x == null ? NH.Hero.pos.x : x, z == null ? NH.Hero.pos.z : z);
    const zone = zi0 > 0 ? zi0 : 1;
    const def = NH_DATA.ENEMIES[defId] || defId;
    /* ?v=40: 잘못된 def(radius 없음)로 스폰하면 블롭 그림자 CircleGeometry 반경이 NaN이 되어
       콘솔에 "computeBoundingSphere(): Computed radius is NaN" 이 뜬다 → 스폰 거부 */
    if (!def || typeof def !== 'object' || !isFinite(def.radius) || !isFinite(def.hp)){
      if (window.console && console.warn) console.warn('[spawnAt] 알 수 없는 몬스터 정의:', defId);
      return null;
    }
    const e = new NH.Enemy(def, zone, x, z, { isBoss: !!isBoss, isElite: !!isElite });
    this.list.push(e);
    return e;
  },

  spawnBoss(zone){
    if (this.boss && this.boss.alive) return this.boss;
    const def = NH_DATA.BOSSES[zone];
    if (!def) return null;
    const zi = NH_DATA.ZONES[zone - 1];
    const hero = NH.Hero;
    let bx = zi ? zi.boss.x : hero.pos.x;
    let bz = zi ? zi.boss.z : hero.pos.z - 8;
    /* 제단 쪽에서 영웅을 바라보며 등장 */
    const ang = Math.atan2(hero.pos.x - bx, hero.pos.z - bz);
    const b = new NH.Enemy(def, zone, bx + Math.sin(ang) * 3.2, bz + Math.cos(ang) * 3.2, { isBoss: true, lv: def.lv });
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
    /* 9-8차: 몬스터 도감 등록 */
    try { if (NH.Codex && e.def) NH.Codex.registerMonster(e.def.id || e.def.name); } catch (err){}
    st.counters.kill++;
    st.counters.zoneKill = (st.counters.zoneKill || 0) + 1;
    /* 9-5차: 개체 레벨 기준 점증 XP — 레벨 차이·시그니처/정예 배율 반영 */
    const bal = NH_DATA.balance(st.level, e.lv);
    const tier = e.isSig ? 5 : (e.isElite ? 3 : 1);
    const xp = Math.round(NH_DATA.CURVE.killXp(e.lv, e.def.xpTier || 1) * bal.xp * tier);
    NH.Progress.addXp(xp);
    if (e.isSig){
      NH.Progress.addGold(Math.round((e.def.gold || 10) * bal.gold), true);
      NH.UI.toast('✦ 시그니처 ' + e.def.name + ' (Lv.' + e.lv + ') 처치! EXP +' + NH.Util.fmt(xp), 'gold');
      NH.FX.ring(e.pos.clone(), '#FFD166', { to: 7, life: 0.8, from: 0.4 });
    }
    NH.Progress.questEvent('kill', 1);
    NH.Progress.dailyEvent('kill', 1);
    NH.Hero.addUltCharge(e.isSig ? 12 : (e.isElite ? 8 : 5));
    NH.UI.updateQuest();
    /* 9-8차: 랠리 게이지 (보스·기습 개체 제외) */
    if (!e.isBoss && !e.ambush) this.rallyKill(e);
  },

  /* ---------- 연속 처치 랠리 ---------- */
  rallyKill(e){
    const R = this.RALLY;
    const now = NH.Game ? NH.Game.elapsed : 0;
    if (now - R.last <= R.window) R.count++;
    else R.count = 1;
    R.last = now;
    if (NH.UI && NH.UI.updateRally) NH.UI.updateRally(R.count, R.need, R);
    if (R.count >= R.need && now >= R.cdUntil && !(NH.Dungeon && NH.Dungeon.active)){
      R.count = 0;
      R.cdUntil = now + 24;
      this.spawnAmbush(e ? e.zone : 1, e ? e.lv : 1);
    }
  },

  /* 붉은 전조와 함께 구역 엘리트(현상수배)가 기습 등장 */
  spawnAmbush(zone, lv){
    const hero = NH.Hero;
    const zid = zone || (NH.World.zoneAt(hero.pos.x, hero.pos.z) > 0 ? NH.World.zoneAt(hero.pos.x, hero.pos.z) : 1);
    const defs = (NH_DATA.CAMPS[zid] || []).flatMap(c => c.mobs.map(m => NH_DATA.ENEMIES[m.id])).filter(Boolean);
    const sig = defs.find(d => d.signature) || defs.slice().sort((a, b) => (b.hp || 0) - (a.hp || 0))[0];
    const def = sig || NH_DATA.ENEMIES[Object.keys(NH_DATA.ENEMIES)[0]];
    if (!def) return null;
    let spot = null;
    for (let i = 0; i < 14; i++){
      const a = Math.random() * Math.PI * 2;
      const r = 6.5 + Math.random() * 2.5;
      const x = hero.pos.x + Math.cos(a) * r;
      const z = hero.pos.z + Math.sin(a) * r;
      if (NH.World.blockedAt(x, z, 1.6)) continue;
      if (NH.World.waterDepth(x, z) > 0.3) continue;
      spot = { x, z };
      break;
    }
    if (!spot) spot = { x: hero.pos.x + 6, z: hero.pos.z };
    const at = new THREE.Vector3(spot.x, NH.World.getGroundHeight(spot.x, spot.z) + 0.08, spot.z);
    /* 붉은 전조 장판 + 경고 */
    NH.FX.ring(at, '#FF2F4E', { to: 5.2, life: 0.9, from: 0.3 });
    NH.FX.ring(at, '#FF7A5C', { to: 3.4, life: 0.8, from: 0.2 });
    NH.FX.spawnSparks(at.clone().add(new THREE.Vector3(0, 0.7, 0)), '#FF2F4E', 22, { speed: 4.2, up: 4.6, life: 0.8 });
    NH.World.shake(0.2);
    NH.Audio.bossRoar ? NH.Audio.bossRoar() : NH.Audio.hit();
    NH.UI.toast('🩸 붉은 전조 · 연속 처치 ' + this.RALLY.need + '킬! 현상수배 엘리트 기습!', 'warn');
    if (NH.UI.updateRally) NH.UI.updateRally(0, this.RALLY.need, this.RALLY);
    R_AMBUSH(this);
    function R_AMBUSH(self){
      NH.Game.schedule(0.9, () => {
        if (!NH.Game.started || (NH.Dungeon && NH.Dungeon.active)) return;
        const e = new NH.Enemy(def, zid, spot.x, spot.z, {
          isElite: true, ambush: true, lv: Math.max(1, (lv || 1) + 2), hpMul: 1.35, dmgMul: 1.15
        });
        self.list.push(e);
        self.RALLY.ambush++;
        e.aggro = true;
        e.state = 'chase';
        NH.FX.ring(new THREE.Vector3(spot.x, NH.World.getGroundHeight(spot.x, spot.z) + 0.1, spot.z), '#FF2F4E', { to: 4.2, life: 0.6, from: 0.3 });
        NH.UI.hint('현상수배 엘리트를 처치하면 보석·희귀 알·고급 재료를 드롭합니다', 3200);
        NH.UI.updateRally(0, self.RALLY.need, self.RALLY);
      });
    }
  },
  forceAmbush(zone){ this.spawnAmbush(zone || 1, NH.Progress.state.level || 1); },

  onBossKilled(boss){
    const st = NH.Progress.state;
    const zone = boss.zone;
    st.bossKills[zone] = (st.bossKills[zone] || 0) + 1;
    st.counters.boss++;
    NH.Progress.dailyEvent('boss', 1);
    NH.Progress.questEvent('boss', zone);
    NH.Hero.addUltCharge(25);
    NH.Progress.addGems(boss.def.gems);
    NH.Progress.addGold(boss.def.gold);
    /* 9-5차: 보스 XP도 점증 곡선·레벨 차이를 따른다 */
    try {
      const bal = NH_DATA.balance(st.level, boss.lv || 1);
      NH.Progress.addXp(Math.round(NH_DATA.CURVE.killXp(boss.lv || 1) * 14 * bal.xp));
    } catch (e) {}
    try { if (NH.Gear) NH.Gear.grant(zone, { slot: 'helmet' }); } catch (e) {}
    st.bossReadyAt[zone] = NH.Game.elapsed + boss.def.respawn;
    const nextZone = zone + 1;
    if (nextZone <= NH_DATA.ZONES.length) NH.Progress.unlockZone(nextZone);
    if (NH.UI.hideBoss) NH.UI.hideBoss();
    NH.World.shake(0.4);
    NH.FX.ring(boss.pos.clone(), '#ffd166', { to: 10, life: 0.9, from: 0.5 });
    NH.UI.toast('🏆 ' + boss.def.name + ' 처치! 보석 +' + boss.def.gems, 'gold');
    this.boss = null;
    const relicKey = (boss.def && boss.def.relicZone) || zone;
    const relics = NH_DATA.RELICS[relicKey] || [];
    const owned = st.relics;
    const choices = relics.filter(r => owned.indexOf(r.id) < 0);
    if (choices.length){
      NH.Game.schedule(0.9, () => NH.UI.showRelicChoice(zone, choices.slice(0, 3)));
    }
    NH.Progress.save();
  },

  damage(e, dmg, opts){
    if (!e || !e.alive) return;
    /* 리쉬 복귀 중에는 무적 */
    if (!e.isBoss && (e.state === 'return' || e.invulnReturn)){
      if (NH.FX) NH.FX.floatText(e.pos.clone().add(new THREE.Vector3(0, e.topY * 0.9, 0)), 'MISS', 'dmg', { color: '#9AA2C8', life: 0.4, size: 11 });
      return;
    }
    opts = opts || {};
    e.damage(dmg, opts);
    /* 11차 D: 속성 연쇄 콤보 판정 (적이 살아 있을 때만) */
    if (opts.elem && e.alive && NH.P935 && NH.P935.chainOnHit){
      try { NH.P935.chainOnHit(e, opts); } catch (err){}
    }
    /* 9-8차: 무기·펫·특성 시너지 적중 패시브 */
    if (NH.Synergy && e.alive) { try { NH.Synergy.onHit(e, dmg, opts); } catch (err){} }
    const ls = NH.Progress.lifesteal();
    if (ls > 0 && NH.Hero.hp < NH.Hero.maxHp){
      NH.Hero.hp = Math.min(NH.Hero.maxHp, NH.Hero.hp + dmg * ls);
      if (Math.random() < 0.25) NH.FX.floatText(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.9, 0)), '+' + Math.round(dmg * ls), 'gain', { life: 0.5 });
    }
    if (NH.Progress.relicEffect('burn') > 0){ e.burnT = Math.max(e.burnT, 3); }
    if (NH.Progress.relicEffect('frost') > 0 && Math.random() < 0.35) e.slowT = Math.max(e.slowT, 2);
    if (e.alive && NH.UI && NH.UI.updateBars && NH.Enemies.boss === e) NH.UI.updateBars();
  },

  nearest(pos, range){
    const h = NH.Hero;
    if (h && Math.hypot(h.pos.x, h.pos.z) < NH.World.SAFE_R) return null;
    let best = null, bd = range * range;
    let fallback = null, fbd = range * range;
    for (const e of this.list){
      if (!e.alive) continue;
      const dx = e.pos.x - pos.x, dz = e.pos.z - pos.z;
      const d = dx * dx + dz * dz;
      if (d >= fbd) continue;
      /* 9-1차: 복귀 중(무적) 몸은 타겟에서 제외 — 다른 몹이 없을 때만 차선 */
      if (!e.isBoss && (e.state === 'return' || e.invulnReturn)){
        fallback = e; fbd = d;
        continue;
      }
      if (d < bd){ bd = d; best = e; }
    }
    return best || fallback;
  },
  inCone(pos, range, ang, half){
    const out = [];
    for (const e of this.list){
      if (!e.alive) continue;
      if (!e.isBoss && (e.state === 'return' || e.invulnReturn)) continue;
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
    for (const c of this.camps){ c.members = []; c.state = 'idle'; }
  }
};
