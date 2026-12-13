/* ============================================================
 * 냥이 무쌍 · 몬스터 3D 모델 (점토 피규어 스타일)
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
      const g = new THREE.Group();
      const b = NH.Parts.sph(0.5, bodyMat, 18);
      b.scale.set(1, 0.82, 1); b.position.y = 0.42;
      g.add(b);
      const shine = NH.Parts.sph(0.16, NH.Parts.clay('#ffffff', { transparent: true, opacity: 0.35, roughness: 0.2 }), 10);
      shine.position.set(-0.18, 0.62, 0.32);
      g.add(shine);
      eyes(g, 0.5, 0.42, 0.18, 0.08);
      const mouth = NH.Parts.sph(0.07, darkMat, 8);
      mouth.position.set(0, 0.34, 0.46); mouth.scale.set(1.4, 0.7, 0.4);
      g.add(mouth);
      const drip = NH.Parts.sph(0.09, bodyMat, 8);
      drip.position.set(0.3, 0.12, 0.3); drip.scale.set(1, 1.6, 1);
      g.add(drip);
      root.add(g);
      parts.body = g;
    } else if (kind === 'goblin'){
      const g = new THREE.Group();
      const b = NH.Parts.capsule(0.3, 0.28, bodyMat, 14);
      b.position.y = 0.62; b.scale.set(1, 1, 0.9);
      g.add(b);
      const head = NH.Parts.sph(0.34, bodyMat, 16);
      head.position.y = 1.08; head.scale.set(1.05, 1, 0.95);
      g.add(head);
      for (const s of [-1, 1]){
        const ear = NH.Parts.cone(0.13, 0.34, bodyMat, 8);
        ear.position.set(s * 0.33, 1.2, 0); ear.rotation.z = s * 1.05;
        g.add(ear);
      }
      eyes(g, 1.12, 0.3, 0.14, 0.075, '#ffd6a0');
      const brow = NH.Parts.box(0.34, 0.05, 0.06, darkMat);
      brow.position.set(0, 1.22, 0.3); brow.rotation.z = 0.14; g.add(brow);
      const mouth = NH.Parts.box(0.18, 0.06, 0.05, darkMat);
      mouth.position.set(0, 0.98, 0.32); g.add(mouth);
      const club = NH.Parts.cyl(0.05, 0.07, 0.5, NH_Parts_wood());
      club.position.set(0.42, 0.7, 0.1); club.rotation.z = -0.5;
      g.add(club);
      const knob = NH.Parts.sph(0.12, darkMat, 10); knob.position.set(0.55, 0.94, 0.12); g.add(knob);
      for (const s of [-1, 1]){
        const leg = NH.Parts.capsule(0.1, 0.14, darkMat, 8);
        leg.position.set(s * 0.16, 0.2, 0); g.add(leg);
      }
      root.add(g);
      parts.body = g;
    } else if (kind === 'boar'){
      const g = new THREE.Group();
      const b = NH.Parts.capsule(0.36, 0.4, bodyMat, 14);
      b.rotation.z = Math.PI / 2; b.position.y = 0.62;
      g.add(b);
      const head = NH.Parts.sph(0.3, bodyMat, 14);
      head.position.set(0, 0.66, 0.55); g.add(head);
      const snout = NH.Parts.sph(0.14, accentMat, 10);
      snout.position.set(0, 0.6, 0.82); snout.scale.set(1, 0.8, 1.2); g.add(snout);
      for (const s of [-1, 1]){
        const tusk = NH.Parts.cone(0.05, 0.16, NH.Parts.clay('#fff6e0', { roughness: 0.5 }), 6);
        tusk.position.set(s * 0.14, 0.55, 0.86); tusk.rotation.x = -0.6; tusk.rotation.z = s * 0.2; g.add(tusk);
        const ear = NH.Parts.cone(0.1, 0.16, bodyMat, 6);
        ear.position.set(s * 0.2, 0.86, 0.5); ear.rotation.z = s * 0.5; g.add(ear);
      }
      eyes(g, 0.72, 0.76, 0.13, 0.06);
      for (const s of [-1, 1]){
        for (const f of [0.3, -0.3]){
          const leg = NH.Parts.capsule(0.09, 0.16, darkMat, 8);
          leg.position.set(s * 0.22, 0.24, f); g.add(leg);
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
      const b = NH.Parts.sph(1.15, bodyMat, 22);
      b.scale.set(1, 0.8, 1); b.position.y = 0.95; g.add(b);
      const shine = NH.Parts.sph(0.3, NH.Parts.clay('#ffffff', { transparent: true, opacity: 0.3, roughness: 0.2 }), 12);
      shine.position.set(-0.4, 1.4, 0.75); g.add(shine);
      eyes(g, 1.1, 0.95, 0.34, 0.17, '#c9ffe6');
      const mouth = NH.Parts.sph(0.2, darkMat, 10);
      mouth.position.set(0, 0.82, 1.02); mouth.scale.set(1.5, 0.8, 0.4); g.add(mouth);
      const crown = new THREE.Group(); crown.position.y = 1.72;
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
      /* 커다란 발톱 */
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
    if (parts.bodyG) NH.Parts.addOutline(parts.bodyG, 0.3, 1.06);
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
          const k = st.moving ? Math.abs(Math.sin(t * 7)) : Math.abs(Math.sin(t * 2.2)) * 0.35;
          g.scale.set(1 + k * 0.1, 1 - k * 0.12, 1 + k * 0.1);
          g.position.y = k * 0.12;
        } else if (kind === 'goblin' || kind === 'bogcat' || kind === 'starcat'){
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
          g.scale.setScalar(1 + 0.08 * Math.sin(w * Math.PI));
        } else if (st.attackAnim > 0){
          const k = st.attackAnim;
          g.rotation.x = 0.4 * Math.sin(k * Math.PI);
          g.position.z = 0.25 * Math.sin(k * Math.PI);
        } else {
          g.rotation.x += (0 - g.rotation.x) * Math.min(1, dt * 8);
          if (!st.windup) g.position.z += (0 - g.position.z) * Math.min(1, dt * 6);
          if (!st.moving && kind !== 'slime' && kind !== 'bossSlime') g.scale.setScalar(1);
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

/* 나무 재질 헬퍼 (고블린 몽둥이) */
function NH_Parts_wood(){
  return window.NH.Parts.clay('#8a5a34', { roughness: 0.85 });
}
