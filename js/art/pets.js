/* ============================================================
 * 냥이 무쌍 · 8차: 3종 펫 3D 모델 (아기 용 · 황금 병아리 · 미니 슬라임)
 * MeshToonMaterial + #111827 카툰 외곽선
 * ============================================================ */
window.NH = window.NH || {};

NH.PetArt = {
  build(kind){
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
          G.scale.set(1 + (1 - sq) * 0.5, sq, 1 + (1 - sq) * 0.5);
        }
        if (parts.head) parts.head.rotation.z = Math.sin(t * 1.8) * 0.06;
      },
      setVisible(v){ G.visible = v; }
    };
  }
};
