/* ============================================================
 * 냥이 무쌍 · 9-10차 신규 필드 소품 (컬러 SVG/3D 카툰 · 시스템 이모지 없음)
 *  - 냥이 뽑기 머신 · 간식 가판대 · 고양이 이정표 푯말
 *  - 조개/소라/불가사리/작은 모래성 포켓 · 카툔 버섯 군락 · 이끼/덩굴 바위
 *  - 캠프 랜턴 · 숯가마 · 고양이 깃발 말뚝 · 바람개비 · 생선 상자/자루 묶음
 *  - 발바닥 디딤돌 · 작은 깃발 포인트 · 암석 단차
 *  - 미니게임: 방울 표적 · 발자국 마커 · 제재소 건물/발판
 * 전부 MeshToonMaterial(NH.Parts.clay) + #111827 카툰 외곽선.
 * ============================================================ */
window.NH = window.NH || {};
NH.Props910 = {
  _m(color, opts){ return NH.Parts.clay(color, opts || {}); },

  /* ---------- 냥이 뽑기 머신 ---------- */
  gachaMachine(){
    const g = new THREE.Group();
    const body = this._m('#FF8FAB');
    const cream = this._m('#FFFBEB');
    const gold = this._m('#FFB703');
    const dark = this._m('#5B3A15');
    const glass = NH.Parts.clay('#BFE9FF', { transparent: true, opacity: 0.55 });
    const base = NH.Parts.box(1.5, 0.72, 1.2, body); base.position.y = 0.36; g.add(base);
    const belly = NH.Parts.box(1.36, 0.42, 1.06, cream); belly.position.y = 0.8; g.add(belly);
    const dome = NH.Parts.sph(0.62, glass, 16); dome.position.y = 1.34; dome.scale.set(1, 0.88, 1); g.add(dome);
    for (let i = 0; i < 9; i++){
      const b = NH.Parts.sph(0.11, i % 3 === 0 ? gold : i % 3 === 1 ? body : cream, 8);
      const a = (i / 9) * Math.PI * 2;
      b.position.set(Math.cos(a) * 0.3, 1.14 + (i % 3) * 0.08, Math.sin(a) * 0.3);
      g.add(b);
    }
    const cap = NH.Parts.cyl(0.2, 0.24, 0.16, body, 10); cap.position.y = 1.98; g.add(cap);
    /* 고양이 귀 · 꼬리 손잡이 */
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.13, 0.24, body, 8);
      ear.position.set(s * 0.22, 2.14, 0); ear.rotation.z = s * 0.2; g.add(ear);
    }
    const knob = NH.Parts.cyl(0.16, 0.16, 0.1, gold, 10);
    knob.rotation.x = Math.PI / 2; knob.position.set(0, 0.86, 0.56); g.add(knob);
    const tray = NH.Parts.box(0.52, 0.14, 0.24, dark); tray.position.set(0, 0.5, 0.62); g.add(tray);
    /* 발바닥 간판 */
    const paw = NH.Parts.sph(0.2, gold, 10); paw.position.set(0, 1.66, 0.58); paw.scale.set(1, 0.8, 0.5); g.add(paw);
    NH.Parts.addOutline(g, 0.22, 1.05);
    return g;
  },

  /* ---------- 간식 가판대 ---------- */
  snackStall(){
    const g = new THREE.Group();
    const wood = this._m('#B07D4F');
    const woodD = this._m('#7C4D25');
    const cream = this._m('#FFFBEB');
    const pink = this._m('#FF8FAB');
    const gold = this._m('#FFB703');
    const top = NH.Parts.box(2.1, 0.16, 1.0, wood); top.position.y = 1.05; g.add(top);
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.42, 0.42]){
      const leg = NH.Parts.box(0.14, 1.05, 0.14, woodD);
      leg.position.set(sx, 0.52, sz); g.add(leg);
    }
    const apron = NH.Parts.box(2.1, 0.5, 0.08, cream); apron.position.set(0, 0.78, 0.5); g.add(apron);
    for (const sx of [-0.72, 0.0, 0.72]){
      const roof = NH.Parts.box(0.86, 0.1, 1.2, sx === 0 ? cream : pink);
      roof.position.set(sx, 2.18, 0); roof.rotation.x = 0.06; g.add(roof);
    }
    for (const sx of [-1.02, 1.02]){
      const post = NH.Parts.cyl(0.07, 0.08, 2.1, woodD, 6);
      post.position.set(sx, 1.1, -0.36); g.add(post);
    }
    /* 간식 단지 3개 */
    for (let i = 0; i < 3; i++){
      const jar = NH.Parts.cyl(0.17, 0.19, 0.34, i === 1 ? gold : pink, 10);
      jar.position.set(-0.6 + i * 0.6, 1.3, 0.1); g.add(jar);
      const lid = NH.Parts.cyl(0.2, 0.2, 0.07, cream, 10);
      lid.position.set(-0.6 + i * 0.6, 1.5, 0.1); g.add(lid);
    }
    NH.Parts.addOutline(g, 0.22, 1.05);
    return g;
  },

  /* ---------- 고양이 이정표 푯말 ---------- */
  signpost(color){
    const g = new THREE.Group();
    const wood = this._m('#A97142');
    const woodD = this._m('#7C4D25');
    const cream = this._m('#FEF3C7');
    const c = this._m(color || '#FF8FAB');
    const post = NH.Parts.box(0.2, 2.3, 0.2, wood); post.position.y = 1.15; g.add(post);
    for (let i = 0; i < 2; i++){
      const board = NH.Parts.box(1.24, 0.34, 0.1, cream);
      board.position.set(i ? -0.26 : 0.26, 1.86 - i * 0.52, i ? -0.08 : 0.08);
      board.rotation.y = i ? 0.24 : -0.2;
      g.add(board);
      const stripe = NH.Parts.box(1.0, 0.08, 0.04, c);
      stripe.position.set(board.position.x, board.position.y, board.position.z + 0.08);
      stripe.rotation.y = board.rotation.y;
      g.add(stripe);
    }
    /* 고양이 귀 장식 */
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.1, 0.18, c, 7);
      ear.position.set(s * 0.13, 2.36, 0); ear.rotation.z = s * 0.18; g.add(ear);
    }
    const cap = NH.Parts.cyl(0.16, 0.13, 0.12, woodD, 8); cap.position.y = 2.3; g.add(cap);
    NH.Parts.addOutline(g, 0.18, 1.05);
    return g;
  },

  /* ---------- 조개 · 소라 · 불가사리 · 작은 모래성 ---------- */
  shellPocket(kind){
    const g = new THREE.Group();
    const sand = this._m('#F4D35E');
    const shell = this._m('#FFF2E0');
    const pink = this._m('#FBCFE8');
    const star = this._m('#FF9A6A');
    const wet = this._m('#D9B763');
    if (kind === 'castle'){
      const b = NH.Parts.cyl(0.5, 0.6, 0.42, sand, 10); b.position.y = 0.21; g.add(b);
      for (const s of [-1, 1]){
        const t = NH.Parts.cyl(0.16, 0.2, 0.5, wet, 8); t.position.set(s * 0.34, 0.42, 0.06); g.add(t);
        const flag = NH.Parts.box(0.02, 0.2, 0.16, pink); flag.position.set(s * 0.34, 0.78, 0.12); g.add(flag);
      }
      const gate = NH.Parts.box(0.2, 0.24, 0.06, wet); gate.position.set(0, 0.16, 0.52); g.add(gate);
    } else {
      for (let i = 0; i < 3; i++){
        const sh = NH.Parts.sph(0.16 + i * 0.03, i % 2 ? pink : shell, 8);
        sh.position.set(-0.3 + i * 0.3, 0.09, (i % 2) * 0.14);
        sh.scale.set(1.1, 0.5, 1.2); sh.rotation.y = i * 1.2; g.add(sh);
        const rib = NH.Parts.box(0.02, 0.05, 0.3, i % 2 ? '#BE185D' : '#D6C7A1');
        rib.position.copy(sh.position); rib.position.y += 0.06; rib.rotation.y = i * 1.2; g.add(rib);
      }
      const sf = NH.Parts.star(0.2, star, 0.05);
      sf.position.set(0.38, 0.06, 0.24); sf.rotation.x = -Math.PI / 2; g.add(sf);
    }
    return g;
  },

  /* ---------- 카툰 버섯 군락 ---------- */
  mushroomCluster(colors){
    const g = new THREE.Group();
    const C = colors || ['#EF4444', '#A78BFA', '#FBBF24'];
    const stem = this._m('#FFF7ED');
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++){
      const h = 0.24 + Math.random() * 0.36;
      const st = NH.Parts.cyl(0.07, 0.09, h, stem, 7);
      const x = (Math.random() - 0.5) * 1.2, z = (Math.random() - 0.5) * 1.2;
      st.position.set(x, h / 2, z); g.add(st);
      const cap = NH.Parts.sph(0.16 + Math.random() * 0.12, this._m(C[i % C.length]), 10);
      cap.position.set(x, h + 0.04, z); cap.scale.set(1, 0.68, 1); g.add(cap);
      const dot = NH.Parts.sph(0.035, this._m('#FFFBEB'), 6);
      dot.position.set(x + 0.07, h + 0.13, z + 0.05); g.add(dot);
    }
    NH.Parts.addOutline(g, 0.16, 1.06);
    return g;
  },

  /* ---------- 이끼/덩굴 바위 ---------- */
  mossyRock(size){
    const g = new THREE.Group();
    const s = size || 1;
    const rock = this._m('#8B93A7');
    const moss = this._m('#6ECF8E');
    const base = NH.Parts.ico(0.62 * s, rock, 1);
    base.position.y = 0.5 * s; base.scale.set(1.15, 0.95, 1.0); base.rotation.y = Math.random() * 3; g.add(base);
    const top = NH.Parts.ico(0.4 * s, moss, 1);
    top.position.set(0.1 * s, 0.92 * s, 0.05 * s); top.scale.set(1.0, 0.42, 1.0); g.add(top);
    const side = NH.Parts.ico(0.2 * s, moss, 0);
    side.position.set(-0.45 * s, 0.38 * s, 0.3 * s); side.scale.set(1, 0.5, 0.8); g.add(side);
    /* 덩굴 */
    for (let i = 0; i < 2; i++){
      const vine = NH.Parts.cyl(0.035, 0.05, 0.7 * s, this._m('#3F9463'), 5);
      vine.position.set(-0.3 + i * 0.62, 0.55 * s, 0.42 * s);
      vine.rotation.x = 0.3; vine.rotation.z = i ? 0.3 : -0.25; g.add(vine);
    }
    NH.Parts.addOutline(g, 0.3 * s, 1.03);
    return g;
  },

  /* ---------- 캠프 랜턴 ---------- */
  campLantern(){
    const g = new THREE.Group();
    const wood = this._m('#8A6A45');
    const metal = this._m('#64748B');
    const glass = NH.Parts.clay('#FFD166', { emissive: '#FFB703', emissiveIntensity: 0.7, transparent: true, opacity: 0.85 });
    const post = NH.Parts.cyl(0.07, 0.09, 1.5, wood, 6); post.position.y = 0.75; g.add(post);
    const arm = NH.Parts.box(0.5, 0.07, 0.07, metal); arm.position.set(0.2, 1.5, 0); g.add(arm);
    const cage = NH.Parts.cyl(0.2, 0.2, 0.36, metal, 8); cage.position.set(0.42, 1.26, 0); g.add(cage);
    const bulb = NH.Parts.sph(0.14, glass, 10); bulb.position.set(0.42, 1.26, 0); g.add(bulb);
    const capTop = NH.Parts.cone(0.24, 0.14, metal, 8); capTop.position.set(0.42, 1.49, 0); g.add(capTop);
    const glow = NH.Parts.glowSprite('#FFD166', 1.6, 0.42);
    glow.position.set(0.42, 1.26, 0); g.add(glow);
    g.userData = { glow, bulb };
    NH.Parts.addOutline(g, 0.16, 1.05);
    return g;
  },

  /* ---------- 숯가마 ---------- */
  charcoalKiln(){
    const g = new THREE.Group();
    const clay = this._m('#7C5A43');
    const dark = this._m('#3F3226');
    const ember = NH.Parts.clay('#FF6B35', { emissive: '#FF4D1C', emissiveIntensity: 0.8 });
    const mound = NH.Parts.cone(0.92, 1.25, clay, 10); mound.position.y = 0.62; g.add(mound);
    const mouth = NH.Parts.cyl(0.24, 0.3, 0.3, dark, 8);
    mouth.rotation.x = Math.PI / 2; mouth.position.set(0, 0.36, 0.82); g.add(mouth);
    for (let i = 0; i < 3; i++){
      const e = NH.Parts.sph(0.07 + i * 0.01, ember, 6);
      e.position.set((i - 1) * 0.12, 0.34, 0.95); g.add(e);
    }
    const smoke = NH.Parts.glowSprite('#E2E8F0', 1.1, 0.22);
    smoke.position.set(0, 1.42, 0); g.add(smoke);
    g.userData = { smoke };
    NH.Parts.addOutline(g, 0.24, 1.04);
    return g;
  },

  /* ---------- 고양이 깃발 말뚝 ---------- */
  bannerStake(color){
    const g = new THREE.Group();
    const wood = this._m('#7C4D25');
    const c = this._m(color || '#FF5D8F');
    const cream = this._m('#FFFBEB');
    const pole = NH.Parts.cyl(0.05, 0.06, 1.5, wood, 6); pole.position.y = 0.75; g.add(pole);
    const flag = NH.Parts.box(0.06, 0.5, 0.62, c); flag.position.set(0.03, 1.18, 0.32); g.add(flag);
    const notch = NH.Parts.cone(0.14, 0.16, c, 4);
    notch.rotation.x = Math.PI / 2; notch.position.set(0.03, 1.18, 0.66); g.add(notch);
    const paw = NH.Parts.sph(0.1, cream, 8); paw.position.set(0.04, 1.18, 0.34); paw.scale.set(0.6, 1, 1); g.add(paw);
    NH.Parts.addOutline(g, 0.14, 1.05);
    g.userData = { flag };
    return g;
  },

  /* ---------- 바람개비 ---------- */
  pinwheel(colors){
    const g = new THREE.Group();
    const wood = this._m('#8A6A45');
    const C = colors || ['#FF5D8F', '#FBBF24', '#38BDF8', '#34D399'];
    const pole = NH.Parts.cyl(0.035, 0.045, 1.3, wood, 5); pole.position.y = 0.65; g.add(pole);
    const head = new THREE.Group(); head.position.set(0.06, 1.32, 0.12); g.add(head);
    for (let i = 0; i < 4; i++){
      const blade = NH.Parts.box(0.34, 0.3, 0.02, this._m(C[i % C.length]));
      blade.position.set(Math.cos(i * Math.PI / 2) * 0.19, Math.sin(i * Math.PI / 2) * 0.19, 0);
      blade.rotation.z = i * Math.PI / 2 + 0.5;
      head.add(blade);
    }
    const pin = NH.Parts.sph(0.06, this._m('#FFFBEB'), 8); pin.position.z = 0.04; head.add(pin);
    NH.Parts.addOutline(g, 0.12, 1.06);
    g.userData = { head };
    return g;
  },

  /* ---------- 생선 상자 / 자루 묶음 ---------- */
  fishCrates(){
    const g = new THREE.Group();
    const wood = this._m('#B07D4F');
    const woodD = this._m('#7C4D25');
    const fish = this._m('#38BDF8');
    const sack = this._m('#E9C46A');
    const box = NH.Parts.box(1.0, 0.44, 0.7, wood); box.position.y = 0.22; g.add(box);
    for (const s of [-1, 1]){
      const rim = NH.Parts.box(1.02, 0.08, 0.72, woodD); rim.position.set(0, 0.44 * (s > 0 ? 1 : 0.2), 0); g.add(rim);
    }
    for (let i = 0; i < 3; i++){
      const f = NH.Parts.sph(0.14, fish, 8);
      f.position.set(-0.28 + i * 0.28, 0.5, 0.02); f.scale.set(1.5, 0.5, 0.7);
      f.rotation.y = 0.4 + i; g.add(f);
      const tail = NH.Parts.cone(0.1, 0.16, fish, 4);
      tail.rotation.z = -Math.PI / 2; tail.position.set(-0.28 + i * 0.28 + 0.24, 0.5, 0.02); g.add(tail);
    }
    for (let i = 0; i < 2; i++){
      const bg = NH.Parts.sph(0.32, sack, 10);
      bg.position.set(0.86 + i * 0.42, 0.3, -0.05 + i * 0.2);
      bg.scale.set(0.86, 1.0, 0.86); g.add(bg);
      const tie = NH.Parts.cyl(0.1, 0.14, 0.1, woodD, 6);
      tie.position.set(0.86 + i * 0.42, 0.6, -0.05 + i * 0.2); g.add(tie);
    }
    NH.Parts.addOutline(g, 0.2, 1.05);
    return g;
  },

  /* ---------- 작은 깃발 포인트 ---------- */
  flagPoint(color){
    const g = new THREE.Group();
    const c = this._m(color || '#FFD166');
    const stone = this._m('#CBD5E1');
    const base = NH.Parts.cyl(0.22, 0.26, 0.14, stone, 8); base.position.y = 0.07; g.add(base);
    const pole = NH.Parts.cyl(0.02, 0.02, 0.62, this._m('#94A3B8'), 5); pole.position.y = 0.42; g.add(pole);
    const flag = NH.Parts.box(0.02, 0.18, 0.24, c); flag.position.set(0, 0.62, 0.13); g.add(flag);
    const glow = NH.Parts.glowSprite(color || '#FFD166', 0.9, 0.22);
    glow.position.y = 0.5; g.add(glow);
    return g;
  },

  /* ---------- 발바닥 디딤돌 (바닥 장식) ---------- */
  pawStep(color, r){
    const g = new THREE.Group();
    const m = this._m(color || '#E8D9C3', { transparent: true, opacity: 0.95 });
    const disc = NH.Parts.cyl(r || 0.3, (r || 0.3) * 1.05, 0.06, m, 12);
    g.add(disc);
    const jellies = [[-0.12, 0.0], [0, 0.1], [0.12, 0.0]];
    for (const j of jellies){
      const s = NH.Parts.sph((r || 0.3) * 0.11, m, 6);
      s.position.set(j[0], 0.05, j[1]); s.scale.set(1, 0.4, 1.2); g.add(s);
    }
    return g;
  },

  /* ---------- 암석 단차 (지형 경사면 장식) ---------- */
  rockLedge(w, h, color){
    const g = new THREE.Group();
    const rock = this._m(color || '#7D8496');
    const rockD = this._m('#5B6270');
    const n = 3;
    for (let i = 0; i < n; i++){
      const s = NH.Parts.box(w * (1 - i * 0.12), h, 0.9 - i * 0.1, i % 2 ? rockD : rock);
      s.position.y = h / 2 + i * h * 0.55;
      s.position.z = -i * 0.18;
      s.rotation.y = (i - 1) * 0.05;
      g.add(s);
    }
    const cap = NH.Parts.ico(0.34, rock, 0);
    cap.position.set(w * 0.34, h * 1.9, 0.1); cap.scale.set(1.2, 0.5, 1); g.add(cap);
    NH.Parts.addOutline(g, 0.3, 1.03);
    return g;
  },

  /* ---------- 미니게임: 방울 표적 ---------- */
  bellTarget(){
    const g = new THREE.Group();
    const gold = this._m('#FFD166', { emissive: '#FFB703', emissiveIntensity: 0.55 });
    const pink = this._m('#FF8FAB');
    const stand = NH.Parts.cyl(0.05, 0.07, 0.5, this._m('#7C4D25'), 5);
    stand.position.y = 0.25; g.add(stand);
    const bell = NH.Parts.sph(0.24, gold, 12);
    bell.position.y = 0.76; bell.scale.set(1, 1.1, 1); g.add(bell);
    const lip = NH.Parts.torus(0.19, 0.04, gold, 12);
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.58; g.add(lip);
    const ribbon = NH.Parts.box(0.1, 0.3, 0.05, pink);
    ribbon.position.set(0, 0.98, 0.14); g.add(ribbon);
    const glow = NH.Parts.glowSprite('#FFD166', 1.8, 0.42);
    glow.position.y = 0.78; g.add(glow);
    g.userData = { bell, glow };
    NH.Parts.addOutline(g, 0.16, 1.06);
    return g;
  },

  /* ---------- 미니게임: 발자국 마커 ---------- */
  pawMarker(color){
    const g = new THREE.Group();
    const c = color || '#FF8FAB';
    const mat = NH.Parts.clay(c, { transparent: true, opacity: 0.65 });
    const pad = NH.Parts.sph(0.26, mat, 10);
    pad.position.y = 0.06; pad.scale.set(1, 0.22, 1.15); g.add(pad);
    for (const j of [[-0.19, 0.16], [0, 0.28], [0.19, 0.16]]){
      const s = NH.Parts.sph(0.09, mat, 7);
      s.position.set(j[0], 0.06, j[1]); s.scale.set(1, 0.35, 1.1); g.add(s);
    }
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 20),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.04; g.add(halo);
    g.userData = { halo };
    return g;
  },

  /* ---------- 제재소 3D 건물 ---------- */
  mill(level){
    const g = new THREE.Group();
    const lv = Math.max(1, level | 0);
    const wood = this._m('#B07D4F');
    const woodD = this._m('#7C4D25');
    const roof = this._m('#D9A05B');
    const cream = this._m('#FFFBEB');
    const metal = this._m('#94A3B8');
    const pink = this._m('#FF8FAB');
    const base = NH.Parts.box(3.2, 1.5, 2.6, wood); base.position.y = 0.75; g.add(base);
    for (let i = 0; i < 4; i++){
      const beam = NH.Parts.box(0.14, 1.5, 0.14, woodD);
      beam.position.set(-1.5 + i * 1.0, 0.75, 1.32); g.add(beam);
    }
    const roofA = NH.Parts.box(3.7, 0.16, 1.7, roof);
    roofA.position.set(0, 1.86, 0.72); roofA.rotation.x = -0.42; g.add(roofA);
    const roofB = NH.Parts.box(3.7, 0.16, 1.7, roof);
    roofB.position.set(0, 1.86, -0.72); roofB.rotation.x = 0.42; g.add(roofB);
    /* 고양이 귀 지붕 장식 */
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.3, 0.46, pink, 8);
      ear.position.set(s * 1.2, 2.42, 0); ear.rotation.z = s * 0.16; g.add(ear);
    }
    /* 톱날 · 작업대 */
    const wheel = new THREE.Group(); wheel.position.set(1.9, 0.9, 0.2); g.add(wheel);
    const disc = NH.Parts.cyl(0.6, 0.6, 0.08, metal, 16);
    disc.rotation.z = Math.PI / 2; wheel.add(disc);
    for (let i = 0; i < 8; i++){
      const tooth = NH.Parts.box(0.16, 0.1, 0.06, cream);
      const a = (i / 8) * Math.PI * 2;
      tooth.position.set(0, Math.cos(a) * 0.62, Math.sin(a) * 0.62);
      tooth.rotation.x = a; wheel.add(tooth);
    }
    const bench = NH.Parts.box(1.5, 0.14, 0.6, woodD); bench.position.set(0, 0.62, 1.5); g.add(bench);
    for (let i = 0; i < 3; i++){
      const pl = NH.Parts.box(1.3, 0.06, 0.2, cream);
      pl.position.set(0, 0.7 + i * 0.07, 1.5); g.add(pl);
    }
    /* 9-11차: 제재소 옆 통나무·목판 묶음 (SD 비율로 큼직하게) */
    if (NH.Props911){
      const st = NH.Props911.plankStack({ w: 1.55, d: 0.5, layers: 3 });
      st.position.set(-2.05, 0, 1.35); st.rotation.y = 0.18; g.add(st);
      const lb = NH.Props911.logBundle({ r: 0.28, len: 1.45 });
      lb.position.set(2.35, 0, -1.15); lb.rotation.y = -0.16; g.add(lb);
    }
    /* 간판 */
    const sign = NH.Parts.box(1.1, 0.4, 0.08, cream); sign.position.set(0, 1.3, 1.36); g.add(sign);
    const signBar = NH.Parts.box(0.9, 0.08, 0.04, woodD); signBar.position.set(0, 1.3, 1.42); g.add(signBar);
    if (lv >= 2){
      /* 확장 제재대 */
      const ext = NH.Parts.box(1.1, 0.12, 1.9, woodD);
      ext.position.set(-2.2, 0.5, 0); g.add(ext);
      const wheel2 = NH.Parts.cyl(0.4, 0.4, 0.08, metal, 14);
      wheel2.rotation.z = Math.PI / 2; wheel2.position.set(-2.2, 0.85, 0.6); g.add(wheel2);
    }
    g.userData = { wheel, lv };
    NH.Parts.addOutline(g, 0.3, 1.03);
    return g;
  },

  /* ---------- 들판 수풀 덤불 (두꺼운 외곽선) ---------- */
  bushClump(color, n){
    const g = new THREE.Group();
    const C = color || ['#4FA96B', '#63C98A', '#3F8F5B'];
    const cnt = n || 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < cnt; i++){
      const r = 0.28 + Math.random() * 0.26;
      const b = NH.Parts.ico(r, this._m(C[i % C.length]), 1);
      b.position.set((Math.random() - 0.5) * 0.9, r * 0.78, (Math.random() - 0.5) * 0.9);
      b.scale.set(1.1, 0.9, 1.05);
      g.add(b);
    }
    const flower = this._m('#FFB3C6');
    for (let i = 0; i < 2; i++){
      const f = NH.Parts.sph(0.07, flower, 6);
      f.position.set((Math.random() - 0.5) * 1.0, 0.52, (Math.random() - 0.5) * 1.0);
      g.add(f);
    }
    NH.Parts.addOutline(g, 0.24, 1.07);
    return g;
  },

  /* ---------- 4색 보석 광맥 (군집 장식) ---------- */
  gemVein(color){
    const g = new THREE.Group();
    const c = color || '#EF4444';
    const rock = this._m('#6B7280');
    const rockD = this._m('#4B5563');
    const gem = NH.Parts.clay(c, { emissive: c, emissiveIntensity: 0.65, roughness: 0.28 });
    const base = NH.Parts.ico(0.5, rock, 1);
    base.position.y = 0.3; base.scale.set(1.2, 0.75, 1.05); g.add(base);
    const b2 = NH.Parts.ico(0.3, rockD, 0);
    b2.position.set(0.52, 0.2, 0.24); g.add(b2);
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++){
      const h = 0.22 + Math.random() * 0.3;
      const cr = NH.Parts.cone(0.1 + Math.random() * 0.07, h, gem, 5);
      cr.position.set((Math.random() - 0.5) * 0.72, 0.5 + h * 0.4, (Math.random() - 0.5) * 0.72);
      cr.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * 3, (Math.random() - 0.5) * 0.4);
      g.add(cr);
    }
    const glow = NH.Parts.glowSprite(c, 1.5, 0.22);
    glow.position.y = 0.55; g.add(glow);
    g.userData = { glow };
    NH.Parts.addOutline(g, 0.26, 1.04);
    return g;
  },

  /* ---------- 마을 벤치 ---------- */
  bench(){
    const g = new THREE.Group();
    const wood = this._m('#B07D4F');
    const woodD = this._m('#7C4D25');
    /* 11차 D: 바닥에 반쯤 파뭍히지 않도록 낮은 석재 받춴 + 다리 굵기 보강 */
    const base = NH.Parts.box(1.62, 0.1, 0.62, this._m('#CFC8B8')); base.position.y = 0.05; g.add(base);
    const seat = NH.Parts.box(1.5, 0.14, 0.52, wood); seat.position.y = 0.52; g.add(seat);
    const back = NH.Parts.box(1.5, 0.38, 0.12, woodD); back.position.set(0, 0.82, -0.21); g.add(back);
    for (const sx of [-0.58, 0.58]) for (const sz of [-0.18, 0.18]){
      const leg = NH.Parts.box(0.14, 0.42, 0.14, woodD); leg.position.set(sx, 0.31, sz); g.add(leg);
    }
    const pad = NH.Parts.box(1.2, 0.08, 0.4, this._m('#FFB3C6')); pad.position.y = 0.61; g.add(pad);
    NH.Parts.addOutline(g, 0.18, 1.05);
    return g;
  },

  /* ---------- 화분 ---------- */
  flowerPot(color){
    const g = new THREE.Group();
    const pot = this._m('#D97706');
    const soil = this._m('#5B3A15');
    const green = this._m('#4FA96B');
    const petal = this._m(color || '#F472B6');
    const body = NH.Parts.cyl(0.26, 0.2, 0.42, pot, 10); body.position.y = 0.21; g.add(body);
    const rim = NH.Parts.cyl(0.3, 0.3, 0.08, pot, 10); rim.position.y = 0.44; g.add(rim);
    const so = NH.Parts.cyl(0.24, 0.24, 0.05, soil, 10); so.position.y = 0.47; g.add(so);
    for (let i = 0; i < 3; i++){
      const leaf = NH.Parts.cone(0.1, 0.3, green, 5);
      const a = (i / 3) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.1, 0.62, Math.sin(a) * 0.1);
      leaf.rotation.z = Math.cos(a) * 0.3; leaf.rotation.x = Math.sin(a) * 0.3; g.add(leaf);
      const fl = NH.Parts.sph(0.08, petal, 6);
      fl.position.set(Math.cos(a) * 0.16, 0.76, Math.sin(a) * 0.16); g.add(fl);
    }
    NH.Parts.addOutline(g, 0.16, 1.05);
    return g;
  },

  /* ---------- 수면 부표 ---------- */
  buoy(){
    const g = new THREE.Group();
    const red = this._m('#EF4444');
    const cream = this._m('#FFFBEB');
    const metal = this._m('#94A3B8');
    const b = NH.Parts.sph(0.26, red, 10); b.scale.set(1, 1.15, 1); b.position.y = 0.18; g.add(b);
    const top = NH.Parts.sph(0.18, cream, 10); top.position.y = 0.38; g.add(top);
    const pole = NH.Parts.cyl(0.03, 0.03, 0.34, metal, 5); pole.position.y = 0.6; g.add(pole);
    const flag = NH.Parts.box(0.02, 0.16, 0.2, cream); flag.position.set(0, 0.72, 0.1); g.add(flag);
    NH.Parts.addOutline(g, 0.14, 1.06);
    return g;
  },

  /* ---------- 양동이 ---------- */
  bucket(){
    const g = new THREE.Group();
    const body = NH.Parts.cyl(0.22, 0.18, 0.34, this._m('#4ECDC4'), 10); body.position.y = 0.17; g.add(body);
    const rim = NH.Parts.torus(0.21, 0.03, this._m('#3B82F6'), 10); rim.rotation.x = Math.PI / 2; rim.position.y = 0.33; g.add(rim);
    const handle = NH.Parts.torus(0.2, 0.02, this._m('#CBD5E1'), 10); handle.rotation.y = Math.PI / 2; handle.position.y = 0.34; g.add(handle);
    NH.Parts.addOutline(g, 0.14, 1.06);
    return g;
  },

  /* ---------- 지붕 위 고양이 실루엣 ---------- */
  roofCat(color){
    const g = new THREE.Group();
    const m = this._m(color || '#4B5563');
    const body = NH.Parts.sph(0.2, m, 10); body.scale.set(1, 1.2, 0.9); body.position.y = 0.26; g.add(body);
    const head = NH.Parts.sph(0.14, m, 10); head.position.set(0, 0.52, 0.04); g.add(head);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.06, 0.12, m, 6);
      ear.position.set(s * 0.08, 0.64, 0.04); ear.rotation.z = s * 0.16; g.add(ear);
    }
    const tail = NH.Parts.torus(0.16, 0.035, m, 10, 0.9);
    tail.position.set(0.12, 0.28, -0.14); tail.rotation.y = 0.7; tail.rotation.x = 0.5; g.add(tail);
    NH.Parts.addOutline(g, 0.12, 1.05);
    return g;
  },

  /* ---------- 제재소 발판 ---------- */
  millPad(){
    const g = new THREE.Group();
    const stone = this._m('#CBD5E1');
    const wood = this._m('#D9A05B');
    const gold = this._m('#FFB703');
    const disc = NH.Parts.cyl(1.15, 1.25, 0.12, stone, 20); disc.position.y = 0.06; g.add(disc);
    const plank = NH.Parts.box(1.0, 0.06, 0.28, wood); plank.position.set(0, 0.14, -0.2); g.add(plank);
    const plank2 = NH.Parts.box(1.0, 0.06, 0.28, wood); plank2.position.set(0, 0.14, 0.16); g.add(plank2);
    const saw = NH.Parts.cyl(0.26, 0.26, 0.04, this._m('#94A3B8'), 12);
    saw.rotation.x = -Math.PI / 2; saw.position.set(0, 0.2, 0.5); g.add(saw);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.4, 24),
      new THREE.MeshBasicMaterial({ color: '#FFD166', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.13; g.add(ring);
    const glow = NH.Parts.glowSprite('#FFD166', 2.2, 0.2); glow.position.y = 0.4; g.add(glow);
    g.userData = { ring, glow };
    return g;
  }
};
