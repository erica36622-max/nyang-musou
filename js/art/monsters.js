/* ============================================================
 * 냥이 무쌍 · 몬스터 3D 모델 (점토 피규어 스타일)
 * 슬라임 = 젤리 물방울(Lathe) + 코어 / 고블린 = 투구·몽둥이·방패 / 멧돼지 = 갈기·엄니
 * ============================================================ */
window.NH = window.NH || {};

NH.Monsters = {
  /* ============================================================
   * 9-5차: 절차적 캔버스 텍스처 (흰 바탕 + 무늬 → 재질 색으로 염색)
   * ============================================================ */
  tex(kind){
    this._tex = this._tex || {};
    if (this._tex[kind]) return this._tex[kind];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    if (kind === 'mushcap'){
      for (let i = 0; i < 16; i++){
        const x = Math.random() * 128, y = Math.random() * 128, r = 5 + Math.random() * 11;
        g.fillStyle = 'rgba(255,255,255,0.95)';
        g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
        g.strokeStyle = 'rgba(120,60,90,0.22)'; g.lineWidth = 2; g.stroke();
      }
      for (let i = 0; i < 120; i++){
        g.fillStyle = 'rgba(90,40,70,' + (0.03 + Math.random() * 0.08) + ')';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2.6, 0, 6.3); g.fill();
      }
    } else if (kind === 'crystal'){
      for (let i = 0; i < 22; i++){
        g.strokeStyle = 'rgba(255,255,255,' + (0.25 + Math.random() * 0.5) + ')';
        g.lineWidth = 1.5 + Math.random() * 3;
        g.beginPath();
        const x = Math.random() * 128, y = Math.random() * 128;
        g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 70); g.stroke();
      }
      for (let i = 0; i < 30; i++){
        g.fillStyle = 'rgba(255,255,255,' + (0.2 + Math.random() * 0.5) + ')';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 4, 0, 6.3); g.fill();
      }
    } else if (kind === 'fur'){
      for (let i = 0; i < 300; i++){
        const x = Math.random() * 128, y = Math.random() * 128;
        g.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(90,110,140,0.16)';
        g.lineWidth = 1 + Math.random() * 1.6;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 8, y + 6 + Math.random() * 9); g.stroke();
      }
    } else if (kind === 'snow'){
      for (let i = 0; i < 240; i++){
        g.fillStyle = Math.random() > 0.4 ? 'rgba(255,255,255,0.85)' : 'rgba(150,200,225,0.22)';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3.4, 0, 6.3); g.fill();
      }
    } else if (kind === 'magma'){
      for (let i = 0; i < 26; i++){
        g.strokeStyle = 'rgba(255,240,180,' + (0.35 + Math.random() * 0.5) + ')';
        g.lineWidth = 1.5 + Math.random() * 3.2;
        let x = Math.random() * 128, y = Math.random() * 128;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 4; k++){ x += (Math.random() - 0.5) * 46; y += (Math.random() - 0.5) * 46; g.lineTo(x, y); }
        g.stroke();
      }
    } else if (kind === 'void'){
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 90; i++){
        g.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.65) + ')';
        const r = Math.random() > 0.86 ? 3 : 1.2;
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, r, 0, 6.3); g.fill();
      }
    } else if (kind === 'plate'){
      for (let r = 0; r < 4; r++){
        for (let q = 0; q < 4; q++){
          g.strokeStyle = 'rgba(40,44,60,0.30)'; g.lineWidth = 2.4;
          g.strokeRect(q * 32 + 2, r * 32 + 2, 28, 28);
          g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(q * 32 + 5, r * 32 + 5, 22, 6);
        }
      }
      for (let i = 0; i < 40; i++){
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1.6, 0, 6.3); g.fill();
      }
    } else if (kind === 'scale'){
      for (let r = 0; r < 10; r++){
        for (let q = 0; q < 10; q++){
          const x = q * 13 + (r % 2) * 6, y = r * 13;
          g.strokeStyle = 'rgba(60,30,20,0.22)'; g.lineWidth = 1.6;
          g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI); g.stroke();
        }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    this._tex[kind] = t;
    return t;
  },

  /* ============================================================
   * 9-5차: 재질 풀 — 같은 색/옵션의 재질을 개체 간에 회수·재사용
   * (피격 플래시가 개별로 동작하도록 재질은 개체마다 하나씩 빌려 쓴다)
   * ============================================================ */
  _pool: {},
  mat(C, o, token){
    o = o || {};
    const key = (C || '#fff') + '|' + (token || 'base');
    const arr = (this._pool[key] = this._pool[key] || []);
    let m = arr.pop();
    if (!m){
      m = NH.Parts.clay(C, o);
      m.userData._poolKey = key;
    } else if (m.userData._e){
      m.emissive.setHex(m.userData._e.c);
      m.emissiveIntensity = m.userData._e.i;
      delete m.userData._e;
    }
    m.transparent = !!o.transparent;
    m.opacity = o.opacity == null ? 1 : o.opacity;
    m.map = o.map || null;
    m.emissive.set(o.emissive || 0x000000);
    m.emissiveIntensity = o.emissiveIntensity == null ? (o.emissive ? 0.6 : 1) : o.emissiveIntensity;
    return m;
  },
  release(mats){
    if (!mats) return;
    for (const m of mats){
      const k = m && m.userData && m.userData._poolKey;
      if (!k) continue;
      const arr = (this._pool[k] = this._pool[k] || []);
      if (arr.length < 24 && arr.indexOf(m) < 0) arr.push(m);
    }
  },
  poolSize(){ let n = 0; for (const k in this._pool) n += this._pool[k].length; return n; },

  build(kind, color, scale, opts){
    const OPT = opts || {};
    const M = (c, o, t) => NH.Monsters.mat(c, o, t);
    const TX = (k) => NH.Monsters.tex(k);
    /* 9-5차: 박쥐형 날개 (모든 날개 개체가 같은 지오메트리를 공유) */
    const wingGeo = () => NH.Parts.geo('batwing', () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0.06);
      s.quadraticCurveTo(0.34, 0.24, 0.54, 0.02);
      s.quadraticCurveTo(0.4, -0.1, 0.46, -0.28);
      s.quadraticCurveTo(0.24, -0.18, 0.12, -0.28);
      s.quadraticCurveTo(0.08, -0.12, 0, 0.06);
      return new THREE.ShapeGeometry(s, 6);
    });
    const makeWing = (col, token) => {
      const mt = M(col, { transparent: true, opacity: 0.95 }, token);
      mt.side = THREE.DoubleSide;
      const m = new THREE.Mesh(wingGeo(), mt);
      m.castShadow = false;
      return m;
    };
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
    } else if (kind === 'mushroom_boy'){
      /* ---- 9-5차: 붉은/보라 갓 + 흰 점박이 포자 버섯돌이 ---- */
      const g = new THREE.Group();
      const stemMat = M('#FFF1DE', {}, 'mbstem');
      const capMat = M(C, { map: TX('mushcap') }, 'mbcap' + C);
      const gillMat = M('#B06BE0', {}, 'mbgill');
      const spotMat = M('#FFF8FF', {}, 'mbspot');
      const darkMat2 = M('#3A2B44', {}, 'mbdark');
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCap(0.09, 0.1, stemMat, 10);
        leg.position.set(sd * 0.14, 0.17, 0.01);
        g.add(leg);
        const foot = NH.Parts.gSph(0.11, M('#EFD9C0', {}, 'mbfoot'), 12);
        foot.position.set(sd * 0.15, 0.05, 0.05);
        foot.scale.set(1, 0.55, 1.2);
        g.add(foot);
      }
      const stem = NH.Parts.gCap(0.19, 0.22, stemMat, 14);
      stem.position.y = 0.42;
      stem.scale.set(1, 1.05, 1);
      g.add(stem);
      /* 갓 아래 보랏빛 아가미 */
      const gills = NH.Parts.gCyl(0.3, 0.2, 0.07, gillMat, 20);
      gills.position.y = 0.69;
      g.add(gills);
      /* 갓 + 처마 (얼굴이 가리지 않게 뒤로 살짝 젖혀진다) */
      const cap = NH.Parts.gSph(0.37, capMat, 22);
      cap.scale.set(1.1, 0.72, 1.1);
      cap.position.set(0, 0.8, -0.03);
      cap.rotation.x = -0.16;
      g.add(cap);
      const eave = NH.Parts.gTorus(0.33, 0.055, capMat, 24);
      eave.rotation.x = Math.PI / 2 - 0.16;
      eave.position.set(0, 0.69, -0.03);
      g.add(eave);
      for (let i = 0; i < 5; i++){
        const a = (i / 5) * Math.PI * 2 + 0.5;
        const r = 0.14 + (i % 3) * 0.07;
        const sp = NH.Parts.gSph(0.06 - (i % 2) * 0.012, spotMat, 10);
        sp.position.set(Math.cos(a) * r, 0.92 - r * 0.28, Math.sin(a) * r - 0.03);
        sp.scale.set(1, 0.5, 1);
        g.add(sp);
      }
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.062, M('#FFFFFF', {}, 'mbeye'), 10);
        eye.position.set(sd * 0.095, 0.48, 0.18);
        eye.scale.set(1, 1.15, 0.7);
        g.add(eye);
        const pupil = NH.Parts.gSph(0.033, darkMat2, 8);
        pupil.position.set(sd * 0.095, 0.48, 0.225);
        g.add(pupil);
        const blush = NH.Parts.gSph(0.033, M('#FFB3C8', { transparent: true, opacity: 0.65 }, 'mbblush'), 8);
        blush.position.set(sd * 0.17, 0.41, 0.14);
        blush.scale.set(1, 0.6, 0.3);
        g.add(blush);
      }
      const mouth = NH.Parts.gSph(0.035, darkMat2, 8);
      mouth.position.set(0, 0.39, 0.2);
      mouth.scale.set(1.5, 0.8, 0.5);
      g.add(mouth);
      for (const sd of [-1, 1]){
        const arm = NH.Parts.gCap(0.042, 0.1, stemMat, 8);
        arm.position.set(sd * 0.24, 0.44, 0.02);
        arm.rotation.z = sd * 0.55;
        g.add(arm);
      }
      const sporeGlow = NH.Parts.glowSprite('#FFD1F0', 0.95, 0.3);
      sporeGlow.position.set(0, 0.72, 0);
      g.add(sporeGlow);
      parts.sporeGlow = sporeGlow;
      root.add(g);
      parts.body = g;
      parts.cap = cap; parts.eave = eave;
    } else if (kind === 'mushroom_king'){
      /* ---- 9-5차 시그니처: 거대 왕관 버섯 / 포자 대장 ---- */
      const g = new THREE.Group();
      const stemMat = M('#FFE9D2', {}, 'mkstem');
      const capMat = M(C, { map: TX('mushcap') }, 'mkcap');
      const redMat = M('#E8567A', { map: TX('mushcap') }, 'mkred');
      const gillMat = M('#F0C8FF', {}, 'mkgill');
      const goldMat2 = M('#FFCF5C', { emissive: '#7A4A00', emissiveIntensity: 0.35 }, 'mkgold');
      const darkMat2 = M('#3A2B44', {}, 'mkdark');
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCap(0.15, 0.18, stemMat, 12);
        leg.position.set(sd * 0.24, 0.26, 0.02);
        g.add(leg);
        const foot = NH.Parts.gSph(0.19, M('#EBD3B8', {}, 'mkfoot'), 14);
        foot.position.set(sd * 0.25, 0.08, 0.08);
        foot.scale.set(1, 0.5, 1.25);
        g.add(foot);
      }
      const belly = NH.Parts.gSph(0.44, stemMat, 20);
      belly.position.y = 0.72;
      belly.scale.set(1, 1.02, 1);
      g.add(belly);
      /* 포자 주머니(배) 무늬 */
      for (let i = 0; i < 6; i++){
        const sp = NH.Parts.gSph(0.045, M('#D8B6F0', { emissive: '#B06BE0', emissiveIntensity: 0.6 }, 'mkbellydot'), 8);
        const a = (i / 6) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.3, 0.72 + Math.sin(a * 2) * 0.16, Math.sin(a) * 0.3 + 0.06);
        g.add(sp);
      }
      const gills = NH.Parts.gCyl(0.56, 0.36, 0.12, gillMat, 22);
      gills.position.y = 1.16;
      g.add(gills);
      const cap = NH.Parts.gSph(0.64, capMat, 26);
      cap.scale.set(1.12, 0.84, 1.12);
      cap.position.set(0, 1.42, -0.04);
      cap.rotation.x = -0.1;
      g.add(cap);
      const capBand = NH.Parts.gTorus(0.58, 0.085, redMat, 26);
      capBand.rotation.x = Math.PI / 2 - 0.1;
      capBand.position.set(0, 1.17, -0.04);
      g.add(capBand);
      for (let i = 0; i < 8; i++){
        const a = (i / 8) * Math.PI * 2 + 0.3;
        const r = 0.2 + (i % 3) * 0.14;
        const sp = NH.Parts.gSph(0.09 - (i % 2) * 0.02, M('#FFF8FF', {}, 'mkspot'), 10);
        sp.position.set(Math.cos(a) * r, 1.66 - r * 0.36, Math.sin(a) * r - 0.04);
        sp.scale.set(1, 0.45, 1);
        g.add(sp);
      }
      /* 금관 */
      const crown = new THREE.Group();
      crown.position.y = 1.88;
      crown.add(NH.Parts.gCyl(0.34, 0.37, 0.16, goldMat2, 16));
      for (let i = 0; i < 5; i++){
        const sp = NH.Parts.gCone(0.08, 0.26, goldMat2, 6);
        const a = (i / 5) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.28, 0.18, Math.sin(a) * 0.28);
        crown.add(sp);
      }
      const jewel = NH.Parts.gSph(0.07, M('#FF5D8F', { emissive: '#FF5D8F', emissiveIntensity: 1 }, 'mkjewel'), 8);
      jewel.position.set(0, 0.03, 0.34);
      crown.add(jewel);
      g.add(crown); parts.crown = crown;
      /* 얼굴 */
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.085, M('#FFFFFF', { emissive: '#FFEEFF', emissiveIntensity: 0.4 }, 'mkeye'), 10);
        eye.position.set(sd * 0.16, 0.8, 0.4);
        eye.scale.set(1, 1.2, 0.65);
        g.add(eye);
        const pupil = NH.Parts.gSph(0.045, darkMat2, 8);
        pupil.position.set(sd * 0.16, 0.79, 0.45);
        g.add(pupil);
        const brow = NH.Parts.gBox(0.2, 0.05, 0.05, darkMat2);
        brow.position.set(sd * 0.17, 0.93, 0.4);
        brow.rotation.z = sd * 0.4;
        g.add(brow);
      }
      const mouth = NH.Parts.gBox(0.24, 0.07, 0.06, darkMat2);
      mouth.position.set(0, 0.63, 0.42);
      g.add(mouth);
      for (const sd of [-1, 1]){
        const tusk = NH.Parts.gCone(0.038, 0.12, M('#FFF4D8', {}, 'mktusk'), 4);
        tusk.position.set(sd * 0.1, 0.59, 0.43);
        g.add(tusk);
        /* 짧은 팔 + 포자 구슬 */
        const arm = NH.Parts.gCap(0.075, 0.2, stemMat, 8);
        arm.position.set(sd * 0.5, 0.78, 0.04);
        arm.rotation.z = sd * 0.7;
        g.add(arm);
        const puff = NH.Parts.glowSprite('#E0A8FF', 0.8, 0.45);
        puff.position.set(sd * 0.62, 0.6, 0.06);
        g.add(puff);
      }
      root.add(g);
      parts.body = g;
      parts.cap = cap;
    } else if (kind === 'forest_goblin'){
      /* ---- 9-5차: 짚모자 + 나무 몽둥이 숲 고블린 ---- */
      const g = new THREE.Group();
      const skin = M(C, {}, 'fgs' + C);
      const cloth = M('#B06A3B', {}, 'fgcloth');
      const straw = M('#E8B04B', { map: TX('fur') }, 'fgstraw');
      const wood = M('#8A5A34', {}, 'fgwood');
      const leather = M('#6B4A2A', {}, 'fgleather');
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCap(0.09, 0.12, skin, 10);
        leg.position.set(sd * 0.14, 0.19, 0);
        g.add(leg);
        const foot = NH.Parts.gCap(0.09, 0.04, leather, 8);
        foot.position.set(sd * 0.14, 0.05, 0.06);
        foot.rotation.x = Math.PI / 2;
        g.add(foot);
      }
      const torso = NH.Parts.gCap(0.25, 0.2, skin, 14);
      torso.position.y = 0.6;
      torso.rotation.x = 0.1;
      g.add(torso);
      const vest = NH.Parts.gCyl(0.26, 0.29, 0.24, cloth, 12);
      vest.position.y = 0.58;
      g.add(vest);
      const belt = NH.Parts.gTorus(0.27, 0.035, leather, 16);
      belt.rotation.x = Math.PI / 2; belt.position.y = 0.46;
      g.add(belt);
      const head = NH.Parts.gSph(0.29, skin, 16);
      head.position.set(0, 1.0, 0.02);
      head.scale.set(1.06, 0.96, 1);
      g.add(head);
      for (const sd of [-1, 1]){
        const ear = NH.Parts.gCone(0.1, 0.32, skin, 6);
        ear.position.set(sd * 0.29, 1.1, -0.02);
        ear.rotation.z = sd * 1.12;
        g.add(ear);
        const eye = NH.Parts.gSph(0.056, M('#FFFFFF', {}, 'fgeye'), 8);
        eye.position.set(sd * 0.11, 1.02, 0.26);
        g.add(eye);
        const pupil = NH.Parts.gSph(0.027, M('#231A33', {}, 'fgpupil'), 6);
        pupil.position.set(sd * 0.11, 1.02, 0.3);
        g.add(pupil);
        const brow = NH.Parts.gBox(0.14, 0.045, 0.05, M('#4A3A2A', {}, 'fgbrow'));
        brow.position.set(sd * 0.12, 1.1, 0.27);
        brow.rotation.z = sd * 0.4;
        g.add(brow);
      }
      const nose = NH.Parts.gCone(0.055, 0.15, skin, 5);
      nose.position.set(0, 0.96, 0.3); nose.rotation.x = 1.4;
      g.add(nose);
      const mouth = NH.Parts.gBox(0.16, 0.05, 0.05, M('#3A2B44', {}, 'fgmouth'));
      mouth.position.set(0, 0.9, 0.28);
      g.add(mouth);
      for (const sd of [-1, 1]){
        const tusk = NH.Parts.gCone(0.024, 0.08, M('#FFF4D8', {}, 'fgtusk'), 4);
        tusk.position.set(sd * 0.06, 0.87, 0.29);
        g.add(tusk);
      }
      /* 짚모자 */
      const hat = new THREE.Group();
      hat.position.y = 1.2;
      hat.add(NH.Parts.gCyl(0.44, 0.44, 0.045, straw, 18));
      const hatTop = NH.Parts.gCone(0.26, 0.26, straw, 14);
      hatTop.position.y = 0.14;
      hat.add(hatTop);
      const hatBand = NH.Parts.gTorus(0.27, 0.03, cloth, 16);
      hatBand.rotation.x = Math.PI / 2; hatBand.position.y = 0.05;
      hat.add(hatBand);
      hat.rotation.z = 0.1;
      g.add(hat); parts.hat = hat;
      /* 팔 + 몽둥이 */
      const armR = new THREE.Group(); armR.position.set(0.29, 0.76, 0.03);
      const armRm = NH.Parts.gCap(0.08, 0.18, skin, 8); armRm.position.y = -0.12; armR.add(armRm);
      const club = new THREE.Group(); club.position.set(0.02, -0.26, 0.03); club.rotation.set(0.15, 0, -0.3);
      const handle = NH.Parts.gCyl(0.042, 0.055, 0.5, wood, 6); handle.position.y = 0.16; club.add(handle);
      const knob = NH.Parts.gIco(0.14, M('#6B4620', { map: TX('fur') }, 'fgknob'), 0); knob.position.y = 0.44; club.add(knob);
      for (let i = 0; i < 3; i++){
        const sp = NH.Parts.gCone(0.035, 0.1, M('#8A94A6', {}, 'fgspike'), 4);
        const a = (i / 3) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.11, 0.44, Math.sin(a) * 0.11);
        sp.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
        club.add(sp);
      }
      armR.add(club);
      armR.rotation.z = -0.28;
      g.add(armR); parts.armR = armR;
      const armL = new THREE.Group(); armL.position.set(-0.29, 0.76, 0.03);
      const armLm = NH.Parts.gCap(0.08, 0.18, skin, 8); armLm.position.y = -0.12; armL.add(armLm);
      const hand = NH.Parts.gSph(0.1, skin, 8); hand.position.y = -0.26; armL.add(hand);
      armL.rotation.z = 0.4; g.add(armL); parts.armL = armL;
      const pouch = NH.Parts.gSph(0.13, leather, 10);
      pouch.position.set(-0.24, 0.5, -0.1); pouch.scale.set(1, 0.9, 0.8);
      g.add(pouch);
      root.add(g);
      parts.body = g;
    } else if (kind === 'mist_wisp'){
      /* ---- 9-5차: 반투명 발광 안개 위습 ---- */
      const g = new THREE.Group();
      const GC = C || '#B9F5E4';
      const shell = M(GC, { transparent: true, opacity: 0.42, emissive: GC, emissiveIntensity: 0.9 }, 'mwshell' + GC);
      const coreMat = M('#FFFFFF', { emissive: GC, emissiveIntensity: 1.6 }, 'mwcore' + GC);
      const orb = NH.Parts.gSph(0.34, shell, 18);
      orb.position.y = 0.66;
      g.add(orb);
      const core = NH.Parts.gSph(0.15, coreMat, 14);
      core.position.y = 0.66;
      g.add(core);
      const glow = NH.Parts.glowSprite(GC, 1.7, 0.5);
      glow.position.y = 0.66;
      g.add(glow);
      for (let i = 0; i < 4; i++){
        const t2 = NH.Parts.gCone(0.085 - i * 0.012, 0.3 + i * 0.04, shell, 8);
        const a = (i / 4) * Math.PI * 2;
        t2.position.set(Math.cos(a) * 0.15, 0.34 - i * 0.02, Math.sin(a) * 0.15);
        t2.rotation.set(Math.PI, Math.cos(a) * 0.22, Math.sin(a) * 0.22);
        g.add(t2);
      }
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.05, M('#FFFFFF', { emissive: '#E6FFF8', emissiveIntensity: 1.2 }, 'mweye'), 8);
        eye.position.set(sd * 0.1, 0.7, 0.29);
        eye.scale.set(1, 1.35, 0.6);
        g.add(eye);
      }
      parts.motes = [];
      const moteMat = M(GC, { transparent: true, opacity: 0.8, emissive: GC, emissiveIntensity: 1.1 }, 'mwmote' + GC);
      for (let i = 0; i < 5; i++){
        const mo = NH.Parts.gSph(0.036, moteMat, 6);
        const a = (i / 5) * Math.PI * 2;
        mo.position.set(Math.cos(a) * 0.46, 0.64 + (i % 2) * 0.14, Math.sin(a) * 0.46);
        mo.userData.a = a;
        g.add(mo); parts.motes.push(mo);
      }
      root.add(g);
      parts.body = g; parts.core = core; parts.glow = glow;
    } else if (kind === 'lantern_imp'){
      /* ---- 9-5차: 랜턴을 든 임프 ---- */
      const g = new THREE.Group();
      const skin = M(C, {}, 'lis' + C);
      const iron = M('#5B5A66', {}, 'liiron');
      const lampMat = M('#FFE066', { emissive: '#FFC93C', emissiveIntensity: 1.5 }, 'lilamp');
      const dark2 = M('#2B2440', {}, 'lidark');
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCap(0.075, 0.1, skin, 8);
        leg.position.set(sd * 0.12, 0.16, 0);
        g.add(leg);
        const foot = NH.Parts.gSph(0.09, iron, 8);
        foot.position.set(sd * 0.12, 0.04, 0.05); foot.scale.set(1, 0.55, 1.3);
        g.add(foot);
      }
      const body = NH.Parts.gCap(0.24, 0.22, skin, 14);
      body.position.y = 0.56;
      g.add(body);
      const head = NH.Parts.gSph(0.27, skin, 16);
      head.position.set(0, 0.96, 0.02);
      g.add(head);
      for (const sd of [-1, 1]){
        const horn = NH.Parts.gCone(0.055, 0.2, M('#FFE9C4', {}, 'lihorn'), 6);
        horn.position.set(sd * 0.16, 1.16, -0.02);
        horn.rotation.z = sd * 0.4;
        g.add(horn);
        const ear = NH.Parts.gCone(0.075, 0.24, skin, 6);
        ear.position.set(sd * 0.28, 1.0, -0.02);
        ear.rotation.z = sd * 1.3;
        g.add(ear);
        const eye = NH.Parts.gSph(0.05, M('#FFFFFF', { emissive: '#FFE9A0', emissiveIntensity: 1.1 }, 'lieye'), 8);
        eye.position.set(sd * 0.1, 0.98, 0.24);
        g.add(eye);
        const pupil = NH.Parts.gSph(0.024, dark2, 6);
        pupil.position.set(sd * 0.1, 0.98, 0.27);
        g.add(pupil);
      }
      const grin = NH.Parts.gBox(0.2, 0.05, 0.05, dark2);
      grin.position.set(0, 0.87, 0.24);
      g.add(grin);
      for (const sd of [-1, 1]){
        const tusk = NH.Parts.gCone(0.022, 0.07, M('#FFF4D8', {}, 'litusk'), 4);
        tusk.position.set(sd * 0.07, 0.84, 0.25);
        g.add(tusk);
      }
      /* 날개 */
      const wingL = makeWing('#5B3A63', 'liwing');
      wingL.position.set(-0.2, 0.72, -0.1);
      wingL.rotation.y = 0.5; wingL.rotation.z = 0.25;
      g.add(wingL);
      const wingR = makeWing('#5B3A63', 'liwing');
      wingR.position.set(0.2, 0.72, -0.1);
      wingR.rotation.y = -0.5; wingR.rotation.z = -0.25;
      wingR.scale.x = -1;
      g.add(wingR);
      parts.wingL = wingL; parts.wingR = wingR;
      /* 꼬리 (끝에 불꽃) */
      const tail = NH.Parts.gCap(0.035, 0.28, skin, 6);
      tail.position.set(0, 0.42, -0.24);
      tail.rotation.x = -0.9;
      g.add(tail);
      const tailFlame = NH.Parts.gSph(0.06, M('#FFA24C', { emissive: '#FF7A3C', emissiveIntensity: 1.4 }, 'litailflame'), 8);
      tailFlame.position.set(0, 0.5, -0.42);
      g.add(tailFlame);
      /* 랜턴을 든 팔 */
      const armR = new THREE.Group(); armR.position.set(0.26, 0.7, 0.05);
      const armRm = NH.Parts.gCap(0.055, 0.16, skin, 8); armRm.position.y = -0.1; armR.add(armRm);
      const lantern = new THREE.Group(); lantern.position.set(0.02, -0.3, 0.06);
      lantern.add(NH.Parts.gCyl(0.1, 0.12, 0.16, lampMat, 10));
      const cageTop = NH.Parts.gCone(0.13, 0.08, iron, 8); cageTop.position.y = 0.11; lantern.add(cageTop);
      const cageBot = NH.Parts.gCyl(0.12, 0.13, 0.03, iron, 10); cageBot.position.y = -0.09; lantern.add(cageBot);
      for (let i = 0; i < 3; i++){
        const bar = NH.Parts.gBox(0.018, 0.18, 0.018, iron);
        const a = (i / 3) * Math.PI * 2;
        bar.position.set(Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11);
        lantern.add(bar);
      }
      const lGlow = NH.Parts.glowSprite('#FFE066', 0.9, 0.55);
      lantern.add(lGlow);
      armR.add(lantern);
      armR.rotation.z = -0.35;
      g.add(armR); parts.armR = armR; parts.lantern = lantern; parts.light = lGlow;
      const armL = NH.Parts.gCap(0.055, 0.18, skin, 8);
      armL.position.set(-0.24, 0.58, 0.05);
      armL.rotation.z = 0.6;
      g.add(armL);
      root.add(g);
      parts.body = g;
    } else if (kind === 'lantern_knight'){
      /* ---- 9-5차 시그니처: 푸른불꽃 랜턴 유령 기사 ---- */
      const g = new THREE.Group();
      const FL = C || '#7FE3FF';
      const armor = M('#4A5875', { map: TX('plate') }, 'lkarmor');
      const trim = M('#9FB4D8', { emissive: '#1B3A5C', emissiveIntensity: 0.25 }, 'lktrim');
      const ghost = M('#8FD8F0', { transparent: true, opacity: 0.55, emissive: FL, emissiveIntensity: 0.5 }, 'lkghost');
      const flameMat = M(FL, { transparent: true, opacity: 0.85, emissive: FL, emissiveIntensity: 1.7 }, 'lkflame' + FL);
      const faceMat = M('#101828', { emissive: '#2A4A6A', emissiveIntensity: 0.5 }, 'lkface');
      /* 떠 있는 하반신 (망토 꼬리) */
      const skirt = NH.Parts.gCone(0.44, 0.7, ghost, 14);
      skirt.position.y = 0.5;
      skirt.rotation.x = Math.PI;
      g.add(skirt);
      const torso = NH.Parts.gCap(0.32, 0.3, armor, 14);
      torso.position.y = 1.0;
      g.add(torso);
      const chest = NH.Parts.gSph(0.3, trim, 14);
      chest.position.set(0, 1.08, 0.16);
      chest.scale.set(1, 0.8, 0.5);
      g.add(chest);
      const coreGlow = NH.Parts.glowSprite(FL, 1.0, 0.5);
      coreGlow.position.set(0, 1.08, 0.3);
      g.add(coreGlow);
      for (const sd of [-1, 1]){
        const pauldron = NH.Parts.gSph(0.19, armor, 12);
        pauldron.position.set(sd * 0.34, 1.18, 0);
        pauldron.scale.set(1.05, 0.75, 1.05);
        g.add(pauldron);
        const spike = NH.Parts.gCone(0.07, 0.22, trim, 5);
        spike.position.set(sd * 0.34, 1.36, 0);
        spike.rotation.z = sd * 0.3;
        g.add(spike);
      }
      /* 투구 + 푸른 불꽃 깃 */
      const helm = NH.Parts.gSph(0.28, armor, 14);
      helm.position.set(0, 1.48, 0);
      helm.scale.set(1.04, 1.05, 1);
      g.add(helm);
      const visor = NH.Parts.gBox(0.34, 0.08, 0.1, faceMat);
      visor.position.set(0, 1.48, 0.24);
      g.add(visor);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.045, M(FL, { emissive: FL, emissiveIntensity: 1.8 }, 'lkflame' + FL), 8);
        eye.position.set(sd * 0.09, 1.48, 0.29);
        g.add(eye);
      }
      const plume = NH.Parts.gCone(0.11, 0.44, flameMat, 8);
      plume.position.set(0, 1.82, -0.04);
      plume.rotation.x = -0.2;
      g.add(plume);
      parts.plume = plume;
      /* 푸른 불꽃 망토 */
      const capeGeo = NH.Parts.geo('lkCape', () => {
        const cg = new THREE.PlaneGeometry(0.92, 0.94, 6, 6);
        const cp = cg.attributes.position;
        for (let i = 0; i < cp.count; i++){
          const x = cp.getX(i), y = cp.getY(i);
          cp.setZ(i, Math.sin(x * 4.2) * 0.06 + Math.max(0, -y) * 0.1);
        }
        cg.computeVertexNormals();
        return cg;
      });
      const capeMat = M(FL, { transparent: true, opacity: 0.5, emissive: FL, emissiveIntensity: 1.2 }, 'lkflame' + FL);
      capeMat.side = THREE.DoubleSide;
      const cape = new THREE.Mesh(capeGeo, capeMat);
      cape.position.set(0, 1.1, -0.28);
      cape.rotation.x = 0.16;
      cape.userData.noOutline = true;
      g.add(cape);
      parts.cape = cape;
      /* 팔 + 랜턴 */
      const armR = new THREE.Group(); armR.position.set(0.36, 1.1, 0.02);
      const armRm = NH.Parts.gCap(0.08, 0.26, armor, 10); armRm.position.y = -0.16; armR.add(armRm);
      const lantern = new THREE.Group(); lantern.position.set(0.04, -0.46, 0.06);
      lantern.add(NH.Parts.gCyl(0.15, 0.17, 0.26, M(FL, { emissive: FL, emissiveIntensity: 1.6 }, 'lkflame' + FL), 12));
      const cTop = NH.Parts.gCone(0.19, 0.12, trim, 8); cTop.position.y = 0.18; lantern.add(cTop);
      const cBot = NH.Parts.gCyl(0.17, 0.19, 0.05, trim, 12); cBot.position.y = -0.16; lantern.add(cBot);
      const cRing = NH.Parts.gTorus(0.17, 0.025, trim, 14); cRing.rotation.x = Math.PI / 2; lantern.add(cRing);
      const lGlow = NH.Parts.glowSprite(FL, 1.5, 0.6);
      lantern.add(lGlow);
      armR.add(lantern);
      armR.rotation.z = -0.3;
      g.add(armR); parts.armR = armR; parts.lantern = lantern; parts.light = lGlow;
      /* 검 */
      const sword = new THREE.Group(); sword.position.set(-0.4, 1.0, 0.08); sword.rotation.z = 0.25;
      const blade = NH.Parts.gBox(0.07, 0.9, 0.02, trim); blade.position.y = 0.3; sword.add(blade);
      const guard = NH.Parts.gBox(0.26, 0.05, 0.06, M('#FFCF5C', { emissive: '#7A4A00', emissiveIntensity: 0.3 }, 'lkgold')); guard.position.y = -0.16; sword.add(guard);
      const grip = NH.Parts.gCyl(0.035, 0.035, 0.2, faceMat, 6); grip.position.y = -0.28; sword.add(grip);
      g.add(sword); parts.sword = sword;
      root.add(g);
      parts.body = g;
    } else if (kind === 'golem'){
      /* ---- 9-5차: 협곡 돌 골렘 (바위 덩어리 + 수정 심) ---- */
      const g = new THREE.Group();
      const rock = M(C, { map: TX('crystal') }, 'glrock' + C);
      const rockDark = M('#6B7484', { map: TX('crystal') }, 'glrockdark');
      const moss = M('#6FBF7E', {}, 'glmoss');
      const crystal = M('#7FD4FF', { emissive: '#38BDF8', emissiveIntensity: 0.9, transparent: true, opacity: 0.92 }, 'glcrystal');
      const eyeMat2 = M('#FFE066', { emissive: '#FFB000', emissiveIntensity: 1.6 }, 'gleye');
      /* 다리 (굵은 바위 기둥) */
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCyl(0.15, 0.19, 0.24, rockDark, 8);
        leg.position.set(sd * 0.19, 0.14, 0);
        g.add(leg);
        const foot = NH.Parts.gIco(0.17, rockDark, 0);
        foot.position.set(sd * 0.19, 0.06, 0.04);
        foot.scale.set(1.1, 0.5, 1.3);
        g.add(foot);
      }
      /* 몸통 = 큰 바위 덩어리 */
      const torso = NH.Parts.gIco(0.42, rock, 0);
      torso.position.y = 0.62;
      torso.scale.set(1.08, 0.95, 0.92);
      g.add(torso);
      const belly = NH.Parts.gIco(0.26, rockDark, 0);
      belly.position.set(0, 0.46, 0.14);
      g.add(belly);
      /* 어깨 바위 */
      for (const sd of [-1, 1]){
        const sh = NH.Parts.gIco(0.22, rock, 0);
        sh.position.set(sd * 0.4, 1.0, 0);
        sh.scale.set(1.1, 0.9, 1);
        g.add(sh);
      }
      /* 팔 + 주먹 */
      const armR = new THREE.Group(); armR.position.set(0.44, 0.96, 0.02);
      const upR = NH.Parts.gCyl(0.1, 0.12, 0.28, rockDark, 7); upR.position.y = -0.14; armR.add(upR);
      const fistR = NH.Parts.gIco(0.19, rock, 0); fistR.position.y = -0.34; armR.add(fistR);
      armR.rotation.z = -0.2; g.add(armR); parts.armR = armR;
      const armL = new THREE.Group(); armL.position.set(-0.44, 0.96, 0.02);
      const upL = NH.Parts.gCyl(0.1, 0.12, 0.28, rockDark, 7); upL.position.y = -0.14; armL.add(upL);
      const fistL = NH.Parts.gIco(0.19, rock, 0); fistL.position.y = -0.34; armL.add(fistL);
      armL.rotation.z = 0.2; g.add(armL); parts.armL = armL;
      /* 머리 (작은 바위 + 균열 사이 발광 눈) */
      const head = NH.Parts.gIco(0.2, rock, 0);
      head.position.set(0, 1.16, 0.06);
      head.scale.set(1.05, 0.85, 1);
      g.add(head);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.038, eyeMat2, 8);
        eye.position.set(sd * 0.08, 1.18, 0.2);
        g.add(eye);
      }
      /* 등에 박힌 수정 (구역 테마) */
      for (let i = 0; i < 3; i++){
        const cr = NH.Parts.gIco(0.09 - i * 0.015, crystal, 0);
        cr.position.set(0, 1.02 - i * 0.12, -0.34 - i * 0.02);
        cr.scale.set(0.7, 1.7, 0.7);
        cr.rotation.z = (i - 1) * 0.24;
        g.add(cr);
      }
      const mist = NH.Parts.glowSprite('#7FD4FF', 0.9, 0.3);
      mist.position.set(0, 0.72, 0);
      g.add(mist);
      /* 이끼 */
      for (let i = 0; i < 4; i++){
        const mo = NH.Parts.gSph(0.055, moss, 8);
        const a = (i / 4) * Math.PI * 2;
        mo.position.set(Math.cos(a) * 0.34, 0.86 + (i % 2) * 0.1, Math.sin(a) * 0.3);
        mo.scale.set(1.4, 0.5, 1.2);
        g.add(mo);
      }
      root.add(g);
      parts.body = g; parts.head = head;
    } else if (kind === 'bat'){
      /* ---- 9-5차: 광산 박쥐 (날개 파닥임) ---- */
      const g = new THREE.Group();
      const fur = M(C, { map: TX('fur') }, 'batfur' + C);
      const wing = makeWing('#5B5A8A', 'batwingmat');
      const dark2 = M('#2B2440', {}, 'batdark');
      const body = NH.Parts.gSph(0.24, fur, 14);
      body.position.y = 0.86;
      body.scale.set(0.9, 1, 1.1);
      g.add(body);
      const head = NH.Parts.gSph(0.19, fur, 14);
      head.position.set(0, 1.08, 0.06);
      g.add(head);
      for (const sd of [-1, 1]){
        const ear = NH.Parts.gCone(0.08, 0.26, fur, 6);
        ear.position.set(sd * 0.12, 1.3, 0.02);
        ear.rotation.z = sd * 0.22;
        g.add(ear);
        const eye = NH.Parts.gSph(0.035, M('#FF7DF0', { emissive: '#FF3BC8', emissiveIntensity: 1.4 }, 'bateye'), 8);
        eye.position.set(sd * 0.075, 1.1, 0.2);
        g.add(eye);
        const fang = NH.Parts.gCone(0.02, 0.07, M('#FFFFFF', {}, 'batfang'), 4);
        fang.position.set(sd * 0.05, 0.98, 0.2);
        fang.rotation.x = Math.PI;
        g.add(fang);
      }
      const snout = NH.Parts.gSph(0.09, fur, 10);
      snout.position.set(0, 1.0, 0.2);
      snout.scale.set(1, 0.8, 0.9);
      g.add(snout);
      /* 날개 */
      const wingL = new THREE.Mesh(wingGeo(), wing.material);
      wingL.position.set(-0.16, 0.92, -0.02);
      wingL.rotation.z = 0.15;
      wingL.scale.set(1.15, 1.15, 1);
      g.add(wingL);
      const wingR = new THREE.Mesh(wingGeo(), wing.material);
      wingR.position.set(0.16, 0.92, -0.02);
      wingR.rotation.z = -0.15;
      wingR.scale.set(-1.15, 1.15, 1);
      g.add(wingR);
      parts.wingL = wingL; parts.wingR = wingR;
      /* 발 */
      for (const sd of [-1, 1]){
        const foot = NH.Parts.gCone(0.03, 0.12, dark2, 4);
        foot.position.set(sd * 0.08, 0.68, -0.04);
        foot.rotation.x = Math.PI;
        g.add(foot);
      }
      root.add(g);
      parts.body = g; parts.head = head;
    } else if (kind === 'mole'){
      /* ---- 9-5차: 철갑 두더지 (철판 갑주 + 드릴 발톱) ---- */
      const g = new THREE.Group();
      const fur = M(C, { map: TX('fur') }, 'mlfur' + C);
      const plate = M('#8C93A8', { map: TX('plate') }, 'mlplate');
      const plateDark = M('#5B6274', { map: TX('plate') }, 'mlplatedark');
      const claw = M('#D8DEE9', {}, 'mlclaw');
      const dark2 = M('#2B2440', {}, 'mldark');
      /* 몸통 (낮고 둥근 통) */
      const body = NH.Parts.gSph(0.34, fur, 16);
      body.position.y = 0.4;
      body.scale.set(1.15, 0.85, 1.3);
      g.add(body);
      /* 철갑 판 (등 위 3줄) */
      for (let r = 0; r < 3; r++){
        const pl = NH.Parts.gBox(0.44 - r * 0.06, 0.07, 0.2, r % 2 ? plateDark : plate);
        pl.position.set(0, 0.6 - r * 0.06, 0.2 - r * 0.18);
        pl.rotation.x = 0.12 + r * 0.12;
        g.add(pl);
      }
      /* 머리 + 코 */
      const head = NH.Parts.gSph(0.24, fur, 14);
      head.position.set(0, 0.48, 0.4);
      head.scale.set(1, 0.9, 1);
      g.add(head);
      const snout = NH.Parts.gCone(0.1, 0.22, M('#E7A8B8', {}, 'mlsnout'), 8);
      snout.position.set(0, 0.44, 0.6);
      snout.rotation.x = Math.PI / 2;
      g.add(snout);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.034, dark2, 6);
        eye.position.set(sd * 0.1, 0.56, 0.5);
        g.add(eye);
      }
      /* 드릴 발톱 앞발 */
      for (const sd of [-1, 1]){
        const arm = NH.Parts.gCap(0.08, 0.14, fur, 8);
        arm.position.set(sd * 0.28, 0.3, 0.26);
        arm.rotation.x = 1.1;
        g.add(arm);
        const drill = NH.Parts.gCone(0.1, 0.34, claw, 8);
        drill.position.set(sd * 0.28, 0.24, 0.5);
        drill.rotation.x = Math.PI / 2;
        g.add(drill);
        const ring = NH.Parts.gTorus(0.1, 0.02, plate, 10);
        ring.position.set(sd * 0.28, 0.24, 0.4);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
        const hind = NH.Parts.gSph(0.1, fur, 8);
        hind.position.set(sd * 0.26, 0.12, -0.22);
        hind.scale.set(1, 0.7, 1.2);
        g.add(hind);
      }
      const tail = NH.Parts.gCone(0.05, 0.16, M('#E7A8B8', {}, 'mlsnout'), 6);
      tail.position.set(0, 0.34, -0.42);
      tail.rotation.x = -1.1;
      g.add(tail);
      root.add(g);
      parts.body = g; parts.head = head;
    } else if (kind === 'crystal_guardian'){
      /* ---- 9-5차 시그니처: 거대 사파이어/루비 수정 수호자 ---- */
      const g = new THREE.Group();
      const sapp = M('#4FC3F7', { map: TX('crystal'), emissive: '#1E88E5', emissiveIntensity: 0.7, transparent: true, opacity: 0.95 }, 'cgsapp');
      const ruby = M('#FF5D7A', { map: TX('crystal'), emissive: '#D81B60', emissiveIntensity: 0.8 }, 'cgruby');
      const stone = M('#6B7484', { map: TX('crystal') }, 'cgstone');
      const goldMat2 = M('#FFD166', { emissive: '#7A4A00', emissiveIntensity: 0.3 }, 'cggold');
      /* 떠 있는 돌 기단 */
      const base = NH.Parts.gIco(0.5, stone, 0);
      base.position.y = 0.16; base.scale.set(1.1, 0.45, 1.1);
      g.add(base);
      /* 몸통 = 수정 기둥 */
      const core = NH.Parts.gIco(0.44, sapp, 0);
      core.position.y = 0.82;
      core.scale.set(0.95, 1.25, 0.9);
      g.add(core);
      /* 등 뒤 대형 수정 */
      for (let i = 0; i < 5; i++){
        const a = (i / 5) * Math.PI * 2;
        const sh = NH.Parts.gIco(0.12, i % 2 ? ruby : sapp, 0);
        sh.position.set(Math.cos(a) * 0.36, 1.24 + (i % 2) * 0.12, Math.sin(a) * 0.36);
        sh.scale.set(0.6, 2.1, 0.6);
        sh.rotation.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
        g.add(sh);
      }
      /* 팔 (수정 칼날) */
      for (const sd of [-1, 1]){
        const arm = NH.Parts.gCyl(0.09, 0.12, 0.3, stone, 7);
        arm.position.set(sd * 0.42, 0.86, 0);
        arm.rotation.z = sd * 0.32;
        g.add(arm);
        const blade = NH.Parts.gIco(0.13, sd < 0 ? ruby : sapp, 0);
        blade.position.set(sd * 0.56, 0.6, 0.06);
        blade.scale.set(0.65, 2.2, 0.65);
        blade.rotation.z = sd * 0.2;
        g.add(blade);
      }
      /* 수정 머리 + 눈 */
      const head = NH.Parts.gIco(0.22, sapp, 0);
      head.position.set(0, 1.5, 0.02);
      head.scale.set(0.9, 1.1, 0.9);
      g.add(head);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.045, M('#FFFFFF', { emissive: '#B3F0FF', emissiveIntensity: 1.8 }, 'cgeye'), 8);
        eye.position.set(sd * 0.085, 1.52, 0.2);
        g.add(eye);
      }
      /* 돌리는 수정 파편 */
      parts.shards = [];
      for (let i = 0; i < 5; i++){
        const sh = NH.Parts.gIco(0.085, i % 2 ? ruby : sapp, 0);
        const a = (i / 5) * Math.PI * 2;
        sh.position.set(Math.cos(a) * 0.86, 1.0 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.86);
        sh.scale.set(0.6, 1.5, 0.6);
        sh.userData.a = a;
        g.add(sh); parts.shards.push(sh);
      }
      const aura = NH.Parts.glowSprite('#7FD4FF', 2.2, 0.35);
      aura.position.y = 1.0;
      g.add(aura);
      /* 금빛 띠 */
      const band = NH.Parts.gTorus(0.36, 0.035, goldMat2, 18);
      band.rotation.x = Math.PI / 2; band.position.y = 0.52;
      g.add(band);
      root.add(g);
      parts.body = g; parts.head = head;
    } else if (kind === 'flame_slime'){
      /* ---- 9-5차: 용암불꽃 슬라임 ---- */
      const g = new THREE.Group();
      const jelly = M(C, { transparent: true, opacity: 0.88, emissive: C, emissiveIntensity: 0.45, map: TX('magma') }, 'fsjelly' + C);
      const magma = M('#FFD166', { emissive: '#FF6B35', emissiveIntensity: 1.6 }, 'fsmagma');
      const dark2 = M('#3B1D18', {}, 'fsdark');
      const profile = [[0.02, 0], [0.3, 0], [0.46, 0.05], [0.54, 0.16], [0.55, 0.3], [0.5, 0.45], [0.4, 0.6], [0.28, 0.73], [0.15, 0.83], [0.03, 0.88]];
      const bodyGeo = NH.Parts.geo('slimeBody', () => new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), 20));
      const body = new THREE.Mesh(bodyGeo, jelly);
      body.position.y = 0.02;
      body.userData.noOutline = true;
      g.add(body);
      const core = NH.Parts.gSph(0.18, magma, 12);
      core.position.set(0, 0.3, 0.04);
      g.add(core);
      const coreGlow = NH.Parts.glowSprite('#FFA24C', 1.4, 0.5);
      coreGlow.position.copy(core.position);
      g.add(coreGlow);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.07, M('#FFF3C4', { emissive: '#FFC93C', emissiveIntensity: 1.2 }, 'fseye'), 10);
        eye.position.set(sd * 0.15, 0.5, 0.32);
        eye.scale.set(1, 0.8, 0.6);
        g.add(eye);
        const pupil = NH.Parts.gSph(0.03, dark2, 6);
        pupil.position.set(sd * 0.15, 0.5, 0.37);
        g.add(pupil);
      }
      const mouth = NH.Parts.gSph(0.06, dark2, 8);
      mouth.position.set(0, 0.36, 0.4);
      mouth.scale.set(1.4, 0.7, 0.4);
      g.add(mouth);
      /* 머리 위 불꽃 3갈래 */
      parts.flames = [];
      for (let i = 0; i < 3; i++){
        const fl = NH.Parts.gCone(0.11 - i * 0.02, 0.3 + i * 0.08, magma, 7);
        fl.position.set((i - 1) * 0.14, 0.94 + (i === 1 ? 0.08 : 0), 0);
        fl.rotation.z = (i - 1) * 0.22;
        g.add(fl); parts.flames.push(fl);
      }
      /* 흘러내리는 용암 방울 */
      for (const sd of [-1, 1]){
        const drip = NH.Parts.gSph(0.09, jelly, 8);
        drip.position.set(sd * 0.4, 0.14, 0.2);
        drip.scale.set(1, 1.5, 1);
        drip.userData.noOutline = true;
        g.add(drip);
      }
      root.add(g);
      parts.body = g; parts.core = core;
    } else if (kind === 'ash_imp'){
      /* ---- 9-5차: 잿빛 화산 임프 (재투성이 날개) ---- */
      const g = new THREE.Group();
      const skin = M(C, { map: TX('magma') }, 'ais' + C);
      const ember = M('#FF7A3C', { emissive: '#FF4D1A', emissiveIntensity: 1.5 }, 'aiember');
      const ash = M('#4A424A', {}, 'aiash');
      const dark2 = M('#241C22', {}, 'aidark');
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCap(0.07, 0.1, skin, 8);
        leg.position.set(sd * 0.11, 0.16, 0);
        g.add(leg);
        const hoof = NH.Parts.gCone(0.075, 0.1, dark2, 5);
        hoof.position.set(sd * 0.11, 0.04, 0.02);
        hoof.rotation.x = Math.PI;
        g.add(hoof);
      }
      const torso = NH.Parts.gCap(0.22, 0.22, skin, 14);
      torso.position.y = 0.54;
      g.add(torso);
      /* 가슴 균열 (불씨) */
      const crack = NH.Parts.gBox(0.07, 0.24, 0.05, ember);
      crack.position.set(0, 0.56, 0.2);
      crack.rotation.z = 0.2;
      g.add(crack);
      const crack2 = NH.Parts.gBox(0.05, 0.14, 0.05, ember);
      crack2.position.set(0.09, 0.5, 0.2);
      crack2.rotation.z = -0.5;
      g.add(crack2);
      const chestGlow = NH.Parts.glowSprite('#FF7A3C', 1.0, 0.45);
      chestGlow.position.set(0, 0.56, 0.24);
      g.add(chestGlow);
      const head = NH.Parts.gSph(0.25, skin, 14);
      head.position.set(0, 0.94, 0.02);
      g.add(head);
      for (const sd of [-1, 1]){
        const horn = NH.Parts.gCone(0.06, 0.24, ash, 6);
        horn.position.set(sd * 0.14, 1.16, -0.02);
        horn.rotation.z = sd * 0.5;
        g.add(horn);
        const eye = NH.Parts.gSph(0.045, ember, 8);
        eye.position.set(sd * 0.09, 0.96, 0.22);
        g.add(eye);
        const wing = makeWing('#5A4A50', 'aiwing');
        wing.position.set(sd * 0.2, 0.7, -0.12);
        wing.rotation.y = -sd * 0.45;
        wing.scale.set(sd * 0.9, 1.05, 1);
        g.add(wing);
        if (sd < 0) parts.wingL = wing; else parts.wingR = wing;
      }
      const grin = NH.Parts.gBox(0.16, 0.04, 0.05, dark2);
      grin.position.set(0, 0.86, 0.22);
      g.add(grin);
      /* 불붙은 꼬리 */
      const tail = NH.Parts.gCap(0.03, 0.24, skin, 6);
      tail.position.set(0, 0.4, -0.24);
      tail.rotation.x = -0.85;
      g.add(tail);
      const tFlame = NH.Parts.gCone(0.07, 0.2, ember, 6);
      tFlame.position.set(0, 0.5, -0.42);
      g.add(tFlame);
      /* 불씨 손 */
      for (const sd of [-1, 1]){
        const arm = NH.Parts.gCap(0.05, 0.16, skin, 8);
        arm.position.set(sd * 0.24, 0.6, 0.05);
        arm.rotation.z = sd * 0.5;
        g.add(arm);
        const hand = NH.Parts.gSph(0.07, ember, 8);
        hand.position.set(sd * 0.32, 0.44, 0.08);
        g.add(hand);
      }
      root.add(g);
      parts.body = g; parts.head = head;
    } else if (kind === 'magma_lizard'){
      /* ---- 9-5차: 마그마 도마뱀 (등껍질 균열 발광) ---- */
      const g = new THREE.Group();
      const hide = M(C, { map: TX('scale') }, 'mzhide' + C);
      const magma = M('#FFB347', { emissive: '#FF6B35', emissiveIntensity: 1.5 }, 'mzmagma');
      const dark2 = M('#2A1410', {}, 'mzdark');
      const body = NH.Parts.gCap(0.24, 0.5, hide, 14);
      body.rotation.z = Math.PI / 2;
      body.position.set(0, 0.46, 0);
      g.add(body);
      const chest = NH.Parts.gSph(0.25, hide, 14);
      chest.position.set(0, 0.48, 0.3);
      g.add(chest);
      const head = NH.Parts.gSph(0.2, hide, 14);
      head.position.set(0, 0.5, 0.56);
      head.scale.set(1, 0.9, 1.15);
      g.add(head);
      const jaw = NH.Parts.gBox(0.2, 0.07, 0.22, dark2);
      jaw.position.set(0, 0.42, 0.6);
      g.add(jaw);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.04, magma, 8);
        eye.position.set(sd * 0.11, 0.56, 0.66);
        g.add(eye);
        for (const f of [0.26, -0.24]){
          const leg = NH.Parts.gCap(0.075, 0.1, hide, 8);
          leg.position.set(sd * 0.24, 0.2, f);
          g.add(leg);
          const foot = NH.Parts.gSph(0.075, dark2, 8);
          foot.position.set(sd * 0.26, 0.05, f + 0.03);
          foot.scale.set(1, 0.5, 1.3);
          g.add(foot);
        }
        const tusk = NH.Parts.gCone(0.025, 0.08, M('#FFF4D8', {}, 'mztusk'), 4);
        tusk.position.set(sd * 0.07, 0.4, 0.7);
        g.add(tusk);
      }
      /* 등 가시 + 균열 */
      for (let i = 0; i < 5; i++){
        const sp = NH.Parts.gCone(0.06, 0.18 - i * 0.015, dark2, 4);
        sp.position.set(0, 0.7 - i * 0.01, 0.26 - i * 0.14);
        g.add(sp);
        if (i % 2 === 0){
          const cr = NH.Parts.gBox(0.05, 0.03, 0.12, magma);
          cr.position.set(0.15, 0.5, 0.2 - i * 0.13);
          cr.rotation.z = 0.3;
          g.add(cr);
        }
      }
      const tail = NH.Parts.gCone(0.16, 0.46, hide, 8);
      tail.position.set(0, 0.44, -0.5);
      tail.rotation.x = -1.35;
      g.add(tail);
      const tailGlow = NH.Parts.glowSprite('#FF9F1C', 0.7, 0.5);
      tailGlow.position.set(0, 0.5, -0.66);
      g.add(tailGlow);
      root.add(g);
      parts.body = g; parts.head = head;
    } else if (kind === 'lava_giant'){
      /* ---- 9-5차 시그니처: 흑요석 용암 거인 ---- */
      const g = new THREE.Group();
      const obs = M(C, { map: TX('crystal') }, 'lgobs' + C);
      const obsDark = M('#1B1720', {}, 'lgobsdark');
      const magma = M('#FF8A3C', { emissive: '#FF4D1A', emissiveIntensity: 1.6 }, 'lgmagma');
      const eyeMat2 = M('#FFE066', { emissive: '#FF6B00', emissiveIntensity: 1.9 }, 'lgeye');
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCyl(0.2, 0.24, 0.34, obsDark, 8);
        leg.position.set(sd * 0.26, 0.2, 0);
        g.add(leg);
        const foot = NH.Parts.gIco(0.22, obsDark, 0);
        foot.position.set(sd * 0.26, 0.07, 0.06);
        foot.scale.set(1.15, 0.5, 1.35);
        g.add(foot);
      }
      const torso = NH.Parts.gIco(0.52, obs, 0);
      torso.position.y = 0.86;
      torso.scale.set(1.06, 0.98, 0.9);
      g.add(torso);
      /* 가슴 용암 심장 */
      const heart = NH.Parts.gSph(0.16, magma, 12);
      heart.position.set(0, 0.92, 0.34);
      g.add(heart);
      const heartGlow = NH.Parts.glowSprite('#FF7A3C', 1.8, 0.6);
      heartGlow.position.copy(heart.position);
      g.add(heartGlow);
      for (let i = 0; i < 4; i++){
        const cr = NH.Parts.gBox(0.06, 0.04, 0.28, magma);
        cr.position.set(Math.cos(i) * 0.24, 0.7 + i * 0.1, 0.3);
        cr.rotation.z = (i - 1.5) * 0.3;
        g.add(cr);
      }
      /* 어깨 + 팔 + 주먹 */
      for (const sd of [-1, 1]){
        const sh = NH.Parts.gIco(0.26, obs, 0);
        sh.position.set(sd * 0.5, 1.24, 0);
        g.add(sh);
        const shSpike = NH.Parts.gCone(0.1, 0.34, obsDark, 5);
        shSpike.position.set(sd * 0.54, 1.5, -0.02);
        shSpike.rotation.z = sd * 0.5;
        g.add(shSpike);
        const arm = NH.Parts.gCyl(0.13, 0.16, 0.42, obsDark, 7);
        arm.position.set(sd * 0.6, 0.96, 0.02);
        arm.rotation.z = sd * 0.14;
        g.add(arm);
        const fist = NH.Parts.gIco(0.23, obs, 0);
        fist.position.set(sd * 0.66, 0.68, 0.04);
        g.add(fist);
        const knuckle = NH.Parts.gBox(0.06, 0.1, 0.06, magma);
        knuckle.position.set(sd * 0.72, 0.7, 0.16);
        g.add(knuckle);
      }
      /* 머리 */
      const head = NH.Parts.gIco(0.24, obs, 0);
      head.position.set(0, 1.44, 0.04);
      head.scale.set(1.05, 0.85, 0.95);
      g.add(head);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.055, eyeMat2, 8);
        eye.position.set(sd * 0.1, 1.46, 0.24);
        g.add(eye);
        const horn = NH.Parts.gCone(0.07, 0.3, obsDark, 5);
        horn.position.set(sd * 0.2, 1.62, -0.02);
        horn.rotation.z = sd * 0.6;
        g.add(horn);
      }
      const mouth = NH.Parts.gBox(0.22, 0.05, 0.08, magma);
      mouth.position.set(0, 1.3, 0.22);
      g.add(mouth);
      root.add(g);
      parts.body = g; parts.head = head;
    } else if (kind === 'snow_slime'){
      /* ---- 9-5차: 눈뭉치 슬라임 ---- */
      const g = new THREE.Group();
      const snow = M(C, { map: TX('snow') }, 'sssnow' + C);
      const snow2 = M('#DCEFFF', { map: TX('snow') }, 'sssnow2');
      const dark2 = M('#3B3145', {}, 'ssdark');
      const body = NH.Parts.gSph(0.42, snow, 20);
      body.position.y = 0.42;
      body.scale.set(1, 0.95, 1);
      g.add(body);
      /* 뭉친 눈 덩어리 */
      for (let i = 0; i < 6; i++){
        const a = (i / 6) * Math.PI * 2 + 0.4;
        const b = NH.Parts.gSph(0.13, snow2, 10);
        b.position.set(Math.cos(a) * 0.34, 0.4 + Math.sin(a * 2) * 0.22, Math.sin(a) * 0.34);
        b.scale.set(1, 0.85, 1);
        g.add(b);
      }
      /* 눈 위 갓 같은 눈더미 */
      const capSnow = NH.Parts.gSph(0.26, snow2, 16);
      capSnow.position.set(0, 0.78, -0.02);
      capSnow.scale.set(1.1, 0.55, 1.1);
      g.add(capSnow);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.065, dark2, 8);
        eye.position.set(sd * 0.13, 0.48, 0.36);
        eye.scale.set(1, 0.9, 0.7);
        g.add(eye);
        /* 나뭇가지 팔 */
        const arm = NH.Parts.gCyl(0.022, 0.03, 0.3, M('#8A5A34', {}, 'ssstick'), 5);
        arm.position.set(sd * 0.42, 0.46, 0.04);
        arm.rotation.z = sd * 0.9;
        g.add(arm);
        const twig = NH.Parts.gCyl(0.014, 0.018, 0.12, M('#8A5A34', {}, 'ssstick'), 5);
        twig.position.set(sd * 0.56, 0.6, 0.04);
        twig.rotation.z = sd * 0.5;
        g.add(twig);
      }
      const mouth = NH.Parts.gSph(0.04, dark2, 8);
      mouth.position.set(0, 0.36, 0.4);
      mouth.scale.set(1.6, 0.7, 0.4);
      g.add(mouth);
      const frost = NH.Parts.glowSprite('#BAE6FD', 1.2, 0.3);
      frost.position.set(0, 0.5, 0);
      g.add(frost);
      root.add(g);
      parts.body = g;
    } else if (kind === 'ice_spirit'){
      /* ---- 9-5차: 얼음 결정 정령 (떠 있는 결정 + 궤도 파편) ---- */
      const g = new THREE.Group();
      const ice = M(C, { map: TX('crystal'), emissive: '#4FC3F7', emissiveIntensity: 0.55, transparent: true, opacity: 0.94 }, 'isie' + C);
      const iceDeep = M('#5FB8E8', { map: TX('crystal'), emissive: '#1E88E5', emissiveIntensity: 0.5 }, 'isideep');
      const eyeMat2 = M('#FFFFFF', { emissive: '#E0FFFF', emissiveIntensity: 1.6 }, 'isieye');
      const core = NH.Parts.gIco(0.3, ice, 0);
      core.position.y = 0.78;
      core.scale.set(0.85, 1.45, 0.85);
      g.add(core);
      const halo = NH.Parts.gTorus(0.34, 0.022, iceDeep, 18);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.66;
      g.add(halo); parts.halo = halo;
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.04, eyeMat2, 8);
        eye.position.set(sd * 0.075, 0.84, 0.18);
        g.add(eye);
      }
      /* 궤도 얼음 파편 */
      parts.shards = [];
      for (let i = 0; i < 5; i++){
        const sh = NH.Parts.gIco(0.075, i % 2 ? ice : iceDeep, 0);
        const a = (i / 5) * Math.PI * 2;
        sh.position.set(Math.cos(a) * 0.58, 0.78 + Math.sin(a * 2) * 0.16, Math.sin(a) * 0.58);
        sh.scale.set(0.6, 1.5, 0.6);
        sh.userData.a = a;
        g.add(sh); parts.shards.push(sh);
      }
      /* 아래로 흐르는 냉기 */
      for (let i = 0; i < 3; i++){
        const t2 = NH.Parts.gCone(0.07, 0.22, iceDeep, 6);
        const a = (i / 3) * Math.PI * 2;
        t2.position.set(Math.cos(a) * 0.12, 0.38, Math.sin(a) * 0.12);
        t2.rotation.x = Math.PI;
        g.add(t2);
      }
      const aura = NH.Parts.glowSprite('#BAE6FD', 1.6, 0.4);
      aura.position.y = 0.78;
      g.add(aura);
      root.add(g);
      parts.body = g;
    } else if (kind === 'frost_yeti'){
      /* ---- 9-5차 시그니처: 거대 서리 빙하 설인 ---- */
      const g = new THREE.Group();
      const fur = M(C, { map: TX('fur') }, 'fyfur' + C);
      const furDark = M('#B8D4E8', { map: TX('fur') }, 'fyfurdark');
      const ice = M('#9FE6FF', { map: TX('crystal'), emissive: '#38BDF8', emissiveIntensity: 0.6 }, 'fyice');
      const eyeMat2 = M('#4FC3F7', { emissive: '#1E88E5', emissiveIntensity: 1.7 }, 'fyyeye');
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCap(0.22, 0.24, furDark, 12);
        leg.position.set(sd * 0.3, 0.26, 0);
        g.add(leg);
        const foot = NH.Parts.gSph(0.24, furDark, 12);
        foot.position.set(sd * 0.3, 0.09, 0.08);
        foot.scale.set(1.05, 0.55, 1.4);
        g.add(foot);
      }
      const torso = NH.Parts.gIco(0.56, fur, 1);
      torso.position.y = 0.92;
      torso.scale.set(1.08, 1, 0.92);
      g.add(torso);
      const belly = NH.Parts.gSph(0.34, furDark, 16);
      belly.position.set(0, 0.8, 0.28);
      belly.scale.set(1, 1.05, 0.6);
      g.add(belly);
      for (const sd of [-1, 1]){
        const sh = NH.Parts.gSph(0.27, fur, 14);
        sh.position.set(sd * 0.54, 1.28, 0);
        g.add(sh);
        const arm = NH.Parts.gCap(0.16, 0.34, fur, 12);
        arm.position.set(sd * 0.66, 0.96, 0.04);
        arm.rotation.z = sd * 0.12;
        g.add(arm);
        /* 얼음 주먹 */
        const fist = NH.Parts.gIco(0.26, ice, 0);
        fist.position.set(sd * 0.72, 0.62, 0.08);
        g.add(fist);
        for (let i = 0; i < 3; i++){
          const sp = NH.Parts.gCone(0.05, 0.16, ice, 5);
          sp.position.set(sd * (0.66 + i * 0.05), 0.5, 0.2 - i * 0.1);
          sp.rotation.x = Math.PI * 0.85;
          g.add(sp);
        }
      }
      const head = NH.Parts.gSph(0.3, fur, 16);
      head.position.set(0, 1.56, 0.06);
      g.add(head);
      const face = NH.Parts.gSph(0.19, furDark, 12);
      face.position.set(0, 1.5, 0.24);
      face.scale.set(1.1, 0.85, 0.6);
      g.add(face);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.05, eyeMat2, 8);
        eye.position.set(sd * 0.1, 1.58, 0.3);
        g.add(eye);
        const horn = NH.Parts.gCone(0.08, 0.28, ice, 6);
        horn.position.set(sd * 0.2, 1.78, 0);
        horn.rotation.z = sd * 0.55;
        g.add(horn);
      }
      const mouth = NH.Parts.gBox(0.2, 0.05, 0.06, M('#3B5566', {}, 'fymouth'));
      mouth.position.set(0, 1.4, 0.32);
      g.add(mouth);
      for (const sd of [-1, 1]){
        const fang = NH.Parts.gCone(0.028, 0.1, M('#FFFFFF', {}, 'fyfang'), 4);
        fang.position.set(sd * 0.07, 1.36, 0.33);
        fang.rotation.x = Math.PI;
        g.add(fang);
      }
      /* 등 냉기 */
      const aura = NH.Parts.glowSprite('#BAE6FD', 2.4, 0.3);
      aura.position.y = 1.0;
      g.add(aura);
      root.add(g);
      parts.body = g; parts.head = head;
    } else if (kind === 'abyss_eye'){
      /* ---- 9-5차: 심연 눈알 구체 ---- */
      const g = new THREE.Group();
      const sclera = M('#F2E9FF', { map: TX('void') }, 'aesclera');
      const iris = M(C, { emissive: C, emissiveIntensity: 0.8 }, 'aeiris' + C);
      const pupilMat2 = M('#100A1A', {}, 'aepupil');
      const tendril = M('#3A2450', { map: TX('void') }, 'aetendril');
      const orb = NH.Parts.gSph(0.44, sclera, 20);
      orb.position.y = 0.82;
      g.add(orb);
      /* 홍채 + 동공 */
      const ir = NH.Parts.gSph(0.2, iris, 16);
      ir.position.set(0, 0.84, 0.34);
      ir.scale.set(1, 1, 0.5);
      g.add(ir);
      const pu = NH.Parts.gSph(0.09, pupilMat2, 12);
      pu.position.set(0, 0.84, 0.44);
      pu.scale.set(1, 1.15, 0.4);
      g.add(pu);
      const sheen = NH.Parts.gSph(0.04, M('#FFFFFF', { emissive: '#FFFFFF', emissiveIntensity: 1.2 }, 'aesheen'), 8);
      sheen.position.set(-0.07, 0.92, 0.46);
      g.add(sheen);
      /* 눈꺼풀 테두리 */
      const rim = NH.Parts.gTorus(0.3, 0.045, tendril, 20);
      rim.position.set(0, 0.84, 0.28);
      rim.scale.set(1, 1, 0.7);
      g.add(rim);
      /* 아래로 늘어진 촉수 */
      parts.tendrils = [];
      for (let i = 0; i < 5; i++){
        const a = (i / 5) * Math.PI * 2;
        const td = NH.Parts.gCone(0.06, 0.4, tendril, 6);
        td.position.set(Math.cos(a) * 0.24, 0.4, Math.sin(a) * 0.24);
        td.rotation.set(Math.PI + Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25);
        td.userData.a = a;
        g.add(td); parts.tendrils.push(td);
      }
      /* 떠 있는 작은 눈 */
      for (let i = 0; i < 3; i++){
        const a = (i / 3) * Math.PI * 2 + 0.6;
        const se = NH.Parts.gSph(0.06, sclera, 8);
        se.position.set(Math.cos(a) * 0.58, 1.0 + (i % 2) * 0.18, Math.sin(a) * 0.58);
        g.add(se);
        const sp2 = NH.Parts.gSph(0.025, pupilMat2, 6);
        sp2.position.set(Math.cos(a) * 0.6, 1.0 + (i % 2) * 0.18, Math.sin(a) * 0.6);
        g.add(sp2);
      }
      const aura = NH.Parts.glowSprite(C, 2.0, 0.35);
      aura.position.y = 0.84;
      g.add(aura);
      root.add(g);
      parts.body = g;
    } else if (kind === 'void_mage'){
      /* ---- 9-5차: 공허 마도사 (떠 있는 룬 + 지팡이) ---- */
      const g = new THREE.Group();
      const robe = M(C, { map: TX('void'), emissive: '#4C1D95', emissiveIntensity: 0.35 }, 'vmrobe' + C);
      const robeDark = M('#3B2360', { map: TX('void') }, 'vmrobedark');
      const goldMat2 = M('#FFD166', { emissive: '#7A4A00', emissiveIntensity: 0.35 }, 'vmgold');
      const runeMat = M('#8EF0FF', { emissive: '#22D3EE', emissiveIntensity: 1.6, transparent: true, opacity: 0.9 }, 'vmrune');
      /* 로브 (아래로 퍼지는 종) */
      const robeBody = NH.Parts.gCone(0.46, 0.94, robe, 16);
      robeBody.position.y = 0.62;
      g.add(robeBody);
      const hem = NH.Parts.gTorus(0.44, 0.05, goldMat2, 20);
      hem.rotation.x = Math.PI / 2; hem.position.y = 0.16;
      g.add(hem);
      /* 후드 */
      const hood = NH.Parts.gSph(0.28, robeDark, 16);
      hood.position.y = 1.2;
      hood.scale.set(1, 1.08, 1);
      g.add(hood);
      const hoodTip = NH.Parts.gCone(0.14, 0.32, robeDark, 10);
      hoodTip.position.set(0, 1.46, -0.06);
      hoodTip.rotation.x = -0.3;
      g.add(hoodTip);
      const face = NH.Parts.gSph(0.19, M('#140D22', { emissive: '#2A1B45', emissiveIntensity: 0.6 }, 'vmface'), 12);
      face.position.set(0, 1.18, 0.1);
      face.scale.set(1, 1, 0.6);
      g.add(face);
      for (const sd of [-1, 1]){
        const eye = NH.Parts.gSph(0.045, runeMat, 8);
        eye.position.set(sd * 0.08, 1.2, 0.24);
        g.add(eye);
      }
      /* 소매 */
      for (const sd of [-1, 1]){
        const sleeve = NH.Parts.gCone(0.15, 0.38, robe, 10);
        sleeve.position.set(sd * 0.32, 0.92, 0.06);
        sleeve.rotation.set(0.2, 0, sd * 0.55);
        g.add(sleeve);
        const hand = NH.Parts.gSph(0.065, M('#C4B5FD', {}, 'vmhand'), 8);
        hand.position.set(sd * 0.44, 0.78, 0.18);
        g.add(hand);
      }
      /* 지팡이 + 공허 구체 */
      const staff = new THREE.Group(); staff.position.set(0.46, 0.98, 0.2); staff.rotation.z = -0.08;
      const rod = NH.Parts.gCyl(0.028, 0.034, 1.1, robeDark, 6); staff.add(rod);
      const curve = NH.Parts.gTorus(0.11, 0.024, goldMat2, 12);
      curve.position.y = 0.56; curve.rotation.x = Math.PI / 2; staff.add(curve);
      const orb2 = NH.Parts.gSph(0.09, runeMat, 12); orb2.position.y = 0.56; staff.add(orb2);
      const orbGlow = NH.Parts.glowSprite('#8EF0FF', 1.1, 0.6); orbGlow.position.y = 0.56; staff.add(orbGlow);
      g.add(staff); parts.staff = staff;
      /* 공중 룬 */
      parts.runes = [];
      for (let i = 0; i < 5; i++){
        const a = (i / 5) * Math.PI * 2;
        const ru = NH.Parts.gTorus(0.06, 0.012, runeMat, 8);
        ru.position.set(Math.cos(a) * 0.52, 1.2 + Math.sin(a * 2) * 0.16, Math.sin(a) * 0.52);
        ru.rotation.set(i * 0.7, a, 0);
        ru.userData.a = a;
        g.add(ru); parts.runes.push(ru);
      }
      root.add(g);
      parts.body = g; parts.hood = hood;
    } else if (kind === 'abyss_executor'){
      /* ---- 9-5차 시그니처: 별빛 심연 집행자 ---- */
      const g = new THREE.Group();
      const FL = C || '#FFD166';
      const armor = M('#2A2140', { map: TX('plate') }, 'axarmor');
      const armorTrim = M('#5B4A86', { map: TX('plate') }, 'axtrim');
      const goldMat2 = M('#FFD166', { emissive: '#7A4A00', emissiveIntensity: 0.4 }, 'axgold');
      const starMat = M('#FFF1B8', { emissive: FL, emissiveIntensity: 1.7 }, 'axstar');
      const voidMat = M('#3B2360', { map: TX('void') }, 'axvoid');
      for (const sd of [-1, 1]){
        const leg = NH.Parts.gCap(0.13, 0.26, armor, 10);
        leg.position.set(sd * 0.18, 0.28, 0);
        g.add(leg);
        const foot = NH.Parts.gBox(0.2, 0.1, 0.3, armorTrim);
        foot.position.set(sd * 0.18, 0.06, 0.06);
        g.add(foot);
      }
      const torso = NH.Parts.gCap(0.28, 0.32, armor, 14);
      torso.position.y = 0.86;
      g.add(torso);
      const chest = NH.Parts.gBox(0.34, 0.28, 0.16, armorTrim);
      chest.position.set(0, 0.94, 0.2);
      g.add(chest);
      const core = NH.Parts.gSph(0.1, starMat, 12);
      core.position.set(0, 0.96, 0.3);
      g.add(core);
      const coreGlow = NH.Parts.glowSprite(FL, 1.6, 0.6);
      coreGlow.position.copy(core.position);
      g.add(coreGlow);
      /* 별 모양 어깨 */
      for (const sd of [-1, 1]){
        const sh = NH.Parts.gSph(0.2, armor, 12);
        sh.position.set(sd * 0.36, 1.12, 0);
        g.add(sh);
        const st = NH.Parts.star(0.17, starMat, 0.05);
        st.position.set(sd * 0.44, 1.28, 0.02);
        st.rotation.z = sd * 0.3;
        g.add(st);
      }
      /* 투구 + 별빛 후광 */
      const helm = NH.Parts.gSph(0.22, armorTrim, 14);
      helm.position.set(0, 1.38, 0.02);
      g.add(helm);
      const visor = NH.Parts.gBox(0.3, 0.07, 0.08, M('#140D22', { emissive: FL, emissiveIntensity: 0.8 }, 'axface'));
      visor.position.set(0, 1.38, 0.2);
      g.add(visor);
      const halo = NH.Parts.gTorus(0.3, 0.02, starMat, 22);
      halo.position.set(0, 1.6, -0.12);
      halo.rotation.x = 0.35;
      g.add(halo); parts.halo = halo;
      for (let i = 0; i < 6; i++){
        const a = (i / 6) * Math.PI * 2;
        const sp = NH.Parts.gCone(0.03, 0.14, goldMat2, 4);
        sp.position.set(Math.cos(a) * 0.3, 1.6 + Math.sin(a) * 0.12, -0.12 + Math.cos(a) * 0.06);
        sp.rotation.set(0.35 + Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
        g.add(sp);
      }
      /* 검 두 자루 */
      for (const sd of [-1, 1]){
        const sword = new THREE.Group();
        sword.position.set(sd * 0.46, 0.9, 0.1);
        sword.rotation.z = sd * 0.22;
        const blade = NH.Parts.gBox(0.06, 0.92, 0.02, starMat);
        blade.position.y = 0.36; sword.add(blade);
        const guard = NH.Parts.gBox(0.22, 0.04, 0.05, goldMat2); guard.position.y = -0.1; sword.add(guard);
        const grip = NH.Parts.gCyl(0.03, 0.03, 0.18, armor, 6); grip.position.y = -0.2; sword.add(grip);
        g.add(sword);
        if (sd > 0) parts.swordR = sword; else parts.swordL = sword;
      }
      /* 공허 망토 */
      const capeGeo = NH.Parts.geo('exCape', () => {
        const cg = new THREE.PlaneGeometry(1.0, 1.1, 6, 6);
        const cp = cg.attributes.position;
        for (let i = 0; i < cp.count; i++){
          const x = cp.getX(i), y = cp.getY(i);
          cp.setZ(i, Math.sin(x * 3.6) * 0.08 + Math.max(0, -y) * 0.14);
        }
        cg.computeVertexNormals();
        return cg;
      });
      const capeMat = M('#3B2360', { transparent: true, opacity: 0.86, map: TX('void') }, 'axcape');
      capeMat.side = THREE.DoubleSide;
      const cape = new THREE.Mesh(capeGeo, capeMat);
      cape.position.set(0, 0.95, -0.3);
      cape.rotation.x = 0.14;
      cape.userData.noOutline = true;
      g.add(cape);
      parts.cape = cape;
      /* 떠 있는 별 파편 */
      parts.stars = [];
      for (let i = 0; i < 4; i++){
        const st2 = NH.Parts.star(0.08, starMat, 0.02);
        const a = (i / 4) * Math.PI * 2 + 0.4;
        st2.position.set(Math.cos(a) * 0.72, 1.0 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.72);
        st2.userData.a = a;
        g.add(st2); parts.stars.push(st2);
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
        if (kind === 'slime' || kind === 'bossSlime' || kind === 'flame_slime' || kind === 'snow_slime'){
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
        } else if (kind === 'mushroom_boy' || kind === 'mushroom_king'){
          const hop = st.moving ? Math.abs(Math.sin(t * 5.0)) : Math.abs(Math.sin(t * 1.7)) * 0.3;
          g.position.y = hop * 0.11;
          if (parts.cap) parts.cap.rotation.z = Math.sin(t * 1.9) * 0.05;
          if (parts.eave) parts.eave.rotation.z = Math.sin(t * 1.9) * 0.05;
          if (parts.sporeGlow) parts.sporeGlow.material.opacity = 0.22 + 0.14 * Math.sin(t * 2.4);
        } else if (kind === 'forest_goblin'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 8.6)) * 0.07 : Math.sin(t * 2) * 0.02;
          g.rotation.z = st.moving ? Math.sin(t * 8.6) * 0.06 : 0;
          if (parts.armR) parts.armR.rotation.x = st.moving ? Math.sin(t * 8.6) * 0.3 : 0;
          if (parts.hat) parts.hat.rotation.z = 0.1 + Math.sin(t * 3.1) * 0.03;
        } else if (kind === 'mist_wisp'){
          g.position.y = 0.1 + Math.sin(t * 1.8) * 0.09;
          if (parts.glow) parts.glow.material.opacity = 0.4 + 0.16 * Math.sin(t * 3.2);
          if (parts.motes) for (const m of parts.motes){
            const a = m.userData.a + t * 1.5;
            m.position.x = Math.cos(a) * 0.46; m.position.z = Math.sin(a) * 0.46;
          }
        } else if (kind === 'lantern_imp' || kind === 'ash_imp'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 9)) * 0.06 : Math.sin(t * 2) * 0.02;
          if (parts.wingL) parts.wingL.rotation.z = 0.25 + Math.sin(t * 12) * 0.4;
          if (parts.wingR) parts.wingR.rotation.z = -0.25 - Math.sin(t * 12) * 0.4;
          if (parts.light) parts.light.material.opacity = 0.45 + 0.2 * Math.sin(t * 7);
        } else if (kind === 'lantern_knight'){
          g.position.y = 0.08 + Math.sin(t * 1.5) * 0.06;
          if (parts.cape) parts.cape.rotation.z = Math.sin(t * 1.1) * 0.05;
          if (parts.plume) parts.plume.scale.y = 1 + Math.sin(t * 5) * 0.08;
          if (parts.light) parts.light.material.opacity = 0.5 + 0.18 * Math.sin(t * 5.5);
        } else if (kind === 'golem' || kind === 'lava_giant' || kind === 'frost_yeti'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 6.2)) * 0.05 : Math.sin(t * 1.4) * 0.015;
          g.rotation.z = st.moving ? Math.sin(t * 6.2) * 0.03 : 0;
          if (parts.armR) parts.armR.rotation.x = st.moving ? Math.sin(t * 6.2) * 0.25 : 0;
          if (parts.armL) parts.armL.rotation.x = st.moving ? -Math.sin(t * 6.2) * 0.25 : 0;
        } else if (kind === 'bat'){
          g.position.y = 0.34 + Math.sin(t * 3.4) * 0.08;
          if (parts.wingL) parts.wingL.rotation.z = 0.15 + Math.sin(t * 14) * 0.75;
          if (parts.wingR) parts.wingR.rotation.z = -0.15 - Math.sin(t * 14) * 0.75;
        } else if (kind === 'mole'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 7.4)) * 0.05 : Math.sin(t * 1.6) * 0.015;
          if (parts.head) parts.head.rotation.z = Math.sin(t * 2.2) * 0.06;
        } else if (kind === 'crystal_guardian' || kind === 'ice_spirit'){
          g.position.y = 0.06 + Math.sin(t * 1.6) * 0.07;
          if (parts.halo) parts.halo.rotation.z += dt * 0.8;
          if (parts.shards) for (let i = 0; i < parts.shards.length; i++){
            const sh = parts.shards[i];
            const a = sh.userData.a + t * 0.9;
            sh.position.x = Math.cos(a) * 0.86;
            sh.position.z = Math.sin(a) * 0.86;
            sh.position.y = 1.0 + Math.sin(a * 2) * 0.2;
          }
        } else if (kind === 'magma_lizard'){
          g.position.y = st.moving ? Math.abs(Math.sin(t * 11)) * 0.04 : Math.sin(t * 2) * 0.015;
          g.rotation.z = st.moving ? Math.sin(t * 11) * 0.04 : 0;
        } else if (kind === 'abyss_eye'){
          g.position.y = 0.12 + Math.sin(t * 1.5) * 0.08;
          if (parts.tendrils) for (let i = 0; i < parts.tendrils.length; i++){
            const td = parts.tendrils[i];
            td.rotation.z = Math.sin(t * 2.2 + i) * 0.18 + Math.sin(td.userData.a) * 0.25;
          }
        } else if (kind === 'void_mage'){
          g.position.y = 0.1 + Math.sin(t * 1.7) * 0.07;
          if (parts.runes) for (let i = 0; i < parts.runes.length; i++){
            const ru = parts.runes[i];
            const a = ru.userData.a + t * 0.8;
            ru.position.x = Math.cos(a) * 0.52;
            ru.position.z = Math.sin(a) * 0.52;
            ru.rotation.y = a;
          }
          if (parts.staff) parts.staff.rotation.z = -0.08 + Math.sin(t * 2.4) * 0.05;
        } else if (kind === 'abyss_executor'){
          g.position.y = 0.05 + Math.sin(t * 1.6) * 0.04;
          if (parts.halo) parts.halo.rotation.z += dt * 0.6;
          if (parts.stars) for (let i = 0; i < parts.stars.length; i++){
            const st2 = parts.stars[i];
            const a = st2.userData.a + t * 0.7;
            st2.position.x = Math.cos(a) * 0.72;
            st2.position.z = Math.sin(a) * 0.72;
            st2.rotation.y = a;
          }
          if (parts.cape) parts.cape.rotation.x = 0.14 + Math.sin(t * 1.2) * 0.04;
        }
        /* 9-5차: 불꽃 일렁임 */
        if (parts.flames) for (let i = 0; i < parts.flames.length; i++){
          const fl = parts.flames[i];
          fl.scale.set(1, 1 + Math.sin(t * 9 + i) * 0.14, 1);
          fl.rotation.z = (i - 1) * 0.2 + Math.sin(t * 6 + i) * 0.06;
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
        if (parts.cap && (kind === 'spore' || kind === 'bossMushroom')) parts.cap.rotation.y += dt * 0.25;
        if (parts.head && (kind === 'bogcat' || kind === 'starcat')){
          parts.head.rotation.z = Math.sin(t * 2.4) * 0.08;
        }
      }
    };
  }
};
