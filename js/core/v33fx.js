/* ============================================================
 * 냥이 무쌍 · 11차 배치 B (?v=33) · 공격 이펙트 3D 카툰 리뉴얼 (73절)
 *  기준: assets/fx_ref_catpaw.png
 *   - CanvasTexture 알파 그라데이션 붓터치 리본(FX14 궤적에 적용)
 *   - 🐾 고양이 발바닥 도장 스프라이트 팝 (검기 끝·타격 지점)
 *   - ✦ 4각 별빛 스파크 빌보드
 *   - 몽글 솜사탕 구름 구체 2~3개 팝
 *  전부 오브젝트 풀링 — 타격마다 new/new Material 금지 (60FPS 유지)
 * ============================================================ */
window.NH = window.NH || {};

NH.FX33 = {
  ready: false,
  scene: null,
  live: [],
  t: 0,
  _pawTex: null,
  _starTex: null,
  _pawPool: [],
  _starPool: [],
  _puffPool: [],
  _geo: null,
  stats: { paw: 0, star: 0, puff: 0 },

  init(scene){
    this.scene = scene || (NH.World && NH.World.scene) || null;
    if (!this.scene) return false;
    this.live = [];
    this._pawPool = [];
    this._starPool = [];
    this._puffPool = [];
    this.ready = true;
    return true;
  },
  _ensure(){
    if (!this.ready){
      if (NH.World && NH.World.scene) this.init(NH.World.scene);
    }
    return this.ready;
  },

  /* ---------- 발바닥 도장 텍스처 (한 번만 생성) ---------- */
  pawTexture(){
    if (this._pawTex) return this._pawTex;
    const S = 128;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.clearRect(0, 0, S, S);
    const draw = (scale, blur, alpha) => {
      g.save();
      g.translate(S / 2, S / 2);
      g.scale(scale, scale);
      g.globalAlpha = alpha;
      g.shadowColor = 'rgba(255,255,255,0.95)';
      g.shadowBlur = blur;
      g.fillStyle = '#FFFFFF';
      /* 큰 발바닥 */
      g.beginPath();
      g.ellipse(0, 14, 25, 21, 0, 0, Math.PI * 2);
      g.fill();
      /* 발가락 4개 */
      const toes = [[-26, -12, 10.5], [-9, -24, 11], [9, -24, 11], [26, -12, 10.5]];
      for (const t of toes){
        g.beginPath(); g.ellipse(t[0], t[1], t[2], t[2] * 1.12, 0, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    };
    /* 바깥 파스텔 글로우 + 안쪽 흰 코어 */
    draw(1.06, 22, 0.55);
    draw(0.94, 14, 1);
    draw(0.72, 8, 1);
    const t = new THREE.CanvasTexture(c);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    this._pawTex = t;
    return t;
  },

  /* ---------- 4각 별빛 스파크 텍스처 ---------- */
  starTexture(){
    if (this._starTex) return this._starTex;
    const S = 128;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    const cx = S / 2, cy = S / 2;
    const glow = g.createRadialGradient(cx, cy, 0, cx, cy, S / 2);
    glow.addColorStop(0, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.28, 'rgba(255,244,220,0.5)');
    glow.addColorStop(1, 'rgba(255,235,200,0)');
    g.fillStyle = glow; g.fillRect(0, 0, S, S);
    const star = (r, w, a) => {
      g.save(); g.translate(cx, cy); g.globalAlpha = a;
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.moveTo(0, -r);
      g.quadraticCurveTo(w, -w, r, 0);
      g.quadraticCurveTo(w, w, 0, r);
      g.quadraticCurveTo(-w, w, -r, 0);
      g.quadraticCurveTo(-w, -w, 0, -r);
      g.fill();
      g.restore();
    };
    star(S * 0.48, S * 0.085, 0.55);
    star(S * 0.34, S * 0.06, 1);
    const t = new THREE.CanvasTexture(c);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    this._starTex = t;
    return t;
  },

  /* ---------- 솜사탕 구름 지오메트리 ---------- */
  puffGeo(){
    if (this._geo) return this._geo;
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k = 1 + Math.sin(x * 5.1 + y * 3.3 + z * 4.7) * 0.10 + Math.sin(y * 7.7) * 0.06;
      pos.setXYZ(i, x * k, y * k * 0.94, z * k);
    }
    geo.computeVertexNormals();
    this._geo = geo;
    return geo;
  },

  _sprite(pool, tex, color, additive){
    for (const it of pool){ if (!it.busy) return it; }
    const mat = new THREE.SpriteMaterial({
      map: tex, color: new THREE.Color(color || '#FFFFFF'),
      transparent: true, opacity: 1, depthWrite: false,
      blending: additive === false ? THREE.NormalBlending : THREE.AdditiveBlending
    });
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 9;
    sp.visible = false;
    sp.frustumCulled = false;
    sp.userData.noOutline = true;
    this.scene.add(sp);
    const it = { sprite: sp, mat, busy: false };
    pool.push(it);
    return it;
  },

  /* 🐾 발바닥 도장 */
  paw(x, y, z, o){
    if (!this._ensure()) return;
    o = o || {};
    const it = this._sprite(this._pawPool, this.pawTexture(), o.color || '#FFD9C7');
    it.busy = true;
    it.sprite.visible = true;
    it.sprite.position.set(x, y, z);
    const s0 = (o.size || 0.75) * 0.30;
    const s1 = (o.size || 0.75) * 0.78;
    it.sprite.scale.set(s0, s0, 1);
    it.mat.opacity = 0;
    this.live.push({ kind: 'paw', it, life: o.life || 0.42, max: o.life || 0.42, s0, s1, op: o.op == null ? 0.95 : o.op, spin: o.spin || 0, rise: o.rise || 0.05 });
    this.stats.paw++;
  },

  /* ✦ 별빛 스파크 */
  star(x, y, z, o){
    if (!this._ensure()) return;
    o = o || {};
    const it = this._sprite(this._starPool, this.starTexture(), o.color || '#FFF6DC');
    it.busy = true;
    it.sprite.visible = true;
    it.sprite.position.set(x, y, z);
    const s0 = (o.size || 0.30) * 0.30;
    const s1 = (o.size || 0.30) * 0.95;
    it.sprite.scale.set(s0, s0, 1);
    it.mat.opacity = 0;
    this.live.push({
      kind: 'star', it, life: o.life || 0.34, max: o.life || 0.34, s0, s1,
      op: o.op == null ? 0.95 : o.op, spin: (Math.random() - 0.5) * 2.4,
      vx: o.vx || 0, vy: o.vy || 0.9, vz: o.vz || 0
    });
    this.stats.star++;
  },

  /* 몽글 솜사탕 구름 2~3개 팝 */
  puffs(x, y, z, o){
    if (!this._ensure()) return;
    o = o || {};
    const n = o.count == null ? 3 : o.count;
    const base = o.color || '#F7B4C4';
    for (let i = 0; i < n; i++){
      let it = null;
      for (const p of this._puffPool){ if (!p.busy){ it = p; break; } }
      if (!it){
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(base), roughness: 0.92, metalness: 0,
          transparent: true, opacity: 1, flatShading: true
        });
        const mesh = new THREE.Mesh(this.puffGeo(), mat);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.renderOrder = 6;
        mesh.visible = false;
        mesh.userData.noOutline = true;
        this.scene.add(mesh);
        it = { mesh, mat, busy: false };
        this._puffPool.push(it);
      }
      it.busy = true;
      it.mesh.visible = true;
      it.mat.color.set(o.colors ? o.colors[i % o.colors.length] : base);
      it.mat.opacity = 1;
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.8;
      const rad = (o.spread || 0.55) * (0.55 + Math.random() * 0.7);
      const size = (o.size || 0.34) * (0.55 + Math.random() * 0.4);
      it.mesh.position.set(x + Math.cos(a) * rad, y + 0.12 + Math.random() * 0.12, z + Math.sin(a) * rad);
      it.mesh.scale.setScalar(size * 0.35);
      it.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.live.push({
        kind: 'puff', it, life: o.life || 0.62, max: o.life || 0.62,
        s0: size * 0.35, s1: size,
        vy: 0.55 + Math.random() * 0.55, vx: Math.cos(a) * 0.35, vz: Math.sin(a) * 0.35,
        spin: (Math.random() - 0.5) * 1.4, op: 0.95
      });
      this.stats.puff++;
    }
  },

  /* ---------- 타격 한 방 종합 연출 ---------- */
  burst(x, y, z, o){
    if (!this._ensure()) return;
    o = o || {};
    const sc = o.scale || 1;
    const tier = o.tier || 0;
    const ang = o.ang || 0;
    const shape = o.shape || 'standard';
    /* 검기 끝 = 진행 방향으로 조금 더 */
    const reach = shape === 'heavy' ? 2.1 : (shape === 'long' ? 2.0 : 1.5);
    const px = x + Math.sin(ang) * reach;
    const pz = z + Math.cos(ang) * reach;
    /* 발바닥 도장 (지면에 찍힌다) */
    this.paw(px, y + 0.03, pz, { size: (shape === 'heavy' ? 1.05 : 0.85) * sc, color: o.pawColor || '#FFD9C7', life: 0.46 });
    /* 별빛 스파크 3~5개 */
    const n = 3 + tier;
    for (let i = 0; i < n; i++){
      const a = ang + (Math.random() - 0.5) * 2.2;
      const r = 0.35 + Math.random() * 0.85 * sc;
      this.star(px + Math.cos(a) * r * 0.6, y + 0.25 + Math.random() * 0.85, pz + Math.sin(a) * r * 0.6, {
        size: (0.26 + Math.random() * 0.16) * (0.9 + tier * 0.15),
        color: i % 2 ? '#FFF8E4' : (o.starColor || '#FFE7C2'),
        life: 0.3 + Math.random() * 0.22, vy: 0.4 + Math.random() * 0.7
      });
    }
    /* 솜사탕 구름 */
    this.puffs(px, y, pz, {
      count: 2 + Math.min(1, tier),
      size: (shape === 'heavy' ? 0.42 : 0.32) * sc,
      spread: 0.6 * sc,
      color: o.puffColor || '#F7B4C4',
      life: 0.6
    });
  },

  update(dt){
    if (!this.ready) return;
    this.t += dt;
    for (let i = this.live.length - 1; i >= 0; i--){
      const c = this.live[i];
      c.life -= dt;
      if (c.life <= 0){
        c.it.busy = false;
        if (c.kind === 'puff') c.it.mesh.visible = false;
        else c.it.sprite.visible = false;
        this.live.splice(i, 1);
        continue;
      }
      const k = 1 - c.life / c.max;
      const e = 1 - Math.pow(1 - k, 2.2);
      if (c.kind === 'paw'){
        const s = c.s0 + (c.s1 - c.s0) * e;
        c.it.sprite.scale.set(s, s, 1);
        c.it.mat.opacity = c.op * Math.pow(1 - k, 1.4);
        c.it.sprite.position.y += c.rise * dt;
      } else if (c.kind === 'star'){
        const s = c.s0 + (c.s1 - c.s0) * e;
        c.it.sprite.scale.set(s, s, 1);
        c.it.mat.opacity = c.op * Math.pow(1 - k, 1.6);
        c.it.sprite.position.x += c.vx * dt;
        c.it.sprite.position.y += c.vy * dt;
        c.it.sprite.position.z += c.vz * dt;
        c.it.sprite.material.rotation += c.spin * dt;
      } else {
        const s = c.s0 + (c.s1 - c.s0) * e;
        c.it.mesh.scale.setScalar(s);
        c.it.mesh.position.x += c.vx * dt;
        c.it.mesh.position.y += c.vy * dt;
        c.it.mesh.position.z += c.vz * dt;
        c.it.mesh.rotation.y += c.spin * dt;
        c.it.mat.opacity = Math.max(0, 1 - Math.pow(k, 1.5));
      }
    }
  },

  status(){
    return { ready: this.ready, active: this.live.length, paw: this._pawPool.length, star: this._starPool.length, puff: this._puffPool.length, stats: this.stats };
  },
  reset(){
    if (!this.ready) return;
    for (const c of this.live){
      c.it.busy = false;
      if (c.kind === 'puff') c.it.mesh.visible = false;
      else c.it.sprite.visible = false;
    }
    this.live = [];
  }
};
