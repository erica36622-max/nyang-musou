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

  /* 단일 무기 3D 메시 — length 는 완성품의 전체 길이(월드 단위) */
  buildWeapon(famId, gradeId, level, length, thick){
    const fam = NH_DATA.WEAPON.familyById(famId);
    const grade = NH_DATA.WEAPON.gradeById(gradeId);
    const type = NH_DATA.WEAPON.TYPES[fam.type];
    const g = new THREE.Group();
    const tint = new THREE.Color(fam.tint);
    const gradeCol = new THREE.Color(grade.color);
    const metal = NH.Parts.clay(tint, { roughness: 0.42, metalness: 0.35 });
    const dark = NH.Parts.clay('#3a3355', { roughness: 0.7, metalness: 0.15 });
    const gold = NH.Parts.clay('#ffcf5c', { roughness: 0.45, metalness: 0.4 });
    const glow = NH.Parts.clay(grade.color, { roughness: 0.3, metalness: 0.1, emissive: grade.color, emissiveIntensity: 0.55 });

    if (fam.type === 'SWORD' || fam.type === 'DAGGER'){
      /* 9-7차: 각진 상자 검신(레고/벽돌) → 위로 좁아지는 테이퍼 날 + 뾰족한 날 끝 */
      const dag = fam.type === 'DAGGER';
      const len = dag ? 0.34 : 0.62;
      const bw = dag ? 0.084 : 0.108;
      const blade = NH.Parts.cone(bw, len, metal, 4);
      blade.rotation.y = Math.PI / 4;
      blade.scale.set(1, 1, 0.44);
      blade.position.y = 0.2 + len / 2;
      g.add(blade);
      /* 중앙 능선 — 납작한 판이 아니라 날이 선 칼로 읽히게 */
      const ridge = NH.Parts.box(bw * 0.22, len * 0.9, 0.014, glow);
      ridge.position.set(0, 0.2 + len * 0.46, 0);
      g.add(ridge);
      /* 코등이(가드): 얇은 가로대 + 좌우 날개 */
      const guard = NH.Parts.box(bw * 2.7, 0.042, 0.072, gold);
      guard.position.y = 0.188; g.add(guard);
      for (const s of [-1, 1]){
        const wing = NH.Parts.sph(bw * 0.3, gold, 8);
        wing.position.set(s * bw * 1.42, 0.198, 0);
        wing.scale.set(1, 1.25, 0.8);
        g.add(wing);
      }
      /* 손잡이 + 감은 줄 + 폼멜 */
      const grip = NH.Parts.cyl(0.03, 0.036, 0.19, dark, 8);
      grip.position.y = 0.088; g.add(grip);
      for (let i = 0; i < 3; i++){
        const wrap = NH.Parts.torus(0.034, 0.0075, i === 1 ? gold : dark, 8);
        wrap.rotation.x = Math.PI / 2; wrap.position.y = 0.032 + i * 0.054;
        g.add(wrap);
      }
      const pom = NH.Parts.sph(0.046, gold, 10);
      pom.position.y = -0.018; pom.scale.set(1, 0.85, 1); g.add(pom);
      if (fam.id === 'fish_blade' || fam.id === 'salmon_great'){
        const tailFin = NH.Parts.cone(0.1, 0.15, metal, 4);
        tailFin.position.set(0.02, 0.32, 0); tailFin.rotation.z = Math.PI / 2; tailFin.scale.set(1, 1, 0.45);
        g.add(tailFin);
      }
    } else if (fam.type === 'MACE'){
      const handle = NH.Parts.cyl(0.032, 0.042, 0.56, dark, 8);
      handle.position.y = 0.24; g.add(handle);
      const head = NH.Parts.sph(0.145, metal, 14); head.position.y = 0.56; head.scale.set(1, 0.93, 1); g.add(head);
      for (let i = 0; i < 6; i++){
        const sp = NH.Parts.cone(0.045, 0.12, gold, 6);
        const a = (i / 6) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.145, 0.56 + (i % 3 === 0 ? 0.13 : 0), Math.sin(a) * 0.145);
        sp.rotation.z = -Math.cos(a) * 0.95; sp.rotation.x = Math.sin(a) * 0.95;
        g.add(sp);
      }
      const ring = NH.Parts.torus(0.15, 0.018, glow, 16);
      ring.position.y = 0.56; ring.rotation.x = Math.PI / 2; g.add(ring);
      const pom = NH.Parts.sph(0.04, gold, 8); pom.position.y = -0.04; g.add(pom);
    } else if (fam.type === 'CROSSBOW'){
      const body = NH.Parts.box(0.06, 0.1, 0.42, dark); body.position.y = 0.26; g.add(body);
      const stock = NH.Parts.box(0.05, 0.075, 0.2, metal); stock.position.set(0, 0.2, -0.26); g.add(stock);
      for (const s of [-1, 1]){
        const arm = NH.Parts.box(0.035, 0.045, 0.3, metal);
        arm.position.set(s * 0.12, 0.32, 0.12); arm.rotation.y = s * 0.46; g.add(arm);
      }
      const str = NH.Parts.box(0.4, 0.012, 0.012, glow); str.position.set(0, 0.32, 0.2); g.add(str);
      const bolt = NH.Parts.cyl(0.012, 0.012, 0.29, glow); bolt.position.set(0, 0.32, 0.16); bolt.rotation.x = Math.PI / 2; g.add(bolt);
    } else if (fam.type === 'GUN'){
      const barrel = NH.Parts.box(0.06, 0.07, 0.34, metal); barrel.position.set(0, 0.3, 0.13); g.add(barrel);
      const body = NH.Parts.box(0.085, 0.12, 0.18, dark); body.position.set(0, 0.26, -0.06); g.add(body);
      const grip = NH.Parts.box(0.055, 0.16, 0.06, dark); grip.position.set(0, 0.12, -0.1); grip.rotation.x = 0.3; g.add(grip);
      const muzzle = NH.Parts.cyl(0.038, 0.044, 0.07, glow, 8); muzzle.position.set(0, 0.3, 0.31); muzzle.rotation.x = Math.PI / 2; g.add(muzzle);
      const sight = NH.Parts.box(0.022, 0.022, 0.075, gold); sight.position.set(0, 0.37, 0.02); g.add(sight);
    } else { /* WAND */
      const stick = NH.Parts.cyl(0.022, 0.03, 0.6, dark, 8); stick.position.y = 0.3; g.add(stick);
      const star = NH.Parts.star(0.12, glow, 0.05); star.position.y = 0.7; g.add(star);
      const halo = NH.Parts.torus(0.145, 0.012, glow, 16); halo.position.y = 0.7; halo.rotation.x = Math.PI / 2.4; g.add(halo);
      const gem = NH.Parts.sph(0.042, gold, 8); gem.position.y = 0.5; g.add(gem);
    }
    /* 등급 광휘 */
    const gi = NH_DATA.WEAPON.GRADES.indexOf(grade);
    if (gi >= 2){
      const sp = NH.Parts.glowSprite(grade.color, 1.2 + gi * 0.16, 0.42 + gi * 0.05);
      sp.position.y = 0.46;
      g.add(sp);
    }
    /* 전체 길이 정규화 + 두께 보강 (고양이 키의 1.3배) */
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
    for (const s of [-1, 1]){
      for (let i = 0; i < 3; i++){
        const w = NH.Parts.cyl(0.006, 0.006, 0.24, whiskerMat, 4);
        w.position.set(s * 0.26, -0.08 + i * 0.05, 0.34);
        w.rotation.z = Math.PI / 2 - s * (0.25 + i * 0.12);
        w.rotation.y = s * 0.35;
        headG.add(w);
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
      setWeapon(famId, gradeId, level, animate){
        if (rig.weaponMesh){ socket.remove(rig.weaponMesh); }
        const w = NH.Cat.buildWeapon(famId, gradeId, level, rig.catHeight * 1.24, 0.98);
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
        for (const s of rig.subWeapons) orbit.remove(s.mesh);
        rig.subWeapons = [];
        list.forEach((inst, i) => {
          if (!inst) return;
          const mesh = NH.Cat.buildWeapon(inst.baseId, inst.grade, inst.level, Math.max(0.82, rig.catHeight * 0.46), 0.88);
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
        legL.rotation.x = Math.sin(rig.walk) * 0.7 * sp;
        legR.rotation.x = -Math.sin(rig.walk) * 0.7 * sp;
        legL.position.y = 0.46 + Math.max(0, Math.sin(rig.walk)) * 0.04 * sp;
        legR.position.y = 0.46 + Math.max(0, -Math.sin(rig.walk)) * 0.04 * sp;
        /* 팔 스윙 */
        const armSwing = -Math.sin(rig.walk) * 0.55 * sp;
        armL.rotation.x = -armSwing * 0.6;
        armR.rotation.x = armSwing;
        /* 공격 모션 */
        if (rig.attackT >= 0){
          rig.attackT += dt / 0.26;
          const k = Math.min(1, rig.attackT);
          let ang;
          if (rig.attackKind === 'smash'){
            ang = k < 0.3 ? -2.4 * (k / 0.3) : -2.4 + 2.9 * ((k - 0.3) / 0.7);
          } else if (rig.attackKind === 'shot'){
            ang = -0.15 - Math.sin(k * Math.PI) * 0.5;
          } else {
            ang = -1.9 + 2.6 * (1 - Math.pow(1 - k, 2.2));
          }
          armR.rotation.x = ang;
          armR.rotation.z = -0.24 - Math.sin(k * Math.PI) * 0.5;
          bodyG.rotation.y = Math.sin(k * Math.PI) * 0.28;
          if (k >= 1){ rig.attackT = -1; bodyG.rotation.y = 0; armR.rotation.z = -0.24; }
        }
        if (rig.gatherT >= 0){
          rig.gatherT += dt / 0.5;
          const k = Math.min(1, rig.gatherT);
          const ang = k < 0.45 ? -2.0 * (k / 0.45) : -2.0 + 2.6 * ((k - 0.45) / 0.55);
          armR.rotation.x = ang;
          armR.rotation.z = -0.24 - Math.sin(k * Math.PI) * 0.35;
          bodyG.rotation.y = -Math.sin(k * Math.PI) * 0.2;
          if (k >= 1){ rig.gatherT = -1; bodyG.rotation.y = 0; armR.rotation.z = -0.24; }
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
          bodyG.rotation.x = NH.Util.lerp(bodyG.rotation.x, 1.05, sk);
          bodyG.rotation.z = NH.Util.lerp(bodyG.rotation.z, Math.sin(ph) * (moving ? 0.12 : 0.06), sk);
          bodyG.position.y = NH.Util.lerp(bodyG.position.y, 0.42, sk);
          headG.rotation.x = NH.Util.lerp(0, -0.95, sk);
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
        rig.subWeapons.forEach((s, i) => {
          const ang = rig.t * 0.8 + (i / Math.max(1, n)) * Math.PI * 2;
          const r = 1.34;
          const lunge = s.lunge;
          const dirA = s.dir || 0;
          s.mesh.position.set(
            Math.cos(ang) * r + Math.cos(dirA) * lunge * 1.5,
            Math.sin(rig.t * 2 + i) * 0.09 + Math.sin(dirA) * 0.1,
            Math.sin(ang) * r * 0.45 + Math.sin(dirA) * lunge * 0.6
          );
          if (lunge > 0) s.lunge = Math.max(0, lunge - dt * 7);
          s.mesh.rotation.y = -ang + Math.PI / 2;
          s.mesh.rotation.z = Math.sin(rig.t * 2 + i) * 0.15;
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
