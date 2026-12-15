/* ============================================================
 * 냥이 무쌍 · 고양이 기사 캐릭터 (점토 피규어 스타일)
 * 손에 무기 1개 + 등 뒤 반원 궤도에 서브 무기 5개 부유
 * 4차 개편: 망토 피벗/기울기 고정 · 곡선 튜브 꼬리 · 캡슐 팔다리 · 무기 1.3배
 * ============================================================ */
window.NH = window.NH || {};

NH.Cat = {
  /* 11차 배치 B: 코랄 망토 천 + 등 문양(백합/튤립) + 크림 테두리 */
  capeTexture(){
    if (this._capeTex) return this._capeTex;
    const S = 256;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    /* 천 바탕 — 위에서 아래로 살짝 깊어지는 코랄 */
    const grd = g.createLinearGradient(0, 0, 0, S);
    grd.addColorStop(0, '#F2957E'); grd.addColorStop(0.55, '#EA8368'); grd.addColorStop(1, '#DE7259');
    g.fillStyle = grd; g.fillRect(0, 0, S, S);
    /* 천 결 (아주 옅은 세로 주름) */
    for (let i = 0; i < 26; i++){
      const x = (i / 26) * S + Math.sin(i * 1.7) * 3;
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(150,60,45,.07)';
      g.lineWidth = 2 + (i % 3);
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.sin(i) * 6, S); g.stroke();
    }
    /* 크림 테두리 */
    g.strokeStyle = 'rgba(255,244,224,.85)';
    g.lineWidth = 7;
    this._roundRect(g, 13, 13, S - 26, S - 26, 26); g.stroke();
    /* 등 문양 — 백합/튤립 (밝은 코랄) */
    g.save();
    g.translate(S / 2, S * 0.50);
    g.fillStyle = 'rgba(250,190,172,.92)';
    /* 가운데 꽃잎 */
    g.beginPath();
    g.moveTo(0, -74);
    g.bezierCurveTo(26, -40, 30, -6, 0, 14);
    g.bezierCurveTo(-30, -6, -26, -40, 0, -74);
    g.fill();
    /* 좌우 꽃잎 */
    for (const s2 of [-1, 1]){
      g.beginPath();
      g.moveTo(s2 * 8, -6);
      g.bezierCurveTo(s2 * 54, -28, s2 * 62, 16, s2 * 22, 26);
      g.bezierCurveTo(s2 * 14, 14, s2 * 12, 2, s2 * 8, -6);
      g.fill();
    }
    /* 아래 잎/받침 */
    g.beginPath();
    g.moveTo(-30, 30); g.quadraticCurveTo(0, 54, 30, 30);
    g.quadraticCurveTo(0, 74, -30, 30);
    g.fill();
    g.fillRect(-3, 36, 6, 46);
    g.restore();
    this._capeTex = new THREE.CanvasTexture(c);
    if ('encoding' in this._capeTex) this._capeTex.encoding = THREE.sRGBEncoding;
    return this._capeTex;
  },

  _roundRect(g, x, y, w, h, r){
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  },

  /* 메시만으로 구성된 바운딩 박스 (스프라이트 제외) */
  meshBounds(root){
    const box = new THREE.Box3();
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const b = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
      box.union(b);
    });
    return box;
  },

  /* 끝으로 갈수록 가늘어지는 튜브 지오메트리 */
  taperTube(curve, seg, rad, r0, pow){
    const geo = new THREE.TubeGeometry(curve, seg, r0, rad, false);
    const pos = geo.attributes.position;
    const ring = rad + 1;
    const c = new THREE.Vector3();
    for (let i = 0; i <= seg; i++){
      const u = i / seg;
      curve.getPointAt(u, c);
      const k = Math.pow(1 - u, pow == null ? 0.75 : pow) * 0.92 + 0.08;
      for (let j = 0; j < ring; j++){
        const idx = i * ring + j;
        pos.setXYZ(idx,
          c.x + (pos.getX(idx) - c.x) * k,
          c.y + (pos.getY(idx) - c.y) * k,
          c.z + (pos.getZ(idx) - c.z) * k);
      }
    }
    geo.computeVertexNormals();
    return geo;
  },

  /* ============================================================
   * 11차 배치 B: 무기 4대 테마 등급별 3D 실루엣 (64절)
   *  tier 0 = 일반/고급  : 파스텔 장난감 무기 그대로 (weapon_style 1·3)
   *  tier 1 = 희귀/영웅  : 황금 냥이 가드 + 사파이어 룬 (weapon_style 4)
   *  tier 2 = 전설/신화+ : 초승달 날개 + 별빛 크리스탈 (weapon_style 2)
   * ============================================================ */
  themeParts(g, tier){
    if (!tier) return;
    const clay = (c, o) => NH.Parts.clay(c, o || { roughness: 0.4, metalness: 0.3 });
    const gold = clay('#E9C083', { roughness: 0.3, metalness: 0.62 });
    const goldD = clay('#D3A45C', { roughness: 0.34, metalness: 0.55 });
    const sapphire = clay('#3E7BFA', { roughness: 0.24, metalness: 0.35, emissive: '#2C58F0', emissiveIntensity: 0.5 });
    const crystal = clay('#EFE7FF', { roughness: 0.2, metalness: 0.15, emissive: '#C9B6FF', emissiveIntensity: 0.55 });
    const silver = clay('#E3E9F2', { roughness: 0.26, metalness: 0.7 });

    /* ---- 공통: 황금 가드 + 냥이 머리 폼멜 ---- */
    const guard = NH.Parts.box(0.30, 0.052, 0.075, gold);
    guard.position.y = 0.205;
    g.add(guard);
    for (const s of [-1, 1]){
      const wing = NH.Parts.cone(0.045, 0.13, goldD, 4);
      wing.position.set(s * 0.165, 0.215, 0);
      wing.rotation.z = s * Math.PI / 2.1;
      wing.scale.set(1, 1, 0.5);
      g.add(wing);
    }
    /* 냥이 머리 폼멜 (귀 2개 + 사파이어 눈) */
    const head = NH.Parts.sph(0.062, gold, 12);
    head.position.y = -0.045; head.scale.set(1.05, 0.9, 0.85);
    g.add(head);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.030, 0.06, goldD, 5);
      ear.position.set(s * 0.038, 0.022, 0);
      ear.rotation.z = s * 0.42;
      g.add(ear);
    }
    for (const s of [-1, 1]){
      const eye = NH.Parts.sph(0.014, sapphire, 6);
      eye.position.set(s * 0.024, -0.032, 0.05);
      eye.scale.set(1, 1, 0.5);
      g.add(eye);
    }
    /* 사파이어 룬 (가드 중앙) */
    const gem = NH.Parts.sph(0.038, sapphire, 10);
    gem.position.y = 0.207; gem.rotation.z = Math.PI / 4; gem.scale.set(1, 1, 0.62);
    g.add(gem);

    if (tier >= 2){
      /* 초승달 날개 2장 (가드에서 위로 뻗는 달 조각) */
      for (const s of [-1, 1]){
        const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.020, 6, 14, Math.PI * 0.95), gold);
        crescent.position.set(s * 0.10, 0.30, 0);
        crescent.rotation.z = s > 0 ? -0.5 : Math.PI + 0.5;
        crescent.rotation.y = s * 0.12;
        g.add(crescent);
      }
      /* 별빛 크리스탈 3점 (검신 위) */
      const starAt = [[0, 0.52, 0.03], [-0.075, 0.72, 0.02], [0.085, 0.86, 0.02]];
      for (let i = 0; i < starAt.length; i++){
        const p = starAt[i];
        const st = NH.Parts.star(0.052 - i * 0.008, crystal, 0.022);
        st.position.set(p[0], p[1], p[2]);
        st.rotation.z = i * 0.4;
        g.add(st);
      }
      /* 검신 중앙 룬 홀 (가산 발광 링) */
      const halo = NH.Parts.torus(0.10, 0.008, crystal, 16);
      halo.position.y = 0.60; halo.rotation.x = Math.PI / 2.2;
      g.add(halo);
      /* 은빛 날밑 테두리 */
      for (const s of [-1, 1]){
        const edge = NH.Parts.box(0.012, 0.30, 0.055, silver);
        edge.position.set(s * 0.075, 0.46, 0);
        edge.rotation.z = s * 0.10;
        g.add(edge);
      }
    }
  },

  /* 단일 무기 3D 메시 — length 는 완성품의 전체 길이(월드 단위)
     dye 를 넘기면 이 무기에만 5색 컬러 스와치가 입혀진다. */
  buildWeapon(famId, gradeId, level, length, thick, dye){
    const WP = NH_DATA.WEAPON;
    const fam = WP.familyById(famId);
    const grade = WP.gradeById(gradeId);
    const type = WP.TYPES[fam.type] || WP.TYPES.SWORD;
    const C = WP.colorsOf({ baseId: fam.id, dye });
    const g = new THREE.Group();
    const c1 = C.c1, c2 = C.c2, c3 = C.c3;
    const clay = (c, o) => NH.Parts.clay(c, o || { roughness: 0.42, metalness: 0.22 });
    const body = clay(c1);
    const trim = clay(c2);
    const point = clay(c3, { roughness: 0.3, metalness: 0.15, emissive: c3, emissiveIntensity: 0.35 });
    const wood = NH.Parts.clay('#7C4D25', { roughness: 0.82 });
    const woodDark = NH.Parts.clay('#4A3320', { roughness: 0.9 });
    const cream = NH.Parts.clay('#FFF8F0', { roughness: 0.55 });
    const ink = new THREE.MeshBasicMaterial({ color: '#111827' });
    const shape = fam.shape;
    const arcShape = (pts, depth) => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
      return new THREE.Mesh(geo, body);
    };

    /* ---------------- 기본 손잡이 (모든 무기 공통 뼈대) ---------------- */
    const addGrip = (len, r, mat, wrapCol) => {
      const grip = NH.Parts.cyl(r * 0.86, r, len, mat || woodDark, 8);
      grip.position.y = len / 2 - 0.02;
      g.add(grip);
      const pom = NH.Parts.sph(r * 1.5, point, 10);
      pom.position.y = -0.03; pom.scale.set(1, 0.8, 1);
      g.add(pom);
      if (wrapCol){
        for (let i = 0; i < 3; i++){
          const wr = NH.Parts.torus(r * 1.03, r * 0.22, clay(wrapCol), 8);
          wr.rotation.x = Math.PI / 2; wr.position.y = 0.02 + i * (len * 0.26);
          g.add(wr);
        }
      }
      return len;
    };

    if (shape === 'churu'){
      /* 츄르검: 통통한 츄르 파우치 검신 + 딸기/연어/크림 팁 */
      const pouch = NH.Parts.capsule(0.12, 0.32, body, 16);
      pouch.position.y = 0.36; pouch.scale.set(1.08, 1, 0.8);
      g.add(pouch);
      /* 파우치 지퍼(톱니) */
      for (let i = 0; i < 6; i++){
        const tooth = NH.Parts.box(0.042, 0.02, 0.03, cream);
        tooth.position.set(0, 0.2 + i * 0.068, 0.09);
        g.add(tooth);
      }
      /* 파우치 하이라이트 */
      const shine = NH.Parts.box(0.035, 0.3, 0.02, clay('#FFFFFF', { transparent: true, opacity: 0.55, roughness: 0.3 }));
      shine.position.set(-0.075, 0.4, 0.085); shine.rotation.z = 0.04; g.add(shine);
      /* 세 가지 맛 팁 */
      const tips = [c1, c2, c3];
      for (let i = 0; i < 3; i++){
        const tip = NH.Parts.sph(0.058, clay(tips[i]), 10);
        tip.position.set((i - 1) * 0.072, 0.67, 0.01);
        tip.scale.set(1, 1.3, 0.85);
        g.add(tip);
        const tipCap = NH.Parts.cyl(0.03, 0.036, 0.03, cream, 8);
        tipCap.position.set((i - 1) * 0.072, 0.74, 0.01);
        g.add(tipCap);
      }
      /* 봉인 캡 + 손잡이 스틱 */
      const cap = NH.Parts.cyl(0.085, 0.1, 0.09, trim, 12);
      cap.position.y = 0.17; g.add(cap);
      const stick = NH.Parts.cyl(0.028, 0.032, 0.2, cream, 8);
      stick.position.y = 0.07; g.add(stick);
      const ring = NH.Parts.torus(0.045, 0.012, point, 10);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; g.add(ring);
      const label = NH.Parts.box(0.095, 0.1, 0.012, clay('#FFF3E0', { roughness: 0.7 }));
      label.position.set(0, 0.33, 0.1); g.add(label);
      const labelBand = NH.Parts.box(0.095, 0.022, 0.014, clay('#E8597A', { roughness: 0.6 }));
      labelBand.position.set(0, 0.365, 0.104); g.add(labelBand);
      for (let i = 0; i < 2; i++){
        const line = NH.Parts.box(0.06, 0.008, 0.004, clay('#E8597A'));
        line.position.set(0, 0.352 - i * 0.026, 0.069); g.add(line);
      }
    } else if (shape === 'claw'){
      /* 발톱검: 3단 발톱 칼날 + 꾹꾹이 젤리 가드 */
      addGrip(0.12, 0.028, woodDark, c3);
      for (let i = 0; i < 3; i++){
        const cl = NH.Parts.cone(0.036, 0.5 - i * 0.06, i === 1 ? point : body, 7);
        cl.position.set((i - 1) * 0.055, 0.36 + (i === 1 ? 0.05 : 0), 0);
        cl.rotation.z = (i - 1) * 0.2;
        cl.rotation.x = -0.06;
        cl.scale.set(1, 1, 0.62);
        g.add(cl);
      }
      /* 꾹꾹이 젤리 가드 (발바닥 + 젤리 4개) */
      const pad = NH.Parts.sph(0.075, clay('#FF8FAB', { roughness: 0.5 }), 12);
      pad.position.y = 0.2; pad.scale.set(1.15, 0.6, 0.9); g.add(pad);
      for (let i = 0; i < 3; i++){
        const toe = NH.Parts.sph(0.032, clay('#FFC2D1', { roughness: 0.45 }), 8);
        toe.position.set((i - 1) * 0.045, 0.235, 0.035);
        g.add(toe);
      }
      const cuff = NH.Parts.torus(0.05, 0.014, trim, 12);
      cuff.rotation.x = Math.PI / 2; cuff.position.y = 0.135; g.add(cuff);
    } else if (shape === 'catnip'){
      /* 캣닢 대검: 잎사귀 광폭 검신 + 줄기 + 잎 장식 */
      addGrip(0.26, 0.038, wood, c2);
      const leaf = arcShape([
        [0, 0.24], [0.15, 0.38], [0.2, 0.62], [0.13, 0.86],
        [0.03, 1.0], [-0.06, 0.86], [-0.11, 0.6], [-0.08, 0.38], [-0.02, 0.26]
      ], 0.045);
      leaf.position.z = -0.022;
      g.add(leaf);
      /* 잎맥 */
      const vein = NH.Parts.cyl(0.008, 0.02, 0.72, trim, 5);
      vein.position.set(0, 0.62, 0.035); g.add(vein);
      for (let i = 0; i < 4; i++){
        const rib = NH.Parts.cyl(0.006, 0.009, 0.16, trim, 4);
        rib.position.set((i % 2 ? -1 : 1) * 0.055, 0.5 + i * 0.14, 0.03);
        rib.rotation.z = (i % 2 ? 1 : -1) * 1.05;
        g.add(rib);
      }
      /* 줄기에서 돋은 작은 캣닢 잎 */
      for (const s of [-1, 1]){
        const lf = NH.Parts.sph(0.055, clay('#A7C957', { roughness: 0.6 }), 8);
        lf.position.set(s * 0.075, 0.24, 0.02);
        lf.scale.set(1.2, 0.35, 0.6); lf.rotation.z = s * 0.5;
        g.add(lf);
      }
      const guard = NH.Parts.cyl(0.085, 0.075, 0.05, point, 10);
      guard.position.y = 0.23; g.add(guard);
    } else if (shape === 'fishbone'){
      /* 생선가시 창: 뼈마디 척추 + 갈비뼈 + 꼬리 장식 */
      addGrip(0.22, 0.03, wood, c2);
      const spine = NH.Parts.cyl(0.016, 0.022, 0.9, cream, 8);
      spine.position.y = 0.66; g.add(spine);
      /* 머리뼈 */
      const skull = NH.Parts.sph(0.09, cream, 12);
      skull.position.y = 1.13; skull.scale.set(0.9, 1.15, 0.7); g.add(skull);
      const eye = NH.Parts.sph(0.028, clay('#2B2140', { roughness: 0.3 }), 8);
      eye.position.set(0.045, 1.15, 0.06); g.add(eye);
      const snout = NH.Parts.cone(0.045, 0.16, point, 6);
      snout.position.y = 1.25; g.add(snout);
      /* 갈비뼈 7쌍 */
      for (let i = 0; i < 7; i++){
        const y = 0.42 + i * 0.095;
        const len = 0.24 - i * 0.022;
        for (const s of [-1, 1]){
          const rib = NH.Parts.cyl(0.006, 0.012, len, cream, 5);
          rib.position.set(s * (0.02 + len * 0.45), y, 0);
          rib.rotation.z = s * 1.15;
          g.add(rib);
        }
      }
      /* 꼬리 지느러미 (창자루 아래 장식) */
      for (const s of [-1, 1]){
        const fin = NH.Parts.cone(0.07, 0.2, point, 5);
        fin.position.set(s * 0.06, 0.2, 0);
        fin.rotation.z = s * 0.9;
        fin.scale.set(1, 1, 0.4);
        g.add(fin);
      }
      const band = NH.Parts.torus(0.045, 0.013, trim, 12);
      band.rotation.x = Math.PI / 2; band.position.y = 0.26; g.add(band);
    } else if (shape === 'starbell'){
      /* 별빛 방울봉: 별 코어 + 방울 + 고리 */
      const rod = NH.Parts.cyl(0.022, 0.032, 0.56, woodDark, 8);
      rod.position.y = 0.29; g.add(rod);
      const rodTrim = NH.Parts.torus(0.032, 0.01, point, 10);
      rodTrim.rotation.x = Math.PI / 2; rodTrim.position.y = 0.16; g.add(rodTrim);
      /* 방울 */
      const bell = NH.Parts.sph(0.13, body, 16);
      bell.position.y = 0.71; bell.scale.set(1, 1.08, 1); g.add(bell);
      const brim = NH.Parts.torus(0.105, 0.018, trim, 16);
      brim.rotation.x = Math.PI / 2; brim.position.y = 0.62; g.add(brim);
      const slit = NH.Parts.box(0.02, 0.06, 0.02, ink);
      slit.position.set(0, 0.66, 0.125); g.add(slit);
      const clapper = NH.Parts.sph(0.032, point, 8);
      clapper.position.y = 0.60; g.add(clapper);
      /* 별 코어 + 꼭지 */
      const star = NH.Parts.star(0.11, point, 0.045);
      star.position.y = 0.87; g.add(star);
      const ring = NH.Parts.torus(0.04, 0.012, trim, 10);
      ring.position.y = 0.98; ring.rotation.x = Math.PI / 2.4; g.add(ring);
      const halo = NH.Parts.torus(0.155, 0.01, point, 18);
      halo.position.y = 0.71; halo.rotation.x = Math.PI / 2.6; g.add(halo);
      /* 작은 방울 2개 */
      for (const s of [-1, 1]){
        const mini = NH.Parts.sph(0.035, trim, 8);
        mini.position.set(s * 0.14, 0.62, 0); g.add(mini);
      }
    } else if (shape === 'scratcher'){
      /* 스크래처 톱검: 긁기 판자 톱니 칼날 + 붉은 감김 손잡이 */
      addGrip(0.16, 0.032, wood, '#E63946');
      const plank = NH.Parts.box(0.16, 0.62, 0.05, body);
      plank.position.y = 0.48; g.add(plank);
      /* 골판지 결 */
      for (let i = 0; i < 4; i++){
        const line = NH.Parts.box(0.15, 0.012, 0.056, trim);
        line.position.set(0, 0.28 + i * 0.13, 0); g.add(line);
      }
      /* 톱니 */
      for (let i = 0; i < 8; i++){
        const tooth = NH.Parts.cone(0.024, 0.08, cream, 4);
        tooth.position.set(0.095, 0.24 + i * 0.08, 0);
        tooth.rotation.z = -Math.PI / 2;
        g.add(tooth);
      }
      const cross = NH.Parts.box(0.22, 0.045, 0.055, point);
      cross.position.y = 0.18; g.add(cross);
      const clawMark = NH.Parts.box(0.012, 0.2, 0.06, point);
      clawMark.position.set(-0.03, 0.5, 0); clawMark.rotation.z = 0.2; g.add(clawMark);
    } else if (shape === 'pawhammer'){
      /* 솜방망이 망치: 분홍 젤리 펀치 헤드 + 목재 손잡이 */
      const handle = NH.Parts.cyl(0.04, 0.05, 0.66, wood, 8);
      handle.position.y = 0.35; g.add(handle);
      const wrap = NH.Parts.cyl(0.052, 0.052, 0.1, woodDark, 8);
      wrap.position.y = 0.09; g.add(wrap);
      const head = NH.Parts.sph(0.22, body, 20);
      head.position.y = 0.76; head.scale.set(1.08, 0.95, 1.02); g.add(head);
      /* 솜 스티치 */
      const seam = NH.Parts.torus(0.21, 0.014, cream, 20);
      seam.rotation.x = Math.PI / 2; seam.position.y = 0.76; g.add(seam);
      const seam2 = NH.Parts.torus(0.19, 0.01, trim, 18);
      seam2.rotation.y = Math.PI / 2; seam2.position.y = 0.76; g.add(seam2);
      /* 발바닥 젤리 */
      const pad = NH.Parts.sph(0.09, cream, 12);
      pad.position.set(0, 0.76, 0.2); pad.scale.set(1, 0.9, 0.35); g.add(pad);
      for (let i = 0; i < 3; i++){
        const toe = NH.Parts.sph(0.038, trim, 8);
        toe.position.set((i - 1) * 0.07, 0.85, 0.19);
        g.add(toe);
      }
      const collar = NH.Parts.torus(0.09, 0.022, point, 12);
      collar.rotation.x = Math.PI / 2; collar.position.y = 0.58; g.add(collar);
    } else if (shape === 'mackerel'){
      /* 고등어 태도: 등지느러미 + 줄무늬 곡선 검신 */
      addGrip(0.2, 0.03, woodDark, c2);
      const blade = arcShape([
        [0.03, 0.22], [0.14, 0.44], [0.13, 0.68], [0.06, 0.88],
        [0.0, 1.0], [-0.05, 0.9], [-0.07, 0.62], [-0.03, 0.34]
      ], 0.038);
      blade.position.z = -0.019;
      g.add(blade);
      /* 등지느러미 */
      for (let i = 0; i < 3; i++){
        const fin = NH.Parts.cone(0.038, 0.13, trim, 4);
        fin.position.set(-0.075, 0.56 + i * 0.13, 0);
        fin.rotation.z = 1.15; fin.scale.set(1, 1, 0.4);
        g.add(fin);
      }
      /* 고등어 줄무늬 */
      for (let i = 0; i < 4; i++){
        const stripe = NH.Parts.box(0.11, 0.03, 0.042, clay(c3, { roughness: 0.6 }));
        stripe.position.set(0.02 + i * 0.008, 0.36 + i * 0.13, 0);
        stripe.rotation.z = -0.22;
        g.add(stripe);
      }
      /* 꼬리지느러미 (폼멜) */
      for (const s of [-1, 1]){
        const fin = NH.Parts.cone(0.06, 0.17, body, 4);
        fin.position.set(s * 0.045, 0.04, 0);
        fin.rotation.z = s * 1.0; fin.scale.set(1, 1, 0.45);
        g.add(fin);
      }
      const eye = NH.Parts.sph(0.022, point, 6);
      eye.position.set(0.04, 0.24, 0.03); g.add(eye);
      const tsuba = NH.Parts.cyl(0.075, 0.068, 0.028, point, 12);
      tsuba.position.y = 0.225; g.add(tsuba);
    } else if (shape === 'moonwhip'){
      /* 달빛 낚싯대 채찍: 구부러지는 낚싯대 + 미끼 추 + 릴 */
      const rod = NH.Parts.cyl(0.024, 0.042, 0.62, wood, 8);
      rod.position.y = 0.34; g.add(rod);
      /* 3마디로 휘어지는 끝 */
      let px = 0, py = 0.64, ang = 0;
      for (let i = 0; i < 4; i++){
        const seg = NH.Parts.cyl(0.016 - i * 0.002, 0.022 - i * 0.002, 0.16, body, 6);
        ang += 0.22;
        seg.position.set(px + Math.sin(ang) * 0.075, py + Math.cos(ang) * 0.075, 0);
        seg.rotation.z = -ang;
        g.add(seg);
        px += Math.sin(ang) * 0.15; py += Math.cos(ang) * 0.15;
      }
      /* 낚싯줄 */
      const line = NH.Parts.cyl(0.004, 0.004, 0.34, NH.Parts.clay('#E2E8F0', { roughness: 0.3 }), 4);
      line.position.set(px + 0.29, py - 0.11, 0);
      line.rotation.z = 0.24; g.add(line);
      /* 미끼 별 추 */
      const lure = NH.Parts.star(0.085, point, 0.035);
      lure.position.set(px + 0.33, py - 0.3, 0); g.add(lure);
      const bell = NH.Parts.sph(0.04, trim, 8);
      bell.position.set(px + 0.33, py - 0.38, 0); g.add(bell);
      /* 릴 + 손잡이 */
      const reel = NH.Parts.cyl(0.055, 0.055, 0.035, trim, 12);
      reel.rotation.z = Math.PI / 2; reel.position.set(0.06, 0.3, 0); g.add(reel);
      const crank = NH.Parts.cyl(0.014, 0.014, 0.09, point, 5);
      crank.position.set(0.1, 0.3, 0.05); crank.rotation.z = 0.5; g.add(crank);
      const crescent = NH.Parts.torus(0.06, 0.014, point, 12);
      crescent.position.set(0, 0.16, 0); crescent.rotation.x = Math.PI / 2.2; g.add(crescent);
    } else if (shape === 'abyssblade'){
      /* 심연의 흑묘검: 자정 검신 + 보라 엣지 + 붉은 룬 */
      addGrip(0.28, 0.038, clay('#1B1633', { roughness: 0.6 }), c2);
      const blade = arcShape([
        [0.05, 0.26], [0.15, 0.5], [0.14, 0.74], [0.05, 0.98],
        [0.0, 1.06], [-0.06, 0.94], [-0.09, 0.66], [-0.05, 0.38]
      ], 0.05);
      blade.position.z = -0.025;
      g.add(blade);
      /* 보라 엣지 (한쪽 날) */
      const edge = NH.Parts.box(0.022, 0.66, 0.058, point);
      edge.position.set(-0.095, 0.66, 0); edge.rotation.z = 0.1; g.add(edge);
      /* 붉은 룬 줄기 */
      for (let i = 0; i < 3; i++){
        const rune = NH.Parts.box(0.05, 0.02, 0.058, clay('#FF5400', { emissive: '#FF5400', emissiveIntensity: 0.9, roughness: 0.3 }));
        rune.position.set(0.02, 0.42 + i * 0.17, 0); rune.rotation.z = -0.14; g.add(rune);
      }
      /* 고양이 눈 코등이 */
      for (const s of [-1, 1]){
        const eye = NH.Parts.sph(0.042, clay('#C77DFF', { emissive: '#C77DFF', emissiveIntensity: 1.1, roughness: 0.25 }), 8);
        eye.position.set(s * 0.07, 0.2, 0.05); eye.scale.set(1.2, 0.7, 0.5); g.add(eye);
      }
      const guard = NH.Parts.sph(0.1, clay('#2A2340', { roughness: 0.5 }), 12);
      guard.position.y = 0.2; guard.scale.set(1.5, 0.4, 0.8); g.add(guard);
      /* 뿔 폼멜 */
      for (const s of [-1, 1]){
        const horn = NH.Parts.cone(0.03, 0.14, point, 5);
        horn.position.set(s * 0.05, -0.02, 0);
        horn.rotation.z = s * 2.2; g.add(horn);
      }
      const veilGlow = NH.Parts.glowSprite('#C77DFF', 0.9, 0.42);
      veilGlow.position.y = 0.62; g.add(veilGlow);
    } else {
      /* ---------------- 구세이브 호환 기본 실루엣 ---------------- */
      if (fam.type === 'SWORD' || fam.type === 'DAGGER' || fam.type === 'SPEAR'){
        const dag = fam.type === 'DAGGER';
        const len = dag ? 0.34 : 0.62;
        const bw = dag ? 0.084 : 0.108;
        const blade = NH.Parts.cone(bw, len, body, 4);
        blade.rotation.y = Math.PI / 4;
        blade.scale.set(1, 1, 0.44);
        blade.position.y = 0.2 + len / 2;
        g.add(blade);
        const guard = NH.Parts.box(bw * 2.7, 0.042, 0.072, point);
        guard.position.y = 0.188; g.add(guard);
        addGrip(0.19, 0.03, woodDark, c3);
      } else if (fam.type === 'MACE'){
        addGrip(0.56, 0.036, woodDark, c3);
        const head = NH.Parts.sph(0.145, body, 14); head.position.y = 0.56; g.add(head);
        for (let i = 0; i < 6; i++){
          const sp = NH.Parts.cone(0.045, 0.12, point, 6);
          const a = (i / 6) * Math.PI * 2;
          sp.position.set(Math.cos(a) * 0.145, 0.56, Math.sin(a) * 0.145);
          sp.rotation.z = -Math.cos(a) * 0.95; sp.rotation.x = Math.sin(a) * 0.95;
          g.add(sp);
        }
      } else {
        const stick = NH.Parts.cyl(0.022, 0.03, 0.6, woodDark, 8); stick.position.y = 0.3; g.add(stick);
        const star = NH.Parts.star(0.12, point, 0.05); star.position.y = 0.7; g.add(star);
        const halo = NH.Parts.torus(0.145, 0.012, trim, 16); halo.position.y = 0.7; halo.rotation.x = Math.PI / 2.4; g.add(halo);
      }
    }

    /* 등급 광휘 */
    const gi = WP.GRADES.indexOf(grade);
    /* 11차 배치 B: 등급별 4대 테마 실루엣 (희귀/영웅 = 황금·사파이어, 전설+ = 초승달·별빛) */
    try {
      const tier = gi >= 4 ? 2 : (gi >= 2 ? 1 : 0);
      if (tier) this.themeParts(g, tier);
    } catch (e){ console.warn('weapon theme', e); }
    if (gi >= 2){
      const sp = NH.Parts.glowSprite(grade.color, 1.2 + gi * 0.16, 0.42 + gi * 0.05);
      sp.position.y = 0.5;
      g.add(sp);
    }
    /* 전체 길이 정규화 + 두께 보강 */
    const box = this.meshBounds(g);
    const size = new THREE.Vector3(); box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const lvS = 1 + (level >= 40 ? 0.14 : level >= 25 ? 0.08 : level >= 12 ? 0.04 : 0);
    const target = (length || 2.3) * lvS;
    const k = target / maxDim;
    const th = thick == null ? 1 : thick;
    g.scale.set(k * th, k, k * th);
    g.userData.mats = NH.Parts.collectMats(g);
    g.userData.gradeColor = grade.color;
    g.userData.family = fam;
    g.userData.type = type;
    g.userData.dye = dye || 'base';
    g.userData.colors = C;
    g.userData.scaleVec = g.scale.clone();
    return g;
  },

  /* ============================================================
   * 6-2차: 채집 도구 3종 — 도끼 / 곡괭이 / 낫 (손 소켓 기준, Lv.10까지 외형 성장)
   * ============================================================ */
  buildTool(kind, level){
    const lv = level || 1;
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#8B5A2B', { roughness: 0.85, map: NH.Parts.tex('bark') });
    const dark = NH.Parts.clay('#5A3A1E', { roughness: 0.9 });
    const L = 0.5 + Math.min(0.22, (lv - 1) * 0.024);
    const handle = NH.Parts.cyl(0.028, 0.034, L, wood, 7);
    handle.position.y = L / 2 - 0.02; handle.castShadow = true; g.add(handle);
    const grip = NH.Parts.cyl(0.036, 0.036, 0.1, dark, 7);
    grip.position.y = 0.03; g.add(grip);
    if (kind === 'axe'){
      const headMat = NH.Parts.clay(lv >= 7 ? '#CBD5E1' : '#94A3B8', { roughness: 0.32, metalness: 0.5, emissive: lv >= 7 ? '#64748B' : '#000000', emissiveIntensity: lv >= 7 ? 0.2 : 0 });
      const blade = NH.Parts.box(0.2, 0.26, 0.1, headMat);
      blade.position.set(0.1, L * 0.9, 0); blade.rotation.z = -0.12; blade.castShadow = true; g.add(blade);
      const edge = NH.Parts.box(0.055, 0.28, 0.13, NH.Parts.clay('#E2E8F0', { roughness: 0.2, metalness: 0.7 }));
      edge.position.set(0.2, L * 0.9, 0); edge.rotation.z = -0.12; g.add(edge);
      const collar = NH.Parts.cyl(0.05, 0.05, 0.05, dark, 7);
      collar.position.set(0, L * 0.86, 0); collar.rotation.z = Math.PI / 2; g.add(collar);
    } else if (kind === 'pickaxe'){
      const headMat = NH.Parts.clay(lv >= 7 ? '#CBD5E1' : '#94A3B8', { roughness: 0.3, metalness: 0.55 });
      const bar = NH.Parts.box(0.52, 0.075, 0.09, headMat);
      bar.position.set(0, L * 0.9, 0); bar.castShadow = true; g.add(bar);
      for (const s of [-1, 1]){
        const tip = NH.Parts.cone(0.06, 0.2, headMat, 4);
        tip.position.set(s * 0.26, L * 0.9, 0);
        tip.rotation.z = s * Math.PI / 2;
        g.add(tip);
      }
      const collar = NH.Parts.cyl(0.05, 0.05, 0.06, dark, 7);
      collar.position.set(0, L * 0.88, 0); g.add(collar);
    } else {
      /* 낫 */
      const bladeMat = NH.Parts.clay(lv >= 7 ? '#FDE68A' : '#E2E8F0', { roughness: 0.25, metalness: 0.6, emissive: lv >= 7 ? '#B45309' : '#000000', emissiveIntensity: lv >= 7 ? 0.25 : 0 });
      const curve = [];
      for (let i = 0; i <= 8; i++){
        const t = i / 8;
        curve.push([0.02 + Math.sin(t * 1.5) * 0.3, L * 0.72 + t * 0.26 - t * t * 0.1]);
      }
      const lathe = NH.Parts.lathe(curve, bladeMat, 8);
      lathe.scale.set(1, 1, 0.12);
      lathe.position.set(0.02, 0, 0);
      lathe.castShadow = true;
      g.add(lathe);
      const hook = NH.Parts.cone(0.035, 0.16, bladeMat, 4);
      hook.position.set(0.3, L * 0.74, 0); hook.rotation.z = -1.1; g.add(hook);
      const collar = NH.Parts.cyl(0.045, 0.045, 0.07, dark, 7);
      collar.position.set(0, L * 0.7, 0); g.add(collar);
    }
    /* Lv 표시 스터드 (3·6·9강) */
    for (let i = 0; i < Math.floor(lv / 3); i++){
      const stud = NH.Parts.sph(0.016, NH.Parts.clay('#FDE047', { roughness: 0.3, metalness: 0.6, emissive: '#FBBF24', emissiveIntensity: 0.5 }), 6);
      stud.position.set(0, 0.12 + i * 0.09, 0.032);
      g.add(stud);
    }
    NH.Parts.addOutline(g, 0.06, 1.06);
    g.userData.kind = kind;
    return g;
  },

  /* ============================================================
   * 11차 배치 B (?v=33) — 주인공 고양이 기사 3D 리모델링
   *  기준 시안: assets/redesign_3_hero.png · assets/redesign_1_full_ui.png
   *  - 만두형 통통 타원 얼굴(1.14·0.95·1.06) + 1.4배 큰 귀(분홍 귓속)
   *  - 반짝이는 큰 눈(호박 테두리 + 흰 하이라이트) + 볼터치 + ω 입
   *  - 2등신 슬림 몸통 + 은빛 둥근 견갑 + 코랄 스카프/망토(등 문양)
   *  - 발바닥 벨트 + 금 버클 · 줄무늬 꼬리(흰 끝)
   *  - 마을 NPC도 같은 베이스 비율/표정 사용
   * ============================================================ */
  /* ============================================================
   * 11차 배치 F (#102): 매끈 모찌 얼굴 텍스처 —
   *  SphereGeometry UV 기준: 정면(+z) = u 0.25, 위쪽 극 = 캔버스 아래쪽(flipY)
   * ============================================================ */
  faceTexture(fur, furD, stripe, withStripes){
    const key = [fur, furD, stripe, !!withStripes].join('|');
    this._faceTexCache = this._faceTexCache || {};
    if (this._faceTexCache[key]) return this._faceTexCache[key];
    const W = 1024, H = 512;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    /* 기본 바탕은 투명 — 머리 본체 색이 비친다 */
    const CX = 256;                    /* 정면 중심 (u=0.25) */
    const px = (du) => CX + du;        /* 좌우 오프셋 */
    const py = (elevRad) => (1 - (Math.PI / 2 - elevRad) / Math.PI) * H;
    /* 이마 줄무늬 (곡면에 밀착) */
    if (withStripes){
      g.fillStyle = stripe;
      g.strokeStyle = stripe;
      g.lineCap = 'round';
      /* 중앙 3줄 */
      for (let i = -1; i <= 1; i++){
        g.lineWidth = 10 - Math.abs(i) * 2;
        g.beginPath();
        g.moveTo(px(i * 16), py(0.62));
        g.quadraticCurveTo(px(i * 22), py(0.40), px(i * 10), py(0.24));
        g.stroke();
      }
      /* 옆줄무늬 */
      for (const s of [-1, 1]){
        for (let i = 0; i < 2; i++){
          g.lineWidth = 7 - i * 2;
          g.beginPath();
          g.moveTo(px(s * (58 + i * 16)), py(0.56 - i * 0.08));
          g.quadraticCurveTo(px(s * (66 + i * 18)), py(0.38 - i * 0.1), px(s * (52 + i * 18)), py(0.24 - i * 0.06));
          g.stroke();
        }
        /* 눈 위 짧은 점 */
        g.beginPath(); g.arc(px(s * 48), py(0.20), 4, 0, Math.PI * 2); g.fill();
        /* 뒤통수 줄무늬 (u=0.75 쪽) */
        const BX = 768;
        g.lineWidth = 12;
        for (let i = -1; i <= 1; i++){
          g.beginPath();
          g.moveTo(BX + i * 26, py(0.42));
          g.quadraticCurveTo(BX + i * 34, py(0.22), BX + i * 16, py(0.06));
          g.stroke();
        }
      }
    }
    /* 볼터치 (부드러운 분홍 타원) */
    for (const s of [-1, 1]){
      g.save();
      g.translate(px(s * 111), py(-0.166));
      g.scale(1, 0.72);
      const bl = g.createRadialGradient(0, 0, 2, 0, 0, 26);
      bl.addColorStop(0, 'rgba(255,178,184,.85)');
      bl.addColorStop(1, 'rgba(255,178,184,0)');
      g.fillStyle = bl;
      g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    /* 주둥이 (크림 타원) */
    g.fillStyle = '#FFFAF1';
    g.strokeStyle = 'rgba(140,105,75,.25)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(CX, py(-0.358), 34, 26, 0, 0, Math.PI * 2);
    g.fill(); g.stroke();
    /* 코 */
    g.fillStyle = '#EF9A93';
    g.beginPath();
    g.ellipse(CX, py(-0.0868), 13, 9, 0, 0, Math.PI * 2);
    g.fill();
    /* ω 입 (두 개의 ∪ 아치) */
    g.strokeStyle = '#43301F';
    g.lineWidth = 4.5;
    for (const s of [-1, 1]){
      g.beginPath();
      g.arc(px(s * 12), py(-0.211) + 4, 9, Math.PI * 0.1, Math.PI * 0.9);
      g.stroke();
    }
    /* 눈 — 큰 젖빛 검은 눈 + 호박 테두리 + 하이라이트 */
    for (const s of [-1, 1]){
      const ex = px(s * 75), ey = py(0.1016);
      /* 호박 테두리 */
      g.fillStyle = '#B4763F';
      g.beginPath(); g.ellipse(ex, ey, 52, 55, 0, 0, Math.PI * 2); g.fill();
      /* 눈동자 */
      g.fillStyle = '#2E2117';
      g.beginPath(); g.ellipse(ex, ey + 2, 45, 49, 0, 0, Math.PI * 2); g.fill();
      /* 하이라이트 */
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.ellipse(ex - s * 14, ey - 18, 13, 15, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(ex + s * 17, ey + 14, 6, 7, 0, 0, Math.PI * 2); g.fill();
      /* 눈 윗점 광택 */
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.ellipse(ex + s * 10, ey - 30, 9, 5, -0.4, 0, Math.PI * 2); g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    this._faceTexCache[key] = tex;
    return tex;
  },

  build(opts){
    const o = opts || {};
    const NPC = !!o.npc;
    const root = new THREE.Group();

    /* ---------------- 팔레트 ---------------- */
    const FUR = o.fur || '#FFF3E2';
    const FUR_D = o.furDark || '#F1DDC2';
    const STRIPE = o.stripe || '#EFC083';
    const EAR_IN = '#F6A79C';
    const BLUSH = '#FFB2B8';
    const CORAL = '#EE8A72';
    const CORAL_D = '#DF7460';
    const GOLD = '#E9C083';
    const GOLD_D = '#D7A45C';
    const LEATHER = '#8A6244';
    const LEATHER_D = '#6C4A32';
    const TUNIC = '#FBEDD8';

    const std = (color, opt) => {
      opt = opt || {};
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness: opt.roughness == null ? 0.72 : opt.roughness,
        metalness: opt.metalness == null ? 0.04 : opt.metalness,
        transparent: !!opt.transparent,
        opacity: opt.opacity == null ? 1 : opt.opacity,
        vertexColors: !!opt.vertexColors
      });
      if (opt.emissive){
        m.emissive = new THREE.Color(opt.emissive);
        m.emissiveIntensity = opt.emissiveIntensity == null ? 0.4 : opt.emissiveIntensity;
      }
      m.envMapIntensity = 0.35;
      return m;
    };
    const M = {
      fur:    std(FUR, { roughness: 0.66 }),
      furD:   std(FUR_D, { roughness: 0.7 }),
      stripe: std(STRIPE, { roughness: 0.64 }),
      earIn:  std(EAR_IN, { roughness: 0.66 }),
      blush:  std(BLUSH, { roughness: 0.8, transparent: true, opacity: 0.66 }),
      coral:  std(CORAL, { roughness: 0.8 }),
      coralD: std(CORAL_D, { roughness: 0.8 }),
      gold:   std(GOLD, { roughness: 0.32, metalness: 0.55 }),
      goldD:  std(GOLD_D, { roughness: 0.34, metalness: 0.5 }),
      leather: std(LEATHER, { roughness: 0.84 }),
      leatherD: std(LEATHER_D, { roughness: 0.86 }),
      silver: std('#DCE2EA', { roughness: 0.24, metalness: 0.72 }),
      silverD: std('#B7BFCC', { roughness: 0.28, metalness: 0.62 }),
      tunic:  std(TUNIC, { roughness: 0.84 }),
      eye:    std('#2E2117', { roughness: 0.18 }),
      amber:  std('#B4763F', { roughness: 0.28 }),
      white:  std('#FFFFFF', { roughness: 0.3 }),
      ink:    std('#43301F', { roughness: 0.6 }),
      nose:   std('#EF9A93', { roughness: 0.56 })
    };
    /* 11차 D: 미용실 스킨 — 주둥이 재질을 외부에서 바꿀 수 있게 등록 */
    M.muzzle = std('#FFFAF1', { roughness: 0.7 });
    const eyeMeshes = [];

    /* ---------------- 몸통 (2등신 슬림) ---------------- */
    const bodyG = new THREE.Group();
    bodyG.position.y = 0.60;
    root.add(bodyG);

    const torso = NH.Parts.capsule(0.248, 0.30, M.tunic, 18);
    torso.scale.set(0.97, 1, 0.9);
    torso.position.y = 0.05;
    bodyG.add(torso);
    /* 가슴 앞판(명암) */
    const chestFront = NH.Parts.sph(0.205, M.tunic, 16);
    chestFront.position.set(0, 0.16, 0.09);
    chestFront.scale.set(1.02, 0.9, 0.86);
    bodyG.add(chestFront);
    /* 튜닉 밑단 플레어 */
    const skirt = NH.Parts.cyl(0.238, 0.262, 0.22, M.tunic, 18);
    skirt.position.y = -0.28;
    bodyG.add(skirt);
    const skirtTrim = NH.Parts.torus(0.256, 0.015, M.gold, 20);
    skirtTrim.position.y = -0.395; skirtTrim.rotation.x = Math.PI / 2;
    bodyG.add(skirtTrim);
    /* 가슴 금장 트림 (V자 + 중앙 패널 + 다이아 문양) */
    for (const s of [-1, 1]){
      const v = NH.Parts.box(0.018, 0.30, 0.02, M.goldD);
      v.position.set(s * 0.088, 0.24, 0.218); v.rotation.z = s * 0.30;
      bodyG.add(v);
    }
    const panel = NH.Parts.box(0.115, 0.30, 0.016, std('#FFF7EA', { roughness: 0.86 }));
    panel.position.set(0, 0.14, 0.222);
    bodyG.add(panel);
    const gem = NH.Parts.sph(0.052, M.gold, 10);
    gem.position.set(0, 0.10, 0.235); gem.rotation.z = Math.PI / 4; gem.scale.set(1, 1, 0.7);
    bodyG.add(gem);
    const gemIn = NH.Parts.sph(0.026, std('#FFF0C8', { roughness: 0.3, emissive: '#FFE6A8', emissiveIntensity: 0.3 }), 8);
    gemIn.position.set(0, 0.10, 0.258); gemIn.scale.set(1, 1, 0.5);
    bodyG.add(gemIn);

    /* 벨트 (발바닥 장식 + 금 다이아 버클) */
    if (!NPC){
      const belt = NH.Parts.torus(0.246, 0.042, M.leather, 22);
      belt.position.y = -0.155; belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.92, 1);
      bodyG.add(belt);
      const buckle = NH.Parts.box(0.115, 0.095, 0.05, M.gold);
      buckle.position.set(0, -0.155, 0.225);
      bodyG.add(buckle);
      const buckIn = NH.Parts.sph(0.032, std('#FFF3D6', { roughness: 0.3 }), 8);
      buckIn.position.set(0, -0.155, 0.252); buckIn.rotation.z = Math.PI / 4; buckIn.scale.set(1, 1, 0.4);
      bodyG.add(buckIn);
      /* 발바닥 도장 (벨트 왼쪽) */
      const pad = NH.Parts.sph(0.030, std('#D9B183', { roughness: 0.8 }), 8);
      pad.position.set(-0.135, -0.163, 0.196); pad.scale.set(1.15, 0.9, 0.35);
      bodyG.add(pad);
      for (let i = 0; i < 3; i++){
        const toe = NH.Parts.sph(0.013, std('#D9B183', { roughness: 0.8 }), 6);
        toe.position.set(-0.163 + i * 0.028, -0.137, 0.196);
        toe.scale.set(1, 1, 0.4);
        bodyG.add(toe);
      }
    }

    /* 목 털 (머리-몸통 이음새) */
    const ruff = NH.Parts.sph(0.215, M.fur, 16);
    ruff.position.set(0, 0.40, 0); ruff.scale.set(1.04, 0.5, 1.0);
    bodyG.add(ruff);

    /* ---------------- 머리 ---------------- */
    const headG = new THREE.Group();
    headG.position.set(0, 0.615, 0);
    bodyG.add(headG);
    /* 10도 갸우뚱 (시안처럼 살짝 기울인 고개) */
    headG.rotation.z = NPC ? 0 : 0.05;

    const head = NH.Parts.sph(0.375, M.fur, 24);
    head.scale.set(1.14, 0.96, 1.06);
    head.userData.noOutline = true;
    headG.add(head);
    /* ============================================================
     * 11차 배치 F (#102): 매끈 모찌 카툼 얼굴 —
     *  튀어나온 이마/볼/눈 3D 구슬을 전부 제거하고,
     *  눈·볼터치·주둥이·입·이마 무늬를 캔버스 텍스처로 얼굴 곡면에 밀착 (울퉁불퉁함 0%)
     * ============================================================ */
    const faceTex = this.faceTexture(FUR, FUR_D, STRIPE, !NPC || o.stripe);
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.378, 24, 20),
      new THREE.MeshStandardMaterial({
        map: faceTex, transparent: true, roughness: 0.7, metalness: 0.0,
        depthWrite: false, alphaTest: 0.02
      })
    );
    shell.scale.set(1.14, 0.96, 1.06);
    shell.renderOrder = 2;
    shell.userData.noOutline = true;
    headG.add(shell);

    /* 털 줄무늬 데칼 (구 표면에 붙는 납작 타원) */
    const decal = (angY, elevDeg, w, h, mat, thin) => {
      const e = elevDeg * Math.PI / 180;
      const R = 0.40;
      const x = Math.sin(angY) * Math.cos(e) * R * 1.14;
      const y = Math.sin(e) * R * 0.95;
      const z = Math.cos(angY) * Math.cos(e) * R * 1.06;
      const m = NH.Parts.sph(1, mat, 12);
      m.scale.set(w, h, thin == null ? 0.022 : thin);
      m.position.set(x, y, z);
      m.rotation.order = 'YXZ';
      m.rotation.y = angY;
      m.rotation.x = -e;
      m.userData.noOutline = true;
      headG.add(m);
      return m;
    };
    if (!NPC || o.stripe){
      /* 이마 중앙 줄무늬 (위에서 아래로 갈라지는 3줄) */
      decal(0, 74, 0.115, 0.115, M.stripe);
      decal(0, 56, 0.105, 0.115, M.stripe);
      decal(0, 38, 0.075, 0.085, M.stripe);
      for (const s of [-1, 1]){
        decal(s * 0.34, 66, 0.075, 0.10, M.stripe);
        decal(s * 0.62, 58, 0.065, 0.095, M.stripe);
        decal(s * 0.92, 44, 0.06, 0.085, M.stripe);
        /* 눈 위 짧은 점 */
        decal(s * 0.30, 26, 0.055, 0.032, M.stripe);
        /* 볼 옆 점선 */
        decal(s * 0.80, 2, 0.05, 0.028, M.stripe);
        decal(s * 0.92, -6, 0.042, 0.024, M.stripe);
        /* 뒤통수 줄무늬 */
        decal(Math.PI - s * 0.30, 42, 0.085, 0.13, M.stripe);
        decal(Math.PI - s * 0.70, 34, 0.075, 0.12, M.stripe);
      }
      decal(Math.PI, 56, 0.10, 0.13, M.stripe);
    }

    /* 눈 — 3D 구슬 대신 얼굴 텍스처에 그려짐. applySkin 호환용 투명 프록시만 유지 */
    for (const s of [-1, 1]){
      const eye = NH.Parts.sph(0.104, M.eye, 16);
      eye.position.set(s * 0.152, 0.038, 0.356); eye.scale.set(0.93, 1.02, 0.62);
      eye.visible = false;
      eye.userData.noOutline = true;
      headG.add(eye);
      eyeMeshes.push(eye);
    }
    /* 수염 3쌍 */
    const whiskerMat = std('#FFFDF8', { roughness: 0.5, transparent: true, opacity: 0.9 });
    const whiskerList = [];
    for (const s of [-1, 1]){
      for (let i = 0; i < 3; i++){
        const w = NH.Parts.cyl(0.0055, 0.0055, 0.26, whiskerMat, 4);
        w.position.set(s * 0.235, -0.075 + i * 0.048, 0.348);
        w.rotation.z = Math.PI / 2 - s * (0.20 + i * 0.14);
        w.rotation.y = s * 0.42;
        w.userData.baseRz = w.rotation.z;
        w.userData.side = s;
        w.userData.noOutline = true;
        headG.add(w);
        whiskerList.push(w);
      }
    }
    /* 귀 — 1.4배 크게, 분홍 귓속 */
    const earL = new THREE.Group(); earL.position.set(-0.245, 0.285, -0.03);
    const earLm = NH.Parts.cone(0.162, 0.42, M.fur, 14);
    earLm.position.y = 0.185; earLm.scale.set(1, 1, 0.78); earLm.userData.noOutline = true; earL.add(earLm);
    const earLi = NH.Parts.cone(0.118, 0.345, M.earIn, 12);
    earLi.position.set(0, 0.180, 0.062); earLi.scale.set(1, 1, 0.40); earLi.userData.noOutline = true; earL.add(earLi);
    const fluffL = NH.Parts.sph(0.052, M.fur, 8);
    fluffL.position.set(0.03, 0.075, 0.05); fluffL.scale.set(1, 1.2, 0.6); fluffL.userData.noOutline = true; earL.add(fluffL);
    earL.rotation.z = 0.26;
    headG.add(earL);
    const earR = new THREE.Group(); earR.position.set(0.245, 0.285, -0.03);
    const earRm = NH.Parts.cone(0.162, 0.42, M.fur, 14);
    earRm.position.y = 0.185; earRm.scale.set(1, 1, 0.78); earRm.userData.noOutline = true; earR.add(earRm);
    const earRi = NH.Parts.cone(0.118, 0.345, M.earIn, 12);
    earRi.position.set(0, 0.180, 0.062); earRi.scale.set(1, 1, 0.40); earRi.userData.noOutline = true; earR.add(earRi);
    const fluffR = NH.Parts.sph(0.052, M.fur, 8);
    fluffR.position.set(-0.03, 0.075, 0.05); fluffR.scale.set(1, 1.2, 0.6); fluffR.userData.noOutline = true; earR.add(fluffR);
    earR.rotation.z = -0.26;
    headG.add(earR);
    NH.Parts.addOutline(headG, 0.34, 1.014);
    NH.Parts.addOutline(earL, 0.16, 1.035);
    NH.Parts.addOutline(earR, 0.16, 1.035);

    /* ---------------- 팔 (찹쌀떡 손발 + 가죽 장갑) ---------------- */
    const armL = new THREE.Group(); armL.position.set(-0.245, 0.30, 0.015);
    const upperL = NH.Parts.capsule(0.070, 0.10, M.tunic, 10); upperL.position.y = -0.075; armL.add(upperL);
    const foreL = NH.Parts.capsule(0.062, 0.075, M.fur, 10);
    foreL.position.set(0, -0.185, 0.012); armL.add(foreL);
    const cuffL = NH.Parts.cyl(0.078, 0.070, 0.055, M.leatherD, 10);
    cuffL.position.set(0, -0.238, 0.016); armL.add(cuffL);
    const gloveL = NH.Parts.sph(0.078, M.leather, 12);
    gloveL.position.set(0, -0.30, 0.03); gloveL.scale.set(1, 1.02, 1.05); armL.add(gloveL);
    const studL = NH.Parts.sph(0.020, M.gold, 8);
    studL.position.set(0, -0.29, 0.098); studL.rotation.z = Math.PI / 4; studL.scale.set(1, 1, 0.5); armL.add(studL);
    /* 11차 C: 왼팔도 몸 바깥으로 살짝 벌려 옷·망토 관통 방지 */
    /* 11차 F (#102): 별 방패를 쥔 왼팔 — 몸 바깥·앞쪽으로 각도 고정 */
    armL.rotation.z = -0.30;
    armL.rotation.x = 0.34;
    armL.position.x = -0.268;
    bodyG.add(armL);

    const armR = new THREE.Group(); armR.position.set(0.245, 0.30, 0.015);
    const upperR = NH.Parts.capsule(0.070, 0.10, M.tunic, 10); upperR.position.y = -0.075; armR.add(upperR);
    const foreR = NH.Parts.capsule(0.062, 0.075, M.fur, 10);
    foreR.position.set(0, -0.185, 0.012); armR.add(foreR);
    const cuffR = NH.Parts.cyl(0.078, 0.070, 0.055, M.leatherD, 10);
    cuffR.position.set(0, -0.238, 0.016); armR.add(cuffR);
    const gloveR = NH.Parts.sph(0.078, M.leather, 12);
    gloveR.position.set(0, -0.30, 0.03); gloveR.scale.set(1, 1.02, 1.05); armR.add(gloveR);
    const studR = NH.Parts.sph(0.020, M.gold, 8);
    studR.position.set(0, -0.29, 0.098); studR.rotation.z = Math.PI / 4; studR.scale.set(1, 1, 0.5); armR.add(studR);
    /* 11차 C: 무기 든 오른팔은 몸통 바깥(+x)으로 벌려 걷기 스윙에도 몸을 파고들지 않게 */
    armR.rotation.z = 0.26;
    armR.position.x = 0.268;
    bodyG.add(armR);

    /* 은빛 둥근 견갑 + 금 테두리 */
    if (!NPC){
      for (const s of [-1, 1]){
        const pad = NH.Parts.sph(0.128, M.silver, 16);
        pad.position.set(s * 0.262, 0.315, 0);
        pad.scale.set(1.0, 0.88, 0.96);
        pad.rotation.z = s * -0.10;
        bodyG.add(pad);
        const rim = NH.Parts.torus(0.098, 0.015, M.gold, 16);
        rim.position.set(s * 0.266, 0.272, 0);
        rim.rotation.x = Math.PI / 2;
        rim.scale.set(1, 0.94, 1);
        bodyG.add(rim);
        const rivet = NH.Parts.sph(0.017, M.silverD, 8);
        rivet.position.set(s * 0.29, 0.345, 0.05);
        bodyG.add(rivet);
      }
    }

    /* 무기 소켓 (오른손) */
    const socket = new THREE.Group();
    /* 11차 C: 손 소켓을 바깥·앞으로 — 무기 날이 몸통·망토 안으로 들어가지 않게 */
    socket.position.set(0.055, -0.288, 0.078);
    socket.rotation.set(0.05, 0.20, 0.16);
    armR.add(socket);

    /* ============================================================
     * 11차 배치 F (#102): 왼손 별 방패 —
     *  크림 방패 + 금별 + 코코아 외곽선, 손에 안정적으로 쥔 각도
     * ============================================================ */
    if (!NPC){
      const shieldG = new THREE.Group();
      const shieldBase = NH.Parts.cyl(0.155, 0.175, 0.05, std('#FFF3DC', { roughness: 0.72 }), 20);
      shieldBase.rotation.x = Math.PI / 2;
      shieldG.add(shieldBase);
      const shieldRim = NH.Parts.torus(0.163, 0.022, M.goldD, 20);
      shieldG.add(shieldRim);
      const star = NH.Parts.star ? NH.Parts.star(0.085, M.gold, 0.024) : null;
      if (star){ star.position.z = 0.035; shieldG.add(star); }
      const boss = NH.Parts.sph(0.028, std('#FFE9B0', { roughness: 0.35, emissive: '#FFD166', emissiveIntensity: 0.3 }), 8);
      boss.position.z = 0.04; shieldG.add(boss);
      /* 손바닥 앞쪽에 고정 — 팔을 세워 든 각도 */
      shieldG.position.set(-0.02, -0.30, 0.14);
      shieldG.rotation.set(1.25, 0, -0.25);
      armL.add(shieldG);
      /* 칼을 쥔 오른손도 앞쪽으로 고정 (칼이 몸에 닿지 않게) */
      armR.rotation.x = 0.30;
    }

    /* ---------------- 다리 · 가죽 부츠 ---------------- */
    const legL = new THREE.Group(); legL.position.set(-0.128, 0.33, 0);
    const thighL = NH.Parts.capsule(0.082, 0.05, M.fur, 10); thighL.position.y = -0.055; legL.add(thighL);
    const cuffBL = NH.Parts.cyl(0.086, 0.082, 0.045, std('#EAD7BC', { roughness: 0.86 }), 10);
    cuffBL.position.set(0, -0.125, 0.006); legL.add(cuffBL);
    const bootL = NH.Parts.capsule(0.086, 0.055, M.leather, 12);
    bootL.position.set(0, -0.215, 0.022); bootL.scale.set(1, 1, 1.12); legL.add(bootL);
    const bootToeL = NH.Parts.sph(0.084, M.leather, 12);
    bootToeL.position.set(0, -0.268, 0.075); bootToeL.scale.set(1, 0.78, 1.15); legL.add(bootToeL);
    const bootStudL = NH.Parts.sph(0.022, M.gold, 8);
    bootStudL.position.set(0, -0.19, 0.095); bootStudL.rotation.z = Math.PI / 4; bootStudL.scale.set(1, 1, 0.5); legL.add(bootStudL);
    root.add(legL);

    const legR = new THREE.Group(); legR.position.set(0.128, 0.33, 0);
    const thighR = NH.Parts.capsule(0.082, 0.05, M.fur, 10); thighR.position.y = -0.055; legR.add(thighR);
    const cuffBR = NH.Parts.cyl(0.086, 0.082, 0.045, std('#EAD7BC', { roughness: 0.86 }), 10);
    cuffBR.position.set(0, -0.125, 0.006); legR.add(cuffBR);
    const bootR = NH.Parts.capsule(0.086, 0.055, M.leather, 12);
    bootR.position.set(0, -0.215, 0.022); bootR.scale.set(1, 1, 1.12); legR.add(bootR);
    const bootToeR = NH.Parts.sph(0.084, M.leather, 12);
    bootToeR.position.set(0, -0.268, 0.075); bootToeR.scale.set(1, 0.78, 1.15); legR.add(bootToeR);
    const bootStudR = NH.Parts.sph(0.022, M.gold, 8);
    bootStudR.position.set(0, -0.19, 0.095); bootStudR.rotation.z = Math.PI / 4; bootStudR.scale.set(1, 1, 0.5); legR.add(bootStudR);
    root.add(legR);

    /* ---------------- 코랄 스카프 + 망토 ---------------- */
    let cape = null, capeOutline = null, capePivot = null, capeBase = null, mantle = null;
    if (!NPC){
      /* 목 스카프 */
      const scarf = NH.Parts.torus(0.228, 0.078, M.coral, 20);
      scarf.position.set(0, 0.435, 0); scarf.rotation.x = Math.PI / 2; scarf.scale.set(1, 0.94, 1);
      bodyG.add(scarf);
      const knot = NH.Parts.sph(0.07, M.coralD, 10);
      knot.position.set(0, 0.395, 0.215); knot.scale.set(1.3, 0.9, 0.7);
      bodyG.add(knot);
      const clasp = NH.Parts.cyl(0.058, 0.058, 0.028, M.gold, 14);
      clasp.position.set(0, 0.392, 0.252); clasp.rotation.x = Math.PI / 2;
      bodyG.add(clasp);
      const claspIn = NH.Parts.sph(0.026, std('#FFF2CE', { roughness: 0.28, emissive: '#FFDE9E', emissiveIntensity: 0.25 }), 8);
      claspIn.position.set(0, 0.392, 0.270); claspIn.scale.set(1, 1, 0.6);
      bodyG.add(claspIn);

      capePivot = new THREE.Group();
      capePivot.position.set(0, 0.42, -0.26);
      bodyG.add(capePivot);
      const CAPE_W = 0.94, CAPE_H = 0.88;
      const capeGeo = new THREE.PlaneGeometry(CAPE_W, CAPE_H, 14, 16);
      capeGeo.translate(0, -CAPE_H / 2, 0);
      {
        const cp = capeGeo.attributes.position;
        for (let i = 0; i < cp.count; i++){
          const y = cp.getY(i);
          const xn = cp.getX(i) / (CAPE_W / 2);
          const fall = Math.max(0, -y) / CAPE_H;
          const widen = 0.34 + 0.66 * Math.pow(fall, 0.78);
          const hem = Math.pow(Math.abs(xn), 2.6) * 0.07 * Math.pow(fall, 3);
          const fold = Math.sin(xn * 4.6) * 0.014 * fall + Math.sin(fall * 6.0 + xn * 2.0) * 0.010 * fall;
          const bow = Math.sin(Math.PI * Math.min(1, fall)) * 0.018;
          cp.setX(i, cp.getX(i) * widen);
          cp.setY(i, y + hem);
          cp.setZ(i, bow + fold + Math.abs(xn) * 0.05 * fall);
        }
        cp.needsUpdate = true;
        capeGeo.computeVertexNormals();
      }
      const capeMat = new THREE.MeshStandardMaterial({
        map: this.capeTexture(), roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide
      });
      cape = new THREE.Mesh(capeGeo, capeMat);
      cape.castShadow = true;
      cape.userData.noOutline = true;
      capePivot.add(cape);
      /* 11차 배치 B: 뒤에서 볼 때 검은 판이 덮이던 외곽선 메쉬 제거 (천 색만 남긴다) */
      capeOutline = null;
      capePivot.rotation.x = 0.26;
      capeBase = capeGeo.attributes.position.array.slice(0);
      /* 어깨 망토(스카프 뒤판) */
      mantle = NH.Parts.sph(0.24, M.coral, 14);
      mantle.position.set(0, 0.40, -0.06); mantle.scale.set(1.05, 0.44, 1.0);
      mantle.userData.noOutline = true;
      bodyG.add(mantle);
    }

    /* ---------------- 줄무늬 꼬리 (흰 끝) ---------------- */
    const tailRoot = new THREE.Group();
    tailRoot.position.set(0.04, -0.04, -0.20);
    bodyG.add(tailRoot);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.17, 0.05, -0.03),
      new THREE.Vector3(0.33, 0.16, 0.0),
      new THREE.Vector3(0.42, 0.32, 0.09),
      new THREE.Vector3(0.37, 0.47, 0.06),
      new THREE.Vector3(0.25, 0.56, -0.05)
    ]);
    const TAIL_SEG = 24, TAIL_RAD = 8;
    const tailGeo = this.taperTube(tailCurve, TAIL_SEG, TAIL_RAD, 0.115, 0.66);
    /* 링 밴드 컬러 — 크림 · 줄무늬 교차, 끝은 흰색 */
    {
      const ring = TAIL_RAD + 1;
      const cnt = tailGeo.attributes.position.count;
      const col = new Float32Array(cnt * 3);
      const cCream = new THREE.Color(FUR);
      const cStripe = new THREE.Color(STRIPE);
      const cTip = new THREE.Color('#FFFAF0');
      for (let i = 0; i < cnt; i++){
        const seg = Math.floor(i / ring);
        const u = seg / TAIL_SEG;
        let c;
        if (u > 0.86) c = cTip;
        else if (u < 0.10) c = cCream;
        else c = (Math.floor(u * 7) % 2 === 0) ? cStripe : cCream;
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      tailGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    const tailMesh = new THREE.Mesh(tailGeo, std('#FFFFFF', { roughness: 0.7, vertexColors: true }));
    tailMesh.castShadow = true;
    tailMesh.userData.noOutline = true;
    tailRoot.add(tailMesh);
    const tailOutGeo = this.taperTube(tailCurve, TAIL_SEG, TAIL_RAD, 0.140, 0.66);
    const tailOutline = new THREE.Mesh(tailOutGeo, NH.Parts.outlineMat());
    tailOutline.userData.noOutline = true;
    tailRoot.add(tailOutline);
    const tipPos = tailCurve.getPointAt(1);
    const tailTip = NH.Parts.sph(0.10, std('#FFFAF0', { roughness: 0.7 }), 12);
    tailTip.position.copy(tipPos);
    tailTip.userData.noOutline = true;
    tailRoot.add(tailTip);

    /* ---------------- 서브 무기 궤도 ---------------- */
    const orbit = new THREE.Group();
    orbit.position.set(0, 1.18, -0.52);
    root.add(orbit);

    /* ---------------- 사거리 링 ---------------- */
    const ringCanvas = document.createElement('canvas');
    ringCanvas.width = ringCanvas.height = 256;
    const rx2 = ringCanvas.getContext('2d');
    rx2.clearRect(0, 0, 256, 256);
    rx2.strokeStyle = 'rgba(255,255,255,0.95)';
    rx2.lineWidth = 9;
    rx2.lineCap = 'round';
    for (let i = 0; i < 26; i++){
      const a0 = (i / 26) * Math.PI * 2;
      rx2.beginPath(); rx2.arc(128, 128, 120, a0, a0 + 0.11); rx2.stroke();
    }
    const ringTex = new THREE.CanvasTexture(ringCanvas);
    const rangeRing = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({ map: ringTex, color: 0x9fe8ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = 0.05;
    root.add(rangeRing);
    const rangeDark = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({ map: ringTex, color: 0x141024, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    rangeDark.rotation.x = -Math.PI / 2;
    rangeDark.position.y = 0.046;
    rangeDark.scale.setScalar(1.035);
    rangeDark.userData.isRangeDark = true;
    /* 11차 C: 사거리 링 2중 중첩 제거 — 어두운 안쪽 링은 그리지 않는다 */
    rangeDark.visible = false;
    root.add(rangeDark);

    /* 고양이 실제 키 (무기 크기 기준) */
    const catBox = this.meshBounds(root);
    const catHeight = Math.max(1.2, catBox.max.y - catBox.min.y);

    const rig = {
      root, bodyG, headG, armL, armR, legL, legR, tailG: tailRoot, tailMesh, tailTip,
      cape, capeOutline, capePivot, capeBase, mantle, orbit, socket, rangeRing, rangeDark, earL, earR,
      catHeight, capeTilt: 0.26,
      walk: 0, t: 0, squash: 0, attackT: -1, attackKind: 'slash', gatherT: -1,
      swimK: 0, swimPhase: 0,
      subWeapons: [], weaponMesh: null, whiskers: whiskerList
    };
    NH.Parts.addOutline(bodyG, 0.24, 1.042);
    NH.Parts.addOutline(legL, 0.10, 1.06);
    NH.Parts.addOutline(legR, 0.10, 1.06);
    const mats = NH.Parts.collectMats(root);

    return {
      rig, mats,
      /* 11차 D: 미용실 스킨용 파츠 참조 (털색 · 눈 모양 · 모자 부착점) */
      skinParts: { M, eyes: eyeMeshes },
      setWeapon(famId, gradeId, level, animate, dye){
        if (rig.weaponMesh){ socket.remove(rig.weaponMesh); }
        /* 11차 배치 B: 무기를 몸 옆으로 내려 쥐게 — 얼굴/몸을 가리지 않는 크기·각도 */
        const w = NH.Cat.buildWeapon(famId, gradeId, level, rig.catHeight * 0.88, 0.98, dye);
        NH.Parts.addOutline(w, 0.09, 1.05);
        /* 칼끝이 아래·앞을 향하게 (몸통·얼굴을 가리지 않음) */
        w.rotation.set(0.12, 0.42, 2.98);
        w.position.set(0, 0.02, 0);
        w.userData.scaleBase = w.scale.x;
        w.userData.scaleVec = w.scale.clone();
        rig.weaponMesh = w;
        socket.add(w);
        if (animate){
          w.scale.multiplyScalar(0.2);
          w.userData.popT = 0;
        }
        return w;
      },
      setSubWeapons(list){
        for (const s of rig.subWeapons){ orbit.remove(s.mesh); NH.Parts.disposeTree(s.mesh); }
        rig.subWeapons = [];
        list.forEach((inst, i) => {
          if (!inst) return;
          const mesh = NH.Cat.buildWeapon(inst.baseId, inst.grade, inst.level, Math.max(0.82, rig.catHeight * 0.46), 0.88, inst.dye);
          const col = NH_DATA.WEAPON.gradeById(inst.grade).color;
          const halo = NH.Parts.glowSprite(col, 1.25, 0.34);
          halo.position.y = 0.3;
          mesh.add(halo);
          mesh.userData.slot = i;
          orbit.add(mesh);
          rig.subWeapons.push({ mesh, slot: i, lunge: 0, angle: 0 });
        });
      },
      update(dt, st){
        rig.t += dt;
        const sp = st.speedRatio || 0;
        rig.walk += dt * (4 + sp * 9);
        const breathe = Math.sin(rig.t * 2.2) * 0.012;
        bodyG.position.y = 0.60 + breathe + Math.abs(Math.sin(rig.walk)) * 0.045 * sp;
        bodyG.rotation.z = Math.sin(rig.walk) * 0.055 * sp;
        bodyG.rotation.x = sp * 0.09;
        rig.squash += (0 - rig.squash) * Math.min(1, dt * 12);
        const sq = rig.squash;
        bodyG.scale.set(1 + sq * 0.35, 1 - sq * 0.4, 1 + sq * 0.35);
        headG.scale.setScalar(1 - sq * 0.12);
        rig.walkAmp = (rig.walkAmp || 0) + ((sp > 0.06 ? Math.min(1, sp) : 0) - (rig.walkAmp || 0)) * Math.min(1, dt * 8);
        const wA = rig.walkAmp;
        legL.rotation.x = Math.sin(rig.walk) * 0.72 * wA;
        legR.rotation.x = -Math.sin(rig.walk) * 0.72 * wA;
        legL.position.y = 0.33 + Math.max(0, Math.sin(rig.walk)) * 0.05 * wA;
        legR.position.y = 0.33 + Math.max(0, -Math.sin(rig.walk)) * 0.05 * wA;
        bodyG.position.y += Math.abs(Math.sin(rig.walk)) * 0.042 * wA;
        bodyG.rotation.z += Math.sin(rig.walk) * 0.016 * wA;
        const armSwing = -Math.sin(rig.walk) * 0.55 * wA;
        armL.rotation.x = -armSwing * 0.6;
        /* 11차 C: 무기 팔은 뒤로 젖히는 폭을 줄이고 살짝 앞쪽으로만 흔든다 */ 
        armR.rotation.x = armSwing > 0 ? armSwing * 0.34 : armSwing * 0.62;
        if (rig.attackT >= 0){
          rig.attackT += dt / (rig.attackDur || 0.3);
          const k = Math.min(1, rig.attackT);
          let ang;
          if (rig.attackKind === 'smash'){
            if (k < 0.3) ang = -2.25 * (k / 0.3);
            else if (k < 0.74){ const q = (k - 0.3) / 0.44; ang = -2.25 + 3.15 * (1 - Math.pow(1 - q, 2.4)); }
            else { const q = (k - 0.74) / 0.26; ang = 0.9 - 0.9 * (q * q * (3 - 2 * q)); }
          } else if (rig.attackKind === 'shot'){
            ang = -0.15 - Math.sin(k * Math.PI) * 0.5;
          } else {
            ang = -1.9 + 2.6 * (1 - Math.pow(1 - k, 2.2));
          }
          armR.rotation.x = ang;
          armR.rotation.z = 0.26 + Math.sin(k * Math.PI) * (rig.attackKind === 'smash' ? 0.30 : 0.36);
          bodyG.rotation.y = Math.sin(k * Math.PI) * 0.28;
          if (k >= 1){ rig.attackT = -1; bodyG.rotation.y = 0; armR.rotation.z = 0.26; armR.rotation.x = 0; }
        }
        if (rig.gatherT >= 0){
          rig.gatherT += dt / 0.5;
          const k = Math.min(1, rig.gatherT);
          let ang;
          if (k < 0.32) ang = -2.0 * (k / 0.32);
          else if (k < 0.72){ const q = (k - 0.32) / 0.4; ang = -2.0 + 2.85 * (1 - Math.pow(1 - q, 2.2)); }
          else { const q = (k - 0.72) / 0.28; ang = 0.85 - 0.85 * (q * q * (3 - 2 * q)); }
          armR.rotation.x = ang;
          armR.rotation.z = 0.26 + Math.sin(k * Math.PI) * 0.26;
          bodyG.rotation.y = -Math.sin(k * Math.PI) * 0.2;
          if (k >= 1){ rig.gatherT = -1; bodyG.rotation.y = 0; armR.rotation.z = 0.26; armR.rotation.x = 0; }
        }
        /* 귀 쫑긋 */
        earL.rotation.z = 0.26 + Math.sin(rig.t * 3.1) * 0.05;
        earR.rotation.z = -0.26 - Math.sin(rig.t * 3.4) * 0.05;
        /* 수염 미세 흔들림 */
        for (const w of whiskerList){
          w.rotation.z = w.userData.baseRz + Math.sin(rig.t * 2.2 + w.userData.side) * 0.03;
        }
        /* 꼬리 */
        tailRoot.rotation.y = Math.sin(rig.t * 1.7) * 0.09;
        tailRoot.rotation.x = 0.04 + Math.sin(rig.t * 1.35) * 0.06;
        /* 망토 천 물결 */
        if (capePivot && cape){
          const tilt = 0.26 + Math.sin(rig.t * 1.6) * 0.04 + sp * 0.05;
          rig.capeTilt = Math.min(0.42, Math.max(0.18, tilt));
          capePivot.rotation.x = rig.capeTilt;
          const pos = cape.geometry.attributes.position;
          const arr = pos.array;
          for (let i = 0; i < arr.length; i += 3){
            const bx = capeBase[i], by = capeBase[i + 1];
            const fall = Math.max(0, -by) / 0.88;
            const wave = Math.sin(rig.t * 5.2 + bx * 4.5 + fall * 3.2);
            arr[i + 2] = (0.020 + 0.040 * wave) * (0.18 + fall) + sp * 0.05 * fall;
            arr[i + 1] = by - Math.abs(wave) * 0.016 * fall;
          }
          pos.needsUpdate = true;
        }
        /* 수영 */
        rig.swimK = NH.Util.lerp(rig.swimK || 0, st.swimming ? 1 : 0, Math.min(1, dt / 0.15));
        const sk = rig.swimK;
        if (sk > 0.002){
          const moving = !!st.moving;
          rig.swimPhase = (rig.swimPhase || 0) + dt * (moving ? 11 : 4.5);
          const ph = rig.swimPhase;
          const swing = moving ? 0.85 : 0.42;
          const kick = moving ? 0.65 : 0.32;
          bodyG.rotation.x = NH.Util.lerp(bodyG.rotation.x, moving ? 1.22 : 1.12, sk);
          bodyG.rotation.z = NH.Util.lerp(bodyG.rotation.z, Math.sin(ph) * (moving ? 0.12 : 0.06), sk);
          bodyG.position.y = NH.Util.lerp(bodyG.position.y, 0.56 + Math.sin(ph * 0.9) * 0.04, sk);
          headG.rotation.x = NH.Util.lerp(0, -1.05, sk);
          armL.rotation.x = NH.Util.lerp(armL.rotation.x, -0.8 + Math.sin(ph) * swing, sk);
          armR.rotation.x = NH.Util.lerp(armR.rotation.x, -0.8 + Math.sin(ph + Math.PI) * swing, sk);
          legL.rotation.x = NH.Util.lerp(legL.rotation.x, 0.6 + Math.sin(ph + Math.PI) * kick, sk);
          legR.rotation.x = NH.Util.lerp(legR.rotation.x, 0.6 + Math.sin(ph) * kick, sk);
          tailRoot.rotation.y = Math.sin(ph * 0.8) * 0.45 * sk;
          tailRoot.rotation.x = NH.Util.lerp(tailRoot.rotation.x, -0.4, sk);
          if (capePivot) capePivot.rotation.x = NH.Util.lerp(rig.capeTilt, 1.15, sk);
        } else {
          headG.rotation.x = NH.Util.lerp(headG.rotation.x, 0, Math.min(1, dt * 8));
        }
        /* 서브 무기 궤도 */
        const n = rig.subWeapons.length;
        const spreadA = Math.PI * 0.9;
        rig.subWeapons.forEach((s, i) => {
          const base = n <= 1 ? 0 : (i / (n - 1) - 0.5) * spreadA;
          const ang = base + Math.sin(rig.t * 0.9 + i * 0.4) * 0.1;
          const lunge = s.lunge;
          const dirA = s.dir || 0;
          s.mesh.position.set(
            Math.sin(ang) * 0.95 + Math.cos(dirA) * lunge * 1.5,
            1.02 + Math.sin(rig.t * 2 + i) * 0.07 + Math.sin(dirA) * 0.1,
            -0.42 - Math.cos(ang) * 0.3 + Math.sin(dirA) * lunge * 0.6
          );
          if (lunge > 0) s.lunge = Math.max(0, lunge - dt * 7);
          s.mesh.rotation.set(0.06, -ang + Math.PI / 2, Math.PI + Math.sin(ang) * 0.06);
        });
        if (rig.weaponMesh && rig.weaponMesh.userData.popT != null){
          const w = rig.weaponMesh;
          w.userData.popT += dt * 6;
          const k = Math.min(1, w.userData.popT);
          const s = 0.2 + 0.8 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.18;
          const base = w.userData.scaleVec || new THREE.Vector3(1, 1, 1);
          w.scale.copy(base).multiplyScalar(s);
          if (k >= 1 && w.userData.scaleVec){ w.scale.copy(w.userData.scaleVec); w.userData.popT = null; }
        }
        rangeRing.material.opacity = 0.20 + Math.sin(rig.t * 2.6) * 0.04;   /* 얇고 은은한 단일 링 */
      },
      attack(kind){
        rig.attackT = 0; rig.attackKind = kind || 'slash';
        rig.attackDur = kind === 'smash' ? 0.30 : 0.26;
      },
      gather(){ rig.gatherT = 0; },
      squash(v){ rig.squash = v; },
      setRangeRadius(r){
        const k = r / (NH.Hero && NH.Hero.SCALE ? NH.Hero.SCALE : 1);
        rig.rangeRing.scale.setScalar(k);
        if (rig.rangeDark) rig.rangeDark.scale.setScalar(k * 1.035);
      },
      setVisible(v){ root.visible = v; }
    };
  }
};
