/* ============================================================
 * 냥이 무쌍 · 공용 2차 베지어 '쇽쇽쇽' 비행 (건설 납품 · 빵집 투입 · 정산 공통)
 * C.y = max(S.y, E.y) + 3.2 / u: 0→1 / 기본 0.28초 / 도착 시 bounceScale = 1.18
 * ============================================================ */
window.NH = window.NH || {};

NH.Fly = {
  scene: null,
  list: [],
  combo: 0,
  comboT: 0,

  init(scene){ this.scene = scene; },

  /* mesh를 from → to 로 2차 베지어 비행 */
  add(mesh, from, to, opts){
    opts = opts || {};
    const S = (from || mesh.position).clone();
    const E = to.clone();
    const f = {
      mesh, from: S, to: E,
      t: 0, dur: opts.dur == null ? 0.28 : opts.dur,
      spin: opts.spin == null ? 6 : opts.spin,
      onArrive: opts.onArrive || null,
      bounce: opts.bounce || null,        /* 바운스시킬 3D 그룹 */
      pop: opts.pop !== false,
      arcK: opts.arcK == null ? 1 : opts.arcK,
      keep: !!opts.keep
    };
    /* 제어점: 수평 중앙 · 높이는 두 점 중 높은 쪽 + 3.2 */
    f.c = new THREE.Vector3((S.x + E.x) / 2, Math.max(S.y, E.y) + 3.2 * f.arcK, (S.z + E.z) / 2);
    mesh.position.copy(S);
    if (!mesh.parent && this.scene) this.scene.add(mesh);
    this.list.push(f);
    return f;
  },

  update(dt){
    if (this.comboT > 0){ this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    for (let i = this.list.length - 1; i >= 0; i--){
      const f = this.list[i];
      f.t += dt;
      const u = Math.min(1, f.t / f.dur);
      const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
      const S = f.from, C = f.c, E = f.to;
      f.mesh.position.set(
        a * S.x + b * C.x + c * E.x,
        a * S.y + b * C.y + c * E.y,
        a * S.z + b * C.z + c * E.z
      );
      if (f.spin){
        f.mesh.rotation.x += f.spin * 0.55 * dt;
        f.mesh.rotation.y += f.spin * dt;
      }
      if (u >= 1){
        this.list.splice(i, 1);
        if (!f.keep && f.mesh.parent) f.mesh.parent.remove(f.mesh);
        if (f.bounce){
          /* 도착: 건물 통통 바운스 1.18 + 콤보 팝 사운드 */
          NH.Bounce.hit(f.bounce);
        }
        if (f.pop) NH.Audio.playPop(this.combo++);
        this.comboT = 0.55;
        if (f.onArrive) f.onArrive(f);
      }
    }
  },

  clear(){
    for (const f of this.list) if (f.mesh.parent) f.mesh.parent.remove(f.mesh);
    this.list = [];
    this.combo = 0; this.comboT = 0;
  }
};

/* 건물/화덕 통통 바운스 (bounceScale 1.18 → 1.0) */
NH.Bounce = {
  items: [],
  hit(obj, amount){
    if (!obj) return;
    const k = amount == null ? 1.18 : amount;
    let it = null;
    for (const i of this.items) if (i.obj === obj) { it = i; break; }
    if (!it){ it = { obj, t: 0, base: obj.scale.x || 1 }; this.items.push(it); }
    it.t = 0;
    obj.scale.setScalar(it.base * k);
  },
  update(dt){
    for (let i = this.items.length - 1; i >= 0; i--){
      const it = this.items[i];
      it.t += dt;
      const p = Math.min(1, it.t / 0.26);
      const s = it.base * (1.18 - 0.18 * p);
      it.obj.scale.setScalar(s);
      if (p >= 1){
        it.obj.scale.setScalar(it.base);
        this.items.splice(i, 1);
      }
    }
  }
};
