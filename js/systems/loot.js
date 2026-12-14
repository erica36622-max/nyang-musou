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
    /* 6-2차: 드롭 40종+ 정의 (채집·가공·전리품·특수) */
    this.defs = {
      /* --- 필드 채집물 --- */
      apple: { free: false, res: 'apple', val: 1, size: 1.6, build: () => this._apple() },
      wood: { free: false, res: 'wood', val: 1, size: 1.65, build: () => this._wood() },
      stone: { free: false, res: 'stone', val: 1, size: 1.6, build: () => this._stone() },
      ore: { free: false, res: 'ore', val: 1, size: 1.7, build: () => this._ore() },
      /* --- 3종 나무 · 밀밭 · 빵집 자원 --- */
      hardwood: { free: false, res: 'hardwood', val: 1, beam: '#C79A5B', size: 1.8, build: () => this._hardwood() },
      coconut: { free: false, res: 'coconut', val: 1, size: 1.7, build: () => this._coconut() },
      wheat: { free: false, res: 'wheat', val: 1, size: 1.7, build: () => this._wheatBundle() },
      bread: { free: false, res: 'bread', val: 4, beam: '#FFB347', size: 1.75, build: () => this._bread() },
      berry: { free: false, res: 'berry', val: 1, size: 1.55, build: () => this._berry() },
      shell: { free: false, bag: 'shell', val: 1, size: 1.55, build: () => this._shell() },
      pine_resin: { free: false, mat: 'pine_resin', val: 1, size: 1.6, build: () => this._resin() },
      wool: { free: false, mat: 'wool', val: 1, size: 1.75, build: () => this._wool() },
      honey: { free: false, mat: 'honey', val: 1, beam: '#FBBF24', size: 1.8, build: () => this._honey() },
      /* --- 2차 가공품 --- */
      plank: { free: false, mat: 'plank', val: 1, size: 1.8, build: () => this._plank() },
      brick: { free: false, mat: 'brick', val: 1, size: 1.75, build: () => this._brick() },
      iron_ingot: { free: false, mat: 'iron_ingot', val: 1, beam: '#CBD5E1', size: 1.85, build: () => this._ingot() },
      /* --- 몬스터 전리품 (1:1 드롭 출처) --- */
      spore_cap: { free: false, mat: 'spore_cap', val: 1, beam: '#34D399', size: 1.7, build: () => this._sporeCap() },
      spore_jelly: { free: false, mat: 'spore_jelly', val: 1, beam: '#34D399', size: 1.75, build: () => this._sporeJelly() },
      mushroom_spore: { free: false, mat: 'mushroom_spore', val: 1, beam: '#A78BFA', size: 1.7, build: () => this._sporePurple() },
      soul_orb: { free: false, mat: 'soul_orb', val: 1, beam: '#93C5FD', size: 1.85, build: () => this._soulOrb() },
      ghost_cloth: { free: false, mat: 'ghost_cloth', val: 1, beam: '#C4B5FD', size: 1.8, build: () => this._ghostCloth() },
      rusty_scrap: { free: false, mat: 'rusty_scrap', val: 1, size: 1.7, build: () => this._rustyScrap() },
      rough_leather: { free: false, mat: 'rough_leather', val: 1, size: 1.7, build: () => this._roughLeather() },
      goblin_badge: { free: false, mat: 'goblin_badge', val: 1, beam: '#FACC15', size: 1.8, build: () => this._goblinBadge() },
      rune_crystal: { free: false, mat: 'rune_crystal', val: 1, beam: '#FB923C', size: 1.9, build: () => this._runeCrystal() },
      slime_core: { free: false, mat: 'slime_core', val: 1, beam: '#4ADE80', size: 1.8, build: () => this._slimeCore() },
      crown_jelly_core: { free: false, mat: 'crown_jelly_core', val: 3, beam: '#FFD166', size: 2.0, build: () => this._crownJellyCore() },
      ancient_gold_pile: { free: false, mat: 'ancient_gold_pile', val: 5, beam: '#FACC15', size: 2.0, build: () => this._ancientGold() },
      gem_ruby: { free: false, mat: 'gem_ruby', val: 2, beam: '#FB7185', size: 1.8, build: () => this._gemCluster('#FB7185', '#FECDD3') },
      gem_sapphire: { free: false, mat: 'gem_sapphire', val: 2, beam: '#38BDF8', size: 1.8, build: () => this._gemCluster('#38BDF8', '#E0F2FE') },
      gem_emerald: { free: false, mat: 'gem_emerald', val: 2, beam: '#34D399', size: 1.8, build: () => this._gemCluster('#34D399', '#D1FAE5') },
      /* --- 9차 예약 공용 드롭 --- */
      wild_herb: { free: false, mat: 'wild_herb', val: 1, size: 1.6, build: () => this._wildHerb() },
      /* --- 9-3차: 구역별 특색 나무의 고유 원목 --- */
      log_palm:   { free: false, mat: 'log_palm',   val: 1, beam: '#F4D35E', size: 2.25,  build: () => this._zoneLog('palm') },
      log_cherry: { free: false, mat: 'log_cherry', val: 1, beam: '#FF9EC4', size: 2.25,  build: () => this._zoneLog('cherry') },
      log_willow: { free: false, mat: 'log_willow', val: 1, beam: '#8FD6C0', size: 2.25,  build: () => this._zoneLog('willow') },
      log_fossil: { free: false, mat: 'log_fossil', val: 1, beam: '#D6C7A1', size: 2.3, build: () => this._zoneLog('fossil') },
      log_flame:  { free: false, mat: 'log_flame',  val: 1, beam: '#FF9F1C', size: 2.3, build: () => this._zoneLog('flame') },
      log_frost:  { free: false, mat: 'log_frost',  val: 1, beam: '#BAE6FD', size: 2.25,  build: () => this._zoneLog('frost') },
      log_star:   { free: false, mat: 'log_star',   val: 1, beam: '#FFD166', size: 2.35,  build: () => this._zoneLog('star') },
      /* --- 9-3차: 구역별 채집 재료 --- */
      ghost_moss:    { free: false, mat: 'ghost_moss',    val: 1, beam: '#4FD1C5', size: 2.15, build: () => this._ghostMoss() },
      soul_shard:    { free: false, mat: 'soul_shard',    val: 1, beam: '#93C5FD', size: 2.2, build: () => this._soulShard() },
      obsidian:      { free: false, mat: 'obsidian',      val: 1, beam: '#8B5CF6', size: 2.2, build: () => this._obsidian() },
      sulfur:        { free: false, mat: 'sulfur',        val: 1, beam: '#FDE047', size: 2.2, build: () => this._sulfur() },
      frost_crystal: { free: false, mat: 'frost_crystal', val: 1, beam: '#BAE6FD', size: 2.2,  build: () => this._frostCrystal() },
      abyss_crystal: { free: false, mat: 'abyss_crystal', val: 1, beam: '#A78BFA', size: 2.25, build: () => this._abyssCrystal() },
      rune_tablet: { free: false, mat: 'rune_tablet', val: 4, beam: '#67E8F9', size: 1.9, build: () => this._runeTablet() },
      pet_egg: { free: false, mat: 'pet_egg', val: 2, beam: '#FDE68A', size: 1.9, build: () => this._petEgg() },
      golden_key: { free: false, mat: 'golden_key', val: 1, beam: '#FBBF24', size: 1.8, build: () => this._goldenKey() },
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
      gold: { free: true, val: 3, size: 1.7, build: () => this._coin() },
      xp_gem: { free: true, val: 5, size: 1.7, build: () => this._xpGem() },
      gem_pink: { free: true, val: 2, beam: '#EC4899', size: 1.8, build: () => this._pinkGem() },
      blueprint: { free: true, val: 6, beam: '#3b82f6', size: 1.8, build: () => this._scroll('#2563EB', true) },
      key_dungeon: { free: true, beam: '#fbbf24', val: 1, size: 1.75, build: () => this._key() },
      /* --- 바다 물고기 --- */
      fish: { free: false, bag: 'fish', val: 3, beam: '#38BDF8', size: 1.8, build: () => NH.Props.fishMesh('fish') },
      golden_fish: { free: false, bag: 'fish', val: 12, beam: '#FACC15', size: 1.9, build: () => NH.Props.fishMesh('golden') }
    };
    /* 9-8차: 펫 알 10종 드롭 (구역 테마별 껍질/문양/포인트 색감) */
    if (NH_DATA.PET_EGGS){
      for (const e of NH_DATA.PET_EGGS){
        this.defs[e.id] = { free: false, mat: e.id, val: 1, beam: e.accent, size: 2.0, build: () => this._petEggColored(e) };
      }
    }
  },

  /* 9-8차: 색감 있는 펫 알 메쉬 */
  _petEggColored(e){
    const g = new THREE.Group();
    const egg = new THREE.Mesh(this._geo('eggBody', () => new THREE.SphereGeometry(0.15, 14, 12)),
      this._mat(e.shell, { rough: 0.42 }));
    egg.position.y = 0.18; egg.scale.set(1, 1.32, 1); egg.castShadow = true; g.add(egg);
    const patMat = this._mat(e.pattern, { rough: 0.45 });
    for (let i = 0; i < 2; i++){
      const band = new THREE.Mesh(this._geo('eggBand', () => new THREE.TorusGeometry(0.135, 0.016, 5, 16)), patMat);
      band.position.y = 0.24 - i * 0.12; band.rotation.x = Math.PI / 2; band.scale.set(1, 0.9, 1); g.add(band);
    }
    const accMat = this._mat(e.accent, { rough: 0.35, emissive: e.accent, ei: 0.3 });
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const dot = new THREE.Mesh(this._geo('eggDot', () => new THREE.SphereGeometry(0.022, 6, 5)), accMat);
      dot.position.set(Math.cos(a) * 0.12, 0.16 + (i % 2) * 0.1, Math.sin(a) * 0.12); g.add(dot);
    }
    const grade = NH_DATA.petGrade(e.grade);
    const ring = new THREE.Mesh(this._geo('eggRing', () => new THREE.RingGeometry(0.14, 0.2, 18)),
      new THREE.MeshBasicMaterial({ color: grade.color, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    const glow = NH.Parts.glowSprite(grade.glow, 0.7, 0.4); glow.position.y = 0.24; g.add(glow);
    return g;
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
    const bark = new THREE.Mesh(this._geo('log', () => new THREE.CylinderGeometry(0.11, 0.11, 0.44, 8)), this._mat('#854D0E', { rough: 0.85, map: NH.Parts.tex('bark') }));
    bark.rotation.z = Math.PI / 2; bark.castShadow = true; g.add(bark);
    for (const s of [-1, 1]){
      const face = new THREE.Mesh(this._geo('logFace', () => new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10)), this._mat('#D97706'));
      face.rotation.z = Math.PI / 2; face.position.x = s * 0.225; g.add(face);
      const ring = new THREE.Mesh(this._geo('logRing', () => new THREE.TorusGeometry(0.055, 0.008, 4, 10)), this._mat('#B45309'));
      ring.rotation.y = Math.PI / 2; ring.position.x = s * 0.235; g.add(ring);
    }
    const twig = new THREE.Mesh(this._geo('twig', () => new THREE.CylinderGeometry(0.02, 0.03, 0.14, 5)), this._mat('#713F12'));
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

  /* ============================================================
   * 9-3차: 구역별 고유 원목 드롭 (수평 통나무 + 나이테 + 구역 장식)
   * ============================================================ */
  _zoneLog(kind){
    const P = {
      palm:   { bark: '#7A5A32', face: '#E3C08A', ring: '#B98B4E' },
      cherry: { bark: '#8D5B6B', face: '#FFD9E8', ring: '#E39AB8' },
      willow: { bark: '#5E6B78', face: '#CFE3DC', ring: '#9FBFAF' },
      fossil: { bark: '#6E6A63', face: '#D6C7A1', ring: '#9C9488' },
      flame:  { bark: '#33262A', face: '#FFB347', ring: '#B45309' },
      frost:  { bark: '#7A8FA6', face: '#E8F6FF', ring: '#A8DADC' },
      star:   { bark: '#2B2140', face: '#FFD166', ring: '#8B5CF6' }
    }[kind] || { bark: '#8a5a34', face: '#D97706', ring: '#B45309' };
    const g = new THREE.Group();
    const barkTex = kind === 'palm' ? 'palmbark' : 'bark';
    const bark = new THREE.Mesh(this._geo('zlogBark', () => new THREE.CylinderGeometry(0.115, 0.122, 0.46, 9)),
      this._mat(P.bark, { rough: 0.88, map: NH.Parts.tex(barkTex) }));
    bark.rotation.z = Math.PI / 2; bark.castShadow = true; g.add(bark);
    for (const s of [-1, 1]){
      const face = new THREE.Mesh(this._geo('zlogFace', () => new THREE.CylinderGeometry(0.112, 0.112, 0.022, 12)),
        this._mat(P.face, { rough: 0.7 }));
      face.rotation.z = Math.PI / 2; face.position.x = s * 0.238; g.add(face);
      const ring = new THREE.Mesh(this._geo('zlogRing', () => new THREE.TorusGeometry(0.062, 0.01, 4, 12)),
        this._mat(P.ring, { rough: 0.8 }));
      ring.rotation.y = Math.PI / 2; ring.position.x = s * 0.252; g.add(ring);
    }
    /* 구역별 장식 — 한눈에 어느 구역 원목인지 알아보게 */
    if (kind === 'palm'){
      for (let i = 0; i < 2; i++){
        const frond = new THREE.Mesh(this._geo('zlogFrond', () => new THREE.BoxGeometry(0.28, 0.04, 0.14)),
          this._mat('#4FBF7D', { rough: 0.7 }));
        frond.position.set(-0.03 + i * 0.1, 0.16, 0.02);
        frond.rotation.set(0, i * 0.7, -0.35 + i * 0.3);
        g.add(frond);
      }
      const fiber = new THREE.Mesh(this._geo('zlogFiber', () => new THREE.ConeGeometry(0.07, 0.16, 5)),
        this._mat('#B08B5A', { rough: 0.9 }));
      fiber.position.set(0.12, 0.12, 0); fiber.rotation.z = -0.5; g.add(fiber);
    } else if (kind === 'cherry'){
      const blossom = this._mat('#FF8FC4', { rough: 0.6, emissive: '#FF5FA8', emissiveIntensity: 0.25 });
      for (let i = 0; i < 4; i++){
        const b = new THREE.Mesh(this._geo('zlogPetal', () => new THREE.SphereGeometry(0.055, 8, 6)), blossom);
        b.position.set(-0.13 + i * 0.09, 0.14 + (i % 2) * 0.03, (i % 2) * 0.06);
        g.add(b);
      }
      const leaf = new THREE.Mesh(this._geo('zlogLeaf', () => new THREE.SphereGeometry(0.06, 6, 4)),
        this._mat('#63C98A', { rough: 0.7 }));
      leaf.position.set(0.1, 0.14, 0.06); leaf.scale.set(1.3, 0.25, 0.7); leaf.rotation.z = -0.4; g.add(leaf);
    } else if (kind === 'willow'){
      for (let i = 0; i < 3; i++){
        const str = new THREE.Mesh(this._geo('zlogStrand', () => new THREE.BoxGeometry(0.06, 0.3, 0.025)),
          this._mat(i % 2 ? '#BFE8D8' : '#8FD6C0', { rough: 0.7, emissive: '#4FD1C5', emissiveIntensity: 0.2 }));
        str.position.set(-0.1 + i * 0.1, 0.02, 0.06);
        str.rotation.set(Math.sin(i) * 0.2, 0, Math.cos(i) * 0.3);
        g.add(str);
      }
    } else if (kind === 'fossil'){
      const bone = this._mat('#EFE6D2', { rough: 0.8 });
      for (let i = 0; i < 2; i++){
        const rib = new THREE.Mesh(this._geo('zlogRib', () => new THREE.TorusGeometry(0.07, 0.014, 4, 10, Math.PI)), bone);
        rib.position.set(-0.06 + i * 0.13, 0.1, 0.09);
        rib.rotation.set(0.2, 0, 0);
        g.add(rib);
      }
      const q = new THREE.Mesh(this._geo('zlogQuartz', () => new THREE.ConeGeometry(0.045, 0.14, 5)),
        this._mat('#DCE9FF', { rough: 0.2, emissive: '#BFD7FF', ei: 0.6 }));
      q.position.set(0.08, 0.18, -0.02); q.rotation.z = -0.3; g.add(q);
    } else if (kind === 'flame'){
      const ember = this._mat('#FF6B35', { rough: 0.4, emissive: '#FF4500', ei: 0.9 });
      for (let i = 0; i < 3; i++){
        const crack = new THREE.Mesh(this._geo('zlogCrack', () => new THREE.BoxGeometry(0.03, 0.05, 0.14)), ember);
        crack.position.set(-0.12 + i * 0.12, 0.09, 0);
        g.add(crack);
      }
      const glow = NH.Parts.glowSprite('#FF9F1C', 1.1, 0.45); glow.position.y = 0.12; g.add(glow);
    } else if (kind === 'frost'){
      const ice = this._mat('#BAE6FD', { rough: 0.16, transparent: true, opacity: 0.9, emissive: '#93C5FD', ei: 0.4 });
      for (let i = 0; i < 3; i++){
        const ic = new THREE.Mesh(this._geo('zlogIce', () => new THREE.ConeGeometry(0.035, 0.16, 4)), ice);
        ic.position.set(-0.1 + i * 0.1, -0.06, 0.02);
        ic.rotation.x = Math.PI; g.add(ic);
      }
      const snow = new THREE.Mesh(this._geo('zlogSnow', () => new THREE.SphereGeometry(0.09, 8, 5)),
        this._mat('#F8FCFF', { rough: 0.75 }));
      snow.position.set(0.02, 0.13, 0); snow.scale.set(1.6, 0.35, 0.9); g.add(snow);
    } else if (kind === 'star'){
      const gold = this._mat('#FFD166', { rough: 0.28, metal: 0.6, emissive: '#FFB703', ei: 0.7 });
      const band = new THREE.Mesh(this._geo('zlogStarBand', () => new THREE.TorusGeometry(0.128, 0.016, 5, 14)), gold);
      band.rotation.y = Math.PI / 2; g.add(band);
      const st = new THREE.Mesh(this._geo('zlogStar', () => new THREE.OctahedronGeometry(0.06, 0)),
        this._mat('#FFE9A8', { rough: 0.2, emissive: '#FFD166', ei: 1.1 }));
      st.position.set(0.02, 0.2, 0); st.scale.set(1, 1.3, 1); g.add(st);
      const glow = NH.Parts.glowSprite('#FFD166', 1.2, 0.4); glow.position.y = 0.16; g.add(glow);
    }
    return g;
  },

  /* ============================================================
   * 9-3차: 구역 채집 재료 메쉬
   * ============================================================ */

  /* 유령 이끼 — 창백한 청록 이끼 덩굴 */
  _ghostMoss(){
    const g = new THREE.Group();
    const m = this._mat('#4FD1C5', { rough: 0.7, emissive: '#2DD4BF', ei: 0.35 });
    const m2 = this._mat('#A7F3D0', { rough: 0.6, emissive: '#6EE7B7', ei: 0.4 });
    const rock = new THREE.Mesh(this._geo('gmRock', () => new THREE.DodecahedronGeometry(0.13, 0)),
      this._mat('#4B5563', { rough: 0.92 }));
    rock.position.y = 0.07; rock.scale.set(1.2, 0.6, 1.1); g.add(rock);
    for (let i = 0; i < 5; i++){
      const a = (i / 5) * Math.PI * 2;
      const puff = new THREE.Mesh(this._geo('gmPuff', () => new THREE.SphereGeometry(0.08, 8, 6)), i % 2 ? m2 : m);
      puff.position.set(Math.cos(a) * 0.1, 0.13 + (i % 3) * 0.05, Math.sin(a) * 0.1);
      puff.scale.set(1.1, 0.7, 1.1); g.add(puff);
      const vine = new THREE.Mesh(this._geo('gmVine', () => new THREE.BoxGeometry(0.02, 0.16, 0.02)), m2);
      vine.position.set(Math.cos(a) * 0.16, 0.02, Math.sin(a) * 0.16);
      vine.rotation.z = Math.cos(a) * 0.5; g.add(vine);
    }
    const glow = NH.Parts.glowSprite('#4FD1C5', 0.9, 0.4); glow.position.y = 0.14; g.add(glow);
    return g;
  },

  /* 영혼 파편 — 각진 창백한 유령 조각 */
  _soulShard(){
    const g = new THREE.Group();
    const m = this._mat('#93C5FD', { rough: 0.18, transparent: true, opacity: 0.92, emissive: '#60A5FA', ei: 0.9 });
    const core = this._mat('#F0F9FF', { rough: 0.1, emissive: '#FFFFFF', ei: 1.3 });
    const arr = [[0, 0.24, 0, 1.6, 0], [0.1, 0.15, 0.04, 1.05, 0.4], [-0.09, 0.16, -0.03, 0.95, -0.35]];
    arr.forEach((a, i) => {
      const sh = new THREE.Mesh(this._geo('ssShard', () => new THREE.TetrahedronGeometry(0.1, 0)), i === 0 ? core : m);
      sh.position.set(a[0], a[1], a[2]); sh.scale.set(0.9, a[3], 0.9); sh.rotation.z = a[4];
      sh.castShadow = true; g.add(sh);
    });
    for (let i = 0; i < 3; i++){
      const tail = new THREE.Mesh(this._geo('ssTail', () => new THREE.ConeGeometry(0.035, 0.14, 4)),
        this._mat('#BFDBFE', { rough: 0.2, transparent: true, opacity: 0.7, emissive: '#93C5FD', ei: 0.8 }));
      tail.position.set((i - 1) * 0.06, -0.06, 0.02); tail.rotation.x = Math.PI; g.add(tail);
    }
    const glow = NH.Parts.glowSprite('#93C5FD', 1.1, 0.5); glow.position.y = 0.2; g.add(glow);
    return g;
  },

  /* 흑요석 — 검은 유리 광택 각진 조각 */
  _obsidian(){
    const g = new THREE.Group();
    const m = this._mat('#1F1B2E', { rough: 0.12, metal: 0.35, emissive: '#6D28D9', ei: 0.3 });
    const m2 = this._mat('#2D2438', { rough: 0.18, metal: 0.3 });
    const arr = [[0, 0.22, 0, 1.5, 0], [0.12, 0.13, 0.04, 1.0, 0.5], [-0.1, 0.14, -0.04, 0.85, -0.4]];
    arr.forEach((a, i) => {
      const c = new THREE.Mesh(this._geo('obChunk', () => new THREE.OctahedronGeometry(0.1, 0)), i ? m2 : m);
      c.position.set(a[0], a[1], a[2]); c.scale.set(1, a[3], 1); c.rotation.z = a[4]; c.castShadow = true; g.add(c);
    });
    /* 유리 광택 모서리 */
    const shine = new THREE.Mesh(this._geo('obShine', () => new THREE.BoxGeometry(0.02, 0.16, 0.02)),
      this._mat('#A78BFA', { rough: 0.1, emissive: '#8B5CF6', ei: 1.0 }));
    shine.position.set(0.02, 0.26, 0.05); shine.rotation.z = 0.2; g.add(shine);
    const glow = NH.Parts.glowSprite('#6D28D9', 0.9, 0.35); glow.position.y = 0.18; g.add(glow);
    return g;
  },

  /* 유황 — 노란 결정 덩어리 + 가루 */
  _sulfur(){
    const g = new THREE.Group();
    const y1 = this._mat('#FDE047', { rough: 0.45, emissive: '#EAB308', ei: 0.45 });
    const y2 = this._mat('#FACC15', { rough: 0.55 });
    const rock = new THREE.Mesh(this._geo('sfRock', () => new THREE.DodecahedronGeometry(0.13, 0)),
      this._mat('#57534E', { rough: 0.92 }));
    rock.position.y = 0.07; rock.scale.set(1.25, 0.6, 1.1); g.add(rock);
    const arr = [[0, 0.16, 0, 1.3, 0], [0.11, 0.11, 0.05, 0.85, 0.5], [-0.09, 0.12, -0.04, 0.75, -0.5], [0.02, 0.1, -0.11, 0.6, 0.2]];
    arr.forEach((a, i) => {
      const c = new THREE.Mesh(this._geo('sfChunk', () => new THREE.DodecahedronGeometry(0.075, 0)), i % 2 ? y2 : y1);
      c.position.set(a[0], a[1], a[2]); c.scale.set(1, a[3], 1); c.rotation.z = a[4]; c.castShadow = true; g.add(c);
    });
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2;
      const dust = new THREE.Mesh(this._geo('sfDust', () => new THREE.SphereGeometry(0.022, 5, 4)), y2);
      dust.position.set(Math.cos(a) * 0.19, 0.03, Math.sin(a) * 0.19); g.add(dust);
    }
    return g;
  },

  /* 만년빙 서리 결정 — 푸른 빙정 다발 + 고드름 */
  _frostCrystal(){
    const g = new THREE.Group();
    const ice = this._mat('#BAE6FD', { rough: 0.12, transparent: true, opacity: 0.92, emissive: '#93C5FD', ei: 0.7 });
    const snow = this._mat('#F8FCFF', { rough: 0.5, emissive: '#E8F6FF', ei: 0.3 });
    const arr = [[0, 0.26, 0, 1.7, 0], [0.11, 0.17, 0.05, 1.1, 0.4], [-0.1, 0.18, -0.04, 0.95, -0.35], [0.02, 0.14, -0.12, 0.8, 0.15]];
    arr.forEach((a, i) => {
      const c = new THREE.Mesh(this._geo('fcCry', () => new THREE.ConeGeometry(0.06, 0.2, 4)), i === 0 ? snow : ice);
      c.position.set(a[0], a[1], a[2]); c.scale.set(1, a[3], 1); c.rotation.z = a[4]; c.castShadow = true; g.add(c);
    });
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2;
      const ic = new THREE.Mesh(this._geo('fcIce', () => new THREE.ConeGeometry(0.028, 0.14, 4)), ice);
      ic.position.set(Math.cos(a) * 0.12, 0.02, Math.sin(a) * 0.12); ic.rotation.x = Math.PI; g.add(ic);
    }
    const glow = NH.Parts.glowSprite('#BAE6FD', 1.2, 0.45); glow.position.y = 0.22; g.add(glow);
    return g;
  },

  /* 심연 결정 — 보랏빛 결정 + 금빛 별가루 */
  _abyssCrystal(){
    const g = new THREE.Group();
    const violet = this._mat('#8B5CF6', { rough: 0.16, emissive: '#6D28D9', ei: 0.85 });
    const deep = this._mat('#4C1D95', { rough: 0.2, emissive: '#5B21B6', ei: 0.6 });
    const gold = this._mat('#FFD166', { rough: 0.2, emissive: '#FFB703', ei: 1.0 });
    const arr = [[0, 0.26, 0, 1.7, 0], [0.12, 0.17, 0.05, 1.0, 0.45], [-0.1, 0.18, -0.04, 0.9, -0.4]];
    arr.forEach((a, i) => {
      const c = new THREE.Mesh(this._geo('acCry', () => new THREE.OctahedronGeometry(0.09, 0)), i === 1 ? deep : violet);
      c.position.set(a[0], a[1], a[2]); c.scale.set(1, a[3], 1); c.rotation.z = a[4]; c.castShadow = true; g.add(c);
    });
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const sp = new THREE.Mesh(this._geo('acStar', () => new THREE.OctahedronGeometry(0.025, 0)), gold);
      sp.position.set(Math.cos(a) * 0.17, 0.16 + Math.sin(i * 2) * 0.1, Math.sin(a) * 0.17); g.add(sp);
    }
    const glow = NH.Parts.glowSprite('#A78BFA', 1.2, 0.45); glow.position.y = 0.22; g.add(glow);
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
    const stalkMat = this._mat('#EAB308', { rough: 0.72, map: NH.Parts.tex('grain') });
    const earMat = this._mat('#FACC15', { rough: 0.68, emissive: '#7a5a10', ei: 0.12 });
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

  /* ============================================================
   * 6-2차 신규 16+종 입체 메쉬 (MeshToonMaterial + 외곽선 + 지오 캐싱)
   * 규칙: 0.5m 내외 실루엣 · 어두운 카툰 외곽선 · 발색은 지정 HEX
   * ============================================================ */

  /* 소나무 수지 덩어리 */
  _resin(){
    const g = new THREE.Group();
    const wood = new THREE.Mesh(this._geo('resinBark', () => new THREE.CylinderGeometry(0.14, 0.15, 0.1, 8)),
      this._mat('#5A3A1E', { rough: 0.92, map: NH.Parts.tex('bark') }));
    wood.rotation.z = Math.PI / 2; wood.castShadow = true; g.add(wood);
    const amber = this._mat('#F59E0B', { rough: 0.18, transparent: true, opacity: 0.9, emissive: '#B45309', ei: 0.55 });
    const blob = new THREE.Mesh(this._geo('resinBlob', () => new THREE.SphereGeometry(0.11, 10, 8)), amber);
    blob.position.set(0.02, 0.11, 0); blob.scale.set(1.25, 0.85, 1.05); blob.castShadow = true; g.add(blob);
    for (let i = 0; i < 2; i++){
      const drip = new THREE.Mesh(this._geo('resinDrip', () => new THREE.ConeGeometry(0.035, 0.12, 6)), amber);
      drip.position.set(-0.06 + i * 0.12, 0.05, 0.06); drip.rotation.x = Math.PI; g.add(drip);
    }
    const shine = new THREE.Mesh(this._geo('resinShine', () => new THREE.SphereGeometry(0.03, 6, 5)),
      this._mat('#FEF3C7', { rough: 0.1, emissive: '#FDE68A', ei: 0.6 }));
    shine.position.set(0.04, 0.16, 0.05); g.add(shine);
    return g;
  },

  /* 포근한 양털 뭉치 */
  _wool(){
    const g = new THREE.Group();
    const m = this._mat('#F8FAFC', { rough: 0.95 });
    const m2 = this._mat('#E2E8F0', { rough: 0.95 });
    const bits = [[0, 0.15, 0, 0.16, 0], [0.13, 0.12, 0.05, 0.11, 1], [-0.13, 0.12, 0.03, 0.12, 1], [0.03, 0.14, -0.13, 0.11, 2], [0.02, 0.26, 0.02, 0.1, 2], [-0.06, 0.12, 0.13, 0.1, 1]];
    for (const b of bits){
      const s = new THREE.Mesh(this._geo('wool' + b[4], () => new THREE.SphereGeometry(1, 10, 8)), b[4] === 0 ? m2 : m);
      s.position.set(b[0], b[1], b[2]); s.scale.setScalar(b[3]); s.castShadow = true; g.add(s);
    }
    const tie = new THREE.Mesh(this._geo('woolTie', () => new THREE.TorusGeometry(0.075, 0.014, 5, 12)), this._mat('#A5B4FC', { rough: 0.7 }));
    tie.position.y = 0.2; tie.rotation.x = 1.25; g.add(tie);
    return g;
  },

  /* 황금 벌꿀단지 */
  _honey(){
    const g = new THREE.Group();
    const jar = new THREE.Mesh(this._geo('honeyJar', () => new THREE.CylinderGeometry(0.13, 0.15, 0.26, 12)),
      this._mat('#F59E0B', { rough: 0.22, transparent: true, opacity: 0.92, emissive: '#B45309', ei: 0.4 }));
    jar.position.y = 0.17; jar.castShadow = true; g.add(jar);
    const honeyTop = new THREE.Mesh(this._geo('honeyTop', () => new THREE.CylinderGeometry(0.125, 0.125, 0.04, 12)),
      this._mat('#FBBF24', { rough: 0.15, emissive: '#F59E0B', ei: 0.6 }));
    honeyTop.position.y = 0.3; g.add(honeyTop);
    const rim = new THREE.Mesh(this._geo('honeyRim', () => new THREE.TorusGeometry(0.125, 0.022, 5, 14)), this._mat('#D97706', { rough: 0.5 }));
    rim.position.y = 0.31; rim.rotation.x = Math.PI / 2; g.add(rim);
    const cloth = new THREE.Mesh(this._geo('honeyCloth', () => new THREE.CylinderGeometry(0.16, 0.14, 0.05, 12)), this._mat('#FEF3C7', { rough: 0.85 }));
    cloth.position.y = 0.35; g.add(cloth);
    for (let i = 0; i < 3; i++){
      const comb = new THREE.Mesh(this._geo('honeyComb', () => new THREE.CylinderGeometry(0.045, 0.045, 0.03, 6)), this._mat('#FDE68A', { rough: 0.4, emissive: '#F59E0B', ei: 0.3 }));
      const a = (i / 3) * Math.PI * 2; comb.position.set(Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16); comb.rotation.z = 0.4; g.add(comb);
    }
    return g;
  },

  /* 재단된 목재 판자 (3장 겹침) */
  _plank(){
    const g = new THREE.Group();
    const top = this._mat('#D9A05B', { rough: 0.75, map: NH.Parts.tex('bark') });
    const mid = this._mat('#C1854A', { rough: 0.78, map: NH.Parts.tex('bark') });
    const edge = this._mat('#A66B33', { rough: 0.8 });
    for (let i = 0; i < 3; i++){
      const g2 = this._geo('plankB' + i, () => new THREE.BoxGeometry(0.62, 0.055, 0.2));
      const b = new THREE.Mesh(g2, i === 1 ? mid : top);
      b.position.set((i - 1) * 0.035, 0.06 + i * 0.07, (i - 1) * 0.02);
      b.rotation.y = (i - 1) * 0.09;
      b.castShadow = true; g.add(b);
      const ty = new THREE.Mesh(this._geo('plankEnd', () => new THREE.BoxGeometry(0.015, 0.05, 0.19)), edge);
      ty.position.set((i - 1) * 0.035 + 0.31, 0.06 + i * 0.07, (i - 1) * 0.02);
      ty.rotation.y = (i - 1) * 0.09; g.add(ty);
    }
    return g;
  },

  /* 벽돌 묶음 (3개 + 모르타르 홈) */
  _brick(){
    const g = new THREE.Group();
    const bm = this._mat('#C0563F', { rough: 0.88, map: NH.Parts.tex('brick') });
    const bm2 = this._mat('#A8452F', { rough: 0.9 });
    const pos = [[-0.13, 0.06, 0], [0.13, 0.06, 0.02], [0.0, 0.17, -0.01]];
    pos.forEach((p, i) => {
      const b = new THREE.Mesh(this._geo('brickB', () => new THREE.BoxGeometry(0.3, 0.11, 0.17)), i === 2 ? bm2 : bm);
      b.position.set(p[0], p[1], p[2]);
      b.rotation.y = i * 0.16 - 0.1; b.castShadow = true; g.add(b);
    });
    const strap = new THREE.Mesh(this._geo('brickStrap', () => new THREE.TorusGeometry(0.14, 0.012, 4, 12)), this._mat('#4B5563', { rough: 0.6, metal: 0.4 }));
    strap.position.y = 0.14; strap.rotation.x = Math.PI / 2; strap.scale.set(1.35, 0.8, 1); g.add(strap);
    return g;
  },

  /* 제련 강철 괴 (사다리꼴 주괴) */
  _ingot(){
    const g = new THREE.Group();
    const steel = this._mat('#CBD5E1', { rough: 0.28, metal: 0.65, emissive: '#94A3B8', ei: 0.18 });
    const dark = this._mat('#475569', { rough: 0.4, metal: 0.5 });
    for (let i = 0; i < 2; i++){
      const bar = new THREE.Mesh(this._geo('ingotBar', () => new THREE.CylinderGeometry(0.15, 0.19, 0.11, 4)), i ? dark : steel);
      bar.rotation.y = Math.PI / 4;
      bar.position.set(0, 0.08 + i * 0.11, 0);
      bar.scale.set(1.4, 1, 0.85);
      bar.castShadow = true; g.add(bar);
    }
    const shine = new THREE.Mesh(this._geo('ingotShine', () => new THREE.BoxGeometry(0.26, 0.012, 0.05)),
      this._mat('#F8FAFC', { rough: 0.15, emissive: '#FFFFFF', ei: 0.4 }));
    shine.position.set(0, 0.2, 0.04); shine.rotation.y = 0.2; g.add(shine);
    return g;
  },

  /* 발광 포자 캡 (미니 버섯 3개) */
  _sporeCap(){
    const g = new THREE.Group();
    const stemMat = this._mat('#DCFCE7', { rough: 0.7 });
    const capMat = this._mat('#34D399', { rough: 0.35, emissive: '#10B981', ei: 0.85 });
    const spotMat = this._mat('#A7F3D0', { rough: 0.3, emissive: '#A7F3D0', ei: 0.7 });
    const set = [[0, 0.13, 0, 1], [0.14, 0.09, 0.05, 0.72], [-0.13, 0.1, -0.04, 0.66]];
    for (const s of set){
      const stem = new THREE.Mesh(this._geo('sporeStem', () => new THREE.CylinderGeometry(0.032, 0.045, 0.2, 7)), stemMat);
      stem.position.set(s[0], s[1], s[2]); stem.scale.setScalar(s[3]); stem.castShadow = true; g.add(stem);
      const cap = new THREE.Mesh(this._geo('sporeCapDome', () => new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), capMat);
      cap.position.set(s[0], s[1] + 0.1 * s[3], s[2]); cap.scale.set(s[3], 0.8 * s[3], s[3]); g.add(cap);
      for (let k = 0; k < 3; k++){
        const a = (k / 3) * Math.PI * 2 + s[0];
        const sp = new THREE.Mesh(this._geo('sporeSpot', () => new THREE.SphereGeometry(0.022, 6, 5)), spotMat);
        sp.position.set(s[0] + Math.cos(a) * 0.07 * s[3], s[1] + 0.14 * s[3], s[2] + Math.sin(a) * 0.07 * s[3]);
        g.add(sp);
      }
    }
    const glow = NH.Parts.glowSprite('#34D399', 0.9, 0.45); glow.position.y = 0.24; g.add(glow);
    return g;
  },

  /* 포자 농축 젤리 */
  _sporeJelly(){
    const g = new THREE.Group();
    const body = new THREE.Mesh(this._geo('sporeJellyBody', () => new THREE.SphereGeometry(0.16, 12, 9)),
      this._mat('#34D399', { rough: 0.18, transparent: true, opacity: 0.85, emissive: '#059669', ei: 0.6 }));
    body.position.y = 0.14; body.scale.set(1.1, 0.85, 1.1); body.castShadow = true; g.add(body);
    const core = new THREE.Mesh(this._geo('sporeJellyCore', () => new THREE.OctahedronGeometry(0.06, 0)),
      this._mat('#A7F3D0', { rough: 0.15, emissive: '#A7F3D0', ei: 1.1 }));
    core.position.y = 0.14; g.add(core);
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2;
      const b = new THREE.Mesh(this._geo('sporeBubble', () => new THREE.SphereGeometry(0.025, 6, 5)),
        this._mat('#D1FAE5', { rough: 0.1, transparent: true, opacity: 0.8, emissive: '#A7F3D0', ei: 0.9 }));
      b.position.set(Math.cos(a) * 0.09, 0.15 + Math.sin(a * 2) * 0.04, Math.sin(a) * 0.09);
      g.add(b);
    }
    return g;
  },

  /* 보라 포자 (퍼프볼 + 부유 포자) */
  _sporePurple(){
    const g = new THREE.Group();
    const ball = new THREE.Mesh(this._geo('purplePuff', () => new THREE.SphereGeometry(0.14, 12, 9)),
      this._mat('#A78BFA', { rough: 0.45, emissive: '#7C3AED', ei: 0.5 }));
    ball.position.y = 0.15; ball.scale.set(1, 0.92, 1); ball.castShadow = true; g.add(ball);
    const stem = new THREE.Mesh(this._geo('purpleStem', () => new THREE.CylinderGeometry(0.04, 0.055, 0.1, 7)), this._mat('#EDE9FE', { rough: 0.7 }));
    stem.position.y = 0.05; g.add(stem);
    for (let i = 0; i < 6; i++){
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(this._geo('purpleSpore', () => new THREE.SphereGeometry(0.022, 5, 4)),
        this._mat('#DDD6FE', { rough: 0.2, emissive: '#C4B5FD', ei: 1.0 }));
      sp.position.set(Math.cos(a) * 0.2, 0.2 + Math.sin(a * 3) * 0.09, Math.sin(a) * 0.2);
      g.add(sp);
    }
    const glow = NH.Parts.glowSprite('#A78BFA', 0.8, 0.4); glow.position.y = 0.16; g.add(glow);
    return g;
  },

  /* 창백한 영혼 구슬 (발광 코어 + 꼬리 링) */
  _soulOrb(){
    const g = new THREE.Group();
    const outer = new THREE.Mesh(this._geo('soulOuter', () => new THREE.SphereGeometry(0.14, 12, 10)),
      this._mat('#93C5FD', { rough: 0.12, transparent: true, opacity: 0.8, emissive: '#60A5FA', ei: 0.9 }));
    outer.position.y = 0.2; outer.castShadow = true; g.add(outer);
    const core = new THREE.Mesh(this._geo('soulCore', () => new THREE.SphereGeometry(0.07, 10, 8)),
      this._mat('#E2E8F0', { rough: 0.1, emissive: '#FFFFFF', ei: 1.4 }));
    core.position.y = 0.2; g.add(core);
    const ring = new THREE.Mesh(this._geo('soulRing', () => new THREE.TorusGeometry(0.15, 0.012, 5, 18)),
      this._mat('#BFDBFE', { rough: 0.2, emissive: '#93C5FD', ei: 0.9 }));
    ring.position.y = 0.2; ring.rotation.set(1.2, 0.3, 0.2); g.add(ring);
    /* 꼬리 */
    for (let i = 0; i < 3; i++){
      const tail = new THREE.Mesh(this._geo('soulTail2', () => new THREE.ConeGeometry(0.045, 0.16, 5)),
        this._mat('#DBEAFE', { rough: 0.2, transparent: true, opacity: 0.65, emissive: '#93C5FD', ei: 0.8 }));
      tail.position.set((i - 1) * 0.05, 0.06 - i * 0.01, 0.02);
      tail.rotation.z = (i - 1) * 0.2; tail.rotation.x = Math.PI; g.add(tail);
    }
    const glow = NH.Parts.glowSprite('#93C5FD', 1.1, 0.55); glow.position.y = 0.2; g.add(glow);
    return g;
  },

  /* 유령 천 조각 (너풀거리는 헝겊) */
  _ghostCloth(){
    const g = new THREE.Group();
    const cm = this._mat('#C4B5FD', { rough: 0.85, transparent: true, opacity: 0.92, emissive: '#8B5CF6', ei: 0.25 });
    const cm2 = this._mat('#94A3B8', { rough: 0.9, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 3; i++){
      const strip = new THREE.Mesh(this._geo('clothStrip' + i, () => new THREE.BoxGeometry(0.16 - i * 0.03, 0.3 - i * 0.05, 0.02)), i === 2 ? cm2 : cm);
      strip.position.set((i - 1) * 0.1, 0.18 + Math.abs(i - 1) * 0.03, Math.sin(i) * 0.03);
      strip.rotation.z = (i - 1) * 0.32;
      strip.rotation.x = 0.2 - i * 0.1;
      strip.castShadow = true; g.add(strip);
    }
    const tear = new THREE.Mesh(this._geo('clothTear', () => new THREE.ConeGeometry(0.06, 0.1, 4)), cm2);
    tear.position.set(0.02, 0.02, 0.02); tear.rotation.x = Math.PI; g.add(tear);
    return g;
  },

  /* 녹슨 쇠조각 (각진 철편) */
  _rustyScrap(){
    const g = new THREE.Group();
    const iron = this._mat('#64748B', { rough: 0.85, metal: 0.35 });
    const rust = this._mat('#B45309', { rough: 0.95 });
    const a = new THREE.Mesh(this._geo('scrapA', () => new THREE.TetrahedronGeometry(0.16, 0)), iron);
    a.position.set(0, 0.12, 0); a.scale.set(1.2, 0.75, 1.1); a.rotation.set(0.3, 0.7, 0.2); a.castShadow = true; g.add(a);
    const b = new THREE.Mesh(this._geo('scrapB', () => new THREE.BoxGeometry(0.16, 0.035, 0.11)), rust);
    b.position.set(0.09, 0.07, 0.06); b.rotation.set(0.2, 0.5, 0.35); g.add(b);
    const c = new THREE.Mesh(this._geo('scrapC', () => new THREE.BoxGeometry(0.09, 0.03, 0.07)), iron);
    c.position.set(-0.1, 0.05, -0.04); c.rotation.set(-0.2, 1.1, 0); g.add(c);
    return g;
  },

  /* 거친 가죽 조각 */
  _roughLeather(){
    const g = new THREE.Group();
    const lm = this._mat('#92400E', { rough: 0.92, map: NH.Parts.tex('bark') });
    const lm2 = this._mat('#B45309', { rough: 0.9 });
    const hide = new THREE.Mesh(this._geo('leatherHide', () => new THREE.BoxGeometry(0.38, 0.045, 0.27)), lm);
    hide.position.y = 0.09; hide.rotation.set(0.06, 0.3, -0.04); hide.castShadow = true; g.add(hide);
    const flap = new THREE.Mesh(this._geo('leatherFlap', () => new THREE.BoxGeometry(0.16, 0.035, 0.12)), lm2);
    flap.position.set(0.14, 0.12, 0.09); flap.rotation.set(0.42, 0.2, 0.1); g.add(flap);
    for (let i = 0; i < 4; i++){
      const stitch = new THREE.Mesh(this._geo('leatherStitch', () => new THREE.BoxGeometry(0.03, 0.012, 0.012)),
        this._mat('#FDE68A', { rough: 0.7 }));
      stitch.position.set(-0.13 + i * 0.09, 0.115, 0.1); g.add(stitch);
    }
    return g;
  },

  /* 고블린 훈장 */
  _goblinBadge(){
    const g = new THREE.Group();
    const brass = this._mat('#B45309', { rough: 0.35, metal: 0.6, emissive: '#78350F', ei: 0.25 });
    const gold = this._mat('#FACC15', { rough: 0.28, metal: 0.7, emissive: '#A16207', ei: 0.35 });
    const disc = new THREE.Mesh(this._geo('badgeDisc', () => new THREE.CylinderGeometry(0.14, 0.14, 0.04, 8)), brass);
    disc.rotation.x = Math.PI / 2; disc.position.y = 0.22; disc.castShadow = true; g.add(disc);
    const rim = new THREE.Mesh(this._geo('badgeRim', () => new THREE.TorusGeometry(0.14, 0.018, 5, 8)), gold);
    rim.position.y = 0.22; g.add(rim);
    const skull = new THREE.Mesh(this._geo('badgeSkull', () => new THREE.SphereGeometry(0.055, 8, 6)),
      this._mat('#F8FAFC', { rough: 0.45 }));
    skull.position.set(0, 0.22, 0.03); skull.scale.set(1, 1, 0.6); g.add(skull);
    for (const s of [-1, 1]){
      const eye = new THREE.Mesh(this._geo('badgeEye', () => new THREE.SphereGeometry(0.016, 5, 4)), this._mat('#111827'));
      eye.position.set(s * 0.022, 0.225, 0.06); g.add(eye);
    }
    for (let i = 0; i < 3; i++){
      const rib = new THREE.Mesh(this._geo('badgeRib', () => new THREE.BoxGeometry(0.05, 0.11, 0.012)), gold);
      rib.position.set((i - 1) * 0.055, 0.07, 0.01); rib.rotation.z = (i - 1) * 0.22; g.add(rib);
    }
    return g;
  },

  /* 강화 룬석 (붉은/주황 에너지 결정) */
  _runeCrystal(){
    const g = new THREE.Group();
    const hot = this._mat('#EF4444', { rough: 0.16, emissive: '#DC2626', ei: 1.0 });
    const warm = this._mat('#FB923C', { rough: 0.18, emissive: '#F97316', ei: 0.9 });
    const arr = [[0, 0.24, 0, 1.5, 0], [0.11, 0.16, 0.04, 1.0, 0.4], [-0.1, 0.17, -0.03, 0.85, -0.3], [0.03, 0.12, -0.11, 0.7, 0.2]];
    arr.forEach((a, i) => {
      const c = new THREE.Mesh(this._geo('runeCry', () => new THREE.OctahedronGeometry(0.09, 0)), i % 2 ? warm : hot);
      c.position.set(a[0], a[1], a[2]); c.scale.set(1, a[3], 1); c.rotation.z = a[4]; c.castShadow = true; g.add(c);
    });
    const base = new THREE.Mesh(this._geo('runeBase', () => new THREE.CylinderGeometry(0.14, 0.16, 0.05, 8)),
      this._mat('#450A0A', { rough: 0.8 }));
    base.position.y = 0.03; g.add(base);
    const glow = NH.Parts.glowSprite('#FB923C', 1.0, 0.5); glow.position.y = 0.2; g.add(glow);
    return g;
  },

  /* 반투명 슬라임 핵 */
  _slimeCore(){
    const g = new THREE.Group();
    const shell = new THREE.Mesh(this._geo('slimeShell', () => new THREE.SphereGeometry(0.16, 12, 10)),
      this._mat('#4ADE80', { rough: 0.12, transparent: true, opacity: 0.55, emissive: '#16A34A', ei: 0.5 }));
    shell.position.y = 0.17; shell.castShadow = true; g.add(shell);
    const nucleus = new THREE.Mesh(this._geo('slimeNucleus', () => new THREE.IcosahedronGeometry(0.075, 0)),
      this._mat('#15803D', { rough: 0.25, emissive: '#22C55E', ei: 1.0 }));
    nucleus.position.y = 0.17; g.add(nucleus);
    const ring = new THREE.Mesh(this._geo('slimeRing', () => new THREE.TorusGeometry(0.17, 0.01, 4, 16)),
      this._mat('#86EFAC', { rough: 0.2, transparent: true, opacity: 0.8, emissive: '#4ADE80', ei: 0.8 }));
    ring.position.y = 0.17; ring.rotation.set(1.4, 0.2, 0); g.add(ring);
    const glow = NH.Parts.glowSprite('#4ADE80', 0.9, 0.45); glow.position.y = 0.17; g.add(glow);
    return g;
  },

  /* 왕관 젤리 코어 (보스) */
  _crownJellyCore(){
    const g = new THREE.Group();
    const jelly = new THREE.Mesh(this._geo('crownJelly', () => new THREE.SphereGeometry(0.19, 14, 11)),
      this._mat('#7FE0A8', { rough: 0.16, transparent: true, opacity: 0.82, emissive: '#34D399', ei: 0.7 }));
    jelly.position.y = 0.2; jelly.scale.set(1.05, 0.95, 1.05); jelly.castShadow = true; g.add(jelly);
    const spark = new THREE.Mesh(this._geo('crownSpark', () => new THREE.OctahedronGeometry(0.075, 0)),
      this._mat('#D1FAE5', { rough: 0.1, emissive: '#FFFFFF', ei: 1.3 }));
    spark.position.y = 0.2; g.add(spark);
    /* 황금 왕관 */
    const gold = this._mat('#FFD166', { rough: 0.24, metal: 0.75, emissive: '#B45309', ei: 0.35 });
    const band = new THREE.Mesh(this._geo('crownBand', () => new THREE.CylinderGeometry(0.13, 0.14, 0.055, 10, 1, true)), gold);
    band.position.y = 0.36; g.add(band);
    for (let i = 0; i < 5; i++){
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(this._geo('crownTip', () => new THREE.ConeGeometry(0.035, 0.09, 4)), gold);
      tip.position.set(Math.cos(a) * 0.13, 0.42, Math.sin(a) * 0.13); g.add(tip);
    }
    for (let i = 0; i < 3; i++){
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const jewel = new THREE.Mesh(this._geo('crownJewel', () => new THREE.OctahedronGeometry(0.026, 0)),
        this._mat('#FB7185', { rough: 0.15, emissive: '#F43F5E', ei: 0.9 }));
      jewel.position.set(Math.cos(a) * 0.145, 0.36, Math.sin(a) * 0.145); g.add(jewel);
    }
    const glow = NH.Parts.glowSprite('#FFD166', 1.3, 0.5); glow.position.y = 0.24; g.add(glow);
    return g;
  },

  /* 고대 금화 뭉치 */
  _ancientGold(){
    const g = new THREE.Group();
    const gold = this._mat('#FACC15', { rough: 0.26, metal: 0.75, emissive: '#A16207', ei: 0.4 });
    const gold2 = this._mat('#FBBF24', { rough: 0.3, metal: 0.7, emissive: '#92400E', ei: 0.3 });
    const coin = this._geo('ancientCoin', () => new THREE.CylinderGeometry(0.075, 0.075, 0.022, 12));
    const spots = [[0, 0.02, 0], [0.11, 0.03, 0.02], [-0.1, 0.025, 0.05], [0.03, 0.05, -0.09], [-0.05, 0.06, 0.1], [0.0, 0.09, 0.0], [0.08, 0.11, 0.06]];
    spots.forEach((s, i) => {
      const c = new THREE.Mesh(coin, i % 2 ? gold2 : gold);
      c.position.set(s[0], s[1], s[2]); c.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.3;
      c.rotation.z = Math.random() * 3; c.castShadow = true; g.add(c);
    });
    const gem = new THREE.Mesh(this._geo('ancientGem', () => new THREE.OctahedronGeometry(0.06, 0)),
      this._mat('#67E8F9', { rough: 0.12, emissive: '#22D3EE', ei: 1.0 }));
    gem.position.set(0, 0.15, 0); gem.scale.set(0.9, 1.2, 0.9); g.add(gem);
    const glow = NH.Parts.glowSprite('#FACC15', 1.2, 0.45); glow.position.y = 0.08; g.add(glow);
    return g;
  },

  /* 보석 원석 클러스터 (루비·사파이어·에메랄드 공용) */
  _gemCluster(color, light){
    const g = new THREE.Group();
    const m = this._mat(color, { rough: 0.12, emissive: color, ei: 0.85 });
    const mLight = this._mat(light, { rough: 0.1, emissive: light, ei: 0.55 });
    const rock = new THREE.Mesh(this._geo('gemRock', () => new THREE.DodecahedronGeometry(0.13, 0)),
      this._mat('#475569', { rough: 0.9 }));
    rock.position.y = 0.09; rock.scale.set(1.15, 0.7, 1.05); rock.castShadow = true; g.add(rock);
    const arr = [[0, 0.24, 0, 1.5, 0], [0.11, 0.16, 0.05, 1.0, 0.45], [-0.1, 0.17, -0.04, 0.85, -0.4], [0.02, 0.13, -0.1, 0.7, 0.2]];
    arr.forEach((a, i) => {
      const c = new THREE.Mesh(this._geo('gemCry' + i, () => new THREE.OctahedronGeometry(0.075, 0)), i === 0 ? mLight : m);
      c.position.set(a[0], a[1], a[2]); c.scale.set(0.85, a[3], 0.85); c.rotation.z = a[4]; c.castShadow = true; g.add(c);
    });
    const glow = NH.Parts.glowSprite(color, 1.0, 0.5); glow.position.y = 0.18; g.add(glow);
    return g;
  },

  /* 들꽃 약초 (9차 CUTTABLE 공용) */
  _wildHerb(){
    const g = new THREE.Group();
    const stemMat = this._mat('#4ADE80', { rough: 0.7 });
    for (let i = 0; i < 4; i++){
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const st = new THREE.Mesh(this._geo('herbStem', () => new THREE.CylinderGeometry(0.012, 0.018, 0.3, 5)), stemMat);
      st.position.set(Math.cos(a) * 0.05, 0.15, Math.sin(a) * 0.05);
      st.rotation.z = Math.cos(a) * 0.28; st.rotation.x = Math.sin(a) * 0.28;
      st.castShadow = true; g.add(st);
      const leaf = new THREE.Mesh(this._geo('herbLeaf', () => new THREE.SphereGeometry(0.07, 7, 5)), this._mat('#86EFAC', { rough: 0.6 }));
      leaf.position.set(Math.cos(a) * 0.14, 0.18, Math.sin(a) * 0.14);
      leaf.scale.set(1.3, 0.25, 0.7); leaf.rotation.y = a; g.add(leaf);
    }
    const flower = new THREE.Mesh(this._geo('herbFlower', () => new THREE.SphereGeometry(0.05, 8, 6)),
      this._mat('#F472B6', { rough: 0.4, emissive: '#EC4899', ei: 0.4 }));
    flower.position.y = 0.32; flower.scale.set(1.2, 0.8, 1.2); g.add(flower);
    const core = new THREE.Mesh(this._geo('herbCore', () => new THREE.SphereGeometry(0.026, 6, 5)), this._mat('#FDE047', { rough: 0.3, emissive: '#FACC15', ei: 0.6 }));
    core.position.y = 0.36; g.add(core);
    return g;
  },

  /* 고대 룬 석판 (9차 CARRY_CHEST 공용) */
  _runeTablet(){
    const g = new THREE.Group();
    const stone = new THREE.Mesh(this._geo('tabletStone', () => new THREE.BoxGeometry(0.3, 0.4, 0.07)),
      this._mat('#94A3B8', { rough: 0.92, map: NH.Parts.tex('rock') }));
    stone.position.y = 0.26; stone.rotation.x = -0.09; stone.castShadow = true; g.add(stone);
    const frame = new THREE.Mesh(this._geo('tabletFrame', () => new THREE.BoxGeometry(0.32, 0.42, 0.02)),
      this._mat('#64748B', { rough: 0.85 }));
    frame.position.set(0, 0.26, -0.045); g.add(frame);
    const runeMat = this._mat('#67E8F9', { rough: 0.15, emissive: '#22D3EE', ei: 1.1 });
    const lines = [[0, 0.36, 0.11, 0.012], [0, 0.3, 0.09, 0.012], [0.04, 0.24, 0.06, 0.012], [-0.04, 0.19, 0.05, 0.012], [0, 0.14, 0.08, 0.012]];
    for (const l of lines){
      const r = new THREE.Mesh(this._geo('tabletRune', () => new THREE.BoxGeometry(1, 1, 0.012)), runeMat);
      r.position.set(l[0], l[1], 0.04);
      r.scale.set(l[2], l[3], 1); g.add(r);
    }
    const glow = NH.Parts.glowSprite('#67E8F9', 0.9, 0.4); glow.position.set(0, 0.28, 0.05); g.add(glow);
    return g;
  },

  /* 점박이 알 */
  _petEgg(){
    const g = new THREE.Group();
    const egg = new THREE.Mesh(this._geo('eggBody', () => new THREE.SphereGeometry(0.15, 14, 12)),
      this._mat('#FFF7E6', { rough: 0.55 }));
    egg.position.y = 0.18; egg.scale.set(1, 1.32, 1); egg.castShadow = true; g.add(egg);
    const spotMat = this._mat('#FDBA74', { rough: 0.5 });
    const spotMat2 = this._mat('#A5B4FC', { rough: 0.5 });
    for (let i = 0; i < 7; i++){
      const a = (i / 7) * Math.PI * 2;
      const sp = new THREE.Mesh(this._geo('eggSpot', () => new THREE.SphereGeometry(0.024, 6, 5)), i % 2 ? spotMat : spotMat2);
      sp.position.set(Math.cos(a) * 0.14 * Math.cos(i), 0.18 + Math.sin(i * 1.3) * 0.12, Math.sin(a) * 0.14);
      sp.scale.set(1, 0.6, 1); g.add(sp);
    }
    const nest = new THREE.Mesh(this._geo('eggNest', () => new THREE.TorusGeometry(0.12, 0.035, 5, 14)),
      this._mat('#B08B5A', { rough: 0.9 }));
    nest.position.y = 0.04; nest.rotation.x = Math.PI / 2; g.add(nest);
    return g;
  },

  /* 황금 열쇠 */
  _goldenKey(){
    const g = new THREE.Group();
    const m = this._mat('#FBBF24', { rough: 0.22, metal: 0.8, emissive: '#A16207', ei: 0.45 });
    const ring = new THREE.Mesh(this._geo('gkeyRing', () => new THREE.TorusGeometry(0.11, 0.03, 6, 16)), m);
    ring.position.y = 0.34; ring.castShadow = true; g.add(ring);
    const gem = new THREE.Mesh(this._geo('gkeyGem', () => new THREE.OctahedronGeometry(0.04, 0)),
      this._mat('#F472B6', { rough: 0.12, emissive: '#EC4899', ei: 1.0 }));
    gem.position.y = 0.34; g.add(gem);
    const shaft = new THREE.Mesh(this._geo('gkeyShaft', () => new THREE.CylinderGeometry(0.028, 0.028, 0.3, 6)), m);
    shaft.position.y = 0.15; g.add(shaft);
    for (let i = 0; i < 2; i++){
      const tooth = new THREE.Mesh(this._geo('gkeyTooth', () => new THREE.BoxGeometry(0.085, 0.04, 0.03)), m);
      tooth.position.set(0.045, 0.04 + i * 0.075, 0); g.add(tooth);
    }
    const glow = NH.Parts.glowSprite('#FBBF24', 0.9, 0.4); glow.position.y = 0.24; g.add(glow);
    return g;
  },

  /* ---------- 스폰 ---------- */
  _make(type){
    const def = this.defs[type] || this.defs.stone;
    const pool = this.pool[type] || (this.pool[type] = []);
    let mesh = pool.pop();
    if (!mesh){
      mesh = def.build();
      mesh.userData.type = type;
      /* 카툰 외곽선은 생성 시 1회만 (지오메트리·재질 공유, 풀링 때 재사용) */
      try { NH.Parts.addOutline(mesh, 0.1, 1.07); } catch (e){}
      mesh.userData.outlined = true;
    }
    mesh.visible = true;
    return mesh;
  },

  /* 부드러운 세로 빛기둥 텍스처 (가장자리 페이드 — 겹쳐도 하얗게 타지 않음) */
  _beamTex(){
    if (this._beamTex_) return this._beamTex_;
    const c = document.createElement('canvas'); c.width = 32; c.height = 64;
    const g = c.getContext('2d');
    const v = g.createLinearGradient(0, 0, 0, 64);
    v.addColorStop(0, 'rgba(255,255,255,0)');
    v.addColorStop(0.5, 'rgba(255,255,255,0.5)');
    v.addColorStop(1, 'rgba(255,255,255,0.95)');
    g.fillStyle = v; g.fillRect(0, 0, 32, 64);
    const h = g.createLinearGradient(0, 0, 32, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)');
    h.addColorStop(0.5, 'rgba(0,0,0,1)');
    h.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = h; g.fillRect(0, 0, 32, 64);
    const t = new THREE.CanvasTexture(c);
    this._beamTex_ = t;
    return t;
  },

  /* ---------- 9-3차: 방사형 분산 (황금각 나선) ----------
   * 같은 지점에서 연속 드롭이 나므로, 각도·거리를 겹치지 않게 흔들어
   * 여러 재료가 한 점에 뭉게지지 않고 둥글게 퍼지도록 한다. */
  _spread(pos){
    const now = performance.now() / 1000;
    const key = (Math.round(pos.x * 4) / 4) + ',' + (Math.round(pos.z * 4) / 4);
    if (this._bKey !== key || now - (this._bT || 0) > 0.55){
      this._bKey = key; this._bN = 0;
      this._bA = Math.random() * Math.PI * 2;
    }
    this._bT = now;
    const n = this._bN++;
    const a = this._bA + n * 2.399963;                 /* 황금각 */
    const r = 0.68 + 0.44 * Math.sqrt(n);              /* 바깥으로 넓게 */
    return {
      x: pos.x + Math.cos(a) * r,
      z: pos.z + Math.sin(a) * r,
      arc: 0.85 + (n % 3) * 0.22 + Math.random() * 0.1
    };
  },

  _add(type, pos, value, extra){
    if (!this.defs[type]) type = 'stone';
    const def = this.defs[type];
    const mesh = this._make(type);
    /* 착지 지점: 방사형으로 흩어지고, 지면 높이를 따른다 */
    const sp = this._spread(pos);
    const sx = sp.x, sz = sp.z;
    const gy = NH.World.getGroundHeight(sx, sz) + 0.18;
    const from = new THREE.Vector3(pos.x, (pos.y == null ? NH.World.getGroundHeight(pos.x, pos.z) : pos.y) + 0.8, pos.z);
    mesh.position.copy(from);
    /* 수직 빛기둥(beam)이 기울지 않도록 Y축 회전만 준다 */
    mesh.rotation.set(0, Math.random() * 6, 0);
    /* 1.5~2배 입체 스케일 (희귀할수록 크게) */
    const sk = def.size || 1.6;
    mesh.scale.setScalar(sk);
    if (mesh.parent) mesh.parent.remove(mesh);
    this.scene.add(mesh);
    const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.setScalar(1.15 + sk * 0.35);
    this.scene.add(shadow);
    const it = {
      type, value: value == null ? (def.val || 1) : value,
      mesh, shadow, pos: mesh.position,
      from, to: new THREE.Vector3(sx, gy, sz), arcH: sp.arc,
      state: 'pop', popT: 0, bounceT: 0, bounces: 0, t: 0, pickAt: 0,
      spin: 2.4 + Math.random() * 3.6, sizeK: sk,
      free: !!def.free, beam: def.beam, extra: extra || null
    };
    if (it.beam){
      /* 수직 빛기둥 + 발밑 링 (바닥을 쓸지 않게 부모 회전과 분리)
         9-6차: 설원(#F8F9FA)처럼 밝은 바닥에서도 기둥이 보이도록
         짙은 외곽 기둥을 안쪽에 겹치고, 바닥에는 이중 링을 깐다. */
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.29, 1.7, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: '#120A1C', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
      shell.position.y = 0.75;
      shell.renderOrder = 5;
      shell.userData.noOutline = true;
      mesh.add(shell);
      it.beamShell = shell;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 1.7, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: it.beam, map: this._beamTex(), transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.y = 0.75;
      beam.rotation.set(0, 0, 0);
      beam.renderOrder = 6;
      beam.userData.noOutline = true;
      mesh.add(beam);
      it.beamMesh = beam;
      const darkRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.4, 18),
        new THREE.MeshBasicMaterial({ color: '#120A1C', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
      darkRing.rotation.x = -Math.PI / 2; darkRing.position.y = -0.145;
      darkRing.renderOrder = 5;
      darkRing.userData.noOutline = true;
      mesh.add(darkRing);
      it.darkRingMesh = darkRing;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 16),
        new THREE.MeshBasicMaterial({ color: it.beam, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = -0.138;
      ring.renderOrder = 6;
      ring.userData.noOutline = true;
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
        it.popT += dt;
        const u = Math.min(1, it.popT / 0.45);
        const e = 0.35 * (u * u * (3 - 2 * u)) + 0.65 * u;
        it.pos.x = it.from.x + (it.to.x - it.from.x) * e;
        it.pos.z = it.from.z + (it.to.z - it.from.z) * e;
        it.pos.y = it.from.y + (it.to.y - it.from.y) * u + 4 * it.arcH * u * (1 - u);
        if (u >= 1){
          it.pos.copy(it.to);
          it.state = 'bounce';
          it.bounceT = 0;
        }
      } else if (it.state === 'bounce'){
        /* 착지 후 0.18초 통통 바운스 */
        it.bounceT += dt;
        const ub = Math.min(1, it.bounceT / 0.18);
        it.pos.y = it.to.y + Math.sin(ub * Math.PI) * 0.2;
        if (ub >= 1){
          it.pos.y = it.to.y;
          it.state = 'idle';
          /* 9-9차: 드롭 고유 색·형태를 0.35~0.5초 보여준 뒤 끌어온다 */
          it.pickAt = it.t + 0.35 + Math.random() * 0.15;
          it.baseY = it.to.y;
          NH.FX.spawnSparks(it.to.clone(), it.beam || '#FFE9B0', 3, { speed: 1.1, up: 1.6, life: 0.25 });
        }
      } else if (it.state === 'idle'){
        const gy = G(it.pos.x, it.pos.z) + 0.16;
        it.baseY = gy;
        it.pos.y = gy + Math.sin(it.t * 3.2) * 0.035;
        if (it.t >= it.pickAt && this.canPick(it)){
          const d = Math.hypot(it.pos.x - hero.pos.x, it.pos.z - hero.pos.z);
          /* 9-9차: 자석 반경을 근접 거리로 제한 (3.2~4.4m) + 착지 후 0.3~0.5s 감상 */
          const mag = Math.min(4.4, Math.max(3.2, magnet * 0.62 + 1.0));
          if (d < mag){ it.state = 'fly'; it.petSlot = this._nearPet(it.pos); it.flyT = 0; }
          else if (d < 2.2 && !it.free && this.isFull()) this._fullWarn();
        }
      } else if (it.state === 'fly'){
        const S = hero.SCALE || 1;
        /* 주인공 또는 가장 가까운 동행 펫에게 흡수된다 */
        let tx, ty, tz, reach = 0.9;
        const pet = it.petSlot;
        if (pet){
          tx = pet.x; tz = pet.z; ty = G(pet.x, pet.z) + 0.5; reach = 0.55;
        } else {
          reach = 1.25;
          tx = hero.pos.x; tz = hero.pos.z; ty = (hero.pos.y || 0) + 1.15 * S;
        }
        const dx = tx - it.pos.x, dy = ty - it.pos.y, dz = tz - it.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < reach){
          this.pickup(it, i);
          continue;
        }
        /* 9-9차: 처음엔 느리게, 가까울수록 부드럽게 가속 (dt 기반 보간) */
        it.flyT = (it.flyT || 0) + dt;
        const near = 1 - Math.min(1, d / 4.6);
        const k = (0.9 + 9.5 * near * near) * Math.min(1.6, 0.6 + it.flyT * 2.6);
        const pull = Math.min(1, dt * k);
        it.pos.x += dx * pull;
        it.pos.z += dz * pull;
        it.pos.y += (dy * 0.5 + 0.06) * Math.min(1, dt * k * 0.9);
        it.mesh.rotation.y += dt * 14;
      }
      /* 그림자 */
      const gy2 = G(it.pos.x, it.pos.z);
      it.shadow.position.set(it.pos.x, gy2 + 0.03, it.pos.z);
      const h = Math.max(0, it.pos.y - gy2);
      it.shadow.scale.setScalar(Math.max(0.5, (1.15 + it.sizeK * 0.35) - h * 0.55));
      it.shadow.material.opacity = 0.3;
      if (it.beamMesh) it.beamMesh.material.opacity = 0.24 + Math.abs(Math.sin(it.t * 4)) * 0.1;
      if (it.beamShell) it.beamShell.material.opacity = 0.22 + Math.abs(Math.sin(it.t * 4)) * 0.06;
      if (it.ringMesh) it.ringMesh.material.opacity = 0.34 + Math.abs(Math.sin(it.t * 3)) * 0.16;
      if (it.t > 60) this.remove(i);
    }
  },

  _nearPet(pos){
    if (!NH.Pets || !NH.Pets.slots || !NH.Pets.slots.length) return null;
    let best = null, bd = 3.6 * 3.6;
    for (const p of NH.Pets.slots){
      const d = (p.x - pos.x) * (p.x - pos.x) + (p.z - pos.z) * (p.z - pos.z);
      if (d < bd){ bd = d; best = p; }
    }
    return best;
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
    else if (def.mat){ NH.Progress.addMat(def.mat, it.value); label = '+' + it.value + ' ' + (icon || ''); }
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
    const cls = it.type === 'gold' ? 'wood' : it.type === 'xp_gem' ? 'gain' : 'ore';
    if (def.mat){
      /* 9-3차: 같은 재료가 연달아 들어오면 하나의 숫자로 합쳐 화면이 뭉개지지 않게 */
      NH.FX.floatCount('mat_' + def.mat, it.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), it.value, icon, cls, { life: 0.75 });
    } else if (def.res){
      /* 밀·열매 같은 자원 획득은 하나의 숫자로 합쳐 텍스트가 겹치지 않게 한다 */
      NH.FX.floatCount('res_' + def.res, it.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), it.value, icon, cls, { life: 0.7 });
    } else {
      NH.FX.floatText(it.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), label, cls, { life: 0.7 });
    }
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
    if (it.ringMesh){ it.mesh.remove(it.ringMesh); it.ringMesh = null; }
    const pool = this.pool[it.type] || (this.pool[it.type] = []);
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
