/* ============================================================
 * 냥이 무쌍 · VFX (스파크/파편/검기/충격파/전조/빛기둥/데미지숫자)
 * ============================================================ */
window.NH = window.NH || {};

NH.FX = {
  scene: null, camera: null, container: null,
  time: 0,
  sparks: null, sparkData: [],
  debris: null, debrisData: [],
  rings: [], slashes: [], telegraphs: [], beams: [],
  floaters: [], floatPool: [], MAX_FLOAT: 44,
  daeDamage: true,

  init(scene, camera, container){
    this.scene = scene; this.camera = camera; this.container = container;
    if (!this.scene) return;
    this._initSparks();
    this._initDebris();
    this._initFloaters();
  },
  _ensureScene(){
    if (!this.scene && NH.World && NH.World.scene) {
      this.scene = NH.World.scene;
      if (!this.camera && NH.World.camera) this.camera = NH.World.camera;
    }
    return !!this.scene;
  },

  /* ---------- 스파크 (Points) ---------- */
  _initSparks(){
    const MAX = 700;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(MAX * 3);
    const col = new Float32Array(MAX * 3);
    const siz = new Float32Array(MAX);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('psize', new THREE.BufferAttribute(siz, 1));
    g.setDrawRange(0, 0);
    const mat = new THREE.PointsMaterial({
      size: 0.17, vertexColors: true, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    this.sparks = new THREE.Points(g, mat);
    this.sparks.frustumCulled = false;
    this.scene.add(this.sparks);
    this.sparkPos = pos; this.sparkCol = col; this.sparkSiz = siz;
    this.MAX_SPARK = MAX;
  },
  spawnSparks(at, color, count, opts){
    if (!this._ensureScene() || !this.sparks) return;
    opts = opts || {};
    if (NH.Progress && NH.Progress.state && NH.Progress.state.lowFx) count = Math.max(1, Math.ceil(count * 0.35));
    const c = new THREE.Color(color || '#ffffff');
    const spd = opts.speed || 4.2, up = opts.up || 2.6, life = opts.life || 0.55;
    for (let i = 0; i < count; i++){
      if (this.sparkData.length >= this.MAX_SPARK) break;
      const a = Math.random() * Math.PI * 2, r = Math.random() * (opts.spread || 1);
      const d = {
        p: new THREE.Vector3(at.x + Math.cos(a) * r, at.y + (Math.random() - 0.3) * 0.5, at.z + Math.sin(a) * r),
        v: new THREE.Vector3(Math.cos(a) * spd * Math.random(), up * (0.5 + Math.random()), Math.sin(a) * spd * Math.random()),
        life: life * (0.6 + Math.random() * 0.7), max: life, g: opts.gravity == null ? 9 : opts.gravity,
        c: c, s: opts.size || 0.16
      };
      this.sparkData.push(d);
    }
  },

  /* ---------- 파편 (InstancedMesh · 모양별 풀링) ---------- */
  _initDebris(){
    /* 9-3차: 나뭇잎 / 돌 / 수정 파편을 모양별 인스턴스 풀로 나눠 그린다 */
    this.debrisSets = {};
    const shapes = {
      box:     () => new THREE.BoxGeometry(0.13, 0.13, 0.13),
      leaf:    () => new THREE.BoxGeometry(0.2, 0.022, 0.1),
      crystal: () => new THREE.OctahedronGeometry(0.095, 0)
    };
    for (const k in shapes){
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.05 });
      const im = new THREE.InstancedMesh(shapes[k](), mat, 120);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.count = 0;
      im.setColorAt(0, new THREE.Color('#ffffff'));
      this.scene.add(im);
      this.debrisSets[k] = { mesh: im, data: [], MAX: 120 };
    }
    this.MAX_DEBRIS = 120;
    this._dummy = new THREE.Object3D();
    this.debrisData = this.debrisSets.box.data;
    this.debris = this.debrisSets.box.mesh;
  },
  spawnDebris(at, color, count, opts){
    if (!this._ensureScene() || !this.debrisSets) return;
    opts = opts || {};
    if (NH.Progress && NH.Progress.state && NH.Progress.state.lowFx) count = Math.max(1, Math.ceil(count * 0.4));
    const set = this.debrisSets[opts.shape] || this.debrisSets.box;
    const c = new THREE.Color(color || '#c8a06a');
    const size = opts.size || 1;
    for (let i = 0; i < count; i++){
      if (set.data.length >= set.MAX) break;
      const a = Math.random() * Math.PI * 2;
      const d = {
        p: new THREE.Vector3(at.x + (Math.random() - 0.5) * 0.5, at.y + Math.random() * 0.6, at.z + (Math.random() - 0.5) * 0.5),
        v: new THREE.Vector3(Math.cos(a) * (1.5 + Math.random() * 3.2), 3 + Math.random() * 4, Math.sin(a) * (1.5 + Math.random() * 3.2)),
        rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        rv: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12),
        life: 0.55 + Math.random() * 0.35, max: 0.9, s: (0.6 + Math.random() * 0.7) * size, c: c
      };
      set.data.push(d);
    }
  },

  /* ---------- 검기 아크 (8차: 초승달 모양 궤적) ---------- */
  _arcGeom(deg){
    this._arcCache = this._arcCache || {};
    const key = Math.round(deg / 5) * 5;
    if (!this._arcCache[key]){
      const arc = Math.max(0.15, key * Math.PI / 180);
      const N = 30, R = 1.0;
      const pts = [];
      /* 바깥 능선 */
      for (let i = 0; i <= N; i++){
        const t = i / N, a = -arc / 2 + arc * t;
        pts.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R));
      }
      /* 안쪽 능선: 가운데가 두껍고 양 끝은 칼날처럼 얇게 */
      for (let i = N; i >= 0; i--){
        const t = i / N, a = -arc / 2 + arc * t;
        const th = 0.035 + 0.34 * Math.pow(Math.sin(Math.PI * t), 0.72);
        const r = R - th;
        pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
      }
      this._arcCache[key] = new THREE.ShapeGeometry(new THREE.Shape(pts));
    }
    return this._arcCache[key];
  },
  slashArc(pos, facing, color, opts){
    if (!this._ensureScene()) return null;
    opts = opts || {};
    const arcDeg = opts.arc || 100;
    const geo = this._arcGeom(arcDeg);
    const life = opts.life || 0.24;
    const y = (opts.y == null ? 0.95 : opts.y);
    const rotX = -Math.PI / 2 + (opts.tilt == null ? 0.35 : opts.tilt);
    const base = opts.size || 1;
    /* 9-12차: 60FPS 유지 — 검기 궤적 메쉬·머티리얼 재사용 풀 */
    const take = (core) => {
      this._slashPool = this._slashPool || [];
      for (const it of this._slashPool){
        if (!it.busy && it.core === core && it.geometry === geo) return it;
      }
      const mat = new THREE.MeshBasicMaterial({
        color: core ? 0xffffff : (color || '#9fe8ff'), transparent: true, opacity: 0.7,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 7;
      mesh.visible = false;
      this.scene.add(mesh);
      const it = { mesh, mat, core, geometry: geo, busy: false };
      this._slashPool.push(it);
      return it;
    };
    /* 1) 바깥 잔상(색) — 살짝 크고 오래 남는다 */
    const trailIt = take(false);
    trailIt.busy = true;
    const trail = trailIt.mesh;
    trailIt.mat.color.set(color || '#9fe8ff');
    trail.visible = true;
    trail.position.copy(pos);
    trail.position.y = y;
    trail.rotation.set(rotX, 0, facing + (opts.spin0 || 0));
    trail.scale.setScalar(base * 1.06);
    this.slashes.push({ mesh: trail, pool: trailIt, life: life * 1.35, max: life * 1.35, from: base * 0.92, to: base * 1.3, spin: opts.spin || 0, op: 0.62 });
    /* 2) 밝은 코어 — 얇고 짧게 빛난다 */
    const coreIt = take(true);
    coreIt.busy = true;
    const core = coreIt.mesh;
    core.visible = true;
    core.position.copy(pos);
    core.position.y = y + 0.01;
    core.rotation.set(rotX, 0, facing + (opts.spin0 || 0));
    core.scale.setScalar(base * 0.92);
    this.slashes.push({ mesh: core, pool: coreIt, life: life * 0.7, max: life * 0.7, from: base * 0.82, to: base * 1.06, spin: opts.spin || 0, op: 1 });
    return trail;
  },

  /* ---------- 충격파 링 ---------- */
  ring(pos, color, opts){
    if (!this._ensureScene()) return;
    opts = opts || {};
    const geo = new THREE.RingGeometry(0.82, 1.0, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: color || '#5ff0c6', transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(pos); mesh.position.y = opts.y == null ? 0.06 : opts.y;
    mesh.renderOrder = 6;
    this.scene.add(mesh);
    this.rings.push({
      mesh, life: opts.life || 0.45, max: opts.life || 0.45,
      from: opts.from || 0.4, to: opts.to || 4.2, y: mesh.position.y, fade: opts.fade == null ? 1 : opts.fade,
      spin: opts.spin || 0, rise: opts.rise || 0
    });
  },

  /* ---------- 바닥 전조 (원형·부채꼴·직선) ----------
   * 9-6차: 모든 보스/시그니처 전조를 "0%→100% 차오르는" 충전형으로 통일.
   *  밝은 바닥(설원 #F8F9FA)과 어두운 바닥(심연 #241B35) 양쪽에서 경계가 보이도록
   *   · 바깥쪽 짙은 테두리(어두운 바닥에서도 경계)  · 안쪽 흰 고리(밝은 바닥에서도 경계)
   *  를 함께 깐다.  kind: 'circle' | 'fan' | 'line'
   * ------------------------------------------------ */
  _tgRectShape(w, l, rim){
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -0.0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, l);
    s.lineTo(-w / 2, l);
    s.closePath();
    if (rim){
      const h = new THREE.Path();
      const iw = Math.max(0.05, w - rim * 2), il = Math.max(0.05, l - rim);
      h.moveTo(-iw / 2, rim);
      h.lineTo(-iw / 2, il);
      h.lineTo(iw / 2, il);
      h.lineTo(iw / 2, rim);
      h.closePath();
      s.holes.push(h);
    }
    return s;
  },

  telegraph(pos, radius, duration, opts){
    if (!this._ensureScene()) return null;
    opts = opts || {};
    const kind = opts.kind === 'line' ? 'line' : (opts.kind === 'fan' ? 'fan' : 'circle');
    const arc = kind === 'fan' ? (opts.arc || 1.1) : Math.PI * 2;
    const width = opts.width || Math.max(2.2, radius * 0.34);
    const color = opts.color || '#ff3b5c';
    const edge = opts.edge || '#ff7b93';
    const geos = [], mats = [];
    const lift = opts.lift == null ? 0.05 : opts.lift;   /* 지면 기복 대비 띄움 */
    const group = new THREE.Group();
    const layers = [];
    const mk = (geo, mat, y, scale) => {
      geos.push(geo);
      mats.push(mat);
      const m = new THREE.Mesh(geo, mat);
      m.userData.noOutline = true;
      if (kind === 'line') m.rotation.x = Math.PI / 2; else m.rotation.x = -Math.PI / 2;
      if (kind !== 'line') m.rotation.z = opts.rot || 0;
      else m.rotation.z = 0;
      m.position.y = y;
      m.renderOrder = 6;          /* 구역 HEX 바닥(renderOrder 2) 위에 그린다 */
      if (scale) m.scale.copy(scale);
      group.add(m);
      layers.push(m);
      return m;
    };
    /* 1) 짙은 바깥 테두리 — 설원 같은 밝은 바닥에서 경계를 잡아준다 */
    const darkMat = new THREE.MeshBasicMaterial({ color: '#120A1C', transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
    /* 2) 안쪽 바닥(어두운 톤) — 밝은 바닥에서 장판이 묻히지 않게 대비를 만든다 */
    /* 바닥은 요소색을 아주 어둡게 깔아, 밝은 바닥에서도 위험 반경이 도드라지게 */
    const baseCol = new THREE.Color(opts.base || '#160A1E').multiplyScalar(0.3);
    const baseMat = new THREE.MeshBasicMaterial({ color: baseCol, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
    /* 3) 차오르는 채움 — 채도 높은 위험색 */
    const fillMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
    /* 4) 흰 고리 — 어두운 바닥에서 경계 */
    const rimMat = new THREE.MeshBasicMaterial({ color: '#FFF3F6', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    /* 5) 요소색 얇은 고리 — 속성 구분 */
    const edgeMat = new THREE.MeshBasicMaterial({ color: edge, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });

    let fill, rim, dark, base, elem, front = null;
    if (kind === 'line'){
      const L = radius;
      fill = mk(new THREE.PlaneGeometry(width, 1).translate(0, 0.5, 0), fillMat, 0.055, new THREE.Vector3(1, L * 0.04, 1));
      base = mk(new THREE.PlaneGeometry(width, L).translate(0, L / 2, 0), baseMat, 0.045);
      dark = mk(new THREE.ShapeGeometry(this._tgRectShape(width + 0.62, L + 0.3, 0.34)), darkMat, 0.035, null);
      rim = mk(new THREE.ShapeGeometry(this._tgRectShape(width + 0.26, L + 0.12, 0.13)), rimMat, 0.062, null);
      elem = mk(new THREE.ShapeGeometry(this._tgRectShape(width + 0.06, L + 0.02, 0.07)), edgeMat, 0.066, null);
      /* 충전 경계선 — 차오르는 앞머리를 밝게 표시 */
      const frontMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
      geos.push(new THREE.PlaneGeometry(width + 0.1, 0.34).translate(0, 0.17, 0));
      mats.push(frontMat);
      front = new THREE.Mesh(geos[geos.length - 1], frontMat);
      front.rotation.x = Math.PI / 2;
      front.position.y = 0.072;
      front.renderOrder = 7;
      front.userData.noOutline = true;
      group.add(front);
    } else {
      fill = mk(new THREE.CircleGeometry(1, 52, 0, arc), fillMat, 0.055, new THREE.Vector3(radius * 0.04, radius * 0.04, 1));
      base = mk(new THREE.CircleGeometry(1, 52, 0, arc), baseMat, 0.045, new THREE.Vector3(radius, radius, 1));
      dark = mk(new THREE.RingGeometry(1.0, 1.075, 56, 1, 0, arc), darkMat, 0.035, new THREE.Vector3(radius, radius, 1));
      rim = mk(new THREE.RingGeometry(0.95, 1.0, 56, 1, 0, arc), rimMat, 0.062, new THREE.Vector3(radius, radius, 1));
      elem = mk(new THREE.RingGeometry(0.9, 0.945, 56, 1, 0, arc), edgeMat, 0.056, new THREE.Vector3(radius, radius, 1));
      /* 충전 경계선 — 0%→100% 가 어디까지 찼는지 한눈에 */
      const frontMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
      const fg = new THREE.RingGeometry(0.955, 1.0, 56, 1, 0, arc);
      geos.push(fg); mats.push(frontMat);
      front = new THREE.Mesh(fg, frontMat);
      front.rotation.x = -Math.PI / 2;
      front.rotation.z = opts.rot || 0;
      front.position.y = 0.072;
      front.renderOrder = 7;
      front.userData.noOutline = true;
      group.add(front);
    }

    /* 6) 위로 솟는 스커트 — 경사·단차에서도 위험 반경이 보인다 */
    let skirt = null, skirtMat = null;
    if (kind !== 'line'){
      /* 낮은 커튼 — 경사에서도 경계가 보이되, 위에서 내려다볼 때 화면을 덮지 않게 낮게 */
      const skH = Math.max(lift + 0.3, Math.min(0.9, Math.max(0.3, radius * 0.06)));
      const skirtGeo = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true, 0, arc);
      skirtMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
      geos.push(skirtGeo); mats.push(skirtMat);
      skirt = new THREE.Mesh(skirtGeo, skirtMat);
      skirt.position.y = (0.35 - lift) / 2;
      skirt.rotation.y = -(opts.rot || 0);
      skirt.scale.set(radius, skH, radius);
      skirt.userData.noOutline = true;
      skirt.renderOrder = 5;
      group.add(skirt);
    }

    group.position.copy(pos);
    /* 기복 있는 필드에서 장판이 지면에 파묻히지 않게 살짝 띄운다.
       띄운 만큼 카메라 쪽으로 당겨, 화면에 보이는 위치가 실제 판정 중심과 겹치게 보정. */
    group.position.y = (pos.y || 0) + lift;
    if (lift > 0.15){
      const pitch = (NH.World && NH.World.CAM) ? NH.World.CAM.pitch : 0.9076;
      group.position.z += lift / Math.max(0.25, Math.tan(pitch));
    }
    this.scene.add(group);
    const t = {
      kind, group, fill, rim, dark, base, elem, front, skirt,
      fillMat, darkMat, baseMat, rimMat, edgeMat, skirtMat,
      radius, width, dur: duration, life: duration, charge: !!opts.charge,
      color, edgeCol: edge, geos, mats, growFor: opts.growFor || 0.9
    };
    if (!opts.charge){
      /* 비충전(기존 호환): 테두리는 전체 크기, 채움은 점점 자란다 */
      this._tgSetFill(t, 0.3);
    } else {
      this._tgSetFill(t, 0.035);
      rimMat.opacity = 0.95;
      darkMat.opacity = 0.86;
    }
    this.telegraphs.push(t);
    return t;
  },

  _tgSetFill(t, k){
    if (!t || !t.fill) return;
    const kk = Math.max(0.02, k);
    if (t.kind === 'line'){
      t.fill.scale.set(1, kk * t.radius, 1);
      if (t.front){ t.front.position.z = kk * t.radius; t.front.visible = kk > 0.04; }
    } else {
      t.fill.scale.set(kk * t.radius, kk * t.radius, 1);
      if (t.front){ t.front.scale.set(kk * t.radius, kk * t.radius, 1); t.front.visible = kk > 0.04; }
    }
  },

  _tgDispose(t){
    if (!t) return;
    if (t.group && t.group.parent) t.group.parent.remove(t.group);
    for (const g of (t.geos || [])){ try { g.dispose(); } catch (e){} }
    for (const m of (t.mats || [])){ try { m.dispose(); } catch (e){} }
    t.geos = []; t.mats = [];
  },

  killTelegraph(t){
    if (!t) return;
    const i = this.telegraphs.indexOf(t);
    if (i >= 0) this.telegraphs.splice(i, 1);
    this._tgDispose(t);
  },

  /* ---------- 빛기둥 / 광선 ---------- */
  beam(pos, color, opts){
    if (!this._ensureScene()) return;
    opts = opts || {};
    const h = opts.height || 9;
    const geo = new THREE.CylinderGeometry(opts.r0 || 0.35, opts.r1 || 1.5, h, 20, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: color || '#ffd166', transparent: true, opacity: opts.opacity || 0.5,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos); mesh.position.y = h / 2;
    mesh.renderOrder = 6;
    this.scene.add(mesh);
    this.beams.push({ mesh, life: opts.life || 0.8, max: opts.life || 0.8, mat });
  },

  /* ---------- 데미지 숫자 (DOM) ---------- */
  _initFloaters(){
    this.layer = document.getElementById('floaters');
    this.floatPool = [];
    this.floaters = [];
  },
  floatText(pos, text, cls, opts){
    if (!this.daeDamage || !this.layer) return;
    opts = opts || {};
    let el = this.floatPool.pop();
    if (!el){
      if (this.floaters.length >= this.MAX_FLOAT) {
        const old = this.floaters.shift();
        if (old) { old.el.remove(); this.floatPool.push(old.el); }
      }
      el = document.createElement('div');
      this.layer.appendChild(el);
    }
    el.className = 'dmg ' + (cls || '');
    el.textContent = text;
    el.style.opacity = '1';
    el.style.display = 'block';
    el.style.color = opts.color || '';
    el.style.fontSize = opts.size ? (opts.size + 'px') : '';
    const f = {
      el, pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.4 + Math.random() * 0.4, 0)),
      life: opts.life || 0.7, max: opts.life || 0.7,
      vy: opts.vy || 1.2, scale: opts.scale || 1, stackY: 0
    };
    /* 같은 자리 알림이 뭉개지지 않게 기존 텍스트를 위로 밀어 올린다 */
    for (const o of this.floaters){
      if (Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z) < 1.2 && o.life > 0.1){
        o.stackY += 0.42;
        o.life = Math.min(o.life, 0.5);
        o.max = Math.max(0.12, o.max);
      }
    }
    /* 11차 H(?v=39): 획득 텍스트(gain)는 동시 최대 3개 · 세로 18~22px 어긋나게 */
    if ((cls || '').indexOf('gain') >= 0){
      const gains = this.floaters.filter(o => (o.el.className || '').indexOf('gain') >= 0);
      if (gains.length >= 3){
        const drop = gains[0];
        try { drop.el.remove(); } catch (e){}
        const i = this.floaters.indexOf(drop);
        if (i >= 0) this.floaters.splice(i, 1);
      }
      f.pos.y += 0.22 * (gains.length % 3) + Math.random() * 0.06;
    }
    this.floaters.push(f);
  },

  /* 같은 자리에서 연속으로 나는 획득 알림을 하나의 텍스트로 합친다 ("+1 밀" → "+7 밀") */
  floatCount(key, pos, n, unit, cls, opts){
    this._agg = this._agg || {};
    const cur = this._agg[key];
    if (cur && cur.life > 0.12 && cur.n > 0 && cur.f && cur.f.life > 0){
      cur.n += n;
      cur.life = Math.max(cur.life, 0.4);
      cur.f.life = Math.max(cur.f.life, 0.42);
      cur.f.max = Math.max(cur.f.max, 0.42);
      cur.el.textContent = '+' + NH.Util.fmt(cur.n) + ' ' + unit;
      return;
    }
    const before = this.floaters.length;
    this.floatText(pos, '+' + n + ' ' + unit, cls, opts);
    const f = this.floaters[this.floaters.length - 1];
    if (this.floaters.length > before && f){
      this._agg[key] = { el: f.el, f, life: f.life, n };
    }
  },

  _aggTick(dt){
    if (!this._agg) return;
    for (const k in this._agg){
      const a = this._agg[k];
      a.life -= dt;
      if (a.life <= 0) delete this._agg[k];
    }
  },

  update(dt){
    this.time += dt;
    this._aggTick(dt);
    /* sparks */
    const sd = this.sparkData;
    let n = 0;
    for (let i = sd.length - 1; i >= 0; i--){
      const d = sd[i];
      d.life -= dt;
      if (d.life <= 0){ sd.splice(i, 1); continue; }
      d.v.y -= d.g * dt;
      d.p.addScaledVector(d.v, dt);
      if (d.p.y < 0.03){ d.p.y = 0.03; d.v.y *= -0.35; d.v.x *= 0.7; d.v.z *= 0.7; }
    }
    for (let i = 0; i < sd.length && i < this.MAX_SPARK; i++){
      const d = sd[i], k = i * 3;
      this.sparkPos[k] = d.p.x; this.sparkPos[k + 1] = d.p.y; this.sparkPos[k + 2] = d.p.z;
      const a = Math.max(0, d.life / d.max);
      this.sparkCol[k] = d.c.r * a; this.sparkCol[k + 1] = d.c.g * a; this.sparkCol[k + 2] = d.c.b * a;
      n++;
    }
    this.sparks.geometry.setDrawRange(0, n);
    this.sparks.geometry.attributes.position.needsUpdate = true;
    this.sparks.geometry.attributes.color.needsUpdate = true;
    this.sparks.material.opacity = 0.95;

    /* debris */
    for (const key in this.debrisSets){
      const set = this.debrisSets[key], dd = set.data;
      for (let i = dd.length - 1; i >= 0; i--){
        const d = dd[i];
        d.life -= dt;
        if (d.life <= 0){ dd.splice(i, 1); continue; }
        d.v.y -= 16 * dt;
        d.p.addScaledVector(d.v, dt);
        if (d.p.y < 0.07){ d.p.y = 0.07; d.v.y *= -0.42; d.v.x *= 0.65; d.v.z *= 0.65; }
        d.rot.addScaledVector(d.rv, dt);
      }
      const dm = set.mesh;
      dm.count = Math.min(dd.length, set.MAX);
      for (let i = 0; i < dm.count; i++){
        const d = dd[i], o = this._dummy;
        o.position.copy(d.p);
        o.rotation.set(d.rot.x, d.rot.y, d.rot.z);
        const s = d.s * Math.min(1, d.life / 0.35);
        o.scale.setScalar(s);
        o.updateMatrix();
        dm.setMatrixAt(i, o.matrix);
        dm.setColorAt(i, d.c);
      }
      dm.instanceMatrix.needsUpdate = true;
      if (dm.instanceColor) dm.instanceColor.needsUpdate = true;
    }

    /* slashes */
    for (let i = this.slashes.length - 1; i >= 0; i--){
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0){
        s.mesh.visible = false;
        if (s.pool) s.pool.busy = false; else { this.scene.remove(s.mesh); s.mesh.material.dispose(); }
        this.slashes.splice(i, 1); continue;
      }
      const k = 1 - s.life / s.max;
      const sc = s.from + (s.to - s.from) * (1 - Math.pow(1 - k, 2));
      s.mesh.scale.setScalar(sc);
      s.mesh.material.opacity = (s.op == null ? 0.95 : s.op) * Math.pow(1 - k, 1.4);
      if (s.spin) s.mesh.rotation.z += s.spin * dt;
    }

    /* rings */
    for (let i = this.rings.length - 1; i >= 0; i--){
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0){ this.scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose(); this.rings.splice(i, 1); continue; }
      const k = 1 - r.life / r.max;
      const sc = r.from + (r.to - r.from) * (1 - Math.pow(1 - k, 2.2));
      r.mesh.scale.setScalar(sc);
      r.mesh.material.opacity = 0.9 * Math.pow(1 - k, 1.3) * r.fade;
      if (r.spin) r.mesh.rotation.z += r.spin * dt;
      if (r.rise) r.mesh.position.y = r.y + k * r.rise;
    }

    /* beams */
    for (let i = this.beams.length - 1; i >= 0; i--){
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0){ this.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.material.dispose(); this.beams.splice(i, 1); continue; }
      const k = 1 - b.life / b.max;
      b.mesh.rotation.y += dt * 3;
      b.mesh.scale.set(1 - k * 0.5, 1 + k * 0.3, 1 - k * 0.5);
      b.mat.opacity = 0.55 * (1 - k);
    }

    /* telegraphs — 0%→100% 충전 · 마지막 12%는 흰색 점멸로 "지금!" 타이밍을 알린다 */
    for (let i = this.telegraphs.length - 1; i >= 0; i--){
      const t = this.telegraphs[i];
      t.life -= dt;
      if (t.life <= 0){ this._tgDispose(t); this.telegraphs.splice(i, 1); continue; }
      const k = 1 - t.life / t.dur;
      if (t.charge){
        const kk = Math.min(1, k / (t.growFor || 0.9));
        this._tgSetFill(t, Math.max(0.03, kk));
        t.fillMat.opacity = 0.55 + 0.4 * kk;
        t.baseMat.opacity = 0.72 + 0.14 * (1 - kk);
        t.edgeMat.opacity = 0.75 + 0.25 * Math.sin(this.time * (9 + kk * 26));
        t.rimMat.opacity = 0.72 + 0.28 * Math.abs(Math.sin(this.time * (7 + kk * 22)));
        t.darkMat.opacity = 0.62 + 0.3 * kk;
        if (t.skirtMat) t.skirtMat.opacity = 0.04 + 0.12 * kk;
        /* 임박: 채움·테두리가 흰색으로 타오른다 */
        if (kk > 0.88){
          const f = (kk - 0.88) / 0.12;
          const pulse = 0.5 + 0.5 * Math.sin(this.time * 46);
          t.rimMat.color.setRGB(1, 1, 1);
          t.rimMat.opacity = 0.85 + 0.15 * pulse;
          t.fillMat.color.lerpColors(new THREE.Color(t.color), new THREE.Color('#FFFFFF'), 0.35 + 0.5 * f * pulse);
          if (t.front) t.front.material.opacity = 0.9 + 0.1 * pulse;
          t.fillMat.opacity = 0.72 + 0.26 * pulse * f;
        } else {
          t.rimMat.color.set('#FFF3F6');
          t.fillMat.color.set(t.color);
        }
      } else {
        this._tgSetFill(t, 0.35 + 0.65 * Math.min(1, k * 1.15));
        t.fillMat.opacity = 0.26 + 0.14 * Math.sin(this.time * 22);
        t.rimMat.opacity = 0.62 + 0.28 * Math.sin(this.time * 22);
      }
    }

    /* floating DOM text */
    const cam = this.camera;
    for (let i = this.floaters.length - 1; i >= 0; i--){
      const f = this.floaters[i];
      f.life -= dt;
      if (f.life <= 0){ f.el.style.display = 'none'; this.floatPool.push(f.el); this.floaters.splice(i, 1); continue; }
      f.pos.y += f.vy * dt;
      f.vy *= 0.96;
      const v = f.pos.clone().project(cam);
      if (v.z > 1){ f.el.style.opacity = '0'; continue; }
      /* 9-9차: 우즈 버튼 영역(하단 32%)을 침범하지 않게 위로 붙이고 y를 띄운다 */
      const ry0 = (-v.y * 0.5 + 0.5) * 100;
      const x = NH.Util.clamp((v.x * 0.5 + 0.5) * 100, 6, 94);
      const y = NH.Util.clamp(ry0 - 4.5, 12, 66) - (f.stackY || 0) * 4;
      const k = 1 - f.life / f.max;
      const s = f.scale * (1 + 0.25 * Math.max(0, 0.35 - k) * 3 - 0.1 * k);
      f.el.style.left = x.toFixed(2) + '%';
      f.el.style.top = y.toFixed(2) + '%';
      f.el.style.transform = 'translate(-50%,-50%) scale(' + s.toFixed(2) + ')';
      f.el.style.opacity = String(Math.min(1, f.life / (f.max * 0.5)));
    }
  },

  clearAll(){
    for (const s of this.slashes){
      if (s.pool) s.pool.busy = false;
      else { this.scene.remove(s.mesh); s.mesh.material.dispose(); }
      s.mesh.visible = false;
    }
    for (const r of this.rings){ this.scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose(); }
    for (const t of this.telegraphs){ this._tgDispose(t); }
    for (const b of this.beams){ this.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.material.dispose(); }
    this.slashes = []; this.rings = []; this.telegraphs = []; this.beams = [];
    this.sparkData = [];
    if (this.debrisSets) for (const k in this.debrisSets) this.debrisSets[k].data = [];
    this.debrisData = this.debrisSets ? this.debrisSets.box.data : [];
    for (const f of this.floaters) f.el.style.display = 'none';
    this.floaters = [];
  }
};
