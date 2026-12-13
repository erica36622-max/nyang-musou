/* ============================================================
 * 냥이 무쌍 · 몬스터 3D 모델 (점토 피규어 스타일)
 * 슬라임 = 젤리 물방울(Lathe) + 코어 / 고블린 = 투구·몽둥이·방패 / 멧돼지 = 갈기·엄니
 * ============================================================ */
window.NH = window.NH || {};

NH.Monsters = {
  build(kind, color, scale){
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
      root.add(g);
      parts.body = g;
      parts.armR = armR;
      parts.armL = armL;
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
      const g = new THREE.Group();
      const stem = NH.Parts.capsule(0.22, 0.3, NH.Parts.clay('#ffe9d6', { roughness: 0.7 }), 12);
      stem.position.y = 0.55; g.add(stem);
      const cap = NH.Parts.sph(0.46, bodyMat, 18);
      cap.position.y = 1.02; cap.scale.set(1.1, 0.62, 1.1); g.add(cap);
      const under = NH.Parts.cyl(0.4, 0.36, 0.08, NH.Parts.clay('#e8c9ff', { roughness: 0.8 }), 14);
      under.position.y = 0.86; g.add(under);
      for (let i = 0; i < 6; i++){
        const a = (i / 6) * Math.PI * 2;
        const sp = NH.Parts.sph(0.08, NH.Parts.clay('#ffffff', { roughness: 0.5 }), 8);
        sp.position.set(Math.cos(a) * 0.3, 1.16, Math.sin(a) * 0.3); sp.scale.y = 0.4; g.add(sp);
      }
      eyes(g, 0.62, 0.2, 0.13, 0.07, '#9dffd8');
      const mouth = NH.Parts.sph(0.06, darkMat, 8); mouth.position.set(0, 0.48, 0.21); mouth.scale.set(1.3, 0.8, 0.4); g.add(mouth);
      root.add(g);
      parts.body = g;
      parts.cap = cap;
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
      const g = new THREE.Group();
      const robe = NH.Parts.cone(0.42, 0.95, NH.Parts.clay(C, { roughness: 0.75, transparent: true, opacity: 0.92 }), 14);
      robe.position.y = 0.52; g.add(robe);
      const hood = NH.Parts.sph(0.28, NH.Parts.clay(C, { roughness: 0.75 }), 14);
      hood.position.y = 1.06; hood.scale.set(1, 1.1, 0.95); g.add(hood);
      const dark = NH.Parts.sph(0.22, darkMat, 12);
      dark.position.set(0, 1.02, 0.1); dark.scale.set(1, 1, 0.6); g.add(dark);
      eyes(g, 1.06, 0.22, 0.1, 0.055, '#c8b6ff');
      for (const s of [-1, 1]){
        const arm = NH.Parts.capsule(0.05, 0.3, NH.Parts.clay(C, { roughness: 0.8 }), 8);
        arm.position.set(s * 0.34, 0.65, 0.1); arm.rotation.z = s * 0.6; g.add(arm);
        const claw = NH.Parts.sph(0.07, NH.Parts.clay('#e8e2ff', { roughness: 0.6 }), 8);
        claw.position.set(s * 0.44, 0.46, 0.14); g.add(claw);
      }
      root.add(g);
      parts.body = g;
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
          g.position.y = Math.sin(t * 1.8) * 0.05;
        } else if (kind === 'wraith'){
          g.position.y = 0.18 + Math.sin(t * 2.2) * 0.12;
          g.rotation.z = Math.sin(t * 1.4) * 0.05;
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
