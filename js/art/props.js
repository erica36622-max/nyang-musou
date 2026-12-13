/* ============================================================
 * 냥이 무쌍 · 월드 소품 (나무·광석·상자·캠프·건물·장벽·마법진)
 * ============================================================ */
window.NH = window.NH || {};

NH.Props = {
  blob(size, opacity){
    if (!this._blobGeo) this._blobGeo = new THREE.CircleGeometry(1, 18);
    if (!this._blobMat) this._blobMat = new THREE.MeshBasicMaterial({ color: 0x0a1a14, transparent: true, opacity: opacity == null ? 0.22 : opacity, depthWrite: false });
    const m = new THREE.Mesh(this._blobGeo, this._blobMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.02;
    m.scale.setScalar(size);
    return m;
  },

  /* ================= 채집: 나무 ================= */
  tree(variant){
    const g = new THREE.Group();
    const barkMat = NH.Parts.clay(variant === 1 ? '#8a5a34' : '#7a4e2e', { roughness: 0.85, metalness: 0.02 });
    const leafCol = variant === 2 ? '#4fd6a8' : variant === 1 ? '#63c98a' : '#6fe0a0';
    const leafMat = NH.Parts.clay(leafCol, { roughness: 0.7, metalness: 0.02 });
    const leafMat2 = NH.Parts.clay(variant === 2 ? '#37b490' : '#4fbf7d', { roughness: 0.72 });

    const trunk = NH.Parts.cyl(0.16, 0.26, 1.0, barkMat, 10);
    trunk.position.y = 0.5; g.add(trunk);
    const root1 = NH.Parts.cone(0.2, 0.3, barkMat, 6);
    root1.position.y = 0.08; root1.rotation.y = 0.6; g.add(root1);

    const top = new THREE.Group();
    top.position.y = 1.0;
    const c1 = NH.Parts.sph(0.52, leafMat, 16); c1.position.set(0, 0.28, 0); c1.scale.set(1, 0.9, 1); top.add(c1);
    const c2 = NH.Parts.sph(0.38, leafMat2, 14); c2.position.set(0.3, 0.05, 0.16); top.add(c2);
    const c3 = NH.Parts.sph(0.34, leafMat2, 14); c3.position.set(-0.3, 0.12, -0.14); top.add(c3);
    const c4 = NH.Parts.sph(0.3, leafMat, 12); c4.position.set(0.04, 0.62, -0.05); top.add(c4);
    if (variant === 2){
      for (let i = 0; i < 5; i++){
        const f = NH.Parts.sph(0.06, NH.Parts.clay('#ffd166', { emissive: '#ffd166', emissiveIntensity: 0.8, roughness: 0.4 }), 6);
        const a = (i / 5) * Math.PI * 2;
        f.position.set(Math.cos(a) * 0.45, 0.15 + Math.sin(a * 2) * 0.35, Math.sin(a) * 0.45);
        top.add(f);
      }
    }
    g.add(top);

    const stump = new THREE.Group();
    const st = NH.Parts.cyl(0.28, 0.3, 0.3, barkMat, 10); st.position.y = 0.15; stump.add(st);
    const cut = NH.Parts.cyl(0.26, 0.26, 0.04, NH.Parts.clay('#c99a6a', { roughness: 0.8 }), 10);
    cut.position.y = 0.31; stump.add(cut);
    stump.visible = false;
    g.add(stump);

    g.add(this.blob(0.75, 0.2));
    g.userData = { type: 'tree', top, stump, trunk, mats: NH.Parts.collectMats(g), maxHits: 3 };
    g.castShadow = true;
    return g;
  },

  /* ================= 채집: 광석 ================= */
  ore(variant){
    const g = new THREE.Group();
    const rockMat = NH.Parts.clay('#6b7490', { roughness: 0.8, metalness: 0.15 });
    const gemCol = variant === 1 ? '#8fb3ff' : variant === 2 ? '#c8a2ff' : '#7df9ff';
    const gemMat = NH.Parts.clay(gemCol, { roughness: 0.25, metalness: 0.25, emissive: gemCol, emissiveIntensity: 0.75 });
    const rock = new THREE.Group();
    const r1 = NH.Parts.sph(0.42, rockMat, 7); r1.position.y = 0.28; r1.scale.set(1.2, 0.8, 1); r1.rotation.y = 0.4; rock.add(r1);
    const r2 = NH.Parts.sph(0.26, rockMat, 6); r2.position.set(0.32, 0.18, 0.18); r2.scale.set(1, 0.8, 1); rock.add(r2);
    const r3 = NH.Parts.sph(0.22, rockMat, 6); r3.position.set(-0.3, 0.14, -0.16); rock.add(r3);
    for (let i = 0; i < 4; i++){
      const cr = NH.Parts.cone(0.09, 0.42, gemMat, 5);
      const a = (i / 4) * Math.PI * 2 + 0.4;
      cr.position.set(Math.cos(a) * 0.24, 0.42, Math.sin(a) * 0.24);
      cr.rotation.z = Math.cos(a) * 0.35; cr.rotation.x = Math.sin(a) * 0.35;
      rock.add(cr);
    }
    g.add(rock);
    const empty = new THREE.Group();
    const e1 = NH.Parts.sph(0.3, NH.Parts.clay('#4a5068', { roughness: 0.9 }), 7);
    e1.position.y = 0.12; e1.scale.set(1.2, 0.4, 1.1); empty.add(e1);
    empty.visible = false;
    g.add(empty);
    g.add(this.blob(0.58, 0.22));
    g.userData = { type: 'ore', top: rock, stump: empty, mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },

  /* ================= 파괴 가능 상자/항아리 ================= */
  chest(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#a9773f', { roughness: 0.8 });
    const dark = NH.Parts.clay('#6b4620', { roughness: 0.85 });
    const gold = NH.Parts.clay('#ffcf5c', { roughness: 0.45, metalness: 0.35 });
    const body = NH.Parts.box(0.62, 0.4, 0.46, wood); body.position.y = 0.22; g.add(body);
    const lid = NH.Parts.box(0.66, 0.14, 0.5, dark); lid.position.y = 0.47; g.add(lid);
    for (const x of [-0.24, 0.24]){
      const band = NH.Parts.box(0.07, 0.44, 0.5, gold); band.position.set(x, 0.26, 0); g.add(band);
    }
    const lock = NH.Parts.box(0.12, 0.14, 0.09, gold); lock.position.set(0, 0.38, 0.25); g.add(lock);
    g.add(this.blob(0.45, 0.22));
    g.userData = { type: 'chest', lid, mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },
  pot(){
    const g = new THREE.Group();
    const clay = NH.Parts.clay('#c98b6b', { roughness: 0.85 });
    const band = NH.Parts.clay('#8a5a44', { roughness: 0.8 });
    const b = NH.Parts.sph(0.32, clay, 14); b.position.y = 0.32; b.scale.set(1, 1.05, 1); g.add(b);
    const neck = NH.Parts.cyl(0.16, 0.22, 0.16, clay, 12); neck.position.y = 0.62; g.add(neck);
    const rim = NH.Parts.torus(0.17, 0.035, band, 14); rim.position.y = 0.69; rim.rotation.x = Math.PI / 2; g.add(rim);
    const stripe = NH.Parts.torus(0.29, 0.03, band, 16); stripe.position.y = 0.3; stripe.rotation.x = Math.PI / 2; g.add(stripe);
    g.add(this.blob(0.35, 0.22));
    g.userData = { type: 'pot', mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },

  /* ================= 캠프 ================= */
  campfire(){
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2;
      const log = NH.Parts.cyl(0.07, 0.09, 0.7, NH.Parts.clay('#6b4620', { roughness: 0.9 }), 6);
      log.position.set(Math.cos(a) * 0.24, 0.16, Math.sin(a) * 0.24);
      log.rotation.z = Math.PI / 2 - 0.35; log.rotation.y = a;
      g.add(log);
    }
    const fireMat = NH.Parts.clay('#ff9a3c', { emissive: '#ff7a1a', emissiveIntensity: 1.6, roughness: 0.4 });
    const f1 = NH.Parts.cone(0.19, 0.55, fireMat, 6); f1.position.y = 0.42; g.add(f1);
    const f2 = NH.Parts.cone(0.12, 0.36, NH.Parts.clay('#ffd166', { emissive: '#ffd166', emissiveIntensity: 1.8 }), 6);
    f2.position.y = 0.5; g.add(f2);
    const glow = NH.Parts.glowSprite('#ff9a3c', 2.6, 0.55); glow.position.y = 0.5; g.add(glow);
    const light = new THREE.PointLight('#ff9a3c', 2.4, 14, 2);
    light.position.set(0, 0.9, 0);
    g.add(light);
    g.userData = { fire: f1, fire2: f2, light, glow, mats: NH.Parts.collectMats(g) };
    return g;
  },
  totem(){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#7b7fa8', { roughness: 0.8 });
    const base = NH.Parts.cyl(0.5, 0.62, 0.24, stone, 8); base.position.y = 0.12; g.add(base);
    const pillar = NH.Parts.cyl(0.2, 0.3, 1.5, stone, 8); pillar.position.y = 0.95; g.add(pillar);
    const band = NH.Parts.torus(0.26, 0.04, NH.Parts.clay('#ffd166', { emissive: '#ffd166', emissiveIntensity: 0.7, metalness: 0.4 }), 16);
    band.position.y = 1.5; band.rotation.x = Math.PI / 2; g.add(band);
    const crystal = NH.Parts.star(0.26, NH.Parts.clay('#7df9ff', { emissive: '#7df9ff', emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.2 }), 0.08);
    crystal.position.y = 1.95; g.add(crystal);
    const glow = NH.Parts.glowSprite('#7df9ff', 2.0, 0.5); glow.position.y = 1.95; g.add(glow);
    g.userData = { crystal, glow, mats: NH.Parts.collectMats(g) };
    return g;
  },
  lantern(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#6b4620', { roughness: 0.9 });
    const post = NH.Parts.cyl(0.06, 0.07, 1.5, wood, 6); post.position.y = 0.75; g.add(post);
    const arm = NH.Parts.box(0.36, 0.05, 0.05, wood); arm.position.set(0.16, 1.5, 0); g.add(arm);
    const lampMat = NH.Parts.clay('#ffe6a8', { emissive: '#ffcf5c', emissiveIntensity: 1.4, roughness: 0.4, transparent: true, opacity: 0.9 });
    const lamp = NH.Parts.box(0.18, 0.24, 0.18, lampMat); lamp.position.set(0.3, 1.36, 0); g.add(lamp);
    const glow = NH.Parts.glowSprite('#ffcf5c', 1.3, 0.5); glow.position.set(0.3, 1.36, 0); g.add(glow);
    g.userData = { lamp, glow, mats: NH.Parts.collectMats(g) };
    return g;
  },
  fence(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#8a6a45', { roughness: 0.88 });
    for (let i = 0; i < 2; i++){
      const p = NH.Parts.box(0.1, 0.9, 0.1, wood); p.position.set(0, 0.45, i * 0.9 - 0.45); g.add(p);
    }
    const rail = NH.Parts.box(0.06, 0.08, 1.0, wood); rail.position.set(0, 0.62, 0); g.add(rail);
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* ================= 장식 ================= */
  rock(size){
    const g = new THREE.Group();
    const m = NH.Parts.clay('#77809c', { roughness: 0.85, metalness: 0.1 });
    const r = NH.Parts.sph(size, m, 6); r.position.y = size * 0.6; r.scale.set(1.2, 0.85, 1); r.rotation.y = Math.random() * 3; g.add(r);
    const r2 = NH.Parts.sph(size * 0.55, m, 6); r2.position.set(size * 0.7, size * 0.35, size * 0.3); g.add(r2);
    g.add(this.blob(size * 1.1, 0.2));
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },
  gravestone(){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#6f7796', { roughness: 0.9 });
    const base = NH.Parts.box(0.6, 0.16, 0.4, stone); base.position.y = 0.08; g.add(base);
    const slab = NH.Parts.box(0.44, 0.75, 0.16, stone); slab.position.y = 0.5; slab.rotation.z = (Math.random() - 0.5) * 0.14; g.add(slab);
    const top = NH.Parts.cyl(0.22, 0.22, 0.16, stone, 10); top.position.y = 0.87; top.rotation.x = Math.PI / 2; g.add(top);
    g.add(this.blob(0.42, 0.2));
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },
  mushroom(size){
    const g = new THREE.Group();
    const capMat = NH.Parts.clay(Math.random() > 0.5 ? '#b98cff' : '#7df9ff', { roughness: 0.6, emissive: '#6b4ea8', emissiveIntensity: 0.25 });
    const stemMat = NH.Parts.clay('#e8dcc8', { roughness: 0.8 });
    const s = NH.Parts.cyl(0.11 * size, 0.16 * size, 0.45 * size, stemMat, 8); s.position.y = 0.22 * size; g.add(s);
    const c = NH.Parts.sph(0.4 * size, capMat, 14); c.position.y = 0.5 * size; c.scale.set(1, 0.5, 1); g.add(c);
    const glow = NH.Parts.glowSprite('#b98cff', 1.2 * size, 0.35); glow.position.y = 0.5 * size; g.add(glow);
    g.add(this.blob(0.34 * size, 0.18));
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },
  pillar(){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#5a5f80', { roughness: 0.85 });
    const base = NH.Parts.box(1.0, 0.3, 1.0, stone); base.position.y = 0.15; g.add(base);
    const col = NH.Parts.cyl(0.34, 0.4, 2.4, stone, 8); col.position.y = 1.5; g.add(col);
    const top = NH.Parts.box(1.0, 0.28, 1.0, stone); top.position.y = 2.84; g.add(top);
    const rune = NH.Parts.star(0.2, NH.Parts.clay('#a794ff', { emissive: '#a794ff', emissiveIntensity: 1.1, roughness: 0.3 }), 0.04);
    rune.position.set(0, 1.9, 0.36); g.add(rune);
    g.userData = { mats: NH.Parts.collectMats(g), rune };
    return g;
  },
  lavaPool(r){
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#ff6a1a', emissive: '#ff4a0a', emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.1,
      transparent: true, opacity: 0.92
    });
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), mat);
    m.rotation.x = -Math.PI / 2; m.position.y = 0.06;
    g.add(m);
    const glow = NH.Parts.glowSprite('#ff6a1a', r * 3.2, 0.4); glow.position.y = 0.3; g.add(glow);
    g.userData = { mats: [mat], glow };
    return g;
  },
  teleportCircle(){
    const g = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const r1 = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.18, 40), ringMat);
    r1.rotation.x = -Math.PI / 2; r1.position.y = 0.05; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.52, 32), ringMat);
    r2.rotation.x = -Math.PI / 2; r2.position.y = 0.055; g.add(r2);
    for (let i = 0; i < 5; i++){
      const rune = NH.Parts.star(0.14, NH.Parts.clay('#9fe8ff', { emissive: '#9fe8ff', emissiveIntensity: 1.4, roughness: 0.3 }), 0.03);
      const a = (i / 5) * Math.PI * 2;
      rune.position.set(Math.cos(a) * 1.35, 0.12, Math.sin(a) * 1.35);
      rune.rotation.x = -Math.PI / 2;
      g.add(rune);
    }
    const glow = NH.Parts.glowSprite('#9fe8ff', 4.0, 0.28); glow.position.y = 0.4; g.add(glow);
    g.userData = { rings: [r1, r2], glow, mats: [ringMat] };
    return g;
  },

  /* ================= 구역 장벽 ================= */
  barrier(width, z, color){
    const g = new THREE.Group();
    const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, 'rgba(255,255,255,0.05)');
    grd.addColorStop(0.5, 'rgba(255,255,255,0.42)');
    grd.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++){ ctx.beginPath(); ctx.moveTo(0, i * 16); ctx.lineTo(128, i * 16 + 8); ctx.stroke(); }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(width / 3, 2);
    const mat = new THREE.MeshBasicMaterial({
      map: tex, color: new THREE.Color(color || '#a794ff'), transparent: true, opacity: 0.42,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, 5, 1, 1), mat);
    plane.position.y = 2.5;
    g.add(plane);
    const postMat = NH.Parts.clay('#4b4f78', { roughness: 0.8 });
    for (const s of [-1, 1]){
      const post = NH.Parts.cyl(0.3, 0.42, 6.0, postMat, 8);
      post.position.set(s * width / 2, 3.0, 0); g.add(post);
      const crystal = NH.Parts.star(0.3, NH.Parts.clay(color || '#a794ff', { emissive: color || '#a794ff', emissiveIntensity: 1.2, roughness: 0.3 }), 0.06);
      crystal.position.set(s * width / 2, 6.2, 0); g.add(crystal);
    }
    g.position.set(0, 0, z);
    g.userData = { mat, tex, plane };
    return g;
  },

  /* ================= 건물 ================= */
  building(id, level){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#8a6a45', { roughness: 0.85 });
    const woodDark = NH.Parts.clay('#6b4f31', { roughness: 0.88 });
    const stone = NH.Parts.clay('#7b839f', { roughness: 0.82 });
    const roofMat = NH.Parts.clay(id === 'altar' ? '#6b5cc4' : '#b45a4a', { roughness: 0.72 });
    const metal = NH.Parts.clay('#8e97b8', { roughness: 0.4, metalness: 0.55 });
    const goldMat = NH.Parts.clay('#ffcf5c', { roughness: 0.4, metalness: 0.4 });

    if (level <= 0){
      /* 빈 터: 점선 표시 */
      const p = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), NH.Parts.clay('#b9b3a6', { roughness: 0.9 }));
      p.rotation.x = -Math.PI / 2; p.position.y = 0.075; p.receiveShadow = true; g.add(p);
      const mk = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.1, 32), new THREE.MeshBasicMaterial({ color: '#7fd6ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
      mk.rotation.x = -Math.PI / 2; mk.position.y = 0.1; g.add(mk);
      const glow = NH.Parts.glowSprite('#7fd6ff', 2.4, 0.25); glow.position.y = 0.4; g.add(glow);
      g.userData = { mats: NH.Parts.collectMats(g), empty: true };
      return g;
    }

    if (id === 'forge'){
      const base = NH.Parts.box(2.0, 0.4, 1.6, stone); base.position.y = 0.2; g.add(base);
      const wall = NH.Parts.box(1.9, 1.3, 1.5, woodDark); wall.position.y = 0.95; g.add(wall);
      const roof = NH.Parts.box(2.2, 0.22, 1.8, roofMat); roof.position.y = 1.72; g.add(roof);
      const chimney = NH.Parts.box(0.4, 1.1, 0.4, stone); chimney.position.set(-0.6, 2.2, -0.3); g.add(chimney);
      const anvil = NH.Parts.box(0.6, 0.2, 0.3, metal); anvil.position.set(0.2, 1.78, 0.1); g.add(anvil);
      const fire = NH.Parts.box(0.5, 0.4, 0.1, NH.Parts.clay('#ff8a3c', { emissive: '#ff7a1a', emissiveIntensity: 1.4 })); fire.position.set(0.2, 1.05, 0.78); g.add(fire);
      const glow = NH.Parts.glowSprite('#ff9a3c', 2.6, 0.5); glow.position.set(0.2, 1.1, 0.6); g.add(glow);
      for (let i = 1; i < level; i++){
        const tool = NH.Parts.box(0.1, 0.5, 0.1, metal);
        tool.position.set(-0.7 + i * 0.34, 0.55, 0.8); tool.rotation.z = 0.2; g.add(tool);
      }
    } else if (id === 'warehouse'){
      const base = NH.Parts.box(2.2, 0.3, 1.9, stone); base.position.y = 0.15; g.add(base);
      const wall = NH.Parts.box(2.0, 1.5, 1.7, wood); wall.position.y = 1.05; g.add(wall);
      const roof = NH.Parts.cone(1.7, 0.9, roofMat, 4); roof.position.y = 2.2; roof.rotation.y = Math.PI / 4; g.add(roof);
      const door = NH.Parts.box(0.6, 0.9, 0.08, woodDark); door.position.set(0, 0.75, 0.88); g.add(door);
      for (let i = 0; i < level; i++){
        const barrel = NH.Parts.cyl(0.2, 0.22, 0.5, woodDark, 10);
        barrel.position.set(-1.3 + i * 0.45, 0.25, 1.05); g.add(barrel);
      }
      const box = NH.Parts.box(0.4, 0.4, 0.4, wood); box.position.set(1.2, 2.0, 0.4); g.add(box);
    } else if (id === 'altar'){
      const base = NH.Parts.cyl(1.5, 1.7, 0.4, stone, 12); base.position.y = 0.2; g.add(base);
      const step = NH.Parts.cyl(1.0, 1.2, 0.3, stone, 12); step.position.y = 0.55; g.add(step);
      const ring = NH.Parts.torus(1.1, 0.07, NH.Parts.clay('#b6a4ff', { emissive: '#b6a4ff', emissiveIntensity: 0.9, roughness: 0.3 }), 24);
      ring.position.y = 0.95; ring.rotation.x = Math.PI / 2; g.add(ring);
      const crystal = NH.Parts.star(0.5, NH.Parts.clay('#c8a2ff', { emissive: '#c8a2ff', emissiveIntensity: 1.3, roughness: 0.2, metalness: 0.2 }), 0.14);
      crystal.position.y = 1.85; g.add(crystal);
      const glow = NH.Parts.glowSprite('#c8a2ff', 3.4, 0.55); glow.position.y = 1.8; g.add(glow);
      for (let i = 0; i < level; i++){
        const rune = NH.Parts.star(0.16, NH.Parts.clay('#ffd166', { emissive: '#ffd166', emissiveIntensity: 1.2, roughness: 0.3 }), 0.03);
        const a = (i / Math.max(1, level)) * Math.PI * 2;
        rune.position.set(Math.cos(a) * 1.25, 0.6, Math.sin(a) * 1.25);
        g.add(rune);
      }
    }
    g.add(this.blob(1.5, 0.22));
    g.userData = { mats: NH.Parts.collectMats(g), level, building: id };
    return g;
  },

  flowers(count, area){
    const geo = new THREE.SphereGeometry(0.035, 5, 4);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.02, vertexColors: false });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const cols = ['#ffd166', '#ff9ec0', '#c8a2ff', '#7df9ff', '#fff3c4'];
    for (let i = 0; i < count; i++){
      const x = (Math.random() - 0.5) * area, z = (Math.random() - 0.5) * area;
      dummy.position.set(x, 0.06 + Math.random() * 0.04, z);
      dummy.scale.setScalar(0.7 + Math.random() * 1.1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, new THREE.Color(cols[Math.floor(Math.random() * cols.length)]));
    }
    inst.instanceColor.needsUpdate = true;
    return inst;
  },

  /* 잔디 (InstancedMesh) */
  grass(count, area, zoneFn){
    const geo = new THREE.ConeGeometry(0.055, 0.34, 4);
    geo.translate(0, 0.17, 0);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02, vertexColors: false });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const dummy = new THREE.Object3D();
    const colors = ['#7fe0a8', '#6fd09a', '#5fc48e', '#8fe8b8', '#63d6c0', '#a794ff', '#8f7ad6'];
    for (let i = 0; i < count; i++){
      const x = (Math.random() - 0.5) * area, z = (Math.random() - 0.5) * area;
      dummy.position.set(x, 0, z);
      dummy.rotation.y = Math.random() * Math.PI;
      const s = 0.6 + Math.random() * 0.9;
      dummy.scale.set(s, s * (0.7 + Math.random() * 0.7), s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      const zi = zoneFn ? zoneFn(z) : 0;
      const col = colors[Math.min(colors.length - 1, zi * 2 + (Math.random() > 0.5 ? 0 : 1))];
      inst.setColorAt(i, new THREE.Color(col));
    }
    inst.instanceColor.needsUpdate = true;
    inst.receiveShadow = false;
    inst.castShadow = false;
    return inst;
  }
};
