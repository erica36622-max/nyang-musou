/* ============================================================
 * 냥이 무쌍 · 월드 소품 (나무·광석·상자·캠프·건물·장벽·마법진)
 * 카툰 인디 3D 스타일 · 로우폴리 + 검은 외곽선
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

  /* ================= 채집: 나무 (층층 수관 + 퍼진 뿌리) ================= */
  tree(variant){
    const g = new THREE.Group();
    const barkMat = NH.Parts.clay(variant === 1 ? '#8a5a34' : '#7a4e2e', { map: NH.Parts.tex('bark') });
    const leafMat = NH.Parts.clay(variant === 2 ? '#4fd6a8' : variant === 1 ? '#63c98a' : '#6fe0a0', { map: NH.Parts.tex('leaf'), roughness: 0.8 });
    const leafDark = NH.Parts.clay(variant === 2 ? '#2f9c7c' : variant === 1 ? '#4aa86e' : '#3f9b62', { map: NH.Parts.tex('leaf'), roughness: 0.85 });
    const leafLight = NH.Parts.clay(variant === 2 ? '#7ff0c8' : '#96f0b8', { map: NH.Parts.tex('leaf'), roughness: 0.72 });

    /* --- 성장 파츠(Grow): 줄기 + 수관 / 밑동 파츠(Base): 그루터기 --- */
    const grow = new THREE.Group();
    g.add(grow);
    /* --- 줄기 + 퍼진 뿌리 --- */
    const trunkG = new THREE.Group();
    const flare = NH.Parts.cone(0.42, 0.34, barkMat, 7);
    flare.position.y = 0.17; trunkG.add(flare);
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const rt = NH.Parts.cone(0.12, 0.48, barkMat, 5);
      rt.position.set(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3);
      rt.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      trunkG.add(rt);
    }
    const t1 = NH.Parts.cyl(0.15, 0.24, 0.72, barkMat, 8);
    t1.position.y = 0.5; trunkG.add(t1);
    const t2 = NH.Parts.cyl(0.1, 0.15, 0.46, barkMat, 8);
    t2.position.set(0.04, 1.0, 0); t2.rotation.z = -0.08; trunkG.add(t2);
    grow.add(trunkG);

    /* --- 수관: 층층이 겹친 다각형 원뿔 (Low-Poly) --- */
    const top = new THREE.Group(); top.position.y = 1.1;
    const layers = [
      { r: 0.7, h: 0.54, y: 0.16, m: leafDark, ry: 0.3 },
      { r: 0.56, h: 0.5, y: 0.48, m: leafMat, ry: -0.25 },
      { r: 0.41, h: 0.46, y: 0.76, m: leafMat, ry: 0.55 },
      { r: 0.25, h: 0.36, y: 1.0, m: leafLight, ry: -0.4 }
    ];
    for (const L of layers){
      const c = NH.Parts.cone(L.r, L.h, L.m, 7);
      c.position.y = L.y; c.rotation.y = L.ry; c.scale.z = 0.94;
      top.add(c);
    }
    /* 잎 뭉치(가장자리 튀어나온 잎) */
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const b = NH.Parts.box(0.3, 0.07, 0.11, i % 2 ? leafMat : leafDark);
      b.position.set(Math.cos(a) * 0.48, 0.36 + (i % 3) * 0.17, Math.sin(a) * 0.48);
      b.rotation.set(0, -a, -0.3 + (i % 2) * 0.28);
      top.add(b);
    }
    if (variant === 2){
      for (let i = 0; i < 5; i++){
        const f = NH.Parts.sph(0.06, NH.Parts.clay('#ffd166', { emissive: '#ffd166', emissiveIntensity: 0.9, roughness: 0.4 }), 6);
        const a = (i / 5) * Math.PI * 2;
        f.position.set(Math.cos(a) * 0.5, 0.16 + Math.sin(a * 2) * 0.36, Math.sin(a) * 0.5);
        top.add(f);
      }
    }
    grow.add(top);

    /* --- 밑동(Base): 그루터기 (성장 중일 때만 표시) --- */
    const base = new THREE.Group();
    const st = NH.Parts.cyl(0.3, 0.34, 0.3, barkMat, 9); st.position.y = 0.15; base.add(st);
    const cut = NH.Parts.cyl(0.27, 0.27, 0.05, NH.Parts.clay('#c99a6a', { roughness: 0.8 }), 9);
    cut.position.y = 0.31; base.add(cut);
    const ring1 = NH.Parts.torus(0.19, 0.012, NH.Parts.clay('#a87d4e', { roughness: 0.9 }), 12);
    ring1.position.y = 0.34; ring1.rotation.x = Math.PI / 2; base.add(ring1);
    /* 새싹 (재생 초반 연두색) */
    const sprout = new THREE.Group();
    const sp1 = NH.Parts.box(0.05, 0.2, 0.03, NH.Parts.clay('#8FE388', { emissive: '#4CAF50', emissiveIntensity: 0.12, roughness: 0.7 }));
    sp1.position.set(0.02, 0.12, 0); sp1.rotation.z = 0.28; sprout.add(sp1);
    const sp2 = NH.Parts.box(0.04, 0.14, 0.03, NH.Parts.clay('#B6F09C', { roughness: 0.7 }));
    sp2.position.set(-0.04, 0.09, 0.02); sp2.rotation.z = -0.42; sprout.add(sp2);
    sprout.position.y = 0.3;
    base.add(sprout);
    base.visible = false;
    g.add(base);

    g.add(this.blob(0.8, 0.2));
    /* 카툰 외곽선 (큰 파츠만) */
    NH.Parts.addOutline(top, 0.38, 1.05);
    NH.Parts.addOutline(trunkG, 0.34, 1.04);
    g.userData = { type: 'tree', base, grow, top, stump: base, sprout, fruits: [], trunk: t1, mats: NH.Parts.collectMats(g), maxHits: 3 };
    g.castShadow = true;
    return g;
  },

  /* ================= 채집: 사과나무 (수관 위 빨간 사과) ================= */
  appleTree(variant){
    const g = this.tree(variant);
    g.userData.type = 'apple';
    const top = g.userData.top;
    const apples = [];
    const appleGeo = new THREE.SphereGeometry(0.12, 10, 8);
    const appleMat = NH.Parts.clay('#E53935', { roughness: 0.35, emissive: '#7f1010', emissiveIntensity: 0.18 });
    const stemGeo = new THREE.CylinderGeometry(0.012, 0.014, 0.07, 4);
    const stemMat = NH.Parts.clay('#6D4C41', { roughness: 0.9 });
    const leafGeo = new THREE.SphereGeometry(0.05, 5, 4);
    const leafMat = NH.Parts.clay('#4CAF50', { roughness: 0.7 });
    const spots = [[0.34, 0.42, 0.28], [-0.36, 0.3, 0.22], [0.08, 0.62, -0.3], [-0.2, 0.5, -0.32], [0.42, 0.18, -0.08]];
    for (const sp of spots){
      const a = new THREE.Group();
      a.position.set(sp[0], sp[1], sp[2]);
      const b = new THREE.Mesh(appleGeo, appleMat);
      b.scale.set(1, 0.92, 1); b.castShadow = true; a.add(b);
      const st = new THREE.Mesh(stemGeo, stemMat); st.position.y = 0.12; a.add(st);
      const lf = new THREE.Mesh(leafGeo, leafMat); lf.position.set(0.045, 0.14, 0); lf.scale.set(1.4, 0.3, 0.8); lf.rotation.z = -0.4; a.add(lf);
      top.add(a);
      apples.push(a);
    }
    g.userData.apples = apples;
    g.userData.fruits = apples;
    return g;
  },

  /* ================= 채집: 소나무 (뾰족한 2단 원뿔 잎 · 2구역 절벽) ================= */
  pineTree(variant){
    const g = new THREE.Group();
    const barkMat = NH.Parts.clay(variant === 1 ? '#5b3d24' : '#6b4a2c', { map: NH.Parts.tex('bark'), roughness: 0.88 });
    const needle = NH.Parts.clay(variant === 1 ? '#2f7d63' : '#2c7a52', { map: NH.Parts.tex('pine'), roughness: 0.82 });
    const needle2 = NH.Parts.clay(variant === 1 ? '#3f9d7c' : '#3d9463', { map: NH.Parts.tex('pine'), roughness: 0.78 });
    const needleLight = NH.Parts.clay('#5fbc84', { map: NH.Parts.tex('pine'), roughness: 0.72 });

    const grow = new THREE.Group();
    g.add(grow);

    /* --- 곧은 줄기 + 퍼진 뿌리 --- */
    const trunkG = new THREE.Group();
    const flare = NH.Parts.cone(0.34, 0.36, barkMat, 7); flare.position.y = 0.18; trunkG.add(flare);
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.9;
      const rt = NH.Parts.cone(0.1, 0.4, barkMat, 5);
      rt.position.set(Math.cos(a) * 0.26, 0.16, Math.sin(a) * 0.26);
      rt.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      trunkG.add(rt);
    }
    const t1 = NH.Parts.cyl(0.13, 0.19, 1.5, barkMat, 8); t1.position.y = 0.95; trunkG.add(t1);
    const t2 = NH.Parts.cyl(0.09, 0.13, 0.7, barkMat, 8); t2.position.set(0.02, 1.9, 0); t2.rotation.z = -0.05; trunkG.add(t2);
    /* 가지 밑동 3개 */
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const br = NH.Parts.cyl(0.03, 0.055, 0.5, barkMat, 5);
      br.position.set(Math.cos(a) * 0.24, 1.35 + i * 0.28, Math.sin(a) * 0.24);
      br.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
      trunkG.add(br);
    }
    grow.add(trunkG);

    /* --- 2단 원뿔 잎 (위로 갈수록 좁아지는 뾰족한 층) --- */
    const top = new THREE.Group(); top.position.y = 1.25;
    const tiers = [
      { r: 0.92, h: 1.05, y: 0.42, m: needle },
      { r: 0.68, h: 0.92, y: 1.02, m: needle2 },
      { r: 0.42, h: 0.78, y: 1.6, m: needleLight }
    ];
    tiers.forEach((L, i) => {
      const c = NH.Parts.cone(L.r, L.h, L.m, 7);
      c.position.y = L.y; c.rotation.y = i * 0.5; c.scale.z = 0.95;
      top.add(c);
      /* 잎 층 사이 삐죽 솔잎 */
      for (let k = 0; k < 7; k++){
        const a = (k / 7) * Math.PI * 2 + i * 0.4;
        const n = NH.Parts.cone(0.07, 0.36, k % 2 ? L.m : needle2, 4);
        n.position.set(Math.cos(a) * L.r * 0.86, L.y - 0.12, Math.sin(a) * L.r * 0.86);
        n.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15);
        top.add(n);
      }
    });
    const tip = NH.Parts.cone(0.12, 0.42, needleLight, 5); tip.position.y = 2.06; top.add(tip);
    grow.add(top);

    /* --- 밑동: 그루터기 + 떨어진 솔잎 --- */
    const base = new THREE.Group();
    const st = NH.Parts.cyl(0.28, 0.32, 0.26, barkMat, 9); st.position.y = 0.13; base.add(st);
    const cut = NH.Parts.cyl(0.25, 0.25, 0.05, NH.Parts.clay('#c99a6a', { roughness: 0.8 }), 9);
    cut.position.y = 0.28; base.add(cut);
    for (let i = 0; i < 5; i++){
      const a = Math.random() * Math.PI * 2, r = 0.35 + Math.random() * 0.4;
      const nd = NH.Parts.box(0.03, 0.02, 0.22, needle2);
      nd.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r);
      nd.rotation.y = a; base.add(nd);
    }
    base.visible = false;
    g.add(base);

    g.add(this.blob(0.8, 0.22));
    NH.Parts.addOutline(top, 0.36, 1.05);
    NH.Parts.addOutline(trunkG, 0.3, 1.04);
    g.userData = { type: 'pine', base, grow, top, stump: base, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 4 };
    return g;
  },

  /* ================= 채집: 야자수 (휘어진 기둥 + 코코넛) ================= */
  palmTree(variant){
    const g = new THREE.Group();
    const barkMat = NH.Parts.clay(variant === 1 ? '#a67f4a' : '#9a7442', { map: NH.Parts.tex('palmbark'), roughness: 0.9 });
    const leafMat = NH.Parts.clay(variant === 1 ? '#43b071' : '#4fbf7d', { map: NH.Parts.tex('leaf'), roughness: 0.75 });
    const leafDark = NH.Parts.clay('#3a9463', { map: NH.Parts.tex('leaf'), roughness: 0.8 });

    const grow = new THREE.Group();
    g.add(grow);

    /* --- 휘어진 기둥 (5마디, 옆으로 기움) --- */
    const trunk = new THREE.Group();
    const flare = NH.Parts.cyl(0.26, 0.36, 0.2, barkMat, 9); flare.position.y = 0.1; trunk.add(flare);
    let prev = trunk;
    const lean = variant === 1 ? -0.1 : 0.09;
    for (let i = 0; i < 6; i++){
      const seg = new THREE.Group();
      seg.position.set(i === 0 ? 0 : lean * 0.55, i === 0 ? 0.18 : 0.58, i === 0 ? 0 : lean * 0.16);
      const r = 0.19 - i * 0.014;
      const tr = NH.Parts.cyl(r - 0.015, r + 0.02, 0.6, barkMat, 8);
      tr.position.y = 0.3;
      /* 마디 테두리 */
      const kn = NH.Parts.torus(r + 0.01, 0.018, NH.Parts.clay('#7d5a32', { roughness: 0.9 }), 10);
      kn.position.y = 0.02; kn.rotation.x = Math.PI / 2;
      seg.add(tr); seg.add(kn);
      seg.rotation.z = -lean * 0.5;
      prev.add(seg);
      prev = seg;
    }
    grow.add(trunk);

    /* --- 잎 (7장 부챗살) --- */
    const top = new THREE.Group();
    top.position.set(lean * 3.1, 3.55, lean * 0.9);
    for (let i = 0; i < 7; i++){
      const a = (i / 7) * Math.PI * 2;
      const dir = new THREE.Group(); dir.rotation.y = a;
      const blade = NH.Parts.box(1.35, 0.06, 0.4, i % 2 ? leafMat : leafDark);
      blade.position.set(0.68, Math.sin(i) * 0.04, 0); blade.rotation.z = -0.28;
      dir.add(blade);
      const mid = NH.Parts.box(0.9, 0.04, 0.2, leafMat);
      mid.position.set(0.9, 0.05, 0); mid.rotation.z = -0.18; dir.add(mid);
      const tipc = NH.Parts.cone(0.13, 0.42, leafMat, 4);
      tipc.position.set(1.42, -0.1, 0); tipc.rotation.z = Math.PI / 2 + 0.42; dir.add(tipc);
      top.add(dir);
    }
    /* 코코넛 2~3개 (열매 파츠) */
    const coconuts = [];
    const cocoMat = NH.Parts.clay('#7a4b28', { roughness: 0.85, map: NH.Parts.tex('palmbark') });
    const cocoPos = [[0.18, -0.18, 0.14], [-0.2, -0.22, -0.06], [0.02, -0.26, -0.22]];
    const nCoco = variant === 1 ? 2 : 3;
    for (let i = 0; i < nCoco; i++){
      const cg = new THREE.Group();
      cg.position.set(cocoPos[i][0], cocoPos[i][1], cocoPos[i][2]);
      const c = NH.Parts.sph(0.15, cocoMat, 9);
      c.scale.set(1, 1.05, 1); cg.add(c);
      for (let k = 0; k < 3; k++){
        const dot = NH.Parts.sph(0.028, NH.Parts.clay('#3e2416', { roughness: 0.7 }), 6);
        const aa = (k / 3) * Math.PI * 2;
        dot.position.set(Math.cos(aa) * 0.07, 0.02, 0.11); cg.add(dot);
      }
      const tuft = NH.Parts.cone(0.04, 0.12, NH.Parts.clay('#b08b5a', { roughness: 0.8 }), 4);
      tuft.position.y = 0.16; cg.add(tuft);
      top.add(cg);
      coconuts.push(cg);
    }
    grow.add(top);

    /* --- 밑동: 모래 더미 + 잘린 기둥 --- */
    const base = new THREE.Group();
    const mound = NH.Parts.cyl(0.42, 0.5, 0.12, NH.Parts.clay('#E8CFA0', { map: NH.Parts.tex('soil'), roughness: 0.95 }), 10);
    mound.position.y = 0.06; base.add(mound);
    const stub = NH.Parts.cyl(0.17, 0.2, 0.24, barkMat, 8); stub.position.y = 0.18; base.add(stub);
    const cut = NH.Parts.cyl(0.15, 0.15, 0.04, NH.Parts.clay('#d8b98c', { roughness: 0.85 }), 8);
    cut.position.y = 0.3; base.add(cut);
    base.visible = false;
    g.add(base);

    g.add(this.blob(0.85, 0.22));
    NH.Parts.addOutline(top, 0.3, 1.05);
    NH.Parts.addOutline(trunk, 0.28, 1.04);
    g.userData = { type: 'palm', base, grow, top, stump: base, fruits: coconuts, mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },

  /* ============================================================
   * 9-3차: 특색 나무 공통 골격 (줄기 + 퍼진 뿌리 + 그루터기/새싹)
   *  - 나무마다 수관(top)만 갈아 끼워 8종 고유 실루엣을 만든다
   * ============================================================ */
  _treeScaffold(o){
    const g = new THREE.Group();
    const barkMat = NH.Parts.clay(o.bark, { map: NH.Parts.tex(o.tex || 'bark'), roughness: o.rough == null ? 0.86 : o.rough });
    const grow = new THREE.Group(); g.add(grow);
    const trunkG = new THREE.Group(); grow.add(trunkG);
    const r0 = o.r0 || 0.2;
    /* 밑동 플레어 + 뿌리 */
    const flare = NH.Parts.cone(r0 * 1.9, r0 * 1.7, barkMat, 7);
    flare.position.y = r0 * 0.85; trunkG.add(flare);
    const roots = o.roots == null ? 4 : o.roots;
    for (let i = 0; i < roots; i++){
      const a = (i / roots) * Math.PI * 2 + 0.6;
      const rt = NH.Parts.cone(r0 * 0.55, r0 * 2.2, barkMat, 5);
      rt.position.set(Math.cos(a) * r0 * 1.5, r0 * 0.9, Math.sin(a) * r0 * 1.5);
      rt.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      trunkG.add(rt);
    }
    /* 줄기 마디 (위로 갈수록 가늘게) */
    const segs = o.segs || 2;
    const h = o.h || 1.5;
    let y = r0 * 1.2;
    let prev = trunkG;
    for (let i = 0; i < segs; i++){
      const k = i / segs;
      const rt = r0 * (1 - k * 0.45), rb = r0 * (1 - (k + 1) * 0.45);
      const sh = h / segs;
      const t = NH.Parts.cyl(rt, rb, sh, barkMat, 8);
      t.position.y = sh / 2; t.castShadow = true;
      const seg = new THREE.Group();
      seg.position.y = i === 0 ? y : sh;
      seg.rotation.z = (o.lean || 0) * (i ? 0.7 : 0.3);
      seg.add(t);
      prev.add(seg); prev = seg;
      if (i === 0 && o.t1 !== false) prev.userData.t1 = t;
    }
    /* 가지 */
    const branches = o.branches || 0;
    for (let i = 0; i < branches; i++){
      const a = (i / branches) * Math.PI * 2 + 0.8;
      const br = NH.Parts.cyl(r0 * 0.22, r0 * 0.4, h * 0.5, barkMat, 5);
      br.position.set(Math.cos(a) * r0 * 1.1, h * (0.55 + i * 0.12), Math.sin(a) * r0 * 1.1);
      br.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
      trunkG.add(br);
    }
    /* 그루터기(재생 중 표시) */
    const base = new THREE.Group();
    const st = NH.Parts.cyl(r0 * 1.1, r0 * 1.25, 0.3, barkMat, 9); st.position.y = 0.15; base.add(st);
    const cut = NH.Parts.cyl(r0 * 0.95, r0 * 0.95, 0.05, NH.Parts.clay(o.cut || '#C99A6A', { roughness: 0.8 }), 9);
    cut.position.y = 0.31; base.add(cut);
    const ring1 = NH.Parts.torus(r0 * 0.68, 0.012, NH.Parts.clay('#A87D4E', { roughness: 0.9 }), 12);
    ring1.position.y = 0.34; ring1.rotation.x = Math.PI / 2; base.add(ring1);
    const sprout = new THREE.Group();
    const sp1 = NH.Parts.box(0.05, 0.2, 0.03, NH.Parts.clay(o.sprout || '#8FE388', { emissive: '#4CAF50', emissiveIntensity: 0.12, roughness: 0.7 }));
    sp1.position.set(0.02, 0.12, 0); sp1.rotation.z = 0.28; sprout.add(sp1);
    const sp2 = NH.Parts.box(0.04, 0.14, 0.03, NH.Parts.clay(o.sprout || '#B6F09C', { roughness: 0.7 }));
    sp2.position.set(-0.04, 0.09, 0.02); sp2.rotation.z = -0.42; sprout.add(sp2);
    sprout.position.y = 0.3; base.add(sprout);
    base.visible = false; g.add(base);
    g.add(this.blob(o.blob || 0.85, 0.21));
    return { g, grow, trunkG, base, sprout, barkMat, topY: h + r0 * 0.9 };
  },

  /* ================= 채집: 참나무 (마을 — 둥근 구름 수관 + 도토리) ================= */
  oakTree(variant){
    const S = this._treeScaffold({ bark: variant === 1 ? '#7a4e2e' : '#8a5a34', r0: 0.24, h: 1.9, segs: 3, lean: 0.06, branches: 3, cut: '#C9A271' });
    const g = S.g, grow = S.grow;
    const leafA = NH.Parts.clay('#4FB86A', { map: NH.Parts.tex('leaf'), roughness: 0.82 });
    const leafB = NH.Parts.clay('#63C98A', { map: NH.Parts.tex('leaf'), roughness: 0.78 });
    const leafC = NH.Parts.clay('#8FE3A6', { map: NH.Parts.tex('leaf'), roughness: 0.74 });
    const top = new THREE.Group(); top.position.y = S.topY + 0.28;
    /* 둥글게 뭉친 잎 덩어리 — 원뿔이 아닌 구름형 실루엣 */
    const puffs = [
      [0, 0.38, 0, 1.05, leafA], [0.78, 0.24, 0.22, 0.74, leafB], [-0.74, 0.26, 0.12, 0.76, leafB],
      [0.06, 0.3, -0.72, 0.74, leafB], [0.02, 0.88, 0.08, 0.66, leafC]
    ];
    for (const p of puffs){
      const s = NH.Parts.sph(p[3], p[4], 11);
      s.position.set(p[0], p[1], p[2]); s.scale.set(1.05, 0.82, 1.0);
      top.add(s);
    }
    /* 도토리 4개 */
    const acornMat = NH.Parts.clay('#B4652F', { roughness: 0.6 });
    const capMat = NH.Parts.clay('#6B4423', { roughness: 0.85 });
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const ac = new THREE.Group();
      ac.position.set(Math.cos(a) * 0.62, 0.06 + (i % 2) * 0.14, Math.sin(a) * 0.62);
      const body = NH.Parts.sph(0.075, acornMat, 8); body.scale.set(1, 1.25, 1); ac.add(body);
      const cap = NH.Parts.sph(0.07, capMat, 8); cap.scale.set(1.1, 0.55, 1.1); cap.position.y = 0.07; ac.add(cap);
      top.add(ac);
    }
    grow.add(top);
    NH.Parts.addOutline(top, 0.6, 1.05);
    NH.Parts.addOutline(S.trunkG, 0.3, 1.04);
    g.userData = { type: 'oak', base: S.base, grow, top, stump: S.base, sprout: S.sprout, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },

  /* ================= 채집: 솜사탕 벚꽃나무 (1구역 — 분홍 구름꽃) ================= */
  cherryTree(variant){
    const S = this._treeScaffold({ bark: variant === 1 ? '#9C6B7E' : '#A9758B', r0: 0.22, h: 1.75, segs: 3, lean: -0.07, branches: 3, cut: '#F3C9DA', sprout: '#FFC7E2', blob: 0.85 });
    const g = S.g, grow = S.grow;
    const pinkA = NH.Parts.clay('#FF8FC4', { roughness: 0.7, emissive: '#FF5FA8', emissiveIntensity: 0.16 });
    const pinkB = NH.Parts.clay('#FFB6D9', { roughness: 0.68 });
    const pinkC = NH.Parts.clay('#FFD9EC', { roughness: 0.66, emissive: '#FFC2DE', emissiveIntensity: 0.12 });
    const top = new THREE.Group(); top.position.y = S.topY - 0.05;
    /* 솜사탕처럼 부푼 꽃 덩어리 — 크고 작은 구 9개 */
    const puffs = [
      [0, 0.36, 0, 0.98, pinkA], [0.68, 0.2, 0.2, 0.72, pinkB], [-0.66, 0.24, 0.12, 0.74, pinkB],
      [0.02, 0.24, -0.68, 0.7, pinkB], [0.04, 0.86, 0.04, 0.74, pinkB], [0.02, 1.06, -0.02, 0.42, pinkC]
    ];
    for (const p of puffs){
      const s = NH.Parts.sph(p[3], p[4], 10);
      s.position.set(p[0], p[1], p[2]); s.scale.set(1.06, 0.92, 1.02);
      top.add(s);
    }
    /* 떠 있는 꽃잎 5장 */
    const petalMat = NH.Parts.clay('#FFFFFF', { roughness: 0.5, emissive: '#FFD9EC', emissiveIntensity: 0.3 });
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2;
      const pe = NH.Parts.box(0.1, 0.02, 0.06, petalMat);
      pe.position.set(Math.cos(a) * 0.85, 0.28 + Math.sin(i * 2) * 0.3, Math.sin(a) * 0.85);
      pe.rotation.set(0.3, -a, 0.4);
      top.add(pe);
    }
    const glow = NH.Parts.glowSprite('#FFC2DE', 1.6, 0.22); glow.position.y = 0.4; top.add(glow);
    grow.add(top);
    NH.Parts.addOutline(top, 0.6, 1.05);
    NH.Parts.addOutline(S.trunkG, 0.28, 1.04);
    g.userData = { type: 'cherry', base: S.base, grow, top, stump: S.base, sprout: S.sprout, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },

  /* ================= 채집: 달빛 버드나무 (2구역 — 늘어진 잎커튼 + 달빛) ================= */
  willowTree(variant){
    const S = this._treeScaffold({ bark: variant === 1 ? '#55616E' : '#5F6B78', r0: 0.22, h: 2.1, segs: 3, lean: 0.05, branches: 4, cut: '#CFE3DC', sprout: '#B7EBD8', rough: 0.9 });
    const g = S.g, grow = S.grow;
    const strandA = NH.Parts.clay('#5FC9AE', { roughness: 0.7, emissive: '#2DD4BF', emissiveIntensity: 0.18 });
    const strandB = NH.Parts.clay('#8FDFC4', { roughness: 0.66, emissive: '#4FD1C5', emissiveIntensity: 0.16 });
    const strandC = NH.Parts.clay('#B9EEDB', { roughness: 0.62, emissive: '#8FD6C0', emissiveIntensity: 0.18 });
    const top = new THREE.Group(); top.position.y = S.topY - 0.05;
    /* 수관: 위쪽 잎 무리 */
    const crown = [[0, 0.34, 0, 0.46], [0.34, 0.26, 0.1, 0.32], [-0.32, 0.26, 0.08, 0.32], [0.02, 0.28, -0.34, 0.3]];
    crown.forEach((c, i) => {
      const sp = NH.Parts.sph(c[3], i === 0 ? strandB : strandA, 9);
      sp.position.set(c[0], c[1], c[2]); sp.scale.set(1.15, 0.8, 1.1);
      top.add(sp);
    });
    /* 아래로 늘어진 잎커튼: 수관 가장자리에서 방사형으로 늘어뜨린다 */
    for (let ring = 0; ring < 2; ring++){
      const n = ring === 0 ? 7 : 6;
      const rr = ring === 0 ? 0.34 : 0.52;
      const baseLen = ring === 0 ? 0.95 : 1.25;
      for (let i = 0; i < n; i++){
        const a = (i / n) * Math.PI * 2 + ring * 0.45;
        const len = baseLen + ((i * 7) % 4) * 0.14;
        const mat = (i + ring) % 3 === 0 ? strandA : (i + ring) % 3 === 1 ? strandB : strandC;
        const pivot = new THREE.Group();
        pivot.rotation.y = a;
        const strip = NH.Parts.box(0.16, len, 0.022, mat);
        strip.position.set(rr, -len * 0.45 + (i % 3) * 0.1, 0);
        strip.rotation.z = 0.26 + (i % 3) * 0.08;
        pivot.add(strip);
        const tip = NH.Parts.sph(0.07, strandC, 6);
        tip.position.set(rr + len * 0.28, -len * 0.92 + (i % 3) * 0.1, 0);
        tip.scale.set(1.2, 0.8, 0.75);
        pivot.add(tip);
        top.add(pivot);
      }
    }
    /* 달빛 구슬 */
    const moonMat = NH.Parts.clay('#EAF7FF', { roughness: 0.3, emissive: '#BFE8D8', emissiveIntensity: 0.9 });
    for (let i = 0; i < 2; i++){
      const a = (i / 2) * Math.PI * 2 + 0.6;
      const m = NH.Parts.sph(0.05, moonMat, 7);
      m.position.set(Math.cos(a) * 0.5, -0.3 + i * 0.12, Math.sin(a) * 0.5);
      top.add(m);
    }
    const glow = NH.Parts.glowSprite('#8FD6C0', 2.0, 0.24); glow.position.y = 0.1; top.add(glow);
    grow.add(top);
    NH.Parts.addOutline(top, 0.18, 1.07);
    NH.Parts.addOutline(S.trunkG, 0.28, 1.04);
    g.userData = { type: 'willow', base: S.base, grow, top, stump: S.base, sprout: S.sprout, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 4 };
    return g;
  },

  /* ================= 채집: 화석 소나무 (3구역 — 돌층 수관 + 화석 뼈) ================= */
  fossilTree(variant){
    const S = this._treeScaffold({ bark: variant === 1 ? '#5F5B54' : '#6E6A63', r0: 0.26, h: 1.95, segs: 3, lean: 0.04, branches: 3, cut: '#C9BFA4', sprout: '#C9E7B6', rough: 0.95 });
    const g = S.g, grow = S.grow;
    const rockA = NH.Parts.clay('#8C8578', { map: NH.Parts.tex('rock'), roughness: 0.95 });
    const rockB = NH.Parts.clay('#A39B8B', { map: NH.Parts.tex('rock'), roughness: 0.92 });
    const rockC = NH.Parts.clay('#C4BBA6', { roughness: 0.9 });
    const top = new THREE.Group(); top.position.y = S.topY - 0.15;
    /* 돌판 4단 (원뿔 대신 납작한 원반을 층층이) */
    const tiers = [[1.02, 0.34, 0.05, rockA], [0.82, 0.32, 0.46, rockB], [0.6, 0.3, 0.86, rockB], [0.38, 0.28, 1.22, rockC], [0.18, 0.3, 1.54, rockC]];
    for (const t of tiers){
      const disc = NH.Parts.cyl(t[0], t[0] * 1.08, t[1], t[3], 6);
      disc.position.y = t[2]; disc.rotation.y = t[2] * 2;
      top.add(disc);
    }
    /* 화석 뼈 갈비 */
    const boneMat = NH.Parts.clay('#EFE6D2', { roughness: 0.8 });
    for (let i = 0; i < 3; i++){
      const rib = NH.Parts.torus(0.24 - i * 0.04, 0.03, boneMat, 10);
      rib.position.set(0, 0.55 + i * 0.3, 0.52 - i * 0.14);
      rib.rotation.set(Math.PI / 2, 0, 0);
      rib.scale.set(1, 0.55, 1);
      top.add(rib);
    }
    /* 나선 화석 (암모나이트) */
    const spiral = NH.Parts.torus(0.13, 0.028, boneMat, 8);
    spiral.position.set(0.34, 0.34, 0.62); spiral.rotation.set(0.3, 0.4, 0);
    top.add(spiral);
    /* 결정 광맥 */
    const qMat = NH.Parts.clay('#DCE9FF', { roughness: 0.2, emissive: '#BFD7FF', emissiveIntensity: 0.6 });
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const c = NH.Parts.cone(0.06, 0.2, qMat, 5);
      c.position.set(Math.cos(a) * 0.5, 0.42 + (i % 2) * 0.16, Math.sin(a) * 0.5);
      c.rotation.z = Math.cos(a) * 0.5; c.rotation.x = Math.sin(a) * 0.5;
      top.add(c);
    }
    grow.add(top);
    NH.Parts.addOutline(top, 0.26, 1.05);
    NH.Parts.addOutline(S.trunkG, 0.28, 1.04);
    g.userData = { type: 'fossil', base: S.base, grow, top, stump: S.base, sprout: S.sprout, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 4 };
    return g;
  },

  /* ================= 채집: 불꽃 단풍나무 (4구역 — 불티 나는 붉은 잎) ================= */
  mapleTree(variant){
    const S = this._treeScaffold({ bark: '#3B2B2B', r0: 0.24, h: 1.95, segs: 3, lean: -0.05, branches: 3, cut: '#8A4B2A', sprout: '#FFD166', rough: 0.92, blob: 0.95 });
    const g = S.g, grow = S.grow;
    const fireA = NH.Parts.clay('#FF6B35', { roughness: 0.55, emissive: '#FF4500', emissiveIntensity: 0.5 });
    const fireB = NH.Parts.clay('#FF9F1C', { roughness: 0.5, emissive: '#FF6B35', emissiveIntensity: 0.45 });
    const fireC = NH.Parts.clay('#FFD166', { roughness: 0.45, emissive: '#FF9F1C', emissiveIntensity: 0.6 });
    const top = new THREE.Group(); top.position.y = S.topY - 0.1;
    /* 단풍잎 = 납작한 5각 조각을 겹쳐 불꽃 수관 */
    const leaf = (r, mat, y, a, tilt) => {
      const lf = NH.Parts.cone(r, r * 0.55, mat, 5);
      lf.rotation.set(Math.PI / 2 + tilt, a, 0);
      lf.position.set(Math.cos(a) * (0.28 + r * 0.6), y, Math.sin(a) * (0.28 + r * 0.6));
      lf.scale.z = 0.4;
      return lf;
    };
    for (let i = 0; i < 9; i++){
      const a = (i / 9) * Math.PI * 2;
      const y = 0.1 + (i % 4) * 0.2;
      top.add(leaf(0.19 + (i % 3) * 0.045, i % 3 === 0 ? fireA : i % 3 === 1 ? fireB : fireC, y, a, 0.34));
    }
    const core = NH.Parts.sph(0.34, fireA, 10); core.position.y = 0.42; core.scale.set(1.15, 0.8, 1.1); top.add(core);
    /* 불티 */
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const em = NH.Parts.sph(0.04, fireC, 6);
      em.position.set(Math.cos(a) * 0.66, 0.3 + Math.sin(i * 2) * 0.32, Math.sin(a) * 0.66);
      top.add(em);
    }
    const glow = NH.Parts.glowSprite('#FF9F1C', 2.2, 0.3); glow.position.y = 0.35; top.add(glow);
    grow.add(top);
    NH.Parts.addOutline(top, 0.24, 1.06);
    NH.Parts.addOutline(S.trunkG, 0.28, 1.04);
    g.userData = { type: 'maple', base: S.base, grow, top, stump: S.base, sprout: S.sprout, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },

  /* ================= 채집: 서리 전나무 (5구역 — 눈 덮인 원뿔 + 고드름) ================= */
  frostTree(variant){
    const S = this._treeScaffold({ bark: variant === 1 ? '#6C7F95' : '#7A8FA6', r0: 0.21, h: 1.95, segs: 3, lean: 0, branches: 2, cut: '#E8F6FF', sprout: '#CFE9F7', rough: 0.88 });
    const g = S.g, grow = S.grow;
    const snow = NH.Parts.clay('#F8FCFF', { roughness: 0.7, emissive: '#E8F6FF', emissiveIntensity: 0.12 });
    const frostA = NH.Parts.clay('#B7DEF0', { map: NH.Parts.tex('pine'), roughness: 0.72 });
    const frostB = NH.Parts.clay('#8EC9DE', { map: NH.Parts.tex('pine'), roughness: 0.76 });
    const frostC = NH.Parts.clay('#EAF7FF', { map: NH.Parts.tex('pine'), roughness: 0.66 });
    const ice = NH.Parts.clay('#BAE6FD', { roughness: 0.16, transparent: true, opacity: 0.86, emissive: '#93C5FD', emissiveIntensity: 0.35 });
    const top = new THREE.Group(); top.position.y = S.topY - 0.3;
    const tiers = [[0.94, 1.0, 0.4, frostB], [0.7, 0.9, 0.98, frostA], [0.46, 0.8, 1.54, frostC]];
    tiers.forEach((L, i) => {
      const c = NH.Parts.cone(L[0], L[1], L[3], 7);
      c.position.y = L[2]; c.rotation.y = i * 0.5;
      top.add(c);
      /* 층 위 눈 */
      const cap = NH.Parts.cone(L[0] * 0.78, L[1] * 0.42, snow, 7);
      cap.position.y = L[2] + L[1] * 0.3; cap.rotation.y = i * 0.5 + 0.4;
      top.add(cap);
      /* 층 아래 고드름 */
      for (let k = 0; k < 4; k++){
        const a = (k / 4) * Math.PI * 2 + i * 0.5;
        const ic = NH.Parts.cone(0.045, 0.28 + (k % 3) * 0.1, ice, 4);
        ic.position.set(Math.cos(a) * L[0] * 0.62, L[2] - L[1] * 0.46, Math.sin(a) * L[0] * 0.62);
        ic.rotation.x = Math.PI; ic.rotation.z = Math.cos(a) * 0.12;
        top.add(ic);
      }
    });
    const tip = NH.Parts.cone(0.14, 0.46, snow, 5); tip.position.y = 2.16; top.add(tip);
    const glow = NH.Parts.glowSprite('#BAE6FD', 1.6, 0.2); glow.position.y = 0.8; top.add(glow);
    grow.add(top);
    NH.Parts.addOutline(top, 0.3, 1.05);
    NH.Parts.addOutline(S.trunkG, 0.28, 1.04);
    g.userData = { type: 'frost', base: S.base, grow, top, stump: S.base, sprout: S.sprout, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 4 };
    return g;
  },

  /* ================= 채집: 별빛 고목 (6구역 — 뒤틀린 고목 + 금빛 별잎) ================= */
  starTree(variant){
    const S = this._treeScaffold({ bark: '#2B2140', r0: 0.3, h: 1.85, segs: 3, lean: 0.1, branches: 4, cut: '#4B3A6B', sprout: '#FFD166', rough: 0.94, blob: 1.05 });
    const g = S.g, grow = S.grow;
    /* 뒤틀린 가지 3개 (고목 느낌) */
    const tw = NH.Parts.clay('#2B2140', { map: NH.Parts.tex('bark'), roughness: 0.94 });
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const br = NH.Parts.cyl(0.045, 0.13, 0.75, tw, 6);
      br.position.set(Math.cos(a) * 0.34, S.topY - 0.4, Math.sin(a) * 0.34);
      br.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      grow.add(br);
    }
    const goldA = NH.Parts.clay('#FFD166', { roughness: 0.4, emissive: '#FFB703', emissiveIntensity: 0.7 });
    const goldB = NH.Parts.clay('#FFE9A8', { roughness: 0.35, emissive: '#FFD166', emissiveIntensity: 0.8 });
    const violet = NH.Parts.clay('#8B5CF6', { roughness: 0.5, emissive: '#6D28D9', emissiveIntensity: 0.4 });
    const top = new THREE.Group(); top.position.y = S.topY - 0.2;
    /* 별 모양 잎 = 납작한 5각 조각 */
    for (let i = 0; i < 8; i++){
      const a = (i / 8) * Math.PI * 2;
      const rr = 0.26 + (i % 3) * 0.2;
      const st = NH.Parts.cone(0.24 + (i % 2) * 0.07, 0.09, i % 2 ? goldA : goldB, 5);
      st.position.set(Math.cos(a) * rr, 0.12 + (i % 4) * 0.17, Math.sin(a) * rr);
      st.rotation.set(Math.PI / 2, a, 0.2);
      st.scale.z = 0.55;
      top.add(st);
    }
    /* 떠 있는 별 5개 */
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2 + 0.7;
      const s = NH.Parts.cone(0.08, 0.17, goldB, 4);
      s.position.set(Math.cos(a) * 0.62, 0.4 + (i % 3) * 0.2, Math.sin(a) * 0.62);
      s.rotation.set(0.3, a, 0.3);
      top.add(s);
    }
    /* 보랏빛 별가루 */
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2;
      const d = NH.Parts.sph(0.032, violet, 5);
      d.position.set(Math.cos(a) * 0.7, 0.2 + Math.sin(i * 2) * 0.4, Math.sin(a) * 0.7);
      top.add(d);
    }
    const glow = NH.Parts.glowSprite('#FFD166', 2.6, 0.34); glow.position.y = 0.3; top.add(glow);
    grow.add(top);
    NH.Parts.addOutline(top, 0.2, 1.06);
    NH.Parts.addOutline(S.trunkG, 0.3, 1.04);
    g.userData = { type: 'star', base: S.base, grow, top, stump: S.base, sprout: S.sprout, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 5 };
    return g;
  },

  /* ================= 채집: 베리 덤불 ================= */
  berryBush(variant){
    const g = new THREE.Group();
    const leafA = NH.Parts.clay(variant === 1 ? '#3f9463' : '#4aa86e', { map: NH.Parts.tex('leaf'), roughness: 0.8 });
    const leafB = NH.Parts.clay('#2f7c50', { map: NH.Parts.tex('leaf'), roughness: 0.85 });
    const grow = new THREE.Group();
    g.add(grow);
    const b1 = NH.Parts.sph(0.42, leafA, 12); b1.position.set(0, 0.4, 0); b1.scale.set(1.1, 0.86, 1.05); grow.add(b1);
    const b2 = NH.Parts.sph(0.3, leafB, 10); b2.position.set(0.34, 0.3, 0.1); grow.add(b2);
    const b3 = NH.Parts.sph(0.27, leafB, 10); b3.position.set(-0.3, 0.28, -0.12); grow.add(b3);
    const top = new THREE.Group(); top.position.y = 0.46; grow.add(top);
    const berries = [];
    const bMat = NH.Parts.clay('#E11D48', { roughness: 0.3, emissive: '#7f1030', emissiveIntensity: 0.22 });
    const bGeo = new THREE.SphereGeometry(0.065, 8, 6);
    for (let i = 0; i < 7; i++){
      const a = (i / 7) * Math.PI * 2 + 0.5;
      const bg = new THREE.Group();
      bg.position.set(Math.cos(a) * 0.33, 0.04 + (i % 3) * 0.16, Math.sin(a) * 0.31);
      const bb = new THREE.Mesh(bGeo, bMat); bb.castShadow = true; bg.add(bb);
      const shiny = NH.Parts.sph(0.016, NH.Parts.clay('#ffffff', { roughness: 0.2 }), 5);
      shiny.position.set(0.022, 0.022, 0.05); bg.add(shiny);
      top.add(bg);
      berries.push(bg);
    }
    const base = new THREE.Group();
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2;
      const tw = NH.Parts.cyl(0.022, 0.035, 0.28, NH.Parts.clay('#6b4a2c', { roughness: 0.9 }), 5);
      tw.position.set(Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1);
      tw.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
      base.add(tw);
    }
    base.visible = false;
    g.add(base);
    g.add(this.blob(0.42, 0.18));
    NH.Parts.addOutline(grow, 0.24, 1.05);
    g.userData = { type: 'berry', base, grow, top, stump: base, fruits: berries, mats: NH.Parts.collectMats(g), maxHits: 2 };
    return g;
  },

  /* ================= 채집: 바위 (돌 자원) ================= */
  boulder(variant){
    const g = new THREE.Group();
    const rockMat = NH.Parts.clay(variant === 1 ? '#8b93ab' : '#7c8399', { map: NH.Parts.tex('rock'), roughness: 0.9 });
    const rockMat2 = NH.Parts.clay('#697085', { map: NH.Parts.tex('rock'), roughness: 0.92 });
    const grow = new THREE.Group();
    g.add(grow);
    const r1 = NH.Parts.ico(0.44, rockMat, 0); r1.position.y = 0.32; r1.scale.set(1.1, 0.88, 1); r1.rotation.set(0.15, 0.6, 0.08); grow.add(r1);
    const r2 = NH.Parts.ico(0.3, rockMat2, 0); r2.position.set(0.4, 0.2, 0.24); r2.rotation.y = 1.2; grow.add(r2);
    const r3 = NH.Parts.ico(0.24, rockMat2, 0); r3.position.set(-0.4, 0.16, -0.18); r3.rotation.y = 2.4; grow.add(r3);
    const r4 = NH.Parts.ico(0.14, rockMat, 0); r4.position.set(0.08, 0.1, -0.42); grow.add(r4);
    /* 이끼 */
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const moss = NH.Parts.sph(0.11, NH.Parts.clay('#4c8a5a', { map: NH.Parts.tex('leaf'), roughness: 0.85 }), 7);
      moss.position.set(Math.cos(a) * 0.3, 0.14, Math.sin(a) * 0.3);
      moss.scale.set(1, 0.45, 1); grow.add(moss);
    }
    const base = new THREE.Group();
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.7;
      const d = NH.Parts.ico(0.1 + Math.random() * 0.07, rockMat2, 0);
      d.position.set(Math.cos(a) * (0.3 + Math.random() * 0.3), 0.06, Math.sin(a) * (0.3 + Math.random() * 0.3));
      d.scale.set(1.2, 0.5, 1.1); base.add(d);
    }
    base.visible = false;
    g.add(base);
    g.add(this.blob(0.62, 0.22));
    NH.Parts.addOutline(grow, 0.28, 1.05);
    g.userData = { type: 'rock', base, grow, top: grow, stump: base, fruits: [], mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },

  /* ================= 채집: 광석 (암석 클러스터 + 각진 크리스탈 광맥) ================= */
  ore(variant){
    const g = new THREE.Group();
    const rockMat = NH.Parts.clay('#6b7490', { map: NH.Parts.tex('rock'), roughness: 0.85 });
    const rockMat2 = NH.Parts.clay('#565f7c', { map: NH.Parts.tex('rock'), roughness: 0.9 });
    const gemCol = variant === 1 ? '#8fb3ff' : variant === 2 ? '#c8a2ff' : '#7df9ff';
    const gemMat = NH.Parts.clay(gemCol, { roughness: 0.22, metalness: 0.2, emissive: gemCol, emissiveIntensity: 0.85 });
    const gemDeep = NH.Parts.clay(gemCol, { roughness: 0.3, emissive: gemCol, emissiveIntensity: 0.45 });

    const rock = new THREE.Group();
    const grow = new THREE.Group();
    grow.add(rock);
    g.add(grow);
    /* 크기가 다른 바위 3개가 맞물린 클러스터 */
    const r1 = NH.Parts.ico(0.46, rockMat, 0); r1.position.y = 0.3; r1.scale.set(1.15, 0.82, 1.0); r1.rotation.set(0.2, 0.5, 0.1); rock.add(r1);
    const r2 = NH.Parts.ico(0.3, rockMat2, 0); r2.position.set(0.42, 0.2, 0.22); r2.scale.set(1, 0.8, 1.1); r2.rotation.y = 0.9; rock.add(r2);
    const r3 = NH.Parts.ico(0.24, rockMat2, 0); r3.position.set(-0.42, 0.16, -0.2); r3.scale.set(1.1, 0.85, 1); r3.rotation.y = 2.1; rock.add(r3);
    const r4 = NH.Parts.ico(0.18, rockMat, 0); r4.position.set(0.1, 0.12, -0.42); rock.add(r4);
    /* 튀어나온 각진 크리스탈 광맥 — growthProgress 0.85 이상에서 팝업 */
    const crystals = new THREE.Group();
    rock.add(crystals);
    const cr = [
      { x: 0.02, y: 0.52, z: 0.14, s: 1.0, rz: 0.1, rx: 0.12 },
      { x: 0.26, y: 0.42, z: -0.06, s: 0.72, rz: -0.5, rx: 0.2 },
      { x: -0.22, y: 0.4, z: 0.16, s: 0.66, rz: 0.55, rx: -0.15 },
      { x: 0.12, y: 0.34, z: -0.34, s: 0.5, rz: 0.15, rx: -0.55 }
    ];
    for (const c of cr){
      const cry = NH.Parts.cyl(0.02, 0.11 * c.s, 0.44 * c.s, gemMat, 5);
      cry.position.set(c.x, c.y, c.z);
      cry.rotation.set(c.rx, 0.4, c.rz);
      crystals.add(cry);
      const cap = NH.Parts.cone(0.11 * c.s, 0.14 * c.s, gemMat, 5);
      cap.position.set(c.x, c.y + 0.29 * c.s, c.z);
      cap.rotation.set(c.rx, 0.4, c.rz);
      crystals.add(cap);
    }
    /* 광맥 결 (바위 표면에 박힌 작은 결정) */
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.6;
      const shard = NH.Parts.ico(0.075, gemDeep, 0);
      shard.position.set(Math.cos(a) * 0.34, 0.24 + (i % 2) * 0.1, Math.sin(a) * 0.32);
      shard.rotation.set(Math.random(), Math.random(), Math.random());
      crystals.add(shard);
    }
    const glow = NH.Parts.glowSprite(gemCol, 1.5, 0.35);
    glow.position.set(0, 0.55, 0);
    grow.add(glow);

    const empty = new THREE.Group();
    const e1 = NH.Parts.ico(0.32, NH.Parts.clay('#4a5068', { roughness: 0.9 }), 0);
    e1.position.y = 0.13; e1.scale.set(1.2, 0.42, 1.1); empty.add(e1);
    const e2 = NH.Parts.ico(0.16, NH.Parts.clay('#414962', { roughness: 0.9 }), 0);
    e2.position.set(0.38, 0.1, 0.2); empty.add(e2);
    empty.visible = false;
    g.add(empty);

    g.add(this.blob(0.62, 0.22));
    NH.Parts.addOutline(rock, 0.3, 1.05);
    g.userData = { type: 'ore', base: empty, grow, top: grow, stump: empty, crystals, glow, gemCol, mats: NH.Parts.collectMats(g), maxHits: 3 };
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
    NH.Parts.addOutline(g, 0.2, 1.05);
    g.userData = { type: 'chest', lid, mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },
  pot(){
    const g = new THREE.Group();
    const clayM = NH.Parts.clay('#c98b6b', { roughness: 0.85 });
    const band = NH.Parts.clay('#8a5a44', { roughness: 0.8 });
    const b = NH.Parts.sph(0.32, clayM, 14); b.position.y = 0.32; b.scale.set(1, 1.05, 1); g.add(b);
    const neck = NH.Parts.cyl(0.16, 0.22, 0.16, clayM, 12); neck.position.y = 0.62; g.add(neck);
    const rim = NH.Parts.torus(0.17, 0.035, band, 14); rim.position.y = 0.69; rim.rotation.x = Math.PI / 2; g.add(rim);
    const stripe = NH.Parts.torus(0.29, 0.03, band, 16); stripe.position.y = 0.3; stripe.rotation.x = Math.PI / 2; g.add(stripe);
    g.add(this.blob(0.35, 0.22));
    NH.Parts.addOutline(g, 0.22, 1.05);
    g.userData = { type: 'pot', mats: NH.Parts.collectMats(g), maxHits: 3 };
    return g;
  },

  /* ================= 캠프 (모닥불은 9-4차 신형 사용) ================= */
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
    NH.Parts.addOutline(g, 0.3, 1.04);
    g.userData = { crystal, glow, mats: NH.Parts.collectMats(g) };
    return g;
  },
  lantern(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#6b4620', { roughness: 0.9 });
    /* 11차 D: 이쑤시개 같은 가둥 → 굵기·받춴대 보강, 등불을 키우고 틀을 넓힘 */
    const foot = NH.Parts.cyl(0.17, 0.20, 0.12, wood, 10); foot.position.y = 0.06; g.add(foot);
    const post = NH.Parts.cyl(0.085, 0.105, 1.5, wood, 7); post.position.y = 0.75; g.add(post);
    const arm = NH.Parts.box(0.42, 0.07, 0.07, wood); arm.position.set(0.18, 1.5, 0); g.add(arm);
    const brace = NH.Parts.box(0.26, 0.05, 0.05, wood); brace.position.set(0.12, 1.38, 0); brace.rotation.z = 0.78; g.add(brace);
    const hook = NH.Parts.cyl(0.025, 0.025, 0.16, wood, 4); hook.position.set(0.34, 1.41, 0); g.add(hook);
    const lampMat = NH.Parts.clay('#ffe6a8', { emissive: '#ffcf5c', emissiveIntensity: 1.4, roughness: 0.4, transparent: true, opacity: 0.92 });
    const lamp = NH.Parts.box(0.23, 0.30, 0.23, lampMat); lamp.position.set(0.34, 1.24, 0); g.add(lamp);
    /* 등 뚜껑 */
    const cap = NH.Parts.cone(0.20, 0.14, wood, 6); cap.position.set(0.34, 1.44, 0); g.add(cap);
    const cage = NH.Parts.torus(0.175, 0.018, wood, 10); cage.position.set(0.34, 1.40, 0); cage.rotation.x = Math.PI / 2; g.add(cage);
    const cage2 = NH.Parts.torus(0.175, 0.018, wood, 10); cage2.position.set(0.34, 1.08, 0); cage2.rotation.x = Math.PI / 2; g.add(cage2);
    const glow = NH.Parts.glowSprite('#ffcf5c', 1.35, 0.42); glow.position.set(0.34, 1.24, 0); g.add(glow);
    g.userData = { lamp, glow, mats: NH.Parts.collectMats(g) };
    return g;
  },
  fence(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#8a6a45', { roughness: 0.88 });
    /* 11차 D: 이쑤시개 말벅 → 기둥·가로대 모두 굵기 보강 */
    for (let i = 0; i < 2; i++){
      const p = NH.Parts.box(0.15, 0.98, 0.15, wood); p.position.set(0, 0.49, i * 0.9 - 0.45); g.add(p);
      const cap = NH.Parts.cone(0.12, 0.17, wood, 4); cap.position.set(0, 1.03, i * 0.9 - 0.45); cap.rotation.y = Math.PI / 4; g.add(cap);
    }
    const rail = NH.Parts.box(0.08, 0.12, 1.0, wood); rail.position.set(0, 0.68, 0); g.add(rail);
    const rail2 = NH.Parts.box(0.07, 0.10, 1.0, wood); rail2.position.set(0, 0.36, 0); g.add(rail2);
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* 마을을 감싸는 목재 울타리 (도로 양쪽은 비움) */
  campFence(radius, gaps){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#8a6a45', { roughness: 0.88 });
    const wood2 = NH.Parts.clay('#6f5334', { roughness: 0.9 });
    const N = 44;
    const postGeo = new THREE.CylinderGeometry(0.10, 0.12, 1.05, 6);
    const capGeo = new THREE.ConeGeometry(0.12, 0.17, 4);
    const railGeo = new THREE.BoxGeometry(0.075, 0.11, 1);
    const posts = new THREE.InstancedMesh(postGeo, wood, N + 8);
    const caps = new THREE.InstancedMesh(capGeo, wood2, N + 8);
    const rails = new THREE.InstancedMesh(railGeo, wood2, N * 2 + 8);
    posts.castShadow = true; rails.castShadow = true;
    const d = new THREE.Object3D();
    let pi = 0, ri = 0;
    const step = (Math.PI * 2) / N;
    const segLen = 2 * radius * Math.sin(step / 2);
    const inGap = (a) => {
      for (const gp of (gaps || [])){
        let dd = Math.abs(((a - gp) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
        if (dd < 0.24) return true;
      }
      return false;
    };
    for (let i = 0; i < N; i++){
      const a = i * step;
      if (inGap(a)) continue;
      const x = Math.cos(a) * radius, z = Math.sin(a) * radius;
      const tall = Math.abs(Math.sin(a)) < 0.08 ? 1.35 : 1;   /* 도로 쪽 기둥은 조금 더 큼 */
      d.position.set(x, 0.5 * tall, z);
      d.rotation.set(0, -a, 0);
      d.scale.set(1, tall, 1);
      d.updateMatrix(); posts.setMatrixAt(pi, d.matrix);
      d.position.set(x, 1.0 * tall + 0.05, z);
      d.updateMatrix(); caps.setMatrixAt(pi, d.matrix);
      pi++;
      /* 다음 기둥과 이어지는 가로대 */
      const a2 = (i + 1) * step;
      if (!inGap(a2)){
        const x2 = Math.cos(a2) * radius, z2 = Math.sin(a2) * radius;
        for (const h of [0.68, 0.34]){
          d.position.set((x + x2) / 2, h * tall, (z + z2) / 2);
          d.rotation.set(0, -a - step / 2, 0);
          d.scale.set(1, 1, segLen * 0.98);
          d.updateMatrix(); rails.setMatrixAt(ri++, d.matrix);
        }
      }
    }
    posts.count = pi; caps.count = pi; rails.count = ri;
    posts.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    rails.instanceMatrix.needsUpdate = true;
    g.add(posts); g.add(caps); g.add(rails);
    g.userData = { posts, caps, rails };
    return g;
  },

  /* 장작더미 */
  woodpile(){
    const g = new THREE.Group();
    const bark = NH.Parts.clay('#7a5230', { roughness: 0.9 });
    const cut = NH.Parts.clay('#c9a173', { roughness: 0.85 });
    for (let row = 0; row < 2; row++){
      for (let i = 0; i < 3 - row; i++){
        const log = NH.Parts.cyl(0.11, 0.11, 0.62, bark, 7);
        log.position.set(-0.24 + i * 0.24 + row * 0.12, 0.12 + row * 0.2, 0);
        log.rotation.z = Math.PI / 2; log.rotation.y = 0.1;
        g.add(log);
        const face = NH.Parts.cyl(0.1, 0.1, 0.03, cut, 7);
        face.position.set(log.position.x - 0.32, log.position.y, 0);
        face.rotation.z = Math.PI / 2;
        g.add(face);
      }
    }
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },
  crate(size){
    const g = new THREE.Group();
    const s = size || 0.4;
    const wood = NH.Parts.clay('#b07d43', { roughness: 0.85 });
    const dark = NH.Parts.clay('#7b5330', { roughness: 0.9 });
    const b = NH.Parts.box(s, s, s, wood); b.position.y = s / 2; g.add(b);
    for (const ax of ['x', 'z']){
      for (const sg of [-1, 1]){
        const strip = NH.Parts.box(ax === 'x' ? s * 1.02 : 0.05, 0.05, ax === 'x' ? 0.05 : s * 1.02, dark);
        strip.position.set(ax === 'x' ? 0 : sg * s * 0.51, s / 2, ax === 'x' ? sg * s * 0.51 : 0);
        g.add(strip);
      }
    }
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },
  barrel(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#a9773f', { roughness: 0.85 });
    const iron = NH.Parts.clay('#6b6f85', { roughness: 0.5, metalness: 0.5 });
    const b = NH.Parts.cyl(0.24, 0.21, 0.48, wood, 12); b.position.y = 0.24; g.add(b);
    const mid = NH.Parts.cyl(0.27, 0.27, 0.12, wood, 12); mid.position.y = 0.24; g.add(mid);
    for (const y of [0.1, 0.38]){
      const band = NH.Parts.torus(0.245, 0.022, iron, 14);
      band.position.y = y; band.rotation.x = Math.PI / 2; g.add(band);
    }
    const top = NH.Parts.cyl(0.22, 0.22, 0.03, NH.Parts.clay('#8a6238', { roughness: 0.9 }), 12);
    top.position.y = 0.49; g.add(top);
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* ================= 장식 ================= */
  rock(size){
    const g = new THREE.Group();
    const m = NH.Parts.clay('#77809c', { map: NH.Parts.tex('rock'), roughness: 0.9 });
    const m2 = NH.Parts.clay('#646d88', { map: NH.Parts.tex('rock'), roughness: 0.92 });
    const r = NH.Parts.ico(size, m, 0);
    r.position.y = size * 0.55; r.scale.set(1.18, 0.8, 1); r.rotation.set(0.15, Math.random() * 3, 0.1); g.add(r);
    const r2 = NH.Parts.ico(size * 0.58, m2, 0);
    r2.position.set(size * 0.62, size * 0.3, size * 0.25);
    r2.scale.set(1, 0.8, 1.1); r2.rotation.y = 1.2; g.add(r2);
    const r3 = NH.Parts.ico(size * 0.4, m, 0);
    r3.position.set(-size * 0.55, size * 0.22, -size * 0.2);
    r3.rotation.y = 2.4; g.add(r3);
    g.add(this.blob(size * 1.15, 0.2));
    NH.Parts.addOutline(g, size * 0.5, 1.05);
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },
  gravestone(){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#6f7796', { roughness: 0.9 });
    const moss = NH.Parts.clay('#4f7a5c', { roughness: 0.95 });
    const base = NH.Parts.box(0.6, 0.16, 0.4, stone); base.position.y = 0.08; g.add(base);
    const slab = NH.Parts.box(0.44, 0.75, 0.16, stone); slab.position.y = 0.5; slab.rotation.z = (Math.random() - 0.5) * 0.14; g.add(slab);
    const top = NH.Parts.cyl(0.22, 0.22, 0.16, stone, 10); top.position.y = 0.87; top.rotation.x = Math.PI / 2; g.add(top);
    const m = NH.Parts.box(0.3, 0.12, 0.04, moss); m.position.set(0, 0.22, 0.09); g.add(m);
    g.add(this.blob(0.42, 0.2));
    NH.Parts.addOutline(g, 0.25, 1.05);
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
    NH.Parts.addOutline(g, 0.4, 1.03);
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
    /* 식은 용암 테두리 */
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2;
      const c = NH.Parts.ico(r * 0.16, NH.Parts.clay('#3a2b30', { roughness: 0.95, emissive: '#ff3a00', emissiveIntensity: 0.25 }), 0);
      c.position.set(Math.cos(a) * r * 0.98, 0.08, Math.sin(a) * r * 0.98);
      c.scale.set(1, 0.45, 1);
      g.add(c);
    }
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
    grd.addColorStop(0, 'rgba(255,255,255,0.12)');
    grd.addColorStop(0.5, 'rgba(255,255,255,0.62)');
    grd.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++){ ctx.beginPath(); ctx.moveTo(0, i * 16); ctx.lineTo(128, i * 16 + 8); ctx.stroke(); }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(width / 3, 2);
    const mat = new THREE.MeshBasicMaterial({
      map: tex, color: new THREE.Color(color || '#a794ff'), transparent: true, opacity: 0.62,
      side: THREE.DoubleSide, depthWrite: false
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
    const lv = level || 0;
    if (id === 'forge') this._forge(g, lv);
    else if (id === 'warehouse') this._shop(g, lv);
    else this._portal(g, lv);
    g.add(this.blob(1.7, 0.2));
    g.userData = { mats: NH.Parts.collectMats(g), level: lv, building: id };
    return g;
  },

  /* --- 대장간: 고양이 귀 슬레이트 지붕 · 석조 아치 화덕 · 모루/망치 (11차 배치 B, redesign_2_buildings.png) --- */
  _forge(g, lv){
    const T = NH.V33Tex;
    const wood = NH.Parts.clay('#9A6647', { roughness: 0.86 });
    const woodDark = NH.Parts.clay('#6F4518', { roughness: 0.9 });
    const stone = NH.Parts.clay('#B9B2A5', { roughness: 0.86 });
    const stoneDark = NH.Parts.clay('#8E877C', { roughness: 0.88 });
    const roofMat = NH.Parts.clay('#5D6577', { roughness: 0.78 });
    const roofDark = NH.Parts.clay('#454C5C', { roughness: 0.8 });
    const plaster = NH.Parts.clay('#F3E6CE', { roughness: 0.9 });
    const brick = NH.Parts.clay('#C98F63', { roughness: 0.88 });
    const metal = NH.Parts.clay('#9AA3B4', { roughness: 0.36, metalness: 0.55 });
    const iron = NH.Parts.clay('#5A6076', { roughness: 0.5, metalness: 0.45 });
    const coralIn = NH.Parts.clay('#E58A6E', { roughness: 0.8 });
    const emberMat = NH.Parts.clay('#FFB24D', { emissive: '#FF7A18', emissiveIntensity: 1.7, roughness: 0.5 });
    /* 심리스 텍스처 + bump */
    if (T){
      T.apply(stone, 'stone', { rx: 2, ry: 1.4, bumpScale: 0.16 });
      T.apply(stoneDark, 'stone', { rx: 1.4, ry: 1.0, tint: '#C8C2B6', bumpScale: 0.15 });
      T.apply(roofMat, 'roof', { rx: 2.4, ry: 1.6, gray: true, tint: '#6E7789', sat: 0.55, bumpScale: 0.18 });
      T.apply(roofDark, 'roof', { rx: 1.4, ry: 1.0, gray: true, tint: '#525A6C', sat: 0.55, bumpScale: 0.16 });
      T.apply(wood, 'wood', { rx: 1.6, ry: 1.2, tint: '#E7CDB4', bumpScale: 0.14 });
      T.apply(woodDark, 'wood', { rx: 1.2, ry: 1.0, tint: '#B08A68', bumpScale: 0.14 });
      T.apply(plaster, 'stucco', { rx: 1.6, ry: 1.1, tint: '#FFF6E4', bumpScale: 0.13 });
      T.apply(brick, 'stone', { rx: 1.2, ry: 1.6, tint: '#F2C39C', bumpScale: 0.14 });
    }

    /* 기단 */
    const base = NH.Parts.box(2.7, 0.30, 2.15, stone); base.position.y = 0.15; g.add(base);
    const step = NH.Parts.box(1.9, 0.16, 0.7, stoneDark); step.position.set(0, 0.08, 1.25); g.add(step);
    /* 뒤·옆 벽 (크림 회벽 + 목재 프레임) */
    const back = NH.Parts.box(2.4, 1.34, 0.18, plaster); back.position.set(0, 1.02, -0.9); g.add(back);
    for (const sx of [-1, 1]){
      const beam = NH.Parts.box(0.13, 1.36, 0.22, woodDark);
      beam.position.set(sx * 1.10, 1.02, -0.9); g.add(beam);
      const side = NH.Parts.box(0.18, 1.16, 1.5, woodDark);
      side.position.set(sx * 1.18, 0.94, -0.16); g.add(side);
    }
    const beamH = NH.Parts.box(2.4, 0.13, 0.22, woodDark); beamH.position.set(0, 1.62, -0.9); g.add(beamH);

    /* 큰 석조 아치 입구 (따뜻한 화덕 빛) */
    const archOuter = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.15, 8, 18, Math.PI), stone);
    archOuter.position.set(-0.12, 1.30, 0.02); archOuter.castShadow = true; g.add(archOuter);
    for (const s of [-1, 1]){
      const jamb = NH.Parts.box(0.30, 1.30, 0.34, stone);
      jamb.position.set(-0.12 + s * 0.66, 0.72, 0.02); g.add(jamb);
      /* 아치 쐐기돌 */
      for (let i = 0; i < 4; i++){
        const a = Math.PI * (0.08 + i * 0.26);
        const vg = NH.Parts.box(0.16, 0.30, 0.26, stoneDark);
        vg.position.set(-0.12 + Math.cos(a) * -0.66, 1.30 + Math.sin(a) * 0.66, 0.03);
        vg.rotation.z = a - Math.PI / 2;
        g.add(vg);
      }
    }
    /* 화덕 내부 */
    const caveBack = NH.Parts.box(1.0, 1.1, 0.1, NH.Parts.clay('#7A4A32', { roughness: 0.9 }));
    caveBack.position.set(-0.12, 0.85, -0.30); g.add(caveBack);
    const ember = NH.Parts.box(0.62, 0.20, 0.30, emberMat);
    ember.position.set(-0.12, 0.50, 0.16); g.add(ember);
    for (let i = 0; i < 3; i++){
      const flame = NH.Parts.cone(0.13 - i * 0.02, 0.34 + i * 0.1, emberMat, 6);
      flame.position.set(-0.26 + i * 0.14, 0.72 + i * 0.03, 0.12);
      g.add(flame);
    }
    const glow = NH.Parts.glowSprite('#FFA24A', 2.6, 0.6); glow.position.set(-0.12, 0.72, 0.3); g.add(glow);
    const warm = new THREE.PointLight('#FF9A3C', 1.1, 7, 2);
    warm.position.set(-0.1, 0.9, 0.6); g.add(warm);

    /* 지붕 (네이비 슬레이트 박공) */
    for (const s of [-1, 1]){
      const panel = NH.Parts.box(1.55, 0.16, 2.3, roofMat);
      panel.position.set(s * 0.66, 1.98, -0.10);
      panel.rotation.z = s * -0.36;
      g.add(panel);
    }
    const ridge = NH.Parts.box(0.26, 0.20, 2.34, roofDark);
    ridge.position.set(0, 2.26, -0.10); g.add(ridge);
    /* 처마 서까래 */
    for (const s of [-1, 1]){
      const rafter = NH.Parts.box(0.10, 0.13, 2.2, woodDark);
      rafter.position.set(s * 1.06, 1.68, 0.0); rafter.rotation.z = s * -0.32; g.add(rafter);
    }
    /* 고양이 귀 지붕 실루엣 (남색 + 코랄 안쪽) */
    const earPrism = (w, h, d) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath();
      return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
    };
    for (const s of [-1, 1]){
      const ear = new THREE.Mesh(earPrism(0.62, 0.58, 0.14), roofMat);
      ear.position.set(s * 0.52, 2.22, -0.62);
      ear.rotation.y = s * 0.22;
      ear.castShadow = true;
      g.add(ear);
      const inner = new THREE.Mesh(earPrism(0.36, 0.36, 0.05), coralIn);
      inner.position.set(s * 0.52, 2.25, -0.55);
      inner.rotation.y = s * 0.22;
      g.add(inner);
    }
    /* 굴뚝 (벽돌) + 연기 덩이 */
    const chimney = NH.Parts.box(0.48, 1.5, 0.48, brick); chimney.position.set(0.86, 2.3, -0.62); g.add(chimney);
    const cap = NH.Parts.box(0.60, 0.14, 0.60, stoneDark); cap.position.set(0.86, 3.08, -0.62); g.add(cap);
    for (let i = 0; i < 3; i++){
      const puff = NH.Parts.sph(0.20 - i * 0.03, NH.Parts.clay('#FBF7EE', { roughness: 0.95, transparent: true, opacity: 0.92 }), 10);
      puff.position.set(0.9 + i * 0.06, 3.34 + i * 0.24, -0.62 - i * 0.03);
      puff.scale.set(1, 0.86, 1);
      g.add(puff);
    }
    /* 둥근 발바닥 간판 (박공) */
    const disc = NH.Parts.cyl(0.42, 0.42, 0.10, wood); disc.rotation.x = Math.PI / 2; disc.position.set(0, 1.55, 1.02); g.add(disc);
    const discRim = NH.Parts.torus(0.40, 0.045, woodDark, 20); discRim.position.set(0, 1.55, 1.04); g.add(discRim);
    const padC = NH.Parts.sph(0.13, iron, 10); padC.position.set(0, 1.44, 1.09); padC.scale.set(1.05, 1, 0.35); g.add(padC);
    for (let i = 0; i < 3; i++){
      const toe = NH.Parts.sph(0.055, iron, 8);
      toe.position.set(-0.14 + i * 0.14, 1.66 + (i === 1 ? 0.03 : 0), 1.09);
      toe.scale.set(1, 1, 0.3);
      g.add(toe);
    }
    /* 모루 (그루터기 위) + 망치 */
    const stump = NH.Parts.cyl(0.30, 0.34, 0.46, woodDark, 10); stump.position.set(-0.90, 0.36, 1.02); g.add(stump);
    const anvilG = new THREE.Group(); anvilG.position.set(-0.90, 0.74, 1.02);
    const ab = NH.Parts.box(0.38, 0.17, 0.56, metal); anvilG.add(ab);
    const abase = NH.Parts.box(0.24, 0.13, 0.34, metal); abase.position.y = -0.14; anvilG.add(abase);
    const horn = NH.Parts.cone(0.10, 0.30, metal, 5); horn.rotation.z = Math.PI / 2; horn.position.set(0.33, 0.02, 0); anvilG.add(horn);
    g.add(anvilG);
    const hammerH = NH.Parts.cyl(0.038, 0.038, 0.48, wood, 5);
    hammerH.position.set(-0.78, 0.98, 1.22); hammerH.rotation.z = 0.9; g.add(hammerH);
    const hammerHead = NH.Parts.box(0.17, 0.11, 0.11, iron);
    hammerHead.position.set(-0.58, 1.16, 1.22); g.add(hammerHead);
    /* 집게 · 물통 · 통나무 */
    for (let i = 0; i < 2; i++){
      const t = NH.Parts.box(0.055, 0.46, 0.055, iron);
      t.position.set(0.48 + i * 0.12, 1.02, 0.98); t.rotation.z = 0.20 + i * 0.08; g.add(t);
    }
    const tub = NH.Parts.cyl(0.26, 0.22, 0.36, woodDark, 12); tub.position.set(1.02, 0.48, 0.5); g.add(tub);
    const water = NH.Parts.cyl(0.23, 0.23, 0.03, NH.Parts.clay('#8FD9EC', { emissive: '#3AA6C4', emissiveIntensity: 0.35, roughness: 0.2 }), 12);
    water.position.set(1.02, 0.64, 0.5); g.add(water);
    if (lv > 0){
      for (let i = 0; i < lv; i++){
        const ingot = NH.Parts.box(0.15, 0.08, 0.24, metal);
        ingot.position.set(-1.05 + i * 0.22, 0.34, 0.66); g.add(ingot);
      }
    }
    /* 고양이 얼굴 나무 간판 (왼쪽 기둥에 매달림) */
    const signPost = NH.Parts.box(0.09, 1.5, 0.09, woodDark); signPost.position.set(-1.32, 1.1, 0.72); g.add(signPost);
    const signBeam = NH.Parts.box(0.5, 0.08, 0.08, woodDark); signBeam.position.set(-1.12, 1.82, 0.72); g.add(signBeam);
    const catSign = NH.Parts.box(0.34, 0.40, 0.06, wood); catSign.position.set(-0.92, 1.56, 0.72); g.add(catSign);
    for (const s of [-1, 1]){
      const earS = NH.Parts.cone(0.075, 0.14, woodDark, 3);
      earS.position.set(-0.92 + s * 0.11, 1.80, 0.72);
      earS.rotation.z = s * 0.3;
      g.add(earS);
    }
    NH.Parts.addOutline(g, 0.5, 1.028);
  },

  /* --- 상점: 파스텔 핑크-크림 고양이 귀 천막 + 생선/포션 진열 (11차 배치 B) --- */
  _shop(g, lv){
    const T = NH.V33Tex;
    const wood = NH.Parts.clay('#A9764C', { roughness: 0.86 });
    const woodLight = NH.Parts.clay('#D7B287', { roughness: 0.84 });
    const woodDark = NH.Parts.clay('#7A5233', { roughness: 0.88 });
    const cream = NH.Parts.clay('#FFF6E6', { roughness: 0.9 });
    const pink = NH.Parts.clay('#F4A9AE', { roughness: 0.86 });
    const pinkDeep = NH.Parts.clay('#E88C97', { roughness: 0.86 });
    const stone = NH.Parts.clay('#C7C0B2', { roughness: 0.88 });
    const gold = NH.Parts.clay('#E9C083', { roughness: 0.34, metalness: 0.5 });
    const awMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    if (T){
      T.apply(wood, 'wood', { rx: 1.4, ry: 1.2, tint: '#D9B591', bumpScale: 0.15 });
      T.apply(woodLight, 'wood', { rx: 1.6, ry: 1.2, tint: '#FFEFD6', bumpScale: 0.13 });
      T.apply(woodDark, 'wood', { rx: 1.2, ry: 1.0, tint: '#A9855F', bumpScale: 0.15 });
      T.apply(stone, 'stone', { rx: 1.6, ry: 1.2, tint: '#F2ECDF', bumpScale: 0.12 });
      T.apply(awMat, 'awning', { rx: 1.6, ry: 1.0, bumpScale: 0.12 });
    } else {
      awMat.map = this.awningTex();
    }

    /* 바닥 데크 */
    const deck = NH.Parts.box(2.8, 0.18, 2.0, wood); deck.position.y = 0.09; g.add(deck);
    /* 기둥 4개 */
    for (const sx of [-1, 1]){
      for (const sz of [-1, 1]){
        const post = NH.Parts.cyl(0.085, 0.10, 2.15, wood, 8);
        post.position.set(sx * 1.24, 1.06, sz * 0.66); g.add(post);
        const rope = NH.Parts.torus(0.10, 0.022, NH.Parts.clay('#D8C39A', { roughness: 0.95 }), 10);
        rope.position.set(sx * 1.24, 1.28, sz * 0.66); rope.rotation.x = Math.PI / 2; g.add(rope);
      }
    }
    const beamFront = NH.Parts.box(2.66, 0.11, 0.11, woodDark); beamFront.position.set(0, 2.16, 0.66); g.add(beamFront);
    const beamBack = NH.Parts.box(2.66, 0.11, 0.11, woodDark); beamBack.position.set(0, 2.30, -0.66); g.add(beamBack);

    /* 천막 (파스텔 핑크-크림 줄무늬) — 앞으로 기울어진 큰 천 */
    const canopy = new THREE.Mesh(new THREE.PlaneGeometry(2.92, 1.82, 12, 6), awMat);
    canopy.position.set(0, 2.28, 0.02);
    canopy.rotation.x = -1.30;
    canopy.castShadow = true;
    /* 살짝 부풀린 천 모양 */
    {
      const cp = canopy.geometry.attributes.position;
      for (let i = 0; i < cp.count; i++){
        const x = cp.getX(i), y = cp.getY(i);
        cp.setZ(i, Math.cos(x * 1.1) * 0.05 + Math.sin(y * 1.4) * 0.03);
      }
      cp.needsUpdate = true;
      canopy.geometry.computeVertexNormals();
    }
    g.add(canopy);
    /* 천막 옆면 삼각 (양쪽) */
    for (const s of [-1, 1]){
      const sh = new THREE.Shape();
      sh.moveTo(-0.92, 0); sh.lineTo(0.92, 0); sh.lineTo(0, 0.78); sh.closePath();
      const side = new THREE.Mesh(new THREE.ShapeGeometry(sh), awMat);
      side.position.set(s * 1.46, 2.06, 0.02);
      side.rotation.y = s * Math.PI / 2;
      g.add(side);
    }
    /* 고양이 귀 천막 (위) */
    const earPrism = (w, h, d) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath();
      return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
    };
    for (const s of [-1, 1]){
      const ear = new THREE.Mesh(earPrism(0.60, 0.62, 0.13), pink);
      ear.position.set(s * 0.62, 2.72, -0.22);
      ear.rotation.y = s * 0.20;
      ear.castShadow = true;
      g.add(ear);
      const inner = new THREE.Mesh(earPrism(0.34, 0.38, 0.05), cream);
      inner.position.set(s * 0.62, 2.75, -0.16);
      inner.rotation.y = s * 0.20;
      g.add(inner);
    }
    /* 물결 처마 (앞) */
    for (let i = 0; i < 8; i++){
      const sc = NH.Parts.cyl(0.19, 0.19, 0.09, i % 2 ? cream : pink, 10);
      sc.position.set(-1.26 + i * 0.36, 1.44, 0.98);
      sc.scale.set(1, 1, 0.62);
      g.add(sc);
    }
    /* 발바닥 간판 (천막 앞면) */
    const disc = NH.Parts.cyl(0.30, 0.30, 0.07, cream); disc.rotation.x = Math.PI / 2; disc.position.set(0, 1.92, 0.86); g.add(disc);
    const padC = NH.Parts.sph(0.10, gold, 10); padC.position.set(0, 1.84, 0.91); padC.scale.set(1.05, 1, 0.3); g.add(padC);
    for (let i = 0; i < 3; i++){
      const toe = NH.Parts.sph(0.042, gold, 8);
      toe.position.set(-0.10 + i * 0.10, 2.00 + (i === 1 ? 0.02 : 0), 0.91);
      toe.scale.set(1, 1, 0.3);
      g.add(toe);
    }

    /* 매달린 생선 3마리 */
    const fish = (z, col, len) => {
      const fg = new THREE.Group();
      const body2 = NH.Parts.sph(0.10, NH.Parts.clay(col, { roughness: 0.6 }), 12);
      body2.scale.set(0.62, 1, 1.9); fg.add(body2);
      const tail = NH.Parts.cone(0.10, 0.16, NH.Parts.clay(col, { roughness: 0.6 }), 4);
      tail.position.y = -0.20; tail.rotation.z = Math.PI; tail.scale.set(1, 1, 0.35); fg.add(tail);
      for (const s of [-1, 1]){
        const eye = NH.Parts.sph(0.018, NH.Parts.clay('#2B2140', { roughness: 0.3 }), 6);
        eye.position.set(s * 0.05, 0.10, 0.05); fg.add(eye);
      }
      const line = NH.Parts.cyl(0.006, 0.006, 0.26, NH.Parts.clay('#E7DCC6', { roughness: 0.9 }), 4);
      line.position.y = 0.26; fg.add(line);
      fg.position.set(0, 1.62, z);
      fg.scale.setScalar(len || 1);
      return fg;
    };
    g.add(fish(0.72, '#6FA8DC', 1.05));
    g.add(fish(0.44, '#A8BEDC', 0.95));
    g.add(fish(0.18, '#F09AA6', 1.0));

    /* 포션 병 선반 */
    const shelf = NH.Parts.box(1.0, 0.09, 0.36, woodLight);
    shelf.position.set(0.72, 1.52, -0.48); g.add(shelf);
    const shelf2 = NH.Parts.box(1.0, 0.09, 0.36, woodLight);
    shelf2.position.set(0.72, 1.06, -0.48); g.add(shelf2);
    const potion = (x, y, z, col) => {
      const pg = new THREE.Group();
      const glassMat = NH.Parts.clay(col, { roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.9, emissive: col, emissiveIntensity: 0.22 });
      const body2 = NH.Parts.sph(0.075, glassMat, 12); body2.scale.set(1, 1.05, 1); pg.add(body2);
      const neck = NH.Parts.cyl(0.026, 0.034, 0.07, glassMat, 8); neck.position.y = 0.085; pg.add(neck);
      const cork = NH.Parts.cyl(0.030, 0.030, 0.035, NH.Parts.clay('#C79A63', { roughness: 0.9 }), 8);
      cork.position.y = 0.13; pg.add(cork);
      pg.position.set(x, y, z);
      return pg;
    };
    const cols = ['#C08BE0', '#7FB7E8', '#E48FA6', '#8FD9C4'];
    for (let i = 0; i < 4; i++){
      g.add(potion(0.34 + i * 0.24, 1.62, -0.46, cols[i]));
      g.add(potion(0.40 + i * 0.22, 1.16, -0.46, cols[(i + 2) % 4]));
    }

    /* 카운터 + 생선 상자 + 핑크 천(발바닥) */
    const counter = NH.Parts.box(2.42, 0.66, 0.74, wood); counter.position.set(0, 0.44, 0.44); g.add(counter);
    const counterTop = NH.Parts.box(2.56, 0.10, 0.90, woodLight); counterTop.position.set(0, 0.80, 0.44); g.add(counterTop);
    const cloth = NH.Parts.box(1.30, 0.42, 0.05, pink);
    cloth.position.set(-0.34, 0.52, 0.83); g.add(cloth);
    const clothPaw = NH.Parts.sph(0.085, cream, 10);
    clothPaw.position.set(-0.34, 0.46, 0.865); clothPaw.scale.set(1.1, 1, 0.25); g.add(clothPaw);
    for (let i = 0; i < 3; i++){
      const toe = NH.Parts.sph(0.036, cream, 8);
      toe.position.set(-0.44 + i * 0.10, 0.58, 0.865); toe.scale.set(1, 1, 0.25); g.add(toe);
    }
    /* 생선 상자 (카운터 위) */
    const crate = NH.Parts.box(0.78, 0.20, 0.52, woodLight);
    crate.position.set(0.55, 0.90, 0.40); g.add(crate);
    const crateRim = NH.Parts.box(0.82, 0.05, 0.56, woodDark);
    crateRim.position.set(0.55, 1.00, 0.40); g.add(crateRim);
    for (let i = 0; i < 3; i++){
      const f = NH.Parts.sph(0.085, NH.Parts.clay(i === 0 ? '#6FA8DC' : (i === 1 ? '#8FBFE0' : '#F09AA6'), { roughness: 0.6 }), 10);
      f.position.set(0.34 + i * 0.24, 0.98, 0.40);
      f.scale.set(0.7, 1, 1.7);
      f.rotation.x = Math.PI / 2;
      g.add(f);
    }
    /* 통 + 통 속 고양이 + 꽃 */
    const b1 = this.barrel(); b1.position.set(1.24, 0, 0.86); b1.scale.setScalar(0.92); g.add(b1);
    const b2 = this.barrel(); b2.position.set(-1.32, 0, -0.30); b2.scale.setScalar(0.86); g.add(b2);
    const b3 = this.barrel(); b3.position.set(1.30, 0, -0.32); b3.scale.setScalar(0.78); g.add(b3);
    /* 통 속 고양이 얼굴 */
    const cb = new THREE.Group(); cb.position.set(1.24, 0.86, 0.86);
    const cHead = NH.Parts.sph(0.20, NH.Parts.clay('#FFF0DA', { roughness: 0.7 }), 14);
    cHead.scale.set(1.1, 0.95, 1); cb.add(cHead);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.075, 0.16, NH.Parts.clay('#FFF0DA', { roughness: 0.7 }), 8);
      ear.position.set(s * 0.13, 0.19, 0);
      ear.rotation.z = s * 0.3;
      cb.add(ear);
      const eye = NH.Parts.sph(0.028, NH.Parts.clay('#3A2A1E', { roughness: 0.3 }), 8);
      eye.position.set(s * 0.075, 0.03, 0.18); cb.add(eye);
    }
    const cNose = NH.Parts.sph(0.020, NH.Parts.clay('#F09A92', { roughness: 0.6 }), 8);
    cNose.position.set(0, -0.03, 0.20); cb.add(cNose);
    g.add(cb);
    const flower = new THREE.Group(); flower.position.set(-0.68, 0.05, 0.96);
    const stem = NH.Parts.cyl(0.014, 0.016, 0.26, NH.Parts.clay('#7FB77E', { roughness: 0.8 }), 6);
    stem.position.y = 0.13; flower.add(stem);
    for (let i = 0; i < 5; i++){
      const a = (i / 5) * Math.PI * 2;
      const petal = NH.Parts.sph(0.052, NH.Parts.clay('#F7A9BC', { roughness: 0.7 }), 8);
      petal.position.set(Math.cos(a) * 0.06, 0.28, Math.sin(a) * 0.06);
      petal.scale.set(1, 0.6, 1);
      flower.add(petal);
    }
    const core = NH.Parts.sph(0.036, NH.Parts.clay('#FFE08A', { roughness: 0.6 }), 8);
    core.position.y = 0.29; flower.add(core);
    g.add(flower);
    /* 등불 2개 */
    for (const s of [-1, 1]){
      const lamp = NH.Parts.box(0.15, 0.20, 0.15, NH.Parts.clay('#FFE9B0', { emissive: '#FFC85C', emissiveIntensity: 1.4, transparent: true, opacity: 0.94 }));
      lamp.position.set(s * 1.40, 1.96, 0.60); g.add(lamp);
      const lg = NH.Parts.glowSprite('#FFD27A', 1.3, 0.45); lg.position.set(s * 1.40, 1.96, 0.60); g.add(lg);
    }
    if (lv > 0){
      for (let i = 0; i < lv; i++){
        const bx = this.crate(0.26);
        bx.position.set(-1.24 + i * 0.42, 0.18, -0.74); g.add(bx);
      }
    }
    NH.Parts.addOutline(g, 0.45, 1.026);
  },

  /* --- 소환 제단 = 던전 석조 포털 --- */
  _portal(g, lv){
    const stone = NH.Parts.clay('#6a6f92', { roughness: 0.85, map: NH.Parts.tex('rock') });
    const stoneDark = NH.Parts.clay('#4a4e6c', { roughness: 0.9, map: NH.Parts.tex('rock') });
    const runeMat = NH.Parts.clay('#a794ff', { emissive: '#a794ff', emissiveIntensity: 1.2, roughness: 0.3 });
    const gold = NH.Parts.clay('#ffcf5c', { roughness: 0.4, metalness: 0.4 });

    /* 원형 기단 + 계단 */
    const disc = NH.Parts.cyl(1.45, 1.55, 0.2, stoneDark, 16); disc.position.y = 0.1; g.add(disc);
    const disc2 = NH.Parts.cyl(1.2, 1.3, 0.12, stone, 16); disc2.position.y = 0.26; g.add(disc2);
    const step = NH.Parts.box(2.0, 0.14, 0.7, stone); step.position.set(0, 0.07, 1.35); g.add(step);
    /* 기둥 2개 */
    for (const s of [-1, 1]){
      const pb = NH.Parts.box(0.56, 0.3, 0.56, stoneDark); pb.position.set(s * 0.92, 0.47, 0); g.add(pb);
      const shaft = NH.Parts.cyl(0.2, 0.25, 1.95, stone, 8); shaft.position.set(s * 0.92, 1.6, 0); g.add(shaft);
      const cap = NH.Parts.box(0.5, 0.22, 0.5, stoneDark); cap.position.set(s * 0.92, 2.68, 0); g.add(cap);
      const band = NH.Parts.torus(0.24, 0.03, gold, 12);
      band.position.set(s * 0.92, 1.9, 0); band.rotation.x = Math.PI / 2; g.add(band);
      const rune = NH.Parts.star(0.13, runeMat, 0.03);
      rune.position.set(s * 0.92, 1.3, 0.24); g.add(rune);
      /* 횃불 */
      const torch = NH.Parts.cyl(0.05, 0.06, 0.4, stoneDark, 5);
      torch.position.set(s * 1.2, 1.5, 0.18); torch.rotation.z = s * 0.4; g.add(torch);
      const flame = NH.Parts.cone(0.11, 0.3, NH.Parts.clay('#b98cff', { emissive: '#a17aff', emissiveIntensity: 1.6, roughness: 0.4 }), 6);
      flame.position.set(s * 1.29, 1.78, 0.18); g.add(flame);
      const fglow = NH.Parts.glowSprite('#b98cff', 1.5, 0.5); fglow.position.set(s * 1.29, 1.8, 0.18); g.add(fglow);
    }
    /* 아치 */
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.15, 7, 18, Math.PI), stone);
    arch.position.set(0, 2.66, 0); arch.castShadow = true; g.add(arch);
    const key = NH.Parts.box(0.34, 0.34, 0.42, stoneDark); key.position.set(0, 3.62, 0); key.rotation.z = Math.PI / 4; g.add(key);
    const keyRune = NH.Parts.star(0.14, runeMat, 0.04); keyRune.position.set(0, 3.62, 0.22); g.add(keyRune);
    /* 소용돌이 게이트 */
    const vortexMat = new THREE.MeshBasicMaterial({ map: this.vortexTex(), transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, color: '#c0a8ff' });
    const vortex = new THREE.Mesh(new THREE.CircleGeometry(0.86, 24), vortexMat);
    vortex.position.set(0, 1.62, 0.02);
    g.add(vortex);
    const vCore = NH.Parts.glowSprite('#d8c6ff', 2.0, 0.5); vCore.position.set(0, 1.62, 0.08); g.add(vCore);
    vortex.onBeforeRender = function(){
      const t = performance.now() * 0.001;
      this.rotation.z = t * 0.55;
      this.material.opacity = 0.6 + Math.sin(t * 2.1) * 0.16;
      vCore.material.opacity = 0.4 + Math.sin(t * 2.6) * 0.14;
    };
    /* 바닥 마법진 */
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 28),
      new THREE.MeshBasicMaterial({ color: '#b6a4ff', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.34; g.add(ring);
    for (let i = 0; i < 4 + lv; i++){
      const a = (i / (4 + lv)) * Math.PI * 2;
      const rune = NH.Parts.star(0.1, runeMat, 0.03);
      rune.position.set(Math.cos(a) * 0.85, 0.36, Math.sin(a) * 0.85);
      rune.rotation.x = -Math.PI / 2; rune.rotation.z = a;
      g.add(rune);
    }
    NH.Parts.addOutline(g, 0.5, 1.03);
  },

  /* 줄무늬 천막 텍스처 */
  awningTex(){
    if (this._awTex) return this._awTex;
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const g = c.getContext('2d');
    for (let i = 0; i < 8; i++){
      g.fillStyle = i % 2 ? '#f6ead2' : '#cf4552';
      g.fillRect(i * 16, 0, 16, 64);
    }
    g.fillStyle = 'rgba(0,0,0,0.10)';
    for (let i = 0; i < 8; i += 2) g.fillRect(i * 16 + 7, 0, 2, 64);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    this._awTex = t;
    return t;
  },

  /* 소용돌이 게이트 텍스처 */
  vortexTex(){
    if (this._vTex) return this._vTex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)');
    grd.addColorStop(0.4, 'rgba(190,160,255,0.55)');
    grd.addColorStop(0.8, 'rgba(120,90,220,0.25)');
    grd.addColorStop(1, 'rgba(80,50,160,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    for (let a = 0; a < 3; a++){
      g.save(); g.translate(64, 64); g.rotate(a * 2.1);
      g.strokeStyle = 'rgba(255,255,255,' + (0.28 - a * 0.06) + ')';
      g.lineWidth = 3; g.beginPath();
      for (let i = 0; i < 40; i++){
        const ang = i * 0.22, r = 4 + i * 1.5;
        const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke(); g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    this._vTex = t;
    return t;
  },

  flowers(count, area){
    const geo = new THREE.SphereGeometry(0.05, 6, 5);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.02 });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const cols = ['#ffd166', '#ffffff', '#ff9ec0', '#fff3c4'];
    for (let i = 0; i < count; i++){
      const x = (Math.random() - 0.5) * area, z = (Math.random() - 0.5) * area;
      const hide = !!(NH.World && NH.World.spawnBlocked && NH.World.spawnBlocked(x, z));
      dummy.position.set(x, hide ? -40 : 0.12 + Math.random() * 0.06, z);
      dummy.scale.setScalar(hide ? 0 : 0.7 + Math.random() * 0.9);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, new THREE.Color(cols[Math.floor(Math.random() * cols.length)]));
    }
    inst.instanceColor.needsUpdate = true;
    return inst;
  },

  /* 잔디 풀잎 지오메트리 — 9-12차: 뾰족한 원뿔 대신 교차 풀잎(삼각 2~5장)
     · 원점(anchor)이 잎 밑동 → 지형 표면에 정확히 접지 (매몰 없음)
     · 삼각 2장이라 인스턴스를 많이 뿌려도 부담이 적다 */
  bladeGeo(H, w, n, spread){
    H = H == null ? 0.95 : H;
    w = w == null ? 0.085 : w;
    n = n == null ? 2 : n;
    const pos = [];
    for (let i = 0; i < n; i++){
      const a = (i / n) * Math.PI + (n > 1 ? 0.35 : 0);
      const ox = Math.cos(a * 2) * (spread || 0), oz = Math.sin(a * 2) * (spread || 0);
      const ca = Math.cos(a), sa = Math.sin(a);
      const tri = [[-w, 0, 0], [w, 0, 0], [0.02, H, 0.10]];
      for (const p of tri){
        pos.push(p[0] * ca - p[2] * sa + ox, p[1], p[0] * sa + p[2] * ca + oz);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  },

  /* 잔디 (InstancedMesh) — 풀잎 밑동을 지형에 붙여 온전한 잎이 보이게
     9-13차(사용자 피드백): 뾰족한 삼각 잎 → 낮고(0.35~0.48m) 동글동글한 둥근 잎 2장,
     색은 파스텔 연두/세이지, 개수는 크게 줄여 군집 배치한다. */
  grass(count, area, zoneFn, opts){
    opts = opts || {};
    const H = opts.h || 0.42;
    const geo = this.roundLeafGeo(H, 0.10);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const dummy = new THREE.Object3D();
    /* 파스텔 연두 · 세이지 그린 (구역별 미세 차이) */
    const palettes = [
      ['#A6CD97', '#B5D8A6', '#97C38C', '#C0DEAF'],
      ['#9CC7A2', '#AFD5B0', '#8AB995', '#C1E0C3'],
      ['#A3C89D', '#B4D6A7', '#94BE88', '#C8E4B7']
    ];
    const cx0 = (opts.center && opts.center.x) || 0, cz0 = (opts.center && opts.center.z) || 0;
    for (let i = 0; i < count; i++){
      /* 군집: 3개 중 1개만 새 자리를 잡고 나머지는 그 주변에 옹기종기 */
      if (i % 3 === 0){ this._gx = cx0 + (Math.random() - 0.5) * area; this._gz = cz0 + (Math.random() - 0.5) * area; }
      const x = this._gx + (Math.random() - 0.5) * 0.7;
      const z = this._gz + (Math.random() - 0.5) * 0.7;
      const hide = opts.skip && opts.skip(x, z);
      const baseY = hide ? -40 : (opts.yFn ? opts.yFn(x, z) : 0);
      dummy.position.set(x, baseY, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      const s = hide ? 0 : 0.78 + Math.random() * 0.44;
      dummy.scale.set(s, s * (0.88 + Math.random() * 0.3), s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      const zi = zoneFn ? zoneFn(z) : 0;
      const pal = palettes[Math.max(0, Math.min(palettes.length - 1, zi))] || palettes[0];
      inst.setColorAt(i, new THREE.Color(pal[Math.floor(Math.random() * pal.length)]));
    }
    inst.instanceColor.needsUpdate = true;
    inst.receiveShadow = false;
    inst.castShadow = false;
    return inst;
  },

  /* 동글동글한 둥근 잎 2장(부채꼴) — 낮고 부드러운 풀포기. 원점이 잎 밑동 */
  roundLeafGeo(H, w){
    H = H == null ? 0.42 : H;
    w = w == null ? 0.1 : w;
    const pos = [];
    const rings = [[0, 1], [0.42, 0.9], [0.74, 0.6], [0.94, 0.24]];
    for (let li = 0; li < 2; li++){
      const a = li * Math.PI * 0.55 + 0.4;
      const ca = Math.cos(a), sa = Math.sin(a);
      const leanX = ca * 0.16 * H, leanZ = sa * 0.16 * H;
      const pts = [];
      for (let k = 0; k < rings.length; k++){
        const t = rings[k][0], wf = rings[k][1];
        const cx = leanX * t * t, cy = H * t, cz = leanZ * t * t;
        const half = w * wf;
        pts.push([cx - sa * half, cy, cz + ca * half], [cx + sa * half, cy, cz - ca * half]);
      }
      for (let k = 0; k < rings.length - 1; k++){
        const i0 = k * 2;
        pos.push(pts[i0][0], pts[i0][1], pts[i0][2], pts[i0 + 1][0], pts[i0 + 1][1], pts[i0 + 1][2], pts[i0 + 2][0], pts[i0 + 2][1], pts[i0 + 2][2]);
        pos.push(pts[i0 + 1][0], pts[i0 + 1][1], pts[i0 + 1][2], pts[i0 + 3][0], pts[i0 + 3][1], pts[i0 + 3][2], pts[i0 + 2][0], pts[i0 + 2][1], pts[i0 + 2][2]);
      }
      /* 둥근 끝: 마지막 링 → 꼭대기 한 점 */
      const base = (rings.length - 1) * 2;
      const tip = [leanX, H, leanZ];
      pos.push(pts[base][0], pts[base][1], pts[base][2], pts[base + 1][0], pts[base + 1][1], pts[base + 1][2], tip[0], tip[1], tip[2]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  },

  /* 풍성한 풀 뭉치 (뭉치 단위로 묶어 배치) — 지형 높이에 정확히 접지 */
  grassClumps(clumps, perClump, area, center){
    const geo = this.roundLeafGeo(0.46, 0.1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide });
    const total = clumps * perClump;
    const inst = new THREE.InstancedMesh(geo, mat, total);
    const dummy = new THREE.Object3D();
    /* 9-13차: 칙칙한 진녹색 → 파스텔 세이지 그린 */
    const colors = ['#A9CE9C', '#B7D9AE', '#9CC492', '#C3E0B4'];
    const cx = (center && center.x) || 0, cz = (center && center.z) || 0;
    let n = 0;
    for (let c = 0; c < clumps; c++){
      const px = cx + (Math.random() - 0.5) * area;
      const pz = cz + (Math.random() - 0.5) * area;
      for (let i = 0; i < perClump; i++){
        const a = Math.random() * Math.PI * 2, r = Math.random() * 0.34;
        const gx = px + Math.cos(a) * r, gz = pz + Math.sin(a) * r;
        const hide = !!(NH.World && NH.World.spawnBlocked && (NH.World.spawnBlocked(gx, gz) || (NH.World.propClear && NH.World.propClear(gx, gz))));
        const gy = (NH.World && NH.World.getGroundHeight) ? NH.World.getGroundHeight(gx, gz) : 0;
        dummy.position.set(gx, hide ? -40 : gy, gz);
        dummy.rotation.set((Math.random() - 0.5) * 0.16, Math.random() * Math.PI, (Math.random() - 0.5) * 0.16);
        const s = hide ? 0 : 0.75 + Math.random() * 0.7;
        dummy.scale.set(s, s * (0.85 + Math.random() * 0.5), s);
        dummy.updateMatrix();
        inst.setMatrixAt(n, dummy.matrix);
        inst.setColorAt(n, new THREE.Color(colors[Math.floor(Math.random() * colors.length)]));
        n++;
      }
    }
    inst.count = n;
    inst.instanceColor.needsUpdate = true;
    return inst;
  },

  /* 디딤돌 (흙길 위 납작한 돌) */
  steppingStones(spots){
    const geo = new THREE.CylinderGeometry(0.3, 0.34, 0.09, 7);
    const mat = NH.Parts.clay('#9b9689', { map: NH.Parts.tex('rock'), roughness: 0.95 });
    const inst = new THREE.InstancedMesh(geo, mat, spots.length);
    const dummy = new THREE.Object3D();
    spots.forEach((s, i) => {
      dummy.position.set(s[0], 0.07, s[1]);
      dummy.rotation.set(0, s[2] || 0, 0);
      const sc = s[3] || 1;
      dummy.scale.set(sc, 1, sc * (0.8 + Math.random() * 0.4));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.receiveShadow = true;
    return inst;
  },

  /* ---------- 흙길 텍스처 (가장자리 페이드) ---------- */
  pathTexture(){
    if (this._pathTex) return this._pathTex;
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 64, 0);
    grd.addColorStop(0, 'rgba(255,255,255,0)');
    grd.addColorStop(0.18, 'rgba(255,255,255,0.85)');
    grd.addColorStop(0.82, 'rgba(255,255,255,0.85)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 240; i++){
      g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(80,60,35,0.35)';
      g.beginPath(); g.arc(Math.random() * 64, Math.random() * 64, 0.6 + Math.random() * 2.2, 0, 6.3); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    this._pathTex = t;
    return t;
  },

  /* ---------- 곡선 길 리본 (여러 커브를 한 메시로) ---------- */
  pathRibbon(curves, width, opts){
    opts = opts || {};
    const yFn = opts.yFn || null;
    const pos = [], uv = [], idx = [];
    let base = 0;
    for (const curve of curves){
      const len = curve.getLength();
      const N = Math.max(6, Math.ceil(len / 2));
      const w0 = (width || 1.6) * 0.5;
      for (let i = 0; i <= N; i++){
        const u = i / N;
        const p = curve.getPointAt(u);
        const t = curve.getTangentAt(u);
        const nx = -t.z, nz = t.x;
        const w = w0 * (1 + Math.sin(u * 9.1) * 0.12);
        const y0 = yFn ? yFn(p.x, p.z) : 0.055;
        const y1 = yFn ? yFn(p.x + nx * w, p.z + nz * w) : 0.055;
        const y2 = yFn ? yFn(p.x - nx * w, p.z - nz * w) : 0.055;
        pos.push(p.x + nx * w, Math.max(y0, y1), p.z + nz * w, p.x - nx * w, Math.max(y0, y2), p.z - nz * w);
        uv.push(0, u * len * 0.35, 1, u * len * 0.35);
      }
      for (let i = 0; i < N; i++){
        const a = base + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      base += (N + 1) * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: this.pathTexture(), color: '#a08c6a', roughness: 1, metalness: 0,
      transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    return mesh;
  },

  /* ---------- 마을 경계석 + 입구 횃불 ---------- */
  campBorder(radius, gaps, opts){
    opts = opts || {};
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#8b8478', { map: NH.Parts.tex('rock'), roughness: 0.95 });
    const stone2 = NH.Parts.clay('#6f6a5f', { map: NH.Parts.tex('rock'), roughness: 0.96 });
    /* 9-1차: 거점 길 폭에 맞춰 틈을 넓힌다 (북쪽 포털 출구는 4.5m+) */
    const gapHalf = (a) => {
      if (opts.northWide && Math.abs(Math.abs(a) - Math.PI) < 0.4) return 0.7;
      return 0.44;
    };
    const N = 56;
    const geo = new THREE.BoxGeometry(0.52, 0.3, 0.36);
    const inst = new THREE.InstancedMesh(geo, stone, N);
    const inst2 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 0), stone2, 40);
    inst.castShadow = true; inst.receiveShadow = true;
    const d = new THREE.Object3D();
    let n = 0, n2 = 0;
    const step = (Math.PI * 2) / N;
    const inGap = (a) => {
      for (const gp of (gaps || [])){
        const dd = Math.abs(((a - gp) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
        if (dd < gapHalf(gp)) return true;
      }
      return false;
    };
    for (let i = 0; i < N; i++){
      const a = i * step;
      if (inGap(a)) continue;
      d.position.set(Math.cos(a) * radius, 0.13, Math.sin(a) * radius);
      d.rotation.set(0, -a + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.12);
      d.scale.set(1, 0.85 + Math.random() * 0.5, 1);
      d.updateMatrix(); inst.setMatrixAt(n++, d.matrix);
      if (i % 3 === 0 && n2 < 40){
        d.position.set(Math.cos(a + 0.06) * (radius + 0.32), 0.12, Math.sin(a + 0.06) * (radius + 0.32));
        d.rotation.set(Math.random(), Math.random() * 3, Math.random());
        d.scale.set(1, 0.7, 1);
        d.updateMatrix(); inst2.setMatrixAt(n2++, d.matrix);
      }
    }
    inst.count = n; inst2.count = n2;
    inst.instanceMatrix.needsUpdate = true; inst2.instanceMatrix.needsUpdate = true;
    g.add(inst); g.add(inst2);
    /* 입구 횃불 기둥 */
    const wood = NH.Parts.clay('#6b4620', { roughness: 0.9 });
    for (const gp of (gaps || [])){
      for (const s of [-1, 1]){
        const a = gp + s * (gapHalf(gp) + 0.04);
        const px = Math.cos(a) * (radius + 0.15), pz = Math.sin(a) * (radius + 0.15);
        const post = NH.Parts.cyl(0.09, 0.12, 1.7, wood, 6);
        post.position.set(px, 0.85, pz);
        g.add(post);
        const pot = NH.Parts.cyl(0.17, 0.12, 0.2, NH.Parts.clay('#4a3b2a', { roughness: 0.85 }), 8);
        pot.position.set(px, 1.72, pz); g.add(pot);
        const flame = NH.Parts.cone(0.16, 0.4, NH.Parts.clay('#ff9a3c', { emissive: '#ff7a1a', emissiveIntensity: 1.9, roughness: 0.4 }), 6);
        flame.position.set(px, 2.02, pz); g.add(flame);
        const glow = NH.Parts.glowSprite('#ff9a3c', 1.9, 0.6);
        glow.position.set(px, 2.0, pz); g.add(glow);
        const band = NH.Parts.torus(0.14, 0.02, NH.Parts.clay('#ffcf5c', { roughness: 0.5, metalness: 0.4 }), 10);
        band.position.set(px, 1.6, pz); band.rotation.x = Math.PI / 2; g.add(band);
      }
    }
    return g;
  },

  /* ---------- 무리 거점 랜드마크 ---------- */
  campLandmark(kind, name){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#7a5230', { roughness: 0.9 });
    const woodDark = NH.Parts.clay('#5b3d22', { roughness: 0.92 });
    const stone = NH.Parts.clay('#7b839f', { roughness: 0.9, map: NH.Parts.tex('rock') });
    const bone = NH.Parts.clay('#fff4d8', { roughness: 0.5 });
    /* 거점 표시 링 */
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.16, 32),
      new THREE.MeshBasicMaterial({ color: '#ffcf5c', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
    g.add(ring);
    if (kind === 'flag'){
      const pole = NH.Parts.cyl(0.07, 0.09, 2.3, wood, 6); pole.position.y = 1.15; g.add(pole);
      const cloth = NH.Parts.box(0.02, 0.52, 0.9, NH.Parts.clay('#cf4552', { roughness: 0.8, side: THREE.DoubleSide }));
      cloth.position.set(0, 1.95, 0.45); g.add(cloth);
      const tip = NH.Parts.sph(0.08, NH.Parts.clay('#ffcf5c', { metalness: 0.4, roughness: 0.4 }), 8);
      tip.position.y = 2.32; g.add(tip);
      for (let i = 0; i < 3; i++){
        const rk = NH.Parts.ico(0.16, stone, 0);
        const a = (i / 3) * Math.PI * 2;
        rk.position.set(Math.cos(a) * 0.34, 0.1, Math.sin(a) * 0.34);
        g.add(rk);
      }
    } else if (kind === 'totem'){
      const base = NH.Parts.cyl(0.34, 0.4, 0.2, stone, 8); base.position.y = 0.1; g.add(base);
      const post = NH.Parts.cyl(0.13, 0.16, 1.6, woodDark, 6); post.position.y = 0.95; g.add(post);
      const skull = NH.Parts.sph(0.22, bone, 12); skull.position.y = 1.78; skull.scale.set(1.15, 0.92, 0.9); g.add(skull);
      /* 아래턱 · 뿔 — 고양이 머리처럼 보이지 않게 */
      const jaw = NH.Parts.box(0.24, 0.1, 0.2, bone); jaw.position.set(0, 1.62, 0.08); g.add(jaw);
      for (const s of [-1, 1]){
        const horn = NH.Parts.cone(0.05, 0.26, bone, 5);
        horn.position.set(s * 0.2, 1.98, -0.02); horn.rotation.z = s * 0.75; g.add(horn);
      }
      for (const s of [-1, 1]){
        const eye = NH.Parts.ico(0.055, NH.Parts.clay('#241226', { roughness: 0.9 }), 0);
        eye.position.set(s * 0.09, 1.82, 0.17); eye.scale.set(1.3, 0.9, 0.6); g.add(eye);
        const feather = NH.Parts.cone(0.05, 0.34, NH.Parts.clay(s < 0 ? '#8f6ad6' : '#63d6c0', { roughness: 0.7 }), 4);
        feather.position.set(s * 0.24, 1.9, -0.08); feather.rotation.z = s * 1.1; g.add(feather);
      }
      const hornA = NH.Parts.cone(0.05, 0.22, bone, 4); hornA.position.set(-0.16, 2.02, 0); hornA.rotation.z = 0.5; g.add(hornA);
      const hornB = NH.Parts.cone(0.05, 0.22, bone, 4); hornB.position.set(0.16, 2.02, 0); hornB.rotation.z = -0.5; g.add(hornB);
    } else if (kind === 'campfire'){
      const fire = this.campfire();
      fire.scale.setScalar(0.8);
      g.add(fire);
      g.userData.fire = fire;
      for (let i = 0; i < 3; i++){
        const log = NH.Parts.cyl(0.08, 0.08, 0.7, woodDark, 6);
        log.position.set(Math.cos(i * 2.1) * 0.75, 0.12, Math.sin(i * 2.1) * 0.75);
        log.rotation.z = Math.PI / 2; log.rotation.y = i * 2.1; g.add(log);
      }
      const skull = NH.Parts.sph(0.16, bone, 10); skull.position.set(0.8, 0.16, -0.5); skull.scale.set(1, 0.9, 1); g.add(skull);
    } else if (kind === 'stones'){
      const sizes = [0.55, 0.4, 0.3, 0.22];
      let y = 0;
      sizes.forEach((s, i) => {
        const rk = NH.Parts.ico(s, i % 2 ? stone : NH.Parts.clay('#6f6a5f', { roughness: 0.95, map: NH.Parts.tex('rock') }), 0);
        rk.position.set((Math.random() - 0.5) * 0.16, y + s * 0.55, (Math.random() - 0.5) * 0.16);
        rk.rotation.set(Math.random(), Math.random() * 3, Math.random());
        rk.scale.set(1.1, 0.75, 1);
        g.add(rk);
        y += s * 0.95;
      });
      const banner = NH.Parts.cyl(0.04, 0.05, 1.1, woodDark, 5);
      banner.position.set(-0.7, 0.55, 0.3); g.add(banner);
      const cloth = NH.Parts.box(0.02, 0.3, 0.44, NH.Parts.clay('#8f6ad6', { roughness: 0.8 }));
      cloth.position.set(-0.7, 0.92, 0.52); g.add(cloth);
    } else { /* altar — 보스 제단 */
      const base = NH.Parts.cyl(0.9, 1.05, 0.24, stone, 12); base.position.y = 0.12; g.add(base);
      const step = NH.Parts.cyl(0.6, 0.72, 0.2, stone, 12); step.position.y = 0.32; g.add(step);
      const pillar = NH.Parts.box(0.36, 0.9, 0.36, NH.Parts.clay('#5a5f80', { roughness: 0.9 })); pillar.position.y = 0.86; g.add(pillar);
      const gem = NH.Parts.star(0.3, NH.Parts.clay('#ff6b8a', { emissive: '#ff3b5c', emissiveIntensity: 1.4, roughness: 0.3 }), 0.08);
      gem.position.y = 1.5; g.add(gem);
      const glow = NH.Parts.glowSprite('#ff5d78', 2.6, 0.55); glow.position.y = 1.5; g.add(glow);
      for (let i = 0; i < 4; i++){
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const candle = NH.Parts.cyl(0.05, 0.06, 0.3, bone, 6);
        candle.position.set(Math.cos(a) * 0.7, 0.5, Math.sin(a) * 0.7); g.add(candle);
        const fl = NH.Parts.cone(0.06, 0.16, NH.Parts.clay('#ffcf5c', { emissive: '#ff9a3c', emissiveIntensity: 1.6 }), 5);
        fl.position.set(Math.cos(a) * 0.7, 0.72, Math.sin(a) * 0.7); g.add(fl);
      }
    }
    g.userData.kind = kind;
    return g;
  },

  /* ================= 5차 마을 시설 ================= */
  /* --- 오브 변환기: 크리스탈 기둥 + 회전 마법진 --- */
  converter(){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#6a6f92', { roughness: 0.85, map: NH.Parts.tex('rock') });
    const stoneDark = NH.Parts.clay('#4a4e6c', { roughness: 0.9, map: NH.Parts.tex('rock') });
    const gold = NH.Parts.clay('#ffcf5c', { roughness: 0.4, metalness: 0.4 });
    const cryMat = NH.Parts.clay('#C084FC', { emissive: '#A855F7', emissiveIntensity: 1.5, roughness: 0.22, transparent: true, opacity: 0.92 });
    const cryMat2 = NH.Parts.clay('#67E8F9', { emissive: '#22D3EE', emissiveIntensity: 1.3, roughness: 0.2, transparent: true, opacity: 0.9 });

    const base = NH.Parts.cyl(0.78, 0.9, 0.24, stoneDark, 14); base.position.y = 0.12; g.add(base);
    const step = NH.Parts.cyl(0.58, 0.68, 0.16, stone, 14); step.position.y = 0.32; g.add(step);
    const ring = NH.Parts.torus(0.62, 0.035, gold, 20);
    ring.position.y = 0.4; ring.rotation.x = Math.PI / 2; g.add(ring);
    /* 중앙 크리스탈 */
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), cryMat);
    core.position.y = 1.15; core.scale.set(0.8, 1.9, 0.8); core.castShadow = true;
    g.add(core);
    /* 주변 작은 크리스탈 4개 */
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), i % 2 ? cryMat2 : cryMat);
      c.position.set(Math.cos(a) * 0.46, 0.55, Math.sin(a) * 0.46);
      c.scale.set(0.8, 1.5, 0.8);
      c.rotation.y = a;
      g.add(c);
    }
    /* 회전 마법진 링 2개 */
    const r1 = NH.Parts.torus(0.5, 0.026, NH.Parts.clay('#C4B5FD', { emissive: '#A78BFA', emissiveIntensity: 1.4, roughness: 0.3 }), 24);
    r1.position.y = 1.0; r1.rotation.x = Math.PI / 2; g.add(r1);
    const r2 = NH.Parts.torus(0.66, 0.018, NH.Parts.clay('#A5F3FC', { emissive: '#22D3EE', emissiveIntensity: 1.4, roughness: 0.3 }), 26);
    r2.position.y = 1.42; r2.rotation.x = 1.2; g.add(r2);
    const glow = NH.Parts.glowSprite('#C084FC', 2.6, 0.5); glow.position.y = 1.15; g.add(glow);
    NH.Parts.addOutline(g, 0.3, 1.04);
    g.userData = { crystal: core, ring1: r1, ring2: r2, glow };
    return g;
  },

  /* --- 청사진 건설 부지 (잠금 패드) --- */
  buildPad(color, icon){
    const g = new THREE.Group();
    const blue = color || '#60A5FA';
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.35, 32),
      new THREE.MeshBasicMaterial({ color: blue, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; g.add(disc);
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(1.28, 1.42, 40),
      new THREE.MeshBasicMaterial({ color: blue, transparent: true, opacity: 1.0, side: THREE.DoubleSide, depthWrite: false })
    );
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.04; g.add(rim);
    /* 모서리 말목 */
    const wood = NH.Parts.clay('#8a6a45', { roughness: 0.9 });
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = NH.Parts.cyl(0.05, 0.06, 0.36, wood, 5);
      post.position.set(Math.cos(a) * 1.28, 0.18, Math.sin(a) * 1.28);
      g.add(post);
    }
    /* 홀로그램 청사진 두루마리 + 집/망치 윤곽 */
    const holoMat = new THREE.MeshBasicMaterial({ color: '#BFDBFE', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const holo = new THREE.Group(); holo.position.y = 1.05;
    if (icon === 'hammer'){
      const hm = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), new THREE.MeshBasicMaterial({ color: blue, wireframe: true, transparent: true, opacity: 0.85 }));
      hm.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.22), new THREE.MeshBasicMaterial({ color: blue, wireframe: true, transparent: true, opacity: 0.85 }));
      head.position.y = 0.4; hm.add(head);
      hm.rotation.z = -0.42;
      holo.add(hm);
    } else if (icon === 'wheat'){
      const wm = new THREE.Group();
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.7, 5), new THREE.MeshBasicMaterial({ color: blue, wireframe: true, transparent: true, opacity: 0.85 }));
      wm.add(stalk);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), new THREE.MeshBasicMaterial({ color: '#FDE68A', wireframe: true, transparent: true, opacity: 0.9 }));
      ear.position.y = 0.44; wm.add(ear);
      wm.position.y = 0.05;
      holo.add(wm);
    } else if (icon === 'bread'){
      const bm = new THREE.Group();
      const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFB347', wireframe: true, transparent: true, opacity: 0.85 }));
      loaf.scale.set(1.4, 0.7, 1); bm.add(loaf);
      const cut = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: '#FFF3DC', wireframe: true, transparent: true, opacity: 0.8 }));
      cut.position.set(0, 0.15, 0); bm.add(cut);
      holo.add(bm);
    } else {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.6), new THREE.MeshBasicMaterial({ color: '#93C5FD', wireframe: true, transparent: true, opacity: 0.75 }));
      holo.add(cube);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.34, 4), new THREE.MeshBasicMaterial({ color: '#BFDBFE', wireframe: true, transparent: true, opacity: 0.6 }));
      roof.position.y = 0.38; roof.rotation.y = Math.PI / 4; holo.add(roof);
    }
    const glow = NH.Parts.glowSprite(blue, 2.0, 0.35); glow.position.y = -0.2; holo.add(glow);
    g.add(holo);
    g.userData = { disc, rim, holo, glow };
    return g;
  },

  /* --- 해금 후 솟아오르는 버프 석상 --- */
  statue(){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#8b93b5', { roughness: 0.85, map: NH.Parts.tex('rock') });
    const stoneDark = NH.Parts.clay('#5d6485', { roughness: 0.9, map: NH.Parts.tex('rock') });
    const gold = NH.Parts.clay('#ffcf5c', { roughness: 0.35, metalness: 0.5 });
    const catMat = NH.Parts.clay('#FFF0D9', { roughness: 0.55 });
    const base = NH.Parts.cyl(0.8, 0.95, 0.3, stoneDark, 12); base.position.y = 0.15; g.add(base);
    const ped = NH.Parts.cyl(0.5, 0.66, 0.7, stone, 12); ped.position.y = 0.62; g.add(ped);
    const band = NH.Parts.torus(0.54, 0.04, gold, 16); band.position.y = 0.9; band.rotation.x = Math.PI / 2; g.add(band);
    /* 고양이 석상 */
    const body = NH.Parts.sph(0.34, catMat, 16); body.position.y = 1.35; body.scale.set(1, 1.15, 0.9); g.add(body);
    const head = NH.Parts.sph(0.28, catMat, 16); head.position.y = 1.85; g.add(head);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.12, 0.26, catMat, 4);
      ear.position.set(s * 0.16, 2.1, 0); ear.rotation.z = s * 0.22; g.add(ear);
      const eye = NH.Parts.sph(0.045, NH.Parts.clay('#2a2440', { roughness: 0.4 }), 8);
      eye.position.set(s * 0.1, 1.88, 0.25); g.add(eye);
    }
    const star = NH.Parts.star(0.2, NH.Parts.clay('#ffd166', { emissive: '#ffcf5c', emissiveIntensity: 1.2, roughness: 0.35 }), 0.05);
    star.position.set(0, 2.32, 0); g.add(star);
    const glow = NH.Parts.glowSprite('#FFD166', 3.0, 0.5); glow.position.y = 1.6; g.add(glow);
    NH.Parts.addOutline(g, 0.28, 1.04);
    g.userData = { star, glow };
    g.scale.setScalar(0.01);
    return g;
  },

  /* ================= 밀밭 ================= */
  /* 밭이랑 (갈색 흙 + 이랑 골 + 나무 테두리) */
  wheatPatch(w, d){
    const g = new THREE.Group();
    const soil = NH.Parts.clay('#A47148', { map: NH.Parts.tex('soil'), roughness: 0.96 });
    const soilDark = NH.Parts.clay('#7F4F24', { map: NH.Parts.tex('soil'), roughness: 0.97 });
    const wood = NH.Parts.clay('#9A7040', { roughness: 0.88, map: NH.Parts.tex('bark') });
    const bed = NH.Parts.box(w, 0.16, d, soilDark);
    bed.position.y = 0.08; bed.receiveShadow = true; g.add(bed);
    /* 이랑 ridges — 둥근 흙두둑 */
    const rows = 6;
    const step = d / rows;
    for (let i = 0; i < rows; i++){
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, w - 0.5, 10, 1, false), soil);
      ridge.rotation.z = Math.PI / 2;
      ridge.position.set(0, 0.2, -d / 2 + step * (i + 0.5));
      ridge.scale.set(1, 1, 0.82);
      ridge.receiveShadow = true;
      g.add(ridge);
      /* 이랑 사이 그늘 골 */
      const furrow = NH.Parts.box(w - 0.34, 0.04, step * 0.2, NH.Parts.clay('#6B4220', { roughness: 0.98 }));
      furrow.position.set(0, 0.14, -d / 2 + step * (i + 0.85));
      g.add(furrow);
      /* 흙덩이 */
      for (let k = 0; k < 4; k++){
        const clod = NH.Parts.ico(0.07 + Math.random() * 0.05, soilDark, 0);
        clod.position.set((Math.random() - 0.5) * (w - 0.9), 0.24, -d / 2 + step * (i + 0.5) + (Math.random() - 0.5) * step * 0.3);
        g.add(clod);
      }
    }
    /* 나무 테두리 */
    for (const s of [-1, 1]){
      const p1 = NH.Parts.box(w + 0.2, 0.2, 0.14, wood);
      p1.position.set(0, 0.1, s * (d / 2 + 0.04)); g.add(p1);
      const p2 = NH.Parts.box(0.14, 0.2, d + 0.2, wood);
      p2.position.set(s * (w / 2 + 0.04), 0.1, 0); g.add(p2);
    }
    /* 모서리 기둥 */
    for (const sx of [-1, 1]){
      for (const sz of [-1, 1]){
        const p = NH.Parts.cyl(0.08, 0.1, 0.42, wood, 5);
        p.position.set(sx * (w / 2 + 0.04), 0.21, sz * (d / 2 + 0.04));
        g.add(p);
        const cap = NH.Parts.cone(0.09, 0.14, wood, 4);
        cap.position.set(sx * (w / 2 + 0.04), 0.47, sz * (d / 2 + 0.04));
        cap.rotation.y = Math.PI / 4; g.add(cap);
      }
    }
    /* 자갈 */
    for (let i = 0; i < 8; i++){
      const r = NH.Parts.ico(0.06 + Math.random() * 0.05, NH.Parts.clay('#9AA3B2', { roughness: 0.9 }), 0);
      r.position.set((Math.random() - 0.5) * w, 0.2, (Math.random() - 0.5) * d);
      g.add(r);
    }
    NH.Parts.addOutline(g, 0.2, 1.03);
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* 밀밭 바탕 — 빽빽한 밀 이삭 (InstancedMesh 1드로우, 상호작용 없음) */
  wheatTufts(n, w, d){
    const geo = new THREE.ConeGeometry(0.075, 1.06, 4, 1, true);
    geo.translate(0, 0.53, 0);
    const mat = NH.Parts.clay('#F2CC8F', { roughness: 0.82, side: THREE.DoubleSide });
    const inst = new THREE.InstancedMesh(geo, mat, n);
    const dummy = new THREE.Object3D();
    const cols = [new THREE.Color('#F2CC8F'), new THREE.Color('#E6C047'), new THREE.Color('#D9AE3F'), new THREE.Color('#F7D96B')];
    for (let i = 0; i < n; i++){
      const x = (Math.random() - 0.5) * (w - 0.5);
      const z = (Math.random() - 0.5) * (d - 0.5);
      dummy.position.set(x, 0.2, z);
      dummy.rotation.set((Math.random() - 0.5) * 0.16, Math.random() * 6, (Math.random() - 0.5) * 0.16);
      const s = 0.82 + Math.random() * 0.42;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, cols[i % cols.length]);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.castShadow = false;
    inst.receiveShadow = false;
    return inst;
  },

  /* ============================================================
   * 9-1차: 거점 표지판 (나무 기둥 + 크림 팻말)
   * ============================================================ */
  hubSign(text, color){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#8D5B4C', { roughness: 0.9, map: NH.Parts.tex('bark') });
    const woodD = NH.Parts.clay('#6F4518', { roughness: 0.92 });
    for (const s of [-1, 1]){
      const post = NH.Parts.cyl(0.09, 0.11, 2.1, wood, 7);
      post.position.set(s * 0.78, 1.05, 0); g.add(post);
      const cap = NH.Parts.cone(0.12, 0.18, woodD, 5);
      cap.position.set(s * 0.78, 2.2, 0); g.add(cap);
    }
    const beam = NH.Parts.box(1.9, 0.16, 0.18, woodD); beam.position.set(0, 1.95, 0); g.add(beam);
    /* 팻말 (캔버스 텍스처) */
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#FFFDF7'; x.fillRect(0, 0, 512, 160);
    x.strokeStyle = '#92400E'; x.lineWidth = 10; x.strokeRect(6, 6, 500, 148);
    x.fillStyle = color || '#FFB703';
    x.fillRect(14, 96, 484, 44);
    x.fillStyle = '#4A3418';
    x.font = 'bold 74px Jua, Pretendard, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 256, 66);
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.56), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide }));
    board.position.set(0, 1.5, 0.1);
    board.castShadow = false;
    g.add(board);
    const back = NH.Parts.box(1.86, 0.6, 0.08, woodD); back.position.set(0, 1.5, 0.02); g.add(back);
    NH.Parts.addOutline(g, 0.16, 1.02);
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* ============================================================
   * 9-1차: 미해금 부지 차단 더미 (통나무 · 밧줄 · 건설 자재)
   * ============================================================ */
  plotPile(kind){
    const g = new THREE.Group();
    const logA = NH.Parts.clay('#B07D4F', { map: NH.Parts.tex('bark'), roughness: 0.9 });
    const logB = NH.Parts.clay('#7F5539', { roughness: 0.92 });
    const rope = NH.Parts.clay('#DDA15E', { roughness: 0.95 });
    const tool = NH.Parts.clay('#BC4749', { roughness: 0.8 });
    const metal = NH.Parts.clay('#6C757D', { roughness: 0.5, metalness: 0.4 });
    const cream = NH.Parts.clay('#F4EAD5', { roughness: 0.9 });
    const t = kind == null ? 0 : kind;

    /* 통나무 단 — 가로로 3개씩 2단 */
    for (let i = 0; i < 3; i++){
      const log = NH.Parts.cyl(0.17, 0.17, 1.0, i % 2 ? logA : logB, 8);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.2, -0.22 + i * 0.22);
      g.add(log);
      const end = NH.Parts.cyl(0.175, 0.175, 0.04, cream, 8);
      end.rotation.z = Math.PI / 2; end.position.set(0.5, 0.2, -0.22 + i * 0.22); g.add(end);
    }
    for (let i = 0; i < 2; i++){
      const log = NH.Parts.cyl(0.16, 0.16, 0.92, logA, 8);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.52, -0.12 + i * 0.24);
      g.add(log);
    }
    /* 밧줄 코일 */
    for (let i = 0; i < 3; i++){
      const c = NH.Parts.torus(0.26 - i * 0.03, 0.045, rope, 16);
      c.rotation.x = Math.PI / 2; c.position.set(0.55, 0.05 + i * 0.07, 0.42); g.add(c);
    }
    /* 건설 자재 상자 + 도구 */
    const crate = NH.Parts.box(0.44, 0.36, 0.4, NH.Parts.clay('#B98A5E', { roughness: 0.9 }));
    crate.position.set(-0.55, 0.18, 0.42); crate.rotation.y = 0.3; g.add(crate);
    const lid = NH.Parts.box(0.46, 0.05, 0.42, logB); lid.position.set(-0.55, 0.38, 0.42); lid.rotation.y = 0.3; g.add(lid);
    /* 망치/삽 */
    const handle = NH.Parts.cyl(0.028, 0.032, 0.66, logB, 6);
    handle.position.set(0.1, 0.34, 0.5); handle.rotation.z = 0.9; g.add(handle);
    const head = NH.Parts.box(0.2, 0.12, 0.1, metal);
    head.position.set(-0.18, 0.62, 0.5); head.rotation.z = 0.9; g.add(head);
    if (t % 2 === 0){
      const spade = NH.Parts.box(0.18, 0.3, 0.04, metal);
      spade.position.set(0.42, 0.5, 0.32); spade.rotation.z = -0.4; g.add(spade);
    } else {
      const bucket = NH.Parts.cyl(0.16, 0.13, 0.22, tool, 10);
      bucket.position.set(0.6, 0.12, -0.5); g.add(bucket);
    }
    NH.Parts.addOutline(g, 0.18, 1.04);
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* 납품 존 표시 (노란 링 + 화살표) */
  depositMark(color){
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.25, 32),
      new THREE.MeshBasicMaterial({ color: color || '#FFD166', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 4),
      new THREE.MeshBasicMaterial({ color: color || '#FFD166', transparent: true, opacity: 0.75, depthWrite: false }));
    arrow.rotation.x = Math.PI; arrow.position.y = 0.62; g.add(arrow);
    g.userData = { ring, arrow };
    return g;
  },

  /* 밀 포기 1개 — 밑동(stump) + 자라는 줄기(grow) + 잘린 상단 1메쉬 */
  wheatPlant(){
    const root = new THREE.Group();
    const GREEN = { s: '#6FCB5C', l: '#8FE07A', e: '#BFD96A' };
    const GOLD = { s: '#E6C047', l: '#D9AE3F', e: '#F7D96B' };
    const stalkMat = NH.Parts.clay(GREEN.s, { roughness: 0.78 });
    const leafMat = NH.Parts.clay(GREEN.l, { roughness: 0.75 });
    const earMat = NH.Parts.clay(GREEN.e, { map: NH.Parts.tex('grain'), roughness: 0.7, emissive: '#7a5a10', emissiveIntensity: 0.06 });

    /* --- 밑동 --- */
    const base = new THREE.Group();
    const stub = NH.Parts.cyl(0.035, 0.05, 0.18, NH.Parts.clay('#9CA84E', { roughness: 0.85 }), 6);
    stub.position.y = 0.09; base.add(stub);
    const soilRing = NH.Parts.torus(0.1, 0.026, NH.Parts.clay('#6E4529', { roughness: 0.95 }), 9);
    soilRing.position.y = 0.03; soilRing.rotation.x = Math.PI / 2; base.add(soilRing);
    base.visible = false;
    root.add(base);

    /* --- 줄기 · 이삭 --- */
    const grow = new THREE.Group();
    root.add(grow);
    const stalk = NH.Parts.cyl(0.028, 0.045, 0.92, stalkMat, 6);
    stalk.position.y = 0.46; grow.add(stalk);
    /* 마디 2개 */
    for (const y of [0.3, 0.62]){
      const kn = NH.Parts.torus(0.042, 0.012, leafMat, 7);
      kn.position.y = y; kn.rotation.x = Math.PI / 2; grow.add(kn);
    }
    /* 잎 2장 */
    for (let i = 0; i < 2; i++){
      const lf = NH.Parts.box(0.05, 0.34, 0.02, leafMat);
      lf.position.set(i ? 0.09 : -0.09, 0.4 + i * 0.16, 0);
      lf.rotation.z = i ? -0.35 : 0.35;
      lf.rotation.y = i ? 1.1 : -1.1;
      grow.add(lf);
    }
    /* 이삭 (낟알 8개 + 수염) */
    const ear = new THREE.Group();
    ear.position.y = 0.94;
    const grainGeo = new THREE.SphereGeometry(0.045, 6, 5);
    for (let i = 0; i < 8; i++){
      const k = i / 7;
      const y = k * 0.26;
      const ang = i * 1.9;
      const gr = new THREE.Mesh(grainGeo, earMat);
      gr.position.set(Math.cos(ang) * 0.035, y, Math.sin(ang) * 0.035);
      gr.scale.set(0.9, 1.5, 0.9);
      gr.castShadow = true;
      ear.add(gr);
    }
    const tipGrain = NH.Parts.cone(0.045, 0.12, earMat, 6);
    tipGrain.position.y = 0.32; ear.add(tipGrain);
    for (let i = 0; i < 7; i++){
      const a = (i / 7) * Math.PI * 2;
      const awn = NH.Parts.box(0.008, 0.2, 0.008, NH.Parts.clay('#F3E3A0', { roughness: 0.7 }));
      awn.position.set(Math.cos(a) * 0.04, 0.34, Math.sin(a) * 0.04);
      awn.rotation.set(Math.sin(a) * 0.34, 0, -Math.cos(a) * 0.34);
      ear.add(awn);
    }
    grow.add(ear);
    NH.Parts.addOutline(grow, 0.16, 1.06);

    /* --- 잘린 상단 메쉬 1개 --- */
    const cutTop = NH.Parts.cone(0.075, 0.5, earMat, 6);
    cutTop.visible = false;
    root.add(cutTop);

    root.userData = {
      base, grow, ear, cutTop, stalk, mats: NH.Parts.collectMats(root),
      stalkMat, leafMat, earMat, GREEN, GOLD
    };
    return root;
  },

  /* ================= 빵집 (SD 둥근 벽돌 화덕 + 진열대) ================= */
  bakery(){
    const g = new THREE.Group();
    const brick = NH.Parts.clay('#D98A5B', { map: NH.Parts.tex('brick'), roughness: 0.86 });
    const brickDark = NH.Parts.clay('#B96C43', { map: NH.Parts.tex('brick'), roughness: 0.9 });
    const stone = NH.Parts.clay('#8F8B82', { map: NH.Parts.tex('rock'), roughness: 0.9 });
    const stoneDark = NH.Parts.clay('#6E6A62', { map: NH.Parts.tex('rock'), roughness: 0.92 });
    const wood = NH.Parts.clay('#9a7040', { map: NH.Parts.tex('bark'), roughness: 0.88 });
    const woodDark = NH.Parts.clay('#6E4A28', { roughness: 0.9 });
    const cream = NH.Parts.clay('#FFF3DC', { roughness: 0.8 });
    const red = NH.Parts.clay('#E8503F', { roughness: 0.7 });
    const breadMat = NH.Parts.clay('#C98A3E', { map: NH.Parts.tex('breadcrust'), roughness: 0.7 });

    /* --- 받침 --- */
    const plinth = NH.Parts.cyl(1.75, 1.9, 0.2, stoneDark, 18); plinth.position.y = 0.1; g.add(plinth);
    const step = NH.Parts.cyl(1.2, 1.45, 0.16, stone, 16); step.position.y = 0.26; g.add(step);
    /* 부조 돌 4개 */
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2 + 0.26;
      const s = NH.Parts.ico(0.13, stone, 0);
      s.position.set(Math.cos(a) * 1.6, 0.2, Math.sin(a) * 1.6);
      s.scale.set(1.2, 0.6, 1.1); g.add(s);
    }

    /* --- 둥근 벽돌 화덕 돔 --- */
    const oven = new THREE.Group();
    oven.position.y = 0.34;
    g.add(oven);
    const dome = NH.Parts.sph(1.16, brick, 20);
    dome.position.y = 0.86; dome.scale.set(1, 0.95, 1); oven.add(dome);
    /* 돔 아래 벽돌단 */
    const ringA = NH.Parts.cyl(1.16, 1.2, 0.3, brickDark, 20); ringA.position.y = 0.2; oven.add(ringA);
    const ringB = NH.Parts.cyl(1.08, 1.14, 0.14, stone, 20); ringB.position.y = 0.4; oven.add(ringB);
    /* 돔 이음새 테두리 2개 */
    for (const [y, r] of [[0.62, 1.1], [1.28, 0.78]]){
      const band = NH.Parts.torus(r, 0.035, brickDark, 20);
      band.position.y = y; band.rotation.x = Math.PI / 2; oven.add(band);
    }
    /* --- 아치 입구 --- */
    const mouth = new THREE.Group();
    mouth.position.set(0, 0.62, 1.02);
    oven.add(mouth);
    const archOuter = NH.Parts.torus(0.46, 0.13, brickDark, 16);
    archOuter.rotation.x = 0; mouth.add(archOuter);
    const archInner = NH.Parts.torus(0.34, 0.05, stone, 14);
    archInner.position.z = 0.05; mouth.add(archInner);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(0.4, 18), new THREE.MeshBasicMaterial({ color: '#2A1408' }));
    dark.position.z = -0.02; mouth.add(dark);
    const emberMat = new THREE.MeshBasicMaterial({ color: '#FF8A3C', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const ember = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), emberMat);
    ember.position.set(0, -0.06, 0.03); mouth.add(ember);
    const mouthGlow = NH.Parts.glowSprite('#FF8A3C', 1.5, 0.55);
    mouthGlow.position.set(0, 0.5, 1.1); oven.add(mouthGlow);
    /* 화덕 앞 선반 */
    const lip = NH.Parts.box(1.0, 0.12, 0.34, stone); lip.position.set(0, 0.42, 1.28); oven.add(lip);
    /* --- 굴뚝 + 연기 --- */
    const chimney = NH.Parts.cyl(0.26, 0.32, 1.1, brickDark, 12);
    chimney.position.set(0, 2.0, -0.4); oven.add(chimney);
    const chimCap = NH.Parts.cyl(0.36, 0.3, 0.14, brick, 12); chimCap.position.set(0, 2.6, -0.4); oven.add(chimCap);
    const chimRing = NH.Parts.torus(0.3, 0.03, stone, 12); chimRing.position.set(0, 2.3, -0.4); chimRing.rotation.x = Math.PI / 2; oven.add(chimRing);
    const smoke = [];
    for (let i = 0; i < 4; i++){
      const p = NH.Parts.glowSprite('#FFFFFF', 0.6 + i * 0.18, 0.3 - i * 0.045);
      p.position.set((Math.random() - 0.5) * 0.16, 2.75 + i * 0.32, -0.4);
      p.material.blending = THREE.NormalBlending;
      oven.add(p);
      smoke.push({ sp: p, base: p.position.y, ph: i * 1.4 });
    }
    NH.Parts.addOutline(dome, 0.3, 1.04);
    NH.Parts.addOutline(chimney, 0.24, 1.05);

    /* --- 위쪽 진행 게이지 --- */
    const gauge = new THREE.Group();
    gauge.position.set(0, 3.15, 0.42);
    const gBg = NH.Parts.box(1.14, 0.17, 0.06, new THREE.MeshBasicMaterial({ color: '#1b1230' }));
    gBg.material = new THREE.MeshBasicMaterial({ color: '#1b1230' });
    gauge.add(gBg);
    const gFrame = NH.Parts.box(1.26, 0.29, 0.04, new THREE.MeshBasicMaterial({ color: '#090d16' }));
    gFrame.position.z = -0.03; gauge.add(gFrame);
    const gFill = NH.Parts.box(1.06, 0.11, 0.04, new THREE.MeshBasicMaterial({ color: '#FFB347' }));
    gFill.position.z = 0.04; gauge.add(gFill);
    const gBread = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), breadMat);
    gBread.scale.set(1.4, 0.8, 0.8);
    gBread.position.set(0.78, 0, 0);
    gauge.add(gBread);
    oven.add(gauge);

    /* --- 투입 존 (나무 바구니 + 밀) --- */
    const input = new THREE.Group();
    input.position.set(0, 0, 2.35);
    g.add(input);
    const basket = NH.Parts.box(0.86, 0.3, 0.66, wood); basket.position.y = 0.16; input.add(basket);
    const rim = NH.Parts.box(0.94, 0.08, 0.74, woodDark); rim.position.y = 0.32; input.add(rim);
    for (let i = 0; i < 5; i++){
      const wb = NH.Parts.cyl(0.02, 0.03, 0.52, NH.Parts.clay('#F2CE5A', { roughness: 0.7 }), 5);
      wb.position.set(-0.24 + i * 0.12, 0.42, (i % 2 ? 0.08 : -0.08));
      wb.rotation.z = (i - 2) * 0.12;
      input.add(wb);
    }
    const inRing = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.9, 28),
      new THREE.MeshBasicMaterial({ color: '#FFD166', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    inRing.rotation.x = -Math.PI / 2; inRing.position.y = 0.04; input.add(inRing);

    /* --- 완성품 진열대 (2열 × 5행) --- */
    const table = new THREE.Group();
    table.position.set(3.15, 0, 0.1);
    g.add(table);
    const topBoard = NH.Parts.box(1.5, 0.14, 1.3, wood); topBoard.position.y = 0.92; table.add(topBoard);
    const topEdge = NH.Parts.box(1.58, 0.08, 1.38, woodDark); topEdge.position.y = 0.84; table.add(topEdge);
    for (const sx of [-1, 1]){
      for (const sz of [-1, 1]){
        const leg = NH.Parts.cyl(0.06, 0.075, 0.86, woodDark, 6);
        leg.position.set(sx * 0.6, 0.44, sz * 0.5);
        table.add(leg);
      }
    }
    /* 차양막 (빨강/크림 줄무늬) */
    /* 차양막은 진열대 빵을 가리므로 생략 — 대신 작은 우산 기둥만 뒤쪽에 */
    for (const sx of [-1, 1]){
      const pole = NH.Parts.cyl(0.035, 0.045, 1.7, woodDark, 5);
      pole.position.set(sx * 0.72, 1.0, -0.5);
      table.add(pole);
    }
    const canopy = NH.Parts.box(1.5, 0.06, 0.5, red);
    canopy.position.set(0, 1.84, -0.5);
    canopy.rotation.x = -0.12;
    table.add(canopy);
    const canopy2 = NH.Parts.box(1.5, 0.06, 0.16, cream);
    canopy2.position.set(0, 1.82, -0.2);
    table.add(canopy2);
    /* 빵 간판 */
    const signPost = NH.Parts.cyl(0.045, 0.055, 1.5, woodDark, 5);
    signPost.position.set(2.5, 0.75, 1.05); g.add(signPost);
    const sign = NH.Parts.box(0.62, 0.44, 0.07, cream);
    sign.position.set(2.5, 1.62, 1.05); g.add(sign);
    const signBread = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), breadMat);
    signBread.scale.set(1.5, 0.85, 0.5);
    signBread.position.set(2.5, 1.62, 1.1); g.add(signBread);

    NH.Parts.addOutline(g, 0.24, 1.03);
    g.userData = {
      oven, dome, mouth, ember, emberMat, mouthGlow, smoke, gauge, gFill, gBread,
      input, inRing, table, topBoard, mats: NH.Parts.collectMats(g)
    };
    return g;
  },

  /* ============================================================
   * 6-2차: 2차 가공 공장 3종 · 일꾼 오두막 · 수거 창고 · 무역선
   * ============================================================ */
  factory(kind){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#8F8B82', { map: NH.Parts.tex('rock'), roughness: 0.92 });
    const stoneD = NH.Parts.clay('#6E6A62', { map: NH.Parts.tex('rock'), roughness: 0.94 });
    const wood = NH.Parts.clay('#8D5B4C', { map: NH.Parts.tex('bark'), roughness: 0.88 });
    const woodD = NH.Parts.clay('#6F4518', { roughness: 0.9 });
    const brickM = NH.Parts.clay('#C0563F', { map: NH.Parts.tex('brick'), roughness: 0.88 });
    const iron = NH.Parts.clay('#94A3B8', { roughness: 0.35, metalness: 0.5 });
    const roof = NH.Parts.clay(kind === 'brickkiln' ? '#C85A32' : '#4A6B5D', { roughness: 0.9 });
    const cream = NH.Parts.clay('#F4EAD5', { roughness: 0.8 });
    const accent = NH.Parts.clay('#E09F3E', { roughness: 0.75 });
    const wheels = [];
    let fire = null, glowMat = null, blade = null;

    /* 공통 바닥 */
    const plinth = NH.Parts.cyl(1.5, 1.6, 0.18, stoneD, 16); plinth.position.y = 0.09; g.add(plinth);
    for (let i = 0; i < 8; i++){
      const a = (i / 8) * Math.PI * 2;
      const r = NH.Parts.ico(0.11, stone, 0);
      r.position.set(Math.cos(a) * 1.4, 0.16, Math.sin(a) * 1.4);
      r.scale.set(1.2, 0.6, 1.1); g.add(r);
    }

    if (kind === 'sawmill'){
      /* 제재소 — 나무 작업장 + 물레방아 + 톱날 */
      const body = NH.Parts.box(1.7, 1.1, 1.4, cream); body.position.y = 0.75; g.add(body);
      for (let i = 0; i < 4; i++){
        const beam = NH.Parts.box(0.09, 1.2, 0.09, woodD);
        beam.position.set(-0.78 + i * 0.52, 0.72, 0.72); g.add(beam);
      }
      const sill = NH.Parts.box(1.78, 0.14, 1.46, wood); sill.position.y = 0.16; g.add(sill);
      /* 박공 지붕 */
      const roofA = NH.Parts.box(2.2, 0.13, 0.95, roof); roofA.position.set(0, 1.45, -0.42); roofA.rotation.x = -0.55; g.add(roofA);
      const roofB = NH.Parts.box(2.2, 0.13, 0.95, roof); roofB.position.set(0, 1.45, 0.42); roofB.rotation.x = 0.55; g.add(roofB);
      const ridge = NH.Parts.box(2.24, 0.1, 0.16, cream); ridge.position.y = 1.76; g.add(ridge);
      /* 물레방아 (지붕 위로 솟게 · 안쪽 그룹을 Z축 회전) */
      const wheel = new THREE.Group();
      wheel.position.set(-1.5, 1.3, 0);
      wheel.rotation.y = Math.PI / 2;
      const inner = new THREE.Group();
      wheel.add(inner);
      const rim = NH.Parts.torus(0.66, 0.08, woodD, 18);
      inner.add(rim);
      for (let i = 0; i < 8; i++){
        const a = (i / 8) * Math.PI * 2;
        const spoke = NH.Parts.box(0.07, 1.24, 0.06, wood);
        spoke.rotation.z = a; inner.add(spoke);
        const paddle = NH.Parts.box(0.28, 0.18, 0.12, cream);
        paddle.position.set(Math.cos(a) * 0.64, Math.sin(a) * 0.64, 0);
        paddle.rotation.z = a; inner.add(paddle);
      }
      g.add(wheel); wheels.push(inner);
      /* 회전 톱날 — 지붕 위로 크게 솟는다 */
      const bladeG = new THREE.Group();
      bladeG.position.set(0.25, 1.95, 0.5);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 20), iron);
      disc.rotation.x = Math.PI / 2; bladeG.add(disc);
      const hub = NH.Parts.cyl(0.09, 0.09, 0.1, woodD, 8);
      hub.rotation.x = Math.PI / 2; bladeG.add(hub);
      for (let i = 0; i < 14; i++){
        const a = (i / 14) * Math.PI * 2;
        const tooth = NH.Parts.cone(0.06, 0.14, iron, 4);
        tooth.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0);
        tooth.rotation.z = a - Math.PI / 2; bladeG.add(tooth);
      }
      bladeG.rotation.x = 0.12;
      g.add(bladeG); blade = bladeG;
      /* 통나무 쌓기 */
      for (let i = 0; i < 3; i++){
        const log = NH.Parts.cyl(0.14, 0.14, 1.1, wood, 8);
        log.rotation.z = Math.PI / 2;
        log.position.set(0.9, 0.3 + (i > 1 ? 0.26 : 0), -0.9 + (i % 2) * 0.32);
        g.add(log);
      }
    } else if (kind === 'brickkiln'){
      /* 벽돌공장 — 벽돌 돔 가마 + 굴뚝 */
      const dome = NH.Parts.sph(1.05, brickM, 18);
      dome.position.y = 0.72; dome.scale.set(1, 0.9, 1); g.add(dome);
      const ring = NH.Parts.cyl(1.06, 1.14, 0.26, stone, 18); ring.position.y = 0.22; g.add(ring);
      const band = NH.Parts.torus(0.96, 0.04, stoneD, 18);
      band.position.y = 0.9; band.rotation.x = Math.PI / 2; g.add(band);
      const chim = NH.Parts.cyl(0.2, 0.25, 1.7, brickM, 12); chim.position.set(0, 1.5, -0.3); g.add(chim);
      const cap = NH.Parts.cyl(0.3, 0.24, 0.14, stoneD, 12); cap.position.set(0, 2.36, -0.3); g.add(cap);
      /* 가마 입구 */
      const mouth = new THREE.Group(); mouth.position.set(0, 0.55, 1.0); g.add(mouth);
      const arch = NH.Parts.torus(0.36, 0.1, stoneD, 14); mouth.add(arch);
      const dark = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), new THREE.MeshBasicMaterial({ color: '#2A1408' }));
      mouth.add(dark);
      glowMat = new THREE.MeshBasicMaterial({ color: '#FF8A3C', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
      const ember = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), glowMat);
      ember.position.z = 0.01; mouth.add(ember);
      fire = NH.Parts.glowSprite('#FF8A3C', 1.4, 0.5); fire.position.set(0, 0.7, 1.05); g.add(fire);
      /* 말리는 벽돌 쌓기 */
      for (let i = 0; i < 6; i++){
        const b = NH.Parts.box(0.3, 0.11, 0.17, brickM);
        b.position.set(0.95 + (i % 2) * 0.32, 0.22 + Math.floor(i / 2) * 0.12, -0.6 + (i % 3) * 0.1);
        b.rotation.y = i * 0.2; g.add(b);
      }
    } else {
      /* 용광로 — 돌 가마 + 붉은 불꽃 + 쇳물 홈 */
      const body = NH.Parts.cyl(0.95, 1.15, 1.3, stone, 14); body.position.y = 0.68; g.add(body);
      const top = NH.Parts.cyl(0.8, 0.95, 0.18, stoneD, 14); top.position.y = 1.38; g.add(top);
      const chim = NH.Parts.cyl(0.26, 0.34, 1.1, stoneD, 12); chim.position.set(0, 1.9, -0.25); g.add(chim);
      const glowRing = NH.Parts.torus(0.9, 0.05, NH.Parts.clay('#F97316', { roughness: 0.3, emissive: '#F97316', emissiveIntensity: 1.2 }), 16);
      glowRing.position.y = 0.35; glowRing.rotation.x = Math.PI / 2; g.add(glowRing);
      const mouth = new THREE.Group(); mouth.position.set(0, 0.55, 0.98); g.add(mouth);
      const arch = NH.Parts.torus(0.46, 0.12, stoneD, 16); mouth.add(arch);
      const dark = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshBasicMaterial({ color: '#1B0A04' }));
      mouth.add(dark);
      glowMat = new THREE.MeshBasicMaterial({ color: '#FB923C', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
      const flame = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), glowMat);
      flame.position.z = 0.01; mouth.add(flame);
      fire = NH.Parts.glowSprite('#FB923C', 2.6, 0.8); fire.position.set(0, 0.8, 1.05); g.add(fire);
      /* 몸통 발광 균열 띠 (어느 각도에서나 용광로로 읽히게) */
      for (const y of [0.95, 1.2]){
        const crack = NH.Parts.torus(0.98 - (y - 0.95) * 0.2, 0.045,
          NH.Parts.clay('#FB923C', { roughness: 0.3, emissive: '#F97316', emissiveIntensity: 1.4 }), 18);
        crack.position.y = y; crack.rotation.x = Math.PI / 2; g.add(crack);
      }
      /* 쇳물 홈 */
      const chute = NH.Parts.box(0.18, 0.09, 0.7, stoneD); chute.position.set(0.55, 0.16, 0.95); chute.rotation.y = -0.3; g.add(chute);
      const molten = NH.Parts.box(0.12, 0.03, 0.6, NH.Parts.clay('#FB923C', { emissive: '#F97316', emissiveIntensity: 1.2, roughness: 0.3 }));
      molten.position.set(0.55, 0.21, 0.95); molten.rotation.y = -0.3; g.add(molten);
      /* 강철 괴 */
      for (let i = 0; i < 2; i++){
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.09, 4), iron);
        bar.rotation.y = Math.PI / 4; bar.position.set(0.9, 0.28 + i * 0.1, 0.4); g.add(bar);
      }
    }

    /* 투입 바구니 + 진열대 (공통 · 로컬 좌표로 회전 영향) */
    const input = new THREE.Group();
    input.position.set(0, 0, 2.4); g.add(input);
    const crate = NH.Parts.box(0.9, 0.34, 0.7, wood); crate.position.y = 0.18; input.add(crate);
    const crateRim = NH.Parts.box(0.98, 0.08, 0.78, woodD); crateRim.position.y = 0.36; input.add(crateRim);
    const inRing = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.96, 26),
      new THREE.MeshBasicMaterial({ color: '#FFD166', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    inRing.rotation.x = -Math.PI / 2; inRing.position.y = 0.04; input.add(inRing);

    const table = new THREE.Group();
    table.position.set(2.75, 0, 0.1); g.add(table);
    const board = NH.Parts.box(1.4, 0.14, 1.24, wood); board.position.y = 0.92; table.add(board);
    const edge = NH.Parts.box(1.5, 0.08, 1.32, woodD); edge.position.y = 0.84; table.add(edge);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){
      const leg = NH.Parts.cyl(0.06, 0.075, 0.86, woodD, 6);
      leg.position.set(sx * 0.58, 0.44, sz * 0.48); table.add(leg);
    }
    const label = NH.Parts.box(1.0, 0.3, 0.06, accent);
    label.position.set(0, 1.72, -0.5); g.add(label);
    const badge = NH.Parts.box(0.32, 0.32, 0.08, cream);
    badge.position.set(0, 1.72, -0.46); g.add(badge);

    NH.Parts.addOutline(g, 0.26, 1.03);
    /* 연기 */
    const smoke = [];
    for (let i = 0; i < (kind === 'brickkiln' ? 4 : kind === 'smelter' ? 4 : 3); i++){
      const p = NH.Parts.glowSprite('#FFFFFF', 0.55 + i * 0.18, 0.28 - i * 0.045);
      p.position.set((Math.random() - 0.5) * 0.16, (kind === 'sawmill' ? 1.7 : 2.5) + i * 0.3, -0.3);
      p.material.blending = THREE.NormalBlending;
      g.add(p);
      smoke.push({ sp: p, base: p.position.y, ph: i * 1.4 });
    }
    g.userData = {
      kind, wheels, blade, fire, glowMat, smoke, input, table, inRing,
      mats: NH.Parts.collectMats(g)
    };
    return g;
  },

  /* 일꾼 고양이 오두막 (벌목꾼/광부/농부) */
  hut(kind){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#9A7040', { map: NH.Parts.tex('bark'), roughness: 0.88 });
    const woodD = NH.Parts.clay('#6E4A28', { roughness: 0.9 });
    const stone = NH.Parts.clay('#8F8B82', { map: NH.Parts.tex('rock'), roughness: 0.92 });
    const roofC = kind === 'lumber' ? '#5B7F3A' : kind === 'miner' ? '#4B5563' : '#C99A34';
    const roof = NH.Parts.clay(roofC, { roughness: 0.88 });
    const cream = NH.Parts.clay('#FFF3DC', { roughness: 0.8 });

    const base = NH.Parts.cyl(1.05, 1.15, 0.16, stone, 14); base.position.y = 0.08; g.add(base);
    const body = NH.Parts.box(1.25, 1.0, 1.05, wood); body.position.y = 0.62; g.add(body);
    /* 통나무 결 */
    for (let i = 0; i < 4; i++){
      const log = NH.Parts.cyl(0.62, 0.62, 1.1, woodD, 7);
      log.rotation.z = Math.PI / 2; log.scale.set(1, 0.12, 1);
      log.position.set(0, 0.26 + i * 0.22, 0.54); g.add(log);
    }
    const roofG = NH.Parts.box(1.6, 0.14, 1.4, roof); roofG.position.y = 1.2; g.add(roofG);
    const roofG2 = NH.Parts.box(1.3, 0.12, 1.15, roof); roofG2.position.y = 1.34; g.add(roofG2);
    const door = NH.Parts.box(0.5, 0.66, 0.08, woodD); door.position.set(0, 0.45, 0.56); g.add(door);
    const knob = NH.Parts.sph(0.05, cream, 8); knob.position.set(0.16, 0.45, 0.62); g.add(knob);
    /* 창문 */
    const win = NH.Parts.box(0.34, 0.3, 0.06, NH.Parts.clay('#FFE9A8', { emissive: '#FCD34D', emissiveIntensity: 0.6 }));
    win.position.set(0.55, 0.78, 0.5); win.rotation.y = 0.2; g.add(win);
    /* 간판 아이콘: 도끼 / 곡괭이 / 밀 */
    const post = NH.Parts.cyl(0.05, 0.06, 1.5, woodD, 6);
    post.position.set(-0.95, 0.75, 0.55); g.add(post);
    const sign = NH.Parts.box(0.5, 0.4, 0.07, cream); sign.position.set(-0.95, 1.5, 0.55); g.add(sign);
    if (kind === 'lumber'){
      const h = NH.Parts.cyl(0.05, 0.05, 0.34, woodD, 6); h.rotation.z = 0.6; h.position.set(-0.95, 1.5, 0.62); g.add(h);
      const head = NH.Parts.box(0.22, 0.14, 0.05, NH.Parts.clay('#94A3B8', { roughness: 0.35, metalness: 0.5 }));
      head.position.set(-0.86, 1.62, 0.62); head.rotation.z = 0.6; g.add(head);
    } else if (kind === 'miner'){
      const h = NH.Parts.cyl(0.045, 0.045, 0.4, woodD, 6); h.position.set(-0.95, 1.5, 0.62); g.add(h);
      const head = NH.Parts.box(0.34, 0.06, 0.05, NH.Parts.clay('#94A3B8', { roughness: 0.35, metalness: 0.5 }));
      head.position.set(-0.95, 1.66, 0.62); g.add(head);
      const helm = NH.Parts.sph(0.13, NH.Parts.clay('#FBBF24', { roughness: 0.45 }), 10);
      helm.scale.set(1, 0.7, 1); helm.position.set(-0.95, 1.68, 0.66); g.add(helm);
    } else {
      const s = NH.Parts.cyl(0.035, 0.045, 0.4, NH.Parts.clay('#A16207'), 5);
      s.position.set(-0.95, 1.42, 0.62); g.add(s);
      for (const sx of [-0.06, 0, 0.06]){
        const ear = NH.Parts.cone(0.05, 0.16, NH.Parts.clay('#FACC15'), 5);
        ear.position.set(-0.95 + sx, 1.66, 0.62); g.add(ear);
      }
    }
    NH.Parts.addOutline(g, 0.24, 1.04);
    g.userData = { kind, mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* 수거 창고 (Storage Barn) — 9-1차: #D4A373 벽 · #4A6B5D 지붕 · #CCD5AE 트림 */
  barn(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#D4A373', { map: NH.Parts.tex('bark'), roughness: 0.88 });
    const woodD = NH.Parts.clay('#8D5B4C', { roughness: 0.9 });
    const roof = NH.Parts.clay('#4A6B5D', { roughness: 0.85 });
    const cream = NH.Parts.clay('#F4EAD5', { roughness: 0.8 });
    const trim = NH.Parts.clay('#CCD5AE', { roughness: 0.85 });
    const base = NH.Parts.box(2.6, 0.2, 2.1, NH.Parts.clay('#8F8B82', { map: NH.Parts.tex('rock'), roughness: 0.92 })); base.position.y = 0.1; g.add(base);
    const body = NH.Parts.box(2.3, 1.5, 1.7, wood); body.position.y = 0.9; g.add(body);
    for (let i = 0; i < 4; i++){
      const plank = NH.Parts.box(0.12, 1.44, 1.74, woodD);
      plank.position.set(-0.88 + i * 0.58, 0.9, 0); g.add(plank);
    }
    /* 박공 지붕 */
    const r1 = NH.Parts.box(2.7, 0.14, 1.15, roof); r1.position.set(0, 1.86, -0.5); r1.rotation.x = -0.6; g.add(r1);
    const r2 = NH.Parts.box(2.7, 0.14, 1.15, roof); r2.position.set(0, 1.86, 0.5); r2.rotation.x = 0.6; g.add(r2);
    const ridge = NH.Parts.box(2.75, 0.12, 0.16, trim); ridge.position.y = 2.22; g.add(ridge);
    const door = NH.Parts.box(1.0, 1.0, 0.12, woodD); door.position.set(0, 0.65, 0.87); g.add(door);
    const cross = NH.Parts.box(1.06, 0.1, 0.05, trim); cross.position.set(0, 0.65, 0.93); g.add(cross);
    const cross2 = NH.Parts.box(0.1, 1.06, 0.05, trim); cross2.position.set(0, 0.65, 0.93); g.add(cross2);
    /* 지붕 위 건초 — 9-7차: 용마루에 떠 보이지 않게 앞쪽 경사면에 바짝 붙여 눕힌다 */
    for (let i = 0; i < 3; i++){
      const hay = NH.Parts.box(0.5, 0.18, 0.36, NH.Parts.clay('#F2CC8F', { roughness: 0.9 }));
      hay.position.set(-0.5 + i * 0.5, 1.995, 0.41);
      hay.rotation.set(0.6, i * 0.4, 0);
      g.add(hay);
    }
    /* 창고 표지 + 상차 발판 */
    const post = NH.Parts.cyl(0.06, 0.07, 1.9, woodD, 6); post.position.set(-1.35, 0.95, 0.78); g.add(post);
    const sign = NH.Parts.box(0.9, 0.42, 0.07, NH.Parts.clay('#CCD5AE', { roughness: 0.8 })); sign.position.set(-1.35, 1.75, 0.78); g.add(sign);
    const dock = NH.Parts.box(2.4, 0.22, 0.8, NH.Parts.clay('#B98A5E', { roughness: 0.9 })); dock.position.set(1.1, 0.11, 1.1); dock.rotation.y = 0.1; g.add(dock);
    NH.Parts.addOutline(g, 0.26, 1.03);
    /* 9-7차: 상차 발판(적재 선반)면 정보 — 보관품 상자가 바닥에 정확히 닿도록 */
    g.userData = { mats: NH.Parts.collectMats(g), shelf: { x: 1.1, y: 0.22, z: 1.1, w: 2.2, d: 0.72, rot: 0.1 } };
    return g;
  },

  /* 해변 무역선 — 돛 · 갑판 · 선원 고양이 */
  tradeShip(catBuilder){
    const g = new THREE.Group();
    const hullM = NH.Parts.clay('#7A4A28', { map: NH.Parts.tex('bark'), roughness: 0.85 });
    const hullD = NH.Parts.clay('#4E2F16', { roughness: 0.9 });
    const deckM = NH.Parts.clay('#B98650', { map: NH.Parts.tex('bark'), roughness: 0.88 });
    const sailM = NH.Parts.clay('#FDF6E3', { roughness: 0.85 });
    sailM.side = THREE.DoubleSide;
    const sailRed = NH.Parts.clay('#E8503F', { roughness: 0.8 });
    const gold = NH.Parts.clay('#FBBF24', { roughness: 0.35, metalness: 0.5 });

    /* 선체 (뒤집힌 반원통 + 뱃머리) */
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.9, 7.6, 14, 1, false, 0, Math.PI), hullM);
    hull.rotation.z = Math.PI / 2; hull.rotation.y = Math.PI / 2;
    hull.position.y = 0.1; hull.castShadow = true; g.add(hull);
    const keel = NH.Parts.box(7.9, 0.3, 0.5, hullD); keel.position.y = -1.15; g.add(keel);
    const deck = NH.Parts.box(7.2, 0.14, 2.1, deckM); deck.position.y = 1.0; g.add(deck);
    for (let i = 0; i < 9; i++){
      const pl = NH.Parts.box(0.16, 0.04, 2.05, hullD);
      pl.position.set(-3.2 + i * 0.8, 1.08, 0); g.add(pl);
    }
    /* 뱃머리 쐐기 */
    const prow = NH.Parts.cone(0.9, 1.7, hullM, 8);
    prow.rotation.z = -Math.PI / 2; prow.position.set(4.1, 0.42, 0); prow.castShadow = true; g.add(prow);
    const prowTip = NH.Parts.sph(0.18, gold, 10); prowTip.position.set(4.95, 0.42, 0); g.add(prowTip);
    /* 난간 */
    for (const s of [-1, 1]){
      const rail = NH.Parts.box(7.0, 0.09, 0.1, deckM); rail.position.set(0, 1.55, s * 1.02); g.add(rail);
      for (let i = 0; i < 8; i++){
        const post = NH.Parts.cyl(0.05, 0.06, 0.55, hullD, 6);
        post.position.set(-3.1 + i * 0.89, 1.28, s * 1.02); g.add(post);
      }
    }
    /* 선미 선실 */
    const cabin = NH.Parts.box(1.5, 1.1, 1.6, hullM); cabin.position.set(-3.0, 1.6, 0); g.add(cabin);
    const cabinRoof = NH.Parts.box(1.75, 0.14, 1.85, sailRed); cabinRoof.position.set(-3.0, 2.2, 0); g.add(cabinRoof);
    for (const s of [-1, 1]){
      const win = NH.Parts.box(0.3, 0.28, 0.05, NH.Parts.clay('#FFE9A8', { emissive: '#FCD34D', emissiveIntensity: 0.65 }));
      win.position.set(-3.0, 1.7, s * 0.82); g.add(win);
    }
    /* 돛대 3개 + 돛 */
    const masts = [[-1.6, 5.2, 1.9], [0.6, 6.2, 2.3], [2.6, 4.4, 1.6]];
    const sails = [];
    for (let i = 0; i < masts.length; i++){
      const [mx, mh, mw] = masts[i];
      const mast = NH.Parts.cyl(0.1, 0.14, mh, hullD, 7);
      mast.position.set(mx, 1.0 + mh / 2, 0); g.add(mast);
      const yard = NH.Parts.cyl(0.06, 0.06, mw * 2.1, hullD, 6);
      yard.rotation.x = Math.PI / 2; yard.position.set(mx, 1.0 + mh * 0.78, 0); g.add(yard);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(mw * 2, mh * 0.55, 6, 4), i === 1 ? sailRed : sailM);
      sail.position.set(mx, 1.0 + mh * 0.5, 0);
      sail.castShadow = true;
      g.add(sail); sails.push(sail);
      const flag = NH.Parts.box(0.5, 0.3, 0.03, gold); flag.position.set(mx + 0.3, 1.0 + mh + 0.1, 0); g.add(flag);
    }
    /* 화물 상자 · 통 */
    for (let i = 0; i < 3; i++){
      const crate = NH.Parts.box(0.5, 0.42, 0.5, deckM);
      crate.position.set(-1.6 + i * 1.0, 1.3, -0.5 + (i % 2) * 0.5); crate.rotation.y = i * 0.3; g.add(crate);
      const barrel = NH.Parts.cyl(0.24, 0.26, 0.5, hullD, 8);
      barrel.position.set(1.9, 1.32, -0.4 + i * 0.35); g.add(barrel);
    }
    /* 선원 고양이 */
    let sailor = null;
    if (catBuilder){
      const built = catBuilder({ npc: true });
      sailor = built;
      built.rig.root.position.set(2.0, 1.06, 0.2);
      built.rig.root.rotation.y = -1.2;
      built.rig.root.scale.setScalar(0.95);
      const hat = NH.Parts.cyl(0.34, 0.3, 0.09, NH.Parts.clay('#1E3A8A', { roughness: 0.7 }), 12);
      hat.position.y = 1.62; built.rig.root.add(hat);
      const hatTop = NH.Parts.cyl(0.2, 0.22, 0.16, NH.Parts.clay('#1E3A8A', { roughness: 0.7 }), 12);
      hatTop.position.y = 1.72; built.rig.root.add(hatTop);
      g.add(built.rig.root);
    }
    NH.Parts.addOutline(g, 0.35, 1.02);
    g.userData = { sails, sailor, mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* --- 물고기 메쉬 (fish / golden) --- */
  fishMesh(kind){
    const gold = kind === 'golden';
    const bodyMat = NH.Parts.clay(gold ? '#FACC15' : '#38BDF8', {
      roughness: 0.35, emissive: gold ? '#F59E0B' : '#0284C7', emissiveIntensity: gold ? 0.55 : 0.25
    });
    const finMat = NH.Parts.clay(gold ? '#EF4444' : '#0EA5E9', { roughness: 0.5 });
    const bellyMat = NH.Parts.clay(gold ? '#FEF3C7' : '#BAE6FD', { roughness: 0.5 });
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 9), bodyMat);
    body.scale.set(1.75, 0.8, 0.66);
    body.castShadow = true;
    g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), bellyMat);
    belly.scale.set(1.4, 0.42, 0.55); belly.position.y = -0.08;
    g.add(belly);
    const tail = new THREE.Group();
    tail.position.x = -0.34;
    const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 4), finMat);
    t1.rotation.z = Math.PI / 2; t1.scale.set(1, 1, 0.35);
    tail.add(t1);
    g.add(tail);
    const fin = new THREE.Group();
    fin.position.set(0, 0.12, 0);
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 3), finMat);
    f1.rotation.x = Math.PI; f1.scale.set(1, 1, 0.4);
    fin.add(f1);
    g.add(fin);
    for (const s of [-1, 1]){
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), NH.Parts.clay('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.2 }));
      eye.position.set(0.16, 0.035, s * 0.115); g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), NH.Parts.clay('#111827'));
      pupil.position.set(0.185, 0.035, s * 0.12); g.add(pupil);
      const pec = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 3), finMat);
      pec.position.set(0.02, -0.02, s * 0.14);
      pec.rotation.x = s * 1.1; pec.scale.set(1, 1, 0.4);
      g.add(pec);
    }
    g.userData = { kind: gold ? 'golden' : 'fish', tail, fin };
    return g;
  },
  /* ============================================================
   * 9-4차: 자동 캐싱 헬퍼 (꽃·관목·항아리처럼 여러 번 찍는 소품 공용)
   * ============================================================ */
  geo(key, make){
    this._geocache = this._geocache || {};
    if (!this._geocache[key]) this._geocache[key] = make();
    return this._geocache[key];
  },
  toonMat(key, color, opts){
    this._matcache = this._matcache || {};
    if (!this._matcache[key]) this._matcache[key] = NH.Parts.clay(color, opts);
    return this._matcache[key];
  },

  /* ============================================================
   * 9-4차: CUTTABLE — 꽃다발 (공격으로 베면 잎·꽃잎이 흩날린다)
   * ============================================================ */
  flowerCluster(variant){
    const g = new THREE.Group();
    const v = variant || 0;
    const petalCols = ['#FF8FC4', '#FFE066', '#FFFFFF', '#C4B5FD', '#FB923C'];
    const petalCol = petalCols[v % petalCols.length];
    const stemMat = this.toonMat('stem', '#4CAF6E', { roughness: 0.8 });
    const leafMat = this.toonMat('leafA', '#6FD08A', { roughness: 0.85 });
    const soilMat = this.toonMat('soil', '#7A5236', { roughness: 1 });
    const petalMat = this.toonMat('petal' + (v % petalCols.length), petalCol, { roughness: 0.6 });
    const coreMat = this.toonMat('petalCore', '#FFD166', { roughness: 0.5, emissive: '#FFB020', emissiveIntensity: 0.25 });
    /* 흙더미 */
    const soil = new THREE.Mesh(this.geo('soilMound', () => new THREE.SphereGeometry(0.34, 12, 8)), soilMat);
    soil.scale.set(1.25, 0.34, 1.1); soil.position.y = 0.04; soil.receiveShadow = true; g.add(soil);
    /* 잎 2장 */
    for (let i = 0; i < 2; i++){
      const a = i * 2.4 + v;
      const leaf = new THREE.Mesh(this.geo('flowerLeaf', () => new THREE.ConeGeometry(0.11, 0.46, 5)), leafMat);
      leaf.position.set(Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2);
      leaf.rotation.z = Math.cos(a) * 0.6; leaf.rotation.x = Math.sin(a) * 0.5;
      leaf.scale.set(1, 0.95, 0.45); leaf.castShadow = true;
      g.add(leaf);
    }
    /* 꽃 4송이 — 줄기 + 납작 꽃잎 덩이 + 노란 심지 */
    const heads = [];
    const spots = [[0, 0.62, 0], [0.22, 0.46, 0.12], [-0.2, 0.4, -0.1], [0.06, 0.52, -0.24]];
    for (let i = 0; i < spots.length; i++){
      const sp = spots[i];
      const stem = new THREE.Mesh(this.geo('flowerStem', () => new THREE.CylinderGeometry(0.022, 0.03, 1, 5)), stemMat);
      stem.scale.y = sp[1]; stem.position.set(sp[0], sp[1] / 2 + 0.06, sp[2]);
      stem.rotation.z = (i - 1.5) * 0.07; g.add(stem);
      const head = new THREE.Group();
      head.position.set(sp[0] + (i - 1.5) * 0.03, sp[1] + 0.1, sp[2]);
      head.scale.setScalar(0.8 + (i % 2) * 0.18);
      /* 꽃잎 5장을 납작한 구 1개로 (성능) */
      const bloom = new THREE.Mesh(this.geo('bloomMesh', () => new THREE.SphereGeometry(0.16, 8, 6)), petalMat);
      bloom.scale.set(1.25, 0.42, 1.15); bloom.castShadow = true; head.add(bloom);
      const core = new THREE.Mesh(this.geo('petalCoreMesh', () => new THREE.SphereGeometry(0.06, 8, 6)), coreMat);
      core.scale.set(1, 0.75, 1); core.position.y = 0.04; head.add(core);
      g.add(head);
      heads.push(head);
    }
    g.add(this.blob(0.34, 0.2));
    NH.Parts.addOutline(g, 0.12, 1.06);
    g.userData = { type: 'cut', sub: 'flower', mats: NH.Parts.collectMats(g), heads, maxHits: 2, petal: petalCol, leaf: '#6FD08A' };
    return g;
  },

  /* ============================================================
   * 9-4차: CUTTABLE — 둥근 관목 (잎이 부스럭 흩날린다)
   * ============================================================ */
  shrub(variant){
    const g = new THREE.Group();
    const v = variant || 0;
    const leafCols = ['#63C98A', '#4FB07A', '#7FD69B', '#5BB98A'];
    const leafMat = this.toonMat('shrub' + (v % 4), leafCols[v % 4], { roughness: 0.85 });
    const darkMat = this.toonMat('shrubDark', '#3E9463', { roughness: 0.9 });
    const berryMat = this.toonMat('shrubBerry', '#E85D75', { roughness: 0.5 });
    /* 3덩이 잎 + 아래 그늘 덩이 */
    const lobes = [[0, 0.36, 0, 0.42], [0.26, 0.28, 0.12, 0.32], [-0.24, 0.26, -0.1, 0.3], [0.04, 0.24, -0.26, 0.3]];
    for (let i = 0; i < lobes.length; i++){
      const l = lobes[i];
      const m = new THREE.Mesh(this.geo('shrubLobe', () => new THREE.IcosahedronGeometry(1, 0)), i === 0 ? leafMat : (i % 2 ? darkMat : leafMat));
      m.position.set(l[0], l[1], l[2]); m.scale.set(l[3], l[3] * 0.82, l[3]);
      m.rotation.set(v * 0.4 + i, v * 0.9 + i, i * 0.3);
      m.castShadow = true;
      g.add(m);
    }
    /* 앵두 4알 */
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + v;
      const b = new THREE.Mesh(this.geo('shrubBerries', () => new THREE.SphereGeometry(0.062, 8, 6)), berryMat);
      b.position.set(Math.cos(a) * 0.34, 0.32 + (i % 2) * 0.14, Math.sin(a) * 0.3);
      b.userData.noOutline = true;
      g.add(b);
    }
    g.add(this.blob(0.46, 0.2));
    NH.Parts.addOutline(g, 0.16, 1.05);
    g.userData = { type: 'cut', sub: 'shrub', mats: NH.Parts.collectMats(g), maxHits: 2, leaf: leafCols[v % 4], petal: '#E85D75' };
    return g;
  },

  /* ============================================================
   * 9-4차: SMASHABLE — 큰 항아리 (부수면 조각·골드가 튄다)
   * ============================================================ */
  jar(variant){
    const g = new THREE.Group();
    const v = variant || 0;
    const clayMats = [['#D2986F', '#9C6B4A'], ['#C9A06A', '#8E6A44'], ['#B99AD0', '#7C5FA0']];
    const c = clayMats[v % clayMats.length];
    const clay = this.toonMat('jar' + (v % 3), c[0], { roughness: 0.88 });
    const band = this.toonMat('jarBand' + (v % 3), c[1], { roughness: 0.8 });
    const body = new THREE.Mesh(this.geo('jarBody', () => new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.02), new THREE.Vector2(0.26, 0.05), new THREE.Vector2(0.34, 0.28),
      new THREE.Vector2(0.3, 0.55), new THREE.Vector2(0.18, 0.72), new THREE.Vector2(0.2, 0.8),
      new THREE.Vector2(0.26, 0.84), new THREE.Vector2(0.24, 0.9)
    ], 14)), clay);
    body.castShadow = true; g.add(body);
    const ring = new THREE.Mesh(this.geo('jarRing', () => new THREE.TorusGeometry(0.31, 0.035, 8, 16)), band);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.36; g.add(ring);
    const rim = new THREE.Mesh(this.geo('jarRim', () => new THREE.TorusGeometry(0.235, 0.04, 8, 16)), band);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.89; g.add(rim);
    /* 뚜껑 손잡이 */
    const knob = new THREE.Mesh(this.geo('jarKnob', () => new THREE.SphereGeometry(0.08, 8, 6)), band);
    knob.position.y = 0.96; g.add(knob);
    /* 표면 문양 점 3개 */
    for (let i = 0; i < 3; i++){
      const d = new THREE.Mesh(this.geo('jarDot', () => new THREE.SphereGeometry(0.036, 6, 5)), band);
      d.position.set(Math.cos(i * 2.1) * 0.3, 0.5 + (i % 2) * 0.1, Math.sin(i * 2.1) * 0.3);
      d.userData.noOutline = true;
      g.add(d);
    }
    g.add(this.blob(0.42, 0.22));
    NH.Parts.addOutline(g, 0.18, 1.05);
    g.userData = { type: 'smash', sub: 'jar', mats: NH.Parts.collectMats(g), maxHits: 2, chip: c[0] };
    return g;
  },

  /* ============================================================
   * 9-4차: 필드 보물상자 — 가까이 가면 뚜껑이 스르륵 열린다
   *  lidPivot(경첩)을 중심으로 lid 가 -X축 회전
   * ============================================================ */
  treasureChest(opts){
    opts = opts || {};
    const g = new THREE.Group();
    const big = !!opts.giant;
    const k = big ? 1.7 : 1;
    const wood = this.toonMat('tcWood', '#B5793C', { roughness: 0.78, map: NH.Parts.tex('bark') });
    const woodDark = this.toonMat('tcWoodD', '#7D4E24', { roughness: 0.85 });
    const gold = this.toonMat('tcGold', '#F5B82E', { roughness: 0.35, metalness: 0.45, emissive: '#B45309', emissiveIntensity: 0.2 });
    const inner = this.toonMat('tcInner', '#3A2412', { roughness: 0.95 });
    /* 본체 */
    const base = new THREE.Mesh(this.geo('tcBase', () => new THREE.BoxGeometry(1, 0.62, 0.78)), wood);
    base.position.y = 0.36; base.castShadow = true; base.receiveShadow = true; g.add(base);
    const foot = new THREE.Mesh(this.geo('tcFoot', () => new THREE.BoxGeometry(1.02, 0.1, 0.8)), woodDark);
    foot.position.y = 0.06; g.add(foot);
    /* 안쪽 어둠 + 금화 더미 */
    const cave = new THREE.Mesh(this.geo('tcCave', () => new THREE.BoxGeometry(0.86, 0.06, 0.64)), inner);
    cave.position.y = 0.66; g.add(cave);
    const coinGeo = this.geo('tcCoin', () => new THREE.CylinderGeometry(0.07, 0.07, 0.025, 8));
    for (let i = 0; i < (big ? 9 : 4); i++){
      const c = new THREE.Mesh(coinGeo, gold);
      c.position.set((Math.random() - 0.5) * 0.62, 0.69 + Math.random() * 0.05, (Math.random() - 0.5) * 0.44);
      c.rotation.set(Math.random() * 0.5, Math.random() * 6, Math.random() * 0.5);
      c.userData.inner = true;
      g.add(c);
    }
    /* 금테 4줄 */
    for (const x of [-0.33, 0.33]){
      const band = new THREE.Mesh(this.geo('tcBand', () => new THREE.BoxGeometry(0.12, 0.66, 0.82)), gold);
      band.position.set(x, 0.36, 0); g.add(band);
    }
    const trim = new THREE.Mesh(this.geo('tcTrim', () => new THREE.BoxGeometry(1.04, 0.08, 0.84)), gold);
    trim.position.y = 0.66; g.add(trim);
    /* 경첩 피벗에 매단 뚜껭 */
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.68, -0.39);
    const lid = new THREE.Mesh(this.geo('tcLid', () => new THREE.CylinderGeometry(0.39, 0.39, 1.0, 12, 1, false, 0, Math.PI)), wood);
    lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2;
    lid.position.set(0, 0.02, 0.39); lid.castShadow = true;
    pivot.add(lid);
    const lidTrimL = new THREE.Mesh(this.geo('tcLidTrim', () => new THREE.BoxGeometry(0.14, 0.1, 0.8)), gold);
    lidTrimL.position.set(-0.33, 0.06, 0.4); pivot.add(lidTrimL);
    const lidTrimR = lidTrimL.clone(); lidTrimR.position.x = 0.33; pivot.add(lidTrimR);
    const lock = new THREE.Mesh(this.geo('tcLock', () => new THREE.BoxGeometry(0.16, 0.18, 0.1)), gold);
    lock.position.set(0, -0.02, 0.8); pivot.add(lock);
    g.add(pivot);
    /* 반짝임 */
    const glow = NH.Parts.glowSprite(big ? '#FFC93C' : '#FFE066', (big ? 5.2 : 2.6), 0.4);
    glow.position.y = 0.8 * k; g.add(glow);
    g.scale.setScalar(k * (opts.scale || 1));
    g.add(this.blob(0.62 * k, 0.24));
    NH.Parts.addOutline(g, 0.2, 1.04);
    g.userData = {
      type: 'chest', lid: pivot, lidOpen: 0, lidTarget: 0,
      mats: NH.Parts.collectMats(g), maxHits: big ? 4 : 2, glow, innerCoins: g.children.filter(c => c.userData && c.userData.inner),
      isGiant: big
    };
    return g;
  },

  /* ============================================================
   * 9-4차: 모닥불 — 돌무더기 테두리 + 장작 + 이글이글 카툰 불꽃 + 불티
   *  userData: fire / fire2 / fire3 / light / glow / embers (world.update가 애니메이션)
   * ============================================================ */
  campfire(){
    const g = new THREE.Group();
    const stone = NH.Parts.clay('#9A948A', { map: NH.Parts.tex('rock'), roughness: 0.95 });
    const stoneD = NH.Parts.clay('#726C64', { map: NH.Parts.tex('rock'), roughness: 0.96 });
    const stoneL = NH.Parts.clay('#B6AFA3', { map: NH.Parts.tex('rock'), roughness: 0.92 });
    const woodMat = NH.Parts.clay('#6B4620', { map: NH.Parts.tex('bark'), roughness: 0.9 });
    const woodD = NH.Parts.clay('#462C13', { roughness: 0.94 });
    const ashMat = NH.Parts.clay('#33302B', { roughness: 1 });
    /* 재 바닥 + 그을린 흙 */
    const ash = new THREE.Mesh(this.geo('cfAsh', () => new THREE.CylinderGeometry(1.02, 1.08, 0.08, 18)), ashMat);
    ash.position.y = 0.06; ash.receiveShadow = true; g.add(ash);
    const dirt = new THREE.Mesh(this.geo('cfDirt', () => new THREE.CylinderGeometry(1.34, 1.46, 0.12, 18)), NH.Parts.clay('#6E5A44', { roughness: 1 }));
    dirt.position.y = 0.03; dirt.receiveShadow = true; g.add(dirt);
    /* 돌무더기 테두리 — 크기·각도 제각각 12개 (2겹) */
    const stoneGeo = this.geo('cfStone', () => new THREE.IcosahedronGeometry(0.3, 0));
    for (let i = 0; i < 12; i++){
      const a = (i / 12) * Math.PI * 2 + 0.12;
      const mats = [stone, stoneD, stoneL];
      const s = new THREE.Mesh(stoneGeo, mats[i % 3]);
      const rr = 1.2 + (i % 3) * 0.05;
      s.position.set(Math.cos(a) * rr, 0.18 + (i % 4) * 0.035, Math.sin(a) * rr);
      s.scale.set(0.9 + (i % 3) * 0.22, 0.62 + (i % 2) * 0.2, 0.86 + (i % 4) * 0.12);
      s.rotation.set(i * 0.7, a + i, i * 0.4);
      s.castShadow = true;
      g.add(s);
    }
    /* 안쪽 작은 돌 4개 */
    for (let i = 0; i < 4; i++){
      const a = i * 1.6 + 0.5;
      const s = new THREE.Mesh(stoneGeo, i % 2 ? stoneD : stone);
      s.position.set(Math.cos(a) * 0.74, 0.14, Math.sin(a) * 0.74);
      s.scale.set(0.5, 0.34, 0.46); s.rotation.y = a * 2;
      g.add(s);
    }
    /* 장작 — 별 모양 8개 + 위에 엇갈린 2개 */
    const logGeo = this.geo('cfLog', () => new THREE.CylinderGeometry(0.11, 0.13, 1.18, 6));
    const endGeo = this.geo('cfLogEnd', () => new THREE.CylinderGeometry(0.115, 0.115, 0.035, 6));
    const endMat = NH.Parts.clay('#D9B45C', { roughness: 0.85 });
    for (let i = 0; i < 8; i++){
      const a = (i / 8) * Math.PI * 2;
      const log = new THREE.Mesh(logGeo, i % 2 ? woodMat : woodD);
      log.position.set(Math.cos(a) * 0.29, 0.28 + (i % 3) * 0.06, Math.sin(a) * 0.29);
      log.rotation.z = Math.PI / 2 - 0.5; log.rotation.y = a;
      log.castShadow = true; g.add(log);
      const end = new THREE.Mesh(endGeo, endMat);
      end.rotation.z = Math.PI / 2; end.rotation.y = a;
      end.position.set(Math.cos(a) * 0.82, 0.28 + (i % 3) * 0.06, Math.sin(a) * 0.82);
      g.add(end);
    }
    for (const s of [-1, 1]){
      const log = new THREE.Mesh(logGeo, woodD);
      log.position.set(0, 0.5, s * 0.2); log.rotation.x = Math.PI / 2; log.rotation.z = s * 0.12;
      log.scale.y = 0.72; g.add(log);
    }
    /* 11차 D: 부드러운 다층 화염 — 각진 원뽄 대신 물방울 프로파일(Lathe) 3겹 + 작은 불티 2갈래 */
    const flameMat = (color, emissive, inten, op) => new THREE.MeshStandardMaterial({
      color: new THREE.Color(color), emissive: new THREE.Color(emissive), emissiveIntensity: inten,
      roughness: 0.42, metalness: 0.0, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide
    });
    const fireOuter = flameMat('#FF8A2B', '#FF5A0A', 1.7, 0.72);
    const fireMid = flameMat('#FFB65C', '#FF8A2B', 2.0, 0.82);
    const fireCore = flameMat('#FFE9A8', '#FFD166', 2.4, 0.92);
    const dropGeo = (h, r, key) => this.geo(key, () => {
      const pts = [];
      const n = 10;
      for (let i = 0; i <= n; i++){
        const t = i / n;
        const rad = r * Math.sin(Math.PI * Math.pow(t, 0.68)) * (1 - 0.34 * t) + 0.004;
        pts.push(new THREE.Vector2(Math.max(0.004, rad), t * h));
      }
      return new THREE.LatheGeometry(pts, 12);
    });
    const f1 = new THREE.Mesh(dropGeo(1.75, 0.52, 'cfDropA'), fireOuter);
    f1.position.y = 0.34; f1.renderOrder = 4; g.add(f1);
    const f2 = new THREE.Mesh(dropGeo(1.34, 0.34, 'cfDropB'), fireMid);
    f2.position.y = 0.38; f2.renderOrder = 5; g.add(f2);
    const f3 = new THREE.Mesh(dropGeo(0.98, 0.20, 'cfDropC'), fireCore);
    f3.position.y = 0.42; f3.renderOrder = 6; g.add(f3);
    /* 옆으로 흐르는 작은 두 갈래 — 하나의 큰 뽀족이 아니라 잔불처럼 */
    const f1b = new THREE.Mesh(dropGeo(0.78, 0.22, 'cfDropD'), fireOuter);
    f1b.position.set(0.34, 0.32, 0.12); f1b.rotation.z = -0.22; g.add(f1b);
    const f1c = new THREE.Mesh(dropGeo(0.66, 0.20, 'cfDropD'), fireMid);
    f1c.position.set(-0.33, 0.30, -0.10); f1c.rotation.z = 0.24; g.add(f1c);
    const fireLayers = [
      { mesh: f1, h: 1.0, phase: 0.0, sway: 0.055 },
      { mesh: f2, h: 0.86, phase: 1.7, sway: 0.045 },
      { mesh: f3, h: 0.76, phase: 3.1, sway: 0.035 },
      { mesh: f1b, h: 0.62, phase: 2.2, sway: 0.10 },
      { mesh: f1c, h: 0.58, phase: 4.4, sway: 0.11 }
    ];
    /* 불증기(부드러운 후광) 한 겸 추가 */
    const haze = NH.Parts.glowSprite('#FFB066', 2.2, 0.22); haze.position.y = 0.95; g.add(haze);
    /* 불티 8개 — world.update가 위로 떠오르게 한다 */
    const embers = [];
    const embGeo = this.geo('cfEmber', () => new THREE.SphereGeometry(0.05, 6, 5));
    for (let i = 0; i < 8; i++){
      const e = new THREE.Mesh(embGeo, i % 3 === 0 ? fireCore : fireMid);
      e.position.set((Math.random() - 0.5) * 0.8, 0.6 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8);
      e.userData.seed = Math.random() * 10;
      e.userData.base = e.position.clone();
      g.add(e); embers.push(e);
    }
    const glow = NH.Parts.glowSprite('#ff9a3c', 3.4, 0.34); glow.position.y = 1.0; g.add(glow);
    const light = new THREE.PointLight('#ff9a3c', 1.15, 9, 2);
    light.position.set(0, 1.35, 0); g.add(light);
    /* 외과선은 불꽃에서는 제외(반투명 불꽃이 빨간 테로 보이지 않게) */
    f1.userData.noOutline = f2.userData.noOutline = f3.userData.noOutline = true;
    f1b.userData.noOutline = f1c.userData.noOutline = true;
    NH.Parts.addOutline(g, 0.28, 1.03);
    g.userData = { fire: f1, fire2: f2, fire3: f3, fireLayers, haze, light, glow, embers, mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* ============================================================
   * 9-4차: 땅 확장 부지 — 파낸 흙 + 말뚝 + 안쪽 통나무 차단
   * ============================================================ */
  landPlot(def){
    const g = new THREE.Group();
    const color = (def && def.color) || '#FFD166';
    const soilMat = this.toonMat('lpSoil', '#8A6642', { roughness: 1 });
    const grassMat = this.toonMat('lpGrass', '#7FCB8E', { roughness: 0.95 });
    const grassTop = this.toonMat('lpGrassTop', '#A8DFA0', { roughness: 0.95 });
    const wood = this.toonMat('lpWood', '#8A5A2E', { roughness: 0.88 });
    const woodD = this.toonMat('lpWoodD', '#5F3A1C', { roughness: 0.9 });
    const stone = this.toonMat('lpStone', '#9AA0B0', { roughness: 0.9 });
    /* 땅 타일: 흙 단 + 잔디 윗면 (살짝 솟은 새 땅 조각) */
    const disc = new THREE.Mesh(this.geo('lpDisc', () => new THREE.CylinderGeometry(2.15, 2.26, 0.5, 28)), soilMat);
    disc.position.y = -0.12; disc.receiveShadow = true; g.add(disc);
    const top = new THREE.Mesh(this.geo('lpTop', () => new THREE.CylinderGeometry(2.02, 2.1, 0.18, 28)), grassTop);
    top.position.y = 0.13; top.receiveShadow = true; g.add(top);
    /* 잔디 테두리 링 (외곽선 제외 — 얇은 검은 띠가 뜨지 않게) */
    const rim = new THREE.Mesh(this.geo('lpRim', () => new THREE.TorusGeometry(2.06, 0.09, 8, 32)), grassMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.17; rim.userData.noOutline = true; g.add(rim);
    /* 새 땅이 솟을 자리 — 흙더미 + 새싹 */
    const mound = new THREE.Mesh(this.geo('lpMound', () => new THREE.SphereGeometry(0.42, 12, 8)), soilMat);
    mound.scale.set(1.3, 0.42, 1.3); mound.position.y = 0.24; mound.userData.noOutline = true; g.add(mound);
    const sprout = new THREE.Group();
    const stem = new THREE.Mesh(this.geo('lpSprout', () => new THREE.CylinderGeometry(0.045, 0.06, 0.5, 5)), this.toonMat('lpSproutM', '#5FBF7C', { roughness: 0.8 }));
    stem.position.y = 0.45; sprout.add(stem);
    for (const sgn of [-1, 1]){
      const leaf = new THREE.Mesh(this.geo('lpSproutLeaf', () => new THREE.ConeGeometry(0.12, 0.32, 5)), this.toonMat('lpSproutL', '#8CE6A8', { roughness: 0.75 }));
      leaf.position.set(sgn * 0.13, 0.6, 0); leaf.rotation.z = sgn * 1.05; leaf.scale.set(1, 1, 0.45);
      sprout.add(leaf);
    }
    sprout.userData.noOutline = true;
    g.add(sprout);
    /* 깃발 — 확장 예정 표시 */
    const pole = new THREE.Mesh(this.geo('lpFlagPole', () => new THREE.CylinderGeometry(0.055, 0.07, 1.9, 6)), woodD);
    pole.position.set(1.72, 1.15, -0.5); g.add(pole);
    const flag = new THREE.Mesh(this.geo('lpFlag', () => new THREE.BoxGeometry(0.78, 0.44, 0.04)), NH.Parts.clay(color, { roughness: 0.6, emissive: color, emissiveIntensity: 0.15 }));
    flag.position.set(1.72 + 0.42, 1.86, -0.5); g.add(flag);
    const holo = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.34, 40), NH.Parts.glowMat(color, 0.3));
    holo.rotation.x = -Math.PI / 2; holo.position.y = 0.2; holo.userData.noOutline = true; g.add(holo);
    /* 말뚝 6개 */
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const p = new THREE.Mesh(this.geo('lpStake', () => new THREE.CylinderGeometry(0.09, 0.12, 0.75, 6)), wood);
      p.position.set(Math.cos(a) * 1.98, 0.46, Math.sin(a) * 1.98);
      p.rotation.z = Math.cos(a) * 0.06; p.rotation.x = Math.sin(a) * 0.06;
      p.castShadow = true; g.add(p);
      const cap = new THREE.Mesh(this.geo('lpStakeCap', () => new THREE.ConeGeometry(0.1, 0.15, 4)), woodD);
      cap.position.set(p.position.x, 0.9, p.position.z); g.add(cap);
    }
    /* 안쪽(마을 반대편) 자재 더미 — 팔레트 + 상자 + 통나무 3단 */
    const backs = new THREE.Group();
    const pallet = new THREE.Mesh(this.geo('lpPallet', () => new THREE.BoxGeometry(2.1, 0.12, 0.75)), woodD);
    pallet.position.set(0, 0.2, -1.25); pallet.castShadow = true; backs.add(pallet);
    for (let i = 0; i < 2; i++){
      const log = new THREE.Mesh(this.geo('lpLog', () => new THREE.CylinderGeometry(0.14, 0.16, 1.9, 7)), i % 2 ? wood : woodD);
      log.position.set(0, 0.36 + i * 0.3, -1.25 - (i % 2) * 0.04);
      log.rotation.z = Math.PI / 2;
      log.castShadow = true; backs.add(log);
      const face = new THREE.Mesh(this.geo('lpLogFace', () => new THREE.CylinderGeometry(0.13, 0.13, 0.04, 7)), this.toonMat('lpLogFaceM', '#D9B45C', { roughness: 0.85 }));
      face.position.set(-0.95, 0.36 + i * 0.3, -1.25); face.rotation.z = Math.PI / 2; backs.add(face);
    }
    for (const s of [-0.82, 0.82]){
      const cr = NH.Parts.box(0.42, 0.42, 0.42, s > 0 ? wood : woodD);
      cr.position.set(s, 0.45, -1.15); cr.rotation.y = s * 0.2; backs.add(cr);
    }
    /* 통나무 위 가로대 (막고 있다는 표시) */
    const rail = new THREE.Mesh(this.geo('lpRail', () => new THREE.BoxGeometry(2.2, 0.1, 0.1)), wood);
    rail.position.set(0, 0.95, -1.25); backs.add(rail);
    for (const s of [-1.0, 1.0]){
      const post = new THREE.Mesh(this.geo('lpPost', () => new THREE.BoxGeometry(0.12, 0.9, 0.12)), woodD);
      post.position.set(s, 0.58, -1.25); backs.add(post);
    }
    g.add(backs);
    /* 부지 표시등 */
    const glow = NH.Parts.glowSprite(color, 3.6, 0.26);
    glow.position.y = 0.5; g.add(glow);
    NH.Parts.addOutline(g, 0.24, 1.04);
    g.userData = { type: 'landPlot', backs, glow, disc, top, sprout, flag, ring: holo, mats: NH.Parts.collectMats(g) };
    return g;
  },

  landFacility(kind, def){
    const g = new THREE.Group();
    /* 부지 id → 시설 종류 매핑 */
    if (kind === 'mine') kind = 'alchemy';
    else if (kind === 'ranch') kind = 'armor';
    const color = (def && def.color) || '#FFD166';
    const wood = NH.Parts.clay('#A8763F', { roughness: 0.85, map: NH.Parts.tex('bark') });
    const woodD = NH.Parts.clay('#6F4721', { roughness: 0.9 });
    const stone = NH.Parts.clay('#9AA0B0', { map: NH.Parts.tex('rock'), roughness: 0.9 });
    const stoneD = NH.Parts.clay('#6F7688', { map: NH.Parts.tex('rock'), roughness: 0.94 });
    const goldT = NH.Parts.clay('#F5B82E', { roughness: 0.35, metalness: 0.4, emissive: '#B45309', emissiveIntensity: 0.18 });
    let glow = null, spin = null;

    if (kind === 'honey'){
      /* 허니브레드 제작소 — 목재 오두막 + 벌꿀 단지 + 갓 구운 빵 진열 */
      const base = NH.Parts.cyl(1.95, 2.1, 0.26, stoneD, 14); base.position.y = 0.13; g.add(base);
      const deck = NH.Parts.cyl(1.7, 1.8, 0.18, wood, 14); deck.position.y = 0.35; g.add(deck);
      /* 벽체: 크림 회벽 + 목재 기둥 */
      const plaster = NH.Parts.clay('#FFF3DA', { roughness: 0.9 });
      const wall = NH.Parts.box(2.5, 1.55, 2.0, plaster); wall.position.y = 1.2; wall.castShadow = true; g.add(wall);
      for (const x of [-1.2, 0, 1.2]){
        for (const z of [-0.95, 0.95]){
          const beam = NH.Parts.box(0.12, 1.6, 0.12, woodD);
          beam.position.set(x, 1.2, z); g.add(beam);
        }
      }
      const beamTop = NH.Parts.box(2.62, 0.14, 0.14, woodD); beamTop.position.set(0, 1.96, 0.95); g.add(beamTop);
      const beamTop2 = beamTop.clone(); beamTop2.position.z = -0.95; g.add(beamTop2);
      /* 문 + 창 */
      const door = NH.Parts.box(0.72, 1.05, 0.1, woodD); door.position.set(-0.5, 0.88, 1.02); g.add(door);
      const knob = NH.Parts.sph(0.06, goldT, 8); knob.position.set(-0.24, 0.85, 1.09); g.add(knob);
      const win = NH.Parts.box(0.6, 0.5, 0.09, NH.Parts.clay('#FFE9A8', { emissive: '#FFB020', emissiveIntensity: 0.85, roughness: 0.4 }));
      win.position.set(0.62, 1.32, 1.02); g.add(win);
      const winBar = NH.Parts.box(0.07, 0.52, 0.12, woodD); winBar.position.set(0.62, 1.32, 1.03); g.add(winBar);
      /* 네모뿔 지붕 (SD 오두막) + 처마 */
      const roofMat = NH.Parts.clay('#C0563F', { roughness: 0.75 });
      const roof = NH.Parts.cone(1.95, 1.0, roofMat, 4);
      roof.position.y = 2.5; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
      const knobTop = NH.Parts.sph(0.12, goldT, 8); knobTop.position.y = 3.12; g.add(knobTop);
      /* 굴뚝 + 연기 */
      const chimney = NH.Parts.box(0.32, 0.9, 0.32, stone); chimney.position.set(0.62, 2.5, -0.78); g.add(chimney);
      const chimCap = NH.Parts.box(0.42, 0.12, 0.42, stoneD); chimCap.position.set(0.62, 2.98, -0.78); g.add(chimCap);
      /* 벌꿀 단지 2개 (마당) */
      for (let i = 0; i < 2; i++){
        const pot = NH.Parts.lathe([[0.001, 0.02], [0.26, 0.05], [0.34, 0.3], [0.27, 0.56], [0.18, 0.64]], NH.Parts.clay('#F5A623', { roughness: 0.4, emissive: '#B45309', emissiveIntensity: 0.12 }), 12);
        pot.position.set(-1.05 + i * 0.56, 0.4, 1.28 - i * 0.12); pot.scale.setScalar(i ? 0.82 : 1); g.add(pot);
        const lid = NH.Parts.cyl(0.19, 0.19, 0.06, woodD, 10); lid.position.set(pot.position.x, pot.position.y + 0.66, pot.position.z); g.add(lid);
      }
      /* 빵 진열대 (앞마당) + 갓 구운 빵 3개 */
      const table = NH.Parts.box(1.1, 0.12, 0.55, wood); table.position.set(1.15, 0.78, 1.12); g.add(table);
      for (const lx of [-0.32, 0, 0.32]){
        const leg = NH.Parts.cyl(0.05, 0.06, 0.7, woodD, 5); leg.position.set(1.15 + lx, 0.42, 1.12); g.add(leg);
      }
      for (const lx of [-0.32, 0, 0.32]){
        const loaf = NH.Parts.sph(0.17, NH.Parts.clay('#D79A4A', { roughness: 0.7 }), 10);
        loaf.position.set(1.15 + lx, 0.92, 1.12); loaf.scale.set(1.25, 0.72, 0.9); g.add(loaf);
        const crust = NH.Parts.box(0.17, 0.035, 0.19, NH.Parts.clay('#A9702F'));
        crust.position.set(1.15 + lx, 1.01, 1.12); g.add(crust);
      }
      /* 벌집 상자 */
      const hive = NH.Parts.box(0.5, 0.42, 0.42, NH.Parts.clay('#FFC93C', { roughness: 0.5, emissive: '#F59E0B', emissiveIntensity: 0.2 }));
      hive.position.set(1.35, 0.58, 1.06); hive.rotation.z = Math.PI / 2; g.add(hive);
      glow = NH.Parts.glowSprite('#FFC93C', 3.2, 0.32); glow.position.y = 1.6; g.add(glow);
      g.userData = { mats: NH.Parts.collectMats(g) };
    } else if (kind === 'alchemy'){
      /* 연금·강화 제단 — 돌 제단 + 연금 가마솥 + 룬 링 */
      const base = NH.Parts.cyl(1.9, 2.05, 0.34, stoneD, 8); base.position.y = 0.17; g.add(base);
      const step = NH.Parts.cyl(1.45, 1.55, 0.3, stone, 8); step.position.y = 0.45; g.add(step);
      for (let i = 0; i < 4; i++){
        const a = i * Math.PI / 2 + 0.4;
        const pillar = NH.Parts.box(0.22, 0.75, 0.22, stone);
        pillar.position.set(Math.cos(a) * 1.25, 0.9, Math.sin(a) * 1.25); g.add(pillar);
        const cap = NH.Parts.ico(0.16, stoneD, 0); cap.position.set(Math.cos(a) * 1.25, 1.32, Math.sin(a) * 1.25); g.add(cap);
      }
      const cauldron = NH.Parts.lathe([[0.001, 0.02], [0.5, 0.04], [0.74, 0.36], [0.66, 0.72], [0.6, 0.8]], NH.Parts.clay('#3B3F55', { roughness: 0.5, metalness: 0.35 }), 14);
      cauldron.position.y = 0.8; g.add(cauldron);
      const brew = new THREE.Mesh(new THREE.CircleGeometry(0.56, 18), NH.Parts.clay('#7CFFB2', { emissive: '#34D399', emissiveIntensity: 1.4, roughness: 0.3, transparent: true, opacity: 0.92 }));
      brew.rotation.x = -Math.PI / 2; brew.position.y = 1.42; g.add(brew);
      const bubble = NH.Parts.glowSprite('#7CFFB2', 2.2, 0.5); bubble.position.y = 1.4; g.add(bubble);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.75, 32), NH.Parts.glowMat(color, 0.4));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.36; g.add(ring);
      glow = NH.Parts.glowSprite('#7CFFB2', 2.6, 0.3); glow.position.y = 1.5; g.add(glow);
      spin = [ring, brew];
      g.userData = { mats: NH.Parts.collectMats(g) };
    } else if (kind === 'armor'){
      /* 방어구 승급소 — 모루 + 갑옷 거치대 + 방패 (주인공 체급에 맞춤) */
      const base = NH.Parts.cyl(1.7, 1.85, 0.3, stoneD, 10); base.position.y = 0.15; g.add(base);
      /* 모루 */
      const anvilBase = NH.Parts.box(0.7, 0.7, 0.7, woodD); anvilBase.position.set(-0.95, 0.65, 0.15); g.add(anvilBase);
      const anvil = NH.Parts.box(1.2, 0.42, 0.62, NH.Parts.clay('#5B6274', { roughness: 0.45, metalness: 0.45 }));
      anvil.position.set(-0.95, 1.2, 0.15); g.add(anvil);
      const horn = NH.Parts.cone(0.2, 0.55, anvil.material, 6); horn.rotation.z = Math.PI / 2; horn.position.set(-1.62, 1.2, 0.15); g.add(horn);
      /* 갑옷 거치대 */
      const post = NH.Parts.cyl(0.12, 0.15, 2.1, wood, 6); post.position.set(0.95, 1.2, 0); g.add(post);
      const shoulders = NH.Parts.box(1.15, 0.18, 0.38, wood); shoulders.position.set(0.95, 2.24, 0); g.add(shoulders);
      const chest = NH.Parts.box(0.86, 0.95, 0.55, NH.Parts.clay('#9FB3C8', { roughness: 0.35, metalness: 0.5 }));
      chest.position.set(0.95, 1.72, 0); g.add(chest);
      const chestTrim = NH.Parts.box(0.9, 0.14, 0.6, goldT); chestTrim.position.set(0.95, 1.3, 0); g.add(chestTrim);
      for (const sgn of [-1, 1]){
        const pauldron = NH.Parts.sph(0.28, NH.Parts.clay('#B9C6D6', { roughness: 0.32, metalness: 0.5 }), 10);
        pauldron.position.set(0.95 + sgn * 0.62, 2.16, 0); pauldron.scale.set(1.05, 0.8, 1.05); g.add(pauldron);
      }
      const helm = NH.Parts.sph(0.32, NH.Parts.clay('#B9C6D6', { roughness: 0.32, metalness: 0.5 }), 12);
      helm.position.set(0.95, 2.6, 0); g.add(helm);
      const visor = NH.Parts.box(0.4, 0.1, 0.12, NH.Parts.clay('#334155'));
      visor.position.set(0.95, 2.56, 0.28); g.add(visor);
      const crest = NH.Parts.cone(0.12, 0.34, goldT, 5); crest.position.set(0.95, 2.98, 0); g.add(crest);
      const shield = NH.Parts.cyl(0.46, 0.46, 0.12, NH.Parts.clay('#7C5CE0', { roughness: 0.45 }), 12);
      shield.rotation.z = Math.PI / 2; shield.position.set(0.95, 1.66, 0.44); shield.scale.set(1, 1, 1.3); g.add(shield);
      const shieldBoss = NH.Parts.sph(0.12, goldT, 8); shieldBoss.position.set(0.95, 1.66, 0.56); g.add(shieldBoss);
      glow = NH.Parts.glowSprite('#A5B4FC', 2.8, 0.26); glow.position.y = 1.9; g.add(glow);
      g.userData = { mats: NH.Parts.collectMats(g) };
    } else {
      /* 고대 룬 각성단 — 오벨리스크 + 떠 있는 룬 석판 + 룬 링 */
      const base = NH.Parts.cyl(1.9, 2.05, 0.32, stoneD, 8); base.position.y = 0.16; g.add(base);
      const step = NH.Parts.cyl(1.35, 1.45, 0.28, stone, 8); step.position.y = 0.44; g.add(step);
      const obelisk = NH.Parts.box(0.78, 2.5, 0.62, stone); obelisk.position.y = 1.8; g.add(obelisk);
      const tip = NH.Parts.cone(0.48, 0.62, stoneD, 4); tip.position.y = 3.32; tip.rotation.y = Math.PI / 4; g.add(tip);
      /* 룬 문양 4줄 */
      for (let i = 0; i < 4; i++){
        const rune = NH.Parts.box(0.4, 0.07, 0.06, NH.Parts.clay('#FFD166', { emissive: '#F59E0B', emissiveIntensity: 1.1, roughness: 0.4 }));
        rune.position.set(0, 1.2 + i * 0.42, 0.33); g.add(rune);
      }
      const tablet = NH.Parts.box(0.66, 0.9, 0.12, NH.Parts.clay('#8FA8C8', { roughness: 0.4, emissive: '#3B82F6', emissiveIntensity: 0.3 }));
      tablet.position.set(0, 2.0, 1.35); tablet.rotation.x = -0.08; g.add(tablet);
      for (let i = 0; i < 3; i++){
        const line = NH.Parts.box(0.44, 0.06, 0.03, NH.Parts.clay('#FFE9A8', { emissive: '#FFD166', emissiveIntensity: 1.3 }));
        line.position.set(0, 2.24 - i * 0.24, 1.42); g.add(line);
      }
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.72, 32), NH.Parts.glowMat('#FFD166', 0.45));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.35; g.add(ring);
      glow = NH.Parts.glowSprite('#FFD166', 3.8, 0.4); glow.position.y = 1.9; g.add(glow);
      spin = [tablet, ring];
      g.userData = { mats: NH.Parts.collectMats(g) };
    }
    NH.Parts.addOutline(g, 0.2, 1.04);
    g.userData = g.userData || {};
    g.userData.glow = glow;
    g.userData.spin = spin;
    g.userData.kind = kind;
    return g;
  },

  /* ============================================================
   * 9-9차: 상호작용 건물 발판 · 구역 버프 신단 · 가속/회복 패드
   *  - 모두 바닥에 깔리는 판 + 빛나는 링 + 떠 있는 3D 표식 구조
   *  - 판 자체는 콜라이더가 없다(통행 방해 없음). 건물·석상만 충돌체를 갖는다.
   * ============================================================ */
  _padBase(g, color, r){
    const R = r || 1.15;
    const stone = NH.Parts.clay('#5a6076', { roughness: 0.92 });
    const stoneD = NH.Parts.clay('#3c4156', { roughness: 0.95 });
    const base = NH.Parts.cyl(R * 0.98, R * 1.06, 0.14, stoneD, 6);
    base.position.y = 0.07; g.add(base);
    const top = NH.Parts.cyl(R * 0.86, R * 0.92, 0.06, stone, 6);
    top.position.y = 0.16; g.add(top);
    /* 색 인레이 링(바닥에 박힌 띰) */
    const inlay = new THREE.Mesh(new THREE.RingGeometry(R * 0.5, R * 0.64, 6), NH.Parts.glowMat(color, 0.5));
    inlay.rotation.x = -Math.PI / 2; inlay.position.y = 0.2; inlay.renderOrder = 5; g.add(inlay);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R * 0.82, 24), NH.Parts.glowMat(color, 0.2));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.19; disc.renderOrder = 4; g.add(disc);
    const rim = new THREE.Mesh(new THREE.RingGeometry(R * 0.9, R * 1.02, 36), NH.Parts.glowMat(color, 0.9));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.21; rim.renderOrder = 5; g.add(rim);
    /* 육각 테두리 짧은 말뚝 6개 — 발판 윤곽이 어디서든 읽히게 */
    const woodD = NH.Parts.clay('#6d4f34', { roughness: 0.94 });
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const peg = NH.Parts.cyl(0.04, 0.055, 0.17, woodD, 5);
      peg.position.set(Math.cos(a) * R * 1.02, 0.09, Math.sin(a) * R * 1.02);
      g.add(peg);
      const tip = NH.Parts.sph(0.045, NH.Parts.clay(color, { emissive: color, emissiveIntensity: 1.0, roughness: 0.35 }), 6);
      tip.position.set(Math.cos(a) * R * 1.02, 0.19, Math.sin(a) * R * 1.02);
      tip.userData.noOutline = true;
      g.add(tip);
    }
    return { base, top, disc, rim, inlay };
  },

  /* 떠 있는 3D 표식 (발판 위 아이콘) */
  _padMarker(kind, color){
    const grp = new THREE.Group();
    const glowC = color || '#FFD166';
    const mat = NH.Parts.clay(glowC, { emissive: glowC, emissiveIntensity: 0.55, roughness: 0.4 });
    const dark = NH.Parts.clay('#4a4458', { roughness: 0.7 });
    if (kind === 'anvil'){
      const b = NH.Parts.box(0.5, 0.28, 0.3, mat); grp.add(b);
      const h = NH.Parts.cone(0.12, 0.3, mat, 5); h.rotation.z = Math.PI / 2; h.position.set(-0.34, 0, 0); grp.add(h);
      const st = NH.Parts.box(0.18, 0.2, 0.2, dark); st.position.y = -0.24; grp.add(st);
    } else if (kind === 'coins'){
      for (let i = 0; i < 3; i++){
        const c = NH.Parts.cyl(0.21, 0.21, 0.07, mat, 12);
        c.position.set((i - 1) * 0.05, -0.16 + i * 0.15, 0); c.rotation.z = (i - 1) * 0.12; grp.add(c);
      }
      const bag = NH.Parts.sph(0.2, NH.Parts.clay('#b07a4a', { roughness: 0.85 }), 10);
      bag.position.set(0.28, 0.16, 0); bag.scale.set(1, 1.1, 0.9); grp.add(bag);
    } else if (kind === 'build'){
      const box = NH.Parts.box(0.34, 0.26, 0.34, mat); grp.add(box);
      const roof = NH.Parts.cone(0.32, 0.24, mat, 4); roof.position.y = 0.26; roof.rotation.y = Math.PI / 4; grp.add(roof);
      const pillar = NH.Parts.box(0.07, 0.3, 0.07, dark); pillar.position.set(0.26, -0.03, 0.24); grp.add(pillar);
    } else if (kind === 'sword'){
      for (const s of [-1, 1]){
        const blade = NH.Parts.box(0.07, 0.62, 0.03, mat);
        blade.position.set(s * 0.06, 0.06, 0); blade.rotation.z = s * 0.38; grp.add(blade);
        const guard = NH.Parts.box(0.2, 0.05, 0.05, NH.Parts.clay('#e6c07a', { roughness: 0.5 }));
        guard.position.set(s * 0.16, -0.24, 0); guard.rotation.z = s * 0.38; grp.add(guard);
      }
    } else if (kind === 'paw'){
      const padS = NH.Parts.sph(0.17, mat, 10); padS.scale.set(1.15, 0.95, 0.7); grp.add(padS);
      for (let i = 0; i < 4; i++){
        const a = -0.9 + i * 0.6;
        const toe = NH.Parts.sph(0.075, mat, 8);
        toe.position.set(Math.sin(a) * 0.26, 0.2, -0.02 + Math.cos(a) * 0.02); grp.add(toe);
      }
    } else if (kind === 'scroll'){
      const paper = NH.Parts.box(0.4, 0.5, 0.04, NH.Parts.clay('#FFF6E0', { roughness: 0.85 })); grp.add(paper);
      for (let i = 0; i < 3; i++){
        const l = NH.Parts.box(0.28, 0.035, 0.02, NH.Parts.clay('#8a5a2a'));
        l.position.set(0, 0.14 - i * 0.13, 0.03); grp.add(l);
      }
      for (const s of [-1, 1]){
        const roll = NH.Parts.cyl(0.05, 0.05, 0.46, mat, 8);
        roll.position.set(s * 0.21, 0, 0); grp.add(roll);
      }
    } else if (kind === 'potion'){
      const body = NH.Parts.sph(0.17, NH.Parts.clay(glowC, { emissive: glowC, emissiveIntensity: 0.7, roughness: 0.25, transparent: true, opacity: 0.92 }), 12);
      body.scale.set(1, 1.1, 1); grp.add(body);
      const neck = NH.Parts.cyl(0.055, 0.075, 0.2, NH.Parts.clay('#CFE8FF', { roughness: 0.25, transparent: true, opacity: 0.85 }), 8);
      neck.position.y = 0.22; grp.add(neck);
      const cork = NH.Parts.cyl(0.07, 0.06, 0.07, dark, 8); cork.position.y = 0.34; grp.add(cork);
    } else {
      const star = NH.Parts.star(0.26, mat, 0.06); grp.add(star);
    }
    const glow = NH.Parts.glowSprite(glowC, 1.15, 0.4); glow.position.y = 0; grp.add(glow);
    NH.Parts.addOutline(grp, 0.12, 1.05);
    grp.userData = { glow };
    return grp;
  },

  /* 5대 거점 · 상호작용 건물 발판 */
  hubPad(color, icon){
    const g = new THREE.Group();
    const parts = this._padBase(g, color || '#FFD166', 1.15);
    const marker = this._padMarker(icon, color);
    marker.position.y = 1.42; marker.scale.setScalar(1.28); g.add(marker);
    /* 위에서 내려오는 지은 빛기둥 — 발판 위치를 멜리서도 알리되 화면을 가리지 않게 */
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.6, 1.05, 14, 1, true), NH.Parts.glowMat(color, 0.1));
    beam.position.y = 0.62; beam.renderOrder = 4; g.add(beam);
    g.userData = { disc: parts.disc, rim: parts.rim, inlay: parts.inlay, marker, beam, glow: marker.userData.glow, base: parts.base };
    return g;
  },

  /* 구역 버프 신단 */
  shrine(kind, color){
    const g = new THREE.Group();
    const c = color || '#FFD166';
    const stone = NH.Parts.clay('#9aa0b8', { roughness: 0.88, map: NH.Parts.tex('rock') });
    const stoneD = NH.Parts.clay('#646a86', { roughness: 0.92 });
    const gold = NH.Parts.clay('#f0c363', { roughness: 0.4, metalness: 0.35 });
    const base = NH.Parts.cyl(1.5, 1.72, 0.26, stoneD, 8); base.position.y = 0.13; g.add(base);
    const step = NH.Parts.cyl(1.16, 1.28, 0.22, stone, 8); step.position.y = 0.35; g.add(step);
    const band = NH.Parts.torus(1.2, 0.045, gold, 24); band.rotation.x = Math.PI / 2; band.position.y = 0.46; g.add(band);
    /* 세 기둥 + 룬 */
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const px = Math.cos(a) * 0.86, pz = Math.sin(a) * 0.86;
      const col = NH.Parts.box(0.24, 1.42, 0.24, stone); col.position.set(px, 1.16, pz); col.rotation.y = -a; g.add(col);
      const cap = NH.Parts.cone(0.2, 0.26, stoneD, 4); cap.position.set(px, 1.98, pz); cap.rotation.y = -a + Math.PI / 4; g.add(cap);
      const rune = NH.Parts.box(0.1, 0.1, 0.04, NH.Parts.clay(c, { emissive: c, emissiveIntensity: 1.1, roughness: 0.4 }));
      rune.position.set(px * 0.94, 1.3, pz * 0.94); rune.rotation.y = -a; g.add(rune);
    }
    /* 떠 있는 결정 */
    const crystal = NH.Parts.ico(0.42, NH.Parts.clay(c, { emissive: c, emissiveIntensity: 0.9, roughness: 0.25, transparent: true, opacity: 0.95 }), 0);
    crystal.position.y = 2.3; crystal.scale.set(1, 1.35, 1); g.add(crystal);
    const crystalCore = NH.Parts.ico(0.2, NH.Parts.clay('#ffffff', { emissive: '#ffffff', emissiveIntensity: 1.4, roughness: 0.2 }), 0);
    crystalCore.position.y = 2.3; g.add(crystalCore);
    /* 룬 링 2겹 (서로 반대로 돈다) */
    const ringA = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.82, 36), NH.Parts.glowMat(c, 0.62));
    ringA.rotation.x = -Math.PI / 2; ringA.position.y = 1.7; ringA.renderOrder = 5; g.add(ringA);
    const ringB = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.55, 30), NH.Parts.glowMat('#FFFFFF', 0.5));
    ringB.rotation.x = -Math.PI / 2; ringB.position.y = 2.92; ringB.renderOrder = 5; g.add(ringB);
    /* 룬 표식 6개 — 회전하는 글자판 */
    const runeMarks = new THREE.Group();
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2;
      const m = NH.Parts.box(0.14, 0.02, 0.3, NH.Parts.glowMat(c, 0.55));
      m.position.set(Math.cos(a) * 1.0, 0.02, Math.sin(a) * 1.0);
      m.rotation.y = -a; m.renderOrder = 4; runeMarks.add(m);
    }
    runeMarks.position.y = 0.5; g.add(runeMarks);
    /* 바닥 링 · 쿨타임 링 */
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.62, 44), NH.Parts.glowMat(c, 0.4));
    floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.28; floorRing.renderOrder = 4; g.add(floorRing);
    const cdRing = new THREE.Mesh(new THREE.RingGeometry(1.14, 1.3, 44), NH.Parts.glowMat('#9AA3C4', 0.0));
    cdRing.rotation.x = -Math.PI / 2; cdRing.position.y = 0.3; cdRing.renderOrder = 4; g.add(cdRing);
    const glow = NH.Parts.glowSprite(c, 3.4, 0.42); glow.position.y = 2.1; g.add(glow);
    NH.Parts.addOutline(g, 0.2, 1.04);
    g.userData = { crystal, crystalCore, ringA, ringB, runeMarks, floorRing, cdRing, glow, mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* 가속 / 회복 패드 */
  boostPad(kind, color){
    const g = new THREE.Group();
    const speed = kind !== 'heal';
    const c = color || (speed ? '#67E8F9' : '#5FF0A0');
    const stone = NH.Parts.clay('#5c6379', { roughness: 0.92, map: NH.Parts.tex('rock') });
    const plate = NH.Parts.cyl(1.0, 1.08, 0.11, stone, 8); plate.position.y = 0.055; g.add(plate);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), NH.Parts.glowMat(c, 0.24));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.12; disc.renderOrder = 4; g.add(disc);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.04, 34), NH.Parts.glowMat(c, 0.85));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.13; rim.renderOrder = 5; g.add(rim);
    /* 재움전 게이지 링 */
    const gauge = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.85, 36), NH.Parts.glowMat('#FFFFFF', 0.0));
    gauge.rotation.x = -Math.PI / 2; gauge.position.y = 0.14; gauge.renderOrder = 5; g.add(gauge);
    const marks = new THREE.Group();
    if (speed){
      /* 앞으로 나아가는 화살 3개 */
      for (let i = 0; i < 3; i++){
        const z = 0.42 - i * 0.4;
        const m = new THREE.Group();
        for (const s of [-1, 1]){
          const w = NH.Parts.box(0.34, 0.03, 0.11, NH.Parts.glowMat(c, 0.9));
          w.position.set(s * 0.16, 0, 0); w.rotation.y = -s * 0.62; m.add(w);
        }
        m.position.set(0, 0.15 + i * 0.008, z);
        marks.add(m);
      }
    } else {
      for (const s of [0, Math.PI / 2]){
        const b1 = NH.Parts.box(0.62, 0.035, 0.2, NH.Parts.glowMat(c, 0.9));
        b1.rotation.y = s; b1.position.y = 0.14; marks.add(b1);
      }
      for (let i = 0; i < 3; i++){
        const petal = NH.Parts.sph(0.09, NH.Parts.glowMat('#BFF7D8', 0.7), 6);
        const a = (i / 3) * Math.PI * 2;
        petal.position.set(Math.cos(a) * 0.68, 0.16, Math.sin(a) * 0.68);
        marks.add(petal);
      }
    }
    g.add(marks);
    const glow = NH.Parts.glowSprite(c, 1.45, 0.18); glow.position.y = 0.32; g.add(glow);
    g.userData = { disc, rim, gauge, marks, glow, plate };
    return g;
  },

  /* ================= 9-9차: 마을 새 상호작용 건물 ================= */
  /* 훈련장 — 울타리 · 허수아비 · 무기 거치대 */
  trainingYard(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#a9713f', { roughness: 0.9, map: NH.Parts.tex('bark') });
    const woodD = NH.Parts.clay('#7a4f2a', { roughness: 0.93 });
    const straw = NH.Parts.clay('#E8C46A', { roughness: 0.95 });
    const steel = NH.Parts.clay('#C6CFDD', { roughness: 0.35, metalness: 0.5 });
    const cloth = NH.Parts.clay('#D9534F', { roughness: 0.85 });
    /* 바닥 모래 원 */
    const ground = new THREE.Mesh(new THREE.CircleGeometry(2.5, 28), NH.Parts.clay('#DCC59A', { roughness: 0.98 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = 0.03; ground.receiveShadow = true; g.add(ground);
    /* 울타리 (뒤 · 좌우) */
    const rail = (x, z, ry, len) => {
      const f = new THREE.Group();
      for (const s of [-1, 1]){
        const p = NH.Parts.cyl(0.06, 0.075, 1.0, woodD, 6);
        p.position.set(s * len / 2, 0.5, 0); f.add(p);
      }
      for (const y of [0.42, 0.8]){
        const b = NH.Parts.box(len, 0.08, 0.05, wood); b.position.set(0, y, 0); f.add(b);
      }
      f.position.set(x, 0, z); f.rotation.y = ry; return f;
    };
    g.add(rail(0, -2.1, 0, 3.6));
    g.add(rail(-1.8, 0, Math.PI / 2, 3.4));
    /* 허수아비 */
    const post = NH.Parts.cyl(0.07, 0.09, 1.9, woodD, 6); post.position.set(0.1, 0.95, -0.6); g.add(post);
    const arm = NH.Parts.cyl(0.05, 0.05, 1.35, woodD, 6); arm.rotation.z = Math.PI / 2; arm.position.set(0.1, 1.5, -0.6); g.add(arm);
    const body = NH.Parts.sph(0.42, straw, 10);
    body.position.set(0.1, 1.42, -0.6); body.scale.set(1, 1.15, 0.85); g.add(body);
    const straps = NH.Parts.box(0.86, 0.06, 0.86, cloth); straps.position.set(0.1, 1.42, -0.6); g.add(straps);
    const head = NH.Parts.sph(0.26, straw, 10); head.position.set(0.1, 1.96, -0.6); g.add(head);
    const hat = NH.Parts.cone(0.34, 0.2, NH.Parts.clay('#B9A06A', { roughness: 0.95 }), 8); hat.position.set(0.1, 2.16, -0.6); g.add(hat);
    for (const s of [-1, 1]){
      const eye = NH.Parts.box(0.07, 0.07, 0.03, NH.Parts.clay('#3b2b1c', { roughness: 0.8 }));
      eye.position.set(0.1 + s * 0.1, 1.98, -0.37); g.add(eye);
      const glove = NH.Parts.sph(0.1, straw, 6);
      glove.position.set(0.1 + s * 0.7, 1.5, -0.6); g.add(glove);
    }
    /* 과녁 */
    const target = NH.Parts.cyl(0.42, 0.42, 0.08, NH.Parts.clay('#F2E3C6', { roughness: 0.9 }), 16);
    target.rotation.x = Math.PI / 2; target.position.set(1.35, 1.15, -1.55); g.add(target);
    for (const [r, col] of [[0.3, '#D9534F'], [0.16, '#F2E3C6'], [0.07, '#D9534F']]){
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 20), NH.Parts.clay(col, { roughness: 0.85 }));
      ring.position.set(1.35, 1.15, -1.5); g.add(ring);
    }
    const tPost = NH.Parts.cyl(0.06, 0.07, 1.5, woodD, 6); tPost.position.set(1.35, 0.75, -1.62); g.add(tPost);
    /* 무기 거치대 */
    const rack = new THREE.Group();
    for (const s of [-1, 1]){
      const p = NH.Parts.cyl(0.06, 0.08, 1.1, woodD, 6); p.position.set(s * 0.55, 0.55, 0); rack.add(p);
    }
    const bar = NH.Parts.box(1.2, 0.09, 0.09, wood); bar.position.y = 0.95; rack.add(bar);
    for (let i = 0; i < 3; i++){
      const blade = NH.Parts.box(0.07, 0.72, 0.03, steel);
      blade.position.set(-0.34 + i * 0.34, 0.72, 0.06); blade.rotation.z = -0.08 + i * 0.08; rack.add(blade);
      const hilt = NH.Parts.box(0.17, 0.06, 0.06, NH.Parts.clay('#C9A15B', { roughness: 0.6 }));
      hilt.position.set(-0.34 + i * 0.34, 0.99, 0.06); rack.add(hilt);
    }
    rack.position.set(-1.1, 0, 1.1); rack.rotation.y = 0.5; g.add(rack);
    /* 깃발 */
    const pole = NH.Parts.cyl(0.05, 0.06, 2.3, woodD, 6); pole.position.set(1.9, 1.15, 0.9); g.add(pole);
    const flag = NH.Parts.box(0.7, 0.42, 0.03, cloth); flag.position.set(1.55, 1.95, 0.9); g.add(flag);
    const flag2 = NH.Parts.box(0.5, 0.3, 0.03, NH.Parts.clay('#F7D774', { roughness: 0.85 }));
    flag2.position.set(1.45, 1.5, 0.9); g.add(flag2);
    NH.Parts.addOutline(g, 0.16, 1.05);
    g.userData = { mats: NH.Parts.collectMats(g), flag, flag2 };
    return g;
  },

  /* 현상수배 게시판 — 나무 기둥 + 벽보 3장 */
  bountyBoard(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#9a6a3f', { roughness: 0.9, map: NH.Parts.tex('bark') });
    const woodD = NH.Parts.clay('#6d4623', { roughness: 0.93 });
    for (const s of [-1, 1]){
      const p = NH.Parts.cyl(0.09, 0.11, 1.85, woodD, 7); p.position.set(s * 0.92, 0.93, 0); g.add(p);
      const cap = NH.Parts.cone(0.12, 0.2, woodD, 5); cap.position.set(s * 0.92, 1.95, 0); g.add(cap);
    }
    const board = NH.Parts.box(2.0, 1.15, 0.1, wood); board.position.set(0, 1.35, 0); g.add(board);
    /* 벽보 텍스처 */
    const c = document.createElement('canvas'); c.width = 512; c.height = 300;
    const x = c.getContext('2d');
    x.fillStyle = '#EFE1C2'; x.fillRect(0, 0, 512, 300);
    for (let i = 0; i < 3; i++){
      const px = 18 + i * 166, py = 22 + (i % 2) * 16;
      x.fillStyle = '#FFF9E8'; x.fillRect(px, py, 146, 240);
      x.strokeStyle = '#B08A55'; x.lineWidth = 4; x.strokeRect(px, py, 146, 240);
      x.fillStyle = '#8a2b1f'; x.font = 'bold 26px Jua, sans-serif'; x.textAlign = 'center';
      x.fillText('현상수배', px + 73, py + 36);
      x.fillStyle = '#4a3418'; x.font = 'bold 20px Jua, sans-serif';
      x.fillText(['슬라임', '고블린', '보스'][i], px + 73, py + 70);
      x.fillStyle = '#6b5a3f'; x.font = '16px Jua, sans-serif';
      x.fillText('보상 ' + [120, 260, 900][i] + ' G', px + 73, py + 98);
      x.strokeStyle = '#8a2b1f'; x.lineWidth = 3;
      x.beginPath(); x.arc(px + 73, py + 168, 42, 0, 6.3); x.stroke();
      x.fillStyle = '#8a7d63'; x.font = 'bold 30px Jua, sans-serif';
      x.fillText('?', px + 73, py + 180);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.06), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    paper.position.set(0, 1.35, 0.062); g.add(paper);
    /* 못 */
    for (const s of [-1, 1]){
      const nail = NH.Parts.sph(0.045, NH.Parts.clay('#C9CFDD', { roughness: 0.3, metalness: 0.5 }), 6);
      nail.position.set(s * 0.86, 1.83, 0.08); g.add(nail);
    }
    NH.Parts.addOutline(g, 0.16, 1.03);
    g.userData = { mats: NH.Parts.collectMats(g) };
    return g;
  },

  /* 물약 공방 — 가마솥 · 약병 선반 · 차양 */
  potionHut(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#A9805A', { roughness: 0.9, map: NH.Parts.tex('bark') });
    const woodD = NH.Parts.clay('#7A5836', { roughness: 0.93 });
    const stone = NH.Parts.clay('#8d93ad', { roughness: 0.9, map: NH.Parts.tex('rock') });
    /* 카운터 */
    const counter = NH.Parts.box(2.0, 0.14, 0.8, wood); counter.position.set(0, 0.92, 0); g.add(counter);
    for (const sx of [-0.85, 0.85]) for (const sz of [-0.3, 0.3]){
      const leg = NH.Parts.cyl(0.06, 0.07, 0.9, woodD, 6); leg.position.set(sx, 0.45, sz); g.add(leg);
    }
    /* 가마솥 */
    const potStand = NH.Parts.cyl(0.34, 0.4, 0.34, stone, 8); potStand.position.set(-0.55, 0.2, -0.15); g.add(potStand);
    const cauldron = NH.Parts.lathe([[0.001, 0.02], [0.36, 0.03], [0.48, 0.24], [0.42, 0.42]], NH.Parts.clay('#3B3F55', { roughness: 0.5, metalness: 0.3 }), 14);
    cauldron.position.set(-0.55, 0.34, -0.15); g.add(cauldron);
    const brew = new THREE.Mesh(new THREE.CircleGeometry(0.4, 18), NH.Parts.clay('#9BFFC9', { emissive: '#34D399', emissiveIntensity: 1.3, roughness: 0.3, transparent: true, opacity: 0.9 }));
    brew.rotation.x = -Math.PI / 2; brew.position.set(-0.55, 0.72, -0.15); g.add(brew);
    const steam = NH.Parts.glowSprite('#9BFFC9', 1.5, 0.34); steam.position.set(-0.55, 0.95, -0.15); g.add(steam);
    /* 약병 3개 */
    const bottleCols = ['#FF7A8A', '#7AD8FF', '#FFD166'];
    for (let i = 0; i < 3; i++){
      const b = NH.Parts.sph(0.11, NH.Parts.clay(bottleCols[i], { emissive: bottleCols[i], emissiveIntensity: 0.5, roughness: 0.25, transparent: true, opacity: 0.92 }), 10);
      b.position.set(0.15 + i * 0.34, 1.05, 0.06); b.scale.set(1, 1.15, 1); g.add(b);
      const neck = NH.Parts.cyl(0.04, 0.05, 0.12, NH.Parts.clay('#DCEBFF', { roughness: 0.25, transparent: true, opacity: 0.8 }), 8);
      neck.position.set(0.15 + i * 0.34, 1.2, 0.06); g.add(neck);
      const cork = NH.Parts.cyl(0.05, 0.045, 0.05, woodD, 6); cork.position.set(0.15 + i * 0.34, 1.28, 0.06); g.add(cork);
    }
    /* 차양 (천) */
    for (const s of [-1, 1]){
      const p = NH.Parts.cyl(0.05, 0.06, 2.1, woodD, 6); p.position.set(s * 1.05, 1.05, -0.32); g.add(p);
    }
    const canopy = NH.Parts.box(2.35, 0.07, 1.15, NH.Parts.clay('#7C5CE0', { roughness: 0.9 }));
    canopy.position.set(0, 2.12, -0.1); canopy.rotation.x = 0.1; g.add(canopy);
    for (let i = 0; i < 3; i++){
      const stripe = NH.Parts.box(0.36, 0.075, 1.16, NH.Parts.clay('#FFF3DC', { roughness: 0.9 }));
      stripe.position.set(-0.72 + i * 0.72, 2.125, -0.1); stripe.rotation.x = 0.1; g.add(stripe);
    }
    NH.Parts.addOutline(g, 0.16, 1.04);
    g.userData = { mats: NH.Parts.collectMats(g), brew, steam };
    return g;
  },

  /* ================= 9-9차: 구역 바닥 장식 (인스턴스) ================= */
  pebbles(count, area, opts){
    opts = opts || {};
    const geo = new THREE.DodecahedronGeometry(0.16, 0);
    geo.scale(1, 0.45, 1);
    const mat = NH.Parts.clay(opts.base || '#B9B4A6', { roughness: 0.95, map: NH.Parts.tex('rock') });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const cx = (opts.center && opts.center.x) || 0, cz = (opts.center && opts.center.z) || 0;
    const cols = opts.colors || ['#C9C4B6', '#A79F92', '#D6CFC0'];
    for (let i = 0; i < count; i++){
      const x = cx + (Math.random() - 0.5) * area, z = cz + (Math.random() - 0.5) * area;
      const hide = opts.skip && opts.skip(x, z);
      dummy.position.set(x, hide ? -50 : (opts.yFn ? opts.yFn(x, z) : 0) + 0.04, z);
      dummy.rotation.set(Math.random() * 0.4, Math.random() * 6, Math.random() * 0.4);
      const s = hide ? 0 : 0.55 + Math.random() * 0.95;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, new THREE.Color(cols[Math.floor(Math.random() * cols.length)]));
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.castShadow = false; inst.receiveShadow = false;
    return inst;
  },

  reeds(count, area, opts){
    opts = opts || {};
    const geo = new THREE.ConeGeometry(0.06, 1.0, 4);
    geo.translate(0, 0.5, 0);
    const mat = NH.Parts.clay(opts.base || '#6C8F5A', { roughness: 0.9 });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const cx = (opts.center && opts.center.x) || 0, cz = (opts.center && opts.center.z) || 0;
    const cols = opts.colors || ['#7BA05B', '#9BBF6A', '#5E7F4E'];
    for (let i = 0; i < count; i++){
      const a = Math.random() * Math.PI * 2, r = Math.random() * area * 0.5;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const hide = opts.skip && opts.skip(x, z);
      dummy.position.set(x, hide ? -50 : (opts.yFn ? opts.yFn(x, z) : 0), z);
      dummy.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * 6, (Math.random() - 0.5) * 0.3);
      const s = hide ? 0 : 0.6 + Math.random() * 0.8;
      dummy.scale.set(s, s * (0.8 + Math.random() * 0.7), s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, new THREE.Color(cols[Math.floor(Math.random() * cols.length)]));
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    return inst;
  },

  petals(count, area, opts){
    opts = opts || {};
    const geo = new THREE.CircleGeometry(0.11, 5);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(opts.base || '#FFC2D6'), transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const cx = (opts.center && opts.center.x) || 0, cz = (opts.center && opts.center.z) || 0;
    const cols = opts.colors || ['#FFC2D6', '#FFD9E4', '#FFA8C4'];
    for (let i = 0; i < count; i++){
      const x = cx + (Math.random() - 0.5) * area, z = cz + (Math.random() - 0.5) * area;
      const hide = opts.skip && opts.skip(x, z);
      dummy.position.set(x, hide ? -50 : (opts.yFn ? opts.yFn(x, z) : 0) + 0.045, z);
      dummy.rotation.set(0, Math.random() * 6, 0);
      const s = hide ? 0 : 0.6 + Math.random() * 1.1;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, new THREE.Color(cols[Math.floor(Math.random() * cols.length)]));
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.renderOrder = 3;
    return inst;
  },

};
