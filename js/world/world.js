/* ============================================================
 * 냥이 무쌍 · 3D 월드
 * 지형 3단 고저차(해변 0 → 숲 고원 1.8 → 절벽 제단 3.6) · 곡선 흙길
 * 해안선 · 절벽/경사로 충돌 · 채집노드 · 장벽 · 마을
 * ============================================================ */
window.NH = window.NH || {};

NH.World = {
  scene: null, camera: null, renderer: null, camRig: null, container: null,
  obstacles: [], nodes: [], chests: [], teleports: [], hazards: [],
  buildings: {}, barriers: [], campItems: {},
  hero: null,
  /* 4차: 시야 1.65배 확장 (dist 14.8 → 24.4, fov 36 → 47, 각도 52°) / 9-1차: 주인공 2배에 맞춰 27.6 */
  CAM: { pitch: 52 * Math.PI / 180, yaw: 0, dist: 29.6, fov: 47, smooth: 0.16, lead: 0.14, ahead: 1.2 },
  camState: { pos: new THREE.Vector3(), target: new THREE.Vector3(), dist: 29.6, shake: 0, shakeT: 0 },
  shakeEnabled: true,
  zoneFog: [
    { fog: '#bfe6d8', sky: '#ffffff', hemi: '#cfeeff', ground: '#6fa87a' },
    { fog: '#7fb0b0', sky: '#c9e6ee', hemi: '#b8dcff', ground: '#4a6b62' },
    { fog: '#4a3f6e', sky: '#c8b4ff', hemi: '#b09cff', ground: '#3a2f4d' }
  ],
  bounds: { minX: -76, maxX: 58, minZ: -112, maxZ: 34 },
  /* 9-1차: 마을 세이프 존 = 광장 + 5대 거점 전체를 감싼다 */
  camp: { x: 0, z: 0, radius: 15.2 },
  /* 광장(돌바닥·경계석) 반경 — 세이프 존과 분리 */
  plazaR: 6.9,
  /* 5차: 마을 절대 안전구역 (마을 반경 + 1.5m) */
  SAFE_R: 16.7,
  /* 9-1차: 마을 5대 거점 좌표 (원점 광장 기준) */
  hubs: {
    shop:    { x: -11, z: -9 },   /* 상점/교환소 */
    forge:   { x:  11, z: -9 },   /* 대장간 */
    barn:    { x: -13, z:  3 },   /* 수거 창고 */
    factory: { x:  13, z:  3 },   /* 가공 공장 */
    wheat:   { x:   0, z: 13 }    /* 밀밭 */
  },
  /* ---------- 지형 ---------- */
  tiers: [
    /* 북쪽 계단/포털 출구를 10.6m로 확장 (기존 6.5m) */
    { z: -15, y0: 0.0, y1: 1.8, ramps: [[-8.8, 1.8], [16, 23]] },
    { z: -29, y0: 1.8, y1: 3.6, ramps: [[-19, -12.5], [5, 12]] }
  ],
  /* 5차: 곡선 해안선 · 바다 · 무인도 */
  beach: { baseX: -43, waterY: -0.35, sandEnd: 5.0, shelfEnd: 7.0, minX: -61.5, curveAmp: 5.5, curveAmp2: 2.5 },
  island: { x: -57.5, z: -9.5, r: 5.0, y: 0.5 },
  /* 6-1차: 마을 외곽 평지 — 밀밭 부지 / 빵집 부지 (9-1차: 남쪽 거점으로 이동) */
  farm: {
    wheat: { x: 0, z: 13, w: 6.8, d: 7.6, r: 4.0 },
    bakery: { x: -8.8, z: 11.4, r: 2.7 }
  },
  /* 6-2차: 2차 가공 공장 3종 · 일꾼 오두막 3종 · 수거 창고 · 무역선
     9-1차: 가공 공장 거점(+13,+3) 안쪽 클러스터로 재배치 */
  factoryPos: {
    sawmill: { x: 17.8, z: 0.8, r: 2.2 },
    brickkiln: { x: 18.3, z: 6.5, r: 2.2 },
    smelter: { x: 12.2, z: 8.9, r: 2.2 }
  },
  hutPos: {
    lumber: { x: -20.6, z: -2.2, r: 2.0 },
    miner: { x: 20.8, z: -4.8, r: 2.0 },
    farmer: { x: 7.4, z: 18.2, r: 2.0 }
  },
  barnPos: { x: -13, z: 3, r: 2.3 },
  shipPos: { x: -49.2, z: 16.0, rot: Math.PI / 2, deck: { x: -45.8, z: 16.0, r: 2.1 } },
  water: null, foam: null, foamMesh: null, pathMesh: null, fishZones: [],

  /* 해안선 X 좌표 (z에 따라 부드럽게 굽는다) */
  getCoastlineX(z){
    const B = this.beach;
    return B.baseX + Math.sin(z * 0.08) * B.curveAmp + Math.cos(z * 0.19) * B.curveAmp2;
  },
  /* 수심 (양수면 물속) */
  waterDepth(x, z){
    return this.beach.waterY - this.getGroundHeight(x, z);
  },
  isSwimWater(x, z){ return this.waterDepth(x, z) > 0.55; },

  islandHeight(x, z){
    const I = this.island;
    const d = Math.hypot(x - I.x, z - I.z);
    if (d > I.r) return -99;
    const k = 1 - d / I.r;
    return -0.62 + (I.y + 0.62) * Math.pow(k, 0.55);
  },

  /* ================= 높이 함수 ================= */
  getGroundHeight(x, z){
    let y = 0;
    /* 단차(절벽) — 경사로 구간에서는 완만한 램프 */
    for (const e of this.tiers){
      let inRamp = false;
      for (const r of e.ramps){ if (x >= r[0] && x <= r[1]){ inRamp = true; break; } }
      const half = inRamp ? 2.6 : 0.4;
      let t = (e.z + half - z) / (half * 2);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const sm = t * t * (3 - 2 * t);
      y += (e.y1 - e.y0) * sm;
    }
    /* 서쪽 곡선 해안선: 육지 높이를 해안가에서 0으로 부드럽게 낮춘 뒤 모래→바다 */
    const B = this.beach;
    const cx = this.getCoastlineX(z);
    if (x < cx + 8 && y > 0){
      const k = Math.min(1, Math.max(0, (cx + 8 - x) / 8));
      y *= (1 - k);
    }
    if (x < cx){
      const d = cx - x;
      if (d < B.sandEnd){
        y += -0.50 * (d / B.sandEnd);
      } else if (d < B.shelfEnd){
        y += -0.50 - 0.45 * ((d - B.sandEnd) / (B.shelfEnd - B.sandEnd));
      } else {
        y += -0.95 - Math.min(2.7, (d - B.shelfEnd) * 0.42);
      }
    }
    /* 무인도(모래톱) */
    const ih = this.islandHeight(x, z);
    if (ih > y) y = ih;
    return y;
  },

  /* 물에 빠지지 않게 / 절벽을 못 넘게 */
  clampCliff(pos, radius, prevZ){
    /* 먼바다 외곽 경계 (해안선에서 13.6m) */
    const cx = this.getCoastlineX(pos.z);
    const limitX = cx - 13.6;
    if (pos.x < limitX) pos.x = limitX;
    /* 무인도는 밟을 수 있으니 통과 */
    /* 9-1차: 해안 모래 경사 구간은 절벽 단차 차단 면제 (길 막힘 해소) */
    const sandBand = pos.x < cx + 8.5;
    /* 단차 경계(경사로 제외) */
    for (const e of this.tiers){
      if (prevZ == null) continue;
      if (sandBand) continue;
      const wasSouth = prevZ > e.z;
      const isSouth = pos.z > e.z;
      if (wasSouth === isSouth) continue;
      let inRamp = false;
      for (const r of e.ramps){ if (pos.x >= r[0] - 0.4 && pos.x <= r[1] + 0.4){ inRamp = true; break; } }
      if (inRamp) continue;
      pos.z = e.z + (wasSouth ? 1 : -1) * (radius + 0.18);
    }
    return pos;
  },

  init(container){
    this.container = container;
    this.SAFE_R = this.camp.radius + 1.5;
    if (THREE.ColorManagement) { THREE.ColorManagement.enabled = true; if ('legacyMode' in THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; }
    const W = container.clientWidth || 390, H = container.clientHeight || 844;

    const canvas = document.createElement('canvas');
    const attrs = {
      antialias: false, alpha: false, depth: true, stencil: false,
      powerPreference: 'default', failIfMajorPerformanceCaveat: false, premultipliedAlpha: false
    };
    let ctx = null;
    try { ctx = canvas.getContext('webgl2', attrs); } catch (e) { ctx = null; }
    if (!ctx) { try { ctx = canvas.getContext('webgl', attrs); } catch (e) { ctx = null; } }
    if (!ctx) { try { ctx = canvas.getContext('experimental-webgl', attrs); } catch (e) { ctx = null; } }
    if (!ctx) throw new Error('WEBGL_BLOCKED');
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: canvas, context: ctx, antialias: false });
    } catch (e) {
      this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'default' });
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(W, H);
    canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
      NH.UI && NH.UI.toast && NH.UI.toast('그래픽 컨텍스트가 잠깐 끊겼어요. 화면을 새로고침합니다', 'warn');
      setTimeout(() => location.reload(), 1200);
    }, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if ('outputEncoding' in this.renderer) this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(new THREE.Color('#bfe6d8').getHex(), 0.0085);
    if (NH.Fly) NH.Fly.init(this.scene);

    this.camera = new THREE.PerspectiveCamera(this.CAM.fov, W / H, 0.1, 420);
    this.scene.add(this.camera);
    this.camRig = this.camera;

    this._lights();
    this._sky();
    this._ground();
    this._cliffs();
    this._beach();
    this._decor();
    this._boundary();
    this._camp();
    this._camps();
    this._barriers();
    this._nodes();
    this._chests();
    this._teleports();
    this._hazards();
    this._buildings();
    this._town();
    this._hubSigns();
    this._fish();
    if (NH.Farm && NH.Farm.init) NH.Farm.init();
    if (NH.Factory && NH.Factory.init) NH.Factory.init();
    if (NH.Workers && NH.Workers.init) NH.Workers.init();
    if (NH.Trade && NH.Trade.init) NH.Trade.init();
    if (NH.Construction && NH.Construction.init) NH.Construction.init();

    /* 7차: 오버월드 그룹 — 던전 진입 시 통째로 visible=false (씬 전환으로 갱신·렌더 절약) */
    this.overworldGroup = new THREE.Group();
    this.overworldGroup.name = 'overworldGroup';
    const keep = new Set([this.camera, this.hemi, this.sun, this.sun.target]);
    const kids = this.scene.children.slice();
    for (const o of kids){ if (keep.has(o)) continue; this.overworldGroup.add(o); }
    this.scene.add(this.overworldGroup);

    this.camera.position.set(0, 14 + 20, 24);
    this.camera.lookAt(0, 0, 0);
    return this;
  },

  _lights(){
    const hemi = new THREE.HemisphereLight('#cfeaff', '#4d7a58', 0.26);
    this.scene.add(hemi);
    this.hemi = hemi;

    const dir = new THREE.DirectionalLight('#fff0cc', 0.6);
    dir.position.set(14, 26, 12);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 90;
    const s = 24;
    dir.shadow.camera.left = -s; dir.shadow.camera.right = s;
    dir.shadow.camera.top = s; dir.shadow.camera.bottom = -s;
    dir.shadow.bias = -0.0008;
    dir.shadow.normalBias = 0.02;
    this.scene.add(dir);
    this.scene.add(dir.target);
    this.sun = dir;

    const fill = new THREE.DirectionalLight('#8fb0ff', 0.34);
    fill.position.set(-12, 10, -14);
    this.scene.add(fill);
  },

  _sky(){
    const canvas = document.createElement('canvas');
    canvas.width = 16; canvas.height = 256;
    const g = canvas.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#3f6fd6');
    grd.addColorStop(0.35, '#8fd0ee');
    grd.addColorStop(0.62, '#cfeee4');
    grd.addColorStop(0.78, '#ffe6c4');
    grd.addColorStop(1, '#c9e8dc');
    g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
    const tex = new THREE.CanvasTexture(canvas);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(240, 24, 16), mat);
    sky.position.set(0, 0, -30);
    this.scene.add(sky);
    this.sky = sky;
  },

  /* ---------- 잔디 텍스처 (밝은 풀 + 중간 녹색 + 이끼) ---------- */
  _grassTex(){
    if (this._gTex) return this._gTex;
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#e8f3e0'; g.fillRect(0, 0, 512, 512);
    /* 이끼 얼룩 — 명암 차이를 아주 미세하게 */
    for (let i = 0; i < 170; i++){
      g.fillStyle = 'rgba(150,190,140,' + (0.04 + Math.random() * 0.09) + ')';
      g.beginPath();
      g.ellipse(Math.random() * 512, Math.random() * 512, 14 + Math.random() * 46, 10 + Math.random() * 30, Math.random() * 3, 0, 6.3);
      g.fill();
    }
    /* 풀잎 */
    for (let i = 0; i < 2600; i++){
      const x = Math.random() * 512, y = Math.random() * 512;
      const r = Math.random();
      g.strokeStyle = r > 0.66 ? 'rgba(255,255,255,0.18)' : r > 0.33 ? 'rgba(96,150,90,0.18)' : 'rgba(60,110,70,0.15)';
      g.lineWidth = 1 + Math.random();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 3, y - 3 - Math.random() * 7); g.stroke();
    }
    /* 작은 꽃 · 돌무늬 */
    for (let i = 0; i < 140; i++){
      const x = Math.random() * 512, y = Math.random() * 512, r = 1.2 + Math.random() * 2.2;
      g.fillStyle = Math.random() < 0.45 ? 'rgba(255,246,205,0.5)' : Math.random() < 0.6 ? 'rgba(255,205,225,0.35)' : 'rgba(190,190,180,0.3)';
      g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
    }
    /* 밝은 하이라이트 */
    for (let i = 0; i < 600; i++){
      g.fillStyle = 'rgba(255,255,255,' + (0.04 + Math.random() * 0.09) + ')';
      g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2.0, 0, 6.3); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    /* 월드 크기(210×250m)에 맞춰 타일을 약 3.2m로 통일 — 네모 판처럼 보이지 않게 */
    t.repeat.set(64, 76);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    if (this.renderer) t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this._gTex = t;
    return t;
  },

  _ground(){
    const w = 210, d = 250, segW = 132, segD = 140;
    const geo = new THREE.PlaneGeometry(w, d, segW, segD);
    geo.rotateX(-Math.PI / 2);
    const colors = [];
    const zoneColors = [
      new THREE.Color('#4f9a6a'), new THREE.Color('#3f8257'),
      new THREE.Color('#37705f'), new THREE.Color('#2a564c'),
      new THREE.Color('#3a3256'), new THREE.Color('#2a2440')
    ];
    const pos = geo.attributes.position;
    const sand = new THREE.Color('#E8CFA0');
    const wetSand = new THREE.Color('#C9AE7C');
    const seabed = new THREE.Color('#7FA79C');
    const B = this.beach;
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), z = pos.getZ(i) - 40;
      pos.setZ(i, z);
      const cx = this.getCoastlineX(z);
      const dCoast = cx - x;
      const edge = Math.max(0, Math.abs(x) - 46) / 14;
      const edgeZ = Math.max(0, z - 22) / 14;
      const rr = Math.hypot(x, z);
      const flat = rr < 14 ? 0 : Math.min(1, (rr - 14) / 9);
      const ripple = Math.sin(x * 0.35) * Math.cos(z * 0.3) * 0.16 * (1 - Math.min(1, edge)) * flat;
      /* 경계 언덕 (동쪽/남쪽 끝) — 바다 쪽은 언덕 없음 */
      const westMask = dCoast > -6 ? 0 : 1;
      const hill = Math.pow(Math.max(edge, edgeZ), 2) * 4.6 * (x > 0 || z > 0 ? 1 : 0.2) * (dCoast > 2 ? 1 : 0.15 * westMask);
      let h = this.getGroundHeight(x, z) + hill + ripple;
      pos.setY(i, h);
      const t = z > -30 ? 0 : z > -36 ? (z + 36) / 6 : (z > -62 ? 1 : (z > -68 ? (-62 - z) / 6 : 2));
      let c;
      if (t === 0) c = zoneColors[0].clone().lerp(zoneColors[1], Math.abs(Math.sin(x * 0.08 + z * 0.05)) * 0.5);
      else if (t === 1) c = zoneColors[2].clone().lerp(zoneColors[3], Math.abs(Math.sin(x * 0.07)) * 0.5);
      else if (t === 2) c = zoneColors[4].clone().lerp(zoneColors[5], Math.abs(Math.sin(x * 0.09)) * 0.5);
      else if (t > 0 && t < 1) c = zoneColors[0].clone().lerp(zoneColors[2], t);
      else c = zoneColors[2].clone().lerp(zoneColors[4], t - 1);
      /* 모래사장 → 젖은 모래 → 해저 (잔디 텍스처와 분리) */
      if (dCoast > -1.6){
        const k = Math.min(1, (dCoast + 1.6) / 2.2);
        c.lerp(sand, k);
        if (dCoast > B.sandEnd * 0.62){
          c.lerp(wetSand, Math.min(1, (dCoast - B.sandEnd * 0.62) / 2.2) * 0.8);
        }
        if (dCoast > B.shelfEnd){
          c.lerp(seabed, Math.min(1, (dCoast - B.shelfEnd) / 6) * 0.85);
        }
      }
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const gtex = this._grassTex();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0, map: gtex });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.ground = ground;

    /* ---------- 곡선 흙길 (마을 ↔ 무리 거점) ---------- */
    const MAIN = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.6, 0, 32), new THREE.Vector3(7.2, 0, 24), new THREE.Vector3(7.6, 0, 18),
      new THREE.Vector3(4.9, 0, 13.4), new THREE.Vector3(2.0, 0, 7.6),
      new THREE.Vector3(0.2, 0, 0), new THREE.Vector3(-2.0, 0, -6), new THREE.Vector3(1.6, 0, -18),
      new THREE.Vector3(-1.0, 0, -25), new THREE.Vector3(2.2, 0, -33), new THREE.Vector3(-2.6, 0, -43),
      new THREE.Vector3(1.4, 0, -54), new THREE.Vector3(-1.8, 0, -64), new THREE.Vector3(2.6, 0, -74),
      new THREE.Vector3(-2.0, 0, -84), new THREE.Vector3(1.8, 0, -95), new THREE.Vector3(0, 0, -106)
    ]);
    this.mainPath = MAIN;
    const curves = [MAIN];
    /* 9-1차: 광장 → 5대 거점 길 */
    const hubPaths = [
      [[-4.6, -3.9], [-6.6, -5.6], [-8.4, -7.2]],       /* 상점 */
      [[4.6, -3.9], [6.6, -5.6], [8.4, -7.2]],          /* 대장간 */
      [[-5.3, 1.0], [-8.2, 1.8], [-10.6, 2.7]],         /* 수거 창고 */
      [[5.3, 1.0], [8.2, 1.8], [10.6, 2.7]],            /* 가공 공장 */
      [[0.9, 5.6], [1.4, 7.6], [1.2, 9.0]],             /* 밀밭 */
      [[-3.9, 4.6], [-6.0, 6.6], [-7.4, 9.4]]           /* 빵집 */
    ];
    for (const hp of hubPaths){
      curves.push(new THREE.CatmullRomCurve3(hp.map(p => new THREE.Vector3(p[0], 0, p[1]))));
    }
    /* 무리 거점으로 이어지는 가지길 */
    for (const zi of [1, 2, 3]){
      for (const c of (NH_DATA.CAMPS[zi] || [])){
        if (Math.abs(c.x) < 4) continue;
        const p = this.pathPointAtZ(c.z);
        if (!p) continue;
        const mid = new THREE.Vector3((p.x + c.x) / 2, 0, (p.z + c.z) / 2 + (Math.random() - 0.5) * 1.5);
        curves.push(new THREE.CatmullRomCurve3([p.clone(), mid, new THREE.Vector3(c.x, 0, c.z)]));
      }
    }
    const path = NH.Props.pathRibbon(curves, 2.4);
    this.scene.add(path);
    this.pathMesh = path;

    /* 길 위 징검다리 + 자갈 */
    const stones = [];
    for (let i = 0; i < 54; i++){
      const u = i / 54;
      const p = MAIN.getPointAt(u);
      stones.push([p.x + (Math.random() - 0.5) * 1.1, p.z, Math.random() * 3, 0.6 + Math.random() * 0.5]);
    }
    this.pathStones = NH.Props.steppingStones(stones);
    this.scene.add(this.pathStones);

    /* 잔디 */
    const grass = NH.Props.grass(3200, 120, z => (z - 32) > -34 ? 0 : (z - 32) > -68 ? 1 : 2, {
      center: { x: 0, z: -32 },
      yFn: (x, z) => this.getGroundHeight(x, z) - 0.02,
      skip: (x, z) => x < this.getCoastlineX(z) + 1.2 || this.spawnBlocked(x, z)
    });
    this.scene.add(grass);
    this.grass = grass;

    /* 풀숲 뭉치 · 야생화 */
    const clumps = NH.Props.grassClumps(150, 6, 34, { x: 0, z: -40 });
    this.scene.add(clumps);
    const flowersA = NH.Props.flowers(300, 62);
    flowersA.position.set(4, 0, 2);
    this.scene.add(flowersA);
    const flowersB = NH.Props.flowers(260, 58);
    flowersB.position.set(0, 0, -58);
    this.scene.add(flowersB);
  },

  /* 길 위 특정 z에 해당하는 점 (가지길 시작점) */
  pathPointAtZ(z){
    if (!this.mainPath) return null;
    let best = null, bd = 1e9;
    for (let i = 0; i <= 60; i++){
      const p = this.mainPath.getPointAt(i / 60);
      const d = Math.abs(p.z - z);
      if (d < bd){ bd = d; best = p; }
    }
    return best;
  },

  /* ---------- 절벽 벽면 + 경사로 ---------- */
  _cliffs(){
    const rockMat = NH.Parts.clay('#7d8496', { map: NH.Parts.tex('rock'), roughness: 0.95 });
    const rockMat2 = NH.Parts.clay('#636a7e', { map: NH.Parts.tex('rock'), roughness: 0.95 });
    const mossMat = NH.Parts.clay('#4f8f63', { map: NH.Parts.tex('leaf'), roughness: 0.9 });
    const grassTop = NH.Parts.clay('#59a873', { map: NH.Parts.tex('leaf'), roughness: 0.9 });
    const W = 58, X0 = -46;
    const blocks = 34;
    for (const e of this.tiers){
      const h = e.y1 - e.y0;
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), rockMat, blocks * 2 + 8);
      const inst2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), rockMat2, blocks + 8);
      inst.castShadow = true; inst.receiveShadow = true;
      const d = new THREE.Object3D();
      let n = 0, n2 = 0;
      const stepX = (W - X0) / blocks;
      for (let i = 0; i < blocks; i++){
        const x0 = X0 + i * stepX + stepX * 0.5;
        let inRamp = false;
        for (const r of e.ramps){ if (x0 > r[0] - 0.8 && x0 < r[1] + 0.8){ inRamp = true; break; } }
        if (inRamp) continue;
        const hh = h * (0.92 + Math.random() * 0.12);
        d.position.set(x0, e.y0 + hh / 2 - 0.1, e.z + 0.15 + (Math.random() - 0.5) * 0.2);
        d.rotation.set(0, (Math.random() - 0.5) * 0.12, 0);
        d.scale.set(stepX * 1.06, hh, 2.4 + Math.random() * 0.9);
        d.updateMatrix(); inst.setMatrixAt(n++, d.matrix);
        /* 절벽 위 잔디 덮개 */
        d.position.set(x0, e.y0 + hh + 0.02, e.z - 0.85);
        d.rotation.set(0, 0, 0);
        d.scale.set(stepX * 1.02, 0.35, 2.6);
        d.updateMatrix(); inst.setMatrixAt(n++, d.matrix);
        /* 바위 파편 */
        if (i % 2 === 0){
          d.position.set(x0 + (Math.random() - 0.5) * 1.4, e.y0 + 0.35, e.z + 1.5 + Math.random()*0.6);
          d.rotation.set(Math.random(), Math.random() * 3, Math.random());
          d.scale.setScalar(0.7 + Math.random() * 0.8);
          d.updateMatrix(); inst2.setMatrixAt(n2++, d.matrix);
        }
      }
      inst.count = n; inst2.count = n2;
      inst.instanceMatrix.needsUpdate = true; inst2.instanceMatrix.needsUpdate = true;
      this.scene.add(inst); this.scene.add(inst2);
    }
    /* 경사로 돌계단 */
    for (const e of this.tiers){
      for (const r of e.ramps){
        const cx = (r[0] + r[1]) / 2;
        const wdt = r[1] - r[0];
        const steps = 7;
        for (let i = 0; i < steps; i++){
          const u = i / (steps - 1);
          const z = (e.z + 2.6) - u * 5.2;
          const y = this.getGroundHeight(cx, z);
          /* 윗면은 지형 +0.15m 위, 두께 0.85m로 땅속에 깊이 박아 잔디 관통·Z파이팅 방지 */
          const slab = NH.Parts.box(wdt * 0.94, 0.85, 0.95, i % 2 ? rockMat : rockMat2);
          slab.position.set(cx + (Math.random() - 0.5) * 0.18, y + 0.15 - 0.425, z);
          slab.rotation.y = (Math.random() - 0.5) * 0.06;
          slab.receiveShadow = true;
          this.scene.add(slab);
        }
        /* 경사로 입구 표지 기둥 */
        for (const s of [-1, 1]){
          const post = NH.Parts.cyl(0.1, 0.13, 1.1, NH.Parts.clay('#6b4620', { roughness: 0.9 }), 6);
          post.position.set(cx + s * (wdt / 2 - 0.25), this.getGroundHeight(cx, e.z + 2.4) + 0.55, e.z + 2.4);
          this.scene.add(post);
          const lamp = NH.Parts.sph(0.11, NH.Parts.clay('#ffe6a8', { emissive: '#ffcf5c', emissiveIntensity: 1.5 }), 8);
          lamp.position.set(cx + s * (wdt / 2 - 0.25), this.getGroundHeight(cx, e.z + 2.4) + 1.15, e.z + 2.4);
          this.scene.add(lamp);
        }
      }
    }
    this.beach.mossMat = mossMat;
    this.grassTopMat = grassTop;
  },

  /* ---------- 해안선: 모래 · 바다 · 포말 ---------- */
  _beach(){
    const B = this.beach;
    /* --- 바다 수면 (넓고 탁 트인 청록색) --- */
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#0EA5E9', transparent: true, opacity: 0.88, roughness: 0.14, metalness: 0.2,
      emissive: '#0b6f9e', emissiveIntensity: 0.28
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(150, 300, 1, 1), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(B.baseX - 72, B.waterY, -40);
    this.scene.add(water);
    this.water = water;
    /* 깊은 바다 (외곽) */
    const deep = new THREE.Mesh(new THREE.PlaneGeometry(120, 300, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#0c6f9c', transparent: true, opacity: 0.96, roughness: 0.22, metalness: 0.28 }));
    deep.rotation.x = -Math.PI / 2;
    deep.position.set(B.baseX - 118, B.waterY - 0.04, -40);
    this.scene.add(deep);

    /* --- 곡선 해안선을 따라 흐르는 흰 파도(포말) 띠 --- */
    this.foamMesh = this._foamRibbon(0.0, 1.35, 0.9);
    this.foamMesh2 = this._foamRibbon(-1.5, 1.0, 0.45);

    /* 모래사장 디테일: 조개·불가사리·해변 바위 */
    const shellMat = NH.Parts.clay('#fff2e0', { roughness: 0.6 });
    const starMat = NH.Parts.clay('#ff9a6a', { roughness: 0.7 });
    for (let i = 0; i < 30; i++){
      const z = -100 + Math.random() * 130;
      const cx = this.getCoastlineX(z);
      const x = cx + 0.4 + Math.random() * 2.6;
      const y = this.getGroundHeight(x, z);
      if (Math.random() < 0.5){
        const sh = NH.Parts.sph(0.11, shellMat, 8);
        sh.position.set(x, y + 0.06, z); sh.scale.set(1, 0.45, 1.2); sh.rotation.y = Math.random() * 6;
        this.scene.add(sh);
      } else {
        const st = NH.Parts.star(0.14, starMat, 0.04);
        st.position.set(x, y + 0.05, z); st.rotation.x = -Math.PI / 2; st.rotation.z = Math.random() * 6;
        this.scene.add(st);
      }
    }
    for (let i = 0; i < 12; i++){
      const z = -96 + Math.random() * 120;
      const cx = this.getCoastlineX(z);
      const x = cx + 0.2 + Math.random() * 3.4;
      const rk = NH.Props.rock(0.3 + Math.random() * 0.5);
      rk.position.set(x, this.getGroundHeight(x, z), z);
      rk.rotation.y = Math.random() * 6;
      this.scene.add(rk);
    }
    /* 야자수 (해안선 모래사장) — 실제 채집 노드 */
    for (let i = 0; i < 9; i++){
      const z = -22 + i * 7.6 + Math.random() * 2.4;
      const cx = this.getCoastlineX(z);
      const x = cx + 0.9 + Math.random() * 1.4;
      if (this.blockedAt(x, z, 0.9)) continue;
      const n = this.addNode('palm', x, z, i % 2);
      if (!n) continue;
      n.group.scale.setScalar(0.82 + Math.random() * 0.3);
      n.scaleK = n.group.scale.x;
    }
    /* 짧은 나무 부두 (z=16 부근) */
    const dock = new THREE.Group();
    const wood = NH.Parts.clay('#8a6a45', { roughness: 0.9 });
    const woodD = NH.Parts.clay('#5b3d22', { roughness: 0.92 });
    for (let i = 0; i < 10; i++){
      const plank = NH.Parts.box(1.1, 0.1, 0.9, i % 2 ? wood : woodD);
      plank.position.set(-i * 0.95, 0.12, 0);
      dock.add(plank);
    }
    for (const s of [-1, 1]){
      for (let i = 0; i < 5; i++){
        const post = NH.Parts.cyl(0.09, 0.11, 1.7, woodD, 6);
        post.position.set(-i * 1.9, -0.4, s * 0.5);
        dock.add(post);
      }
    }
    const dockZ = 16, dockCx = this.getCoastlineX(dockZ);
    dock.position.set(dockCx - 0.2, 0.02, dockZ);
    dock.rotation.y = 0.05;
    this.scene.add(dock);

    /* --- 먼바다 경계 부표 + 암초 --- */
    const buoyMat = NH.Parts.clay('#EF4444', { roughness: 0.5 });
    const buoyTop = NH.Parts.clay('#FFFFFF', { roughness: 0.5 });
    for (let i = 0; i < 7; i++){
      const z = -86 + i * 18;
      const x = this.getCoastlineX(z) - 12.6;
      const g = new THREE.Group();
      const body = NH.Parts.sph(0.34, buoyMat, 12); body.scale.set(1, 0.9, 1); g.add(body);
      const top = NH.Parts.cone(0.2, 0.34, buoyTop, 8); top.position.y = 0.34; g.add(top);
      const glow = NH.Parts.glowSprite('#ff6b6b', 1.2, 0.35); glow.position.y = 0.2; g.add(glow);
      g.position.set(x, B.waterY + 0.05, z);
      this.scene.add(g);
    }
    for (let i = 0; i < 5; i++){
      const z = -70 + i * 22;
      const x = this.getCoastlineX(z) - 15.5;
      const rk = NH.Props.rock(0.7 + Math.random() * 0.6);
      rk.position.set(x, B.waterY - 0.25, z);
      rk.scale.set(1.2, 0.7, 1.2);
      this.scene.add(rk);
    }

    /* --- 무인도(모래톱): 야자수 + 보물상자 + 진주 조개 --- */
    this._island();
  },

  /* 곡선 포말 리본 메시 */
  _foamRibbon(off, width, opacity){
    const z0 = -112, z1 = 34, N = 96;
    const geo = new THREE.BufferGeometry();
    const verts = [], uvs = [], idx = [];
    for (let i = 0; i <= N; i++){
      const z = z0 + (z1 - z0) * (i / N);
      const cx = this.getCoastlineX(z) + off;
      verts.push(cx, 0, z);
      verts.push(cx - width, 0, z);
      uvs.push(i / 6, 0); uvs.push(i / 6, 1);
    }
    for (let i = 0; i < N; i++){
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const foamC = document.createElement('canvas'); foamC.width = 128; foamC.height = 32;
    const fx = foamC.getContext('2d');
    fx.clearRect(0, 0, 128, 32);
    fx.strokeStyle = 'rgba(255,255,255,0.95)'; fx.lineWidth = 3;
    for (let i = 0; i < 5; i++){
      fx.beginPath();
      for (let x = 0; x <= 128; x += 4){
        const y = 5 + i * 5.4 + Math.sin(x * 0.22 + i) * 1.6;
        if (x === 0) fx.moveTo(x, y); else fx.lineTo(x, y);
      }
      fx.stroke();
    }
    const tex = new THREE.CanvasTexture(foamC);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: opacity || 0.85, depthWrite: false, color: '#ffffff' });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 3;
    this.scene.add(mesh);
    return mesh;
  },

  _island(){
    const I = this.island, B = this.beach;
    /* 섬 위 모래 돔 */
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(I.r, 26, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#E8CFA0', roughness: 0.9 })
    );
    dome.scale.set(1, 0.16, 1);
    dome.position.set(I.x, -0.01, I.z);
    dome.receiveShadow = true;
    this.scene.add(dome);
    /* 야자수 3그루 — 실제 채집 노드 */
    const palmSpots = [[-1.4, -0.6], [1.5, -1.0], [0.2, 1.6]];
    for (const p of palmSpots){
      const n = this.addNode('palm', I.x + p[0], I.z + p[1], 0);
      if (!n) continue;
      n.group.position.y -= 0.05;
      n.group.scale.setScalar(0.9 + Math.random() * 0.25);
      n.scaleK = n.group.scale.x;
    }
    /* 보물상자 */
    const chest = NH.Props.chest();
    this.islandChest = { group: chest, x: I.x + 1.1, z: I.z + 0.9, hitsLeft: 3, maxHits: 3, alive: true, respawnAt: 0, kind: 'chest', wobble: 0 };
    chest.position.set(this.islandChest.x, this.getGroundHeight(this.islandChest.x, this.islandChest.z), this.islandChest.z);
    chest.rotation.y = -0.6;
    this.scene.add(chest);
    this.chests.push(this.islandChest);
    /* 진주 조개 무더기 */
    const shellMat = NH.Parts.clay('#FCE4EC', { roughness: 0.45 });
    const pearlMat = NH.Parts.clay('#FFFFFF', { emissive: '#ffffff', emissiveIntensity: 0.45, roughness: 0.2 });
    for (let i = 0; i < 8; i++){
      const a = Math.random() * Math.PI * 2, r = Math.random() * 2.6;
      const x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r;
      if (Math.hypot(x - this.islandChest.x, z - this.islandChest.z) < 0.8) continue;
      const y = this.getGroundHeight(x, z);
      if (y < B.waterY + 0.03) continue;
      const sh = NH.Parts.sph(0.14, shellMat, 10);
      sh.position.set(x, y + 0.05, z); sh.scale.set(1.1, 0.5, 1); sh.rotation.y = Math.random() * 6;
      this.scene.add(sh);
      const pr = NH.Parts.sph(0.045, pearlMat, 8);
      pr.position.set(x, y + 0.12, z);
      this.scene.add(pr);
    }
    /* 해변 불가사리 */
    for (let i = 0; i < 3; i++){
      const a = Math.random() * Math.PI * 2;
      const x = I.x + Math.cos(a) * (I.r - 0.9), z = I.z + Math.sin(a) * (I.r - 0.9);
      const st = NH.Parts.star(0.16, NH.Parts.clay('#ff9a6a', { roughness: 0.7 }), 0.04);
      st.position.set(x, this.getGroundHeight(x, z) + 0.05, z);
      st.rotation.x = -Math.PI / 2; st.rotation.z = Math.random() * 6;
      this.scene.add(st);
    }
  },

  _palm(){
    const g = new THREE.Group();
    const bark = NH.Parts.clay('#9a7442', { roughness: 0.9 });
    const leaf = NH.Parts.clay('#4fbf7d', { roughness: 0.75 });
    const leaf2 = NH.Parts.clay('#3f9b62', { roughness: 0.8 });
    let prev = g;
    for (let i = 0; i < 5; i++){
      const seg = new THREE.Group();
      seg.position.set(i === 0 ? 0 : 0.05, i === 0 ? 0 : 0.62, 0);
      const trunk = NH.Parts.cyl(0.11 - i * 0.01, 0.13 - i * 0.01, 0.66, bark, 7);
      trunk.position.y = 0.33;
      seg.add(trunk);
      seg.rotation.z = -0.06;
      prev.add(seg);
      prev = seg;
    }
    for (let i = 0; i < 7; i++){
      const a = (i / 7) * Math.PI * 2;
      const dir = new THREE.Group();
      dir.position.y = 3.1;
      dir.rotation.y = a;
      const blade = NH.Parts.box(1.5, 0.07, 0.42, i % 2 ? leaf : leaf2);
      blade.position.set(0.75, 0, 0);
      blade.rotation.z = -0.25;
      blade.scale.z = 1;
      dir.add(blade);
      const tip = NH.Parts.cone(0.14, 0.5, leaf, 4);
      tip.position.set(1.5, -0.12, 0);
      tip.rotation.z = Math.PI / 2 + 0.4;
      dir.add(tip);
      g.add(dir);
    }
    const coco = NH.Parts.sph(0.16, NH.Parts.clay('#6b4620', { roughness: 0.85 }), 8);
    coco.position.y = 3.0; g.add(coco);
    return g;
  },

  /* 마을 외곽 평지(밀밭·빵집) 예약 구역인지 */
  inFarmArea(x, z, pad){
    const p = pad == null ? 2.2 : pad;
    const W = this.farm.wheat, B = this.farm.bakery;
    if (Math.abs(x - W.x) < W.w / 2 + p && Math.abs(z - W.z) < W.d / 2 + p) return true;
    if (Math.hypot(x - B.x, z - B.z) < 4.2 + p) return true;
    /* 6-2차: 공장·오두막·창고·무역선 부두 예약 구역 */
    for (const k in this.factoryPos){
      const f = this.factoryPos[k];
      if (Math.hypot(x - f.x, z - f.z) < 3.4 + p) return true;
    }
    for (const k in this.hutPos){
      const h = this.hutPos[k];
      if (Math.hypot(x - h.x, z - h.z) < 2.9 + p) return true;
    }
    if (Math.hypot(x - this.barnPos.x, z - this.barnPos.z) < 3.0 + p) return true;
    /* 9-1차: 5대 거점 건물·광장·거점 길 예약 구역 */
    if (Math.hypot(x, z) < this.plazaR + 1.2 + p) return true;
    if (this.hubs){
      for (const k in this.hubs){
        const h = this.hubs[k];
        if (Math.hypot(x - h.x, z - h.z) < 4.6 + p) return true;
      }
    }
    return false;
  },

  /* 계단(경사로) + 앞뒤 진입로 여유 2.5m — 이 구역엔 자원/장식/몹 스폰 금지 */
  isInStairZone(x, z){
    for (const e of this.tiers){
      if (z < e.z - 5.2 || z > e.z + 5.2) continue;
      for (const r of e.ramps){
        if (x >= r[0] - 2.5 && x <= r[1] + 2.5) return true;
      }
    }
    return false;
  },

  /* 두 지점이 단차로 갈릴 때, 계단(경사로)을 경유하는 웨이포인트 반환 (8차 일꾼 경로용) */
  stairRoute(x1, z1, x2, z2, y1, y2){
    const gy1 = y1 == null ? this.getGroundHeight(x1, z1) : y1;
    const gy2 = y2 == null ? this.getGroundHeight(x2, z2) : y2;
    if (Math.abs(gy2 - gy1) <= 0.35) return null;
    const zLo = Math.min(z1, z2), zHi = Math.max(z1, z2);
    const between = this.tiers.filter(e => e.z > zLo && e.z < zHi);
    if (!between.length) return null;
    const out = [];
    let cx = x1;
    for (const e of between){
      let best = null, bd = 1e9;
      for (const r of e.ramps){
        const mid = (r[0] + r[1]) / 2;
        const d = Math.abs(mid - cx);
        if (d < bd){ bd = d; best = r; }
      }
      if (!best) return null;
      const mid = (best[0] + best[1]) / 2;
      const dir = z2 < z1 ? -1 : 1;
      out.push({ x: mid, z: e.z - dir * 3.0 });
      out.push({ x: mid, z: e.z + dir * 3.0 });
      cx = mid;
    }
    return out;
  },
  /* 나무·바위·풀·몹 등 필드 오브젝트 스폰 금지 판정 */
  spawnBlocked(x, z){
    return this.inFarmArea(x, z) || this.isInStairZone(x, z);
  },

  _decor(){
    const G = (x, z) => this.getGroundHeight(x, z);
    /* 구역별 큰 나무/바위 — 보이는 나무는 모두 실제로 벨 수 있는 addNode */
    for (let i = 0; i < 12; i++){
      const z = -8 - Math.random() * 96;
      const x = (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 30);
      if (x < this.getCoastlineX(z) + 1) continue;
      if (z < -34 && z > -40) continue;
      if (this.inFarmArea(x, z)) continue;
      if (this.blockedAt(x, z, 1.1)) continue;
      const isZone3 = z < -68;
      if (!isZone3 && Math.random() < 0.62){
        const kind = Math.random() > 0.72 ? 'apple' : (z < -34 && Math.random() < 0.5 ? 'pine' : 'tree');
        const n = this.addNode(kind, x, z, Math.floor(Math.random() * 3));
        if (!n) continue;
        n.group.scale.setScalar(1.05 + Math.random() * 0.6);
        n.scaleK = n.group.scale.x;
      } else if (isZone3 && Math.random() < 0.55){
        const p = NH.Props.pillar();
        p.position.set(x, G(x, z), z);
        p.rotation.y = Math.random() * 0.4 - 0.2;
        p.scale.setScalar(0.8 + Math.random() * 0.6);
        this.scene.add(p);
        this.obstacles.push({ type: 'circle', x, z, r: 0.65 });
      } else {
        const r = NH.Props.rock(0.5 + Math.random() * 0.7);
        r.position.set(x, G(x, z), z);
        r.rotation.y = Math.random() * 6;
        this.scene.add(r);
        this.obstacles.push({ type: 'circle', x, z, r: 0.7 });
      }
    }
    /* 2구역 묘지 */
    for (let i = 0; i < 14; i++){
      const z = -38 - Math.random() * 28;
      const x = (Math.random() > 0.5 ? 1 : -1) * (7 + Math.random() * 34);
      if (x < this.getCoastlineX(z) + 2) continue;
      const gs = NH.Props.gravestone();
      gs.position.set(x, G(x, z), z); gs.rotation.y = Math.random() * 0.6 - 0.3;
      gs.scale.setScalar(0.85 + Math.random() * 0.5);
      this.scene.add(gs);
    }
    /* 버섯 */
    for (let i = 0; i < 26; i++){
      const z = -34 - Math.random() * 70;
      const x = (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 40);
      if (x < this.getCoastlineX(z) + 2) continue;
      const m = NH.Props.mushroom(0.7 + Math.random() * 1.1);
      m.position.set(x, G(x, z), z);
      this.scene.add(m);
    }
    /* 구역 경계 표지 */
    for (const z of [-34, -68]){
      for (const x of [-20, 20]){
        const p = NH.Props.pillar();
        p.position.set(x, G(x, z), z);
        p.scale.setScalar(1.15);
        this.scene.add(p);
        this.obstacles.push({ type: 'circle', x, z, r: 0.7 });
      }
    }
    /* 길가 나무 — 전부 실제 채집 노드 */
    const nearTrees = [[-7.5, -14], [8.2, -20], [-9, -26], [7.6, -30], [-8, -44], [9.5, -48], [-7.2, -56], [8.4, -62], [-8.6, -76], [9, -84], [-7.8, -92], [8.2, -100]];
    nearTrees.forEach((p2, i) => {
      if (this.blockedAt(p2[0], p2[1], 1.0)) return;
      const kind = i % 4 === 2 ? 'apple' : (p2[1] < -34 && i % 3 === 0 ? 'pine' : 'tree');
      const n = this.addNode(kind, p2[0], p2[1], i % 3);
      if (!n) return;
      n.group.scale.setScalar(0.85 + (i % 3) * 0.16);
      n.scaleK = n.group.scale.x;
    });
    /* 작은 자갈 */
    for (let i = 0; i < 30; i++){
      const z = -10 - Math.random() * 96;
      const x = (Math.random() > 0.5 ? 1 : -1) * (2.6 + Math.random() * 9);
      if (x < this.getCoastlineX(z) + 1) continue;
      const r = NH.Props.rock(0.18 + Math.random() * 0.3);
      r.position.set(x, G(x, z), z);
      r.rotation.y = Math.random() * 6;
      this.scene.add(r);
    }
    /* 길가 덤불 */
    const bushMat1 = NH.Parts.clay('#3f9463', { map: NH.Parts.tex('leaf') });
    const bushMat2 = NH.Parts.clay('#2f7c50', { map: NH.Parts.tex('leaf') });
    for (let i = 0; i < 34; i++){
      const z = -10 - Math.random() * 96;
      const x = (Math.random() > 0.5 ? 1 : -1) * (3.4 + Math.random() * 4.2);
      const g = new THREE.Group();
      const b1 = NH.Parts.sph(0.24 + Math.random() * 0.14, bushMat1, 10);
      b1.position.y = 0.26; b1.scale.set(1.2, 0.8, 1); g.add(b1);
      const b2 = NH.Parts.sph(0.17, bushMat2, 8);
      b2.position.set(0.22, 0.2, 0.1); g.add(b2);
      g.position.set(x, G(x, z), z);
      this.scene.add(g);
    }
    /* 캠프 근처 나무 — 마을 바로 밖에서도 실제로 벨 수 있게 노드로 */
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 9.6, z = Math.sin(a) * 9.6;
      if (this.inFarmArea(x, z)) continue;
      if (this.blockedAt(x, z, 1.0)) continue;
      const kind = i % 3 === 1 ? 'apple' : 'tree';
      const n = this.addNode(kind, x, z, i % 3);
      if (!n) continue;
      n.group.scale.setScalar(1.1);
      n.scaleK = 1.1;
    }
  },

  /* 맵 외곽 자연 울타리 — 보이지 않는 벽 대신 큰 나무·바위가 길을 막는다 */
  _boundary(){
    const b = this.bounds;
    const step = 8.0;
    const add = (x, z, kind) => {
      if (x < this.getCoastlineX(z) + 3) return;
      if (this.blockedAt(x, z, 1.7)) return;
      const n = this.addNode(kind, x, z, Math.floor(Math.random() * 3));
      if (n){
        n.group.scale.setScalar(1.5 + Math.random() * 0.6); n.scaleK = n.group.scale.x;
        /* 맵 끝 장식은 그림자 연산 제외 (성능) */
        n.group.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = false; });
      }
    };
    /* 동쪽 끝 */
    for (let z = b.minZ + 5; z <= b.maxZ - 5; z += step){
      add(b.maxX - 2.0 + (Math.random() - 0.5) * 1.2, z, Math.random() < 0.55 ? 'pine' : 'rock');
    }
    /* 남쪽 끝 */
    for (let x = this.getCoastlineX(b.maxZ) + 7; x <= b.maxX - 4; x += step){
      add(x + (Math.random() - 0.5) * 1.2, b.maxZ - 2.2, Math.random() < 0.5 ? 'tree' : 'rock');
    }
    /* 북쪽 끝 */
    for (let x = this.getCoastlineX(b.minZ) + 7; x <= b.maxX - 4; x += step){
      add(x + (Math.random() - 0.5) * 1.2, b.minZ + 2.4, Math.random() < 0.5 ? 'pine' : 'apple');
    }
  },

  _camp(){
    const R = this.plazaR;
    const ringMat = new THREE.MeshBasicMaterial({ color: '#5ff0c6', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.22, R - 0.02, 72), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.105;
    this.scene.add(ring);
    this.campItems.ring = ring;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.55, 56), ringMat.clone());
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.1; ring2.material.opacity = 0.22;
    this.scene.add(ring2);
    this.campItems.ring2 = ring2;

    const fire = NH.Props.campfire();
    fire.position.set(0, 0, 0.7);
    this.scene.add(fire);
    this.campItems.fire = fire;
    this.obstacles.push({ type: 'circle', x: 0, z: 0.7, r: 1.32 });

    const totem = NH.Props.totem();
    totem.position.set(-5.95, 0, 3.15); totem.scale.setScalar(0.9);
    this.scene.add(totem);
    this.campItems.totem = totem;
    this.obstacles.push({ type: 'circle', x: -5.95, z: 3.15, r: 0.45 });

    /* 등불은 거점 길(5개 출구) 사이에만 세운다 */
    const lanternA = [-1.800, -0.672, 0.672, 1.800, 2.699, 3.584];
    for (let i = 0; i < lanternA.length; i++){
      const a = lanternA[i];
      const l = NH.Props.lantern();
      l.position.set(Math.sin(a) * 6.15, 0, Math.cos(a) * 6.15);
      l.rotation.y = -a - Math.PI / 2;
      this.scene.add(l);
      if (i === 0) this.campItems.lantern = l;
    }

    /* 돌 광장 */
    const fc = document.createElement('canvas'); fc.width = fc.height = 512;
    const fx = fc.getContext('2d');
    fx.fillStyle = '#8f8b82'; fx.beginPath(); fx.arc(256, 256, 256, 0, Math.PI * 2); fx.fill();
    for (let r = 1; r <= 7; r++){
      fx.strokeStyle = 'rgba(255,255,255,' + (0.05 + r * 0.022) + ')'; fx.lineWidth = 4;
      fx.beginPath(); fx.arc(256, 256, r * 34, 0, Math.PI * 2); fx.stroke();
    }
    for (let a = 0; a < 32; a++){
      fx.save(); fx.translate(256, 256); fx.rotate(a / 32 * Math.PI * 2);
      fx.strokeStyle = 'rgba(120,112,100,0.28)'; fx.lineWidth = 3;
      fx.beginPath(); fx.moveTo(50, 0); fx.lineTo(250, 0); fx.stroke(); fx.restore();
    }
    for (let i = 0; i < 240; i++){
      const a = Math.random() * Math.PI * 2, rr = Math.random() * 248;
      fx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.07) + ')';
      fx.beginPath(); fx.arc(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr, 1 + Math.random() * 4, 0, Math.PI * 2); fx.fill();
    }
    const ftex = new THREE.CanvasTexture(fc);
    if ('encoding' in ftex) ftex.encoding = THREE.sRGBEncoding;
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(R - 0.1, 56),
      new THREE.MeshStandardMaterial({ map: ftex, color: '#d9d4c8', roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.085; floor.receiveShadow = true;
    this.scene.add(floor);
    this.campItems.floor = floor;

    /* 마을 경계석 + 입구 횃불 — 5대 거점 길 + 북쪽 포털 출구 */
    const border = NH.Props.campBorder(this.plazaR, [Math.PI, -2.257, -1.344, 0, 1.344, 2.257], { northWide: true });
    this.scene.add(border);
    this.campItems.border = border;

    /* 마당 소품 */
    const woodpile = NH.Props.woodpile();
    woodpile.position.set(5.9, 0, -2.1); woodpile.rotation.y = -0.6;
    this.scene.add(woodpile);
    this.obstacles.push({ type: 'circle', x: 5.9, z: -2.1, r: 0.5 });

    const cr = NH.Props.crate(0.42); cr.position.set(6.1, 0, -0.9); cr.rotation.y = 0.4; this.scene.add(cr);
    const cr2 = NH.Props.crate(0.32); cr2.position.set(5.8, 0.42, -1.0); cr2.rotation.y = -0.2; this.scene.add(cr2);
    const br = NH.Props.barrel(); br.position.set(6.4, 0, 0.1); this.scene.add(br);
    this.obstacles.push({ type: 'circle', x: 6.1, z: -0.9, r: 0.55 });

    for (let i = 0; i < 5; i++){
      const a = [2.95, 3.3, -2.85, -2.55, 0.45][i];
      const rk = NH.Props.rock(0.18 + Math.random() * 0.12);
      rk.position.set(Math.sin(a) * 7.9, 0, Math.cos(a) * 7.9);
      rk.rotation.y = Math.random() * 6;
      this.scene.add(rk);
    }
    const clumps = NH.Props.grassClumps(26, 7, 13, { x: 0, z: 0 });
    this.scene.add(clumps);
  },

  /* ---------- 무리 거점 시각 요소 (깃발·토템·모닥불) ---------- */
  _camps(){
    this.campMarks = [];
    for (const zi of [1, 2, 3]){
      for (const c of (NH_DATA.CAMPS[zi] || [])){
        const g = NH.Props.campLandmark(c.landmark, c.name);
        const y = this.getGroundHeight(c.x, c.z);
        g.position.set(c.x, y, c.z);
        g.rotation.y = Math.random() * 6;
        this.scene.add(g);
        this.campMarks.push(g);
      }
    }
  },

  _barriers(){
    const defs = [
      { z: -34, zone: 2, color: '#a794ff', text: '2구역 · 왕관 슬라임을 처치하면 열려요' },
      { z: -68, zone: 3, color: '#ff9a5c', text: '3구역 · 독버섯 여왕을 처치하면 열려요' }
    ];
    for (const d of defs){
      const b = NH.Props.barrier(120, d.z, d.color);
      b.position.y = this.getGroundHeight(0, d.z);
      this.scene.add(b);
      const label = this.makeLabel(d.text, d.color);
      label.position.set(0, this.getGroundHeight(0, d.z) + 8.4, d.z);
      this.scene.add(label);
      this.barriers.push({ zone: d.zone, z: d.z, mesh: b, locked: true, label });
    }
  },

  makeLabel(text, color){
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(10,12,28,0.82)';
    const r = 44;
    g.beginPath();
    g.moveTo(r, 6); g.lineTo(1024 - r, 6); g.quadraticCurveTo(1024 - 8, 6, 1024 - 8, r);
    g.lineTo(1024 - 8, 154 - r); g.quadraticCurveTo(1024 - 8, 154, 1024 - r, 154);
    g.lineTo(r, 154); g.quadraticCurveTo(8, 154, 8, 154 - r);
    g.lineTo(8, r); g.quadraticCurveTo(8, 6, r, 6); g.fill();
    g.strokeStyle = color || '#ffd166'; g.lineWidth = 5; g.stroke();
    g.font = 'bold 58px Pretendard, sans-serif';
    g.fillStyle = '#eef1ff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 512, 82);
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(16, 2.5, 1);
    return sp;
  },

  _nodes(){
    const treePos = [
      [-9, -12], [15.2, -13.2], [-15, -22], [16, -26], [-6, -28], [16.2, -4.6], [-18, -8],
      [-11, -44], [9, -50], [-20, -56], [18, -60], [-7, -64], [13, -40],
      [-14, -76], [11, -82], [-19, -92], [17, -96], [-5, -102]
    ];
    treePos.forEach((p, i) => this.addNode('tree', p[0], p[1], i % 3));
    /* 사과나무 (1구역 초원) */
    const applePos = [[-6, -9], [7.4, -13], [-13, -16.5], [4.6, -22], [13, -17.5]];
    applePos.forEach((p, i) => this.addNode('apple', p[0], p[1], i % 3));
    /* 소나무 · 단단한 목재 (2구역 절벽 위) */
    const pinePos = [[-14, -40], [10, -44], [-18, -52], [14, -56], [-9, -60], [16, -64], [-22, -48], [6, -66]];
    pinePos.forEach((p, i) => this.addNode('pine', p[0], p[1], i % 2));
    /* 야자수 · 코코넛 (바닷가 모래사장) */
    for (let i = 0; i < 7; i++){
      const z = -6 - i * 8.5 + (i % 2) * 2.4;
      const cx = this.getCoastlineX(z);
      const x = cx + 1.1 + (i % 3) * 0.9;
      this.addNode('palm', x, z, i % 2);
    }
    /* 베리 덤불 */
    const berryPos = [[-6.5, 5.5], [7.2, 7.6], [-11.5, -3.0], [-8.0, -20.0], [7.2, -24.0], [-16, -46], [5.5, -56]];
    berryPos.forEach((p, i) => this.addNode('berry', p[0], p[1], i % 2));
    /* 바위 (돌 자원) */
    const rockPos = [[-10.5, 5.2], [19.6, -13.6], [-16.5, -12.5], [15.5, -21.5], [-5.5, -31.0], [19.5, -35.0], [-13.5, -63.0], [8.5, -76.0]];
    rockPos.forEach((p, i) => this.addNode('rock', p[0], p[1], i % 2));
    const orePos = [
      [-13, -18], [14, -30], [-17, -36],
      [-8, -46], [12, -52], [-22, -62], [19, -44], [6, -70], [-12, -72],
      [-16, -84], [10, -88], [-21, -98], [15, -104], [3, -94]
    ];
    orePos.forEach((p, i) => this.addNode('ore', p[0], p[1], i % 3));
  },

  addNode(kind, x, z, variant){
    /* 계단·입구·마을 외곽 부지에는 자원을 만들지 않는다 */
    if (this.spawnBlocked(x, z)) return null;
    const group = kind === 'tree' ? NH.Props.tree(variant)
      : kind === 'apple' ? NH.Props.appleTree(variant)
      : kind === 'pine' ? NH.Props.pineTree(variant)
      : kind === 'palm' ? NH.Props.palmTree(variant)
      : kind === 'berry' ? NH.Props.berryBush(variant)
      : kind === 'rock' ? NH.Props.boulder(variant)
      : NH.Props.ore(variant);
    group.position.set(x, this.getGroundHeight(x, z), z);
    group.rotation.y = Math.random() * 6;
    this.scene.add(group);
    const u = group.userData;
    const maxHits = u.maxHits || 3;
    const radius = kind === 'ore' || kind === 'rock' ? 0.6 : kind === 'berry' ? 0.42 : 0.55;
    const obstacle = { type: 'circle', x, z, r: radius };
    const node = {
      kind, x, z, group, base: u.base, grow: u.grow, fruits: u.fruits || null,
      hitsLeft: maxHits, maxHits, alive: true,
      state: 'READY', growthProgress: 1, regrowTime: 18,
      pulseT: 0, pulseStep: 3, sceneVisible: true, dirty: false,
      radius, obstacle, wobble: 0, flash: 0,
      apples: kind === 'apple' ? (u.apples || []) : null
    };
    if (kind === 'apple') node.regrowTime = 12;
    else if (kind === 'pine') node.regrowTime = 28;
    else if (kind === 'palm') node.regrowTime = 22;
    else if (kind === 'berry') node.regrowTime = 14;
    else if (kind === 'rock') node.regrowTime = 18;
    else if (kind === 'ore') node.regrowTime = 22;
    this.nodes.push(node);
    this.obstacles.push(obstacle);
    return node;
  },

  _chests(){
    const spots = [
      [-4.6, -11.4, 'pot'], [4.6, -11.2, 'chest'], [-12, -33, 'pot'], [11, -42, 'chest'],
      [-9, -58, 'pot'], [15, -66, 'chest'], [-15, -74, 'chest'], [8, -86, 'pot'], [-4, -96, 'chest']
    ];
    for (const s of spots){
      const g = s[2] === 'chest' ? NH.Props.chest() : NH.Props.pot();
      g.position.set(s[0], this.getGroundHeight(s[0], s[1]), s[1]);
      g.rotation.y = Math.random() * 6;
      this.scene.add(g);
      this.chests.push({ x: s[0], z: s[1], group: g, hitsLeft: 3, maxHits: 3, alive: true, respawnAt: 0, kind: s[2], wobble: 0 });
    }
  },

  _teleports(){
    const spots = [[-8, -24], [8, -30], [-9, -60], [9, -64], [-8, -98]];
    for (const s of spots){
      const t = NH.Props.teleportCircle();
      t.position.set(s[0], this.getGroundHeight(s[0], s[1]), s[1]);
      this.scene.add(t);
      this.teleports.push({ x: s[0], z: s[1], group: t, dwell: 0, cd: 0 });
    }
  },

  _hazards(){
    for (const s of [[-10, -48, 4.2], [12, -58, 4.5], [-4, -64, 3.6]]){
      const m = new THREE.Mesh(new THREE.CircleGeometry(s[2], 28),
        new THREE.MeshBasicMaterial({ color: '#63d6c0', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(s[0], this.getGroundHeight(s[0], s[1]) + 0.05, s[1]);
      this.scene.add(m);
      this.hazards.push({ type: 'slow', x: s[0], z: s[1], r: s[2], mesh: m });
    }
    for (const s of [[-11, -80, 3.2], [13, -90, 3.6], [-6, -104, 3.0], [17, -76, 2.6]]){
      const p = NH.Props.lavaPool(s[2]);
      p.position.set(s[0], this.getGroundHeight(s[0], s[1]), s[1]);
      this.scene.add(p);
      this.hazards.push({ type: 'lava', x: s[0], z: s[1], r: s[2], mesh: p });
    }
  },

  _buildings(){
    /* 9-1차: 5대 거점 배치 — 상점(-11,-9) · 대장간(+11,-9) · 포털 북쪽 */
    const spots = { forge: [11, -9], warehouse: [-11, -9], altar: [0, -7.6] };
    const SCALE = { forge: 1.78, warehouse: 1.78, altar: 1.12 };
    for (const id in spots){
      const b = NH.Props.building(id, (NH.Progress && NH.Progress.state && NH.Progress.state.buildings[id]) || 0);
      b.position.set(spots[id][0], this.getGroundHeight(spots[id][0], spots[id][1]), spots[id][1]);
      b.rotation.y = Math.atan2(-spots[id][0], -spots[id][1]);
      b.scale.setScalar(SCALE[id] || 1);
      this.scene.add(b);
      this.buildings[id] = { mesh: b, x: spots[id][0], z: spots[id][1], id, rot: b.rotation.y, scale: SCALE[id] || 1 };
      if (id === 'altar'){
        const a = b.rotation.y;
        for (const s of [-1, 1]){
          this.obstacles.push({ type: 'circle', x: spots[id][0] + Math.cos(a) * s * 1.1, z: spots[id][1] - Math.sin(a) * s * 1.1, r: 0.45 });
        }
      } else {
        this.obstacles.push({ type: 'circle', x: spots[id][0], z: spots[id][1], r: 2.3 });
      }
    }
  },

  /* ================= 5차: 마을 제작소·NPC·라벨 앵커 (9-1차: 5대 거점) ================= */
  _town(){
    const bForge = this.buildings.forge, bShop = this.buildings.warehouse;
    const front = (b, d) => ({ x: b.x + Math.sin(b.rot) * d, z: b.z + Math.cos(b.rot) * d });
    const fz = bForge ? front(bForge, 3.3) : { x: 8.5, z: -7.0 };
    const dz = bShop ? front(bShop, 3.4) : { x: -8.4, z: -6.9 };

    /* 오브 변환기 (광장 서쪽 · 거점 길과 겹치지 않게) */
    const conv = NH.Props.converter();
    const convPos = { x: -5.1, z: -1.2 };
    conv.position.set(convPos.x, this.getGroundHeight(convPos.x, convPos.z), convPos.z);
    conv.rotation.y = Math.atan2(convPos.x, convPos.z) + Math.PI;
    this.scene.add(conv);
    this.converter = conv;
    this.obstacles.push({ type: 'circle', x: convPos.x, z: convPos.z, r: 0.7 });

    /* 청사진 건설 부지 (광장 남서 · 밀밭 길 밖) */
    const padPos = { x: -3.4, z: 4.3 };
    this.buildPadMesh = null;
    this.statue = null;
    if (NH.Progress && NH.Progress.state){
      NH.Progress.state.landmarks = NH.Progress.state.landmarks || {};
      if (NH.Progress.state.landmarks.statue) this.spawnStatue();
    }

    /* 상점 진열대(납품소) 타겟 — 상점 앞 */
    const stand = bShop ? front(bShop, 2.4) : { x: -9.1, z: -7.5 };
    const portalPos = this.buildings.altar ? { x: this.buildings.altar.x, z: this.buildings.altar.z } : { x: 0, z: -7.6 };
    this.town = {
      forge: { x: fz.x, z: fz.z, r: 2.4, label: '대장간', color: '#FFB454', y: 3.4 },
      delivery: { x: dz.x, z: dz.z, r: 1.9, label: '상점 · 납품소', color: '#5FF0C6', y: 3.4, stand },
      converter: { x: convPos.x, z: convPos.z, r: 2.0, label: '오브 변환기', color: '#C084FC', y: 2.35 },
      pad: { x: padPos.x, z: padPos.z, r: 1.7, label: '건설 부지', color: '#60A5FA', y: 1.6 },
      portal: { x: portalPos.x, z: portalPos.z, r: 2.2, label: '던전 포털', color: '#A794FF', y: 4.4 }
    };
    /* 납품소 반짝이 링 */
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.35, 1.65, 40),
      new THREE.MeshBasicMaterial({ color: '#5FF0C6', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(dz.x, this.getGroundHeight(dz.x, dz.z) + 0.06, dz.z);
    this.scene.add(ring);
    this.deliveryRing = ring;
    /* 9-1차: 상점 진열대 (보유 자원 3D 진열) */
    if (NH.Town && NH.Town.initShelf) setTimeout(() => NH.Town.initShelf(), 0);

    /* NPC 배치 */
    if (NH.Npc){
      this.npcs = [];
      const gy = (x, z) => this.getGroundHeight(x, z);
      const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
      const addNpc = (npc, pos, lookAt) => {
        npc.group.position.set(pos.x, gy(pos.x, pos.z), pos.z);
        npc.group.rotation.y = faceTo(pos, lookAt || { x: 0, z: 0 });
        npc.pos = pos;
        this.scene.add(npc.group);
        this.npcs.push(npc);
      };
      /* 대장장이: 모루 옆 (대장간 완공 후) */
      if ((NH.Progress.state.buildings.forge || 0) > 0) this.spawnSmith();
      /* 상인: 상점 카운터 앞 */
      const merchPos = bShop ? { x: bShop.x + Math.sin(bShop.rot) * 1.7 - Math.cos(bShop.rot) * 1.15,
                                z: bShop.z + Math.cos(bShop.rot) * 1.7 + Math.sin(bShop.rot) * 1.15 } : { x: -9.2, z: -6.4 };
      const merch = NH.Npc.make('merchant');
      addNpc(merch, merchPos, { x: bShop ? bShop.x : -11, z: bShop ? bShop.z : -9 });
      /* 연금술사: 변환기 옆 */
      const alchPos = { x: convPos.x + 1.15, z: convPos.z + 0.85 };
      const alch = NH.Npc.make('alchemist');
      addNpc(alch, alchPos, convPos);
      /* 9-1차: 상주 주민 고양이 9명 — 5대 거점 앞에서 대기·순찰 */
      const residents = [
        { pos: { x: -9.3, z: -5.9 },  seed: 0, opts: { apron: '#3D5A80', hat: '#F2CC8F', tool: 'basket' } },
        { pos: { x: -12.4, z: -5.4 }, seed: 1, opts: { apron: '#E07A5F', tool: 'basket' } },
        { pos: { x: 8.6, z: -5.9 },   seed: 2, opts: { apron: '#E07A5F', hat: '#84A98C' } },
        { pos: { x: 12.6, z: -5.0 },  seed: 3, opts: { apron: '#3D5A80', tool: 'broom' } },
        { pos: { x: -10.6, z: 4.4 },  seed: 1, opts: { apron: '#84A98C', hat: '#F2CC8F', tool: 'basket' } },
        { pos: { x: 10.4, z: 4.9 },   seed: 2, opts: { apron: '#E07A5F', tool: 'basket' } },
        { pos: { x: 14.6, z: 6.0 },   seed: 0, opts: { apron: '#3D5A80', hat: '#F2CC8F', tool: 'broom' } },
        { pos: { x: 2.7, z: 16.6 },   seed: 3, opts: { apron: '#84A98C', hat: '#F2CC8F', tool: 'basket' } },
        { pos: { x: -6.4, z: 9.4 },   seed: 0, opts: { apron: '#E07A5F', tool: 'basket' } }
      ];
      for (const r of residents){
        const v = NH.Npc.make('villager', r.seed, r.opts);
        v.home = { x: r.pos.x, z: r.pos.z };
        v.seed = r.seed * 2.3;
        addNpc(v, r.pos, { x: 0, z: 0 });
      }
    }
  },

  /* ================= 9-1차: 5대 거점 표지판 ================= */
  _hubSigns(){
    const signs = [
      { x: -8.85, z: -11.6, text: '상점 · 교환소', color: '#FFB703' },
      { x: 13.15, z: -11.6, text: '대장장이', color: '#E63946' },
      { x: -12.2, z: 6.5, text: '수거 창고', color: '#CCD5AE' },
      { x: 14.7, z: 6.1, text: '가공 공장', color: '#E09F3E' },
      { x: -2.9, z: 9.0, text: '밀밭', color: '#F2CC8F' }
    ];
    for (const s of signs){
      const g = NH.Props.hubSign(s.text, s.color);
      g.position.set(s.x, this.getGroundHeight(s.x, s.z), s.z);
      g.rotation.y = Math.atan2(-s.x, -s.z);
      this.scene.add(g);
      this.obstacles.push({ type: 'circle', x: s.x, z: s.z, r: 0.45 });
    }
  },

  spawnStatue(){
    if (this.statue) return;
    const st = NH.Props.statue();
    const p = this.town ? this.town.pad : { x: 2.55, z: -4.35 };
    st.position.set(p.x, this.getGroundHeight(p.x, p.z), p.z);
    this.scene.add(st);
    this.statue = st;
    if (this.buildPadMesh) this.buildPadMesh.visible = false;    NH.FX.ring(new THREE.Vector3(p.x, this.getGroundHeight(p.x, p.z) + 0.1, p.z), '#60A5FA', { to: 6, life: 0.9 });
  },

  /* ================= 5차: 물고기 떼 ================= */
  _fish(){
    if (!NH.Props.fishMesh) return;
    const B = this.beach;
    const spots = [
      { z: -3.5, off: -7.0, n: 4 },
      { z: -19, off: -8.2, n: 4 },
      { z: -46, off: -7.6, n: 3 },
      { z: -62, off: -7.2, n: 4 },
      { z: -8, off: -9.4, n: 3, island: true }
    ];
    this.fishZones = [];
    this.fish = [];
    const mkGeo = {};
    for (const s of spots){
      const cx = s.island ? this.island.x + 1.6 : this.getCoastlineX(s.z) + s.off;
      const cz = s.island ? this.island.z + 4.2 : s.z;
      const zone = { x: cx, z: cz, r: 2.4, respawnAt: 0, members: [] };
      for (let i = 0; i < s.n; i++){
        const f = NH.Props.fishMesh(i === 0 && Math.random() < 0.18 ? 'golden' : 'fish');
        f.position.set(cx, B.waterY - 0.18, cz);
        this.scene.add(f);
        const rip = new THREE.Mesh(
          new THREE.RingGeometry(0.16, 0.26, 16),
          new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
        );
        rip.rotation.x = -Math.PI / 2;
        rip.position.set(cx, B.waterY + 0.03, cz);
        this.scene.add(rip);
        f.userData.ripple = rip;
        const rec = { mesh: f, zone, alive: true, phase: Math.random() * Math.PI * 2, r: 0.7 + Math.random() * 1.3, sp: 0.5 + Math.random() * 0.5, jumpT: -1, cd: 0, kind: f.userData.kind };
        f.userData.rec = rec;
        zone.members.push(rec);
        this.fish.push(rec);
      }
      this.fishZones.push(zone);
    }
    this._fishClock = 0;
    this._updateFish = (dt, t) => {
      for (const zone of this.fishZones){
        if (zone.respawnAt > 0 && t >= zone.respawnAt){
          zone.respawnAt = 0;
          for (const m of zone.members){
            m.alive = true; m.mesh.visible = true; m.jumpT = -1;
            m.phase = Math.random() * Math.PI * 2;
            if (m.mesh.userData.ripple) m.mesh.userData.ripple.visible = true;
          }
        }
        for (const m of zone.members){
          if (!m.alive) continue;
          if (m.jumpT >= 0){
            m.jumpT += dt;
            const k = Math.min(1, m.jumpT / 0.55);
            m.mesh.position.y = B.waterY - 0.18 + Math.sin(k * Math.PI) * 1.5;
            m.mesh.rotation.z = Math.sin(k * Math.PI * 2) * 1.2;
            if (m.jumpT > 0.55){
              m.alive = false; m.mesh.visible = false; m.jumpT = -1;
              if (m.mesh.userData.ripple) m.mesh.userData.ripple.visible = false;
              zone.respawnAt = t + 12 + Math.random() * 3;
            }
            continue;
          }
          m.phase += dt * m.sp;
          const px = zone.x + Math.cos(m.phase) * m.r;
          const pz = zone.z + Math.sin(m.phase * 0.9) * m.r * 0.8;
          m.mesh.position.set(px, B.waterY - 0.18 + Math.sin(t * 2 + m.phase) * 0.04, pz);
          m.mesh.rotation.y = Math.atan2(-Math.sin(m.phase), Math.cos(m.phase)) + Math.PI / 2;
          if (m.mesh.userData.tail) m.mesh.userData.tail.rotation.y = Math.sin(t * 12 + m.phase) * 0.4;
          if (m.mesh.userData.fin) m.mesh.userData.fin.rotation.z = Math.sin(t * 10 + m.phase) * 0.3;
          if (Math.random() < dt * 1.2 && NH.FX){
            NH.FX.spawnSparks(new THREE.Vector3(px, B.waterY + 0.02, pz), '#d8f6ff', 1, { speed: 0.6, up: 1.2, life: 0.5, gravity: 2 });
          }
          /* 수면 위 작은 물결 표시 */
          if (m.mesh.userData.ripple){
            m.mesh.userData.ripple.position.set(px, B.waterY + 0.03, pz);
            m.mesh.userData.ripple.material.opacity = 0.16 + Math.sin(t * 3 + m.phase) * 0.07;
          }
        }
      }
    };
  },

  /* 가장 가까운 살아있는 물고기 */
  nearestFish(pos, range){
    let best = null, bd = (range || 1.9) * (range || 1.9);
    for (const f of (this.fish || [])){
      if (!f.alive || f.jumpT >= 0) continue;
      const dx = f.mesh.position.x - pos.x, dz = f.mesh.position.z - pos.z;
      const d = dx * dx + dz * dz;
      if (d < bd){ bd = d; best = f; }
    }
    return best;
  },

  /* 물고기 포획: 물고기가 수면 위로 펄떡 → 잠시 후 자석 흡수 */
  catchFish(f, hero){
    if (!f || !f.alive) return false;
    f.jumpT = 0;
    const p = f.mesh.position.clone();
    NH.FX.ring(new THREE.Vector3(p.x, this.beach.waterY + 0.02, p.z), '#d8f6ff', { to: 2.4, life: 0.5, from: 0.2 });
    NH.FX.spawnSparks(new THREE.Vector3(p.x, this.beach.waterY + 0.1, p.z), '#ffffff', 14, { speed: 3.2, up: 4.2, life: 0.55 });
    NH.Audio.pickup(1.2);
    const type = f.kind === 'golden' ? 'golden_fish' : 'fish';
    const spawnPos = new THREE.Vector3(p.x, this.beach.waterY + 0.9, p.z);
    setTimeout(() => {
      if (NH.Loot && NH.Loot._add) NH.Loot._add(type, spawnPos.clone(), 1);
    }, 380);
    return true;
  },

  refreshBuilding(id, level){
    const b = this.buildings[id];
    if (!b) return;
    /* 대장간 Lv.0은 건설 부지만 남긴다 */
    if (id === 'forge' && !level){
      if (b.mesh){ this.scene.remove(b.mesh); b.mesh = null; }
      return;
    }
    const pos = new THREE.Vector3(b.x, this.getGroundHeight(b.x, b.z), b.z), rot = b.rot;
    if (b.mesh) this.scene.remove(b.mesh);
    const nm = NH.Props.building(id, level);
    nm.position.copy(pos); nm.rotation.y = rot;
    nm.scale.setScalar(b.scale || 1);
    this.scene.add(nm);
    b.mesh = nm;
    if (level === 1){
      NH.FX.ring(new THREE.Vector3(pos.x, 0.1, pos.z), '#5ff0c6', { to: 5, life: 0.7 });
      /* 건물 충돌체 추가 (건설 부지였을 때는 없었음) */
      if (!this.obstacles.some(o => Math.abs(o.x - b.x) < 0.01 && Math.abs(o.z - b.z) < 0.01)){
        this.obstacles.push({ type: 'circle', x: b.x, z: b.z, r: 2.3 });
      }
    }
  },

  /* 대장장이 NPC 생성 (대장간 완공 후) */
  spawnSmith(){
    if (!NH.Npc) return null;
    if (this.npcs && this.npcs.some(n => n.kind === 'smith')) return this.npcs.find(n => n.kind === 'smith');
    const b = this.buildings.forge;
    if (!b || !b.mesh) return null;
    const k = b.scale || 1;
    const smithPos = { x: b.x + Math.sin(b.rot) * 1.6 * k + Math.cos(b.rot) * 1.6 * k,
                       z: b.z + Math.cos(b.rot) * 1.6 * k - Math.sin(b.rot) * 1.6 * k };
    const anvil = { x: b.x + Math.sin(b.rot) * 1.5 * k, z: b.z + Math.cos(b.rot) * 1.5 * k };
    const smith = NH.Npc.make('smith');
    smith.group.position.set(smithPos.x, this.getGroundHeight(smithPos.x, smithPos.z), smithPos.z);
    smith.group.rotation.y = Math.atan2(anvil.x - smithPos.x, anvil.z - smithPos.z);
    smith.pos = smithPos; smith.anvil = anvil;
    this.scene.add(smith.group);
    this.npcs = this.npcs || [];
    this.npcs.unshift(smith);
    return smith;
  },

  zoneIndex(z){
    return z > -34 ? 0 : z > -68 ? 1 : 2;
  },

  /* 반지름 포함 8방향 절벽 검사 */
  /* 계단/경사로 구간인지 (모서리 판정 완화용) */
  inRamp(x, z, pad){
    const p = pad == null ? 1.6 : pad;
    for (const e of this.tiers){
      if (Math.abs(z - e.z) > 3.6) continue;
      for (const r of e.ramps){
        if (x >= r[0] - p && x <= r[1] + p) return true;
      }
    }
    return false;
  },

  canMoveTo(x, z, radius, currY){
    if (NH.Dungeon && NH.Dungeon.active) return !NH.Dungeon.blocked(x, z, radius == null ? 0.65 : radius);
    const R = radius == null ? 0.65 : radius;
    const k = R * 0.7071;
    /* 바다(수면 아래)·물속은 자유 이동 — 보이지 않는 벽 없음 */
    if (this.getGroundHeight(x, z) <= this.beach.waterY + 0.06) return true;
    const pts = [
      [0, 0], [R, 0], [-R, 0], [0, R], [0, -R],
      [k, k], [k, -k], [-k, k], [-k, -k]
    ];
    const cy = currY == null ? this.getGroundHeight(x, z) : currY;
    const inWater = cy <= this.beach.waterY + 0.06;
    /* 9-1차: 서쪽 해안선의 완만한 모래 경사는 걸어 내려갈 수 있게 단차를 풀어준다 */
    const cx = this.getCoastlineX(z);
    const onSandSlope = x < cx + 8.5 && x > cx - 13.6;
    /* 경사로/계단 위에서는 단차를 관대하게 (모서리 끼임 방지) */
    const upLimit = onSandSlope ? 2.4 : (this.inRamp(x, z) ? 1.15 : 0.5);
    const downLimit = onSandSlope ? 2.6 : (this.inRamp(x, z) ? 1.4 : 0.95);
    for (let i = 0; i < pts.length; i++){
      const g = this.getGroundHeight(x + pts[i][0], z + pts[i][1]);
      if (g - cy > upLimit){
        if (!(inWater && g < this.beach.waterY + 1.1)) return false;
      }
      if (cy - g > downLimit && g > this.beach.waterY + 0.05) return false;
    }
    return true;
  },

  /* 이미 절벽에 끼었으면 가장 가까운 평지/계단 쪽으로 부드럽게 밀어내기 */
  pushOut(pos, radius){
    if (NH.Dungeon && NH.Dungeon.active) return false;
    const R = radius == null ? 0.65 : radius;
    const cy = this.getGroundHeight(pos.x, pos.z);
    if (this.canMoveTo(pos.x, pos.z, R, cy)) return false;
    for (let ring = 1; ring <= 4; ring++){
      const rad = 0.35 * ring;
      let best = null, bd = 1e9;
      for (let i = 0; i < 12; i++){
        const a = (i / 12) * Math.PI * 2;
        const nx = pos.x + Math.cos(a) * rad, nz = pos.z + Math.sin(a) * rad;
        const g = this.getGroundHeight(nx, nz);
        if (!this.canMoveTo(nx, nz, R, cy)) continue;
        if (this.blockedAt(nx, nz, R * 0.9)) continue;
        const d = Math.abs(g - cy);
        if (d < bd){ bd = d; best = { x: nx, z: nz }; }
      }
      if (best){
        pos.x = NH.Util.lerp(pos.x, best.x, 0.5);
        pos.z = NH.Util.lerp(pos.z, best.z, 0.5);
        return true;
      }
    }
    /* 최후 수단: 단차가 가장 작은 방향으로라도 부드럽게 밀어내기 (모서리 끼임 탈출) */
    let best2 = null, bd2 = 1e9;
    for (let ring = 1; ring <= 3; ring++){
      const rad = 0.4 * ring;
      for (let i = 0; i < 16; i++){
        const a = (i / 16) * Math.PI * 2;
        const nx = pos.x + Math.cos(a) * rad, nz = pos.z + Math.sin(a) * rad;
        const g = this.getGroundHeight(nx, nz);
        const d = Math.abs(g - cy);
        if (d < bd2 && !this.blockedAt(nx, nz, R * 0.6)){ bd2 = d; best2 = { x: nx, z: nz }; }
      }
      if (best2) break;
    }
    if (best2){
      pos.x = NH.Util.lerp(pos.x, best2.x, 0.6);
      pos.z = NH.Util.lerp(pos.z, best2.z, 0.6);
      return true;
    }
    return false;
  },

  /* 원-원 충돌 + 절벽/해안 차단 (슬라이딩 + 서브스텝) */
  resolve(pos, radius, dx, dz){
    /* 7차: 던전 전용 벽·석주 슬라이딩 충돌 */
    if (NH.Dungeon && NH.Dungeon.active) return NH.Dungeon.move(pos, radius, dx, dz);
    const prevZ0 = pos.z;
    const total = Math.hypot(dx, dz);
    const steps = Math.min(6, Math.max(1, Math.ceil(total / 0.32)));
    const sx = dx / steps, sz = dz / steps;
    for (let s = 0; s < steps; s++){
      const cx = pos.x, cz = pos.z;
      const cy = this.getGroundHeight(cx, cz);
      let nx = cx + sx, nz = cz + sz;
      const ob = this.obstacles;
      for (let i = 0; i < ob.length; i++){
        const o = ob[i];
        if (o.type !== 'circle') continue;
        if (o.r < 0.05) continue;
        const ddx = nx - o.x, ddz = cz - o.z, rr = radius + o.r;
        if (ddx * ddx + ddz * ddz < rr * rr) nx = cx;
      }
      for (let i = 0; i < ob.length; i++){
        const o = ob[i];
        if (o.type !== 'circle') continue;
        if (o.r < 0.05) continue;
        const ddx = nx - o.x, ddz = nz - o.z, rr = radius + o.r;
        if (ddx * ddx + ddz * ddz < rr * rr) nz = cz;
      }
      for (const b of this.barriers){
        if (b.locked && nz < b.z && cz >= b.z - 0.2) nz = b.z + radius + 0.1;
      }
      nx = NH.Util.clamp(nx, this.bounds.minX, this.bounds.maxX);
      nz = NH.Util.clamp(nz, this.bounds.minZ, this.bounds.maxZ);
      /* 절벽 판정: 통로가 막히면 X/Z 축별로 미끄러지기 */
      let ok = this.canMoveTo(nx, nz, radius, cy);
      if (!ok && this.canMoveTo(nx, cz, radius, cy)){ nz = cz; ok = true; }
      if (!ok && this.canMoveTo(cx, nz, radius, cy)){ nx = cx; ok = true; }
      if (!ok){ nx = cx; nz = cz; }
      pos.x = nx; pos.z = nz;
      this.clampCliff(pos, radius, prevZ0);
    }
    this.pushOut(pos, radius);
    return pos;
  },

  blockedAt(x, z, radius){
    if (NH.Dungeon && NH.Dungeon.active) return NH.Dungeon.blocked(x, z, radius);
    for (const o of this.obstacles){
      if (o.type !== 'circle') continue;
      if (o.r < 0.05) continue;
      const dx = x - o.x, dz = z - o.z, rr = radius + o.r;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    return false;
  },

  unlockedZone(zone){
    const b = this.barriers.find(x => x.zone === zone);
    return b ? !b.locked : true;
  },

  setBarrierOpen(zone, open){
    const b = this.barriers.find(x => x.zone === zone);
    if (!b) return;
    b.locked = !open;
    b.mesh.userData.mat.opacity = open ? 0.0 : 0.42;
    if (b.label) b.label.visible = !open;
    if (open){
      NH.FX.ring(new THREE.Vector3(0, 0.1, b.z), '#ffe066', { to: 8, life: 0.8 });
      for (let i = -3; i <= 3; i++) NH.FX.spawnSparks(new THREE.Vector3(i * 5, 1, b.z), '#ffe066', 6, { speed: 4, up: 5 });
    }
  },

  setHero(hero){ this.hero = hero; },

  update(dt, elapsed){
    const h = this.hero;
    if (!h) return;
    const gy = this.getGroundHeight(h.pos.x, h.pos.z);
    this.sun.position.set(h.pos.x + 14, gy + 26, h.pos.z + 12);
    this.sun.target.position.set(h.pos.x, gy, h.pos.z);
    this.sun.target.updateMatrixWorld();

    /* 카메라: 지형 높이를 부드럽게 따라간다 */
    const lead = h.vel ? h.vel.clone().multiplyScalar(this.CAM.lead) : new THREE.Vector3();
    const focus = new THREE.Vector3(h.pos.x + lead.x, gy + 1.7, h.pos.z + lead.z);
    focus.z -= this.CAM.ahead;
    const bossZoom = (NH.Enemies && NH.Enemies.boss && NH.Enemies.boss.alive) ? (NH.Enemies.boss.isDungeonBoss ? 2.0 : 6.5) : 0;
    this.camState.dist = NH.Util.damp(this.camState.dist, this.CAM.dist - bossZoom, 0.5, dt);
    const off = new THREE.Vector3(
      0,
      Math.sin(this.CAM.pitch) * this.camState.dist,
      Math.cos(this.CAM.pitch) * this.camState.dist
    );
    const desired = focus.clone().add(off);
    this.camState.pos.x = NH.Util.damp(this.camState.pos.x, desired.x, this.CAM.smooth, dt);
    this.camState.pos.y = NH.Util.damp(this.camState.pos.y, desired.y, this.CAM.smooth, dt);
    this.camState.pos.z = NH.Util.damp(this.camState.pos.z, desired.z, this.CAM.smooth, dt);
    this.camState.target.x = NH.Util.damp(this.camState.target.x, focus.x, this.CAM.smooth, dt);
    this.camState.target.y = NH.Util.damp(this.camState.target.y, focus.y, this.CAM.smooth, dt);
    this.camState.target.z = NH.Util.damp(this.camState.target.z, focus.z, this.CAM.smooth, dt);

    let sx = 0, sy = 0;
    if (this.shakeEnabled && this.camState.shake > 0.001){
      this.camState.shakeT += dt * 40;
      sx = Math.sin(this.camState.shakeT * 1.7) * this.camState.shake;
      sy = Math.cos(this.camState.shakeT * 2.3) * this.camState.shake * 0.6;
      this.camState.shake = NH.Util.damp(this.camState.shake, 0, 0.16, dt);
    }
    this.camera.position.set(this.camState.pos.x + sx, this.camState.pos.y + sy, this.camState.pos.z);
    this.camera.lookAt(this.camState.target);
    if (sx || sy) this.camera.rotateZ(sx * 0.4);

    /* 7차: 던전 안에서는 오버월드 연출·노드·NPC·채집 갱신을 멈춘다 (던전 전용 업데이트만) */
    if (NH.Dungeon && NH.Dungeon.active){
      this.renderer.setClearColor(this.scene.fog ? this.scene.fog.color : 0x171231);
      return;
    }

    /* 구역 안개 */
    const zi = this.zoneIndex(h.pos.z);
    const pal = this.zoneFog[zi];
    const targetFog = new THREE.Color(pal.fog);
    this.scene.fog.color.lerp(targetFog, Math.min(1, dt * 1.2));
    if (this.hemi) this.hemi.color.lerp(new THREE.Color(pal.hemi), Math.min(1, dt * 1.2));
    this.renderer.setClearColor(this.scene.fog.color);

    /* 캠프 연출 */
    const t = elapsed;
    const fire = this.campItems.fire;
    if (fire){
      const flick = 1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 13.7) * 0.05;
      fire.userData.light.intensity = 3.4 * flick;
      fire.userData.fire.scale.set(1, flick, 1);
      fire.userData.glow.material.opacity = 0.45 + 0.12 * flick;
      fire.userData.fire2.rotation.y += dt * 1.5;
      if (fire.userData.fire3) fire.userData.fire3.scale.set(1 + Math.sin(t * 11) * 0.08, 1 + Math.sin(t * 7.3) * 0.1, 1);
    }
    if (this.campItems.totem){
      this.campItems.totem.userData.crystal.rotation.y += dt * 1.1;
      this.campItems.totem.userData.crystal.position.y = 1.95 + Math.sin(t * 2) * 0.06;
    }
    const ring = this.campItems.ring;
    if (ring){
      ring.material.opacity = 0.32 + Math.sin(t * 2.2) * 0.1;
      this.campItems.ring2.rotation.z += dt * 0.15;
      ring.rotation.z -= dt * 0.08;
    }
    /* 마을 NPC */
    if (this.npcs){
      for (const n of this.npcs){
        const d = Math.hypot(n.group.position.x - h.pos.x, n.group.position.z - h.pos.z);
        n.update(dt, t, d, h.pos);
      }
    }
    /* 변환기 크리스탈 · 마법진 */
    if (this.converter && this.converter.userData){
      const u = this.converter.userData;
      if (u.crystal){ u.crystal.rotation.y += dt * 0.8; u.crystal.position.y = 1.15 + Math.sin(t * 1.6) * 0.06; }
      if (u.ring1) u.ring1.rotation.z += dt * 0.9;
      if (u.ring2) u.ring2.rotation.z -= dt * 1.3;
      if (u.glow) u.glow.material.opacity = 0.4 + Math.sin(t * 2.2) * 0.14;
    }
    /* 청사진 건설 부지 */
    if (this.buildPadMesh && this.buildPadMesh.visible){
      const u = this.buildPadMesh.userData;
      if (u.disc) u.disc.material.opacity = 0.18 + Math.sin(t * 2) * 0.07;
      if (u.rim) u.rim.rotation.z += dt * 0.5;
      if (u.holo){
        u.holo.rotation.y += dt * 0.9;
        u.holo.position.y = 1.05 + Math.sin(t * 1.8) * 0.09;
      }
    }
    /* 버프 석상 팝 */
    if (this.statue){
      const s = this.statue.scale.x;
      if (s < 1){
        this.statue.scale.setScalar(Math.min(1, s + dt * 3.4));
        if (s > 0.88 && !this._statueBounced){
          this._statueBounced = true;
          NH.World.shake(0.18);
        }
      }
      const u = this.statue.userData;
      if (u.star) u.star.rotation.y += dt * 1.6;
      if (u.glow) u.glow.material.opacity = 0.4 + Math.sin(t * 2.4) * 0.14;
    }
    if (this.deliveryRing){
      this.deliveryRing.material.opacity = 0.3 + Math.sin(t * 2.6) * 0.14;
      this.deliveryRing.rotation.z += dt * 0.4;
    }
    /* 바다 물결 · 곡선 포말 */
    if (this.water){
      this.water.position.y = this.beach.waterY + Math.sin(t * 1.5) * 0.025;
      if (this.foamMesh){
        this.foamMesh.material.opacity = 0.66 + Math.sin(t * 2.2) * 0.2;
        this.foamMesh.material.map.offset.x = t * 0.05;
        this.foamMesh.position.z = Math.sin(t * 1.4) * 0.35;
      }
      if (this.foamMesh2){
        this.foamMesh2.material.opacity = 0.28 + Math.sin(t * 1.9 + 2) * 0.14;
        this.foamMesh2.material.map.offset.x = -t * 0.035;
        this.foamMesh2.position.z = Math.sin(t * 1.1 + 1.2) * 0.5;
      }
    }
    if (this._updateFish) this._updateFish(dt, t);
    if (NH.Farm && NH.Farm.update) NH.Farm.update(dt, t);
    if (NH.Factory && NH.Factory.update) NH.Factory.update(dt, t);
    if (NH.Workers && NH.Workers.update) NH.Workers.update(dt, t);
    if (NH.Trade && NH.Trade.update) NH.Trade.update(dt, t);
    if (NH.Town && NH.Town.update) NH.Town.update(dt, t);
    if (NH.Construction && NH.Construction.update) NH.Construction.update(dt, t);
    if (NH.Fly) NH.Fly.update(dt);
    if (NH.Bounce) NH.Bounce.update(dt);
    for (const b of this.barriers){
      if (!b.locked) continue;
      b.mesh.userData.tex.offset.y -= dt * 0.35;
      b.mesh.userData.mat.opacity = 0.34 + Math.sin(t * 3) * 0.07;
    }
    for (const tp of this.teleports){
      tp.group.userData.rings[0].rotation.z += dt * 0.6;
      tp.group.userData.rings[1].rotation.z -= dt * 0.9;
      tp.group.userData.glow.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.07;
      if (tp.cd > 0) tp.cd -= dt;
    }
    /* 노드 재생·성장 (state: READY | REGROWING + growthProgress) + 원거리 LOD */
    const camP = this.camera.position;
    for (const n of this.nodes){
      /* --- LOD: 카메라 35m 밖이면 외곽선·그림자 동적 OFF (60FPS) --- */
      if (n.lodOutline === undefined){
        n.lodOutline = []; n.lodShadow = [];
        n.group.traverse(o => {
          if (o.userData && o.userData.isOutline) n.lodOutline.push(o);
          else if (o.isMesh) n.lodShadow.push(o);
        });
        n.lodFar = false;
      }
      const cdx = n.x - camP.x, cdz = n.z - camP.z;
      const far = (cdx * cdx + cdz * cdz) > 35 * 35;
      if (far !== n.lodFar){
        n.lodFar = far;
        for (const o of n.lodOutline) o.visible = !far;
        for (const o of n.lodShadow) o.castShadow = !far;
      }
      if (n.state === 'REGROWING'){
        const prev = n.growthProgress;
        n.growthProgress = Math.min(1, n.growthProgress + dt / n.regrowTime);
        const p = n.growthProgress;
        /* 마일스톤 0.30 / 0.65 / 1.00 통통 바운스 */
        for (const m of [0.30, 0.65, 1.00]){
          if (prev < m && p >= m){
            n.pulseT = 0.4;
            const mp = new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.6, n.z);
            NH.FX.spawnSparks(mp, m >= 1 ? '#FFE9A8' : '#B6F09C', m >= 1 ? 12 : 5, { speed: 2, up: 2.6, life: 0.45 });
          }
        }
        if (p >= 0.85 && !n.crystalsShown && n.group.userData.crystals){
          n.crystalsShown = true;
          n.group.userData.crystals.visible = true;
          NH.FX.spawnSparks(new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.7, n.z), n.group.userData.gemCol || '#7df9ff', 10, { speed: 2.2, up: 3, life: 0.5 });
        }
        if (p >= 1){
          n.state = 'READY'; n.alive = true; n.hitsLeft = n.maxHits;
          n.pulseT = 0.4; n.crystalsShown = false;
          if (n.fruits) for (const f of n.fruits) f.userData.taken = false;
          /* 1.0 금속 글린트 */
          NH.FX.spawnSparks(new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.9, n.z), '#FFF2C4', 14, { speed: 2.6, up: 3.4, life: 0.55 });
          NH.FX.ring(new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.08, n.z), '#7fe0a8', { to: 2.2, life: 0.4, from: 0.2 });
        }
        /* 카메라 45m 밖이면 타이머만 누적, 시야 진입 시 스케일 동기화 */
        const cd = Math.hypot(n.x - this.camera.position.x, n.z - this.camera.position.z);
        if (cd <= 45){ this.syncNode(n, dt); n.dirty = false; }
        else n.dirty = true;
      }
      if (n.wobble > 0){
        n.wobble = Math.max(0, n.wobble - dt * 4);
        n.group.rotation.z = Math.sin(n.wobble * 30) * 0.09 * n.wobble;
      }
      if (n.flash > 0){
        n.flash -= dt;
        if (n.flash <= 0) NH.Parts.unflash(n.group.userData.mats);
      }
    }
    for (const c of this.chests){
      if (!c.alive && c.respawnAt > 0 && t >= c.respawnAt){
        c.alive = true; c.hitsLeft = c.maxHits; c.group.visible = true; c.respawnAt = 0;
        NH.FX.spawnSparks(new THREE.Vector3(c.x, this.getGroundHeight(c.x, c.z) + 0.4, c.z), '#ffd166', 10, { speed: 2, up: 3 });
      }
      if (c.wobble > 0){
        c.wobble = Math.max(0, c.wobble - dt * 4);
        c.group.rotation.z = Math.sin(c.wobble * 30) * 0.1 * c.wobble;
      }
    }
    for (const hz of this.hazards){
      if (hz.type === 'lava' && hz.mesh.userData.glow){
        hz.mesh.userData.glow.material.opacity = 0.3 + Math.sin(t * 3 + hz.x) * 0.1;
      }
    }
    if (this.grass) this.grass.rotation.y = Math.sin(t * 0.15) * 0.01;
  },

  /* 노드 성장 스케일 반영 — 메시 새로 생성 없이 Base/Grow 스케일 보간 */
  syncNode(n, dt){
    const p = n.growthProgress;
    const s = Math.max(0.08, Math.pow(p, 0.85));
    let pulse = 0;
    if (n.pulseT > 0){
      n.pulseT = Math.max(0, n.pulseT - (dt || 0));
      pulse = Math.sin((1 - n.pulseT / 0.4) * Math.PI) * 0.14;
    }
    if (n.grow){
      n.grow.scale.setScalar(s * (1 + pulse));
      if (n.base) n.base.visible = (n.state === 'REGROWING') && p < 0.92;
      if (n.group.userData.sprout) n.group.userData.sprout.visible = p < 0.45;
      if (n.fruits){
        const showF = p >= 0.85;
        for (const f of n.fruits){ if (!f.userData.taken) f.visible = showF; }
      }
      if (n.group.userData.crystals) n.group.userData.crystals.visible = p >= 0.85;
    }
    if (n.obstacle){
      n.obstacle.r = (n.state === 'READY') ? n.radius : (p >= 0.55 ? n.radius * 0.45 : 0);
    }
  },

  shake(amount){
    if (!this.shakeEnabled) return;
    this.camState.shake = Math.min(0.5, this.camState.shake + amount);
  },

  resize(){
    const W = this.container.clientWidth, H = this.container.clientHeight;
    if (!W || !H) return;
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(W, H);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  },

  /* ================= 레이더 미니맵 & 전체 지도 ================= */
  _mapPaint(ctx, S, cx, cz, range, opts){
    opts = opts || {};
    const k = S / (range * 2);
    const tx = x => S / 2 + (x - cx) * k;
    const ty = z => S / 2 + (z - cz) * k;
    const B = this.beach;
    const zTop = cz - range - 4, zBot = cz + range + 4;
    /* 물 */ 
    ctx.beginPath();
    ctx.moveTo(S / 2, ty(zTop));
    for (let z = zTop; z <= zBot; z += 2) ctx.lineTo(tx(this.getCoastlineX(z)), ty(z));
    ctx.lineTo(tx(this.getCoastlineX(zBot)), ty(zBot));
    ctx.lineTo(-S * 2, ty(zBot)); ctx.lineTo(-S * 2, ty(zTop));
    ctx.closePath();
    ctx.fillStyle = opts.pastel ? '#7DD3FC' : '#38BDF8';
    ctx.fill();
    /* 모래사장 */
    ctx.beginPath();
    let first = true;
    for (let z = zTop; z <= zBot; z += 2){ const px = tx(this.getCoastlineX(z)); if (first){ ctx.moveTo(px, ty(z)); first = false; } else ctx.lineTo(px, ty(z)); }
    for (let z = zBot; z >= zTop; z -= 2) ctx.lineTo(tx(this.getCoastlineX(z) + 4.6), ty(z));
    ctx.closePath();
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
    /* 육지 단차 색 */
    const bands = [
      { from: -15, to: 40, color: '#4ADE80' },
      { from: -29, to: -15, color: '#22C55E' },
      { from: -112, to: -29, color: '#15803D' }
    ];
    for (const b of bands){
      const z0 = Math.max(zTop, b.from), z1 = Math.min(zBot, b.to);
      if (z1 <= z0) continue;
      ctx.beginPath();
      ctx.moveTo(tx(this.getCoastlineX(z0) + 0.2), ty(z0));
      for (let z = z0; z <= z1; z += 2) ctx.lineTo(tx(this.getCoastlineX(z) + 0.2), ty(z));
      ctx.lineTo(S * 2, ty(z1)); ctx.lineTo(S * 2, ty(z0));
      ctx.closePath();
      ctx.fillStyle = b.color;
      ctx.fill();
    }
    /* 월드 이동 경계(bounds) — 실제 이동 한계선과 같은 좌표로 그린다 */
    const B2 = this.bounds;
    ctx.fillStyle = 'rgba(8,20,14,0.55)';
    const ex = tx(B2.maxX), nz = ty(B2.minZ), sz = ty(B2.maxZ);
    if (ex < S) ctx.fillRect(ex, 0, S - ex, S);
    if (nz > 0) ctx.fillRect(0, 0, S, nz);
    if (sz < S) ctx.fillRect(0, sz, S, S - sz);
    ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = Math.max(1.5, S * 0.012);
    ctx.setLineDash([4, 3]);
    if (ex > 0 && ex < S){ ctx.beginPath(); ctx.moveTo(ex, 0); ctx.lineTo(ex, S); ctx.stroke(); }
    if (nz > 0 && nz < S){ ctx.beginPath(); ctx.moveTo(0, nz); ctx.lineTo(S, nz); ctx.stroke(); }
    if (sz > 0 && sz < S){ ctx.beginPath(); ctx.moveTo(0, sz); ctx.lineTo(S, sz); ctx.stroke(); }
    ctx.setLineDash([]);

    /* 절벽 테두리 (두꺼운 갈색) */
    ctx.strokeStyle = '#78350F'; ctx.lineWidth = Math.max(2.5, S * 0.022);
    for (const e of this.tiers){
      if (e.z < zTop || e.z > zBot) continue;
      ctx.beginPath();
      ctx.moveTo(tx(this.getCoastlineX(e.z)), ty(e.z));
      ctx.lineTo(S * 2, ty(e.z));
      ctx.stroke();
    }
    /* 계단(경사로) 통로 */
    for (const e of this.tiers){
      if (e.z < zTop || e.z > zBot) continue;
      for (const r of e.ramps){
        ctx.fillStyle = '#D6C08A';
        ctx.fillRect(tx(r[0]), ty(e.z) - S * 0.022, (r[1] - r[0]) * k, S * 0.044);
        ctx.strokeStyle = 'rgba(120,53,15,0.55)'; ctx.lineWidth = 1;
        ctx.strokeRect(tx(r[0]), ty(e.z) - S * 0.022, (r[1] - r[0]) * k, S * 0.044);
      }
    }
    /* 무인도 */
    ctx.beginPath();
    ctx.arc(tx(this.island.x), ty(this.island.z), Math.max(3, this.island.r * k), 0, Math.PI * 2);
    ctx.fillStyle = '#FDE68A'; ctx.fill();
    ctx.strokeStyle = '#B45309'; ctx.lineWidth = 2; ctx.stroke();
    /* 마을 안전구역 */
    ctx.beginPath();
    ctx.arc(tx(0), ty(0), Math.max(6, NH.World.SAFE_R * k), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(186,230,253,0.85)'; ctx.fill();
    ctx.strokeStyle = '#0EA5E9'; ctx.lineWidth = 2; ctx.stroke();
    /* 마을 아이콘: 모닥불 */
    const mx = tx(0), my = ty(0);
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(mx - 4, my + 2, 8, 2.4);
    ctx.beginPath();
    ctx.moveTo(mx, my - 5); ctx.quadraticCurveTo(mx + 4, my - 1, mx, my + 2);
    ctx.quadraticCurveTo(mx - 4, my - 1, mx, my - 5);
    ctx.fillStyle = '#F97316'; ctx.fill();
    /* 던전 포털 */
    const px2 = tx(0), pz2 = ty(-5.4);
    ctx.save();
    ctx.translate(px2, pz2); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#A855F7'; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2;
    ctx.fillRect(-3.4, -3.4, 6.8, 6.8); ctx.strokeRect(-3.4, -3.4, 6.8, 6.8);
    ctx.restore();
  },

  drawMinimap(ctx, hero, enemies, boss, size){
    if (NH.Dungeon && NH.Dungeon.active){ NH.Dungeon.drawMinimap(ctx, hero, enemies, size); return; }
    const S = size || 120;
    const dpr = 2;
    ctx.clearRect(0, 0, S * dpr, S * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    /* 배경 */
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = '#0B1220'; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); ctx.clip();
    const range = 38;
    const k = S / (range * 2);
    const cx = hero ? hero.pos.x : 0, cz = hero ? hero.pos.z : 0;
    this._mapPaint(ctx, S, cx, cz, range, { pastel: true });
    const tx = x => S / 2 + (x - cx) * k;
    const ty = z => S / 2 + (z - cz) * k;
    /* 마커 여백: 미니맵 반지름의 82% 안쪽으로 클램프 */
    const RM = (S / 2 - 2) * 0.82;
    const cp = (px, pz) => {
      const dx = px - S / 2, dz = pz - S / 2, d = Math.hypot(dx, dz);
      if (d <= RM) return [px, pz];
      const kk = RM / d;
      return [S / 2 + dx * kk, S / 2 + dz * kk];
    };

    /* 몬스터 */
    for (const e of (enemies || [])){
      if (!e.alive) continue;
      if (Math.abs(e.pos.x - cx) > range + 6 || Math.abs(e.pos.z - cz) > range + 6) continue;
      const ep = cp(tx(e.pos.x), ty(e.pos.z));
      const ex = ep[0], ez = ep[1];
      if (e.isBoss || e.isElite){
        ctx.beginPath();
        ctx.arc(ex, ez, e.isBoss ? 6 : 4.6, 0, Math.PI * 2);
        ctx.fillStyle = '#DC2626'; ctx.fill();
        ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2; ctx.stroke();
        /* 해골(별) 마커 */
        ctx.fillStyle = '#fff';
        const rr = e.isBoss ? 3.2 : 2.4;
        ctx.beginPath();
        for (let i = 0; i < 5; i++){
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          const a2 = a + Math.PI / 5;
          ctx.lineTo(ex + Math.cos(a) * rr, ez + Math.sin(a) * rr);
          ctx.lineTo(ex + Math.cos(a2) * rr * 0.45, ez + Math.sin(a2) * rr * 0.45);
        }
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(ex, ez, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444'; ctx.fill();
        ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    }
    /* 현재 퀘스트 목표 */
    const q = NH.Progress.quest();
    let qt = null;
    if (q){
      if (q.type === 'supply' && NH.World.town) qt = { x: NH.World.town.forge.x, z: NH.World.town.forge.z };
      else if (q.type === 'wood' || q.type === 'ore'){
        let best = null, bd = 1e9;
        for (const n of this.nodes){
          if (!n.alive || n.kind !== (q.type === 'wood' ? 'tree' : 'ore')) continue;
          const d = Math.hypot(n.x - cx, n.z - cz);
          if (d < bd){ bd = d; best = n; }
        }
        if (best) qt = { x: best.x, z: best.z };
      } else if (q.type === 'kill'){
        let best = null, bd = 1e9;
        for (const e of (enemies || [])){
          if (!e.alive) continue;
          const d = Math.hypot(e.pos.x - cx, e.pos.z - cz);
          if (d < bd){ bd = d; best = e; }
        }
        if (best) qt = { x: best.pos.x, z: best.pos.z };
      } else if (q.type === 'boss'){
        const zi = Math.min(3, Math.max(1, q.target));
        qt = { x: 0, z: NH_DATA.ZONES[zi - 1].gateZ };
      } else if (q.type === 'build' || q.type === 'settle'){
        qt = { x: 0, z: 0 };
      }
    }
    if (qt){
      let qx = tx(qt.x), qz = ty(qt.z);
      const dxq = qx - S / 2, dzq = qz - S / 2;
      const distq = Math.hypot(dxq, dzq);
      const lim = RM - 6;
      if (distq > lim){
        const a = Math.atan2(dzq, dxq);
        qx = S / 2 + Math.cos(a) * lim; qz = S / 2 + Math.sin(a) * lim;
        /* 테두리 고정 노란 화살표 */
        ctx.save();
        ctx.translate(qx, qz); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -4.6); ctx.lineTo(-4, 4.6);
        ctx.closePath();
        ctx.fillStyle = '#FDE047'; ctx.fill();
        ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.restore();
      } else {
        const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 240);
        ctx.beginPath(); ctx.arc(qx, qz, 6 + pulse * 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(253,224,71,' + (0.35 + pulse * 0.3) + ')'; ctx.fill();
        ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        for (let i = 0; i < 5; i++){
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          const a2 = a + Math.PI / 5;
          ctx.lineTo(qx + Math.cos(a) * 4, qz + Math.sin(a) * 4);
          ctx.lineTo(qx + Math.cos(a2) * 1.8, qz + Math.sin(a2) * 1.8);
        }
        ctx.closePath(); ctx.fill();
      }
    }
    /* 플레이어 (중앙 순백 화살표 + 검은 테두리) */
    ctx.save();
    ctx.translate(S / 2, S / 2);
    ctx.rotate(hero ? -hero.facing + Math.PI : 0);
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6.4, 6); ctx.lineTo(0, 3.2); ctx.lineTo(-6.4, 6);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.restore();
    ctx.restore();
    /* 프레임 */
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#090d16'; ctx.lineWidth = 3.4; ctx.stroke();
    /* N */
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 9px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', S / 2, 9);
    ctx.restore();
  },

  /* 큰 전체 지도 (미니맵 터치) */
  drawWorldMap(ctx, S, dprIn){
    const dpr = dprIn || Math.min(2, window.devicePixelRatio || 1);
    ctx.clearRect(0, 0, S * dpr, S * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    /* 전체 지도 영역: x -72..44, z -112..30 */
    const x0 = -72, x1 = 44, z0 = -114, z1 = 30;
    const range = Math.max((x1 - x0), (z1 - z0)) / 2;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    ctx.fillStyle = '#0B1220'; ctx.fillRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, S, S, 16) : ctx.rect(0, 0, S, S);
    ctx.clip();
    this._mapPaint(ctx, S, cx, cz, range, { pastel: true });
    const k = S / (range * 2);
    const tx = x => S / 2 + (x - cx) * k;
    const ty = z => S / 2 + (z - cz) * k;
    /* 던전 포털 */ 
    ctx.save(); ctx.translate(tx(0), ty(-5.4)); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#A855F7'; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2;
    ctx.fillRect(-4, -4, 8, 8); ctx.strokeRect(-4, -4, 8, 8); ctx.restore();
    /* 무인도 표시 텍스트 */
    ctx.font = 'bold 9px Jua, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#78350F';
    ctx.fillText('무인도', tx(this.island.x), ty(this.island.z) + 18);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillText('바다', Math.max(18, tx(this.beach.baseX - 22)), ty(-30));
    ctx.fillStyle = '#14532D';
    ctx.fillText('마을', tx(0), ty(0) + 22);
    /* 몬스터는 표시하지 않고, 보스 거점만 */
    for (let zi = 1; zi <= 3; zi++){
      const gz = NH_DATA.ZONES[zi - 1].gateZ;
      ctx.fillStyle = 'rgba(220,38,38,0.85)';
      ctx.beginPath(); ctx.arc(tx(0), ty(gz), 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    /* 플레이어 */
    const hero = NH.Hero;
    if (hero){
      ctx.save();
      ctx.translate(tx(hero.pos.x), ty(hero.pos.z));
      ctx.rotate(-hero.facing + Math.PI);
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(0, 4); ctx.lineTo(-7, 7); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = '#090d16'; ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, S - 3, S - 3);
    ctx.restore();
  }
};
