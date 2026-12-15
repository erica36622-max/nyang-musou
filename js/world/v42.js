/* ============================================================
 * 냥이 무쌍 · 11차 ?v=42 · CC0 건물 교체 + 정렬 + 세이브 보호
 *  - 100% CC0 팩(Quaternius · KayKit) 24종만 사용 (Zsky CC BY · 출처 미상 자산 제거)
 *  - 원본 텍스처 색을 정점 색(vertexColors)으로 굽고, 면 법선 기준 Box UV(트라이플래너)로
 *    파츠별 재질(벽·지붕·목재·천·유리·금속)을 통일 → 회색 벽돌/뒤죽박죽 색 제거
 *  - 깃발·천막·돛은 돌/기와가 아닌 천(패브릭) 질감·색으로 분리
 *  - 광장 건물 회전·간격 정렬(광장 중앙을 바라보게), 부지 회전 정렬
 *  - 세이브 보호: 저장 전 NaN/Infinity 검사, 로드 후 건물·물 속에 박힌 위치 안전 지점 이동
 *  - 미용실 털색 변경 시 꼬리(정점 색)·꼬리 끝까지 전신 동기화 (Y-33)
 *  - 공유 재질 복제로 다른 건물로 색이 번지지 않게 (Y-26), 얼굴/데칼/젤리 아웃라인 제외 (Y-29)
 *  - 금지: 검은 그림자·#000 테두리, !important 추가, MeshStandardMaterial/metalness/clearcoat 추가
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World || !THREE) return;
  const W = NH.World;
  const P = NH.Parts;

  const V42 = NH.V42 = {
    ready: false, loaded: 0, total: 0, applied: false,
    errors: [], unclassified: [], parts: {}, counts: {}, models: {}, cache: {},
    saveFix: null, furSyncs: 0
  };

  /* ============================================================
   * 0) CC0 팩 파일표 (전부 CC0 — Quaternius / KayKit)
   * ============================================================ */
  const PACK = {
    Building1_Large: 'models/quaternius-town/Building1_Large.glb',
    Building2_Large: 'models/quaternius-town/Building2_Large.glb',
    House1: 'models/quaternius-town/House1.glb',
    House2: 'models/quaternius-town/House2.glb',
    BoatWSail: 'models/quaternius-town/BoatWSail.glb',
    Sail_ship: 'models/quaternius-town/Sail_ship.glb',
    Dock_FirstAge: 'models/quaternius-rts/Dock_FirstAge.glb',
    Houses_SecondAge_1_Level3: 'models/quaternius-rts/Houses_SecondAge_1_Level3.glb',
    Houses_SecondAge_2_Level3: 'models/quaternius-rts/Houses_SecondAge_2_Level3.glb',
    Market_SecondAge_Level3: 'models/quaternius-rts/Market_SecondAge_Level3.glb',
    Mine: 'models/quaternius-rts/Mine.glb',
    Boat: 'models/quaternius-fish/Boat.glb',
    Dock_Long: 'models/quaternius-fish/Dock_Long.glb',
    Dock_Stairs: 'models/quaternius-fish/Dock_Stairs.glb',
    FishingRod_Lvl3: 'models/quaternius-fish/FishingRod_Lvl3.glb',
    Goldfish: 'models/quaternius-fish/Goldfish.glb',
    Clownfish: 'models/quaternius-fish/Clownfish.glb',
    Blobfish: 'models/quaternius-fish/Blobfish.glb',
    pan_A: 'models/kaykit-food/pan_A.gltf',
    stove_single: 'models/kaykit-food/stove_single.gltf',
    kitchencounter_straight_B: 'models/kaykit-food/kitchencounter_straight_B.gltf',
    table_round_A_small: 'models/kaykit-food/table_round_A_small.gltf',
    jar_D_large: 'models/kaykit-food/jar_D_large.gltf',
    crate_tomatoes: 'models/kaykit-food/crate_tomatoes.gltf'
  };
  V42.total = Object.keys(PACK).length;

  /* ============================================================
   * 1) 파츠 분류표 (Y-24 · 24종 전 재질 수동 확정 · 미분류 0건)
   *    name → { k: 파츠종류, tex: 표면 텍스처, uv: 타일 배율, c: 파스텔 색 }
   * ============================================================ */
  const ROOF = 'tex_roof_clean.png', WALL = 'tex_building_stucco.png', STONE = 'tex_stone_clean.png',
        WOOD = 'tex_wood_planks.png', CLOTH = 'tex_shop_awning.png';
  const PARTS = {
    /* --- Quaternius 공통 --- */
    Main:        { k: 'roof',  tex: ROOF,  uv: 1.4, c: '#d9795f' },
    DarkRed:     { k: 'roof',  tex: ROOF,  uv: 1.4, c: '#cd6f66' },
    DarkGrey:    { k: 'roof',  tex: ROOF,  uv: 1.4, c: '#b0a1bb' },
    Walls:       { k: 'wall',  tex: WALL,  uv: 1.1, c: '#f2e3c9' },
    Beige:       { k: 'wall',  tex: WALL,  uv: 1.1, c: '#f3e4c9' },
    Grey:        { k: 'wall',  tex: WALL,  uv: 1.1, c: '#e8dcc6' },
    White:       { k: 'wall',  tex: WALL,  uv: 1.1, c: '#fbf3e4' },
    LightYellow: { k: 'wall',  tex: WALL,  uv: 1.1, c: '#f4e6b9' },
    Stone:       { k: 'stone', tex: STONE, uv: 1.2, c: '#ded4bf' },
    Stone_Light: { k: 'stone', tex: STONE, uv: 1.2, c: '#ebe1cc' },
    GreyBlue:    { k: 'stone', tex: STONE, uv: 1.2, c: '#e1e8ec' },
    Wood:        { k: 'wood',  tex: WOOD,  uv: 1.3, c: '#c98f59' },
    Wood_Light:  { k: 'wood',  tex: WOOD,  uv: 1.3, c: '#e2bf8f' },
    LightWood:   { k: 'wood',  tex: WOOD,  uv: 1.3, c: '#e0bc8b' },
    DarkWood:    { k: 'wood',  tex: WOOD,  uv: 1.3, c: '#b3814f' },
    Brown:       { k: 'wood',  tex: WOOD,  uv: 1.3, c: '#c2905f' },
    Metal:       { k: 'metal', tex: null,  uv: 1,   c: '#c9cfda' },
    Metal_Light: { k: 'metal', tex: null,  uv: 1,   c: '#e2e7ee' },
    Steel:       { k: 'metal', tex: null,  uv: 1,   c: '#cfd7e2' },
    Gold:        { k: 'metal', tex: null,  uv: 1,   c: '#f5d189' },
    Green:       { k: 'plain', tex: null,  uv: 1,   c: '#a9d98f' },
    Yellow:      { k: 'plain', tex: null,  uv: 1,   c: '#f8e9ab' },
    Red:         { k: 'plain', tex: null,  uv: 1,   c: '#e9969f' },
    Black:       { k: 'plain', tex: null,  uv: 1,   c: '#6f6373' },
    String:      { k: 'cloth', tex: CLOTH, uv: 1.6, c: '#e8d5b6' },
    Sail:        { k: 'cloth', tex: CLOTH, uv: 1.0, c: '#fdf2de' },
    Fabric:      { k: 'cloth', tex: CLOTH, uv: 1.0, c: '#fdf2de' },
    LightBlue:   { k: 'glass', tex: null,  uv: 1,   c: '#d3e9f4' },
    /* --- 물고기·소품 (원본 색을 굽는다) --- */
    restaurant:   { k: 'bake', tex: null, uv: 1, c: null },
    Blobfish_Main:   { k: 'bake', tex: null, uv: 1, c: null },
    Blobfish_Light:  { k: 'bake', tex: null, uv: 1, c: null },
    Clownfish_Main:  { k: 'bake', tex: null, uv: 1, c: null },
    Clownfish_Dark:  { k: 'bake', tex: null, uv: 1, c: null },
    Clownfish_Light: { k: 'bake', tex: null, uv: 1, c: null },
    Goldfish_Main:   { k: 'bake', tex: null, uv: 1, c: null },
    Goldfish_Light:  { k: 'bake', tex: null, uv: 1, c: null },
    Goldfish_Fins:   { k: 'bake', tex: null, uv: 1, c: null },
    'Material.016':  { k: 'bake', tex: null, uv: 1, c: null },
    Eyes:            { k: 'eyes', tex: null, uv: 1, c: '#5a4a44' }
  };

  /* 이름이 표에 없을 때만 쓰는 안전 분류 (미분류는 경고 목록에 남긴다) */
  function classify(name){
    if (PARTS[name]) return PARTS[name];
    const n = String(name || '');
    let k = 'plain', tex = null, uv = 1, c = '#efe6d6';
    if (/roof|tile|shingle|thatch/i.test(n)){ k = 'roof'; tex = ROOF; uv = 1.4; c = '#e79380'; }
    else if (/flag|banner|cloth|sail|awning|fabric/i.test(n)){ k = 'cloth'; tex = CLOTH; uv = 1.2; c = '#fdf2de'; }
    else if (/glass|window/i.test(n)){ k = 'glass'; }
    else if (/metal|steel|iron|gold|silver/i.test(n)){ k = 'metal'; c = '#cdd3de'; }
    else if (/wood|plank|beam|door|log/i.test(n)){ k = 'wood'; tex = WOOD; uv = 1.3; c = '#d9a97a'; }
    else if (/stone|rock|brick|wall|plaster|beige|grey|gray|white/i.test(n)){ k = 'wall'; tex = WALL; uv = 1.1; c = '#f3e9d8'; }
    V42.unclassified.push(n);
    return { k, tex, uv, c };
  }

  /* ============================================================
   * 2) 색 — 파스텔 보정 1회만 (Y-25 이중 보정 금지)
   * ============================================================ */
  function pastel(color){
    const hsl = { h: 0, s: 0, l: 0 };
    color.getHSL(hsl);
    if (hsl.l < 0.06) return color.clone();                 /* 근검정은 유지 */
    let s = hsl.s < 0.08 ? 0.10 : Math.min(0.88, hsl.s * 1.1 + 0.03);
    let l = Math.min(0.94, hsl.l * 0.74 + 0.22);
    let h = hsl.s < 0.08 ? 0.10 : hsl.h;                    /* 무채색은 따뜻한 크림으로 */
    const out = new THREE.Color();
    out.setHSL(h, s, l);
    return out;
  }
  V42.pastel = pastel;

  /* ============================================================
   * 3) 텍스처 픽셀 샘플러 (원본 팔레트 텍스처 색을 정점 색으로 굽기)
   * ============================================================ */
  const _pixels = new WeakMap();
  function sampler(tex){
    if (!tex || !tex.image) return null;
    if (_pixels.has(tex)) return _pixels.get(tex);
    let s = null;
    try {
      const img = tex.image;
      const w = img.width || img.videoWidth || 0, h = img.height || img.videoHeight || 0;
      if (w && h && w < 4096 && h < 4096){
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0, w, h);
        s = { w, h, data: g.getImageData(0, 0, w, h).data };
      }
    } catch (e){ s = null; }
    _pixels.set(tex, s);
    return s;
  }
  function sampleUV(s, u, v, out){
    if (!s) return false;
    let x = Math.floor(((u % 1) + 1) % 1 * s.w) % s.w;
    let y = Math.floor((1 - ((v % 1) + 1) % 1) * s.h) % s.h;
    const i = (y * s.w + x) * 4;
    out.setRGB(s.data[i] / 255, s.data[i + 1] / 255, s.data[i + 2] / 255);
    return true;
  }

  /* ============================================================
   * 4) 면 법선 기준 Box UV (트라이플래너 투영 · 셰이더 없이 지오메트리에 직접)
   * ============================================================ */
  function boxUV(geo, scale){
    const pos = geo.attributes.position;
    if (!pos) return;
    const n = pos.count;
    const uv = new Float32Array(n * 2);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ab = new THREE.Vector3(), ac = new THREE.Vector3(), nr = new THREE.Vector3();
    for (let i = 0; i + 2 < n; i += 3){
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
      ab.subVectors(b, a); ac.subVectors(c, a);
      nr.crossVectors(ab, ac);
      const ax = Math.abs(nr.x), ay = Math.abs(nr.y), az = Math.abs(nr.z);
      for (let k = 0; k < 3; k++){
        const j = i + k;
        const x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
        let u, v;
        if (ax >= ay && ax >= az){ u = z; v = y; }
        else if (ay >= ax && ay >= az){ u = x; v = z; }
        else { u = x; v = y; }
        uv[j * 2] = u / scale;
        uv[j * 2 + 1] = v / scale;
      }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }

  /* ============================================================
   * 5) 파츠 공용 재질 (텍스처별 1개 · 서로 다른 건물이 같은 재질을 써도 색은 정점 색)
   * ============================================================ */
  function partMat(cls){
    const key = cls.k + '|' + (cls.tex || 'none');
    if (V42.cache[key]) return V42.cache[key];
    const opt = { vertexColors: true, gradientMap: P.gradientMap() };
    if (cls.tex) opt.map = NH.V38 && NH.V38.tex ? NH.V38.tex(cls.tex, true) : null;
    const m = new THREE.MeshToonMaterial(opt);
    if (cls.k === 'glass'){
      m.transparent = true; m.opacity = 0.76; m.depthWrite = false;
      m.emissive = new THREE.Color('#bfe9f7'); m.emissiveIntensity = 0.10;
    }
    m.userData.v42part = cls.k;
    V42.cache[key] = m;
    return m;
  }

  /* ============================================================
   * 6) 모델 준비 — 정점 색 굽기 + Box UV + 파츠 재질 + 바닥/중심 정렬
   * ============================================================ */
  function bakeModel(src, cfg){
    cfg = cfg || {};
    const g = src.scene.clone(true);
    g.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      const nm = (mat && mat.name) || '';
      const cls = classify(nm);
      let geo = o.geometry;
      if (geo.index) geo = geo.toNonIndexed();
      if (!geo.attributes.normal) geo.computeVertexNormals();
      /* 원본 UV 로 팔레트 텍스처 색을 정점 색으로 굽는다 */
      const uvOld = geo.attributes.uv;
      const pix = sampler(mat && mat.map);
      const baseColor = (mat && mat.color) ? mat.color.clone() : new THREE.Color(0xffffff);
      const cnt = geo.attributes.position.count;
      const col = new Float32Array(cnt * 3);
      const sampled = new THREE.Color();
      const tint = cls.c ? new THREE.Color(cls.c) : null;
      const tmp = new THREE.Color();
      for (let i = 0; i < cnt; i++){
        tmp.copy(baseColor);
        if (pix && uvOld){
          if (sampleUV(pix, uvOld.getX(i), uvOld.getY(i), sampled)) tmp.multiply(sampled);
        }
        let out;
        if (cls.k === 'bake'){
          out = pastel(tmp);
          /* 아주 어두운 색(눈 등)은 살짝만 들어올린다 */
          const l = out.getHSL({ h: 0, s: 0, l: 0 }).l;
          if (l < 0.09) out.lerp(new THREE.Color('#4a3b34'), 0.35);
        } else if (cls.k === 'eyes'){
          out = new THREE.Color(cls.c);
        } else {
          /* 파츠 대표색 × 원본 밝기 편차 → 통일된 팔레트 유지 */
          const hsl = tmp.getHSL({ h: 0, s: 0, l: 0 });
          const f = Math.max(0.78, Math.min(1.04, 0.78 + hsl.l * 0.50));
          out = tint.clone().multiplyScalar(f);
        }
        col[i * 3] = out.r; col[i * 3 + 1] = out.g; col[i * 3 + 2] = out.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      boxUV(geo, cls.uv || 1);
      o.geometry = geo;
      o.material = partMat(cls);
      o.castShadow = false;      /* 모바일 그림자 패스 절감 (접지 그림자로 대체) */
      o.receiveShadow = false;
      o.userData.v42model = cfg.name || '';
    });
    /* 높이 정규화 + 바닥·중심 정렬 (Y-27) */
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g);
    const size = box.getSize(new THREE.Vector3());
    let s = (cfg.height || 5) / (size.y || 1);
    /* ?v=42: 바닥 면적 상한 — 광장 고리(r≈19)에서 옆 건물과 겹치지 않게 (Y-23) */
    if (cfg.foot){
      const wide = Math.max(size.x, size.z) || 1;
      s = Math.min(s, cfg.foot / wide);
    }
    g.scale.setScalar(s);
    g.updateMatrixWorld(true);
    let b2 = new THREE.Box3().setFromObject(g);
    /* 실제 배치 후 크기로 한 번 더 확인 (자식 지연 갱신 대비) */
    if (cfg.foot){
      const sz = b2.getSize(new THREE.Vector3());
      const wide2 = Math.max(sz.x, sz.z);
      if (wide2 > cfg.foot * 1.02){
        g.scale.multiplyScalar(cfg.foot / wide2);
        g.updateMatrixWorld(true);
        b2 = new THREE.Box3().setFromObject(g);
      }
    }
    g.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
    const wrap = new THREE.Group();
    wrap.add(g);
    wrap.userData.v42cc0 = cfg.name || '';
    /* 외곽선(#8a5a3b 셸) — 얼굴/데칼/젤리 제외 태그는 addShell 안에서 걸러진다 */
    if (cfg.outline !== false && NH.V38 && NH.V38.addShell) NH.V38.addShell(wrap, cfg.outlineWidth || 0.028, null, 0.6);
    return wrap;
  }
  V42.bakeModel = bakeModel;

  /* ============================================================
   * 7) 배치 — 마을 건물 5동을 CC0 모델로 교체
   * ============================================================ */
  const grp = () => W.overworldGroup || W.scene;
  const gy = (x, z) => W.getGroundHeight(x, z);

  V42.hidden = V42.hidden || {};
  function hideLegacy(id, x, z){
    let n = 0;
    V42.hidden[id] = true;
    const rec = W.buildings && W.buildings[id];
    if (rec && rec.mesh){
      rec.mesh.traverse(o => { if (o.visible){ o.visible = false; n++; } });
      rec.mesh.visible = false;
    }
    /* ?v=42: 월드 레지스트리에 안 잡히는 구버전 절차 건물도 userData.building 태그로 찾아 숨긴다 */
    const old = [];
    W.scene.traverse(o => {
      if (!o.userData || o.userData.building !== id) return;
      if (o.userData.v42cc0) return;
      old.push(o);
    });
    for (const o of old){
      o.traverse(c => { if (c.visible) { c.visible = false; n++; } });
      o.visible = false;
    }
    /* v38 GLB 스왑(구 Zsky 건물)과 그 잔여물 — 해당 좌표 근처만 */
    const kill = [];
    W.scene.traverse(o => {
      if (!o.position) return;
      const d = Math.hypot(o.position.x - x, o.position.z - z);
      if (d > 1.2) return;
      if (o.userData && (o.userData.v38swap || o.userData.v38model)) kill.push(o);
    });
    for (const o of kill){ o.visible = false; n++; }
    /* ?v=42: 지붕 위에 떠 있던 잔여물(굴뚝 화분·연기) — 새 건물에는 굴뚝이 없으니 함께 정리 */
    const float = [];
    W.scene.traverse(o => {
      if (!o.isGroup && !o.isMesh) return;
      if (!o.position || o.parent !== (W.overworldGroup || W.scene)) return;
      if (o.userData && (o.userData.v42cc0 || o.userData.v42label)) return;
      if (Math.hypot(o.position.x - x, o.position.z - z) > 3.6) return;
      if (o.position.y < 3.0) return;
      let mc = 0;
      o.traverse(c => { if (c.isMesh) mc++; });
      if (mc <= 10) float.push(o);
    });
    for (const o of float){ o.traverse(c => { c.visible = false; }); o.visible = false; n++; }

    const n11 = NH.Nyang911 && NH.Nyang911.builds && NH.Nyang911.builds[id];
    if (n11 && n11.group){
      n11.group.traverse(o => { o.visible = false; });
      n11.group.visible = false;
      n++;
    }
    return n;
  }
  V42.hideLegacy = hideLegacy;

  function placeOne(cfg){
    const model = V42.models[cfg.model];
    if (!model){ V42.errors.push('missing ' + cfg.model); return null; }
    const wrap = bakeModel(model, { name: cfg.model, height: cfg.height, foot: cfg.foot, outlineWidth: cfg.outline || 0.028 });
    const x = cfg.x, z = cfg.z;
    wrap.position.set(x, gy(x, z), z);
    /* 광장 중앙을 바라보게 (정면 +Z) */
    wrap.rotation.y = Math.atan2(-x, -z) + (cfg.turn || 0);
    grp().add(wrap);
    V42.counts[cfg.id || cfg.model] = (V42.counts[cfg.id || cfg.model] || 0) + 1;
    return wrap;
  }
  V42.placeOne = placeOne;

  function placeVillage(){
    const B = W.buildings || {};
    const N11 = (NH.Nyang911 && NH.Nyang911.builds) || {};
    const plan = [
      /* 대장간 — 큰 작업장(2층) */
      { id: 'forge',    model: 'Houses_SecondAge_1_Level3', height: 5.4, foot: 8.0, rec: B.forge,    r: 3.8 },
      /* 상점 — 시장 노점 건물 */
      { id: 'warehouse', model: 'Market_SecondAge_Level3', height: 4.0, foot: 9.0, rec: B.warehouse, r: 4.0 },
      /* 빵집 */
      { id: 'bakery',   model: 'Building1_Large',        height: 5.2, foot: 8.4, rec: N11.bakery, r: 3.4 },
      /* 우체국 */
      { id: 'post',     model: 'House1',                 height: 4.4, foot: 6.6, rec: N11.post,   r: 3.0 },
      /* 잡화점 */
      { id: 'store',    model: 'Houses_SecondAge_2_Level3', height: 4.8, foot: 7.4, rec: N11.store,  r: 3.2 }
    ];
    for (const p of plan){
      const rec = p.rec;
      if (!rec) continue;
      const x = rec.x, z = rec.z;
      hideLegacy(p.id, x, z);
      const w = placeOne({ id: p.id, model: p.model, height: p.height, foot: p.foot, x: x, z: z });
      if (!w) continue;
      p.wrap = w;
      /* 문 앞 상호작용 지점을 새 건물 정면에 다시 등록 */
      try {
        const front = 3.0;
        const fx = x + Math.sin(w.rotation.y) * front, fz = z + Math.cos(w.rotation.y) * front;
        if (p.id === 'forge' && W.town && W.town.forge){ W.town.forge.x = fx; W.town.forge.z = fz; }
        if (p.id === 'warehouse' && W.town && W.town.delivery){ W.town.delivery.x = fx; W.town.delivery.z = fz; }
        if (N11[p.id]){ N11[p.id].front = { x: fx, z: fz }; }
      } catch (e){}
      /* 충돌 반경을 새 건물 크기에 맞춘다 (Y-23) */
      const obs = (W.obstacles || []).find(o => o.type === 'circle' && Math.hypot(o.x - x, o.z - z) < 0.4);
      if (obs) obs.r = p.r;
      else W.obstacles.push({ type: 'circle', x: x, z: z, r: p.r });
    }
    V42.forge = (plan[0] && plan[0].wrap) || null;

    /* 대장간 앞 화로·가마 (구 Anvil/Cauldron 대체 — KayKit 주방 소품) */
    const f = B.forge;
    if (f){
      const front = (d) => ({ x: f.x + Math.sin(f.rot) * d, z: f.z + Math.cos(f.rot) * d });
      const put = (key, h, off, rot, label) => {
        const m = V42.models[key]; if (!m) return null;
        const o = bakeModel(m, { name: key, height: h, outlineWidth: 0.016 });
        const p = front(3.4);
        const px = p.x + Math.cos(f.rot) * off, pz = p.z - Math.sin(f.rot) * off;
        o.position.set(px, gy(px, pz), pz);
        o.rotation.y = f.rot + (rot || 0);
        grp().add(o); V42.counts[label || key] = 1;
        return o;
      };
      put('stove_single', 1.0, 1.7, 0.4, 'forgeStove');
      put('jar_D_large', 0.85, -1.6, -0.3, 'forgeJar');
    }

    /* 빵집 앞 진열 (구 Cake/Donut/Cupcake/Bread/Pie 대체 — KayKit food) */
    const bk = N11.bakery;
    if (bk){
      const g = new THREE.Group();
      const p = { x: bk.x + Math.sin(bk.rot) * 3.1, z: bk.z + Math.cos(bk.rot) * 3.1 };
      const items = [['table_round_A_small', 0.9, 0], ['crate_tomatoes', 0.55, -1.1], ['jar_D_large', 0.7, 1.1], ['pan_A', 0.28, 0.7]];
      items.forEach(([k, h, off]) => {
        const m = V42.models[k]; if (!m) return;
        const o = bakeModel(m, { name: k, height: h, outlineWidth: 0.014 });
        const px = p.x + Math.cos(bk.rot) * off, pz = p.z - Math.sin(bk.rot) * off;
        o.position.set(px, gy(px, pz), pz);
        o.rotation.y = bk.rot + off * 0.3;
        g.add(o);
      });
      grp().add(g);
      V42.counts.bakeryGoods = 1;
    }
  }

  /* ============================================================
   * 8) 정렬 — 부지·광장 소품을 광장 중앙으로 회전 (회전 뒤죽박죽 해소)
   * ============================================================ */
  function alignPads(){
    let n = 0;
    const root = grp();
    root.traverse(o => {
      if (!o.isGroup && !o.isMesh) return;
      const nm = o.name || '';
      if (nm.indexOf('v39plotGhost') === 0){
        const p = o.position;
        if (Math.hypot(p.x, p.z) > 1.5){
          o.rotation.y = Math.atan2(-p.x, -p.z);
          n++;
        }
      }
    });
    /* 건설 부지 판(발판)도 같은 방향으로 */
    for (const pad of ((NH.V39Plot && NH.V39Plot.pads) || [])){
      if (pad && pad.mesh && Math.hypot(pad.x, pad.z) > 1.5){
        pad.mesh.rotation.y = Math.atan2(-pad.x, -pad.z);
        n++;
      }
    }
    V42.counts.alignedPads = n;
    return n;
  }

  /* ============================================================
   * 9) 천(패브릭) 재질 분리 — 깃발·천막·돛 (Y-24 · #54564)
   * ============================================================ */
  V42.fabric = function(color, scale){
    const key = 'cloth|' + (color || '#fdf2de');
    if (V42.cache[key]) return V42.cache[key];
    const m = new THREE.MeshToonMaterial({
      color: new THREE.Color(color || '#fdf2de'),
      gradientMap: P.gradientMap(),
      map: NH.V38 && NH.V38.tex ? NH.V38.tex(CLOTH, true) : null
    });
    if (m.map){
      if (m.map.repeat) m.map.repeat.set(2, 2);
    }
    m.userData.v42part = 'cloth';
    V42.cache[key] = m;
    return m;
  };

  /* ============================================================
   * 10) 바다·무인도 CC0 소품 (Quaternius — 배·부두·물고기)
   * ============================================================ */
  function placeSeaProps(){
    const B = W.beach, I = W.island;
    const put = (key, x, z, h, rot, yOff, label) => {
      const m = V42.models[key]; if (!m) return null;
      const o = bakeModel(m, { name: key, height: h, outlineWidth: 0.02 });
      const baseY = (yOff == null) ? gy(x, z) : B.waterY + yOff;
      o.position.set(x, baseY, z);
      o.rotation.y = rot || 0;
      grp().add(o);
      V42.counts[label || key] = 1;
      return o;
    };
    /* 해안 부두 */
    put('Dock_Long', -44.2, -12.4, 0.5, Math.PI / 2, 0.24, 'dockLong');
    put('Dock_Stairs', -42.6, -3.2, 0.9, Math.PI / 2, 0.30, 'dockStairs');
    /* 무인도 돌부두 */
    put('Dock_FirstAge', I.x + 4.2, I.z, 0.8, -Math.PI / 2, -0.05, 'islandDock');
    /* 배 3척 (물 위) */
    put('Sail_ship', -68.0, -24.0, 6.4, 0.9, -0.30, 'sailShip');
    put('BoatWSail', -63.0, 8.0, 4.2, 2.1, -0.28, 'boatWSail');
    put('Boat', -47.6, -19.6, 0.9, 1.3, -0.22, 'boat');
    /* 낚싯대 (부두 끝) */
    put('FishingRod_Lvl3', -46.4, -12.4, 1.5, 0.6, 0.42, 'fishingRod');
    /* 물고기 3종 (물속 · 천천히 도는 장식) */
    const fish = [['Goldfish', -48.4, -6.2, 0.62], ['Clownfish', -50.2, -13.4, 0.52], ['Blobfish', -52.0, 1.4, 0.66]];
    V42.fish = [];
    for (const [k, x, z, h] of fish){
      const m = V42.models[k]; if (!m) continue;
      const o = bakeModel(m, { name: k, height: h, outlineWidth: 0.012 });
      o.position.set(x, B.waterY - 0.22, z);
      o.userData.v42fish = { baseY: B.waterY - 0.22, ph: Math.random() * 6.28, r: 1.1 };
      grp().add(o);
      V42.fish.push(o);
      V42.counts[k] = 1;
    }
  }

  /* ============================================================
   * 11) 잔디 위 흰 발광점 · 2개짜리 횃불 과발광 정리 (v42-3)
   * ============================================================ */
  function tidyGlow(){
    let dots = 0, torches = 0;
    const root = grp();
    const kill = [];
    root.traverse(o => {
      if (!o.isMesh && !o.isSprite) return;
      const m = o.material;
      if (!m || Array.isArray(m)) return;
      const isGlow = m.isMeshBasicMaterial && m.transparent && (m.blending === THREE.AdditiveBlending || /glow|halo|spark|dot/i.test(m.name || ''));
      if (!isGlow) return;
      /* 작은 흰 발광 알갱이(지면 위 잔디) — 반경 0.35 이하 + 가산 혼합 */
      try {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const r = o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 9;
        if (r <= 0.35 && o.position.y < 1.2) kill.push(o);
      } catch (e){}
    });
    for (const o of kill){ o.visible = false; dots++; }
    /* 횃불: 광장 앞 2개짜리 = 과발광 글로우 스프라이트 밝기 절반 */
    root.traverse(o => {
      if (!o.userData || !o.userData.lamp) return;
      const p = o.position;
      if (Math.hypot(p.x, p.z) > 9) return;
      o.traverse(c => {
        const m = c.material;
        if (!m || Array.isArray(m)) return;
        if (m.emissiveIntensity != null && m.emissiveIntensity > 0.45){ m.emissiveIntensity = 0.30; torches++; }
      });
    });
    V42.counts.glowDots = dots;
    V42.counts.torchDims = torches;
  }

  /* ============================================================
   * 12) 나무 스무딩 — 각진 로우폴리 면을 mergeVertices + computeVertexNormals
   * ============================================================ */
  function smoothTree(node){
    let n = 0;
    node.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry;
      if (!g.attributes || !g.attributes.position) return;
      if (o.userData.v42smooth) return;
      o.userData.v42smooth = 1;
      try {
        const src = g.index ? g.toNonIndexed() : g;
        const pos = src.attributes.position;
        const map = new Map();
        const welded = [];
        const idx = [];
        const v = new THREE.Vector3();
        const key = (x, y, z) => (Math.round(x * 1000) + '_' + Math.round(y * 1000) + '_' + Math.round(z * 1000));
        for (let i = 0; i < pos.count; i++){
          v.fromBufferAttribute(pos, i);
          const k = key(v.x, v.y, v.z);
          let j = map.get(k);
          if (j == null){ j = welded.length / 3; map.set(k, j); welded.push(v.x, v.y, v.z); }
          idx.push(j);
        }
        if (idx.length < 3) return;
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.Float32BufferAttribute(welded, 3));
        out.setIndex(idx);
        /* UV·정점 색은 각 용접 정점이 처음 나온 값을 그대로 물려준다 (텍스처 유지) */
        const first = [];
        for (let i = 0; i < idx.length; i++) if (first[idx[i]] == null) first[idx[i]] = i;
        const srcUV = src.attributes.uv, srcCol = src.attributes.color;
        if (srcUV){
          const u = new Float32Array(welded.length / 3 * 2);
          for (let j = 0; j < first.length; j++){
            const f = first[j] == null ? 0 : first[j];
            u[j * 2] = srcUV.getX(f); u[j * 2 + 1] = srcUV.getY(f);
          }
          out.setAttribute('uv', new THREE.BufferAttribute(u, 2));
        }
        if (srcCol){
          const c = new Float32Array(welded.length / 3 * 3);
          for (let j = 0; j < first.length; j++){
            const f = first[j] == null ? 0 : first[j];
            c[j * 3] = srcCol.getX(f); c[j * 3 + 1] = srcCol.getY(f); c[j * 3 + 2] = srcCol.getZ(f);
          }
          out.setAttribute('color', new THREE.BufferAttribute(c, 3));
        }
        out.computeVertexNormals();
        o.geometry = out;
        n++;
      } catch (e){}
    });
    return n;
  }
  V42.smoothTree = smoothTree;

  /* ============================================================
   * 13) 세이브 보호 (Y-11 · Y-12 · Y-14)
   * ============================================================ */
  function finite(n, fb){ return (typeof n === 'number' && isFinite(n)) ? n : (fb || 0); }
  function sanitize(obj, depth){
    if (!obj || typeof obj !== 'object' || depth > 6) return obj;
    for (const k in obj){
      const v = obj[k];
      if (typeof v === 'number'){
        if (!isFinite(v)) obj[k] = 0;
        else if (k === 'gold' || k === 'gems' || k === 'level') obj[k] = Math.max(0, Math.min(1e9, v));
      } else if (v && typeof v === 'object') sanitize(v, depth + 1);
    }
    return obj;
  }
  function installSaveGuard(){
    if (NH.Save && NH.Save.write && !NH.Save._v42guard){
      NH.Save._v42guard = true;
      const orig = NH.Save.write.bind(NH.Save);
      NH.Save.write = function(obj, reason){
        try { sanitize(obj, 0); } catch (e){}
        let ok = false;
        try { ok = orig(obj, reason); } catch (e){ V42.errors.push('save:' + e.message); }
        if (!ok && !NH.Save.isSecondary()){
          try { NH.UI && NH.UI.toast && NH.UI.toast('저장 공간이 부족해 저장하지 못했어요', 'warn'); } catch (e){}
        }
        return ok;
      };
    }
  }
  /* 로드 직후: 건물·물·월드 밖에 박힌 플레이어/NPC를 안전 지점으로 */
  function safePlace(){
    let moved = 0;
    const inside = (x, z) => {
      if (!isFinite(x) || !isFinite(z)) return true;
      if (x < W.bounds.minX + 2 || x > W.bounds.maxX - 2 || z < W.bounds.minZ + 2 || z > W.bounds.maxZ - 2) return true;
      try { if (W.blockedAt && W.blockedAt(x, z, 0.45)) return true; } catch (e){}
      try { if (W.getGroundHeight(x, z) < W.beach.waterY + 0.05) return true; } catch (e){}
      return false;
    };
    const nearest = (x, z) => {
      for (let r = 1.5; r <= 22; r += 1.5){
        for (let i = 0; i < 12; i++){
          const a = (i / 12) * Math.PI * 2;
          const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
          if (!inside(nx, nz)) return { x: nx, z: nz };
        }
      }
      return { x: 0, z: 2.5 };
    };
    const H = NH.Hero;
    if (H && H.pos){
      if (inside(H.pos.x, H.pos.z)){
        const p = nearest(isFinite(H.pos.x) ? H.pos.x : 0, isFinite(H.pos.z) ? H.pos.z : 0);
        H.pos.set(p.x, W.getGroundHeight(p.x, p.z), p.z);
        if (H.rig && H.rig.root) H.rig.root.position.copy(H.pos);
        moved++;
      }
      if (!isFinite(H.pos.y)) H.pos.y = W.getGroundHeight(H.pos.x, H.pos.z);
    }
    for (const n of (W.npcs || [])){
      const g = n.group || (n.rig && n.rig.group);
      if (!g) continue;
      if (inside(g.position.x, g.position.z)){
        const p = nearest(g.position.x, g.position.z);
        g.position.set(p.x, W.getGroundHeight(p.x, p.z), p.z);
        moved++;
      }
    }
    V42.saveFix = { moved: moved };
    return moved;
  }
  V42.safePlace = safePlace;

  /* ============================================================
   * 14) 미용실 털색 → 꼬리(정점 색)·꼬리 끝 전신 동기화 (Y-33)
   * ============================================================ */
  function syncFur(model){
    if (!model || !model.skinParts) return 0;
    const M = model.skinParts.M || {};
    const fur = (M.fur && M.fur.color) ? M.fur.color.clone() : new THREE.Color('#FFF3E2');
    const stripe = (M.stripe && M.stripe.color) ? M.stripe.color.clone() : new THREE.Color('#EFC083');
    let n = 0;
    const root = (model.rig && model.rig.root) || model.group || (model.isObject3D ? model : null);
    if (!root || !root.traverse) return 0;
    root.traverse(o => {
      if (!o.isMesh) return;
      const ud = o.userData || {};
      if (ud.v42tail && o.geometry && o.geometry.attributes.color){
        const u = ud.v42tail;
        const attr = o.geometry.attributes.color;
        const tip = new THREE.Color('#FFFAF0');
        for (let i = 0; i < attr.count; i++){
          const t = u[i] == null ? 0 : u[i];
          let c;
          if (t > 0.86) c = tip;
          else if (t < 0.10) c = fur;
          else c = (Math.floor(t * 7) % 2 === 0) ? stripe : fur;
          attr.setXYZ(i, c.r, c.g, c.b);
        }
        attr.needsUpdate = true;
        n++;
      } else if (ud.v42tailTip && o.material && o.material.color){
        o.material.color.copy(new THREE.Color('#FFFAF0').lerp(fur, 0.25));
        n++;
      }
    });
    V42.furSyncs += n;
    return n;
  }
  V42.syncFur = syncFur;

  /* ============================================================
   * 15) 로드·적용 순서
   * ============================================================ */
  function loadAll(cb){
    const keys = Object.keys(PACK);
    let left = keys.length;
    if (!THREE.GLTFLoader){ V42.errors.push('no GLTFLoader'); cb && cb(); return; }
    const done = () => {
      if (--left > 0) return;
      V42.loaded = Object.keys(V42.models).length;
      V42.ready = true;
      try { cb && cb(); } catch (e){ V42.errors.push('cb:' + e.message); }
    };
    for (const k of keys){
      const loader = new THREE.GLTFLoader();
      try {
        loader.load(PACK[k], (g) => { V42.models[k] = g; done(); }, undefined, (err) => {
          V42.errors.push(k + ':' + (err && err.message ? err.message : 'load fail'));
          done();
        });
      } catch (e){ V42.errors.push(k + ':throw'); done(); }
    }
  }

  /* 채집 나무(사과나무·일반 나무) 각진 로우폴리 면 → mergeVertices + computeVertexNormals 스무딩 */
  function smoothTrees(){
    let n = 0, trees = 0;
    const list = (W.nodes || []).concat(W.trees || []);
    for (const t of list){
      const g = t && (t.group || t.mesh || t);
      if (!g || !g.traverse) continue;
      const type = (g.userData && g.userData.type) || '';
      if (type !== 'apple' && type !== 'tree') continue;
      n += smoothTree(g);
      trees++;
    }
    V42.counts.smoothTrees = trees;
    V42.counts.smoothMeshes = n;
    return n;
  }

  function apply(){
    if (V42.applied) return;
    V42.applied = true;
    try { smoothTrees(); } catch (e){ V42.errors.push('trees:' + e.message); }
    try { placeVillage(); } catch (e){ V42.errors.push('village:' + e.message); }
    try { placeSeaProps(); } catch (e){ V42.errors.push('sea:' + e.message); }
    try { tidyGlow(); } catch (e){ V42.errors.push('glow:' + e.message); }
    try { alignPads(); } catch (e){ V42.errors.push('align:' + e.message); }
  }
  V42.apply = apply;

  /* ?v=42: 건설 완공·새로고침으로 구버전 건물이 다시 붙으면 다시 숨긴다 */
  let hideTries = 0;
  const keepHidden = setInterval(() => {
    hideTries++;
    if (!V42.applied){ if (hideTries > 300) clearInterval(keepHidden); return; }
    for (const id in V42.hidden){
      W.scene.traverse(o => {
        if (!o.userData || o.userData.building !== id || o.userData.v42cc0) return;
        if (o.visible){ o.traverse(c => { c.visible = false; }); o.visible = false; }
      });
    }
    if (hideTries > 200) clearInterval(keepHidden);
  }, 1200);
  try { if (keepHidden.unref) keepHidden.unref(); } catch (e){}

  /* 부팅: 월드가 준비되면 로드 → 배치 */
  let bootTries = 0;
  const boot = setInterval(() => {
    bootTries++;
    if (NH.V38 && NH.V38.ready && NH.Nyang911 && NH.Nyang911.builds){
      clearInterval(boot);
      loadAll(() => { try { apply(); } catch (e){ V42.errors.push('apply:' + e.message); } });
    }
    if (bootTries > 120) clearInterval(boot);
  }, 300);

  /* 물고기 살랑임 */
  const tick = setInterval(() => {
    if (!V42.fish || !V42.fish.length) return;
    const t = performance.now() * 0.001;
    for (const f of V42.fish){
      const d = f.userData.v42fish;
      if (!d) continue;
      f.position.y = d.baseY + Math.sin(t * 0.9 + d.ph) * 0.07;
      f.rotation.y += 0.0035;
    }
  }, 60);
  try { if (tick.unref) tick.unref(); } catch (e){}

  /* 세이브 가드 + 위치 보호 */
  installSaveGuard();
  let stTries = 0;
  const st = setInterval(() => {
    stTries++;
    if (NH.Game && NH.Game.started){
      clearInterval(st);
      setTimeout(() => { try { safePlace(); } catch (e){} }, 1200);
      setTimeout(() => { try { safePlace(); } catch (e){} }, 5000);
    }
    if (stTries > 200) clearInterval(st);
  }, 300);

  /* 미용실 털색 동기화 훅 (p935.applySkin 뒤에 이어서 실행) */
  if (NH.P935 && NH.P935.applySkin && !NH.P935._v42fur){
    NH.P935._v42fur = true;
    const origSkin = NH.P935.applySkin.bind(NH.P935);
    NH.P935.applySkin = function(model){
      const r = origSkin(model);
      try { syncFur(model); } catch (e){}
      return r;
    };
  }
})();
