/* ============================================================
 * 냥이 무쌍 · 11차 배치 C (?v=34)
 *  1) 다단계 가공 파이프라인 — 10초 ~ 3분 30초 실시간 타이머 · 대기열 2~4칸 · 오프라인 반영
 *  2) 일꾼 관리창 — 일꾼 3D 썸네일 · 현재 작업 · 우선순위 · 이동속도/적재량 업그레이드
 *  3) 황금 태엽 생쥐 — 등에 황금 태엽을 단 생쥐가 지그재그로 도망, 처치 시 골드·모래시계 드롭
 *  4) 3컷 10초 오프닝 스토리 (스킵 가능)
 *  5) 지도 안개(Fog of War) · 미개척 구역 표기
 * ============================================================ */
window.NH = window.NH || {};

NH.P934 = {
  /* ---------------- 가공 레시피 (CRAFTING_PIPELINE_SPEC) ---------------- */
  RECIPES: [
    /* 🪵 목재 라인 */
    { id: 'plank',       line: '목재', name: '목판',        icon: '🪵', time: 12,  from: [['wood', 5]],                       out: 'plank',       n: 1, use: '마을 건물 · 1구역 다리 수리' },
    { id: 'beam',        line: '목재', name: '고급 각목',   icon: '🪚', time: 45,  from: [['plank', 3], ['pine_resin', 1]],   out: 'beam',        n: 1, use: '2구역 관문 · 건물 증축' },
    { id: 'starlight',   line: '목재', name: '별빛 합판',   icon: '✨', time: 150, from: [['beam', 2], ['star_dust', 1]],      out: 'starlight_ply', n: 1, use: '상위 무기 · 건물 Lv.7+' },
    /* ⛏️ 광물 라인 */
    { id: 'ingot',       line: '광물', name: '철 주괴',     icon: '⛓️', time: 18,  from: [['ore', 4], ['wood', 2]],            out: 'iron_ingot',  n: 1, use: '무기 +1~+5 강화' },
    { id: 'alloy',       line: '광물', name: '단련 합금',   icon: '🔩', time: 70,  from: [['iron_ingot', 3], ['rune_crystal', 1]], out: 'alloy',  n: 1, use: '무기 +6~+10 강화' },
    { id: 'mythril',     line: '광물', name: '신화 미스릴', icon: '💎', time: 210, from: [['alloy', 2], ['crown_jelly_core', 1]], out: 'mythril', n: 1, use: '무기 +11~+15 강화' },
    /* 🧪 연금·요리 라인 */
    { id: 'bread',       line: '연금', name: '고양이 빵',   icon: '🥖', time: 25,  from: [['berry', 4], ['apple', 3]],         out: 'bread',       n: 2, use: '펫 호감도 · 뱃사공 납품' },
    { id: 'vinepotion',  line: '연금', name: '덩굴 지우는 물약', icon: '🧪', time: 40, from: [['mushroom_spore', 3], ['honey', 2]], out: 'vine_potion', n: 1, use: '벚꽃 덩굴 벽 관문' },
    { id: 'lantern',     line: '연금', name: '햇살 랜턴',   icon: '🏮', time: 90,  from: [['shell', 2], ['rune_crystal', 2]],  out: 'sun_lantern', n: 1, use: '설원 얼음 벽 · 독안개' },
    { id: 'catnip',      line: '연금', name: '황금 캣닢 비약', icon: '🍯', time: 180, from: [['honey', 3], ['star_dust', 2]],   out: 'gold_catnip', n: 1, use: '보스전 버프 · 강화 +15%' }
  ],

  _saveT: 0,
  _mouseT: 90,

  /* ---------------- 상태 ---------------- */
  st(){
    const s = NH.Progress.state;
    if (!s.p934 || typeof s.p934 !== 'object') s.p934 = {};
    const P = s.p934;
    if (!Array.isArray(P.craft)) P.craft = [];
    if (!P.wk || typeof P.wk !== 'object') P.wk = { prio: { lumber: 'wood', miner: 'ore' }, lv: { lumber: 1, miner: 1 } };
    if (!P.wk.prio) P.wk.prio = { lumber: 'wood', miner: 'ore' };
    if (!P.wk.lv) P.wk.lv = { lumber: 1, miner: 1 };
    if (!P.fog) P.fog = { seen: { 1: 1 }, opened: {} };
    if (!P.fog.seen) P.fog.seen = { 1: 1 };
    if (!P.mouse) P.mouse = { caught: 0 };
    return P;
  },

  init(){
    try { this.st(); } catch (e){ console.warn('p934 init', e); }
    /* 신규 재료 이름/아이콘 등록 */
    this.registerNames();
    /* 오프라인 동안 완료된 가공 정리 */
    try { this.tick(true); } catch (e){}
    /* 첫 진입 3컷 오프닝은 게임이 실제로 시작된 뒤(타이틀 화면이 아닐 때) 띄운다 */
  },

  registerNames(){
    /* itemName 폴백용 — UI.itemName 맵에 없는 신규 재료 */
    this.NAMES = {
      beam: '고급 각목', starlight_ply: '별빛 합판', alloy: '단련 합금', mythril: '신화 미스릴',
      vine_potion: '덩굴 지우는 물약', sun_lantern: '햇살 랜턴', gold_catnip: '황금 캣닢 비약',
      star_dust: '별빛 가루', hourglass: '냥이 모래시계'
    };
  },
  name(t){
    if (this.NAMES && this.NAMES[t]) return this.NAMES[t];
    return (NH.UI && NH.UI.itemName) ? NH.UI.itemName(t) : t;
  },

  /* ============================================================
   * 1) 가공 파이프라인
   * ============================================================ */
  buildingLv(kind){
    const b = (NH.Progress.state.buildings || {})[kind];
    if (!b) return 1;
    return Math.max(1, b.lv || 1);
  },
  slots(){
    /* 제재소/대장간 레벨 → 2 / 3 / 4칸 */
    const lv = Math.max(this.buildingLv('sawmill'), this.buildingLv('forge'));
    return lv >= 6 ? 4 : lv >= 3 ? 3 : 2;
  },
  recipe(id){ return this.RECIPES.find(r => r.id === id) || null; },
  now(){ return Date.now(); },

  canStart(r){
    if (!r) return false;
    for (const f of r.from) if (NH.Progress.matCount(f[0]) < f[1]) return false;
    return true;
  },
  start(id){
    const r = this.recipe(id);
    if (!r) return false;
    const P = this.st();
    if (P.craft.length >= this.slots()){
      NH.UI.toast('가공 대기열이 가득 찼어요 (' + P.craft.length + '/' + this.slots() + ')', 'warn');
      return false;
    }
    if (!this.canStart(r)){
      NH.Audio.error();
      NH.UI.toast('재료가 부족합니다', 'warn');
      return false;
    }
    for (const f of r.from) NH.Progress.takeMat(f[0], f[1]);
    const t = this.now();
    P.craft.push({ id: r.id, at: t, end: t + r.time * 1000, done: false });
    NH.Audio.buy();
    NH.UI.toast(r.name + ' 가공 시작 · ' + this.fmtTime(r.time), 'good');
    this.saveSoon();
    if (this.open_ && this.tab === 'craft') this.render();
    return true;
  },
  remain(job){
    return Math.max(0, Math.ceil((job.end - this.now()) / 1000));
  },
  ready(){ return this.st().craft.filter(j => this.remain(j) <= 0); },

  tick(quiet){
    const P = this.st();
    let changed = false, done = 0;
    for (const j of P.craft){
      if (!j.done && this.now() >= j.end){ j.done = true; changed = true; done++; }
    }
    if (changed){
      if (!quiet && done && NH.Game && NH.Game.started){
        NH.UI.toast('🔔 가공 완료 · ' + done + '개 수령 대기', 'gold');
      }
      this.saveSoon();
    }
    return done;
  },

  claim(idx){
    const P = this.st();
    const job = P.craft[idx];
    if (!job) return;
    if (this.remain(job) > 0){ NH.UI.toast('아직 가공 중이에요 (' + this.fmtTime(this.remain(job)) + ')', 'warn'); return; }
    const r = this.recipe(job.id);
    if (!r){ P.craft.splice(idx, 1); return; }
    NH.Progress.addMat(r.out, r.n);
    if (NH.Codex) try { NH.Codex.registerMat(r.out); } catch (e){}
    P.craft.splice(idx, 1);
    NH.Audio.coin(1.1);
    NH.UI.toast(r.name + ' ×' + r.n + ' 수령', 'good');
    NH.UI.updateBag(); NH.UI.updateAll();
    this.saveSoon();
    if (this.open_) this.render();
  },
  claimAll(){
    const P = this.st();
    let n = 0;
    for (let i = P.craft.length - 1; i >= 0; i--){
      if (this.remain(P.craft[i]) > 0) continue;
      const r = this.recipe(P.craft[i].id);
      if (r){ NH.Progress.addMat(r.out, r.n); n++; }
      P.craft.splice(i, 1);
    }
    if (!n){ NH.UI.toast('수령할 완성품이 없어요', 'warn'); return; }
    NH.Audio.coin(1.2);
    NH.UI.toast('완성품 ' + n + '개 모두 수령', 'good');
    NH.UI.updateBag(); NH.UI.updateAll();
    this.saveSoon();
    if (this.open_) this.render();
  },
  boost(idx){
    const P = this.st();
    const job = P.craft[idx];
    if (!job) return;
    if (NH.Progress.matCount('hourglass') < 1){ NH.UI.toast('냥이 모래시계가 없어요', 'warn'); return; }
    NH.Progress.takeMat('hourglass', 1);
    job.end = this.now();
    job.done = true;
    NH.Audio.buy();
    NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), '#FFE9A8', 10, { speed: 2, up: 3, life: 0.5 });
    if (this.open_) this.render();
    this.saveSoon();
  },

  fmtTime(sec){
    sec = Math.max(0, Math.round(sec));
    if (sec < 60) return sec + '초';
    const m = Math.floor(sec / 60), s = sec % 60;
    return s ? m + '분 ' + s + '초' : m + '분';
  },

  saveSoon(){
    if (this._saveT) return;
    this._saveT = setTimeout(() => { this._saveT = 0; try { NH.Progress.save('p934'); } catch (e){} }, 800);
  },

  /* ============================================================
   * 2) 일꾼 관리
   * ============================================================ */
  workerList(){
    const cats = (NH.Workers && NH.Workers.cats) || [];
    return cats.map(w => {
      let job = '대기';
      if (w.state === 'chop' || w.chopT > 0) job = w.kind === 'miner' ? '채석 중' : '벌목 중';
      else if (w.target && w.target.type === 'node'){
        const k = w.target.node && w.target.node.kind;
        job = (k === 'rock' || k === 'ore') ? '채석 중' : '벌목 중';
      } else if (w.target && w.target.type === 'wheat') job = '수확 중';
      else if (w.moving) job = '운반 중';
      return { w, job };
    });
  },
  workerLv(kind){ return Math.max(1, this.st().wk.lv[kind] || 1); },
  workerUpgrade(kind){
    const P = this.st();
    const lv = this.workerLv(kind);
    if (lv >= 5){ NH.UI.toast('이미 최고 단계예요', 'warn'); return; }
    const cost = 120 * lv * lv;
    if ((NH.Progress.state.gold || 0) < cost){ NH.UI.toast('골드 ' + NH.Util.fmt(cost) + ' 필요', 'warn'); return; }
    NH.Progress.state.gold -= cost;
    P.wk.lv[kind] = lv + 1;
    /* 이동속도 +8% 즉시 반영 */
    for (const w of ((NH.Workers && NH.Workers.cats) || [])) if (w.kind === kind) w.speed = 1.9 * (1 + 0.08 * (P.wk.lv[kind] - 1));
    NH.Audio.buy();
    NH.UI.toast('일꾼 강화 · 이동속도 +' + (8 * lv) + '%', 'good');
    NH.UI.updateWallet();
    this.saveSoon();
    if (this.open_) this.render();
  },
  setPrio(kind, prio){
    const P = this.st();
    P.wk.prio[kind] = prio;
    NH.Audio.ui();
    this.saveSoon();
    if (this.open_) this.render();
  },
  /* findTarget이 참고하는 필터 — 우선순위에 맞는 자원만 고른다 */
  allowTarget(kind, nodeKind){
    const prio = this.st().wk.prio[kind] || (kind === 'miner' ? 'ore' : 'wood');
    if (prio === 'balance') return true;
    const woody = NH.World.isTreeKind(nodeKind);
    const rocky = (nodeKind === 'rock' || nodeKind === 'ore');
    if (!woody && !rocky) return true;
    if (prio === 'wood') return woody;
    if (prio === 'ore') return rocky;
    return true;                      /* haul: 아무거나 */
  },

  /* ============================================================
   * 3) 황금 태엽 생쥐
   * ============================================================ */
  buildMouse(){
    const g = new THREE.Group();
    const clay = (c, o) => NH.Parts.clay(c, o || { roughness: 0.6 });
    const gold = clay('#F6C453', { roughness: 0.32, metalness: 0.55, emissive: '#B77A12', emissiveIntensity: 0.18 });
    const body = NH.Parts.sph(0.36, clay('#F7D488', { roughness: 0.5 }), 16);
    body.scale.set(1, 0.86, 1.22); body.position.y = 0.34; g.add(body);
    const head = NH.Parts.sph(0.26, clay('#FFE7B0', { roughness: 0.46 }), 16);
    head.position.set(0, 0.46, 0.34); g.add(head);
    /* 귀 */
    for (const s of [-1, 1]){
      const ear = NH.Parts.sph(0.13, clay('#F3B98A', { roughness: 0.55 }), 10);
      ear.position.set(s * 0.17, 0.63, 0.28); ear.scale.set(1, 1.05, 0.5); g.add(ear);
      const inner = NH.Parts.sph(0.075, clay('#F7B6A8', { roughness: 0.7 }), 8);
      inner.position.set(s * 0.17, 0.63, 0.33); inner.scale.set(1, 1, 0.35); g.add(inner);
    }
    /* 눈·코 */
    for (const s of [-1, 1]){
      const eye = NH.Parts.sph(0.045, clay('#3A2A20', { roughness: 0.35 }), 8);
      eye.position.set(s * 0.09, 0.50, 0.55); g.add(eye);
      const hi = NH.Parts.sph(0.016, clay('#FFFFFF', { roughness: 0.2 }), 6);
      hi.position.set(s * 0.075, 0.515, 0.585); g.add(hi);
    }
    const nose = NH.Parts.sph(0.038, clay('#F08A8A', { roughness: 0.5 }), 8);
    nose.position.set(0, 0.445, 0.60); nose.scale.set(1, 0.9, 0.8); g.add(nose);
    /* 꼬리 */
    const tail = NH.Parts.cyl(0.02, 0.055, 0.62, clay('#F3C7B2', { roughness: 0.7 }), 8);
    tail.position.set(-0.02, 0.30, -0.52); tail.rotation.x = 1.18; g.add(tail);
    /* 등에 단 황금 태엽 키 — 빙글빙글 도는 애니메이션 대상 */
    const keyG = new THREE.Group();
    keyG.position.set(0, 0.66, -0.05);
    const stem = NH.Parts.cyl(0.035, 0.035, 0.20, gold, 10);
    stem.rotation.x = Math.PI / 2; keyG.add(stem);
    for (const s of [-1, 1]){
      const wing = NH.Parts.torus(0.11, 0.028, gold, 14);
      wing.position.set(s * 0.10, 0, -0.02);
      wing.rotation.y = Math.PI / 2; wing.scale.set(1, 1, 1);
      keyG.add(wing);
    }
    const hub = NH.Parts.sph(0.055, gold, 10);
    hub.position.z = -0.02; keyG.add(hub);
    g.add(keyG);
    /* 작은 금화 보따리 */
    const sack = NH.Parts.sph(0.17, clay('#D9A05B', { roughness: 0.75 }), 12);
    sack.position.set(0.26, 0.30, -0.16); sack.scale.set(1, 0.95, 0.95); g.add(sack);
    const tie = NH.Parts.torus(0.075, 0.02, gold, 10);
    tie.position.set(0.26, 0.42, -0.16); tie.rotation.x = Math.PI / 2; g.add(tie);
    /* 바닥과 구분되게 은은한 황금 후광 */
    try {
      const halo = NH.Parts.glowSprite('#FFD166', 1.5, 0.34);
      halo.position.y = 0.45; g.add(halo);
    } catch (e){}
    NH.Parts.addOutline(g, 0.12, 1.07);
    g.scale.setScalar(1.55);   /* 화면에서 또렷하게 읽히는 체급 */
    g.userData.key = keyG;
    return g;
  },
  spawnMouse(near){
    if (!NH.Game || !NH.Game.started) return null;
    const h = NH.Hero;
    if (!h || h.dead) return null;
    if (this.mouse && this.mouse.alive) return this.mouse;
    const a = Math.random() * Math.PI * 2;
    const rr = 7 + Math.random() * 6;
    let x = h.pos.x + Math.sin(a) * rr, z = h.pos.z + Math.cos(a) * rr;
    const gy = NH.World.getGroundHeight(x, z);
    const g = this.buildMouse();
    g.position.set(x, gy, z);
    (NH.World.overworldGroup || NH.World.scene).add(g);
    const m = { group: g, pos: new THREE.Vector3(x, gy, z), t: 0, life: 15, alive: true, zig: Math.random() * 6, spd: 7.4, hp: 3 };
    this.mouse = m;
    NH.FX.ring(new THREE.Vector3(x, gy + 0.1, z), '#FFD166', { to: 2.6, life: 0.5, from: 0.2 });
    NH.FX.spawnSparks(new THREE.Vector3(x, gy + 0.8, z), '#FFE9A0', 14, { speed: 2.6, up: 3.2, life: 0.6 });
    NH.UI.toast('황금 태엽 생쥐가 나타났다! 15초 안에 잡아요', 'gold');
    NH.Audio.chime && NH.Audio.chime();
    return m;
  },
  updateMouse(dt){
    const m = this.mouse;
    if (!m || !m.alive) return;
    m.t += dt;
    const h = NH.Hero;
    m.life -= dt;
    if (m.life <= 0){ this.killMouse(false); return; }
    /* 지그재그 도주 — 플레이어 반대 방향 + 좌우 흔들림 */
    const dx = m.pos.x - h.pos.x, dz = m.pos.z - h.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    let vx = dx / d, vz = dz / d;
    const side = Math.sin(m.t * 6.2 + m.zig) * 1.15;
    vx += -vz * side; vz += vx * side;
    m.pos.x = NH.Util.clamp(m.pos.x + vx * m.spd * dt, -150, 150);
    m.pos.z = NH.Util.clamp(m.pos.z + vz * m.spd * dt, -150, 150);
    const gy = NH.World.getGroundHeight(m.pos.x, m.pos.z);
    m.pos.y = gy;
    m.group.position.set(m.pos.x, gy + Math.abs(Math.sin(m.t * 12)) * 0.10, m.pos.z);
    m.group.rotation.y = Math.atan2(vx, vz);
    if (m.group.userData.key) m.group.userData.key.rotation.z += dt * 7.5;
    /* 플레이어 공격 판정: 가까이서 공격하면 잡힌다 */
    if (NH.Hero.atkAnimT > 0 || NH.Hero.attacking){
      if (d < 3.2){
        m.hp -= 1;
        NH.FX.spawnSparks(m.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), '#FFE9A0', 8, { speed: 2.4, up: 2.6, life: 0.4 });
        if (m.hp <= 0){ this.killMouse(true); }
      }
    }
  },
  killMouse(caught){
    const m = this.mouse;
    if (!m) return;
    m.alive = false;
    const P = this.st();
    if (caught){
      const gold = 500 + Math.floor(Math.random() * 260) + Math.floor(NH.Progress.state.level * 12);
      NH.Progress.addGold(gold);
      NH.Progress.addMat('hourglass', 1);
      try { NH.Loot._add('gem_pink', new THREE.Vector3(m.pos.x, 1.2, m.pos.z)); } catch (e){}
      P.mouse.caught = (P.mouse.caught || 0) + 1;
      NH.FX.ring(m.pos.clone(), '#FFD166', { to: 4.2, life: 0.6, from: 0.3 });
      NH.FX.spawnSparks(m.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), '#FFE066', 26, { speed: 4, up: 5, life: 0.7 });
      NH.UI.toast('황금 태엽 생쥐 포획! 골드 +' + NH.Util.fmt(gold) + ' · 모래시계 +1', 'gold');
      NH.Audio.fanfare && NH.Audio.fanfare('levelup');
      NH.Progress.questEvent && NH.Progress.questEvent('kill', 1);
    } else {
      NH.UI.toast('황금 태엽 생쥐가 도망갔어요', 'warn');
      NH.FX.spawnSparks(m.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), '#FFF0C2', 10, { speed: 2, up: 2, life: 0.4 });
    }
    if (m.group && m.group.parent) m.group.parent.remove(m.group);
    this.mouse = null;
    this._mouseT = 90 + Math.random() * 60;
    this.saveSoon();
  },

  /* ============================================================
   * 4) 3컷 오프닝 스토리
   * ============================================================ */
  STORY: [
    { no: 'CUT 1', title: '보물 도둑 무지개 사악묘', color: '#FF8FAB',
      desc: '무지개 사악묘가 마을의 보물과 건물을 몽땅 훔쳐 갔어요.', art: 'thief' },
    { no: 'CUT 2', title: '동료를 구하고 마을을 다시', color: '#8FD8C0',
      desc: '갇힌 동료 냥이들을 구출하고, 무너진 마을을 다시 세워요.', art: 'rescue' },
    { no: 'CUT 3', title: '대장간부터 복구!', color: '#F7C873',
      desc: '대장간을 되살려 무기를 만들고, 6개 구역의 보스를 쓰러뜨립니다.', art: 'forge' }
  ],
  storyArt(kind){
    if (kind === 'thief') return '<svg viewBox="0 0 64 64"><circle cx="32" cy="28" r="15" fill="#3A2E45"/><path d="M18 20l-5-7 9 2zM46 20l5-7-9 2z" fill="#3A2E45"/><circle cx="26" cy="27" r="3" fill="#FFE066"/><circle cx="38" cy="27" r="3" fill="#FFE066"/><path d="M25 36q7 6 14 0" stroke="#FFE066" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M14 22q18-8 36 0" stroke="#FF8FAB" stroke-width="3" fill="none"/><circle cx="50" cy="44" r="9" fill="#F6C453"/><path d="M50 39v10M46 43h8" stroke="#8A5A12" stroke-width="2.4" stroke-linecap="round"/></svg>';
    if (kind === 'rescue') return '<svg viewBox="0 0 64 64"><circle cx="22" cy="30" r="11" fill="#FFF3E2" stroke="#C9A98A" stroke-width="2"/><path d="M15 21l-3-6 7 2zM29 21l3-6-7 2z" fill="#FFF3E2" stroke="#C9A98A" stroke-width="2"/><circle cx="19" cy="29" r="2" fill="#3A2A20"/><circle cx="26" cy="29" r="2" fill="#3A2A20"/><circle cx="44" cy="34" r="9" fill="#FFD9C2" stroke="#C9A98A" stroke-width="2"/><path d="M40 22l8 8M48 22l-8 8" stroke="#8FD8C0" stroke-width="3" stroke-linecap="round"/><path d="M30 46q8 6 16 0" stroke="#8FD8C0" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';
    return '<svg viewBox="0 0 64 64"><rect x="12" y="34" width="40" height="18" rx="5" fill="#D9A05B" stroke="#8A5A12" stroke-width="2"/><path d="M20 34V22a12 12 0 0124 0v12" fill="none" stroke="#B9B2A5" stroke-width="4"/><circle cx="32" cy="42" r="4" fill="#FFCF6B"/><path d="M44 16l4-6M50 22l7-3M38 14l1-7" stroke="#FFD166" stroke-width="3" stroke-linecap="round"/></svg>';
  },
  showOpening(){
    if (document.getElementById('n34Story')) return;
    let idx = 0;
    const W = document.createElement('div');
    W.id = 'n34Story';
    const render = () => {
      const c = this.STORY[idx];
      W.innerHTML = '<div class="st-card"><div class="st-art">' + this.storyArt(c.art) + '</div>' +
        '<div class="st-no">' + c.no + '</div><div class="st-title" style="color:' + c.color + '">' + c.title + '</div>' +
        '<div class="st-desc">' + c.desc + '</div>' +
        '<div class="st-dots">' + this.STORY.map((_, i) => '<i class="st-dot' + (i === idx ? ' on' : '') + '"></i>').join('') + '</div></div>' +
        '<div class="st-row"><button class="st-btn" data-st="skip">건너뛰기</button>' +
        '<button class="st-btn primary" data-st="next">' + (idx >= this.STORY.length - 1 ? '모험 시작!' : '다음') + '</button></div>';
    };
    render();
    document.getElementById('app').appendChild(W);
    W.addEventListener('click', (e) => {
      const b = e.target.closest('[data-st]');
      if (!b) return;
      NH.Audio.ui();
      if (b.dataset.st === 'skip') { this.closeOpening(); return; }
      if (idx >= this.STORY.length - 1){ this.closeOpening(); return; }
      idx++;
      render();
    });
    this.closeOpening = () => {
      NH.Progress.state.seenStory34 = 1;
      try { NH.Progress.save('story'); } catch (e){}
      const el = document.getElementById('n34Story');
      if (el) el.remove();
    };
  },

  /* ============================================================
   * 5) 지도 안개 — 방문한 구역만 밝게
   * ============================================================ */
  markSeen(zid){
    if (!zid || zid < 0) return;
    const P = this.st();
    if (P.fog.seen[zid]) return;
    P.fog.seen[zid] = 1;
    if (zid > 1) NH.UI && NH.UI.hint('새 구역 발견 · 지도에 기록했어요', 1600);
    this.saveSoon();
  },
  paintFog(ctx, S){
    const x0 = -70, x1 = 140, z0 = -114, z1 = 132;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const range = Math.max((x1 - x0), (z1 - z0)) / 2;
    const k = (S - 12) / (range * 2);
    const tx = x => S / 2 + (x - cx) * k;
    const ty = z => S / 2 + (z - cz) * k;
    const P = this.st();
    const R = Math.max(34, 46 * k);
    ctx.save();
    for (const zi of NH_DATA.ZONES){
      if (P.fog.seen[zi.id]) continue;
      const px = tx(zi.cx), py = ty(zi.cz);
      const g = ctx.createRadialGradient(px, py, R * 0.18, px, py, R);
      g.addColorStop(0, 'rgba(232,226,214,0.94)');
      g.addColorStop(0.72, 'rgba(214,206,192,0.88)');
      g.addColorStop(1, 'rgba(214,206,192,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6B5546';
      ctx.font = 'bold 9px Jua, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('미개척', px, py);
    }
    ctx.restore();
  },

  /* ============================================================
   * 프레임 업데이트
   * ============================================================ */
  update(dt){
    /* 3컷 오프닝 — 첫 모험 시작 시 1회 */
    if (!this._storyShown && NH.Game && NH.Game.started && !NH.Progress.state.seenStory34){
      this._storyShown = true;
      this.showOpening();
    }
    /* 가공 타이머 (0.5초 주기) */
    this._acc = (this._acc || 0) + dt;
    if (this._acc >= 0.5){
      this._acc = 0;
      this.tick(false);
      if (this.open_ && this.tab === 'craft') this.render(true);
    }
    /* 구역 방문 기록 */
    try {
      const zid = NH.World.zoneAt(NH.Hero.pos.x, NH.Hero.pos.z);
      if (zid > 0) this.markSeen(zid);
    } catch (e){}
    /* 황금 태엽 생쥐 */
    if (NH.Game && NH.Game.started && !NH.Dungeon.active && NH.Hero && !NH.Hero.dead){
      this._mouseT -= dt;
      if (this._mouseT <= 0 && !this.mouse) this.spawnMouse();
      if (this.mouse) this.updateMouse(dt);
    }
  },

  /* ============================================================
   * 5-1) 시설 「확인」 버튼용 근접 판정
   * ============================================================ */
  nearStation(h){
    if (!h) return null;
    const near = (x, z, r) => Math.hypot(h.pos.x - x, h.pos.z - z) <= r;
    const mk = (fn, label) => ({ kind: 'use', target: { kind: 'station', fn }, label: label || '사용' });
    try {
      /* 대장간 · 상점(창고) */
      const B = NH.World.buildings || {};
      if (B.forge && B.forge.mesh && near(B.forge.x, B.forge.z, 2.6 + (B.forge.scale || 1) * 1.15)) return mk(() => NH.UI.showForge(), '대장간');
      if (B.warehouse && B.warehouse.mesh && near(B.warehouse.x, B.warehouse.z, 2.6 + (B.warehouse.scale || 1) * 1.15)) return mk(() => NH.UI.showMerchant('sell'), '상점');
      /* 가공 공장 3종 */
      if (NH.Factory && NH.Factory.list){
        for (const b of NH.Factory.list){
          if (near(b.x, b.z, 3.1)) return mk(() => NH.UI.showFactory(b.kind), '가공');
        }
      }
      /* 오브 변환기 */
      if (NH.World.town && NH.World.town.converter){
        const cv = NH.World.town.converter;
        if (near(cv.x, cv.z, 2.55)) return mk(() => NH.UI.showConverter(), '변환');
      }
      /* 수거 창고 */
      if (NH.Workers && NH.Workers.barn){
        const b = NH.Workers.barn;
        if (near(b.x, b.z, 3.4)) return mk(() => NH.UI.showBarn(), '창고');
      }
      /* 제재소(제분) 발판 */
      if (NH.Nyang910 && NH.Nyang910.mill && near(NH.Nyang910.mill.padX, NH.Nyang910.mill.padZ, 2.4)){
        return mk(() => { NH.UI._modalSource = 'mill'; NH.Nyang910.openMill(); }, '제재소');
      }
      /* 봉인 관문 — 열쇠/물약이 있으면 「확인」으로 조기 돌파 */
      if (NH.World.barriers){
        for (const b of NH.World.barriers){
          if (!b.locked) continue;
          if (near(b.x, b.z, 4.2)){
            const has = NH.Progress.matCount('golden_key') > 0 || NH.Progress.matCount('vine_potion') > 0;
            return { kind: 'use', target: { kind: 'station', fn: () => NH.World.trySealUnlock(b.zone) }, label: has ? '봉인 해제' : '봉인' };
          }
        }
      }
      /* 가공 공방 · 일꾼 관리 */
      if (NH.World.town && NH.World.town.pad && near(NH.World.town.pad.x, NH.World.town.pad.z, 3.0)){
        return mk(() => this.open('craft'), '공방');
      }
    } catch (e){}
    return null;
  },

  /* ============================================================
   * 6) 가공 · 일꾼 관리 팝업 UI
   * ============================================================ */
  open(tab){
    this.open_ = true;                       /* open은 메서드명과 충돌 방지용 플래그 */
    this.tab = tab || this.tab || 'craft';
    this.ensureDom();
    this.wrap.classList.remove('hidden');
    NH.Input.locked = true;
    if (NH.UI){ NH.UI.modalOpen = true; NH.UI.invOpen = false; if (NH.UI.el && NH.UI.el.joy) NH.UI.el.joy.classList.add('hidden'); }
    NH.Input.move.x = 0; NH.Input.move.y = 0;
    this.render();
    NH.Audio.ui();
  },
  close(){
    this.open_ = false;
    if (this.wrap) this.wrap.classList.add('hidden');
    if (NH.UI){
      const others = !!document.querySelector('#invModal:not(.hidden)');
      if (!others && NH.UI) NH.UI.modalOpen = false;
      if (NH.UI.updateAll) NH.UI.updateAll();
    }
    if (!NH.UI || !NH.UI.modalOpen) NH.Input.locked = false;
  },
  ensureDom(){
    if (this.wrap) return;
    const w = document.createElement('div');
    w.className = 'n34-wrap hidden';
    w.id = 'n34Wrap';
    w.innerHTML = '<div class="n34-card">' +
      '<div class="n34-head"><h2 id="n34Title">가공 공방</h2><button class="n34-x" id="n34X" aria-label="닫기">✕</button></div>' +
      '<div class="n34-tabs"><button class="n34-tab on" data-n34tab="craft">가공 대기열</button><button class="n34-tab" data-n34tab="workers">일꾼 관리</button></div>' +
      '<div class="n34-body" id="n34Body"></div></div>';
    (document.getElementById('app') || document.body).appendChild(w);
    this.wrap = w;
    this.body = w.querySelector('#n34Body');
    w.addEventListener('click', (e) => {
      if (e.target === w) { this.close(); return; }
      const tabBtn = e.target.closest('[data-n34tab]');
      if (tabBtn){ this.tab = tabBtn.dataset.n34tab; this.render(); NH.Audio.ui(); return; }
      if (e.target.closest('#n34X')){ this.close(); return; }
      const b = e.target.closest('[data-n34]');
      if (!b) return;
      const act = b.dataset.n34;
      const v = b.dataset.v;
      if (act === 'start') this.start(v);
      else if (act === 'claim') this.claim(parseInt(v, 10));
      else if (act === 'claimAll') this.claimAll();
      else if (act === 'boost') this.boost(parseInt(v, 10));
      else if (act === 'prio') this.setPrio(b.dataset.k, v);
      else if (act === 'up') this.workerUpgrade(b.dataset.k);
      else if (act === 'gacha') { this.close(); if (NH.UI) NH.UI.openSheet('weapons'); }
    });
  },

  matLine(r){
    return r.from.map(f => {
      const have = NH.Progress.matCount(f[0]);
      return '<span class="' + (have >= f[1] ? 'ok' : 'no') + '" style="margin-right:6px">' + this.name(f[0]) + ' ' + have + '/' + f[1] + '</span>';
    }).join('');
  },

  render(quiet){
    if (!this.wrap || this.wrap.classList.contains('hidden')) return;
    this.wrap.querySelectorAll('[data-n34tab]').forEach(b => b.classList.toggle('on', b.dataset.n34tab === this.tab));
    const title = this.wrap.querySelector('#n34Title');
    const P = this.st();
    let h = '';
    if (this.tab === 'craft'){
      const slots = this.slots();
      if (title) title.textContent = '가공 공방 · ' + P.craft.length + '/' + slots;
      h += '<div class="n34-row" style="gap:8px"><div class="n34-info"><b>대기열 ' + P.craft.length + ' / ' + slots + '</b>' +
        '<small>가공은 10초~3분 30초 · 사냥 한 바퀴 돌고 오면 완성됩니다 (오프라인 진행)</small></div>' +
        (this.ready().length ? '<button class="n34-btn alt" data-n34="claimAll">모두 수령</button>' : '') + '</div>';
      if (P.craft.length){
        P.craft.forEach((j, i) => {
          const r = this.recipe(j.id);
          if (!r) return;
          const left = this.remain(j);
          const total = Math.max(1, (j.end - j.at) / 1000);
          const pct = Math.min(100, Math.round((1 - left / total) * 100));
          h += '<div class="n34-row"><div class="n34-ico">' + r.icon + '</div>' +
            '<div class="n34-info"><b>' + r.name + ' ×' + r.n + '</b>' +
            '<small>' + (left > 0 ? '남은 시간 ' + this.fmtTime(left) + ' · ' + pct + '%' : '완성! 수령하세요') + '</small>' +
            '<div class="n34-bar"><i style="width:' + (left > 0 ? pct : 100) + '%"></i></div></div>' +
            (left > 0
              ? '<button class="n34-btn small" data-n34="boost" data-v="' + i + '" ' + (NH.Progress.matCount('hourglass') ? '' : 'disabled') + '>⏳</button>'
              : '<button class="n34-btn alt" data-n34="claim" data-v="' + i + '">수령</button>') + '</div>';
        });
      } else {
        h += '<div class="n34-empty">대기열이 비어 있어요.<br>아래에서 재료를 골라 가공을 걸어두세요.</div>';
      }
      h += '<div class="n34-row" style="background:#FFF6E4"><div class="n34-info"><b>냥이 모래시계</b>' +
        '<small>가공을 즉시 완료 · 황금 태엽 생쥐·보스 드롭</small></div><span class="n34-tag">⏳ ' + NH.Progress.matCount('hourglass') + '</span></div>';
      let line = '';
      for (const r of this.RECIPES){
        if (r.line !== line){ line = r.line; h += '<div class="n34-sec">' + line + ' 라인</div>'; }
        const can = this.canStart(r);
        h += '<div class="n34-row"><div class="n34-ico">' + r.icon + '</div>' +
          '<div class="n34-info"><b>' + r.name + ' ×' + r.n + ' <span class="n34-tag">' + this.fmtTime(r.time) + '</span></b>' +
          '<small>' + this.matLine(r) + '</small>' +
          '<small style="opacity:.8">' + r.use + '</small></div>' +
          '<button class="n34-btn" data-n34="start" data-v="' + r.id + '" ' + (can ? '' : 'disabled') + '>가공</button></div>';
      }
    } else {
      if (title) title.textContent = '일꾼 관리';
      const list = this.workerList();
      if (!list.length){
        h += '<div class="n34-empty">아직 고용한 일꾼이 없어요.<br>마을 건설 탭에서 「벌목꾼 오두막 · 광부 오두막」을 지으면 고용됩니다.</div>';
      } else {
        for (const it of list){
          const w = it.w;
          const kind = w.kind;
          const lv = this.workerLv(kind);
          const prio = this.st().wk.prio[kind] || (kind === 'miner' ? 'ore' : 'wood');
          const pr = [['wood', '원목 우선'], ['ore', '광석 우선'], ['balance', '균형']];
          h += '<div class="n34-row"><div class="n34-ico">' + this.workerThumb(kind) + '</div>' +
            '<div class="n34-info"><b>' + (kind === 'miner' ? '광부 냥이' : '벌목꾼 냥이') + ' · Lv.' + lv + '</b>' +
            '<small>현재 작업 <span class="ok">' + it.job + '</span></small>' +
            '<div style="display:flex;gap:4px;margin-top:6px;flex-wrap:wrap">' +
            pr.map(p => '<button class="n34-btn small' + (p[0] === prio ? ' alt' : '') + '" data-n34="prio" data-k="' + kind + '" data-v="' + p[0] + '">' + p[1] + '</button>').join('') +
            '</div></div>' +
            '<button class="n34-btn' + (lv >= 5 ? '' : ' alt') + '" data-n34="up" data-k="' + kind + '" ' + (lv >= 5 ? 'disabled' : '') + '>' +
            (lv >= 5 ? 'MAX' : '강화 ' + NH.Util.fmt(120 * lv * lv)) + '</button></div>';
        }
      }
      h += '<div class="n34-row" style="background:#FFF6E4"><div class="n34-info"><b>도우미 작업 우선순위</b>' +
        '<small>원목/광석 우선을 고르면 일꾼이 그 자원만 캐서 창고에 쌓아둡니다.</small></div></div>';
      h += '<div class="n34-row"><div class="n34-info"><b>뽑기 천장</b>' +
        '<small>60회마다 전설 확정 · 현재 ' + (NH.Progress.state.pity || 0) + ' / ' + NH_DATA.GACHA.PITY + '</small>' +
        '<div class="n34-pity"><div class="n34-bar"><i style="width:' + Math.min(100, Math.round((NH.Progress.state.pity || 0) / NH_DATA.GACHA.PITY * 100)) + '%"></i></div>' +
        '<small>' + (NH.Progress.state.pity || 0) + '/' + NH_DATA.GACHA.PITY + '</small></div></div>' +
        '<button class="n34-btn" data-n34="gacha">뽑기</button></div>';
    }
    this.body.innerHTML = h;
  },

  /* 일꾼 3D 썸네일 (한 번만 렌더해 캐시) */
  workerThumb(kind){
    this._thumb = this._thumb || {};
    if (this._thumb[kind]) return '<img alt="" src="' + this._thumb[kind] + '">';
    try {
      const S = 96;
      const cv = document.createElement('canvas');
      cv.width = cv.height = S;
      const rv = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
      rv.setPixelRatio(1); rv.setSize(S, S, false);
      if ('outputEncoding' in rv) rv.outputEncoding = THREE.sRGBEncoding;
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight('#FFF9EC', '#D8C39E', 1.3));
      const key = new THREE.DirectionalLight('#FFFFFF', 1.2); key.position.set(2.4, 3.6, 3.2); sc.add(key);
      const model = NH.Cat.build({ npc: true, fur: kind === 'miner' ? '#DCE8F7' : '#FFF3E2', stripe: kind === 'miner' ? '#AFC6E4' : '#EFC083' });
      const root = model.rig.root;
      if (kind === 'miner'){
        const helm = NH.Parts.sph(0.33, NH.Parts.clay('#FBBF24', { roughness: 0.42, metalness: 0.25 }), 14);
        helm.scale.set(1, 0.68, 1); helm.position.y = 1.58; root.add(helm);
      } else {
        const band = NH.Parts.torus(0.28, 0.05, NH.Parts.clay('#DC2626', { roughness: 0.7 }), 16);
        band.position.y = 1.52; band.rotation.x = Math.PI / 2; root.add(band);
      }
      sc.add(root);
      root.rotation.y = 0.28;
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
      cam.position.set(0.3, 1.35, 3.4); cam.lookAt(0, 0.95, 0);
      rv.render(sc, cam);
      const url = cv.toDataURL('image/png');
      this._thumb[kind] = url;
      try { rv.dispose(); } catch (e){}
      try { rv.forceContextLoss && rv.forceContextLoss(); } catch (e){}   /* WebGL 컨텍스트 즉시 반납 */
      return '<img alt="" src="' + url + '">';
    } catch (e){ return kind === 'miner' ? '⛏️' : '🪓'; }
  }
};
