/* ============================================================
 * 냥이 무쌍 · 지오메트리/재질 헬퍼 (점토 피규어 룩)
 * ============================================================ */
window.NH = window.NH || {};

NH.Parts = {
  /* 9-5차: 지오메트리 공유 캐시 — 같은 형태는 한 번만 만들어 모든 개체가 재사용 */
  geo(key, make){
    this._geo = this._geo || {};
    let g = this._geo[key];
    if (!g){ g = this._geo[key] = make(); }
    return g;
  },
  geoCount(){ return this._geo ? Object.keys(this._geo).length : 0; },
  /* 캐시된 기본 도형 메쉬 (몬스터 전용 — 지오메트리를 공유한다) */
  gSph(r, mat, seg){
    const s = seg || 18;
    const m = new THREE.Mesh(this.geo('sph' + r + '_' + s, () => new THREE.SphereGeometry(r, s, Math.max(6, s - 4))), mat);
    m.castShadow = true; return m;
  },
  gCap(r, len, mat, seg){
    const s = seg || 12;
    const m = new THREE.Mesh(this.geo('cap' + r + '_' + len + '_' + s, () => new THREE.CapsuleGeometry(r, len, 4, s)), mat);
    m.castShadow = true; return m;
  },
  gBox(w, h, d, mat){
    const m = new THREE.Mesh(this.geo('box' + w + '_' + h + '_' + d, () => new THREE.BoxGeometry(w, h, d)), mat);
    m.castShadow = true; return m;
  },
  gCone(r, h, mat, seg){
    const s = seg || 10;
    const m = new THREE.Mesh(this.geo('cone' + r + '_' + h + '_' + s, () => new THREE.ConeGeometry(r, h, s)), mat);
    m.castShadow = true; return m;
  },
  gIco(r, mat, detail){
    const d = detail || 0;
    const m = new THREE.Mesh(this.geo('ico' + r + '_' + d, () => new THREE.IcosahedronGeometry(r, d)), mat);
    m.castShadow = true; return m;
  },
  gCyl(rt, rb, h, mat, seg){
    const s = seg || 12;
    const m = new THREE.Mesh(this.geo('cyl' + rt + '_' + rb + '_' + h + '_' + s, () => new THREE.CylinderGeometry(rt, rb, h, s)), mat);
    m.castShadow = true; return m;
  },
  gTorus(r, tube, mat, seg){
    const s = seg || 20;
    return new THREE.Mesh(this.geo('tor' + r + '_' + tube + '_' + s, () => new THREE.TorusGeometry(r, tube, 8, s)), mat);
  },

  /* 툰 셰이딩 그라디언트 (3~4단) */
  gradientMap(){
    if (this._grad) return this._grad;
    const data = new Uint8Array([70, 125, 190, 255]);
    const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    this._grad = tex;
    return tex;
  },
  /* 카툰(툰) 재질 — 낮은 금속감의 매끈한 장난감 느낌 */
  clay(color, opts){
    opts = opts || {};
    const m = new THREE.MeshToonMaterial({
      color: new THREE.Color(color),
      gradientMap: this.gradientMap(),
      transparent: !!opts.transparent,
      opacity: opts.opacity == null ? 1 : opts.opacity
    });
    if (opts.map) m.map = opts.map;
    if (opts.emissive){
      m.emissive = new THREE.Color(opts.emissive);
      m.emissiveIntensity = opts.emissiveIntensity == null ? 0.6 : opts.emissiveIntensity;
    }
    return m;
  },
  /* 인버티드 헐 외곽선: 큰 메쉬에만 덧씌워 카툰 실루엣 (11차 F #50: 얇고 균일한 연한 코코아 톤) */
  outlineMat(){
    if (!this._outlineMat){
      this._outlineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8a5a3b'), side: THREE.BackSide });
      this._outlineMat.userData.sharedMat = true;
    }
    /* 이미 만들어진 공유 재질도 코코아 톤으로 강제 통일 (기존 씬 오브젝트까지 반영) */
    this._outlineMat.color.set('#8a5a3b');
    return this._outlineMat;
  },
  addOutline(root, minRadius, scale){
    const mat = this.outlineMat();
    const list = [];
    root.traverse(o => { if (o.isMesh && o.geometry && !o.userData.isOutline) list.push(o); });
    for (const mesh of list){
      if (mesh.userData.noOutline) continue;
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      const r = mesh.geometry.boundingSphere ? mesh.geometry.boundingSphere.radius : 0;
      if (r < (minRadius == null ? 0.18 : minRadius)) continue;
      const o = new THREE.Mesh(mesh.geometry, mat);
      o.userData.isOutline = true;
      /* #50: 두께 통일 — 넓은 간격(scale 큰 값)도 최대 1.05로 눌러 얇게 */
      o.scale.setScalar(Math.min(1.05, scale == null ? 1.035 : scale));
      o.castShadow = false;
      o.receiveShadow = false;
      mesh.add(o);
    }
    return root;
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
  /* 로우폴리 각진 덩어리 (바위·광석) */
  ico(r, mat, detail){
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail == null ? 0 : detail), mat);
    m.castShadow = true;
    return m;
  },
  /* 회전체 (물방울·항아리 등) — points: [[반지름, 높이], ...] */
  lathe(points, mat, seg){
    const pts = points.map(p => new THREE.Vector2(p[0], p[1]));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, seg || 18), mat);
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

  /* 절차적 텍스처 (나무껍질·수관·바위·흙길) */
  tex(kind){
    this._tex = this._tex || {};
    if (this._tex[kind]) return this._tex[kind];
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    if (kind === 'bark'){
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 46; i++){
        g.strokeStyle = 'rgba(70,40,20,' + (0.06 + Math.random() * 0.18) + ')';
        g.lineWidth = 1 + Math.random() * 3;
        const x = Math.random() * 128;
        g.beginPath(); g.moveTo(x, 0);
        g.bezierCurveTo(x + 6, 40, x - 6, 80, x + 3, 128); g.stroke();
      }
      for (let i = 0; i < 20; i++){
        g.fillStyle = 'rgba(255,255,255,' + (0.1 + Math.random() * 0.2) + ')';
        g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 5, 1 + Math.random() * 3);
      }
    } else if (kind === 'leaf'){
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 220; i++){
        const x = Math.random() * 128, y = Math.random() * 128, r = 2 + Math.random() * 7;
        g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(40,90,50,0.22)';
        g.beginPath(); g.ellipse(x, y, r, r * 0.6, Math.random() * 3, 0, Math.PI * 2); g.fill();
      }
    } else if (kind === 'rock'){
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 40; i++){
        g.strokeStyle = 'rgba(55,60,80,' + (0.08 + Math.random() * 0.22) + ')';
        g.lineWidth = 1 + Math.random() * 2;
        let x = Math.random() * 128, y = Math.random() * 128;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 4; k++){ x += (Math.random() - 0.5) * 34; y += (Math.random() - 0.5) * 34; g.lineTo(x, y); }
        g.stroke();
      }
      for (let i = 0; i < 60; i++){
        g.fillStyle = 'rgba(255,255,255,' + (0.1 + Math.random() * 0.25) + ')';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 0, 6.3); g.fill();
      }
    } else if (kind === 'brick'){
      /* 벽돌 줄눈 */
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      const bh = 20, bw = 42;
      for (let row = 0; row < 8; row++){
        const y = row * bh;
        const off = (row % 2) * (bw / 2);
        for (let col = -1; col < 5; col++){
          const x = col * bw + off;
          g.fillStyle = row % 2 ? 'rgba(120,70,45,0.10)' : 'rgba(255,236,214,0.18)';
          g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
          g.strokeStyle = 'rgba(70,40,25,0.30)';
          g.lineWidth = 2.4;
          g.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
        }
      }
      for (let i = 0; i < 90; i++){
        g.fillStyle = 'rgba(60,35,20,' + (0.03 + Math.random() * 0.09) + ')';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 0, 6.3); g.fill();
      }
    } else if (kind === 'pine'){
      /* 솔잎 결 (가는 바늘선) */
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 240; i++){
        const x = Math.random() * 128, y = Math.random() * 128;
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
        const len = 6 + Math.random() * 12;
        g.strokeStyle = Math.random() > 0.5 ? 'rgba(20,60,45,0.22)' : 'rgba(255,255,255,0.28)';
        g.lineWidth = 1 + Math.random() * 1.4;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
      }
    } else if (kind === 'palmbark'){
      /* 야자수 둥근 마디 결 */
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 9; row++){
        const y = row * 15 + 4;
        g.strokeStyle = 'rgba(80,50,25,' + (0.16 + Math.random() * 0.14) + ')';
        g.lineWidth = 2 + Math.random() * 2;
        g.beginPath();
        for (let x = 0; x <= 128; x += 8) g.lineTo(x, y + Math.sin(x * 0.16 + row) * 1.8);
        g.stroke();
      }
      for (let i = 0; i < 40; i++){
        g.fillStyle = 'rgba(255,240,210,' + (0.08 + Math.random() * 0.16) + ')';
        g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 6, 1 + Math.random() * 2);
      }
    } else if (kind === 'grain'){
      /* 밀 이삭 결 */
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 130; i++){
        const x = Math.random() * 128, y = Math.random() * 128;
        g.strokeStyle = Math.random() > 0.5 ? 'rgba(190,140,40,0.22)' : 'rgba(255,255,255,0.35)';
        g.lineWidth = 1 + Math.random();
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 5, y + 7 + Math.random() * 9); g.stroke();
      }
      for (let i = 0; i < 60; i++){
        g.fillStyle = 'rgba(120,85,25,' + (0.06 + Math.random() * 0.1) + ')';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2.4, 0, 6.3); g.fill();
      }
    } else if (kind === 'breadcrust'){
      /* 식빵 노릇한 껍질 */
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 260; i++){
        g.fillStyle = Math.random() > 0.5 ? 'rgba(150,90,30,0.14)' : 'rgba(255,240,200,0.22)';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3.2, 0, 6.3); g.fill();
      }
    } else if (kind === 'soil'){
      /* 밭이랑 흙 결 */
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 6; row++){
        const y = row * 22 + 8;
        g.strokeStyle = 'rgba(70,45,25,0.30)';
        g.lineWidth = 5;
        g.beginPath();
        for (let x = 0; x <= 128; x += 10) g.lineTo(x, y + Math.sin(x * 0.1 + row * 1.7) * 2.4);
        g.stroke();
        g.strokeStyle = 'rgba(255,230,190,0.16)'; g.lineWidth = 1.6;
        g.beginPath();
        for (let x = 0; x <= 128; x += 10) g.lineTo(x, y - 4 + Math.sin(x * 0.1 + row * 1.7) * 2.4);
        g.stroke();
      }
      for (let i = 0; i < 200; i++){
        g.fillStyle = Math.random() > 0.6 ? 'rgba(40,25,12,0.22)' : 'rgba(255,235,200,0.14)';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2.6, 0, 6.3); g.fill();
      }
    } else {
      /* 흙길 */
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 400; i++){
        g.fillStyle = Math.random() > 0.5 ? 'rgba(90,70,40,0.18)' : 'rgba(255,255,255,0.25)';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 0, 6.3); g.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    this._tex[kind] = t;
    return t;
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

  /* 9-8차: 교체·염색으로 버려지는 무기 메쉬의 GPU 자원 정리 (재질/지오메트리 누수 방지) */
  disposeTree(root){
    if (!root) return;
    root.traverse(o => {
      if (o.geometry && !o.userData.sharedGeo) { try { o.geometry.dispose(); } catch (e){} }
      if (o.material){
        const arr = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of arr){ if (m && !m.userData.sharedMat){ try { m.dispose(); } catch (e){} } }
      }
    });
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
      /* ?v=41: 원본 emissive 캐시는 최초 1회만, 값이 비어 있으면 0으로 보정 (원색 복귀 보장) */
      if (!m.userData._e) m.userData._e = { c: m.emissive.getHex(), i: m.emissiveIntensity == null ? 0 : m.emissiveIntensity };
      m.emissive.setHex(color || 0xffffff);
      m.emissiveIntensity = intensity == null ? 1 : intensity;
    }
  },
  unflash(mats){
    for (const m of mats){
      if (!m || !m.emissive || !m.userData._e) continue;
      m.emissive.setHex(m.userData._e.c);
      m.emissiveIntensity = m.userData._e.i == null ? 0 : m.userData._e.i;
    }
  }
};
