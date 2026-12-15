/* ============================================================
 * 냥이 무쌍 · 11차 배치 F (?v=37) · 월드 레이어 4
 *  - #188: 구역별 1·2·3층 큼직한 층별 지형 (언덕 +3.7m / 절벽 +7.4m) + 굵은 목재 사다리 + 꼭대기 깃발·상자
 *  - #185/#186 + 길막 제거: 길·광장 위 숨은 충돌체·채집 노드 전수 제거
 *  - #192: 기와 반원통 지붕 · 구름형 수관 나무 · 둥근 카툰 바위+이끼 · 길 연석
 *  - 경계 블렌딩: 광장·길·잔디 가장자리 페더링 + 수풀·돌·풀포기 연결 소품
 *  - #1(DESIGN_FIX): 부표는 순수 수면 안쪽에만
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World || !NH.Props) return;
  const W = NH.World;
  const P = NH.Parts;
  const clay = (c, o) => P.clay(c, o || {});
  const rnd = W._rng ? W._rng(37115) : Math.random;

  NH.V37 = { applied: false, counts: {}, tiers: [], cleared: 0, nodes: 0 };

  /* ============================================================
   * 1) 층별 지형 — 구역마다 2단 대지 (2층 +3.7 / 3층 +7.4)
   * ============================================================ */
  NH.V37.BIG_TIERS = [];
  function planBigTiers(){
    const ZS = NH_DATA.ZONES;
    for (const zi of ZS){
      const b = W.zoneBasis(zi);
      /* 길·관문·보스를 피한 옆구리 위치 — u(관문 방향)·v(옆) 기준으로 옆구리에 배치 */
      const cands = [
        [ 0.10,  0.95], [ 0.10, -0.95], [-0.35,  0.90], [-0.35, -0.90], [ 0.45,  0.85], [ 0.45, -0.85]
      ];
      for (const [fu, fv] of cands){
        const x = zi.cx + b.ux * fu * zi.r + b.vx * fv * (zi.r + 3);
        const z = zi.cz + b.uz * fu * zi.r + b.vz * fv * (zi.r + 3);
        if (Math.hypot(x - zi.gate.x, z - zi.gate.z) < 14) continue;
        if (Math.hypot(x - zi.boss.x, z - zi.boss.z) < 14) continue;
        if (W.inGate(x, z, 4) > 0) continue;
        NH.V37.BIG_TIERS.push({ zone: zi.id, x, z, r: 15.5, r2: 9.5, baseY: 0, kind: zi.id === 5 ? 'snow' : (zi.id === 3 || zi.id === 4 ? 'rock' : 'grass') });
        break;
      }
      /* 후보가 모두 탈락한 구역 — 관문 반대편 옆구리에 강제 배치 */
      if (!NH.V37.BIG_TIERS.some(t => t.zone === zi.id)){
        const x = zi.cx + b.vx * (zi.r + 3) * 0.95;
        const z = zi.cz + b.vz * (zi.r + 3) * 0.95;
        NH.V37.BIG_TIERS.push({ zone: zi.id, x, z, r: 13.5, r2: 8.5, baseY: 0, kind: zi.id === 5 ? 'snow' : (zi.id === 3 || zi.id === 4 ? 'rock' : 'grass') });
      }
    }
  }

  /* 높이 함수에 큼직한 단차 반영 (v36 랩 위에 한 번 더 포개) */
  let baseG37 = null;
  function applyHeight(){
    baseG37 = W.getGroundHeight.bind(W);
    for (const t of NH.V37.BIG_TIERS){
      t.baseY = baseG37(t.x, t.z);
      t.top1 = t.baseY + 3.7;
      t.top2 = t.baseY + 7.4;
    }
    W.getGroundHeight = function(x, z){
      let y = baseG37(x, z);
      for (const t of NH.V37.BIG_TIERS){
        const d2 = (x - t.x) * (x - t.x) + (z - t.z) * (z - t.z);
        if (d2 <= t.r2 * t.r2) y = Math.max(y, t.top2);
        else if (d2 <= t.r * t.r) y = Math.max(y, t.top1);
      }
      return y;
    };
  }

  const STONE = {
    grass: { rock: '#B99F7E', rock2: '#A58760', top: '#7CC66B' },
    rock:  { rock: '#9AA3B0', rock2: '#7E8794', top: '#B9C2CC' },
    moss:  { rock: '#8FA07C', rock2: '#76865F', top: '#6FBF73' },
    snow:  { rock: '#C9D6E2', rock2: '#AEBCCA', top: '#F4FAFF' }
  };

  function buildBigTier(t){
    const S = STONE[t.kind] || STONE.grass;
    const g = new THREE.Group();
    g.name = 'v37tier:' + t.zone;
    const rockMat = clay(S.rock, { roughness: 0.94, map: P.tex('rock') });
    const rockMat2 = clay(S.rock2, { roughness: 0.95, map: P.tex('rock') });
    const topMat = clay(S.top, { roughness: 0.9 });
    let prevY = t.baseY - 0.5;
    const levels = [
      { r: t.r, top: t.top1 },
      { r: t.r2, top: t.top2 }
    ];
    for (let i = 0; i < levels.length; i++){
      const lv = levels[i];
      const h = lv.top - prevY;
      /* 절벽면 칼라 — 대형 그림자 방지 */
      const collar = P.cyl(lv.r + 0.15, lv.r + 2.0, h, i % 2 ? rockMat2 : rockMat, 34);
      collar.position.set(t.x, prevY + h / 2, t.z);
      collar.receiveShadow = true; collar.castShadow = false;
      collar.userData.noOutline = true;
      g.add(collar);
      /* 수직 바위판 */
      const slabs = Math.max(20, Math.round(lv.r * 2.4));
      for (let k = 0; k < slabs; k++){
        const a = (k / slabs) * Math.PI * 2 + rnd() * 0.24;
        const rr = lv.r + 0.3 + rnd() * 1.1;
        const w = 0.5 + rnd() * 0.6, hh = h * (0.5 + rnd() * 0.4), dd = 0.3 + rnd() * 0.2;
        const m = P.box(w, hh, dd, rnd() < 0.5 ? rockMat : rockMat2);
        m.position.set(t.x + Math.cos(a) * rr, prevY + h * (0.45 + rnd() * 0.18), t.z + Math.sin(a) * rr);
        m.rotation.set((rnd() - 0.5) * 0.12, -a + Math.PI / 2 + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.1);
        m.castShadow = false;
        g.add(m);
      }
      /* 꼭대기 판 */
      const cap = P.cyl(lv.r + 0.4, lv.r + 0.4, 0.3, topMat, 34);
      cap.position.set(t.x, lv.top - 0.12, t.z);
      cap.receiveShadow = true; cap.userData.noOutline = true;
      g.add(cap);
      /* 테두리 바위 */
      const edgeN = Math.max(16, Math.round(lv.r * 2.2));
      for (let k = 0; k < edgeN; k++){
        const a = (k / edgeN) * Math.PI * 2 + rnd() * 0.2;
        const rr = lv.r + 0.1 + rnd() * 0.5;
        const rad = 0.3 + rnd() * 0.3;
        const m = P.sph(rad, rnd() < 0.5 ? rockMat : rockMat2, 8);
        m.position.set(t.x + Math.cos(a) * rr, lv.top + rad * 0.45, t.z + Math.sin(a) * rr);
        m.scale.y = rad * (1.1 + rnd() * 0.5) / rad;
        m.scale.set(1, 1.1 + rnd() * 0.5, 1);
        g.add(m);
      }
      prevY = lv.top;
    }
    /* 잔디 스커트 — 절벽 아래 자연 연결 */
    const skirtN = 26;
    for (let k = 0; k < skirtN; k++){
      const a = (k / skirtN) * Math.PI * 2;
      const rr = t.r + 2.6 + rnd() * 1.4;
      const s = P.sph(0.9 + rnd() * 0.7, clay(t.kind === 'snow' ? '#EAF7FF' : '#7FD08A', { roughness: 0.95 }), 8);
      s.position.set(t.x + Math.cos(a) * rr, t.baseY - 0.15, t.z + Math.sin(a) * rr);
      s.scale.y = 0.55; s.userData.noOutline = true;
      g.add(s);
    }

    /* 굵은 목재 사다리 2개 (1단→2단, 지면→1단) */
    const toVillage = Math.atan2(-t.x, -t.z);
    const ladders = [];
    const mkLadder = (a, topY, botY, rOuter) => {
      const dirX = Math.cos(a), dirZ = Math.sin(a);
      const L = {
        id: 'v37t' + t.zone + ':' + ladders.length,
        dirX, dirZ,
        faceX: t.x + dirX * (rOuter + 0.9), faceZ: t.z + dirZ * (rOuter + 0.9),
        bottom: { x: t.x + dirX * (rOuter + 1.9), z: t.z + dirZ * (rOuter + 1.9), y: botY },
        top: { x: t.x + dirX * (rOuter - 1.5), z: t.z + dirZ * (rOuter - 1.5), y: topY },
        ang: a
      };
      /* 굵은 목재 사다리 (성냥개비 방지 — 1.35배) */
      const lg = new THREE.Group();
      const wood = clay('#A8763F', { roughness: 0.9 });
      const woodD = clay('#7A5227', { roughness: 0.92 });
      const H = Math.max(1.4, topY - botY);
      const w = 1.15;
      for (const s of [-1, 1]){
        const rail = P.box(0.14, H + 0.7, 0.14, wood);
        rail.position.set(s * w / 2, (H + 0.7) / 2, 0);
        lg.add(rail);
      }
      const rungs = Math.max(4, Math.round(H / 0.4));
      for (let i = 1; i <= rungs; i++){
        const rung = P.cyl(0.06, 0.06, w, woodD, 7);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(0, (H / (rungs + 1)) * i + 0.12, 0.006);
        lg.add(rung);
      }
      P.addOutline(lg, 0.14, 1.05);
      lg.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
      lg.position.set(L.faceX, L.bottom.y, L.faceZ);
      lg.rotation.y = Math.atan2(-L.dirX, -L.dirZ) + Math.PI;
      lg.rotation.x = -0.05;
      g.add(lg);
      ladders.push(L);
      clearAround(L.bottom.x, L.bottom.z, 2.0);
      clearAround(L.top.x, L.top.z, 2.0);
    };
    mkLadder(toVillage, t.top1, t.baseY, t.r);
    mkLadder(toVillage + 2.4, t.top2, t.top1, t.r2);

    /* 꼭대기 깃발 + 보물상자 */
    const woodD = clay('#7A5227', { roughness: 0.92 });
    const flagY = t.top2;
    const pole = P.cyl(0.09, 0.11, 2.6, woodD, 8);
    pole.position.set(t.x + 2.4, flagY + 1.3, t.z);
    g.add(pole);
    const flag = P.box(0.06, 0.7, 1.1, clay('#F26D6D', { roughness: 0.8 }));
    flag.position.set(t.x + 2.4, flagY + 2.15, t.z + 0.62);
    g.add(flag);
    const knob = P.sph(0.13, clay('#F0C363', { roughness: 0.4, metalness: 0.4 }), 8);
    knob.position.set(t.x + 2.4, flagY + 2.66, t.z);
    g.add(knob);
    try {
      const chest = NH.Props.treasureChest ? NH.Props.treasureChest({}) : null;
      if (chest){
        chest.position.set(t.x - 1.8, flagY + 0.1, t.z);
        chest.rotation.y = rnd() * 6.28;
        g.add(chest);
      }
    } catch (e){}

    g.position.set(0, 0, 0);
    W.scene.add(g);
    t.group = g;
    t.ladders = ladders;
    for (const L of ladders) NH.V36.ladders.push(L);
    /* 단 위는 소품 금지 구역으로 등록 */
    try { W.spawnBlockedSpots = W.spawnBlockedSpots || []; } catch (e){}
  }

  /* 나무·소품 치우기 — 기존 노드/장식을 지운다 */
  function clearAround(x, z, r){
    let n = 0;
    try {
      if (W.nodes){
        for (let i = W.nodes.length - 1; i >= 0; i--){
          const nd = W.nodes[i];
          if (Math.hypot(nd.x - x, nd.z - z) < r + (nd.r || 1)){ W.scene.remove(nd.mesh); W.nodes.splice(i, 1); n++; }
        }
      }
    } catch (e){}
    try {
      if (W.obstacles){
        for (let i = W.obstacles.length - 1; i >= 0; i--){
          const o = W.obstacles[i];
          if (o.type === 'circle' && Math.hypot(o.x - x, o.z - z) < r){ if (o.mesh) W.scene.remove(o.mesh); W.obstacles.splice(i, 1); n++; }
        }
      }
    } catch (e){}
    return n;
  }

  /* ============================================================
   * 2) 길·광장 위 숨은 충돌체·채집 노드 전수 제거 (길막 제거)
   * ============================================================ */
  function clearRoadBlocks(){
    let obs = 0, nodes = 0;
    const onRoad = (x, z) => {
      if (Math.hypot(x, z) < W.plazaR + 1.5) return true;           /* 광장 */
      if (W.nearRoad(x, z, 2.4)) return true;                        /* 마을 길 */
      for (const zi of NH_DATA.ZONES){
        if (W.onZoneRoad(zi, x, z, 2.6)) return true;                /* 구역 길 */
        if (Math.hypot(x - zi.gate.x, z - zi.gate.z) < 4.5) return true; /* 관문 앞 */
      }
      return false;
    };
    try {
      for (let i = W.obstacles.length - 1; i >= 0; i--){
        const o = W.obstacles[i];
        if (!o || o.type !== 'circle') continue;
        /* 건물·신단·거점·포탈·절벽 관련은 유지 */
        if (o.keep) continue;
        if (o.r >= 2.2) continue;                    /* 큰 구조물(건물 단) 유지 */
        if (!onRoad(o.x, o.z)) continue;
        if (o.mesh){ try { W.scene.remove(o.mesh); } catch (e){} }
        W.obstacles.splice(i, 1);
        obs++;
      }
    } catch (e){}
    try {
      for (let i = W.nodes.length - 1; i >= 0; i--){
        const nd = W.nodes[i];
        if (!nd) continue;
        if (!onRoad(nd.x, nd.z)) continue;
        try { W.scene.remove(nd.mesh); } catch (e){}
        W.nodes.splice(i, 1);
        nodes++;
      }
    } catch (e){}
    /* 광장 중앙 장식 소품(길막) 치우기 — 발판/포탈/모닥불 제외 */
    try {
      const keep = (g) => {
        if (!g || !g.name) return true;
        return /(forge|warehouse|altar|portal|campfire|salon|npc|worker|pet)/i.test(g.name);
      };
      const victim = [];
      W.scene.traverse(o => {
        if (o.isMesh || !o.isObject3D) return;
        if (o.parent !== W.scene) return;
        if (keep(o)) return;
        const p = o.position;
        if (Math.hypot(p.x, p.z) > W.plazaR + 2) return;
        if (Math.abs((o.position.y || 0) - W.getGroundHeight(p.x, p.z)) > 2.5) return;
        /* 부피가 작은 소품만 (건물/대형 제외) */
        victim.push(o);
      });
      let removed = 0;
      for (const o of victim){
        const bx = new THREE.Box3().setFromObject(o);
        const sz = bx.getSize(new THREE.Vector3());
        if (Math.max(sz.x, sz.y, sz.z) > 2.2) continue;
        W.scene.remove(o);
        removed++;
        if (removed >= 26) break;
      }
      NH.V37.counts.plazaProps = removed;
    } catch (e){}
    NH.V37.counts.roadObstacles = obs;
    NH.V37.counts.roadNodes = nodes;
  }

  /* ============================================================
   * 3) 나무 — 구름형 수관 5~7개 + 가지 + 밑동 꽃잔디 패드
   * ============================================================ */
  function wrapTrees(){
    const cloudTree = (trunkH, baseR, leafA, leafB, leafC) => {
      const g = new THREE.Group();
      const trunkMat = clay('#9A6B43', { roughness: 0.92, map: P.tex('wood') });
      const trunk = P.cyl(baseR * 0.55, baseR * 0.8, trunkH, trunkMat, 10);
      trunk.position.y = trunkH / 2; g.add(trunk);
      /* 뻗는 가지 2~3개 */
      for (let i = 0; i < 3; i++){
        const a = rnd() * Math.PI * 2;
        const br = P.cyl(0.05, 0.09, baseR * 2.1, trunkMat, 6);
        br.position.set(Math.cos(a) * baseR * 0.9, trunkH * (0.62 + i * 0.12), Math.sin(a) * baseR * 0.9);
        br.rotation.z = Math.cos(a) * 0.9; br.rotation.x = -Math.sin(a) * 0.9;
        g.add(br);
      }
      /* 구름형 수관 5~7개 */
      const n = 5 + Math.floor(rnd() * 3);
      const mA = clay(leafA, { roughness: 0.9 });
      const mB = clay(leafB, { roughness: 0.9 });
      for (let i = 0; i < n; i++){
        const big = i === 0;
        const r = big ? baseR * (1.5 + rnd() * 0.3) : baseR * (0.55 + rnd() * 0.75);
        const m = P.sph(r, i % 2 ? mA : mB, 10);
        const ang = (i / (n - 1)) * Math.PI * 2 + rnd() * 0.6;
        const rr = big ? 0 : baseR * (0.75 + rnd() * 0.55);
        m.position.set(Math.cos(ang) * rr, trunkH + r * (big ? 0.85 : 0.55 + rnd() * 0.5), Math.sin(ang) * rr);
        m.scale.y = 0.82 + rnd() * 0.2;
        g.add(m);
      }
      /* 밑동 꽃잔디 패드 */
      const pad = P.cyl(baseR * 1.7, baseR * 2.0, 0.06, clay(leafC || '#7FD08A', { roughness: 0.95 }), 14);
      pad.position.y = 0.03; pad.userData.noOutline = true; g.add(pad);
      for (let i = 0; i < 5; i++){
        const a = rnd() * Math.PI * 2, rr = baseR * (1.0 + rnd() * 0.8);
        const f = P.sph(0.06 + rnd() * 0.04, clay(rnd() < 0.5 ? '#FFB3C6' : '#FFF1B8', { roughness: 0.7 }), 6);
        f.position.set(Math.cos(a) * rr, 0.12, Math.sin(a) * rr);
        f.userData.noOutline = true; g.add(f);
      }
      P.addOutline(g, 0.3, 1.03);
      g.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
      return g;
    };
    const wrapLeaf = (leafA, leafB, leafC) => function(){
      const g = cloudTree(1.9 + rnd() * 0.7, 0.42, leafA, leafB, leafC);
      return g;
    };
    try {
      const mk = (leafA, leafB, leafC) => () => cloudTree(1.9 + rnd() * 0.7, 0.42, leafA, leafB, leafC);
      /* 구름형 수관으로 교체할 종류 — 야자수(판자 잎)·소나무(가시 원뿔)·주요 잡목 */
      NH.Props.tree    = mk('#6FCB6B', '#57B45C', '#7FD08A');
      NH.Props.oakTree = mk('#5FBF62', '#4CA554', '#7FD08A');
      NH.Props.cherryTree = mk('#FBB6C8', '#F79BB4', '#9BD98A');
      NH.Props.mapleTree  = mk('#F59E42', '#E97B34', '#8FCE7C');
      NH.Props.willowTree = mk('#9BD98A', '#7CC96F', '#A8E29A');
      NH.Props.appleTree  = mk('#6FCB6B', '#57B45C', '#7FD08A');
      NH.Props.pineTree   = mk('#3E9B5F', '#2F7E4C', '#5FBF62');
      NH.Props.frostTree  = mk('#EAF6FF', '#D2E9F7', '#CFE9F2');
      NH.Props.starTree   = mk('#B9A5F5', '#9F86E8', '#C9B8FF');
      /* 야자수는 곡선 잎으로 별도 유지 (구름형은 어울리지 않아 잎만 보강) */
      NH.V37.counts.treeWrap = 1;
    } catch (e){ console.warn('v37 treeWrap', e); }
  }

  /* ============================================================
   * 4) 기와 반원통 지붕 (마을 건물 전체)
   * ============================================================ */
  function wrapBuildingRoofs(){
    if (!NH.Props.building) return;
    const orig = NH.Props.building.bind(NH.Props);
    NH.Props.building = function(id, level){
      const g = orig(id, level);
      try { addGiwaRoof(g, id); } catch (e){}
      return g;
    };
    NH.V37.counts.roofWrap = 1;
  }

  function addGiwaRoof(g, id){
    /* 기존 지붕 판자(얇은 박스)를 찾아 제거 — y 1.3 이상 · 폭 0.9 이상 · 두께 0.4 미만 */
    const victims = [];
    g.traverse(o => {
      if (!o.isMesh || o.userData.isOutline) return;
      const geo = o.geometry;
      if (!geo || geo.type !== 'BoxGeometry') return;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const sz = new THREE.Vector3(); geo.boundingBox.getSize(sz);
      if (o.position.y < 1.3) return;
      if (Math.max(sz.x, sz.z) < 0.9) return;
      if (sz.y > 0.4) return;
      victims.push(o);
    });
    /* 건물 몸통 크기 추정 */
    let w = 2.4, d = 2.0, topY = 1.7;
    const box = new THREE.Box3().setFromObject(g);
    if (!box.isEmpty()){
      const sz = box.getSize(new THREE.Vector3());
      w = Math.max(1.6, sz.x * 0.6); d = Math.max(1.4, sz.z * 0.6);
      topY = box.max.y - 0.3;
    }
    for (const v of victims) v.parent.remove(v);
    /* 새 기와 지붕: 반원통 기와골(통나우울) + 크림 서까래 + 처마 마감 + 용마루 */
    const tileMat = clay('#E48B5B', { roughness: 0.86 });
    const tileDark = clay('#C96F42', { roughness: 0.88 });
    const cream = clay('#FBEDD8', { roughness: 0.9 });
    const roofG = new THREE.Group();
    roofG.name = 'v37giwa';
    const span = Math.max(w, d) * 1.22;
    const R = span / 2;
    /* 반원통 몸체 (z축 방향 통로, 위쪽 반원) */
    const vaultGeo = new THREE.CylinderGeometry(R, R, d * 1.12, 18, 1, false, 0, Math.PI);
    vaultGeo.rotateX(Math.PI / 2);   /* 축 Y → Z */
    vaultGeo.rotateZ(Math.PI / 2);   /* 오른쪽 반 → 위쪽 반 */
    const vault = new THREE.Mesh(vaultGeo, tileMat);
    vault.position.y = topY;
    vault.castShadow = true;
    roofG.add(vault);
    /* 기와골 3줄 (가늘고 길다란 반원통) */
    for (let i = -1; i <= 1; i++){
      const gGeo = new THREE.CylinderGeometry(0.11, 0.11, d * 1.14, 10, 1, false, 0, Math.PI);
      gGeo.rotateX(Math.PI / 2);
      gGeo.rotateZ(Math.PI / 2);
      const gut = new THREE.Mesh(gGeo, i === 0 ? tileDark : tileMat);
      gut.position.set(i * R * 0.55, topY + Math.sqrt(Math.max(0, R * R - (i * R * 0.55) * (i * R * 0.55))) * 0.98, 0);
      roofG.add(gut);
    }
    /* 용마루 */
    const ridge = P.cyl(0.15, 0.15, d * 1.1, tileDark, 10);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(0, topY + R * 0.99, 0);
    roofG.add(ridge);
    /* 처마 마감 + 크림 서까래 */
    for (const s of [-1, 1]){
      const eave = P.box(R * 1.06, 0.13, 0.2, tileDark);
      eave.position.set(0, topY - 0.02, s * (d * 0.58));
      roofG.add(eave);
      for (let i = -2; i <= 2; i++){
        const raf = P.box(0.08, 0.08, d * 0.42, cream);
        raf.position.set(i * (w / 5.4), topY - 0.14, s * (d * 0.34));
        raf.rotation.x = s * 0.55;
        roofG.add(raf);
      }
    }
    P.addOutline(roofG, 0.24, 1.03);
    g.add(roofG);
    NH.V37.counts.roofs = (NH.V37.counts.roofs || 0) + 1;
  }

  /* ============================================================
   * 5) 둥근 카툰 바위 + 이끼 모자 (각진 다면체 교체)
   * ============================================================ */
  function softenRocks(){
    try {
      const victims = [];
      W.scene.traverse(o => {
        if (!o.isMesh || o.userData.isOutline || o.isInstancedMesh) return;
        const g = o.geometry;
        if (!g) return;
        if (g.type !== 'IcosahedronGeometry' && g.type !== 'DodecahedronGeometry') return;
        const det = g.parameters ? g.parameters.detail : 0;
        if (det !== 0) return;                       /* 딱딱 각진 detail 0 만 */
        if (!o.parent) return;
        if (!g.boundingSphere) g.computeBoundingSphere();
        const r = g.boundingSphere ? g.boundingSphere.radius : 0;
        if (r < 0.25 || r > 2.2) return;
        victims.push(o);
      });
      let n = 0;
      for (const v of victims){
        if (n >= 90) break;
        const r = v.geometry.boundingSphere.radius;
        const world = v.getWorldPosition(new THREE.Vector3());
        const parent = v.parent;
        const round = P.sph(r * 0.92, v.material, 10);
        round.position.copy(v.position);
        round.rotation.copy(v.rotation);
        round.scale.copy(v.scale);
        parent.add(round);
        parent.remove(v);
        /* 이끼 모자 */
        const moss = P.sph(r * 0.66, clay('#7FB069', { roughness: 0.95 }), 8);
        moss.position.copy(round.position).add(new THREE.Vector3(0, r * 0.55, 0));
        moss.scale.set(1, 0.42, 1);
        moss.userData.noOutline = true;
        parent.add(moss);
        n++;
      }
      NH.V37.counts.roundRocks = n;
    } catch (e){ console.warn('v37 rocks', e); }
  }

  /* ============================================================
   * 6) 광장·길·잔디 경계 페더링 + 연결 소품
   * ============================================================ */
  function blendEdges(){
    /* 6-1) 잔디 텍스처 가장자리 부드럽게 — 그라운드 텍스처는 그대로 두고
       광장 테두리 따라 둥근 수풀·돌·풀포기를 흩뿌려 시각적으로 연결 */
    const ring = [];
    const R0 = W.plazaR + 0.4, R1 = W.plazaR + 3.4;
    const g = new THREE.Group();
    g.name = 'v37blend';
    const bushMat = clay('#6FCB6B', { roughness: 0.95 });
    const bushMat2 = clay('#8FDB84', { roughness: 0.95 });
    const stoneMat = clay('#C9BBA4', { roughness: 0.94 });
    const tuftMat = clay('#7FD08A', { roughness: 0.95 });
    for (let i = 0; i < 74; i++){
      const a = (i / 74) * Math.PI * 2 + rnd() * 0.12;
      const rr = R0 + rnd() * (R1 - R0);
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const y = W.getGroundHeight(x, z);
      if (y < W.beach.waterY + 0.4) continue;
      const kind = rnd();
      if (kind < 0.42){
        const s = P.sph(0.42 + rnd() * 0.4, rnd() < 0.5 ? bushMat : bushMat2, 8);
        s.position.set(x, y + 0.18, z);
        s.scale.y = 0.72;
        g.add(s);
      } else if (kind < 0.72){
        const s = P.sph(0.16 + rnd() * 0.14, stoneMat, 8);
        s.position.set(x, y + 0.06, z);
        s.scale.y = 0.7;
        g.add(s);
      } else {
        const t = P.cone(0.1, 0.34 + rnd() * 0.16, tuftMat, 6);
        t.position.set(x, y + 0.16, z);
        t.rotation.z = (rnd() - 0.5) * 0.3;
        g.add(t);
      }
    }
    /* 흙길 양쪽 가장자리에도 풀포기 + 둥근 돌 연석 */
    const pts = [];
    for (let z = -34; z <= 34; z += 2.4){
      const x = W.pathPointAtZ ? W.pathPointAtZ(z) : 0;
      pts.push({ x, z });
    }
    for (const pt of pts){
      for (const s of [-1, 1]){
        const off = 2.6 + rnd() * 1.6;
        const x = pt.x + s * off, z = pt.z + (rnd() - 0.5) * 1.2;
        const y = W.getGroundHeight(x, z);
        if (y < W.beach.waterY + 0.4) continue;
        if (Math.hypot(x, z) < W.plazaR + 1) continue;
        const kind = rnd();
        if (kind < 0.5){
          const st = P.sph(0.2 + rnd() * 0.16, stoneMat, 7);
          st.position.set(x, y + 0.07, z);
          st.scale.y = 0.62;
          g.add(st);
        } else {
          const t = P.cone(0.09, 0.3 + rnd() * 0.2, tuftMat, 6);
          t.position.set(x, y + 0.14, z);
          t.rotation.z = (rnd() - 0.5) * 0.35;
          g.add(t);
        }
      }
    }
    W.scene.add(g);
    NH.V37.counts.blendProps = g.children.length;
    /* 6-2) 짝퉁 직선 경계 완화: 광장 바닥 디스크가 살짝 낮게 깔려 잔디와 겹치게 */
    try {
      W.scene.traverse(o => {
        if (o.isMesh && o.geometry && o.geometry.type === 'CircleGeometry' && o.renderOrder === 2 && !o.userData.isOutline){
          o.position.y -= 0.035;
        }
      });
    } catch (e){}
  }

  /* ============================================================
   * 7) 부표 — 순수 수면 안쪽으로만
   * ============================================================ */
  function fixBuoys(){
    const B = NH.V36 && NH.V36.buoy;
    if (!B || !B.bob) return;
    let moved = 0;
    for (const b of B.bob){
      /* 육지(수심 얕은 곳)에 올라온 부표는 바다 쪽(마을 반대편)으로 민다 */
      let guard = 0;
      while (!W.isSwimWater(b.x, b.z) && guard < 40){
        const len = Math.hypot(b.x, b.z) || 1;
        b.x += (b.x / len) * 1.2;
        b.z += (b.z / len) * 1.2;
        guard++;
      }
      if (guard) moved++;
    }
    NH.V37.counts.buoysMoved = moved;
  }

  /* ============================================================
   * 8) 흰 광선 빔 · 삼각형 쐐기 그림자 제거
   * ============================================================ */
  function softenBeams(){
    if (!NH.FX || NH.FX._b37) return;
    NH.FX._b37 = true;
    const orig = NH.FX.beam.bind(NH.FX);
    NH.FX.beam = function(pos, color, opts){
      opts = opts || {};
      if (color === '#FFFFFF'){ opts.height = Math.min(opts.height || 9, 5); opts.opacity = Math.min(opts.opacity == null ? 0.5 : opts.opacity, 0.16); }
      else { opts.height = Math.min(opts.height || 9, 7); opts.opacity = Math.min(opts.opacity == null ? 0.5 : opts.opacity, 0.22); }
      return orig(pos, color, opts);
    };
  }

  /* ============================================================
   * 적용
   * ============================================================ */
  NH.V37.apply = function(){
    if (this.applied) return;
    this.applied = true;
    const step = (name, fn) => { try { fn.call(this); } catch (e){ console.warn('v37 ' + name, e); } };
    step('plan', planBigTiers);
    step('height', applyHeight);
    step('trees', wrapTrees);
    step('roofs', wrapBuildingRoofs);
    step('tiers', () => {
      let n = 0;
      for (const t of this.BIG_TIERS){ buildBigTier(t); n++; }
      this.counts.bigTiers = n;
    });
    step('roadClear', clearRoadBlocks);
    step('rocks', softenRocks);
    step('blend', blendEdges);
    step('buoys', fixBuoys);
    step('beams', softenBeams);
  };

  NH.V37.status = function(){
    return {
      applied: !!this.applied,
      counts: this.counts,
      tiers: this.BIG_TIERS.map(t => ({ zone: t.zone, x: +t.x.toFixed(1), z: +t.z.toFixed(1), top2: +t.top2.toFixed(2) }))
    };
  };

  /* ---------- World.init 래핑 (v36 다음) ---------- */
  const prevInit = W.init.bind(W);
  W.init = function(container){
    const r = prevInit(container);
    try { NH.V37.apply(); } catch (e){ console.warn('v37 apply', e); }
    return r;
  };
})();
