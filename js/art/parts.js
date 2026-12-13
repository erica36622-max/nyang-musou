/* ============================================================
 * 냥이 무쌍 · 지오메트리/재질 헬퍼 (점토 피규어 룩)
 * ============================================================ */
window.NH = window.NH || {};

NH.Parts = {
  /* 점토/무광 플라스틱 — 낮은 metalness, roughness ~0.55 */
  clay(color, opts){
    opts = opts || {};
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: opts.roughness == null ? 0.55 : opts.roughness,
      metalness: opts.metalness == null ? 0.06 : opts.metalness,
      flatShading: !!opts.flat,
      transparent: !!opts.transparent,
      opacity: opts.opacity == null ? 1 : opts.opacity
    });
    if (opts.emissive){
      m.emissive = new THREE.Color(opts.emissive);
      m.emissiveIntensity = opts.emissiveIntensity == null ? 0.6 : opts.emissiveIntensity;
    }
    return m;
  },
  glowMat(color, opacity){
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(color), transparent: true, opacity: opacity == null ? 0.5 : opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
  },
  sph(r, mat, seg){
    const g = new THREE.SphereGeometry(r, seg || 20, (seg || 20) - 4);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true; m.receiveShadow = false;
    return m;
  },
  capsule(r, len, mat, seg){
    const g = new THREE.CapsuleGeometry(r, len, 4, seg || 14);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    return m;
  },
  box(w, h, d, mat){
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.castShadow = true;
    return m;
  },
  cone(r, h, mat, seg){
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 14), mat);
    m.castShadow = true;
    return m;
  },
  cyl(rt, rb, h, mat, seg){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), mat);
    m.castShadow = true;
    return m;
  },
  torus(r, tube, mat, seg){
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, seg || 28), mat);
    return m;
  },

  /* 부드러운 원형 발광 텍스처 */
  glowTex(){
    if (this._glowTex) return this._glowTex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    this._glowTex = new THREE.CanvasTexture(c);
    return this._glowTex;
  },
  glowSprite(color, size, opacity){
    const mat = new THREE.SpriteMaterial({
      map: this.glowTex(), color: new THREE.Color(color), transparent: true,
      opacity: opacity == null ? 0.8 : opacity, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const s = new THREE.Sprite(mat);
    s.scale.set(size, size, 1);
    return s;
  },
  /* 별 모양 (2D 추출) */
  starShape(outer, inner, points){
    const s = new THREE.Shape();
    for (let i = 0; i < points * 2; i++){
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  },
  star(size, mat, depth){
    const g = new THREE.ExtrudeGeometry(this.starShape(size, size * 0.46, 5), { depth: depth || size * 0.35, bevelEnabled: true, bevelSize: size * 0.06, bevelThickness: size * 0.06, bevelSegments: 1 });
    g.center();
    return new THREE.Mesh(g, mat);
  },
  heart(size, mat){
    const s = new THREE.Shape();
    const k = size;
    s.moveTo(0, -k * 0.9);
    s.bezierCurveTo(-k * 1.2, -k * 0.1, -k * 0.6, k * 0.85, 0, k * 0.32);
    s.bezierCurveTo(k * 0.6, k * 0.85, k * 1.2, -k * 0.1, 0, -k * 0.9);
    const g = new THREE.ExtrudeGeometry(s, { depth: k * 0.35, bevelEnabled: true, bevelSize: k * 0.05, bevelThickness: k * 0.05, bevelSegments: 1 });
    g.center();
    return new THREE.Mesh(g, mat);
  },

  /* 재질 배열 헬퍼 — 피격 플래시용 */
  collectMats(root){
    const mats = [];
    root.traverse(o => {
      if (o.material){
        const arr = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of arr) if (m && mats.indexOf(m) < 0) mats.push(m);
      }
    });
    return mats;
  },
  flash(mats, color, intensity){
    for (const m of mats){
      if (!m || !m.emissive) continue;
      if (!m.userData._e) m.userData._e = { c: m.emissive.getHex(), i: m.emissiveIntensity };
      m.emissive.setHex(color || 0xffffff);
      m.emissiveIntensity = intensity == null ? 1 : intensity;
    }
  },
  unflash(mats){
    for (const m of mats){
      if (!m || !m.emissive || !m.userData._e) continue;
      m.emissive.setHex(m.userData._e.c);
      m.emissiveIntensity = m.userData._e.i;
    }
  }
};
