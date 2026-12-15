/* ============================================================
 * 냥이 무쌍 · 메인 루프
 * ============================================================ */
window.NH = window.NH || {};

/* 간단 EventBus */
NH.Bus = {
  map: {},
  on(ev, fn){ (this.map[ev] = this.map[ev] || []).push(fn); },
  emit(ev, data){ (this.map[ev] || []).forEach(fn => { try { fn(data); } catch (e) { console.warn(e); } }); }
};

NH.Game = {
  started: false,
  elapsed: 0,
  lastTs: 0,
  schedules: [],
  saveTimer: 0,
  hintTimer: 0,
  introStep: 0,
  errorShown: false,
  raf: 0,

  /* 10차 (?v=31): 5초 주기 자동 저장 */
  SAVE_EVERY: 5.0,
  /* 10차: 히트스톱 — 강한 타격 순간 전투/물리 dt만 0.032초 정지 */
  hitStop: { t: 0, cd: 0, lastAt: 0, dur: 0.032, count: 0, frames: 0, lastKind: '', enabled: true },
  /* 11차 D: 저스트 회피 슬로모션 타이머 */
  slowT: 0,
  slowScale: 0.34,

  init(){
    try {
      const offline = NH.Progress.init();
      NH.Progress.state.bossReadyAt = {};
      NH.World.init(document.getElementById('stage'));
      if (NH.Dungeon) NH.Dungeon.init();
      NH.FX.init(NH.World.scene, NH.World.camera, document.getElementById('stage'));
      /* 9-14차: 무기별·속성별 공격 이펙트 풀 */
      if (NH.FX14) NH.FX14.init(NH.World.scene);
      /* 10차: 초승달 슬래시 궤적 풀 (FX14와 별도 레이어로 공존) */
      if (NH.FX31) NH.FX31.init(NH.World.scene);
      /* 10차: 첫 사용자 입력에서 AudioContext 언락 */
      if (NH.Audio) { NH.Audio.bindUnlock(); NH.Audio.setMuted(!!NH.Progress.state.muted); }
      NH.Projectiles.init(NH.World.scene);
      NH.Loot.init(NH.World.scene);
      NH.Hero.init(NH.World.scene);
      NH.World.setHero(NH.Hero);
      /* 이미 해금된 구역 장벽 열기 */
      for (let z = 2; z <= NH_DATA.ZONES.length; z++){
        if (NH.Progress.state.zoneMax >= z) NH.World.setBarrierOpen(z, true);
      }
      /* 건물 상태 반영 */
      for (const id in NH.Progress.state.buildings) NH.World.refreshBuilding(id, NH.Progress.state.buildings[id]);
      NH.UI.init();
      /* 9-10차: 순차 해금·제재소·미니게임·신규 소품 */
      if (NH.Nyang910){ try { NH.Nyang910.init(); } catch (e){ console.warn('n10 init', e); } }
      /* 9-11차: 마을 거리 건물 3종 */
      if (NH.Nyang911){ try { NH.Nyang911.init(); } catch (e){ console.warn('n11 init', e); } }
      /* 9-12차: 튜토리얼 · 시선 따라가기 */
      if (NH.P912){ try { NH.P912.init(); } catch (e){ console.warn('p912 init', e); } }
      /* 9-13차: 가방/창고·도우미·분해·보물상자·퀵슬롯 */
      if (NH.P913){ try { NH.P913.init(); } catch (e){ console.warn('p913 init', e); } }
      /* 11차 배치 C: 가공 타이머 · 일꾼 관리 · 황금 태엽 생쥐 · 3컷 오프닝 */
      if (NH.P934){ try { NH.P934.init(); } catch (e){ console.warn('p934 init', e); } }
      /* 11차 배치 D: 무기 스킬 · 장신구 · 속성 연쇄 · 저스트 회피 · 미용실 */
      if (NH.P935){ try { NH.P935.init(); } catch (e){ console.warn('p935 init', e); } }
      /* 11차 배치 E: 사다리 등반 · 미로 관문 · 무한 수련탑 · 최종 보스 3페이즈 */
      if (NH.P936){ try { NH.P936.init(); } catch (e){ console.warn('p936 init', e); } }
      /* 11차 배치 B: GLB 기사 하이브리드 대신 절차적 3D 고양이 기사(redesign_3_hero.png 1:1) 사용
         → 장비창 마네킹과 필드 주인공이 같은 모델을 공유한다 */
      NH.Hero.useProceduralCat = true;
      /* 8차: 펫 부화기 + 동행 펫 */
      if (NH.Pets){
        try {
          NH.Pets.ensure();
          NH.Pets.spawnNest();
          NH.Pets.spawnVisuals();
        } catch (e){ console.warn('pets init', e); }
      }
      if (NH.Gear){ try { NH.Gear.ensure(); NH.Gear.refresh(); } catch (e){ console.warn(e); } }
      /* 10차: 상단 사운드 토글을 저장된 설정과 동기화 (아이콘·aria 한 곳에서) */
      NH.UI.syncSound();
      NH.UI.el.auto.classList.toggle('on', NH.Input.autoHunt);
      NH.UI.el.auto.classList.toggle('off', !NH.Input.autoHunt);
      const ast = document.getElementById('autoState'); if (ast) ast.textContent = NH.Input.autoHunt ? 'ON' : 'OFF';
      document.getElementById('title').classList.remove('hidden');
      document.body.classList.add('title-mode');
      document.getElementById('loading').classList.add('hidden');
      this.offline = offline;
      /* 렌더 한 번 */
      this.lastTs = performance.now();
      this.loop(this.lastTs);
      window.__NH = this;
    } catch (e){
      console.error('init failed', e);
      const el = document.getElementById('loading');
      if (e && e.message === 'WEBGL_BLOCKED'){
        el.classList.remove('loading');
        el.className = 'webgl-fail';
        el.innerHTML = '<div class="wf-card"><div class="wf-ico">🐱</div><h2>3D 그래픽을 켤 수 없어요</h2>' +
          '<p>피클 앱 내장 웹뷰에서 WebGL(3D)이 차단된 경우입니다.<br>Safari에서 웹 주소로 열면 정상 동작합니다.</p>' +
          '<p class="wf-small">설정 → 브라우저/GitHub Pages 주소로 열기<br>또는 피클 앱을 최신 버전으로 업데이트해 주세요.</p>' +
          '<button onclick="location.reload()">다시 시도</button></div>';
      } else {
        el.textContent = '초기화 실패: ' + (e && e.message ? e.message : '알 수 없는 오류');
        el.innerHTML += '<br><button onclick="location.reload()" style="margin-top:12px;padding:8px 16px;border-radius:10px">다시 시도</button>';
      }
    }
  },

  start(){
    if (this.started) return;
    this.started = true;
    document.getElementById('title').classList.add('hidden');
    document.body.classList.remove('title-mode');
    NH.Audio.resume();
    NH.Audio.fanfare('levelup');
    NH.Game.lastTs = performance.now();
    const o = this.offline;
    if (o && (o.gold > 0 || o.wood > 0 || o.plank > 0)){
      /* 9-13차: 오프라인 보상 카드 — 튜토리얼·시선 따라가기 중에는 순서를 비켜 준다 */
      if (NH.P913) NH.P913.queueOffline(o);
      else setTimeout(() => NH.UI.toast('오프라인 보상: ' + NH.Util.fmt(o.gold) + ' 골드 · EXP +' + NH.Util.fmt(o.xp || 0) + ' (' + o.mins + '분)', 'gold'), 700);
    }
    if (!NH.Progress.state.seenIntro){
      NH.Progress.state.seenIntro = true;
      NH.UI.hint('드래그해서 이동 · 자동으로 사냥해요!\n가방이 차면 마을 초록 원에서 정산', 6000);
    }
    /* 9-12차: 첫 모험이면 5단계 튜토리얼 시작 (스킵 가능) */
    if (NH.Tut){ try { NH.Tut.maybeStart(); } catch (e){ console.warn('tut start', e); } }
    /* 보스 준비 상태 갱신 */
    NH.UI.updateAll();
    NH.Progress.save();
    /* 9-5차: 현재 구역 적정 레벨 안내 */
    try { NH.UI.showZoneBanner(NH.World.zoneAt(NH.Hero.pos.x, NH.Hero.pos.z)); } catch (e) {}
  },

  /* ---------- 8차: [모험 시작] / [새로 시작] ---------- */
  startAdventure(){
    if (this._lockStart) return;
    this._lockStart = true;
    setTimeout(() => { this._lockStart = false; }, 500);
    const st = NH.Save.status();
    if (st === 'bad'){
      /* 손상된 세이브 → 에러 없이 초기 상태로 안전 복구 */
      try { NH.Save.clear(); } catch (e) {}
      NH.Progress.state = NH.Progress.defaults();
      NH.Progress.applySettings();
      NH.Progress.save();
      try { NH.World.rebuildFromState && NH.World.rebuildFromState(); } catch (e) {}
      NH.UI.toast('저장 데이터가 손상되어 새 모험으로 복구했습니다', 'warn');
      this.start();
      return;
    }
    const fresh = !NH.Progress.state.seenIntro && NH.Progress.state.level <= 1;
    this.start();
    if (st === 'ok' && !fresh){
      setTimeout(() => NH.UI.toast('Lv.' + NH.Progress.state.level + ' · 이어서 모험을 시작합니다', 'good'), 300);
    } else {
      setTimeout(() => NH.UI.toast('새 모험을 시작합니다', 'gold'), 300);
    }
  },

  askNewGame(){
    if (this._lockReset) return;
    this._lockReset = true;
    setTimeout(() => { this._lockReset = false; }, 400);
    const st = NH.Save.status();
    if (st !== 'ok'){
      /* 세이브 없음 → 즉시 초기화 후 시작 */
      NH.Progress.reset();
      location.reload();
      return;
    }
    NH.UI.openModal(
      '<div class="confirm-body">' +
      '<div class="confirm-ico">' + (NH.InvUI ? NH.InvUI.icon('trash', 34) : '') + '</div>' +
      '<h2>새로 시작</h2>' +
      '<p>기존 진행 데이터가 초기화됩니다.<br>새로 시작하시겠습니까?</p>' +
      '<div class="confirm-btns">' +
      '<button class="big-btn alt" data-act="closeModal">취소</button>' +
      '<button class="big-btn danger" data-act="newgameYes">확인 (새로 시작)</button>' +
      '</div></div>', '새로 시작');
  },

  schedule(delay, fn){
    this.schedules.push({ t: this.elapsed + delay, fn });
  },

  /* 10차: 히트스톱 트리거 — 최소 재발동 간격으로 연속 타격 시 끊김 방지 */
  hitStopTrigger(kind, sec){
    const H = this.hitStop;
    if (!H.enabled) return false;
    const now = (window.performance ? performance.now() : Date.now()) / 1000;
    if (now - H.lastAt < 0.085) return false;
    H.lastAt = now;
    H.t = Math.max(H.t, sec || H.dur);
    H.count++;
    H.lastKind = kind || '';
    return true;
  },
  /* 히트스톱 중이면 전투 dt를 0으로 (렌더·이펙트·카메라는 계속) */
  hitStopStep(dt){
    const H = this.hitStop;
    if (H.t <= 0) return dt;
    H.t = Math.max(0, H.t - dt);
    H.frames++;
    return 0;
  },
  /* 10차: 5초 자동 저장 (실게임 dt 기준) */
  saveTick(dt){
    this.saveTimer += dt;
    if (this.saveTimer >= this.SAVE_EVERY){
      this.saveTimer = 0;
      try { NH.Progress.save('auto'); } catch (e) { console.warn('autosave', e); }
    }
  },

  loop(ts){
    this.raf = requestAnimationFrame(t => this.loop(t));
    const raw = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(Math.max(raw, 0), 0.05);
    if (this.paused){ NH.World.renderer.render(NH.World.scene, NH.World.camera); return; }
    this.elapsed += dt;
    try {
      this.update(dt);
      NH.World.renderer.render(NH.World.scene, NH.World.camera);
    } catch (e){
      console.error('loop error', e);
      this.safeRestart(e);
    }
  },

  update(dt){
    /* 10차: 히트스톱 — 이 프레임의 전투/물리 dt (렌더 프레임은 그대로) */
    const gdt = this.hitStopStep(dt);
    /* 예약 */
    for (let i = this.schedules.length - 1; i >= 0; i--){
      if (this.elapsed >= this.schedules[i].t){
        const fn = this.schedules[i].fn;
        this.schedules.splice(i, 1);
        try { fn(); } catch (e){ console.warn(e); }
      }
    }
    /* 모달/시트/지도/인벤토리가 열려 있으면 전투 일시정지 */
    const uiPause = !!(NH.UI && (NH.UI.modalOpen || NH.UI.sheetOpen || NH.UI.worldMapOpen || (NH.InvUI && NH.InvUI.open)));
    if (this.started && uiPause){
      NH.UI.tick(dt);
      /* 9-13차: 모달/시트 중에도 튜토리얼 단계·퀵슬롯·오프라인 카드가 진행되게 */
      if (NH.P912) NH.P912.update(dt);
      if (NH.P913) NH.P913.update(dt);
      if (NH.P934) NH.P934.update(dt);
      if (NH.P935) { try { NH.P935.update(dt); } catch (e){} }
      if (NH.P936) { try { NH.P936.update(dt); } catch (e){} }
      this.saveTick(dt);
    } else if (this.started){
      /* 11차 D: 저스트 회피 슬로모션 — 전투/물리 dt만 느리게 (UI·렌더는 그대로) */
      const sdt = gdt * ((NH.P935 && NH.P935.timeScale) ? NH.P935.timeScale() : 1);
      NH.Hero.update(sdt, this.elapsed);
      NH.Enemies.update(sdt, this.elapsed);
      NH.Projectiles.update(sdt);
      NH.Loot.update(sdt, this.elapsed);
      if (NH.Pets) NH.Pets.update(sdt, this.elapsed);
      if (NH.Portal) NH.Portal.update(sdt);
      if (NH.Land) NH.Land.update(sdt, this.elapsed);
      if (NH.Destruct) NH.Destruct.update(sdt, this.elapsed);
      if (NH.Nyang910) NH.Nyang910.update(sdt, this.elapsed);
      if (NH.Nyang911) NH.Nyang911.update(sdt, this.elapsed);
      if (NH.P912) NH.P912.update(sdt);
      if (NH.P913) NH.P913.update(sdt);
      if (NH.P934) NH.P934.update(sdt);
      if (NH.P935) { try { NH.P935.update(dt); } catch (e){} }
      if (NH.P936) { try { NH.P936.update(dt); } catch (e){} }
      this.bossLogic(sdt);
      if (NH.Dungeon) NH.Dungeon.update(sdt, this.elapsed);
      NH.UI.tick(dt);
      /* 10차: 5초 자동 저장 */
      this.saveTick(dt);
      /* 무기 사거리 링 갱신 */
      if (NH.Hero.model) NH.Hero.model.rig.ringUpdate && NH.Hero.model.rig.ringUpdate();
    } else {
      /* 타이틀: 카메라 천천히 회전 */
      NH.World.camState.pos.x = NH.Util.damp(NH.World.camState.pos.x, Math.sin(this.elapsed * 0.15) * 3, 0.6, dt);
      NH.World.camState.pos.y = NH.Util.damp(NH.World.camState.pos.y, 12, 0.6, dt);
      NH.World.camState.pos.z = NH.World.camState.pos.z || 22;
      NH.World.camera.position.set(NH.World.camState.pos.x, NH.World.camState.pos.y, NH.World.camState.pos.z);
      NH.World.camera.lookAt(0, 1.1, 0);
      if (NH.Hero.model) NH.Hero.model.update(dt, { speedRatio: 0, moving: false });
    }
    NH.FX.update(dt);
    if (NH.FX14) NH.FX14.update(dt);
    if (NH.FX31) NH.FX31.update(dt);
    NH.World.update(dt, this.elapsed);
  },

  bossLogic(dt){
    const h = NH.Hero;
    const st = NH.Progress.state;
    if (NH.Dungeon && NH.Dungeon.active) return;
    if (NH.Enemies.boss && NH.Enemies.boss.alive) return;
    const zone = NH.World.zoneAt(h.pos.x, h.pos.z);
    if (zone <= 0) return;
    /* 현재 구역의 보스 제단에 가까워지면 보스 등장 (레벨 3 이상) */
    if (zone > st.zoneMax) return;
    const zi = NH_DATA.ZONES[zone - 1];
    if (!zi || !zi.boss) return;
    const nearGate = Math.hypot(h.pos.x - zi.boss.x, h.pos.z - zi.boss.z) < 15;
    if (nearGate && NH.Progress.bossReady(zone) && st.level >= 3 && !h.dead){
      NH.Enemies.spawnBoss(zone);
    }
  },

  safeRestart(err){
    if (this.errorShown) return;
    this.errorShown = true;
    const d = document.createElement('div');
    d.className = 'restart-overlay';
    d.innerHTML = '<div class="ro-card"><h2>⚠️ 잠깐 문제가 생겼어요</h2><p>' + (err && err.message ? String(err.message).slice(0, 120) : '') +
      '</p><button id="safeRestartBtn">안전 재시작</button></div>';
    document.body.appendChild(d);
    d.querySelector('#safeRestartBtn').addEventListener('click', () => {
      NH.Progress.save();
      location.reload();
    });
  },

  /* 테스트/치트 훅 */
  debug: {
    spawnAt(id, x, z){ return NH.Enemies.spawnAt(id, x, z, false); },
    eliteAt(id, x, z){ return NH.Enemies.spawnAt(id, x, z, false, true); },
    spawnItem(t, x, z){ return NH.Loot._add(t, new THREE.Vector3(x, NH.World.getGroundHeight(x, z) + 0.6, z)); },
    ground(x, z){ return NH.World.getGroundHeight(x, z); },
    bossNow(){ const z = NH.World.zoneAt(NH.Hero.pos.x, NH.Hero.pos.z); return NH.Enemies.spawnBoss(z > 0 ? z : 1); },
    /* 9-4차 검증 훅 */
    giantChest(){ return NH.Destruct && NH.Destruct.spawnGiant(NH.Hero.pos.x + 3.6, NH.Hero.pos.z + 1.2); },
    landInfo(){ return (NH.Land ? NH.Land.sites : []).map(s => ({ id: s.def.id, x: +s.x.toFixed(1), z: +s.z.toFixed(1), done: s.done, delivered: NH.Land.delivered(s), total: NH.Land.total(s) })); },
    goLand(id, off){
      const site = (NH.Land ? NH.Land.sites : []).find(s => s.def.id === id);
      if (!site) return null;
      const f = NH.Land.front(site);
      const d = off == null ? 0 : off;
      this.teleport(f.x + Math.sin(site.rot) * d, f.z + Math.cos(site.rot) * d);
      return { x: site.x, z: site.z, front: f };
    },
    destructInfo(){ return { cut: NH.Destruct.cut.length, smash: NH.Destruct.smash.length, giant: !!NH.Destruct.giant }; },
    openNearChest(){ const h = NH.Hero; const c = NH.World.chests.find(c => c.alive && Math.hypot(c.x - h.pos.x, c.z - h.pos.z) < 30); if (!c) return null; this.teleport(c.x, c.z + 2.4); return { x: c.x, z: c.z }; },
    teleport(x, z){ NH.Hero.pos.set(x, NH.World.getGroundHeight(x, z), z); NH.Hero.rig.root.position.set(x, NH.Hero.pos.y, z); },
    fillBag(){ const cap = NH.Progress.bagCap(); while (NH.Loot.bag.length < cap) NH.Loot.bag.push({ type: 'stone', value: 5, bag: 'stone' }); NH.UI.updateBag(); },
    state(){ return NH.Progress.state; },
    give(k, n){ NH.Progress.addResource(k, n == null ? 20 : n); },
    dungeon(){ return NH.Dungeon.debug; },
    nodeAt(kind){ return NH.World.nodes.filter(n => !kind || n.kind === kind).map(n => ({ kind: n.kind, x: n.x, z: n.z, state: n.state, prog: n.growthProgress })); },
    /* 테스트: 모든 건설 부지를 즉시 완공 */
    completePads(){
      for (const pad of NH.Construction.pads){
        if (pad.done) continue;
        let guard = 0;
        while (NH.Construction.step(pad) && guard++ < 3000){}
        if (NH.Construction.delivered(pad.def) >= NH.Construction.total(pad.def)) NH.Construction.complete(pad);
      }
      return NH.Construction.pads.map(p => p.def.id + ':' + !!p.done);
    },
    /* 테스트: 새 드롭 전종을 플레이어 주변에 뿌린다 */
    dropAll(){
      const types = Object.keys(NH.Loot.defs);
      types.forEach((t, i) => {
        const a = (i / types.length) * Math.PI * 2;
        NH.Loot._add(t, new THREE.Vector3(NH.Hero.pos.x + Math.cos(a) * 2.8, (NH.Hero.pos.y || 0) + 1.6, NH.Hero.pos.z + Math.sin(a) * 2.8));
      });
      return types.length;
    },
    mats(n){ const s = NH.Progress.state; s.mats = s.mats || {}; for (const k of ['plank','brick','iron_ingot','wool','honey','spore_cap','spore_jelly','soul_orb','ghost_cloth','rusty_scrap','rough_leather','goblin_badge','rune_crystal','crown_jelly_core','gem_ruby','gem_sapphire','gem_emerald','rune_tablet','pet_egg','golden_key','pine_resin','wild_herb']) s.mats[k] = n == null ? 20 : n; s.bread = 40; s.wheat = 60; s.fish = 0; NH.UI.updateWallet(); return s.mats; },
    /* 테스트: 지정 스텝만큼 게임 루프를 고정 dt로 돌린다 */
    settle(n, dt){
      const d = dt == null ? 0.05 : dt;
      const steps = n == null ? 40 : n;
      for (let i = 0; i < steps; i++){
        NH.Game.elapsed += d;
        const el = NH.Game.elapsed;
        try {
          NH.Hero.update(d, el);
          NH.Enemies.update(d, el);
          NH.Loot.update(d, el);
          if (NH.Land) NH.Land.update(d, el);
          if (NH.Destruct) NH.Destruct.update(d, el);
          if (NH.P912) NH.P912.update(d);
          if (NH.P913) NH.P913.update(d);
          if (NH.P936) { try { NH.P936.update(d); } catch (e){} }
          NH.FX.update(d);
          if (NH.FX14) NH.FX14.update(d);
          NH.World.update(d, el);
          NH.UI.tick(d);
        } catch (e){ console.warn(e); }
      }
      this.lastTs = performance.now();
      return this.elapsed;
    },
    /* 9-13차 검증 훅 */
    n13(){
      const P = NH.P913;
      return {
        bagCap: P.bagCap(), bagPct: +P.bagPct().toFixed(3), bagLv: P.st().bagLv,
        storeCap: P.storeCap(), storeTotal: P.storeTotal(),
        helperCats: P.helperCats(), helperCarry: P.helperCarry(), cats: P.cats.length,
        carrying: P.cats.reduce((a, c) => a + (c.active ? c.carry.length : 0), 0),
        temp: P.temp.length, chests: P.chests.length,
        opened: P.chests.filter(c => c.opened).length,
        quick: JSON.parse(JSON.stringify(P.st().quick)), qcd: JSON.parse(JSON.stringify(P.st().qcd))
      };
    },
    giveQuick(id, n){ NH.P913.addQuick(id, n == null ? 3 : n); return NH.P913.st().quick; },
    openChestNear(){ const h = NH.Hero; const c = NH.P913.chests.filter(x => !x.opened).sort((a, b) => Math.hypot(a.x - h.pos.x, a.z - h.pos.z) - Math.hypot(b.x - h.pos.x, b.z - h.pos.z))[0]; if (!c) return null; this.teleport(c.x, c.z + 1.6); return { x: c.x, z: c.z }; },
    offlineNow(sec){ const s = NH.Progress.state; s.lastSave = Date.now() - (sec || 7200) * 1000; const o = NH.P913.computeOffline(s); NH.P913.queueOffline(o); return o; },
    /* 9-14차 검증 훅 */
    n14(){ return NH.FX14 ? NH.FX14.status() : null; },
    /* 10차 검증 훅 — 저장/오디오/히트스톱/카메라/초승달 */
    p10(){
      return {
        version: 31,
        save: NH.Save.status_all(),
        autosave: { every: NH.Game.SAVE_EVERY, timer: +NH.Game.saveTimer.toFixed(2), lastSave: NH.Progress.state ? NH.Progress.state.lastSave : 0 },
        audio: NH.Audio.status(),
        hitStop: { t: +NH.Game.hitStop.t.toFixed(4), dur: NH.Game.hitStop.dur, count: NH.Game.hitStop.count, frames: NH.Game.hitStop.frames, lastKind: NH.Game.hitStop.lastKind, enabled: NH.Game.hitStop.enabled },
        shake: { enabled: !!NH.World.shakeEnabled, amount: +NH.World.camState.shake.toFixed(3), t: +NH.World.camState.shakeT.toFixed(2) },
        crescent: NH.FX31 ? NH.FX31.status() : null
      };
    },
    hitstopNow(kind){ return NH.Game.hitStopTrigger(kind || 'debug', 0.032); },
    muteNow(m){ NH.Audio.setMuted(m === undefined ? !NH.Audio.muted : !!m); return NH.Audio.muted; },
    saveNow(reason){ return NH.Progress.flush(reason || 'debug'); },
    equipOne(id, grade, lvl){
      const st = NH.Progress.state;
      const w = NH.Progress.addWeapon(id, grade || 'NORMAL', true);
      w.level = lvl || 1;
      st.equipped = [w.uid, null, null, null, null, null];
      NH.Hero.refreshWeapons(false);
      return {
        uid: w.uid, baseId: w.baseId, grade: w.grade, level: w.level,
        elem: NH.FX14.elemOf(w), shape: NH.FX14.shapeOf(w), tier: NH.FX14.tierOf(w),
        type: NH_DATA.WEAPON.typeOf(w).id
      };
    },
    fxHit(id, grade, lvl, ang){
      const st = NH.Progress.state;
      const w = NH.Progress.addWeapon(id, grade || 'RARE', true);
      w.level = lvl || 1;
      NH.FX14.hit({ inst: w, x: NH.Hero.pos.x, z: NH.Hero.pos.z, gy: NH.Hero.pos.y, ang: ang == null ? NH.Hero.facing : ang });
      return { elem: NH.FX14.elemOf(w), shape: NH.FX14.shapeOf(w), tier: NH.FX14.tierOf(w) };
    }
  }
};

NH.Game.paused = false;
/* 10차: 5초 자동 저장 + 탭 전환/앱 종료 시 즉시 flush (사파리 pagehide 포함) */
document.addEventListener('visibilitychange', () => {
  if (document.hidden){
    NH.Game.paused = true;
    try { NH.Progress.flush('hidden'); } catch (e) {}
    try { if (NH.Audio.ctx && NH.Audio.ctx.state === 'running') NH.Audio.ctx.suspend(); } catch (e) {}
  } else {
    NH.Game.paused = false;
    NH.Game.lastTs = performance.now();
    /* 10차: 탭이 돌아오면 저장 소유권 재확인 (사파리 중복 탭 대비) */
    try { if (NH.Save && NH.Save.recheck) NH.Save.recheck(); } catch (e) {}
    NH.Audio.resume();
  }
});
window.addEventListener('focus', () => { try { if (NH.Save && NH.Save.recheck) NH.Save.recheck(); } catch (e) {} });
window.addEventListener('pagehide', () => {
  try { NH.Progress.flush('pagehide'); } catch (e) {}
});
window.addEventListener('beforeunload', () => {
  try { NH.Progress.flush('unload'); } catch (e) {}
});
document.addEventListener('freeze', () => {
  try { NH.Progress.flush('freeze'); } catch (e) {}
});

window.addEventListener('DOMContentLoaded', () => NH.Game.init());
window.addEventListener('error', (e) => console.error('window error', e.message));
