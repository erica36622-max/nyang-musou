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
  /* 4차: 시야 1.65배 확장 (dist 14.8 → 24.4, fov 36 → 47, 각도 52°) */
  CAM: { pitch: 52 * Math.PI / 180, yaw: 0, dist: 24.4, fov: 47, smooth: 0.16, lead: 0.14, ahead: 1.2 },
  camState: { pos: new THREE.Vector3(), target: new THREE.Vector3(), dist: 24.4, shake: 0, shakeT: 0 },
  shakeEnabled: true,
  zoneFog: [
    { fog: '#bfe6d8', sky: '#ffffff', hemi: '#cfeeff', ground: '#6fa87a' },
    { fog: '#7fb0b0', sky: '#c9e6ee', hemi: '#b8dcff', ground: '#4a6b62' },
    { fog: '#4a3f6e', sky: '#c8b4ff', hemi: '#b09cff', ground: '#3a2f4d' }
  ],
  bounds: { minX: -46.5, maxX: 58, minZ: -112, maxZ: 34 },
  camp: { x: 0, z: 0, radius: 6.2 },
  /* ---------- 지형 ---------- */
  tiers: [
    { z: -15, y0: 0.0, y1: 1.8, ramps: [[-7, -0.5], [16, 23]] },
    { z: -29, y0: 1.8, y1: 3.6, ramps: [[-19, -12.5], [5, 12]] }
  ],
  beach: { sandX: -43, waterX: -47.5, sandY: -0.05, waterY: -0.3, minX: -46.6 },
  water: null, foam: null, pathMesh: null,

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
    /* 서쪽 해안선: 모래 → 물 */
    if (x < this.beach.sandX){
      const t = Math.min(1, (this.beach.sandX - x) / 3.4);
      y += this.beach.sandY * t;
    }
    if (x < this.beach.waterX){
      const t = Math.min(1, (this.beach.waterX - x) / 3);
      y = Math.min(y, 0) - 0.05 - 0.25 * t;
    }
    return y;
  },

  /* 물에 빠지지 않게 / 절벽을 못 넘게 */
  clampCliff(pos, radius, prevZ){
    /* 서쪽 바다 진입 차단 */
    if (pos.x < this.beach.minX) pos.x = this.beach.minX;
    /* 단차 경계(경사로 제외) */
    for (const e of this.tiers){
      if (prevZ == null) continue;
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

    this.camera = new THREE.PerspectiveCamera(this.CAM.fov, W / H, 0.1, 420);
    this.scene.add(this.camera);
    this.camRig = this.camera;

    this._lights();
    this._sky();
    this._ground();
    this._cliffs();
    this._beach();
    this._decor();
    this._camp();
    this._camps();
    this._barriers();
    this._nodes();
    this._chests();
    this._teleports();
    this._hazards();
    this._buildings();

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
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#eaf6e2'; g.fillRect(0, 0, 256, 256);
    /* 이끼 얼룩 */
    for (let i = 0; i < 90; i++){
      g.fillStyle = 'rgba(150,190,140,' + (0.16 + Math.random() * 0.24) + ')';
      g.beginPath();
      g.ellipse(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 26, 6 + Math.random() * 18, Math.random() * 3, 0, 6.3);
      g.fill();
    }
    /* 풀잎 */
    for (let i = 0; i < 900; i++){
      const x = Math.random() * 256, y = Math.random() * 256;
      const r = Math.random();
      g.strokeStyle = r > 0.66 ? 'rgba(255,255,255,0.32)' : r > 0.33 ? 'rgba(96,150,90,0.30)' : 'rgba(60,110,70,0.26)';
      g.lineWidth = 1 + Math.random();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 3, y - 3 - Math.random() * 6); g.stroke();
    }
    /* 밝은 하이라이트 */
    for (let i = 0; i < 220; i++){
      g.fillStyle = 'rgba(255,255,255,' + (0.10 + Math.random() * 0.16) + ')';
      g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.4, 0, 6.3); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(26, 26);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    if (this.renderer) t.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this._gTex = t;
    return t;
  },

  _ground(){
    const w = 200, d = 240, segW = 96, segD = 116;
    const geo = new THREE.PlaneGeometry(w, d, segW, segD);
    geo.rotateX(-Math.PI / 2);
    const colors = [];
    const zoneColors = [
      new THREE.Color('#4f9a6a'), new THREE.Color('#3f8257'),
      new THREE.Color('#37705f'), new THREE.Color('#2a564c'),
      new THREE.Color('#3a3256'), new THREE.Color('#2a2440')
    ];
    const pos = geo.attributes.position;
    const sand = new THREE.Color('#e8d7a8');
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), z = pos.getZ(i) - 40;
      pos.setZ(i, z);
      const edge = Math.max(0, Math.abs(x) - 46) / 14;
      const edgeZ = Math.max(0, z - 22) / 14;
      const rr = Math.hypot(x, z);
      const flat = rr < 14 ? 0 : Math.min(1, (rr - 14) / 9);
      const ripple = Math.sin(x * 0.35) * Math.cos(z * 0.3) * 0.16 * (1 - Math.min(1, edge)) * flat;
      /* 경계 언덕 (동쪽/남쪽 끝) */
      const hill = Math.pow(Math.max(edge, edgeZ), 2) * 4.6 * (x > 0 || z > 0 ? 1 : 0.2);
      let h = this.getGroundHeight(x, z) + hill + ripple;
      pos.setY(i, h);
      const t = z > -30 ? 0 : z > -36 ? (z + 36) / 6 : (z > -62 ? 1 : (z > -68 ? (-62 - z) / 6 : 2));
      let c;
      if (t === 0) c = zoneColors[0].clone().lerp(zoneColors[1], Math.abs(Math.sin(x * 0.08 + z * 0.05)) * 0.5);
      else if (t === 1) c = zoneColors[2].clone().lerp(zoneColors[3], Math.abs(Math.sin(x * 0.07)) * 0.5);
      else if (t === 2) c = zoneColors[4].clone().lerp(zoneColors[5], Math.abs(Math.sin(x * 0.09)) * 0.5);
      else if (t > 0 && t < 1) c = zoneColors[0].clone().lerp(zoneColors[2], t);
      else c = zoneColors[2].clone().lerp(zoneColors[4], t - 1);
      if (x < this.beach.sandX + 1.2){
        const k = Math.min(1, (this.beach.sandX + 1.2 - x) / 3);
        c.lerp(sand, k);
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
      new THREE.Vector3(1.0, 0, 32), new THREE.Vector3(-1.4, 0, 20), new THREE.Vector3(0.9, 0, 8),
      new THREE.Vector3(0.2, 0, 0), new THREE.Vector3(-2.8, 0, -9), new THREE.Vector3(1.6, 0, -18),
      new THREE.Vector3(-1.0, 0, -25), new THREE.Vector3(2.2, 0, -33), new THREE.Vector3(-2.6, 0, -43),
      new THREE.Vector3(1.4, 0, -54), new THREE.Vector3(-1.8, 0, -64), new THREE.Vector3(2.6, 0, -74),
      new THREE.Vector3(-2.0, 0, -84), new THREE.Vector3(1.8, 0, -95), new THREE.Vector3(0, 0, -106)
    ]);
    this.mainPath = MAIN;
    const curves = [MAIN];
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
    const path = NH.Props.pathRibbon(curves, 1.7);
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
    const grass = NH.Props.grass(3000, 100, z => (z - 32) > -34 ? 0 : (z - 32) > -68 ? 1 : 2);
    grass.position.z = -32;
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
          const slab = NH.Parts.box(wdt * 0.94, 0.16, 0.95, i % 2 ? rockMat : rockMat2);
          slab.position.set(cx + (Math.random() - 0.5) * 0.18, y + 0.06, z);
          slab.rotation.y = (Math.random() - 0.5) * 0.06;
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
    /* 물 */
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#3fb8c8', transparent: true, opacity: 0.82, roughness: 0.18, metalness: 0.25,
      emissive: '#1b6f7e', emissiveIntensity: 0.25
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(70, 260, 1, 1), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(B.waterX - 34, B.waterY, -40);
    this.scene.add(water);
    this.water = water;
    /* 깊은 바다 */
    const deep = new THREE.Mesh(new THREE.PlaneGeometry(90, 260, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#1d7d94', transparent: true, opacity: 0.94, roughness: 0.25, metalness: 0.3 }));
    deep.rotation.x = -Math.PI / 2;
    deep.position.set(B.waterX - 60, B.waterY - 0.06, -40);
    this.scene.add(deep);
    /* 포말 (해안선 물결) */
    const foamC = document.createElement('canvas'); foamC.width = 128; foamC.height = 32;
    const fx = foamC.getContext('2d');
    fx.clearRect(0, 0, 128, 32);
    fx.strokeStyle = 'rgba(255,255,255,0.95)'; fx.lineWidth = 3;
    for (let i = 0; i < 5; i++){
      fx.beginPath();
      for (let x = 0; x <= 128; x += 4){
        const y = 6 + i * 5 + Math.sin(x * 0.22 + i) * 1.6;
        if (x === 0) fx.moveTo(x, y); else fx.lineTo(x, y);
      }
      fx.stroke();
    }
    const foamTex = new THREE.CanvasTexture(foamC);
    foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping;
    foamTex.repeat.set(6, 1);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(260, 3.4),
      new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.8, depthWrite: false, color: '#ffffff' }));
    foam.rotation.x = -Math.PI / 2;
    foam.rotation.z = Math.PI / 2;
    foam.position.set(B.waterX + 0.4, B.waterY + 0.07, -40);
    this.scene.add(foam);
    this.foam = foam;
    /* 두 번째 포말 */
    const foam2 = foam.clone();
    foam2.material = foam.material.clone();
    foam2.position.x = B.waterX - 3.2;
    foam2.material.opacity = 0.35;
    this.scene.add(foam2);
    this.foam2 = foam2;

    /* 모래사장 디테일: 조개·불가사리·해변 바위·야자수·부두 */
    const shellMat = NH.Parts.clay('#fff2e0', { roughness: 0.6 });
    const starMat = NH.Parts.clay('#ff9a6a', { roughness: 0.7 });
    for (let i = 0; i < 26; i++){
      const x = B.sandX - 0.6 - Math.random() * 3.4;
      const z = -100 + Math.random() * 130;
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
    for (let i = 0; i < 10; i++){
      const x = B.sandX - 0.4 - Math.random() * 3;
      const z = -96 + Math.random() * 120;
      const rk = NH.Props.rock(0.3 + Math.random() * 0.5);
      rk.position.set(x, this.getGroundHeight(x, z), z);
      rk.rotation.y = Math.random() * 6;
      this.scene.add(rk);
    }
    /* 야자수 */
    for (let i = 0; i < 7; i++){
      const x = B.sandX - 1.5 - Math.random() * 2.4;
      const z = -20 + i * 9 + Math.random() * 3;
      const palm = this._palm();
      palm.position.set(x, this.getGroundHeight(x, z), z);
      palm.rotation.y = Math.random() * 6;
      palm.scale.setScalar(0.85 + Math.random() * 0.3);
      this.scene.add(palm);
    }
    /* 부두 */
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
        const post = NH.Parts.cyl(0.09, 0.11, 1.3, woodD, 6);
        post.position.set(-i * 1.9, -0.35, s * 0.5);
        dock.add(post);
      }
    }
    dock.position.set(B.sandX - 0.5, this.getGroundHeight(B.sandX - 0.5, 16), 16);
    dock.rotation.y = 0.05;
    this.scene.add(dock);

    /* 물가 충돌벽은 clampCliff에서 처리 */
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

  _decor(){
    const G = (x, z) => this.getGroundHeight(x, z);
    /* 구역별 큰 나무/바위 */
    for (let i = 0; i < 16; i++){
      const z = -8 - Math.random() * 96;
      const x = (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 30);
      if (x < this.beach.sandX + 1) continue;
      if (z < -34 && z > -40) continue;
      const isZone3 = z < -68;
      if (!isZone3 && Math.random() < 0.62){
        const t = NH.Props.tree(Math.random() > 0.7 ? 2 : 0);
        const s = 1.05 + Math.random() * 0.6;
        t.scale.setScalar(s);
        t.position.set(x, G(x, z), z);
        t.rotation.y = Math.random() * 6;
        this.scene.add(t);
        this.obstacles.push({ type: 'circle', x, z, r: 0.5 * s });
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
      if (x < this.beach.sandX + 2) continue;
      const gs = NH.Props.gravestone();
      gs.position.set(x, G(x, z), z); gs.rotation.y = Math.random() * 0.6 - 0.3;
      gs.scale.setScalar(0.85 + Math.random() * 0.5);
      this.scene.add(gs);
    }
    /* 버섯 */
    for (let i = 0; i < 26; i++){
      const z = -34 - Math.random() * 70;
      const x = (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 40);
      if (x < this.beach.sandX + 2) continue;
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
    /* 길가 나무 */
    const nearTrees = [[-7.5, -14], [8.2, -20], [-9, -26], [7.6, -30], [-8, -44], [9.5, -48], [-7.2, -56], [8.4, -62], [-8.6, -76], [9, -84], [-7.8, -92], [8.2, -100]];
    nearTrees.forEach((p2, i) => {
      const t = NH.Props.tree(i % 3);
      t.position.set(p2[0], G(p2[0], p2[1]), p2[1]);
      t.scale.setScalar(0.85 + (i % 3) * 0.16);
      t.rotation.y = i * 1.7;
      this.scene.add(t);
      this.obstacles.push({ type: 'circle', x: p2[0], z: p2[1], r: 0.45 });
    });
    /* 작은 자갈 */
    for (let i = 0; i < 30; i++){
      const z = -10 - Math.random() * 96;
      const x = (Math.random() > 0.5 ? 1 : -1) * (2.6 + Math.random() * 9);
      if (x < this.beach.sandX + 1) continue;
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
    /* 캠프 근처 나무 */
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 9.6, z = Math.sin(a) * 9.6;
      const t = NH.Props.tree(0);
      t.position.set(x, G(x, z), z);
      t.scale.setScalar(1.1);
      this.scene.add(t);
      this.obstacles.push({ type: 'circle', x, z, r: 0.5 });
    }
  },

  _camp(){
    const R = this.camp.radius;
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
    this.obstacles.push({ type: 'circle', x: 0, z: 0.7, r: 0.55 });

    const totem = NH.Props.totem();
    totem.position.set(-2.4, 0, -1.6); totem.scale.setScalar(0.9);
    this.scene.add(totem);
    this.campItems.totem = totem;
    this.obstacles.push({ type: 'circle', x: -2.4, z: -1.6, r: 0.45 });

    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2;
      const l = NH.Props.lantern();
      l.position.set(Math.cos(a) * 5.3, 0, Math.sin(a) * 5.3);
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

    /* 마을 경계석 + 입구 횃불 */
    const border = NH.Props.campBorder(6.9, [Math.PI / 2, -Math.PI / 2]);
    this.scene.add(border);
    this.campItems.border = border;

    /* 마당 소품 */
    const woodpile = NH.Props.woodpile();
    woodpile.position.set(3.0, 0, -1.9); woodpile.rotation.y = -0.6;
    this.scene.add(woodpile);
    this.obstacles.push({ type: 'circle', x: 3.0, z: -1.9, r: 0.5 });

    const cr = NH.Props.crate(0.42); cr.position.set(-3.1, 0, -2.0); cr.rotation.y = 0.4; this.scene.add(cr);
    const cr2 = NH.Props.crate(0.32); cr2.position.set(-3.0, 0.42, -2.05); cr2.rotation.y = -0.2; this.scene.add(cr2);
    const br = NH.Props.barrel(); br.position.set(-3.8, 0, -1.2); this.scene.add(br);
    this.obstacles.push({ type: 'circle', x: -3.5, z: -1.9, r: 0.6 });

    for (let i = 0; i < 5; i++){
      const a = (i / 5) * Math.PI * 2 + 0.9;
      const rk = NH.Props.rock(0.18 + Math.random() * 0.12);
      rk.position.set(Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5);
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
      [-9, -12], [10, -16], [-15, -22], [16, -26], [-6, -28], [12, -6], [-18, -8],
      [-11, -44], [9, -50], [-20, -56], [18, -60], [-7, -64], [13, -40],
      [-14, -76], [11, -82], [-19, -92], [17, -96], [-5, -102]
    ];
    treePos.forEach((p, i) => this.addNode('tree', p[0], p[1], i % 3));
    /* 사과나무 (1구역 초원) */
    const applePos = [[-6, -9], [7.4, -13], [-13, -16.5], [4.6, -22], [13, -17.5]];
    applePos.forEach((p, i) => this.addNode('apple', p[0], p[1], i % 3));
    const orePos = [
      [-13, -18], [14, -30], [-17, -36],
      [-8, -46], [12, -52], [-22, -62], [19, -44], [6, -70], [-12, -72],
      [-16, -84], [10, -88], [-21, -98], [15, -104], [3, -94]
    ];
    orePos.forEach((p, i) => this.addNode('ore', p[0], p[1], i % 3));
  },

  addNode(kind, x, z, variant){
    const group = kind === 'tree' ? NH.Props.tree(variant)
      : kind === 'apple' ? NH.Props.appleTree(variant)
      : NH.Props.ore(variant);
    group.position.set(x, this.getGroundHeight(x, z), z);
    group.rotation.y = Math.random() * 6;
    this.scene.add(group);
    const node = {
      kind, x, z, group, hitsLeft: 3, maxHits: 3, respawnAt: 0, alive: true,
      radius: kind === 'ore' ? 0.6 : 0.55, wobble: 0, flash: 0,
      apples: kind === 'apple' ? (group.userData.apples || []) : null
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
    const spots = { forge: [-3.9, 2.7], warehouse: [3.9, 2.7], altar: [0, -5.4] };
    for (const id in spots){
      const b = NH.Props.building(id, (NH.Progress && NH.Progress.state && NH.Progress.state.buildings[id]) || 0);
      b.position.set(spots[id][0], this.getGroundHeight(spots[id][0], spots[id][1]), spots[id][1]);
      b.rotation.y = Math.atan2(-spots[id][0], -spots[id][1]);
      this.scene.add(b);
      this.buildings[id] = { mesh: b, x: spots[id][0], z: spots[id][1], id, rot: b.rotation.y };
      if (id === 'altar'){
        const a = b.rotation.y;
        for (const s of [-1, 1]){
          this.obstacles.push({ type: 'circle', x: spots[id][0] + Math.cos(a) * s * 0.95, z: spots[id][1] - Math.sin(a) * s * 0.95, r: 0.4 });
        }
      } else {
        this.obstacles.push({ type: 'circle', x: spots[id][0], z: spots[id][1], r: 1.35 });
      }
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

  /* 원-원 충돌 + 절벽/해안 차단 */
  resolve(pos, radius, dx, dz){
    const prevX = pos.x, prevZ = pos.z;
    let nx = pos.x + dx, nz = pos.z + dz;
    const ob = this.obstacles;
    for (let i = 0; i < ob.length; i++){
      const o = ob[i];
      if (o.type === 'circle'){
        const ddx = nx - o.x, ddz = pos.z - o.z, rr = radius + o.r;
        if (ddx * ddx + ddz * ddz < rr * rr){ nx = pos.x; }
      }
    }
    for (let i = 0; i < ob.length; i++){
      const o = ob[i];
      if (o.type === 'circle'){
        const ddx = nx - o.x, ddz = nz - o.z, rr = radius + o.r;
        if (ddx * ddx + ddz * ddz < rr * rr){ nz = pos.z; }
      }
    }
    for (const b of this.barriers){
      if (b.locked && nz < b.z && pos.z >= b.z - 0.2){
        nz = b.z + radius + 0.1;
      }
    }
    nx = NH.Util.clamp(nx, this.bounds.minX, this.bounds.maxX);
    nz = NH.Util.clamp(nz, this.bounds.minZ, this.bounds.maxZ);
    pos.x = nx; pos.z = nz;
    /* 절벽·바다 */
    this.clampCliff(pos, radius, prevZ);
    return pos;
  },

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
    const focus = new THREE.Vector3(h.pos.x + lead.x, gy + 0.85, h.pos.z + lead.z);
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
    /* 바다 물결 · 포말 */
    if (this.water){
      this.water.position.y = this.beach.waterY + Math.sin(t * 1.5) * 0.03;
      this.foam.position.x = this.beach.waterX + 0.4 + Math.sin(t * 2.2) * 0.55;
      this.foam.material.opacity = 0.55 + Math.sin(t * 2.2) * 0.22;
      if (this.foam2){
        this.foam2.position.x = this.beach.waterX - 3.2 + Math.sin(t * 1.7 + 1.2) * 0.8;
        this.foam2.material.opacity = 0.25 + Math.sin(t * 1.9 + 2) * 0.14;
      }
    }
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
    /* 노드 리젠 */
    for (const n of this.nodes){
      if (!n.alive && n.respawnAt > 0 && t >= n.respawnAt){
        n.alive = true; n.hitsLeft = n.maxHits;
        n.group.userData.stump.visible = false;
        n.group.userData.top.visible = true;
        n.group.scale.setScalar(0.2);
        n.grow = 0;
        if (n.kind === 'apple' && n.group.userData.apples){
          for (const a of n.group.userData.apples) a.visible = true;
        }
        NH.FX.spawnSparks(new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.5, n.z), '#7fe0a8', 10, { speed: 2, up: 3 });
      }
      if (n.grow != null && n.grow < 1){
        n.grow = Math.min(1, n.grow + dt * 2.2);
        const s = 1 + Math.sin(n.grow * Math.PI) * 0.15;
        n.group.scale.setScalar(n.grow * s);
        if (n.grow >= 1){ n.grow = null; n.group.scale.setScalar(1); }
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

  /* ---------- 미니맵 (바다·모래·단차·경사로) ---------- */
  drawMinimap(ctx, hero, enemies, boss, size){
    const S = size || 120;
    const dpr = 2;
    ctx.clearRect(0, 0, S * dpr, S * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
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
    /* 바다 · 모래 */
    ctx.fillStyle = 'rgba(46,150,180,0.85)';
    ctx.fillRect(0, 0, Math.max(0, tx(this.beach.waterX)), S);
    ctx.fillStyle = 'rgba(232,215,168,0.75)';
    ctx.fillRect(Math.max(0, tx(this.beach.waterX)), 0, Math.max(0, tx(this.beach.sandX) - tx(this.beach.waterX)), S);
    /* 단차 등고선 */
    for (const e of this.tiers){
      ctx.strokeStyle = 'rgba(20,26,20,0.55)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, ty(e.z)); ctx.lineTo(S, ty(e.z)); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, ty(e.z) + 2); ctx.lineTo(S, ty(e.z) + 2); ctx.stroke();
      /* 경사로 */
      ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 3;
      for (const r of e.ramps){
        ctx.beginPath(); ctx.moveTo(tx(r[0]), ty(e.z)); ctx.lineTo(tx(r[1]), ty(e.z)); ctx.stroke();
      }
    }
    /* 캠프 무리 거점 */
    for (const c of NH.Enemies.camps || []){
      if (!c.members || !c.members.some(m => m.alive)) continue;
      ctx.strokeStyle = 'rgba(255,120,140,0.7)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(tx(c.def.x), ty(c.def.z), Math.max(2, c.def.r * k), 0, Math.PI * 2); ctx.stroke();
    }
    /* 마을 */
    ctx.fillStyle = 'rgba(95,240,198,0.85)';
    ctx.beginPath(); ctx.arc(tx(0), ty(0), 4, 0, Math.PI * 2); ctx.fill();
    /* 장벽 */
    for (const b of this.barriers){
      ctx.strokeStyle = b.locked ? 'rgba(167,148,255,0.85)' : 'rgba(120,255,190,0.35)';
      ctx.lineWidth = b.locked ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(0, ty(b.z)); ctx.lineTo(S, ty(b.z)); ctx.stroke();
    }
    /* 채집 노드 */
    for (const n of this.nodes){
      if (!n.alive) continue;
      if (Math.abs(n.x - cx) > range || Math.abs(n.z - cz) > range) continue;
      ctx.fillStyle = n.kind === 'ore' ? 'rgba(140,190,255,0.85)' : n.kind === 'apple' ? 'rgba(255,120,120,0.9)' : 'rgba(255,209,102,0.75)';
      ctx.fillRect(tx(n.x) - 1.2, ty(n.z) - 1.2, 2.4, 2.4);
    }
    /* 몬스터 */
    if (enemies){
      for (const e of enemies){
        if (!e.alive || Math.abs(e.pos.x - cx) > range || Math.abs(e.pos.z - cz) > range) continue;
        ctx.fillStyle = e.isElite ? 'rgba(200,140,255,0.95)' : 'rgba(255,110,140,0.85)';
        ctx.beginPath(); ctx.arc(tx(e.pos.x), ty(e.pos.z), e.isElite ? 2.6 : 1.7, 0, Math.PI * 2); ctx.fill();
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
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('N', S / 2, 9);
    ctx.restore();
  }
};
