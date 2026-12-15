/* ============================================================
 * 냥이 무쌍 · 11차 배치 E (?v=36) · 월드 레이어 3
 *  - 62절: 2~3단 절벽 테라스(언덕·절벽 위 절벽) + 목재 사다리 + 고지대 보상
 *  - 40절: 미로형 관문 아프론(돌벽·덩굴) + 관문 수호 정예 + 봉인 덩굴 해제
 *  - 25절: 바다 끝 부표 경계선 (끈으로 이어진 주황/흰 부표)
 *  - 58절: 별빛 수련탑 — 마을 북동쪽 진입 포탈 + 하늘 섬 아레나
 *  - 감사 잔여: 52(2구역 경계 돌블록 자연화) · 53(2구역 수관 로우폴리) · 59(3구역 돌탑 복붙)
 *  ※ 높이 함수(getGroundHeight)는 스크립트 로드 시점에 감싸므로,
 *    월드 생성(바닥·소품·나무 배치)이 처음부터 새 지형 높이를 따른다.
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World) return;
  const W = NH.World;
  NH.V36 = {
    applied: false,
    counts: {},
    plateaus: [],
    ladders: [],
    mazes: [],
    rewards: [],
    buoy: null,
    tower: { x: 0, z: 400, r: 12.0, y: 0, built: false, group: null, portal: { x: 12.5, z: -31.5 } }
  };

  const rnd = (function(){ const r = W._rng ? W._rng(36062) : Math.random; return r; })();
  const clay = (c, o) => NH.Parts.clay(c, o || {});

  /* ============================================================
   * 1) 절벽 테라스 데이터
   *    tiers: 바깥 → 안쪽. dy 는 누적 높이(기준 지면 대비).
   *    baseY 는 로드 시점의 원래 지형 높이로 고정한다.
   * ============================================================ */
  NH.V36.PLATEAUS = [
    { id: 'out_west',  x: -30, z: -30, zone: 0, tier: [1.25, 2.55], r: [6.0, 4.0], kind: 'grass' },
    { id: 'out_north', x: 30,  z: -42, zone: 0, tier: [1.20, 2.45], r: [5.6, 3.6], kind: 'grass' },
    { id: 'out_east',  x: 46,  z: 26,  zone: 0, tier: [1.05, 2.15, 3.30], r: [6.4, 4.4, 2.6], kind: 'rock' },
    { id: 'out_south', x: 24,  z: 48,  zone: 0, tier: [1.10, 2.20, 3.35], r: [6.2, 4.2, 2.5], kind: 'grass' },
    { id: 'out_coast', x: -32, z: 12,  zone: 0, tier: [1.25, 2.50], r: [5.4, 3.5], kind: 'grass' },
    { id: 'z1_hill',   x: -14, z: -58, zone: 1, tier: [1.20, 2.40], r: [5.0, 3.2], kind: 'grass' },
    { id: 'z2_ridge',  x: 44,  z: -50, zone: 2, tier: [1.25, 2.55], r: [5.2, 3.3], kind: 'moss' },
    { id: 'z3_mesa',   x: 94,  z: 20,  zone: 3, tier: [1.10, 2.10, 3.20], r: [5.6, 3.8, 2.3], kind: 'rock' }
  ];
  const PAD = NH.V36.PLATEAUS;

  /* 원래 높이 함수 (테라스 높이를 얹기 전) */
  const baseGround = W.getGroundHeight.bind(W);
  for (const p of PAD){
    p.baseY = baseGround(p.x, p.z);
    p.outer = p.r[0];
    p.topY = p.baseY + p.tier[p.tier.length - 1];
    /* ?v=41: 장식 턱이 아니라 걸어 올라갈 수 있는 고저차 구역으로 —
       마을 쪽 면에 폭 2.8m 접근 램프를 연다 (계단 단차 대신 완만한 경사). */
    p.ramp = {
      a: Math.atan2(-p.x, -p.z),
      w: 3.4,
      from: p.r[0] + 5.5,
      to: p.r[p.r.length - 1],
      top: p.tier[p.tier.length - 1]
    };
  }

  /* 테라스 높이를 지형 함수에 반영 — 계단 단차라 걸어서는 오를 수 없다 */
  W.getGroundHeight = function(x, z){
    let y = baseGround(x, z);
    for (let i = 0; i < PAD.length; i++){
      const p = PAD[i];
      const dx = x - p.x, dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      const d = Math.sqrt(d2);
      /* ?v=41: 램프 구간 — 바깥 3.6m에서 꼭대기 반경까지 부드럽게 상승 */
      let rampY = -1;
      const R = p.ramp;
      if (R && d <= R.from && d >= R.to * 0.35){
        let da = Math.atan2(dx, dz) - R.a;
        da = Math.abs(((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        const halfW = R.w / Math.max(2.4, d);
        if (da < halfW){
          let t = (R.from - d) / (R.from - R.to);
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          /* 등판은 일정 경사(선형) — 중간이 급해지지 않아 걸어 올라간다 */
          rampY = R.top * t;
        }
      }
      if (d2 > p.outer * p.outer){
        if (rampY > 0 && p.baseY + rampY > y) y = p.baseY + rampY;
        continue;
      }
      let dy = -1;
      for (let t = 0; t < p.r.length; t++){
        if (d2 <= p.r[t] * p.r[t]) dy = p.tier[t];
      }
      /* 램프 안에서는 단차 대신 경사 높이를 그대로 쓴다 (단차에 막히지 않게) */
      if (rampY >= 0) dy = rampY;
      if (dy > 0 && p.baseY + dy > y) y = p.baseY + dy;
    }
    /* 수련탑 하늘 섬: 섬 안쪽은 평평한 바닥, 바깥은 낭떠러지 */
    const T = NH.V36.tower;
    if (T.active){
      const dx = x - T.x, dz = z - T.z;
      return (dx * dx + dz * dz <= T.r * T.r + 1.2) ? T.y : T.y - 6.0;
    }
    return y;
  };

  /* ============================================================
   * 공용 유틸
   * ============================================================ */
  const G = (x, z) => W.getGroundHeight(x, z);

  function nearCamp(x, z, pad){
    const P = pad == null ? 5.0 : pad;
    for (const k in NH_DATA.CAMPS){
      for (const c of NH_DATA.CAMPS[k]) if (Math.hypot(c.x - x, c.z - z) < c.r + P) return true;
    }
    return false;
  }
  function clearArea(x, z, r){
    /* 발자국 안의 자원 노드·작은 장식을 치운다 (벽·계단이 겹치지 않게) */
    let n = 0;
    for (let i = (W.nodes || []).length - 1; i >= 0; i--){
      const nd = W.nodes[i];
      if (!nd) continue;
      if (Math.hypot(nd.x - x, nd.z - z) > r) continue;
      if (nd.group && nd.group.parent) nd.group.parent.remove(nd.group);
      const oi = W.obstacles.indexOf(nd.obstacle);
      if (oi >= 0) W.obstacles.splice(oi, 1);
      W.nodes.splice(i, 1);
      n++;
    }
    return n;
  }
  function addSeg(ax, az, bx, bz, r){
    const seg = { ax, az, bx, bz, r: r == null ? 0.55 : r, v36: true };
    W.segs.push(seg);
    return seg;
  }

  /* ============================================================
   * 2) 절벽 테라스 메시 + 사다리
   * ============================================================ */
  const STONE = {
    grass: { rock: '#B59A78', rock2: '#9C8264', top: '#8FD49A' },
    moss:  { rock: '#6C7A66', rock2: '#55604F', top: '#5E9A6B' },
    rock:  { rock: '#8A8F9C', rock2: '#6E7480', top: '#9AA2B0' },
    snow:  { rock: '#B9C6D2', rock2: '#93A2B0', top: '#F4FAFF' }
  };

  /* ---------- 인스턴스 수집기: 반복 소품의 드로우콜을 1개로 묶는다 ---------- */
  const INST = {};
  const UNIT_BOX = () => new THREE.BoxGeometry(1, 1, 1);
  const UNIT_SPH = () => new THREE.SphereGeometry(1, 7, 6);
  const UNIT_CONE = () => new THREE.ConeGeometry(1, 1, 5);
  function pushInst(key, geoFn, mat, x, y, z, rx, ry, rz, sx, sy, sz){
    const k = INST[key] || (INST[key] = { geo: NH.Parts.geo('v36i_' + key, geoFn), mat, list: [] });
    k.list.push([x, y, z, rx, ry, rz, sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz]);
  }
  function flushInstances(){
    const d = new THREE.Object3D();
    let n = 0;
    for (const key in INST){
      const it = INST[key];
      if (!it.list.length) continue;
      const mesh = new THREE.InstancedMesh(it.geo, it.mat, it.list.length);
      for (let i = 0; i < it.list.length; i++){
        const o = it.list[i];
        d.position.set(o[0], o[1], o[2]);
        d.rotation.set(o[3], o[4], o[5]);
        d.scale.set(o[6], o[7], o[8]);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData.noOutline = true;
      mesh.userData.v36 = 'inst:' + key;
      W.scene.add(mesh);
      n += it.list.length;
    }
    NH.V36.counts.instances = n;
  }

  function buildPlateau(p){
    const S = STONE[p.kind] || STONE.grass;
    const g = new THREE.Group();
    g.name = 'v36plateau:' + p.id;
    const rockMat = clay(S.rock, { roughness: 0.94, map: NH.Parts.tex('rock') });
    const rockMat2 = clay(S.rock2, { roughness: 0.95, map: NH.Parts.tex('rock') });
    const topMat = clay(S.top, { roughness: 0.9 });
    const tiers = [];
    let prevY = p.baseY - 0.4;
    const nearVillage = Math.hypot(p.x, p.z) < 36;
    for (let t = 0; t < p.r.length; t++){
      const r = p.r[t], top = p.baseY + p.tier[t];
      const h = top - prevY;
      /* 1) 절벽면 — 지형 메쉬의 비탈(셀 보간)을 덮는 바위 칼라 */
      const collar = NH.Parts.cyl(r + 0.12, r + 1.25, h, t % 2 ? rockMat2 : rockMat, 30);
      collar.position.set(p.x, prevY + h / 2, p.z);
      collar.castShadow = true; collar.receiveShadow = true;
      collar.userData.noOutline = true;
      g.add(collar);
      /* 2) 수직으로 선 바위판 — 절벽면을 울퉁불퉁하게 */
      const slabs = Math.max(8, Math.round(r * 2.0));
      for (let i = 0; i < slabs; i++){
        const a = (i / slabs) * Math.PI * 2 + rnd() * 0.3;
        const rr = r + 0.25 + rnd() * 0.75;
        const key = 'slab' + (rnd() < 0.55 ? 'A' : 'B') + p.kind;
        const w = 0.55 + rnd() * 0.5, hh = h * (0.55 + rnd() * 0.45), dd = 0.3 + rnd() * 0.2;
        pushInst(key, UNIT_BOX, key.indexOf('A') > 0 ? rockMat : rockMat2,
          p.x + Math.cos(a) * rr, prevY + h * (0.42 + rnd() * 0.2), p.z + Math.sin(a) * rr,
          (rnd() - 0.5) * 0.14, -a + Math.PI / 2 + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.12,
          w, hh, dd);
      }
      /* 3) 꼭대기 바닥 — 위에서 봐도 단이 보이게 밝은 판 */
      const cap = NH.Parts.cyl(r + 0.3, r + 0.3, 0.26, topMat, 30);
      cap.position.set(p.x, top - 0.1, p.z);
      cap.receiveShadow = true;
      cap.userData.noOutline = true;
      g.add(cap);
      /* 4) 테두리 — 돌 난간 테 + 위로 솟은 바위 (마을 가까이는 낮게) */
      if (!nearVillage || t > 0){
        const edge = NH.Parts.torus(r + 0.22, nearVillage ? 0.11 : 0.16, rockMat2, 26);
        edge.rotation.x = Math.PI / 2;
        edge.position.set(p.x, top + 0.06, p.z);
        edge.userData.noOutline = true;
        g.add(edge);
      }
      const edgeN = Math.max(9, Math.round(r * 2.4));
      for (let i = 0; i < edgeN; i++){
        const a = (i / edgeN) * Math.PI * 2 + rnd() * 0.26;
        const rr = r + 0.02 + rnd() * 0.34;
        const rad = 0.36 + rnd() * 0.4;
        pushInst('rim' + (rnd() < 0.5 ? 'A' : 'B') + p.kind, UNIT_SPH, rnd() < 0.5 ? rockMat : rockMat2,
          p.x + Math.cos(a) * rr, top - 0.02 + rnd() * 0.18, p.z + Math.sin(a) * rr,
          rnd() * 3, rnd() * 6, rnd() * 3,
          rad, rad * (0.7 + rnd() * 0.55), rad);
      }
      tiers.push({ r, top });
      prevY = top;
    }
    /* 꼭대기 소품 — 풀포기·작은 꽃 */
    const topR = p.r[p.r.length - 1];
    const topY = p.topY;
    const tuftMat = clay(p.kind === 'snow' ? '#EAF7FF' : '#7FD08A', { roughness: 0.9 });
    for (let i = 0; i < 10; i++){
      const a = rnd() * Math.PI * 2, rr = rnd() * (topR - 1.0);
      const tw = 0.09 + rnd() * 0.06, th = 0.32 + rnd() * 0.2;
      pushInst('tuft' + p.kind, UNIT_CONE, tuftMat,
        p.x + Math.cos(a) * rr, topY + 0.16, p.z + Math.sin(a) * rr,
        0, rnd() * 6, (rnd() - 0.5) * 0.3,
        tw, th, tw);
    }

    /* ?v=41: 접근 램프 시각 메쉬 — 돌 디딤판 + 양옆 낮은 턱 */
    if (p.ramp){
      const R = p.ramp;
      const stepN = 16;
      const wMat = clay(p.kind === 'rock' ? '#C6CBD6' : '#D8C6AC', { roughness: 0.92, map: NH.Parts.tex('rock') });
      const wMat2 = clay(p.kind === 'rock' ? '#AEB4C1' : '#C4AF92', { roughness: 0.93 });
      for (let i = 0; i < stepN; i++){
        const t = (i + 0.5) / stepN;
        const d = R.from - (R.from - R.to) * t;
        const sm = t;
        const yy = p.baseY + R.top * sm;
        const px = p.x + Math.cos(R.a) * d, pz = p.z + Math.sin(R.a) * d;
        const slab = NH.Parts.box(R.w, 0.20, (R.from - R.to) / stepN + 0.16, i % 2 ? wMat : wMat);
        slab.position.set(px, yy - 0.02, pz);
        slab.rotation.y = -R.a + Math.PI / 2;
        slab.receiveShadow = true;
        g.add(slab);
      }
      /* 램프 양옆 턱 */
      for (const sgn of [-1, 1]){
        for (let i = 0; i < 8; i++){
          const t = (i + 0.5) / 8;
          const d = R.from - (R.from - R.to) * t;
          const sm = t;
          const yy = p.baseY + R.top * sm;
          const ox = Math.cos(R.a + Math.PI / 2) * sgn * (R.w / 2 + 0.16);
          const oz = Math.sin(R.a + Math.PI / 2) * sgn * (R.w / 2 + 0.16);
          const kerb = NH.Parts.box(0.24, 0.30, (R.from - R.to) / 8 + 0.2, wMat2);
          kerb.position.set(p.x + Math.cos(R.a) * d + ox, yy + 0.06, p.z + Math.sin(R.a) * d + oz);
          kerb.rotation.y = -R.a + Math.PI / 2;
          g.add(kerb);
        }
      }
    }

    /* 사다리 — 1단은 마을 쪽 면, 2단은 다른 각도 */
    const toVillage = Math.atan2(-p.x, -p.z);
    const ladders = [];
    for (let t = 0; t < p.r.length; t++){
      const a = t === 0 ? toVillage + 1.15 : toVillage + 2.15;   /* ?v=41: 램프와 겹치지 않게 */
      const r = p.r[t];
      const top = p.baseY + p.tier[t];
      const botY = t === 0 ? G(p.x + Math.cos(a) * (r + 2.4), p.z + Math.sin(a) * (r + 2.4)) : p.baseY + p.tier[t - 1];
      const faceR = r + 0.85;
      const ladder = {
        id: p.id + ':L' + t,
        plateau: p.id,
        dirX: Math.cos(a), dirZ: Math.sin(a),
        faceX: p.x + Math.cos(a) * faceR, faceZ: p.z + Math.sin(a) * faceR,
        bottom: { x: p.x + Math.cos(a) * (r + 1.75), z: p.z + Math.sin(a) * (r + 1.75), y: botY },
        top: { x: p.x + Math.cos(a) * (r - 1.35), z: p.z + Math.sin(a) * (r - 1.35), y: top },
        ang: a
      };
      g.add(buildLadderMesh(ladder, top - botY, t === 0 ? 1 : 0.85));
      ladders.push(ladder);
      NH.V36.ladders.push(ladder);
      /* 사다리 발치·꼭대기의 나무·바위를 치워 오르내릴 자리를 확보 */
      clearArea(ladder.bottom.x, ladder.bottom.z, 1.7);
      clearArea(ladder.top.x, ladder.top.z, 1.7);
    }
    p.ladders = ladders;

    /* ?v=41: 램프 통로 위의 바위·나무 충돌체를 치워 실제로 걸어 올라갈 수 있게 */
    if (p.ramp){
      const R = p.ramp;
      const inRamp = (x, z) => {
        const dx = x - p.x, dz = z - p.z;
        const d = Math.hypot(dx, dz);
        if (d > R.from + 1.2 || d < R.to - 0.8) return false;
        let da = Math.atan2(dx, dz) - R.a;
        da = Math.abs(((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        return da < (R.w + 1.2) / Math.max(2.4, d);
      };
      if (W.obstacles){
        for (let i = W.obstacles.length - 1; i >= 0; i--){
          const o = W.obstacles[i];
          if (o && o.type === 'circle' && inRamp(o.x, o.z)) W.obstacles.splice(i, 1);
        }
      }
      if (W.segs){
        for (let i = W.segs.length - 1; i >= 0; i--){
          const sg = W.segs[i];
          if (sg && inRamp((sg.ax + sg.bx) / 2, (sg.az + sg.bz) / 2)) W.segs.splice(i, 1);
        }
      }
    }

    g.position.set(0, 0, 0);
    W.scene.add(g);
    p.group = g;
    p.tiers = tiers;
  }

  function buildLadderMesh(L, height, scale){
    const g = new THREE.Group();
    const wood = clay('#A8763F', { roughness: 0.9 });
    const woodD = clay('#7A5227', { roughness: 0.92 });
    const H = Math.max(1.1, height);
    const tilt = 0.14;                                  /* 절벽에 기대는 각 */
    const w = 0.86 * (scale || 1);
    for (const s of [-1, 1]){
      const rail = NH.Parts.box(0.1, H + 0.5, 0.1, wood);
      rail.position.set(s * w / 2, (H + 0.5) / 2, 0);
      g.add(rail);
    }
    const rungs = Math.max(3, Math.round(H / 0.42));
    for (let i = 1; i <= rungs; i++){
      const rung = NH.Parts.cyl(0.045, 0.045, w, woodD, 6);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, (H / (rungs + 1)) * i + 0.1, 0.005);
      g.add(rung);
    }
    /* 위쪽 고정 밧줄 */
    for (const s of [-1, 1]){
      const rope = NH.Parts.cyl(0.028, 0.028, 0.62, clay('#D8C29A', { roughness: 0.95 }), 5);
      rope.rotation.x = Math.PI / 2.4;
      rope.position.set(s * w / 2, H + 0.14, -0.16);
      g.add(rope);
    }
    NH.Parts.addOutline(g, 0.2, 1.05);
    g.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
    g.position.set(L.faceX, L.bottom.y, L.faceZ);
    g.rotation.y = Math.atan2(-L.dirX, -L.dirZ) + Math.PI;
    g.rotation.x = -tilt * 0.4;
    return g;
  }

  /* ============================================================
   * 3) 고지대 보상 (보물상자 · 황금 발바닥 · 전망대 · 희귀 광맥)
   * ============================================================ */
  function buildRewards(){
    const byId = {};
    for (const p of PAD) byId[p.id] = p;
    const defs = [
      { id: 'out_west',  kind: 'chest',  dx: 0.4,  dz: -0.4 },
      { id: 'out_north', kind: 'chest',  dx: -0.5, dz: 0.3 },
      { id: 'out_east',  kind: 'relic',  dx: 0.2,  dz: 0.2 },
      { id: 'out_south', kind: 'lookout', dx: 0.0, dz: 0.0 },
      { id: 'out_coast', kind: 'ore',    dx: 0.6,  dz: 0.5 },
      { id: 'z1_hill',   kind: 'chest',  dx: -0.3, dz: 0.5 },
      { id: 'z2_ridge',  kind: 'relic',  dx: 0.3,  dz: -0.3 },
      { id: 'z3_mesa',   kind: 'chest',  dx: 0.0,  dz: 0.0 }
    ];
    for (const d of defs){
      const p = byId[d.id];
      if (!p) continue;
      const x = p.x + d.dx, z = p.z + d.dz;
      const y = G(x, z);
      clearArea(x, z, 2.3);
      const rec = { id: 'p36_' + d.id, kind: d.kind, plateau: p.id, x, z, y, taken: false, group: null };
      if (d.kind === 'chest'){
        const g = NH.Props.treasureChest({ scale: 1.35 });
        g.position.set(x, y, z);
        g.rotation.y = rnd() * 6;
        W.scene.add(g);
        rec.group = g;
      } else if (d.kind === 'relic'){
        const g = new THREE.Group();
        const stone = clay('#B9B3A4', { roughness: 0.9, map: NH.Parts.tex('rock') });
        const base = NH.Parts.cyl(0.72, 0.86, 0.26, stone, 8); base.position.y = 0.13; g.add(base);
        const paw = new THREE.Group();
        const pad = NH.Parts.sph(0.28, clay('#F3C64B', { roughness: 0.32, metalness: 0.55, emissive: '#F0A800', emissiveIntensity: 0.45 }), 12);
        pad.scale.set(1, 0.8, 1); paw.add(pad);
        for (let i = 0; i < 4; i++){
          const a = (i / 4) * Math.PI * 2 + 0.6;
          const toe = NH.Parts.sph(0.1, clay('#F3C64B', { roughness: 0.32, metalness: 0.55, emissive: '#F0A800', emissiveIntensity: 0.45 }), 8);
          toe.position.set(Math.cos(a) * 0.3, 0.16, Math.sin(a) * 0.3);
          paw.add(toe);
        }
        paw.position.y = 0.62;
        paw.rotation.x = -0.5;
        g.add(paw);
        NH.Parts.addOutline(g, 0.16, 1.05);
        const glow = NH.Parts.glowSprite('#FFD166', 2.4, 0.4);
        glow.position.y = 0.7; g.add(glow);
        g.position.set(x, y, z);
        g.rotation.y = rnd() * 6;
        W.scene.add(g);
        rec.group = g; rec.paw = paw;
      } else if (d.kind === 'lookout'){
        /* 전망대 — 기둥 4개 + 낮은 지붕(위에서 내려다봐도 바닥이 보이게) + 망원경 */
        const g = new THREE.Group();
        const wood = clay('#A8763F', { roughness: 0.9 });
        const woodD = clay('#7A5227', { roughness: 0.92 });
        const deck = NH.Parts.cyl(1.9, 2.05, 0.16, wood, 12); deck.position.y = 0.1; g.add(deck);
        for (let i = 0; i < 4; i++){
          const a = (i / 4) * Math.PI * 2 + 0.4;
          const post = NH.Parts.cyl(0.1, 0.12, 2.35, woodD, 6);
          post.position.set(Math.cos(a) * 1.55, 1.28, Math.sin(a) * 1.55);
          g.add(post);
        }
        /* 낮은 판 지붕 — 원뿔 대신 옆으로 트인 팔각 판 (망원경이 위에서 보인다) */
        const roof = NH.Parts.cyl(2.25, 2.45, 0.14, clay('#C4643F', { roughness: 0.85 }), 8);
        roof.position.y = 2.62; g.add(roof);
        const roofTrim = NH.Parts.torus(2.25, 0.06, clay('#8F4A2E', { roughness: 0.85 }), 18);
        roofTrim.rotation.x = Math.PI / 2; roofTrim.position.y = 2.55; g.add(roofTrim);
        /* 망원경 (위에서 보이게 살짝 기울인 뒤 세로대) */
        const scope = NH.Parts.cyl(0.11, 0.14, 1.5, clay('#C9A15A', { roughness: 0.4, metalness: 0.45 }), 8);
        scope.rotation.x = 0.62; scope.position.set(0.16, 1.55, 0.14); g.add(scope);
        const lens = NH.Parts.cyl(0.13, 0.13, 0.1, clay('#7DD3FC', { roughness: 0.2, emissive: '#7DD3FC', emissiveIntensity: 0.7 }), 8);
        lens.rotation.x = 0.62; lens.position.set(0.28, 2.14, 0.06); g.add(lens);
        const tripod = NH.Parts.cyl(0.05, 0.07, 1.0, woodD, 5); tripod.position.set(0.1, 0.55, 0.2); g.add(tripod);
        NH.Parts.addOutline(g, 0.18, 1.04);
        const glow = NH.Parts.glowSprite('#BFF0FF', 2.0, 0.3);
        glow.position.y = 1.7; g.add(glow);
        g.position.set(x, y, z);
        g.rotation.y = toVillageAng(p);
        W.scene.add(g);
        rec.group = g;
      } else if (d.kind === 'ore'){
        const node = W.addNode('ore', x, z, 0);
        rec.node = node;
        rec.group = node ? node.group : null;
        if (node) node.userData36 = { rare: true };
      }
      NH.V36.rewards.push(rec);
    }
  }
  function toVillageAng(p){ return Math.atan2(-p.x, -p.z); }

  /* ============================================================
   * 4) 미로형 관문 아프론 (2~5구역) + 최종 봉인 성문 (6구역)
   * ============================================================ */
  const MAZE_STYLE = {
    2: { wall: '#6C7A66', wall2: '#55604F', vine: '#3E7D57', name: '덩굴 석벽' },
    3: { wall: '#868C99', wall2: '#6E7480', vine: '#6E7FA0', name: '협곡 석벽' },
    4: { wall: '#4A4F63', wall2: '#393D4E', vine: '#B4562A', name: '현무암 벽' },
    5: { wall: '#A9BCCB', wall2: '#8AA0B0', vine: '#8FD6E8', name: '빙벽' },
    6: { wall: '#3A3050', wall2: '#2A2340', vine: '#C084FC', name: '심연 봉인문' }
  };

  function wallRun(x1, z1, x2, z2, opt){
    const o = opt || {};
    const S = o.style || MAZE_STYLE[2];
    const h = o.h || 1.85;
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const n = Math.max(1, Math.round(len / 1.15));
    const ct = Math.cos(Math.atan2(dx, dz)), st = Math.sin(Math.atan2(dx, dz));
    const matA = clay(S.wall, { roughness: 0.95, map: NH.Parts.tex('rock') });
    const matB = clay(S.wall2, { roughness: 0.96, map: NH.Parts.tex('rock') });
    const vineMat = clay(S.vine, { roughness: 0.85 });
    matA.userData = matA.userData || {}; matB.userData = matB.userData || {};
    /* 반복 블록은 인스턴스로 모아 드로우콜 1개로 처리한다.
       o.real 이면 봉인 연출(페이드)을 위해 개별 메시로 만든다. */
    const tag = (o.tag || 'm') + (o.vine === false ? 'v' : '');
    const group = new THREE.Group();
    group.name = 'v36wall';
    const ang = Math.atan2(dx, dz) + Math.PI / 2;
    const real = !!o.real;
    for (let i = 0; i < n; i++){
      const t = (i + 0.5) / n;
      const px = x1 + dx * t, pz = z1 + dz * t;
      const y = G(px, pz);
      const bw = 1.28, bh = h * (0.86 + rnd() * 0.24), bd = 0.92;
      if (real){
        const bx = NH.Parts.box(bw, bh, bd, i % 2 ? matB : matA);
        bx.position.set(px, y + h * 0.46, pz);
        bx.rotation.y = ang;
        bx.castShadow = true; bx.receiveShadow = true;
        group.add(bx);
      } else {
        pushInst('wall' + tag + (i % 2 ? 'B' : 'A'), UNIT_BOX, i % 2 ? matB : matA,
          px, y + h * 0.46, pz, 0, ang, 0, bw, bh, bd);
      }
      /* 윗면 돌 + 이끼 덩굴 */
      if (rnd() < 0.55){
        const cr = 0.34 + rnd() * 0.2;
        const cx2 = px + (rnd() - 0.5) * 0.4, cy2 = y + h * 0.94, cz2 = pz + (rnd() - 0.5) * 0.4;
        if (real){
          const cap = NH.Parts.sph(cr, matB, 6);
          cap.position.set(cx2, cy2, cz2);
          cap.scale.set(1, 0.6, 1);
          group.add(cap);
        } else {
          pushInst('wallcap' + tag, UNIT_SPH, matB, cx2, cy2, cz2, 0, rnd() * 6, 0, cr, cr * 0.6, cr);
        }
      }
      if (rnd() < 0.42 && o.vine !== false){
        const vr = 0.26 + rnd() * 0.18;
        const vx2 = px + (rnd() - 0.5) * 0.7, vy2 = y + h * (0.35 + rnd() * 0.5), vz2 = pz + (rnd() - 0.5) * 0.6;
        if (real){
          const v = NH.Parts.sph(vr, vineMat, 6);
          v.position.set(vx2, vy2, vz2);
          v.scale.set(1, 1.35, 1);
          v.castShadow = true;
          group.add(v);
        } else {
          pushInst('wallvine' + tag, UNIT_SPH, vineMat, vx2, vy2, vz2, 0, rnd() * 6, 0, vr, vr * 1.35, vr);
        }
      }
    }
    if (real){
      NH.Parts.addOutline(group, 0.5, 1.02);
      W.scene.add(group);
    }
    const seg = addSeg(x1, z1, x2, z2, o.r == null ? 0.62 : o.r);
    return { group, seg };
  }


  /* 건물·부지 같은 큰 구조물 목록 (미로 자리를 비켜 가기 위해) */
  let _bigCache = null;
  function bigGroups(){
    if (_bigCache) return _bigCache;
    const out = [];
    W.scene.traverse(o => {
      if (!o.isGroup || !o.parent) return;
      if (o.parent !== W.scene) return;
      if (o.name && o.name.indexOf('v36') === 0) return;
      let meshes = 0;
      o.traverse(c => { if (c.isMesh) meshes++; });
      if (meshes < 18) return;
      const box = new THREE.Box3().setFromObject(o);
      const size = box.getSize(new THREE.Vector3());
      if (size.x < 4 || size.x > 60) return;
      const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
      out.push({ x: cx, z: cz, r: Math.max(size.x, size.z) * 0.5 });
    });
    _bigCache = out;
    return out;
  }
  function areaFree(cx, cz, halfAlong, halfSide, ux, uz, vx, vz){
    const big = bigGroups();
    for (let a = -halfAlong; a <= halfAlong; a += halfAlong / 2){
      for (let s = -halfSide; s <= halfSide; s += halfSide / 2){
        const x = cx + ux * a + vx * s, z = cz + uz * a + vz * s;
        if (W.inGate(x, z, 1.0) > 0) return false;
        for (const g of big){
          if (Math.hypot(x - g.x, z - g.z) < g.r + 2.2) return false;
        }
        for (const p of PAD){
          if (Math.hypot(x - p.x, z - p.z) < p.outer + 4.0) return false;
        }
      }
    }
    return true;
  }
  /* 관문 근처 미로 자리 — 손으로 고른 들판 좌표 (건물·부지·캠프·테라스 회피 확인값) */
  const MAZE_SPOTS = {
    2: { x: 46,   z: -14 },
    3: { x: 58,   z: -6  },
    4: { x: 34,   z: 26  },
    5: { x: 10,   z: 44  }
  };
  /* 자리가 막혀 있으면(건물·부지) 주변을 조금씩 밀어 최종 확인 */
  function settleSpot(base, V){
    const tries = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [6, 6], [-6, -6], [8, 0], [-8, 0], [0, 8], [0, -8]];
    for (const t of tries){
      const cx = base.x + t[0], cz = base.z + t[1];
      if (Math.hypot(cx, cz) < 26) continue;
      let ok = true;
      for (const p of PAD){ if (Math.hypot(cx - p.x, cz - p.z) < p.outer + 5.0) ok = false; }
      for (const g of bigGroups()){ if (Math.hypot(cx - g.x, cz - g.z) < g.r + 3.0) ok = false; }
      for (const k in NH_DATA.CAMPS){
        for (const c of NH_DATA.CAMPS[k]) if (Math.hypot(c.x - cx, c.z - cz) < c.r + 9.0) ok = false;
      }
      if (W.inGate(cx, cz, 2.0) > 0) ok = false;
      if (ok) return { cx, cz };
    }
    return null;
  }

  function buildMaze(zone){
    const zi = NH_DATA.ZONES[zone - 1];
    if (!zi) return null;
    const b = W.zoneBasis(zi);
    const ux = b.ux, uz = b.uz, vx = b.vx, vz = b.vz;
    const gate = zi.gate;
    /* 관문 바깥(들판 쪽)에 미로 아프론 — 건물·부지를 피해 자리를 찾는다 */
    const base = MAZE_SPOTS[zone];
    if (!base) return null;
    const spot = settleSpot(base, 6.8);
    if (!spot) return null;
    const cx = spot.cx, cz = spot.cz;
    const S = MAZE_STYLE[zone] || MAZE_STYLE[2];
    const P = (along, side) => ({ x: cx + ux * along + vx * side, z: cz + uz * along + vz * side });
    const maze = { zone, cx, cz, ux, uz, vx, vz, style: S, group: [], guardian: null, seal: null, broken: false, spot };
    const V = 6.8;                 /* 통로 반폭 */
    clearArea(cx, cz, 17);          /* 나무·바위를 치워 벽 자리를 확보 */
    const wall = (a1, a2, o) => {
      const opt = Object.assign({ tag: 'z' + zone }, o || {});
      const w = wallRun(a1.x, a1.z, a2.x, a2.z, opt);
      maze.group.push(w);
      return w;
    };

    /* 좌측 긴 벽 (연속) */
    wall(P(-7.4, -V), P(7.4, -V), { style: S, h: 1.95 });
    /* 우측 긴 벽 — 보물방 입구(3.2m)만 비워 두 조각 */
    wall(P(-7.4, V), P(-6.1, V), { style: S, h: 1.95 });
    wall(P(-2.9, V), P(7.4, V), { style: S, h: 1.95 });
    /* 꺾임 1 (바깥쪽 절반 막음) · 꺾임 2 (안쪽 절반 막음) → S자 동선 */
    wall(P(4.4, -V), P(4.4, 1.5), { style: S, h: 1.85 });
    wall(P(-1.2, -1.5), P(-1.2, V), { style: S, h: 1.85 });

    /* 수호 정예 자리 (두 꺾임 사이 넓은 칸) */
    const gp = P(1.6, 1.2);
    maze.guardian = { x: gp.x, z: gp.z, zone, defId: null };

    /* 우측 벽 바깥 샛길 보물방 — ㄷ자 벽 + 봉인 덩굴 입구 */
    const A0 = -7.6, A1 = -2.6, S0 = V + 7.6;
    wall(P(A0, S0), P(A1, S0), { style: S, h: 1.6 });
    wall(P(A0, V + 0.2), P(A0, S0), { style: S, h: 1.6 });
    wall(P(A1, V + 0.2), P(A1, S0), { style: S, h: 1.6 });
    const alcoveC = P(-5.1, V + 4.2);
    const chest = NH.Props.treasureChest({ scale: 1.5 });
    chest.position.set(alcoveC.x, G(alcoveC.x, alcoveC.z), alcoveC.z);
    chest.rotation.y = rnd() * 6;
    W.scene.add(chest);
    maze.chest = { x: alcoveC.x, z: alcoveC.z, group: chest, taken: false };
    /* 봉인 덩굴 — 수호 정예를 쓰러뜨리면 타 버리며 보물방이 열린다 */
    maze.seal = wall(P(-6.1, V), P(-2.9, V), { style: S, h: 1.7, vine: true, r: 0.7, real: true, tag: 'seal' + zone });
    clearArea(cx, cz, 16);
    NH.V36.mazes.push(maze);
    return maze;
  }

  /* ============================================================
   * 5) 바다 끝 부표 경계선 (25절)
   * ============================================================ */
  function buildBuoys(){
    const B = W.beach;
    const z0 = W.bounds.minZ + 4, z1 = W.bounds.maxZ - 4;
    const step = 3.3;
    const pts = [];
    for (let z = z0; z <= z1; z += step){
      const x = W.getCoastlineX(z) - 11.9;   /* 수영 경계선 바로 앞 (월드 경계 -62 안쪽) */
      pts.push({ x, z, y: B.waterY });
    }
    const group = new THREE.Group();
    group.name = 'v36buoys';
    const orange = clay('#FF7A3D', { roughness: 0.55, emissive: '#A83A0C', emissiveIntensity: 0.18 });
    const white = clay('#FFF6E8', { roughness: 0.6 });
    const ropeMat = clay('#3F3324', { roughness: 0.95 });
    const geo = NH.Parts.geo('v36buoy', () => new THREE.SphereGeometry(0.5, 12, 10));
    const meshA = new THREE.InstancedMesh(geo, orange, pts.length);
    const meshB = new THREE.InstancedMesh(geo, white, pts.length);
    meshA.userData.noOutline = true; meshB.userData.noOutline = true;
    meshA.castShadow = false; meshB.castShadow = false;
    const d = new THREE.Object3D();
    const bob = [];
    for (let i = 0; i < pts.length; i++){
      const p = pts[i];
      const odd = i % 2 === 1;
      const m = odd ? meshB : meshA;
      d.position.set(p.x, p.y + 0.12, p.z);
      d.scale.set(1, 0.94, 1);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      /* 반대 색 띠 (부표 위 흰/주황 줄) */
      const other = odd ? meshA : meshB;
      d.position.set(p.x, p.y + 0.26, p.z);
      d.scale.set(1.005, 0.4, 1.005);
      d.updateMatrix();
      other.setMatrixAt(i, d.matrix);
      bob.push({ x: p.x, z: p.z, ph: i * 0.9 });
    }
    meshA.instanceMatrix.needsUpdate = true;
    meshB.instanceMatrix.needsUpdate = true;
    group.add(meshA, meshB);
    /* 끈 — 부표 사이 처진 밧줄 */
    const pos = [];
    const segs = 5;
    for (let i = 0; i < pts.length - 1; i++){
      const a = pts[i], bb = pts[i + 1];
      for (let s = 0; s < segs; s++){
        const t0 = s / segs, t1 = (s + 1) / segs;
        const sag = (t) => Math.sin(t * Math.PI) * 0.18;
        pos.push(a.x + (bb.x - a.x) * t0, a.y + 0.1 - sag(t0), a.z + (bb.z - a.z) * t0);
        pos.push(a.x + (bb.x - a.x) * t1, a.y + 0.1 - sag(t1), a.z + (bb.z - a.z) * t1);
      }
    }
    const ropeGeo = new THREE.BufferGeometry();
    ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const ropeLine = new THREE.LineSegments(ropeGeo, new THREE.LineBasicMaterial({ color: '#3F3324', transparent: true, opacity: 0.9 }));
    ropeLine.userData.noOutline = true;
    group.add(ropeLine);
    /* 끈을 굵게: 부표 사이를 잇는 원기둥 체인 (작은 화면에서도 경계선이 보이게) */
    const ropeMat2 = clay('#4A3B28', { roughness: 0.98 });
    for (let i = 0; i < pts.length - 1; i++){
      const a = pts[i], bb = pts[i + 1];
      const mx = (a.x + bb.x) / 2, mz = (a.z + bb.z) / 2;
      const len = Math.hypot(bb.x - a.x, bb.z - a.z);
      const seg = NH.Parts.cyl(0.055, 0.055, len + 0.1, ropeMat2, 5);
      seg.rotation.z = Math.PI / 2;
      seg.rotation.y = Math.atan2(bb.x - a.x, bb.z - a.z) + Math.PI / 2;
      seg.position.set(mx, a.y + 0.11, mz);
      seg.userData.noOutline = true;
      group.add(seg);
    }
    /* 경계 안내 표지 3개 (헤엄쳐 나가지 않도록) */
    const signs = [];
    for (let i = 0; i < 3; i++){
      const p = pts[Math.floor((i + 0.5) / 3 * (pts.length - 1))];
      if (!p) continue;
      const post = NH.Parts.cyl(0.08, 0.1, 1.5, ropeMat, 6);
      post.position.set(p.x, p.y + 0.75, p.z);
      group.add(post);
      const board = NH.Parts.box(1.1, 0.5, 0.08, clay('#FFF3D6', { roughness: 0.8 }));
      board.position.set(p.x, p.y + 1.5, p.z);
      board.rotation.y = Math.atan2(-p.x, -p.z);
      group.add(board);
      const stripe = NH.Parts.box(1.12, 0.12, 0.05, clay('#FF7A3D', { roughness: 0.7 }));
      stripe.position.set(p.x, p.y + 1.5, p.z + 0.02);
      stripe.rotation.y = board.rotation.y;
      group.add(stripe);
      signs.push(p);
    }
    W.scene.add(group);
    NH.V36.buoy = { group, meshA, meshB, pts, bob, d, count: pts.length };
    NH.V36.counts.buoys = pts.length;
  }

  /* ============================================================
   * 6) 별빛 수련탑 — 진입 포탈 + 하늘 섬 아레나
   * ============================================================ */
  function buildTowerPortal(){
    const T = NH.V36.tower;
    const x = T.portal.x, z = T.portal.z;
    /* 주변 정리 + 발판 자리 확보 */
    clearArea(x, z, 5.2);
    const y = G(x, z);
    const g = new THREE.Group();
    g.name = 'v36towerPortal';
    const stone = clay('#8E93A8', { roughness: 0.9, map: NH.Parts.tex('rock') });
    const stoneD = clay('#6B7086', { roughness: 0.92, map: NH.Parts.tex('rock') });
    const gold = clay('#F3C64B', { roughness: 0.32, metalness: 0.5, emissive: '#8A5A00', emissiveIntensity: 0.2 });
    const base = NH.Parts.cyl(2.5, 2.8, 0.32, stoneD, 18); base.position.y = 0.16; g.add(base);
    const step = NH.Parts.cyl(2.1, 2.35, 0.22, stone, 18); step.position.y = 0.44; g.add(step);
    /* 3층 탑 실루엣 */
    let yy = 0.55;
    const sizes = [1.85, 1.35, 0.85];
    for (let i = 0; i < 3; i++){
      const r = sizes[i];
      const body = NH.Parts.cyl(r * 0.94, r, 1.15, i % 2 ? stoneD : stone, 16);
      body.position.y = yy + 0.575;
      body.castShadow = true; body.receiveShadow = true;
      g.add(body);
      const roof = NH.Parts.cone(r + 0.34, 0.62, clay(i === 2 ? '#9B7BE0' : '#7E8BB8', { roughness: 0.7 }), 16);
      roof.position.y = yy + 1.15 + 0.31;
      g.add(roof);
      /* 창문 발광 */
      for (let w = 0; w < 3; w++){
        const a = (w / 3) * Math.PI * 2 + 0.4 + i * 0.6;
        const win = NH.Parts.box(0.2, 0.34, 0.06, clay('#CDE7FF', { roughness: 0.3, emissive: '#9FD4FF', emissiveIntensity: 1.0 }));
        win.position.set(Math.cos(a) * r * 0.94, yy + 0.6, Math.sin(a) * r * 0.94);
        win.rotation.y = -a + Math.PI / 2;
        g.add(win);
      }
      yy += 1.45;
    }
    const gem = NH.Parts.star(0.3, clay('#FFE08A', { roughness: 0.3, emissive: '#FFD166', emissiveIntensity: 1.2 }), 0.07);
    gem.position.y = yy + 0.12; g.add(gem);
    const glow = NH.Parts.glowSprite('#FFD166', 3.4, 0.45);
    glow.position.y = yy; g.add(glow);
    /* 안내 발판 링 */
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.62, 40),
      new THREE.MeshBasicMaterial({ color: '#C4B5FD', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ring.userData.noOutline = true;
    g.add(ring);
    NH.Parts.addOutline(g, 0.3, 1.03);
    g.position.set(x, y, z);
    g.rotation.y = Math.atan2(-x, -z);
    g.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
    W.scene.add(g);
    T.portalGroup = g;
    T.portalRing = ring;
    T.portalY = y;
    /* 정면 상호작용 지점 */
    const fx = x + Math.cos(g.rotation.y) * 2.9, fz = z - Math.sin(g.rotation.y) * 2.9;
    T.portalPad = { x: fx, z: fz };
  }

  function buildTowerArena(){
    const T = NH.V36.tower;
    if (T.built) return;
    T.built = true;
    const g = new THREE.Group();
    g.name = 'v36towerArena';
    g.visible = false;
    const stone = clay('#9AA0B8', { roughness: 0.9, map: NH.Parts.tex('rock') });
    const stoneD = clay('#6E7488', { roughness: 0.93, map: NH.Parts.tex('rock') });
    const star = clay('#C4B5FD', { roughness: 0.4, emissive: '#8B5CF6', emissiveIntensity: 0.7 });
    /* 바닥 */
    const floor = NH.Parts.cyl(T.r + 0.6, T.r + 1.4, 1.2, stoneD, 40);
    floor.position.set(T.x, T.y - 0.62, T.z);
    floor.receiveShadow = true;
    g.add(floor);
    const deck = NH.Parts.cyl(T.r, T.r, 0.1, clay('#B7BEDA', { roughness: 0.8 }), 40);
    deck.position.set(T.x, T.y + 0.02, T.z);
    deck.receiveShadow = true;
    deck.userData.noOutline = true;
    g.add(deck);
    /* 바닥 룬 링 */
    for (let i = 0; i < 2; i++){
      const rr = new THREE.Mesh(new THREE.RingGeometry(T.r * (0.5 + i * 0.22), T.r * (0.54 + i * 0.22), 48),
        new THREE.MeshBasicMaterial({ color: i ? '#FFD166' : '#C4B5FD', transparent: true, opacity: 0.35 + i * 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      rr.rotation.x = -Math.PI / 2;
      rr.position.set(T.x, T.y + 0.09, T.z);
      rr.userData.noOutline = true;
      g.add(rr);
    }
    /* 8개 기둥 + 별빛 결정 */
    for (let i = 0; i < 8; i++){
      const a = (i / 8) * Math.PI * 2;
      const px = T.x + Math.cos(a) * (T.r - 0.7), pz = T.z + Math.sin(a) * (T.r - 0.7);
      const col = NH.Parts.cyl(0.34, 0.46, 3.1, stone, 8);
      col.position.set(px, T.y + 1.55, pz);
      col.castShadow = true;
      g.add(col);
      const cap = NH.Parts.cone(0.44, 0.42, stoneD, 8);
      cap.position.set(px, T.y + 3.26, pz);
      g.add(cap);
      const cry = NH.Parts.ico(0.3, star, 0);
      cry.position.set(px, T.y + 3.72, pz);
      cry.scale.set(0.9, 1.5, 0.9);
      cry.userData.noOutline = true;
      g.add(cry);
      const cg = NH.Parts.glowSprite('#C4B5FD', 2.0, 0.4);
      cg.position.set(px, T.y + 3.7, pz);
      g.add(cg);
    }
    /* 중앙 제단 (돌아가는 포탈) + 구름 바다 */
    const altar = NH.Parts.cyl(1.4, 1.7, 0.5, stoneD, 20);
    altar.position.set(T.x, T.y + 0.25, T.z + T.r - 3.2);
    g.add(altar);
    const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32),
      new THREE.MeshBasicMaterial({ color: '#C4B5FD', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    swirl.rotation.x = -Math.PI / 2;
    swirl.position.set(T.x, T.y + 0.54, T.z + T.r - 3.2);
    swirl.userData.noOutline = true;
    g.add(swirl);
    T.altar = { x: T.x, z: T.z + T.r - 3.2, mesh: altar, swirl };
    /* 구름 바다 — 아래 세상을 가린다 */
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#F4F7FF', roughness: 0.98, transparent: true, opacity: 0.96 });
    const under = new THREE.Mesh(new THREE.CircleGeometry(46, 40), cloudMat);
    under.rotation.x = -Math.PI / 2;
    under.position.set(T.x, T.y - 3.6, T.z);
    under.userData.noOutline = true;
    g.add(under);
    for (let i = 0; i < 22; i++){
      const a = rnd() * Math.PI * 2, rr = 9 + rnd() * 26;
      const puff = NH.Parts.sph(2.4 + rnd() * 3.2, clay('#FFFFFF', { roughness: 0.99, transparent: true, opacity: 0.92 }), 10);
      puff.position.set(T.x + Math.cos(a) * rr, T.y - 3.2 + rnd() * 1.4, T.z + Math.sin(a) * rr);
      puff.scale.set(1.5, 0.5, 1.5);
      puff.userData.noOutline = true;
      g.add(puff);
    }
    /* 떠 있는 별가루 */
    const dustGeo = new THREE.BufferGeometry();
    const dp = [];
    for (let i = 0; i < 90; i++){
      const a = rnd() * Math.PI * 2, rr = rnd() * (T.r + 4);
      dp.push(T.x + Math.cos(a) * rr, T.y + 0.6 + rnd() * 7, T.z + Math.sin(a) * rr);
    }
    dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#E9DEFF', size: 0.16, transparent: true, opacity: 0.85, depthWrite: false }));
    dust.userData.noOutline = true;
    g.add(dust);
    T.dust = dust;
    W.scene.add(g);
    T.group = g;
  }

  /* ============================================================
   * 7) 디자인 감사 잔여 (52 · 53 · 59)
   * ============================================================ */
  /* 52) 2구역 경계 돌블록 → 둥근 바위로 교체 + 이끼·덩굴로 자연화 */
  function naturalizeZone2Cliff(){
    const z2 = NH_DATA.ZONES[1];
    let hit = null;
    W.scene.traverse(o => {
      if (hit || !o.isInstancedMesh) return;
      if (!o.geometry || o.geometry.type !== 'BoxGeometry') return;
      if (!o.material || !o.material.color) return;
      if (o.count < 60) return;
      const m = new THREE.Matrix4();
      o.getMatrixAt(0, m);
      const v = new THREE.Vector3().setFromMatrixPosition(m);
      if (Math.hypot(v.x - z2.cx, v.z - z2.cz) < 40) hit = o;
    });
    if (hit){
      hit.geometry = new THREE.IcosahedronGeometry(0.62, 1);   /* 각진 박스 → 둥근 바위 */
      hit.userData.v36 = 'zone2RoundRock';
      hit.castShadow = true; hit.receiveShadow = true;
    }
    /* 절벽 위 이끼 덩굴 · 돌 사이 관목 */
    const R = z2.r - 1.0;
    const ga = W.gateAngle(z2);
    const half = Math.asin(Math.min(0.92, (W.gateW / 2) / R));
    const mossMat = clay('#4E7A50', { roughness: 0.95 });
    const mossMat2 = clay('#3C6440', { roughness: 0.96 });
    const bushMat = clay('#5E9A6B', { roughness: 0.92 });
    const group = new THREE.Group();
    group.name = 'v36zone2Moss';
    let n = 0;
    for (let i = 0; i < 46; i++){
      const a = ga + half + (i / 46) * (Math.PI * 2 - half * 2) + rnd() * 0.05;
      const px = z2.cx + Math.sin(a) * (R + 0.5 + rnd() * 0.6);
      const pz = z2.cz + Math.cos(a) * (R + 0.5 + rnd() * 0.6);
      const gy = G(px, pz);
      const hh = 1.15 + Math.sin(a * 7 + 2) * 0.22;
      /* 위에서 흘러내리는 이끼 */
      const moss = NH.Parts.sph(0.42 + rnd() * 0.3, rnd() < 0.5 ? mossMat : mossMat2, 6);
      moss.position.set(px, gy + hh - 0.12 + rnd() * 0.1, pz);
      moss.scale.set(1.1, 0.55, 1.1);
      moss.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3);
      moss.castShadow = true;
      group.add(moss);
      if (rnd() < 0.5){
        const bush = NH.Parts.sph(0.34 + rnd() * 0.26, bushMat, 6);
        bush.position.set(px + (rnd() - 0.5) * 1.1, gy + 0.28, pz + (rnd() - 0.5) * 1.1);
        bush.scale.set(1.15, 0.8, 1.15);
        group.add(bush);
      }
      n++;
    }
    /* 경계 바닥에 낮은 이끼 띠 (회색 벽돌 밑동 완화) */
    const skirt = new THREE.Mesh(
      new THREE.RingGeometry(R - 0.6, R + 1.5, 84, 1),
      new THREE.MeshStandardMaterial({ color: '#5A8A5C', roughness: 0.97, transparent: true, opacity: 0.55, alphaMap: (function(){
        const c = document.createElement('canvas'); c.width = 8; c.height = 64;
        const q = c.getContext('2d');
        const gr = q.createLinearGradient(0, 0, 0, 64);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.45, 'rgba(255,255,255,0.9)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        q.fillStyle = gr; q.fillRect(0, 0, 8, 64);
        return new THREE.CanvasTexture(c);
      })(), depthWrite: false })
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.set(z2.cx, G(z2.cx, z2.cz + R) + 0.05, z2.cz);
    skirt.userData.noOutline = true;
    skirt.renderOrder = 2;
    group.add(skirt);
    W.scene.add(group);
    NH.V36.counts.moss = n;
  }

  /* 53) 2구역 나무 수관 — 각진 로우폴리를 둥근 덩어리로 재생성 */
  function smoothZone2Canopy(){
    const z2 = NH_DATA.ZONES[1];
    const greens = ['3e9463', '4fb07a', '7fd69b', '63c98a', '2f7d63', '2c7a52'];
    const list = [];
    W.scene.traverse(o => {
      if (o.isInstancedMesh || !o.isMesh || !o.material || !o.material.color) return;
      if (o.userData.isOutline) return;
      if (o.geometry && o.geometry.type !== 'IcosahedronGeometry' && o.geometry.type !== 'DodecahedronGeometry') return;
      const hex = o.material.color.getHexString();
      if (greens.indexOf(hex) < 0) return;
      const wp = new THREE.Vector3();
      o.getWorldPosition(wp);
      if (Math.hypot(wp.x - z2.cx, wp.z - z2.cz) > 34) return;
      list.push(o);
    });
    for (const m of list){
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const r = m.geometry.boundingSphere ? m.geometry.boundingSphere.radius : 1;
      if (r < 0.5) continue;
      m.geometry = new THREE.IcosahedronGeometry(r, 2);        /* 종이접기 면 → 부드러운 덩어리 */
      m.userData.v36 = 'roundCanopy';
    }
    NH.V36.counts.roundCanopy = list.length;
  }

  /* 59) 3구역 계단식 돌탑 — 같은 모양 복붙 해소 */
  function varyZone3Cairns(){
    const z3 = NH_DATA.ZONES[2];
    const cairns = [];
    W.scene.traverse(o => {
      if (!o.isGroup) return;
      const cones = o.children.filter(c => c.isMesh && c.geometry && c.geometry.type === 'ConeGeometry');
      if (cones.length < 10) return;
      const wp = new THREE.Vector3();
      o.getWorldPosition(wp);
      if (Math.hypot(wp.x - z3.cx, wp.z - z3.cz) > 40) return;
      cairns.push({ g: o, cones });
    });
    let n = 0;
    for (const c of cairns){
      const g = c.g;
      g.rotation.y = rnd() * Math.PI * 2;
      /* 돌마다 기울기·회전·크기를 개별로 흔든다 */
      for (let i = 0; i < c.cones.length; i++){
        const s = c.cones[i];
        s.rotation.y += (rnd() - 0.5) * 1.2;
        s.rotation.x = (s.rotation.x || 0) + (rnd() - 0.5) * 0.22;
        s.rotation.z = (s.rotation.z || 0) + (rnd() - 0.5) * 0.22;
        s.position.x += (rnd() - 0.5) * 0.16;
        s.position.z += (rnd() - 0.5) * 0.16;
        const k = 0.82 + rnd() * 0.42;
        s.scale.set(k, 0.85 + rnd() * 0.36, k);
        /* 돌 색을 한 톤씩 다르게 */
        if (s.material && s.material.color){
          const t = 0.88 + rnd() * 0.22;
          s.material = s.material.clone();
          s.material.color = new THREE.Color(s.material.color.r * t, s.material.color.g * t, s.material.color.b * t);
        }
      }
      /* 서로 다른 마감 — 납작한 상석 / 비스듬한 고인돌 / 옆에 작은 돌탑 */
      const topY = c.cones.reduce((a, s) => Math.max(a, s.position.y + 0.2), 0);
      const stoneMat = clay('#9AA0AE', { roughness: 0.93, map: NH.Parts.tex('rock') });
      if (n % 3 === 0){
        const cap = NH.Parts.cyl(0.62, 0.5, 0.16, stoneMat, 7);
        cap.position.y = topY + 0.12;
        cap.rotation.z = (rnd() - 0.5) * 0.18;
        g.add(cap);
      } else if (n % 3 === 1){
        const slab = NH.Parts.box(1.5, 0.22, 0.9, stoneMat);
        slab.position.set(0.05, topY + 0.14, 0);
        slab.rotation.set((rnd() - 0.5) * 0.2, rnd() * 3, (rnd() - 0.5) * 0.24);
        g.add(slab);
      } else {
        const small = new THREE.Group();
        for (let i = 0; i < 5; i++){
          const s = NH.Parts.cone(0.2 - i * 0.024, 0.16 + rnd() * 0.06, stoneMat, 5);
          s.position.set((rnd() - 0.5) * 0.1, 0.09 + i * 0.15, (rnd() - 0.5) * 0.1);
          s.rotation.y = rnd() * 3;
          small.add(s);
        }
        small.position.set(0.85, 0, 0.35);
        g.add(small);
      }
      n++;
    }
    NH.V36.counts.cairns = n;
  }

  /* ============================================================
   * 적용
   * ============================================================ */
  NH.V36.apply = function(){
    if (this.applied) return;
    this.applied = true;
    const step = (name, fn) => {
      try { fn.call(this); } catch (e){ console.warn('v36 ' + name, e); }
    };
    step('plateaus', () => {
      let n = 0;
      for (const p of PAD){ buildPlateau(p); n++; }
      this.counts.plateaus = n;
      this.counts.ladders = this.ladders.length;
    });
    step('rewards', buildRewards);
    step('mazes', () => {
      let n = 0;
      for (const z of [2, 3, 4, 5]){ if (buildMaze(z)) n++; }
      this.counts.mazes = n;
    });
    step('buoys', buildBuoys);
    step('towerPortal', buildTowerPortal);
    step('towerArena', buildTowerArena);
    step('zone2Rock', naturalizeZone2Cliff);
    step('zone2Canopy', smoothZone2Canopy);
    step('zone3Cairns', varyZone3Cairns);
    step('instances', flushInstances);
    /* 바닥에 깔린 잔디·장식이 새 지형 위에 떠 보이지 않게 — 테라스 위는 노드 금지 */
    try { this.counts.buoys = (this.buoy && this.buoy.count) || 0; } catch (e){}
  };

  /* ============================================================
   * 프레임 업데이트 (부표 출렁임 · 별가루 · 포탈 회전)
   * ============================================================ */
  let buoyT = 0;
  NH.V36.update = function(dt, elapsed){
    const t = elapsed || 0;
    /* 부표 출렁임 — 인스턴스 행렬을 직접 흔든다 (개수 적어 부담 없음) */
    const B = this.buoy;
    if (B){
      buoyT += dt;
      if (buoyT >= 0.05){
        buoyT = 0;
        const d = B.d;
        for (let i = 0; i < B.bob.length; i++){
          const b = B.bob[i];
          const ph = t * 1.9 + b.ph;
          const y = W.beach.waterY + 0.12 + Math.sin(ph) * 0.07;
          d.position.set(b.x, y, b.z);
          d.rotation.set(Math.sin(ph * 0.8) * 0.12, 0, Math.cos(ph * 0.7) * 0.12);
          d.scale.set(1, 0.94, 1);
          d.updateMatrix();
          (i % 2 ? B.meshB : B.meshA).setMatrixAt(i, d.matrix);
          /* 반대색 띠 */
          const oy = y + 0.14;
          d.position.set(b.x, oy, b.z);
          d.rotation.set(Math.sin(ph * 0.8) * 0.12, 0, Math.cos(ph * 0.7) * 0.12);
          d.scale.set(1.005, 0.4, 1.005);
          d.updateMatrix();
          (i % 2 ? B.meshA : B.meshB).setMatrixAt(i, d.matrix);
        }
        B.meshA.instanceMatrix.needsUpdate = true;
        B.meshB.instanceMatrix.needsUpdate = true;
      }
    }
    /* 수련탑 포탈 링 · 별가루 */
    const T = this.tower;
    if (T.portalRing){
      T.portalRing.rotation.z += dt * 0.6;
      T.portalRing.material.opacity = 0.42 + 0.16 * Math.sin(t * 2.2);
    }
    if (T.group && T.group.visible){
      if (T.dust) T.dust.rotation.y += dt * 0.05;
      if (T.altar) T.altar.swirl.rotation.z -= dt * 0.8;
    }
    /* 봉인 덩굴 숨쉬기 */
    for (const m of this.mazes){
      if (!m.seal || m.broken) continue;
      const gr = m.seal.group;
      if (gr) gr.scale.y = 1 + Math.sin(t * 1.6 + m.zone) * 0.012;
    }
  };

  /* ---------- World.init / update 래핑 ---------- */
  const prevInit = W.init.bind(W);
  W.init = function(container){
    const r = prevInit(container);
    try { NH.V36.apply(); } catch (e){ console.warn('v36 apply', e); }
    return r;
  };
  const prevUpdate = W.update.bind(W);
  W.update = function(dt, elapsed){
    const r = prevUpdate(dt, elapsed);
    try { NH.V36.update(dt, elapsed); } catch (e){}
    return r;
  };

  NH.V36.status = function(){
    return {
      applied: !!this.applied,
      counts: this.counts,
      ladders: this.ladders.length,
      mazes: this.mazes.map(m => ({ zone: m.zone, broken: !!m.broken, hasSeal: !!m.seal, chest: !!m.chest })),
      rewards: this.rewards.map(r => ({ id: r.id, kind: r.kind, taken: !!r.taken })),
      tower: { built: !!this.tower.built, x: this.tower.x, z: this.tower.z, r: this.tower.r, active: !!this.tower.active },
      buoys: (this.buoy && this.buoy.count) || 0
    };
  };
})();
