/* ============================================================
 * 냥이 무쌍 · 11차 배치 G (?v=38) · KayKit CC0 GLB 20종
 *  - Dungeon Remastered: chest_gold · chest · 돌바닥 · 가시 함정 · 철창 하수구 ·
 *    물약 케그 · 만찬 테이블 · 나무 계단 · 문양 석주 · 황금 검·방패 트로피
 *  - City / Adventures 추가: 급수탑 · 성문 나무 문 · 촛불 선반 · 벤치 · 가로등 ·
 *    겹친 상자 · 펼친 마법책 · 양손 대검 · 문장 방패 · 금화 더미
 *  - 파스텔 웜 톤(0xfff5ec) 보정 + 공유 외곽선 + 고양이 귀/발바닥 포인트
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World || !NH.V38) return;
  const W = NH.World;
  const V = NH.V38;
  const P = NH.Parts;

  NH.V38Kaykit = { models: {}, loaded: 0, errors: [], spots: {}, counts: {} };
  const K = NH.V38Kaykit;
  const grp = () => W.overworldGroup || W.scene;
  const gy = (x, z) => W.getGroundHeight(x, z);

  const FILES = {
    chestGold: 'models/kaykit/chest_gold.glb',
    chest: 'models/kaykit/chest.glb',
    floorRocks: 'models/kaykit/floor_tile_large_rocks.gltf.glb',
    spikes: 'models/kaykit/floor_tile_big_spikes.glb',
    grate: 'models/kaykit/floor_tile_big_grate_open.gltf.glb',
    keg: 'models/kaykit/keg_decorated.gltf.glb',
    table: 'models/kaykit/table_long_decorated_A.gltf.glb',
    stairs: 'models/kaykit/stairs_wood_decorated.gltf.glb',
    pillar: 'models/kaykit/pillar_decorated.gltf.glb',
    trophy: 'models/kaykit/sword_shield_gold.gltf.glb',
    doorway: 'models/kaykit/wall_doorway.glb',
    candleShelf: 'models/kaykit/shelf_small_candles.gltf.glb',
    crates: 'models/kaykit/crates_stacked.gltf.glb',
    coins: 'models/kaykit/coin_stack_large.gltf.glb',
    watertower: 'models/kaykit-city/watertower.gltf',
    bench: 'models/kaykit-city/bench.gltf',
    streetlight: 'models/kaykit-city/streetlight.gltf',
    spellbook: 'models/kaykit-adv/spellbook_open.gltf',
    sword2h: 'models/kaykit-adv/sword_2handed_color.gltf',
    shieldBadge: 'models/kaykit-adv/shield_badge_color.gltf',
    /* Quaternius RPG·장비·다리 */
    qChestIngots: 'models/quaternius/Chest_Ingots.glb',
    qCrystal: 'models/quaternius/Crystal1.glb',
    qCrown: 'models/quaternius/Crown2.glb',
    qBackpack: 'models/quaternius/Backpack.glb',
    qBook: 'models/quaternius/Book1_Open.glb',
    qBridge: 'models/quaternius/Bridge_Modular.glb',
    qArmor: 'models/quaternius/Armor_Golden.glb',
    qPotion: 'models/quaternius/Potion1_Filled.glb',
    qKey: 'models/quaternius/Key1.glb',
    qChalice: 'models/quaternius/Chalice.glb'
  };

  const WARM = new THREE.Color('#fff5ec');
  function convert(root){
    root.traverse(o => {
      if (!o.isMesh) return;
      const src = Array.isArray(o.material) ? o.material : [o.material];
      const out = src.map(m => {
        const mat = new THREE.MeshToonMaterial({
          color: m.color ? m.color.clone().lerp(WARM, 0.34) : WARM.clone(),
          map: m.map || null,
          gradientMap: P.gradientMap(),
          transparent: !!m.transparent,
          opacity: m.opacity == null ? 1 : m.opacity,
          side: m.side || THREE.FrontSide
        });
        if (m.map && 'colorSpace' in m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        mat.userData.kaykit = true;
        return mat;
      });
      o.material = Array.isArray(o.material) ? out : out[0];
      let big = 1;
      try {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        big = o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 1;
      } catch (e){}
      o.castShadow = big > 0.5;
      o.receiveShadow = false;
    });
    return root;
  }

  /* 고양이 귀 포인트 (작은 삼각 귀 2개) */
  function catEars(g, y, size, color){
    /* 본체와 같은 색 + 같은 표면 질감(bumpMap)으로 붙여 이질감 제거 */
    let mat;
    try {
      mat = NH.V38Props && NH.V38Props.mat ? NH.V38Props.mat.wood(color || '#e8c8a0', 2.2) : null;
    } catch (e){ mat = null; }
    if (!mat) mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color || '#e8c8a0'), roughness: 0.76, metalness: 0 });
    for (const s of [-1, 1]){
      const ear = new THREE.Mesh(new THREE.ConeGeometry(size * 0.5, size, 4), mat);
      ear.position.set(s * size * 0.7, y, 0);
      ear.rotation.z = s * 0.24;
      ear.castShadow = true;
      g.add(ear);
    }
    return g;
  }
  /* 발바닥 포인트 (앞판 + 발가락 3) */
  function catPaw(g, x, y, z, size, color){
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color || '#f2b65c') });
    const pad = new THREE.Mesh(new THREE.CircleGeometry(size, 12), mat);
    pad.position.set(x, y, z); g.add(pad);
    for (let i = 0; i < 3; i++){
      const toe = new THREE.Mesh(new THREE.CircleGeometry(size * 0.34, 8), mat);
      toe.position.set(x + (i - 1) * size * 0.62, y + size * 0.95, z);
      g.add(toe);
    }
    return g;
  }


  /* 보이는 메쉬만으로 바운딩 박스 (숨긴 장식·화면판 제외) */
  function visibleBox(obj){
    const box = new THREE.Box3();
    const tmp = new THREE.Box3();
    obj.updateMatrixWorld(true);
    obj.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      let vis = true, p = o;
      while (p && p !== obj.parent){ if (p.visible === false) { vis = false; break; } p = p.parent; }
      if (!vis) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      box.union(tmp);
    });
    if (box.isEmpty()) return new THREE.Box3().setFromObject(obj);
    return box;
  }

  function make(key, opts){
    opts = opts || {};
    const gltf = K.models[key];
    if (!gltf){ K.errors.push('missing ' + key); return null; }
    const g = gltf.scene.clone(true);
    convert(g);
    g.updateMatrixWorld(true);
    const box = visibleBox(g);
    const size = box.getSize(new THREE.Vector3());
    const s = (opts.height || 1.6) / (size.y || 1);
    g.scale.setScalar(s);
    g.updateMatrixWorld(true);
    const b2 = visibleBox(g);
    g.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
    const wrap = new THREE.Group();
    wrap.add(g);
    if (opts.outline !== false) V.addShell(wrap, opts.outlineWidth || 0.022);
    return wrap;
  }

  const put = (key, name, x, z, rot, opts) => {
    const obj = make(key, opts || {});
    if (!obj) return null;
    obj.position.set(x, gy(x, z), z);
    obj.rotation.y = rot == null ? 0 : rot;
    grp().add(obj);
    K.spots[name] = { group: obj, x, z };
    return obj;
  };

  K.placeAll = function(){
    if (!K.loaded) return;
    const B = W.buildings || {};
    const f = B.forge, s = B.warehouse;
    /* --- 보물상자 (황금 · 나무) --- */
    const cg = put('chestGold', 'chestGold', 15.4, 8.6, -0.5, { height: 0.95, outlineWidth: 0.02 });
    if (cg){ catEars(cg, 1.02, 0.16); }
    const cc = put('chest', 'chest', -8.4, 13.4, 0.7, { height: 0.85, outlineWidth: 0.02 });
    if (cc){ catEars(cc, 0.9, 0.14, '#c9b6ff'); }
    /* --- 던전 바닥 타일 (6구역 미로·보스방) --- */
    const boss6 = NH_DATA.ZONES[5].boss;
    put('floorRocks', 'floor1', boss6.x - 4.2, boss6.z - 3.0, 0.2, { height: 0.28, outline: false });
    put('floorRocks', 'floor2', boss6.x - 2.0, boss6.z - 5.2, 1.1, { height: 0.28, outline: false });
    put('spikes', 'spikes', boss6.x + 2.2, boss6.z - 4.6, 0.4, { height: 0.4, outline: false });
    put('grate', 'grate', boss6.x + 4.6, boss6.z - 2.2, 0.9, { height: 0.3, outline: false });
    /* --- 물약 케그 · 촛불 선반 (마법 상점) --- */
    if (s){
      const fx = s.x + Math.sin(s.rot) * 3.6, fz = s.z + Math.cos(s.rot) * 3.6;
      put('keg', 'keg', fx + 2.4, fz - 1.2, s.rot + 0.4, { height: 1.05 });
      put('candleShelf', 'candleShelf', fx + 3.4, fz + 0.6, s.rot + 0.9, { height: 1.5 });
      put('spellbook', 'spellbook', fx + 1.4, fz + 1.6, s.rot, { height: 0.34 });
      put('crates', 'crates', fx - 2.6, fz + 1.4, s.rot - 0.3, { height: 1.2 });
    }
    /* --- 대장간 앞 무기·방패 트로피 --- */
    if (f){
      const fx = f.x + Math.sin(f.rot) * 3.6, fz = f.z + Math.cos(f.rot) * 3.6;
      const tr = put('trophy', 'trophy', fx + 1.2, fz - 1.6, f.rot - 0.6, { height: 1.7, outlineWidth: 0.02 });
      if (tr){ catPaw(tr, 0, 0.55, 0.06, 0.1); }
      put('sword2h', 'sword2h', fx - 1.8, fz - 1.2, f.rot + 1.2, { height: 1.8 });
      put('shieldBadge', 'shieldBadge', fx - 2.6, fz + 0.4, f.rot + 1.6, { height: 0.9 });
    }
    /* --- 만찬 테이블 · 나무 계단 · 문양 석주 --- */
    put('table', 'table', 17.2, -8.4, -0.7, { height: 0.95 });
    put('stairs', 'stairs', 24.0, -12.4, -0.9, { height: 1.5 });
    const pil = put('pillar', 'pillar1', boss6.x - 6.2, boss6.z + 2.4, 0.4, { height: 3.4 });
    if (pil){ catPaw(pil, 0, 1.6, 0.34, 0.12, '#e8c07a'); }
    put('pillar', 'pillar2', boss6.x + 6.2, boss6.z + 2.4, -0.4, { height: 3.4 });
    /* --- 성문 나무 문 (4구역 관문) --- */
    for (const br of (W.barriers || [])){
      if (br.zone !== 4) continue;
      put('doorway', 'doorway', br.x + Math.cos(br.rot) * 3.6, br.z - Math.sin(br.rot) * 3.6, br.rot + 1.5, { height: 3.2, outlineWidth: 0.026 });
    }
    /* --- 금화 더미 --- */
    put('coins', 'coins', -26.8, 60.4, 0.4, { height: 0.55 });
    put('coins', 'coins2', 13.0, 7.2, 1.2, { height: 0.45 });
    /* --- 도시 소품: 급수탑 · 벤치 · 가로등 --- */
    put('watertower', 'watertower', 19.6, 16.4, -0.6, { height: 5.4, outlineWidth: 0.03 });
    put('bench', 'benchA', -6.8, 11.6, 0.3, { height: 0.95 });
    put('bench', 'benchB', 6.2, -14.6, 2.5, { height: 0.95 });
    put('streetlight', 'lamp1', 3.2, 4.2, 0, { height: 3.4 });
    put('streetlight', 'lamp2', -7.2, -3.4, 0.6, { height: 3.4 });
    put('streetlight', 'lamp3', 10.4, -10.6, -0.5, { height: 3.4 });

    /* --- Quaternius RPG·장비·다리 10종 --- */
    const qi = put('qChestIngots', 'qChest', 13.4, -6.0, -0.8, { height: 0.9, outlineWidth: 0.02 });
    if (qi) catEars(qi, 0.98, 0.15, '#ffd9a8');
    put('qCrystal', 'qCrystal', 3.4, -10.4, 0.3, { height: 1.6, outlineWidth: 0.024 });
    const crown = put('qCrown', 'qCrown', boss6.x - 0.4, boss6.z + 1.0, 0.2, { height: 0.42, outlineWidth: 0.014 });
    if (crown) catPaw(crown, 0, 0.02, 0.14, 0.05, '#ffd166');
    put('qBackpack', 'qBackpack', 51.4, -32.6, 0.9, { height: 0.7 });
    put('qBook', 'qBook', 14.2, 1.2, -0.4, { height: 0.24 });
    put('qBridge', 'qBridge', -14.6, -33.6, 0.9, { height: 1.2, outlineWidth: 0.024 });
    put('qArmor', 'qArmor', 8.4, -5.6, -0.9, { height: 1.8, outlineWidth: 0.022 });
    put('qPotion', 'qPotion', 15.4, 2.2, 0, { height: 0.3 });
    put('qKey', 'qKey', -9.4, -12.2, 0.6, { height: 0.4 });
    put('qChalice', 'qChalice', -27.6, 59.4, 0.5, { height: 0.4 });

    K.counts = {
      chestGold: !!K.spots.chestGold, chest: !!K.spots.chest,
      floors: ['floor1', 'floor2', 'spikes', 'grate'].filter(k => K.spots[k]).length,
      keg: !!K.spots.keg, table: !!K.spots.table, stairs: !!K.spots.stairs,
      pillars: ['pillar1', 'pillar2'].filter(k => K.spots[k]).length,
      trophy: !!K.spots.trophy, doorway: !!K.spots.doorway,
      candleShelf: !!K.spots.candleShelf, crates: !!K.spots.crates, coins: !!K.spots.coins,
      watertower: !!K.spots.watertower, bench: ['benchA', 'benchB'].filter(k => K.spots[k]).length,
      streetlight: ['lamp1', 'lamp2', 'lamp3'].filter(k => K.spots[k]).length,
      spellbook: !!K.spots.spellbook, sword2h: !!K.spots.sword2h, shieldBadge: !!K.spots.shieldBadge,
      qChest: !!K.spots.qChest, qCrystal: !!K.spots.qCrystal, qCrown: !!K.spots.qCrown,
      qBackpack: !!K.spots.qBackpack, qBook: !!K.spots.qBook, qBridge: !!K.spots.qBridge,
      qArmor: !!K.spots.qArmor, qPotion: !!K.spots.qPotion, qKey: !!K.spots.qKey, qChalice: !!K.spots.qChalice
    };
  };

  /* 로드 (v38 월드가 준비된 뒤 병렬) */
  K.loadAll = function(cb){
    const keys = Object.keys(FILES);
    let left = keys.length;
    const done = () => {
      if (--left > 0) return;
      K.loaded = Object.keys(K.models).length;
      try { if (NH.V38.placeAll && NH.V38.ready) K.placeAll(); } catch (e){ K.errors.push('place:' + e.message); }
      if (cb) cb();
    };
    for (const k of keys){
      const loader = new THREE.GLTFLoader();
      loader.load(FILES[k], (g) => { K.models[k] = g; done(); }, undefined, (err) => {
        K.errors.push(k + ':' + (err && err.message ? err.message : 'load fail'));
        done();
      });
    }
  };

  /* v38 모델 로드가 끝나면 KayKit 로드 시작 */
  const iv = setInterval(() => {
    if (NH.V38 && NH.V38.ready){
      clearInterval(iv);
      try { K.loadAll(null); } catch (e){ K.errors.push('boot:' + e.message); }
    }
  }, 400);
  setTimeout(() => clearInterval(iv), 60000);
})();
