/* ============================================================
 * 냥이 무쌍 · 11차 배치 E (?v=36) · 시스템 레이어
 *  1) 62절 사다리 등반 (목재 사다리 · 자동 오름/내림 모션)
 *  2) 40절 미로 관문 수호 정예 → 봉인 덩굴 해제 연출 + 샛길 보물
 *  3) 58절 별빛 수련탑 (무한 층 · 제한시간 60초 · 층별 보상 · 최고층 세이브)
 *  4) 55·61절 최종 보스 3페이즈 (십자 장판 · 돌진 · 소환 / 충격파 · 도넛 · 추적 장판)
 *  5) 저사양 GPU(소프트웨어 렌더러) 입자 수 자동 감축
 *  6) 고지대 보상(보물상자·황금 발바닥·전망대) 상호작용
 * ============================================================ */
window.NH = window.NH || {};

NH.P936 = {
  version: 36,
  climbState: null,
  lowGpu: false,
  _chip: null,
  tower: {
    active: false, floor: 0, timer: 0, max: 60,
    saved: null, savedBounds: null, mobs: [], group: null,
    phase: 'idle', clearT: 0, entry: { x: 0, z: 388.6 }
  },

  /* ---------------- 저장 상태 ---------------- */
  st(){
    const s = NH.Progress && NH.Progress.state;
    if (!s) return { best: 0, floor: 1, shards: 0, seals: {}, rewards: {}, climbs: 0, runs: 0 };
    if (!s.b36 || typeof s.b36 !== 'object') s.b36 = {};
    const b = s.b36;
    if (typeof b.best !== 'number') b.best = 0;
    if (typeof b.floor !== 'number') b.floor = 1;
    if (typeof b.shards !== 'number') b.shards = 0;
    if (!b.seals || typeof b.seals !== 'object') b.seals = {};
    if (!b.rewards || typeof b.rewards !== 'object') b.rewards = {};
    if (typeof b.climbs !== 'number') b.climbs = 0;
    if (typeof b.runs !== 'number') b.runs = 0;
    return b;
  },
  save(){ try { NH.Progress.save('b36'); } catch (e){} },

  /* ============================================================
   * 초기화
   * ============================================================ */
  init(){
    this.st();
    try { this.detectGpu(); } catch (e){}
    try { this.patchFx(); } catch (e){}
    try { this.restoreWorld(); } catch (e){ console.warn('b36 restore', e); }
    try { this.spawnGuardians(); } catch (e){ console.warn('b36 guardian', e); }
    try { this.hookCtx(); } catch (e){ console.warn('b36 ctx', e); }
    try { this.hookBoss(); } catch (e){ console.warn('b36 boss', e); }
    try { this.hookModal(); } catch (e){ console.warn('b36 modal', e); }
    this.buildChip();
  },

  /* 저사양(소프트웨어) GPU면 스파크 수를 줄여 WebGL 컨텍스트 유실을 막는다 */
  detectGpu(){
    let name = '';
    try {
      const r = NH.World && NH.World.renderer;
      const gl = r && r.getContext ? r.getContext() : null;
      if (gl){
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        name = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
      }
    } catch (e){}
    this.gpuName = name;
    this.lowGpu = /swiftshader|software|llvmpipe|basic render/i.test(name);
  },
  patchFx(){
    if (!NH.FX || NH.FX._b36 || !NH.FX.spawnSparks) return;
    NH.FX._b36 = true;
    const orig = NH.FX.spawnSparks.bind(NH.FX);
    NH.FX.spawnSparks = function(at, color, count, opts){
      let n = count || 0;
      if (NH.P936.lowGpu) n = Math.max(2, Math.round(n * 0.55));
      return orig(at, color, n, opts);
    };
    const origDeb = NH.FX.spawnDebris ? NH.FX.spawnDebris.bind(NH.FX) : null;
    if (origDeb){
      NH.FX.spawnDebris = function(at, color, count, opts){
        let n = count || 0;
        if (NH.P936.lowGpu) n = Math.max(1, Math.round(n * 0.6));
        return origDeb(at, color, n, opts);
      };
    }
  },

  /* 저장된 봉인 해제 · 보상 수령 상태를 월드에 반영 */
  restoreWorld(){
    const b = this.st();
    const V = NH.V36;
    if (!V) return;
    for (const m of V.mazes){
      if (b.seals[m.zone]) this.breakSeal(m, true);
    }
    for (const r of V.rewards){
      if (b.rewards[r.id]) this.hideReward(r);
    }
  },

  hideReward(r){
    r.taken = true;
    try {
      if (r.group && r.group.parent) r.group.parent.remove(r.group);
      if (r.node && r.node.group && r.node.group.parent) r.node.group.parent.remove(r.node.group);
    } catch (e){}
  },

  /* 수호 정예 몬스터 스폰 */
  spawnGuardians(){
    const V = NH.V36;
    if (!V || !NH.Enemies || !NH_DATA.MONSTER_ROSTER) return 0;
    const b = this.st();
    let n = 0;
    for (const m of V.mazes){
      if (b.seals[m.zone] || m.broken) continue;
      if (!m.guardian) continue;
      let pool = NH_DATA.MONSTER_ROSTER.filter(x => x.zone === m.zone);
      if (!pool.length) pool = NH_DATA.MONSTER_ROSTER.slice();
      pool.sort((p, q) => (q.hp || 0) - (p.hp || 0));
      const def = pool[0];
      if (!def) continue;
      let e = null;
      try { e = NH.Enemies.spawnAt(def.id, m.guardian.x, m.guardian.z, false, true); } catch (err){}
      if (!e) continue;
      e.tag = 'mazeGuardian';
      e.mazeZone = m.zone;
      e.maxHp = Math.round(e.maxHp * 2.4);
      e.hp = e.maxHp;
      e.dmg = Math.round(e.dmg * 1.15);
      e.lv = Math.max(e.lv || 1, (NH.Progress.state.level || 1) + 3);
      e.name36 = '봉인 수호 · ' + S_SEC(m.zone);
      m.guardianRef = e;
      /* 발치 표식 */
      try {
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.28, 28),
          new THREE.MeshBasicMaterial({ color: '#FFD166', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(m.guardian.x, NH.World.getGroundHeight(m.guardian.x, m.guardian.z) + 0.07, m.guardian.z);
        ring.userData.noOutline = true;
        NH.World.scene.add(ring);
        e.mazeRing = ring;
        m.guardianRing = ring;
      } catch (err){}
      n++;
    }
    return n;
  },

  /* ============================================================
   * 1) 사다리 등반
   * ============================================================ */
  nearLadder(){
    const h = NH.Hero;
    if (!h) return null;
    const V = NH.V36;
    if (!V) return null;
    let best = null, bd = 9e9;
    for (const L of V.ladders){
      const db = Math.hypot(h.pos.x - L.bottom.x, h.pos.z - L.bottom.z);
      if (db < 2.4 && db < bd){ bd = db; best = { L, dir: 'up' }; }
      const dt2 = Math.hypot(h.pos.x - L.top.x, h.pos.z - L.top.z);
      if (dt2 < 2.1 && dt2 < bd){ bd = dt2; best = { L, dir: 'down' }; }
    }
    return best;
  },

  climb(L, dir){
    const h = NH.Hero;
    if (this.climbState || !h || h.dead) return false;
    const from = dir === 'up'
      ? { x: L.bottom.x, z: L.bottom.z, y: L.bottom.y }
      : { x: L.top.x, z: L.top.z, y: L.top.y };
    const to = dir === 'up'
      ? { x: L.top.x, z: L.top.z, y: L.top.y }
      : { x: L.bottom.x, z: L.bottom.z, y: L.bottom.y };
    const dist = Math.hypot(to.x - from.x, to.z - from.z) + Math.abs(to.y - from.y);
    this.climbState = { t: 0, dur: Math.max(0.7, Math.min(1.5, dist * 0.34)), from, to, L, dir, dust: 0 };
    NH.Input.locked = true;
    h.vel.set(0, 0, 0);
    h.pos.x = from.x; h.pos.z = from.z;
    const ang = Math.atan2(-L.dirX, -L.dirZ);
    h.facing = ang; h.targetFacing = ang;
    if (h.rig) h.rig.root.rotation.y = ang;
    try { NH.Audio.ui(); } catch (e){}
    try { NH.Util.vibrate(10); } catch (e){}
    try {
      NH.FX.spawnSparks(new THREE.Vector3(from.x, (from.y || 0) + 0.4, from.z), '#E9D6B4', 8, { speed: 1.6, up: 2.2, life: 0.4 });
    } catch (e){}
    return true;
  },

  updateClimb(dt){
    const c = this.climbState;
    if (!c) return;
    const h = NH.Hero;
    if (!h){ this.climbState = null; NH.Input.locked = false; return; }
    c.t += dt;
    const k = Math.min(1, c.t / c.dur);
    const e = k * k * (3 - 2 * k);
    const nx = NH.Util.lerp(c.from.x, c.to.x, e);
    const nz = NH.Util.lerp(c.from.z, c.to.z, e);
    const ny = NH.Util.lerp(c.from.y, c.to.y, e) + Math.sin(k * Math.PI) * 0.22;
    h.pos.x = nx; h.pos.z = nz; h.pos.y = ny;
    h.vel.set(0, 0, 0);
    if (h.rig && h.rig.root) h.rig.root.position.set(nx, ny, nz);
    c.dust -= dt;
    if (c.dust <= 0){
      c.dust = 0.14;
      try { NH.FX.spawnSparks(new THREE.Vector3(nx, ny + 0.35, nz), '#DCC8A6', 3, { speed: 0.8, up: 1.4, life: 0.3 }); } catch (err){}
    }
    if (k >= 1){
      h.pos.x = c.to.x; h.pos.z = c.to.z;
      h.pos.y = NH.World.getGroundHeight(c.to.x, c.to.z);
      if (h.rig && h.rig.root) h.rig.root.position.set(h.pos.x, h.pos.y, h.pos.z);
      this.climbState = null;
      NH.Input.locked = false;
      const b = this.st();
      b.climbs = (b.climbs || 0) + 1;
      this.save();
      try {
        NH.FX.ring(new THREE.Vector3(h.pos.x, h.pos.y + 0.06, h.pos.z), '#FFE9B0', { to: 2.4, life: 0.45, from: 0.2 });
      } catch (err){}
    }
  },

  /* ============================================================
   * 2) 미로 관문 봉인 해제
   * ============================================================ */
  breakSeal(m, silent){
    if (!m || m.broken) return false;
    m.broken = true;
    const b = this.st();
    b.seals[m.zone] = 1;
    /* 충돌 세그먼트 제거 */
    if (m.seal && m.seal.seg){
      const i = NH.World.segs.indexOf(m.seal.seg);
      if (i >= 0) NH.World.segs.splice(i, 1);
    }
    if (m.seal && m.seal.group){
      const gr = m.seal.group;
      /* 타 버리며 사라지는 연출 */
      let k = 0;
      const fade = () => {
        k += 1;
        gr.traverse(o => {
          if (o.isMesh && o.material){
            o.material = o.material.clone ? o.material.clone() : o.material;
            o.material.transparent = true;
            o.material.opacity = Math.max(0, 1 - k / 6);
          }
        });
        gr.position.y -= 0.12;
        if (k < 6) NH.Game.schedule(0.09, fade);
        else if (gr.parent) gr.parent.remove(gr);
      };
      if (silent){ if (gr.parent) gr.parent.remove(gr); }
      else {
        try {
          NH.FX.spawnSparks(new THREE.Vector3(m.cx, NH.World.getGroundHeight(m.cx, m.cz) + 1.0, m.cz), '#FFB05C', 18, { speed: 3.4, up: 4, life: 0.7 });
          NH.FX.ring(new THREE.Vector3(m.cx, NH.World.getGroundHeight(m.cx, m.cz) + 0.08, m.cz), '#FFD166', { to: 7.5, life: 0.7, from: 0.4 });
          NH.World.shake(0.18);
        } catch (e){}
        NH.Game.schedule(0.06, fade);
      }
    }
    /* 발치 표식 제거 */
    if (m.guardianRing && m.guardianRing.parent){
      const r = m.guardianRing;
      m.guardianRing = null;
      r.parent.remove(r);
    }
    if (!silent){
      NH.UI.toast('🌸 ' + m.zone + '구역 관문의 봉인이 풀렸습니다 · 샛길 보물방 개방', 'gold');
      try { NH.Audio.fanfare('levelup'); } catch (e){}
    }
    this.save();
    return true;
  },

  /* ============================================================
   * 3) 고지대 보상
   * ============================================================ */
  useReward(r){
    if (!r || r.taken) return;
    const b = this.st();
    const P = NH.Progress.state;
    const pos = new THREE.Vector3(r.x, NH.World.getGroundHeight(r.x, r.z) + 0.7, r.z);
    if (r.kind === 'lookout'){
      NH.UI.toast('🔭 전망대 · 주변 지도를 펼칩니다', 'good');
      try { NH.UI.openWorldMap(); } catch (e){}
      return;
    }
    if (r.kind === 'relic'){
      const gold = 900 + (P.level || 1) * 60;
      const gems = 18;
      NH.Progress.addGold(gold);
      NH.Progress.addGems(gems);
      P.counters.boss = P.counters.boss;
      b.rewards[r.id] = 1;
      r.taken = true;
      try {
        if (r.group && r.group.parent) r.group.parent.remove(r.group);
        NH.FX.beam(pos, '#FFD166', { height: 14, life: 1.0, r0: 0.3, r1: 1.6, opacity: 0.4 });
        NH.FX.ring(new THREE.Vector3(r.x, pos.y - 0.6, r.z), '#FFD166', { to: 6.5, life: 0.8, from: 0.3 });
        NH.FX.spawnSparks(pos, '#FFE9A8', 22, { speed: 4, up: 5, life: 0.8 });
      } catch (e){}
      NH.UI.toast('🐾 황금 발바닥 유물 획득 · 골드 +' + NH.Util.fmt(gold) + ' · 보석 +' + gems, 'gold');
      try { NH.UI.updateWallet(); } catch (e){}
      this.save();
      return;
    }
    /* 보물상자 */
    b.rewards[r.id] = 1;
    r.taken = true;
    const gold = 420 + (P.level || 1) * 34;
    NH.Progress.addGold(gold);
    NH.Progress.addGems(6);
    try {
      const g = r.group;
      if (g && g.userData && g.userData.pivot) g.userData.pivot.rotation.x = -1.5;
      NH.FX.spawnSparks(pos, '#FFE066', 18, { speed: 3.2, up: 4.4, life: 0.7 });
      NH.FX.ring(new THREE.Vector3(r.x, pos.y - 0.6, r.z), '#FFE066', { to: 4.6, life: 0.6, from: 0.2 });
      NH.Game.schedule(0.5, () => { if (g && g.parent) g.parent.remove(g); });
    } catch (e){}
    NH.UI.toast('🎁 고지대 보물상자 · 골드 +' + NH.Util.fmt(gold) + ' · 보석 +6', 'gold');
    try { NH.UI.updateWallet(); } catch (e){}
    this.save();
  },

  /* ============================================================
   * 4) 별빛 수련탑
   * ============================================================ */
  openTowerUI(){
    const b = this.st();
    const st = NH.Progress.state;
    const html = '<div class="tower-wrap">' +
      '<div class="tower-head"><span class="tw-ico">🗼</span><div><h2 style="text-align:left;margin:0">별빛 수련탑</h2>' +
      '<span class="tw-sub">무한 층 · 층당 60초 · 5층마다 수호자</span></div></div>' +
      '<div class="tower-stats">' +
      '<div class="ts"><b>' + (b.best || 0) + '</b><span>최고 층</span></div>' +
      '<div class="ts"><b>' + NH.Util.fmt(b.shards || 0) + '</b><span>별빛 조각</span></div>' +
      '<div class="ts"><b>Lv.' + (st.level || 1) + '</b><span>현재 레벨</span></div>' +
      '</div>' +
      '<div class="tower-note">1층부터 이어서 도전합니다. 층을 오를수록 적이 강해지고 보상도 커집니다.<br>' +
      '클리어 최고 층수와 별빛 조각은 저장됩니다.</div>' +
      '<button class="big-btn" data-act="twStart">도전 시작 · 1층</button>' +
      '<button class="mini-btn" style="width:100%;margin-top:8px" data-act="twExch">별빛 조각 10개 → 장신구 뽑기</button>' +
      '</div>';
    NH.UI.openModal(html, '별빛 수련탑');
    try { NH.Audio.ui(); } catch (e){}
  },

  towerMobPool(floor){
    const zone = Math.max(1, Math.min(6, Math.ceil(floor / 5)));
    let pool = (NH_DATA.MONSTER_ROSTER || []).filter(m => m.zone === zone && !m.signature);
    if (!pool.length) pool = (NH_DATA.MONSTER_ROSTER || []).filter(m => m.zone === zone);
    if (!pool.length) pool = (NH_DATA.MONSTER_ROSTER || []).slice(0, 3);
    return pool;
  },

  enterTower(){
    if (this.tower.active) return false;
    if (NH.Dungeon && NH.Dungeon.active) return false;
    const V = NH.V36;
    if (!V || !V.tower.built) return false;
    const h = NH.Hero;
    if (!h || h.dead) return false;
    const T = this.tower;
    T.saved = { x: h.pos.x, z: h.pos.z };
    T.savedBounds = JSON.parse(JSON.stringify(NH.World.bounds));
    V.tower.active = true;
    T.active = true;
    T.phase = 'fight';
    T.floor = 1;
    const C = V.tower;
    /* 하늘 섬 반경 안에서만 움직이도록 경계 확장 */
    NH.World.bounds = { minX: C.x - 26, maxX: C.x + 26, minZ: C.z - 26, maxZ: C.z + 26 };
    C.group.visible = true;
    h.pos.set(T.entry.x, C.y, T.entry.z);
    h.rig.root.position.set(h.pos.x, h.pos.y, h.pos.z);
    h.vel.set(0, 0, 0);
    h.swimming = false; h.returning = false;
    h.invuln = Math.max(h.invuln || 0, 1.0);
    this.snapCamera();
    try {
      NH.FX.ring(new THREE.Vector3(h.pos.x, h.pos.y + 0.08, h.pos.z), '#C4B5FD', { to: 7, life: 0.8, from: 0.3 });
      NH.FX.beam(h.pos.clone(), '#C4B5FD', { height: 12, life: 0.8, r0: 0.3, r1: 1.8, opacity: 0.35 });
      NH.Audio.teleport();
    } catch (e){}
    NH.UI.toast('🗼 별빛 수련탑 입장 · 1층 시작', 'good');
    this.startFloor(1);
    this.save();
    return true;
  },

  startFloor(n){
    const T = this.tower;
    const V = NH.V36;
    if (!T.active || !V) return;
    T.floor = n;
    T.timer = T.max;
    T.phase = 'fight';
    T.clearT = 0;
    this.clearTowerMobs();
    const C = V.tower;
    const bossFloor = n % 5 === 0;
    const pool = this.towerMobPool(n);
    const hpMul = 1 + 0.18 * (n - 1);
    const dmgMul = 1 + 0.10 * (n - 1);
    const count = bossFloor ? 1 : Math.min(8, 3 + Math.floor(n / 2));
    const mobs = [];
    for (let i = 0; i < count; i++){
      const a = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
      const rr = bossFloor ? 3.4 : 4.2 + Math.random() * 2.4;
      const x = C.x + Math.cos(a) * rr, z = C.z + Math.sin(a) * rr;
      const def = pool[(Math.random() * pool.length) | 0] || pool[0];
      if (!def) continue;
      let e = null;
      try { e = NH.Enemies.spawnAt(def.id, x, z, false, bossFloor); } catch (err){}
      if (!e) continue;
      e.towerMob = true;
      e.maxHp = Math.round((e.maxHp || 40) * hpMul * (bossFloor ? 3.2 : 1));
      e.hp = e.maxHp;
      e.dmg = Math.round((e.dmg || 5) * dmgMul * (bossFloor ? 1.15 : 1));
      e.lv = Math.max(1, (NH.Progress.state.level || 1) + Math.floor(n / 2));
      e.home.x = x; e.home.z = z;
      e.aggro = true;
      e.state = 'chase';
      mobs.push(e);
      try {
        NH.FX.ring(new THREE.Vector3(x, C.y + 0.08, z), bossFloor ? '#FFD166' : '#C4B5FD', { to: bossFloor ? 4.6 : 2.6, life: 0.6, from: 0.2 });
        NH.FX.spawnSparks(new THREE.Vector3(x, C.y + 0.8, z), '#E9DEFF', 10, { speed: 2.6, up: 3.4, life: 0.5 });
      } catch (err){}
    }
    T.mobs = mobs;
    if (bossFloor){
      NH.UI.toast('👑 ' + n + '층 수호자 등장!', 'warn');
      try { NH.Audio.bossRoar(); NH.World.shake(0.2); } catch (e){}
    }
    this.updateChip();
  },

  clearTowerMobs(){
    const T = this.tower;
    for (const e of (T.mobs || [])){
      if (!e) continue;
      e.alive = false;
      if (e.group && e.group.parent) e.group.parent.remove(e.group);
      const i = NH.Enemies.list.indexOf(e);
      if (i >= 0) NH.Enemies.list.splice(i, 1);
    }
    T.mobs = [];
  },

  towerAlive(){
    let n = 0;
    for (const e of (this.tower.mobs || [])) if (e && e.alive) n++;
    return n;
  },

  floorClear(){
    const T = this.tower;
    const b = this.st();
    const V = NH.V36;
    T.phase = 'clear';
    T.clearT = 1.3;
    const n = T.floor;
    const gold = Math.round((120 + n * 55) * (1 + (NH.Progress.state.level || 1) * 0.05));
    const gems = 2 + Math.floor(n * 1.2);
    const shards = (n % 5 === 0 ? 6 : 2);
    NH.Progress.addGold(gold);
    NH.Progress.addGems(gems);
    try { NH.Progress.addXp(Math.round(30 + n * 26)); } catch (e){}
    b.shards = (b.shards || 0) + shards;
    if (n > (b.best || 0)) b.best = n;
    b.floor = n + 1;
    /* 5층마다 장신구 보상 */
    let accName = '';
    if (n % 5 === 0 && NH.P935 && NH.P935.grantAcc && NH_DATA.ACC){
      const items = NH_DATA.ACC.ITEMS.filter(it => it.grade >= 2);
      const pick = items[(Math.random() * items.length) | 0];
      if (pick){ NH.P935.grantAcc(pick.id, true); accName = ' · 💍 ' + pick.name; }
    }
    try {
      const c = new THREE.Vector3(NH.Hero.pos.x, NH.Hero.pos.y + 0.6, NH.Hero.pos.z);
      NH.FX.ring(new THREE.Vector3(NH.Hero.pos.x, NH.Hero.pos.y + 0.08, NH.Hero.pos.z), '#FFD166', { to: 6.5, life: 0.7, from: 0.3 });
      NH.FX.spawnSparks(c, '#FFE9A8', 20, { speed: 3.6, up: 4.6, life: 0.7 });
      NH.Audio.fanfare('levelup');
    } catch (e){}
    NH.UI.toast('✨ ' + n + '층 클리어 · 골드 +' + NH.Util.fmt(gold) + ' · 💎' + gems + ' · 별빛 조각 +' + shards + accName, 'gold');
    try { NH.UI.updateWallet(); } catch (e){}
    this.updateChip();
    this.save();
  },

  exitTower(reason){
    const T = this.tower;
    const V = NH.V36;
    if (!T.active) return false;
    this.clearTowerMobs();
    T.active = false;
    if (V) V.tower.active = false;
    if (V && V.tower.group) V.tower.group.visible = false;
    if (T.savedBounds) NH.World.bounds = T.savedBounds;
    const h = NH.Hero;
    const back = T.saved || { x: (V ? V.tower.portal.x : 13), z: (V ? V.tower.portal.z + 3 : -12) };
    this._exitLog = { reason: reason || 'manual', back: { x: +back.x.toFixed(1), z: +back.z.toFixed(1) }, at: +((NH.Game && NH.Game.elapsed) || 0).toFixed(2) };
    if (h){
      const gy = NH.World.getGroundHeight(back.x, back.z);
      h.pos.set(back.x, gy, back.z);
      h.rig.root.position.set(back.x, gy, back.z);
      h.vel.set(0, 0, 0);
      h.invuln = Math.max(h.invuln || 0, 1.2);
    }
    this.snapCamera();
    const b = this.st();
    b.runs = (b.runs || 0) + 1;
    this.save();
    if (reason === 'timeout') NH.UI.toast('⏳ 제한시간 종료 · 수련탑 도전이 끝났습니다 (최고 ' + (b.best || 0) + '층)', 'warn');
    else if (reason === 'dead') NH.UI.toast('💫 쓰러져 수련탑에서 나왔습니다 (최고 ' + (b.best || 0) + '층)', 'warn');
    else NH.UI.toast('🗼 수련탑에서 나왔습니다 (최고 ' + (b.best || 0) + '층)', 'good');
    try { NH.Audio.teleport(); } catch (e){}
    this.updateChip();
    return true;
  },

  snapCamera(){
    const W = NH.World, h = NH.Hero;
    if (!W || !h) return;
    const gy = h.pos.y || 0;
    W._camFollow = { x: h.pos.x, z: h.pos.z };
    W._camTerr = { h: gy, grade: 0, dist: 0 };
    const dist = W.CAM.dist;
    const pitch = W._camPitch || W.CAM.pitch;
    W.camState.dist = dist;
    W.camState.pos.x = h.pos.x;
    W.camState.pos.y = gy + Math.sin(pitch) * dist + 2.0;
    W.camState.pos.z = h.pos.z + Math.cos(pitch) * dist - W.CAM.ahead;
    W.camState.target.x = h.pos.x;
    W.camState.target.y = gy + 1.7;
    W.camState.target.z = h.pos.z - W.CAM.ahead;
    try {
      W.camera.position.set(W.camState.pos.x, W.camState.pos.y, W.camState.pos.z);
      W.camera.lookAt(W.camState.target);
    } catch (e){}
  },

  buildChip(){
    if (this._chip) return;
    const d = document.createElement('div');
    d.id = 'towerChip';
    d.className = 'tower-chip hidden';
    (document.getElementById('app') || document.body).appendChild(d);
    this._chip = d;
  },

  updateChip(){
    const el = this._chip;
    if (!el) return;
    const T = this.tower;
    if (!T.active){ el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const alive = this.towerAlive();
    el.innerHTML = '<b>🗼 ' + T.floor + '층</b><span class="tc-time' + (T.timer < 15 ? ' low' : '') + '">' + Math.max(0, Math.ceil(T.timer)) + '초</span>' +
      '<span class="tc-left">남은 적 ' + alive + '</span>';
  },

  /* ============================================================
   * 5) 최종 보스 3페이즈
   * ============================================================ */
  hookBoss(){
    const E = NH.Enemies;
    if (!E || E._b36) return;
    E._b36 = true;
    const origSpawn = E.spawnBoss.bind(E);
    E.spawnBoss = function(zone){
      const b = origSpawn(zone);
      try { if (b && zone === 6) NH.P936.installFinalBoss(b); } catch (e){}
      return b;
    };
    const origKill = E.onBossKilled.bind(E);
    E.onBossKilled = function(boss){
      const r = origKill(boss);
      try { if (boss && boss.zone === 6) NH.P936.finalBossDeath(boss); } catch (e){}
      return r;
    };
  },

  installFinalBoss(b){
    if (!b || b.b36) return;
    b.b36 = { phase: 1, patT: 2.6, chargeT: 7.0, addT: 12.0, invulnT: 0, aura: null };
    b.isFinalBoss = true;
    b.maxHp = Math.round(b.maxHp * 1.15);
    b.hp = b.maxHp;
    try {
      NH.UI.hint('심연의 별망령 · 3단계 페이즈가 있습니다', 3200);
    } catch (e){}
  },

  bossDmg(b, mul){
    const base = (b && b.dmg) || 60;
    return Math.round(base * (mul == null ? 1 : mul));
  },

  toPhase(b, n){
    if (!b || !b.b36 || b.b36.phase >= n) return;
    b.b36.phase = n;
    b.b36.patT = 1.6;
    b.stunT = 0;
    if (n === 2){
      b.b36.invulnT = 0.8;
      b.speed = (b.speed || 2) * 1.2;
      try {
        NH.UI.toast('⚠️ 2페이즈 · 별망령이 포효합니다 (공속·이속 증가)', 'warn');
        NH.Audio.bossRoar(); NH.World.shake(0.34);
        NH.FX.ring(b.pos.clone(), '#FF9F1C', { to: 9, life: 0.7, from: 0.4 });
        NH.FX.beam(b.pos.clone(), '#FFB05C', { height: 16, life: 0.9, r0: 0.4, r1: 2.2, opacity: 0.4 });
        NH.FX.spawnSparks(b.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), '#FFC9A0', 26, { speed: 5, up: 6, life: 0.8 });
      } catch (e){}
      this.summonAdds(b, 2);
    } else if (n === 3){
      b.b36.invulnT = 0.9;
      b.speed = (b.speed || 2) * 1.2;
      try {
        NH.UI.toast('🔥 최종 광폭화 · 별망령이 붉게 타오릅니다', 'warn');
        NH.Audio.bossRoar(); NH.World.shake(0.44);
        NH.Parts.flash(b.mats || [], 0xff3b5c, 0.9);
        NH.FX.ring(b.pos.clone(), '#FF3B5C', { to: 11, life: 0.9, from: 0.4 });
        NH.FX.ring(b.pos.clone(), '#C084FC', { to: 7, life: 0.6, from: 0.2 });
        NH.FX.spawnSparks(b.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), '#FF5D78', 30, { speed: 5.4, up: 7, life: 0.9 });
      } catch (e){}
      this.summonAdds(b, 3);
    }
    /* 광폭 오라 */
    try {
      if (!b.b36.aura){
        const sp = NH.Parts.glowSprite(n === 3 ? '#FF3B5C' : '#FF9F1C', 5.4, 0.34);
        sp.position.y = 1.2;
        b.group.add(sp);
        b.b36.aura = sp;
      } else {
        b.b36.aura.position.y = 1.2;
      }
    } catch (e){}
  },

  summonAdds(b, n){
    if (!b) return;
    const pool = ['abyss_eye', 'star_cat', 'void_mage'];
    b.b36 = b.b36 || {};
    b.b36.adds = b.b36.adds || [];
    for (let i = 0; i < n; i++){
      const a = Math.random() * Math.PI * 2;
      const rr = 3.4 + Math.random() * 2.2;
      const x = b.pos.x + Math.cos(a) * rr, z = b.pos.z + Math.sin(a) * rr;
      const def = (NH_DATA.MONSTER_ROSTER || []).find(m => m.zone === 6 && m.id === pool[i % pool.length]) ||
        (NH_DATA.MONSTER_ROSTER || []).find(m => m.zone === 6);
      if (!def) continue;
      let e = null;
      try { e = NH.Enemies.spawnAt(def.id, x, z, false, false); } catch (err){}
      if (!e) continue;
      e.aggro = true;
      e.summoned = true;
      e.maxHp = Math.round(e.maxHp * 1.2);
      e.hp = e.maxHp;
      b.b36.adds.push(e);
      try {
        NH.FX.ring(new THREE.Vector3(x, NH.World.getGroundHeight(x, z) + 0.08, z), '#C084FC', { to: 2.8, life: 0.5, from: 0.2 });
        NH.FX.spawnSparks(new THREE.Vector3(x, 1.0, z), '#E7D6FF', 10, { speed: 3, up: 4, life: 0.5 });
      } catch (err){}
    }
  },

  /* ---- 장판 패턴 ---- */
  tgCircle(x, z, r, dur, color){
    const gy = NH.World.getGroundHeight(x, z);
    return NH.FX.telegraph(new THREE.Vector3(x, gy, z), r, dur,
      { kind: 'circle', charge: true, color: color || '#C084FC', edge: '#F5E8FF', base: '#240D2E', growFor: 0.85, lift: 0.85 });
  },
  patternCircle(b, r, dur, mul){
    const h = NH.Hero;
    const x = h.pos.x, z = h.pos.z;
    const tg = this.tgCircle(x, z, r, dur);
    NH.Game.schedule(dur, () => {
      try { if (tg) NH.FX.killTelegraph(tg); } catch (e){}
      const gy = NH.World.getGroundHeight(x, z);
      try {
        NH.FX.ring(new THREE.Vector3(x, gy + 0.08, z), '#FF3B5C', { to: r, life: 0.4, from: 0.2 });
        NH.FX.spawnSparks(new THREE.Vector3(x, gy + 0.6, z), '#C084FC', 16, { speed: 5, up: 5, life: 0.5 });
      } catch (e){}
      if (Math.hypot(h.pos.x - x, h.pos.z - z) < r * 1.02) h.hit(this.bossDmg(b, mul), new THREE.Vector3(x, 0, z));
      NH.World.shake(0.14);
    });
  },
  patternLine(b, ang, len, width, dur, mul){
    const gy = NH.World.getGroundHeight(b.pos.x, b.pos.z);
    const tg = NH.FX.telegraph(new THREE.Vector3(b.pos.x, gy, b.pos.z), len, dur,
      { kind: 'line', width, charge: true, color: '#C084FC', edge: '#F5E8FF', base: '#240D2E', growFor: 0.85, lift: 1.0 });
    if (tg && tg.group) tg.group.rotation.y = ang;
    NH.Game.schedule(dur, () => {
      try { if (tg) NH.FX.killTelegraph(tg); } catch (e){}
      const h = NH.Hero;
      const dx = h.pos.x - b.pos.x, dz = h.pos.z - b.pos.z;
      const along = dx * Math.sin(ang) + dz * Math.cos(ang);
      const side = Math.abs(dx * Math.cos(ang) - dz * Math.sin(ang));
      for (let i = 0; i < 10; i++){
        const t = i / 10;
        try { NH.FX.spawnSparks(new THREE.Vector3(b.pos.x + Math.sin(ang) * len * t, gy + 0.7, b.pos.z + Math.cos(ang) * len * t), '#FFB05C', 2, { speed: 1.6, up: 2.4, life: 0.4 }); } catch (e){}
      }
      if (along > -0.8 && along < len && side < width / 2 + h.radius * 0.5) h.hit(this.bossDmg(b, mul), b.pos.clone());
      NH.World.shake(0.16);
    });
  },
  patternCross(b, dur, mul){
    for (let i = 0; i < 4; i++){
      const ang = b.facing + i * Math.PI / 2;
      this.patternLine(b, ang, 17, 3.0, dur + i * 0.06, mul);
    }
  },
  patternDonut(b, dur, mul){
    const h = NH.Hero;
    const R0 = 2.5, R1 = 7.6;
    const gy = NH.World.getGroundHeight(b.pos.x, b.pos.z);
    const tg = NH.FX.telegraph(new THREE.Vector3(b.pos.x, gy, b.pos.z), R1, dur,
      { kind: 'circle', charge: true, color: '#FF3B5C', edge: '#FFD1DA', base: '#2A0E18', growFor: 0.85, lift: 0.9 });
    /* 안전지대 표식 */
    let safe = null;
    try {
      safe = new THREE.Mesh(new THREE.RingGeometry(R0 - 0.16, R0, 36),
        new THREE.MeshBasicMaterial({ color: '#BFF7D8', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      safe.rotation.x = -Math.PI / 2;
      safe.position.set(b.pos.x, gy + 0.12, b.pos.z);
      safe.userData.noOutline = true;
      NH.World.scene.add(safe);
    } catch (e){}
    NH.Game.schedule(dur, () => {
      try { if (tg) NH.FX.killTelegraph(tg); if (safe && safe.parent) safe.parent.remove(safe); } catch (e){}
      try {
        NH.FX.ring(new THREE.Vector3(b.pos.x, gy + 0.1, b.pos.z), '#FF3B5C', { to: R1, life: 0.5, from: 0.4 });
        NH.FX.spawnSparks(new THREE.Vector3(b.pos.x, gy + 0.8, b.pos.z), '#FF7D9E', 24, { speed: 7, up: 6, life: 0.6 });
      } catch (e){}
      const d = Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z);
      if (d > R0 && d < R1 + 0.6) h.hit(this.bossDmg(b, mul), b.pos.clone());
      NH.World.shake(0.24);
    });
  },
  patternShockwaves(b, mul){
    const h = NH.Hero;
    const gy = NH.World.getGroundHeight(b.pos.x, b.pos.z);
    const bands = [[2.6, 0.18], [5.0, 0.44], [7.6, 0.7]];
    for (const [r, delay] of bands){
      NH.Game.schedule(delay, () => {
        try {
          NH.FX.ring(new THREE.Vector3(b.pos.x, gy + 0.1, b.pos.z), '#FFB05C', { to: r, life: 0.4, from: 0.2 });
          NH.FX.spawnSparks(new THREE.Vector3(b.pos.x, gy + 0.4, b.pos.z), '#FFD166', 12, { speed: 4, up: 3, life: 0.4 });
        } catch (e){}
        const d = Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z);
        if (Math.abs(d - r) < 1.0) h.hit(this.bossDmg(b, mul), b.pos.clone());
        NH.World.shake(0.12);
      });
    }
  },
  patternTrack(b, mul){
    const h = NH.Hero;
    for (let i = 0; i < 3; i++){
      NH.Game.schedule(i * 0.62, () => {
        const x = h.pos.x, z = h.pos.z;
        const tg = this.tgCircle(x, z, 2.6, 0.62, '#FF3B5C');
        NH.Game.schedule(0.62, () => {
          try { if (tg) NH.FX.killTelegraph(tg); } catch (e){}
          const gy = NH.World.getGroundHeight(x, z);
          try { NH.FX.ring(new THREE.Vector3(x, gy + 0.08, z), '#FF3B5C', { to: 2.6, life: 0.35, from: 0.2 }); } catch (e){}
          if (Math.hypot(h.pos.x - x, h.pos.z - z) < 2.7) h.hit(this.bossDmg(b, 0.9 * mul), new THREE.Vector3(x, 0, z));
        });
      });
    }
  },
  patternCharge(b){
    const h = NH.Hero;
    const dx = h.pos.x - b.pos.x, dz = h.pos.z - b.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    try {
      b.knockVel.set(dx / d * 15, 0, dz / d * 15);
      const ang = Math.atan2(dx, dz);
      const gy = NH.World.getGroundHeight(b.pos.x, b.pos.z);
      const tg = NH.FX.telegraph(new THREE.Vector3(b.pos.x, gy, b.pos.z), 9, 0.75,
        { kind: 'line', width: 3.4, charge: true, color: '#FF3B5C', edge: '#FFD1DA', base: '#2A0E18', growFor: 0.7, lift: 0.95 });
      if (tg && tg.group) tg.group.rotation.y = ang;
      NH.Game.schedule(0.75, () => { try { if (tg) NH.FX.killTelegraph(tg); } catch (e){} });
      NH.FX.spawnDebris(b.pos.clone(), '#8A6A45', 6, { size: 1.2 });
    } catch (e){}
  },

  updateFinalBoss(dt){
    const b = NH.Enemies && NH.Enemies.boss;
    if (!b || !b.alive || !b.b36) return;
    const S = b.b36;
    if (S.invulnT > 0) S.invulnT = Math.max(0, S.invulnT - dt);
    const ratio = b.maxHp > 0 ? b.hp / b.maxHp : 1;
    if (S.phase === 1 && ratio <= 0.6) this.toPhase(b, 2);
    else if (S.phase === 2 && ratio <= 0.25) this.toPhase(b, 3);
    if (S.invulnT > 0) return;
    if (b.stunT > 0 || !NH.Game.started) return;
    S.patT -= dt;
    S.chargeT -= dt;
    S.addT -= dt;
    /* 오라 호흡 */
    if (S.aura && S.aura.material) S.aura.material.opacity = 0.26 + 0.14 * Math.abs(Math.sin((NH.Game.elapsed || 0) * 2.4));
    if (S.patT > 0) return;
    const h = NH.Hero;
    if (!h || h.dead) return;
    const P = S.phase;
    if (P === 1){
      S.patT = 3.6;
      if (Math.random() < 0.5) this.patternCircle(b, 3.2, 1.4, 1.2);
      else this.patternLine(b, Math.atan2(h.pos.x - b.pos.x, h.pos.z - b.pos.z), 14, 3.2, 1.2, 1.0);
    } else if (P === 2){
      S.patT = 3.0;
      this.patternCross(b, 1.25, 1.4);
      if (S.chargeT <= 0){ S.chargeT = 6.0; this.patternCharge(b); }
      if (S.addT <= 0){ S.addT = 13.0; this.summonAdds(b, 2); NH.UI.hint('별망령이 수하를 불러냅니다', 1600); }
    } else {
      S.patT = 2.6;
      const roll = Math.random();
      if (roll < 0.34) this.patternShockwaves(b, 1.5);
      else if (roll < 0.68) this.patternDonut(b, 1.5, 1.5);
      else this.patternTrack(b, 1.2);
      if (S.chargeT <= 0){ S.chargeT = 7.5; this.patternCharge(b); }
      if (S.addT <= 0){ S.addT = 14.0; this.summonAdds(b, 3); }
    }
    try { NH.Audio.bossRoar(); } catch (e){}
  },

  finalBossDeath(boss){
    const b = this.st();
    b.finalKills = (b.finalKills || 0) + 1;
    /* 대형 보물상자 폭포 드롭 */
    const center = boss.pos.clone();
    try {
      NH.FX.beam(center, '#FFD166', { height: 26, life: 1.6, r0: 0.5, r1: 3.4, opacity: 0.5 });
      NH.FX.ring(center, '#FFD166', { to: 16, life: 1.1, from: 0.5 });
      NH.World.shake(0.5);
    } catch (e){}
    const types = ['ancient_gold_pile', 'gem_ruby', 'gem_sapphire', 'gem_emerald', 'rune_tablet',
      'golden_key', 'crown_jelly_core', 'gold', 'xp_gem', 'gem_pink', 'gold', 'gold'];
    let wave = 0;
    const dropWave = () => {
      for (let i = 0; i < 5; i++){
        const a = Math.random() * Math.PI * 2;
        const rr = 0.7 + Math.random() * 2.4;
        const t = types[(Math.random() * types.length) | 0];
        const p = new THREE.Vector3(center.x + Math.cos(a) * rr, 2.4 + Math.random() * 2.0, center.z + Math.sin(a) * rr);
        try { NH.Loot._add(t, p); } catch (e){}
      }
      try {
        NH.FX.ring(center, '#FFE066', { to: 5 + wave * 1.4, life: 0.5, from: 0.3 });
        NH.FX.spawnSparks(new THREE.Vector3(center.x, 1.4, center.z), '#FFE9A8', 12, { speed: 5, up: 8, life: 0.6 });
      } catch (e){}
      wave++;
      if (wave < 6) NH.Game.schedule(0.28, dropWave);
      else {
        /* 대형 보물상자 + 엔딩 카드 */
        try { if (NH.Destruct && NH.Destruct.spawnGiant) NH.Destruct.spawnGiant(center.x + 1.6, center.z); } catch (e){}
        try {
          NH.UI.toast('🏆 심연의 별망령 처치! 별빛 성소의 봉인이 모두 풀렸습니다', 'gold');
          NH.UI.hint('별빛 성소 정복 · 최종 보상이 쏟아집니다', 5200);
          NH.Audio.fanfare('levelup');
        } catch (e){}
      }
    };
    NH.Game.schedule(0.3, dropWave);
    this.save();
  },

  /* ============================================================
   * 컨텍스트(확인) 버튼 연결
   * ============================================================ */
  hookCtx(){
    const P = NH.P913;
    if (!P || P._b36) return;
    P._b36 = true;
    const orig = P.detectCtx.bind(P);
    P.detectCtx = function(){
      const r = orig();
      if (NH.P936.climbState) return { kind: 'attack', target: null, label: '공격' };
      if (r && r.kind !== 'attack') return r;
      const mine = NH.P936.nearAction();
      return mine || r;
    };
  },

  nearAction(){
    const h = NH.Hero;
    const V = NH.V36;
    if (!h || h.dead || !V || !NH.Game.started) return null;
    if (this.tower.active) return null;
    const P = h.pos;
    /* 가장 가까운 상호작용을 고른다 (사다리·보상·포탈이 겹칠 때) */
    let pick = null, bd = 9e9;
    const offer = (d, kind, label, fn) => { if (d < bd){ bd = d; pick = { kind, label, fn }; } };
    const L = this.nearLadder();
    if (L){
      const lp = L.dir === 'up' ? L.L.bottom : L.L.top;
      offer(Math.hypot(P.x - lp.x, P.z - lp.z) + 0.35, 'station',
        L.dir === 'up' ? '사다리 오르기' : '사다리 내려가기', () => this.climb(L.L, L.dir));
    }
    /* 수련탑 포탈 */
    const T = V.tower;
    if (T.portalPad){
      const d = Math.hypot(P.x - T.portalPad.x, P.z - T.portalPad.z);
      if (d < 3.1) offer(d, 'station', '별빛 수련탑', () => this.openTowerUI());
    }
    /* 고지대 보상 */
    for (const r of V.rewards){
      if (r.taken) continue;
      const d = Math.hypot(P.x - r.x, P.z - r.z);
      if (d > 2.9) continue;
      const label = r.kind === 'lookout' ? '전망대 사용' : (r.kind === 'relic' ? '황금 발바닥 유물' : '보물상자 열기');
      offer(d, 'station', label, () => this.useReward(r));
    }
    if (pick) return pick;
    /* 봉인 해제 후 샛길 보물 */
    for (const m of V.mazes){
      if (!m.broken || !m.chest || m.chest.taken) continue;
      if (Math.hypot(P.x - m.chest.x, P.z - m.chest.z) > 2.9) continue;
      return {
        kind: 'station', label: '샛길 보물 열기',
        fn: () => {
          m.chest.taken = true;
          const gold = 600 + (NH.Progress.state.level || 1) * 40;
          NH.Progress.addGold(gold);
          NH.Progress.addGems(12);
          try {
            const g = m.chest.group;
            if (g && g.userData && g.userData.pivot) g.userData.pivot.rotation.x = -1.5;
            const pos = new THREE.Vector3(m.chest.x, NH.World.getGroundHeight(m.chest.x, m.chest.z) + 0.8, m.chest.z);
            NH.FX.spawnSparks(pos, '#FFE066', 20, { speed: 3.4, up: 4.6, life: 0.7 });
            NH.FX.ring(new THREE.Vector3(m.chest.x, pos.y - 0.7, m.chest.z), '#FFD166', { to: 5.2, life: 0.6, from: 0.3 });
            NH.Game.schedule(0.6, () => { if (g && g.parent) g.parent.remove(g); });
          } catch (e){}
          NH.UI.toast('🎁 샛길 보물 · 골드 +' + NH.Util.fmt(gold) + ' · 보석 +12', 'gold');
          try { NH.UI.updateWallet(); } catch (e){}
        }
      };
    }
    return null;
  },

  hookModal(){
    if (!NH.UI || NH.UI._b36) return;
    NH.UI._b36 = true;
    const orig = NH.UI.onModalClick;
    NH.UI.onModalClick = function(e){
      const btn = e.target.closest('[data-act]');
      const act = btn ? btn.dataset.act : null;
      if (act === 'twStart'){
        NH.UI.closeModal();
        NH.P936.enterTower();
        return;
      }
      if (act === 'twExch'){
        const b = NH.P936.st();
        if ((b.shards || 0) < 10){ NH.UI.toast('별빛 조각이 부족합니다 · 10개 필요', 'warn'); NH.Audio.error(); return; }
        b.shards -= 10;
        const items = NH_DATA.ACC.ITEMS.filter(it => it.grade >= 1);
        const pick = items[(Math.random() * items.length) | 0];
        if (pick && NH.P935) NH.P935.grantAcc(pick.id, true);
        NH.P936.save();
        NH.UI.toast('💍 별빛 조각 10개 → ' + (pick ? pick.name : '장신구') + ' 획득', 'gold');
        NH.P936.openTowerUI();
        return;
      }
      return orig.call(this, e);
    };
  },

  /* ============================================================
   * 프레임 업데이트
   * ============================================================ */
  update(dt){
    /* 한 프레임 예외가 다른 기능(수련탑·보스 페이즈)까지 멈추지 않게 감싼다 */
    try { this._update(dt); }
    catch (e){ this._err36 = String((e && e.message) || e); console.warn('p936 update', e); }
  },

  _update(dt){
    const elapsed = (NH.Game && NH.Game.elapsed) || 0;
    this.updateClimb(dt);
    /* 사다리/보상 표식 반짝임 */
    const V = NH.V36;
    if (V){
      for (const m of V.mazes){
        if (m.guardianRing && !m.broken){
          m.guardianRing.rotation.z += dt * 0.5;
          m.guardianRing.material.opacity = 0.4 + 0.2 * Math.sin(elapsed * 2.4);
        }
      }
      for (const r of V.rewards){
        if (r.paw && !r.taken) r.paw.rotation.y += dt * 0.7;
      }
    }
    /* 미로 수호 정예 감시 → 봉인 해제 */
    if (V){
      for (const m of V.mazes){
        if (m.broken) continue;
        const g = m.guardianRef;
        if (!g) continue;
        if (!g.alive){
          m.guardianRef = null;
          this.breakSeal(m);
        }
      }
    }
    /* 수련탑 */
    const T = this.tower;
    if (T.active){
      if (NH.Hero && NH.Hero.dead){
        this.exitTower('dead');
      } else if (T.phase === 'fight'){
        T.timer -= dt;
        const alive = this.towerAlive();
        if (alive <= 0){
          this.floorClear();
        } else if (T.timer <= 0){
          this.exitTower('timeout');
        }
        if ((elapsed * 4 | 0) % 2 === 0) this.updateChip();
      } else if (T.phase === 'clear'){
        T.clearT = T.clearT - dt;
        if (T.clearT <= 0){
          if (T.floor >= 30) this.exitTower('clear');
          else this.startFloor(T.floor + 1);
        }
      }
      /* 하늘 섬 밖으로 못 나가게 (탈출한 프레임에는 적용하지 않는다) */
      const C = V && V.tower;
      if (T.active && C && NH.Hero && !NH.Hero.dead){
        const dx = NH.Hero.pos.x - C.x, dz = NH.Hero.pos.z - C.z;
        const d = Math.hypot(dx, dz);
        const lim = C.r - 0.9;
        if (d > lim){
          NH.Hero.pos.x = C.x + dx / d * lim;
          NH.Hero.pos.z = C.z + dz / d * lim;
        }
      }
    }
    /* 최종 보스 3페이즈 */
    this.updateFinalBoss(dt);
  },

  /* ============================================================
   * 검증용 상태
   * ============================================================ */
  status(){
    const b = this.st();
    const V = NH.V36;
    return {
      version: 36,
      lowGpu: !!this.lowGpu,
      gpu: this.gpuName || '',
      climbs: b.climbs || 0,
      climbing: !!this.climbState,
      seals: JSON.parse(JSON.stringify(b.seals || {})),
      rewards: JSON.parse(JSON.stringify(b.rewards || {})),
      tower: {
        best: b.best || 0, shards: b.shards || 0, runs: b.runs || 0,
        active: !!this.tower.active, floor: this.tower.floor, timer: +this.tower.timer.toFixed(1),
        phase: this.tower.phase, mobs: this.towerAlive()
      },
      final: (function(){
        const bo = NH.Enemies && NH.Enemies.boss;
        if (!bo || !bo.alive || !bo.b36) return null;
        return { phase: bo.b36.phase, ratio: +(bo.hp / bo.maxHp).toFixed(2), patT: +bo.b36.patT.toFixed(1) };
      })(),
      world: V ? V.status() : null
    };
  }
};

/* 구역 이름 (봉인 수호 라벨) */
function S_SEC(zone){
  const zi = NH_DATA.ZONES[zone - 1];
  return zi ? zi.short + ' 관문' : zone + '구역';
}
