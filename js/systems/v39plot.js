/* ============================================================
 * 냥이 무쌍 · 11차 배치 H (?v=39) · 건설 부지 시스템
 *  1) 부지 반경 3.6 이내 서면 0.16초마다 재료 1개 자동 투입
 *  2) 플레이어 → 부지 포물선 비행(0.48초) + 착지 반짝이
 *  3) 신호등 투명 고스트: 재료 보유 민트 / 부족 분홍 맥동
 *  4) 30%부터 실제 건물이 단계식으로 쑥쑥 상승
 *  5) 완공 바운스 1.1초 + 금색/분홍 파티클 + 먼지
 *  6) 건설 패널 "부지로 가기" + 부지별 진행도 % 바
 *     (조이스틱/터치 입력 시 웨이포인트 즉시 초기화)
 *  기존 Construction(납품·비행·아크)을 그대로 쓰고, 규칙만 이 모듈에서 소유한다.
 * ============================================================ */
(function(){
  if (!window.NH || !NH.Construction) return;
  const C = NH.Construction;
  const P39 = NH.V39Plot = {
    pads: [], target: null, walk: 0, applied: 0, ghost: 0, rises: 0, errors: []
  };
  const FEED_R = 3.6;        /* 부지 중심 자동 투입 반경 */
  const FEED_DT = 0.16;      /* 투입 간격 */
  const FLY_DUR = 0.48;      /* 포물선 비행 */
  const MINT = '#b8f0c8', PINK = '#ffd3e2';

  /* ---------------- 재료 보유 여부 ---------------- */
  function hasAny(def){
    try {
      for (const c of def.cost){
        const got = C.state(def.id).spent[c[0]] || 0;
        if (got < c[1] && NH.Progress.matCount(c[0]) > 0) return true;
      }
    } catch (e){}
    return false;
  }

  /* ---------------- 신호등 고스트 (골조 + 공사장 소품) ---------------- */
  function buildGhost(pad){
    if (!pad || pad.ghost) return;
    const g = new THREE.Group();
    g.name = 'v39plotGhost:' + pad.def.id;
    g.userData.v39safe = true;
    g.position.set(pad.x, pad.y, pad.z);
    const r = pad.def.r + 0.9;
    const mat = new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.28, depthWrite: false });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, 2.2, r * 1.5), mat);
    frame.position.y = 1.1;
    g.add(frame);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.15, 1.15, 4), mat.clone());
    roof.position.y = 2.8; roof.rotation.y = Math.PI / 4;
    g.add(roof);
    /* 신호등 3구 */
    const lights = [];
    for (let i = 0; i < 3; i++){
      const lm = new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.85 });
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lm);
      b.position.set(-0.5 + i * 0.5, 3.6, 0);
      g.add(b);
      lights.push(b);
    }
    /* 흙 패드 + 발바닥 링 */
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, 0.07, 6, 40),
      new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.55 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
    g.add(ring);
    NH.World.overworldGroup ? NH.World.overworldGroup.add(g) : NH.World.scene.add(g);
    pad.ghost = { group: g, frame: frame, roof: roof, lights: lights, ring: ring, mat: mat };
    P39.ghost++;
  }

  /* ---------------- 부지 앞 자동 납품 → 규칙 교체 ---------------- */
  const origUpdate = C.update.bind(C);
  C.update = function(dt, t){
    origUpdate(dt, t);
    try { P39.tick(dt, t); } catch (e){ P39.errors.push(e.message); }
  };

  P39.tick = function(dt, t){
    const hero = NH.Hero;
    if (!hero) return;
    const pads = C.pads || [];
    for (const pad of pads){
      if (pad.done) continue;
      buildGhost(pad);
      const p = C.delivered(pad.def) / Math.max(1, C.total(pad.def));
      /* 4) 30%부터 실제 건물이 쑥쑥 — 고스트가 상승하며 채워진다 */
      const gh = pad.ghost;
      if (gh){
        const have = hasAny(pad.def);
        const col = new THREE.Color(have ? MINT : PINK);
        gh.mat.color.copy(col);
        gh.lights.forEach((l, i) => {
          l.material.color.copy(col);
          l.material.opacity = 0.35 + Math.abs(Math.sin(t * 3.2 - i * 0.7)) * 0.6;
        });
        gh.ring.material.color.copy(col);
        gh.ring.material.opacity = 0.35 + Math.abs(Math.sin(t * 2.1)) * 0.3;
        const rise = p < 0.3 ? 0.12 : (0.12 + (p - 0.3) / 0.7 * 0.88);
        if (Math.abs((gh.frame.scale.y || 1) - rise) > 0.01) P39.rises++;
        gh.frame.scale.y = rise;
        gh.frame.position.y = 2.2 * rise * 0.5 + 0.1;
        gh.frame.material.opacity = 0.18 + (p < 0.3 ? 0 : 0.22 * ((p - 0.3) / 0.7));
        gh.roof.position.y = 2.2 * rise + 0.4;
        gh.roof.visible = p > 0.2;
        gh.roof.material.opacity = Math.max(0, 0.22 * ((p - 0.2) / 0.8));
        gh.lights.forEach(l => { l.position.y = 2.2 * rise + 1.4; });
      }
      /* 1) 부지 반경 3.6 이내면 0.16초마다 재료 1개 */
      const near = Math.hypot(hero.pos.x - pad.x, hero.pos.z - pad.z) < FEED_R;
      if (near && NH.Game.started && !hero.dead){
        pad.acc39 = (pad.acc39 || 0) + dt;
        /* 기존 0.08s 자동 납품은 이 모듈이 소유한다 → 한 번만 실행되게 0.16s로 통일 */
        if (pad.acc39 >= FEED_DT){
          pad.acc39 = 0;
          const ok = C.step(pad);
          if (!ok) pad.acc39 = FEED_DT * 0.99;
        }
      } else {
        pad.acc39 = 0;
      }
    }
    /* 6) 웨이포인트 자동 이동 */
    if (P39.target){
      const dx = P39.target.x - hero.pos.x, dz = P39.target.z - hero.pos.z;
      const d = Math.hypot(dx, dz);
      /* 조이스틱/터치 입력이 들어오면 즉시 초기화 */
      const mv = NH.Input && NH.Input.move;
      if ((mv && (Math.abs(mv.x) > 0.12 || Math.abs(mv.y) > 0.12)) || P39.cancelNext){
        P39.cancelNext = false;
        P39.target = null;
        try { NH.UI.hint('부지 안내를 취소했어요', 1200); } catch (e){}
      } else if (d < 1.4){
        P39.target = null;
        try { NH.UI.hint('부지에 도착! 재료가 자동으로 들어가요', 1600); } catch (e){}
      } else {
        const sp = Math.min(6.2, d * 3.4);
        const nx = hero.pos.x + (dx / d) * sp * dt;
        const nz = hero.pos.z + (dz / d) * sp * dt;
        if (NH.World.resolve) NH.World.resolve(hero.pos, 0.9, nx - hero.pos.x, nz - hero.pos.z);
        hero.pos.y = NH.World.getGroundHeight(hero.pos.x, hero.pos.z);
        if (hero.rig && hero.rig.root) hero.rig.root.position.copy(hero.pos);
        hero.rig && (hero.rig.walk = (hero.rig.walk || 0) + dt * 8);
      }
    }
  };

  /* ---------------- 완공 바운스 1.1초 + 파티클 ---------------- */
  const origComplete = C.complete.bind(C);
  C.complete = function(pad){
    origComplete(pad);
    try {
      pad.bounce = pad.bounce || null;
      /* 1.1초 세로 바운스 */
      if (pad.bounce){ pad.bounce.dur = Math.max(1.1, pad.bounce.dur || 1.1); }
      const c = new THREE.Vector3(pad.x, pad.y + 1.0, pad.z);
      NH.FX.spawnSparks(c, '#FFD166', 34, { speed: 6, up: 7, life: 1.2 });
      NH.FX.spawnSparks(c, '#ffb3c6', 26, { speed: 4.4, up: 6, life: 1.1 });
      NH.FX.spawnDebris(new THREE.Vector3(pad.x, pad.y + 0.3, pad.z), '#d7c3a8', 12, { size: 1.2 });
      if (pad.ghost && pad.ghost.group){ NH.World.scene.remove(pad.ghost.group); pad.ghost = null; }
    } catch (e){}
  };

  /* ---------------- 패널: "부지로 가기" + 진행도 % ---------------- */
  P39.panelHTML = function(){
    const pads = (C.pads || []).filter(p => !p.done);
    if (!pads.length) return '';
    let html = '<div class="n34-sec" style="margin-top:10px">건설 현장</div>';
    for (const pad of pads){
      const total = Math.max(1, C.total(pad.def));
      const got = C.delivered(pad.def);
      const pct = Math.round(got / total * 100);
      html += '<div class="row v39-pad-row" data-pad="' + pad.def.id + '">' +
        '<div class="ico" data-act="v39plot" data-id="' + pad.def.id + '" style="background:' + pad.def.color + '22">🏗</div>' +
        '<div class="mid"><b>' + pad.def.label + '</b>' +
        '<div class="n34-bar" style="margin-top:4px"><i style="width:' + pct + '%;background:' + pad.def.color + '"></i></div>' +
        '<small>' + pct + '% · ' + C.labelText(pad) + '</small></div>' +
        '<button class="buy can" data-act="v39plot" data-id="' + pad.def.id + '">부지로 가기</button>' +
        '</div>';
    }
    return html;
  };

  P39.goTo = function(id){
    const pad = (C.pads || []).find(p => p.def.id === id && !p.done);
    if (!pad){
      try { NH.UI.toast('이미 완공된 부지예요', 'warn'); } catch (e){}
      return false;
    }
    P39.target = { x: pad.x, z: pad.z };
    const sheet = document.getElementById('sheet');
    if (sheet && !sheet.classList.contains('hidden')){ try { NH.UI.closeSheet(); } catch (e){} }
    try { NH.UI.hint(pad.def.label + ' 부지로 이동 중 · 조이스틱을 움직이면 취소', 2200); } catch (e){}
    return true;
  };

  /* 클릭 위임 (패널 버튼) */
  document.addEventListener('click', function(e){
    const btn = e.target && e.target.closest ? e.target.closest('[data-act="v39plot"]') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    P39.goTo(btn.dataset.id);
  }, true);

  /* 조이스틱/터치 입력 시 웨이포인트 즉시 초기화 */
  function bindCancel(){
    const app = document.getElementById('app');
    if (!app || app.dataset.v39walk) return;
    app.dataset.v39walk = '1';
    const cancel = () => { if (P39.target) P39.cancelNext = true; };
    app.addEventListener('touchstart', cancel, { passive: true });
    app.addEventListener('pointerdown', cancel, { passive: true });
    const joy = document.getElementById('joyZone');
    if (joy){ joy.addEventListener('pointerdown', cancel, { passive: true }); }
  }

  P39.apply = function(){
    bindCancel();
    for (const pad of (C.pads || [])) buildGhost(pad);
    P39.pads = C.pads.slice();
    P39.applied = 1;
  };

  P39.status = function(){
    const pads = (C.pads || []).map(p => ({
      id: p.def.id, pct: Math.round(C.delivered(p.def) / Math.max(1, C.total(p.def)) * 100), done: !!p.done, ghost: !!p.ghost,
      dist: (NH.Hero && NH.Hero.pos) ? +Math.hypot(NH.Hero.pos.x - p.x, NH.Hero.pos.z - p.z).toFixed(2) : null
    }));
    return { applied: !!P39.applied, pads: pads, target: P39.target, errors: P39.errors.slice(0, 4) };
  };
})();
