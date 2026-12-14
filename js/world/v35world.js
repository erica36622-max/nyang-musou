/* ============================================================
 * 냥이 무쌍 · 11차 배치 D (?v=35) · 월드 후처리 레이어 2
 *  - 흙길 가장자리 잔돌·얼음 조각 (직선 경계 완화 · 삼각 틈 가림)
 *  - 3구역 수정 군락 크기·발광 보강, 길가 눈사람 추가
 *  - 구역별 가로등 머리 (숲 = 발광버섯 등불 / 설원 = 얼음 랜턴)
 *  - 소품·나무 접지 그림자 보강 (떠 보임 제거)
 *  - NPC 겹침 분리
 *  - 구역별 안개 밀도 (설원 원경 실루엣 복원)
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World) return;
  const W = NH.World;
  NH.V35World = { applied: false, counts: {} };

  const G = (x, z) => W.getGroundHeight(x, z);
  const clay = (c, o) => NH.Parts.clay(c, o || {});
  const rnd = (function(){ const r = W._rng ? W._rng(35035) : Math.random; return r; })();

  /* ---------- 공용: 납작한 원판(패치) 지오메트리 ---------- */
  function patchGeo(){
    return NH.Parts.geo('v35patch', () => {
      const g = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
      g.scale(1, 0.5, 1);
      g.translate(0, -0.5, 0);
      return g;
    });
  }
  function matOf(color, rough){
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color), roughness: rough == null ? 0.96 : rough, metalness: 0
    });
  }
  /* 인스턴스 패치 묶음 */
  function addPatches(list, color, opts){
    if (!list.length) return null;
    opts = opts || {};
    const geo = patchGeo();
    const mat = matOf(color, opts.rough);
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.userData.noOutline = true;
    mesh.userData.v35 = 'patch:' + color;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    const d = new THREE.Object3D();
    for (let i = 0; i < list.length; i++){
      const p = list[i];
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
      d.scale.set(p.sx, p.sy, p.sz);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    W.scene.add(mesh);
    return mesh;
  }

  /* ============================================================
   * 1) 구역 경계 이음새 — 눈/이끼 띠
   * ============================================================ */
  NH.V35World.seamBands = function(){
    const counts = {};
    for (const zi of NH_DATA.ZONES){
      if (zi.id !== 2 && zi.id !== 3) continue;
      const isSnow = zi.id === 3;
      const colors = isSnow ? ['#FBFDFF', '#F2F9FD', '#E8F3FA'] : ['#C3DCA8', '#B2D094', '#CFE5B4'];
      const R = zi.r + 1.2;
      const buckets = colors.map(() => []);
      const N = 190;
      for (let i = 0; i < N; i++){
        const a = (i / N) * Math.PI * 2 + rnd() * 0.03;
        const rr = R + (rnd() - 0.5) * 3.4;
        const x = zi.cx + Math.sin(a) * rr, z = zi.cz + Math.cos(a) * rr;
        const w = 1.1 + rnd() * 2.1;
        buckets[i % 3].push({
          x, z, y: G(x, z) + 0.035,
          sx: w, sy: 0.04 + rnd() * 0.035, sz: w * (0.7 + rnd() * 0.6),
          ry: rnd() * 6.28
        });
      }
      for (let bi = 0; bi < buckets.length; bi++) addPatches(buckets[bi], colors[bi], { rough: 0.97 });
      counts['seam' + zi.id] = buckets.reduce((a, b) => a + b.length, 0);
    }
    this.counts.seam = counts;
  };

  /* ============================================================
   * 2) 흙길 가장자리 — 길가 잔돌·얼음 조각으로 직선 경계를 부순다
   *   (바닥에 색 패치를 까는 방식은 얼룩처럼 보여서 3D 잔돌로 교체)
   * ============================================================ */
  NH.V35World.pathFringe = function(){
    const L = W.roadLines || [];
    if (!L.length) return;
    const tones = { 2: ['#C6C1B2', '#B4AE9E'], 3: ['#E4F4FC', '#D3EBF8'], 4: ['#D8C6AE', '#C8B49A'], 5: ['#E8F6FD'], 6: ['#CBC3DB'] };
    const buckets = {};
    let n = 0;
    const plazaR = (W.plazaR || 14) + 2.5;
    const push = (key, p) => { (buckets[key] = buckets[key] || []).push(p); };
    for (let li = 0; li < L.length; li++){
      const pts = L[li];
      let acc = 0;
      for (let i = 0; i < pts.length - 1; i++){
        const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        const dx = bx - ax, dz = bz - az;
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len, nz = dx / len;
        const steps = Math.max(1, Math.floor(len / 3.4));
        for (let s = 0; s < steps; s++){
          const t = (s + 0.5) / steps;
          const px = ax + dx * t, pz = az + dz * t;
          if (Math.hypot(px, pz) < plazaR) continue;
          const zid = W.zoneAt(px, pz);
          if (zid <= 0) continue;
          const cols = tones[zid] || tones[2];
          for (const sgn of [-1, 1]){
            if (rnd() < 0.3) continue;
            const off = 2.0 + rnd() * 1.0;
            const x = px + nx * off * sgn, z = pz + nz * off * sgn;
            if (W.blockedAt && W.blockedAt(x, z, 0.2)) continue;
            const k = 0.13 + rnd() * 0.2;
            push(cols[(Math.random() * cols.length) | 0], {
              x, z, y: G(x, z) + 0.02,
              sx: k, sy: k * (0.7 + rnd() * 0.7), sz: k * (0.85 + rnd() * 0.4),
              ry: rnd() * 6.28, rz: (rnd() - 0.5) * 0.5
            });
          }
        }
      }
    }
    const geo = NH.Parts.geo('v35pebble', () => new THREE.IcosahedronGeometry(1, 0));
    for (const c in buckets){
      const list = buckets[c];
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.9, metalness: 0.02 });
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      mesh.userData.noOutline = true;
      mesh.userData.v35 = 'pebble:' + c;
      mesh.castShadow = true; mesh.receiveShadow = true;
      const d = new THREE.Object3D();
      for (let i = 0; i < list.length; i++){
        const p = list[i];
        d.position.set(p.x, p.y + p.sy * 0.5, p.z);
        d.rotation.set(0, p.ry, p.rz || 0);
        d.scale.set(p.sx, p.sy, p.sz);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      W.scene.add(mesh);
      n += list.length;
    }
    this.counts.pebbles = n;
  };

  /* ============================================================
   * 2-2) 설원 가장자리 눈 스커트 — 설원 원판과 풀 지면 사이 이음새 띠를 덮는다
   * ============================================================ */
  NH.V35World.snowSkirt = function(){
    const c = document.createElement('canvas');
    c.width = 8; c.height = 64;
    const x = c.getContext('2d');
    const grd = x.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0.00, 'rgba(255,255,255,0.0)');
    grd.addColorStop(0.16, 'rgba(255,255,255,0.85)');
    grd.addColorStop(0.55, 'rgba(255,255,255,0.62)');
    grd.addColorStop(1.00, 'rgba(255,255,255,0.0)');
    x.fillStyle = grd; x.fillRect(0, 0, 8, 64);
    const tex = new THREE.CanvasTexture(c);
    let n = 0;
    for (const zi of NH_DATA.ZONES){
      if (zi.id !== 3 && zi.id !== 5) continue;
      const R0 = zi.r - 0.2, R1 = zi.r + 2.4;
      const geo = new THREE.RingGeometry(R0, R1, 72, 1);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FDFEFF'), roughness: 0.97, metalness: 0,
        transparent: true, alphaMap: tex, depthWrite: false
      });
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(zi.cx, G(zi.cx, zi.cz) + 0.055, zi.cz);
      m.renderOrder = 2;
      m.userData.noOutline = true;
      m.userData.v35 = 'snowSkirt';
      W.scene.add(m);
      n++;
    }
    this.counts.snowSkirt = n;
  };

  /* ============================================================
   * 3) 3구역 수정 군락 — 크기·질감·발광 보강
   * ============================================================ */
  NH.V35World.crystalBoost = function(){
    const want = ['bfe4f7', 'd8f0ff', '7fd4ff', 'cdeff7', 'a8dadc'];
    const groups = [];
    W.scene.traverse(o => {
      if (!o.isMesh || !o.material || o.userData.isOutline) return;
      const m = o.material;
      const hex = m.color ? m.color.getHexString() : '';
      if (want.indexOf(hex) < 0) return;
      if (!m.emissive) return;
      let p = o;
      while (p && p.parent && p.parent !== W.scene) p = p.parent;   /* 최상위 장식 그룹 */
      if (p && p !== W.scene && groups.indexOf(p) < 0) groups.push(p);
    });
    let n = 0;
    for (const g of groups){
      if (g.userData.v35Crystal) continue;
      g.userData.v35Crystal = true;
      /* 이미 스케일이 적용된 개체는 한 번만 키운다 */
      g.scale.multiplyScalar(1.22);
      g.traverse(o => {
        if (o.isMesh && o.material && !o.userData.isOutline){
          const m = o.material;
          if (m.emissive) m.emissiveIntensity = Math.max(m.emissiveIntensity || 0.35, 0.62);
          m.roughness = m.roughness == null ? 0.22 : Math.min(0.26, m.roughness);
          m.metalness = Math.max(m.metalness || 0, 0.18);
          m.needsUpdate = true;
          o.castShadow = true;
        }
      });
      /* 바닥 얼음 결정 받침 — 크기가 커진 만큼 뿌리 고정 */
      const base = NH.Parts.cyl(0.85, 1.0, 0.12, clay('#DCEFFA', { roughness: 0.4, transparent: true, opacity: 0.8 }), 14);
      base.position.y = 0.05;
      base.userData.noOutline = true;
      g.add(base);
      n++;
    }
    this.counts.crystalGroups = n;
  };

  /* ============================================================
   * 4) 길가 눈사람 · 설원 눈더미
   * ============================================================ */
  NH.V35World.roadSnowmen = function(){
    const z3 = NH_DATA.ZONES[2];
    if (!z3) return;
    let placed = 0;
    for (let i = 0; i < 60 && placed < 5; i++){
      const a = rnd() * Math.PI * 2;
      const rr = z3.r * (0.25 + rnd() * 0.6);
      const x = z3.cx + Math.sin(a) * rr, z = z3.cz + Math.cos(a) * rr;
      if (!W.onZoneRoad(z3, x, z, 2.2) || W.onZoneRoad(z3, x, z, 1.5)) continue;   /* 길 옆 2~3m */
      if (G(x, z) < W.beach.waterY + 0.3) continue;
      const s = 0.9 + rnd() * 0.45;
      const g = NH.V35World.snowman ? NH.V35World.snowman() : null;
      if (!g) break;
      g.position.set(x, G(x, z), z);
      g.rotation.y = rnd() * 6.28;
      g.scale.setScalar(s);
      g.traverse(o => { if (o.isMesh && !o.userData.isOutline){ o.castShadow = true; o.receiveShadow = true; } });
      W.scene.add(g);
      placed++;
    }
    this.counts.snowmen = placed;
  };
  /* 눈사람 빌더 (V33 와 같은 조형 · 지역 특색을 살짝 다르게) */
  NH.V35World.snowman = function(){
    const g = new THREE.Group();
    const snow = clay('#FFFDF8', { roughness: 0.93 });
    const b1 = NH.Parts.sph(0.44, snow, 16); b1.position.y = 0.42; b1.scale.set(1, 0.94, 1); g.add(b1);
    const b2 = NH.Parts.sph(0.31, snow, 14); b2.position.y = 0.92; g.add(b2);
    const b3 = NH.Parts.sph(0.24, snow, 14); b3.position.y = 1.29; g.add(b3);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.09, 0.17, snow, 8);
      ear.position.set(s * 0.13, 1.47, 0); ear.rotation.z = s * 0.3; g.add(ear);
      const eye = NH.Parts.sph(0.034, clay('#4B3A2C', { roughness: 0.6 }), 8);
      eye.position.set(s * 0.085, 1.34, 0.21); g.add(eye);
    }
    const nose = NH.Parts.cone(0.05, 0.18, clay('#F2955A', { roughness: 0.6 }), 6);
    nose.position.set(0, 1.29, 0.27); nose.rotation.x = Math.PI / 2; g.add(nose);
    const scarf = NH.Parts.torus(0.25, 0.058, clay('#7DD3A0', { roughness: 0.82 }), 14);
    scarf.position.y = 1.08; scarf.rotation.x = Math.PI / 2; g.add(scarf);
    const hat = NH.Parts.cyl(0.17, 0.21, 0.34, clay('#F3B8CC', { roughness: 0.82 }), 12);
    hat.position.y = 1.58; hat.rotation.z = 0.08; g.add(hat);
    for (const s of [-1, 1]){
      const arm = NH.Parts.cyl(0.024, 0.03, 0.46, clay('#8A6244', { roughness: 0.9 }), 5);
      arm.position.set(s * 0.42, 0.98, 0); arm.rotation.z = s * 1.05; g.add(arm);
    }
    NH.Parts.addOutline(g, 0.28, 1.03);
    return g;
  };

  /* ============================================================
   * 5) 구역별 가로등 머리
   * ============================================================ */
  NH.V35World.zoneLamps = function(){
    const specs = [
      { zi: NH_DATA.ZONES[1], kind: 'mushroom' },
      { zi: NH_DATA.ZONES[2], kind: 'ice' }
    ];
    let n = 0;
    for (const sp of specs){
      const zi = sp.zi;
      if (!zi) continue;
      for (let i = 0; i < 60 && n < 12; i++){
        const a = rnd() * Math.PI * 2;
        const rr = zi.r * (0.15 + rnd() * 0.72);
        const x = zi.cx + Math.sin(a) * rr, z = zi.cz + Math.cos(a) * rr;
        if (!W.onZoneRoad(zi, x, z, 3.4) || W.onZoneRoad(zi, x, z, 2.3)) continue;
        if (W.blockedAt(x, z, 1.2)) continue;
        const g = new THREE.Group();
        const wood = clay('#6B4620', { roughness: 0.9 });
        const foot = NH.Parts.cyl(0.16, 0.20, 0.14, wood, 8); foot.position.y = 0.07; g.add(foot);
        const post = NH.Parts.cyl(0.07, 0.09, 1.5, wood, 6); post.position.y = 0.8; g.add(post);
        const arm = NH.Parts.box(0.34, 0.06, 0.06, wood); arm.position.set(0.15, 1.55, 0); g.add(arm);
        if (sp.kind === 'mushroom'){
          const cap = NH.Parts.sph(0.24, clay('#C9A7F0', { roughness: 0.5, emissive: '#9B7BE0', emissiveIntensity: 0.85 }), 14);
          cap.position.set(0.30, 1.52, 0); cap.scale.set(1, 0.72, 1); g.add(cap);
          const stem = NH.Parts.cyl(0.055, 0.07, 0.24, clay('#FFF6E6', { roughness: 0.8 }), 8);
          stem.position.set(0.30, 1.36, 0); g.add(stem);
          const glow = NH.Parts.glowSprite('#C9A7F0', 1.5, 0.42); glow.position.set(0.30, 1.5, 0); g.add(glow);
        } else {
          const crystal = NH.Parts.cone(0.17, 0.5, clay('#D8F0FF', { roughness: 0.18, metalness: 0.2, emissive: '#8FD4FF', emissiveIntensity: 0.85 }), 5);
          crystal.position.set(0.30, 1.48, 0); g.add(crystal);
          const halo = NH.Parts.torus(0.18, 0.022, clay('#BEE6F8', { roughness: 0.4 }), 12);
          halo.position.set(0.30, 1.30, 0); halo.rotation.x = Math.PI / 2; g.add(halo);
          const glow = NH.Parts.glowSprite('#BEE6F8', 1.4, 0.38); glow.position.set(0.30, 1.46, 0); g.add(glow);
        }
        g.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
        g.position.set(x, G(x, z), z);
        g.rotation.y = Math.atan2(-x, -z) + (rnd() - 0.5) * 0.4;
        NH.Parts.addOutline(g, 0.16, 1.03);
        W.scene.add(g);
        n++;
      }
    }
    this.counts.zoneLamps = n;
  };

  /* ============================================================
   * 6) 접지 그림자 보강
   * ============================================================ */
  NH.V35World.contactShadows = function(){
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const grd = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    grd.addColorStop(0, 'rgba(58,40,26,0.55)');
    grd.addColorStop(0.55, 'rgba(58,40,26,0.26)');
    grd.addColorStop(1, 'rgba(58,40,26,0)');
    x.fillStyle = grd; x.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.85 });
    const nodes = (W.nodes || []).filter(n => n && n.group && n.state !== 'gone');
    if (!nodes.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, nodes.length);
    mesh.renderOrder = 2;
    mesh.userData.v35 = 'contact';
    mesh.userData.noOutline = true;
    const d = new THREE.Object3D();
    let i = 0;
    for (const n of nodes){
      const s = (n.kind === 'rock' || n.kind === 'ore' ? 1.7 : 2.4) * (n.scaleK || 1);
      d.position.set(n.x, G(n.x, n.z) + 0.045, n.z);
      d.rotation.set(-Math.PI / 2, 0, 0);
      d.scale.set(s, s, 1);
      d.updateMatrix();
      mesh.setMatrixAt(i++, d.matrix);
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = true;
    W.scene.add(mesh);
    this.counts.contactShadows = i;
  };

  /* ============================================================
   * 7) NPC 겹침 분리 · 상인 앞으로
   * ============================================================ */
  NH.V35World.spreadNpcs = function(){
    const list = (W.npcs || []).filter(n => n && n.group);
    if (!list.length) return 0;
    let moved = 0;
    for (let i = 0; i < list.length; i++){
      for (let j = i + 1; j < list.length; j++){
        const a = list[i].group.position, b = list[j].group.position;
        const dx = b.x - a.x, dz = b.z - a.z;
        let d = Math.hypot(dx, dz);
        if (d > 1.55 || d < 0.0001) continue;
        const push = (1.55 - d) / 2 + 0.05;
        const ux = dx / d, uz = dz / d;
        b.x += ux * push; b.z += uz * push;
        a.x -= ux * push; a.z -= uz * push;
        list[i].pos && (list[i].pos.x = a.x, list[i].pos.z = a.z, list[i].pos.z = a.z);
        list[j].pos && (list[j].pos.x = b.x, list[j].pos.z = b.z);
        list[i].home && (list[i].home.x = a.x, list[i].home.z = a.z);
        list[j].home && (list[j].home.x = b.x, list[j].home.z = b.z);
        a.y = G(a.x, a.z); b.y = G(b.x, b.z);
        moved++;
      }
    }
    /* 상인은 가판대/벽에 반쯤 가리지 않도록 광장 쪽으로 */
    for (const n of list){
      if (n.kind === 'merchant'){
        const d = Math.hypot(n.group.position.x, n.group.position.z) || 1;
        n.group.position.x *= 1 + 0.5 / d;
        n.group.position.z *= 1 + 0.5 / d;
        n.group.position.y = G(n.group.position.x, n.group.position.z);
        if (n.pos){ n.pos.x = n.group.position.x; n.pos.z = n.group.position.z; }
        if (n.home){ n.home.x = n.group.position.x; n.home.z = n.group.position.z; }
      }
    }
    return moved;
  };

  /* ============================================================
   * 적용
   * ============================================================ */
  NH.V35World.apply = function(){
    if (this.applied) return;
    this.applied = true;
    const step = (name, fn) => { try { fn.call(this); } catch (e){ console.warn('v35 ' + name, e); } };
    step('snowSkirt', this.snowSkirt);
    step('pathFringe', this.pathFringe);
    step('crystalBoost', this.crystalBoost);
    step('roadSnowmen', this.roadSnowmen);
    step('zoneLamps', this.zoneLamps);
    step('contactShadows', this.contactShadows);
    step('spreadNpcs', this.spreadNpcs);
  };

  /* ---------- 프레임 업데이트: 구역별 안개 밀도 ---------- */
  NH.V35World.update = function(dt, elapsed){
    if (!W.scene || !W.scene.fog) return;
    if (NH.Dungeon && NH.Dungeon.active) return;
    const zid = W.zoneAt(NH.Hero.pos.x, NH.Hero.pos.z);
    const want = (zid === 3 || zid === 5) ? 0.0022 : 0.0034;
    const f = W.scene.fog;
    if (Math.abs((f.density || 0) - want) > 0.0002){
      f.density = NH.Util.damp(f.density || 0.0034, want, 1.4, dt);
    }
  };

  /* ---------- World.init / update 래핑 ---------- */
  const prevInit = W.init.bind(W);
  W.init = function(container){
    const r = prevInit(container);
    try { NH.V35World.apply(); } catch (e){ console.warn('v35 apply', e); }
    return r;
  };
  const prevUpdate = W.update.bind(W);
  W.update = function(dt, elapsed){
    const r = prevUpdate(dt, elapsed);
    try { NH.V35World.update(dt, elapsed); } catch (e){}
    return r;
  };

  NH.V35World.status = function(){
    return { applied: !!this.applied, counts: this.counts, fog: W.scene && W.scene.fog ? +W.scene.fog.density.toFixed(4) : null };
  };
})();
