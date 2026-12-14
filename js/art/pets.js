/* ============================================================
 * 냥이 무쌍 · 8차: 3종 펫 3D 모델 (아기 용 · 황금 병아리 · 미니 슬라임)
 * MeshToonMaterial + #111827 카툰 외곽선
 * ============================================================ */
window.NH = window.NH || {};

NH.PetArt = {
  build(kind){
    const CAT = NH_DATA.CAT_PET_BY_ID && NH_DATA.CAT_PET_BY_ID[kind];
    if (CAT) return this.buildCatPet(CAT);
    const G = new THREE.Group();
    const ink = new THREE.MeshBasicMaterial({ color: '#111827', side: THREE.BackSide });
    const eyeMat = NH.Parts.clay('#2B2140', { roughness: 0.28 });
    const whiteMat = NH.Parts.clay('#FFFFFF', { roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.12 });
    const pinkMat = NH.Parts.clay('#F9A8C0', { roughness: 0.6 });
    const parts = {};

    if (kind === 'dragon'){
      const bodyMat = NH.Parts.clay('#FF8FA3', { roughness: 0.5 });
      const bellyMat = NH.Parts.clay('#FFE5EC', { roughness: 0.6 });
      const wingMat = NH.Parts.clay('#F2748C', { roughness: 0.55, transparent: true, opacity: 0.95 });
      const body = NH.Parts.sph(0.26, bodyMat, 18);
      body.scale.set(1, 1.05, 0.95);
      body.position.y = 0.3;
      G.add(body);
      const belly = NH.Parts.sph(0.2, bellyMat, 14);
      belly.position.set(0, 0.26, 0.11); belly.scale.set(0.85, 1, 0.55);
      G.add(belly);
      /* 머리 */
      const head = NH.Parts.sph(0.2, bodyMat, 16);
      head.position.set(0, 0.56, 0.03); head.scale.set(1.05, 0.97, 1);
      G.add(head);
      /* 주둥이 */
      const muzzle = NH.Parts.sph(0.1, bodyMat, 12);
      muzzle.position.set(0, 0.5, 0.17); muzzle.scale.set(1.1, 0.8, 0.9);
      G.add(muzzle);
      const nostril = NH.Parts.sph(0.018, eyeMat, 6);
      nostril.position.set(0.03, 0.52, 0.25); G.add(nostril);
      const nostril2 = nostril.clone(); nostril2.position.x = -0.03; G.add(nostril2);
      /* 눈 */
      for (const s of [-1, 1]){
        const eye = NH.Parts.sph(0.05, eyeMat, 10);
        eye.position.set(s * 0.085, 0.61, 0.16); eye.scale.set(0.95, 1.15, 0.7);
        G.add(eye);
        const hi = NH.Parts.sph(0.02, whiteMat, 6);
        hi.position.set(s * 0.072, 0.63, 0.195);
        G.add(hi);
        const blush = NH.Parts.sph(0.033, NH.Parts.clay('#F9A8C0', { transparent: true, opacity: 0.5 }), 8);
        blush.position.set(s * 0.14, 0.53, 0.15); blush.scale.set(1, 0.6, 0.3);
        G.add(blush);
      }
      /* 뿔 */
      for (const s of [-1, 1]){
        const horn = NH.Parts.cone(0.045, 0.12, NH.Parts.clay('#FFD166', { roughness: 0.5 }), 8);
        horn.position.set(s * 0.11, 0.72, -0.01);
        horn.rotation.z = s * 0.25;
        G.add(horn);
      }
      /* 날개 + 꼬리 */
      const wings = new THREE.Group();
      for (const s of [-1, 1]){
        const wing = NH.Parts.cone(0.14, 0.3, wingMat, 4);
        wing.position.set(s * 0.24, 0.42, -0.1);
        wing.rotation.z = s * 1.15; wing.rotation.x = 0.3;
        wing.scale.set(1, 1, 0.28);
        wings.add(wing);
      }
      G.add(wings);
      const tail = NH.Parts.cone(0.075, 0.26, bodyMat, 8);
      tail.position.set(0, 0.2, -0.26); tail.rotation.x = -1.9;
      G.add(tail);
      const tailTip = NH.Parts.cone(0.06, 0.12, NH.Parts.clay('#FFD166', { roughness: 0.5 }), 6);
      tailTip.position.set(0, 0.16, -0.4); tailTip.rotation.x = -1.2;
      G.add(tailTip);
      /* 다리 */
      for (const s of [-1, 1]){
        const leg = NH.Parts.capsule(0.055, 0.06, bodyMat, 8);
        leg.position.set(s * 0.11, 0.11, 0.03);
        G.add(leg);
        const foot = NH.Parts.sph(0.06, bellyMat, 8);
        foot.position.set(s * 0.11, 0.03, 0.06); foot.scale.set(1, 0.6, 1.2);
        G.add(foot);
      }
      parts.wings = wings;
      parts.head = head;
      parts.tail = tail;
    } else if (kind === 'chick'){
      const bodyMat = NH.Parts.clay('#B5179E', { roughness: 0.55 });
      const beakMat = NH.Parts.clay('#FFC300', { roughness: 0.45 });
      const body = NH.Parts.sph(0.24, bodyMat, 18);
      body.scale.set(1, 1.02, 0.98);
      body.position.y = 0.27;
      G.add(body);
      const head = NH.Parts.sph(0.18, bodyMat, 16);
      head.position.set(0, 0.5, 0.01);
      G.add(head);
      /* 병아리 솜털 */
      const tuft = NH.Parts.cone(0.05, 0.12, NH.Parts.clay('#E0AAFF', { roughness: 0.6 }), 6);
      tuft.position.set(0, 0.68, 0.02); tuft.rotation.z = 0.2;
      G.add(tuft);
      /* 부리 */
      const beak = NH.Parts.cone(0.05, 0.1, beakMat, 4);
      beak.position.set(0, 0.48, 0.18); beak.rotation.x = Math.PI / 2;
      G.add(beak);
      /* 눈 */
      for (const s of [-1, 1]){
        const eye = NH.Parts.sph(0.045, eyeMat, 10);
        eye.position.set(s * 0.08, 0.54, 0.145); eye.scale.set(0.9, 1.1, 0.7);
        G.add(eye);
        const hi = NH.Parts.sph(0.017, whiteMat, 6);
        hi.position.set(s * 0.068, 0.56, 0.175);
        G.add(hi);
        const blush = NH.Parts.sph(0.03, pinkMat, 8);
        blush.position.set(s * 0.13, 0.46, 0.13); blush.scale.set(1, 0.6, 0.3);
        G.add(blush);
      }
      /* 날개 */
      const wings = new THREE.Group();
      for (const s of [-1, 1]){
        const wing = NH.Parts.sph(0.09, NH.Parts.clay('#E0AAFF', { roughness: 0.6 }), 10);
        wing.position.set(s * 0.2, 0.28, 0.02);
        wing.scale.set(0.5, 1, 0.9);
        wings.add(wing);
      }
      G.add(wings);
      /* 다리 */
      for (const s of [-1, 1]){
        const leg = NH.Parts.cyl(0.014, 0.014, 0.08, beakMat, 5);
        leg.position.set(s * 0.07, 0.06, 0.02);
        G.add(leg);
        const foot = NH.Parts.box(0.06, 0.015, 0.08, beakMat);
        foot.position.set(s * 0.07, 0.012, 0.04);
        G.add(foot);
      }
      parts.wings = wings;
      parts.head = head;
    } else {
      /* 미니 슬라임 */
      const bodyMat = NH.Parts.clay('#48CAE4', { transparent: true, opacity: 0.88, roughness: 0.22, emissive: '#3A86FF', emissiveIntensity: 0.16 });
      const profile = [
        [0.02, 0], [0.18, 0], [0.26, 0.04], [0.3, 0.12], [0.3, 0.22],
        [0.26, 0.32], [0.19, 0.4], [0.11, 0.45], [0.03, 0.48]
      ];
      const body = NH.Parts.lathe(profile, bodyMat, 20);
      body.userData.noOutline = true;
      G.add(body);
      const shine = NH.Parts.sph(0.1, NH.Parts.clay('#CAF0F8', { transparent: true, opacity: 0.45, roughness: 0.15 }), 10);
      shine.position.set(-0.1, 0.32, 0.16); shine.scale.set(1, 0.6, 0.4);
      G.add(shine);
      for (const s of [-1, 1]){
        const eye = NH.Parts.sph(0.038, eyeMat, 8);
        eye.position.set(s * 0.085, 0.24, 0.22);
        G.add(eye);
        const hi = NH.Parts.sph(0.014, whiteMat, 6);
        hi.position.set(s * 0.073, 0.26, 0.245);
        G.add(hi);
      }
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: '#0F3D57' }));
      mouth.position.set(0, 0.19, 0.235);
      mouth.rotation.z = Math.PI;
      G.add(mouth);
      parts.body = body;
    }

    /* 외곽선 */
    const outlineMeshes = [];
    G.traverse(o => { if (o.isMesh && !o.userData.noOutline) outlineMeshes.push(o); });
    for (const m of outlineMeshes){
      const o = new THREE.Mesh(m.geometry, ink);
      o.position.copy(m.position);
      o.rotation.copy(m.rotation);
      o.scale.copy(m.scale).multiplyScalar(1.07);
      o.userData.isOutline = true;
      m.parent.add(o);
    }
    const mats = NH.Parts.collectMats(G);
    return {
      group: G, parts, mats,
      update(dt, t, st){
        st = st || {};
        const bob = st.moving ? Math.abs(Math.sin(t * 9)) * 0.07 : Math.sin(t * 2.2) * 0.035;
        G.position.y = (st.baseY || 0) + bob;
        if (parts.wings){
          const flap = st.moving ? Math.sin(t * 16) * 0.5 : Math.sin(t * 4) * 0.18;
          parts.wings.children.forEach((w, i) => { w.rotation.z = (i === 0 ? 1 : -1) * (1.15 + flap * 0.5); });
        }
        if (kind === 'slime'){
          const sq = 1 - Math.abs(Math.sin(t * 3)) * 0.08;
          const S = st.scale || 1;
          G.scale.set(S * (1 + (1 - sq) * 0.5), S * sq, S * (1 + (1 - sq) * 0.5));
        }
        if (parts.head) parts.head.rotation.z = Math.sin(t * 1.8) * 0.06;
      },
      setVisible(v){ G.visible = v; }
    };
  },

  /* ============================================================
   * 9-8차: 연계 펫 10종 (알 색감·모티프와 1:1)
   * ============================================================ */
  buildCatPet(def){
    const G = new THREE.Group();
    const ink = new THREE.MeshBasicMaterial({ color: '#111827', side: THREE.BackSide });
    const eyeMat = NH.Parts.clay('#2B2140', { roughness: 0.28 });
    const whiteMat = NH.Parts.clay('#FFFFFF', { roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.12 });
    const c1 = def.c1, c2 = def.c2, c3 = def.c3;
    const fur = NH.Parts.clay(c1, { roughness: 0.62 });
    const furShade = NH.Parts.clay(c1, { roughness: 0.7 });
    const trim = NH.Parts.clay(c2, { roughness: 0.5 });
    const point = NH.Parts.clay(c3, { roughness: 0.35, emissive: c3, emissiveIntensity: 0.35 });
    const cream = NH.Parts.clay('#FFF8F0', { roughness: 0.55 });
    const parts = {};

    /* 몸통 */
    const bodyG = new THREE.Group();
    bodyG.position.y = 0.2;
    G.add(bodyG);
    const body = NH.Parts.sph(0.2, fur, 16);
    body.scale.set(1, 1.05, 0.95);
    bodyG.add(body);
    const belly = NH.Parts.sph(0.14, cream, 12);
    belly.position.set(0, -0.02, 0.1); belly.scale.set(0.95, 1.05, 0.55);
    bodyG.add(belly);
    /* 머리 */
    const headG = new THREE.Group();
    headG.position.set(0, 0.46, 0.03);
    G.add(headG);
    const head = NH.Parts.sph(0.185, fur, 16);
    head.scale.set(1.08, 0.98, 1);
    headG.add(head);
    const muzzle = NH.Parts.sph(0.08, cream, 10);
    muzzle.position.set(0, -0.045, 0.135); muzzle.scale.set(1.2, 0.85, 0.75);
    headG.add(muzzle);
    const nose = NH.Parts.cone(0.024, 0.03, NH.Parts.clay('#F9A8C0', { roughness: 0.6 }), 3);
    nose.position.set(0, -0.008, 0.19); nose.rotation.set(Math.PI * 0.5, 0, Math.PI);
    headG.add(nose);
    /* 눈 */
    for (const s of [-1, 1]){
      const eye = NH.Parts.sph(0.045, eyeMat, 10);
      eye.position.set(s * 0.072, 0.032, 0.15); eye.scale.set(0.92, 1.12, 0.6);
      headG.add(eye);
      const hi = NH.Parts.sph(0.016, whiteMat, 6);
      hi.position.set(s * 0.06, 0.05, 0.178);
      headG.add(hi);
      const blush = NH.Parts.sph(0.03, NH.Parts.clay('#F9A8C0', { transparent: true, opacity: 0.5, roughness: 0.9 }), 8);
      blush.position.set(s * 0.13, -0.03, 0.125); blush.scale.set(1, 0.6, 0.3);
      headG.add(blush);
      /* 귀 */
      const ear = NH.Parts.cone(0.062, 0.15, fur, 10);
      ear.position.set(s * 0.12, 0.16, 0);
      ear.rotation.z = -s * 0.25;
      headG.add(ear);
      const inner = NH.Parts.cone(0.032, 0.09, point, 8);
      inner.position.set(s * 0.12, 0.155, 0.035);
      inner.rotation.z = -s * 0.25;
      headG.add(inner);
    }
    /* 네 발 */
    for (const s of [-1, 1]){
      const paw = NH.Parts.sph(0.055, cream, 8);
      paw.position.set(s * 0.1, 0.02, 0.1); paw.scale.set(1, 0.6, 1.25);
      G.add(paw);
    }
    /* 꼬리 (모티프별 장식) */
    const tail = new THREE.Group();
    tail.position.set(0, 0.18, -0.17);
    G.add(tail);
    const tailBase = NH.Parts.cone(0.05, 0.26, fur, 8);
    tailBase.position.set(0, 0.1, -0.06);
    tailBase.rotation.x = -1.05;
    tail.add(tailBase);
    parts.tail = tail;
    parts.head = headG;
    parts.body = body;

    /* ---------- 모티프별 장식 ---------- */
    if (def.shape === 'sprout'){
      for (let i = 0; i < 2; i++){
        const leaf = NH.Parts.sph(0.06, NH.Parts.clay('#52B788', { roughness: 0.6 }), 8);
        leaf.position.set((i ? 1 : -1) * 0.05, 0.2, 0);
        leaf.scale.set(1.4, 0.35, 0.7);
        leaf.rotation.z = (i ? -1 : 1) * 0.5;
        headG.add(leaf);
      }
      const stem = NH.Parts.cyl(0.012, 0.016, 0.1, NH.Parts.clay('#52B788'), 5);
      stem.position.set(0, 0.18, 0); headG.add(stem);
      const bud = NH.Parts.sph(0.035, NH.Parts.clay('#FFE66D', { emissive: '#FFE66D', emissiveIntensity: 0.4 }), 8);
      bud.position.set(0, 0.23, 0); headG.add(bud);
      const tip = NH.Parts.sph(0.05, NH.Parts.clay('#A7C957', { roughness: 0.6 }), 8);
      tip.position.set(0, 0.24, -0.02); tip.scale.set(1, 1.3, 0.5); tail.add(tip);
    } else if (def.shape === 'berry'){
      const hat = NH.Parts.sph(0.16, NH.Parts.clay('#FF4D6D', { roughness: 0.55 }), 14);
      hat.position.set(0, 0.16, -0.01); hat.scale.set(1.02, 0.72, 1);
      headG.add(hat);
      for (let i = 0; i < 7; i++){
        const seed = NH.Parts.sph(0.013, NH.Parts.clay('#FFF3B0'), 5);
        const a = (i / 7) * Math.PI * 2;
        seed.position.set(Math.cos(a) * 0.12, 0.18 + Math.sin(i) * 0.03, Math.sin(a) * 0.11);
        headG.add(seed);
      }
      for (let i = 0; i < 3; i++){
        const cal = NH.Parts.cone(0.035, 0.07, NH.Parts.clay('#52B788'), 4);
        const a = (i / 3) * Math.PI * 2;
        cal.position.set(Math.cos(a) * 0.05, 0.27, Math.sin(a) * 0.05);
        cal.rotation.z = Math.cos(a) * 0.6; cal.rotation.x = Math.sin(a) * 0.6;
        headG.add(cal);
      }
      const ribbon = NH.Parts.torus(0.05, 0.018, NH.Parts.clay('#FFB3C1', { roughness: 0.5 }), 10);
      ribbon.position.set(0, 0.08, 0.19); headG.add(ribbon);
      const btip = NH.Parts.sph(0.055, NH.Parts.clay('#FF4D6D', { roughness: 0.55 }), 8);
      btip.position.set(0, 0.24, -0.02); btip.scale.set(1, 1, 0.55); tail.add(btip);
    } else if (def.shape === 'honey'){
      const shell = NH.Parts.sph(0.19, NH.Parts.clay('#FFD166', { roughness: 0.6 }), 14);
      shell.position.set(0, -0.01, -0.06); shell.scale.set(1.06, 1.02, 0.8);
      bodyG.add(shell);
      for (let i = 0; i < 4; i++){
        const band = NH.Parts.torus(0.17 - i * 0.012, 0.012, NH.Parts.clay('#4A2C18', { roughness: 0.7 }), 14);
        band.rotation.y = Math.PI / 2;
        band.position.set(0, 0.06 - i * 0.07, -0.06);
        band.scale.set(1, 0.9, 0.55);
        bodyG.add(band);
      }
      const stinger = NH.Parts.cone(0.03, 0.08, NH.Parts.clay('#4A2C18'), 5);
      stinger.position.set(0, 0.1, -0.25); stinger.rotation.x = -1.5; bodyG.add(stinger);
      const tip = NH.Parts.sph(0.05, NH.Parts.clay('#4A2C18', { roughness: 0.7 }), 8);
      tip.position.set(0, 0.22, -0.04); tip.scale.set(1, 0.8, 0.6); tail.add(tip);
      const wingG = new THREE.Group();
      for (const s of [-1, 1]){
        const wing = NH.Parts.sph(0.08, NH.Parts.clay('#FFF3B0', { transparent: true, opacity: 0.75, roughness: 0.3 }), 10);
        wing.position.set(s * 0.17, 0.16, -0.1);
        wing.scale.set(0.55, 1, 0.35);
        wingG.add(wing);
      }
      G.add(wingG);
      parts.wings = wingG;
    } else if (def.shape === 'dew'){
      const drop = NH.Parts.sph(0.05, NH.Parts.clay('#90E0EF', { transparent: true, opacity: 0.85, roughness: 0.2 }), 10);
      drop.position.set(0, 0.21, 0.02); drop.scale.set(1, 1.4, 0.8); headG.add(drop);
      for (const s of [-1, 1]){
        const fin = NH.Parts.cone(0.06, 0.16, NH.Parts.clay('#00B4D8', { transparent: true, opacity: 0.9, roughness: 0.3 }), 6);
        fin.position.set(s * 0.16, 0.44, -0.04);
        fin.rotation.z = s * 1.2; fin.scale.set(1, 1, 0.35);
        headG.add(fin);
      }
      for (let i = 0; i < 3; i++){
        const bp = NH.Parts.sph(0.025, NH.Parts.clay('#CAF0F8', { transparent: true, opacity: 0.8 }), 6);
        bp.position.set((i - 1) * 0.07, 0.62 + i * 0.015, 0.02); G.add(bp);
      }
      const ftail = NH.Parts.cone(0.085, 0.22, NH.Parts.clay('#90E0EF', { transparent: true, opacity: 0.85 }), 6);
      ftail.position.set(0, 0.2, -0.05); ftail.rotation.x = -1.4; ftail.scale.set(1, 1, 0.35);
      tail.add(ftail);
    } else if (def.shape === 'lantern'){
      const cap = NH.Parts.cone(0.09, 0.1, NH.Parts.clay('#7209B7', { roughness: 0.5 }), 8);
      cap.position.set(0, 0.22, 0); headG.add(cap);
      const halo = NH.Parts.torus(0.1, 0.012, point, 12);
      halo.rotation.x = Math.PI / 2.2; halo.position.set(0, 0.2, 0); headG.add(halo);
      const lant = new THREE.Group();
      lant.position.set(0, 0.0, -0.08);
      tail.add(lant);
      const cage = NH.Parts.sph(0.075, NH.Parts.clay('#FFD166', { transparent: true, opacity: 0.55, emissive: '#FFD166', emissiveIntensity: 0.8 }), 10);
      lant.add(cage);
      for (let i = 0; i < 4; i++){
        const bar = NH.Parts.torus(0.077, 0.008, NH.Parts.clay('#7209B7'), 8);
        bar.rotation.y = (i / 4) * Math.PI;
        lant.add(bar);
      }
      const core = NH.Parts.glowSprite('#FFD166', 0.55, 0.75);
      lant.add(core);
      parts.lantern = lant;
      const mist = NH.Parts.glowSprite('#D8BBFF', 0.8, 0.3);
      mist.position.set(0, 0.1, -0.24); G.add(mist);
    } else if (def.shape === 'mooncloud'){
      const crescent = NH.Parts.torus(0.09, 0.026, point, 14);
      crescent.position.set(0, 0.22, 0); crescent.rotation.set(Math.PI / 2.2, 0, 0.4);
      headG.add(crescent);
      const puff = NH.Parts.sph(0.09, NH.Parts.clay('#F1FAEE', { roughness: 0.7 }), 10);
      puff.position.set(0, 0.2, -0.02); puff.scale.set(1.5, 0.7, 1.1);
      tail.add(puff);
      for (let i = 0; i < 2; i++){
        const p2 = NH.Parts.sph(0.06, NH.Parts.clay('#F1FAEE', { roughness: 0.7 }), 8);
        p2.position.set((i ? 1 : -1) * 0.09, 0.24, -0.02);
        tail.add(p2);
      }
      const star = NH.Parts.star(0.035, point, 0.015);
      star.position.set(0, 0.33, -0.02); tail.add(star);
    } else if (def.shape === 'ash'){
      for (let i = 0; i < 3; i++){
        const spike = NH.Parts.cone(0.045, 0.14 - i * 0.02, NH.Parts.clay('#FF5400', { emissive: '#FF5400', emissiveIntensity: 0.8, roughness: 0.4 }), 5);
        spike.position.set((i - 1) * 0.08, 0.16 + (i === 1 ? 0.04 : 0), -0.09);
        spike.rotation.x = -0.5;
        bodyG.add(spike);
      }
      const ember = NH.Parts.glowSprite('#FFBD00', 0.7, 0.5);
      ember.position.set(0, 0.16, -0.14); bodyG.add(ember);
      for (let i = 0; i < 3; i++){
        const crack = NH.Parts.box(0.02, 0.09, 0.01, NH.Parts.clay('#FFBD00', { emissive: '#FF5400', emissiveIntensity: 0.9 }));
        crack.position.set(-0.08 + i * 0.08, -0.02, 0.17); crack.rotation.z = 0.5 - i * 0.5;
        bodyG.add(crack);
      }
      const tip = NH.Parts.cone(0.05, 0.12, NH.Parts.clay('#FF5400', { emissive: '#FF5400', emissiveIntensity: 0.7 }), 6);
      tip.position.set(0, 0.2, -0.04); tip.rotation.x = -1.0; tail.add(tip);
    } else if (def.shape === 'crystal'){
      const shards = [[0, 0.2, -0.02, 0.075], [-0.09, 0.16, -0.04, 0.055], [0.09, 0.17, -0.03, 0.05]];
      for (const s of shards){
        const sh = new THREE.Mesh(new THREE.ConeGeometry(s[3], s[3] * 2.4, 5), NH.Parts.clay(s[0] ? '#F15BB5' : '#9B5DE5', { roughness: 0.25, emissive: s[0] ? '#F15BB5' : '#9B5DE5', emissiveIntensity: 0.4 }));
        sh.position.set(s[0], s[1] + 0.06, s[2]);
        sh.rotation.z = -s[0] * 1.2;
        bodyG.add(sh);
      }
      for (let i = 0; i < 4; i++){
        const bit = NH.Parts.ico(0.028, NH.Parts.clay(i % 2 ? '#C8B6FF' : '#F15BB5', { roughness: 0.3 }), 0);
        bit.position.set((i - 1.5) * 0.06, 0.62 + (i % 2) * 0.04, 0.02);
        G.add(bit);
      }
      const tailSh = NH.Parts.cone(0.05, 0.16, NH.Parts.clay('#C8B6FF', { roughness: 0.3 }), 5);
      tailSh.position.set(0, 0.2, -0.04); tailSh.rotation.x = -1.1; tail.add(tailSh);
    } else if (def.shape === 'goldsand'){
      const band = NH.Parts.torus(0.1, 0.02, NH.Parts.clay('#FFB703', { roughness: 0.3, metalness: 0.5 }), 12);
      band.position.set(0, 0.15, 0.02); band.rotation.x = 1.2; headG.add(band);
      const disc = NH.Parts.cyl(0.05, 0.05, 0.02, NH.Parts.clay('#FFB703', { roughness: 0.28, metalness: 0.6 }), 12);
      disc.position.set(0, 0.12, 0.16); disc.rotation.x = Math.PI / 2; headG.add(disc);
      const eye = NH.Parts.sph(0.018, NH.Parts.clay('#3A2E5C'), 6);
      eye.position.set(0, 0.12, 0.175); headG.add(eye);
      for (let i = 0; i < 3; i++){
        const ring = NH.Parts.torus(0.03 - i * 0.006, 0.007, NH.Parts.clay('#B07D4F', { roughness: 0.4 }), 8);
        ring.position.set(0.02 * i, 0.18 + i * 0.03, -0.02);
        ring.rotation.x = Math.PI / 2; tail.add(ring);
      }
      const tip = NH.Parts.star(0.045, NH.Parts.clay('#FFB703', { emissive: '#FFB703', emissiveIntensity: 0.4, roughness: 0.3 }), 0.02);
      tip.position.set(0, 0.25, -0.04); tail.add(tip);
    } else {
      /* abyss */
      const orb = NH.Parts.sph(0.045, NH.Parts.clay('#4CC9F0', { emissive: '#4CC9F0', emissiveIntensity: 1.1, roughness: 0.2 }), 10);
      orb.position.set(0.17, 0.55, 0); G.add(orb);
      const orb2 = NH.Parts.sph(0.028, NH.Parts.clay('#FF758F', { emissive: '#FF758F', emissiveIntensity: 1.0 }), 8);
      orb2.position.set(-0.15, 0.62, 0.03); G.add(orb2);
      parts.orbs = [orb, orb2];
      const rune = NH.Parts.torus(0.085, 0.01, point, 12);
      rune.position.set(0, 0.2, -0.02); rune.rotation.x = Math.PI / 2; tail.add(rune);
      const tip = NH.Parts.star(0.05, NH.Parts.clay('#C77DFF', { emissive: '#C77DFF', emissiveIntensity: 0.9 }), 0.02);
      tip.position.set(0, 0.24, -0.04); tail.add(tip);
      for (const s of [-1, 1]){
        const horn = NH.Parts.cone(0.025, 0.1, point, 5);
        horn.position.set(s * 0.12, 0.18, 0); horn.rotation.z = s * 0.3; headG.add(horn);
      }
      const mist = NH.Parts.glowSprite('#C77DFF', 0.9, 0.35);
      mist.position.set(0, 0.12, -0.2); G.add(mist);
    }

    /* 외곽선 */
    const outlineMeshes = [];
    G.traverse(o => { if (o.isMesh && !o.userData.noOutline) outlineMeshes.push(o); });
    for (const m of outlineMeshes){
      const o = new THREE.Mesh(m.geometry, ink);
      o.position.copy(m.position);
      o.rotation.copy(m.rotation);
      o.scale.copy(m.scale).multiplyScalar(1.07);
      o.userData.isOutline = true;
      m.parent.add(o);
    }
    /* 등급 오라 링 */
    const grade = NH_DATA.petGrade(def.grade);
    const gRing = new THREE.Mesh(
      new THREE.RingGeometry(0.26, 0.4, 24),
      new THREE.MeshBasicMaterial({ color: grade.color, transparent: true, opacity: def.grade === 'NORMAL' ? 0.28 : 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    gRing.rotation.x = -Math.PI / 2; gRing.position.y = 0.015;
    G.add(gRing);
    parts.aura = gRing;
    if (def.grade === 'LEGENDARY' || def.grade === 'EPIC'){
      const halo = NH.Parts.glowSprite(grade.glow, 1.1, def.grade === 'LEGENDARY' ? 0.55 : 0.4);
      halo.position.y = 0.32; G.add(halo);
      parts.halo = halo;
    }
    const mats = NH.Parts.collectMats(G);
    return {
      group: G, parts, mats,
      update(dt, t, st){
        st = st || {};
        const bob = st.moving ? Math.abs(Math.sin(t * 9)) * 0.07 : Math.sin(t * 2.2) * 0.035;
        G.position.y = (st.baseY || 0) + bob;
        if (parts.head) parts.head.rotation.z = Math.sin(t * 1.8) * 0.07;
        if (parts.tail){
          parts.tail.rotation.z = Math.sin(t * 3.1) * 0.22;
          parts.tail.rotation.x = Math.sin(t * 2.3) * 0.1;
        }
        if (parts.wings) parts.wings.children.forEach((w, i) => { w.rotation.z = (i === 0 ? 1 : -1) * (0.8 + Math.sin(t * 18) * 0.35); });
        if (parts.lantern){ parts.lantern.rotation.z = Math.sin(t * 2.6) * 0.25; parts.lantern.rotation.y = t * 0.8; }
        if (parts.orbs){
          parts.orbs[0].position.x = Math.cos(t * 1.6) * 0.17;
          parts.orbs[0].position.z = Math.sin(t * 1.6) * 0.14;
          parts.orbs[1].position.x = -Math.cos(t * 1.2 + 1) * 0.15;
          parts.orbs[1].position.z = -Math.sin(t * 1.2 + 1) * 0.12;
        }
        if (parts.aura) parts.aura.rotation.z += dt * 1.4;
        if (parts.halo) parts.halo.material.opacity = 0.3 + Math.abs(Math.sin(t * 2.2)) * 0.25;
      },
      setVisible(v){ G.visible = v; }
    };
  },

  /* ============================================================
   * 9-8차: 펫 알 3D (껍질 + 문양 띠 + 포인트 점 + 등급 오라)
   * ============================================================ */
  buildEgg(eggId, scale){
    const EG = NH_DATA.PET_EGG_BY_ID[eggId];
    const G = new THREE.Group();
    const grade = NH_DATA.petGrade(EG ? EG.grade : 'NORMAL');
    const shellC = EG ? EG.shell : '#FFF7E6';
    const patC = EG ? EG.pattern : '#FDE68A';
    const accC = EG ? EG.accent : '#FF8FA3';
    const shell = NH.Parts.sph(0.14, NH.Parts.clay(shellC, { roughness: 0.42 }), 16);
    shell.scale.set(1, 1.32, 1);
    shell.position.y = 0.0;
    G.add(shell);
    /* 문양 띠 2줄 */
    for (let i = 0; i < 2; i++){
      const band = NH.Parts.torus(0.128 - i * 0.012, 0.012, NH.Parts.clay(patC, { roughness: 0.5 }), 16);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.06 - i * 0.1;
      band.scale.set(1, 0.85, 1);
      G.add(band);
    }
    /* 포인트 점 */
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const dot = NH.Parts.sph(0.018, NH.Parts.clay(accC, { roughness: 0.4 }), 6);
      dot.position.set(Math.cos(a) * 0.1, -0.04 + (i % 2) * 0.1, Math.sin(a) * 0.1);
      G.add(dot);
    }
    /* 등급 오라 */
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.2, 20),
      new THREE.MeshBasicMaterial({ color: grade.color, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.19;
    G.add(ring);
    const spark = NH.Parts.glowSprite(grade.glow, 0.5 + grade.ring * 0.12, 0.4 + grade.ring * 0.08);
    spark.position.y = 0.16;
    G.add(spark);
    NH.Parts.addOutline(G, 0.05, 1.06);
    const S = scale || 1;
    G.scale.setScalar(S);
    return {
      group: G, egg: EG, ring, spark,
      update(dt, t){
        /* 등급이 높을수록 크게 흔들리고 밝게 빛난다 */
        const wob = Math.sin(t * (2.2 + grade.shake * 1.4)) * 0.05 * grade.shake;
        G.rotation.z = wob;
        G.rotation.y = Math.sin(t * 0.7) * 0.15;
        ring.rotation.z += dt * (0.5 + grade.ring * 0.4);
        if (spark) spark.material.opacity = 0.22 + Math.abs(Math.sin(t * 2.4)) * 0.3 * grade.fx;
      }
    };
  }

};
