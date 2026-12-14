/* ============================================================
 * 냥이 무쌍 · 고양이 기사 캐릭터 (점토 피규어 스타일)
 * 손에 무기 1개 + 등 뒤 반원 궤도에 서브 무기 5개 부유
 * 4차 개편: 망토 피벗/기울기 고정 · 곡선 튜브 꼬리 · 캡슐 팔다리 · 무기 1.3배
 * ============================================================ */
window.NH = window.NH || {};

NH.Cat = {
  capeTexture(){
    if (this._capeTex) return this._capeTex;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, '#3b3f7d'); grd.addColorStop(0.6, '#252a58'); grd.addColorStop(1, '#171a3a');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 26; i++){
      const x = Math.random() * 128, y = Math.random() * 128, s = Math.random() * 2.2 + 0.8;
      g.fillStyle = 'rgba(255,235,180,' + (0.35 + Math.random() * 0.55) + ')';
      g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(255,209,102,0.5)'; g.lineWidth = 3;
    g.strokeRect(3, 3, 122, 122);
    this._capeTex = new THREE.CanvasTexture(c);
    if ('encoding' in this._capeTex) this._capeTex.encoding = THREE.sRGBEncoding;
    return this._capeTex;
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

  build(opts){
    const o = opts || {};
    const NPC = !!o.npc;
    const root = new THREE.Group();
    const cream = o.fur || '#FFF0D9', shade = o.furDark || '#F4D6B6', inner = '#FFC6D4', pink = '#FF9EC0';
    const creamMat = NH.Parts.clay(cream, { roughness: 0.62, metalness: 0.03 });
    const shadeMat = NH.Parts.clay(shade, { roughness: 0.66 });
    const navyMat = NH.Parts.clay('#2c3163', { roughness: 0.72 });
    const goldMat = NH.Parts.clay('#ffcf5c', { roughness: 0.42, metalness: 0.35 });
    const eyeMat = NH.Parts.clay('#2a2440', { roughness: 0.32 });
    const whiteMat = NH.Parts.clay('#ffffff', { roughness: 0.4, emissive: '#ffffff', emissiveIntensity: NPC ? 0 : 0.15 });
    const pinkMat = NH.Parts.clay(inner, { roughness: 0.6 });
    const starMat = NH.Parts.clay('#ffd166', { roughness: 0.35, metalness: 0.4, emissive: '#ffd166', emissiveIntensity: 0.35 });

    /* ---- 몸통 (캡슐 + 겹침 보정) ---- */
    const bodyG = new THREE.Group();
    bodyG.position.y = 0.66;
    root.add(bodyG);

    const torso = NH.Parts.capsule(0.31, 0.28, creamMat, 18);
    torso.scale.set(1, 1, 0.94);
    torso.position.y = 0.03;
    bodyG.add(torso);

    /* 가슴~배를 하나의 곡선으로 이어 주는 겹침 파츠 */
    const chest = NH.Parts.sph(0.3, creamMat, 16);
    chest.position.set(0, 0.14, 0.01); chest.scale.set(1, 0.92, 0.95);
    bodyG.add(chest);
    const belly = NH.Parts.sph(0.255, shadeMat, 16);
    belly.position.set(0, -0.02, 0.12); belly.scale.set(1, 1.12, 0.56);
    bodyG.add(belly);
    /* 허리-골반 연결 */
    const hip = NH.Parts.sph(0.27, creamMat, 14);
    hip.position.set(0, -0.2, 0); hip.scale.set(1.02, 0.7, 0.96);
    bodyG.add(hip);

    /* 가슴 별 배지 (플레이어 전용) */
    if (!NPC){
      const badge = NH.Parts.star(0.09, starMat, 0.03);
      badge.position.set(0, 0.21, 0.27);
      bodyG.add(badge);
    }

    /* 허리 벨트 + 금 버클 (플레이어 전용) */
    if (!NPC){
      const belt = NH.Parts.torus(0.305, 0.038, NH.Parts.clay('#4a3b2a', { roughness: 0.8 }), 20);
      belt.position.y = -0.02; belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.94, 1);
      bodyG.add(belt);
      const buckle = NH.Parts.box(0.115, 0.1, 0.05, goldMat);
      buckle.position.set(0, -0.02, 0.29); bodyG.add(buckle);
    }

    /* ---- 목 털 (머리-몸통 이음새 가림) ---- */
    const ruff = NH.Parts.sph(0.27, creamMat, 16);
    ruff.position.set(0, 0.5, 0); ruff.scale.set(1.03, 0.52, 1.02);
    bodyG.add(ruff);

    /* ---- 머리 ---- */
    const headG = new THREE.Group();
    headG.position.set(0, 0.6, 0);
    bodyG.add(headG);

    const head = NH.Parts.sph(0.37, creamMat, 22);
    head.scale.set(1.04, 0.98, 0.96);
    /* 9-7차: 머리 외곽선은 몸통 아웃라인에서 빼고 머리 전용으로 얇게 따로 두른다
       (굵은 링이 귀 접합부를 가로질러 띠처럼 보이던 문제 제거) */
    head.userData.noOutline = true;
    headG.add(head);

    const cheekL = NH.Parts.sph(0.13, shadeMat, 12);
    cheekL.position.set(-0.24, -0.1, 0.2); cheekL.scale.set(1, 0.9, 0.8);
    headG.add(cheekL);
    const cheekR = cheekL.clone(); cheekR.position.x = 0.24; headG.add(cheekR);

    const muzzle = NH.Parts.sph(0.15, whiteMat, 14);
    muzzle.position.set(0, -0.1, 0.28); muzzle.scale.set(1.15, 0.85, 0.9);
    headG.add(muzzle);

    const nose = NH.Parts.cone(0.05, 0.06, pinkMat, 3);
    nose.position.set(0, -0.03, 0.42); nose.rotation.x = Math.PI / 2;
    headG.add(nose);

    /* 눈 */
    for (const s of [-1, 1]){
      const eye = NH.Parts.sph(0.095, eyeMat, 12);
      eye.position.set(s * 0.155, 0.06, 0.3); eye.scale.set(0.95, 1.1, 0.7);
      headG.add(eye);
      const hi = NH.Parts.sph(0.035, whiteMat, 8);
      hi.position.set(s * 0.14, 0.1, 0.37);
      headG.add(hi);
      const hi2 = NH.Parts.sph(0.018, whiteMat, 6);
      hi2.position.set(s * 0.19, 0.02, 0.37);
      headG.add(hi2);
      const blush = NH.Parts.sph(0.075, NH.Parts.clay(pink, { transparent: true, opacity: 0.55, roughness: 0.8 }), 10);
      blush.position.set(s * 0.245, -0.06, 0.26); blush.scale.set(1, 0.7, 0.35);
      headG.add(blush);
    }
    /* 수염 */
    const whiskerMat = NH.Parts.clay('#ffffff', { opacity: 0.85, transparent: true, roughness: 0.5 });
    const whiskerList = [];
    for (const s of [-1, 1]){
      for (let i = 0; i < 3; i++){
        const w = NH.Parts.cyl(0.006, 0.006, 0.24, whiskerMat, 4);
        w.position.set(s * 0.26, -0.08 + i * 0.05, 0.34);
        w.rotation.z = Math.PI / 2 - s * (0.25 + i * 0.12);
        w.rotation.y = s * 0.35;
        w.userData.baseRz = w.rotation.z;
        w.userData.side = s;
        headG.add(w);
        whiskerList.push(w);
      }
    }
    /* 귀 */
    const earL = new THREE.Group(); earL.position.set(-0.19, 0.28, 0);
    const earLm = NH.Parts.cone(0.15, 0.3, creamMat, 12); earLm.position.y = 0.13; earLm.userData.noOutline = true; earL.add(earLm);
    const earLi = NH.Parts.cone(0.085, 0.18, pinkMat, 10); earLi.position.set(0, 0.1, 0.055); earL.add(earLi);
    earL.rotation.z = 0.24; headG.add(earL);
    const earR = new THREE.Group(); earR.position.set(0.19, 0.28, 0);
    const earRm = NH.Parts.cone(0.15, 0.3, creamMat, 12); earRm.position.y = 0.13; earRm.userData.noOutline = true; earR.add(earRm);
    const earRi = NH.Parts.cone(0.085, 0.18, pinkMat, 10); earRi.position.set(0, 0.1, 0.055); earR.add(earRi);
    earR.rotation.z = -0.24; headG.add(earR);
    /* 머리·귀 얇은 아웃라인 — 머리와 귀가 한 덩어리로 이어져 보이게 */
    NH.Parts.addOutline(headG, 0.33, 1.016);
    NH.Parts.addOutline(earL, 0.18, 1.04);
    NH.Parts.addOutline(earR, 0.18, 1.04);

    /* 왕관 장식(작은 별) — 플레이어 전용 */
    if (!NPC){
      const halo = NH.Parts.torus(0.2, 0.018, goldMat, 20);
      halo.position.set(0, 0.24, -0.02); halo.rotation.x = 1.25; headG.add(halo);
    }

    /* ---- 팔 (캡슐 3단 + 둥근 앞발) ---- */
    const armL = new THREE.Group(); armL.position.set(-0.31, 0.2, 0.02);
    const upperL = NH.Parts.capsule(0.085, 0.12, creamMat, 10); upperL.position.y = -0.1; armL.add(upperL);
    const foreL = NH.Parts.capsule(0.074, 0.1, creamMat, 10);
    foreL.position.set(0, -0.22, 0.02); foreL.rotation.x = -0.12; armL.add(foreL);
    const pawL = NH.Parts.capsule(0.098, 0.05, creamMat, 10);
    pawL.position.set(0, -0.32, 0.05); pawL.rotation.x = Math.PI / 2; armL.add(pawL);
    armL.rotation.z = 0.24; bodyG.add(armL);

    const armR = new THREE.Group(); armR.position.set(0.31, 0.2, 0.02);
    const upperR = NH.Parts.capsule(0.085, 0.12, creamMat, 10); upperR.position.y = -0.1; armR.add(upperR);
    const foreR = NH.Parts.capsule(0.074, 0.1, creamMat, 10);
    foreR.position.set(0, -0.22, 0.02); foreR.rotation.x = -0.12; armR.add(foreR);
    const pawR = NH.Parts.capsule(0.098, 0.05, creamMat, 10);
    pawR.position.set(0, -0.32, 0.05); pawR.rotation.x = Math.PI / 2; armR.add(pawR);
    armR.rotation.z = -0.24; bodyG.add(armR);
    /* 어깨 갑옷 (플레이어 전용) */
    if (!NPC){
      const padL = NH.Parts.sph(0.12, goldMat, 12); padL.position.set(-0.28, 0.22, 0); padL.scale.set(1, 0.68, 1); bodyG.add(padL);
      const padR = NH.Parts.sph(0.12, goldMat, 12); padR.position.set(0.28, 0.22, 0); padR.scale.set(1, 0.68, 1); bodyG.add(padR);
    }

    /* 무기 소켓 (오른손) — 앞발 위치에 고정 */
    const socket = new THREE.Group();
    socket.position.set(0.015, -0.33, 0.07);
    socket.rotation.set(0.16, 0.1, 0.05);
    armR.add(socket);

    /* ---- 다리 (캡슐 3단 + 납작한 발) ---- */
    const legL = new THREE.Group(); legL.position.set(-0.15, 0.46, 0);
    const thighL = NH.Parts.capsule(0.1, 0.1, creamMat, 10); thighL.position.y = -0.09; legL.add(thighL);
    const shinL = NH.Parts.capsule(0.084, 0.09, creamMat, 10); shinL.position.y = -0.22; legL.add(shinL);
    const footL = NH.Parts.capsule(0.104, 0.07, creamMat, 10);
    footL.position.set(0, -0.325, 0.055); footL.rotation.x = Math.PI / 2; legL.add(footL);
    root.add(legL);
    const legR = new THREE.Group(); legR.position.set(0.15, 0.46, 0);
    const thighR = NH.Parts.capsule(0.1, 0.1, creamMat, 10); thighR.position.y = -0.09; legR.add(thighR);
    const shinR = NH.Parts.capsule(0.084, 0.09, creamMat, 10); shinR.position.y = -0.22; legR.add(shinR);
    const footR = NH.Parts.capsule(0.104, 0.07, creamMat, 10);
    footR.position.set(0, -0.325, 0.055); footR.rotation.x = Math.PI / 2; legR.add(footR);
    root.add(legR);

    /* ---- 망토 (목 뒤 바깥 피벗 · 항상 뒤쪽으로 기울어짐) — 플레이어 전용 ---- */
    let cape = null, capeOutline = null, capePivot = null, capeBase = null, mantle = null;
    if (!NPC){
    capePivot = new THREE.Group();
    capePivot.position.set(0, 0.46, -0.36);
    bodyG.add(capePivot);
    const CAPE_W = 0.86, CAPE_H = 0.92;
    const capeGeo = new THREE.PlaneGeometry(CAPE_W, CAPE_H, 16, 18);
    capeGeo.translate(0, -CAPE_H / 2, 0);
    /* 사다리꼴(목 좁고 아래로 퍼짐) + 굴곡/주름이 있는 천 망토 */
    {
      const cp = capeGeo.attributes.position;
      for (let i = 0; i < cp.count; i++){
        const y = cp.getY(i);
        const xn = cp.getX(i) / (CAPE_W / 2);
        const fall = Math.max(0, -y) / CAPE_H;
        /* 좌우 폭: 목 0.34 → 밑단 1.0 (아래로 갈수록 부드럽게 퍼짐) */
        const widen = 0.34 + 0.66 * Math.pow(fall, 0.72);
        /* 밑단 곡률: 양 끝이 살짝 들리는 둥근 천단 */
        const hem = Math.pow(Math.abs(xn), 2.4) * 0.075 * Math.pow(fall, 3);
        /* 세로 주름 + 바깥 굴곡 (몸통 쪽은 절대 침범하지 않음: z >= 0) */
        const fold = Math.sin(xn * 5.2) * 0.016 * fall + Math.sin(fall * 6.5 + xn * 2.2) * 0.012 * fall;
        const bow = Math.sin(Math.PI * Math.min(1, fall)) * 0.035;
        cp.setX(i, cp.getX(i) * widen);
        cp.setY(i, y + hem);
        cp.setZ(i, bow + fold + Math.abs(xn) * 0.055 * fall);
      }
      cp.needsUpdate = true;
      capeGeo.computeVertexNormals();
    }
    const capeMat = new THREE.MeshStandardMaterial({
      map: this.capeTexture(), roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide
    });
    cape = new THREE.Mesh(capeGeo, capeMat);
    cape.castShadow = true;
    cape.userData.noOutline = true;
    capePivot.add(cape);
    /* 망토 검은 외곽선 (살짝 키운 백페이스) */
    capeOutline = new THREE.Mesh(capeGeo, NH.Parts.outlineMat());
    capeOutline.scale.set(1.035, 1.02, 1.0);
    capeOutline.position.z = -0.012;
    capeOutline.userData.noOutline = true;
    capePivot.add(capeOutline);
    capePivot.rotation.x = 0.44;
    capeBase = capeGeo.attributes.position.array.slice(0);
    /* 망토 걸이 (어깨 망토 + 금 장식) */
    const mantleMat = NH.Parts.clay('#2b2f63', { roughness: 0.8 });
    mantle = NH.Parts.sph(0.335, mantleMat, 14);
    mantle.position.set(0, 0.42, -0.02); mantle.scale.set(1.02, 0.44, 1.0);
    mantle.userData.noOutline = true;
    bodyG.add(mantle);
    const clasp = NH.Parts.torus(0.11, 0.022, goldMat, 12);
    clasp.position.set(0, 0.5, -0.24); clasp.rotation.x = 1.2;
    bodyG.add(clasp);
    }

    /* ---- 꼬리 (하나의 매끈한 곡선 튜브) ---- */
    const tailRoot = new THREE.Group();
    tailRoot.position.set(0.02, 0.02, -0.24);
    bodyG.add(tailRoot);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.2, 0.12, -0.04),
      new THREE.Vector3(0.44, 0.3, -0.02),
      new THREE.Vector3(0.6, 0.55, 0.08),
      new THREE.Vector3(0.56, 0.8, -0.02),
      new THREE.Vector3(0.4, 0.98, -0.16)
    ]);
    const TAIL_SEG = 26, TAIL_RAD = 8;
    const tailGeo = this.taperTube(tailCurve, TAIL_SEG, TAIL_RAD, 0.1, 0.7);
    const tailMesh = new THREE.Mesh(tailGeo, creamMat);
    tailMesh.castShadow = true;
    tailMesh.userData.noOutline = true;
    tailRoot.add(tailMesh);
    /* 꼬리 외곽선 (같은 곡선을 살짝 키운 검은 튜브) */
    const tailOutGeo = this.taperTube(tailCurve, TAIL_SEG, TAIL_RAD, 0.126, 0.7);
    const tailOutline = new THREE.Mesh(tailOutGeo, NH.Parts.outlineMat());
    tailOutline.userData.noOutline = true;
    tailRoot.add(tailOutline);
    /* 꼬리 끝 팁 */
    const tipPos = tailCurve.getPointAt(1);
    const tailTip = NH.Parts.sph(0.095, creamMat, 12);
    tailTip.position.copy(tipPos);
    tailTip.userData.noOutline = true;
    tailRoot.add(tailTip);
    const tailTipIn = NH.Parts.sph(0.05, pinkMat, 10);
    tailTipIn.position.copy(tipPos); tailTipIn.position.z += 0.04;
    tailTipIn.userData.noOutline = true;
    tailRoot.add(tailTipIn);

    /* ---- 서브 무기 궤도 ---- */
    const orbit = new THREE.Group();
    orbit.position.set(0, 1.18, -0.52);
    root.add(orbit);

    /* ---- 사거리 링 ---- */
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
    /* 9-6차: 밝은 설원·어두운 심연 어디서도 사거리가 보이게 짙은 보조 링을 함께 깐다 */
    const rangeDark = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({ map: ringTex, color: 0x141024, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    rangeDark.rotation.x = -Math.PI / 2;
    rangeDark.position.y = 0.046;
    rangeDark.scale.setScalar(1.035);
    rangeDark.userData.isRangeDark = true;
    root.add(rangeDark);

    /* 고양이 실제 키 (무기 크기 기준) */
    const catBox = this.meshBounds(root);
    const catHeight = Math.max(1.2, catBox.max.y - catBox.min.y);

    const rig = {
      root, bodyG, headG, armL, armR, legL, legR, tailG: tailRoot, tailMesh, tailTip,
      cape, capeOutline, capePivot, capeBase, mantle, orbit, socket, rangeRing, rangeDark, earL, earR,
      catHeight, capeTilt: 0.44,
      walk: 0, t: 0, squash: 0, attackT: -1, attackKind: 'slash', gatherT: -1,
      swimK: 0, swimPhase: 0,
      subWeapons: [], weaponMesh: null
    };
    /* 카툰 외곽선 (큰 파츠만) */
    NH.Parts.addOutline(bodyG, 0.24, 1.045);
    NH.Parts.addOutline(legL, 0.13, 1.06);
    NH.Parts.addOutline(legR, 0.13, 1.06);
    const mats = NH.Parts.collectMats(root);

    return {
      rig, mats,
      setWeapon(famId, gradeId, level, animate, dye){
        if (rig.weaponMesh){ socket.remove(rig.weaponMesh); }
        const w = NH.Cat.buildWeapon(famId, gradeId, level, rig.catHeight * 1.24, 0.98, dye);
        NH.Parts.addOutline(w, 0.09, 1.05);
        w.rotation.set(0.16, 0.14, 0.04);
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
        /* 호흡 */
        const breathe = Math.sin(rig.t * 2.2) * 0.012;
        bodyG.position.y = 0.66 + breathe + Math.abs(Math.sin(rig.walk)) * 0.045 * sp;
        bodyG.rotation.z = Math.sin(rig.walk) * 0.055 * sp;
        bodyG.rotation.x = sp * 0.09;
        /* 스쿼시 & 스트레치 */
        rig.squash += (0 - rig.squash) * Math.min(1, dt * 12);
        const sq = rig.squash;
        bodyG.scale.set(1 + sq * 0.35, 1 - sq * 0.4, 1 + sq * 0.35);
        headG.scale.setScalar(1 - sq * 0.12);
        /* 다리 */
        /* 9-12차: 실제 이동량 기반 워크 진폭 — 제자리 떨림 없이 서서히 복귀 */
        rig.walkAmp = (rig.walkAmp || 0) + ((sp > 0.06 ? Math.min(1, sp) : 0) - (rig.walkAmp || 0)) * Math.min(1, dt * 8);
        const wA = rig.walkAmp;
        legL.rotation.x = Math.sin(rig.walk) * 0.72 * wA;
        legR.rotation.x = -Math.sin(rig.walk) * 0.72 * wA;
        legL.position.y = 0.46 + Math.max(0, Math.sin(rig.walk)) * 0.05 * wA;
        legR.position.y = 0.46 + Math.max(0, -Math.sin(rig.walk)) * 0.05 * wA;
        bodyG.position.y += Math.abs(Math.sin(rig.walk)) * 0.042 * wA;
        bodyG.rotation.z += Math.sin(rig.walk) * 0.016 * wA;
        /* 팔 스윙 */
        const armSwing = -Math.sin(rig.walk) * 0.55 * wA;
        armL.rotation.x = -armSwing * 0.6;
        armR.rotation.x = armSwing;
        /* 공격 모션 — 9-12차: 백스윙 → 다운스윙 → 리커버리 3단 리듬 (dt 기반) */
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
          armR.rotation.z = -0.24 - Math.sin(k * Math.PI) * (rig.attackKind === 'smash' ? 0.42 : 0.5);
          bodyG.rotation.y = Math.sin(k * Math.PI) * 0.28;
          if (k >= 1){ rig.attackT = -1; bodyG.rotation.y = 0; armR.rotation.z = -0.24; armR.rotation.x = 0; }
        }
        if (rig.gatherT >= 0){
          rig.gatherT += dt / 0.5;
          const k = Math.min(1, rig.gatherT);
          let ang;
          if (k < 0.32) ang = -2.0 * (k / 0.32);
          else if (k < 0.72){ const q = (k - 0.32) / 0.4; ang = -2.0 + 2.85 * (1 - Math.pow(1 - q, 2.2)); }
          else { const q = (k - 0.72) / 0.28; ang = 0.85 - 0.85 * (q * q * (3 - 2 * q)); }
          armR.rotation.x = ang;
          armR.rotation.z = -0.24 - Math.sin(k * Math.PI) * 0.35;
          bodyG.rotation.y = -Math.sin(k * Math.PI) * 0.2;
          if (k >= 1){ rig.gatherT = -1; bodyG.rotation.y = 0; armR.rotation.z = -0.24; armR.rotation.x = 0; }
        }
        /* 귀 */
        earL.rotation.z = 0.24 + Math.sin(rig.t * 3.1) * 0.05;
        earR.rotation.z = -0.24 - Math.sin(rig.t * 3.4) * 0.05;
        /* 꼬리 (부드러운 흔들림) */
        tailRoot.rotation.y = Math.sin(rig.t * 1.7) * 0.09;
        tailRoot.rotation.x = 0.04 + Math.sin(rig.t * 1.35) * 0.06;
        /* 망토: 20~35° 범위에서만 기울고, 천은 항상 바깥(+z)으로만 부풀어 몸통을 뚫지 않음 */
        if (capePivot && cape){
          const tilt = 0.44 + Math.sin(rig.t * 1.6) * 0.05 + sp * 0.06;
          rig.capeTilt = Math.min(0.61, Math.max(0.36, tilt));
          capePivot.rotation.x = rig.capeTilt;
          const pos = cape.geometry.attributes.position;
          const arr = pos.array;
          for (let i = 0; i < arr.length; i += 3){
            const bx = capeBase[i], by = capeBase[i + 1];
            const fall = Math.max(0, -by) / 0.92;
            const wave = Math.sin(rig.t * 5.2 + bx * 4.5 + fall * 3.2);
            arr[i + 2] = (0.022 + 0.042 * wave) * (0.18 + fall) + sp * 0.05 * fall;
            arr[i + 1] = by - Math.abs(wave) * 0.018 * fall;
          }
          pos.needsUpdate = true;
        }
        /* ---------- 수영 모션 (0.15초 부드럽게 전환) ---------- */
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
          bodyG.position.y = NH.Util.lerp(bodyG.position.y, 0.62 + Math.sin(ph * 0.9) * 0.04, sk);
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
        /* 서브 무기 궤도 + 돌진 후 복귀 */
        const n = rig.subWeapons.length;
        /* 9-9차: 등 뒤 반원으로 고르게 펼쳐 무기가 뭉개지지 않게 */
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
        /* 무기 팝인 */
        if (rig.weaponMesh && rig.weaponMesh.userData.popT != null){
          const w = rig.weaponMesh;
          w.userData.popT += dt * 6;
          const k = Math.min(1, w.userData.popT);
          const s = 0.2 + 0.8 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.18;
          const base = w.userData.scaleVec || new THREE.Vector3(1, 1, 1);
          w.scale.copy(base).multiplyScalar(s);
          if (k >= 1 && w.userData.scaleVec){ w.scale.copy(w.userData.scaleVec); w.userData.popT = null; }
        }
        /* 사거리 링 */
        rangeRing.material.opacity = 0.3 + Math.sin(rig.t * 2.6) * 0.05;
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
