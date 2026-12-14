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
    /* 1) 바깥 잔상(색) — 살짝 크고 오래 남는다 */
    const outerMat = new THREE.MeshBasicMaterial({
      color: color || '#9fe8ff', transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });
    const trail = new THREE.Mesh(geo, outerMat);
    trail.position.copy(pos);
    trail.position.y = y;
    trail.rotation.set(rotX, 0, facing + (opts.spin0 || 0));
    trail.scale.setScalar(base * 1.06);
    this.scene.add(trail);
    this.slashes.push({ mesh: trail, life: life * 1.35, max: life * 1.35, from: base * 0.92, to: base * 1.3, spin: opts.spin || 0, op: 0.62 });
    /* 2) 밝은 코어 — 얇고 짧게 빛난다 */
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });
    const core = new THREE.Mesh(geo, coreMat);
    core.position.copy(pos);
    core.position.y = y + 0.01;
    core.rotation.set(rotX, 0, facing + (opts.spin0 || 0));
    core.scale.setScalar(base * 0.92);
    this.scene.add(core);
    this.slashes.push({ mesh: core, life: life * 0.7, max: life * 0.7, from: base * 0.82, to: base * 1.06, spin: opts.spin || 0, op: 1 });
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
    this.scene.add(mesh);
    this.rings.push({
      mesh, life: opts.life || 0.45, max: opts.life || 0.45,
      from: opts.from || 0.4, to: opts.to || 4.2, y: mesh.position.y, fade: opts.fade == null ? 1 : opts.fade,
      spin: opts.spin || 0, rise: opts.rise || 0
    });
  },

  /* ---------- 바닥 전조 (원/부채꼴) ---------- */
  telegraph(pos, radius, duration, opts){
    if (!this._ensureScene()) return null;
    opts = opts || {};
    const group = new THREE.Group();
    const arc = opts.arc || Math.PI * 2;
    const fillGeo = new THREE.CircleGeometry(1, 40, 0, arc);
    const fillMat = new THREE.MeshBasicMaterial({
      color: opts.color || '#ff3b5c', transparent: true, opacity: 0.26,
      depthWrite: false, side: THREE.DoubleSide
    });
    const fill = new THREE.Mesh(fillGeo, fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.rotation.z = opts.rot || 0;
    const edgeGeo = new THREE.RingGeometry(0.93, 1.0, 44, 1, 0, arc);
    const edgeMat = new THREE.MeshBasicMaterial({ color: opts.edge || '#ff7b93', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    const edge = new THREE.Mesh(edgeGeo, edgeMat);
    edge.rotation.x = -Math.PI / 2; edge.rotation.z = opts.rot || 0;
    group.add(fill); group.add(edge);
    group.position.copy(pos); group.position.y = (pos.y || 0) + 0.85;
    group.scale.setScalar(radius * 0.35);
    this.scene.add(group);
    const t = { group, fill, edge, fillMat, edgeMat, radius, dur: duration, life: duration, pulse: 0, scaleFrom: 0.35, charge: !!opts.charge, edgeCol: opts.edge || null };
    if (opts.charge){
      /* 9-5차: 0→100% 충전 장판 — 테두리는 즉시 전체 크기, 내부가 차오른다 */
      group.scale.setScalar(radius);
      fill.scale.setScalar(0.04);
      t.fillMat.opacity = 0.2;
      const ringGeo = new THREE.RingGeometry(0.94, 1.0, 48, 1, 0, arc);
      const ringMat = new THREE.MeshBasicMaterial({ color: '#FF2470', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
      const thick = new THREE.Mesh(ringGeo, ringMat);
      thick.rotation.x = -Math.PI / 2; thick.rotation.z = opts.rot || 0;
      thick.position.y = 1.28;
      group.add(thick);
      t.thick = thick; t.thickMat = ringMat;
      /* 스커트 위쪽 경계: 밝은 지면에서도 보이는 짙은 띠 */
      const dkTopGeo = new THREE.RingGeometry(1.0, 1.05, 48, 1, 0, arc);
      const dkTopMat = new THREE.MeshBasicMaterial({ color: '#1B1024', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
      const dkTop = new THREE.Mesh(dkTopGeo, dkTopMat);
      dkTop.rotation.x = -Math.PI / 2; dkTop.rotation.z = opts.rot || 0;
      dkTop.position.y = 1.3;
      group.add(dkTop);
      t.darkTop = dkTop; t.darkTopMat = dkTopMat;
      /* 경사진 지면·두꺼운 타일에서도 잘 보이게: 위로 솟는 위험 반경 스커트 */
      const skirtGeo = NH.Parts.geo('tgSkirt' + Math.round(arc * 100), () => new THREE.CylinderGeometry(1, 1, 1.3, 40, 1, true, 0, arc));
      const skirtMat = new THREE.MeshBasicMaterial({ color: opts.color || '#FF3B5C', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
      const skirt = new THREE.Mesh(skirtGeo, skirtMat);
      skirt.position.y = 0.65; skirt.rotation.y = -(opts.rot || 0);
      group.add(skirt);
      t.skirt = skirt; t.skirtMat = skirtMat;
      /* 고대비 보조 테두리: 밝은 지면(설원)에서도 경계가 보이게 어두운 링 */
      const dkGeo = new THREE.RingGeometry(0.90, 0.94, 48, 1, 0, arc);
      const dkMat = new THREE.MeshBasicMaterial({ color: '#2B1020', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
      const dk = new THREE.Mesh(dkGeo, dkMat);
      dk.rotation.x = -Math.PI / 2; dk.rotation.z = opts.rot || 0;
      dk.position.y = 0.008;
      group.add(dk);
      t.darkRing = dk; t.darkMat = dkMat;
    }
    this.telegraphs.push(t);
    return t;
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
      if (s.life <= 0){ this.scene.remove(s.mesh); s.mesh.material.dispose(); this.slashes.splice(i, 1); continue; }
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

    /* telegraphs */
    for (let i = this.telegraphs.length - 1; i >= 0; i--){
      const t = this.telegraphs[i];
      t.life -= dt;
      if (t.life <= 0){
        this.scene.remove(t.group);
        t.fill.geometry.dispose(); t.edge.geometry.dispose(); t.fillMat.dispose(); t.edgeMat.dispose();
        if (t.thick){ t.thick.geometry.dispose(); t.thickMat.dispose(); }
        if (t.darkRing){ t.darkRing.geometry.dispose(); t.darkMat.dispose(); }
        if (t.skirtMat){ t.skirtMat.dispose(); }
        if (t.darkTopMat){ t.darkTop.geometry.dispose(); t.darkTopMat.dispose(); }
        this.telegraphs.splice(i, 1); continue;
      }
      const k = 1 - t.life / t.dur;
      if (t.charge){
        /* 0% → 100% 충전: 내부 채움·테두리 점멸이 함께 빨라진다 */
        const kk = Math.min(1, k / 0.92);
        t.fill.scale.setScalar(Math.max(0.03, kk));
        t.fillMat.opacity = 0.32 + 0.4 * kk;
        t.edgeMat.opacity = 0.8 + 0.2 * Math.sin(this.time * (10 + kk * 34));
        if (t.skirtMat) t.skirtMat.opacity = 0.22 + 0.3 * kk;
        if (t.darkTopMat) t.darkTopMat.opacity = 0.55 + 0.35 * Math.abs(Math.sin(this.time * (8 + kk * 26)));
        if (t.thick){
          t.thickMat.opacity = 0.7 + 0.3 * Math.abs(Math.sin(this.time * (8 + kk * 26)));
          t.thick.scale.setScalar(1 + Math.sin(this.time * 18) * 0.008 * (1 + kk * 2));
        }
      } else {
        const sc = t.radius * (0.35 + 0.65 * Math.min(1, k * 1.15));
        t.group.scale.setScalar(sc);
        t.fillMat.opacity = 0.18 + 0.16 * Math.sin(this.time * 22);
        t.edgeMat.opacity = 0.55 + 0.4 * Math.sin(this.time * 22);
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
      const x = NH.Util.clamp((v.x * 0.5 + 0.5) * 100, 6, 94), y = NH.Util.clamp((-v.y * 0.5 + 0.5) * 100, 12, 88) - (f.stackY || 0) * 4;
      const k = 1 - f.life / f.max;
      const s = f.scale * (1 + 0.25 * Math.max(0, 0.35 - k) * 3 - 0.1 * k);
      f.el.style.left = x.toFixed(2) + '%';
      f.el.style.top = y.toFixed(2) + '%';
      f.el.style.transform = 'translate(-50%,-50%) scale(' + s.toFixed(2) + ')';
      f.el.style.opacity = String(Math.min(1, f.life / (f.max * 0.5)));
    }
  },

  clearAll(){
    for (const s of this.slashes){ this.scene.remove(s.mesh); s.mesh.material.dispose(); }
    for (const r of this.rings){ this.scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose(); }
    for (const t of this.telegraphs){ this.scene.remove(t.group); t.fill.geometry.dispose(); t.edge.geometry.dispose(); t.fillMat.dispose(); t.edgeMat.dispose(); if (t.thick){ t.thick.geometry.dispose(); t.thickMat.dispose(); } if (t.darkRing){ t.darkRing.geometry.dispose(); t.darkMat.dispose(); } if (t.darkTop){ t.darkTop.geometry.dispose(); t.darkTopMat.dispose(); } if (t.skirtMat) t.skirtMat.dispose(); }
    for (const b of this.beams){ this.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.material.dispose(); }
    this.slashes = []; this.rings = []; this.telegraphs = []; this.beams = [];
    this.sparkData = [];
    if (this.debrisSets) for (const k in this.debrisSets) this.debrisSets[k].data = [];
    this.debrisData = this.debrisSets ? this.debrisSets.box.data : [];
    for (const f of this.floaters) f.el.style.display = 'none';
    this.floaters = [];
  }
};
