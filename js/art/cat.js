/* ============================================================
 * 냥이 무쌍 · 고양이 기사 캐릭터 (점토 피규어 스타일)
 * 손에 무기 1개 + 등 뒤 반원 궤도에 서브 무기 5개 부유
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
    return this._capeTex;
  },

  /* 단일 무기 3D 메시 */
  buildWeapon(famId, gradeId, level, scale){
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
      const len = fam.type === 'DAGGER' ? 0.34 : 0.62;
      const blade = NH.Parts.box(0.09, len, 0.05, metal);
      blade.position.y = 0.18 + len / 2;
      g.add(blade);
      const edge = NH.Parts.box(0.03, len * 0.92, 0.062, glow);
      edge.position.set(0, 0.18 + len / 2, 0);
      g.add(edge);
      const tip = NH.Parts.cone(0.062, 0.16, metal, 4);
      tip.position.y = 0.18 + len + 0.06; tip.rotation.y = Math.PI / 4;
      g.add(tip);
      const guard = NH.Parts.box(0.26, 0.06, 0.09, gold);
      guard.position.y = 0.16; g.add(guard);
      const grip = NH.Parts.cyl(0.038, 0.045, 0.19, dark);
      grip.position.y = 0.06; g.add(grip);
      const pom = NH.Parts.sph(0.05, gold, 10); pom.position.y = -0.04; g.add(pom);
      if (fam.id === 'fish_blade' || fam.id === 'salmon_great'){
        const tailFin = NH.Parts.cone(0.1, 0.14, metal, 4);
        tailFin.position.set(0.02, 0.3, 0); tailFin.rotation.z = Math.PI / 2; tailFin.scale.set(1, 1, 0.5);
        g.add(tailFin);
      }
    } else if (fam.type === 'MACE'){
      const handle = NH.Parts.cyl(0.04, 0.05, 0.62, dark);
      handle.position.y = 0.24; g.add(handle);
      const head = NH.Parts.sph(0.15, metal, 14); head.position.y = 0.62; head.scale.set(1, 0.95, 1); g.add(head);
      for (let i = 0; i < 5; i++){
        const sp = NH.Parts.cone(0.055, 0.14, gold, 6);
        const a = (i / 5) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.15, 0.62 + (i === 0 ? 0.14 : 0), Math.sin(a) * 0.15);
        sp.rotation.z = -Math.cos(a) * 0.9; sp.rotation.x = Math.sin(a) * 0.9;
        g.add(sp);
      }
      const ring = NH.Parts.torus(0.16, 0.022, glow, 16);
      ring.position.y = 0.62; ring.rotation.x = Math.PI / 2; g.add(ring);
    } else if (fam.type === 'CROSSBOW'){
      const body = NH.Parts.box(0.1, 0.16, 0.5, dark); body.position.y = 0.26; g.add(body);
      const stock = NH.Parts.box(0.08, 0.1, 0.22, metal); stock.position.set(0, 0.2, -0.28); g.add(stock);
      for (const s of [-1, 1]){
        const arm = NH.Parts.box(0.04, 0.05, 0.34, metal);
        arm.position.set(s * 0.13, 0.32, 0.12); arm.rotation.y = s * 0.42; g.add(arm);
      }
      const str = NH.Parts.box(0.42, 0.012, 0.012, glow); str.position.set(0, 0.32, 0.2); g.add(str);
      const bolt = NH.Parts.cyl(0.012, 0.012, 0.3, glow); bolt.position.set(0, 0.32, 0.16); bolt.rotation.x = Math.PI / 2; g.add(bolt);
    } else if (fam.type === 'GUN'){
      const barrel = NH.Parts.box(0.09, 0.1, 0.38, metal); barrel.position.set(0, 0.3, 0.14); g.add(barrel);
      const body = NH.Parts.box(0.11, 0.14, 0.2, dark); body.position.set(0, 0.26, -0.06); g.add(body);
      const grip = NH.Parts.box(0.07, 0.17, 0.08, dark); grip.position.set(0, 0.12, -0.1); grip.rotation.x = 0.3; g.add(grip);
      const muzzle = NH.Parts.sph(0.055, glow, 8); muzzle.position.set(0, 0.3, 0.34); g.add(muzzle);
      const sight = NH.Parts.box(0.03, 0.03, 0.09, gold); sight.position.set(0, 0.37, 0.02); g.add(sight);
    } else { /* WAND */
      const stick = NH.Parts.cyl(0.028, 0.035, 0.6, dark); stick.position.y = 0.3; g.add(stick);
      const star = NH.Parts.star(0.13, glow, 0.05); star.position.y = 0.68; g.add(star);
      const halo = NH.Parts.torus(0.16, 0.014, glow, 16); halo.position.y = 0.68; halo.rotation.x = Math.PI / 2.4; g.add(halo);
      const gem = NH.Parts.sph(0.05, gold, 8); gem.position.y = 0.5; g.add(gem);
    }
    /* 등급 광휘 */
    const gi = NH_DATA.WEAPON.GRADES.indexOf(grade);
    if (gi >= 3){
      const sp = NH.Parts.glowSprite(grade.color, 0.85 + gi * 0.12, 0.5 + gi * 0.05);
      sp.position.y = 0.4;
      g.add(sp);
    }
    const lvS = 1 + (level >= 20 ? 0.25 : level >= 10 ? 0.12 : 0);
    g.scale.setScalar((scale || 1) * lvS);
    g.userData.mats = NH.Parts.collectMats(g);
    g.userData.gradeColor = grade.color;
    g.userData.family = fam;
    g.userData.type = type;
    return g;
  },

  build(){
    const root = new THREE.Group();
    const cream = '#FFF0D9', shade = '#F4D6B6', inner = '#FFC6D4', pink = '#FF9EC0';
    const creamMat = NH.Parts.clay(cream, { roughness: 0.62, metalness: 0.03 });
    const shadeMat = NH.Parts.clay(shade, { roughness: 0.66 });
    const navyMat = NH.Parts.clay('#2c3163', { roughness: 0.72 });
    const goldMat = NH.Parts.clay('#ffcf5c', { roughness: 0.42, metalness: 0.35 });
    const eyeMat = NH.Parts.clay('#2a2440', { roughness: 0.32 });
    const whiteMat = NH.Parts.clay('#ffffff', { roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.15 });
    const pinkMat = NH.Parts.clay(inner, { roughness: 0.6 });
    const starMat = NH.Parts.clay('#ffd166', { roughness: 0.35, metalness: 0.4, emissive: '#ffd166', emissiveIntensity: 0.35 });

    /* ---- 몸통 ---- */
    const bodyG = new THREE.Group();
    bodyG.position.y = 0.66;
    root.add(bodyG);

    const torso = NH.Parts.capsule(0.3, 0.28, creamMat, 18);
    torso.scale.set(1, 1, 0.92);
    torso.position.y = 0.04;
    bodyG.add(torso);

    const belly = NH.Parts.sph(0.24, shadeMat, 16);
    belly.position.set(0, 0.0, 0.12); belly.scale.set(1, 1.15, 0.55);
    bodyG.add(belly);

    /* 가슴 별 배지 */
    const badge = NH.Parts.star(0.09, starMat, 0.03);
    badge.position.set(0, 0.2, 0.27);
    bodyG.add(badge);

    /* 허리 벨트 + 금 버클 */
    const belt = NH.Parts.torus(0.3, 0.035, NH.Parts.clay('#4a3b2a', { roughness: 0.8 }), 20);
    belt.position.y = 0.02; belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.9, 1);
    bodyG.add(belt);
    const buckle = NH.Parts.box(0.11, 0.1, 0.05, goldMat);
    buckle.position.set(0, 0.02, 0.29); bodyG.add(buckle);

    /* ---- 머리 ---- */
    const headG = new THREE.Group();
    headG.position.set(0, 0.6, 0);
    bodyG.add(headG);

    const head = NH.Parts.sph(0.37, creamMat, 22);
    head.scale.set(1.04, 0.98, 0.96);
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
      /* 볼터치 */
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
    const earLm = NH.Parts.cone(0.15, 0.3, creamMat, 12); earLm.position.y = 0.13; earL.add(earLm);
    const earLi = NH.Parts.cone(0.085, 0.18, pinkMat, 10); earLi.position.set(0, 0.1, 0.055); earL.add(earLi);
    earL.rotation.z = 0.24; headG.add(earL);
    const earR = new THREE.Group(); earR.position.set(0.19, 0.28, 0);
    const earRm = NH.Parts.cone(0.15, 0.3, creamMat, 12); earRm.position.y = 0.13; earR.add(earRm);
    const earRi = NH.Parts.cone(0.085, 0.18, pinkMat, 10); earRi.position.set(0, 0.1, 0.055); earR.add(earRi);
    earR.rotation.z = -0.24; headG.add(earR);

    /* 왕관 장식(작은 별) */
    const halo = NH.Parts.torus(0.2, 0.018, goldMat, 20);
    halo.position.set(0, 0.24, -0.02); halo.rotation.x = 1.25; headG.add(halo);

    /* ---- 팔 ---- */
    const armL = new THREE.Group(); armL.position.set(-0.33, 0.16, 0.04);
    const armLm = NH.Parts.capsule(0.085, 0.16, creamMat, 10); armLm.position.y = -0.13; armL.add(armLm);
    const pawL = NH.Parts.sph(0.145, creamMat, 12); pawL.position.y = -0.3; armL.add(pawL);
    armL.rotation.z = 0.28; bodyG.add(armL);

    const armR = new THREE.Group(); armR.position.set(0.33, 0.16, 0.04);
    const armRm = NH.Parts.capsule(0.085, 0.16, creamMat, 10); armRm.position.y = -0.13; armR.add(armRm);
    const pawR = NH.Parts.sph(0.145, creamMat, 12); pawR.position.y = -0.3; armR.add(pawR);
    armR.rotation.z = -0.28; bodyG.add(armR);
    /* 어깨 갑옷 */
    const padL = NH.Parts.sph(0.115, goldMat, 12); padL.position.set(-0.3, 0.2, 0); padL.scale.set(1, 0.7, 1); bodyG.add(padL);
    const padR = NH.Parts.sph(0.115, goldMat, 12); padR.position.set(0.3, 0.2, 0); padR.scale.set(1, 0.7, 1); bodyG.add(padR);

    /* 무기 소켓 (오른손) */
    const socket = new THREE.Group();
    socket.position.set(0.5, -0.34, 0.2);
    socket.rotation.set(-0.9, 0.25, -0.28);
    armR.add(socket);

    /* ---- 다리 ---- */
    const legL = new THREE.Group(); legL.position.set(-0.15, 0.42, 0);
    const legLm = NH.Parts.capsule(0.095, 0.16, creamMat, 10); legLm.position.y = -0.14; legL.add(legLm);
    const footL = NH.Parts.sph(0.13, creamMat, 12); footL.position.set(0, -0.28, 0.04); footL.scale.set(1, 0.8, 1.25); legL.add(footL);
    root.add(legL);
    const legR = new THREE.Group(); legR.position.set(0.15, 0.42, 0);
    const legRm = NH.Parts.capsule(0.095, 0.16, creamMat, 10); legRm.position.y = -0.14; legR.add(legRm);
    const footR = NH.Parts.sph(0.13, creamMat, 12); footR.position.set(0, -0.28, 0.04); footR.scale.set(1, 0.8, 1.25); legR.add(footR);
    root.add(legR);

    /* ---- 망토 ---- */
    const capeGeo = new THREE.PlaneGeometry(0.84, 0.8, 9, 8);
    const capeMat = new THREE.MeshStandardMaterial({
      map: this.capeTexture(), roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide
    });
    const cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 0.02, -0.22);
    cape.rotation.x = -0.14;
    cape.castShadow = true;
    bodyG.add(cape);
    const capeBase = capeGeo.attributes.position.array.slice(0);

    /* ---- 꼬리 ---- */
    const tailG = new THREE.Group();
    tailG.position.set(0, 0.05, -0.26);
    bodyG.add(tailG);
    const tailSegs = [];
    let prev = tailG;
    for (let i = 0; i < 5; i++){
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? 0 : 0.11, i === 0 ? 0 : -0.03);
      const m = NH.Parts.sph(0.085 - i * 0.009, i === 4 ? pinkMat : creamMat, 10);
      seg.add(m);
      prev.add(seg);
      tailSegs.push(seg);
      prev = seg;
    }
    tailSegs[0].rotation.x = -0.5;

    /* ---- 서브 무기 궤도 ---- */
    const orbit = new THREE.Group();
    orbit.position.set(0, 1.12, -0.5);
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

    const rig = {
      root, bodyG, headG, armL, armR, legL, legR, tailG, tailSegs, cape, capeBase,
      orbit, socket, rangeRing, earL, earR,
      walk: 0, t: 0, squash: 0, attackT: -1, attackKind: 'slash', gatherT: -1,
      subWeapons: [], weaponMesh: null
    };
    /* 카툰 외곽선 (큰 파츠만) */
    NH.Parts.addOutline(bodyG, 0.22, 1.07);
    NH.Parts.addOutline(legL, 0.12, 1.08);
    NH.Parts.addOutline(legR, 0.12, 1.08);
    const mats = NH.Parts.collectMats(root);

    return {
      rig, mats,
      setWeapon(famId, gradeId, level, animate){
        if (rig.weaponMesh){ socket.remove(rig.weaponMesh); }
        const w = NH.Cat.buildWeapon(famId, gradeId, level, 1.55);
        NH.Parts.addOutline(w, 0.1, 1.06);
        w.rotation.set(0.12, 0.75, 0);
        w.position.y = 0.12;
        w.userData.scaleBase = w.scale.x;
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
          const mesh = NH.Cat.buildWeapon(inst.baseId, inst.grade, inst.level, 0.62);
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
        legL.position.y = 0.42 + Math.max(0, Math.sin(rig.walk)) * 0.04 * sp;
        legR.position.y = 0.42 + Math.max(0, -Math.sin(rig.walk)) * 0.04 * sp;
        /* 팔 스윙 */
        let armSwing = -Math.sin(rig.walk) * 0.55 * sp;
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
          armR.rotation.z = -0.28 - Math.sin(k * Math.PI) * 0.5;
          bodyG.rotation.y = Math.sin(k * Math.PI) * 0.28;
          if (k >= 1){ rig.attackT = -1; bodyG.rotation.y = 0; armR.rotation.z = -0.28; }
        }
        if (rig.gatherT >= 0){
          rig.gatherT += dt / 0.5;
          const k = Math.min(1, rig.gatherT);
          const ang = k < 0.45 ? -2.0 * (k / 0.45) : -2.0 + 2.6 * ((k - 0.45) / 0.55);
          armR.rotation.x = ang;
          armR.rotation.z = -0.28 - Math.sin(k * Math.PI) * 0.35;
          bodyG.rotation.y = -Math.sin(k * Math.PI) * 0.2;
          if (k >= 1){ rig.gatherT = -1; bodyG.rotation.y = 0; armR.rotation.z = -0.28; }
        }
        /* 귀 */
        earL.rotation.z = 0.24 + Math.sin(rig.t * 3.1) * 0.05;
        earR.rotation.z = -0.24 - Math.sin(rig.t * 3.4) * 0.05;
        /* 꼬리 */
        tailSegs.forEach((seg, i) => {
          seg.rotation.x = 0.12 + Math.sin(rig.t * 3 + i * 0.7) * 0.12;
          seg.rotation.z = Math.sin(rig.t * 2.4 + i * 0.9) * 0.16;
        });
        /* 망토 흔들림 */
        const pos = cape.geometry.attributes.position;
        const arr = pos.array;
        for (let i = 0; i < arr.length; i += 3){
          const bx = capeBase[i], by = capeBase[i + 1];
          const fall = (0.39 - by) / 0.78;
          arr[i + 2] = Math.sin(rig.t * 6 + bx * 6 + by * 3) * 0.07 * (0.3 + fall) + fall * 0.1 + sp * 0.1 * fall;
        }
        pos.needsUpdate = true;
        /* 서브 무기 궤도 + 돌진 후 복귀 */
        const n = rig.subWeapons.length;
        rig.subWeapons.forEach((s, i) => {
          const ang = rig.t * 0.85 + (i / Math.max(1, n)) * Math.PI * 2;
          const r = 1.18;
          const lunge = s.lunge;
          const dirA = s.dir || 0;
          s.mesh.position.set(
            Math.cos(ang) * r + Math.cos(dirA) * lunge * 1.5,
            Math.sin(rig.t * 2 + i) * 0.07 + Math.sin(dirA) * 0.1,
            Math.sin(ang) * r * 0.42 + Math.sin(dirA) * lunge * 0.6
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
          const lvS = 1 + (0 + (w.userData.baseScale || 1)) * 0;
          w.scale.setScalar(s * (w.userData.scaleBase || 1));
          if (k >= 1){ w.userData.popT = null; w.scale.setScalar(w.userData.scaleBase || 1); }
        }
        /* 사거리 링 */
        rangeRing.material.opacity = 0.2 + Math.sin(rig.t * 2.6) * 0.04;
      },
      attack(kind){
        rig.attackT = 0; rig.attackKind = kind || 'slash';
      },
      gather(){ rig.gatherT = 0; },
      squash(v){ rig.squash = v; },
      setRangeRadius(r){
        rig.rangeRing.scale.setScalar(r);
      },
      setVisible(v){ root.visible = v; }
    };
  }
};
