/* ============================================================
 * 냥이 무쌍 · 드롭 물품 (24종 3D 실물 · 포물선 물리 · 풀링 · 자석 흡수)
 * 공통: Pop(포물선) → Spin → getGroundHeight 바운스 → 그림자 안착 → 0.4초 뒤 자석
 * ============================================================ */
window.NH = window.NH || {};

NH.Loot = {
  items: [],
  bag: [],
  settling: false,
  pickCombo: 0,
  comboT: 0,
  lastFullWarn: 0,
  clock: 0,
  pool: {},
  defs: {},

  /* ---------- 재질/지오메트리 캐시 ---------- */
  _mat(color, opts){
    opts = opts || {};
    const m = NH.Parts.clay(color, {
      roughness: opts.rough == null ? 0.5 : opts.rough,
      metalness: opts.metal || 0,
      emissive: opts.emissive, emissiveIntensity: opts.ei,
      transparent: !!opts.transparent, opacity: opts.opacity == null ? 1 : opts.opacity
    });
    return m;
  },
  _geo(key, make){
    if (!this._geos) this._geos = {};
    if (!this._geos[key]) this._geos[key] = make();
    return this._geos[key];
  },

  init(scene){
    this.scene = scene;
    this.shadowGeo = this._geo('sh', () => new THREE.CircleGeometry(0.22, 14));
    this.shadowMat = new THREE.MeshBasicMaterial({ color: 0x0a1420, transparent: true, opacity: 0.28, depthWrite: false });
    /* 24종 정의 */
    this.defs = {
      /* --- 필드 채집물 --- */
      apple: { free: false, res: 'apple', val: 1, build: () => this._apple() },
      wood: { free: false, res: 'wood', val: 1, build: () => this._wood() },
      stone: { free: false, res: 'stone', val: 1, build: () => this._stone() },
      ore: { free: false, res: 'ore', val: 1, build: () => this._ore() },
      /* --- 6-1차: 3종 나무 · 밀밭 · 빵집 자원 --- */
      hardwood: { free: false, res: 'hardwood', val: 1, beam: '#C79A5B', build: () => this._hardwood() },
      coconut: { free: false, res: 'coconut', val: 1, build: () => this._coconut() },
      wheat: { free: false, res: 'wheat', val: 1, beam: '#F2CE5A', build: () => this._wheatBundle() },
      bread: { free: false, res: 'bread', val: 4, beam: '#FFB347', build: () => this._bread() },
      berry: { free: false, res: 'berry', val: 1, build: () => this._berry() },
      shell: { free: false, bag: 'shell', val: 1, build: () => this._shell() },
      /* --- 성장 오브 --- */
      orb_orange: { free: false, bag: 'orb', val: 8, build: () => this._orb('#F97316', '#FDE68A', 1) },
      orb_red: { free: false, bag: 'orb', val: 14, build: () => this._orb('#EF4444', '#7F1D1D', 1.15) },
      orb_soul: { free: false, bag: 'orb', val: 12, build: () => this._orb('#10B981', '#D1FAE5', 1, true) },
      orb_white: { free: false, bag: 'orb', val: 18, build: () => this._orb('#F8FAFC', '#FDE68A', 1.05, false, true) },
      /* --- 강화 재료 --- */
      scroll_wpn: { free: false, bag: 'scroll', val: 1, build: () => this._scroll('#FEF3C7') },
      stone_blue: { free: false, bag: 'blue', val: 3, build: () => this._blueStone() },
      crystal_green: { free: false, bag: 'green', val: 2, build: () => this._crystal('#22C55E') },
      trait_stone: { free: false, bag: 'trait', val: 1, build: () => this._traitStone() },
      elixir: { free: false, bag: 'elixir', val: 1, build: () => this._elixir() },
      hero_shard: { free: false, bag: 'shard', val: 1, build: () => this._shard() },
      /* --- 몬스터 전리품 --- */
      jelly: { free: false, bag: 'jelly', val: 2, build: () => this._jelly() },
      meat: { free: false, bag: 'meat', val: 3, build: () => this._meat() },
      boss_core: { free: false, bag: 'core', val: 25, build: () => this._bossCore() },
      /* --- 재화·특수 --- */
      gold: { free: true, val: 3, build: () => this._coin() },
      xp_gem: { free: true, val: 5, build: () => this._xpGem() },
      gem_pink: { free: true, val: 2, build: () => this._pinkGem() },
      blueprint: { free: true, val: 6, beam: '#3b82f6', build: () => this._scroll('#2563EB', true) },
      key_dungeon: { free: true, beam: '#fbbf24', val: 1, build: () => this._key() },
      /* --- 바다 물고기 --- */
      fish: { free: false, bag: 'fish', val: 3, beam: '#38BDF8', build: () => NH.Props.fishMesh('fish') },
      golden_fish: { free: false, bag: 'fish', val: 12, beam: '#FACC15', build: () => NH.Props.fishMesh('golden') }
    };
  },

  /* ---------- 24종 메쉬 ---------- */
  _apple(){
    const g = new THREE.Group();
    const body = new THREE.Mesh(this._geo('apple', () => new THREE.SphereGeometry(0.17, 12, 10)), this._mat('#E53935', { rough: 0.35, emissive: '#7f1010', ei: 0.12 }));
    body.scale.set(1, 0.9, 1); body.castShadow = true; g.add(body);
    const stem = new THREE.Mesh(this._geo('stem', () => new THREE.CylinderGeometry(0.014, 0.018, 0.1, 5)), this._mat('#6D4C41'));
    stem.position.y = 0.18; g.add(stem);
    const leaf = new THREE.Mesh(this._geo('leaf', () => new THREE.SphereGeometry(0.06, 6, 4)), this._mat('#4CAF50'));
    leaf.position.set(0.06, 0.2, 0); leaf.scale.set(1.4, 0.3, 0.8); leaf.rotation.z = -0.4; g.add(leaf);
    return g;
  },
  _wood(){
    const g = new THREE.Group();
    const bark = new THREE.Mesh(this._geo('log', () => new THREE.CylinderGeometry(0.11, 0.11, 0.44, 8)), this._mat('#6D4C41', { rough: 0.85 }));
    bark.rotation.z = Math.PI / 2; bark.castShadow = true; g.add(bark);
    for (const s of [-1, 1]){
      const face = new THREE.Mesh(this._geo('logFace', () => new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10)), this._mat('#D7CCC8'));
      face.rotation.z = Math.PI / 2; face.position.x = s * 0.225; g.add(face);
      const ring = new THREE.Mesh(this._geo('logRing', () => new THREE.TorusGeometry(0.055, 0.008, 4, 10)), this._mat('#A1887F'));
      ring.rotation.y = Math.PI / 2; ring.position.x = s * 0.235; g.add(ring);
    }
    const twig = new THREE.Mesh(this._geo('twig', () => new THREE.CylinderGeometry(0.02, 0.03, 0.14, 5)), this._mat('#5D4037'));
    twig.position.set(0.02, 0.11, 0); twig.rotation.z = 0.5; g.add(twig);
    return g;
  },
  _hardwood(){
    const g = new THREE.Group();
    const bark = new THREE.Mesh(this._geo('hlog', () => new THREE.CylinderGeometry(0.13, 0.135, 0.5, 9)),
      this._mat('#4E342E', { rough: 0.88, map: NH.Parts.tex('bark') }));
    bark.rotation.z = Math.PI / 2; bark.castShadow = true; g.add(bark);
    for (const s of [-1, 1]){
      const face = new THREE.Mesh(this._geo('hlogFace', () => new THREE.CylinderGeometry(0.125, 0.125, 0.024, 12)),
        this._mat('#C08A5A', { rough: 0.75 }));
      face.rotation.z = Math.PI / 2; face.position.x = s * 0.256; g.add(face);
      for (let i = 1; i <= 2; i++){
        const ring = new THREE.Mesh(this._geo('hlogRing', () => new THREE.TorusGeometry(0.06, 0.008, 4, 12)), this._mat('#8D5A34'));
        ring.rotation.y = Math.PI / 2; ring.position.x = s * 0.27;
        ring.scale.setScalar(i);
        g.add(ring);
      }
    }
    /* 고급 목재 표시: 금속 띠 */
    const band = new THREE.Mesh(this._geo('hlogBand', () => new THREE.TorusGeometry(0.145, 0.018, 5, 14)),
      this._mat('#F0B429', { rough: 0.35, metal: 0.6, emissive: '#7a4a00', ei: 0.3 }));
    band.rotation.y = Math.PI / 2; g.add(band);
    const chip = new THREE.Mesh(this._geo('hchip', () => new THREE.BoxGeometry(0.1, 0.03, 0.05)), this._mat('#A9713F'));
    chip.position.set(0.04, 0.14, 0.02); chip.rotation.y = 0.6; g.add(chip);
    return g;
  },

  _coconut(){
    const g = new THREE.Group();
    const shell = new THREE.Mesh(this._geo('coco', () => new THREE.SphereGeometry(0.16, 12, 10)),
      this._mat('#6D4322', { rough: 0.86, map: NH.Parts.tex('palmbark') }));
    shell.position.y = 0.16; shell.scale.set(1, 1.05, 1); shell.castShadow = true; g.add(shell);
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2;
      const hole = new THREE.Mesh(this._geo('cocoHole', () => new THREE.SphereGeometry(0.028, 6, 5)), this._mat('#38200F'));
      hole.position.set(Math.cos(a) * 0.05, 0.2, 0.145);
      g.add(hole);
    }
    /* 섬유 다발 */
    for (let i = 0; i < 4; i++){
      const f = new THREE.Mesh(this._geo('cocoFiber', () => new THREE.ConeGeometry(0.02, 0.1, 4)), this._mat('#B08B5A'));
      const a = (i / 4) * Math.PI * 2;
      f.position.set(Math.cos(a) * 0.06, 0.32, Math.sin(a) * 0.06);
      f.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      g.add(f);
    }
    /* 짚 받침 */
    const bed = new THREE.Mesh(this._geo('cocoBed', () => new THREE.TorusGeometry(0.13, 0.022, 4, 12)), this._mat('#D9B36A', { rough: 0.8 }));
    bed.position.y = 0.03; bed.rotation.x = Math.PI / 2; g.add(bed);
    return g;
  },

  /* 3D 밀 다발 (노란 원기둥 묶음 + 빨간 끈) */
  _wheatBundle(){
    const g = new THREE.Group();
    const stalkMat = this._mat('#EFC94C', { rough: 0.72, map: NH.Parts.tex('grain') });
    const earMat = this._mat('#F7D96B', { rough: 0.68, emissive: '#7a5a10', ei: 0.08 });
    const stalks = [[0, 0, 0, 0.1], [0.07, 0.02, 0.3, -0.12], [-0.07, -0.01, -0.24, 0.14], [0.02, 0.06, -0.1, 0.05]];
    for (const s of stalks){
      const st = new THREE.Mesh(this._geo('wheatStalk', () => new THREE.CylinderGeometry(0.022, 0.03, 0.52, 5)), stalkMat);
      st.position.set(s[0], 0.26, s[1]); st.rotation.z = s[3]; st.rotation.x = s[2];
      st.castShadow = true; g.add(st);
      const ear = new THREE.Mesh(this._geo('wheatEar', () => new THREE.ConeGeometry(0.055, 0.19, 6)), earMat);
      ear.position.set(s[0] - Math.sin(s[3]) * 0.28, 0.55, s[1] - Math.sin(s[2]) * 0.28);
      ear.rotation.z = s[3]; ear.rotation.x = s[2];
      g.add(ear);
      for (let k = 0; k < 3; k++){
        const awn = new THREE.Mesh(this._geo('wheatAwn', () => new THREE.BoxGeometry(0.007, 0.13, 0.007)), earMat);
        const aa = (k / 3) * Math.PI * 2;
        awn.position.set(s[0] - Math.sin(s[3]) * 0.36 + Math.cos(aa) * 0.03, 0.65, s[1] + Math.sin(aa) * 0.03);
        awn.rotation.set(Math.sin(aa) * 0.3, 0, Math.cos(aa) * 0.3);
        g.add(awn);
      }
    }
    /* 빨간 끈 */
    const tie = new THREE.Mesh(this._geo('wheatTie', () => new THREE.TorusGeometry(0.075, 0.018, 5, 12)),
      this._mat('#DC2626', { rough: 0.6 }));
    tie.position.y = 0.24; tie.rotation.x = Math.PI / 2; g.add(tie);
    const knot = new THREE.Mesh(this._geo('wheatKnot', () => new THREE.BoxGeometry(0.05, 0.05, 0.03)), this._mat('#B91C1C'));
    knot.position.set(0.08, 0.24, 0); g.add(knot);
    return g;
  },

  /* 3D 식빵/바게트 (노릇한 껍질 + 윗면 칼집) */
  _bread(){
    const g = new THREE.Group();
    const crust = this._mat('#C98A3E', { rough: 0.7, map: NH.Parts.tex('breadcrust') });
    const crustTop = this._mat('#E0A657', { rough: 0.66, map: NH.Parts.tex('breadcrust') });
    const body = new THREE.Mesh(this._geo('breadBody', () => new THREE.SphereGeometry(0.19, 14, 11)), crust);
    body.position.y = 0.16; body.scale.set(1.45, 0.82, 1.0); body.castShadow = true; g.add(body);
    const top = new THREE.Mesh(this._geo('breadTop', () => new THREE.SphereGeometry(0.17, 12, 9)), crustTop);
    top.position.y = 0.22; top.scale.set(1.4, 0.55, 0.94); g.add(top);
    /* 칼집 3줄 */
    for (let i = 0; i < 3; i++){
      const cut = new THREE.Mesh(this._geo('breadCut', () => new THREE.BoxGeometry(0.028, 0.03, 0.2)), this._mat('#F6DFAF', { rough: 0.6 }));
      cut.position.set(-0.09 + i * 0.09, 0.27, 0);
      cut.rotation.y = 0.5; cut.rotation.z = 0.1;
      g.add(cut);
    }
    /* 밀가루 */
    for (let i = 0; i < 3; i++){
      const fl = new THREE.Mesh(this._geo('breadFlour', () => new THREE.SphereGeometry(0.022, 5, 4)), this._mat('#FFF6E0', { rough: 0.8 }));
      fl.position.set((Math.random() - 0.5) * 0.2, 0.27, (Math.random() - 0.5) * 0.08);
      g.add(fl);
    }
    return g;
  },

  _stone(){
    const g = new THREE.Group();
    const m = this._mat('#94A3B8', { rough: 0.9 });
    const a = new THREE.Mesh(this._geo('rockA', () => new THREE.DodecahedronGeometry(0.14, 0)), m);
    a.position.y = 0.12; a.castShadow = true; a.scale.set(1.1, 0.8, 1); g.add(a);
    const b = new THREE.Mesh(this._geo('rockB', () => new THREE.DodecahedronGeometry(0.09, 0)), this._mat('#7B8794', { rough: 0.92 }));
    b.position.set(0.13, 0.07, 0.06); b.rotation.y = 1.1; g.add(b);
    return g;
  },
  _ore(){
    const g = new THREE.Group();
    const rock = new THREE.Mesh(this._geo('oreRock', () => new THREE.DodecahedronGeometry(0.16, 0)), this._mat('#475569', { rough: 0.85 }));
    rock.position.y = 0.13; rock.scale.set(1.1, 0.85, 1); rock.castShadow = true; g.add(rock);
    const gemMat = this._mat('#38BDF8', { rough: 0.25, metal: 0.5, emissive: '#0ea5e9', ei: 0.8 });
    for (let i = 0; i < 3; i++){
      const c = new THREE.Mesh(this._geo('oreGem', () => new THREE.ConeGeometry(0.045, 0.18, 5)), gemMat);
      const a = (i / 3) * Math.PI * 2;
      c.position.set(Math.cos(a) * 0.07, 0.24, Math.sin(a) * 0.07);
      c.rotation.z = Math.cos(a) * 0.4; c.rotation.x = Math.sin(a) * 0.4;
      g.add(c);
    }
    return g;
  },
  _berry(){
    const g = new THREE.Group();
    const m = this._mat('#E11D48', { rough: 0.3, emissive: '#7f1030', ei: 0.25 });
    const geo = this._geo('berry', () => new THREE.SphereGeometry(0.075, 8, 6));
    const pos = [[0, 0.1, 0], [0.1, 0.13, 0.02], [-0.09, 0.14, 0.03], [0.02, 0.2, -0.07]];
    for (const p of pos){
      const b = new THREE.Mesh(geo, m);
      b.position.set(p[0], p[1], p[2]); b.castShadow = true; g.add(b);
    }
    const leafM = this._mat('#4CAF50');
    for (let i = 0; i < 2; i++){
      const l = new THREE.Mesh(this._geo('leafSmall', () => new THREE.SphereGeometry(0.06, 6, 4)), leafM);
      l.position.set(i ? 0.06 : -0.05, 0.24, 0);
      l.scale.set(1.3, 0.25, 0.7); l.rotation.z = i ? -0.5 : 0.5;
      g.add(l);
    }
    return g;
  },
  _shell(){
    const g = new THREE.Group();
    const m = this._mat('#FCE4EC', { rough: 0.45 });
    for (const s of [-1, 1]){
      const half = new THREE.Mesh(this._geo('shellHalf', () => new THREE.SphereGeometry(0.15, 10, 6, 0, Math.PI)), m);
      half.scale.set(1, 0.5, 1);
      half.rotation.set(-Math.PI / 2, 0, s * 0.35);
      half.position.set(s * 0.05, 0.11, 0);
      g.add(half);
    }
    const pearl = new THREE.Mesh(this._geo('pearl', () => new THREE.SphereGeometry(0.05, 10, 8)),
      this._mat('#FFFFFF', { rough: 0.15, emissive: '#ffffff', ei: 0.4 }));
    pearl.position.y = 0.14; g.add(pearl);
    return g;
  },
  _orb(color, coreColor, scale, soul, goldRing){
    const g = new THREE.Group();
    const outer = new THREE.Mesh(this._geo('orb', () => new THREE.SphereGeometry(0.17, 14, 12)),
      this._mat(color, { transparent: true, opacity: 0.88, rough: 0.2, emissive: color, ei: 0.7 }));
    outer.scale.setScalar(scale || 1); outer.castShadow = true; g.add(outer);
    const core = new THREE.Mesh(this._geo('orbCore', () => new THREE.SphereGeometry(0.08, 10, 8)),
      this._mat(coreColor, { rough: 0.2, emissive: coreColor, ei: 1.2 }));
    core.scale.setScalar((scale || 1) * 1.05); g.add(core);
    const ringMat = this._mat(goldRing ? '#FDE047' : color, { rough: 0.3, metal: 0.4, emissive: color, ei: 0.6 });
    const ring = new THREE.Mesh(this._geo('orbRing', () => new THREE.TorusGeometry(0.2, 0.014, 6, 16)), ringMat);
    ring.rotation.set(1.1, 0.4, 0.3); ring.scale.setScalar(scale || 1); g.add(ring);
    if (soul){
      for (let i = 0; i < 3; i++){
        const tail = new THREE.Mesh(this._geo('soulTail', () => new THREE.ConeGeometry(0.06, 0.22, 5)),
          this._mat('#10B981', { transparent: true, opacity: 0.7, emissive: '#10B981', ei: 0.9 }));
        tail.position.set((Math.random() - 0.5) * 0.12, 0.22 + i * 0.05, (Math.random() - 0.5) * 0.12);
        tail.rotation.z = (Math.random() - 0.5) * 0.5;
        g.add(tail);
      }
    }
    return g;
  },
  _scroll(color, blue){
    const g = new THREE.Group();
    const paper = new THREE.Mesh(this._geo('scroll', () => new THREE.CylinderGeometry(0.11, 0.11, 0.34, 10)),
      this._mat(color, { rough: 0.8, emissive: blue ? '#1e40af' : '#000000', ei: blue ? 0.3 : 0 }));
    paper.rotation.z = Math.PI / 2; paper.castShadow = true; g.add(paper);
    for (const s of [-1, 1]){
      const rod = new THREE.Mesh(this._geo('scrollRod', () => new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6)), this._mat('#8D6E63'));
      rod.rotation.z = Math.PI / 2; rod.position.x = s * 0.2; g.add(rod);
    }
    const ribbon = new THREE.Mesh(this._geo('ribbon', () => new THREE.TorusGeometry(0.115, 0.022, 5, 12)),
      this._mat(blue ? '#FBBF24' : '#DC2626', { rough: 0.4, metal: 0.3 }));
    ribbon.rotation.y = Math.PI / 2; g.add(ribbon);
    return g;
  },
  _blueStone(){
    const g = new THREE.Group();
    const m = this._mat('#2563EB', { rough: 0.25, metal: 0.4, emissive: '#1d4ed8', ei: 0.75 });
    const body = new THREE.Mesh(this._geo('blueStone', () => new THREE.CylinderGeometry(0.075, 0.075, 0.26, 6)), m);
    body.castShadow = true; g.add(body);
    const tip = new THREE.Mesh(this._geo('blueTip', () => new THREE.ConeGeometry(0.075, 0.12, 6)), m);
    tip.position.y = 0.19; g.add(tip);
    const bot = new THREE.Mesh(this._geo('blueTip2', () => new THREE.ConeGeometry(0.075, 0.1, 6)), m);
    bot.position.y = -0.18; bot.rotation.x = Math.PI; g.add(bot);
    return g;
  },
  _crystal(color){
    const g = new THREE.Group();
    const m = this._mat(color, { rough: 0.2, emissive: color, ei: 0.8 });
    const geo = this._geo('crystal', () => new THREE.OctahedronGeometry(0.1, 0));
    const arr = [[0, 0.16, 0, 1.4], [0.11, 0.1, 0.04, 0.9], [-0.1, 0.11, -0.03, 0.8]];
    for (const a of arr){
      const c = new THREE.Mesh(geo, m);
      c.position.set(a[0], a[1], a[2]); c.scale.set(1, a[3], 1); c.rotation.y = Math.random() * 3;
      c.castShadow = true; g.add(c);
    }
    return g;
  },
  _traitStone(){
    const g = new THREE.Group();
    const cube = new THREE.Mesh(this._geo('traitCube', () => new THREE.BoxGeometry(0.22, 0.22, 0.22)),
      this._mat('#84CC16', { rough: 0.4, emissive: '#4d7c0f', ei: 0.35 }));
    cube.position.y = 0.13; cube.rotation.y = 0.5; cube.castShadow = true; g.add(cube);
    const rune = new THREE.Mesh(this._geo('runePlane', () => new THREE.BoxGeometry(0.14, 0.14, 0.01)),
      this._mat('#365314', { rough: 0.6 }));
    rune.position.set(0, 0.13, 0.115); rune.rotation.y = 0.5; g.add(rune);
    return g;
  },
  _elixir(){
    const g = new THREE.Group();
    const body = new THREE.Mesh(this._geo('elixirBody', () => new THREE.SphereGeometry(0.13, 12, 10)),
      this._mat('#F59E0B', { transparent: true, opacity: 0.9, rough: 0.15, emissive: '#b45309', ei: 0.5 }));
    body.position.y = 0.14; body.scale.set(1, 1.05, 1); g.add(body);
    const neck = new THREE.Mesh(this._geo('elixirNeck', () => new THREE.CylinderGeometry(0.045, 0.06, 0.11, 8)),
      this._mat('#E5E7EB', { transparent: true, opacity: 0.45, rough: 0.1 }));
    neck.position.y = 0.27; g.add(neck);
    const cork = new THREE.Mesh(this._geo('cork', () => new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8)), this._mat('#7B5230'));
    cork.position.y = 0.33; g.add(cork);
    return g;
  },
  _shard(){
    const g = new THREE.Group();
    const medal = new THREE.Mesh(this._geo('shard', () => new THREE.CylinderGeometry(0.14, 0.14, 0.05, 6)),
      this._mat('#A855F7', { rough: 0.3, metal: 0.5, emissive: '#7e22ce', ei: 0.6 }));
    medal.rotation.x = Math.PI / 2; medal.position.y = 0.14; medal.castShadow = true; g.add(medal);
    const rim = new THREE.Mesh(this._geo('shardRim', () => new THREE.TorusGeometry(0.14, 0.018, 5, 6)),
      this._mat('#FBBF24', { rough: 0.35, metal: 0.6 }));
    rim.position.y = 0.14; g.add(rim);
    return g;
  },
  _jelly(){
    const g = new THREE.Group();
    const outer = new THREE.Mesh(this._geo('jelly', () => new THREE.SphereGeometry(0.16, 12, 9)),
      this._mat('#4ADE80', { transparent: true, opacity: 0.72, rough: 0.2, emissive: '#16a34a', ei: 0.5 }));
    outer.position.y = 0.1; outer.scale.set(1.15, 0.75, 1.15); outer.castShadow = true; g.add(outer);
    const core = new THREE.Mesh(this._geo('jellyCore', () => new THREE.SphereGeometry(0.07, 8, 6)),
      this._mat('#15803D', { rough: 0.3, emissive: '#14532d', ei: 0.6 }));
    core.position.y = 0.1; g.add(core);
    return g;
  },
  _meat(){
    const g = new THREE.Group();
    const meat = new THREE.Mesh(this._geo('meat', () => new THREE.SphereGeometry(0.15, 10, 8)),
      this._mat('#C62828', { rough: 0.6, emissive: '#7f1d1d', ei: 0.15 }));
    meat.position.y = 0.14; meat.scale.set(1.2, 0.85, 0.9); meat.castShadow = true; g.add(meat);
    const bone = this._geo('bone', () => new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6));
    const bm = this._mat('#F8FAFC', { rough: 0.4 });
    const b1 = new THREE.Mesh(bone, bm);
    b1.rotation.z = Math.PI / 2; b1.position.set(0, 0.14, 0.05); g.add(b1);
    for (const s of [-1, 1]){
      const knob = new THREE.Mesh(this._geo('boneKnob', () => new THREE.SphereGeometry(0.05, 8, 6)), bm);
      knob.position.set(s * 0.18, 0.14, 0.05); g.add(knob);
    }
    return g;
  },
  _bossCore(){
    const g = new THREE.Group();
    const core = new THREE.Mesh(this._geo('bossCore', () => new THREE.OctahedronGeometry(0.19, 0)),
      this._mat('#9333EA', { rough: 0.2, emissive: '#7e22ce', ei: 1.3 }));
    core.position.y = 0.24; core.castShadow = true; g.add(core);
    const ring = new THREE.Mesh(this._geo('bossRing', () => new THREE.TorusGeometry(0.26, 0.02, 6, 20)),
      this._mat('#1F2937', { rough: 0.3, metal: 0.8 }));
    ring.position.y = 0.24; ring.rotation.x = 1.2; g.add(ring);
    return g;
  },
  _coin(){
    const g = new THREE.Group();
    const coin = new THREE.Mesh(this._geo('coin', () => new THREE.CylinderGeometry(0.14, 0.14, 0.035, 14)),
      this._mat('#FACC15', { rough: 0.3, metal: 0.7, emissive: '#a16207', ei: 0.35 }));
    coin.rotation.x = Math.PI / 2; coin.position.y = 0.16; coin.castShadow = true; g.add(coin);
    const rim = new THREE.Mesh(this._geo('coinRim', () => new THREE.TorusGeometry(0.14, 0.016, 5, 14)),
      this._mat('#FDE047', { rough: 0.25, metal: 0.8 }));
    rim.position.y = 0.16; g.add(rim);
    return g;
  },
  _xpGem(){
    const g = new THREE.Group();
    const gem = new THREE.Mesh(this._geo('xpGem', () => new THREE.OctahedronGeometry(0.16, 0)),
      this._mat('#22D3EE', { rough: 0.2, emissive: '#0891b2', ei: 0.9 }));
    gem.position.y = 0.22; gem.scale.set(0.85, 1.35, 0.85); gem.castShadow = true; g.add(gem);
    const glow = NH.Parts.glowSprite('#22D3EE', 0.9, 0.55); glow.position.y = 0.22; g.add(glow);
    return g;
  },
  _pinkGem(){
    const g = new THREE.Group();
    const top = new THREE.Mesh(this._geo('pinkTop', () => new THREE.CylinderGeometry(0.15, 0.09, 0.07, 8)),
      this._mat('#EC4899', { rough: 0.2, emissive: '#be185d', ei: 0.8 }));
    top.position.y = 0.22; top.castShadow = true; g.add(top);
    const bot = new THREE.Mesh(this._geo('pinkBot', () => new THREE.ConeGeometry(0.09, 0.2, 8)),
      this._mat('#F472B6', { rough: 0.2, emissive: '#be185d', ei: 0.8 }));
    bot.position.y = 0.08; bot.rotation.x = Math.PI; g.add(bot);
    return g;
  },
  _key(){
    const g = new THREE.Group();
    const m = this._mat('#FBBF24', { rough: 0.3, metal: 0.7, emissive: '#a16207', ei: 0.3 });
    const ring = new THREE.Mesh(this._geo('keyRing', () => new THREE.TorusGeometry(0.09, 0.026, 6, 14)), m);
    ring.position.y = 0.3; g.add(ring);
    const shaft = new THREE.Mesh(this._geo('keyShaft', () => new THREE.CylinderGeometry(0.026, 0.026, 0.28, 6)), m);
    shaft.position.y = 0.14; g.add(shaft);
    for (let i = 0; i < 2; i++){
      const tooth = new THREE.Mesh(this._geo('keyTooth', () => new THREE.BoxGeometry(0.07, 0.04, 0.03)), m);
      tooth.position.set(0.04, 0.04 + i * 0.07, 0); g.add(tooth);
    }
    return g;
  },

  /* ---------- 스폰 ---------- */
  _make(type){
    const def = this.defs[type] || this.defs.stone;
    const pool = this.pool[type] || (this.pool[type] = []);
    let mesh = pool.pop();
    if (!mesh){ mesh = def.build(); mesh.userData.type = type; }
    mesh.visible = true;
    return mesh;
  },

  _add(type, pos, value, extra){
    if (!this.defs[type]) type = 'stone';
    const mesh = this._make(type);
    mesh.position.set(pos.x + (Math.random() - 0.5) * 0.5, (pos.y || 0) + 0.9, pos.z + (Math.random() - 0.5) * 0.5);
    /* 수직 빛기둥(beam)이 기울지 않도록 Y축 회전만 준다 */
    mesh.rotation.set(0, Math.random() * 6, 0);
    /* 바닥 드롭 아이템을 1.55배 키워 멀리서도 또렷하게 */
    mesh.scale.setScalar(1.55);
    if (mesh.parent) mesh.parent.remove(mesh);
    this.scene.add(mesh);
    const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.setScalar(1.5);
    this.scene.add(shadow);
    const it = {
      type, value: value == null ? (this.defs[type].val || 1) : value,
      mesh, shadow, pos: mesh.position,
      vel: new THREE.Vector3((Math.random() - 0.5) * 4.2, 4.2 + Math.random() * 2.6, (Math.random() - 0.5) * 4.2),
      state: 'pop', bounces: 0, t: 0, pickAt: 0, spin: 3 + Math.random() * 5,
      free: !!this.defs[type].free, beam: this.defs[type].beam, extra: extra || null
    };
    if (it.beam){
      /* 수직 빛기둥 + 발밑 링 (바닥을 쓸지 않게 부모 회전과 분리) */
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 3.0, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: it.beam, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.y = 1.32;
      beam.rotation.set(0, 0, 0);
      mesh.add(beam);
      it.beamMesh = beam;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 16),
        new THREE.MeshBasicMaterial({ color: it.beam, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = -0.18;
      mesh.add(ring);
      it.ringMesh = ring;
    }
    this.items.push(it);
    return it;
  },

  spawn(type, pos, value){
    const map = { gem: 'xp_gem', coin: 'gold', heal: 'orb_white', wood: 'wood', ore: 'ore', stone: 'stone' };
    return this._add(map[type] || type, pos, value);
  },
  spawnResource(kind, pos, type, value){
    const t = type === 'wood' ? 'wood' : type === 'ore' ? 'ore' : type === 'apple' ? 'apple' : type === 'gold' ? 'gold' : 'stone';
    return this._add(t, new THREE.Vector3(pos.x, pos.y - 0.6, pos.z), value);
  },
  spawnHeal(pos){
    return this._add('orb_white', pos, 1, { heal: true });
  },

  bagCap(){ return NH.Progress.bagCap(); },
  bagCount(){ return this.bag.length; },
  isFull(){ return this.bag.length >= this.bagCap(); },

  canPick(it){
    return it.free || !this.isFull();
  },

  /* ---------- 매 프레임 ---------- */
  update(dt, elapsed){
    this.clock += dt;
    this.comboT -= dt;
    if (this.comboT <= 0) this.pickCombo = 0;
    const hero = NH.Hero;
    const magnet = NH.Progress.magnetRange();
    const G = (x, z) => NH.World.getGroundHeight(x, z);
    for (let i = this.items.length - 1; i >= 0; i--){
      const it = this.items[i];
      it.t += dt;
      it.mesh.rotation.y += it.spin * dt;
      if (it.state === 'pop'){
        it.vel.y -= 24 * dt;
        it.pos.addScaledVector(it.vel, dt);
        const gy = G(it.pos.x, it.pos.z) + 0.16;
        if (it.pos.y < gy){
          it.pos.y = gy;
          if (it.bounces < 2 && Math.abs(it.vel.y) > 1.2){
            it.vel.y *= -0.45; it.vel.x *= 0.6; it.vel.z *= 0.6; it.bounces++;
          } else {
            it.vel.set(0, 0, 0);
            it.state = 'idle';
            it.pickAt = it.t + 0.4;
            it.baseY = gy;
          }
        }
      } else if (it.state === 'idle'){
        const gy = G(it.pos.x, it.pos.z) + 0.16;
        it.baseY = gy;
        it.pos.y = gy + Math.sin(it.t * 3.2) * 0.035;
        if (it.t >= it.pickAt && this.canPick(it)){
          const d = Math.hypot(it.pos.x - hero.pos.x, it.pos.z - hero.pos.z);
          if (d < magnet + 1.2) it.state = 'fly';
          else if (d < 2.2 && !it.free && this.isFull()) this._fullWarn();
        }
      } else if (it.state === 'fly'){
        const tx = hero.pos.x, tz = hero.pos.z, ty = (hero.pos.y || 0) + 1.0;
        const dx = tx - it.pos.x, dy = ty - it.pos.y, dz = tz - it.pos.z;
        const d = Math.hypot(dx, dz);
        const sp = Math.max(6, 22 * dt + 8);
        if (d < 0.6){
          this.pickup(it, i);
          continue;
        }
        it.pos.x += dx / (d || 1) * sp * dt * 2.2;
        it.pos.z += dz / (d || 1) * sp * dt * 2.2;
        it.pos.y += (dy * 0.15 + 0.09) * Math.min(1, dt * 12) + Math.sin(it.t * 14) * 0.01;
        it.mesh.rotation.y += dt * 14;
      }
      /* 그림자 */
      const gy = G(it.pos.x, it.pos.z);
      it.shadow.position.set(it.pos.x, gy + 0.03, it.pos.z);
      const h = Math.max(0, it.pos.y - gy);
      it.shadow.scale.setScalar(Math.max(0.55, 1.5 - h * 0.7));
      it.shadow.material.opacity = 0.3;
      if (it.beamMesh) it.beamMesh.material.opacity = 0.2 + Math.sin(it.t * 4) * 0.08;
      if (it.t > 60) this.remove(i);
    }
  },

  _fullWarn(){
    if (performance.now() - this.lastFullWarn > 3500){
      this.lastFullWarn = performance.now();
      NH.Audio.bagFull();
      /* 가방 가득 배너가 이미 떠 있으므로 토스트는 중복 생성하지 않는다 */
      NH.UI.bumpBag();
    }
  },

  pickup(it, idx){
    const def = this.defs[it.type] || {};
    const st = NH.Progress.state;
    NH.Audio.pickup(1 + Math.min(0.9, this.pickCombo * 0.06));
    this.pickCombo++; this.comboT = 0.7;
    const icon = (NH.UI && NH.UI.itemName) ? NH.UI.itemName(it.type) : '';
    let label = '';
    if (it.type === 'gold'){ NH.Progress.addGold(it.value); label = '+' + it.value + ' 골드'; }
    else if (it.type === 'xp_gem'){ NH.Progress.addXp(Math.round(it.value * NH.Progress.xpMul())); label = '+' + it.value + ' EXP'; }
    else if (it.type === 'gem_pink'){ NH.Progress.addGems(it.value); label = '+' + it.value + ' 보석'; }
    else if (it.type === 'blueprint'){ NH.Progress.addBlue(it.value); label = '+' + it.value + ' 청사진'; }
    else if (it.type === 'key_dungeon'){ st.keys = (st.keys || 0) + 1; label = '던전 열쇠'; }
    else if (def.res){
      /* 사과·목재·단단한 목재·돌·광석·코코넛·밀·빵은 가방 칸을 쓰지 않고 자원창에 바로 쌓인다 */
      NH.Progress.addResource(def.res, it.value);
      label = '+' + it.value + ' ' + (icon || '');
    } else if (it.extra && it.extra.heal){
      NH.Hero.heal(NH.Hero.maxHp * 0.15); label = '+HP';
    } else {
      if (this.isFull()){ this._fullWarn(); return; }
      this.bag.push({ type: it.type, value: it.value, bag: def.bag || 'stone' });
      label = '+' + it.value + ' ' + (icon || '');
    }
    NH.FX.floatText(it.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), label, it.type === 'gold' ? 'wood' : it.type === 'xp_gem' ? 'gain' : 'ore', { life: 0.7 });
    NH.FX.spawnSparks(it.pos.clone(), it.beam || '#ffe066', 4, { speed: 1.4, up: 2, life: 0.3 });
    NH.UI.updateBag();
    NH.UI.bumpBag();
    this.remove(idx);
  },

  _icon(t){
    const m = { apple: '🍎', wood: '🪵', hardwood: '🪵', ore: '🪨', stone: '🪨', coconut: '🥥', wheat: '🌾', bread: '🍞', berry: '🍒', shell: '🐚', gold: '🪙',
      xp_gem: '✨', gem_pink: '💎', blueprint: '📜', key_dungeon: '🗝', jelly: '🫧', meat: '🍖',
      boss_core: '🔮', scroll_wpn: '📜', stone_blue: '🔷', crystal_green: '💚', trait_stone: '🧩',
      elixir: '🧪', hero_shard: '🏅', orb_orange: '🔸', orb_red: '🔴', orb_soul: '🟢', orb_white: '⚪' };
    return m[t] || '🎁';
  },

  _recycle(it){
    this.scene.remove(it.mesh);
    this.scene.remove(it.shadow);
    if (it.beamMesh){ it.mesh.remove(it.beamMesh); it.beamMesh = null; }
    const pool = this.pool[it.type] || (this.pool[it.type] = []);
    if (it.mesh.children.length > 8) it.mesh.children.length = 8;
    pool.push(it.mesh);
  },

  remove(i){
    const it = this.items[i];
    this._recycle(it);
    this.items.splice(i, 1);
  },

  /* ---------- 마을 정산 ---------- */
  settle(){
    if (this.settling || this.bag.length === 0) return;
    this.settling = true;
    const total = this.bag.length;
    const hero = NH.Hero;
    const sums = { xp: 0, gold: 0, blue: 0, weapon: 0, res: { apple: 0, wood: 0, ore: 0 } };
    const list = this.bag.slice();
    this.bag = [];
    for (const item of list){
      const b = item.bag || item.type;
      if (b === 'orb') sums.xp += item.value * 3;
      else if (b === 'blue') sums.blue += item.value;
      else if (b === 'stone') sums.blue += item.value * 2;
      else if (b === 'scroll') sums.weapon++;
      else if (b === 'core') { sums.blue += item.value; sums.xp += item.value * 8; }
      else if (b === 'meat' || b === 'jelly' || b === 'berry' || b === 'shell') sums.gold += item.value * 4;
      else sums.blue += item.value;
    }
    const goldGain = Math.round((sums.gold + 0) * NH.Progress.goldMul());
    const xpGain = Math.round(sums.xp * NH.Progress.xpMul());
    NH.Progress.addGold(goldGain, true);
    NH.Progress.addBlue(sums.blue);
    NH.Progress.addXp(xpGain);
    for (let i = 0; i < sums.weapon; i++){
      const fam = NH.Util.weighted(NH_DATA.WEAPON.FAMILIES.map(f => ({ id: f.id, w: 1 }))).id;
      NH.Progress.addWeapon(fam, 'RARE', true);
    }
    NH.Progress.questEvent('settle', 1);
    NH.UI.updateWallet();
    NH.Audio.settle();
    NH.FX.ring(new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 0.1, hero.pos.z), '#5ff0c6', { to: 7, life: 0.8, from: 0.4 });
    NH.FX.ring(new THREE.Vector3(0, 0.1, 0), '#ffd166', { to: 10, life: 1.0, from: 0.5 });
    NH.World.shake(0.1);
    NH.UI.updateBag();
    setTimeout(() => {
      this.settling = false;
      const gains = [];
      if (goldGain > 0) gains.push({ text: '+' + NH.Util.fmt(goldGain) + ' 골드', color: '#FFD166' });
      if (xpGain > 0) gains.push({ text: '+' + NH.Util.fmt(xpGain) + ' EXP', color: '#7DE3FF' });
      if (sums.blue > 0) gains.push({ text: '+' + sums.blue + ' 청사진', color: '#93C5FD' });
      if (sums.weapon > 0) gains.push({ text: '무기 +' + sums.weapon, color: '#C084FC' });
      NH.UI.floatGain(gains, hero.pos.clone().add(new THREE.Vector3(0, 1.4, 0)));
      NH.UI.updateAll();
      NH.Progress.save();
    }, 500 + total * 12);
  },

  clear(){
    for (const it of this.items){ this.scene.remove(it.mesh); this.scene.remove(it.shadow); }
    this.items = []; this.bag = []; this.settling = false;
  }
};
