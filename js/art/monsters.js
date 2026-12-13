/* ============================================================
 * 냥이 무쌍 · 몬스터 3D 모델 (점토 피규어 스타일)
 * 슬라임 = 젤리 물방울(Lathe) + 코어 / 고블린 = 투구·몽둥이·방패 / 멧돼지 = 갈기·엄니
 * ============================================================ */
window.NH = window.NH || {};

NH.Monsters = {
  build(kind, color, scale, opts){
    const OPT = opts || {};
    const C = color || '#7fe0a8';
    const root = new THREE.Group();
    const bodyMat = NH.Parts.clay(C, { roughness: 0.6, metalness: 0.05 });
    const darkMat = NH.Parts.clay('#2b2440', { roughness: 0.7 });
    const eyeMat = NH.Parts.clay('#ffffff', { roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.25 });
    const pupilMat = NH.Parts.clay('#1a1428', { roughness: 0.3 });
    const accentMat = NH.Parts.clay('#ff8fb8', { roughness: 0.55 });
    const goldMat = NH.Parts.clay('#ffcf5c', { roughness: 0.4, metalness: 0.35 });
    const boneMat = NH.Parts.clay('#fff4d8', { roughness: 0.5 });
    const parts = {};

    function eyes(parent, y, z, spread, size, glowCol){
      for (const s of [-1, 1]){
        const e = NH.Parts.sph(size, eyeMat, 10);
        e.position.set(s * spread, y, z);
        e.scale.set(1, 1.15, 0.6);
        parent.add(e);
        const p = NH.Parts.sph(size * 0.52, pupilMat, 8);
        p.position.set(s * spread, y, z + size * 0.45);
        parent.add(p);
        if (glowCol){
          const g = NH.Parts.glowSprite(glowCol, size * 4.2, 0.8);
          g.position.set(s * spread, y, z + size * 0.2);
          parent.add(g);
        }
      }
    }

    if (kind === 'slime'){
      /* ---- 물방울 젤리 슬라임 ---- */
      const g = new THREE.Group();
      const jellyMat = NH.Parts.clay(C, { transparent: true, opacity: 0.85, roughness: 0.22, metalness: 0.0, emissive: C, emissiveIntensity: 0.14 });
      const profile = [
        [0.02, 0.0], [0.3, 0.0], [0.46, 0.05], [0.54, 0.16], [0.55, 0.3],
        [0.5, 0.45], [0.4, 0.6], [0.28, 0.73], [0.15, 0.83], [0.03, 0.88]
      ];
      const body = NH.Parts.lathe(profile, jellyMat, 20);
      body.position.y = 0.02;
      body.userData.noOutline = true;
      g.add(body);
      /* 비치는 코어 */
      const coreMat = NH.Parts.clay('#ffe066', { emissive: '#ffcf5c', emissiveIntensity: 1.3, roughness: 0.3 });
      const core = NH.Parts.sph(0.17, coreMat, 14);
      core.position.set(0, 0.3, 0.04);
      core.userData.noOutline = true;
      g.add(core);
      const coreGlow = NH.Parts.glowSprite('#ffe066', 1.3, 0.45);
      coreGlow.position.copy(core.position);
      g.add(coreGlow);
      /* 젤리 하이라이트 */
      const shine = NH.Parts.sph(0.3, NH.Parts.clay('#ffffff', { transparent: true, opacity: 0.22, roughness: 0.15 }), 12);
      shine.position.set(-0.2, 0.55, 0.24); shine.scale.set(1, 0.55, 0.35);
      shine.userData.noOutline = true;
      g.add(shine);
      /* 얼굴 */
      eyes(g, 0.5, 0.34, 0.17, 0.085);
      for (const s of [-1, 1]){
        const brow = NH.Parts.box(0.17, 0.05, 0.05, darkMat);
        brow.position.set(s * 0.17, 0.62, 0.3);
        brow.rotation.z = s * 0.42;
        g.add(brow);
      }
      const mouth = NH.Parts.sph(0.075, darkMat, 8);
      mouth.position.set(0, 0.36, 0.4); mouth.scale.set(1.5, 0.75, 0.4);
      g.add(mouth);
      for (const s of [-1, 1]){
        const tooth = NH.Parts.cone(0.03, 0.07, boneMat, 4);
        tooth.position.set(s * 0.07, 0.385, 0.42);
        tooth.rotation.x = Math.PI;
        g.add(tooth);
      }
      /* 머리 위 뾰족한 뿔/나뭇잎 */
      const horn = new THREE.Group();
      horn.position.set(0.03, 0.86, -0.02);
      if (Math.random() < 0.5){
        const c = NH.Parts.cone(0.08, 0.24, NH.Parts.clay('#ffe9a8', { roughness: 0.5 }), 6);
        c.position.y = 0.1; horn.add(c);
        const c2 = NH.Parts.cone(0.05, 0.14, NH.Parts.clay('#ffd166', { roughness: 0.5 }), 5);
        c2.position.set(0.1, 0.06, 0); c2.rotation.z = -0.5; horn.add(c2);
      } else {
        const leaf = NH.Parts.cone(0.11, 0.26, NH.Parts.clay('#63c98a', { roughness: 0.7 }), 5);
        leaf.position.y = 0.1; leaf.scale.set(0.6, 1, 1); leaf.rotation.z = 0.25;
        horn.add(leaf);
        const stem = NH.Parts.cyl(0.02, 0.025, 0.1, NH.Parts.clay('#4f9b62', { roughness: 0.8 }), 5);
        stem.position.y = -0.02; horn.add(stem);
      }
      g.add(horn);
      parts.horn = horn;
      parts.core = core;
      parts.bodyMesh = body;
      /* 옆으로 흘러내린 젤리 방울 */
      for (const s of [-1, 1]){
        const drip = NH.Parts.sph(0.1, jellyMat, 8);
        drip.position.set(s * 0.4, 0.14, 0.2);
        drip.scale.set(1, 1.5, 1);
        drip.userData.noOutline = true;
        g.add(drip);
      }
      root.add(g);
      parts.body = g;
    } else if (kind === 'goblin'){
      /* ---- 투구 + 몽둥이 + 방패 고블린 ---- */
      const g = new THREE.Group();
      const skin = bodyMat;
      const leather = NH.Parts.clay('#5b4630', { roughness: 0.88 });
      const iron = NH.Parts.clay('#7c8296', { roughness: 0.45, metalness: 0.5 });
      const wood = NH.Parts.clay('#8a5a34', { roughness: 0.85 });

      /* 몸통 (앞으로 굽은 자세) */
      const torso = NH.Parts.capsule(0.3, 0.24, skin, 14);
      torso.position.y = 0.66; torso.rotation.x = 0.22;
      g.add(torso);
      const loin = NH.Parts.cyl(0.3, 0.34, 0.22, leather, 12);
      loin.position.y = 0.42; g.add(loin);
      /* 머리 */
      const head = NH.Parts.sph(0.33, skin, 16);
      head.position.set(0, 1.08, 0.03); head.scale.set(1.08, 0.95, 0.98);
      g.add(head);
      /* 뾰족한 귀 */
      for (const s of [-1, 1]){
        const ear = NH.Parts.cone(0.12, 0.4, skin, 6);
        ear.position.set(s * 0.34, 1.18, -0.02);
        ear.rotation.z = s * 1.15; ear.rotation.x = -0.15;
        g.add(ear);
      }
      /* 투구 */
      const helm = NH.Parts.sph(0.34, iron, 14);
      helm.position.set(0, 1.19, -0.01); helm.scale.set(1.06, 0.72, 1.04);
      g.add(helm);
      const helmBrim = NH.Parts.cyl(0.37, 0.4, 0.08, NH.Parts.clay('#5c6276', { roughness: 0.5, metalness: 0.5 }), 14);
      helmBrim.position.set(0, 1.1, -0.01); g.add(helmBrim);
      const noseGuard = NH.Parts.box(0.07, 0.26, 0.06, iron);
      noseGuard.position.set(0, 0.97, 0.33); g.add(noseGuard);
      const spike = NH.Parts.cone(0.06, 0.2, goldMat, 5);
      spike.position.set(0, 1.48, -0.02); g.add(spike);
      /* 얼굴 */
      eyes(g, 1.06, 0.29, 0.145, 0.078, '#ffd6a0');
      for (const s of [-1, 1]){
        const brow = NH.Parts.box(0.18, 0.05, 0.06, darkMat);
        brow.position.set(s * 0.15, 1.15, 0.29);
        brow.rotation.z = s * 0.5;
        g.add(brow);
      }
      const nose = NH.Parts.cone(0.07, 0.22, skin, 5);
      nose.position.set(0, 1.0, 0.36); nose.rotation.x = 1.35; g.add(nose);
      const mouth = NH.Parts.box(0.2, 0.06, 0.05, darkMat);
      mouth.position.set(0, 0.92, 0.31); g.add(mouth);
      for (const s of [-1, 1]){
        const tusk = NH.Parts.cone(0.028, 0.09, boneMat, 4);
        tusk.position.set(s * 0.08, 0.89, 0.33); g.add(tusk);
      }
      /* 팔 */
      const armR = new THREE.Group(); armR.position.set(0.32, 0.82, 0.04);
      const armRm = NH.Parts.capsule(0.09, 0.22, skin, 10); armRm.position.y = -0.14; armR.add(armRm);
      const pawR = NH.Parts.sph(0.12, skin, 10); pawR.position.y = -0.3; armR.add(pawR);
      armR.rotation.z = -0.3; g.add(armR);
      const armL = new THREE.Group(); armL.position.set(-0.32, 0.82, 0.04);
      const armLm = NH.Parts.capsule(0.09, 0.22, skin, 10); armLm.position.y = -0.14; armL.add(armLm);
      armL.rotation.z = 0.45; g.add(armL);
      /* 몽둥이 (오른손) */
      const clubG = new THREE.Group();
      clubG.position.set(0.06, -0.32, 0.06); clubG.rotation.set(0.2, 0, -0.35);
      const handle = NH.Parts.cyl(0.045, 0.06, 0.62, wood, 6); handle.position.y = 0.18; clubG.add(handle);
      const knob = NH.Parts.ico(0.15, NH.Parts.clay('#6b4620', { roughness: 0.9 }), 0); knob.position.y = 0.52; clubG.add(knob);
      for (let i = 0; i < 4; i++){
        const sp = NH.Parts.cone(0.04, 0.12, iron, 4);
        const a = (i / 4) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.13, 0.52, Math.sin(a) * 0.13);
        sp.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
        clubG.add(sp);
      }
      armR.add(clubG);
      parts.club = clubG;
      /* 방패 (왼손) */
      const shield = new THREE.Group();
      shield.position.set(-0.14, -0.2, 0.16); shield.rotation.set(0.1, 0.5, 0.1);
      const sh = NH.Parts.cyl(0.28, 0.28, 0.07, wood, 10);
      sh.rotation.x = Math.PI / 2; shield.add(sh);
      const shRim = NH.Parts.torus(0.28, 0.035, iron, 12); shield.add(shRim);
      const shBoss = NH.Parts.sph(0.09, iron, 8); shBoss.position.z = 0.06; shield.add(shBoss);
      armL.add(shield);
      /* 다리 */
      for (const s of [-1, 1]){
        const leg = NH.Parts.capsule(0.1, 0.14, skin, 8);
        leg.position.set(s * 0.16, 0.2, 0); g.add(leg);
        const foot = NH.Parts.capsule(0.1, 0.05, leather, 8);
        foot.position.set(s * 0.16, 0.06, 0.06); foot.rotation.x = Math.PI / 2; g.add(foot);
      }
      /* ---- 8차: 엘리트 고블린 대장 (어깨 견갑 · 큰 뿔 · 망토) ---- */
      if (OPT.elite){
        for (const sd of [-1, 1]){
          const pauldron = NH.Parts.sph(0.19, iron, 14);
          pauldron.position.set(sd * 0.34, 1.02, 0.02);
          pauldron.scale.set(1.05, 0.72, 1.05);
          g.add(pauldron);
          const rim = NH.Parts.torus(0.18, 0.028, goldMat, 16);
          rim.position.set(sd * 0.34, 0.95, 0.02);
          rim.rotation.x = Math.PI / 2;
          rim.scale.set(1, 1, 0.8);
          g.add(rim);
          /* 큰 뿔 (위로 굽은 두 갈래) */
          const hornA = NH.Parts.cone(0.085, 0.42, boneMat, 8);
          hornA.position.set(sd * 0.36, 1.3, -0.02);
          hornA.rotation.z = sd * 0.85;
          hornA.rotation.x = -0.15;
          g.add(hornA);
          const hornB = NH.Parts.cone(0.05, 0.24, boneMat, 6);
          hornB.position.set(sd * 0.5, 1.42, 0.02);
          hornB.rotation.z = sd * 1.15;
          g.add(hornB);
        }
        /* 망토 */
        const capeGeo = new THREE.PlaneGeometry(0.86, 0.72, 8, 8);
        const cp = capeGeo.attributes.position;
        for (let i = 0; i < cp.count; i++){
          const y = cp.getY(i), x = cp.getX(i);
          cp.setZ(i, Math.sin(x * 3.4) * 0.05 + Math.max(0, -y) * 0.06);
        }
        cp.needsUpdate = true;
        capeGeo.computeVertexNormals();
        const cape = new THREE.Mesh(capeGeo, NH.Parts.clay('#7C1D3A', { roughness: 0.85, side: THREE.DoubleSide }));
        cape.position.set(0, 0.78, -0.26);
        cape.rotation.x = 0.18;
        cape.userData.noOutline = true;
        g.add(cape);
        parts.cape = cape;
        /* 투구 왕관 장식 */
        const crest = NH.Parts.torus(0.2, 0.03, goldMat, 16);
        crest.position.set(0, 1.34, -0.02);
        crest.rotation.x = Math.PI / 2;
        crest.scale.set(1, 1, 0.7);
        g.add(crest);
      }
      root.add(g);
      parts.body = g;
      parts.armR = armR;
      parts.armL = armL;
    } else if (kind === 'wolf'){
      /* ---- 8차: 신규 사족 보행 그림 늑대 ---- */
      const g = new THREE.Group();
      const fur = bodyMat;
      const dark = NH.Parts.clay('#4B5468', { roughness: 0.8 });
      const body = NH.Parts.capsule(0.26, 0.52, fur, 14);
      body.rotation.z = Math.PI / 2;
      body.position.set(0, 0.62, 0);
      g.add(body);
      const chest = NH.Parts.sph(0.28, fur, 14);
      chest.position.set(0, 0.64, 0.3);
      chest.scale.set(1, 0.95, 0.9);
      g.add(chest);
      const head = NH.Parts.sph(0.24, fur, 16);
      head.position.set(0, 0.76, 0.6);
      head.scale.set(1, 0.92, 1.05);
      g.add(head);
      const snout = NH.Parts.capsule(0.11, 0.12, fur, 10);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, 0.7, 0.82);
      g.add(snout);
      const noseTip = NH.Parts.sph(0.05, dark, 8);
      noseTip.position.set(0, 0.72, 0.95);
      g.add(noseTip);
      for (const sd of [-1, 1]){
        const ear = NH.Parts.cone(0.09, 0.22, fur, 6);
        ear.position.set(sd * 0.14, 0.96, 0.52);
        ear.rotation.z = sd * 0.22;
        ear.rotation.x = -0.15;
        g.add(ear);
        const eye = NH.Parts.sph(0.045, NH.Parts.clay('#FFE066', { emissive: '#FFB000', emissiveIntensity: 1.1, roughness: 0.3 }), 8);
        eye.position.set(sd * 0.11, 0.8, 0.78);
        g.add(eye);
        for (const f of [0.28, -0.28]){
          const leg = NH.Parts.capsule(0.075, 0.2, dark, 8);
          leg.position.set(sd * 0.2, 0.28, f);
          g.add(leg);
          const paw = NH.Parts.sph(0.08, dark, 8);
          paw.position.set(sd * 0.2, 0.08, f + 0.05);
          paw.scale.set(1, 0.6, 1.3);
          g.add(paw);
        }
      }
      /* 꼬리 */
      const tail = NH.Parts.cone(0.1, 0.5, fur, 8);
      tail.position.set(0, 0.8, -0.42);
      tail.rotation.x = 2.2;
      g.add(tail);
      /* 갈기 */
      for (let i = 0; i < 4; i++){
        const spike = NH.Parts.cone(0.06, 0.16, dark, 4);
        spike.position.set(0, 0.86 - i * 0.02, 0.36 - i * 0.18);
        spike.rotation.x = -0.4;
        g.add(spike);
      }
      root.add(g);
      parts.body = g;
      parts.head = head;
      parts.tail = tail;
    } else if (kind === 'goblin_thrower'){
      /* ---- 8차: 투척 고블린 (돌멩이 주머니 + 어깨 끈) ---- */
      const g = new THREE.Group();
      const skin = bodyMat;
      const leather = NH.Parts.clay('#6B4A2A', { roughness: 0.86 });
      const torso = NH.Parts.capsule(0.27, 0.22, skin, 14);
      torso.position.y = 0.62;
      g.add(torso);
      const loin = NH.Parts.cyl(0.27, 0.31, 0.2, leather, 12);
      loin.position.y = 0.4;
      g.add(loin);
      const head = NH.Parts.sph(0.3, skin, 16);
      head.position.set(0, 1.0, 0.02);
      head.scale.set(1.06, 0.94, 0.98);
      g.add(head);
      for (const sd of [-1, 1]){
        const ear = NH.Parts.cone(0.11, 0.34, skin, 6);
        ear.position.set(sd * 0.3, 1.1, -0.02);
        ear.rotation.z = sd * 1.1;
        g.add(ear);
        const eye = NH.Parts.sph(0.06, NH.Parts.clay('#FFFFFF', { roughness: 0.3 }), 8);
        eye.position.set(sd * 0.12, 1.02, 0.27);
        g.add(eye);
        const pupil = NH.Parts.sph(0.03, NH.Parts.clay('#231A33'), 6);
        pupil.position.set(sd * 0.12, 1.02, 0.3);
        g.add(pupil);
      }
      const nose = NH.Parts.cone(0.06, 0.16, skin, 5);
      nose.position.set(0, 0.96, 0.3);
      nose.rotation.x = 1.4;
      g.add(nose);
      const band = NH.Parts.torus(0.3, 0.03, leather, 16);
      band.position.set(0, 1.06, 0);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1, 1, 0.5);
      g.add(band);
      /* 어깨 끈 + 돌 주머니 */
      const strap = NH.Parts.box(0.09, 0.62, 0.06, leather);
      strap.position.set(-0.1, 0.72, 0.2);
      strap.rotation.z = 0.42;
      g.add(strap);
      const pouch = NH.Parts.sph(0.16, leather, 12);
      pouch.position.set(0.26, 0.44, -0.14);
      pouch.scale.set(1, 0.9, 0.8);
      g.add(pouch);
      for (let i = 0; i < 3; i++){
        const rock = NH.Parts.ico(0.055, NH.Parts.clay('#8A94A6', { roughness: 0.9 }), 0);
        rock.position.set(0.24 + (i % 2) * 0.06, 0.52 + i * 0.03, -0.1);
        g.add(rock);
      }
      /* 던지는 손 */
      const armR = new THREE.Group();
      armR.position.set(0.3, 0.78, 0.04);
      const armm = NH.Parts.capsule(0.08, 0.2, skin, 10);
      armm.position.y = -0.12;
      armR.add(armm);
      const hand = NH.Parts.sph(0.1, skin, 10);
      hand.position.y = -0.26;
      armR.add(hand);
      const stone = NH.Parts.ico(0.07, NH.Parts.clay('#8A94A6', { roughness: 0.9 }), 0);
      stone.position.set(0, -0.32, 0.04);
      armR.add(stone);
      armR.rotation.z = -0.6;
      g.add(armR);
      for (const sd of [-1, 1]){
        const leg = NH.Parts.capsule(0.09, 0.12, skin, 8);
        leg.position.set(sd * 0.14, 0.18, 0);
        g.add(leg);
        const foot = NH.Parts.capsule(0.09, 0.04, leather, 8);
        foot.position.set(sd * 0.14, 0.05, 0.05);
        foot.rotation.x = Math.PI / 2;
        g.add(foot);
      }
      root.add(g);
      parts.body = g;
      parts.armR = armR;
    } else if (kind === 'boar'){
      const g = new THREE.Group();
      const hide = NH.Parts.clay('#8a6478', { roughness: 0.8 });
      const b = NH.Parts.capsule(0.38, 0.42, hide, 14);
      b.rotation.z = Math.PI / 2; b.position.y = 0.66;
      g.add(b);
      const head = NH.Parts.sph(0.31, hide, 14);
      head.position.set(0, 0.68, 0.58); g.add(head);
      const snout = NH.Parts.sph(0.15, accentMat, 10);
      snout.position.set(0, 0.62, 0.86); snout.scale.set(1, 0.8, 1.2); g.add(snout);
      /* 갈기 (등 위 뾰족한 털) */
      for (let i = 0; i < 5; i++){
        const sp = NH.Parts.cone(0.07, 0.26 - i * 0.02, darkMat, 4);
        sp.position.set(0, 0.98 - i * 0.02, 0.3 - i * 0.18);
        sp.rotation.x = -0.5; g.add(sp);
      }
      for (const s of [-1, 1]){
        const tusk = NH.Parts.cone(0.055, 0.24, boneMat, 5);
        tusk.position.set(s * 0.15, 0.55, 0.86); tusk.rotation.x = -0.5; tusk.rotation.z = s * 0.35; g.add(tusk);
        const ear = NH.Parts.cone(0.1, 0.18, hide, 5);
        ear.position.set(s * 0.22, 0.88, 0.5); ear.rotation.z = s * 0.6; g.add(ear);
      }
      eyes(g, 0.74, 0.78, 0.14, 0.062, '#ffb0c8');
      for (const s of [-1, 1]){
        for (const f of [0.3, -0.3]){
          const leg = NH.Parts.capsule(0.09, 0.16, darkMat, 8);
          leg.position.set(s * 0.23, 0.24, f); g.add(leg);
        }
      }
      root.add(g);
      parts.body = g;
    } else if (kind === 'spore'){
      /* ---- 8차: 둥근 갓 처마 + 통통한 두 다리 포자 버섯 ---- */
      const g = new THREE.Group();
      const CAP = C;
      const stemMat = NH.Parts.clay('#FFF1E0', { roughness: 0.72 });
      const capMat = NH.Parts.clay(CAP, { roughness: 0.55 });
      const capDark = NH.Parts.clay('#3E9E8C', { roughness: 0.6 });
      const gillMat = NH.Parts.clay('#E7CCFF', { roughness: 0.78 });
      /* 두 다리 */
      for (const sd of [-1, 1]){
        const leg = NH.Parts.capsule(0.1, 0.12, stemMat, 10);
        leg.position.set(sd * 0.16, 0.2, 0.01);
        leg.scale.set(1, 1.1, 1);
        g.add(leg);
        const foot = NH.Parts.sph(0.12, NH.Parts.clay('#F3E0CB', { roughness: 0.7 }), 12);
        foot.position.set(sd * 0.17, 0.055, 0.06);
        foot.scale.set(1, 0.55, 1.25);
        g.add(foot);
      }
      /* 짧은 줄기 몸통 */
      const stem = NH.Parts.lathe([[0.02, 0], [0.2, 0.02], [0.24, 0.14], [0.23, 0.3], [0.2, 0.42], [0.17, 0.5]], stemMat, 18);
      g.add(stem);
      /* 갓 아래 아가미 (살짝 들어간 밝은 판) */
      const gills = NH.Parts.cyl(0.44, 0.3, 0.07, gillMat, 22);
      gills.position.y = 0.5;
      g.add(gills);
      /* 둥근 갓 + 처마(플레어) */
      const cap = NH.Parts.sph(0.5, capMat, 24);
      cap.scale.set(1.12, 0.62, 1.12);
      cap.position.y = 0.72;
      g.add(cap);
      const capLow = NH.Parts.sph(0.5, capDark, 22);
      capLow.scale.set(1.14, 0.2, 1.14);
      capLow.position.y = 0.6;
      g.add(capLow);
      const eave = NH.Parts.torus(0.47, 0.075, capMat, 26);
      eave.rotation.x = Math.PI / 2;
      eave.position.y = 0.585;
      eave.scale.set(1.05, 1.05, 1);
      g.add(eave);
      /* 갓 무늬 */
      for (let i = 0; i < 7; i++){
        const a = (i / 7) * Math.PI * 2 + 0.4;
        const r = 0.18 + (i % 3) * 0.1;
        const sp = NH.Parts.sph(0.075 - (i % 2) * 0.015, NH.Parts.clay('#EFFFF6', { roughness: 0.6, emissive: '#9DFFD8', emissiveIntensity: 0.25 }), 10);
        sp.position.set(Math.cos(a) * r, 0.86 - r * 0.28, Math.sin(a) * r);
        sp.scale.set(1, 0.45, 1);
        g.add(sp);
      }
      /* 얼굴 */
      for (const sd of [-1, 1]){
        const eye = NH.Parts.sph(0.072, NH.Parts.clay('#FFFFFF', { roughness: 0.3 }), 10);
        eye.position.set(sd * 0.11, 0.36, 0.19);
        eye.scale.set(1, 1.15, 0.7);
        g.add(eye);
        const pupil = NH.Parts.sph(0.038, NH.Parts.clay('#231A33', { roughness: 0.3 }), 8);
        pupil.position.set(sd * 0.11, 0.36, 0.235);
        g.add(pupil);
        const hi = NH.Parts.sph(0.016, NH.Parts.clay('#FFFFFF', { roughness: 0.2 }), 6);
        hi.position.set(sd * 0.095, 0.39, 0.255);
        g.add(hi);
        const blush = NH.Parts.sph(0.035, NH.Parts.clay('#FFB3C8', { transparent: true, opacity: 0.6 }), 8);
        blush.position.set(sd * 0.18, 0.3, 0.16);
        blush.scale.set(1, 0.6, 0.3);
        g.add(blush);
      }
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: '#5A4A6B' }));
      mouth.position.set(0, 0.29, 0.225);
      mouth.rotation.z = Math.PI;
      g.add(mouth);
      /* 가느다란 팔 */
      for (const sd of [-1, 1]){
        const arm = NH.Parts.capsule(0.045, 0.12, stemMat, 8);
        arm.position.set(sd * 0.27, 0.34, 0.02);
        arm.rotation.z = sd * 0.5;
        g.add(arm);
      }
      root.add(g);
      parts.body = g;
      parts.cap = cap;
      parts.eave = eave;
    } else if (kind === 'bogcat' || kind === 'starcat'){
      const g = new THREE.Group();
      const isStar = kind === 'starcat';
      const b = NH.Parts.capsule(0.26, 0.3, bodyMat, 14);
      b.position.y = 0.58; g.add(b);
      const head = NH.Parts.sph(0.3, bodyMat, 16);
      head.position.y = 1.02; g.add(head);
      for (const s of [-1, 1]){
        const ear = NH.Parts.cone(0.12, 0.26, bodyMat, 8);
        ear.position.set(s * 0.18, 1.26, 0); ear.rotation.z = s * 0.25; g.add(ear);
      }
      eyes(g, 1.05, 0.26, 0.12, 0.075, isStar ? '#7df9ff' : '#a8f0e0');
      const mouth = NH.Parts.sph(0.05, darkMat, 6); mouth.position.set(0, 0.92, 0.29); g.add(mouth);
      const tail = NH.Parts.capsule(0.06, 0.34, bodyMat, 8);
      tail.position.set(0, 0.62, -0.34); tail.rotation.x = -0.9; g.add(tail);
      for (const s of [-1, 1]){
        const leg = NH.Parts.capsule(0.08, 0.12, bodyMat, 8);
        leg.position.set(s * 0.14, 0.18, 0.02); g.add(leg);
      }
      if (isStar){
        for (let i = 0; i < 4; i++){
          const st = NH.Parts.star(0.07, NH.Parts.clay('#7df9ff', { emissive: '#7df9ff', emissiveIntensity: 1, roughness: 0.3 }), 0.02);
          const a = (i / 4) * Math.PI * 2;
          st.position.set(Math.cos(a) * 0.5, 0.9 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.5);
          g.add(st);
        }
      }
      root.add(g);
      parts.body = g;
      parts.head = head;
    } else if (kind === 'wraith'){
      /* ---- 8차: 물결 망토 꼬리 회색 유령 ---- */
      const g = new THREE.Group();
      const ROBE = C || '#9AA4B8';
      const robeMat = NH.Parts.clay(ROBE, { roughness: 0.72, transparent: true, opacity: 0.94 });
      const robeDark = NH.Parts.clay('#5B6478', { roughness: 0.75 });
      const hoodMat = NH.Parts.clay('#B9C2D2', { roughness: 0.7 });
      /* 물결 꼬리: 라테 프로파일 + 밑단 정점 흔들림 */
      const profile = [
        [0.05, 0.02], [0.34, 0.04], [0.46, 0.22], [0.44, 0.5],
        [0.38, 0.78], [0.3, 1.0], [0.22, 1.12]
      ];
      const bodyGeo = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), 24);
      {
        const pos = bodyGeo.attributes.position;
        for (let i = 0; i < pos.count; i++){
          const y = pos.getY(i), x = pos.getX(i), z = pos.getZ(i);
          if (y < 0.34){
            const a = Math.atan2(z, x);
            const wave = Math.sin(a * 4 + 0.6) * 0.09 + Math.sin(a * 7) * 0.035;
            const k = 1 - Math.max(0, y) / 0.34;
            pos.setY(i, y + wave * k + 0.06 * k);
            pos.setX(i, x + Math.sin(a * 3) * 0.03 * k);
            pos.setZ(i, z + Math.cos(a * 3) * 0.03 * k);
          }
        }
        pos.needsUpdate = true;
        bodyGeo.computeVertexNormals();
      }
      const robe = new THREE.Mesh(bodyGeo, robeMat);
      robe.castShadow = true;
      g.add(robe);
      /* 후드 */
      const hood = NH.Parts.sph(0.33, hoodMat, 18);
      hood.position.y = 1.16;
      hood.scale.set(1.02, 1.1, 1.0);
      g.add(hood);
      const hoodTip = NH.Parts.cone(0.14, 0.34, hoodMat, 10);
      hoodTip.position.set(0, 1.44, -0.06);
      hoodTip.rotation.x = -0.35;
      g.add(hoodTip);
      /* 얼굴 그림자 */
      const face = NH.Parts.sph(0.24, NH.Parts.clay('#1B1E2A', { roughness: 0.9 }), 14);
      face.position.set(0, 1.13, 0.12);
      face.scale.set(1, 1, 0.62);
      g.add(face);
      /* 발광 눈 */
      for (const sd of [-1, 1]){
        const eye = NH.Parts.sph(0.055, NH.Parts.clay('#C8B6FF', { emissive: '#8B72FF', emissiveIntensity: 1.5, roughness: 0.3 }), 10);
        eye.position.set(sd * 0.09, 1.16, 0.26);
        eye.scale.set(0.9, 1.2, 0.7);
        g.add(eye);
        const glow = NH.Parts.glowSprite('#B6A4FF', 0.5, 0.7);
        glow.position.set(sd * 0.09, 1.16, 0.3);
        g.add(glow);
      }
      /* 소매 + 손톱 */
      for (const sd of [-1, 1]){
        const sleeve = NH.Parts.cone(0.16, 0.42, robeMat, 10);
        sleeve.position.set(sd * 0.33, 0.86, 0.1);
        sleeve.rotation.set(0.2, 0, sd * 0.62);
        g.add(sleeve);
        for (let i = 0; i < 3; i++){
          const claw = NH.Parts.cone(0.028, 0.13, NH.Parts.clay('#E8E2FF', { roughness: 0.4 }), 5);
          claw.position.set(sd * 0.46, 0.66 - i * 0.05, 0.2 + i * 0.04);
          claw.rotation.z = sd * 0.2;
          claw.rotation.x = 0.5;
          g.add(claw);
        }
      }
      /* 망토 밑단 장식 */
      for (let i = 0; i < 5; i++){
        const a = (i / 5) * Math.PI * 2;
        const tag = NH.Parts.sph(0.05, robeDark, 8);
        tag.position.set(Math.cos(a) * 0.36, 0.24, Math.sin(a) * 0.36);
        tag.scale.set(1, 1.4, 1);
        g.add(tag);
      }
      root.add(g);
      parts.body = g;
      parts.hood = hood;
      parts.robe = robe;
    }
    /* ---------- 보스 ---------- */
    if (kind === 'bossSlime'){
      root.clear();
      const g = new THREE.Group();
      const jellyMat = NH.Parts.clay(C, { transparent: true, opacity: 0.86, roughness: 0.22, emissive: C, emissiveIntensity: 0.16 });
      const profile = [
        [0.04, 0.0], [0.62, 0.0], [0.98, 0.1], [1.15, 0.34], [1.16, 0.64],
        [1.04, 0.96], [0.84, 1.28], [0.58, 1.56], [0.3, 1.76], [0.06, 1.86]
      ];
      const body = NH.Parts.lathe(profile, jellyMat, 24);
      g.add(body);
      body.userData.noOutline = true;
      const core = NH.Parts.sph(0.36, NH.Parts.clay('#ffe066', { emissive: '#ffcf5c', emissiveIntensity: 1.4, roughness: 0.3 }), 16);
      core.position.set(0, 0.62, 0.08); g.add(core);
      const coreGlow = NH.Parts.glowSprite('#ffe066', 3.0, 0.5); coreGlow.position.copy(core.position); g.add(coreGlow);
      eyes(g, 1.0, 0.72, 0.3, 0.17, '#c9ffe6');
      for (const s of [-1, 1]){
        const brow = NH.Parts.box(0.34, 0.09, 0.09, darkMat);
        brow.position.set(s * 0.3, 1.22, 0.68); brow.rotation.z = s * 0.4; g.add(brow);
      }
      const mouth = NH.Parts.sph(0.2, darkMat, 10);
      mouth.position.set(0, 0.74, 0.95); mouth.scale.set(1.5, 0.8, 0.4); g.add(mouth);
      for (const s of [-1, 1]){
        const tooth = NH.Parts.cone(0.06, 0.16, boneMat, 4);
        tooth.position.set(s * 0.14, 0.8, 1.0); tooth.rotation.x = Math.PI; g.add(tooth);
      }
      const crown = new THREE.Group(); crown.position.y = 1.92;
      const band = NH.Parts.cyl(0.38, 0.4, 0.16, goldMat, 14); crown.add(band);
      for (let i = 0; i < 5; i++){
        const sp = NH.Parts.cone(0.09, 0.3, goldMat, 6);
        const a = (i / 5) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.32, 0.2, Math.sin(a) * 0.32); crown.add(sp);
      }
      g.add(crown);
      parts.crown = crown;
      root.add(g);
      parts.body = g;
    } else if (kind === 'bossMushroom'){
      root.clear();
      const g = new THREE.Group();
      const stem = NH.Parts.capsule(0.55, 0.7, NH.Parts.clay('#ffe9d6', { roughness: 0.72 }), 16);
      stem.position.y = 1.05; g.add(stem);
      const cap = NH.Parts.sph(1.15, bodyMat, 22);
      cap.position.y = 2.0; cap.scale.set(1.1, 0.66, 1.1); g.add(cap);
      const under = NH.Parts.cyl(0.98, 0.92, 0.14, NH.Parts.clay('#e8c9ff', { roughness: 0.8 }), 18);
      under.position.y = 1.72; g.add(under);
      for (let i = 0; i < 9; i++){
        const a = (i / 9) * Math.PI * 2, r = 0.55 + (i % 3) * 0.22;
        const sp = NH.Parts.sph(0.14, NH.Parts.clay('#fff0ff', { roughness: 0.5, emissive: '#c8a2ff', emissiveIntensity: 0.4 }), 10);
        sp.position.set(Math.cos(a) * r, 2.32 + (i % 2) * 0.06, Math.sin(a) * r); sp.scale.y = 0.45; g.add(sp);
      }
      eyes(g, 1.15, 0.5, 0.26, 0.15, '#e0c9ff');
      const mouth = NH.Parts.box(0.34, 0.1, 0.08, darkMat); mouth.position.set(0, 0.92, 0.55); g.add(mouth);
      const crown = new THREE.Group(); crown.position.y = 2.5;
      const band = NH.Parts.cyl(0.3, 0.32, 0.13, goldMat, 12); crown.add(band);
      for (let i = 0; i < 5; i++){
        const sp = NH.Parts.cone(0.07, 0.24, goldMat, 6);
        const a = (i / 5) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.26, 0.16, Math.sin(a) * 0.26); crown.add(sp);
      }
      g.add(crown);
      parts.crown = crown; parts.cap = cap;
      root.add(g);
      parts.body = g;
    } else if (kind === 'bossCat'){
      root.clear();
      const g = new THREE.Group();
      const fur = NH.Parts.clay('#2a2848', { roughness: 0.55, metalness: 0.1 });
      const b = NH.Parts.capsule(0.7, 0.6, fur, 16);
      b.position.y = 1.25; g.add(b);
      const head = NH.Parts.sph(0.72, fur, 20);
      head.position.y = 2.2; g.add(head);
      for (const s of [-1, 1]){
        const ear = NH.Parts.cone(0.3, 0.6, fur, 10);
        ear.position.set(s * 0.44, 2.82, 0); ear.rotation.z = s * 0.22; g.add(ear);
        const inner = NH.Parts.cone(0.16, 0.34, NH.Parts.clay('#6b5cff', { emissive: '#6b5cff', emissiveIntensity: 0.6, roughness: 0.5 }), 8);
        inner.position.set(s * 0.44, 2.78, 0.12); inner.rotation.z = s * 0.22; g.add(inner);
      }
      eyes(g, 2.26, 0.62, 0.28, 0.16, '#b6a4ff');
      const mouth = NH.Parts.sph(0.12, NH.Parts.clay('#ff7d9e', { roughness: 0.4 }), 8);
      mouth.position.set(0, 1.98, 0.68); mouth.scale.set(1.4, 0.7, 0.5); g.add(mouth);
      for (const s of [-1, 1]){
        const arm = NH.Parts.capsule(0.16, 0.5, fur, 10);
        arm.position.set(s * 0.82, 1.4, 0.1); arm.rotation.z = s * 0.3; g.add(arm);
        for (let i = 0; i < 3; i++){
          const claw = NH.Parts.cone(0.055, 0.3, NH.Parts.clay('#e6e2ff', { roughness: 0.3, metalness: 0.5 }), 6);
          claw.position.set(s * 0.95, 0.85, 0.25 + i * 0.13); claw.rotation.x = -0.3; g.add(claw);
        }
      }
      const tailG = new THREE.Group(); tailG.position.set(0, 1.2, -0.7);
      let prev = tailG;
      for (let i = 0; i < 5; i++){
        const seg = new THREE.Group(); seg.position.set(0, i ? 0.2 : 0, i ? -0.18 : 0);
        const m = NH.Parts.sph(0.16 - i * 0.02, fur, 10); seg.add(m); prev.add(seg); prev = seg;
        if (i === 0) seg.rotation.x = 0.6;
      }
      g.add(tailG); parts.tail = tailG;
      const crown = new THREE.Group(); crown.position.y = 3.0;
      const band = NH.Parts.cyl(0.34, 0.36, 0.14, goldMat, 12); crown.add(band);
      for (let i = 0; i < 5; i++){
        const sp = NH.Parts.cone(0.08, 0.28, goldMat, 6);
        const a = (i / 5) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.3, 0.18, Math.sin(a) * 0.3); crown.add(sp);
      }
      g.add(crown);
      parts.crown = crown;
      root.add(g);
      parts.body = g;
    }

    if (scale && scale !== 1) root.scale.setScalar(scale);
    parts.mat = bodyMat; parts.darkMat = darkMat;
    parts.bodyG = parts.body;
    if (parts.bodyG) NH.Parts.addOutline(parts.bodyG, 0.3, 1.05);
    const mats = NH.Parts.collectMats(root);
    parts.mats = mats;
    root.userData.mats = mats;

    return {
      group: root, parts, mats,
      update(dt, st){
        const t = st.t || 0;
        const g = parts.body;
        if (!g) return;
        if (kind === 'slime' || kind === 'bossSlime'){
          /* 젤리 바운스: 굴러가지 않고 통통 튀며 찌그러짐 */
          const hop = st.moving ? Math.abs(Math.sin(t * 5.2)) : Math.abs(Math.sin(t * 2.4)) * 0.4;
          const squash = 1 - hop * 0.2;
          g.scale.set(1 + (1 - squash) * 0.9, squash, 1 + (1 - squash) * 0.9);
          g.position.y = hop * 0.22;
          if (parts.core) parts.core.position.y = 0.3 + hop * 0.05;
          if (parts.horn) parts.horn.rotation.z = Math.sin(t * 6) * 0.14;
        } else if (kind === 'goblin'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 9)) * 0.07 : Math.sin(t * 2) * 0.02;
          g.rotation.z = st.moving ? Math.sin(t * 9) * 0.06 : 0;
          if (parts.armR) parts.armR.rotation.x = st.moving ? Math.sin(t * 9) * 0.35 : 0;
        } else if (kind === 'bogcat' || kind === 'starcat'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 9)) * 0.07 : Math.sin(t * 2) * 0.02;
          g.rotation.z = st.moving ? Math.sin(t * 9) * 0.06 : 0;
        } else if (kind === 'boar'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 11)) * 0.05 : Math.sin(t * 2) * 0.015;
        } else if (kind === 'spore'){
          /* 통통 바운스 + 갓 흔들림 */
          const hop = st.moving ? Math.abs(Math.sin(t * 5.4)) : Math.abs(Math.sin(t * 1.8)) * 0.35;
          g.position.y = hop * 0.13;
          if (parts.cap){ parts.cap.rotation.z = Math.sin(t * 2.2) * 0.04; parts.cap.scale.set(1.12, 0.62 + hop * 0.04, 1.12); }
          if (parts.eave) parts.eave.rotation.z = Math.sin(t * 2.2) * 0.04;
        } else if (kind === 'wraith'){
          g.position.y = 0.16 + Math.sin(t * 2.1) * 0.1;
          g.rotation.z = Math.sin(t * 1.3) * 0.05;
          if (parts.robe) parts.robe.rotation.y = Math.sin(t * 0.9) * 0.12;
          if (parts.hood) parts.hood.rotation.z = Math.sin(t * 1.7) * 0.05;
        } else if (kind === 'wolf'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 10)) * 0.06 : Math.sin(t * 2) * 0.02;
          if (parts.tail) parts.tail.rotation.z = Math.sin(t * 4) * 0.25;
          if (parts.head) parts.head.rotation.z = Math.sin(t * 1.6) * 0.05;
        } else if (kind === 'goblin_thrower'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 8)) * 0.06 : Math.sin(t * 2) * 0.02;
          if (parts.armR) parts.armR.rotation.x = st.moving ? Math.sin(t * 8) * 0.25 : 0;
        } else if (kind === 'bossMushroom'){
          g.rotation.z = Math.sin(t * 1.2) * 0.03;
          g.position.y = Math.sin(t * 1.6) * 0.04;
        } else if (kind === 'bossCat'){
          g.rotation.z = Math.sin(t * 1.6) * 0.025;
          if (parts.tail) parts.tail.rotation.z = Math.sin(t * 1.8) * 0.25;
        }
        /* 전조/공격 모션 */
        if (st.windup > 0){
          const w = st.windup;
          g.rotation.x = -0.18 * Math.sin(w * Math.PI);
        } else if (st.attackAnim > 0){
          const k = st.attackAnim;
          g.rotation.x = 0.4 * Math.sin(k * Math.PI);
          g.position.z = 0.25 * Math.sin(k * Math.PI);
        } else {
          g.rotation.x += (0 - g.rotation.x) * Math.min(1, dt * 8);
          if (!st.windup) g.position.z += (0 - g.position.z) * Math.min(1, dt * 6);
        }
        if (parts.crown) parts.crown.rotation.y += dt * 0.6;
        if (parts.cap) parts.cap.rotation.y += dt * 0.25;
        if (parts.head && (kind === 'bogcat' || kind === 'starcat')){
          parts.head.rotation.z = Math.sin(t * 2.4) * 0.08;
        }
      }
    };
  }
};
