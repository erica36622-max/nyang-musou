/* ============================================================
 * 냥이 무쌍 · 주인공 (이동·6무기 자동전투·대시·채집·궁극기)
 * ============================================================ */
window.NH = window.NH || {};

NH.Input = {
  move: { x: 0, y: 0 },
  dash: false,
  ult: false,
  autoHunt: true,
  locked: false,
  attackHeld: false,
  attackTap: false
};

/* ---------------- 투사체 ---------------- */
NH.Projectiles = {
  list: [],
  geo: null,
  init(scene){
    this.scene = scene;
    this.geo = new THREE.SphereGeometry(0.13, 10, 8);
  },
  spawn(opts){
    const color = opts.color || '#9fe8ff';
    const hostile = opts.friendly === false;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const mesh = new THREE.Mesh(this.geo, mat);
    /* 9-6차: 적 투사체는 밝은 설원·어두운 심연 양쪽에서 보이도록 짙은 외곽 + 흰 코어 */
    if (hostile){
      const shell = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: '#120A1C', side: THREE.BackSide, transparent: true, opacity: 0.9 }));
      shell.scale.setScalar(1.62);
      shell.userData.noOutline = true;
      mesh.add(shell);
      const core = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
      core.scale.setScalar(0.62);
      core.userData.noOutline = true;
      mesh.add(core);
    }
    const glow = NH.Parts.glowSprite(color, hostile ? 1.25 : 0.9, hostile ? 0.9 : 0.8);
    mesh.add(glow);
    mesh.position.copy(opts.from);
    mesh.scale.setScalar(opts.size || 1);
    this.scene.add(mesh);
    this.list.push({
      mesh, pos: mesh.position, vel: opts.vel.clone(), life: opts.life || 1.6,
      dmg: opts.dmg, crit: !!opts.crit, pierce: opts.pierce || 0, hit: [],
      homing: opts.homing || 0, target: opts.target || null, friendly: opts.friendly !== false,
      color, radius: 0.35, type: opts.type || 'orb', elem: opts.elem || null, trailT: 0
    });
  },
  update(dt){
    for (let i = this.list.length - 1; i >= 0; i--){
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0){ this.remove(i); continue; }
      if (p.homing && p.target && p.target.alive){
        const d = new THREE.Vector3().subVectors(p.target.pos, p.pos); d.y = 0;
        if (d.lengthSq() > 0.01){
          d.normalize();
          p.vel.lerp(d.multiplyScalar(p.vel.length()), Math.min(1, dt * p.homing * 2.2));
        }
      }
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.rotation.y += dt * 12;
      /* 9-14차: 날아가는 발사체 꼬리 트레일 (풀링 스트릭 + 입자) */
      if (NH.FX14 && p.friendly){
        p.trailT = (p.trailT || 0) - dt;
        if (p.trailT <= 0){
          p.trailT = 0.03;
          NH.FX14.trail(p.pos.x, p.pos.y, p.pos.z, p.vel.x, p.vel.z, p.color);
        }
      }
      /* 장애물 차단 */
      if (NH.World.blockedAt(p.pos.x, p.pos.z, 0.2)){
        NH.FX.spawnSparks(p.pos, p.color, 5, { speed: 2, up: 1.5, life: 0.3 });
        this.remove(i); continue;
      }
      if (p.friendly){
        for (const e of NH.Enemies.list){
          if (!e.alive) continue;
          if (p.hit.indexOf(e) >= 0) continue;
          const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z;
          if (dx * dx + dz * dz < (e.radius + p.radius) * (e.radius + p.radius)){
            NH.Enemies.damage(e, p.dmg, { crit: p.crit, from: p.pos.clone(), source: 'projectile', sound: 'ranged', elem: p.elem || null });
            p.hit.push(e);
            NH.FX.spawnSparks(p.pos, p.color, 6, { speed: 2, up: 2, life: 0.3 });
            /* 9-14차: 명중 시 작은 별/원형 탄착 폭발 */
            if (NH.FX14) NH.FX14.impact(p.pos.x, p.pos.y, p.pos.z, p.elem || 'star');
            if (p.pierce > 0){ p.pierce--; } else { this.remove(i); break; }
          }
        }
      } else {
        const h = NH.Hero;
        const dx = h.pos.x - p.pos.x, dz = h.pos.z - p.pos.z;
        if (dx * dx + dz * dz < (h.radius + p.radius) * (h.radius + p.radius)){
          h.hit(p.dmg, p.pos.clone());
          this.remove(i);
        }
      }
    }
  },
  remove(i){
    const p = this.list[i];
    this.scene.remove(p.mesh);
    p.mesh.material.dispose();
    this.list.splice(i, 1);
  },
  clear(){
    for (const p of this.list) this.scene.remove(p.mesh);
    this.list = [];
  }
};

/* ---------------- 주인공 ---------------- */
/* ?v=41: 자동 채집·상호작용 근접 사거리 — 캐릭터 바로 앞 2.15m만 */
const HARVEST_R = 2.15;
NH.Hero = {
  model: null, rig: null, mats: [],
  /* 9-1차: 주인공(고양이 기사) 본체 스케일 — 기존 대비 약 2배
     9-4차: 이 체급에 맞춰 충돌 반경·사거리를 함께 보정
     11차 배치 B: 새 만두형 모델(높이 1.85)에 맞춰 2.2 — 화면 체급은 v32와 동일하게 유지 */
  /* 11차 C: 실기 피드백 — NPC·건물보다 거대해 보이던 체급을 1.57로 낮춰 아담하게 */
  SCALE: 1.57,
  pos: new THREE.Vector3(0, 0, 3.4),
  vel: new THREE.Vector3(),
  facing: Math.PI,
  targetFacing: Math.PI,
  radius: 0.86,
  hp: 100, maxHp: 100,
  dead: false, deadAt: 0,
  invuln: 0, hitFlash: 0, blink: 0,
  dashT: 0, dashCd: 0, dashDir: new THREE.Vector3(),
  attackAnims: [],
  gatherCd: 0, gatherTarget: null,
  atkCd: 0, atkCdMax: 0.4,
  swingSound: 'slash',
  harvestGlow: null,
  weaponTimers: [],
  ultCharge: 0, ultActive: 0,
  slowT: 0, stunT: 0, burnT: 0, burnTick: 0, buffT: 0,
  returning: false,
  campT: 0, settlePending: 0,
  aura: null, auraLight: null,
  moving: false, speedRatio: 0,
  totalDamage: 0,
  deathCount: 0,
  lastHpNotified: 0,
  /* 9-9차: 상호작용 발판 · 신단 · 패드 상태 */
  uiHold: null, shrineDwell: 0, shrineHintT: 0, padHintT: 0, footOffset: 0.02,
  /* 11차 C: 시설 자동 열림 금지 — 근처에서 「확인」을 눌렀을 때만 연다 */
  autoOpenEnabled: false,

  init(scene){
    const built = NH.Cat.build();
    this.model = built;
    this.rig = built.rig;
    this.mats = built.mats;
    this.toolKind = 'weapon';
    this.toolMesh = null;
    this.toolT = 0;
    this.rig.root.position.copy(this.pos);
    this.rig.root.scale.setScalar(this.SCALE);
    scene.add(this.rig.root);
    this.hp = this.maxHp = 100;
    /* 궁극기 오라 */
    const auraMat = new THREE.MeshBasicMaterial({ color: '#ff5d78', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    this.aura = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 40), auraMat);
    this.aura.rotation.x = -Math.PI / 2; this.aura.position.y = 0.08;
    this.aura.scale.setScalar(1.9);
    scene.add(this.aura);
    this.auraLight = new THREE.PointLight('#ff5d78', 0, 10, 2);
    this.auraLight.position.y = 1.2;
    scene.add(this.auraLight);
    /* 9-6차: 무적 보호 프레임 — 발밑에 옅게 도는 보호 링(점멸과 함께 표시) */
    const shieldMat = new THREE.MeshBasicMaterial({ color: '#8FE9FF', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    this.shield = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.0, 44), shieldMat);
    this.shield.rotation.x = -Math.PI / 2;
    this.shield.position.y = 0.1;
    this.shield.scale.setScalar(1.7);
    this.shield.visible = false;
    scene.add(this.shield);
    this.refreshWeapons(true);
    return this;
  },

  /* 장비/강화/합성 즉시 3D 반영 */
  refreshWeapons(pop){
    this.restoreWeapon && this.restoreWeapon();
    const st = NH.Progress.state;
    const equipped = st.equipped.map(uid => NH.Progress.weaponByUid(uid)).filter(Boolean);
    const main = equipped[0];
    if (main){
      this.model.setWeapon(main.baseId, main.grade, main.level, pop, main.dye);
      const w = this.rig.weaponMesh;
      if (w) w.userData.scaleBase = w.scale.x;
    } else if (this.rig.weaponMesh){
      this.rig.socket.remove(this.rig.weaponMesh);
      this.rig.weaponMesh = null;
    }
    this.model.setSubWeapons(equipped.slice(1, 6));
    if (pop){
      NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), '#ffe066', 14, { speed: 2.5, up: 3, life: 0.5 });
      NH.Audio.buy();
    }
    this.weaponTimers = equipped.map(() => Math.random() * 0.4);
    this.syncRangeRing();
    this.weaponList = equipped;
  },

  /* ============================================================
   * 6-2차: 채집 도구 자동 전환 (도끼 / 곡괭이 / 낫) — 0.1초 스왑
   * ============================================================ */
  toolForNode(kind){
    if (kind === 'tree' || kind === 'apple' || kind === 'pine' || kind === 'palm') return 'axe';
    if (NH_DATA.TREE_LOG && NH_DATA.TREE_LOG[kind]) return 'axe';
    if (kind === 'rock' || kind === 'ore') return 'pickaxe';
    if (kind === 'wheat') return 'scythe';
    return 'axe';
  },
  setTool(kind){
    if (!kind) return this.restoreWeapon();
    this.toolT = 1.2;
    if (this.toolKind === kind && this.toolMesh) return;
    this.restoreWeapon();
    const lvl = NH.Progress.toolLevel(kind);
    const mesh = NH.Cat.buildTool(kind, lvl);
    mesh.scale.setScalar(1.95);
    mesh.rotation.set(0.55, 0.3, 0.18);
    mesh.position.set(0, 0.04, 0);
    /* ?v=41: 채집 중에는 장착 무기·방패·서브무기를 모두 숨기고 도구만 보인다 */
    if (this.rig.weaponMesh) this.rig.weaponMesh.visible = false;
    if (this.rig.shieldMesh) this.rig.shieldMesh.visible = false;
    for (const sw of (this.rig.subWeapons || [])) sw.mesh.visible = false;
    this.rig.socket.add(mesh);
    this.toolMesh = mesh;
    this.toolKind = kind;
    /* 교체 순간 반짝임 */
    NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 0.6, 1.0, Math.cos(this.facing) * 0.6)), '#FFE9B0', 4, { speed: 1.6, up: 2, life: 0.22 });
  },
  restoreWeapon(){
    if (this.toolMesh && this.toolMesh.parent) this.toolMesh.parent.remove(this.toolMesh);
    this.toolMesh = null;
    this.toolKind = 'weapon';
    this.toolT = 0;
    if (this.rig && this.rig.weaponMesh) this.rig.weaponMesh.visible = !this.swimming;
    if (this.rig && this.rig.shieldMesh) this.rig.shieldMesh.visible = !this.swimming;
    for (const sw of ((this.rig && this.rig.subWeapons) || [])) sw.mesh.visible = !this.swimming;
  },

  syncRangeRing(){
    const equipped = this.weaponList || [];
    const maxR = equipped.length ? Math.max.apply(null, equipped.map(w => NH_DATA.WEAPON.range(w))) : 2.6;
    this.model.setRangeRadius(Math.min(4.3, maxR));
  },

  get speed(){
    /* 9-5차: 주인공 체급(SCALE 2.5)에 맞춰 기준 이동 속도 4.6 → 6.9로 상향
       ?v=41: 가속 패드 삭제 → 순간 가속 배율 없음 (관문 보너스만 유지) */
    const gate = (NH.Nyang910 && NH.Nyang910.gateBonus) ? NH.Nyang910.gateBonus() : 1;
    return 6.9 * NH.Progress.moveSpeedMul() * gate;
  },

  /* ============================================================
   * 9-9차: 자동 모달 재진입 방지
   *  - 같은 발판/건물에서 UI를 열었으면, 그 반경을 벗어나기 전에는 다시 열지 않는다
   * ============================================================ */
  _autoOpenOk(key, x, z, r){
    const h = this.uiHold;
    if (!h || h.key !== key) return true;
    if (Math.hypot(this.pos.x - h.x, this.pos.z - h.z) > (r || 2.2) + 1.15){
      this.uiHold = null;
      return true;
    }
    return false;
  },
  _markAutoOpen(key, x, z){ this.uiHold = { key, x, z }; },

  /* ?v=41: 가속·회복 발판(updatePads/triggerPad) 완전 삭제 — 좌표 기반 순간 가속 없음 */

  /* 9-9차: 5대 거점·상호작용 건물 발판 — 올라서면 0.42초 뒤 모달/시트 */
  updateHubPads(dt){
    if (!this.autoOpenEnabled) return;          /* 11차 C */
    const W = NH.World;
    if (!W || !W.hubPads || !W.hubPads.length) return;
    if (this.dead || !NH.Game || !NH.Game.started) return;
    if (NH.Dungeon && NH.Dungeon.active) return;
    const busy = NH.Input.locked || NH.UI.modalOpen || NH.UI.sheetOpen || (NH.InvUI && NH.InvUI.open);
    for (let i = 0; i < W.hubPads.length; i++){
      const hp = W.hubPads[i];
      const d = Math.hypot(this.pos.x - hp.x, this.pos.z - hp.z);
      if (d > hp.r + 0.55){ hp.dwell = 0; continue; }
      if (busy){ hp.dwell = 0; continue; }
      if (!this._autoOpenOk('hub_' + hp.id, hp.x, hp.z, hp.r + 0.55)){ hp.dwell = 0; continue; }
      if (NH.Game.elapsed < (NH.UI.sheetCooldown || 0)){ hp.dwell = 0; continue; }
      hp.dwell += dt;
      if (hp.dwell > 0.42){
        hp.dwell = 0;
        this._markAutoOpen('hub_' + hp.id, hp.x, hp.z);
        NH.UI.hint('');
        NH.UI.openHub(hp.action);
      }
    }
  },

  /* ?v=41: triggerPad(발판 즉시 발동) 완전 삭제 */

  /* 버프 신단: 가까이 서면 0.35초 뒤 자동 발동 */
  updateShrines(dt){
    const W = NH.World;
    if (!W || !W.shrines || !W.shrines.length) return;
    if (!NH.Game || !NH.Game.started || (NH.Dungeon && NH.Dungeon.active) || this.dead) return;
    if (this.shrineHintT > 0) this.shrineHintT -= dt;
    const s = W.nearShrine(3.6);
    if (!s){
      this.shrineDwell = 0;
      this.shrineNear = null;
      return;
    }
    this.shrineNear = s;
    if (s.cd > 0){
      this.shrineDwell = 0;
      if (this.shrineHintT <= 0){
        this.shrineHintT = 1.2;
        NH.UI.hint(s.def.name + ' · 재사용까지 ' + Math.ceil(s.cd) + '초', 1100);
      }
      return;
    }
    if (this.moving){ this.shrineDwell = 0; return; }
    this.shrineDwell += dt;
    if (this.shrineHintT <= 0){
      this.shrineHintT = 1.2;
      NH.UI.hint(s.def.name + ' · 잠시만 서면 ' + s.def.text + ' (' + s.def.dur + '초)', 1100);
    }
    if (this.shrineDwell > 0.35){
      this.shrineDwell = 0;
      if (W.activateShrine(s)) this.shrineHintT = 2.0;
    }
  },


  update(dt, elapsed){
    const st = NH.Progress.state;
    /* 9-9차: 신단 버프 잔여시간 · 신단 쿨타임은 던전 안에서도 흐른다 */
    if (NH.World && NH.World.tickBuffs) NH.World.tickBuffs(dt);
    /* 상태이상 */
    if (this.slowT > 0) this.slowT -= dt;
    if (this.stunT > 0) this.stunT -= dt;
    if (this.burnT > 0){
      this.burnT -= dt;
      this.burnTick -= dt;
      if (this.burnTick <= 0){
        this.burnTick = 1.0;
        this.hit(Math.max(1, this.maxHp * 0.02), this.pos.clone(), true);
        NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), '🔥', 'player');
      }
    }
    if (this.dead){
      /* 부활 카운트다운 */
      if (elapsed - this.deadAt > 3){
        this.revive();
      }
      this.model.setVisible(false);
      return;
    }
    if (this.invuln > 0) this.invuln -= dt;
    if (this.buffT > 0) this.buffT -= dt;
    /* 9-9차: 가속 패드 부스트 잔여 */
    if (this.hitFlash > 0){
      this.hitFlash -= dt;
      if (this.hitFlash <= 0) NH.Parts.unflash(this.mats);
    }
    /* 깜빡임 (무적) — 피격·부활·입장 직후 짧은 보호 프레임 */
    this.blink += dt;
    const blinkRate = this.invuln > 1.0 ? 11 : 16;
    this.model.setVisible(!(this.invuln > 0 && Math.floor(this.blink * blinkRate) % 2 === 0));
    if (this.shield){
      const on = this.invuln > 0.06;
      this.shield.visible = on;
      if (on){
        this.shield.position.set(this.pos.x, (this.pos.y || 0) + 0.1, this.pos.z);
        this.shield.material.opacity = 0.16 + 0.26 * Math.abs(Math.sin(this.blink * 9));
        this.shield.scale.setScalar(1.62 + Math.sin(this.blink * 6) * 0.06);
        this.shield.rotation.z += dt * 1.2;
      }
    }

    /* ---------- 이동 ---------- */
    let mx = NH.Input.move.x, mz = NH.Input.move.y;
    const mag = Math.min(1, Math.hypot(mx, mz));
    const target = new THREE.Vector3();
    if (mag > 0.02 && this.stunT <= 0){
      target.set(mx, 0, mz).normalize().multiplyScalar(this.speed * mag);
    }
    /* ?v=41: AUTO 자동 사냥 — 손대지 않아도 가까운 적(9m)에게 다가가 벤다.
       (AUTO ON인데 가방이 0/100으로 멈춰 있던 원인: 사거리 안에 적이 없으면 아무것도 하지 않았음) */
    if (mag < 0.02 && !this.returning && NH.Input.autoHunt && !NH.Input.locked && !this.swimming && this.stunT <= 0 &&
        !(NH.UI && (NH.UI.modalOpen || NH.UI.sheetOpen || (NH.InvUI && NH.InvUI.open))) &&
        !(NH.Dungeon && NH.Dungeon.active && NH.Dungeon.phase === 'lounge')){
      const chase = (NH.Enemies.nearest ? NH.Enemies.nearest(this.pos, 9.5) : null);
      if (chase && chase.pos){
        const cdx = chase.pos.x - this.pos.x, cdz = chase.pos.z - this.pos.z;
        const cd = Math.hypot(cdx, cdz);
        if (cd > 1.45){
          this.autoChase = (this.autoChase || 0) + dt;
          if (this.autoChase > 0.25){
            target.set(cdx / cd, 0, cdz / cd).multiplyScalar(this.speed * 0.92);
          }
        } else this.autoChase = 0;
      } else {
        /* 적이 없으면 AUTO는 바닥 전리품으로 걸어가 줍는다 (가방 정체 방지) */
        this.autoChase = 0;
        const items = (NH.Loot && NH.Loot.items) || [];
        let best = null, bd = 8.5;
        for (const it of items){
          if (!it || !it.pos) continue;
          const dd = Math.hypot(it.pos.x - this.pos.x, it.pos.z - this.pos.z);
          if (dd < bd){ bd = dd; best = it; }
        }
        if (best && bd > 1.2){
          target.set((best.pos.x - this.pos.x) / bd, 0, (best.pos.z - this.pos.z) / bd).multiplyScalar(this.speed * 0.95);
        }
      }
    } else this.autoChase = 0;
    /* 스마트 귀환 (HP 30% 미만 & AUTO) */
    if (!NH.Input.locked && NH.Input.autoHunt && !this.returning && this.hp < this.maxHp * 0.3 && mag < 0.02 && !NH.Enemies.boss && !(NH.Dungeon && NH.Dungeon.active)){
      this.returning = true;
      NH.UI.toast('HP가 낮아 마을로 귀환합니다', 'warn');
    }
    if (this.returning){
      const toCamp = new THREE.Vector3(0, 0, 0).sub(this.pos); toCamp.y = 0;
      if (toCamp.length() < 3.5 || this.hp > this.maxHp * 0.85){
        this.returning = false;
      } else {
        toCamp.normalize().multiplyScalar(this.speed * 0.9);
        target.copy(toCamp);
      }
    }
    if (this.slowT > 0) target.multiplyScalar(0.55);
    /* 9-4차: 거대 보물상자를 머리에 이고 있으면 무겁다 */
    if (NH.Destruct && NH.Destruct.giant && NH.Destruct.giant.state === 'carry') target.multiplyScalar(0.68);
    /* 물속 이동 속도 (기본의 80%) */
    if (this.swimming) target.multiplyScalar(0.8);
    else if (this.wading) target.multiplyScalar(0.85);

    /* 대시 */
    if (this.dashCd > 0) this.dashCd -= dt;
    if (NH.Input.dash && this.dashCd <= 0 && !NH.Input.locked && this.stunT <= 0){
      NH.Input.dash = false;
      this.dashCd = NH.Progress.dashCooldown();
      this.dashT = 0.2;
      /* 11차 D: 저스트 회피 — 전조 직전에 대시하면 무적 + 슬로모션 + 반격 버프 */
      if (NH.P935 && NH.P935.onDash) { try { NH.P935.onDash(); } catch (e){} }
      this.invuln = Math.max(this.invuln, 0.25);
      if (mag > 0.05) this.dashDir.set(mx, 0, mz).normalize();
      else this.dashDir.set(Math.sin(this.facing), 0, Math.cos(this.facing));
      NH.Audio.dash();
      NH.Util.vibrate(20);
      /* 9-12차: SD 체형이 찌그러지지 않게 스쿼시 최소화 + 짧은 먼지 퍼프 (큰 원형 링 제거) */
      this.model.squash(0.14);
      this._dashDust();
      if (NH.Tut) NH.Tut.notify('dash');
    }
    if (this.dashT > 0){
      this.dashT -= dt;
      target.copy(this.dashDir).multiplyScalar(this.speed * (this.swimming ? 2.4 : 3.2));
      /* 대시 잔상 2~3개 */
      this.ghostT = (this.ghostT || 0) - dt;
      if (this.ghostT <= 0){ this.ghostT = 0.065; this.spawnGhost(); }
      this.dashDustT = (this.dashDustT || 0) - dt;
      if (this.dashDustT <= 0 && !this.swimming){ this.dashDustT = 0.07; this._dashDust(0.6); }
      if (this.dashT <= 0) this._dashLand();
    }
    this.updateGhosts(dt);
    NH.Input.dash = false;

    /* 9-5차: 가속 18/22 → 30/32 (더 빠른게 반응·발진) */
    const accel = mag > 0.02 ? 30 : 32;
    this.vel.x = NH.Util.lerp(this.vel.x, target.x, Math.min(1, accel * dt));
    this.vel.z = NH.Util.lerp(this.vel.z, target.z, Math.min(1, accel * dt));
    const sp = Math.hypot(this.vel.x, this.vel.z);
    this.moving = sp > 0.4;
    this.speedRatio = Math.min(1, sp / Math.max(1, this.speed));

    /* 충돌 이동 */
    const stepX = this.vel.x * dt, stepZ = this.vel.z * dt;
    const prevX = this.pos.x, prevZ = this.pos.z;
    NH.World.resolve(this.pos, this.radius, stepX, stepZ);
    /* ?v=41: 절벽 단차 가드 — 한 프레임에 0.5m 넘게 솟는 지면(낭떠러지 옆벽)은 벽으로 처리.
       경사로·계단은 완만해서 이 값을 넘지 않으므로 정상 통행된다. (능선 반파묻힘 원인) */
    (function stepGuard(self){
      const W = NH.World;
      if (!W || !W.getGroundHeight) return;
      const gNow = W.getGroundHeight(self.pos.x, self.pos.z);
      if (gNow - self.pos.y > 0.5 && !self.swimming){
        self.pos.x = prevX; self.pos.z = prevZ;
        self.vel.x *= 0.2; self.vel.z *= 0.2;
      }
    })(this);
    /* 9-9차: 관문·다리 통로에서 끼임 방지 — 축선 안으로 강제 정렬 + 정체 시 탈출 */
    if (NH.World.inGate(this.pos.x, this.pos.z, 0.5) > 0){
      NH.World.snapToGateAxis(this.pos, 0.6);
      const moved = Math.hypot(this.pos.x - (this.lastStuckX == null ? this.pos.x : this.lastStuckX),
                               this.pos.z - (this.lastStuckZ == null ? this.pos.z : this.lastStuckZ));
      this.stuckT = (this.stuckT || 0) + dt;
      if (this.stuckT > 0.45){
        if (moved < 0.09 && (this.moving || this.dashT > 0)){
          /* 진행 방향으로 살짝 밀어준다 (끼임 탈출) */
          const ang = this.facing;
          this.pos.x += Math.sin(ang) * 0.45;
          this.pos.z += Math.cos(ang) * 0.45;
          NH.World.snapToGateAxis(this.pos, 1);
          NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), '#E0F2FE', 6, { speed: 1.6, up: 2.2, life: 0.35 });
        }
        this.stuckT = 0;
        this.lastStuckX = this.pos.x; this.lastStuckZ = this.pos.z;
      }
    } else {
      this.stuckT = 0; this.lastStuckX = this.pos.x; this.lastStuckZ = this.pos.z;
    }
    const gy = NH.World.getGroundHeight(this.pos.x, this.pos.z);

    /* ---------- 바다: 물깊이 · 수영 3단계 ---------- */
    const W = NH.World;
    const waterY = W.beach.waterY;
    const depth = waterY - gy;
    this.depth = depth;
    const wasSwimming = this.swimming;
    this.wading = depth > 0.02 && depth <= 0.55;
    this.swimming = depth > 0.55;
    if (!wasSwimming && this.swimming){
      NH.UI.hint('수영 시작! 앞발로 물고기를 잡아보세요', 2600);
      NH.FX.ring(new THREE.Vector3(this.pos.x, waterY + 0.03, this.pos.z), '#d8f6ff', { to: 2.6, life: 0.5, from: 0.2 });
      NH.FX.spawnSparks(new THREE.Vector3(this.pos.x, waterY + 0.1, this.pos.z), '#ffffff', 16, { speed: 3, up: 4, life: 0.5 });
    }
    /* 물에서 육지로 올라올 때 물방울 */
    if (wasSwimming && !this.swimming){
      NH.FX.spawnSparks(new THREE.Vector3(this.pos.x, waterY + 0.12, this.pos.z), '#e8fbff', 14, { speed: 3.2, up: 4.4, life: 0.55 });
      NH.FX.ring(new THREE.Vector3(this.pos.x, waterY + 0.03, this.pos.z), '#d8f6ff', { to: 2.0, life: 0.45, from: 0.15 });
      NH.FX.spawnDebris(new THREE.Vector3(this.pos.x, waterY + 0.1, this.pos.z), '#cfefff', 4, { size: 0.6 });
    }
    if (this.swimming){
      /* 수면에 뜨기: Y = WATER_Y - 0.15 로 부드럽게 고정 (해저면으로 가라앉지 않음) */
      this.pos.y = NH.Util.lerp(this.pos.y, waterY - 0.15, Math.min(1, dt * 9));
      this.rig.root.position.set(this.pos.x, this.pos.y + Math.sin(elapsed * 3.8) * 0.05, this.pos.z);
      this.wakeT = (this.wakeT || 0) - dt;
      if (this.wakeT <= 0){
        this.wakeT = this.moving ? 0.12 : 0.4;
        NH.FX.ring(new THREE.Vector3(this.pos.x, waterY + 0.02, this.pos.z), '#E0F2FE', { to: this.moving ? 2.2 : 1.5, life: 0.55, from: 0.25, fade: 0.7 });
        if (this.moving){
          NH.FX.spawnSparks(new THREE.Vector3(this.pos.x, waterY + 0.05, this.pos.z), '#ffffff', 3, { speed: 1.6, up: 2.2, life: 0.4 });
          /* 수면 파장 리플 */
          NH.FX.ring(new THREE.Vector3(this.pos.x - this.vel.x * 0.06, waterY + 0.015, this.pos.z - this.vel.z * 0.06), '#67E8F9', { to: 1.6, life: 0.7, from: 0.2, fade: 0.5 });
          if (Math.random() < 0.5) NH.FX.spawnSparks(new THREE.Vector3(this.pos.x + (Math.random() - 0.5) * 0.4, waterY + 0.08, this.pos.z + (Math.random() - 0.5) * 0.4), '#ffffff', 1, { speed: 0.8, up: 2.4, life: 0.45 });
        }
      }
    } else {
      /* ?v=41: 발밑 지형 높이 추적 + footOffset — 능선·경사에서 몸이 땅에 반쯤 잠기지 않게 */
      let gFoot = gy;
      const gN = Math.max(
        NH.World.getGroundHeight(this.pos.x + 0.34, this.pos.z),
        NH.World.getGroundHeight(this.pos.x - 0.34, this.pos.z),
        NH.World.getGroundHeight(this.pos.x, this.pos.z + 0.34),
        NH.World.getGroundHeight(this.pos.x, this.pos.z - 0.34)
      );
      if (gN - gFoot > 0.001 && gN - gFoot < 0.34) gFoot = gN;   /* 완만한 능선만 보정, 절벽면은 제외 */
      this.footOffset = 0.02;
      this.pos.y = gFoot + this.footOffset;
      this.rig.root.position.set(this.pos.x, this.pos.y, this.pos.z);
      if (this.wading){
        this.wakeT = (this.wakeT || 0) - dt;
        if (this.wakeT <= 0){
          this.wakeT = this.moving ? 0.28 : 0.6;
          NH.FX.ring(new THREE.Vector3(this.pos.x, waterY + 0.02, this.pos.z), '#E0F2FE', { to: 1.3, life: 0.45, from: 0.18, fade: 0.6 });
          NH.FX.spawnSparks(new THREE.Vector3(this.pos.x, waterY + 0.04, this.pos.z), '#ffffff', 2, { speed: 1.1, up: 1.8, life: 0.35 });
        }
      }
    }
    /* 수영 중 무기 숨김 */
    if (this.rig){
      /* ?v=41: 채집(도구) 중에는 무기·방패·서브무기 숨김 상태 유지 */
      const armsOn = !this.swimming && this.toolKind === 'weapon';
      if (this.rig.weaponMesh) this.rig.weaponMesh.visible = armsOn;
      if (this.rig.shieldMesh) this.rig.shieldMesh.visible = armsOn;
      for (const sw of this.rig.subWeapons) sw.mesh.visible = armsOn;
      if (this.rig.rangeRing) this.rig.rangeRing.visible = !this.swimming;
    }

    /* 채집 도구 스왑 유지 타이머 (1.2초 뒤 주무기 복귀) */
    if (this.toolT > 0){
      this.toolT -= dt;
      if (this.toolT <= 0) this.restoreWeapon();
    }

    /* 회전 1140°/s (9-5차: 720 → 1140, 방향 전환 즉각 반응) */
    if (this.moving){
      this.targetFacing = Math.atan2(this.vel.x, this.vel.z);
    } else {
      const tgt = this.autoTarget || (NH.Enemies.nearest ? NH.Enemies.nearest(this.pos, 9) : null);
      if (tgt) this.targetFacing = Math.atan2(tgt.pos.x - this.pos.x, tgt.pos.z - this.pos.z);
    }
    this.facing = NH.Util.rotateTowards(this.facing, this.targetFacing, (1140 * Math.PI / 180) * dt);
    this.rig.root.rotation.y = this.facing;

    /* ---------- 자동 공격 (AUTO ON일 때만 · 6슬롯 동시) ---------- */
    this.weaponList = this.weaponList || [];
    const aspdMain = NH.Progress.aspdMul();
    const aspdMult = aspdMain * (this.ultActive > 0 ? 2 : 1);
    const inCamp = this.inCamp();
    for (let i = 0; i < this.weaponList.length; i++){
      const w = this.weaponList[i];
      if (!w) continue;
      if (this.weaponTimers[i] == null) this.weaponTimers[i] = 0;
      this.weaponTimers[i] -= dt * aspdMult;
      if (this.weaponTimers[i] > 0) continue;
      if (!NH.Input.autoHunt || this.swimming){ this.weaponTimers[i] = 0.08; continue; }
      const type = NH_DATA.WEAPON.typeOf(w);
      const range = type.range;
      const tgt = NH.Enemies.nearest(this.pos, range);
      if (!tgt) { this.weaponTimers[i] = 0.08; continue; }
      this.weaponTimers[i] = Math.max(0.1, type.interval);
      this.fireWeapon(w, i, tgt, type);
    }

    /* ---------- 수중 보상: 물고기 잡기 ---------- */
    if (this.swimming){
      this.fishCd = (this.fishCd || 0) - dt;
      const fish = NH.World.nearestFish ? NH.World.nearestFish(this.pos, 1.9) : null;
      if (fish && (this.fishCd <= 0 || NH.Input.attackTap || NH.Input.attackHeld)){
        this.fishCd = 0.55;
        NH.Input.attackTap = false;
        this.targetFacing = Math.atan2(fish.mesh.position.x - this.pos.x, fish.mesh.position.z - this.pos.z);
        this.facing = this.targetFacing;
        this.rig.root.rotation.y = this.facing;
        this.model.attack('smash');
        const fp = new THREE.Vector3(this.pos.x + Math.sin(this.facing) * 0.8, waterY + 0.1, this.pos.z + Math.cos(this.facing) * 0.8);
        NH.FX.spawnSparks(fp, '#ffffff', 12, { speed: 3.4, up: 5, life: 0.55 });
        NH.FX.ring(new THREE.Vector3(fp.x, waterY + 0.03, fp.z), '#d8f6ff', { to: 2.2, life: 0.5, from: 0.2 });
        NH.World.catchFish(fish, this);
      }
    }

    /* ---------- 수동 공격 / 직접 채집 (공격 버튼) ---------- */
    if (this.atkCd > 0) this.atkCd -= dt;
    if ((NH.Input.attackHeld || NH.Input.attackTap) && !NH.Input.locked && this.stunT <= 0 && this.atkCd <= 0 && !this.swimming){
      NH.Input.attackTap = false;
      this.manualSwing();
    }

    /* ---------- 채집 (AUTO 상태에서 근접하면 무기를 휘둘러 직접 채집) ----------
       - 마을 경계 바로 옆 나무도 벨 수 있게 inCamp 여부와 무관하게 동작한다 */
    this.gatherCd -= dt;
    if (this.gatherCd <= 0 && this.stunT <= 0 && NH.Input.autoHunt){
      const near = this.nearestHarvest(HARVEST_R);
      let enemyNear = null;
      if (near){
        const dn = Math.hypot(near.x - this.pos.x, near.z - this.pos.z);
        /* 나무·광석에 바짝 붙었으면(2.3m) 아주 가까운 적(1.8m)만 방해 */
        enemyNear = NH.Enemies.nearest(this.pos, dn < 2.7 ? 2.1 : 3.5);
      }
      if (near && !enemyNear){
        const toolKind = this.toolForNode(near.kind);
        this.setTool(toolKind);
        this.gatherCd = Math.max(0.2, 0.52 / Math.max(0.6, NH.Progress.aspdMul() * NH.Progress.toolGatherMul(toolKind)));
        this.targetFacing = Math.atan2(near.x - this.pos.x, near.z - this.pos.z);
        this.facing = this.targetFacing;
        this.rig.root.rotation.y = this.facing;
        /* ?v=41: 어깨 피벗 바깥→앞 45° 내리찍기 호(도끼/곡괭이) */
        if (this.model.gather) this.model.gather(); else this.model.attack('smash');
        NH.FX.slashArc(this.pos.clone(), this.facing, '#ffcf5c', { arc: 70, y: 0.7, size: 1.0, tilt: 0.2 });
        NH.Gather.hit(near);
      }
    }
    /* 상자/항아리 부수기 */
    if (this.gatherCd <= 0 && this.stunT <= 0 && NH.Input.autoHunt){
      const c = this.nearestChest(HARVEST_R);
      const enemyNear = NH.Enemies.nearest(this.pos, 3.5);
      if (c && !enemyNear){
        this.gatherCd = 0.52;
        this.targetFacing = Math.atan2(c.x - this.pos.x, c.z - this.pos.z);
        this.facing = this.targetFacing;
        this.rig.root.rotation.y = this.facing;
        this.model.attack('smash');
        NH.FX.slashArc(this.pos.clone(), this.facing, '#ffcf5c', { arc: 70, y: 0.7, size: 1.0, tilt: 0.2 });
        NH.Gather.hitChest(c);
      }
    }
    /* 9-4차: 꽃·관목(CUTTABLE) / 항아리·통(SMASHABLE) 베어 부수기 */
    if (this.gatherCd <= 0 && this.stunT <= 0 && NH.Input.autoHunt && NH.Destruct){
      const dc = NH.Destruct.nearest(this.pos, HARVEST_R);
      const enemyNear2 = NH.Enemies.nearest(this.pos, 3.2);
      if (dc && !enemyNear2){
        this.gatherCd = Math.max(0.22, 0.5 / Math.max(0.6, NH.Progress.aspdMul()));
        this.targetFacing = Math.atan2(dc.x - this.pos.x, dc.z - this.pos.z);
        this.facing = this.targetFacing;
        this.rig.root.rotation.y = this.facing;
        this.restoreWeapon();
        this.model.attack('smash');
        NH.FX.slashArc(this.pos.clone(), this.facing, dc.kind === 'cut' ? '#8CE6A8' : '#FFCF5C', { arc: 76, y: 0.72, size: 1.02, tilt: 0.22 });
        NH.Destruct.hit(dc);
      }
    }
    /* 밀밭: 밭 안에 서 있으면 칼을 휘둘러 밀을 벨다 */
    if (this.gatherCd <= 0 && this.stunT <= 0 && NH.Input.autoHunt && NH.Farm && NH.Farm.inField(this.pos)){
      const w = NH.Farm.nearestWheat(this.pos, HARVEST_R);
      if (w && !NH.Enemies.nearest(this.pos, 2.6)){
        this.setTool('scythe');
        this.gatherCd = Math.max(0.2, 0.4 / Math.max(0.6, NH.Progress.toolGatherMul('scythe')));
        const ang = Math.atan2(w.x - this.pos.x, w.z - this.pos.z);
        this.targetFacing = ang; this.facing = ang;
        this.rig.root.rotation.y = ang;
        this.model.attack('smash');
        NH.FX.slashArc(this.pos.clone(), ang, '#FFE082', { arc: 78, y: 0.72, size: 1.02, tilt: 0.24 });
        NH.Farm.cutArc(this.pos, ang, (78 * Math.PI / 180) / 2, 3.0);
        NH.Util.vibrate(10);
      }
    }

    /* ---------- 건물 앞에서 0.5초 머무르면 상호작용 ---------- */
    this.buildDwell = this.buildDwell || {};
    /* 9-9차: 거점 발판 · 버프 신단 · 가속/회복 패드 */
    this.updateHubPads(dt);
    this.updateShrines(dt);
    if (this.autoOpenEnabled && !NH.Input.locked && NH.Game.elapsed > (NH.UI.sheetCooldown || 0)){
      for (const id in NH.World.buildings){
        const b = NH.World.buildings[id];
        if (!b || !b.mesh) continue;
        const d = Math.hypot(b.x - this.pos.x, b.z - this.pos.z);
        const reach = 2.6 + (b.scale || 1) * 1.15;
        /* 9-9차: 발판으로 한 번 연 곳은 반경을 벗어나야 다시 열린다 */
        if (d < reach && !this.moving && this._autoOpenOk('b_' + id, b.x, b.z, reach)){
          this.buildDwell[id] = (this.buildDwell[id] || 0) + dt;
          if (this.buildDwell[id] > 0.5){
            this.buildDwell[id] = 0;
            this._markAutoOpen('b_' + id, b.x, b.z);
            if (id === 'forge') NH.UI.showForge();
            else if (id === 'warehouse') NH.UI.showMerchant('sell');
            else NH.UI.openSheet('build');
            NH.UI.hint('');
          }
        } else this.buildDwell[id] = 0;
      }
      /* 오브 변환기 */
      if (NH.World.town && NH.World.town.converter){
        const cv = NH.World.town.converter;
        const dc = Math.hypot(cv.x - this.pos.x, cv.z - this.pos.z);
        if (dc < 2.55 && !this.moving && this._autoOpenOk('converter', cv.x, cv.z, 2.55)){
          this.convDwell = (this.convDwell || 0) + dt;
          if (this.convDwell > 0.5){
            this.convDwell = 0;
            this._markAutoOpen('converter', cv.x, cv.z);
            NH.UI.showConverter();
            NH.UI.hint('');
          }
        } else this.convDwell = 0;
      }
      /* 수거 창고: 다가가면 적재품 수거 + 창고 관리 모달 */
      if (NH.Workers && NH.Workers.barn){
        const b = NH.Workers.barn;
        if (Math.hypot(b.x - this.pos.x, b.z - this.pos.z) < 3.9 && !this.moving && this._autoOpenOk('barn', b.x, b.z, 3.9)){
          this.barnDwell = (this.barnDwell || 0) + dt;
          if (this.barnDwell > 0.9){
            this.barnDwell = 0;
            this._markAutoOpen('barn', b.x, b.z);
            NH.UI.showBarn();
            NH.UI.hint('');
          }
        } else this.barnDwell = 0;
      }
      /* 가공 공장 3종: 다가가면 제작·조합 모달 */
      if (NH.Factory && NH.Factory.list){
        for (const b of NH.Factory.list){
          const key = 'fic_' + b.kind;
          if (Math.hypot(b.x - this.pos.x, b.z - this.pos.z) < 3.1 && !this.moving && this._autoOpenOk(key, b.x, b.z, 3.1)){
            this.buildDwell[key] = (this.buildDwell[key] || 0) + dt;
            if (this.buildDwell[key] > 0.9){
              this.buildDwell[key] = 0;
              this._markAutoOpen(key, b.x, b.z);
              NH.UI.showFactory(b.kind);
              NH.UI.hint('');
            }
          } else this.buildDwell[key] = 0;
        }
      }
      /* 상인: 재료 판매 / 자원 교환 */
      const merch = (NH.World.npcs || []).find(n => n.kind === 'merchant');
      if (merch && merch.pos){
        const dm = Math.hypot(merch.pos.x - this.pos.x, merch.pos.z - this.pos.z);
        if (dm < 1.45 && !this.moving && this._autoOpenOk('merchant', merch.pos.x, merch.pos.z, 1.45)){
          this.merchDwell = (this.merchDwell || 0) + dt;
          if (this.merchDwell > 1.0){
            this.merchDwell = 0;
            this._markAutoOpen('merchant', merch.pos.x, merch.pos.z);
            NH.UI.showMerchant('sell');
            NH.UI.hint('');
          }
        } else this.merchDwell = 0;
      }
      /* 수거 창고 안내 */
      if (NH.Workers && NH.Workers.barn && NH.Loot.isFull()){
        const b = NH.Workers.barn;
        if (Math.hypot(b.x - this.pos.x, b.z - this.pos.z) < 3.4) NH.UI.hint('수거 창고 앞 · 일꾼 자원을 흡수하고 있어요', 1200);
      }
    }

    /* ---------- 안전지대 ---------- */
    if (inCamp){
      this.campT += dt;
      /* 안전구역: 초당 10% 빠른 회복 + 초록 회복 이펙트 */
      if (this.hp < this.maxHp){
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.10 * dt);
        this.regenT = (this.regenT || 0) - dt;
        if (this.regenT <= 0){
          this.regenT = 0.32;
          const rp = this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 0.7, (Math.random() - 0.5) * 0.7));
          NH.FX.spawnSparks(rp, '#5FF0A0', 2, { speed: 0.6, up: 2.2, life: 0.7, gravity: -1 });
        }
      }
      /* 가방이 만땅인데 납품소에 가지 않으면 자동 납품 (잠금 방지) */
      if (NH.Loot.isFull() && this.campT > 3.0 && NH.Loot.bag.length > 0 && NH.Town && !NH.Town.delivering){
        NH.Town.tryDelivery();
      }
    } else {
      this.campT = 0;
    }

    /* ---------- 궁극기 ---------- */
    if (this.ultActive > 0){
      this.ultActive -= dt;
      const k = this.ultActive / 5;
      this.aura.material.opacity = 0.25 + 0.25 * Math.abs(Math.sin(elapsed * 8)) * k;
      this.aura.scale.setScalar(1.2 + Math.sin(elapsed * 4) * 0.1);
      this.aura.position.set(this.pos.x, 0.08, this.pos.z);
      this.auraLight.position.set(this.pos.x, 1.3, this.pos.z);
      this.auraLight.intensity = 2.2 * k;
      if (this.ultActive <= 0){
        this.aura.material.opacity = 0; this.auraLight.intensity = 0;
      }
    }
    if (NH.Input.ult){
      NH.Input.ult = false;
      if (this.ultCharge >= 100 && !this.dead) this.ultimate();
    }

    /* 모델 애니메이션 */
    this.model.update(dt, { speedRatio: this.speedRatio, moving: this.moving, dashing: this.dashT > 0, swimming: this.swimming });
    /* 사거리 링 위치 */
    this.rig.rangeRing.position.set(0, 0.04, 0);
    this.rig.rangeRing.scale.setScalar(this.model.rig.rangeRing.scale.x);

    /* 위험 지대 */
    this.hazardTick(dt);
  },

  /* 9-12차: 대시 먼지 — 큰 링 대신 짧고 작은 풀링 파편 (60FPS 유지) */
  _dashDust(k){
    const amount = k == null ? 0 : k;
    const back = new THREE.Vector3(-this.dashDir.x, 0, -this.dashDir.z);
    const p = this.pos.clone().add(back.clone().multiplyScalar(0.5)).add(new THREE.Vector3(0, 0.1, 0));
    NH.FX.spawnDebris(p, '#EFE6D2', amount ? 2 : 4, { size: 0.5 });
    NH.FX.spawnSparks(p, '#FFF6E0', amount ? 2 : 5, { speed: 1.6, up: 1.2, life: 0.26 });
  },

  /* 9-12차: 대시 착지 — 탄성 착지 바운스 + 작은 먼지 (몸이 찌그러지지 않게) */
  _dashLand(){
    this.model.squash(0.1);
    /* 10차: 대시 착지 — 감쇠 쉐이크(설정에서 끄면 0) */
    if (NH.World && NH.World.shakeHit) NH.World.shakeHit('land');
    if (this.swimming) return;
    NH.FX.spawnDebris(this.pos.clone().add(new THREE.Vector3(0, 0.06, 0)), '#EFE6D2', 5, { size: 0.6 });
    NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 0.12, 0)), '#FFFFFF', 6, { speed: 1.8, up: 1.6, life: 0.28 });
  },

  spawnGhost(){
    if (!this.ghosts){
      this.ghosts = [];
      const mat = new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
      for (let i = 0; i < 3; i++){
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.3, 4, 10), mat.clone());
        body.position.y = 0.72; g.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9), mat.clone());
        head.position.y = 1.3; g.add(head);
        for (const s of [-1, 1]){
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 8), mat.clone());
          ear.position.set(s * 0.18, 1.55, 0); ear.rotation.z = -s * 0.24; g.add(ear);
        }
        g.userData.life = 0;
        g.visible = false;
        NH.World.scene.add(g);
        this.ghosts.push(g);
      }
      this.ghostIdx = 0;
    }
    const g = this.ghosts[this.ghostIdx = (this.ghostIdx + 1) % this.ghosts.length];
    g.position.set(this.pos.x, this.pos.y, this.pos.z);
    g.rotation.y = this.rig.root.rotation.y;
    g.scale.setScalar(0.95);
    g.userData.life = 0.28;
    g.visible = true;
    g.children.forEach(c => { c.material.opacity = 0.42; });
  },

  updateGhosts(dt){
    if (!this.ghosts) return;
    for (const g of this.ghosts){
      if (!g.visible) continue;
      g.userData.life -= dt;
      const k = Math.max(0, g.userData.life / 0.28);
      g.children.forEach(c => { c.material.opacity = 0.42 * k; });
      g.scale.setScalar(0.95 + (1 - k) * 0.12);
      if (g.userData.life <= 0) g.visible = false;
    }
  },

  /* ---------- 수동 공격/채집 헬퍼 ---------- */
  nearestHarvest(range){
    let best = null, bd = range * range;
    for (const n of NH.World.nodes){
      if (!n.alive) continue;
      const dx = n.x - this.pos.x, dz = n.z - this.pos.z;
      const d = dx * dx + dz * dz;
      if (d < bd){ bd = d; best = n; }
    }
    return best;
  },

  nearestChest(range){
    let best = null, bd = range * range;
    for (const c of NH.World.chests){
      if (!c.alive) continue;
      const dx = c.x - this.pos.x, dz = c.z - this.pos.z;
      const d = dx * dx + dz * dz;
      if (d < bd){ bd = d; best = c; }
    }
    return best;
  },

  /* 10차: 무기 타입 → 타격음 종류 (베기·둔기·찌르기·원거리) */
  soundFor(type){
    const id = type && type.id;
    if (id === 'MACE') return 'blunt';
    if (id === 'SPEAR') return 'pierce';
    if (id === 'WAND' || id === 'CROSSBOW' || id === 'GUN') return 'ranged';
    if (type && type.motion === 'smash') return 'blunt';
    return 'slash';
  },

  /* 공격 버튼: 가장 가까운 적 → 나무/광석 → 상자 순으로 무기를 휘두른다 */
  manualSwing(){
    const w = (this.weaponList || [])[0];
    const type = w ? NH_DATA.WEAPON.typeOf(w) : { motion: 'slash', range: 2.7, arc: 100, interval: 0.5 };
    const col = w ? NH_DATA.WEAPON.gradeById(w.grade).color : '#ffe066';
    const reach = Math.max(3.95, Math.min(4.3, type.range));
    const enemy = NH.Enemies.nearest(this.pos, reach);
    let node = this.nearestHarvest(HARVEST_R);
    let chest = null;
    /* 바로 앞 노드(2.3m) + 아주 가까운 적(1.8m) 없음 → 채집 우선 */
    const dNode = node ? Math.hypot(node.x - this.pos.x, node.z - this.pos.z) : 99;
    const enemyVeryNear = NH.Enemies.nearest(this.pos, 2.1);
    if (!(node && dNode < 2.7 && !enemyVeryNear)) node = null;
    if (!enemy && !node) chest = this.nearestChest(HARVEST_R);
    let ang = this.facing, kind = 'air';
    if (node && (!enemy || dNode < 2.7)){ ang = Math.atan2(node.x - this.pos.x, node.z - this.pos.z); kind = 'node'; }
    else if (enemy){ ang = Math.atan2(enemy.pos.x - this.pos.x, enemy.pos.z - this.pos.z); kind = 'enemy'; }
    else if (chest){ ang = Math.atan2(chest.x - this.pos.x, chest.z - this.pos.z); kind = 'chest'; }
    else if (NH.Destruct){
      const dc = NH.Destruct.nearest(this.pos, HARVEST_R);
      if (dc){ ang = Math.atan2(dc.x - this.pos.x, dc.z - this.pos.z); kind = 'destruct'; this._swingDestruct = dc; }
    }
    /* 즉시 그 방향으로 회전 */
    this.targetFacing = ang; this.facing = ang;
    this.rig.root.rotation.y = ang;
    const smash = kind !== 'enemy';
    if (kind === 'node') this.setTool(this.toolForNode(node.kind));
    else this.restoreWeapon();
    if (kind === 'node' && this.model.gather) this.model.gather();
    else this.model.attack(smash ? 'smash' : (type.motion === 'smash' ? 'smash' : 'slash'));
    /* 9-12차: 연속 공격 교차 베기 (오른→왼 번갈아) + 짧은 궤적 */
    this.swingSide = !this.swingSide;
    const side = this.swingSide ? 1 : -1;
    /* 9-14차: 무기별 궤적(단검 X자·표준 호·대검 반원·창/채찍 리본) + 속성 입자 */
    const fx14 = (kind !== 'node' && kind !== 'chest' && NH.FX14)
      ? NH.FX14.hit({ inst: w, x: this.pos.x, z: this.pos.z, gy: this.pos.y, ang, type, scale: smash ? 0.92 : 1 })
      : false;
    if (!fx14){
      NH.FX.slashArc(this.pos.clone(), ang, smash ? '#ffcf5c' : col, {
        arc: smash ? 78 : (type.arc || 100), y: smash ? 0.72 : 0.95, size: 1.15, tilt: 0.35,
        spin0: smash ? side * 0.08 : side * 0.24, life: smash ? 0.2 : 0.26
      });
    }
    this.manualCount = (this.manualCount || 0) + 1;
    if (NH.Tut) NH.Tut.notify('attack');
    /* 10차: 초승달 궤적 (FX14 궤적 위에 겹쳐 그리는 별도 레이어) */
    if (NH.FX31 && kind !== 'chest') NH.FX31.slash({ inst: w, x: this.pos.x, z: this.pos.z, gy: this.pos.y, ang, type, heavy: smash, scale: smash ? 0.94 : 1, spin0: side * 0.14 });
    if (kind === 'enemy'){
      NH.Audio.swing(1.06);
      this.swingSound = this.soundFor(type);
      const dmgRoll = w ? NH.Progress.rollDamage(w) : { dmg: NH.Progress.baseAtk(), crit: false, hits: 1 };
      const elem35 = w ? (NH.FX14 ? NH.FX14.elemOf(w) : (NH_DATA.WEAPON.familyById(w.baseId).elem || null)) : null;
      const half = ((type.arc || 100) * Math.PI / 180) / 2 + 0.2;
      const hits = NH.Enemies.inCone(this.pos, reach, ang, half);
      for (const e of hits) NH.Enemies.damage(e, dmgRoll.dmg, { crit: dmgRoll.crit, from: this.pos.clone(), sound: this.swingSound, heavy: type.motion === 'smash', elem: elem35 });
      if (!hits.length && enemy) NH.Enemies.damage(enemy, dmgRoll.dmg * 0.7, { crit: dmgRoll.crit, from: this.pos.clone(), sound: this.swingSound, heavy: type.motion === 'smash', elem: elem35 });
      if (hits.length) this.addUltCharge(1);
    } else if (kind === 'node'){
      NH.Gather.hit(node, { manual: true });
    } else if (kind === 'chest'){
      NH.Gather.hitChest(chest);
    } else if (kind === 'destruct' && this._swingDestruct){
      NH.Destruct.hit(this._swingDestruct);
      this._swingDestruct = null;
    } else {
      NH.Audio.swing(0.92);
    }
    /* 수동 공격도 검기 원호 안의 밀을 벤다 */
    if (NH.Farm && NH.Farm.inField(this.pos)){
      NH.Farm.cutArc(this.pos, ang, (smash ? 39 : (type.arc || 100) / 2) * Math.PI / 180 + 0.08, reach);
    }
    NH.Util.vibrate(kind === 'air' ? 5 : 9);
    NH.World.shake(kind === 'air' ? 0 : 0.04);
    this.atkCdMax = Math.max(0.24, (type.interval || 0.55) / Math.max(0.5, NH.Progress.aspdMul() * (this.ultActive > 0 ? 2 : 1)));
    this.atkCd = this.atkCdMax;
  },

  fireWeapon(w, slot, tgt, type){
    if (this.toolKind !== 'weapon') this.restoreWeapon();
    const ang = Math.atan2(tgt.pos.x - this.pos.x, tgt.pos.z - this.pos.z);
    this.targetFacing = ang;
    const dmgRoll = NH.Progress.rollDamage(w);
    const col = NH_DATA.WEAPON.gradeById(w.grade).color;
    if (type.motion === 'slash' || type.motion === 'smash'){
      this.model.attack(type.motion);
      /* 9-14차: 무기 궤적·속성 입자는 FX14가 담당 (없으면 기존 9-12 검기로 폴백) */
      const fx14 = NH.FX14 ? NH.FX14.hit({ inst: w, x: this.pos.x, z: this.pos.z, gy: this.pos.y, ang, type }) : false;
      if (!fx14){
        NH.FX.slashArc(this.pos.clone(), ang, type.motion === 'smash' ? '#ffcf5c' : col, {
          arc: type.motion === 'smash' ? 80 : type.arc, y: type.motion === 'smash' ? 0.7 : 0.95, size: 1.05 + (NH_DATA.WEAPON.GRADES.findIndex(g => g.id === w.grade) * 0.05),
          tilt: type.motion === 'smash' ? 0.15 : 0.4
        });
      }
      if (type.motion === 'smash'){
        if (!fx14) NH.FX.ring(this.pos.clone().add(new THREE.Vector3(Math.sin(ang) * 1.6, 0.08, Math.cos(ang) * 1.6)), '#ffcf5c', { to: 2.6, life: 0.28, from: 0.2 });
        NH.Audio.smash();
        NH.World.shake(0.06);
      } else {
        NH.Audio.swing(slot % 2 ? 1.1 : 1);
      }
      /* 10차: 초승달 궤적 — 무기·프리셋 색감을 그대로 입는다 */
      if (NH.FX31) NH.FX31.slash({ inst: w, x: this.pos.x, z: this.pos.z, gy: this.pos.y, ang, type, heavy: type.motion === 'smash' });
      /* 부채꼴 판정 */
      const half = (type.arc * Math.PI / 180) / 2;
      this.swingSound = this.soundFor(type);
      const elem35 = NH.FX14 ? NH.FX14.elemOf(w) : null;
      const hitList = NH.Enemies.inCone(this.pos, type.range, ang, half + 0.15);
      for (const e of hitList){
        NH.Enemies.damage(e, dmgRoll.dmg, { crit: dmgRoll.crit, from: this.pos.clone(), sound: this.swingSound, heavy: type.motion === 'smash', elem: elem35 });
      }
      /* 무기 휘두를 때 밀밭의 밀도 벤다 */
      if (NH.Farm && NH.Farm.inField(this.pos)) NH.Farm.cutArc(this.pos, ang, half + 0.12, type.range);
      if (hitList.length && dmgRoll.hits > 1){
        for (let k = 1; k < dmgRoll.hits; k++){
          const delay = k * 0.07;
          const first = hitList[0];
          NH.Game.schedule(delay, () => {
            if (first && first.alive){
              NH.Enemies.damage(first, dmgRoll.dmg * 0.7, { crit: dmgRoll.crit, from: NH.Hero.pos.clone(), label: k === 2 ? 'TRIPLE' : 'DOUBLE' });
              if (NH.FX14) NH.FX14.hit({ inst: w, x: NH.Hero.pos.x, z: NH.Hero.pos.z, gy: NH.Hero.pos.y, ang: ang + (Math.random() - 0.5) * 0.5, type, mini: true });
              else NH.FX.slashArc(NH.Hero.pos.clone(), ang + (Math.random() - 0.5) * 0.5, col, { arc: type.arc, y: 0.95, size: 0.9 });
            }
          });
        }
      }
    } else {
      /* 원거리 */
      this.model.attack(type.motion === 'cast' ? 'shot' : 'shot');
      const from = this.pos.clone().add(new THREE.Vector3(Math.sin(ang) * 0.6, 1.0, Math.cos(ang) * 0.6));
      const count = type.proj.count || 1;
      for (let c = 0; c < count; c++){
        const spread = (type.proj.spread || 0) * (c - (count - 1) / 2);
        const a = ang + spread;
        NH.Projectiles.spawn({
          from: from.clone(),
          vel: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(type.proj.speed),
          dmg: dmgRoll.dmg, crit: dmgRoll.crit, pierce: type.proj.pierce || 0,
          homing: type.proj.homing || 0, target: tgt, color: col, size: 1,
          /* 9-14차: 발사체 꼬리 트레일·탄착 폭발의 속성 */
          elem: NH.FX14 ? NH.FX14.elemOf(w) : null
        });
      }
      NH.FX.spawnSparks(from, col, 5, { speed: 2, up: 1.4, life: 0.25 });
      NH.Audio.shot();
    }
    /* 서브 무기 돌진 연출 */
    for (const s of this.rig.subWeapons){
      if (s.slot === slot){ s.lunge = 1; s.dir = ang; }
    }
  },

  ultimate(){
    this.ultCharge = 0;
    this.ultActive = 5;
    /* 9-12차: 시선 따라가기·튜토리얼 카메라와 쫀돌하지 않게 정리 */
    if (NH.Gaze && NH.Gaze.active) NH.Gaze.cancel();
    NH.Audio.levelUp();
    /* SD 고양이 얼굴·실루엣을 가리지 않게: 바닥 링은 발밑에 얇게, 빛기둥은 등 뒤로 */
    NH.FX.ring(this.pos.clone(), '#ff5d78', { to: 9.5, life: 0.7, from: 0.5, y: 0.04 });
    NH.FX.ring(this.pos.clone(), '#ffd166', { to: 6.5, life: 0.55, from: 0.35, y: 0.06 });
    const back = new THREE.Vector3(-Math.sin(this.facing) * 3.4, 0, -Math.cos(this.facing) * 3.4);
    NH.FX.beam(this.pos.clone().add(back), '#ff8fa8', { height: 9.5, life: 0.8, r0: 0.32, r1: 1.15, opacity: 0.34 });
    /* 10차: 궁극기는 히트스톱 + 강한 감쇠 쉐이크 + 큰 초승달 */
    if (NH.Game && NH.Game.hitStopTrigger) NH.Game.hitStopTrigger('ult', 0.032);
    NH.World.shake(0.3);
    if (NH.World.shakeHit) NH.World.shakeHit('ult');
    if (NH.FX31){
      const uw = (this.weaponList || [])[0];
      for (let i = 0; i < 3; i++){
        NH.FX31.slash({ inst: uw, x: this.pos.x, z: this.pos.z, gy: this.pos.y, ang: this.facing + (i - 1) * 1.15, scale: 1.5 + i * 0.1, spin0: (i - 1) * 0.3 });
      }
    }
    NH.Util.vibrate([30, 40, 60]);
    const dmg = NH.Progress.baseAtk() * 5;
    const uw35 = (this.weaponList || [])[0];
    const ultElem = uw35 && NH.FX14 ? NH.FX14.elemOf(uw35) : 'star';
    for (const e of NH.Enemies.list){
      if (!e.alive) continue;
      const d = Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z);
      if (d < 10){
        NH.Enemies.damage(e, dmg, { crit: false, from: this.pos.clone(), knock: 6, elem: ultElem });
      }
    }
    NH.UI.toast('💥 궁극기! 광역 500% 피해 + 공속 2배', 'gold');
  },

  addUltCharge(n){
    if (this.ultActive > 0) return;
    this.ultCharge = Math.min(100, this.ultCharge + n);
  },

  inCamp(){
    return Math.hypot(this.pos.x - NH.World.camp.x, this.pos.z - NH.World.camp.z) < NH.World.camp.radius;
  },

  hazardTick(dt){
    for (const hz of NH.World.hazards){
      const d = Math.hypot(this.pos.x - hz.x, this.pos.z - hz.z);
      if (d > hz.r) continue;
      if (hz.type === 'slow'){ this.slowT = 0.6; }
      else if (hz.type === 'lava'){
        if (this.burnT <= 0) this.burnTick = 0.3;
        this.burnT = Math.max(this.burnT, 1.4);
      }
    }
  },

  hit(dmg, fromPos, silent){
    if (this.dead) return;
    if (!silent && this.invuln > 0) return;
    if (NH.Progress.state.invincible && !silent) return;
    /* 11차 D: 장신구 회피 — 확률적으로 피해를 완전히 흘리기 */
    if (!silent && NH.P935 && NH.P935.accStat){
      const dodge = NH.P935.accStat('dodge') / 100;
      if (dodge > 0.001 && Math.random() < dodge){
        NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, 1.7, 0)), 'MISS', 'dmg', { color: '#9FE8FF', life: 0.5, size: 13 });
        NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), '#BFE9FF', 6, { speed: 2, up: 2, life: 0.3 });
        this.invuln = Math.max(this.invuln, 0.2);
        return;
      }
    }
    dmg = Math.max(1, Math.round(dmg * (1 - NH.Progress.damageReduction())));
    this.hp -= dmg;
    this.totalDamage += dmg;
    if (NH.Portal && NH.Portal.casting) NH.Portal.cancel('피격');
    /* 9-12차: 연속 피격 시 번짝임·흔들림 중복 차단 (반응 최소 간격 0.18초) */
    const now = NH.Game ? NH.Game.elapsed : 0;
    const fresh = !this._lastHitAt || (now - this._lastHitAt) > 0.18;
    this._lastHitAt = now;
    if (fresh){
      NH.Parts.flash(this.mats, 0xff5d78, 1.1);
      this.hitFlash = 0.08;
      NH.FX.ring(this.pos.clone(), '#8FE9FF', { to: 2.4, life: 0.22, from: 0.2, y: 0.12 });
      NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#ff5d78', 8, { speed: 2, up: 2, life: 0.4 });
      if (!silent) { NH.Audio.hurt(); NH.World.shake(0.09); NH.Util.vibrate(25); }
    }
    this.invuln = Math.max(this.invuln, 0.45);   /* 피격 직후 보호 프레임 */
    this.blink = 0;
    NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, 1.7, 0)), '-' + NH.Util.fmt(dmg), 'player');
    if (fromPos){
      /* 9-12차: 넉백 거리 줄이고 충돌 슬라이드로 밀어내기 — 장애물 끼임·떨림 방지 */
      const away = new THREE.Vector3(this.pos.x - fromPos.x, 0, this.pos.z - fromPos.z);
      if (away.lengthSq() < 1e-4) away.set(Math.sin(this.facing + Math.PI), 0, Math.cos(this.facing + Math.PI));
      away.normalize();
      const k = 0.24;
      NH.World.resolve(this.pos, this.radius, away.x * k, away.z * k);
      if (NH.World.blockedAt(Math.round(this.pos.x * 10) / 10, Math.round(this.pos.z * 10) / 10, this.radius)) NH.World.pushOut(this.pos, this.radius);
    }
    if (this.hp <= 0){
      this.die();
    }
  },

  die(){
    this.hp = 0;
    this.dead = true;
    this.deadAt = NH.Game.elapsed;
    this.deathCount++;
    this.model.setVisible(false);
    this.aura.material.opacity = 0; this.auraLight.intensity = 0;
    NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#bfe9ff', 24, { speed: 4, up: 4, life: 0.8 });
    NH.Audio.bagFull();
    NH.World.shake(0.3);
    NH.UI.showDeath();
  },

  revive(){
    this.dead = false;
    this.hp = this.maxHp;
    const inDungeon = !!(NH.Dungeon && NH.Dungeon.active);
    if (inDungeon) this.pos.set(NH.Dungeon.L.spawn.x, 0, NH.Dungeon.L.spawn.z);
    else this.pos.set(0, 0, 2.6);
    this.vel.set(0, 0, 0);
    this.rig.root.position.set(this.pos.x, this.pos.y || 0, this.pos.z);
    this.model.setVisible(true);
    this.invuln = 1.9;                 /* 부활 직후 보호 프레임 */
    this.blink = 0;
    this.returning = false;
    NH.FX.ring(this.pos.clone(), '#8FE9FF', { to: 5.5, life: 0.7, from: 0.3, y: 0.12 });
    NH.Enemies.resetAggro();
    NH.Audio.heal();
    NH.FX.ring(this.pos.clone(), '#5ff0c6', { to: 6, life: 0.6 });
    NH.UI.hideDeath();
    if (inDungeon) NH.Dungeon.respawnHero();
    NH.UI.toast(inDungeon ? '던전 입구에서 부활했습니다 (잃은 것 없음)' : '마을에서 부활했습니다 (잃은 것 없음)', 'good');
  },

  heal(v){
    this.hp = Math.min(this.maxHp, this.hp + v);
    NH.FX.floatText(this.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), '+' + Math.round(v), 'gain');
  },

  levelUpFx(){
    this.model.squash(-0.3);
    NH.FX.beam(this.pos.clone(), '#ffe066', { height: 16, life: 0.9, r0: 0.3, r1: 2.2 });
    NH.FX.ring(this.pos.clone(), '#ffd166', { to: 9, life: 0.7, from: 0.5 });
    NH.FX.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#ffe066', 40, { speed: 6, up: 7, life: 0.9 });
    NH.World.shake(0.22);
    NH.Util.vibrate([15, 30, 15]);
    /* 넉백 충격파 */
    for (const e of NH.Enemies.list){
      if (!e.alive) continue;
      const d = Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z);
      if (d < 6.5){
        const dir = new THREE.Vector3(e.pos.x - this.pos.x, 0, e.pos.z - this.pos.z).normalize();
        e.knock(dir, 4);
      }
    }
  }
};

/* ---------------- 채집 ---------------- */
/* 9-3차: 노드 종류/구역별 파편 색·모양·불티 */
NH.Gather = {
  _style(node){
    const k = node.kind;
    const zi = NH.World.zoneAt(node.x, node.z);
    const zm = (zi > 0 && NH_DATA.ZONE_MATS[zi]) || NH_DATA.ZONE_MATS[1];
    const tree = NH.World.isTreeKind(k);
    let wood = '#8a5a34', leaf = '#6fe0a0', spark = '#c99a6a', shape = tree ? 'leaf' : 'box';
    const st = {
      oak:    ['#8a5a34', '#63C98A', '#CBE8A6'],
      palm:   ['#a67f4a', '#4fbf7d', '#F4D35E'],
      pine:   ['#5b3d24', '#3d9463', '#9FE3B0'],
      tree:   ['#8a5a34', '#6fe0a0', '#c99a6a'],
      apple:  ['#8a5a34', '#63c98a', '#FF6B6B'],
      berry:  ['#4aa86e', '#3f9463', '#ff6b8a'],
      cherry: ['#9C6B7E', '#FF8FC4', '#FFD9EC'],
      willow: ['#5F6B78', '#8FD6C0', '#D8F3E6'],
      fossil: ['#6E6A63', '#8C8578', '#EFE6D2'],
      maple:  ['#3B2B2B', '#FF6B35', '#FFD166'],
      frost:  ['#7A8FA6', '#CFE9F7', '#EAF7FF'],
      star:   ['#2B2140', '#FFD166', '#FFE9A8']
    }[k];
    if (st){ wood = st[0]; leaf = st[1]; spark = st[2]; }
    if (k === 'rock'){
      wood = '#6b7490'; leaf = '#8b93ab'; spark = (zm && zm.rock === 'obsidian') ? '#8B5CF6' : (zm && zm.rock === 'ghost_moss') ? '#6EE7B7' : (zm && zm.rock === 'frost_crystal') ? '#BAE6FD' : (zm && zm.rock === 'abyss_crystal') ? '#A78BFA' : '#9aa7c7';
      shape = (zm && (zm.rock === 'frost_crystal' || zm.rock === 'abyss_crystal' || zm.rock === 'ghost_moss')) ? 'crystal' : 'box';
    }
    if (k === 'ore'){
      wood = '#565f7c'; leaf = (node.group.userData && node.group.userData.gemCol) || (zm && zm.ore === 'sulfur' ? '#FDE047' : zm && zm.ore === 'soul_shard' ? '#93C5FD' : '#7df9ff');
      spark = leaf; shape = 'crystal';
    }
    return { wood, leaf, spark, shape, tree, zm };
  },

  _fx(node, baseY){
    const S = this._style(node);
    const pos = new THREE.Vector3(node.x, baseY + (S.tree ? 1.0 : 0.9), node.z);
    /* 나무는 나뭇잎 + 껍질 파편, 돌·광석은 돌·수정 파편이 흩날린다 */
    NH.FX.spawnDebris(pos, S.wood, S.tree ? 4 : 5, { size: S.tree ? 0.9 : 1.1 });
    if (S.tree) NH.FX.spawnDebris(new THREE.Vector3(node.x, baseY + 1.8, node.z), S.leaf, 4, { size: 0.85, shape: 'leaf' });
    else NH.FX.spawnDebris(pos, S.leaf, 3, { size: 0.85, shape: S.shape });
    NH.FX.spawnSparks(pos, S.spark, S.tree ? 6 : 7, { speed: 2.4, up: 2, life: 0.35 });
    NH.World.shake(0.055);
    NH.Util.vibrate(15);
    /* 10차: 채집/벌목음 세분화 — 벌목·채광·약초 */
    if (node.kind === 'ore' || node.kind === 'rock') NH.Audio.chop('ore');
    else if (node.kind === 'berry') NH.Audio.chop('herb');
    else NH.Audio.chop('wood');
  },

  hit(node, opts){
    if (!node || !node.alive || node.state !== 'READY') return;
    node.hitsLeft--;
    node.wobble = 1;
    node.flash = 0.09;
    /* ?v=41: 피격 시 어둡게 눌리던 플래시 → 밝은 웜 하이라이트(원색 복귀 보장) */
    NH.Parts.flash(node.group.userData.mats, 0xFFE9B0, 0.55);
    const baseY = NH.World.getGroundHeight(node.x, node.z);
    this._fx(node, baseY);
    /* 9-7차: 7~8회 타격 — 매 타격 "4/8" 진행 피드백 + 2~3회마다 단계적 역성장 */
    const mx = node.maxHits || 1;
    const left = Math.max(0, node.hitsLeft);
    const frac = left / mx;
    const stage = frac > 0.66 ? 3 : frac > 0.33 ? 2 : 1;
    if (left > 0){
      node.hitScaleTarget = stage === 3 ? 1 : stage === 2 ? 0.88 : 0.74;
      /* 한 번에 눈에 띄게 줄고, 나머지는 월드 루프에서 부드럽게 이어준다 */
      if (node.hitScale == null) node.hitScale = 1;
      node.hitScale += (node.hitScaleTarget - node.hitScale) * 0.6;
      NH.World.applyHitScale(node);
      /* 9-10차(사용자 지시 · [#47191]): 머리 위 타격 횟수(5/8) 표시 제거
         — 단계적 역성장 축소 모션과 탄성 흔들림만으로 피드백한다. */
      if (stage < 3){
        /* 역성장 단계 진입 — 바스라지는 가루 */
        const st = this._style(node);
        NH.FX.spawnDebris(new THREE.Vector3(node.x, baseY + 1.1, node.z), st.wood, 4, { size: 0.75 });
        NH.FX.spawnSparks(new THREE.Vector3(node.x, baseY + 1.2, node.z), st.spark, 5, { speed: 2.2, up: 2.4, life: 0.34 });
      }
    } else {
      node.hitScaleTarget = 1;
    }

    /* 자원 드롭 (종류별) — 9-3차: 나무마다 고유 원목 · 구역마다 고유 재료 */
    const zi = NH.World.zoneAt(node.x, node.z);
    const zm = (zi > 0 && NH_DATA.ZONE_MATS[zi]) || NH_DATA.ZONE_MATS[1];
    const at = (y) => new THREE.Vector3(node.x, baseY + (y == null ? 1.0 : y), node.z);
    const drop = (t, v, y) => NH.Loot._add(t, at(y), v);
    const treeLog = NH_DATA.TREE_LOG ? NH_DATA.TREE_LOG[node.kind] : null;
    if (node.kind === 'apple'){
      const apples = node.fruits || [];
      const live = apples.filter(a => !a.userData.taken);
      if (live.length){
        const a = live[Math.floor(Math.random() * live.length)];
        a.userData.taken = true; a.visible = false;
        const wp = new THREE.Vector3(node.x, baseY + 2.2, node.z);
        a.getWorldPosition(wp);
        NH.Loot._add('apple', wp, 1);
      } else {
        NH.Loot._add('apple', new THREE.Vector3(node.x, baseY + 1.2, node.z), 1);
      }
      if (node.hitsLeft <= 0){
        const left = apples.filter(a => !a.userData.taken);
        left.forEach((a, i) => {
          a.userData.taken = true; a.visible = false;
          NH.Game.schedule(i * 0.07, () => NH.Loot._add('apple', new THREE.Vector3(node.x, baseY + 1.4, node.z), 1));
        });
        for (let i = 0; i < 2; i++) NH.Loot._add('wood', new THREE.Vector3(node.x, baseY + 1.1, node.z), 1);
      }
    } else if (node.kind === 'tree'){
      for (let i = 0; i < 2; i++) NH.Loot._add('wood', new THREE.Vector3(node.x, baseY + 1.0, node.z), 1);
      if (Math.random() < 0.18) NH.Loot._add('wild_herb', new THREE.Vector3(node.x, baseY + 0.7, node.z), 1);
    } else if (treeLog && node.kind !== 'palm'){
      /* 9-3차: 8종 특색 나무 — 각자의 고유 원목이 떨어진다 */
      const n = node.hitsLeft <= 0 ? 2 : 1;
      for (let i = 0; i < n; i++) drop(treeLog, 1, 1.0);
      if (Math.random() < 0.45) drop(treeLog, 1, 0.88);
      /* 구역 고유 재료: 들꽃 약초 · 유령 이끼 · 유황 · 서리 결정 · 심연 결정 */
      if (zm && zm.bark && Math.random() < 0.5) drop(zm.bark, 1, 0.72);
      if (zm && zm.extra && Math.random() < 0.22) drop(zm.extra[Math.floor(Math.random() * zm.extra.length)], 1, 0.74);
      if (node.hitsLeft <= 0){
        const st = this._style(node);
        NH.FX.spawnSparks(at(1.6), st.leaf, 10, { speed: 3, up: 3.4, life: 0.5 });
        NH.FX.spawnDebris(at(1.7), st.leaf, 7, { size: 0.9, shape: 'leaf' });
      }
    } else if (node.kind === 'pine'){
      /* 단단한 목재 + 송진 */
      NH.Loot._add('hardwood', new THREE.Vector3(node.x, baseY + 1.0, node.z), 1);
      if (Math.random() < 0.45) NH.Loot._add('pine_resin', new THREE.Vector3(node.x, baseY + 0.8, node.z), 1);
      if (Math.random() < 0.5) NH.Loot._add('wood', new THREE.Vector3(node.x, baseY + 0.9, node.z), 1);
    } else if (node.kind === 'palm'){
      const coconuts = (node.fruits || []).filter(f => !f.userData.taken);
      if (coconuts.length && (node.hitsLeft <= 0 || Math.random() < 0.6)){
        const c = coconuts[Math.floor(Math.random() * coconuts.length)];
        c.userData.taken = true; c.visible = false;
        const wp = new THREE.Vector3(node.x, baseY + 3.0, node.z);
        c.getWorldPosition(wp);
        NH.Loot._add('coconut', wp, 1);
      }
      NH.Loot._add('wood', new THREE.Vector3(node.x, baseY + 1.0, node.z), 1);
      drop('log_palm', 1, 0.95);
      if (node.hitsLeft <= 0){
        (node.fruits || []).forEach((c, i) => {
          if (c.userData.taken) return;
          c.userData.taken = true; c.visible = false;
          NH.Game.schedule(i * 0.08, () => NH.Loot._add('coconut', new THREE.Vector3(node.x, baseY + 2.6, node.z), 1));
        });
      }
    } else if (node.kind === 'berry'){
      const berries = (node.fruits || []).filter(f => !f.userData.taken);
      const n = node.hitsLeft <= 0 ? berries.length : Math.min(2, berries.length);
      for (let i = 0; i < n; i++){
        const b = berries[i];
        b.userData.taken = true; b.visible = false;
        NH.Game.schedule(i * 0.07, () => NH.Loot._add('berry', new THREE.Vector3(node.x, baseY + 0.6, node.z), 1));
      }
    } else if (node.kind === 'rock'){
      drop('stone', 1, 0.7);
      if (Math.random() < 0.35) drop('stone', 1, 0.55);
      /* 9-3차: 구역마다 다른 바위 재료 (유령 이끼·흑요석·만년빙·심연 결정) */
      if (zm && zm.rock && zm.rock !== 'stone' && Math.random() < 0.72) drop(zm.rock, 1, 0.62);
      else if (zm && zm.rock === 'stone' && Math.random() < 0.3) drop('stone', 1, 0.6);
      if (zm && zm.extra && Math.random() < 0.12) drop(zm.extra[Math.floor(Math.random() * zm.extra.length)], 1, 0.6);
      if (Math.random() < 0.14) drop('rusty_scrap', 1, 0.6);
    } else {
      drop('ore', 1, 0.9);
      if (Math.random() < 0.2) drop('stone', 1, 0.8);
      if (Math.random() < 0.12) drop('rusty_scrap', 1, 0.7);
      /* 9-3차: 구역 광맥 — 사파이어/루비 원석 · 영혼 파편 · 유황 */
      if (zm && zm.ore && Math.random() < 0.6) drop(zm.ore, 1, 0.85);
      else if (Math.random() < 0.16){
        const gems = ['gem_ruby', 'gem_sapphire', 'gem_emerald'];
        drop(gems[Math.floor(Math.random() * gems.length)], 1, 0.8);
      }
      if (Math.random() < 0.1 && node.group.userData && node.group.userData.gemCol !== undefined && zm && zm.extra) drop(zm.extra[0], 1, 0.78);
    }

    /* 도구 강영 보너스 드롭 (Lv.10 → 63%) */
    const tKind = NH.Hero.toolForNode ? NH.Hero.toolForNode(node.kind) : 'axe';
    if (Math.random() < NH.Progress.toolBonus(tKind)){
      const bonusMap = { tree: 'wood', apple: 'apple', pine: 'hardwood', palm: 'coconut', berry: 'berry', rock: 'stone', ore: 'ore' };
      let bt = bonusMap[node.kind] || (treeLog || 'stone');
      if (treeLog) bt = treeLog;
      NH.Game.schedule(0.12, () => NH.Loot._add(bt, new THREE.Vector3(node.x, baseY + 1.1, node.z), 1));
    }

    if (node.hitsLeft <= 0){
      /* READY → REGROWING: 그루터기부터 다시 자라남 */
      node.state = 'REGROWING';
      node.alive = false;
      node.growthProgress = 0;
      node.hitScale = 1; node.hitScaleTarget = 1;
      node.pulseT = 0;
      node.crystalsShown = false;
      if (node.fruits) for (const f of node.fruits) f.visible = false;
      if (node.group.userData.crystals) node.group.userData.crystals.visible = false;
      NH.World.syncNode(node, 0.016);
      NH.FX.ring(new THREE.Vector3(node.x, baseY + 0.08, node.z), '#7fe0a8', { to: 2.4, life: 0.4, from: 0.2 });
      const msg = node.kind === 'apple' ? '사과나무를 다 베었어요! 다시 자라는 중'
        : node.kind === 'pine' ? '소나무를 베었어요! 단단한 목재 획득'
        : node.kind === 'palm' ? '야자수를 베었어요! 코코넛 획득'
        : treeLog ? (NH_DATA.TREE_NAME[node.kind] || '나무') + '를 벌목했어요! ' + (NH_DATA.TREES.find(t => t.kind === node.kind) || {}).logName + ' 획득'
        : node.kind === 'tree' ? '나무를 다 베었어요! 다시 자라는 중'
        : node.kind === 'berry' ? '베리를 땄어요!'
        : node.kind === 'rock' ? '바위를 캐서 돌을 얻었어요'
        : '광석을 캐었어요! 다시 자라는 중';
      /* 11차 C: 채집 완료 토스트는 띄우지 않는다 (+1 플로팅 텍스트와 중복 → 시야 가림) */
      void msg;
    }
  },

  hitChest(c){
    if (!c.alive) return;
    c.hitsLeft--;
    c.wobble = 1;
    NH.Parts.flash(c.group.userData.mats || [], 0xffffff, 1.2);
    const baseY = NH.World.getGroundHeight(c.x, c.z);
    const pos = new THREE.Vector3(c.x, baseY + 0.6, c.z);
    NH.FX.spawnDebris(pos, c.kind === 'chest' ? '#a9773f' : '#c98b6b', 4);
    NH.Audio.chop('chest');
    NH.World.shake(0.05);
    NH.Util.vibrate(15);
    c.group.rotation.z = (Math.random() - 0.5) * 0.2;
    if (c.hitsLeft <= 0){
      c.alive = false;
      c.group.visible = false;
      c.respawnAt = NH.Game.elapsed + 60;
      NH.FX.spawnSparks(pos, '#ffd166', 20, { speed: 3.5, up: 4, life: 0.6 });
      NH.FX.spawnDebris(pos, '#a9773f', 8, { size: 1.2 });
      const drops = ['gold', 'gold', 'xp_gem', 'scroll_wpn', 'blueprint', 'elixir', 'stone_blue', 'stone'];
      const n = 3 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++){
        const t = drops[Math.floor(Math.random() * drops.length)];
        NH.Loot._add(t, pos.clone(), t === 'gold' ? 18 : undefined);
      }
      NH.UI.toast('🎁 보물 상자 개방!', 'gold');
    }
  }
};
