/* ============================================================
 * 냥이 무쌍 · 11차 배치 G (?v=38) · 3차·4차 프롭 20종
 *  [3차] 모래시계 · 그네 · 2단 분수 · 망원경 · 용암 화로 · 얼음 이글루 ·
 *        생선 꼬치 캠프 · 발광 버섯 · 보물 더미 · 절벽 전망 데크
 *  [4차] 열리는 보물상자 · 수차 물레방아 · 조약돌 바닥 · 물결 모래 · 톱니 엘리베이터 ·
 *        레버 스위치 · 점프 버섯 · 회전 워프 마법진 · 고양이 풍향계 · 수정 봉인 기둥
 *  - PMREM 환경 반사 · 재질별 광택/투명도 분리 · 파스텔 툰 · 공유 외곽선
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World || !NH.V38Props) return;
  const W = NH.World;
  const V = NH.V38;
  const MAT = NH.V38Props.mat;
  const { craft, wood, logWood, stone, dungeon, cliff, roof, cloth, metal, glass } = MAT;
  const tiledRoof = NH.V38Props.tiledRoof;
  const toon = V.toon;

  NH.V38Props2 = { groups: {}, spots: {}, counts: {}, anim: [] };
  const G = NH.V38Props2;
  const grp = () => W.overworldGroup || W.scene;
  const gy = (x, z) => W.getGroundHeight(x, z);

  function shell(g, t){ V.addShell(g, t == null ? 0.022 : t); return g; }
  function glowSprite(color, size, opacity){
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: V.glowTexture(), color: new THREE.Color(color), transparent: true, opacity: opacity == null ? 0.35 : opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.setScalar(size || 1);
    return sp;
  }

  /* ============================================================
   * 3-1) 투명 유리 모래시계 (수련탑 앞)
   * ============================================================ */
  function hourglass(){
    const g = new THREE.Group();
    const st = stone('#f1e7d6', 1.8);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.22, 10), st);
    base.position.y = 0.11; base.castShadow = true; g.add(base);
    /* 황동 기둥 3 + 테두리 */
    for (let i = 0; i < 3; i++){
      const a = i / 3 * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), metal('#e8c07a', 0.62, 0.26));
      post.position.set(Math.cos(a) * 0.46, 0.96, Math.sin(a) * 0.46); g.add(post);
    }
    const ringT = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 6, 16), metal('#e8c07a', 0.62, 0.24));
    ringT.rotation.x = Math.PI / 2; ringT.position.y = 1.7; g.add(ringT);
    /* 유리 몸통 (반투명) */
    const bulb = glass('#dff6ff');
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), bulb);
    top.position.y = 1.34; top.rotation.x = Math.PI; g.add(top);
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), bulb);
    bot.position.y = 0.72; g.add(bot);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.3, 8, 1, true), bulb);
    neck.position.y = 1.03; g.add(neck);
    /* 금빛 모래 */
    const sandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#f7cf7a'), metalness: 0.35, roughness: 0.4, emissive: new THREE.Color('#f7cf7a'), emissiveIntensity: 0.25 });
    const sandTop = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.26, 12), sandMat);
    sandTop.position.y = 1.2; sandTop.rotation.x = Math.PI; g.add(sandTop);
    const sandBot = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.3, 12), sandMat);
    sandBot.position.y = 0.78; g.add(sandBot);
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5), sandMat);
    stream.position.y = 1.02; g.add(stream);
    const pl = new THREE.PointLight('#ffe6a8', 0.4, 5, 2); pl.position.y = 1.0; g.add(pl);
    shell(g, 0.018);
    return g;
  }

  /* ============================================================
   * 3-2) 파스텔 천막 그네 (석조 받침 + 박공 지붕 + 등받이 + 황동 줄)
   * ============================================================ */
  function awningSwing(){
    const g = new THREE.Group();
    const st = stone('#f2e8d8', 1.6);
    for (const s of [-1, 1]){
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.7), st);
      foot.position.set(s * 1.05, 0.15, 0); foot.castShadow = true; g.add(foot);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 2.5, 8), wood('#e0bb90', 1.8));
      post.position.set(s * 1.05, 1.4, 0); post.castShadow = true; g.add(post);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.3, 8), wood('#d2a878', 2));
    beam.rotation.z = Math.PI / 2; beam.position.y = 2.6; g.add(beam);
    /* 두툼한 박공 지붕 (2단 기와) */
    for (const s of [-1, 1]){
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 1.02), roof('#f7a8c4', 2));
      panel.position.set(0, 2.95, s * 0.44); panel.rotation.x = s * 0.55; panel.castShadow = true; g.add(panel);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.14, 0.09), wood('#e2bd92', 2.4));
      trim.position.set(0, 2.78, s * 0.9); g.add(trim);
    }
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.6, 8), wood('#c99a6c', 2.4));
    ridge.rotation.z = Math.PI / 2; ridge.position.y = 3.22; g.add(ridge);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), metal('#f7c8d8', 0.3, 0.2));
    gem.position.y = 3.42; g.add(gem);
    /* 굵은 황동 줄 + 좌판 */
    const chain = metal('#e8c07a', 0.62, 0.26);
    for (const s of [-1, 1]){
      for (const t of [-0.22, 0.22]){
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 6), chain);
        c.position.set(s * 0.62, 1.85, t); g.add(c);
      }
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.62), wood('#f2d5ac', 2));
    seat.position.y = 1.1; seat.castShadow = true; g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 0.1), wood('#e8c8a0', 2));
    back.position.set(0, 1.4, -0.3); back.rotation.x = -0.16; g.add(back);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 0.5), cloth('#ffe3ea', 1.6));
    cushion.position.set(0, 1.18, 0.04); g.add(cushion);
    g.userData.swing = { seat, back };
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 3-3) 2단 물줄기 석조 분수 (광장 정원)
   * ============================================================ */
  function fountain(){
    const g = new THREE.Group();
    const st = stone('#f4ead8', 2.2);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.15, 0.46, 16), st);
    basin.position.y = 0.23; basin.castShadow = true; basin.receiveShadow = true; g.add(basin);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.14, 8, 22), stone('#faf1e0', 2.6));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.47; g.add(rim);
    const waterM = craft('tex_water_ripples.png', { tint: '#a9e6f7', bump: 0.1, roughness: 0.2, metalness: 0.05, repeat: 1.6, opacity: 0.8 });
    const w1 = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), waterM);
    w1.rotation.x = -Math.PI / 2; w1.position.y = 0.42; g.add(w1);
    /* 기둥 + 2단 접시 */
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.5, 10), st);
    shaft.position.y = 1.15; g.add(shaft);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.62, 0.26, 14), stone('#f7eedd', 2.4));
    bowl.position.y = 1.9; g.add(bowl);
    const w2 = new THREE.Mesh(new THREE.CircleGeometry(0.82, 20), waterM);
    w2.rotation.x = -Math.PI / 2; w2.position.y = 2.04; g.add(w2);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.2, 12), stone('#f7eedd', 2.4));
    top.position.y = 2.4; g.add(top);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), metal('#a9dfd0', 0.35, 0.24));
    finial.position.y = 2.56; g.add(finial);
    /* 물줄기 (반투명) */
    const jetM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#cfeeff'), transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.05, emissive: new THREE.Color('#bfe9f7'), emissiveIntensity: 0.2 });
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.5, 6), jetM);
    jet.position.y = 2.72; g.add(jet);
    for (let i = 0; i < 6; i++){
      const a = i / 6 * Math.PI * 2;
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.022, 5, 8, Math.PI * 0.5), jetM);
      arc.position.set(0, 2.3, 0);
      arc.rotation.y = a; arc.rotation.z = -0.1;
      g.add(arc);
    }
    const pl = new THREE.PointLight('#bfe9f7', 0.5, 7, 2); pl.position.y = 1.4; g.add(pl);
    G.anim.push({ kind: 'fountain', group: g, jets: g.children.filter(c => c.material === jetM) });
    shell(g, 0.024);
    return g;
  }

  /* ============================================================
   * 3-4) 천문대 별 망원경 (석조 받침 + 삼각대 + 황동 경통 + 렌즈 후드)
   * ============================================================ */
  function telescope(){
    const g = new THREE.Group();
    const st = stone('#ece3d3', 1.8);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.34, 12), st);
    base.position.y = 0.17; base.castShadow = true; g.add(base);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 0.2, 12), stone('#f6eedd', 2));
    base2.position.y = 0.42; g.add(base2);
    /* 굵은 삼각대 */
    for (let i = 0; i < 3; i++){
      const a = i / 3 * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.5, 6), metal('#c9a26a', 0.6, 0.32));
      leg.position.set(Math.cos(a) * 0.34, 1.12, Math.sin(a) * 0.34);
      leg.rotation.z = Math.cos(a) * 0.3; leg.rotation.x = -Math.sin(a) * 0.3;
      leg.castShadow = true; g.add(leg);
    }
    const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), metal('#b98f57', 0.62, 0.3));
    pivot.position.y = 1.85; g.add(pivot);
    /* 경통 */
    const tubeG = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 1.5, 12), metal('#d9b06c', 0.62, 0.26));
    tube.rotation.z = Math.PI / 2; tube.castShadow = true; tubeG.add(tube);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.3, 12), metal('#e8c07a', 0.6, 0.3));
    hood.rotation.z = Math.PI / 2; hood.position.x = 0.86; tubeG.add(hood);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.05, 14), new THREE.MeshStandardMaterial({ color: new THREE.Color('#9fd8ff'), transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.1, emissive: new THREE.Color('#5ec8e8'), emissiveIntensity: 0.6 }));
    lens.rotation.z = Math.PI / 2; lens.position.x = 0.99; tubeG.add(lens);
    const eyep = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.22, 8), metal('#b98f57', 0.62, 0.3));
    eyep.rotation.z = Math.PI / 2; eyep.position.x = -0.82; tubeG.add(eyep);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 5, 12), metal('#e8c07a', 0.6, 0.3));
    ring.position.x = 0.4; tubeG.add(ring);
    const gl = glowSprite('#9fd8ff', 0.9, 0.4); gl.position.set(1.02, 0, 0); tubeG.add(gl);
    tubeG.position.set(0, 1.85, 0);
    tubeG.rotation.z = -0.55; tubeG.rotation.y = 0.4;
    g.add(tubeG);
    const pl = new THREE.PointLight('#9fd8ff', 0.45, 6, 2); pl.position.set(0.9, 2.3, 0); g.add(pl);
    G.anim.push({ kind: 'scope', group: tubeG });
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 3-5) 화산 용암 화로 (유적 석조 + lava_glow + 불씨)
   * ============================================================ */
  function lavaBrazier(){
    const g = new THREE.Group();
    const st = dungeon('#d9cfc4', 1.8);
    for (let i = 0; i < 4; i++){
      const a = i / 4 * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 6), st);
      leg.position.set(Math.cos(a) * 0.5, 0.45, Math.sin(a) * 0.5);
      leg.rotation.z = Math.cos(a) * 0.16; leg.rotation.x = -Math.sin(a) * 0.16;
      g.add(leg);
    }
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.44, 0.4, 12), st);
    bowl.position.y = 1.02; bowl.castShadow = true; g.add(bowl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.07, 6, 18), dungeon('#e6dccf', 2.2));
    rim.rotation.x = Math.PI / 2; rim.position.y = 1.22; g.add(rim);
    const lava = new THREE.Mesh(new THREE.CircleGeometry(0.72, 18), craft('tex_lava_glow.png', { tint: '#ff9f5a', bump: 0.12, roughness: 0.4, repeat: 1.2, opacity: 0.9, emissive: '#ff6b2c', emissiveIntensity: 1.1 }));
    lava.rotation.x = -Math.PI / 2; lava.position.y = 1.2; g.add(lava);
    const flames = [];
    const flameMat = toon('#ffb24d', { emissive: '#ff6b2c', emissiveIntensity: 1.7 });
    for (let i = 0; i < 4; i++){
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.2 - i * 0.03, 0.6 + i * 0.14, 6), flameMat);
      f.position.set((i - 1.5) * 0.14, 1.5 + i * 0.08, (i % 2) * 0.12 - 0.06);
      g.add(f); flames.push(f);
    }
    const pl = new THREE.PointLight('#ff7a2c', 1.5, 9, 2); pl.position.y = 1.6; g.add(pl);
    const gl = glowSprite('#ff8a3c', 2.4, 0.5); gl.position.y = 1.5; g.add(gl);
    G.anim.push({ kind: 'lava', group: g, flames, light: pl, base: 1.5 });
    shell(g, 0.022);
    return g;
  }

  /* ============================================================
   * 3-6) 반투명 얼음 이글루 (얇은 얼음 벽돌 4단 + 아치 링)
   * ============================================================ */
  function igloo(){
    const g = new THREE.Group();
    const R = 1.7;
    const ice = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#eaf8ff'), transparent: true, opacity: 0.8, roughness: 0.12, metalness: 0.02, clearcoat: 0.6, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
    const brickMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#f6fdff'), transparent: true, opacity: 0.84, roughness: 0.18, metalness: 0.02, clearcoat: 0.5 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), ice);
    dome.position.y = 0.02; dome.castShadow = true; g.add(dome);
    /* 얇은 얼음 벽돌 판 (곡면 법선 방향으로 살짝 돌출, 4단 엇갈림) */
    const rows = 4;
    for (let r = 0; r < rows; r++){
      const phi = 0.22 + r * 0.24;
      const ringR = Math.sin(phi) * R * 0.99;
      const y = Math.cos(phi) * R;
      const n = Math.max(5, Math.round(ringR * 7));
      for (let i = 0; i < n; i++){
        const a = (i / n) * Math.PI * 2 + (r % 2) * (Math.PI / n) + 0.2;
        if (r === 0 && Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.42) continue;  /* 입구 */
        const brick = new THREE.Mesh(new THREE.BoxGeometry(ringR * 0.42, 0.16, 0.055), brickMat);
        const nx = Math.sin(a) * Math.sin(phi), ny = Math.cos(phi), nz = Math.cos(a) * Math.sin(phi);
        brick.position.set(nx * (R + 0.006), y, nz * (R + 0.006));
        brick.lookAt(brick.position.clone().multiplyScalar(2));
        brick.castShadow = false;
        g.add(brick);
      }
    }
    /* 입구 터널 + 두툼한 아치 링 */
    const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.7, 14, 1, true, 0, Math.PI), ice);
    tunnel.rotation.x = Math.PI / 2; tunnel.rotation.z = Math.PI;
    tunnel.position.set(0, 0.56, R - 0.25); g.add(tunnel);
    for (let i = 0; i < 2; i++){
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 8, 16, Math.PI), brickMat);
      ring.position.set(0, 0.56, R - 0.15 + i * 0.4);
      ring.rotation.z = 0; g.add(ring);
    }
    /* 내부 하늘빛 난로 */
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 7), toon('#bfe9f7', { emissive: '#5ec8e8', emissiveIntensity: 1.5 }));
    fire.position.set(0, 0.24, 0); g.add(fire);
    const pl = new THREE.PointLight('#9fd8ff', 0.8, 5, 2); pl.position.set(0, 1.0, 0); g.add(pl);
    G.anim.push({ kind: 'igloo', group: g, light: pl, base: 0.8 });
    shell(g, 0.018);
    return g;
  }

  /* ============================================================
   * 3-7) 생선 구이 캠프 꼬치 (나무껍질 기둥 + 모닥불 + 생선)
   * ============================================================ */
  function fishCamp(){
    const g = new THREE.Group();
    for (const s of [-1, 1]){
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.1, 6), logWood('#c09a72', 2));
      post.position.set(s * 0.72, 0.55, 0); g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.55, 6), logWood('#b98d63', 2.2));
    bar.rotation.z = Math.PI / 2; bar.position.y = 1.06; g.add(bar);
    /* 모닥불 */
    const fire = new THREE.Group();
    for (let i = 0; i < 7; i++){
      const a = i / 7 * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), stone('#e3d8c6', 1.6));
      st.position.set(Math.cos(a) * 0.44, 0.06, Math.sin(a) * 0.44); st.scale.y = 0.7; fire.add(st);
    }
    for (let i = 0; i < 3; i++){
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6), logWood('#b1835c', 2.4));
      log.rotation.z = Math.PI / 2; log.rotation.y = i * 1.05; log.position.y = 0.12; fire.add(log);
    }
    const flames = [];
    const fm = toon('#ffb24d', { emissive: '#ff7a18', emissiveIntensity: 1.5 });
    for (let i = 0; i < 3; i++){
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.15 - i * 0.03, 0.44 + i * 0.1, 6), fm);
      f.position.set((i - 1) * 0.08, 0.3 + i * 0.04, 0); fire.add(f); flames.push(f);
    }
    const pl = new THREE.PointLight('#ffb066', 1.0, 7, 2); pl.position.y = 0.7; fire.add(pl);
    fire.position.y = 0.02; g.add(fire);
    G.anim.push({ kind: 'fire', group: fire, flames, light: pl, base: 1.0 });
    /* 생선 꼬치 3개 */
    for (let i = 0; i < 3; i++){
      const x = -0.45 + i * 0.45;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 5), logWood('#c9a06c', 3));
      stick.position.set(x, 0.95, 0.02); stick.rotation.x = 0.35; g.add(stick);
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.12, 9, 7), metal('#d9e4ee', 0.25, 0.42));
      fish.position.set(x, 0.86, 0.12); fish.scale.set(1.5, 0.72, 0.55); g.add(fish);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 3), metal('#d9e4ee', 0.25, 0.42));
      tail.position.set(x + 0.22, 0.86, 0.12); tail.rotation.z = -Math.PI / 2; g.add(tail);
    }
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 3-8) 발광 무지개 버섯 3종 (반투명 갓 + 크림 테두리 링 + 점박이)
   * ============================================================ */
  function glowMushrooms(){
    const g = new THREE.Group();
    const cols = ['#ffb3c6', '#a9dfd0', '#c9b6e6'];
    cols.forEach((c, i) => {
      const h = 0.42 + i * 0.16;
      const r = 0.32 + i * 0.08;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.36, h, 8), craft('tex_wood_planks.png', { tint: '#fff6e8', bump: 0.2, roughness: 0.8, repeat: 2 }));
      stem.position.set((i - 1) * 0.62, h / 2, (i % 2) * 0.2); g.add(stem);
      const capMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(c), transparent: true, opacity: 0.78, roughness: 0.32, metalness: 0.02, emissive: new THREE.Color(c), emissiveIntensity: 0.45 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
      cap.position.set((i - 1) * 0.62, h, (i % 2) * 0.2); cap.scale.y = 0.78; g.add(cap);
      /* 크림색 3D 테두리 링 */
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, 0.04, 6, 16), toon('#fff6e8', { emissive: '#ffffff', emissiveIntensity: 0.1 }));
      rim.rotation.x = Math.PI / 2; rim.position.set((i - 1) * 0.62, h + 0.02, (i % 2) * 0.2); g.add(rim);
      /* 점박이 */
      for (let k = 0; k < 5; k++){
        const a = k / 5 * Math.PI * 2;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (k % 2) * 0.012, 6, 5), toon('#fffaf0'));
        dot.position.set((i - 1) * 0.62 + Math.cos(a) * r * 0.6, h + r * 0.28, (i % 2) * 0.2 + Math.sin(a) * r * 0.6);
        g.add(dot);
      }
      const pl = new THREE.PointLight(c, 0.4, 4, 2);
      pl.position.set((i - 1) * 0.62, h + 0.2, (i % 2) * 0.2); g.add(pl);
      const gl = glowSprite(c, r * 3.4, 0.3);
      gl.position.copy(pl.position); g.add(gl);
    });
    shell(g, 0.016);
    return g;
  }

  /* ============================================================
   * 3-9) 금화 & 루비 보물 더미 (황동 금화 + 반투명 루비)
   * ============================================================ */
  function treasurePile(){
    const g = new THREE.Group();
    const coin = metal('#f7cf7a', 0.68, 0.28);
    const ruby = new THREE.MeshStandardMaterial({ color: new THREE.Color('#ff5c7a'), transparent: true, opacity: 0.82, roughness: 0.12, metalness: 0.15, emissive: new THREE.Color('#ff5c7a'), emissiveIntensity: 0.35 });
    for (let i = 0; i < 26; i++){
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.022, 12), coin);
      const a = Math.random() * Math.PI * 2, d = Math.random() * 0.65;
      c.position.set(Math.cos(a) * d, 0.03 + Math.random() * 0.28, Math.sin(a) * d);
      c.rotation.x = (Math.random() - 0.5) * 0.5; c.rotation.z = (Math.random() - 0.5) * 0.5;
      c.castShadow = true; g.add(c);
    }
    for (let i = 0; i < 3; i++){
      const r = new THREE.Mesh(new THREE.OctahedronGeometry(0.14 + i * 0.03, 0), ruby);
      r.position.set(-0.3 + i * 0.3, 0.32 + (i % 2) * 0.16, 0.1 - i * 0.14);
      r.rotation.y = i * 0.7; g.add(r);
      const gl = glowSprite('#ff8aa0', 0.7, 0.35); gl.position.copy(r.position); g.add(gl);
    }
    const pl = new THREE.PointLight('#ffd9a8', 0.5, 4, 2); pl.position.y = 0.6; g.add(pl);
    shell(g, 0.014);
    return g;
  }

  /* ============================================================
   * 3-10) 절벽 전망 데크 (원목 판자 + 나무껍질 기둥 + 난간)
   * ============================================================ */
  function overlookDeck(){
    const g = new THREE.Group();
    const deckM = craft('tex_wood_planks.png', { tint: '#f0d3ac', bump: 0.38, roughness: 0.76, repeat: 2.4 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 2.2), deckM);
    deck.position.y = 0.1; deck.receiveShadow = true; deck.castShadow = true; g.add(deck);
    for (let i = 0; i < 4; i++){
      const plank = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.05, 0.46), i % 2 ? deckM : craft('tex_wood_planks.png', { tint: '#e8c8a0', bump: 0.38, roughness: 0.78, repeat: 2.4 }));
      plank.position.set(0, 0.19, -0.82 + i * 0.55); g.add(plank);
    }
    const barkM = logWood('#c09a72', 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]){
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.0, 7), barkM);
      post.position.set(sx * 1.5, 0.5, sz * 0.9); post.castShadow = true; g.add(post);
    }
    /* 전망 난간 (3면) */
    for (const sz of [-1, 1]){
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.09, 0.09), barkM);
      rail.position.set(0, 1.0, sz * 0.95); g.add(rail);
      for (let i = -1; i <= 1; i++){
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 5), barkM);
        bal.position.set(i * 1.0, 0.62, sz * 0.95); g.add(bal);
      }
    }
    /* 망원경 겸 손잡이 + 깃발 */
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), cloth('#a9dfd0', 1.2));
    fl.position.set(1.6, 1.5, 0.9); g.add(fl);
    const fpole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 5), barkM);
    fpole.position.set(1.42, 1.1, 0.9); g.add(fpole);
    shell(g, 0.022);
    return g;
  }

  /* ============================================================
   * 4-1) 열리는 보물상자 (경첩 개폐 + 내부 금화·루비·빛)
   * ============================================================ */
  function hingedChest(){
    const g = new THREE.Group();
    const wd = craft('tex_wood_planks.png', { tint: '#e2b184', bump: 0.38, roughness: 0.74, repeat: 1.8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.62, 0.76), wd);
    body.position.y = 0.36; body.castShadow = true; g.add(body);
    /* 황동 모서리 띠 2줄 */
    const brass = metal('#e8c07a', 0.66, 0.26);
    for (const x of [-0.42, 0.42]){
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.80), brass);
      band.position.set(x, 0.36, 0); g.add(band);
    }
    /* 뚜껑 (그룹 회전) */
    const lid = new THREE.Group();
    const lidM = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.2, 12, 1, false, 0, Math.PI), wd);
    lidM.rotation.z = Math.PI / 2; lidM.position.y = 0.0; lid.add(lidM);
    for (const x of [-0.42, 0.42]){
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.035, 5, 12, Math.PI), brass);
      band.rotation.y = Math.PI / 2; band.rotation.z = 0; band.position.set(x, 0, 0);
      lid.add(band);
    }
    /* 자물쇠 걸쇠 */
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.07), brass);
    lock.position.set(0, -0.02, 0.4); lid.add(lock);
    lid.position.set(0, 0.66, 0);
    lid.rotation.x = -0.06;
    g.add(lid);
    /* 내부 금화·루비 */
    const inner = new THREE.Group();
    const coin = metal('#f7cf7a', 0.68, 0.26);
    for (let i = 0; i < 12; i++){
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 10), coin);
      c.position.set((Math.random() - 0.5) * 0.8, 0.6 + Math.random() * 0.14, (Math.random() - 0.5) * 0.5);
      c.rotation.z = (Math.random() - 0.5) * 0.6; inner.add(c);
    }
    for (let i = 0; i < 2; i++){
      const r = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color('#ff5c7a'), transparent: true, opacity: 0.82, roughness: 0.12, metalness: 0.15, emissive: new THREE.Color('#ff5c7a'), emissiveIntensity: 0.4 }));
      r.position.set((i ? 0.22 : -0.2), 0.72, 0.05); inner.add(r);
    }
    const gl = glowSprite('#ffe6a8', 1.5, 0.32); gl.position.set(0, 0.8, 0); inner.add(gl);
    const pl = new THREE.PointLight('#ffd9a8', 0.35, 4, 2); pl.position.y = 0.8; inner.add(pl);
    g.add(inner);
    G.anim.push({ kind: 'chest', group: g, lid, inner, open: 0, pl });
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 4-2) 돌아가는 수차 물레방아
   * ============================================================ */
  function waterwheel(){
    const g = new THREE.Group();
    const wheel = new THREE.Group();
    const wd = craft('tex_wood_planks.png', { tint: '#e8c8a0', bump: 0.38, roughness: 0.76, repeat: 2 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 20), wd);
    wheel.add(rim);
    const rim2 = rim.clone(); rim2.position.z = 0.34; wheel.add(rim2);
    for (let i = 0; i < 8; i++){
      const a = i / 8 * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.9, 0.075), wd);
      spoke.rotation.z = a; wheel.add(spoke);
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), craft('tex_wood_planks.png', { tint: '#d8b184', bump: 0.38, roughness: 0.78, repeat: 2 }));
      paddle.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.17);
      paddle.rotation.z = a; wheel.add(paddle);
    }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.7, 8), logWood('#b98d63', 2));
    axle.rotation.x = Math.PI / 2; wheel.add(axle);
    wheel.position.set(0, 1.15, 0);
    g.add(wheel);
    /* 지지대 */
    for (const s of [-1, 1]){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), logWood('#c09a72', 2.2));
      leg.position.set(s * 0.2, 0.6, -0.3); g.add(leg);
    }
    const roofG = tiledRoof(0.9, '#a6dfd0', { seg: 6, eave: '#e2bd92', gem: '#bfe9f7' });
    roofG.position.set(0, 2.1, -0.1); g.add(roofG);
    G.anim.push({ kind: 'wheel', group: wheel });
    shell(g, 0.022);
    return g;
  }

  /* ============================================================
   * 4-3) 굴곡 조약돌 바닥 (3D 릴리프)
   * ============================================================ */
  function cobbleFloor(w, d, n){
    const g = new THREE.Group();
    const mats = [stone('#efe4d2', 2.6), stone('#e2d8c6', 2.4), stone('#f6efe2', 2.8), cliff('#ded5c6', 2)];
    for (let i = 0; i < (n || 46); i++){
      const r = 0.11 + Math.random() * 0.1;
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mats[i % mats.length]);
      m.position.set((Math.random() - 0.5) * w, r * 0.28, (Math.random() - 0.5) * d);
      m.scale.y = 0.42 + Math.random() * 0.16;
      m.rotation.y = Math.random() * 3;
      m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }

  /* ============================================================
   * 4-4) 물결 모래 언덕 바닥 (사인파 굴곡)
   * ============================================================ */
  function sandDunes(w, d){
    const geo = new THREE.PlaneGeometry(w, d, 22, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, Math.sin(x * 1.1) * 0.09 + Math.cos(y * 1.4) * 0.06 + Math.sin((x + y) * 0.6) * 0.05);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, craft('tex_beach_sand.png', { tint: '#f7e2b8', bump: 0.18, roughness: 0.94, repeat: 3.2 }));
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    const g = new THREE.Group();
    g.add(m);
    return g;
  }

  /* ============================================================
   * 4-5) 톱니바퀴 마법 엘리베이터 (10이빨 + 상단 빔 + 황동 체인 + 난간 발판)
   * ============================================================ */
  function gearElevator(){
    const g = new THREE.Group();
    const gear = new THREE.Group();
    const brass = metal('#d9b06c', 0.66, 0.28);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.16, 16), brass);
    core.rotation.x = Math.PI / 2; gear.add(core);
    for (let i = 0; i < 10; i++){
      const a = i / 10 * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.18), brass);
      tooth.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0);
      tooth.rotation.z = a; gear.add(tooth);
    }
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 6, 14), metal('#c9a26a', 0.62, 0.3));
    gear.add(innerRing);
    gear.position.set(-1.5, 2.5, 0);
    g.add(gear);
    /* 상단 빔 + 기둥 */
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.24), logWood('#c09a72', 2.2));
    beam.position.y = 3.6; g.add(beam);
    for (const s of [-1, 1]){
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.7, 0.2), logWood('#c09a72', 2.2));
      post.position.set(s * 1.6, 1.85, 0); post.castShadow = true; g.add(post);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.7, 6), brass);
      chain.position.set(s * 0.75, 2.2, 0.05); g.add(chain);
      for (let i = 0; i < 7; i++){
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 5, 8), brass);
        link.position.set(s * 0.75, 0.95 + i * 0.38, 0.05); link.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(link);
      }
    }
    /* 승강 발판 + 난간 */
    const plat = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.2), craft('tex_wood_planks.png', { tint: '#f0d3ac', bump: 0.38, roughness: 0.76, repeat: 2 }));
    deck.castShadow = true; plat.add(deck);
    for (const s of [-1, 1]){
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.07), metal('#d9b06c', 0.66, 0.28));
      rail.position.set(0, 0.45, s * 0.56); plat.add(rail);
      for (let i = -1; i <= 1; i++){
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 5), metal('#d9b06c', 0.66, 0.28));
        bar.position.set(i * 0.6, 0.22, s * 0.56); plat.add(bar);
      }
    }
    plat.position.set(0.2, 0.4, 0);
    g.add(plat);
    G.anim.push({ kind: 'lift', group: g, gear, plat, t: 0, dir: 1 });
    shell(g, 0.024);
    return g;
  }

  /* ============================================================
   * 4-6) 레버 스위치 장치 (초록 보석 점등)
   * ============================================================ */
  function leverSwitch(){
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.5), stone('#ece2d2', 2));
    base.position.y = 0.2; base.castShadow = true; g.add(base);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.36), metal('#d9b06c', 0.62, 0.3));
    plate.position.y = 0.43; g.add(plate);
    const arm = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.8, 6), metal('#c9a26a', 0.64, 0.3));
    rod.position.y = 0.4; arm.add(rod);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), metal('#e8c07a', 0.62, 0.26));
    knob.position.y = 0.82; arm.add(knob);
    arm.position.y = 0.44;
    arm.rotation.x = -0.35;
    g.add(arm);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color('#7fe3a8'), transparent: true, opacity: 0.82, roughness: 0.16, metalness: 0.1, emissive: new THREE.Color('#3fd07f'), emissiveIntensity: 0.15 }));
    gem.position.set(0, 0.6, 0.26); g.add(gem);
    const pl = new THREE.PointLight('#7fe3a8', 0, 4.5, 2); pl.position.set(0, 0.7, 0.3); g.add(pl);
    G.anim.push({ kind: 'lever', group: g, arm, gem, pl, on: false });
    shell(g, 0.018);
    return g;
  }

  /* ============================================================
   * 4-7) 점프 버섯 트램폴린 (3단 황동 코일 + 탄성 갓 + 크림 테두리)
   * ============================================================ */
  function jumpMushroom(){
    const g = new THREE.Group();
    const coilMat = metal('#e8c07a', 0.66, 0.28);
    for (let i = 0; i < 3; i++){
      const r = 0.42 - i * 0.06;
      const coil = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 5, 16), coilMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.12 + i * 0.14;
      g.add(coil);
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 5), coilMat);
      brace.position.set(r, 0.19 + i * 0.14, 0); g.add(brace);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.22, 12), craft('tex_wood_planks.png', { tint: '#fff2e0', bump: 0.24, roughness: 0.8, repeat: 2 }));
    stem.position.y = 0.5; g.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: new THREE.Color('#ff9fc0'), roughness: 0.42, metalness: 0.02, emissive: new THREE.Color('#ff9fc0'), emissiveIntensity: 0.14 }));
    cap.position.y = 0.58; cap.scale.y = 0.72; cap.castShadow = true; g.add(cap);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.06, 6, 20), toon('#fff6e8'));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.6; g.add(rim);
    for (let i = 0; i < 6; i++){
      const a = i / 6 * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6), toon('#fffaf0'));
      dot.position.set(Math.cos(a) * 0.46, 0.86, Math.sin(a) * 0.46); g.add(dot);
    }
    G.anim.push({ kind: 'jump', group: g, cap, baseY: cap.position.y });
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 4-8) 회전 워프 마법진 (3D 룬 링 + 순간이동)
   * ============================================================ */
  function warpCircle(){
    const g = new THREE.Group();
    const ringMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#c9b6ff'), transparent: true, opacity: 0.82, roughness: 0.2, metalness: 0.1, emissive: new THREE.Color('#9d7bff'), emissiveIntensity: 0.7, side: THREE.DoubleSide });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.055, 6, 28), ringMat);
    r1.rotation.x = Math.PI / 2; r1.position.y = 0.06; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 6, 24), ringMat);
    r2.rotation.x = Math.PI / 2; r2.position.y = 0.12; g.add(r2);
    /* 룬 조각 (링 위 3D) */
    const runes = new THREE.Group();
    for (let i = 0; i < 8; i++){
      const a = i / 8 * Math.PI * 2;
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.035), ringMat);
      rune.position.set(Math.cos(a) * 0.86, 0.16, Math.sin(a) * 0.86);
      rune.rotation.y = -a; runes.add(rune);
    }
    g.add(runes);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1.02, 26), new THREE.MeshBasicMaterial({ color: '#c9b6ff', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; g.add(glow);
    const pl = new THREE.PointLight('#c9b6ff', 0.6, 6, 2); pl.position.y = 0.5; g.add(pl);
    G.anim.push({ kind: 'warp', group: g, runes, r1, r2, pl });
    return g;
  }

  /* ============================================================
   * 4-9) 황동 고양이 풍향계 (십자 암 + 화살촉 + 고양이 귀 머리)
   * ============================================================ */
  function weathervane(){
    const g = new THREE.Group();
    const brass = metal('#e8c07a', 0.66, 0.26);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.2, 8), brass);
    pole.position.y = 1.1; pole.castShadow = true; g.add(pole);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), brass);
    cup.position.y = 0.14; cup.scale.y = 0.6; g.add(cup);
    const vane = new THREE.Group();
    /* 십자 암 */
    for (const rot of [0, Math.PI / 2]){
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.045, 0.045), brass);
      arm.rotation.y = rot; vane.add(arm);
    }
    for (let i = 0; i < 4; i++){
      const a = i * Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 4), brass);
      tip.position.set(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78);
      tip.rotation.z = -Math.PI / 2; tip.rotation.y = -a;
      vane.add(tip);
    }
    /* 고양이 머리 실루엣 */
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), brass);
    head.scale.set(1.1, 0.95, 0.9); head.position.set(0, 0.2, 0); vane.add(head);
    for (const s of [-1, 1]){
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 4), brass);
      ear.position.set(s * 0.1, 0.34, 0); ear.rotation.z = s * 0.22; vane.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.026, 5, 10, Math.PI * 1.3), brass);
    tail.position.set(0, 0.0, -0.16); tail.rotation.y = Math.PI / 2; vane.add(tail);
    vane.position.y = 2.2;
    g.add(vane);
    G.anim.push({ kind: 'vane', group: g, vane });
    shell(g, 0.018);
    return g;
  }

  /* ============================================================
   * 4-10) 부서지는 수정 봉인 기둥 (반투명 수정 + 2단 황동 띠 + 발광)
   * ============================================================ */
  function sealPillar(){
    const g = new THREE.Group();
    const st = dungeon('#e4dcee', 1.8);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.3, 8), st);
    base.position.y = 0.15; base.castShadow = true; g.add(base);
    const crystalMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#c9b6ff'), transparent: true, opacity: 0.78, roughness: 0.14, metalness: 0.05, emissive: new THREE.Color('#9d7bff'), emissiveIntensity: 0.55 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.9, 6), crystalMat);
    shaft.position.y = 1.25; shaft.castShadow = true; g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 6), crystalMat);
    tip.position.y = 2.45; g.add(tip);
    const brass = metal('#e8c07a', 0.66, 0.26);
    for (const y of [0.65, 1.85]){
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 6, 12), brass);
      band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band);
    }
    const pl = new THREE.PointLight('#c9b6ff', 0.65, 6, 2); pl.position.y = 1.3; g.add(pl);
    const gl = glowSprite('#d9c6ff', 2.2, 0.35); gl.position.y = 1.4; g.add(gl);
    g.userData.mats = NH.Parts.collectMats(g);
    shell(g, 0.02);
    return g;
  }

  /* ============================================================
   * 배치
   * ============================================================ */
  const put = (key, obj, x, z, rot) => {
    if (!obj) return null;
    obj.position.set(x, gy(x, z), z);
    obj.rotation.y = rot == null ? 0 : rot;
    grp().add(obj);
    G.spots[key] = { x, z, group: obj };
    return obj;
  };

  G.placeAll = function(){
    const B = W.buildings || {};
    const f = B.forge, s = B.warehouse;
    /* ---- 3차 ---- */
    put('hourglass', hourglass(), -22.6, 40.4, 0.6);            /* 수련탑 입구 근처 */
    put('swing', awningSwing(), 4.6, 11.4, -0.5);               /* 마을 꽃밭 */
    put('fountain', fountain(), -3.0, 6.6, 0);                  /* 광장 정원 */
    put('scope1', telescope(), 72.4, -12.0, -0.9);              /* 3구역 절벽 */
    put('scope2', telescope(), 10.4, 68.4, 2.2);                /* 5구역 절벽 */
    put('brazier', lavaBrazier(), -28.6, 52.4, 0.3);            /* 6구역 보스방 앞 */
    put('igloo', igloo(), 34.4, 84.4, 0.8);                     /* 5구역 설원 */
    put('fishcamp', fishCamp(), -39.4, 4.6, 1.2);               /* 해변 낚시터 */
    put('mushrooms', glowMushrooms(), 56.4, -52.4, 0.4);        /* 2구역 숲 */
    put('pile', treasurePile(), -25.4, 62.6, 0.2);              /* 심연 보상방 */
    put('deck', overlookDeck(), 20.4, -60.4, 0.3);              /* 1구역 절벽 끝 */
    /* ---- 4차 ---- */
    put('chest', hingedChest(), 12.6, 6.4, -0.6);               /* 광장 동쪽 */
    put('wheel', waterwheel(), 1.6, -31.8, 0);                  /* 시냇물 옆 */
    put('cobble', cobbleFloor(4.2, 3.0, 52), -6.0, -17.4, 0);   /* 골목 바닥 */
    put('dunes', sandDunes(9.0, 7.0), -36.4, 0.4, 0.3);         /* 해변 모래 */
    put('lift', gearElevator(), 26.4, -26.4, -0.5);             /* 절벽 옆 */
    put('lever', leverSwitch(), 41.0, 30.4, 0.8);               /* 4구역 입구 */
    put('tramp', jumpMushroom(), 6.4, -24.4, 0);                /* 들판 길목 */
    put('warp', warpCircle(), -18.4, -10.4, 0);                 /* 마을 서쪽 */
    put('vane', weathervane(), 8.4, 12.4, 0);                   /* 광장 */
    const seal = put('seal', sealPillar(), -20.4, 44.4, 0);     /* 6구역 입구 봉인 */
    if (seal && NH.Destruct && NH.Destruct.smash){
      seal.traverse(o => { if (o.isMesh) o.userData.noOutline = true; });
      const obj = { kind: 'smash', type: 'v38seal', x: -20.4, z: 44.4, group: seal, alive: true, hitsLeft: 4, maxHits: 4, respawnAt: 0, wobble: 0, flash: 0, sway: 0, scale: 1, baseY: seal.position.y, v38candy: false, v38seal: true };
      seal.userData.mats = NH.Parts.collectMats(seal);
      seal.userData.chip = '#c9b6ff';
      NH.Destruct.smash.push(obj);
    }
    G.counts = {
      hourglass: !!G.spots.hourglass, swing: !!G.spots.swing, fountain: !!G.spots.fountain,
      telescopes: (G.spots.scope1 ? 1 : 0) + (G.spots.scope2 ? 1 : 0),
      brazier: !!G.spots.brazier, igloo: !!G.spots.igloo, fishCamp: !!G.spots.fishcamp,
      mushrooms: !!G.spots.mushrooms, treasurePile: !!G.spots.pile, deck: !!G.spots.deck,
      chest: !!G.spots.chest, waterwheel: !!G.spots.wheel, cobble: !!G.spots.cobble,
      dunes: !!G.spots.dunes, elevator: !!G.spots.lift, lever: !!G.spots.lever,
      trampoline: !!G.spots.tramp, warp: !!G.spots.warp, vane: !!G.spots.vane, seal: !!G.spots.seal
    };
  };

  /* ============================================================
   * 업데이트 (회전·개폐·점등·워프)
   * ============================================================ */
  let warpCd = 0, trampHop = 0, leverHintAt = 0;
  G.update = function(dt, elapsed){
    const hero = NH.Hero && NH.Hero.pos;
    for (const a of G.anim){
      if (a.kind === 'wheel' && a.group) a.group.rotation.z -= dt * 1.15;
      else if (a.kind === 'lift'){
        a.t += dt * (a.dir > 0 ? 0.5 : -0.5);
        if (a.t > 1){ a.t = 1; a.dir = -1; }
        if (a.t < 0){ a.t = 0; a.dir = 1; }
        const e = a.t * a.t * (3 - 2 * a.t);
        if (a.plat) a.plat.position.y = 0.4 + e * 2.4;
        if (a.gear) a.gear.rotation.z += dt * (a.dir > 0 ? 1.1 : -1.1);
      } else if (a.kind === 'vane' && a.vane){
        a.vane.rotation.y = Math.sin((elapsed || 0) * 0.35) * 0.9 + Math.sin((elapsed || 0) * 1.7) * 0.12;
      } else if (a.kind === 'warp'){
        if (a.runes) a.runes.rotation.y += dt * 0.75;
        if (a.r1) a.r1.rotation.z += dt * 0.4;
        if (a.r2) a.r2.rotation.z -= dt * 0.6;
        if (a.pl) a.pl.intensity = 0.5 + Math.sin((elapsed || 0) * 2.2) * 0.18;
      } else if (a.kind === 'lava' || a.kind === 'fire'){
        a.flames.forEach((f, i) => { f.scale.y = 0.86 + Math.sin((elapsed || 0) * (8 + i) + i) * 0.16; });
        if (a.light) a.light.intensity = a.base * (0.9 + Math.sin((elapsed || 0) * 9) * 0.1);
      } else if (a.kind === 'igloo' && a.light){
        a.light.intensity = a.base * (0.92 + Math.sin((elapsed || 0) * 1.7) * 0.1);
      } else if (a.kind === 'scope' && a.group){
        a.group.rotation.y = Math.sin((elapsed || 0) * 0.22) * 0.22 + 0.4;
      } else if (a.kind === 'fountain'){
        (a.jets || []).forEach((j, i) => { j.scale.y = 0.94 + Math.sin((elapsed || 0) * 3 + i) * 0.06; });
      } else if (a.kind === 'chest'){
        /* 가까이 오면 뚜껑이 열린다 */
        const near = hero && G.spots.chest && Math.hypot(hero.x - G.spots.chest.x, hero.z - G.spots.chest.z) < 3.2;
        a.open = NH.Util.damp(a.open, near ? 1 : 0, 0.4, dt);
        if (a.lid) a.lid.rotation.x = -0.06 - a.open * 1.15;
        if (a.pl) a.pl.intensity = a.open * 0.55;
      } else if (a.kind === 'lever'){
        if (a.on){
          a.arm.rotation.x = NH.Util.damp(a.arm.rotation.x, 0.55, 0.5, dt);
          a.pl.intensity = NH.Util.damp(a.pl.intensity, 0.7, 0.4, dt);
          a.gem.material.emissiveIntensity = 0.9;
        }
      } else if (a.kind === 'jump'){
        a.cap.scale.y = 0.72 + Math.sin((elapsed || 0) * 2.4) * 0.03;
      }
    }
    if (!hero) return;
    /* 트램폴린 — 밟으면 폴짝 */
    if (trampHop > 0) trampHop -= dt;
    const tr = G.spots.tramp;
    if (tr && NH.Hero.rig && NH.Hero.rig.root && Math.abs(hero.y - gy(tr.x, tr.z)) < 0.3){
      const d = Math.hypot(hero.x - tr.x, hero.z - tr.z);
      if (d < 1.1 && trampHop <= 0){
        trampHop = 0.85;
        try {
          NH.FX.spawnSparks(new THREE.Vector3(tr.x, gy(tr.x, tr.z) + 0.9, tr.z), '#ffb3c6', 14, { speed: 2.2, up: 3.4, life: 0.5 });
          NH.Audio && NH.Audio.swing && NH.Audio.swing(1.4);
        } catch (e){}
      }
    }
    if (trampHop > 0){
      const k = trampHop / 0.85;
      NH.Hero.rig.root.position.y += Math.sin(k * Math.PI) * 1.5;
    }
    /* 레버 — 가까이 서면 켜진다 */
    const lv = G.spots.lever;
    if (lv){
      const a = G.anim.find(x => x.kind === 'lever');
      const d = Math.hypot(hero.x - lv.x, hero.z - lv.z);
      if (d < 2.0 && a && !a.on){
        a.on = true;
        try {
          NH.UI.toast('🔆 레버 작동 · 초록 봉인이 깨어났어요', 'good');
          NH.FX.spawnSparks(new THREE.Vector3(lv.x, gy(lv.x, lv.z) + 0.9, lv.z), '#7fe3a8', 16, { speed: 2.4, up: 2.6, life: 0.6 });
        } catch (e){}
      }
    }
    /* 워프 마법진 — 올라서면 마을 중앙으로 */
    if (warpCd > 0) warpCd -= dt;
    const wp = G.spots.warp;
    if (wp && warpCd <= 0 && Math.hypot(hero.x - wp.x, hero.z - wp.z) < 0.9){
      warpCd = 6;
      try {
        NH.FX.ring(new THREE.Vector3(wp.x, gy(wp.x, wp.z) + 0.1, wp.z), '#c9b6ff', { to: 3.0, life: 0.6, from: 0.3 });
        NH.FX.spawnSparks(new THREE.Vector3(wp.x, gy(wp.x, wp.z) + 0.6, wp.z), '#d9c6ff', 22, { speed: 3.0, up: 4, life: 0.7 });
        NH.Hero.pos.set(0, gy(0, 2), 2);
        NH.Hero.rig.root.position.set(0, gy(0, 2), 2);
        NH.World._camFollow = { x: 0, z: 2 };
        NH.UI.toast('🌀 워프 마법진 · 마을 중앙으로 이동했어요', 'good');
      } catch (e){}
    }
  };
})();
