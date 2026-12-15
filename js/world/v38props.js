/* ============================================================
 * 냥이 무쌍 · 11차 배치 G (?v=38) · 신규 입체 프롭 10종
 *  1) 소원 우물 (민트 지붕 · 접근 소원 버프/골드)
 *  2) 이정표 & 퀘스트 게시판
 *  3) 나무 벤치 & 파스텔 정자 (휴식 회복)
 *  4) 오크통 & 원목 보급 상자 (공격으로 부수면 골드/사탕)
 *  5) 무기·방패 거치대 (대장장이 앞)
 *  6) 탐험 텐트 & 모닥불 솥 (2·3구역 중간 캠프)
 *  7) 고양이 수호 석상 & 룬 오벨리스크 (4·5구역 입구)
 *  8) 상인 목재 수레 (상점 앞)
 *  9) 아치형 원목 다리 (들판 시냇물)
 * 10) 마법 책장 & 물약 선반 (마법 상점 앞)
 *  - 파스텔 7단계 툰 + 트라이플래너 텍스처 + 공유 외곽선 셰이더 규격
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World || !NH.Props || !NH.V38) return;
  const W = NH.World;
  const P = NH.Parts;
  const V = NH.V38;
  const tri = (file, tint, scale, bump) => V.triplanar(file, { tint: tint, scale: scale, bump: bump });
  const toon = V.toon;

  /* ---------- 프롭 전용 재질 (질감·입체도 분리 규격) ----------
   *  나무 bumpScale .32 · roughness .76 / 석재 bump .27 · roughness .91
   *  기와 bump .26 · roughness .56 / 천 bump .16 · roughness .88
   *  금속 metalness .6 · roughness .3 / 유리 opacity .82 · roughness .15  */
  const _mcache = {};
  function freshTex(file, repeat, linear){
    const t = new THREE.TextureLoader().load('assets/' + file, (tx) => { tx.needsUpdate = true; });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.repeat.set(repeat, repeat);
    if ('colorSpace' in t) t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    else t.encoding = linear ? THREE.LinearEncoding : THREE.sRGBEncoding;
    return t;
  }
  function craft(file, o){
    o = o || {};
    const rep = o.repeat || 1;
    const key = file + '|' + (o.tint || '#fff') + '|' + rep + '|' + (o.bump || 0) + '|' + (o.roughness || 0) + '|' + (o.metalness || 0) + '|' + (o.opacity || 1) + '|' + (o.side || 0) + '|' + (o.clearcoat || 0);
    if (_mcache[key]) return _mcache[key];
    const map = freshTex(file, rep, false);
    const bump = freshTex(file, rep, true);
    const usePhys = !!o.clearcoat;
    const params = {
      color: new THREE.Color(o.tint || '#ffffff'),
      map: map, bumpMap: bump, bumpScale: o.bump == null ? 0.26 : o.bump,
      roughness: o.roughness == null ? 0.9 : o.roughness,
      metalness: o.metalness == null ? 0 : o.metalness,
      side: o.side == null ? THREE.FrontSide : o.side
    };
    if (usePhys){ params.clearcoat = o.clearcoat; params.clearcoatRoughness = o.clearcoatRoughness == null ? 0.16 : o.clearcoatRoughness; }
    const m = usePhys ? new THREE.MeshPhysicalMaterial(params) : new THREE.MeshStandardMaterial(params);
    if ('envMapIntensity' in m) m.envMapIntensity = 0.5;
    if (o.opacity != null && o.opacity < 1){ m.transparent = true; m.opacity = o.opacity; }
    if (o.emissive){ m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emissiveIntensity == null ? 0.3 : o.emissiveIntensity; }
    _mcache[key] = m;
    return m;
  }
  const wood = (tint, rep) => craft('tex_wood_planks.png', { tint: tint || '#ffe8cc', bump: 0.38, roughness: 0.76, repeat: rep || 1.4 });
  const logWood = (tint, rep) => craft('tex_tree_bark.png', { tint: tint || '#c8a27a', bump: 0.38, roughness: 0.78, repeat: rep || 1.6 });
  const stone = (tint, rep, bump) => craft('tex_stone_clean.png', { tint: tint || '#f3e7d4', bump: bump == null ? 0.34 : bump, roughness: 0.91, repeat: rep || 1.2 });
  const dungeon = (tint, rep) => craft('tex_dungeon_stone.png', { tint: tint || '#e9e2f2', bump: 0.42, roughness: 0.9, repeat: rep || 1.4 });
  const cliff = (tint, rep) => craft('tex_cliff_rock.png', { tint: tint || '#dcd3c4', bump: 0.28, roughness: 0.9, repeat: rep || 1 });
  /* 11차 H(?v=39): 기와 유리반사(clearcoat) 삭제 — 무광 파스텔 기와만 */
  const roof = (tint, rep) => craft('tex_roof_clean.png', { tint: tint || '#a6dfd0', bump: 0.26, roughness: 0.62, repeat: rep || 1.6 });
  const cloth = (tint, rep) => craft('tex_shop_awning.png', { tint: tint || '#fff0d6', bump: 0.16, roughness: 0.93, repeat: rep || 1.5, side: THREE.DoubleSide });
  const metal = (color, m, r) => { const mm = new THREE.MeshStandardMaterial({ color: new THREE.Color(color || '#cfd8e6'), metalness: m == null ? 0.6 : m, roughness: r == null ? 0.3 : r }); mm.envMapIntensity = 0.5; return mm; };
  const glass = (color) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color || '#bfe9f7'), transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.1, emissive: new THREE.Color(color || '#bfe9f7'), emissiveIntensity: 0.12 });

  NH.V38Props = { groups: {}, counts: {}, spots: {}, build: null };
  const G = NH.V38Props;
  const grp = () => W.overworldGroup || W.scene;
  const gy = (x, z) => W.getGroundHeight(x, z);

  function shell(g, t){ V.addShell(g, t == null ? 0.026 : t); return g; }
  function disk(x, z, y, color, r){
    const m = new THREE.Mesh(new THREE.CircleGeometry(r || 1.4, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(color || '#000000'), transparent: true, opacity: 0.16, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, (y == null ? gy(x, z) : y) + 0.02, z);
    return m;
  }
  function textPlank(text, color, w, h){
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#fff8ea'; g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#8c6d5a'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 148);
    g.fillStyle = color || '#5b4335';
    g.font = 'bold 74px Jua, Pretendard, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 84);
    const t = new THREE.CanvasTexture(c);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  }

  /* ---------- 기와 2단 겹침 지붕 + 두툼한 원목 처마 + 꼭대기 장식 ----------
   *  얇은 단일 원뿔 금지 규격 */
  function tiledRoof(r, tint, opts){
    opts = opts || {};
    const g = new THREE.Group();
    const seg = opts.seg || 8;
    const woodMat = wood(opts.eave || '#e0bb90', 2.2);
    const roofMat = roof(tint || '#a6dfd0', 2.0);
    /* 1) 두툼한 원목 처마 테두리 */
    const eaveRing = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.06, 0.16, seg * 2), woodMat);
    eaveRing.position.y = 0; eaveRing.castShadow = true; g.add(eaveRing);
    /* 서까래 (아래로 뻗은 원목) */
    for (let i = 0; i < seg; i++){
      const a = i / seg * Math.PI * 2 + Math.PI / seg;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, r * 0.42), woodMat);
      beam.position.set(Math.cos(a) * r * 0.86, -0.10, Math.sin(a) * r * 0.86);
      beam.rotation.y = -a;
      beam.rotation.x = 0.16;
      g.add(beam);
    }
    /* 2) 아래 기와 단 */
    const low = new THREE.Mesh(new THREE.ConeGeometry(r * 1.0, r * 0.46, seg), roofMat);
    low.position.y = 0.20 + r * 0.23; low.castShadow = true; g.add(low);
    /* 3) 위 기와 단 (겹쳐 올림) */
    const up = new THREE.Mesh(new THREE.ConeGeometry(r * 0.66, r * 0.48, seg), roof(tint || '#a6dfd0', 2.0));
    up.position.y = 0.20 + r * 0.46 + r * 0.20; up.castShadow = true; g.add(up);
    /* 겹침 라인 테두리 */
    const seam = new THREE.Mesh(new THREE.TorusGeometry(r * 0.68, 0.035, 5, seg * 2), woodMat);
    seam.rotation.x = Math.PI / 2; seam.position.y = 0.20 + r * 0.46; g.add(seam);
    /* 4) 꼭대기 보석/원목 장식 */
    const topY = 0.20 + r * 0.46 + r * 0.44;
    if (opts.gem){
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.13, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(opts.gem), metalness: 0.35, roughness: 0.18, emissive: new THREE.Color(opts.gem), emissiveIntensity: 0.35 }));
      gem.position.y = topY + r * 0.1; g.add(gem);
    } else {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 10, 8), woodMat);
      knob.position.y = topY - r * 0.02; g.add(knob);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(r * 0.05, r * 0.16, 6), woodMat);
      spike.position.y = topY + r * 0.1; g.add(spike);
    }
    return g;
  }
  NH.V38Props.tiledRoof = tiledRoof;
  NH.V38Props.mat = { craft, wood, logWood, stone, dungeon, cliff, roof, cloth, metal, glass, freshTex };

  /* ============================================================
   * 1) 소원 우물
   * ============================================================ */
  function wishingWell(){
    const g = new THREE.Group();
    g.name = 'v38well';
    const st = stone('#efe4d2', 0.6);
    const wd = wood('#e7c9a2', 0.8);
    /* 돌 테두리 */
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.12, 0.86, 16, 1, true), st);
    ring.position.y = 0.43; ring.castShadow = true; ring.material.side = THREE.DoubleSide;
    g.add(ring);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.11, 8, 20), stone('#f7eedd', 0.7));
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.88; g.add(lip);
    /* 물 */
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.98, 20), toon('#8fd8f2', { map: V.tex('tex_water_ripples.png'), transparent: true, opacity: 0.86, emissive: '#3aa6c4', emissiveIntensity: 0.12 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.60; g.add(water);
    /* 기둥 2개 + 민트 2단 기와 지붕 (원목 처마 + 꼭대기 보석) */
    for (const s of [-1, 1]){
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.9, 8), wd);
      post.position.set(s * 0.92, 1.55, 0); post.castShadow = true; g.add(post);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), wd);
    beam.rotation.z = Math.PI / 2; beam.position.y = 2.42; g.add(beam);
    const rw = tiledRoof(1.28, '#9fe3cf', { seg: 4, gem: '#bfe9f7', eave: '#dfb98e' });
    rw.position.y = 2.5;
    rw.rotation.y = Math.PI / 4;
    g.add(rw);
    /* 작은 깃발 */
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshBasicMaterial({ color: '#f7b3a3', side: THREE.DoubleSide }));
    flag.position.set(1.08, 3.16, 0); g.add(flag);
    /* 두레박 + 밧줄 */
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 5), toon('#e8dcc4'));
    rope.position.set(0, 2.0, 0); g.add(rope);
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.24, 10), wood('#d9b082', 1.4));
    bucket.position.set(0, 1.5, 0); bucket.castShadow = true; g.add(bucket);
    shell(g, 0.028);
    return g;
  }

  /* ============================================================
   * 2) 이정표 & 퀘스트 게시판
   * ============================================================ */
  function signpost(){
    const g = new THREE.Group();
    const wd = wood('#e5c49c', 0.7);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.5, 8), wd);
    post.position.y = 1.25; post.castShadow = true; g.add(post);
    const defs = [['마을', -0.5, 2.16, '#7fd8bd'], ['포자 초원', 0.45, 1.86, '#ffd166'], ['무인도', -0.35, 1.54, '#8fc7f0']];
    defs.forEach(([t, ang, y, col], i) => {
      const pl = textPlank(t, '#5b4335', 1.05, 0.34);
      pl.position.set(Math.sin(ang) * 0.5, y, Math.cos(ang) * 0.5);
      pl.rotation.y = ang + (i === 1 ? Math.PI : 0);
      g.add(pl);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.34, 0.06), toon(col));
      back.position.copy(pl.position); back.rotation.copy(pl.rotation); back.translateZ(-0.04);
      g.add(back);
    });
    shell(g, 0.022);
    return g;
  }

  function questBoard(){
    const g = new THREE.Group();
    const wd = wood('#e2bd92', 0.8);
    for (const s of [-1, 1]){
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.9, 8), wd);
      post.position.set(s * 0.72, 0.95, 0); post.castShadow = true; g.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.1, 0.12), tri('tex_wood_planks.png', '#f0d3ac', 1.2, 0.12));
    board.position.y = 1.42; board.castShadow = true; g.add(board);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.24, 0.08), wood('#c99a6c', 0.9));
    frame.position.set(0, 1.42, -0.03); g.add(frame);
    /* 붙은 쪽지들 */
    const cols = ['#fff6dc', '#ffe1e6', '#e3f4ff', '#e9f7ef', '#f3ecff'];
    for (let i = 0; i < 5; i++){
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.44), new THREE.MeshBasicMaterial({ color: cols[i], side: THREE.DoubleSide }));
      p.position.set(-0.66 + (i % 3) * 0.62, 1.62 - Math.floor(i / 3) * 0.5, 0.08 + (i % 2) * 0.01);
      p.rotation.z = (Math.random() - 0.5) * 0.14;
      g.add(p);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), toon('#f28b9b'));
      pin.position.set(p.position.x, p.position.y + 0.17, 0.1); g.add(pin);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.42), roof('#a6dfd0', 0.9));
    top.position.y = 2.06; top.rotation.x = 0.1; g.add(top);
    shell(g, 0.022);
    return g;
  }

  /* ============================================================
   * 3) 나무 벤치 & 파스텔 정자
   * ============================================================ */
  function bench(){
    const g = new THREE.Group();
    const wd = wood('#f2d6b0', 0.9);
    const iron = toon('#cfd6e2');
    for (let i = 0; i < 3; i++){
      const sl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.16), wd);
      sl.position.set(0, 0.46, -0.16 + i * 0.17); sl.castShadow = true; g.add(sl);
    }
    for (let i = 0; i < 2; i++){
      const bk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.06), wd);
      bk.position.set(0, 0.68 + i * 0.2, -0.28); g.add(bk);
    }
    for (const s of [-1, 1]){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.5), iron);
      leg.position.set(s * 0.62, 0.23, -0.06); g.add(leg);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.52), iron);
      arm.position.set(s * 0.68, 0.62, -0.06); g.add(arm);
    }
    shell(g, 0.02);
    return g;
  }

  function pavilion(){
    const g = new THREE.Group();
    const wd = wood('#e8c8a2', 0.7);
    const st = stone('#f2e8d8', 0.7);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 0.22, 8), st);
    floor.position.y = 0.11; floor.receiveShadow = true; floor.castShadow = true; g.add(floor);
    for (let i = 0; i < 4; i++){
      const a = Math.PI / 4 + i * Math.PI / 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 2.2, 8), wd);
      post.position.set(Math.cos(a) * 1.72, 1.32, Math.sin(a) * 1.72);
      post.castShadow = true; g.add(post);
    }
    const rMat = roof('#f7c8d8', 2.2);
    const prow = tiledRoof(2.5, '#f7c8d8', { seg: 8, gem: '#ffd166', eave: '#e2bd92' });
    prow.position.y = 2.42;
    g.add(prow);
    /* 안쪽 벤치 */
    for (let i = 0; i < 2; i++){
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.38), wood('#f5ddba', 0.9));
      b.position.set(0, 0.42, -0.9 + i * 1.8); g.add(b);
    }
    shell(g, 0.024);
    return g;
  }

  /* ============================================================
   * 4) 오크통 & 원목 보급 상자 (부숴지는 오브젝트)
   * ============================================================ */
  function barrel(){
    const g = new THREE.Group();
    const wd = tri('tex_wood_planks.png', '#e8c39a', 1.5, 0.14);
    const pts = [[0.32, 0], [0.38, 0.12], [0.40, 0.36], [0.36, 0.62], [0.30, 0.72]].map(p => new THREE.Vector2(p[0], p[1]));
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), wd);
    body.castShadow = true; g.add(body);
    for (const y of [0.14, 0.36, 0.6]){
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(y === 0.36 ? 0.415 : 0.375, 0.028, 6, 18), metal('#c8d0dc', 0.6, 0.32));
      hoop.rotation.x = Math.PI / 2; hoop.position.y = y; g.add(hoop);
    }
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.29, 14), wood('#d9b083', 2));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.725; g.add(top);
    shell(g, 0.02);
    g.userData.matBreak = true;
    return g;
  }

  function supplyCrate(){
    const g = new THREE.Group();
    const wd = tri('tex_wood_planks.png', '#f3d6ac', 1.1, 0.14);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.86), wd);
    body.position.y = 0.36; body.castShadow = true; g.add(body);
    const trim = wood('#c69a6c', 1.2);
    for (const s of [-1, 1]){
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.09), trim);
      b1.position.set(0, 0.36, s * 0.44); g.add(b1);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.92), trim);
      b2.position.set(s * 0.44, 0.36, 0); g.add(b2);
    }
    /* 위에 놓인 통나무 */
    for (let i = 0; i < 2; i++){
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.8, 8), wood('#e0bb90', 2));
      log.rotation.z = Math.PI / 2; log.position.set(0, 0.8 + i * 0.2, -0.12 + i * 0.24); g.add(log);
    }
    shell(g, 0.02);
    g.userData.matBreak = true;
    return g;
  }

  /* ============================================================
   * 5) 무기·방패 거치대
   * ============================================================ */
  function weaponRack(){
    const g = new THREE.Group();
    const wd = wood('#e6c49c', 0.8);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.5), wd);
    base.position.y = 0.06; g.add(base);
    for (const s of [-1, 1]){
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12), wd);
      post.position.set(s * 0.72, 0.75, -0.12); post.castShadow = true; g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.1), wood('#d2a878', 1));
    bar.position.set(0, 1.34, -0.12); g.add(bar);
    /* 검 2자루 */
    for (const s of [-1, 1]){
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.05, 0.03), metal('#e8f1fb', 0.58, 0.28));
      blade.position.set(s * 0.28, 0.83, 0.02); g.add(blade);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.07), metal('#f2b65c', 0.5, 0.3));
      guard.position.set(s * 0.28, 1.3, 0.02); g.add(guard);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6), toon('#a9714a'));
      grip.position.set(s * 0.28, 1.46, 0.02); g.add(grip);
    }
    /* 방패 */
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 12), craft('tex_wood_planks.png', { tint: '#fff1d8', bump: 0.3, roughness: 0.74, repeat: 2 }));
    sh.rotation.x = Math.PI / 2; sh.position.set(0.72, 1.0, 0.06); g.add(sh);
    const star = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.05, 5), metal('#f2b65c', 0.5, 0.3));
    star.rotation.x = -Math.PI / 2; star.position.set(0.72, 1.0, 0.11); g.add(star);
    shell(g, 0.018);
    return g;
  }

  /* ============================================================
   * 6) 탐험 텐트 & 모닥불 솥
   * ============================================================ */
  let fireRefs = [];
  function tentCamp(){
    const g = new THREE.Group();
    const clothA = cloth('#fff0d6', 1.6);
    const clothB = cloth('#f7c9b4', 1.6);
    const tentWood = wood('#dcb98c', 2.4);
    /* 바닥 원목 테두리 */
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 1.7), wood('#e8c8a0', 2.0));
    floor.position.y = 0.06; floor.receiveShadow = true; floor.castShadow = true; g.add(floor);
    for (const s of [-1, 1]){
      const edge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.12), tentWood);
      edge.position.set(0, 0.13, s * 0.85); g.add(edge);
      const edge2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 1.8), tentWood);
      edge2.position.set(s * 1.05, 0.13, 0); g.add(edge2);
    }
    /* A형 텐트 */
    for (const s of [-1, 1]){
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), s < 0 ? clothA : clothB);
      panel.position.set(0, 0.62, s * 0.5);
      panel.rotation.x = s * -0.62;
      panel.rotation.y = s < 0 ? Math.PI : 0;
      panel.castShadow = true;
      g.add(panel);
    }
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), wood('#c69a6c', 2));
    ridge.rotation.z = Math.PI / 2; ridge.position.y = 1.28; g.add(ridge);
    /* 중앙 기둥 */
    const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.32, 6), tentWood);
    centerPole.position.set(0, 0.62, 0); g.add(centerPole);
    /* 양끝 기둥 */
    for (const s of [-1, 1]){
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.3, 6), tentWood);
      pole.position.set(s * 0.92, 0.65, 0); g.add(pole);
    }
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.72, 3), clothA);
    back.position.set(-0.92, 0.6, 0); back.rotation.y = Math.PI / 2; g.add(back);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.7), craft('tex_shop_awning.png', { tint: '#a9846a', bump: 0.16, roughness: 0.88, repeat: 2 }));
    door.position.set(0.9, 0.45, 0); door.rotation.y = -Math.PI / 2; g.add(door);
    /* 말린 입구 천 (양옆 롤 + 끈) */
    for (const s of [-1, 1]){
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 8), clothB);
      roll.position.set(0.88, 1.02, s * 0.34);
      roll.rotation.x = Math.PI / 2;
      g.add(roll);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 5, 10), wood('#c9a06c', 3));
      tie.position.set(0.88, 1.02, s * 0.18); tie.rotation.y = Math.PI / 2; g.add(tie);
    }
    /* 모닥불 */
    const fire = new THREE.Group();
    for (let i = 0; i < 8; i++){
      const a = i / 8 * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), stone('#e3d8c6', 1.2));
      st.position.set(Math.cos(a) * 0.62, 0.07, Math.sin(a) * 0.62);
      st.scale.y = 0.7; fire.add(st);
    }
    for (let i = 0; i < 4; i++){
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), wood('#c08a5e', 2));
      log.rotation.z = Math.PI / 2; log.rotation.y = i * Math.PI / 4;
      log.position.set(0, 0.14, 0); fire.add(log);
    }
    const flameMat = toon('#ffb24d', { emissive: '#ff7a18', emissiveIntensity: 1.5 });
    const flames = [];
    for (let i = 0; i < 3; i++){
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.20 - i * 0.04, 0.6 + i * 0.12, 6), flameMat);
      f.position.set((i - 1) * 0.1, 0.36 + i * 0.05, (i % 2) * 0.08);
      fire.add(f); flames.push(f);
    }
    const pl = new THREE.PointLight('#ffb066', 1.15, 8, 2);
    pl.position.set(0, 0.8, 0); fire.add(pl);
    fire.position.set(1.85, 0, 0.2);
    g.add(fire);
    /* 솥 (삼각대) */
    const pot = new THREE.Group();
    const tripodMat = metal('#a8b0bf', 0.55, 0.35);
    for (let i = 0; i < 3; i++){
      const a = i / 3 * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 5), tripodMat);
      leg.position.set(Math.cos(a) * 0.34, 0.62, Math.sin(a) * 0.34);
      leg.rotation.z = Math.cos(a) * 0.32; leg.rotation.x = -Math.sin(a) * 0.32;
      pot.add(leg);
    }
    const cauldron = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.64), metal('#8b90a2', 0.62, 0.34));
    cauldron.position.y = 0.62; cauldron.castShadow = true; pot.add(cauldron);
    pot.position.set(1.85, 0, 0.2);
    g.add(pot);
    /* 통나무 의자 */
    for (let i = 0; i < 2; i++){
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.38, 8), wood('#d2a878', 1.6));
      stool.position.set(1.85 + (i ? 0.9 : -0.9), 0.19, 0.2 + (i ? 0.55 : -0.5));
      stool.castShadow = true; g.add(stool);
    }
    shell(g, 0.022);
    fireRefs.push({ light: pl, flames: flames, base: pl.intensity });
    return g;
  }

  /* ============================================================
   * 7) 고양이 수호 석상 & 룬 오벨리스크
   * ============================================================ */
  function guardianStatue(){
    const g = new THREE.Group();
    const stMat = dungeon('#efe9f5', 1.6);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 1.3), stMat);
    ped.position.y = 0.21; ped.castShadow = true; g.add(ped);
    const ped2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 1.0), dungeon('#f7f1fb', 1.8));
    ped2.position.y = 0.52; g.add(ped2);
    /* 앉은 고양이 */
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 4, 12), stMat);
    body.position.y = 0.98; body.scale.set(1, 1, 0.9); body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), stMat);
    head.position.y = 1.5; head.scale.set(1.05, 0.95, 0.95); g.add(head);
    for (const s of [-1, 1]){
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 4), stMat);
      ear.position.set(s * 0.17, 1.72, 0); ear.rotation.z = s * 0.2; g.add(ear);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), stMat);
      paw.position.set(s * 0.16, 0.64, 0.24); paw.scale.set(1, 0.7, 1.3); g.add(paw);
    }
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 6, 12, Math.PI * 1.1), stMat);
    tail.position.set(0.28, 0.72, -0.2); tail.rotation.y = 1.1; g.add(tail);
    /* 눈 (발광) */
    for (const s of [-1, 1]){
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), toon('#8fd8f2', { emissive: '#5ec8e8', emissiveIntensity: 1.2 }));
      eye.position.set(s * 0.1, 1.53, 0.25); g.add(eye);
    }
    /* 발밑 룬 링 */
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.92, 24), new THREE.MeshBasicMaterial({ color: '#c9b6ff', transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    shell(g, 0.022);
    return g;
  }

  function runeObelisk(){
    const g = new THREE.Group();
    const stMat = dungeon('#e6dff2', 1.4);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.95), dungeon('#f2ecf8', 1.8));
    base.position.y = 0.17; g.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.3, 4), stMat);
    shaft.position.y = 1.5; shaft.rotation.y = Math.PI / 4; shaft.castShadow = true; g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 4), dungeon('#f8f4fd', 2));
    tip.position.y = 2.86; tip.rotation.y = Math.PI / 4; g.add(tip);
    /* 룬 (발광 조각) */
    const runeMat = toon('#d9c6ff', { emissive: '#9d7bff', emissiveIntensity: 1.35 });
    for (let i = 0; i < 5; i++){
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.03), runeMat);
      const a = i * 1.35;
      r.position.set(Math.cos(a) * 0.27, 0.75 + i * 0.42, Math.sin(a) * 0.27);
      r.rotation.y = -a; g.add(r);
    }
    const pl = new THREE.PointLight('#c9b6ff', 0.6, 6, 2);
    pl.position.y = 1.9; g.add(pl);
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 8) 상인 목재 수레
   * ============================================================ */
  function cart(){
    const g = new THREE.Group();
    const wd = wood('#e7c69e', 0.9);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 1.0), wd);
    bed.position.y = 0.62; bed.castShadow = true; g.add(bed);
    for (const s of [-1, 1]){
      const side = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.07), wood('#f2d5ac', 1.1));
      side.position.set(0, 0.82, s * 0.5); g.add(side);
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.09), wood('#c99a6c', 1.4));
      legF.position.set(0.78, 0.32, s * 0.34); g.add(legF);
    }
    /* 바퀴 */
    for (const s of [-1, 1]){
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 6, 14), wood('#d6a878', 1.2));
      wheel.position.set(-0.5, 0.36, s * 0.55); wheel.rotation.y = Math.PI / 2; wheel.castShadow = true; g.add(wheel);
      for (let i = 0; i < 4; i++){
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05), wood('#b98a5e', 1.6));
        sp.position.copy(wheel.position); sp.rotation.x = i * Math.PI / 4; g.add(sp);
      }
    }
    /* 손잡이 */
    for (const s of [-1, 1]){
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), wood('#c99a6c', 1.4));
      h.position.set(1.26, 0.72, s * 0.28); h.rotation.z = 0.5; g.add(h);
    }
    /* 실린 물건 */
    const goods = [['#ffd9a8', -0.55, 0.9, 0.24], ['#ffb3c6', -0.1, 0.92, 0.2], ['#a9dfd0', 0.42, 0.9, 0.22]];
    goods.forEach(([c, x, y, r]) => {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), toon(c));
      sack.position.set(x, y, 0.12); sack.scale.y = 0.85; sack.castShadow = true; g.add(sack);
    });
    const barrelSmall = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.42, 10), wood('#e0b98c', 1.4));
    barrelSmall.position.set(-0.15, 0.9, -0.28); g.add(barrelSmall);
    /* 두꺼운 원목 차양 프레임 + 앞뒤 3D 물결 끝단 */
    for (const s of [-1, 1]){
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 1.12, 6), wood('#d2a878', 2));
      pole.position.set(s * 0.74, 1.2, 0); pole.castShadow = true; g.add(pole);
    }
    const frameBar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 0.09), wood('#c99a6c', 2));
    frameBar.position.set(0, 1.7, 0); frameBar.rotation.z = Math.PI / 2; g.add(frameBar);
    const canvasMat = cloth('#f7c8d8', 1.4);
    for (const s of [-1, 1]){
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.62, 12, 1, true, 0, Math.PI), canvasMat);
      canopy.rotation.z = Math.PI / 2; canopy.rotation.y = Math.PI / 2;
      canopy.position.set(0, 1.2, 0); canopy.castShadow = true; g.add(canopy);
      /* 앞뒤 물결 끝단 (천 늘어짐) */
      const geo = new THREE.PlaneGeometry(1.24, 0.34, 12, 3);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++){
        const px = pos.getX(i), py = pos.getY(i);
        pos.setZ(i, Math.sin((px / 1.24 + 0.5) * Math.PI * 4) * 0.06);
        pos.setY(i, py - Math.cos((px / 1.24 + 0.5) * Math.PI * 5) * 0.035);
      }
      geo.computeVertexNormals();
      const valance = new THREE.Mesh(geo, canvasMat);
      valance.position.set(s * 0.81, 0.92, 0); valance.rotation.y = Math.PI / 2; g.add(valance);
    }
    shell(g, 0.022);
    return g;
  }

  /* ============================================================
   * 9) 아치형 원목 다리 + 시냇물
   * ============================================================ */
  function archedBridge(span, width){
    const g = new THREE.Group();
    const wd = wood('#efd0a6', 0.8);
    const planks = 13;
    for (let i = 0; i < planks; i++){
      const t = i / (planks - 1);
      const x = (t - 0.5) * span;
      const y = Math.sin(t * Math.PI) * 0.62;
      const p = new THREE.Mesh(new THREE.BoxGeometry(span / planks * 0.94, 0.09, width), i % 2 ? wd : wood('#e4c095', 0.9));
      p.position.set(x, y + 0.28, 0);
      p.rotation.z = Math.cos(t * Math.PI) * 0.42;
      p.castShadow = true;
      g.add(p);
    }
    /* 난간 */
    for (const s of [-1, 1]){
      for (let i = 0; i < 5; i++){
        const t = i / 4;
        const x = (t - 0.5) * span * 0.86;
        const y = Math.sin(t * Math.PI) * 0.62;
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), wood('#d2a878', 1.2));
        rail.position.set(x, y + 0.58, s * width * 0.46); g.add(rail);
      }
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(span * 0.88, 0.06, 0.06), wood('#c99a6c', 1.2));
      topRail.position.set(0, 0.9, s * width * 0.46); g.add(topRail);
    }
    /* 물길 받침 */
    for (const s of [-1, 1]){
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, width * 1.05), stone('#e8ded0', 0.9));
      pier.position.set(s * span * 0.42, 0.1, 0); g.add(pier);
    }
    shell(g, 0.02);
    return g;
  }

  function brook(x, z, ang, len, w){
    const g = new THREE.Group();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(len, w), toon('#9fe0f4', { map: V.tex('tex_water_ripples.png'), transparent: true, opacity: 0.8, emissive: '#63c6e6', emissiveIntensity: 0.15 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.03;
    g.add(water);
    /* 물가 자갈 */
    for (let i = 0; i < 16; i++){
      const t = Math.random();
      const s = Math.random() > 0.5 ? 1 : -1;
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.1 + Math.random() * 0.12, 6, 5), stone('#e9e1d1', 1.4));
      st.position.set((t - 0.5) * len, 0.04, s * (w * 0.5 + Math.random() * 0.18));
      st.scale.y = 0.6;
      g.add(st);
    }
    g.position.set(x, gy(x, z), z);
    g.rotation.y = ang;
    return g;
  }

  /* ============================================================
   * 10) 마법 책장 & 물약 선반
   * ============================================================ */
  function magicShelf(){
    const g = new THREE.Group();
    const wd = tri('tex_wood_planks.png', '#f0d6b4', 1.0, 0.14);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 0.36), wd);
    body.position.y = 1.0; body.castShadow = true; g.add(body);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.8, 0.3), toon('#e7d3f5'));
    inner.position.set(0, 1.0, 0.05); g.add(inner);
    for (let s = 0; s < 3; s++){
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.06, 0.3), wood('#d9b184', 1.4));
      shelf.position.set(0, 0.42 + s * 0.58, 0.05); g.add(shelf);
    }
    const bookCols = ['#f7b3a3', '#a9dfd0', '#c9b6e6', '#ffd9a8', '#9fc9f0', '#ffc2d6'];
    for (let s = 0; s < 3; s++){
      let x = -0.56;
      while (x < 0.5){
        const bw = 0.09 + Math.random() * 0.07;
        const bh = 0.3 + Math.random() * 0.1;
        const bk = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.2), toon(bookCols[Math.floor(Math.random() * bookCols.length)]));
        bk.position.set(x, 0.46 + s * 0.58 + bh / 2, 0.08);
        bk.rotation.z = (Math.random() - 0.5) * 0.08;
        g.add(bk);
        x += bw + 0.02;
      }
    }
    /* 물약 선반 (옆) */
    const shelfG = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.09, 0.34), wood('#d9b184', 1.3));
    bar.position.y = 1.1; shelfG.add(bar);
    for (const s of [-1, 1]){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.3), wood('#c99a6c', 1.4));
      leg.position.set(s * 0.6, 0.55, 0); shelfG.add(leg);
    }
    const potCols = ['#ffb3c6', '#a9dfd0', '#c9b6e6', '#ffd9a8'];
    for (let i = 0; i < 4; i++){
      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glass(potCols[i]));
      bot.position.set(-0.42 + i * 0.28, 1.25, 0); bot.scale.y = 1.2; shelfG.add(bot);
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.1, 6), wood('#e5caa4', 3));
      cork.position.set(-0.42 + i * 0.28, 1.4, 0); shelfG.add(cork);
    }
    shelfG.position.set(1.05, 0, 0.06);
    g.add(shelfG);
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 11) 목재 망루 & 깃발 (전망대 데크 + 2단 민트 지붕 + 핑크 깃발)
   * ============================================================ */
  function watchtower(){
    const g = new THREE.Group();
    const wd = wood('#e7c69e', 1.8);
    const wd2 = wood('#d2a878', 2.2);
    const H = 3.1;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, H, 8), wd);
      post.position.set(sx * 0.82, H / 2, sz * 0.82);
      post.castShadow = true; g.add(post);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), wd2);
      brace.position.set(sx * 0.45, H * 0.52, sz * 0.82); brace.rotation.z = sx * 0.7; g.add(brace);
    }
    /* 데크 */
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.2), wood('#f0d3ac', 2.2));
    deck.position.y = H; deck.castShadow = true; deck.receiveShadow = true; g.add(deck);
    /* 난간 */
    for (let i = 0; i < 4; i++){
      const a = i * Math.PI / 2;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.08), wd2);
      rail.position.set(Math.sin(a) * 1.06, H + 0.52, Math.cos(a) * 1.06);
      rail.rotation.y = a; g.add(rail);
      for (let k = -1; k <= 1; k++){
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 5), wd2);
        bar.position.set(Math.sin(a) * 1.06 + Math.cos(a) * k * 0.85, H + 0.28, Math.cos(a) * 1.06 - Math.sin(a) * k * 0.85);
        g.add(bar);
      }
    }
    /* 사다리 */
    for (const s of [-1, 1]){
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, H + 0.3, 6), wd2);
      rail.position.set(s * 0.24, H / 2, 1.02); rail.rotation.x = 0.12; g.add(rail);
    }
    for (let i = 0; i < 6; i++){
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.06), wd2);
      rung.position.set(0, 0.35 + i * 0.48, 1.0 + i * 0.02); g.add(rung);
    }
    /* 2단 민트 기와 지붕 */
    const roofG = tiledRoof(1.45, '#a6dfd0', { seg: 4, eave: '#e2bd92', gem: '#ffd9ec' });
    roofG.position.y = H + 1.55; roofG.rotation.y = Math.PI / 4; g.add(roofG);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), wd);
      post.position.set(sx * 0.95, H + 0.85, sz * 0.95); g.add(post);
    }
    /* 핑크 깃발 */
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), wd2);
    pole.position.y = H + 3.4; g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42), cloth('#f7a8c4', 1.1));
    flag.position.set(0.36, H + 3.7, 0); g.add(flag);
    shell(g, 0.024);
    return g;
  }

  /* ============================================================
   * 12) 하트 연꽃 연못 (석조 테두리 + 물결 + 핑크 연꽃)
   * ============================================================ */
  function lotusPond(){
    const g = new THREE.Group();
    const st = stone('#f2e6d3', 1.6);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.19, 8, 26), st);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.18; rim.castShadow = true; g.add(rim);
    for (let i = 0; i < 8; i++){
      const a = i / 8 * Math.PI * 2;
      const blk = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.24), stone('#e8dcc6', 2));
      blk.position.set(Math.cos(a) * 1.5, 0.14, Math.sin(a) * 1.5); blk.rotation.y = -a; g.add(blk);
    }
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.44, 26), craft('tex_water_ripples.png', { tint: '#a9e6f7', bump: 0.1, roughness: 0.22, metalness: 0.05, repeat: 1.4, opacity: 0.78 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.14; g.add(water);
    const pl = new THREE.PointLight('#bfe9f7', 0.42, 5.5, 2);
    pl.position.y = 0.5; g.add(pl);
    /* 연잎 */
    for (let i = 0; i < 6; i++){
      const a = i * 1.05, d = 0.35 + (i % 3) * 0.34;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.24 + (i % 2) * 0.08, 9), toon('#7fc98a'));
      leaf.rotation.x = -Math.PI / 2; leaf.rotation.z = a;
      leaf.position.set(Math.cos(a) * d, 0.16, Math.sin(a) * d); g.add(leaf);
    }
    /* 연꽃 */
    for (let i = 0; i < 3; i++){
      const a = 0.6 + i * 2.1, d = 0.3 + i * 0.32;
      const fl = new THREE.Group();
      for (let p = 0; p < 6; p++){
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 5), toon(i === 1 ? '#ffd0e0' : '#ffa8bc', { emissive: '#ffb3c6', emissiveIntensity: 0.12 }));
        const pa = p / 6 * Math.PI * 2;
        petal.position.set(Math.cos(pa) * 0.08, 0.09, Math.sin(pa) * 0.08);
        petal.rotation.z = Math.cos(pa) * 0.5; petal.rotation.x = Math.sin(pa) * 0.5;
        fl.add(petal);
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), toon('#ffe066', { emissive: '#ffd166', emissiveIntensity: 0.4 }));
      core.position.y = 0.12; fl.add(core);
      fl.position.set(Math.cos(a) * d, 0.16, Math.sin(a) * d);
      g.add(fl);
    }
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 13) 고대 룬 아치 게이트 (석조 아치 + 반투명 발광 라벤더 수정)
   * ============================================================ */
  function runeArch(){
    const g = new THREE.Group();
    const st = dungeon('#e2dcee', 1.4);
    for (const s of [-1, 1]){
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.4, 0.78), st);
      pillar.position.set(s * 2.1, 1.7, 0); pillar.castShadow = true; g.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.98), dungeon('#f2ecf8', 1.8));
      cap.position.set(s * 2.1, 3.48, 0); g.add(cap);
      /* 기둥 룬 */
      const runeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#c9b6ff'), transparent: true, opacity: 0.82, emissive: new THREE.Color('#9d7bff'), emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.1 });
      for (let i = 0; i < 3; i++){
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.04), runeMat);
        r.position.set(s * 2.1, 0.9 + i * 0.85, 0.41); g.add(r);
      }
    }
    /* 아치 상단 */
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.34, 8, 20, Math.PI), st);
    arch.position.y = 3.45; arch.castShadow = true; g.add(arch);
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.9), dungeon('#f2ecf8', 2));
    key.position.y = 5.5; g.add(key);
    /* 매달린 룬 수정 */
    for (let i = 0; i < 3; i++){
      const cry = V.crystalCluster({ h: 0.55 + i * 0.1, color: '#c9b6ff', top: '#f3ecff', count: 2, light: 0.32 });
      cry.position.set((i - 1) * 1.1, 4.4, 0.2);
      cry.scale.setScalar(0.8);
      g.add(cry);
    }
    const pl = new THREE.PointLight('#c9b6ff', 0.55, 8, 2);
    pl.position.y = 4.6; g.add(pl);
    shell(g, 0.026);
    return g;
  }

  /* ============================================================
   * 14) 고양이 우체통 (핑크 지붕 원목 우체통)
   * ============================================================ */
  function catPostbox(){
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.92, 0.56), craft('tex_wood_planks.png', { tint: '#ffd9e2', bump: 0.32, roughness: 0.74, repeat: 2 }));
    body.position.y = 0.82; body.castShadow = true; g.add(body);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.06), toon('#6b4a3a'));
    slot.position.set(0, 1.06, 0.29); g.add(slot);
    /* 고양이 귀 지붕 */
    const rw = tiledRoof(0.56, '#f7a8c4', { seg: 4, eave: '#e2bd92', gem: '#fff0f5' });
    rw.position.y = 1.3; rw.rotation.y = Math.PI / 4; g.add(rw);
    for (const s of [-1, 1]){
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), roof('#f7a8c4', 2));
      ear.position.set(s * 0.22, 1.76, 0); ear.rotation.z = s * 0.2; g.add(ear);
    }
    /* 다리 · 발치 */
    for (const s of [-1, 1]){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.1), wood('#d2a878', 2));
      leg.position.set(s * 0.26, 0.18, 0); g.add(leg);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), toon('#ffb3c6'));
      paw.position.set(s * 0.26, 0.03, 0.22); paw.scale.set(1, 0.5, 1.1); g.add(paw);
    }
    /* 깃발 · 이름판 */
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), wood('#c99a6c', 3));
    flagPole.position.set(0.4, 1.5, 0); g.add(flagPole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), toon('#ffd166', { side: THREE.DoubleSide }));
    flag.position.set(0.56, 1.66, 0); g.add(flag);
    const plate = textPlank('냥이 우편', '#8a5a3c', 0.56, 0.18);
    plate.position.set(0, 0.86, 0.3); g.add(plate);
    shell(g, 0.018);
    return g;
  }

  /* ============================================================
   * 15) 파스텔 꽃 화단 (나무결 화단 상자 + 꽃송이)
   * ============================================================ */
  function flowerBed(w, d){
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, d), wood('#e8c8a0', 2));
    box.position.y = 0.18; box.castShadow = true; box.receiveShadow = true; g.add(box);
    const trim = wood('#c99a6c', 2.4);
    for (const s of [-1, 1]){
      const e1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.08, 0.06), trim);
      e1.position.set(0, 0.34, s * d / 2); g.add(e1);
      const e2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, d + 0.06), trim);
      e2.position.set(s * w / 2, 0.34, 0); g.add(e2);
    }
    const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.06, d - 0.1), craft('tex_dirt_path.png', { tint: '#9c7a5a', bump: 0.2, roughness: 0.95, repeat: 2 }));
    soil.position.y = 0.37; g.add(soil);
    const cols = ['#ffb3c6', '#ffd9a8', '#c9b6e6', '#a9dfd0', '#fff3a8'];
    const n = Math.max(4, Math.round(w * d * 4));
    for (let i = 0; i < n; i++){
      const px = (Math.random() - 0.5) * (w - 0.2), pz = (Math.random() - 0.5) * (d - 0.2);
      const h = 0.18 + Math.random() * 0.16;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, h, 4), toon('#7fbf7a'));
      stem.position.set(px, 0.38 + h / 2, pz); g.add(stem);
      const c = cols[Math.floor(Math.random() * cols.length)];
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055 + Math.random() * 0.03, 7, 6), toon(c, { emissive: c, emissiveIntensity: 0.08 }));
      fl.position.set(px, 0.39 + h, pz); fl.scale.y = 0.85; g.add(fl);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), toon('#8fd67f'));
      leaf.position.set(px + 0.05, 0.43, pz); leaf.rotation.z = 1.1; g.add(leaf);
    }
    shell(g, 0.016);
    return g;
  }

  /* ============================================================
   * 16) 바닷가 파라솔 & 선베드
   * ============================================================ */
  function parasolSet(){
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.5, 8), wood('#e0bb90', 2));
    pole.position.y = 1.25; pole.castShadow = true; g.add(pole);
    /* 스트라이프 파라솔 (천) */
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.62, 12), cloth('#ffffff', 3.2));
    canopy.position.y = 2.42; canopy.castShadow = true; g.add(canopy);
    const fringe = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.05, 6, 24), cloth('#f7c8d8', 3));
    fringe.rotation.x = Math.PI / 2; fringe.position.y = 2.14; g.add(fringe);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), wood('#c99a6c', 3));
    knob.position.y = 2.78; g.add(knob);
    /* 선베드 */
    const bed = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.66), wood('#e8c8a0', 2.2));
    frame.position.y = 0.34; bed.add(frame);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.12, 0.56), craft('tex_shop_awning.png', { tint: '#ffe3ea', bump: 0.16, roughness: 0.88, repeat: 2 }));
    cushion.position.y = 0.46; bed.add(cushion);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.62), craft('tex_shop_awning.png', { tint: '#ffd9a8', bump: 0.16, roughness: 0.88, repeat: 2 }));
    back.position.set(-0.56, 0.62, 0); back.rotation.z = 0.5; bed.add(back);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 6), wood('#c99a6c', 2.4));
      leg.position.set(sx * 0.62, 0.15, sz * 0.26); bed.add(leg);
    }
    bed.position.set(1.5, 0, 0.6); bed.rotation.y = -0.4;
    g.add(bed);
    /* 작은 비치볼 */
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), craft('tex_shop_awning.png', { tint: '#ffe1a8', bump: 0.16, roughness: 0.88, repeat: 1 }));
    ball.position.set(1.2, 0.2, -0.8); ball.castShadow = true; g.add(ball);
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 17) 대장간 용광로 (거친 돌 화덕 + 굴뚝 + 주황 불꽃 PointLight)
   * ============================================================ */
  function forgeFurnace(){
    const g = new THREE.Group();
    const st = cliff('#cfc4b4', 1.6);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.88, 1.5, 10), st);
    body.position.y = 0.75; body.castShadow = true; g.add(body);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 6, 14), stone('#e8dcc6', 2));
    lip.rotation.x = Math.PI / 2; lip.position.y = 1.5; g.add(lip);
    /* 아궁이 입 */
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.2), toon('#5b4238'));
    mouth.position.set(0, 0.5, 0.78); g.add(mouth);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.1), toon('#ffb24d', { emissive: '#ff7a18', emissiveIntensity: 1.7 }));
    glow.position.set(0, 0.5, 0.86); g.add(glow);
    /* 굴뚝 */
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 2.2, 0.44), cliff('#c6bbab', 2));
    chim.position.set(-0.35, 2.0, -0.2); chim.castShadow = true; g.add(chim);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.58), stone('#e8dcc6', 2));
    cap.position.set(-0.35, 3.1, -0.2); g.add(cap);
    /* 불꽃 + 빛 */
    const flameMat = toon('#ffb24d', { emissive: '#ff7a18', emissiveIntensity: 1.6 });
    const flames = [];
    for (let i = 0; i < 3; i++){
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.14 - i * 0.03, 0.4 + i * 0.1, 6), flameMat);
      f.position.set((i - 1) * 0.1, 1.6 + i * 0.06, 0);
      g.add(f); flames.push(f);
    }
    const pl = new THREE.PointLight('#ff9a3c', 1.25, 8, 2);
    pl.position.set(0, 0.9, 1.0); g.add(pl);
    fireRefs.push({ light: pl, flames: flames, base: pl.intensity });
    /* 숯 무더기 */
    for (let i = 0; i < 5; i++){
      const coal = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), toon('#6b5a52'));
      coal.position.set(0.9 + Math.random() * 0.3, 0.08, 0.5 + Math.random() * 0.4);
      coal.scale.y = 0.6; g.add(coal);
    }
    shell(g, 0.022);
    return g;
  }

  /* ============================================================
   * 18) 보석 진열대 (반투명 발광 다이아)
   * ============================================================ */
  function gemDisplay(){
    const g = new THREE.Group();
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.72), wood('#e8c8a0', 2));
    table.position.y = 0.82; table.castShadow = true; g.add(table);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.82, 6), wood('#c99a6c', 2.4));
      leg.position.set(sx * 0.55, 0.41, sz * 0.28); g.add(leg);
    }
    const velvet = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.6), craft('tex_shop_awning.png', { tint: '#e9dcf7', bump: 0.16, roughness: 0.88, repeat: 2 }));
    velvet.position.y = 0.9; g.add(velvet);
    const cols = ['#ffd166', '#a9dfd0', '#c9b6ff', '#ffb3c6'];
    cols.forEach((c, i) => {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(c), transparent: true, opacity: 0.85, metalness: 0.25, roughness: 0.12, emissive: new THREE.Color(c), emissiveIntensity: 0.5 }));
      gem.position.set(-0.45 + i * 0.3, 1.08, 0);
      gem.rotation.y = i * 0.6;
      g.add(gem);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: V.glowTexture(), color: new THREE.Color(c), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.setScalar(0.55); halo.position.copy(gem.position); g.add(halo);
    });
    const pl = new THREE.PointLight('#e9d9ff', 0.45, 5, 2);
    pl.position.set(0, 1.25, 0.2); g.add(pl);
    /* 작은 안내 표지 */
    const plate = textPlank('보석 진열', '#7a5a8c', 0.6, 0.2);
    plate.position.set(0, 0.6, 0.37); g.add(plate);
    shell(g, 0.018);
    return g;
  }

  /* ============================================================
   * 19) 통나무 징검다리 (숲/늪 시냇물 위 진한 나뭇결 통나무)
   * ============================================================ */
  function logBridge(span, width){
    const g = new THREE.Group();
    const logMat = logWood('#b48a63', 2.2);
    const endMat = craft('tex_wood_planks.png', { tint: '#e8c8a0', bump: 0.3, roughness: 0.76, repeat: 3 });
    const n = 5;
    for (let i = 0; i < n; i++){
      const t = i / (n - 1);
      const x = (t - 0.5) * span;
      const y = 0.12 + Math.sin(t * Math.PI) * 0.18;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, width, 9), logMat);
      log.rotation.z = Math.PI / 2; log.rotation.y = Math.PI / 2;
      log.position.set(x, y, 0);
      log.castShadow = true; g.add(log);
      for (const s of [-1, 1]){
        const cap = new THREE.Mesh(new THREE.CircleGeometry(0.23, 10), endMat);
        cap.position.set(x, y, s * (width / 2 + 0.01));
        cap.rotation.y = s > 0 ? 0 : Math.PI; g.add(cap);
      }
    }
    /* 밧줄 난간 */
    for (const s of [-1, 1]){
      for (let i = 0; i < 3; i++){
        const t = i / 2;
        const x = (t - 0.5) * span * 0.8;
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 6), wood('#d2a878', 2.4));
        stake.position.set(x, 0.32, s * (width / 2 - 0.05)); g.add(stake);
      }
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, span * 0.82, 5), toon('#e8d3ae'));
      rope.rotation.z = Math.PI / 2; rope.position.set(0, 0.55, s * (width / 2 - 0.05)); g.add(rope);
    }
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 20) 축제 등불 기둥 (파스텔 종이 등불 걸이)
   * ============================================================ */
  function lanternPole(){
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 3.3, 8), wood('#dcb98c', 2));
    pole.position.y = 1.65; pole.castShadow = true; g.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.24, 10), stone('#efe4d2', 1.6));
    base.position.y = 0.12; g.add(base);
    /* 상단 갈고리 + 가로대 */
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), wood('#c99a6c', 2.2));
    arm.position.y = 3.1; g.add(arm);
    const cols = ['#ffd9a8', '#ffb3c6', '#a9dfd0', '#c9b6e6'];
    for (let i = 0; i < 4; i++){
      const x = -0.6 + i * 0.4;
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 4), toon('#e8d3ae'));
      str.position.set(x, 2.96, 0); g.add(str);
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color(cols[i]), transparent: true, opacity: 0.84, roughness: 0.4, metalness: 0, emissive: new THREE.Color(cols[i]), emissiveIntensity: 0.75 }));
      lan.scale.set(1, 1.24, 1);
      lan.position.set(x, 2.66, 0); g.add(lan);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 8), wood('#c99a6c', 3));
      cap.position.set(x, 2.86, 0); g.add(cap);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: V.glowTexture(), color: new THREE.Color(cols[i]), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
      sp.scale.setScalar(0.85); sp.position.set(x, 2.66, 0); g.add(sp);
    }
    const pl = new THREE.PointLight('#ffd9a8', 0.55, 6, 2);
    pl.position.set(0, 2.7, 0); g.add(pl);
    /* 리본 장식 */
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.5), cloth('#f7a8c4', 1.2));
    ribbon.position.set(0.12, 1.9, 0.08); g.add(ribbon);
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 배치
   * ============================================================ */
  const spots = {};
  G.spots = spots;
  const put = (key, obj, x, z, rot, yOff) => {
    if (!obj) return null;
    obj.position.set(x, gy(x, z) + (yOff || 0), z);
    obj.rotation.y = rot == null ? 0 : rot;
    grp().add(obj);
    spots[key] = { x, z, group: obj };
    return obj;
  };

  G.placeAll = function(){
    const B = W.buildings || {};
    const f = B.forge, s = B.warehouse;
    /* 1) 소원 우물 — 광장 동쪽 */
    put('well', wishingWell(), 6.4, 6.0, -0.4);
    if (spots.well) grp().add(disk(6.4, 6.0, null, '#8fd8f2', 1.5));
    /* 2) 이정표(마을→1구역 길목) & 퀘스트 게시판(광장 남쪽) */
    put('sign', signpost(), 3.4, -20.5, 0.2);
    put('quest', questBoard(), 9.6, -2.0, -2.5);
    /* 3) 벤치·정자 */
    put('bench', bench(), 11.6, 4.2, -2.2);
    put('bench2', bench(), -31.0, -3.4, 1.4);
    put('pavilion', pavilion(), -13.2, 13.4, 0.5);
    /* 4) 오크통·보급 상자 */
    const barrels = [[-7.6, -16.4], [12.2, -13.2], [-2.4, -22.6], [15.0, 8.2]];
    barrels.forEach(([x, z], i) => {
      const o = i % 2 ? supplyCrate() : barrel();
      put('break' + i, o, x, z, i * 1.3);
      if (o) registerBreakable(o, x, z);
    });
    /* 5) 무기·방패 거치대 */
    if (f){
      const x = f.x + Math.sin(f.rot) * 4.2 - 2.4, z = f.z + Math.cos(f.rot) * 4.2 - 0.2;
      put('rack', weaponRack(), x, z, f.rot + 1.5);
    }
    /* 6) 탐험 캠프 (2·3구역 중간) */
    put('camp2', tentCamp(), 50.0, -34.0, 0.8);
    put('camp3', tentCamp(), 90.0, 12.0, -0.6);
    /* 7) 고양이 수호 석상(4구역 입구) · 룬 오벨리스크(5구역 입구) */
    put('statue', guardianStatue(), 47.6, 33.4, -0.7);
    put('obelisk', runeObelisk(), 1.4, 52.4, 0.3);
    /* 8) 상인 목재 수레 — 상점 앞 */
    if (s){
      const x = s.x + Math.sin(s.rot) * 4.6 + 2.2, z = s.z + Math.cos(s.rot) * 4.6 + 0.8;
      put('cart', cart(), x, z, s.rot + 1.2);
    }
    /* 9) 아치형 원목 다리 + 시냇물 (들판 길목) */
    const bx = 0, bz = -29.5;
    grp().add(brook(bx, bz, 0.0, 8.4, 3.0));
    put('bridge', archedBridge(4.0, 2.6), bx, bz, 0);
    /* 10) 마법 책장·물약 선반 — 마법 상점 앞 */
    if (s){
      const x = s.x + Math.sin(s.rot) * 4.0 - 2.6, z = s.z + Math.cos(s.rot) * 4.0 - 0.4;
      put('shelf', magicShelf(), x, z, s.rot + 0.9);
    }

    /* ================= 새 프롭 10종 ================= */
    /* 11) 목재 망루 & 깃발 — 마을 동쪽 언덕 */
    put('watch', watchtower(), 23.4, -6.2, -0.7);
    /* 12) 하트 연꽃 연못 — 정자 옆 */
    put('pond', lotusPond(), -16.4, 5.0, 0);
    /* 13) 고대 룬 아치 게이트 — 4·5구역 입구 */
    for (const br of (W.barriers || [])){
      if (br.zone !== 4 && br.zone !== 5) continue;
      const arch = runeArch();
      if (!arch) continue;
      arch.position.set(br.x, gy(br.x, br.z), br.z);
      arch.rotation.y = br.rot;
      grp().add(arch);
      spots['arch' + br.zone] = { x: br.x, z: br.z, group: arch };
    }
    /* 14) 고양이 우체통 — 우체국 앞 (미건설 시 광장 동쪽) */
    (function (){
      const post = NH.Nyang911 && NH.Nyang911.builds && NH.Nyang911.builds.post;
      const px = post && post.group ? post.x + Math.sin(post.rot) * 2.9 + 1.1 : -11.4;
      const pz = post && post.group ? post.z + Math.cos(post.rot) * 2.9 : -13.6;
      put('postbox', catPostbox(), px, pz, post && post.group ? post.rot + 0.4 : 0.4);
    })();
    /* 15) 파스텔 꽃 화단 3곳 */
    put('bed1', flowerBed(1.5, 0.72), 2.6, 12.4, 0.15);
    put('bed2', flowerBed(1.2, 0.66), -10.2, 8.6, -1.1);
    put('bed3', flowerBed(1.4, 0.7), 13.8, -12.0, 0.6);
    /* 16) 바닷가 파라솔 & 선베드 */
    put('parasol', parasolSet(), -37.6, -8.4, 1.1);
    /* 17) 대장간 용광로 */
    if (f){
      const x = f.x + Math.sin(f.rot) * 3.2 + 2.6, z = f.z + Math.cos(f.rot) * 3.2 + 1.4;
      put('furnace', forgeFurnace(), x, z, f.rot + 0.6);
    }
    /* 18) 보석 진열대 — 상점 앞 */
    if (s){
      const x = s.x + Math.sin(s.rot) * 4.4 - 0.6, z = s.z + Math.cos(s.rot) * 4.4 + 1.6;
      put('gems', gemDisplay(), x, z, s.rot + 1.9);
    }
    /* 19) 통나무 징검다리 — 들판 두 번째 시냇물 */
    grp().add(brook(-13.5, -33.5, 0.9, 7.0, 2.6));
    put('logBridge', logBridge(3.2, 2.0), -13.5, -33.5, 0.9);
    /* 20) 축제 등불 기둥 2곳 */
    put('lantern1', lanternPole(), -1.8, 9.6, 0);
    put('lantern2', lanternPole(), -10.6, 16.2, 1.2);

    G.counts = {
      well: !!spots.well, sign: !!spots.sign, quest: !!spots.quest,
      bench: (spots.bench ? 1 : 0) + (spots.bench2 ? 1 : 0), pavilion: !!spots.pavilion,
      barrels: barrels.length, rack: !!spots.rack,
      camps: (spots.camp2 ? 1 : 0) + (spots.camp3 ? 1 : 0),
      statue: !!spots.statue, obelisk: !!spots.obelisk,
      cart: !!spots.cart, bridge: !!spots.bridge, shelf: !!spots.shelf,
      watchtower: !!spots.watch, pond: !!spots.pond,
      runeArch: (spots.arch4 ? 1 : 0) + (spots.arch5 ? 1 : 0), postbox: !!spots.postbox,
      flowerBeds: (spots.bed1 ? 1 : 0) + (spots.bed2 ? 1 : 0) + (spots.bed3 ? 1 : 0),
      parasol: !!spots.parasol, furnace: !!spots.furnace, gemDisplay: !!spots.gems,
      logBridge: !!spots.logBridge,
      lanterns: (spots.lantern1 ? 1 : 0) + (spots.lantern2 ? 1 : 0)
    };
  };

  /* 부숴지는 오브젝트 등록 (기존 파괴 시스템에 얹는다) */
  function registerBreakable(g, x, z){
    if (!NH.Destruct || !NH.Destruct.smash) return;
    const obj = {
      kind: 'smash', type: 'v38', x, z, group: g,
      alive: true, hitsLeft: 3, maxHits: 3, respawnAt: 0, wobble: 0, flash: 0,
      sway: 0, scale: g.scale.x || 1, baseY: g.position.y, v38candy: true
    };
    g.userData.mats = NH.Parts.collectMats(g);
    g.userData.chip = '#d9b083';
    NH.Destruct.smash.push(obj);
  }

  /* ============================================================
   * 상호작용 (우물 소원 · 휴식 회복 · 캠프 회복)
   * ============================================================ */
  let wishCd = 0, restHintAt = 0, wishHintAt = 0;
  G.update = function(dt, elapsed){
    const hero = NH.Hero && NH.Hero.pos;
    /* 불꽃 흔들림 */
    for (const fr of fireRefs){
      const k = 0.88 + Math.sin((elapsed || 0) * 9.3) * 0.08 + Math.sin((elapsed || 0) * 21.7) * 0.04;
      fr.light.intensity = fr.base * k;
      fr.flames.forEach((f, i) => { f.scale.y = 0.9 + Math.sin((elapsed || 0) * (7 + i) + i) * 0.12; });
    }
    if (!hero) return;
    const near = (key, d) => {
      const sp = spots[key];
      if (!sp) return false;
      return Math.hypot(hero.x - sp.x, hero.z - sp.z) < d;
    };
    /* 소원 우물 */
    if (wishCd > 0) wishCd -= dt;
    if (near('well', 2.3) && wishCd <= 0){
      wishCd = 55;
      const st = NH.Progress.state;
      const luck = Math.random();
      let msg = '';
      if (luck < 0.55){
        const gold = 40 + Math.floor(Math.random() * 90);
        st.gold = (st.gold || 0) + gold;
        msg = '🪙 소원을 빌었어요 · ' + gold + '골드가 우물에서 퐁!';
      } else if (luck < 0.85){
        const gems = 1 + Math.floor(Math.random() * 2);
        st.gems = (st.gems || 0) + gems;
        msg = '💎 소원을 빌었어요 · 보석 ' + gems + '개를 얻었어요';
      } else {
        msg = '✨ 소원을 빌었어요 · 오늘은 행운이 함께할 것 같아요';
      }
      try {
        NH.Progress.saveSoon && NH.Progress.saveSoon();
        NH.UI.toast(msg, 'gold');
        NH.UI.updateWallet && NH.UI.updateWallet();
        const sp = spots.well;
        NH.FX.spawnSparks(new THREE.Vector3(sp.x, gy(sp.x, sp.z) + 1.1, sp.z), '#bfe9f7', 16, { speed: 2.4, up: 3.2, life: 0.7 });
        NH.FX.ring(new THREE.Vector3(sp.x, gy(sp.x, sp.z) + 0.06, sp.z), '#8fd8f2', { to: 2.2, life: 0.5, from: 0.3 });
      } catch (e){}
    } else if (near('well', 3.2) && wishHintAt < (elapsed || 0)){
      wishHintAt = (elapsed || 0) + 26;
      try { NH.UI.hint('소원 우물 · 가까이 서면 소원을 빌 수 있어요', 1600); } catch (e){}
    }
    /* 벤치·정자·캠프 휴식 회복 */
    const resting = near('bench', 1.8) || near('bench2', 1.8) || near('pavilion', 2.6) || near('camp2', 3.0) || near('camp3', 3.0);
    if (resting && NH.Progress && NH.Progress.state){
      const st = NH.Progress.state;
      const hpMax = NH.Progress.hpMax ? NH.Progress.hpMax() : 100;
      if (st.hp != null && st.hp < hpMax){
        st.hp = Math.min(hpMax, st.hp + hpMax * 0.06 * dt);
        if (restHintAt < (elapsed || 0)){
          restHintAt = (elapsed || 0) + 14;
          try { NH.UI.hint('🍵 쉼터에서 잠깐 쉬는 중 · 체력이 회복돼요', 1500); } catch (e){}
        }
      }
    }
    /* 룬 오벨리스크 반짝임 */
    const ob = spots.obelisk;
    if (ob && Math.random() < dt * 1.2){
      try { NH.FX.spawnSparks(new THREE.Vector3(ob.x, gy(ob.x, ob.z) + 2.2, ob.z), '#c9b6ff', 2, { speed: 0.6, up: 1.2, life: 0.6 }); } catch (e){}
    }
  };
})();
