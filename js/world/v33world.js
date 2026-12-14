/* ============================================================
 * 냥이 무쌍 · 11차 배치 B (?v=33) · 월드 후처리 레이어
 *  - 광장 발바닥 벽돌: 4×4 타일 + 따뜻한 살구-테라코타 + bumpMap (사용자 지시)
 *  - 마을 초원: 생기 있는 연두-세이지 + 심리스 잔디 텍스처 + bumpMap
 *  - 전 구역 바닥/흙길/해변/물/던전 석판 텍스처
 *  - 건물(대장간·상점·포탈) 1.5~1.6배 + 소품(가로등·모닥불·통·벤치·이정표) 1.45~1.65배
 *  - 2구역(숲): 통나무 계단 · 나무 다리 · 파스텔 발광 버섯
 *  - 3구역(설원): 설원 안 녹색 풀 제거 · 크림 눈밭 · 얼음 물길 · 나무 다리 · 눈사람 · 수정
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World) return;
  const W = NH.World;
  NH.V33World = { applied: false, props: [], buildingsScale: 0 };

  const T = () => NH.V33Tex;

  function clay(c, o){ return NH.Parts.clay(c, o || {}); }

  /* ---------------- 2구역 숲 소품 ---------------- */
  function logStairs(steps){
    steps = steps || 4;
    const g = new THREE.Group();
    const wood = clay('#8A6244', { roughness: 0.88 });
    const woodD = clay('#6C4A32', { roughness: 0.9 });
    const woodL = clay('#B08A63', { roughness: 0.86 });
    if (T()) T().apply(wood, 'wood', { rx: 1.4, ry: 1.2, tint: '#E0C3A3', bumpScale: 0.15 });
    if (T()) T().apply(woodL, 'wood', { rx: 1.4, ry: 1.2, tint: '#FFF0D8', bumpScale: 0.13 });
    for (let i = 0; i < steps; i++){
      const log = NH.Parts.cyl(0.24, 0.26, 1.5 + i * 0.1, i % 2 ? wood : woodL, 9);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.26 + i * 0.34, -i * 0.46);
      g.add(log);
      /* 양 끝 단면(나이테) */
      for (const s of [-1, 1]){
        const cap = NH.Parts.cyl(0.245, 0.245, 0.03, clay('#E7CFA8', { roughness: 0.9 }), 9);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(s * (0.76 + i * 0.05), 0.26 + i * 0.34, -i * 0.46);
        g.add(cap);
      }
      /* 받침 목재 */
      for (const s of [-1, 1]){
        const peg = NH.Parts.box(0.12, 0.28 + i * 0.3, 0.12, woodD);
        peg.position.set(s * 0.6, (0.28 + i * 0.3) / 2, -i * 0.46 - 0.18);
        g.add(peg);
      }
    }
    NH.Parts.addOutline(g, 0.3, 1.03);
    return g;
  }

  function woodBridge(len){
    len = len || 4.2;
    const g = new THREE.Group();
    const wood = clay('#A9764C', { roughness: 0.88 });
    const woodD = clay('#7A5233', { roughness: 0.9 });
    if (T()) T().apply(wood, 'wood', { rx: 2.4, ry: 1.2, tint: '#EBCDAF', bumpScale: 0.16 });
    if (T()) T().apply(woodD, 'wood', { rx: 1.4, ry: 1.0, tint: '#B08A66', bumpScale: 0.14 });
    const planks = Math.round(len / 0.36);
    for (let i = 0; i < planks; i++){
      const pl = NH.Parts.box(1.9, 0.09, len / planks * 0.86, i % 3 === 1 ? woodD : wood);
      pl.position.set(0, 0.16 + Math.sin(i / planks * Math.PI) * 0.10, -len / 2 + (i + 0.5) * (len / planks));
      pl.rotation.x = Math.cos(i / planks * Math.PI) * 0.05;
      g.add(pl);
    }
    /* 난간 */
    for (const s of [-1, 1]){
      for (let i = 0; i <= 3; i++){
        const post = NH.Parts.cyl(0.06, 0.07, 0.62, woodD, 6);
        post.position.set(s * 0.92, 0.42, -len / 2 + (i / 3) * len);
        g.add(post);
      }
      for (const y of [0.52, 0.72]){
        const rail = NH.Parts.cyl(0.045, 0.045, len, wood, 6);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(s * 0.92, y, 0);
        g.add(rail);
      }
    }
    NH.Parts.addOutline(g, 0.26, 1.03);
    return g;
  }

  function glowMushroom(size){
    const s = size || 1;
    const g = new THREE.Group();
    const stem = NH.Parts.cyl(0.07 * s, 0.10 * s, 0.42 * s, clay('#FFF6E6', { roughness: 0.8 }), 8);
    stem.position.y = 0.21 * s; g.add(stem);
    const capMat = clay('#C9A7F0', { roughness: 0.5, emissive: '#9B7BE0', emissiveIntensity: 0.6 });
    const cap = NH.Parts.sph(0.30 * s, capMat, 14);
    cap.position.y = 0.44 * s; cap.scale.set(1, 0.62, 1); g.add(cap);
    const under = NH.Parts.cyl(0.24 * s, 0.24 * s, 0.05 * s, clay('#F2E4FF', { roughness: 0.6, emissive: '#D9C6FF', emissiveIntensity: 0.45 }), 12);
    under.position.y = 0.40 * s; g.add(under);
    for (let i = 0; i < 5; i++){
      const a = (i / 5) * Math.PI * 2;
      const dot = NH.Parts.sph(0.045 * s, clay('#FFF3FA', { roughness: 0.6, emissive: '#FFE7F6', emissiveIntensity: 0.5 }), 8);
      dot.position.set(Math.cos(a) * 0.19 * s, 0.50 * s, Math.sin(a) * 0.19 * s);
      dot.scale.set(1, 0.5, 1);
      g.add(dot);
    }
    const glow = NH.Parts.glowSprite('#C9A7F0', 1.5 * s, 0.35);
    glow.position.y = 0.46 * s; g.add(glow);
    return g;
  }

  /* ---------------- 3구역 설원 소품 ---------------- */
  function snowman(){
    const g = new THREE.Group();
    const snow = clay('#FFFDF8', { roughness: 0.92 });
    const b1 = NH.Parts.sph(0.42, snow, 16); b1.position.y = 0.40; b1.scale.set(1, 0.94, 1); g.add(b1);
    const b2 = NH.Parts.sph(0.30, snow, 14); b2.position.y = 0.88; g.add(b2);
    const b3 = NH.Parts.sph(0.23, snow, 14); b3.position.y = 1.24; g.add(b3);
    /* 눈사람 고양이 귀 */
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.09, 0.16, snow, 8);
      ear.position.set(s * 0.13, 1.42, 0);
      ear.rotation.z = s * 0.3;
      g.add(ear);
    }
    for (const s of [-1, 1]){
      const eye = NH.Parts.sph(0.033, clay('#4B3A2C', { roughness: 0.6 }), 8);
      eye.position.set(s * 0.085, 1.29, 0.20); g.add(eye);
    }
    const nose = NH.Parts.cone(0.045, 0.17, clay('#F2955A', { roughness: 0.6 }), 6);
    nose.position.set(0, 1.24, 0.26); nose.rotation.x = Math.PI / 2; g.add(nose);
    /* 목도리 */
    const scarf = NH.Parts.torus(0.24, 0.055, clay('#E8836E', { roughness: 0.8 }), 14);
    scarf.position.y = 1.06; scarf.rotation.x = Math.PI / 2; g.add(scarf);
    const scarfEnd = NH.Parts.box(0.12, 0.30, 0.05, clay('#DF7460', { roughness: 0.8 }));
    scarfEnd.position.set(0.13, 0.92, 0.22); scarfEnd.rotation.z = 0.2; g.add(scarfEnd);
    /* 모자 */
    const hat = NH.Parts.cyl(0.16, 0.20, 0.36, clay('#7FA6C9', { roughness: 0.8 }), 12);
    hat.position.y = 1.56; hat.rotation.z = 0.10; g.add(hat);
    const brim = NH.Parts.cyl(0.26, 0.26, 0.06, clay('#6C93B8', { roughness: 0.8 }), 12);
    brim.position.set(0.02, 1.40, 0); brim.rotation.z = 0.10; g.add(brim);
    /* 나뭇가지 팔 */
    for (const s of [-1, 1]){
      const arm = NH.Parts.cyl(0.022, 0.028, 0.44, clay('#8A6244', { roughness: 0.9 }), 5);
      arm.position.set(s * 0.40, 0.94, 0);
      arm.rotation.z = s * 1.05;
      g.add(arm);
    }
    NH.Parts.addOutline(g, 0.28, 1.03);
    return g;
  }

  function icePath(len, w){
    len = len || 6; w = w || 2.4;
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#DCF2FC'), roughness: 0.12, metalness: 0.06,
      transparent: true, opacity: 0.88, envMapIntensity: 0.6
    });
    const geo = new THREE.PlaneGeometry(w, len, 8, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, Math.sin(y * 0.9 + x) * 0.04);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.04;
    m.renderOrder = 3;
    g.add(m);
    /* 얼음 가장자리 */
    for (const s of [-1, 1]){
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.22, len), new THREE.MeshStandardMaterial({
        color: new THREE.Color('#BEE6F8'), roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.85
      }));
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(s * (w / 2), 0.045, 0);
      g.add(edge);
    }
    return g;
  }

  function crystalCluster(h, color){
    const g = new THREE.Group();
    const col = color || '#BFE4F7';
    const mat = clay(col, { roughness: 0.2, metalness: 0.15, emissive: col, emissiveIntensity: 0.45 });
    const n = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++){
      const hh = (h || 1.2) * (0.5 + Math.random() * 0.8);
      const c = NH.Parts.cone(0.13 + Math.random() * 0.10, hh, mat, 5);
      c.position.set((Math.random() - 0.5) * 0.8, hh / 2, (Math.random() - 0.5) * 0.8);
      c.rotation.set((Math.random() - 0.5) * 0.45, Math.random() * 3, (Math.random() - 0.5) * 0.45);
      g.add(c);
    }
    g.add(NH.Parts.glowSprite(col, 1.6, 0.28));
    return g;
  }

  NH.V33World.apply = function(){
    if (this.applied) return;
    this.applied = true;
    const scene = W.scene;
    const G = (x, z) => W.getGroundHeight(x, z);

    /* ============ 1) 광장 발바닥 벽돌 bumpMap ============ */
    try{
      const pf = NH.V32World && NH.V32World.plaza;
      const mat = pf && pf.material;
      if (mat){
        const bump = (NH.V32 && NH.V32._pawBump) || (mat.map && mat.map.userData && mat.map.userData.bump);
        if (bump){ mat.bumpMap = bump; mat.bumpScale = 0.17; mat.needsUpdate = true; }
        else if (NH.V32){
          /* 텍스처가 늦게 구워지는 경우: 0.3초 간격 재시도 */
          let tries = 0;
          const t = setInterval(() => {
            tries++;
            const b2 = NH.V32._pawBump || (mat.map && mat.map.userData && mat.map.userData.bump);
            if (b2){ mat.bumpMap = b2; mat.bumpScale = 0.17; mat.needsUpdate = true; clearInterval(t); }
            else if (tries > 20) clearInterval(t);
          }, 300);
        }
        mat.roughness = 0.9;
        mat.color = new THREE.Color('#FFF6EA');
      }
    } catch (e){ console.warn('v33 plaza bump', e); }

    /* ============ 2) 마을 초원 — 따뜻한 연두-세이지 심리스 잔디 ============ */
    try{
      if (W.ground && W.ground.material && T()){
        const grassTex = T().tex('grass', 44, 50);
        if (grassTex){
          W.ground.material.map = grassTex;
          const bump = T().bump('grass', { rx: 44, ry: 50 });
          if (bump){ W.ground.material.bumpMap = bump; W.ground.material.bumpScale = 0.12; }
          W.ground.material.color = new THREE.Color('#F2FFE4');
          W.ground.material.roughness = 0.98;
          W.ground.material.needsUpdate = true;
        } else {
          T().load('grass', () => this.applyGroundFallback());
        }
      }
    } catch (e){ console.warn('v33 ground tex', e); }

    /* ============ 3) 흙길 텍스처 ============ */
    try{
      if (W.pathMesh && W.pathMesh.material && T()){
        const m = W.pathMesh.material;
        const set = () => {
          const tx = T().tex('dirt', 2.4, 2.4);
          if (!tx) return;
          m.map = tx;
          const b = T().bump('dirt', { rx: 2.4, ry: 2.4 });
          if (b){ m.bumpMap = b; m.bumpScale = 0.16; }
          /* 11차 C: 흙길을 따뜻한 카라멜 톤으로 (창백한 회색빛 제거) */
          m.color = new THREE.Color('#E8C79A');
          m.roughness = 0.94;
          m.bumpScale = 0.2;
          m.needsUpdate = true;
        };
        set();
        T().load('dirt', set);
      }
    } catch (e){ console.warn('v33 path tex', e); }

    /* ============ 4) 구역 바닥 텍스처 (숲·설원·화산·던전) ============ */
    try{
      const zk = { 1: 'grass', 2: 'moss', 3: 'snow', 4: 'cliff', 5: 'snow', 6: 'dungeon' };
      const tint = { 1: '#FFFFFF', 2: '#F6FFF2', 3: '#FFFFFF', 4: '#FFF4E8', 5: '#FFFFFF', 6: '#FFFFFF' };
      const meshes = (NH.V32World && NH.V32World.zoneMeshes) || [];
      for (let i = 0; i < meshes.length; i++){
        const zi = NH.DATA_ZONES ? NH.DATA_ZONES[i] : NH_DATA.ZONES[i];
        const kind = zk[zi.id] || 'grass';
        const m = meshes[i].material;
        const apply2 = () => {
          const tx = T().tex(kind, 13, 13);
          if (!tx) return;
          m.map = tx;
          const b = T().bump(kind, { rx: 13, ry: 13 });
          if (b){ m.bumpMap = b; m.bumpScale = 0.14; }
          m.color = new THREE.Color(tint[zi.id] || '#FFFFFF');
          m.roughness = 0.95;
          m.needsUpdate = true;
        };
        apply2();
        T().load(kind, apply2);
      }
    } catch (e){ console.warn('v33 zone tex', e); }

    /* ============ 5) 물결 텍스처 ============ */
    try{
      if (T()){
        const put = () => {
          const tx = T().tex('water', 22, 22);
          if (!tx) return;
          [W.water, W.foam].forEach(mesh => {
            if (!mesh || !mesh.material) return;
            mesh.material.map = tx;
            mesh.material.color = new THREE.Color('#EAFBFF');
            mesh.material.needsUpdate = true;
            mesh.userData.v33Water = true;
          });
        };
        put();
        T().load('water', put);
      }
    } catch (e){ console.warn('v33 water tex', e); }

    /* ============ 6) 건물 스케일 1.6배 + 소품 확대 ============ */
    try{
      const B = W.buildings || {};
      const boost = { forge: 1.60, warehouse: 1.60, altar: 1.35 };
      for (const id in boost){
        const b = B[id];
        if (!b || !b.mesh) continue;
        const k = boost[id];
        b.mesh.scale.multiplyScalar(k);
        b.scale = (b.scale || 1) * k;
        this.buildingsScale++;
      }
      /* 건물 충돌 반경도 같이 키운다 */
      for (const ob of (W.obstacles || [])){
        if (ob.type !== 'circle') continue;
        for (const id in B){
          const b = B[id];
          if (!b) continue;
          if (Math.abs(ob.x - b.x) < 0.2 && Math.abs(ob.z - b.z) < 0.2){
            ob.r = Math.max(ob.r, 4.2);
          }
        }
      }
      /* 거점 상호작용 앵커를 건물 앞으로 재배치 (커진 만큼 밀어낸다) */
      const front = (b, d) => ({ x: b.x + Math.sin(b.rot) * d, z: b.z + Math.cos(b.rot) * d });
      if (B.forge && W.town && W.town.forge){
        const p = front(B.forge, 5.2);
        W.town.forge.x = p.x; W.town.forge.z = p.z;
      }
      if (B.warehouse && W.town && W.town.delivery){
        const p = front(B.warehouse, 5.4);
        W.town.delivery.x = p.x; W.town.delivery.z = p.z;
        if (W.deliveryRing){
          W.deliveryRing.position.x = p.x;
          W.deliveryRing.position.z = p.z;
          W.deliveryRing.position.y = G(p.x, p.z) + 0.06;
        }
      }
      /* 건물 안에 서 있게 된 NPC는 바깥으로 밀어낸다 */
      for (const npc of (W.npcs || [])){
        if (!npc || !npc.group) continue;
        for (const id in B){
          const b = B[id];
          if (!b) continue;
          const dx = npc.group.position.x - b.x, dz = npc.group.position.z - b.z;
          const d = Math.hypot(dx, dz);
          if (d < 4.6){
            const k = 4.7 / (d || 1);
            const nx = b.x + dx * k, nz = b.z + dz * k;
            npc.group.position.set(nx, G(nx, nz), nz);
            if (npc.pos){ npc.pos.x = nx; npc.pos.z = nz; }
            if (npc.home){ npc.home.x = nx; npc.home.z = nz; }
          }
        }
      }
      /* 소품 체급 상향 — 모닥불 · 가로등 · 토템 */
      if (W.campItems){
        if (W.campItems.fire) W.campItems.fire.scale.multiplyScalar(1.28);
        if (W.campItems.totem) W.campItems.totem.scale.multiplyScalar(1.38);
      }
      this.scaleCampProps();
    } catch (e){ console.warn('v33 scale', e); }

    /* ============ 7) 2구역 숲 · 3구역 설원 소품 ============ */
    try{ this.decorZones(); } catch (e){ console.warn('v33 zone decor', e); }

    /* ============ 8) 설원 안의 녹색 풀포기 제거/눈색 ============ */
    try{ this.snowGrass(); } catch (e){ console.warn('v33 snow grass', e); }

    /* ============ 9) 보물상자·광맥·용암·회벽 텍스처 ============ */
    try{ this.dressProps(); } catch (e){ console.warn('v33 dress', e); }
  };

  /* 잔디 텍스처 로드 실패 시 폴백(기존 캔버스 타일 유지) */
  NH.V33World.applyGroundFallback = function(){
    const g = W.ground;
    if (!g || !g.material) return;
    const t = NH.V32.grassTile(W.renderer, { base: '#A8DE90', mid: '#93D47B', light: '#C9EFA9', dark: '#7FC468', flowerA: '#FFF8E6', flowerB: '#FFD0E2' });
    t.repeat.set(40, 48);
    g.material.map = t;
    g.material.color = new THREE.Color('#FFFFFF');
    g.material.needsUpdate = true;
  };


  /* 보물상자 · 광맥 · 용암 · 회벽 등 주요 소품에 심리스 텍스처 */
  NH.V33World.dressProps = function(){
    const TT = NH.V33Tex;
    if (!TT) return;
    const rules = [
      { colors: ['#b5793c', '#B5793C'], kind: 'chest', rx: 1, ry: 1, bumpScale: 0.14 },
      { colors: ['#6b7490', '#6B7490', '#565f7c', '#565F7C'], kind: 'ore', rx: 1.2, ry: 1.2, bumpScale: 0.15 },
      { colors: ['#f3e6ce', '#F3E6CE'], kind: 'stucco', rx: 1.6, ry: 1.2, bumpScale: 0.12 },
      { colors: ['#8f8b82', '#8F8B82', '#b9b2a5', '#B9B2A5'], kind: 'stone', rx: 1.4, ry: 1.2, bumpScale: 0.15 },
      /* 11차 C: 계단·다리 밝은 회색 → 돌/나무결 텍스처로 톤다운 */
      { colors: ['#c9c4b6', '#C9C4B6', '#b7ae9c', '#B7AE9C', '#d8d2c2', '#D8D2C2', '#cfc0a4', '#E4D6BC', '#F2E8D2'], kind: 'stone', rx: 1.6, ry: 1.0, bumpScale: 0.16, tint: '#CFC8B8' }
    ];
    const seen = new Set();
    let n = 0;
    W.scene.traverse(o => {
      if (!(o.isMesh || o.isInstancedMesh) || !o.material) return;
      if (o.userData && (o.userData.isOutline || o.userData.v32Floor)) return;
      const m = o.material;
      if (Array.isArray(m) || seen.has(m.uuid)) return;
      if (m.map) { seen.add(m.uuid); return; }
      seen.add(m.uuid);
      const hex = m.color ? '#' + m.color.getHexString() : '';
      const rule = rules.find(r => r.colors.some(c => c.toLowerCase() === hex.toLowerCase()));
      if (rule && rule.tint) m.color = new THREE.Color(rule.tint);
      for (const r of rules){
        if (r.colors.indexOf(hex) >= 0 || r.colors.indexOf(hex.toUpperCase()) >= 0){
          TT.apply(m, r.kind, { rx: r.rx, ry: r.ry, bumpScale: r.bumpScale });
          n++;
          break;
        }
      }
      /* 용암 균열 */
      if (m.emissive && m.emissive.getHexString && hex.indexOf('ff6a1a') >= 0){
        const tx = TT.tex('lava', 2, 2);
        if (tx){
          m.map = tx;
          m.emissiveIntensity = 0.85;
          m.needsUpdate = true;
          n++;
        }
      }
    });
    this.dressed = n;
    return n;
  };

  /* 가로등·벤치·통·이정표·가판대 등 소품 체급 상향 */
  NH.V33World.scaleCampProps = function(){
    const scene = W.scene;
    const seen = [];
    /* 1) 마을 광장 반경 안의 그룹 소품을 이름 없이 찾아 키운다 — 가로등(6.15m 링)은 campItems.lantern로 식별 */
    try{
      if (W.campItems && W.campItems.lantern && W.campItems.lantern.parent){
        /* 같은 반지름에 놓인 나머지 가로등도 함께 */
        W.campItems.lantern.parent.children.forEach(o => {
          if (!o.isGroup || o === W.campItems.lantern) return;
          if (o.scale.x > 1.5) return;
          const d = Math.hypot(o.position.x, o.position.z);
          if (Math.abs(d - 6.15) < 0.4 && o.position.y > -1 && o.position.y < 1){
            o.scale.multiplyScalar(1.30);
            seen.push(o);
          }
        });
        W.campItems.lantern.scale.multiplyScalar(1.30);
      }
    } catch (e){}
    /* 2) BODY.prop 계열 소품(상자·통·장작)은 전역 배율로 한 번에 */
    if (NH_DATA && NH_DATA.BODY){
      NH_DATA.BODY.prop = Math.max(NH_DATA.BODY.prop || 1.35, 1.95);
      NH_DATA.BODY.campfire = Math.max(NH_DATA.BODY.campfire || 1.16, 1.75);
    }
    this.props = seen;
    return seen;
  };

  /* 2구역(숲)·3구역(설원) 파스텔 소품 보강 */
  NH.V33World.decorZones = function(){
    const scene = W.scene;
    const G = (x, z) => W.getGroundHeight(x, z);
    const rand = W._rng(93117);
    this.counts = { bridge2: 0, bridge3: 0, stairs: 0, mushroom: 0, snowman: 0, crystal: 0, slime: 0, ice: 0 };
    const z2 = NH_DATA.ZONES[1];
    const z3 = NH_DATA.ZONES[2];
    /* _zoneSpot 이 자리를 못 찾으면 구역 안 임의 지점으로 폴백 */
    const spotOr = (zi, minR, maxR) => {
      const p = W._zoneSpot(zi, rand, minR, maxR, 1.6);
      if (p) return p;
      for (let i = 0; i < 24; i++){
        const a = rand() * Math.PI * 2;
        const rr = (minR + rand() * (maxR - minR)) * zi.r;
        const x = zi.cx + Math.sin(a) * rr, z = zi.cz + Math.cos(a) * rr;
        if (Math.hypot(x - zi.gate.x, z - zi.gate.z) < 6) continue;
        if (Math.hypot(x - zi.boss.x, z - zi.boss.z) < 6) continue;
        if (W.getGroundHeight(x, z) < W.beach.waterY + 0.3) continue;
        return { x, z };
      }
      return null;
    };
    const place = (g, x, z, ry, s) => {
      g.position.set(x, G(x, z), z);
      g.rotation.y = ry == null ? rand() * 6.28 : ry;
      if (s) g.scale.setScalar(s);
      g.traverse(o => { if (o.isMesh && !o.userData.isOutline){ o.castShadow = true; o.receiveShadow = true; } });
      scene.add(g);
      return g;
    };

    /* ---- 2구역: 통나무 계단 2기 (관문 → 숲 안쪽 오르막) ---- */
    const b2 = W.zoneBasis(z2);
    for (let i = 0; i < 2; i++){
      const sx = z2.gate.x - b2.ux * (7 + i * 9) + b2.vx * (7 - i * 6);
      const sz = z2.gate.z - b2.uz * (7 + i * 9) + b2.vz * (7 - i * 6);
      const st = logStairs(4 + i);
      st.rotation.y = Math.atan2(z2.cx - sx, z2.cz - sz);
      place(st, sx, sz, st.rotation.y, 1.25);
      this.counts.stairs++;
      W.obstacles.push({ type: 'circle', x: sx, z: sz, r: 1.1 });
    }
    /* ---- 2구역: 나무 다리 2기 (물길 위) ---- */
    const bridges2 = [[z2.cx - 16, z2.cz + 9, 0.9], [z2.cx + 12, z2.cz - 12, -0.7]];
    for (const b of bridges2){
      const br = woodBridge(4.6);
      place(br, b[0], b[1], b[2], 1.15);
      this.counts.bridge2++;
    }
    /* ---- 2구역: 파스텔 발광 버섯 무리 ---- */
    for (let i = 0; i < 40; i++){
      const p = spotOr(z2, 0.18, 0.92);
      if (!p) continue;
      const s = 0.75 + rand() * 0.75;
      const m = glowMushroom(s);
      this.counts.mushroom++;
      /* 2~3개 옹기종기 */
      place(m, p.x, p.z, null, 1);
      for (let k = 0; k < 2; k++){
        const a = rand() * 6.28, r = 0.5 + rand() * 0.6;
        const m2 = glowMushroom(s * (0.6 + rand() * 0.4));
        place(m2, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, null, 1);
      }
    }
    /* ---- 2구역: 이끼 낀 둥근 바위 (밀도 보강) ---- */
    for (let i = 0; i < 16; i++){
      const p = W._zoneSpot(z2, rand, 0.2, 0.9, 1.8);
      if (!p) continue;
      const r = NH.Props.rock(0.55 + rand() * 0.55);
      place(r, p.x, p.z, null, 1.15);
    }

    /* ---- 3구역(설원): 얼음 물길 2줄 ---- */
    const b3 = W.zoneBasis(z3);
    for (let i = 0; i < 2; i++){
      const sx = z3.gate.x - b3.ux * (8 + i * 11) + b3.vx * (5 - i * 10);
      const sz = z3.gate.z - b3.uz * (8 + i * 11) + b3.vz * (5 - i * 10);
      const ice = icePath(9 - i * 2, 2.2);
      this.counts.ice++;
      ice.rotation.y = Math.atan2(z3.cx - sx, z3.cz - sz);
      place(ice, sx, sz, ice.rotation.y, 1);
    }
    /* ---- 3구역: 나무 다리 2기 ---- */
    const bridges3 = [[z3.cx - 14, z3.cz + 10, 1.2], [z3.cx + 11, z3.cz - 11, -0.5]];
    for (const b of bridges3){
      const br = woodBridge(5.0);
      place(br, b[0], b[1], b[2], 1.2);
      this.counts.bridge3++;
    }
    /* ---- 3구역: 눈사람 7기 ---- */
    for (let i = 0; i < 7; i++){
      const p = spotOr(z3, 0.25, 0.9);
      if (!p) continue;
      const sm = snowman();
      place(sm, p.x, p.z, rand() * 6.28, 1.15);
      this.counts.snowman++;
      /* 11차 C: 눈사람 장식은 통과 가능 */
    }
    /* ---- 3구역: 베이비블루 수정 군락 (밀도 보강) ---- */
    for (let i = 0; i < 18; i++){
      const p = spotOr(z3, 0.2, 0.92);
      if (!p) continue;
      const c = crystalCluster(1.1 + rand() * 0.6, i % 3 === 0 ? '#D8F0FF' : '#BFE4F7');
      place(c, p.x, p.z, null, 1.2);
      this.counts.crystal++;
      /* 11차 C: 수정 군락 장식은 통과 가능 */
    }
    /* ---- 3구역: 파스텔 슬라임 웅덩이 ---- */
    for (let i = 0; i < 6; i++){
      const p = spotOr(z3, 0.3, 0.85);
      if (!p) continue;
      const sg = new THREE.Group();
      const pool = NH.Parts.cyl(0.9, 1.0, 0.10, clay('#CFEAF7', { roughness: 0.3, transparent: true, opacity: 0.85 }), 18);
      pool.position.y = 0.05; sg.add(pool);
      for (let k = 0; k < 3; k++){
        const blob = NH.Parts.sph(0.16 + rand() * 0.08, clay(i % 2 ? '#BFD9F2' : '#D6C6F2', { roughness: 0.4, transparent: true, opacity: 0.9 }), 10);
        blob.position.set((rand() - 0.5) * 1.0, 0.16, (rand() - 0.5) * 1.0);
        blob.scale.set(1, 0.7, 1);
        sg.add(blob);
      }
      place(sg, p.x, p.z, null, 1.1);
      this.counts.slime++;
    }
    /* ---- 3구역: 서리 전나무 사이 작은 눈더미 ---- */
    for (let i = 0; i < 12; i++){
      const p = spotOr(z3, 0.2, 0.9);
      if (!p) continue;
      const m = NH.Parts.sph(0.35 + rand() * 0.35, clay('#FFFFFF', { roughness: 0.95 }), 12);
      m.position.set(p.x, G(p.x, p.z) + 0.1, p.z);
      m.scale.set(1, 0.55, 1);
      scene.add(m);
    }
  };

  /* 설원 구역 안의 풀포기를 눈색으로 바꾸고 작게 (녹색 제거) */
  NH.V33World.snowGrass = function(){
    const grass = W.grass;
    if (!grass || !grass.isInstancedMesh) return;
    const z3 = NH_DATA.ZONES[2];
    const z5 = NH_DATA.ZONES[4];
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const snowCols = ['#F4FBFE', '#E8F4FB', '#FDFEFF', '#E0EFF8'];
    let changed = 0;
    for (let i = 0; i < grass.count; i++){
      grass.getMatrixAt(i, dummy.matrix);
      dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
      const x = dummy.position.x, z = dummy.position.z;
      const in3 = Math.hypot(x - z3.cx, z - z3.cz) < z3.r + 4;
      const in5 = Math.hypot(x - z5.cx, z - z5.cz) < z5.r + 4;
      if (!in3 && !in5) continue;
      /* 녹색 풀 제거 — 눈더미처럼 아주 작게 */
      dummy.scale.set(dummy.scale.x * 0.62, dummy.scale.y * 0.5, dummy.scale.z * 0.62);
      dummy.updateMatrix();
      grass.setMatrixAt(i, dummy.matrix);
      col.set(snowCols[i % snowCols.length]);
      grass.setColorAt(i, col);
      changed++;
    }
    grass.instanceMatrix.needsUpdate = true;
    if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
    this.snowGrassCount = changed;
  };

  /* ---------- World.init 래핑 (V32World 뒤에 실행) ---------- */
  const prevInit = W.init.bind(W);
  W.init = function(container){
    const r = prevInit(container);
    try{ NH.V33World.apply(); } catch (e){ console.warn('v33 world apply', e); }
    return r;
  };
})();
