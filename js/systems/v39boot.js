/* ============================================================
 * 냥이 무쌍 · 11차 배치 H (?v=39) · 부트스트랩
 *  - 월드 생성 + GLB 비동기 로드가 끝난 뒤 v39 청소/배치를 한 번만 적용
 *  - 건설 패널에 "부지로 가기" 섹션 주입
 *  - 미용실 스킨 변경 → 얼굴 데칼 동기화
 *  - HUD 아이콘/경고 펄스 갱신 루프
 * ============================================================ */
(function(){
  if (!window.NH) return;
  const B = NH.V39Boot = { done: 0, passes: 0, errors: [] };

  function tryPanel(){
    try {
      if (!NH.UI || !NH.UI.panelBuild || NH.UI.panelBuild.__v39) return;
      const orig = NH.UI.panelBuild;
      const wrapped = function(){
        let html = orig.apply(this, arguments);
        try { if (NH.V39Plot) html += NH.V39Plot.panelHTML(); } catch (e){}
        return html;
      };
      wrapped.__v39 = 1;
      NH.UI.panelBuild = wrapped;
    } catch (e){}
  }
  function trySkin(){
    try {
      if (!NH.P935 || !NH.P935.applySkin || NH.P935.applySkin.__v39) return;
      const orig = NH.P935.applySkin;
      const wrapped = function(model){
        const r = orig.apply(this, arguments);
        try { if (NH.Cat39) NH.Cat39.refresh(model); } catch (e){}
        return r;
      };
      wrapped.__v39 = 1;
      NH.P935.applySkin = wrapped;
    } catch (e){}
  }

  function applyAll(tag){
    B.passes++;
    try { if (NH.V39HUD) NH.V39HUD.apply(); } catch (e){ B.errors.push('hud:' + e.message); }
    try { if (NH.V39 && !NH.V39.applied) NH.V39.apply(); } catch (e){ B.errors.push('world:' + e.message); }
    try { if (NH.V39 && NH.V39.applied && tag !== 'first') NH.V39.sweepAgain(); } catch (e){ B.errors.push('sweep:' + e.message); }
    try { if (NH.V39Plot) NH.V39Plot.apply(); } catch (e){ B.errors.push('plot:' + e.message); }
    tryPanel(); trySkin();
    B.done = 1;
  }

  function boot(){
    let tries = 0;
    const wait = function(){
      tries++;
      const ok = !!(window.NH && NH.World && NH.World.scene && NH.World.scene.children.length > 8);
      if (!ok && tries < 240){ return setTimeout(wait, 120); }
      applyAll('first');
      /* GLB는 비동기 로드 — 잔여물이 붙은 뒤 한 번 더 청소 (멱등) */
      setTimeout(() => applyAll('late'), 1400);
      setTimeout(() => applyAll('late2'), 4200);
      setTimeout(() => applyAll('late3'), 9000);
    };
    wait();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* HUD 경고 펄스 갱신 */
  function hudLoop(){
    try { if (NH.V39HUD && NH.V39HUD.tick) NH.V39HUD.tick(); } catch (e){}
    requestAnimationFrame(hudLoop);
  }
  requestAnimationFrame(hudLoop);

  /* 게임 시작 때도 한 번 (월드 재생성 대비) */
  try {
    if (NH.Game && NH.Game.startAdventure && !NH.Game.startAdventure.__v39){
      const origStart = NH.Game.startAdventure.bind(NH.Game);
      NH.Game.startAdventure = function(){
        const r = origStart();
        setTimeout(() => applyAll('start'), 900);
        return r;
      };
    }
  } catch (e){}


  /* ---------------- 가림(오클루전) 페이드: 카메라~주인공 사이 건물·나무 ---------------- */
  (function(){
    let ray = null, hits = [], last = 0, faded = [];
    function restore(){
      for (const f of faded){
        try { f.m.opacity = f.o; f.m.transparent = f.t; f.m.depthWrite = f.d; f.m.needsUpdate = true; } catch (e){}
      }
      faded = [];
    }
    function tick(ts){
      requestAnimationFrame(tick);
      if (!NH.Hero || !NH.Hero.pos || !NH.World || !NH.World.camera) return;
      if (ts - last < 160) return;
      last = ts;
      try {
        const cam = NH.World.camera, hp = NH.Hero.pos;
        if (!ray) ray = new THREE.Raycaster();
        const from = cam.position.clone();
        const to = new THREE.Vector3(hp.x, hp.y + 1.1, hp.z);
        const dir = to.clone().sub(from);
        const dist = dir.length();
        dir.normalize();
        ray.set(from, dir);
        if ('camera' in ray) ray.camera = cam;
        ray.far = Math.max(0.5, dist - 0.6);
        const root = NH.World.overworldGroup || NH.World.scene;
        const found = ray.intersectObjects(root.children, true).filter(h => {
          if (!h.object || !h.object.isMesh) return false;
          if (h.object.userData && (h.object.userData.isOutline || h.object.userData.noOutline)) return false;
          const nm = (h.object.name || '') + '';
          if (/hero|player|pet|monster|npc|shadow|blob/i.test(nm)) return false;
          return true;
        }).slice(0, 3);
        restore();
        for (const h of found){
          const o = h.object;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats){
            if (!m || m.userData && m.userData.v39faded) { /* 매번 새로 */ }
            if (!m || m.opacity === 0) continue;
            faded.push({ m: m, o: m.opacity, t: m.transparent, d: m.depthWrite });
            m.transparent = true;
            m.opacity = 0.35;
            m.depthWrite = false;
            m.needsUpdate = true;
          }
        }
      } catch (é){ restore(); }
    }
    requestAnimationFrame(tick);
  })();

  B.status = function(){ return { done: B.done, passes: B.passes, errors: B.errors.slice(0, 6) }; };
})();
