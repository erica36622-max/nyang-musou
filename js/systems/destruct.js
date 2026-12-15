/* ============================================================
 * 냥이 무쌍 · 9-4차 모험 & 상호작용 오브젝트
 *  1) CUTTABLE(꽃·관목) / SMASHABLE(항아리·나무상자·술통)
 *     - 공격으로 베거나 부수면 4~8개 잎/나무 파편이 흩날리고 3D 재료·골드 드롭
 *  2) 거대 보물상자 운반 — 머리 위에 올리고 운반 게이지(%), 마을 중앙에서 개봉
 *  3) 필드 보물상자 근접 개방 — 가까이 가면 뚜껑이 스르륵, 보상이 뿜어진다
 * ============================================================ */
window.NH = window.NH || {};

NH.Destruct = {
  cut: [],
  smash: [],
  giant: null,
  gaugeEl: null,
  lastSpawnWarn: 0,

  init(){
    this.cut = [];
    this.smash = [];
    this.giant = null;
    this.buildHud();
    const rand = NH.World._rng(91377);
    const BODY = NH_DATA.BODY || { prop: 1.35 };
    /* ---- 구역별 배치 ---- */
    for (const zi of NH_DATA.ZONES){
      for (let i = 0; i < 4; i++){
        const p = NH.World._zoneSpot(zi, rand, 0.16, 0.9, 2.0);
        if (p) this.place('cut', p.x, p.z, rand() < 0.5 ? 'flower' : 'shrub', Math.floor(rand() * 4), 1);
      }
      for (let i = 0; i < 2; i++){
        const p = NH.World._zoneSpot(zi, rand, 0.2, 0.86, 2.0);
        if (p) this.place('smash', p.x, p.z, ['jar', 'crate', 'barrel'][Math.floor(rand() * 3)], Math.floor(rand() * 3), BODY.prop);
      }
    }
    /* ---- 마을 외곽 ---- */
    for (let i = 0; i < 6; i++){
      const a = rand() * Math.PI * 2, rr = 21 + rand() * 10;
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
      if (NH.World.getGroundHeight(x, z) < NH.World.beach.waterY + 0.4) continue;
      if (NH.World.inFarmArea && NH.World.inFarmArea(x, z)) continue;
      if (NH.World.nearRoad(x, z, 2.6)) continue;
      if (NH.World.blockedAt(x, z, 1.4)) continue;
      if (this.tooClose(x, z, 3.2)) continue;
      if (i % 4 === 3) this.place('smash', x, z, ['jar', 'crate', 'barrel'][i % 3], i % 3, BODY.prop);
      else this.place('cut', x, z, i % 2 ? 'shrub' : 'flower', i % 4, 1);
    }
  },

  tooClose(x, z, d){
    for (const n of NH.World.nodes) if (Math.hypot(n.x - x, n.z - z) < d) return true;
    for (const c of NH.World.chests) if (Math.hypot(c.x - x, c.z - z) < d) return true;
    for (const a of this.cut) if (Math.hypot(a.x - x, a.z - z) < 1.6) return true;
    for (const a of this.smash) if (Math.hypot(a.x - x, a.z - z) < 1.6) return true;
    return false;
  },

  place(kind, x, z, type, variant, scale){
    let g = null;
    if (type === 'flower') g = NH.Props.flowerCluster(variant);
    else if (type === 'shrub') g = NH.Props.shrub(variant);
    else if (type === 'jar') g = NH.Props.jar(variant);
    else if (type === 'crate') g = NH.Props.crate(0.42 + (variant % 2) * 0.12);
    else g = NH.Props.barrel();
    if (!g) return null;
    g.position.set(x, NH.World.getGroundHeight(x, z), z);
    g.rotation.y = Math.random() * 6;
    /* 9-10차: 꽃·관목·항아리·통이 바닥의 점처럼 보이지 않게 1.8~1.9배 상향 */
    g.scale.setScalar((scale || 1) * (kind === 'cut' ? 2.6 : 2.0));
    if (NH.World.overworldGroup) NH.World.overworldGroup.add(g);
    else NH.World.scene.add(g);
    const obj = {
      kind, type, x, z, group: g, variant,
      alive: true, hitsLeft: g.userData.maxHits || 2, maxHits: g.userData.maxHits || 2,
      respawnAt: 0, wobble: 0, flash: 0, sway: Math.random() * 6,
      scale: g.scale.x, baseY: g.position.y
    };
    if (kind === 'cut') this.cut.push(obj); else this.smash.push(obj);
    return obj;
  },

  /* 주인공 근처의 베거나 부술 수 있는 소품 */
  nearest(pos, range){
    let best = null, bd = range * range;
    for (const list of [this.cut, this.smash]){
      for (const o of list){
        if (!o.alive) continue;
        const d = (o.x - pos.x) * (o.x - pos.x) + (o.z - pos.z) * (o.z - pos.z);
        if (d < bd){ bd = d; best = o; }
      }
    }
    return best;
  },

  hit(o){
    if (!o || !o.alive) return false;
    o.hitsLeft--;
    o.wobble = 1;
    o.flash = 0.09;
    NH.Parts.flash(o.group.userData.mats || [], 0xFFE9B0, 0.55);
    const baseY = NH.World.getGroundHeight(o.x, o.z);
    const leaf = (o.group.userData.leaf) || '#6FE0A0';
    const petal = (o.group.userData.petal) || '#FF8FC4';
    const chip = (o.group.userData.chip) || '#C98B6B';
    if (o.kind === 'cut'){
      /* 4~8개 잎/꽃잎이 흩날린다 */
      const n = 4 + Math.floor(Math.random() * 5);
      NH.FX.spawnDebris(new THREE.Vector3(o.x, baseY + 0.5, o.z), leaf, n, { size: 0.85, shape: 'leaf' });
      NH.FX.spawnDebris(new THREE.Vector3(o.x, baseY + 0.62, o.z), petal, 3 + Math.floor(Math.random() * 3), { size: 0.6, shape: 'leaf' });
      NH.FX.spawnSparks(new THREE.Vector3(o.x, baseY + 0.55, o.z), leaf, 6, { speed: 2.2, up: 2.4, life: 0.35 });
      NH.Audio.swing(1.12);
      /* 재료 드롭 */
      const zi = NH.World.zoneAt(o.x, o.z);
      const zm = (zi > 0 && NH_DATA.ZONE_MATS[zi]) || NH_DATA.ZONE_MATS[1];
      const at = new THREE.Vector3(o.x, baseY + 0.55, o.z);
      if (Math.random() < 0.5) NH.Loot._add('wild_herb', at, 1);
      if (Math.random() < 0.35) NH.Loot._add('berry', at, 1);
      if (zm && zm.bark && Math.random() < 0.3) NH.Loot._add(zm.bark, at, 1);
      if (Math.random() < 0.55) NH.Loot._add('gold', at, 3 + Math.floor(Math.random() * 5));
    } else {
      const n = 5 + Math.floor(Math.random() * 4);
      NH.FX.spawnDebris(new THREE.Vector3(o.x, baseY + 0.5, o.z), chip, n, { size: 1.0 });
      NH.FX.spawnSparks(new THREE.Vector3(o.x, baseY + 0.55, o.z), '#FFE066', 7, { speed: 2.4, up: 2.6, life: 0.35 });
      NH.Audio.smash();
      NH.World.shake(0.045);
      const at = new THREE.Vector3(o.x, baseY + 0.55, o.z);
      NH.Loot._add('gold', at, 8 + Math.floor(Math.random() * 10));
      if (Math.random() < 0.6) NH.Loot._add(Math.random() < 0.5 ? 'stone' : 'ore', at, 1);
      const zi = NH.World.zoneAt(o.x, o.z);
      const zm = (zi > 0 && NH_DATA.ZONE_MATS[zi]) || null;
      if (zm && Math.random() < 0.4) NH.Loot._add(zm.extra[Math.floor(Math.random() * zm.extra.length)], at, 1);
    }
    NH.Util.vibrate(12);
    if (o.hitsLeft <= 0){
      o.alive = false;
      o.group.visible = false;
      o.respawnAt = NH.Game.elapsed + 42 + Math.random() * 32;
      NH.FX.spawnDebris(new THREE.Vector3(o.x, baseY + 0.5, o.z), o.kind === 'cut' ? leaf : chip, 8, { size: 1.1 });
      NH.FX.ring(new THREE.Vector3(o.x, baseY + 0.08, o.z), o.kind === 'cut' ? leaf : '#FFE066', { to: 1.8, life: 0.35, from: 0.15 });
      if (Math.random() < 0.16){
        NH.UI.toast(o.kind === 'cut' ? '🌿 수풀을 베어 재료를 챙겼어요' : '🏺 항아리를 부숴 골드를 챙겼어요', 'good');
      }
    }
    return true;
  },

  /* ---------------- 거대 보물상자 ---------------- */
  onKill(e){
    if (!e) return;
    if (e.isBoss){
      this.spawnGiant(e.pos.x + 1.6, e.pos.z + 1.2);
    } else if (e.isElite && Math.random() < 0.34){
      this.spawnGiant(e.pos.x + 1.2, e.pos.z + 1.0);
    }
  },

  spawnGiant(x, z){
    if (this.giant && this.giant.state !== 'done') return this.giant;
    if (NH.World.zoneAt(x, z) === 0 || Math.hypot(x, z) < NH.World.SAFE_R + 1) return null;
    const g = NH.Props.treasureChest({ giant: true, scale: 1.0 });
    g.position.set(x, NH.World.getGroundHeight(x, z), z);
    g.rotation.y = Math.random() * 6;
    if (NH.World.overworldGroup) NH.World.overworldGroup.add(g);
    else NH.World.scene.add(g);
    this.giant = { group: g, x, z, state: 'idle', startDist: 0, pct: 0, t: 0, lift: 0 };
    NH.FX.ring(new THREE.Vector3(x, NH.World.getGroundHeight(x, z) + 0.1, z), '#FFC93C', { to: 4.4, life: 0.7, from: 0.3 });
    NH.FX.spawnSparks(new THREE.Vector3(x, NH.World.getGroundHeight(x, z) + 1.2, z), '#FFD166', 24, { speed: 4, up: 5, life: 0.7 });
    NH.UI.toast('💰 거대 보물상자 발견! 다가가면 머리 위로 척 올라가요', 'gold');
    return this.giant;
  },

  buildHud(){
    if (this.gaugeEl) return;
    const d = document.createElement('div');
    d.id = 'giantGauge';
    d.style.cssText = 'position:fixed;left:50%;top:172px;transform:translateX(-50%);z-index:45;pointer-events:none;' +
      'background:linear-gradient(180deg,#FFFDF7,#FEF3C7);border:2.5px solid #92400E;border-radius:14px;' +
      'box-shadow:0 4px 0 #B45309,0 8px 18px rgba(0,0,0,.25);padding:5px 10px 7px;min-width:186px;display:none;' +
      'font-family:Pretendard,system-ui,sans-serif;color:#5B3A15;';
    d.innerHTML =
      '<div style="display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:900;letter-spacing:-.2px">' +
      '<svg viewBox="0 0 24 24" width="16" height="16"><rect x="3.4" y="8.4" width="17.2" height="10.4" rx="2" fill="#C1854A" stroke="#090d16" stroke-width="2"/>' +
      '<path d="M3.4 9.4c0-2.6 3.8-4.4 8.6-4.4s8.6 1.8 8.6 4.4v1.2H3.4z" fill="#E0A657" stroke="#090d16" stroke-width="2"/>' +
      '<path d="M10.6 11.6h2.8v4.4h-2.8z" fill="#FBBF24" stroke="#090d16" stroke-width="1.6"/></svg>' +
      '<span>거대 보물상자 운반</span><b id="giantPct" style="margin-left:auto;color:#B45309">0%</b></div>' +
      '<div style="height:7px;background:#FDE68A;border:1.5px solid #B45309;border-radius:5px;overflow:hidden;margin-top:4px">' +
      '<div id="giantFill" style="height:100%;width:0%;background:linear-gradient(90deg,#D97706,#FBBF24);transition:width .12s linear"></div></div>';
    document.body.appendChild(d);
    this.gaugeEl = d;
  },

  setGauge(pct){
    if (!this.gaugeEl) return;
    if (pct == null){
      this.gaugeEl.style.display = 'none';
      return;
    }
    this.gaugeEl.style.display = 'block';
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    const pe = this.gaugeEl.querySelector('#giantPct');
    const fi = this.gaugeEl.querySelector('#giantFill');
    if (pe) pe.textContent = p + '%';
    if (fi) fi.style.width = p + '%';
  },

  updateGiant(dt, elapsed){
    const g = this.giant, hero = NH.Hero;
    if (!g) { if (this.gaugeEl && this.gaugeEl.style.display === 'block') this.setGauge(null); return; }
    if (g.state === 'done') return;
    const centerD = Math.hypot(hero.pos.x, hero.pos.z);
    if (g.state === 'idle'){
      /* 반짝임 + 근접 시 머리 위로 */
      const d = Math.hypot(hero.pos.x - g.x, hero.pos.z - g.z);
      if (g.group){
        g.group.userData.glow.material.opacity = 0.3 + Math.abs(Math.sin(elapsed * 2.6)) * 0.22;
        if (Math.sin(elapsed * 4.4) > 0.94) NH.FX.spawnSparks(new THREE.Vector3(g.x, g.group.position.y + 1.1, g.z), '#FFE066', 2, { speed: 1.4, up: 2.2, life: 0.5 });
      }
      if (d < 3.8 && !hero.dead && NH.Game.started){
        g.state = 'carry';
        g.startDist = Math.max(7, Math.hypot(hero.pos.x, hero.pos.z));
        g.pct = 0;
        g.t = 0;
        NH.FX.ring(new THREE.Vector3(g.x, g.group.position.y + 0.1, g.z), '#FFD166', { to: 4, life: 0.5, from: 0.3 });
        NH.Audio.coin(1.1);
        NH.UI.toast('머리 위로 척! 마을 중앙까지 운반해 개봉하세요', 'gold');
        this.setGauge(0);
      }
      return;
    }
    if (g.state === 'carry'){
      if (!hero || hero.dead){
        g.state = 'dropped';
        g.pct = Math.max(20, g.pct);
        this.setGauge(null);
        if (g.group){ g.group.position.set(hero.pos.x, NH.World.getGroundHeight(hero.pos.x, hero.pos.z), hero.pos.z); g.x = hero.pos.x; g.z = hero.pos.z; }
        NH.UI.toast('쓰러져서 보물상자를 내려놨어요. 다시 다가가세요', 'warn');
        g.state = 'idle';
        return;
      }
      /* 머리 위 높이 + 살짝 흔들림 */
      g.t += dt;
      const headY = (hero.pos.y || 0) + 3.25 + Math.sin(g.t * 3.4) * 0.09;
      g.group.position.set(hero.pos.x, headY, hero.pos.z);
      g.group.rotation.y = hero.facing;
      g.group.rotation.z = Math.sin(g.t * 2.2) * 0.04;
      /* 운반 진행률: 픽업 지점 대비 마을 중앙 접근도 */
      const d0 = Math.hypot(hero.pos.x, hero.pos.z);
      g.pct = Math.max(g.pct, Math.min(100, 100 * (1 - d0 / g.startDist)));
      this.setGauge(g.pct);
      if (Math.random() < dt * 1.6) NH.FX.spawnSparks(new THREE.Vector3(hero.pos.x, headY - 0.4, hero.pos.z), '#FFE066', 1, { speed: 0.6, up: 1.2, life: 0.45 });
      if (centerD < 6.6 || g.pct >= 100){
        this.openGiant();
      }
      return;
    }
  },

  openGiant(){
    const g = this.giant, hero = NH.Hero;
    if (!g) return;
    g.state = 'done';
    this.setGauge(null);
    const pos = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.2, hero.pos.z);
    /* 뚜껑 열림 연출 후 보상 폭발 */
    const grp = g.group;
    const startPos = grp.position.clone();
    let t = 0;
    const dur = 0.45;
    const lidStep = (dt) => {
      t += dt;
      const k = Math.min(1, t / dur);
      if (grp.userData && grp.userData.lid) grp.userData.lid.rotation.x = -1.9 * k;
      grp.position.y = startPos.y + Math.sin(k * Math.PI) * 0.5;
      if (k >= 1 && !g.burstDone){
        g.burstDone = true;
        g.burstT = 0.3;
      }
      if (g.burstT != null){
        g.burstT -= dt;
        if (g.burstT <= 0){ g.burstT = null; this.burstGiant(startPos); }
      }
    };
    g.lidAnim = lidStep;
    NH.FX.beam(pos, '#FFD166', { height: 16, life: 1.1, r0: 0.6, r1: 3 });
    NH.FX.ring(pos, '#FFD166', { to: 12, life: 0.9, from: 0.4 });
    NH.FX.spawnSparks(pos, '#FFE066', 48, { speed: 7, up: 8, life: 1.1 });
    NH.Audio.levelUp();
    NH.World.shake(0.32);
  },

  burstGiant(at){
    const g = this.giant;
    if (!g) return;
    const base = new THREE.Vector3(at.x, NH.World.getGroundHeight(at.x, at.z) + 1.2, at.z);
    const gold = Math.round(900 * (NH.Progress.goldMul ? NH.Progress.goldMul() : 1));
    NH.Progress.addGold(gold);
    NH.Progress.addGems(12);
    const types = ['gem_ruby', 'gem_sapphire', 'rune_tablet', 'blueprint', 'scroll_wpn', 'ancient_gold_pile', 'iron_ingot', 'log_star'];
    for (let i = 0; i < 10; i++){
      const t = i < 6 ? types[Math.floor(Math.random() * types.length)] : 'gold';
      NH.Game.schedule(i * 0.05, () => NH.Loot._add(t, base.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.4, (Math.random() - 0.5) * 1.4)), t === 'gold' ? 22 : undefined));
    }
    NH.FX.spawnSparks(base, '#FFD166', 40, { speed: 6, up: 7, life: 0.9 });
    NH.FX.ring(base, '#FFFFFF', { to: 7, life: 0.6, from: 0.3 });
    NH.UI.toast('🎉 거대 보물상자 개봉! 골드 +' + NH.Util.fmt(gold) + ' · 보석 +12', 'gold');
    NH.UI.floatGain([{ text: '+' + NH.Util.fmt(gold) + ' 골드', color: '#FFD166' }, { text: '보석 +12', color: '#7DE3FF' }],
      base.clone().add(new THREE.Vector3(0, 1.4, 0)));
    NH.Audio.settle();
    NH.UI.updateWallet();
    if (g.group && g.group.parent) g.group.parent.remove(g.group);
    g.lidAnim = null;
    this.giant = null;
    NH.Progress.save();
  },

  /* ---------------- 매 프레임 ---------------- */
  update(dt, elapsed){
    const hero = NH.Hero;
    /* 소품 흔들림·플래시·리스폰 */
    for (const list of [this.cut, this.smash]){
      for (const o of list){
        if (o.flash > 0){
          o.flash -= dt;
          if (o.flash <= 0) NH.Parts.unflash(o.group.userData.mats || []);
        }
        if (o.wobble > 0){
          o.wobble = Math.max(0, o.wobble - dt * 3.2);
          const k = o.wobble;
          o.group.rotation.z = Math.sin(k * 30) * 0.16 * k;
          o.group.rotation.x = Math.cos(k * 22) * 0.1 * k;
          if (o.wobble === 0){ o.group.rotation.z = 0; o.group.rotation.x = 0; }
        } else if (o.alive && o.kind === 'cut'){
          /* 바람에 살랑 */
          o.group.rotation.z = Math.sin(elapsed * 1.4 + o.sway) * 0.045;
        }
        if (!o.alive && o.respawnAt > 0 && elapsed >= o.respawnAt){
          o.alive = true;
          o.hitsLeft = o.maxHits;
          o.respawnAt = 0;
          o.group.visible = true;
          o.group.scale.setScalar(0.01);
          o.popT = 0;
          const gy = NH.World.getGroundHeight(o.x, o.z);
          NH.FX.spawnSparks(new THREE.Vector3(o.x, gy + 0.4, o.z), o.kind === 'cut' ? '#8CE6A8' : '#FFE066', 5, { speed: 1.6, up: 2, life: 0.4 });
        }
        if (o.popT != null){
          o.popT += dt;
          const k = Math.min(1, o.popT / 0.4);
          const e = 1 + 1.70158 * Math.pow(k - 1, 3) + 2.70158 * Math.pow(k - 1, 2);
          o.group.scale.setScalar(Math.max(0.01, e * o.scale));
          if (k >= 1){ o.group.scale.setScalar(o.scale); o.popT = null; }
        }
      }
    }
    /* 필드 보물상자 근접 개방 */
    if (NH.World.chests){
      for (const c of NH.World.chests){
        const ud = c.group && c.group.userData;
        if (!ud || !ud.lid) continue;
        if (ud.lidTarget == null) ud.lidTarget = 0;
        ud.lidOpen = (ud.lidOpen || 0) + ((ud.lidTarget || 0) - (ud.lidOpen || 0)) * Math.min(1, dt * 9);
        ud.lid.rotation.x = -1.85 * ud.lidOpen;
        if (!c.alive || !hero || hero.dead || !NH.Game.started) continue;
        if (!c.looted && c.kind === 'chest'){
          const d = Math.hypot(hero.pos.x - c.x, hero.pos.z - c.z);
          if (d < 3.4){
            c.looted = true;
            c.alive = false;
            c.respawnAt = elapsed + 45;
            ud.lidTarget = 1;
            this.openFieldChest(c);
          }
        }
        if (c.looted && elapsed > (c.openT || 0) + 1.4) ud.lidTarget = 0;
      }
    }
    this.updateGiant(dt, elapsed);
    if (this.giant && this.giant.lidAnim){
      this.giant.lidAnim(dt);
    }
  },

  openFieldChest(c){
    c.openT = NH.Game.elapsed;
    const gy = NH.World.getGroundHeight(c.x, c.z);
    const at = new THREE.Vector3(c.x, gy + 1.0, c.z);
    NH.FX.spawnSparks(at, '#FFD166', 26, { speed: 4.2, up: 5.2, life: 0.75 });
    NH.FX.ring(new THREE.Vector3(c.x, gy + 0.1, c.z), '#FFD166', { to: 4.2, life: 0.6, from: 0.3 });
    NH.FX.spawnDebris(at, '#C1854A', 6, { size: 0.9 });
    const drops = ['gold', 'gold', 'gem_sapphire', 'scroll_wpn', 'blueprint', 'elixir', 'iron_ingot', 'log_willow'];
    for (let i = 0; i < 4 + Math.floor(Math.random() * 2); i++){
      const t = drops[Math.floor(Math.random() * drops.length)];
      NH.Loot._add(t, at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.2, (Math.random() - 0.5) * 0.8)), t === 'gold' ? 16 : undefined);
    }
    NH.Audio.coin(1.12);
    if (!this.lastOpenToast || NH.Game.elapsed - this.lastOpenToast > 4){
      this.lastOpenToast = NH.Game.elapsed;
      NH.UI.toast('보물상자가 스르륵 열렸어요!', 'gold');
    }
    /* 상자 안 금화는 잠시 보이게 */
    const ud = c.group.userData;
    if (ud.innerCoins) for (const m of ud.innerCoins) m.visible = false;
  },

  /* 리스폰 시 빈 상자 복구 (World가 alive=true 로 되돌릴 때) */
  onChestRespawn(c){
    c.looted = false;
    const ud = c.group && c.group.userData;
    if (ud){
      ud.lidTarget = 0;
      if (ud.innerCoins) for (const m of ud.innerCoins) m.visible = true;
    }
  },

  reset(){
    for (const list of [this.cut, this.smash]){
      for (const o of list){ if (o.group && o.group.parent) o.group.parent.remove(o.group); }
    }
    this.cut = []; this.smash = [];
    if (this.giant && this.giant.group && this.giant.group.parent) this.giant.group.parent.remove(this.giant.group);
    this.giant = null;
    this.setGauge(null);
  }
};
