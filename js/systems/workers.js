/* ============================================================
 * 냥이 무쌍 · 6-2차 일꾼 고양이 오두막 3종 + 수거 창고
 * 벌목꾼 · 광부 · 농부 고양이가 주변 자원을 알아서 캐서
 * 마을 중앙 수거 창고에 쌓는다. 플레이어가 2.5m 접근하면 전부 흡수.
 * ============================================================ */
window.NH = window.NH || {};

NH.Workers = {
  huts: [],
  cats: [],
  barn: null,
  barnAcc: 0,
  hintT: 0,
  /* 9-7차: 2.5배 커진 주인공(약 4m) 옆에서 왜소해 보이지 않도록 일꾼 체급 상향 */
  NPC_SCALE: 1.55,
  NPC_RADIUS: 0.53,

  init(){
    this.huts = [];
    this.cats = [];
    this.barn = null;
    this.spawnBarn();
    const lm = (NH.Progress.state && NH.Progress.state.landmarks) || {};
    if (lm.hut_lumber) this.spawnHut('lumber');
    if (lm.hut_miner) this.spawnHut('miner');
    if (lm.hut_farmer) this.spawnHut('farmer');
  },

  /* ---------- 수거 창고 ---------- */
  spawnBarn(){
    if (this.barn) return this.barn;
    const P = NH.World.barnPos;
    const gy = NH.World.getGroundHeight(P.x, P.z);
    const g = NH.Props.barn();
    const SCALE = 2.0;
    g.scale.setScalar(SCALE);
    g.position.set(P.x, gy, P.z);
    g.rotation.y = Math.atan2(-P.x, -P.z);
    NH.World.scene.add(g);
    NH.World.obstacles.push({ type: 'circle', x: P.x, z: P.z, r: 2.4 });
    g.updateMatrixWorld(true);
    /* 9-7차: 진열대(상차 발판) 위 3D 보관품 슬롯 8칸 — 발판 표면에 정확히 접지 */
    const shelf = (g.userData && g.userData.shelf) || { x: 1.1, y: 0.22, z: 1.1, w: 2.2, d: 0.72, rot: 0.1 };
    const slots = [];
    /* 상자 월드 크기 0.34×0.3×0.34 → 바른 스케일(2.0) 기준 로컬 0.17×0.15×0.17 */
    const boxH = 0.15, halfH = boxH / 2;
    for (let i = 0; i < 8; i++){
      const col = i % 4, row = Math.floor(i / 4);
      const local = new THREE.Vector3(
        shelf.x - 0.57 + col * 0.38 + (row ? 0.06 : 0),
        shelf.y + halfH + row * boxH,
        shelf.z - 0.16 + row * 0.28 + (col % 2 ? 0.04 : -0.04)
      );
      slots.push({ idx: i, local, pos: g.localToWorld(local.clone()), mesh: null });
    }
    this.barn = { group: g, x: P.x, z: P.z, r: 3.0, y: gy, scale: SCALE, slots, shown: -1, shelfRot: (shelf.rot || 0) * SCALE };
    this.updateBarnShelf(true);
    return this.barn;
  },

  /* 보관 수량에 1:1로 3D 상자 적재 (수거하면 즉시 줄어든다) */
  updateBarnShelf(force){
    const b = this.barn;
    if (!b) return;
    const total = this.barnTotal();
    if (!force && b.shown === total) return;
    b.shown = total;
    for (const s of b.slots){
      if (s.mesh){ NH.World.scene.remove(s.mesh); s.mesh = null; }
    }
    const kinds = Object.keys((NH.Progress.state.barn && NH.Progress.state.barn.stored) || {}).filter(k => NH.Progress.state.barn.stored[k] > 0);
    const n = Math.min(b.slots.length, total);
    for (let i = 0; i < n; i++){
      const s = b.slots[i];
      const kind = kinds.length ? kinds[i % kinds.length] : 'wood';
      const col = kind === 'stone' ? '#9AA3B2' : kind === 'ore' ? '#8B8178' : kind === 'plank' ? '#D9A05B'
        : kind === 'brick' ? '#C0563F' : kind === 'iron_ingot' ? '#CBD5E1' : kind === 'wheat' ? '#E6C047'
        : kind === 'bread' ? '#C98A3E' : '#B07D4F';
      const box = NH.Parts.box(0.34, 0.3, 0.34, NH.Parts.clay(col, { roughness: 0.88 }));
      box.position.copy(s.pos);
      box.rotation.y = b.group.rotation.y + (b.shelfRot || 0) + (i % 3) * 0.12;
      NH.World.scene.add(box);
      s.mesh = box;
    }
  },

  barnCap(){
    const lv = (NH.Progress.state.barn && NH.Progress.state.barn.lv) || 1;
    return 60 + 40 * (lv - 1);
  },
  barnUpCost(){
    const lv = (NH.Progress.state.barn && NH.Progress.state.barn.lv) || 1;
    return { wood: 30 + 10 * (lv - 1), plank: 6 + 2 * (lv - 1) };
  },
  upgradeBarn(){
    const s = NH.Progress.state;
    s.barn = s.barn || { lv: 1, stored: {} };
    const lv = s.barn.lv || 1;
    if (lv >= 5){ NH.Audio.error(); NH.UI.toast('수거 창고가 이미 최대 레벨입니다', 'warn'); return; }
    const c = this.barnUpCost();
    if ((s.wood || 0) < c.wood || NH.Progress.matCount('plank') < c.plank){
      NH.Audio.error(); NH.UI.toast('목재 ' + c.wood + ' · 판자 ' + c.plank + ' 필요', 'warn'); return;
    }
    s.wood -= c.wood;
    NH.Progress.takeMat('plank', c.plank);
    s.barn.lv = lv + 1;
    NH.Audio.levelUp();
    NH.FX.ring(new THREE.Vector3(this.barn.x, this.barn.y + 0.1, this.barn.z), '#FFD166', { to: 6, life: 0.7 });
    NH.FX.spawnSparks(new THREE.Vector3(this.barn.x, this.barn.y + 1.2, this.barn.z), '#FFE9B0', 22, { speed: 4, up: 5, life: 0.7 });
    NH.UI.toast('수거 창고 Lv.' + s.barn.lv + ' 확장! 용량 ' + this.barnCap() + '칸', 'gold');
    NH.UI.updateAll();
    NH.Progress.save();
  },
  barnTotal(){
    const st = (NH.Progress.state.barn && NH.Progress.state.barn.stored) || {};
    let n = 0;
    for (const k in st) n += st[k] || 0;
    return n;
  },
  addStored(kind, n){
    const s = NH.Progress.state;
    s.barn = s.barn || { lv: 1, stored: {} };
    s.barn.stored = s.barn.stored || {};
    const cap = this.barnCap();
    if (this.barnTotal() >= cap) return false;
    s.barn.stored[kind] = (s.barn.stored[kind] || 0) + n;
    this.updateBarnShelf();
    return true;
  },
  takeStoredKind(){
    const st = NH.Progress.state.barn.stored || {};
    let best = null, bn = 0;
    for (const k in st) if (st[k] > bn){ bn = st[k]; best = k; }
    return best;
  },

  /* ---------- 오두막 + 일꾼 스폰 ---------- */
  spawnHut(kind){
    if (this.huts.some(h => h.kind === kind)) return this.huts.find(h => h.kind === kind);
    const H = NH.World.hutPos[kind];
    if (!H) return null;
    const gy = NH.World.getGroundHeight(H.x, H.z);
    const g = NH.Props.hut(kind);
    g.scale.setScalar(1.15);
    g.position.set(H.x, gy, H.z);
    g.rotation.y = Math.atan2(-H.x, -H.z);
    NH.World.scene.add(g);
    NH.World.obstacles.push({ type: 'circle', x: H.x, z: H.z, r: 1.5 });
    const hut = { kind, group: g, x: H.x, z: H.z, y: gy };
    this.huts.push(hut);
    this.spawnWorker(kind);
    return hut;
  },

  spawnWorker(kind){
    const H = NH.World.hutPos[kind];
    const built = NH.Cat.build({ npc: true });
    const root = built.rig.root;
    let w_tool = null;
    root.scale.setScalar(this.NPC_SCALE);
    /* 모자 · 소품 */
    if (kind === 'miner'){
      const helm = NH.Parts.sph(0.33, NH.Parts.clay('#FBBF24', { roughness: 0.42, metalness: 0.25 }), 14);
      helm.scale.set(1, 0.68, 1); helm.position.y = 1.58; root.add(helm);
      const brim = NH.Parts.cyl(0.38, 0.38, 0.05, NH.Parts.clay('#D97706', { roughness: 0.5 }), 16);
      brim.position.y = 1.5; root.add(brim);
      const lamp = NH.Parts.sph(0.07, NH.Parts.clay('#FFF7CC', { emissive: '#FDE047', emissiveIntensity: 1.4 }), 8);
      lamp.position.set(0, 1.62, 0.28); root.add(lamp);
      const pick = NH.Cat.buildTool('pickaxe', NH.Progress.toolLevel('pickaxe'));
      pick.scale.setScalar(1.05); pick.rotation.set(0.1, 0.1, -0.16); pick.position.set(0, 0.02, 0);
      (built.rig && built.rig.socket ? built.rig.socket : root).add(pick);
      w_tool = pick;
    } else if (kind === 'farmer'){
      const brim = NH.Parts.cyl(0.46, 0.46, 0.05, NH.Parts.clay('#EAB308', { roughness: 0.85 }), 16);
      brim.position.y = 1.56; root.add(brim);
      const cone = NH.Parts.cone(0.26, 0.24, NH.Parts.clay('#FACC15', { roughness: 0.85 }), 14);
      cone.position.y = 1.66; root.add(cone);
      const band = NH.Parts.torus(0.27, 0.025, NH.Parts.clay('#B45309', { roughness: 0.8 }), 14);
      band.position.y = 1.58; band.rotation.x = Math.PI / 2; root.add(band);
      const scythe = NH.Cat.buildTool('scythe', NH.Progress.toolLevel('scythe'));
      scythe.scale.setScalar(1.0); scythe.rotation.set(0.1, -0.1, 0.14); scythe.position.set(0, 0.02, 0);
      (built.rig && built.rig.socket ? built.rig.socket : root).add(scythe);
      w_tool = scythe;
    } else {
      const band = NH.Parts.torus(0.28, 0.05, NH.Parts.clay('#DC2626', { roughness: 0.7 }), 16);
      band.position.y = 1.52; band.rotation.x = Math.PI / 2; root.add(band);
      const axe = NH.Cat.buildTool('axe', NH.Progress.toolLevel('axe'));
      axe.scale.setScalar(1.1); axe.rotation.set(0.1, 0.1, -0.16); axe.position.set(0, 0.02, 0);
      (built.rig && built.rig.socket ? built.rig.socket : root).add(axe);
      w_tool = axe;
    }
    /* 오두막 충돌체 밖(2.1m)에서 시작 — 안에서 시작하면 resolve에 갱리지 않는다 */
    const hd = Math.hypot(H.x, H.z) || 1;
    const sx = H.x + H.x / hd * 2.6, sz = H.z + H.z / hd * 2.6;
    root.position.set(sx, NH.World.getGroundHeight(sx, sz), sz);
    NH.World.scene.add(root);
    const w = {
      kind, built, root, tool: w_tool,
      pos: corePos(root),
      home: { x: H.x, z: H.z },
      radius: this.NPC_RADIUS,
      speed: kind === 'farmer' ? 1.7 : 1.9,
      target: null, state: 'seek', chopT: 0, chopCd: 0.6, tip: 0, moving: false
    };
    this.cats.push(w);
    return w;
  },

  /* ---------- 대상 찾기 (8차: 절벽/벽 너머 타겟 금지 + 계단 경유) ---------- */
  findTarget(w){
    const wy = NH.World.getGroundHeight(w.pos.x, w.pos.z);
    const SAME = 0.35;               /* 같은 지형 층으로 볼 단차 */
    if (w.kind === 'farmer'){
      const f = NH.Farm && NH.Farm.field;
      if (!f) return null;
      let best = null, bd = 26 * 26;
      for (const p of f.plants){
        if (p.isCut) continue;
        const py = NH.World.getGroundHeight(p.x, p.z);
        if (Math.abs(py - wy) > SAME) continue;
        const d = (p.x - w.pos.x) * (p.x - w.pos.x) + (p.z - w.pos.z) * (p.z - w.pos.z);
        if (d < bd){ bd = d; best = p; }
      }
      return best ? { type: 'wheat', plant: best, x: best.x, z: best.z, r: 0.4 } : null;
    }
    const want = w.kind === 'miner' ? ['rock', 'ore'] : null;
    let best = null, bd = 26 * 26;
    let cross = null, cd = 30 * 30;
    for (const n of NH.World.nodes){
      if (!n.alive || n.state !== 'READY') continue;
      if (want){ if (want.indexOf(n.kind) < 0) continue; }
      else if (!NH.World.isTreeKind(n.kind)) continue;
      if (NH.World.isInStairZone(n.x, n.z)) continue;
      const gy = NH.World.getGroundHeight(n.x, n.z);
      /* 9-1차: 해안가 수면·모래 경사(파묻힘 위험)는 일꾼 타겟에서 제외 */
      if (gy < -0.15 || n.x < NH.World.getCoastlineX(n.z) + 2.2) continue;
      const d = (n.x - w.pos.x) * (n.x - w.pos.x) + (n.z - w.pos.z) * (n.z - w.pos.z);
      if (Math.abs(gy - wy) <= SAME){
        if (d < bd){ bd = d; best = n; }
      } else if (d < cd){
        /* 다른 층: 계단으로 갈 수 있는지 확인 후 후보 */
        const route = NH.World.stairRoute(w.pos.x, w.pos.z, n.x, n.z, wy, gy);
        if (route){ cd = d; cross = { node: n, route }; }
      }
    }
    const pick = (n, route) => ({ type: 'node', node: n, x: n.x, z: n.z, r: n.radius, route: route || null, wp: 0 });
    if (best) return pick(best);
    if (cross) return pick(cross.node, cross.route);
    return null;
  },

  /* ---------- 일꾼 채집 결과 → 창고 ---------- */
  workHit(node){
    if (!node || !node.alive || node.state !== 'READY') return;
    node.hitsLeft--;
    node.wobble = 1; node.flash = 0.09;
    /* 9-7차: 일꾼도 주인공과 같은 단계적 역성장 연출을 쓴다 */
    const mx = node.maxHits || 1;
    const frac = Math.max(0, node.hitsLeft) / mx;
    node.hitScaleTarget = node.hitsLeft <= 0 ? 1 : frac > 0.66 ? 1 : frac > 0.33 ? 0.88 : 0.74;
    NH.Parts.flash(node.group.userData.mats, 0xffffff, 1.2);
    const baseY = NH.World.getGroundHeight(node.x, node.z);
    const woody = NH.World.isTreeKind(node.kind);
    const gS = NH.Gather && NH.Gather._style ? NH.Gather._style(node) : null;
    NH.FX.spawnDebris(new THREE.Vector3(node.x, baseY + 0.7, node.z), woody ? (gS ? gS.wood : '#8a5a34') : '#6b7490', 3, { size: 0.8 });
    NH.FX.spawnSparks(new THREE.Vector3(node.x, baseY + 0.8, node.z), woody ? (gS ? gS.leaf : '#C99A6A') : '#7df9ff', 3, { speed: 1.8, up: 1.8, life: 0.3 });
    NH.Audio.wood();
    /* 종류별 창고 적재 */
    let res = 'wood';
    if (node.kind === 'pine') res = Math.random() < 0.5 ? 'hardwood' : 'pine_resin';
    else if (node.kind === 'palm') res = Math.random() < 0.4 ? 'coconut' : 'log_palm';
    else if (node.kind === 'apple') res = Math.random() < 0.4 ? 'apple' : 'wood';
    else if (node.kind === 'rock') res = 'stone';
    else if (node.kind === 'ore') res = Math.random() < 0.25 ? 'gem_emerald' : 'ore';
    /* 9-3차: 특색 나무는 자기 고유 원목을 창고에 쌓는다 */
    else if (NH_DATA.TREE_LOG && NH_DATA.TREE_LOG[node.kind]) res = NH_DATA.TREE_LOG[node.kind];
    this.addStored(res, 1);
    if (node.hitsLeft <= 0){
      node.state = 'REGROWING';
      node.alive = false;
      node.growthProgress = 0;
      node.hitScale = 1; node.hitScaleTarget = 1;
      node.pulseT = 0;
      node.crystalsShown = false;
      if (node.fruits) for (const f of node.fruits) f.visible = false;
      if (node.group.userData.crystals) node.group.userData.crystals.visible = false;
      NH.World.syncNode(node, 0.016);
      NH.FX.ring(new THREE.Vector3(node.x, baseY + 0.08, node.z), '#7fe0a8', { to: 2.2, life: 0.4, from: 0.2 });
    }
  },

  harvestWheat(p){
    if (!p || p.isCut) return;
    NH.Farm.cutPlant(p);
    this.addStored('wheat', 1);
  },

  /* ---------- 매 프레임 ---------- */
  update(dt, t){
    /* 창고 흡수 */
    this.updateBarn(dt);

    for (const w of this.cats){
      const hero = NH.Hero;
      const tgt = w.target;
      let moving = false;

      /* 장애물에 갱 경우 살짝 밀어내기 (울타리•건물 충돌 대비) */
      if (NH.World.blockedAt(w.pos.x, w.pos.z, w.radius || 0.34)){
        NH.World.pushOut(w.pos, w.radius || 0.34);
      }

      /* 대상 유효성 */
      if (w.target){
        if (w.target.type === 'node' && (!w.target.node.alive || w.target.node.state !== 'READY')) w.target = null;
        else if (w.target.type === 'wheat' && w.target.plant.isCut) w.target = null;
      }
      if (!w.target){
        w.state = 'seek';
        w.tip -= dt;
        if (w.tip <= 0){
          w.tip = 0.6;
          w.target = this.findTarget(w);
        }
      }

      if (w.target){
        /* 계단 경유 목적지가 있으면 웨이포인트를 먼저 통과한다 */
        let tx = w.target.x, tz = w.target.z;
        if (w.target.route && w.target.route.length){
          const wp = w.target.route[Math.min(w.target.wp || 0, w.target.route.length - 1)];
          const dwp = Math.hypot(wp.x - w.pos.x, wp.z - w.pos.z);
          if (dwp < 1.05){
            w.target.wp = (w.target.wp || 0) + 1;
            if (w.target.wp >= w.target.route.length) w.target.route = null;
          } else { tx = wp.x; tz = wp.z; }
        }
        const dx = tx - w.pos.x, dz = tz - w.pos.z;
        const d = Math.hypot(dx, dz);
        const reach = w.target.type === 'wheat' ? 1.0 : (w.target.r || 0.55) + 1.15 * 1.45;
        const arrived = d <= reach && !(w.target.route && w.target.route.length);
        if (!arrived){
          const sp = Math.min(w.speed * dt, Math.max(0, d - 0.02));
          let sx = dx / (d || 1) * sp, sz = dz / (d || 1) * sp;
          const cy = NH.World.getGroundHeight(w.pos.x, w.pos.z);
          /* 단차 0.35 초과(절벽·벽)로는 절대 나아가지 않는다 (계단 위는 허용) */
          const ok = (px, pz) => {
            const ny = NH.World.getGroundHeight(px, pz);
            if (Math.abs(ny - cy) > 0.35 && !NH.World.inRamp(px, pz)) return false;
            if (NH.World.blockedAt(px, pz, w.radius || 0.34)) return false;
            return true;
          };
          if (!ok(w.pos.x + sx, w.pos.z + sz)){
            if (ok(w.pos.x + sx, w.pos.z)) sz = 0;
            else if (ok(w.pos.x, w.pos.z + sz)) sx = 0;
            else { sx = 0; sz = 0; w.stuck = (w.stuck || 0) + dt; }
          }
          if (sx || sz){
            w.stuck = 0;
            NH.World.resolve(w.pos, w.radius || 0.34, sx, sz);
            moving = true;
          }
          w.root.rotation.y = Math.atan2(dx, dz);
          /* 오래 막히면 다른 자원으로 전환 */
          if (w.stuck > 0.8){
            w.stuck = 0;
            w.target = null;
            w.tip = 0;
            NH.World.pushOut(w.pos, w.radius || 0.34);
          }
        } else {
          /* 채집 */
          w.chopCd -= dt;
          if (w.chopCd <= 0){
            w.chopCd = 0.95;
            /* 9-12차: 백스윙 → 다운스윙 → 리커버리 3단 리듬 + 짧은 도구 궤적 */
            w.built.attack ? w.built.attack('smash') : null;
            const ang = w.root.rotation.y;
            const hitPos = new THREE.Vector3(w.pos.x + Math.sin(ang) * 0.75, NH.World.getGroundHeight(w.pos.x, w.pos.z) + 0.55, w.pos.z + Math.cos(ang) * 0.75);
            NH.Game.schedule(0.1, () => {
              if (!w.root || !w.root.visible) return;
              NH.FX.slashArc(hitPos.clone().setY(NH.World.getGroundHeight(hitPos.x, hitPos.z) + 0.35), ang, w.kind === 'miner' ? '#CFE9F7' : '#FBEBB5', { arc: 66, y: 0.4, size: 0.72, tilt: 0.5, life: 0.16 });
              NH.FX.spawnDebris(hitPos, w.kind === 'miner' ? '#9AA3B2' : '#C8A274', 2, { size: 0.5 });
            });
            if (w.target.type === 'node') this.workHit(w.target.node);
            else this.harvestWheat(w.target.plant);
            if (Math.random() < 0.35) NH.Audio.playPop(1);
          }
          w.root.rotation.y = Math.atan2(dx, dz);
        }
      } else {
        /* 할 일이 없으면 오두막 근처로 (같은 층 안에서만) */
        const hx = w.home.x - w.pos.x, hz = w.home.z - w.pos.z;
        const hd = Math.hypot(hx, hz);
        if (hd > 3.2){
          const sp = Math.min(w.speed * 0.7 * dt, hd);
          const cy = NH.World.getGroundHeight(w.pos.x, w.pos.z);
          const nx = w.pos.x + hx / hd * sp, nz = w.pos.z + hz / hd * sp;
          if (Math.abs(NH.World.getGroundHeight(nx, nz) - cy) <= 0.35){
            NH.World.resolve(w.pos, w.radius || 0.34, hx / hd * sp, hz / hd * sp);
            w.root.rotation.y = Math.atan2(hx, hz);
            moving = true;
          }
        }
      }

      const gy = NH.World.getGroundHeight(w.pos.x, w.pos.z);
      w.root.position.set(w.pos.x, gy, w.pos.z);
      w.built.update(dt, { speedRatio: moving ? Math.min(1, w.speed / 2.2) : 0, moving });
    }
  },

  updateBarn(dt){
    const b = this.barn;
    if (!b || !NH.Hero || NH.Hero.dead || !NH.Game.started) return;
    const hero = NH.Hero;
    const d = Math.hypot(hero.pos.x - b.x, hero.pos.z - b.z);
    const total = this.barnTotal();
    const inRange = d < b.r;
    if (inRange && total > 0){
      this.barnAcc += dt;
      if (this.barnAcc >= 0.1){
        this.barnAcc = 0;
        const kind = this.takeStoredKind();
        if (kind){
          const st = NH.Progress.state.barn.stored;
          st[kind]--;
          if (st[kind] <= 0) delete st[kind];
          const from = new THREE.Vector3(b.x + (Math.random() - 0.5) * 0.8, b.y + 1.3, b.z + (Math.random() - 0.5) * 0.8);
          const to = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.0, hero.pos.z);
          const mesh = NH.Factory._mesh(kind);
          if (mesh){
            mesh.scale.setScalar(0.55);
            mesh.position.copy(from);
            NH.World.scene.add(mesh);
            NH.Fly.add(mesh, from, to, { dur: 0.26, spin: 7, arcK: 0.3, pop: true });
          }
          NH.Progress.addMat(kind, 1);
          this.updateBarnShelf();
          NH.UI.floatText && NH.UI.floatText(new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.5, hero.pos.z), '+1 ' + NH.UI.itemName(kind), '#FFE9B0');
        }
      }
      this.hintT -= dt;
      if (this.hintT <= 0){
        this.hintT = 0.6;
        NH.UI.hint('수거 창고 · ' + total + ' / ' + this.barnCap() + ' 개 적재됨', 1200);
      }
      this.updateBarnShelf();
    } else if (inRange){
      this.hintT -= dt;
      if (this.hintT <= 0){
        this.hintT = 2;
        NH.UI.hint('수거 창고 · 비어 있음 (일꾼이 채워 옵니다)', 1600);
      }
      this.updateBarnShelf();
    }
  },

  reset(){
    for (const h of this.huts) if (h.group) NH.World.scene.remove(h.group);
    for (const w of this.cats) if (w.root) NH.World.scene.remove(w.root);
    if (this.barn) NH.World.scene.remove(this.barn.group);
    this.huts = []; this.cats = []; this.barn = null;
  }
};

function corePos(root){
  return { x: root.position.x, z: root.position.z };
}
