/* ============================================================
 * 냥이 무쌍 · 10차 (?v=31) 초승달 슬래시 궤적 (FX31)
 *  - 무기/프리셋 색감을 그대로 받아 2겹 초승달(달 조각) 궤적을 그린다
 *  - 생성 → 회전 → 확장 → 페이드아웃 → 풀 반환 (히트마다 new 없음)
 *  - FX14(9-14차 무기 5궤적)와 별도 레이어: base는 일반 블렌딩, 코어만 가산
 *    → 같은 타격에 둘 다 그려도 색이 타지 않고 60FPS 유지
 *  - 지오메트리는 (각도·두께) 조합만 캐시, 양 끝이 뾰족한 진짜 초승달 모양
 * ============================================================ */
window.NH = window.NH || {};

NH.FX31 = {
  scene: null,
  ready: false,
  time: 0,
  CAP: 18,          /* 동시 활성 초승달 수 */
  POOL_MAX: 26,
  live: [],
  pool: [],
  _geo: {},
  _geoCnt: 0,
  _spawns: 0,

  init(scene){
    this.scene = scene || (NH.World && NH.World.scene) || null;
    if (!this.scene) return false;
    this.live = [];
    this.pool = [];
    this._geo = {};
    this._geoCnt = 0;
    this.ready = true;
    return true;
  },
  _ensureScene(){
    if (!this.ready && NH.World && NH.World.scene) this.init(NH.World.scene);
    return !!this.ready;
  },

  /* ---------- 초승달 지오메트리 (양 끝이 뾰족한 달 조각) ---------- */
  _crescent(arcDeg, thick){
    const key = Math.round(arcDeg) + '|' + Math.round(thick * 100);
    if (this._geo[key]) return this._geo[key];
    const arc = Math.max(0.25, Math.min(Math.PI * 1.7, arcDeg * Math.PI / 180));
    const N = 26, R = 1.0, pts = [];
    /* 바깥 능선 */
    for (let i = 0; i <= N; i++){
      const t = i / N, a = -arc / 2 + arc * t;
      pts.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R));
    }
    /* 안쪽 능선 — 양 끝에서 두께 0 (뾰족한 뿔), 가운데가 가장 두껍다 */
    for (let i = N; i >= 0; i--){
      const t = i / N, a = -arc / 2 + arc * t;
      const th = thick * Math.pow(Math.sin(Math.PI * t), 0.62);
      const r = Math.max(0.02, R - th);
      pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
    }
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
    this._geo[key] = g;
    this._geoCnt++;
    return g;
  },

  _take(geo, add){
    for (let i = 0; i < this.pool.length; i++){
      const p = this.pool[i];
      if (!p.busy){ p.busy = true; p.mesh.geometry = geo; return p; }
    }
    if (this.pool.length >= this.POOL_MAX) return null;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.7,
      blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      side: THREE.DoubleSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = add ? 8 : 7;
    mesh.visible = false;
    mesh.userData.noOutline = true;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    const it = { mesh, mat, busy: true };
    this.pool.push(it);
    return it;
  },

  /* ---------- 초승달 한 겹 ---------- */
  crescent(o){
    if (!this._ensureScene()) return false;
    o = o || {};
    if (this.live.length >= this.CAP){
      const old = this.live.shift();
      if (old){ old.it.busy = false; old.it.mesh.visible = false; }
    }
    const geo = this._crescent(o.arc == null ? 128 : o.arc, o.thick == null ? 0.26 : o.thick);
    const it = this._take(geo, !!o.add);
    if (!it) return false;
    const size = o.size == null ? 2.0 : o.size;
    const tilt = o.tilt == null ? 0.3 : o.tilt;
    const spin0 = o.spin0 || 0;
    it.mat.color.set(o.color || '#FFE9A8');
    it.mat.opacity = o.op == null ? 0.72 : o.op;
    it.mesh.visible = true;
    it.mesh.position.set(o.x == null ? 0 : o.x, o.y == null ? 0.95 : o.y, o.z == null ? 0 : o.z);
    it.mesh.rotation.set(-Math.PI / 2 + tilt, 0, (o.ang || 0) + Math.PI + spin0);
    it.mesh.scale.set(size, size * (o.sy == null ? 1 : o.sy), 1);
    const life = o.life == null ? 0.2 : o.life;
    this.live.push({
      it, life, max: life,
      s0: size, s1: size * (o.grow == null ? 1.28 : o.grow),
      op: o.op == null ? 0.72 : o.op,
      spin: o.spin || 0, tilt,
      drift: o.drift || 0
    });
    this._spawns++;
    return true;
  },

  /* ---------- 타격 시 초승달 궤적 (FX14와 같은 색감/방향을 공유) ---------- */
  slash(o){
    if (!this._ensureScene()) return false;
    o = o || {};
    const inst = o.inst;
    const P = (NH.FX14 && NH.FX14.elemOf)
      ? (NH.FX14.PAL[NH.FX14.elemOf(inst)] || NH.FX14.PAL.star)
      : { a: '#FF8FAB', b: '#FBBF24', c: '#FFFDF7', d: '#F59E0B' };
    let shape = 'standard';
    try { shape = NH.FX14 ? NH.FX14.shapeOf(inst) : 'standard'; } catch (e) {}
    const heavy = o.heavy || shape === 'heavy';
    const ang = o.ang || 0;
    const sc = o.scale || 1;
    const gy = o.gy == null ? 0 : o.gy;
    /* 진행 방향 살짝 앞 — 고양이 얼굴을 가리지 않게 */
    const off = heavy ? 1.7 : (shape === 'long' ? 1.8 : (shape === 'light' ? 1.25 : 1.5));
    const x = (o.x == null ? 0 : o.x) + Math.sin(ang) * off;
    const z = (o.z == null ? 0 : o.z) + Math.cos(ang) * off;
    /* FX14 궤적보다 살짝 위 — 두 겹이 겹쳐도 서로 먹지 않고 층으로 보이게 */
    const y = gy + (o.y == null ? (heavy ? 1.32 : 1.38) : o.y);
    const tier = (NH.FX14 && NH.FX14.tierOf) ? NH.FX14.tierOf(inst) : 0;
    /* 날카로운 달조각 한 겹: FX14의 넓은 궤적 위를 가로지르는 하이라이트 */
    this.crescent({
      x, y, z, ang,
      color: P.c, size: (heavy ? 1.58 : 1.38) * sc,
      arc: heavy ? 150 : (shape === 'light' ? 116 : 130),
      thick: heavy ? 0.17 : 0.13,
      tilt: heavy ? 0.14 : 0.32,
      spin0: o.spin0 == null ? 0.16 : o.spin0,
      spin: o.spin == null ? 1.1 : o.spin,
      op: 0.7, life: heavy ? 0.16 : 0.13, grow: 1.22,
      sy: shape === 'long' ? 1.12 : 1
    });
    /* 등급 상위는 가산 발광 한 겹 (색 물들지 않게 얇게) */
    if (tier >= 1){
      this.crescent({
        x, y: y + 0.03, z, ang, add: true,
        color: P.b, size: (heavy ? 1.5 : 1.3) * sc,
        arc: heavy ? 144 : 124,
        thick: heavy ? 0.1 : 0.08, tilt: heavy ? 0.1 : 0.26,
        spin0: (o.spin0 == null ? 0.16 : o.spin0) - 0.12,
        spin: 1.35, op: 0.42, life: heavy ? 0.13 : 0.11, grow: 1.16
      });
    }
    /* 대검: 반대 기울기의 잔상 한 겹으로 무게감 */
    if (heavy){
      this.crescent({
        x, y: y - 0.12, z, ang,
        color: P.d, size: 1.46 * sc, arc: 146, thick: 0.13,
        tilt: 0.24, spin0: (o.spin0 == null ? 0.16 : o.spin0) - 0.26, spin: 0.8,
        op: 0.42, life: 0.14, grow: 1.2
      });
    }
    return true;
  },

  update(dt){
    if (!this.ready) return;
    this.time += dt;
    for (let i = this.live.length - 1; i >= 0; i--){
      const c = this.live[i];
      c.life -= dt;
      if (c.life <= 0){
        c.it.busy = false;
        c.it.mesh.visible = false;
        this.live.splice(i, 1);
        continue;
      }
      const k = 1 - c.life / c.max;
      /* 확장은 빠르게 시작해 부드럽게 감속 */
      const e = 1 - Math.pow(1 - k, 2.4);
      const s = c.s0 + (c.s1 - c.s0) * e;
      c.it.mesh.scale.set(s, s, 1);
      c.it.mat.opacity = c.op * Math.pow(1 - k, 1.15);
      if (c.spin) c.it.mesh.rotation.z += c.spin * dt;
      if (c.drift){
        c.it.mesh.position.x += Math.sin(c.it.mesh.rotation.z) * c.drift * dt;
        c.it.mesh.position.z += Math.cos(c.it.mesh.rotation.z) * c.drift * dt;
      }
    }
  },

  status(){
    return {
      ready: this.ready, active: this.live.length, cap: this.CAP,
      pool: this.pool.length, poolMax: this.POOL_MAX, geos: this._geoCnt, spawns: this._spawns
    };
  },
  reset(){
    if (!this.ready) return;
    for (const c of this.live){ c.it.busy = false; c.it.mesh.visible = false; }
    this.live = [];
    this._spawns = 0;
  }
};
