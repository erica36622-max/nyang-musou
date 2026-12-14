/* ============================================================
 * 냥이 무쌍 · 9-14차 무기별·속성별 공격 이펙트 (FX14)
 *  - 무기 5궤적: light(단검 X자) · standard(부채꼴) · heavy(반원) ·
 *               long(리본) · ranged(발사체 꼬리 + 탄착)
 *  - 5속성 팔레트: fire / water / thunder / nature / star
 *  - 등급 고도화: 기본(1겹·은은) vs 상위(2겹·입자↑·미세 발광)
 *  - 60FPS: 모든 메쉬·머티리얼·지오메트리를 풀링, 타격마다 new 금지
 *  - 시인성: 불투명도 0.55~0.85 · 지면 높이(0.55~1.05)로 얼굴/HUD/체력바 비침범
 * ============================================================ */
window.NH = window.NH || {};

NH.FX14 = {
  scene: null,
  time: 0,
  ready: false,

  /* 동시 활성 개수 제한 (풀 상한) */
  CAP: { arcs: 28, rings: 14, motes: 640, shards: 24, streaks: 24, bolts: 6 },

  /* 속성 팔레트 — 크림·목재·젤리 톤과 조율한 파스텔 */
  PAL: {
    fire:    { label: '불꽃',  a: '#FF758F', b: '#FB923C', c: '#FBBF24', d: '#F43F5E' },
    water:   { label: '물결',  a: '#38BDF8', b: '#2DD4BF', c: '#BAE6FD', d: '#0284C7' },
    thunder: { label: '번개',  a: '#FDE047', b: '#C4B5FD', c: '#FFFBEB', d: '#EAB308' },
    nature:  { label: '자연',  a: '#059669', b: '#A3E635', c: '#FFFBEB', d: '#047857' },
    star:    { label: '별빛',  a: '#FF8FAB', b: '#FBBF24', c: '#FFFDF7', d: '#F59E0B' }
  },

  /* ---------- 초기화 ---------- */
  init(scene){
    this.scene = scene || (NH.World && NH.World.scene) || null;
    if (!this.scene) return false;
    this.arcs = [];
    this._arcPool = [];
    this._geoCache = {};
    this._geoCount = 0;
    this._ringPool = [];
    this.rings = [];
    this._streakPool = [];
    this.streaks = [];
    this.bolts = [];
    this._initMotes();
    this._initShards();
    this._initBolts();
    this._initStreaks();
    try { if (NH.FX33) NH.FX33.init(this.scene); } catch (e){}
    this.ready = true;
    return true;
  },
  _ensureScene(){
    if (!this.ready){
      if (NH.World && NH.World.scene) this.init(NH.World.scene);
    }
    return !!this.ready;
  },

  /* ---------- 무기 → 궤적/속성/등급 ---------- */
  shapeOf(inst){
    const W = window.NH_DATA && NH_DATA.WEAPON;
    if (!W || !inst) return 'standard';
    const fam = W.familyById(inst.baseId);
    if (fam && fam.fx) return fam.fx;
    const t = W.typeOf(inst);
    switch (t && t.id){
      case 'DAGGER': return 'light';
      case 'MACE': return 'heavy';
      case 'SPEAR': case 'WHIP': return 'long';
      case 'WAND': case 'CROSSBOW': case 'GUN': return 'ranged';
      default: return (fam && fam.heavy) ? 'heavy' : 'standard';
    }
  },
  elemOf(inst){
    const W = window.NH_DATA && NH_DATA.WEAPON;
    if (!W || !inst) return 'star';
    const fam = W.familyById(inst.baseId);
    return (fam && fam.elem && this.PAL[fam.elem]) ? fam.elem : 'star';
  },
  tierOf(inst){
    const W = window.NH_DATA && NH_DATA.WEAPON;
    if (!W || !inst) return 0;
    const i = W.GRADES.findIndex(g => g.id === inst.grade);
    if (i >= 4) return 2;
    if (i >= 2) return 1;
    return 0;
  },

  /* ---------- 궤적 지오메트리 (arc·두께별 캐시) ---------- */
  _arcGeom(arcDeg, th0, th1){
    const key = arcDeg + ':' + th0 + ':' + th1;
    if (this._geoCache[key]) return this._geoCache[key];
    const arc = Math.max(0.12, arcDeg * Math.PI / 180);
    const N = 28, R = 1.0, pts = [];
    for (let i = 0; i <= N; i++){
      const t = i / N, a = -arc / 2 + arc * t;
      pts.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R));
    }
    for (let i = N; i >= 0; i--){
      const t = i / N, a = -arc / 2 + arc * t;
      const th = th0 + th1 * Math.pow(Math.sin(Math.PI * t), 0.7);
      const r = Math.max(0.05, R - th);
      pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
    }
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
    /* ?v=33: 붓터치 알파 그라데이션용 UV — u = 두께 방향, v = 호 길이 방향 */
    try{
      const pos = g.attributes.position;
      const uvArr = new Float32Array(pos.count * 2);
      const thMax = Math.max(0.001, th0 + th1);
      for (let i = 0; i < pos.count; i++){
        const px = pos.getX(i), py = pos.getY(i);
        const rr = Math.hypot(px, py);
        const aa = Math.atan2(py, px);
        const u = Math.min(1, Math.max(0, (1.0 - rr) / thMax));
        const v = Math.min(1, Math.max(0, (aa + arc / 2) / arc));
        uvArr[i * 2] = u; uvArr[i * 2 + 1] = v;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    } catch (e){}
    this._geoCache[key] = g;
    this._geoCount++;
    return g;
  },

  /* ---------- ?v=33: 알파 그라데이션 붓터치 텍스처 (CanvasTexture 1장 공유) ---------- */
  gradTex(){
    if (this._gtex) return this._gtex;
    const W = 64, H = 128;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++){
      const v = y / (H - 1);
      /* 호 양 끝은 부드럽게 사라진다 */
      const edge = Math.min(1, Math.min(v, 1 - v) / 0.11);
      const endFade = Math.pow(edge, 0.75);
      for (let x = 0; x < W; x++){
        const u = x / (W - 1);
        /* 바깥(0) → 뽀얀 흰 코어(0.45) → 안쪽(1) 페이드 */
        let a;
        if (u < 0.42) a = Math.pow(u / 0.42, 0.85) * 0.92;
        else a = Math.pow(1 - (u - 0.42) / 0.58, 0.7);
        a = Math.max(0, Math.min(1, a)) * endFade;
        const i = (y * W + x) * 4;
        const shade = 232 + Math.round(23 * Math.pow(a, 0.5));
        img.data[i] = shade;
        img.data[i + 1] = shade;
        img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    this._gtex = t;
    return t;
  },

  /* ---------- 궤적 한 겹 ---------- */
  _arc(o){
    if (!this._ensureScene()) return;
    if (this.arcs.length >= this.CAP.arcs){
      const old = this.arcs.shift();
      if (old){ old.it.busy = false; old.it.mesh.visible = false; }
    }
    const geo = this._arcGeom(o.arc || 100, o.th0 || 0.03, o.th1 || 0.24);
    const add = !!o.add;
    let it = null;
    for (let i = 0; i < this._arcPool.length; i++){
      const p = this._arcPool[i];
      if (!p.busy && p.geo === geo && p.add === add){ it = p; break; }
    }
    if (!it){
      /* 색 겹은 일반 블렌딩(잔디 위에서도 색 유지), 코어 겹은 가산 발광 */
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.7,
        map: this.gradTex(),
        blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
        side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 7;
      mesh.visible = false;
      mesh.userData.noOutline = true;
      this.scene.add(mesh);
      it = { mesh, mat, geo, busy: false, add };
      this._arcPool.push(it);
    }
    it.busy = true;
    it.mat.color.set(o.color || '#FF8FAB');
    it.mat.opacity = o.op == null ? 0.6 : o.op;
    it.mesh.visible = true;
    it.mesh.position.set(o.x, o.y == null ? 0.9 : o.y, o.z);
    it.mesh.rotation.set(-Math.PI / 2 + (o.tilt == null ? 0.32 : o.tilt), 0, (o.ang || 0) + Math.PI + (o.spin0 || 0));
    const sx = (o.size || 1) * (o.sx || 1);
    const sy = (o.size || 1) * (o.sy || 1);
    it.mesh.scale.set(sx, sy, 1);
    this.arcs.push({
      it, life: o.life || 0.14, max: o.life || 0.14,
      sx, sy, grow: o.grow || 1.18, op: o.op == null ? 0.6 : o.op, spin: o.spin || 0
    });
  },

  /* ---------- 충격파 링 (풀링) ---------- */
  ring(x, y, z, color, o){
    if (!this._ensureScene()) return;
    o = o || {};
    if (this.rings.length >= this.CAP.rings){
      const old = this.rings.shift();
      if (old){ old.it.busy = false; old.it.mesh.visible = false; }
    }
    let it = null;
    for (let i = 0; i < this._ringPool.length; i++){ if (!this._ringPool[i].busy){ it = this._ringPool[i]; break; } }
    if (!it){
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.7,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.78, 1.0, 40), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 6;
      mesh.visible = false;
      mesh.userData.noOutline = true;
      this.scene.add(mesh);
      it = { mesh, mat, busy: false };
      this._ringPool.push(it);
    }
    it.busy = true;
    it.mat.color.set(color || '#FBBF24');
    it.mat.opacity = o.op == null ? 0.62 : o.op;
    it.mesh.visible = true;
    it.mesh.position.set(x, y == null ? 0.07 : y, z);
    it.mesh.scale.setScalar(o.from || 0.4);
    this.rings.push({ it, life: o.life || 0.3, max: o.life || 0.3, from: o.from || 0.4, to: o.to || 2.2, op: o.op == null ? 0.62 : o.op });
  },

  /* ---------- 입자 (Points · 타입드 배열 링 버퍼) ---------- */
  _initMotes(){
    const MAX = this.CAP.motes;
    this._moteMax = MAX;
    this._moteN = 0;
    this._mpx = new Float32Array(MAX); this._mpy = new Float32Array(MAX); this._mpz = new Float32Array(MAX);
    this._mvx = new Float32Array(MAX); this._mvy = new Float32Array(MAX); this._mvz = new Float32Array(MAX);
    this._mlife = new Float32Array(MAX); this._mmax = new Float32Array(MAX);
    this._mr = new Float32Array(MAX); this._mg = new Float32Array(MAX); this._mb = new Float32Array(MAX);
    this._mkind = new Uint8Array(MAX); this._mph = new Float32Array(MAX);
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setDrawRange(0, 0);
    /* 둥글고 부드러운 불티 텍스처 (1회 생성 후 공유) */
    if (!this._mtex){
      const cv = document.createElement('canvas');
      cv.width = cv.height = 32;
      const cx = cv.getContext('2d');
      const grd = cx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.42, 'rgba(255,255,255,0.9)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = grd;
      cx.fillRect(0, 0, 32, 32);
      this._mtex = new THREE.CanvasTexture(cv);
      this._mtex.needsUpdate = true;
    }
    const mat = new THREE.PointsMaterial({
      size: 0.24, vertexColors: true, transparent: true, opacity: 0.95, map: this._mtex,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, alphaTest: 0.02
    });
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 8;
    this.scene.add(pts);
    this._moteGeo = g; this._motePos = pos; this._moteCol = col; this._motePts = pts;
  },
  /* kind: 0 ember(불똥 상승) 1 drop(물방울 낙하) 2 spore(포자 회전) 3 spark(짧은 불티) */
  mote(x, y, z, vx, vy, vz, life, color, kind){
    if (!this._ensureScene()) return;
    const MAX = this._moteMax;
    if (this._moteN >= MAX) return;
    const i = this._moteN++;
    const c = (this._tmpCol || (this._tmpCol = new THREE.Color())).set(color || '#FFFBEB');
    this._mpx[i] = x; this._mpy[i] = y; this._mpz[i] = z;
    this._mvx[i] = vx; this._mvy[i] = vy; this._mvz[i] = vz;
    this._mlife[i] = life; this._mmax[i] = life;
    this._mr[i] = c.r; this._mg[i] = c.g; this._mb[i] = c.b;
    this._mkind[i] = kind || 0;
    this._mph[i] = Math.random() * 6.28;
  },
  _moteKill(i){
    const j = --this._moteN;
    if (i === j) return;
    this._mpx[i] = this._mpx[j]; this._mpy[i] = this._mpy[j]; this._mpz[i] = this._mpz[j];
    this._mvx[i] = this._mvx[j]; this._mvy[i] = this._mvy[j]; this._mvz[i] = this._mvz[j];
    this._mlife[i] = this._mlife[j]; this._mmax[i] = this._mmax[j];
    this._mr[i] = this._mr[j]; this._mg[i] = this._mg[j]; this._mb[i] = this._mb[j];
    this._mkind[i] = this._mkind[j]; this._mph[i] = this._mph[j];
  },

  /* ---------- 파편 (InstancedMesh · diamond/leaf/chip) ---------- */
  _initShards(){
    this.shardSets = {};
    const defs = {
      diamond: { geo: () => new THREE.OctahedronGeometry(0.085, 0), additive: true,  MAX: this.CAP.shards },
      leaf:    { geo: () => new THREE.PlaneGeometry(0.2, 0.1),       additive: false, MAX: this.CAP.shards },
      chip:    { geo: () => new THREE.BoxGeometry(0.09, 0.08, 0.09), additive: false, MAX: this.CAP.shards }
    };
    this._shardDummy = new THREE.Object3D();
    for (const k in defs){
      const d = defs[k];
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: d.additive ? 0.9 : 0.8,
        blending: d.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.InstancedMesh(d.geo(), mat, d.MAX);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.renderOrder = 8;
      mesh.userData.noOutline = true;
      this.scene.add(mesh);
      this.shardSets[k] = { mesh, mat, data: [], free: [], MAX: d.MAX };
      /* 인스턴스 컬러 버퍼 초기화 */
      for (let i = 0; i < d.MAX; i++) mesh.setColorAt(i, new THREE.Color(0xffffff));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  },
  shard(kind, x, y, z, vx, vy, vz, life, scale, color){
    const set = this.shardSets[kind] || this.shardSets.chip;
    if (!set || set.data.length >= set.MAX) return;
    const d = set.free.pop() || {
      px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0, rvx: 0, rvy: 0, rvz: 0,
      life: 0, max: 0, scale: 1, r: 1, g: 1, b: 1
    };
    const c = (this._tmpCol || (this._tmpCol = new THREE.Color())).set(color || '#FFFBEB');
    d.px = x; d.py = y; d.pz = z; d.vx = vx; d.vy = vy; d.vz = vz;
    d.rx = Math.random() * 6.28; d.ry = Math.random() * 6.28; d.rz = Math.random() * 6.28;
    d.rvx = (Math.random() - 0.5) * 10; d.rvy = (Math.random() - 0.5) * 10; d.rvz = (Math.random() - 0.5) * 10;
    d.life = life; d.max = life; d.scale = scale || 1;
    d.r = c.r; d.g = c.g; d.b = c.b;
    set.data.push(d);
  },

  /* ---------- 번개 지그재그 (LineSegments 풀) ---------- */
  _initBolts(){
    this._boltPool = [];
    const SEG = 7;
    for (let i = 0; i < this.CAP.bolts; i++){
      const g = new THREE.BufferGeometry();
      const arr = new Float32Array((SEG + 1) * 2 * 3);
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      g.setDrawRange(0, 0);
      const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      const line = new THREE.LineSegments(g, mat);
      line.frustumCulled = false;
      line.renderOrder = 9;
      line.visible = false;
      line.userData.noOutline = true;
      this.scene.add(line);
      this._boltPool.push({ line, geo: g, mat, arr, seg: SEG, busy: false });
    }
  },
  bolt(x, y, z, ang, color, len, life){
    if (!this._ensureScene()) return;
    let it = null;
    for (let i = 0; i < this._boltPool.length; i++){ if (!this._boltPool[i].busy){ it = this._boltPool[i]; break; } }
    if (!it) return;
    it.busy = true; it.mat.color.set(color || '#FDE047'); it.mat.opacity = 0.9;
    it.line.visible = true;
    const L = len || 1.5, SEG = it.seg, a = it.arr;
    const dx = Math.sin(ang), dz = Math.cos(ang);
    const nx = Math.cos(ang), nz = -Math.sin(ang);
    const sy = y == null ? 0.9 : y;
    let k = 0;
    for (let s = 0; s < SEG; s++){
      const t0 = s / SEG, t1 = (s + 1) / SEG;
      const j0 = (s === 0 ? 0 : (Math.random() - 0.5) * 0.34);
      const j1 = (s === SEG - 1 ? 0 : (Math.random() - 0.5) * 0.34);
      a[k++] = x + dx * L * t0 + nx * j0; a[k++] = sy + (Math.random() - 0.5) * 0.12; a[k++] = z + dz * L * t0 + nz * j0;
      a[k++] = x + dx * L * t1 + nx * j1; a[k++] = sy + (Math.random() - 0.5) * 0.12; a[k++] = z + dz * L * t1 + nz * j1;
    }
    it.geo.attributes.position.needsUpdate = true;
    it.geo.setDrawRange(0, SEG * 2);
    this.bolts.push({ it, life: life || 0.14, max: life || 0.14 });
  },

  /* ---------- 발사체 꼬리 (바닥 스트릭 풀) ---------- */
  _initStreaks(){
    this._streakPool = [];
    const geo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < this.CAP.streaks; i++){
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.5,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.order = 'YXZ';
      mesh.renderOrder = 7;
      mesh.visible = false;
      mesh.userData.noOutline = true;
      this.scene.add(mesh);
      this._streakPool.push({ mesh, mat, busy: false, geo });
    }
  },
  trail(px, py, pz, vx, vz, color){
    if (!this._ensureScene()) return;
    if (vx * vx + vz * vz < 0.0001) return;
    let it = null;
    for (let i = 0; i < this._streakPool.length; i++){ if (!this._streakPool[i].busy){ it = this._streakPool[i]; break; } }
    if (!it) return;
    const sp = Math.hypot(vx, vz);
    const ux = vx / sp, uz = vz / sp;
    const len = Math.min(1.9, Math.max(0.5, sp * 0.045));
    const ang = Math.atan2(ux, uz);
    it.busy = true;
    it.mat.color.set(color || '#BAE6FD');
    it.mat.opacity = 0.72;
    it.mesh.visible = true;
    it.mesh.position.set(px - ux * len * 0.5, Math.max(0.2, py - 0.05), pz - uz * len * 0.5);
    it.mesh.rotation.set(-Math.PI / 2, 0, 0);
    it.mesh.rotation.y = ang + Math.PI;
    it.mesh.scale.set(0.42, len * 1.1, 1);
    this.streaks.push({ it, life: 0.16, max: 0.16, op: 0.72 });
  },

  /* ---------- 속성별 입자 ---------- */
  _elemBurst(x, y, z, ang, elem, tier, scale){
    const P = this.PAL[elem] || this.PAL.star;
    const n = Math.round((5 + tier * 2.5) * (scale || 1));
    const fx = Math.sin(ang), fz = Math.cos(ang);
    const nx = Math.cos(ang), nz = -Math.sin(ang);
    const pick = q => (q === 0 ? P.a : (q === 1 ? P.b : P.c));
    if (elem === 'fire'){
      /* 상승 불똥 */
      for (let i = 0; i < n + 2; i++){
        const sp = 0.5 + Math.random() * 1.1, off = (Math.random() - 0.5) * 1.5;
        this.mote(x + fx * 0.9 + nx * off, y + 0.1 + Math.random() * 0.3, z + fz * 0.9 + nz * off,
          nx * off * 2 + fx * 0.5, 1.5 + Math.random() * 1.9, nz * off * 2 + fz * 0.5,
          0.45 + Math.random() * 0.35, pick(i % 3), 0);
      }
    } else if (elem === 'water'){
      /* 사방 물방울 */
      for (let i = 0; i < n + 3; i++){
        const a = Math.random() * Math.PI * 2, sp = 1.6 + Math.random() * 2.4;
        this.mote(x + fx * 0.7, y + 0.15 + Math.random() * 0.45, z + fz * 0.7,
          Math.cos(a) * sp, 1.2 + Math.random() * 2.0, Math.sin(a) * sp,
          0.32 + Math.random() * 0.26, pick(i % 3), 1);
      }
    } else if (elem === 'thunder'){
      /* 지그재그 전기 스파크선 */
      this.bolt(x + fx * 0.2, y + 0.15, z + fz * 0.2, ang + (Math.random() - 0.5) * 0.5, P.a, 1.3 + Math.random() * 0.9, 0.13);
      if (tier >= 1) this.bolt(x, y + 0.35, z, ang + (Math.random() - 0.5) * 1.2, P.b, 0.9 + Math.random() * 0.7, 0.11);
      for (let i = 0; i < n - 1; i++){
        const a = Math.random() * Math.PI * 2, sp = 2.2 + Math.random() * 3.4;
        this.mote(x, y + 0.2 + Math.random() * 0.5, z, Math.cos(a) * sp, 0.6 + Math.random() * 1.6, Math.sin(a) * sp,
          0.16 + Math.random() * 0.16, pick(i % 3), 3);
      }
    } else if (elem === 'nature'){
      /* 회전하는 나뭇잎 + 포자 */
      for (let i = 0; i < 4 + tier; i++){
        const a = Math.random() * Math.PI * 2, sp = 0.9 + Math.random() * 1.6;
        this.shard('leaf', x + fx * 0.7 + Math.cos(a) * 0.5, y + 0.3 + Math.random() * 0.5, z + fz * 0.7 + Math.sin(a) * 0.5,
          Math.cos(a) * sp, 0.8 + Math.random() * 1.2, Math.sin(a) * sp,
          0.5 + Math.random() * 0.3, 0.9 + Math.random() * 0.4, i % 2 ? P.a : P.b);
      }
      for (let i = 0; i < n; i++){
        const a = Math.random() * Math.PI * 2, sp = 0.5 + Math.random() * 1.1;
        this.mote(x + Math.cos(a) * 0.4, y + 0.25 + Math.random() * 0.6, z + Math.sin(a) * 0.4,
          Math.cos(a) * sp, 0.6 + Math.random() * 1.0, Math.sin(a) * sp,
          0.5 + Math.random() * 0.4, P.c, 2);
      }
    } else {
      /* 반짝이는 별 마름모 + 별가루 */
      for (let i = 0; i < 4 + tier; i++){
        const a = Math.random() * Math.PI * 2, sp = 1.1 + Math.random() * 1.8;
        this.shard('diamond', x + fx * 0.7, y + 0.35 + Math.random() * 0.55, z + fz * 0.7,
          Math.cos(a) * sp, 1.0 + Math.random() * 1.8, Math.sin(a) * sp,
          0.4 + Math.random() * 0.3, 0.85 + Math.random() * 0.5, i % 3 === 0 ? P.c : (i % 2 ? P.a : P.b));
      }
      for (let i = 0; i < n; i++){
        const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.4;
        this.mote(x + fx * 0.3, y + 0.3 + Math.random() * 0.6, z + fz * 0.3,
          Math.cos(a) * sp, 0.7 + Math.random() * 1.4, Math.sin(a) * sp,
          0.45 + Math.random() * 0.35, pick(i % 3), 2);
      }
    }
  },

  /* ============================================================
   * 타격 이펙트 (무기 궤적 + 속성 입자)
   *  o: { inst, x, y, z, ang, type, mini, scale }
   * ============================================================ */
  hit(o){
    if (!this._ensureScene()) return false;
    o = o || {};
    const inst = o.inst;
    const shape = o.shape || this.shapeOf(inst);
    const elem = o.elem || this.elemOf(inst);
    const tier = o.tier == null ? this.tierOf(inst) : o.tier;
    const P = this.PAL[elem] || this.PAL.star;
    const ang = o.ang || 0;
    const gy = o.gy || 0;
    const sc = (o.scale || 1) * (o.mini ? 0.85 : 1);
    const type = o.type || null;
    /* 고양이 몸에 궤적이 가리지 않게 진행 방향으로 살짝 앞에 그린다 */
    const off = o.offset == null ? (shape === 'long' ? 2.2 : (shape === 'heavy' ? 2.0 : (shape === 'light' ? 1.4 : 1.8))) : o.offset;
    const x = (o.x == null ? 0 : o.x) + Math.sin(ang) * off;
    const z = (o.z == null ? 0 : o.z) + Math.cos(ang) * off;
    const y0 = o.y;

    if (shape === 'light'){
      /* 단검/발톱: 빠른 X자 교차 베기 0.10s — 얇고 날렵한 두 줄기 */
      const y = gy + (y0 == null ? 1.35 : y0);
      this._arc({ arc: 122, th0: 0.02, th1: 0.075, x, y, z, ang, spin0: 0.52, size: 1.7 * sc, life: 0.10, tilt: 0.14, op: 0.8, color: P.d, grow: 1.24 });
      this._arc({ arc: 122, th0: 0.02, th1: 0.075, x, y: y + 0.03, z, ang, spin0: -0.52, size: 1.66 * sc, life: 0.10, tilt: 0.1, op: 0.78, color: P.b, grow: 1.2 });
      if (tier >= 1){
        this._arc({ arc: 122, th0: 0.01, th1: 0.03, x, y: y + 0.02, z, ang, spin0: 0.52, size: 1.58 * sc, life: 0.08, tilt: 0.14, op: 0.75, color: P.c, grow: 1.14 , add: true });
        this._arc({ arc: 122, th0: 0.01, th1: 0.03, x, y: y + 0.01, z, ang, spin0: -0.52, size: 1.54 * sc, life: 0.08, tilt: 0.1, op: 0.7, color: P.c, grow: 1.1 , add: true });
      }
      if (tier >= 2) this.ring(x, gy + 0.06, z, P.b, { from: 0.2, to: 0.9, life: 0.16, op: 0.55 });
    } else if (shape === 'heavy'){
      /* 대검/도끼/해머: 묵직한 넓은 반원 0.22s + 착지 파편·충격파 링 */
      const y = gy + (y0 == null ? 1.05 : y0);
      this._arc({ arc: 156, th0: 0.05, th1: 0.4, x, y, z, ang, size: 2.3 * sc, life: 0.22, tilt: 0.06, op: 0.8, color: P.d, grow: 1.2 });
      if (tier >= 1) this._arc({ arc: 156, th0: 0.02, th1: 0.09, x, y: y + 0.03, z, ang, size: 2.05 * sc, life: 0.18, tilt: 0.06, op: 0.7, color: P.c, grow: 1.14 , add: true });
      const lx = x + Math.sin(ang) * 2.1, lz = z + Math.cos(ang) * 2.1;
      this.ring(lx, gy + 0.07, lz, P.b, { from: 0.3, to: 2.3, life: 0.28, op: 0.6 });
      for (let i = 0; i < 3 + tier; i++){
        const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 2.2;
        this.shard('chip', lx, gy + 0.4 + Math.random() * 0.3, lz, Math.cos(a) * sp, 2 + Math.random() * 2.6, Math.sin(a) * sp,
          0.4 + Math.random() * 0.3, 1.0 + Math.random() * 0.4, i % 2 ? P.b : P.a);
      }
    } else if (shape === 'long'){
      /* 창/채찍: 전방·광역으로 뻗는 리본 아크 */
      const arc = type && type.arc ? type.arc : 90;
      const y = gy + (y0 == null ? 1.2 : y0);
      this._arc({ arc: Math.max(46, Math.min(168, arc)), th0: 0.04, th1: 0.28, x, y, z, ang, size: 1.8 * sc, sx: 0.86, sy: 1.55, life: 0.16, tilt: 0.08, op: 0.8, color: P.d, grow: 1.26 });
      if (tier >= 1) this._arc({ arc: Math.max(46, Math.min(168, arc)), th0: 0.012, th1: 0.08, x, y: y + 0.03, z, ang, size: 1.6 * sc, sx: 0.82, sy: 1.5, life: 0.14, tilt: 0.08, op: 0.7, color: P.c, grow: 1.16 , add: true });
      if (tier >= 2) this.ring(x + Math.sin(ang) * 1.2, gy + 0.06, z + Math.cos(ang) * 1.2, P.b, { from: 0.25, to: 1.2, life: 0.22, op: 0.55 });
    } else if (shape === 'ranged'){
      /* 지팡이/활: 총구 반짝 + (꼬리·탄착은 투사체가 담당) */
      const y = gy + (y0 == null ? 1.05 : y0);
      this._arc({ arc: 44, th0: 0.02, th1: 0.12, x: x + Math.sin(ang) * 0.55, y, z: z + Math.cos(ang) * 0.55, ang, size: 1.05 * sc, life: 0.1, tilt: 0.12, op: 0.75, color: P.c, grow: 1.3 , add: true });
      for (let i = 0; i < 3 + tier; i++){
        const a = ang + (Math.random() - 0.5) * 0.7, sp = 1.4 + Math.random() * 1.8;
        this.mote(x + Math.sin(ang) * 0.6, y, z + Math.cos(ang) * 0.6,
          Math.sin(a) * sp, (Math.random() - 0.2) * 0.9, Math.cos(a) * sp,
          0.2 + Math.random() * 0.18, i % 2 ? P.c : P.b, 3);
      }
      return true;
    } else {
      /* 표준 검/도: 부드러운 부채꼴 호 0.14s */
      const arc = type && type.arc ? type.arc : 100;
      const y = gy + (y0 == null ? 1.3 : y0);
      this._arc({ arc: arc, th0: 0.035, th1: 0.28, x, y, z, ang, size: 1.85 * sc, life: 0.14, tilt: 0.14, op: 0.8, color: P.d, grow: 1.22 });
      if (tier >= 1) this._arc({ arc: arc, th0: 0.012, th1: 0.08, x, y: y + 0.03, z, ang, size: 1.62 * sc, life: 0.12, tilt: 0.14, op: 0.7, color: P.c, grow: 1.14 , add: true });
      if (tier >= 2) this.ring(x, gy + 0.06, z, P.b, { from: 0.25, to: 1.1, life: 0.2, op: 0.55 });
    }
    if (!o.mini) this._elemBurst(x, gy + (y0 == null ? 0.85 : y0), z, ang, elem, tier, sc);
    /* ?v=33: 🐾 발바닥 도장 + ✦ 별빛 + 몽글 솜사탕 구름 (전부 풀링) */
    if (!o.mini && NH.FX33){
      const P2 = this.PAL[elem] || this.PAL.star;
      try {
        NH.FX33.burst(x, gy, z, {
          ang, tier, scale: sc, shape,
          pawColor: P2.c, starColor: P2.b, puffColor: (elem === 'water' ? '#BFE8F6' : (elem === 'nature' ? '#CFE8C4' : '#F7B4C4'))
        });
      } catch (e){}
    }
    return true;
  },

  /* 원거리 명중 탄착 — 작은 별/원형 폭발 */
  impact(x, y, z, elem){
    if (!this._ensureScene()) return;
    const P = this.PAL[elem] || this.PAL.star;
    this.ring(x, 0.08, z, P.c, { from: 0.2, to: 1.6, life: 0.26, op: 0.7 });
    for (let i = 0; i < 6; i++){
      const a = Math.random() * Math.PI * 2, sp = 1.4 + Math.random() * 2.0;
      this.shard('diamond', x, y, z, Math.cos(a) * sp, 1.2 + Math.random() * 1.6, Math.sin(a) * sp,
        0.28 + Math.random() * 0.2, 0.8 + Math.random() * 0.4, i % 2 ? P.c : P.b);
    }
    for (let i = 0; i < 6; i++){
      const a = Math.random() * Math.PI * 2, sp = 0.8 + Math.random() * 1.6;
      this.mote(x, y, z, Math.cos(a) * sp, 0.8 + Math.random() * 1.2, Math.sin(a) * sp,
        0.26 + Math.random() * 0.2, P.a, elem === 'water' ? 1 : 3);
    }
  },

  /* ---------- 프레임 갱신 ---------- */
  update(dt){
    if (!this.ready) return;
    this.time += dt;
    const t = this.time;

    /* 궤적 */
    for (let i = this.arcs.length - 1; i >= 0; i--){
      const a = this.arcs[i];
      a.life -= dt;
      if (a.life <= 0){
        a.it.busy = false; a.it.mesh.visible = false;
        this.arcs.splice(i, 1); continue;
      }
      const k = 1 - a.life / a.max;
      const g = 1 + (a.grow - 1) * (1 - Math.pow(1 - k, 2));
      a.it.mesh.scale.set(a.sx * g, a.sy * g, 1);
      a.it.mat.opacity = a.op * Math.pow(1 - k, 0.9);
      if (a.spin) a.it.mesh.rotation.z += a.spin * dt;
    }

    /* 링 */
    for (let i = this.rings.length - 1; i >= 0; i--){
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0){ r.it.busy = false; r.it.mesh.visible = false; this.rings.splice(i, 1); continue; }
      const k = 1 - r.life / r.max;
      r.it.mesh.scale.setScalar(r.from + (r.to - r.from) * (1 - Math.pow(1 - k, 2.2)));
      r.it.mat.opacity = r.op * Math.pow(1 - k, 1.3);
    }

    /* 입자 */
    const MAX = this._moteMax;
    let i = 0;
    while (i < this._moteN){
      const life = (this._mlife[i] -= dt);
      if (life <= 0){ this._moteKill(i); continue; }
      const kind = this._mkind[i];
      if (kind === 0){
        this._mvy[i] += 2.4 * dt;
        this._mvx[i] += Math.sin(t * 9 + this._mph[i]) * 0.9 * dt;
        this._mvz[i] += Math.cos(t * 8 + this._mph[i]) * 0.9 * dt;
      } else if (kind === 1){
        this._mvy[i] -= 12 * dt;
      } else if (kind === 2){
        this._mvx[i] += Math.cos(t * 4 + this._mph[i]) * 0.7 * dt;
        this._mvz[i] += Math.sin(t * 4 + this._mph[i]) * 0.7 * dt;
        this._mvy[i] += 0.5 * dt;
      } else {
        this._mvx[i] *= 0.92; this._mvy[i] *= 0.92; this._mvz[i] *= 0.92;
      }
      this._mpx[i] += this._mvx[i] * dt;
      this._mpy[i] += this._mvy[i] * dt;
      this._mpz[i] += this._mvz[i] * dt;
      if (this._mpy[i] < 0.05){ this._mpy[i] = 0.05; this._mvy[i] *= -0.35; }
      const f = life / this._mmax[i];
      const tw = kind === 2 ? (0.6 + 0.4 * Math.sin(t * 18 + this._mph[i])) : 1;
      const s = Math.pow(f, 0.85) * tw;
      this._motePos[i * 3] = this._mpx[i];
      this._motePos[i * 3 + 1] = this._mpy[i];
      this._motePos[i * 3 + 2] = this._mpz[i];
      this._moteCol[i * 3] = this._mr[i] * s;
      this._moteCol[i * 3 + 1] = this._mg[i] * s;
      this._moteCol[i * 3 + 2] = this._mb[i] * s;
      i++;
    }
    this._moteGeo.setDrawRange(0, this._moteN);
    this._moteGeo.attributes.position.needsUpdate = true;
    this._moteGeo.attributes.color.needsUpdate = true;

    /* 파편 */
    const o = this._shardDummy;
    for (const key in this.shardSets){
      const set = this.shardSets[key], dd = set.data, dm = set.mesh;
      for (let j = dd.length - 1; j >= 0; j--){
        const d = dd[j];
        d.life -= dt;
        if (d.life <= 0){ dd.splice(j, 1); set.free.push(d); continue; }
        d.vy -= (key === 'leaf' ? 3.2 : 14) * dt;
        if (key === 'leaf'){ d.vx += Math.sin(t * 3 + d.rz) * 1.2 * dt; d.vz += Math.cos(t * 3 + d.rx) * 1.2 * dt; }
        d.px += d.vx * dt; d.py += d.vy * dt; d.pz += d.vz * dt;
        if (d.py < 0.06){ d.py = 0.06; d.vy *= -0.32; d.vx *= 0.7; d.vz *= 0.7; }
        d.rx += d.rvx * dt; d.ry += d.rvy * dt; d.rz += d.rvz * dt;
      }
      dm.count = Math.min(dd.length, set.MAX);
      for (let j = 0; j < dm.count; j++){
        const d = dd[j];
        o.position.set(d.px, d.py, d.pz);
        o.rotation.set(d.rx, d.ry, d.rz);
        o.scale.setScalar(d.scale * Math.min(1, d.life / (d.max * 0.55)));
        o.updateMatrix();
        dm.setMatrixAt(j, o.matrix);
        dm.setColorAt(j, this._sc(d.r, d.g, d.b));
      }
      dm.instanceMatrix.needsUpdate = true;
      if (dm.instanceColor) dm.instanceColor.needsUpdate = true;
    }

    /* 번개선 */
    for (let j = this.bolts.length - 1; j >= 0; j--){
      const b = this.bolts[j];
      b.life -= dt;
      if (b.life <= 0){
        b.it.busy = false; b.it.line.visible = false;
        this.bolts.splice(j, 1); continue;
      }
      b.it.mat.opacity = 0.95 * Math.pow(b.life / b.max, 1.4);
    }

    /* 발사체 꼬리 */
    for (let j = this.streaks.length - 1; j >= 0; j--){
      const s = this.streaks[j];
      s.life -= dt;
      if (s.life <= 0){ s.it.busy = false; s.it.mesh.visible = false; this.streaks.splice(j, 1); continue; }
      const k = 1 - s.life / s.max;
      s.it.mesh.scale.x = 0.42 * (1 - k * 0.5);
      s.it.mat.opacity = s.op * (1 - k);
    }

    /* ?v=33: 발바닥 도장 · 별빛 · 솜사탕 구름 */
    try { if (NH.FX33) NH.FX33.update(dt); } catch (e){}
  },
  _sc(r, g, b){
    const c = this._col || (this._col = new THREE.Color());
    return c.setRGB(r, g, b);
  },

  /* ---------- 상태(검증용) ---------- */
  status(){
    if (!this.ready) return { ready: false };
    let shards = 0, pools = 0, geos = 0;
    for (const k in this.shardSets){ shards += this.shardSets[k].data.length; pools += this.shardSets[k].MAX; }
    const arcPool = this._arcPool.length;
    geos = this._geoCount;
    return {
      ready: true,
      shape: 'light|standard|heavy|long|ranged', elems: Object.keys(this.PAL),
      activeArcs: this.arcs.length, arcPool, geometries: geos,
      motes: this._moteN, moteMax: this._moteMax,
      shards, shardCap: pools, ringsActive: this.rings.length, ringPool: this._ringPool.length,
      boltsActive: this.bolts.length, streaksActive: this.streaks.length,
      cap: this.CAP
    };
  },
  reset(){
    if (!this.ready) return;
    for (const a of this.arcs){ a.it.busy = false; a.it.mesh.visible = false; }
    for (const r of this.rings){ r.it.busy = false; r.it.mesh.visible = false; }
    for (const b of this.bolts){ b.it.busy = false; b.it.line.visible = false; }
    for (const s of this.streaks){ s.it.busy = false; s.it.mesh.visible = false; }
    this.arcs = []; this.rings = []; this.bolts = []; this.streaks = [];
    for (const k in this.shardSets){ this.shardSets[k].data = []; this.shardSets[k].mesh.count = 0; }
    this._moteN = 0;
    this._moteGeo.setDrawRange(0, 0);
  }
};
