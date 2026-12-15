/* ============================================================
 * 냥이 무쌍 · 11차 배치 H (?v=39) · 월드 대청소 · 동선 예약 · 표면 통일
 * ------------------------------------------------------------------
 *  1) reserved 예약 등록부 + clearOf(x,z,r)  → 길·계단·광장·건물 위 배치 0건
 *  2) 길·계단 위 뜬금없는 소품 철거 (아치 다리·물 웅덩이·물레방아·조약돌 바닥·별 데칼)
 *  3) 관문 계단 재건축 — 회색 줄무늬 바닥 → 각 단 턱·측면 마감·난간 정렬
 *  4) 파스텔 일괄 보정 (L=min(.94,L*.74+.22), S=min(.88,S*1.1+.03)) · 네온 잔디/진한 흙 제거
 *  5) 표면 스무딩(weld + computeVertexNormals · flatShading false) + clearcoat 0
 *  6) GLB 1픽셀 팔레트 UV → Box(트라이플래너) UV 재구성
 *  7) 접지 그림자 #7a4a26 / 0.16 · 스케일 기준표(나무 4.7 · 바위 1.5 · 통 1.3 …)
 *  8) 카메라 피치 32° 고정 (FOV 42 · 거리 20.5 · 높이 ×0.66 · 뒤 ×0.92)
 *  9) 광장 45° 다이아 타일 + 발바닥 문양 + 노멀 굴곡
 * 10) 빈 잔디 인스턴싱 풀·꽃 + 광장 꽃 테두리(길 입구 제외)
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World) return;
  const W = NH.World;

  const S = NH.V39 = {
    reserved: [], obstructions: [], removed: [], counts: {}, errors: [], applied: false,
    removedGroups: 0, pebblesHidden: 0, decalsRemoved: 0, smoothed: 0, welded: 0, boxUV: 0,
    clearcoatOff: 0, stairsRebuilt: 0, flowers: 0, swatches: 0
  };

  /* ============================================================
   * 1) 예약 등록부
   * ============================================================ */
  const ROAD_HALF = 2.3;      /* 흙길 폭 4.6 */
  const STAIR_HALF = 2.0;     /* 계단 폭 4.0 */

  function regCircle(kind, x, z, r, tag){
    S.reserved.push({ kind: kind, circle: { x: x, z: z, r: r }, tag: tag || '' });
  }
  function regSeg(kind, ax, az, bx, bz, half, tag){
    S.reserved.push({ kind: kind, seg: { ax: ax, az: az, bx: bx, bz: bz, half: half }, tag: tag || '' });
  }
  function dSeg(x, z, ax, az, bx, bz){
    const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
    let t = L2 > 1e-6 ? ((x - ax) * vx + (z - az) * vz) / L2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(x - (ax + vx * t), z - (az + vz * t));
  }
  S.dSeg = dSeg;

  /* 위 = 예약 구역 안인지 (kind 반환) */
  S.obstructionAt = function(x, z, pad){
    const p = pad || 0;
    for (let i = 0; i < S.reserved.length; i++){
      const it = S.reserved[i];
      if (it.circle){
        /* 건물은 안쪽만 막고, 소품은 바로 옆까지 허용 */
        if (Math.hypot(x - it.circle.x, z - it.circle.z) < it.circle.r + (it.kind === 'build' ? p : p * 0.4)) return it.kind;
      } else {
        if (dSeg(x, z, it.seg.ax, it.seg.az, it.seg.bx, it.seg.bz) < it.seg.half + p) return it.kind;
      }
    }
    return null;
  };
  S.clearOf = function(x, z, r){
    const rad = r == null ? 0.8 : r;
    return !S.obstructionAt(x, z, rad);
  };

  /* ---------- 예약 구역 채우기 ---------- */
  function buildReserved(){
    S.reserved.length = 0;
    /* 광장 */
    regCircle('plaza', 0, 0, (W.plazaR || 15.2) + 0.8, 'plaza');
    /* 마을 길 (모든 스포크·순환로) */
    (W.roadLines || []).forEach((pts, i) => {
      for (let k = 0; k < pts.length - 1; k++){
        regSeg('road', pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], ROAD_HALF, 'road' + i);
      }
    });
    /* 구역 안길 */
    (NH_DATA.ZONES || []).forEach(zi => {
      try {
        const zp = W.zoneRoadPoints(zi);
        for (let k = 0; k < zp.length - 1; k++) regSeg('road', zp[k][0], zp[k][1], zp[k + 1][0], zp[k + 1][1], ROAD_HALF, 'zroad' + zi.id);
      } catch (e){}
      /* 관문 앞 계단 데크 */
      const b = W.zoneBasis(zi);
      const h = (W.gateW || 14.2) / 2 + 0.6;
      regSeg('stairs', zi.gate.x - b.ux * 5.4, zi.gate.z - b.uz * 5.4, zi.gate.x + b.ux * 5.4, zi.gate.z + b.uz * 5.4, h, 'gate' + zi.id);
      regCircle('build', zi.gate.x, zi.gate.z, 2.4, 'gatepost');
      regCircle('build', zi.boss.x, zi.boss.z, 4.5, 'bossAltar');
    });
    /* 건물·부지·오두막·창고·부두 */
    ['shop', 'forge', 'barn', 'factory', 'wheat'].forEach(k => {
      const h = (W.hubs || {})[k];
      if (h) regCircle('build', h.x, h.z, 4.2, 'hub_' + k);
    });
    for (const k in (W.factoryPos || {})) regCircle('build', W.factoryPos[k].x, W.factoryPos[k].z, (W.factoryPos[k].r || 2.2) + 1.0, 'factory_' + k);
    for (const k in (W.hutPos || {})) regCircle('build', W.hutPos[k].x, W.hutPos[k].z, (W.hutPos[k].r || 2.0) + 0.8, 'hut_' + k);
    if (W.barnPos) regCircle('build', W.barnPos.x, W.barnPos.z, 3.6, 'barnfield');
    if (W.shipPos && W.shipPos.deck) regCircle('build', W.shipPos.deck.x, W.shipPos.deck.z, 2.8, 'ship');
    /* 절벽 테라스 + 사다리 */
    ((NH.V36 && NH.V36.PLATEAUS) || []).forEach(p => regCircle('build', p.x, p.z, p.outer + 0.6, 'plateau_' + p.id));
    ((NH.V36 && NH.V36.ladders) || []).forEach(L => {
      if (!L) return;
      if (L.x != null) regCircle('stairs', L.x, L.z, 1.7, 'ladder');
      if (L.top) regCircle('stairs', L.top.x, L.top.z, 1.7, 'ladderTop');
      if (L.bottom) regCircle('stairs', L.bottom.x, L.bottom.z, 1.7, 'ladderBottom');
    });
    /* 수련탑 포탈·워프 */
    if (NH.V36 && NH.V36.tower && NH.V36.tower.portal) regCircle('build', NH.V36.tower.portal.x, NH.V36.tower.portal.z, 2.2, 'towerPortal');
    /* 무인도 돌다리 (유지) */
    if (W.island) regCircle('build', W.island.x, W.island.z, 6.0, 'island');
    S.counts.reserved = S.reserved.length;
    S.counts.reservedRoad = S.reserved.filter(o => o.kind === 'road').length;
    S.counts.reservedStairs = S.reserved.filter(o => o.kind === 'stairs').length;
  }
  buildReserved();
  /* 월드가 init에서 다시 만들 수 있으니 한 번 더 */
  try { const prevInit = W.init; W.init = function(c){ const r = prevInit.call(W, c); try { buildReserved(); } catch (e){} return r; }; } catch (e){}

  /* ============================================================
   * 2) 유틸
   * ============================================================ */
  function bbox(o){
    try { return new THREE.Box3().setFromObject(o); } catch (e){ return null; }
  }
  function sizeOf(o){ const b = bbox(o); if (!b) return new THREE.Vector3(); return b.getSize(new THREE.Vector3()); }
  function centerOf(o){ const b = bbox(o); if (!b) return new THREE.Vector3(); return b.getCenter(new THREE.Vector3()); }
  function kill(o, why){
    if (!o || !o.parent) return false;
    try { o.parent.remove(o); } catch (e){ return false; }
    S.removed.push({ obj: o, why: why || '' });
    S.removedGroups++;
    return true;
  }
  const PASTEL = function(color, lMin, sMax){
    if (!color) return null;
    const hsl = { h: 0, s: 0, l: 0 };
    color.getHSL(hsl);
    let l = Math.min(0.94, hsl.l * 0.74 + 0.22);
    let s = Math.min(sMax == null ? 0.88 : sMax, hsl.s * 1.1 + 0.03);
    if (hsl.s < 0.06){ s = Math.min(0.10, hsl.s); }
    if (lMin != null) l = Math.max(lMin, l);
    const out = new THREE.Color();
    out.setHSL(hsl.h, s, l);
    return out;
  };
  S.pastel = PASTEL;

  /* ============================================================
   * 3) 길·계단 위 소품 철거
   * ============================================================ */
  /* 이름으로 강제 철거할 프롭 (IMG_0883 직접 지적분) */
  const KILL_NAME = /(bridge|brook|waterwheel|wheel|cobble|tramp|pond|sandglass|hourglass|ladder|torch|lanternPole)/i;

  function sweepPropSpots(){
    const lists = [
      NH.V38Props && NH.V38Props.spots,
      NH.V38Props2 && NH.V38Props2.spots,
      NH.V38Kaykit && NH.V38Kaykit.spots
    ];
    for (const spots of lists){
      if (!spots) continue;
      for (const key in spots){
        const sp = spots[key];
        if (!sp || !sp.group) continue;
        /* 아치 다리·개울·물레방아·조약돌 바닥은 무조건 철거 (길 한가운데) */
        const forced = KILL_NAME.test(key);
        const kind = S.obstructionAt(sp.x, sp.z, 1.2);
        const sz = sizeOf(sp.group);
        if (forced || (kind === 'road' || kind === 'stairs' || kind === 'plaza')){
          kill(sp.group, (forced ? 'forced:' : kind + ':') + key);
          sp.removed = true;
          try { sp.group = null; } catch (e){}
        }
      }
    }
  }

  /* 이름 없는 상위 그룹(구 프롭)도 길·계단 위면 철거 */
  function sweepLooseGroups(){
    const OV = W.overworldGroup || W.scene;
    const keep = /(forge|warehouse|altar|portal|campfire|salon|npc|worker|pet|house|shop|bakery|windmill|castle|tree|rock|fence|farm|wheat|barn)/i;
    const victims = [];
    OV.children.forEach(o => {
      if (!o || o.userData.v39safe) return;
      if (o.name && keep.test(o.name)) return;
      if (o.isInstancedMesh) return;
      if (o === W.ground) return;
      const c = centerOf(o);
      if (!isFinite(c.x)) return;
      if (Math.hypot(c.x, c.z) > 210) return;
      const sz = sizeOf(o);
      const maxDim = Math.max(sz.x, sz.y, sz.z);
      if (maxDim > 22) return;                       /* 지형·대형 구조물 보호 */
      if (maxDim < 0.02) return;
      const kind = S.obstructionAt(c.x, c.z, Math.max(0.8, Math.min(1.6, Math.min(sz.x, sz.z) * 0.5)));
      if (kind !== 'road' && kind !== 'stairs') return;
      /* 관문 난간·석주·계단 자체는 재건축에서 다시 만든다 */
      victims.push({ o: o, why: kind + ':loose' });
    });
    victims.forEach(v => { v.o.userData.v39safe = true; kill(v.o, v.why); });
  }

  /* 조약돌·잔디 장식 인스턴스: 길·광장·계단 위 인스턴스만 숨긴다 */
  function hideInstancesOnPath(){
    const OV = W.overworldGroup || W.scene;
    const d = new THREE.Object3D();
    OV.traverse(o => {
      if (!o.isInstancedMesh || !o.instanceMatrix) return;
      if (o.userData.v39peb) return;
      const geo = o.geometry;
      if (!geo) return;
      const nm = (geo.type || '') + '';
      if (!/Dodeca|Icosa|Sphere|Box|Plane/i.test(nm)) return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!mat) return;
      const isRocky = !!(mat.map || mat.color);
      if (!isRocky) return;
      const count = o.count || 0;
      if (count < 4 || count > 4000) return;
      /* 인스턴스 위치를 읽어 길 위에 있으면 y=-80으로 */
      let hidden = 0;
      for (let i = 0; i < count; i++){
        o.getMatrixAt(i, d.matrix);
        d.matrix.decompose(d.position, d.quaternion, d.scale);
        if (d.scale.x < 0.001) continue;
        if (d.position.y < -10) continue;
        const kind = S.obstructionAt(d.position.x, d.position.z, 0.9);
        if (kind === 'road' || kind === 'stairs' || kind === 'plaza'){
          d.position.y = -80;
          d.updateMatrix();
          o.setMatrixAt(i, d.matrix);
          hidden++;
        }
      }
      if (hidden){ o.instanceMatrix.needsUpdate = true; S.pebblesHidden += hidden; o.userData.v39peb = hidden; }
    });
  }

  /* 바닥에 깔린 자잘한 데칼(별 자국·낙엽·그림자 겹침) 제거 */
  function sweepGroundDecals(){
    const OV = W.overworldGroup || W.scene;
    const victims = [];
    OV.traverse(o => {
      if (!o.isMesh || o.userData.isOutline) return;
      const sz = sizeOf(o);
      if (sz.y > 0.12) return;
      if (Math.max(sz.x, sz.z) > 4.2) return;
      if (Math.max(sz.x, sz.z) < 0.25) return;
      const c = centerOf(o);
      if (!isFinite(c.x)) return;
      if (Math.hypot(c.x, c.z) > 120) return;
      const kind = S.obstructionAt(c.x, c.z, 0.4);
      if (kind !== 'road' && kind !== 'stairs' && kind !== 'plaza') return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!mat) return;
      /* 광장 바닥·길 리본 자체는 보호 */
      if (o === W.ground) return;
      if (o.name && /(plazaFloor|roadRibbon|brooks|floor|disc|ground)/i.test(o.name)) return;
      const flatStone = (mat.map && /rock|stone|pebble/i.test((mat.map.name || '') + '')) || o.geometry.type === 'DodecahedronGeometry' || o.geometry.type === 'CylinderGeometry';
      if (flatStone) { victims.push(o); return; }
      if (mat.transparent || mat.type === 'MeshBasicMaterial' || o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CircleGeometry'){
        victims.push(o);
      }
    });
    victims.forEach(o => { if (!o.userData.v39safe){ o.userData.v39safe = true; if (kill(o, 'decal')) S.decalsRemoved++; } });
  }

  /* ============================================================
   * 4) 관문 계단 재건축 (회색 줄무늬 → 진짜 계단)
   * ============================================================ */
  function rebuildGateStairs(){
    const OV = W.overworldGroup || W.scene;
    const stoneMat = NH.Parts.clay('#f0e2cd', { roughness: 0.9, map: NH.Parts.tex('rock') });
    const stoneDk = NH.Parts.clay('#d9c3a8', { roughness: 0.92 });
    const edgeMat = NH.Parts.clay('#cbb094', { roughness: 0.93 });
    const railMat = NH.Parts.clay('#b98f63', { roughness: 0.85 });
    const woodMat = NH.Parts.clay('#8a6a45', { roughness: 0.9 });
    const woodDk = NH.Parts.clay('#5b3d22', { roughness: 0.92 });
    const gateW = W.gateW || 14.2;
    const halfW = gateW / 2;

    (NH_DATA.ZONES || []).forEach(zi => {
      const b = W.zoneBasis(zi);
      const g0 = zi.gate;
      const ux = b.ux, uz = b.uz, vx = b.vx, vz = b.vz;
      const rotY = Math.atan2(ux, uz);
      /* ---- 1) 기존 데크(교체 대상) 수집 ---- */
      const victims = [];
      OV.children.forEach(o => {
        if (!o.isMesh) return;
        const sz = sizeOf(o);
        if (sz.y > 0.62) return;
        if (Math.abs(sz.x - (gateW + 0.6)) > 2.3 && Math.abs(sz.z - (gateW + 0.6)) > 2.3) return;
        const c = centerOf(o);
        /* 관문 ±12m 안 + 통로 폭 안 */
        const along = (c.x - g0.x) * ux + (c.z - g0.z) * uz;
        const side = (c.x - g0.x) * vx + (c.z - g0.z) * vz;
        if (Math.abs(along) > 12 || Math.abs(side) > halfW + 0.2) return;
        if (o.geometry && o.geometry.type !== 'BoxGeometry') return;
        victims.push(o);
      });
      victims.forEach(o => kill(o, 'gateDeck'));
      /* ---- 2) 난간 기둥·가로대·관통 가로등 정리 ---- */
      const lainVictims = [];
      OV.children.forEach(o => {
        if (!o.isMesh) return;
        const sz = sizeOf(o);
        const c = centerOf(o);
        const along = (c.x - g0.x) * ux + (c.z - g0.z) * uz;
        const side = (c.x - g0.x) * vx + (c.z - g0.z) * vz;
        if (Math.abs(along) > 12.5) return;
        if (Math.abs(side) > halfW + 1.9) return;
        /* 기둥/가로대/가로등: 얇고 키 큰 것 (깃발은 보호) */
        if (o.name && /flag/i.test(o.name)) return;
        const thin = Math.max(sz.x, sz.z) < 0.5;
        if (thin && sz.y > 0.55 && sz.y < 3.6){ lainVictims.push(o); return; }
      });
      lainVictims.forEach(o => kill(o, 'gateRail'));
      /* ---- 3) 새 계단: 7단 + 턱 + 측면 마감 ---- */
      const group = new THREE.Group();
      group.name = 'v39stairs:' + zi.id;
      group.userData.v39safe = true;
      /* ?v=41: 7단(1.9m) 은 계단이 아니라 넓은 판처럼 보였다 → 14단 촘촘한 디딤 + 또렷한 단 턱 */
      const steps = 14;
      const tread = 0.84, rise = 0.13;
      for (let i = 0; i < steps; i++){
        const t = i / (steps - 1);
        const along = 5.5 - 11.0 * t;   /* 11m 구간에 14단 */
        const px = g0.x + ux * along, pz = g0.z + uz * along;
        const gy = W.getGroundHeight(px, pz);
        /* 단판(디딤) — 지형 경사를 그대로 따라가 바닥에 붙는다 (떠 보이던 원인 제거) */
        const slab = NH.Parts.box(gateW + 0.5, 0.26, tread + 0.12, stoneMat);
        slab.position.set(px, gy + 0.04, pz);
        slab.rotation.y = rotY;
        slab.receiveShadow = true;
        group.add(slab);
        /* 턱(코) — 앞쪽에 눌린 그림자가 생기는 얇은 띠 */
        const nose = NH.Parts.box(gateW + 0.5, 0.30, 0.14, edgeMat);
        nose.position.set(px - ux * ((tread + 0.12) / 2), gy + 0.16, pz - uz * ((tread + 0.12) / 2));
        nose.rotation.y = rotY;
        group.add(nose);
      }
      /* 측면 마감벽 */
      for (const sgn of [-1, 1]){
        const wallPos = (along, y) => ({
          x: g0.x + ux * along + vx * sgn * (halfW + 0.42),
          z: g0.z + uz * along + vz * sgn * (halfW + 0.42)
        });
        const A = wallPos(6.2, 0), Bp = wallPos(-6.2, 0);
        const gyA = W.getGroundHeight(A.x, A.z), gyB = W.getGroundHeight(Bp.x, Bp.z);
        const len = Math.hypot(Bp.x - A.x, Bp.z - A.z);
        const side = NH.Parts.box(0.5, 0.55, len, stoneDk);
        side.position.set((A.x + Bp.x) / 2, (gyA + gyB) / 2 + 0.18, (A.z + Bp.z) / 2);
        side.rotation.y = Math.atan2(Bp.x - A.x, Bp.z - A.z);
        group.add(side);
        /* 난간 기둥 5개 + 가로대 — 각 단 높이에 맞춰 정렬 */
        let prev = null;
        for (let i = 0; i < 5; i++){
          const along = 5.0 - 10.0 * (i / 4);
          const P = wallPos(along, 0);
          const gy = W.getGroundHeight(P.x, P.z);
          const post = NH.Parts.cyl(0.10, 0.12, 1.05, i % 2 ? railMat : woodMat, 7);
          post.position.set(P.x, gy + 0.62, P.z);
          group.add(post);
          const cap = NH.Parts.sph(0.13, woodDk, 8);
          cap.position.set(P.x, gy + 1.16, P.z);
          cap.scale.set(1, 0.7, 1);
          group.add(cap);
          if (prev){
            const mx = (P.x + prev.x) / 2, mz = (P.z + prev.z) / 2;
            const l2 = Math.hypot(P.x - prev.x, P.z - prev.z);
            const rail = NH.Parts.box(0.09, 0.09, l2, woodDk);
            rail.position.set(mx, (gy + prev.gy) / 2 + 1.02, mz);
            rail.rotation.y = Math.atan2(P.x - prev.x, P.z - prev.z);
            group.add(rail);
          }
          prev = { x: P.x, z: P.z, gy: gy };
        }
      }
      OV.add(group);
      S.stairsRebuilt++;
    });
  }

  /* ============================================================
   * 5) 파스텔 통일 · 네온/진한 색 제거
   * ============================================================ */
  const seenMat = new Set();
  function pastelScene(){
    const OV = W.overworldGroup || W.scene;
    OV.traverse(o => {
      if (!o.isMesh) return;
      if (o.userData.isOutline) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats){
        if (!m || seenMat.has(m) || !m.color) continue;
        seenMat.add(m);
        if (m.userData && m.userData.v39pastel) continue;
        if (/hero|player|monster|enemy|pet|npc|creature/i.test((o.parent && o.parent.name) || '')) continue;
        m.userData = m.userData || {};
        m.userData.v39pastel = 1;
        if (m === (W.ground && W.ground.material)) continue;
        const base = m.color.clone();
        const p = PASTEL(base);
        if (p) m.color.copy(p);
        S.swatches++;
      }
    });
  }

  /* 지면 버텍스 컬러 파스텔 보정 (네온 잔디·진한 주황 흙) */
  function pastelGround(){
    try {
      const g = W.ground;
      if (!g || !g.geometry) return;
      const col = g.geometry.getAttribute('color');
      if (!col) return;
      const c = new THREE.Color();
      for (let i = 0; i < col.count; i++){
        c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
        /* 네온 제거용 완만한 파스텔 (원색 유지 — 흰 바탕으로 날리지 않게) */
        const hsl = { h: 0, s: 0, l: 0 };
        c.getHSL(hsl);
        const l = Math.min(0.86, hsl.l * 0.84 + 0.10);
        const s2 = Math.min(0.62, hsl.s * 0.78);
        c.setHSL(hsl.h, s2, l);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
      if (g.material) g.material.needsUpdate = true;
      S.counts.groundVerts = col.count;
    } catch (e){ S.errors.push('groundPastel:' + e.message); }
  }

  /* ============================================================
   * 6) 표면 스무딩 (정점 병합 + 스무스 노멀, flatShading off)
   * ============================================================ */
  function weldGeometry(geo, tol){
    if (geo.index) return false;
    const pos = geo.getAttribute('position');
    if (!pos) return false;
    const n = pos.count;
    if (n > 24000) return false;                     /* 성능 보호 */
    const k = 1 / (tol || 1e-4);
    const map = Object.create(null);
    const idx = new Uint32Array(n);
    for (let i = 0; i < n; i++){
      const key = (Math.round(pos.getX(i) * k)) + '|' + (Math.round(pos.getY(i) * k)) + '|' + (Math.round(pos.getZ(i) * k));
      let v = map[key];
      if (v === undefined){ v = i; map[key] = i; }
      idx[i] = v;
    }
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    return true;
  }

  function smoothSurfaces(){
    const OV = W.overworldGroup || W.scene;
    let budget = 900;
    OV.traverse(o => {
      if (budget <= 0) return;
      if (!o.isMesh || o.isInstancedMesh) return;
      if (o.userData.isOutline) return;
      if (o === W.ground) return;
      const geo = o.geometry;
      if (!geo || !geo.getAttribute) return;
      if (!geo.getAttribute('position')) return;
      if (geo.getAttribute('position').count > 24000) return;
      if (o.userData.v39smooth) return;
      /* 상자형 구조물(벽·성문·건물)은 각을 유지하고, 유기물(나무·바위·소품)만 부드럽게 */
      if (/BoxGeometry/.test(geo.type || '')) return;
      o.userData.v39smooth = 1;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats){
        if (m && 'flatShading' in m && m.flatShading) { m.flatShading = false; m.needsUpdate = true; }
      }
      try {
        if (!geo.index && geo.getAttribute('position').count > 24){
          if (weldGeometry(geo, 1e-4)){ S.welded++; geo.computeVertexNormals(); }
        } else if (geo.index && geo.getAttribute('normal')){
          /* 이미 인덱스면 노멀만 다시 (각진 면 완화) */
          geo.computeVertexNormals();
        }
        o.userData.v39smoothed = 1;
        S.smoothed++;
        budget--;
      } catch (e){}
    });
  }

  /* ============================================================
   * 7) 재질: clearcoat 0 (유리·수정·물만 소량) · 거칠기 통일
   * ============================================================ */
  const GLASSY = /(glass|crystal|water|bottle|jar|potion|lens|ice)/i;
  function clearcoatOff(){
    const OV = W.overworldGroup || W.scene;
    OV.traverse(o => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats){
        if (!m) continue;
        if (!m.isMeshPhysicalMaterial && m.clearcoat == null) continue;
        if (m.userData && m.userData.v39cc) continue;
        m.userData = m.userData || {};
        m.userData.v39cc = 1;
        const nm = ((m.name || '') + ' ' + (o.name || '') + ' ' + (m.map ? 'map' : ''));
        if (GLASSY.test(nm)){
          m.clearcoat = Math.min(0.25, m.clearcoat == null ? 0.2 : m.clearcoat);
        } else {
          if (m.clearcoat) { m.clearcoat = 0; S.clearcoatOff++; }
          if (m.clearcoatRoughness != null) m.clearcoatRoughness = 1;
        }
        m.needsUpdate = true;
      }
    });
  }

  /* ============================================================
   * 8) GLB 1픽셀 팔레트 UV → Box(트라이플래너) UV
   * ============================================================ */
  function tex(file, repeat){
    const t = new THREE.TextureLoader().load('assets/' + file);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const r = repeat || 1;
    t.repeat.set(r, r);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const TEXSET = null;
  function boxProjectUV(geo, scale){
    const pos = geo.getAttribute('position');
    if (!pos) return false;
    const n = pos.count;
    const uv = new Float32Array(n * 2);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ab = new THREE.Vector3(), ac = new THREE.Vector3(), nr = new THREE.Vector3();
    const sc = scale || 1.0;
    for (let i = 0; i < n; i += 3){
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
      ab.subVectors(b, a); ac.subVectors(c, a); nr.crossVectors(ab, ac);
      const ax = Math.abs(nr.x), ay = Math.abs(nr.y), az = Math.abs(nr.z);
      let u0, v0, u1, v1, u2, v2;
      if (ax >= ay && ax >= az){         /* X축 투영 */
        u0 = a.z * sc; v0 = a.y * sc; u1 = b.z * sc; v1 = b.y * sc; u2 = c.z * sc; v2 = c.y * sc;
      } else if (ay >= az){              /* Y축 투영 */
        u0 = a.x * sc; v0 = a.z * sc; u1 = b.x * sc; v1 = b.z * sc; u2 = c.x * sc; v2 = c.z * sc;
      } else {                           /* Z축 투영 */
        u0 = a.x * sc; v0 = a.y * sc; u1 = b.x * sc; v1 = b.y * sc; u2 = c.x * sc; v2 = c.y * sc;
      }
      uv[(i) * 2] = u0; uv[(i) * 2 + 1] = v0;
      uv[(i + 1) * 2] = u1; uv[(i + 1) * 2 + 1] = v1;
      uv[(i + 2) * 2] = u2; uv[(i + 2) * 2 + 1] = v2;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return true;
  }
  function glbBoxUV(){
    const OV = W.overworldGroup || W.scene;
    const woodT = tex('tex_wood_planks.png', 1), stoneT = tex('tex_stone_clean.png', 1), plasterT = tex('tex_building_stucco.png', 1), roofT = tex('tex_roof_clean.png', 1);
    const cache = {};
    OV.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh) return;
      if (!o.geometry || o.userData.v39boxuv) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const m0 = mats[0];
      if (!m0 || !m0.map) return;
      /* GLB 팔레트 아틀라스는 텍스처가 매우 작다(≤64px) */
      const img = m0.map.image;
      const small = img && img.width && img.width <= 96;
      const isGLB = /glb|gltf|kay|quat/i.test((o.parent && o.parent.name) || '') || small || m0.userData.palette;
      if (!isGLB) return;
      const sz = sizeOf(o);
      if (Math.max(sz.x, sz.y, sz.z) < 0.35) return;
      o.userData.v39boxuv = 1;
      const geo = o.geometry;
      if (!geo.index && geo.getAttribute('position')) boxProjectUV(geo, 0.72);
      /* 재질 색으로 텍스처 선택 */
      const c = m0.color ? m0.color.clone() : new THREE.Color('#ffffff');
      const hsl = { h: 0, s: 0, l: 0 };
      c.getHSL(hsl);
      let map = plasterT, key = 'plaster';
      if (hsl.s > 0.16 && hsl.h > 0.02 && hsl.h < 0.12){ map = woodT; key = 'wood'; }
      else if (hsl.s < 0.12 && hsl.l < 0.7){ map = stoneT; key = 'stone'; }
      else if (hsl.s > 0.16 && hsl.h > 0.25 && hsl.h < 0.55){ map = roofT; key = 'roof'; }
      const mk = key + ':' + c.getHexString();
      let nm = cache[mk];
      if (!nm){
        nm = new THREE.MeshStandardMaterial({
          color: PASTEL(c, 0.5, 0.62), map: map, roughness: 0.86, metalness: 0.0,
          bumpMap: map, bumpScale: 0.18
        });
        nm.envMapIntensity = 0.35;
        cache[mk] = nm;
      }
      o.material = nm;
      S.boxUV++;
    });
  }

  /* ============================================================
   * 9) 스케일 기준표 · 접지 그림자 색
   * ============================================================ */
  function normalizeScale(){
    const OV = W.overworldGroup || W.scene;
    /* 나무 4.7 · 바위 1.5 · 울타리 1.25 · 통 1.3 · 상자 1.1 · 벤치 0.95 · 표지판 2.6 */
    const RULES = [
      { re: /^v38tree|^tree|tree-large|treeLarge/i, target: 4.7, key: 'tree' },
      { re: /rock|boulder|stones/i, target: 1.5, key: 'rock' },
      { re: /barrel|keg/i, target: 1.3, key: 'barrel' },
      { re: /crate|chest/i, target: 1.1, key: 'crate' },
      { re: /bench/i, target: 0.95, key: 'bench' },
      { re: /signpost|sign/i, target: 2.6, key: 'sign' },
      { re: /fence/i, target: 1.25, key: 'fence' }
    ];
    const count = {};
    OV.children.forEach(o => {
      const nm = (o.name || '') + ' ' + ((o.userData && o.userData.v38) || '') + ' ' + ((o.userData && o.userData.v36) || '');
      for (const r of RULES){
        if (!r.re.test(nm)) continue;
        if (o.userData.v39scale) break;
        o.userData.v39scale = 1;
        const sz = sizeOf(o);
        const h = sz.y;
        if (h < 0.4 || h > 30) break;
        /* 목표 높이의 1.9배를 넘거나 0.45배 미만일 때만 보정 (기존 연출 유지) */
        const k = r.target / h;
        if (k > 1.9 || k < 0.5){
          const s = THREE.MathUtils.clamp(k, 0.6, 1.6);
          o.scale.multiplyScalar(s);
          count[r.key] = (count[r.key] || 0) + 1;
        }
        break;
      }
    });
    S.counts.scaleFixed = count;

    /* 접지 그림자: 검은 얼룩 금지 → #7a4a26 opacity 0.16 */
    const SHADOW = new THREE.Color('#7a4a26');
    OV.traverse(o => {
      if (!o.isMesh) return;
      const nm = (o.name || '') + ' ' + (o.userData.isBlobShadow ? 'blob' : '');
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!mat || !mat.isMeshBasicMaterial) return;
      const isBlob = /blob|shadow|Shade|groundShade/i.test(nm) || (mat.transparent && mat.depthWrite === false && o.geometry && o.geometry.type === 'CircleGeometry');
      if (!isBlob) return;
      mat.color.copy(SHADOW);
      mat.opacity = Math.min(mat.opacity == null ? 0.16 : mat.opacity, 0.16);
      mat.needsUpdate = true;
    });
    try {
      if (NH.Hero && NH.Hero.model){
        NH.Hero.model.traverse(o => {
          if (!o.isMesh) return;
          const mat = Array.isArray(o.material) ? o.material[0] : o.material;
          if (!mat || !mat.isMeshBasicMaterial || !mat.transparent) return;
          if (o.geometry && o.geometry.type === 'CircleGeometry'){
            mat.color.set('#7a4a26'); mat.opacity = 0.16; mat.needsUpdate = true;
          }
        });
      }
    } catch (e){}
  }

  /* ============================================================
   * 10) 광장 바닥 — 따뜻한 살구·테라코타 정사각 발바닥 타일
   *   ?v=40 사용자 지시: 45° 다이아 타일 취소 → 원래의 따뜻한 정사각 격자 +
   *   발바닥 문양으로 복귀. 하얗게 날아가지 않도록 채도 높은 살구·테라코타
   *   톤에 줄눈·발바닥을 진하게 굽고, 광장 원형 경계는 알파로 부드럽게 턴다.
   * ============================================================ */
  function plazaPawTile(){
    try {
      const R = (W.plazaR || 15.2);
      const S0 = 1024;
      const cv = document.createElement('canvas'); cv.width = cv.height = S0;
      const g = cv.getContext('2d');
      /* 1) 살구-테라코타 바탕 */
      g.fillStyle = '#e8bd90'; g.fillRect(0, 0, S0, S0);
      /* 2) 정사각 타일 격자 (45° 회전 없음) — 타일 한 칸 ≈ 1.1m */
      const N = S0 / (512 / 15.6);              /* 광장 지름 대비 타일 수 */
      const tile = S0 / Math.round(N);
      const cols = ['#f2d2a8', '#eec79a', '#e9be8c', '#f5dab2', '#e2b17f', '#edd0a6'];
      let ti = 0;
      for (let y = 0; y < S0 + tile; y += tile){
        for (let x = 0; x < S0 + tile; x += tile){
          ti++;
          g.fillStyle = cols[(ti * 7 + (ti % 5)) % cols.length];
          g.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
          /* 타일 안쪽 살짝 밝은 하이라이트 (윗면 빛 받는 느낌) */
          g.fillStyle = 'rgba(255,246,228,.30)';
          g.fillRect(x + 3, y + 3, tile - 6, Math.max(2, tile * 0.16));
          /* 줄눈 — 검정 금지: 진한 캐러멜 */
          g.strokeStyle = 'rgba(150,101,62,.55)'; g.lineWidth = 2.6;
          g.strokeRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
        }
      }
      /* 3) 타일마다 발바닥 문양 (음각 느낌 — 진한 코코아 + 밝은 테두리) */
      const paw = (px, py, s, rot) => {
        g.save(); g.translate(px, py); g.rotate(rot);
        /* 발바닥 살 */
        g.fillStyle = 'rgba(178,116,70,.52)';
        g.beginPath(); g.ellipse(0, s * 0.26, s * 0.44, s * 0.36, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255,238,214,.60)'; g.lineWidth = s * 0.075; g.stroke();
        /* 발가락 4개 */
        for (let k = 0; k < 4; k++){
          const a = (-0.72 + k * 0.48) - Math.PI / 2;
          const rx = Math.cos(a) * s * 0.46, ry = Math.sin(a) * s * 0.46 + s * 0.02;
          g.beginPath(); g.ellipse(rx, ry, s * 0.15, s * 0.19, a + Math.PI / 2, 0, Math.PI * 2);
          g.fillStyle = 'rgba(178,116,70,.52)'; g.fill();
          g.strokeStyle = 'rgba(255,238,214,.60)'; g.lineWidth = s * 0.06; g.stroke();
        }
        g.restore();
      };
      const rnd = (function(){ const f = W._rng ? W._rng(40450) : Math.random; return f; })();
      const n = Math.round(S0 / tile);
      for (let y = 0; y < n; y++){
        for (let x = 0; x < n; x++){
          /* 두 칸마다 엇갈리게 — 규칙적이되 기계적이지 않게 */
          if ((x + y) % 2 !== 0) continue;
          const cx = x * tile + tile / 2 + (rnd() - 0.5) * 6;
          const cy = y * tile + tile / 2 + (rnd() - 0.5) * 6;
          paw(cx, cy, tile * 0.62, (rnd() - 0.5) * 0.3);
        }
      }
      /* 4) 흙·모래 알갱이로 광장 경계 번짐 (초원과 자연스럽게) */
      for (let i = 0; i < 420; i++){
        const a = rnd() * Math.PI * 2;
        const r = 190 + Math.pow(rnd(), 0.7) * 78;
        const x = S0 / 2 + Math.cos(a) * r, y = S0 / 2 + Math.sin(a) * r;
        g.fillStyle = 'rgba(206,164,120,' + (0.10 + rnd() * 0.16) + ')';
        g.beginPath(); g.arc(x, y, 3 + rnd() * 12, 0, Math.PI * 2); g.fill();
      }
      /* 5) 원형 알파 — 광장 밖은 투명하게 (칼로 자른 원 금지: 물결 경계) */
      const blobR = (a) => (S0 / 2) * (0.755 + Math.sin(a * 3.1) * 0.028 + Math.sin(a * 7.7 + 1.4) * 0.019 + (rnd() - 0.5) * 0.03);
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = '#ffffff';            /* 마스크 알파 = 1 (fillStyle 알파가 곱해진다) */
      g.beginPath();
      for (let i = 0; i <= 128; i++){
        const a = (i / 128) * Math.PI * 2;
        const r = blobR(a);
        const x = S0 / 2 + Math.cos(a) * r, y = S0 / 2 + Math.sin(a) * r;
        g.lineTo(x, y);
      }
      g.closePath(); g.fill();
      g.globalCompositeOperation = 'source-over';
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
      else if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
      try { if (W.renderer && W.renderer.capabilities) t.anisotropy = Math.min(8, W.renderer.capabilities.getMaxAnisotropy()); } catch (e){}
      const floor = (W.campItems && W.campItems.floor) || (NH.V32World && NH.V32World.plaza) || null;
      const mat = (floor && floor.material) || (NH.V32World && NH.V32World.plazaMat) || null;
      if (floor){ floor.visible = true; }
      if (mat){
        if (mat.normalMap){ try { mat.normalMap.dispose(); } catch (e){} mat.normalMap = null; }
        mat.transparent = true;
        mat.opacity = 1;
        mat.depthWrite = false;
        mat.depthTest = true;
        mat.color = new THREE.Color('#ffffff');
        mat.map = t;
        mat.roughness = 0.96;
        mat.metalness = 0.0;
        mat.needsUpdate = true;
        S.counts.plazaTex = 'warm-square-paw';
      }
    } catch (e){ S.errors.push('plaza:' + e.message); }
  }

  /* ============================================================
   * 11) 빈 잔디 채우기 — 인스턴싱 풀·꽃 + 광장 꽃 테두리
   * ============================================================ */
  function fillGrassAndFlowers(){
    const OV = W.overworldGroup || W.scene;
    const G = (x, z) => W.getGroundHeight(x, z);
    /* 풀잎 */
    const bladeGeo = new THREE.ConeGeometry(0.075, 0.42, 4, 1, true);
    const bladeMat = NH.Parts.clay('#bfe3a1', { roughness: 0.95 });
    const FL = ['#ffd0dd', '#ffe9a8', '#d9c9ff', '#c9f0de', '#ffd7b0'];
    const tufts = [];
    let tries = 0;
    const rnd = (function(){ const f = W._rng ? W._rng(39039) : Math.random; return f; })();
    while (tufts.length < 420 && tries < 6000){
      tries++;
      const a = rnd() * Math.PI * 2, rr = 18 + rnd() * 78;
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
      if (W.getGroundHeight(x, z) < (W.beach ? W.beach.waterY + 0.3 : -1)) continue;
      if (!S.clearOf(x, z, 1.4)) continue;
      if (W.blockedAt && W.blockedAt(x, z, 0.4)) continue;
      tufts.push({ x: x, z: z });
    }
    const inst = new THREE.InstancedMesh(bladeGeo, bladeMat, tufts.length);
    inst.castShadow = false; inst.receiveShadow = false;
    inst.userData.noOutline = true;
    const d = new THREE.Object3D();
    tufts.forEach((t, i) => {
      d.position.set(t.x, G(t.x, t.z) + 0.16, t.z);
      d.rotation.set(0, rnd() * 6, (rnd() - 0.5) * 0.3);
      const s = 0.7 + rnd() * 0.7;
      d.scale.set(s, s * (0.8 + rnd() * 0.6), s);
      d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    OV.add(inst);
    S.flowers += tufts.length;

    /* 꽃 — 광장 테두리(길 입구 제외) + 잔디 산포 */
    const spots = [];
    const R0 = (W.plazaR || 15.2) + 0.9, R1 = (W.plazaR || 15.2) + 2.4;
    for (let i = 0; i < 190; i++){
      const a = (i / 190) * Math.PI * 2 + 0.13 * Math.sin(i);
      const rr = R0 + (i % 3) * (R1 - R0) / 3;
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
      if ((W.nearRoad && W.nearRoad(x, z, 2.6))) continue;      /* 길 입구는 비운다 */
      spots.push({ x: x, z: z, c: FL[i % FL.length] });
    }
    for (let i = 0; i < 260; i++){
      const a = rnd() * Math.PI * 2, rr = (W.plazaR || 15.2) + 4 + rnd() * 72;
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
      if (W.getGroundHeight(x, z) < (W.beach ? W.beach.waterY + 0.3 : -1)) continue;
      if (!S.clearOf(x, z, 1.1)) continue;
      spots.push({ x: x, z: z, c: FL[(i * 3) % FL.length] });
    }
    /* 꽃은 인스턴싱 1개로 묶는다 (드로우콜 보호) */
    const petal = new THREE.SphereGeometry(0.11, 6, 5);
    const petalMat = NH.Parts.clay('#ffffff', { roughness: 0.8 });
    const finst = new THREE.InstancedMesh(petal, petalMat, spots.length);
    finst.userData.noOutline = true;
    finst.castShadow = false; finst.receiveShadow = false;
    spots.forEach((sp, i) => {
      d.position.set(sp.x, G(sp.x, sp.z) + 0.14, sp.z);
      d.rotation.set(0, rnd() * 6, 0);
      d.scale.set(1.5, 0.7, 1.5);
      d.updateMatrix();
      finst.setMatrixAt(i, d.matrix);
      finst.setColorAt(i, new THREE.Color(sp.c));
    });
    finst.instanceMatrix.needsUpdate = true;
    if (finst.instanceColor) finst.instanceColor.needsUpdate = true;
    OV.add(finst);
    S.flowers += spots.length;
    S.counts.flowers = S.flowers;
    S.counts.tufts = tufts.length;
  }


  /* ============================================================
   * NaN 지오메트리 제거 — 흰 덩어리·깨진 점선 외곽선의 원인
   * ============================================================ */
  function killNaNGeometry(){
    const OV = W.overworldGroup || W.scene;
    const bad = [];
    OV.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes) return;
      const p = o.geometry.attributes.position;
      if (!p) return;
      const a = p.array;
      for (let i = 0; i < a.length; i += 3){
        if (!isFinite(a[i]) || !isFinite(a[i + 1]) || !isFinite(a[i + 2])){ bad.push(o); break; }
      }
    });
    for (const o of bad){ kill(o, 'nan-geometry'); }
    S.counts.nanRemoved = bad.length;
    return bad.length;
  }

  /* ============================================================
   * 12) 카메라 피치 32° 고정
   * ============================================================ */
  function cameraFix(){
    try {
      W.CAM.fov = 42;
      const w = (W.renderer && W.renderer.domElement) ? W.renderer.domElement.clientWidth : 430;
      const d = w <= 470 ? 20.5 : 24.0;          /* 모바일 20.5 */
      W.CAM.dist = d;
      W.CAM.pitch = 32 * Math.PI / 180;
      W.CAM.ahead = 2.1;                          /* 주시점 주인공 +2.1 앞 */
      W._v39cam = { dist: d, h: d * 0.66, back: d * 0.92 };
      W._camPitch = 32 * Math.PI / 180;
      if (W.camera){
        W.camera.fov = 42;
        W.camera.updateProjectionMatrix();
      }
    } catch (e){ S.errors.push('cam:' + e.message); }
  }

  /* ============================================================
   * 적용 순서
   * ============================================================ */
  S.apply = function(){
    if (S.applied) return S.status();
    S.applied = true;
    const step = (name, fn) => { try { fn(); } catch (e){ S.errors.push(name + ':' + (e && e.message)); } };
    step('cameraFix', cameraFix);
    step('plazaPawTile', plazaPawTile);
    step('rebuildGateStairs', rebuildGateStairs);
    step('sweepPropSpots', sweepPropSpots);
    step('sweepLooseGroups', sweepLooseGroups);
    step('hideInstancesOnPath', hideInstancesOnPath);
    step('sweepGroundDecals', sweepGroundDecals);
    step('pastelGround', pastelGround);
    step('pastelScene', pastelScene);
    step('glbBoxUV', glbBoxUV);
    step('clearcoatOff', clearcoatOff);
    step('smoothSurfaces', smoothSurfaces);
    step('normalizeScale', normalizeScale);
    step('fillGrassAndFlowers', fillGrassAndFlowers);
    step('killNaNGeometry', killNaNGeometry);
    return S.status();
  };

  /* 한 번 더 (GLB 비동기 로드 후 잔여물 청소) — 멱등 */
  S.sweepAgain = function(){
    try { sweepPropSpots(); } catch (e){}
    try { sweepLooseGroups(); } catch (e){}
    try { hideInstancesOnPath(); } catch (e){}
    try { sweepGroundDecals(); } catch (e){}
    try { clearcoatOff(); } catch (e){}
    try { smoothSurfaces(); } catch (e){}
    try { normalizeScale(); } catch (e){}
    try { killNaNGeometry(); } catch (e){}
    return S.status();
  };

  S.status = function(){
    return {
      applied: !!S.applied,
      reserved: S.counts.reserved, reservedRoad: S.counts.reservedRoad, reservedStairs: S.counts.reservedStairs,
      removed: S.removedGroups, pebblesHidden: S.pebblesHidden, decalsRemoved: S.decalsRemoved,
      smoothed: S.smoothed, welded: S.welded, boxUV: S.boxUV, clearcoatOff: S.clearcoatOff,
      stairsRebuilt: S.stairsRebuilt, flowers: S.flowers, scaleFixed: S.counts.scaleFixed,
      camDist: W.CAM && W.CAM.dist, fov: W.CAM && W.CAM.fov,
      roadPropsLeft: S.auditRoadProps(),
      errors: S.errors.slice(0, 6)
    };
  };

  /* 길·계단 위 소품 잔존 감사 (0건 보장 검증용) */
  S.auditRoadProps = function(){
    const OV = W.overworldGroup || W.scene;
    let bad = 0;
    const lists = [NH.V38Props && NH.V38Props.spots, NH.V38Props2 && NH.V38Props2.spots, NH.V38Kaykit && NH.V38Kaykit.spots];
    for (const spots of lists){
      if (!spots) continue;
      for (const k in spots){
        const sp = spots[k];
        if (!sp || !sp.group) continue;
        if (S.obstructionAt(sp.x, sp.z, 0.2)) bad++;
      }
    }
    return bad;
  };
})();
