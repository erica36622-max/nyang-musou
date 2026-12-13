/* ============================================================
 * 냥이 무쌍 · 3D 월드 (지형·조명·카메라·장애물·채집노드·장벽)
 * ============================================================ */
window.NH = window.NH || {};

NH.World = {
  scene: null, camera: null, renderer: null, camRig: null, container: null,
  obstacles: [], nodes: [], chests: [], teleports: [], hazards: [],
  buildings: {}, barriers: [], campItems: {},
  hero: null,
  CAM: { pitch: 47 * Math.PI / 180, yaw: 0, dist: 14.8, fov: 36, smooth: 0.12, lead: 0.12, ahead: 1.0 },
  camState: { pos: new THREE.Vector3(), target: new THREE.Vector3(), dist: 18, shake: 0, shakeT: 0 },
  shakeEnabled: true,
  zoneFog: [
    { fog: '#bfe6d8', sky: '#ffffff', hemi: '#cfeeff', ground: '#6fa87a' },
    { fog: '#7fb0b0', sky: '#c9e6ee', hemi: '#b8dcff', ground: '#4a6b62' },
    { fog: '#4a3f6e', sky: '#c8b4ff', hemi: '#b09cff', ground: '#3a2f4d' }
  ],
  bounds: { minX: -58, maxX: 58, minZ: -112, maxZ: 34 },
  camp: { x: 0, z: 0, radius: 4.5 },

  init(container){
    this.container = container;
    if (THREE.ColorManagement) { THREE.ColorManagement.enabled = true; if ('legacyMode' in THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; }
    const W = container.clientWidth || 390, H = container.clientHeight || 844;

    /* iOS WKWebView 안전한 컨텍스트 생성 */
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
      NH.UI && NH.UI.toast && NH.UI.toast('그래픽 컨텍스트가 잠시 끊겼어요. 화면을 새로고침합니다', 'warn');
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

    this.camera = new THREE.PerspectiveCamera(this.CAM.fov, W / H, 0.1, 420);
    this.scene.add(this.camera);
    this.camRig = this.camera;

    this._lights();
    this._sky();
    this._ground();
    this._decor();
    this._camp();
    this._barriers();
    this._nodes();
    this._chests();
    this._teleports();
    this._hazards();
    this._buildings();

    this.camera.position.set(0, 14, 24);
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

  _ground(){
    const w = 200, d = 240, segW = 64, segD = 76;
    const geo = new THREE.PlaneGeometry(w, d, segW, segD);
    geo.rotateX(-Math.PI / 2);
    const colors = [];
    const zoneColors = [
      new THREE.Color('#3f7d55'), new THREE.Color('#326347'),   /* 1구역 초원 */
      new THREE.Color('#2b544e'), new THREE.Color('#203e3c'),   /* 2구역 늪/묘지 */
      new THREE.Color('#2a2340'), new THREE.Color('#1e1830')    /* 3구역 화산 폐허 */
    ];
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), z = pos.getZ(i) - 40;
      pos.setZ(i, z);
      /* 가장자리 언덕 */
      const edge = Math.max(0, Math.abs(x) - 46) / 14;
      const edgeZ = Math.max(0, z - 22) / 14;
      const rr = Math.hypot(x, z);
      const flat = rr < 13 ? 0 : Math.min(1, (rr - 13) / 8);
      const ripple = Math.sin(x * 0.35) * Math.cos(z * 0.3) * 0.16 * (1 - Math.min(1, edge));
      const h = Math.pow(Math.max(edge, edgeZ), 2) * 5.2 + ripple * flat;
      pos.setY(i, h);
      const t = z > -30 ? 0 : z > -36 ? (z + 36) / 6 : z > -62 ? 1 : z > -68 ? (-62 - z) / 6 : 2;
      let c;
      if (t === 0) c = zoneColors[0].clone().lerp(zoneColors[1], Math.abs(Math.sin(x * 0.08 + z * 0.05)) * 0.5);
      else if (t === 1) c = zoneColors[2].clone().lerp(zoneColors[3], Math.abs(Math.sin(x * 0.07)) * 0.5);
      else if (t === 2) c = zoneColors[4].clone().lerp(zoneColors[5], Math.abs(Math.sin(x * 0.09)) * 0.5);
      else if (t > 0 && t < 1) c = zoneColors[0].clone().lerp(zoneColors[2], t);
      else c = zoneColors[2].clone().lerp(zoneColors[4], t - 1);
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    /* 잔디 텍스처 (회색조 → 버텍스 컬러로 착색) */
    const gc = document.createElement('canvas'); gc.width = gc.height = 256;
    const gx = gc.getContext('2d');
    gx.fillStyle = '#d9d9d9'; gx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++){
      const x = Math.random() * 256, y = Math.random() * 256;
      const v = Math.random();
      gx.fillStyle = v > 0.5 ? 'rgba(255,255,255,' + (0.06 + Math.random() * 0.16) + ')' : 'rgba(0,0,0,' + (0.05 + Math.random() * 0.14) + ')';
      gx.beginPath(); gx.ellipse(x, y, 2 + Math.random() * 9, 1 + Math.random() * 4, Math.random() * 3, 0, Math.PI * 2); gx.fill();
    }
    for (let i = 0; i < 900; i++){
      const x = Math.random() * 256, y = Math.random() * 256;
      gx.strokeStyle = 'rgba(255,255,255,' + (0.05 + Math.random() * 0.12) + ')';
      gx.lineWidth = 1;
      gx.beginPath(); gx.moveTo(x, y); gx.lineTo(x + (Math.random() - 0.5) * 3, y - 3 - Math.random() * 5); gx.stroke();
    }
    const gtex = new THREE.CanvasTexture(gc);
    gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping;
    gtex.repeat.set(26, 32);
    if ('encoding' in gtex) gtex.encoding = THREE.sRGBEncoding;
    if (this.renderer) gtex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0, map: gtex });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.ground = ground;

    /* 길: 얇은 흙길 */
    const pathMat = new THREE.MeshStandardMaterial({ color: '#8d8068', roughness: 1, transparent: true, opacity: 0.22, map: NH.Parts.tex('dirt') });
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 132, 1, 30), pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.06, -52);
    path.receiveShadow = true;
    this.scene.add(path);
    this.pathMesh = path;

    /* 잔디 */
    const grass = NH.Props.grass(3200, 118, z => (z - 32) > -34 ? 0 : (z - 32) > -68 ? 1 : 2);
    grass.position.z = -32;
    this.scene.add(grass);
    this.grass = grass;
  },

  _decor(){
    const rand = NH.Util.rand;
    /* 구역별 큰 나무/바위 */
    for (let i = 0; i < 26; i++){
      const z = -8 - Math.random() * 96;
      const x = (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 38);
      if (z < -34 && z > -40) continue;
      const isZone2 = z < -34, isZone3 = z < -68;
      if (!isZone3 && Math.random() < 0.6){
        const t = NH.Props.tree(Math.random() > 0.7 ? 2 : 0);
        const s = 1.1 + Math.random() * 0.7;
        t.scale.setScalar(s);
        t.position.set(x, 0, z);
        t.rotation.y = Math.random() * 6;
        this.scene.add(t);
        this.obstacles.push({ type: 'circle', x, z, r: 0.5 * s });
      } else if (isZone3 && Math.random() < 0.55){
        const p = NH.Props.pillar();
        p.position.set(x, 0, z);
        p.rotation.y = Math.random() * 0.4 - 0.2;
        p.scale.setScalar(0.8 + Math.random() * 0.6);
        this.scene.add(p);
        this.obstacles.push({ type: 'circle', x, z, r: 0.65 });
      } else {
        const r = NH.Props.rock(0.5 + Math.random() * 0.7);
        r.position.set(x, 0, z);
        r.rotation.y = Math.random() * 6;
        this.scene.add(r);
        this.obstacles.push({ type: 'circle', x, z, r: 0.7 });
      }
    }
    /* 2구역 묘지 */
    for (let i = 0; i < 14; i++){
      const z = -38 - Math.random() * 28;
      const x = (Math.random() > 0.5 ? 1 : -1) * (7 + Math.random() * 40);
      const gs = NH.Props.gravestone();
      gs.position.set(x, 0, z); gs.rotation.y = Math.random() * 0.6 - 0.3;
      gs.scale.setScalar(0.85 + Math.random() * 0.5);
      this.scene.add(gs);
    }
    /* 버섯 */
    for (let i = 0; i < 26; i++){
      const z = -34 - Math.random() * 70;
      const x = (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 45);
      const m = NH.Props.mushroom(0.7 + Math.random() * 1.1);
      m.position.set(x, 0, z);
      this.scene.add(m);
    }
    /* 구역 경계 표지 */
    for (const z of [-34, -68]){
      for (const x of [-20, 20]){
        const p = NH.Props.pillar();
        p.position.set(x, 0, z);
        p.scale.setScalar(1.15);
        this.scene.add(p);
        this.obstacles.push({ type: 'circle', x, z, r: 0.7 });
      }
    }

    /* 길가 나무·바위 (시야 채우기) */
    const nearTrees = [[-7.5,-14],[8.2,-20],[-9,-26],[7.6,-30],[-8, -44],[9.5,-48],[-7.2,-56],[8.4,-62],[-8.6,-76],[9,-84],[-7.8,-92],[8.2,-100]];
    nearTrees.forEach((p2, i) => {
      const t = NH.Props.tree(i % 3);
      t.position.set(p2[0], 0, p2[1]);
      t.scale.setScalar(0.85 + (i % 3) * 0.16);
      t.rotation.y = i * 1.7;
      this.scene.add(t);
      this.obstacles.push({ type: 'circle', x: p2[0], z: p2[1], r: 0.45 });
    });
    for (let i = 0; i < 26; i++){
      const z = -10 - Math.random() * 96;
      const x = (Math.random() > 0.5 ? 1 : -1) * (2.6 + Math.random() * 9);
      const r = NH.Props.rock(0.22 + Math.random() * 0.36);
      r.position.set(x, 0, z);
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
      g.position.set(x, 0, z);
      this.scene.add(g);
    }
    /* 캠프 근처 나무 몇 그루 */
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const t = NH.Props.tree(0);
      t.position.set(Math.cos(a) * 9.4, 0, Math.sin(a) * 9.4);
      t.scale.setScalar(1.1);
      this.scene.add(t);
      this.obstacles.push({ type: 'circle', x: t.position.x, z: t.position.z, r: 0.5 });
    }
  },

  _camp(){
    /* 마을 안전지대 링 */
    const ringMat = new THREE.MeshBasicMaterial({ color: '#5ff0c6', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.25, 4.45, 64), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.105;
    this.scene.add(ring);
    this.campItems.ring = ring;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.0, 48), ringMat.clone());
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.1; ring2.material.opacity = 0.22;
    this.scene.add(ring2);
    this.campItems.ring2 = ring2;

    const fire = NH.Props.campfire();
    fire.position.set(0, 0, -1.5); fire.scale.setScalar(0.85);
    this.scene.add(fire);
    this.campItems.fire = fire;
    this.obstacles.push({ type: 'circle', x: 0, z: -1.5, r: 0.5 });

    const totem = NH.Props.totem();
    totem.position.set(-2.3, 0, 0.4); totem.scale.setScalar(0.85);
    this.scene.add(totem);
    this.campItems.totem = totem;
    this.obstacles.push({ type: 'circle', x: -2.3, z: 0.4, r: 0.4 });

    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const l = NH.Props.lantern();
      l.position.set(Math.cos(a) * 3.7, 0, Math.sin(a) * 3.7);
      l.rotation.y = -a + Math.PI / 2;
      this.scene.add(l);
      if (i === 0) this.campItems.lantern = l;
    }
    /* 캠프 바닥 (돌 광장) */
    const fc = document.createElement('canvas'); fc.width = fc.height = 256;
    const fx = fc.getContext('2d');
    fx.fillStyle = '#8f8b82'; fx.beginPath(); fx.arc(128, 128, 128, 0, Math.PI * 2); fx.fill();
    for (let r = 1; r <= 4; r++){
      fx.strokeStyle = 'rgba(255,255,255,' + (0.05 + r * 0.03) + ')'; fx.lineWidth = 3;
      fx.beginPath(); fx.arc(128, 128, r * 30, 0, Math.PI * 2); fx.stroke();
    }
    for (let a = 0; a < 24; a++){
      fx.save(); fx.translate(128, 128); fx.rotate(a / 24 * Math.PI * 2);
      fx.strokeStyle = 'rgba(120,112,100,0.25)'; fx.lineWidth = 2;
      fx.beginPath(); fx.moveTo(34, 0); fx.lineTo(124, 0); fx.stroke(); fx.restore();
    }
    for (let i = 0; i < 90; i++){
      const a = Math.random() * Math.PI * 2, rr = Math.random() * 120;
      fx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.06) + ')';
      fx.beginPath(); fx.arc(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr, 1 + Math.random() * 3, 0, Math.PI * 2); fx.fill();
    }
    const ftex = new THREE.CanvasTexture(fc);
    if ('encoding' in ftex) ftex.encoding = THREE.sRGBEncoding;
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.4, 48),
      new THREE.MeshStandardMaterial({ map: ftex, color: '#d9d4c8', roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.085; floor.receiveShadow = true;
    this.scene.add(floor);
    this.campItems.floor = floor;
  },

  _barriers(){
    const defs = [
      { z: -34, zone: 2, color: '#a794ff', text: '2구역 · 왕관 슬라임을 처치하면 열려요' },
      { z: -68, zone: 3, color: '#ff9a5c', text: '3구역 · 독버섯 여왕을 처치하면 열려요' }
    ];
    for (const d of defs){
      const b = NH.Props.barrier(120, d.z, d.color);
      this.scene.add(b);
      const label = this.makeLabel(d.text, d.color);
      label.position.set(0, 8.4, d.z);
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
    /* 나무 (구역1·2) */
    const treePos = [
      [-9, -12], [10, -16], [-15, -22], [16, -26], [-6, -28], [12, -6], [-18, -8],
      [-11, -44], [9, -50], [-20, -56], [18, -60], [-7, -64], [13, -40],
      [-14, -76], [11, -82], [-19, -92], [17, -96], [-5, -102]
    ];
    treePos.forEach((p, i) => this.addNode('tree', p[0], p[1], i % 3));
    const orePos = [
      [-13, -18], [14, -30], [-17, -36],
      [-8, -46], [12, -52], [-22, -62], [19, -44], [6, -70], [-12, -72],
      [-16, -84], [10, -88], [-21, -98], [15, -104], [3, -94]
    ];
    orePos.forEach((p, i) => this.addNode('ore', p[0], p[1], i % 3));
  },

  addNode(kind, x, z, variant){
    const group = kind === 'tree' ? NH.Props.tree(variant) : NH.Props.ore(variant);
    group.position.set(x, 0, z);
    group.rotation.y = Math.random() * 6;
    this.scene.add(group);
    const node = {
      kind, x, z, group, hitsLeft: 3, maxHits: 3, respawnAt: 0, alive: true,
      radius: kind === 'tree' ? 0.55 : 0.6, wobble: 0, flash: 0
    };
    this.nodes.push(node);
    this.obstacles.push({ type: 'circle', x, z, r: node.radius });
    return node;
  },

  _chests(){
    const spots = [
      [-6, -8, 'pot'], [7, -14, 'chest'], [-12, -33, 'pot'], [11, -42, 'chest'],
      [-9, -58, 'pot'], [15, -66, 'chest'], [-15, -74, 'chest'], [8, -86, 'pot'], [-4, -96, 'chest']
    ];
    for (const s of spots){
      const g = s[2] === 'chest' ? NH.Props.chest() : NH.Props.pot();
      g.position.set(s[0], 0, s[1]);
      g.rotation.y = Math.random() * 6;
      this.scene.add(g);
      this.chests.push({ x: s[0], z: s[1], group: g, hitsLeft: 3, maxHits: 3, alive: true, respawnAt: 0, kind: s[2], wobble: 0 });
    }
  },

  _teleports(){
    const spots = [[-8, -24], [8, -30], [-9, -60], [9, -64], [-8, -98]];
    for (const s of spots){
      const t = NH.Props.teleportCircle();
      t.position.set(s[0], 0, s[1]);
      this.scene.add(t);
      this.teleports.push({ x: s[0], z: s[1], group: t, dwell: 0, cd: 0 });
    }
  },

  _hazards(){
    /* 2구역 슬로우 존 */
    for (const s of [[-10, -48, 4.2], [12, -58, 4.5], [-4, -64, 3.6]]){
      const m = new THREE.Mesh(new THREE.CircleGeometry(s[2], 28),
        new THREE.MeshBasicMaterial({ color: '#63d6c0', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(s[0], 0.05, s[1]);
      this.scene.add(m);
      this.hazards.push({ type: 'slow', x: s[0], z: s[1], r: s[2], mesh: m });
    }
    /* 3구역 용암 */
    for (const s of [[-11, -80, 3.2], [13, -90, 3.6], [-6, -104, 3.0], [17, -76, 2.6]]){
      const p = NH.Props.lavaPool(s[2]);
      p.position.set(s[0], 0, s[1]);
      this.scene.add(p);
      this.hazards.push({ type: 'lava', x: s[0], z: s[1], r: s[2], mesh: p });
    }
  },

  _buildings(){
    const spots = { forge: [-3.1, 2.1], warehouse: [3.1, 2.1], altar: [2.0, -1.9] };
    for (const id in spots){
      const b = NH.Props.building(id, 0);
      b.position.set(spots[id][0], 0, spots[id][1]);
      b.rotation.y = Math.PI;
      this.scene.add(b);
      this.buildings[id] = { mesh: b, x: spots[id][0], z: spots[id][1], id };
      this.obstacles.push({ type: 'circle', x: spots[id][0], z: spots[id][1], r: 1.2 });
    }
  },

  refreshBuilding(id, level){
    const b = this.buildings[id];
    if (!b) return;
    const pos = b.mesh.position.clone(), rot = b.mesh.rotation.y;
    this.scene.remove(b.mesh);
    const nm = NH.Props.building(id, level);
    nm.position.copy(pos); nm.rotation.y = rot;
    this.scene.add(nm);
    b.mesh = nm;
    if (level === 1){
      NH.FX.ring(new THREE.Vector3(pos.x, 0.1, pos.z), '#5ff0c6', { to: 5, life: 0.7 });
    }
  },

  zoneIndex(z){
    return z > -34 ? 0 : z > -68 ? 1 : 2;
  },

  /* 원-원 충돌 해결 (축 분리 슬라이딩) */
  resolve(pos, radius, dx, dz){
    let nx = pos.x + dx, nz = pos.z + dz;
    const ob = this.obstacles;
    /* X축 */
    for (let i = 0; i < ob.length; i++){
      const o = ob[i];
      if (o.type === 'circle'){
        const ddx = nx - o.x, ddz = pos.z - o.z, rr = radius + o.r;
        if (ddx * ddx + ddz * ddz < rr * rr){ nx = pos.x; }
      }
    }
    /* Z축 */
    for (let i = 0; i < ob.length; i++){
      const o = ob[i];
      if (o.type === 'circle'){
        const ddx = nx - o.x, ddz = nz - o.z, rr = radius + o.r;
        if (ddx * ddx + ddz * ddz < rr * rr){ nz = pos.z; }
      }
    }
    /* 구역 장벽 (잠김) */
    for (const b of this.barriers){
      if (b.locked && nz < b.z && pos.z >= b.z - 0.2){
        nz = b.z + radius + 0.1;
      }
    }
    /* 월드 경계 */
    nx = NH.Util.clamp(nx, this.bounds.minX, this.bounds.maxX);
    nz = NH.Util.clamp(nz, this.bounds.minZ, this.bounds.maxZ);
    pos.x = nx; pos.z = nz;
    return pos;
  },

  /* 원-원 충돌 해결 (축 분리 슬라이딩) */
  blockedAt(x, z, radius){
    for (const o of this.obstacles){
      if (o.type !== 'circle') continue;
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
    const target = open ? 0 : 0.42;
    b.mesh.userData.mat.opacity = open ? 0.0 : target;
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
    /* 태양광·그림자 추적 */
    this.sun.position.set(h.pos.x + 14, 26, h.pos.z + 12);
    this.sun.target.position.set(h.pos.x, 0, h.pos.z);
    this.sun.target.updateMatrixWorld();

    /* 카메라: 투영 카메라 고정 각도 + 부드러운 추적 + 선행 */
    const lead = h.vel ? h.vel.clone().multiplyScalar(this.CAM.lead) : new THREE.Vector3();
    const focus = new THREE.Vector3(h.pos.x + lead.x, 0.85, h.pos.z + lead.z);
    focus.z -= this.CAM.ahead;
    const bossZoom = (NH.Enemies && NH.Enemies.boss && NH.Enemies.boss.alive) ? 6.5 : 0;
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

    /* 셰이크 */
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

    /* 구역 안개/하늘 색 전환 */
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
      fire.userData.light.intensity = 2.4 * flick;
      fire.userData.fire.scale.set(1, flick, 1);
      fire.userData.glow.material.opacity = 0.45 + 0.12 * flick;
      fire.userData.fire2.rotation.y += dt * 1.5;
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
    /* 장벽 흐름 */
    for (const b of this.barriers){
      if (!b.locked) continue;
      b.mesh.userData.tex.offset.y -= dt * 0.35;
      b.mesh.userData.mat.opacity = 0.34 + Math.sin(t * 3) * 0.07;
    }
    /* 마법진 회전 */
    for (const tp of this.teleports){
      tp.group.userData.rings[0].rotation.z += dt * 0.6;
      tp.group.userData.rings[1].rotation.z -= dt * 0.9;
      tp.group.userData.glow.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.07;
      if (tp.cd > 0) tp.cd -= dt;
    }
    /* 노드 리젠 */
    for (const n of this.nodes){
      if (!n.alive && n.respawnAt > 0 && t >= n.respawnAt){
        n.alive = true; n.hitsLeft = n.maxHits;
        n.group.userData.stump.visible = false;
        n.group.userData.top.visible = true;
        n.group.scale.setScalar(0.2);
        n.grow = 0;
        NH.FX.spawnSparks(new THREE.Vector3(n.x, 0.5, n.z), '#7fe0a8', 10, { speed: 2, up: 3 });
      }
      if (n.grow != null && n.grow < 1){
        n.grow = Math.min(1, n.grow + dt * 2.2);
        const s = 1 + Math.sin(n.grow * Math.PI) * 0.15;
        n.group.scale.setScalar(n.grow * s);
        if (n.grow >= 1){ n.grow = null; n.group.scale.setScalar(1); }
      }
      /* 흔들림 */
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
        NH.FX.spawnSparks(new THREE.Vector3(c.x, 0.4, c.z), '#ffd166', 10, { speed: 2, up: 3 });
      }
      if (c.wobble > 0){
        c.wobble = Math.max(0, c.wobble - dt * 4);
        c.group.rotation.z = Math.sin(c.wobble * 30) * 0.1 * c.wobble;
      }
    }
    /* 용암 일렁임 */
    for (const hz of this.hazards){
      if (hz.type === 'lava' && hz.mesh.userData.glow){
        hz.mesh.userData.glow.material.opacity = 0.3 + Math.sin(t * 3 + hz.x) * 0.1;
      }
    }
    /* 잔디 살랑임 (저비용) */
    if (this.grass) this.grass.rotation.y = Math.sin(t * 0.15) * 0.01;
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

  /* ---------- 미니맵 ---------- */
  drawMinimap(ctx, hero, enemies, boss, size){
    const S = size || 120;
    const dpr = 2;
    ctx.clearRect(0, 0, S * dpr, S * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    /* 배경 */
    ctx.fillStyle = 'rgba(10,14,28,0.62)';
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5; ctx.stroke();
    const range = 62;
    const k = (S / 2 - 6) / range;
    const cx = hero ? hero.pos.x : 0, cz = hero ? hero.pos.z : 0;
    const tx = x => S / 2 + (x - cx) * k;
    const ty = z => S / 2 + (z - cz) * k;
    ctx.save();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); ctx.clip();
    /* 캠프 */
    ctx.fillStyle = 'rgba(95,240,198,0.85)';
    ctx.beginPath(); ctx.arc(tx(0), ty(0), 4, 0, Math.PI * 2); ctx.fill();
    /* 장벽 */
    for (const b of this.barriers){
      ctx.strokeStyle = b.locked ? 'rgba(167,148,255,0.85)' : 'rgba(120,255,190,0.35)';
      ctx.lineWidth = b.locked ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(0, ty(b.z)); ctx.lineTo(S, ty(b.z)); ctx.stroke();
    }
    /* 채집 노드 */
    ctx.fillStyle = 'rgba(255,209,102,0.75)';
    for (const n of this.nodes){
      if (!n.alive) continue;
      if (Math.abs(n.x - cx) > range || Math.abs(n.z - cz) > range) continue;
      ctx.fillRect(tx(n.x) - 1.2, ty(n.z) - 1.2, 2.4, 2.4);
    }
    /* 몬스터 */
    if (enemies){
      for (const e of enemies){
        if (!e.alive || Math.abs(e.pos.x - cx) > range || Math.abs(e.pos.z - cz) > range) continue;
        ctx.fillStyle = 'rgba(255,110,140,0.85)';
        ctx.beginPath(); ctx.arc(tx(e.pos.x), ty(e.pos.z), 1.7, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (boss && boss.alive){
      ctx.fillStyle = '#ff2f5e';
      ctx.beginPath(); ctx.arc(tx(boss.pos.x), ty(boss.pos.z), 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    /* 플레이어 */
    ctx.save();
    ctx.translate(tx(cx), ty(cz));
    ctx.rotate(hero ? hero.facing : 0);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(3.6, 4); ctx.lineTo(0, 2.2); ctx.lineTo(-3.6, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.restore();
    /* 방향 표시 */
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('N', S / 2, 9);
    ctx.restore();
  }
};
