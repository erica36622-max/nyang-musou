/* ============================================================
 * 냥이 무쌍 · 9-13차 (?v=29)
 *  1) 가방 100 → 250 · 85% 경고 · 100% 임시 적재(15초) · 별도 슬롯
 *  2) 거점 공용 창고 300 → +150 (수거 창고 확장) · 도우미 납품 연계
 *  3) 고양이 집사/도우미 최대 3마리 · 운반 8/12/18/25 · 2.5초 텀 · AUTO와 독립
 *  4) 남는 장비·부산물 분해·환원 (투입 가치 40~60% → 목재/광석/젤리)
 *  5) 필드 보물상자(뚜껑 연출 · 60~120초 재출현) · 신규 아이템 5종
 *  6) 오프라인 보상 카드(12h/18h · 3분 미만 생략 · 세션 1회)
 *  7) 소모품 퀵슬롯 3칸(쿨 6~10초) + 짧은 진동 피드백
 * ============================================================ */
window.NH = window.NH || {};

NH.P913 = {
  _ready: false,
  _t: 0,
  _fxT: 0,
  starT: 0,
  offPending: null,
  offShown: false,
  temp: [],
  chests: [],
  cats: [],
  quickEl: null,
  helperChip: null,

  /* ================= 상태 ================= */
  st(){
    const s = NH.Progress && NH.Progress.state;
    if (!s) return { bagLv: 1, helper: 0, quick: {}, qcd: {}, chest: {}, temp: [] };
    if (!s.n13 || typeof s.n13 !== 'object') s.n13 = {};
    const n = s.n13;
    n.bagLv = NH.Util.safeInt(n.bagLv, 1, 1, NH_DATA.BAG913.maxLv);
    n.helper = NH.Util.safeInt(n.helper, 0, 0, NH_DATA.HELPER913.steps.length);
    if (!n.quick || typeof n.quick !== 'object') n.quick = {};
    if (!n.qcd || typeof n.qcd !== 'object') n.qcd = {};
    for (const q of NH_DATA.QUICK913){
      if (typeof n.quick[q.id] !== 'number') n.quick[q.id] = 0;
      if (typeof n.qcd[q.id] !== 'number') n.qcd[q.id] = 0;
    }
    if (!n.chest || typeof n.chest !== 'object') n.chest = {};
    if (!Array.isArray(n.temp)) n.temp = [];
    return n;
  },

  /* ================= 1) 가방 용량 ================= */
  bagCap(){
    const lv = this.st().bagLv;
    return NH_DATA.BAG913.base + NH_DATA.BAG913.step * (lv - 1);
  },
  bagNextCost(){
    const lv = this.st().bagLv;
    if (lv >= NH_DATA.BAG913.maxLv) return null;
    return NH_DATA.BAG913.costs[lv - 1];
  },
  bagPct(){
    const cap = this.bagCap();
    if (!cap) return 0;
    const n = NH.Loot && NH.Loot.bag ? NH.Loot.bag.length : 0;
    return n / cap;
  },
  upgradeBag(){
    const n = this.st();
    if (n.bagLv >= NH_DATA.BAG913.maxLv){ NH.UI.toast('가방이 이미 최대 용량입니다 (250칸)', 'warn'); return false; }
    const c = this.bagNextCost();
    const s = NH.Progress.state;
    const plank = NH.Progress.matCount('plank') || 0;
    if ((s.gold || 0) < c.gold || (s.wood || 0) < c.wood || plank < c.plank){
      NH.Audio.error();
      NH.UI.toast('가방 확장 재료 부족 · 골드 ' + NH.Util.fmt(c.gold) + ' · 목재 ' + c.wood + ' · 목판 ' + c.plank, 'warn');
      return false;
    }
    s.gold -= c.gold; s.wood -= c.wood;
    NH.Progress.takeMat('plank', c.plank);
    n.bagLv++;
    NH.Audio.levelUp();
    NH.Util.vibrate(18);
    NH.FX.ring(NH.Hero.pos.clone().setY((NH.Hero.pos.y || 0) + 0.1), '#FFD166', { to: 3.4, life: 0.5, from: 0.4 });
    NH.UI.toast('🎒 가방 확장! 최대 ' + this.bagCap() + '칸 (장비·열쇠·우표는 별도 슬롯)', 'gold');
    NH.UI.updateBag(); NH.UI.updateAll();
    NH.Progress.save();
    this.refreshPanels();
    return true;
  },

  /* ================= 2) 거점 공용 창고 ================= */
  storeCap(){
    const lv = (NH.Progress.state.barn && NH.Progress.state.barn.lv) || 1;
    return NH_DATA.STORE913.base + NH_DATA.STORE913.step * (lv - 1);
  },
  storeTotal(){ return NH.Workers ? NH.Workers.barnTotal() : 0; },
  storeFree(){ return Math.max(0, this.storeCap() - this.storeTotal()); },
  storeUpCost(){
    const lv = (NH.Progress.state.barn && NH.Progress.state.barn.lv) || 1;
    if (lv >= NH_DATA.STORE913.maxLv) return null;
    return NH_DATA.STORE913.costs[lv - 1];
  },
  upgradeStore(){
    const s = NH.Progress.state;
    s.barn = s.barn || { lv: 1, stored: {} };
    const lv = s.barn.lv || 1;
    if (lv >= NH_DATA.STORE913.maxLv){ NH.UI.toast('거점 창고가 이미 최대 용량입니다 (' + this.storeCap() + '칸)', 'warn'); return false; }
    const c = this.storeUpCost();
    const plank = NH.Progress.matCount('plank') || 0;
    if ((s.wood || 0) < c.wood || plank < c.plank){
      NH.Audio.error();
      NH.UI.toast('창고 확장 재료 부족 · 목재 ' + c.wood + ' · 목판 ' + c.plank, 'warn');
      return false;
    }
    s.wood -= c.wood;
    NH.Progress.takeMat('plank', c.plank);
    s.barn.lv = lv + 1;
    NH.Audio.levelUp();
    NH.Util.vibrate(18);
    const b = NH.Workers && NH.Workers.barn;
    if (b) NH.FX.ring(new THREE.Vector3(b.x, b.y + 0.1, b.z), '#FFD166', { to: 6, life: 0.7 });
    NH.UI.toast('🏚 거점 공용 창고 Lv.' + s.barn.lv + ' · ' + this.storeCap() + '칸', 'gold');
    NH.UI.updateAll();
    NH.Progress.save();
    this.refreshPanels();
    return true;
  },
  /* 창고에 넣기 (가득이면 실패 → 호출측이 자원으로) */
  toStore(kind, n){
    if (!NH.Workers || !NH.Workers.addStored) return false;
    let left = n;
    while (left > 0){
      if (this.storeFree() <= 0) return left !== n;
      NH.Workers.addStored(kind, 1);
      left--;
    }
    return true;
  },

  /* ---------- 100% 초과분 임시 적재 (소실 없음) ---------- */
  canStash(){ return this.temp.length < Math.max(10, this.storeFree() + 8); },
  stash(it){
    if (!this.canStash()) return false;
    const def = (NH.Loot && NH.Loot.defs && NH.Loot.defs[it.type]) || {};
    this.temp.push({
      type: it.type, value: it.value || 1,
      key: def.mat || def.res || null, bag: def.bag || null,
      at: (NH.Game ? NH.Game.elapsed : 0)
    });
    const n = this.st();
    n.temp = this.temp.map(t => ({ type: t.type, value: t.value, at: t.at }));
    NH.UI.hint('가방이 가득! 임시 적재 ' + this.temp.length + '개 · 15초 뒤 창고로', 1400);
    NH.Util.vibrate(10);
    return true;
  },
  _flushTemp(force){
    const now = NH.Game ? NH.Game.elapsed : 0;
    const kept = [];
    let moved = 0;
    for (const t of this.temp){
      if (!force && now - t.at < NH_DATA.STORE913.tempSec){ kept.push(t); continue; }
      this._depositTemp(t);
      moved++;
    }
    this.temp = kept;
    this.st().temp = kept.map(t => ({ type: t.type, value: t.value, at: t.at }));
    if (moved){
      const n = moved;
      NH.UI.toast('임시 적재 ' + n + '개를 거점 창고·자원으로 옮겼어요', 'good');
      if (NH.Workers) NH.Workers.updateBarnShelf(true);
    }
  },
  _depositTemp(t){
    const def = (NH.Loot && NH.Loot.defs && NH.Loot.defs[t.type]) || {};
    const val = t.value || 1;
    /* 재료·자원은 창고 우선 → 자원함 */
    if (def.mat){
      if (!this.toStore(def.mat, val)) NH.Progress.addMat(def.mat, val);
      return;
    }
    if (def.res){
      if (!this.toStore(def.res, val)) NH.Progress.addResource(def.res, val);
      return;
    }
    /* 잡템(가방류)은 정산 규칙과 동일하게 재화로 환원 */
    const b = def.bag || 'stone';
    if (b === 'orb') NH.Progress.addXp(Math.round(val * 3 * NH.Progress.xpMul()));
    else if (b === 'meat' || b === 'jelly' || b === 'berry' || b === 'shell' || b === 'fish') NH.Progress.addGold(Math.round(val * 4 * NH.Progress.goldMul()));
    else NH.Progress.addBlue(Math.max(1, Math.floor(val * 2)));
  },

  /* ================= 3) 고양이 도우미 ================= */
  helperStep(){ const i = this.st().helper; if (i <= 0) return null; return NH_DATA.HELPER913.steps[Math.min(NH_DATA.HELPER913.steps.length - 1, i - 1)] || null; },
  helperNext(){ const i = this.st().helper; return NH_DATA.HELPER913.steps[i] || null; },
  helperCats(){ const s = this.helperStep(); return s ? s.cats : 0; },
  helperCarry(){ const s = this.helperStep(); return s ? s.carry : 0; },
  upgradeHelper(){
    const n = this.st();
    const nx = this.helperNext();
    if (!nx){ NH.UI.toast('도우미가 이미 최대 단계입니다 (3마리 · 25개)', 'warn'); return false; }
    const s = NH.Progress.state;
    for (const k in nx.cost){
      const have = k === 'plank' ? (NH.Progress.matCount('plank') || 0) : (k === 'iron_ingot' ? (NH.Progress.matCount('iron_ingot') || 0) : (s[k] || 0));
      if (have < nx.cost[k]){
        NH.Audio.error();
        NH.UI.toast((k === 'plank' ? '목판' : k === 'iron_ingot' ? '강철 괴' : k === 'wood' ? '목재' : k) + '이 ' + (nx.cost[k] - have) + '개 부족합니다', 'warn');
        return false;
      }
    }
    for (const k in nx.cost){
      if (k === 'plank' || k === 'iron_ingot') NH.Progress.takeMat(k, nx.cost[k]);
      else s[k] = (s[k] || 0) - nx.cost[k];
    }
    n.helper++;
    NH.Audio.levelUp();
    NH.Util.vibrate(20);
    NH.UI.toast('🐾 고양이 도우미 해금! ' + nx.name + ' · 운반 ' + this.helperCarry() + '개', 'gold');
    this.syncCats();
    NH.UI.updateAll();
    NH.Progress.save();
    this.refreshPanels();
    return true;
  },

  syncCats(){
    const want = this.helperCats();
    /* 도우미 모델 생성 */
    while (this.cats.length < want) this.spawnCat(this.cats.length);
    for (let i = 0; i < this.cats.length; i++) this.cats[i].active = i < want;
    for (const c of this.cats){
      c.root.visible = c.active;
      if (!c.active) c.carry = [];
    }
  },

  spawnCat(i){
    const W = NH.World;
    if (!W || !NH.Cat) return null;
    const built = NH.Cat.build({ npc: true, fur: i === 1 ? '#F6E3C7' : i === 2 ? '#EFE0D2' : '#FFF0D9' });
    const root = built.rig.root;
    root.scale.setScalar(1.18);
    /* 등에 멘 집사 가방 + 리본 (단계별 색) */
    const col = NH_DATA.HELPER913.colors[Math.min(NH_DATA.HELPER913.colors.length - 1, Math.max(0, this.st().helper - 1))];
    const bag = NH.Parts.box(0.34, 0.26, 0.18, NH.Parts.clay(col, { roughness: 0.82 }));
    bag.position.set(0, 0.78, -0.28); root.add(bag);
    const flap = NH.Parts.box(0.36, 0.1, 0.2, NH.Parts.clay('#8A5A2E', { roughness: 0.85 }));
    flap.position.set(0, 0.9, -0.28); root.add(flap);
    const ribbon = NH.Parts.box(0.16, 0.06, 0.06, NH.Parts.clay('#F472B6', { roughness: 0.7 }));
    ribbon.position.set(0, 0.86, -0.19); root.add(ribbon);
    const ang = (i / 3) * Math.PI * 2 + 0.6;
    const hx = Math.sin(ang) * 4.2, hz = Math.cos(ang) * 4.2;
    root.position.set(hx, W.getGroundHeight(hx, hz), hz);
    (W.overworldGroup || W.scene).add(root);
    const cat = {
      idx: i, built, root, pos: { x: hx, z: hz },
      carry: [], state: 'seek', waitT: 0, active: true, moving: false,
      target: null, dest: null, bagMesh: bag, t: 0
    };
    this.cats.push(cat);
    return cat;
  },

  /* 가장 가까운 바닥 드롭 (플레이어 근처·다른 도우미가 예약한 것 제외) */
  findDrop(cat){
    const hero = NH.Hero;
    let best = null, bd = 22 * 22;
    for (const it of NH.Loot.items){
      if (it.state !== 'idle' || it.free) continue;
      if (it.claimedBy && it.claimedBy !== cat.idx) continue;
      if (hero && Math.hypot(it.pos.x - hero.pos.x, it.pos.z - hero.pos.z) < 1.9) continue;
      const dx = it.pos.x - cat.pos.x, dz = it.pos.z - cat.pos.z;
      const d = dx * dx + dz * dz;
      if (d < bd){ bd = d; best = it; }
    }
    if (best) best.claimedBy = cat.idx;
    return best;
  },

  /* 납품처·제재소·창고 중 지금 갈 곳 */
  findDest(cat){
    const W = NH.World;
    const mats = {};
    for (const c of cat.carry) if (c.key) mats[c.key] = (mats[c.key] || 0) + 1;
    const hero = NH.Hero || { pos: { x: 0, z: 0 } };
    const cands = [];
    /* 1순위: 미완성 납품처(땅 개척·건설 부지) — 필요한 종류만 */
    if (NH.Land && NH.Land.sites){
      for (const s of NH.Land.sites){
        if (s.done) continue;
        const st = NH.Land.state().spent[s.def.id] || {};
        let need = 0;
        for (const c of s.def.cost){
          if ((st[c[0]] || 0) >= c[1]) continue;
          if (mats[c[0]]) need++;
        }
        if (!need) continue;
        const f = NH.Land.front(s);
        cands.push({ kind: 'land', site: s, x: f.x, z: f.z, d: Math.hypot(f.x - cat.pos.x, f.z - cat.pos.z), pri: 0 });
      }
    }
    if (NH.Construction && NH.Construction.pads){
      for (const p of NH.Construction.pads){
        if (p.done || !p.front) continue;
        const need = p.def.cost.some(c => mats[c[0]] && (NH.Construction.delivered(p.def) < NH.Construction.total(p.def)));
        if (!need) continue;
        cands.push({ kind: 'pad', pad: p, x: p.front.x, z: p.front.z, d: Math.hypot(p.front.x - cat.pos.x, p.front.z - cat.pos.z), pri: 0 });
      }
    }
    /* 2순위: 제재소 (원목·목판이 실렸을 때) */
    if (NH.Nyang910 && NH.Nyang910.mill){
      const logs = Object.keys(mats).some(k => k.indexOf('log') === 0 || k === 'wood' || k === 'plank');
      if (logs){
        const m = NH.Nyang910.mill;
        cands.push({ kind: 'mill', x: m.padX, z: m.padZ, d: Math.hypot(m.padX - cat.pos.x, m.padZ - cat.pos.z), pri: 1 });
      }
    }
    /* 3순위: 거점 공용 창고 */
    if (NH.Workers && NH.Workers.barn){
      const b = NH.Workers.barn;
      cands.push({ kind: 'barn', x: b.x, z: b.z, d: Math.hypot(b.x - cat.pos.x, b.z - cat.pos.z), pri: 2 });
    }
    if (!cands.length) return null;
    cands.sort((a, b) => (a.pri - b.pri) || (a.d - b.d));
    /* 납품처는 너무 멀면 창고로 (동선 낭비 방지) */
    if (cands[0].pri === 0 && cands[0].d > 46 && cands.length > 1) return cands.find(c => c.pri > 0) || cands[0];
    return cands[0];
  },

  depositCat(cat){
    const dest = cat.dest;
    const list = cat.carry;
    cat.carry = [];
    let n = 0;
    if (!dest || !list.length) return 0;
    for (const it of list){
      const def = (NH.Loot && NH.Loot.defs && NH.Loot.defs[it.type]) || {};
      const key = def.mat || def.res || null;
      if (dest.kind === 'land' && key){
        let took = 0;
        const st = NH.Land.state().spent[dest.site.def.id] || {};
        const need = (dest.site.def.cost.find(c => c[0] === key) || [null, 0])[1];
        const left = Math.max(0, need - (st[key] || 0));
        if (left > 0){
          /* 필요한 수량만 넣고 바로 투입 */
          const give = Math.min(left, it.value || 1);
          NH.Progress.addMat(key, give);
          for (let i = 0; i < give; i++) if (!NH.Land.step(dest.site)) break;
          took = give;
        }
        if (it.value > took){ if (!this.toStore(key, it.value - took)) NH.Progress.addMat(key, it.value - took); }
        n += it.value;
        continue;
      }
      if (dest.kind === 'pad' && key){
        NH.Progress.addMat(key, it.value || 1);
        let guard = 0;
        while (guard++ < 40 && NH.Construction.step(dest.pad)) {}
        n += it.value;
        continue;
      }
      /* 제재소·창고: 자원·재료는 창고에, 잡템은 정산 */
      if (key){ if (!this.toStore(key, it.value || 1)) NH.Progress.addMat(key, it.value || 1); }
      else this._depositTemp({ type: it.type, value: it.value });
      n += it.value || 1;
    }
    if (n){
      /* 9-13차: 연속 납품 피드백은 0.6초에 한 번, 하나의 숫자로 합쳐 알린다 */
      this._depAcc = (this._depAcc || 0) + n;
      this._depAt = { x: cat.pos.x, z: cat.pos.z };
      if (NH.Workers) NH.Workers.updateBarnShelf();
      NH.UI.updateBag();
    }
    return n;
  },

  updateCats(dt){
    if (!this.cats.length) return;
    const W = NH.World;
    if (!W) return;
    const maxCarry = Math.max(1, this.helperCarry());
    for (const cat of this.cats){
      if (!cat.active) continue;
      cat.t += dt;
      const hero = NH.Hero;
      let moving = false;
      /* 대상 유효성 */
      if (cat.target && (cat.target.state !== 'idle' || NH.Loot.items.indexOf(cat.target) < 0)) cat.target = null;
      if (cat.state === 'wait'){
        cat.waitT -= dt;
        if (cat.waitT <= 0) cat.state = 'seek';
      }
      if (cat.state === 'seek'){
        if (!cat.target) cat.target = this.findDrop(cat);
        if (!cat.target){
          /* 실을 게 남아 있으면 납품, 아니면 제자리 대기 */
          if (cat.carry.length){ cat.state = 'deliver'; cat.dest = this.findDest(cat); }
          else if (cat.carry.length === 0){
            /* 창고 근처에서 한가롭게 */
            const b = NH.Workers && NH.Workers.barn;
            if (b && Math.hypot(b.x - cat.pos.x, b.z - cat.pos.z) > 5.5){
              cat.idle = { x: b.x + Math.cos(cat.idx * 2.1) * 3.0, z: b.z + Math.sin(cat.idx * 2.1) * 3.0 };
            }
          }
        }
      }
      /* 이동 목표 */
      let tx = null, tz = null, arrive = 1.1;
      if (cat.state === 'seek' && cat.target){
        tx = cat.target.pos.x; tz = cat.target.pos.z; arrive = 1.0;
      } else if (cat.state === 'deliver' && cat.dest){
        tx = cat.dest.x; tz = cat.dest.z; arrive = 1.8;
      } else if (cat.state === 'seek' && cat.idle){
        tx = cat.idle.x; tz = cat.idle.z; arrive = 0.9;
      }
      if (tx != null){
        const dx = tx - cat.pos.x, dz = tz - cat.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > arrive){
          const sp = Math.min(NH_DATA.HELPER913.speed * dt, Math.max(0, d - 0.02));
          let sx = dx / (d || 1) * sp, sz = dz / (d || 1) * sp;
          const cy = W.getGroundHeight(cat.pos.x, cat.pos.z);
          const ok = (px, pz) => {
            const ny = W.getGroundHeight(px, pz);
            if (Math.abs(ny - cy) > 0.35 && !W.inRamp(px, pz)) return false;
            if (W.blockedAt(px, pz, 0.42)) return false;
            /* 플레이어 동선 비방해: 주인공 바로 앞은 비켜 간다 */
            if (hero && Math.hypot(px - hero.pos.x, pz - hero.pos.z) < 1.15) return false;
            return true;
          };
          if (!ok(cat.pos.x + sx, cat.pos.z + sz)){
            if (ok(cat.pos.x + sx, cat.pos.z)) sz = 0;
            else if (ok(cat.pos.x, cat.pos.z + sz)) sx = 0;
            else { sx = 0; sz = 0; cat.stuck = (cat.stuck || 0) + dt; }
          } else cat.stuck = 0;
          if (sx || sz){
            W.resolve(cat.pos, 0.42, sx, sz);
            moving = true;
          }
          cat.root.rotation.y = Math.atan2(dx, dz);
          if (cat.stuck > 1.2){ cat.stuck = 0; cat.target = null; cat.state = 'wait'; cat.waitT = 0.8; }
        } else {
          /* 도착 → 회수 / 납품 */
          if (cat.state === 'seek' && cat.target){
            const it = cat.target;
            const idx = NH.Loot.items.indexOf(it);
            if (idx >= 0){
              const def = (NH.Loot.defs && NH.Loot.defs[it.type]) || {};
              cat.carry.push({ type: it.type, value: it.value || 1, key: def.mat || def.res || null });
              NH.Loot.remove(idx);
              const p = new THREE.Vector3(cat.pos.x, W.getGroundHeight(cat.pos.x, cat.pos.z) + 0.8, cat.pos.z);
              NH.FX.spawnSparks(p, '#FFE9B0', 3, { speed: 1.2, up: 1.6, life: 0.28 });
              this.updateCatBag(cat);
            }
            cat.target = null;
            if (cat.carry.length >= maxCarry){ cat.state = 'deliver'; cat.dest = this.findDest(cat); }
            else cat.state = 'wait', cat.waitT = 0.12;
          } else if (cat.state === 'deliver'){
            const n = this.depositCat(cat);
            cat.dest = null;
            cat.state = 'wait';
            cat.waitT = NH_DATA.HELPER913.term;
            this.updateCatBag(cat);
            if (n) NH.Util.vibrate(8);
          } else if (cat.state === 'seek' && !cat.target){
            cat.idle = null;
            cat.state = 'wait';
            cat.waitT = 0.9;
          }
        }
      } else {
        cat.state = 'wait';
        cat.waitT = Math.min(cat.waitT || 0, 1.2);
      }
      const gy = W.getGroundHeight(cat.pos.x, cat.pos.z);
      cat.root.position.set(cat.pos.x, gy, cat.pos.z);
      cat.moving = moving;
      if (cat.built && cat.built.update) cat.built.update(dt, { speedRatio: moving ? 0.8 : 0, moving });
      /* 가방 표시: 실은 양에 따라 살짝 부풀어 오름 */
      if (cat.bagMesh){
        const k = 1 + Math.min(0.42, cat.carry.length / Math.max(1, maxCarry) * 0.42);
        cat.bagMesh.scale.setScalar(k);
      }
    }
  },
  updateCatBag(cat){
    if (!cat.bagMesh) return;
    const has = cat.carry.length > 0;
    cat.bagMesh.visible = true;
    cat.bagMesh.material.color.set(has ? '#E0B25E' : NH_DATA.HELPER913.colors[Math.min(5, Math.max(0, this.st().helper - 1))]);
  },

  /* ================= 4) 분해·환원 ================= */
  /* 기초 소재 지급: 목재·광석은 자원함, 젤리는 포자 젤리 재료로 */
  addBase(mat, n){
    if (!n) return;
    if (mat === 'wood') NH.Progress.addResource('wood', n);
    else if (mat === 'ore') NH.Progress.addResource('ore', n);
    else NH.Progress.addMat('spore_jelly', n);
  },
  baseIconKey(mat){ return mat === 'wood' ? 'wood' : mat === 'ore' ? 'ore' : 'spore_jelly'; },
  baseCount(mat){ return mat === 'wood' ? (NH.Progress.state.wood || 0) : mat === 'ore' ? (NH.Progress.state.ore || 0) : (NH.Progress.matCount('spore_jelly') || 0); },
  salvagePlan(){
    const s = NH.Progress.state;
    const WP = NH_DATA.WP || NH_DATA.WEAPON;
    const keep = {};
    for (const uid of s.equipped) if (uid) keep[uid] = 1;
    /* 패밀리별 최고 DPS 1자루는 보존 */
    const best = {};
    for (const w of s.weapons){
      const d = WP.dps(w);
      if (!best[w.baseId] || d > best[w.baseId].d) best[w.baseId] = { uid: w.uid, d };
    }
    for (const k in best) keep[best[k].uid] = 1;
    const G = NH_DATA.SALVAGE913.gradeValue;
    const list = [];
    for (const w of s.weapons){
      const equipped = s.equipped.indexOf(w.uid) >= 0;
      const isBest = keep[w.uid] === 1 && !equipped;
      const value = (G[w.grade] || 60) + (w.investedGold || 0) + (w.investedBlueStones || 0) * 8;
      const mat = NH_DATA.SALVAGE913.familyMat[w.baseId] || NH_DATA.SALVAGE913.defaultMat;
      const min = Math.max(1, Math.round(value * NH_DATA.SALVAGE913.ratio[0]));
      const max = Math.max(2, Math.round(value * NH_DATA.SALVAGE913.ratio[1]));
      list.push({
        uid: w.uid, kind: 'weapon', name: WP.displayName(w), grade: w.grade, mat, min, max,
        value, ok: !equipped && !isBest,
        why: equipped ? '장착 중' : isBest ? '패밀리 최고 무기(보존)' : ''
      });
    }
    /* 가방 부산물 */
    const bagCount = {};
    for (const b of NH.Loot.bag){
      const def = NH.Loot.defs[b.type] || {};
      if (def.mat || def.res) continue;
      bagCount[b.type] = (bagCount[b.type] || 0) + (b.value || 1);
    }
    for (const t in bagCount){
      const def = NH.Loot.defs[t] || {};
      /* bagCount 는 이미 value 합계 — def.val 을 다시 곱하지 않는다 (2배 환원 방지) */
      const v = bagCount[t];
      const mat = (def.bag === 'orb' || def.bag === 'scroll') ? 'ore' : 'jelly';
      list.push({
        uid: 'bag_' + t, kind: 'bag', type: t, n: bagCount[t], name: NH.UI.itemName(t), mat,
        min: Math.max(1, Math.round(v * NH_DATA.SALVAGE913.ratio[0])),
        max: Math.max(2, Math.round(v * NH_DATA.SALVAGE913.ratio[1])),
        value: v, ok: true, why: ''
      });
    }
    return list;
  },
  salvageHTML(){
    const list = this.salvagePlan();
    const okList = list.filter(x => x.ok);
    let h = '<div class="n13-salv">';
    h += '<div class="n13-note">남는 하위 장비·중복 무기·가방 부산물을 <b>기초 소재</b>로 되돌립니다. ' +
      '투입 가치의 <b>40~60%</b>만 환원되고, 장착 무기·패밀리 최고 무기는 보존됩니다.</div>';
    if (!list.length){
      h += '<div class="n13-empty">분해할 장비·부산물이 없어요</div>';
      h += '<button class="big-btn" data-act="closeModal">닫기</button></div>';
      return h;
    }
    let sum = {};
    h += '<div class="n13-list">';
    for (const x of list){
      const label = x.kind === 'bag' ? (x.name + ' ×' + x.n) : x.name;
      h += '<div class="n13-row' + (x.ok ? '' : ' off') + '">' +
        '<div class="n13-ico">' + (x.kind === 'weapon' ? (NH.Icons && NH.Icons.action ? NH.Icons.action('trash', 18) : '') : NH.UI.itemIcon(x.type)) + '</div>' +
        '<div class="n13-mid"><b>' + label + '</b><small>' +
        (x.ok ? ('환원 ' + (NH_DATA.SALVAGE913.matName[x.mat] || x.mat) + ' ' + x.min + '~' + x.max + '개')
              : ('분해 불가 · ' + x.why)) + '</small></div>' +
        '<span class="n13-tag' + (x.ok ? ' on' : '') + '">' + (x.ok ? '가능' : '보존') + '</span></div>';
      if (x.ok){ sum[x.mat] = (sum[x.mat] || 0) + x.min; }
    }
    h += '</div>';
    const sumTxt = Object.keys(sum).map(k => (NH_DATA.SALVAGE913.matName[k] || k) + ' ' + sum[k] + '+').join(' · ');
    h += '<div class="n13-sum">환원 예상 · ' + (sumTxt || '없음') + '</div>';
    h += '<div class="n13-btns">' +
      '<button class="big-btn alt" data-act="closeModal">닫기</button>' +
      '<button class="big-btn" data-act="n13_salvage" ' + (okList.length ? '' : 'disabled') + '>분해·환원 실행 <small>' + okList.length + '건</small></button>' +
      '</div></div>';
    return h;
  },
  openSalvage(){
    if (!NH.UI) return;
    NH.UI._modalSource = 'salvage';
    NH.UI.openModal(this.salvageHTML(), '분해 · 환원');
    NH.Audio.ui();
  },
  runSalvage(){
    const list = this.salvagePlan().filter(x => x.ok);
    if (!list.length){ NH.Audio.error(); NH.UI.toast('분해할 수 있는 항목이 없어요', 'warn'); return; }
    const s = NH.Progress.state;
    const got = {};
    const done = [];
    const R = NH_DATA.SALVAGE913.ratio;
    for (const x of list){
      const r = R[0] + Math.random() * (R[1] - R[0]);
      const n = Math.max(1, Math.round(x.value * r));
      if (x.kind === 'weapon'){
        s.weapons = s.weapons.filter(w => w.uid !== x.uid);
      } else {
        /* 가방에서 해당 종류 제거 */
        for (let i = NH.Loot.bag.length - 1; i >= 0; i--){
          if (NH.Loot.bag[i].type === x.type) NH.Loot.bag.splice(i, 1);
        }
      }
      got[x.mat] = (got[x.mat] || 0) + n;
      done.push({ name: x.kind === 'bag' ? x.name + ' ×' + x.n : x.name, mat: x.mat, n });
    }
    for (const k in got) this.addBase(k, got[k]);
    try { NH.Hero.refreshWeapons(true); } catch (e){}
    NH.Audio.levelUp();
    NH.Util.vibrate(16);
    NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#FFE9B0', 18, { speed: 3.4, up: 4.2, life: 0.7 });
    NH.UI.updateBag(); NH.UI.updateAll();
    NH.Progress.save();
    /* 환원 내역 표시 */
    let h = '<div class="n13-salv"><div class="n13-done">♻️ 분해·환원 완료!</div><div class="n13-list">';
    for (const d of done){
      h += '<div class="n13-row"><div class="n13-ico">' + NH.UI.itemIcon(this.baseIconKey(d.mat)) + '</div><div class="n13-mid"><b>' +
        (NH_DATA.SALVAGE913.matName[d.mat] || d.mat) + ' +' + d.n + '</b><small>' + d.name + '</small></div></div>';
    }
    h += '</div><div class="n13-btns"><button class="big-btn" data-act="closeModal">닫기</button></div></div>';
    NH.UI._modalSource = 'salvageDone';
    NH.UI.openModal(h, '환원 내역');
    NH.UI.toast('♻️ 분해·환원 ' + done.length + '건 완료', 'gold');
  },

  /* ================= 5) 필드 보물상자 ================= */
  spawnChests(){
    const W = NH.World;
    if (!W || !NH.Props || !NH.Props.treasureChest) return;
    if (this.chests.length) return;
    const rand = W._rng(91377);
    const C = NH_DATA.CHEST913;
    const spots = [];
    const ok = (x, z) => {
      if (W.getGroundHeight(x, z) < W.beach.waterY + 0.35) return false;
      if (W.nearRoad(x, z, 1.4)) return false;
      if (W.blockedAt(x, z, 1.5)) return false;
      if (W.inGate(x, z, 1.6) > 0) return false;
      for (const s of spots) if (Math.hypot(s[0] - x, s[1] - z) < 7.5) return false;
      for (const n of W.nodes) if (Math.hypot(n.x - x, n.z - z) < 2.4) return false;
      for (const c of W.chests) if (Math.hypot(c.x - x, c.z - z) < 4.0) return false;
      if (NH.Land && NH.Land.sites) for (const s of NH.Land.sites) if (Math.hypot(s.x - x, s.z - z) < 5.0) return false;
      if (NH.Nyang910){ if (NH.Nyang910.mill && Math.hypot(NH.Nyang910.mill.x - x, NH.Nyang910.mill.z - z) < 5.5) return false; }
      return true;
    };
    /* 1) 마을 외곽 둘레 (흙길·건물 사이 여백) */
    for (let i = 0; i < 26 && spots.length < 4; i++){
      const a = (i / 26) * Math.PI * 2 + 0.22;
      const r = 19 + rand() * 8;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (ok(x, z)) spots.push([x, z, 'village']);
    }
    /* 2) 수변 (해안선 안쪽 모래·풀 경계) */
    for (let i = 0; i < 30 && spots.length < 7; i++){
      const z = -26 + i * 4.6 + (rand() - 0.5) * 2;
      const x = W.getCoastlineX(z) + 3.0 + rand() * 3.0;
      if (Math.hypot(x, z) < 12) continue;
      if (ok(x, z)) spots.push([x, z, 'shore']);
    }
    /* 3) 들판·구역 여백 + 고지대 */
    for (const zi of NH_DATA.ZONES){
      const n = zi.id >= 4 ? 2 : 1;
      for (let i = 0; i < n && spots.length < C.count; i++){
        const sp = W._zoneSpot(zi, rand, 0.5, 0.86, 2.0);
        if (sp && ok(sp.x, sp.z)) spots.push([sp.x, sp.z, zi.id >= 4 ? 'high' : 'field']);
      }
    }
    /* 4) 여전히 모자라면 들판 링으로 채움 */
    for (let i = 0; i < 40 && spots.length < C.count; i++){
      const a = rand() * Math.PI * 2, r = 30 + rand() * 26;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (W.zoneAt(x, z) > 0) continue;
      if (ok(x, z)) spots.push([x, z, 'field']);
    }

    for (let i = 0; i < spots.length; i++){
      const [x, z, kind] = spots[i];
      const gy = W.getGroundHeight(x, z);
      const g = NH.Props.treasureChest({ scale: 1.08 });
      g.position.set(x, gy, z);
      g.rotation.y = rand() * 6.28;
      /* 젤리 리본: 분홍 리본 두 갈래 + 작은 매듭 (따뜻한 목재+골드+젤리 톤) */
      const rb = NH.Parts.clay('#F472B6', { roughness: 0.72 });
      const rbd = NH.Parts.clay('#DB2777', { roughness: 0.72 });
      const ribbon = new THREE.Group();
      const l1 = NH.Parts.box(0.34, 0.07, 0.1, rb); l1.position.set(-0.19, 0.03, 0); l1.rotation.z = 0.22; ribbon.add(l1);
      const l2 = NH.Parts.box(0.34, 0.07, 0.1, rb); l2.position.set(0.19, 0.03, 0); l2.rotation.z = -0.22; ribbon.add(l2);
      const knot = NH.Parts.sph(0.07, rbd, 8); ribbon.add(knot);
      ribbon.position.set(0, 0.74, 0.42);
      g.add(ribbon);
      (W.overworldGroup || W.scene).add(g);
      const glow = NH.Parts.glowSprite('#FFE066', 1.6, 0.22);
      glow.position.set(0, 0.75, 0);
      g.add(glow);
      const data = {
        idx: i, x, z, y: gy, group: g, lid: g.userData.lid, glow, ribbon,
        opened: false, dwell: 0, respawnAt: 0, kind, sparkleT: 0
      };
      this.chests.push(data);
    }
  },

  updateChests(dt){
    const W = NH.World, h = NH.Hero;
    if (!W || !h || !this.chests.length) return;
    const C = NH_DATA.CHEST913;
    for (const c of this.chests){
      const d = Math.hypot(h.pos.x - c.x, h.pos.z - c.z);
      /* 뚜껑 애니메이션 */
      const u = c.group.userData;
      if (u.lid){
        const target = c.opened ? -1.15 : 0;
        u.lidOpen = NH.Util.damp(u.lidOpen || 0, target, 0.12, dt);
        u.lid.rotation.x = u.lidOpen;
      }
      if (c.opened){
        if (c.glow) c.glow.material.opacity = Math.max(0, (c.glow.material.opacity || 0) - dt * 0.6);
        if (NH.Game.elapsed >= c.respawnAt){
          c.opened = false;
          c.dwell = 0;
          c.group.visible = true;
          if (c.glow) c.glow.material.opacity = 0.24;
          const p = new THREE.Vector3(c.x, W.getGroundHeight(c.x, c.z) + 0.9, c.z);
          NH.FX.spawnSparks(p, '#FFE066', 5, { speed: 1.2, up: 1.8, life: 0.4 });
        }
        continue;
      }
      /* 접지 반짝임 (과하지 않게 낮은 빈도) */
      c.sparkleT += dt;
      if (c.sparkleT > 1.5 && d < 26){
        c.sparkleT = 0;
        NH.FX.spawnSparks(new THREE.Vector3(c.x + (Math.random() - 0.5) * 0.7, W.getGroundHeight(c.x, c.z) + 0.8, c.z + (Math.random() - 0.5) * 0.7), '#FFE9A8', 1, { speed: 0.5, up: 1.2, life: 0.7 });
      }
      if (c.glow) c.glow.material.opacity = 0.16 + Math.abs(Math.sin(NH.Game.elapsed * 1.8 + c.idx)) * 0.1;
      if (d < 2.7 && !h.moving && !h.dead && NH.Game.started){
        c.dwell += dt;
        if (c.dwell > C.dwell) this.openChest(c);
      } else if (d > 3.4) c.dwell = 0;
    }
  },

  openChest(c){
    const C = NH_DATA.CHEST913;
    c.opened = true;
    c.dwell = -999;
    c.respawnAt = NH.Game.elapsed + C.cd[0] + Math.random() * (C.cd[1] - C.cd[0]);
    const W = NH.World;
    const base = new THREE.Vector3(c.x, W.getGroundHeight(c.x, c.z) + 0.6, c.z);
    NH.Audio.coin(1.2);
    NH.Util.vibrate(22);
    NH.FX.spawnSparks(base.clone().setY(base.y + 0.5), '#FFD166', 12, { speed: 2.4, up: 3.2, life: 0.5 });
    NH.FX.ring(new THREE.Vector3(c.x, W.getGroundHeight(c.x, c.z) + 0.08, c.z), '#FFD166', { to: 2.6, life: 0.45, from: 0.3 });
    /* 보상 2~3종 */
    const picks = [];
    const n = 2 + (Math.random() < 0.35 ? 1 : 0);
    for (let i = 0; i < n; i++){
      const it = NH.Util.weighted(C.rolls);
      picks.push({ id: it.id, n: NH.Util.randInt(it.n[0], it.n[1]) });
    }
    const got = [];
    for (const p of picks){
      const d = p.n;
      if (p.id === 'wood'){ NH.Progress.addMat('wood', d); got.push('목재 +' + d); }
      else if (p.id === 'plank'){ NH.Progress.addMat('plank', d); got.push('목판 +' + d); }
      else if (p.id === 'jelly'){ NH.Progress.addMat('spore_jelly', d); got.push('젤리 +' + d); }
      else if (p.id === 'gold'){
        const g = Math.round(d * NH.Progress.goldMul());
        NH.Progress.addGold(g); got.push('골드 +' + g);
      } else if (p.id === 'gems'){ NH.Progress.addGems(d); got.push('보석 +' + d); }
      else if (p.id === 'sugar_star'){ this.st().quick.sugar_star += d; got.push('설탕 별사탕 +' + d); }
      else {
        const meta = NH_DATA.ITEM913_BY_ID[p.id];
        if (!meta) continue;
        if (meta.mat){ NH.Progress.addMat(meta.mat, d); }
        else { NH.Loot.bag.push({ type: p.id, value: meta.val || 1, bag: meta.bag || 'jelly' }); }
        got.push((meta.name || p.id) + ' +' + d);
      }
    }
    /* 단일 알림 */
    NH.UI.toast('🎁 보물상자 개봉! ' + got.join(' · '), 'gold');
    NH.Progress.flush('chest');
    NH.UI.updateBag(); NH.UI.updateWallet();
  },

  /* ================= 6) 오프라인 보상 ================= */
  computeOffline(s){
    const now = Date.now();
    const last = (s && s.lastSave) || now;
    let sec = Math.max(0, (now - last) / 1000);
    s.lastSave = now;
    if (!sec || sec < NH_DATA.OFFLINE913.minSec) return null;
    const mill = !!(NH.Nyang910 && NH.Nyang910.unlocked && NH.Nyang910.unlocked('mill'));
    const cap = mill ? NH_DATA.OFFLINE913.capSecMill : NH_DATA.OFFLINE913.capSec;
    const capped = Math.min(sec, cap);
    const mins = Math.floor(capped / 60);
    const hours = capped / 3600;
    const mul = NH_DATA.OFFLINE913.goldMul[0] + Math.random() * (NH_DATA.OFFLINE913.goldMul[1] - NH_DATA.OFFLINE913.goldMul[0]);
    const wood = Math.floor(NH_DATA.OFFLINE913.perHour.wood * hours);
    const gold = Math.floor(NH_DATA.OFFLINE913.perHour.gold * hours * mul);
    const pl = NH_DATA.OFFLINE913.perHour.plank;
    const plank = mill ? Math.floor((pl[0] + Math.random() * (pl[1] - pl[0])) * hours) : 0;
    return {
      mins, sec: Math.floor(sec), capped: sec > cap, capH: cap / 3600,
      wood, gold, plank, mul: +mul.toFixed(2), mill,
      at: Date.now()
    };
  },
  queueOffline(o){
    if (!o) return;
    if (!(o.wood || o.gold || o.plank)) return;
    this.offPending = o;
  },
  offlineHTML(o){
    const rows = [];
    if (o.wood) rows.push(['wood', '원목', o.wood]);
    if (o.gold) rows.push(['gold', '골드', o.gold]);
    if (o.plank) rows.push(['plank', '목판', o.plank]);
    const hh = Math.floor(o.sec / 3600), mm = Math.floor((o.sec % 3600) / 60);
    let h = '<div class="n13-off">';
    h += '<div class="n13-off-head"><span class="n13-off-ico">' + NH.UI.itemIcon('sparkle_bell') + '</span>' +
      '<div><b>자리를 비운 동안</b><small>' + (hh ? hh + '시간 ' : '') + mm + '분 · 집사들이 창고를 지켰어요</small></div></div>';
    if (o.capped) h += '<div class="n13-off-cap">최대 ' + o.capH + '시간까지만 쌓여요</div>';
    h += '<div class="n13-off-rows">';
    for (const r of rows){
      h += '<div class="n13-off-row"><span>' + NH.UI.itemIcon(r[0]) + '</span><em>' + r[1] + '</em><b>+' + NH.Util.fmt(r[2]) + '</b></div>';
    }
    h += '</div>';
    h += '<div class="n13-off-mul">보상 배율 ×' + o.mul.toFixed(2) + (o.mill ? ' · 제재소 목판 보너스' : '') + '</div>';
    h += '<button class="big-btn" data-act="n13_offline">받기</button>';
    h += '</div>';
    return h;
  },
  showOfflineIfReady(){
    if (!this.offPending || this.offShown) return false;
    if (!NH.UI || NH.UI.modalOpen || NH.UI.sheetOpen) return false;
    if (NH.Tut && NH.Tut.active) return false;
    if (NH.Gaze && NH.Gaze.active) return false;
    if (!NH.Game || !NH.Game.started) return false;
    const o = this.offPending;
    this.offShown = true;
    NH.UI._modalSource = 'offline913';
    NH.UI.openModal(this.offlineHTML(o), '오프라인 보상');
    return true;
  },
  claimOffline(){
    const o = this.offPending;
    if (!o) { NH.UI.closeModal(); return; }
    this.grantOffline(o);
    this.offPending = null;
    NH.UI.closeModal();
    NH.UI.toast('🎁 오프라인 보상 수령! 원목 +' + o.wood + ' · 골드 +' + NH.Util.fmt(o.gold) + (o.plank ? ' · 목판 +' + o.plank : ''), 'gold');
  },
  grantOffline(o){
    const s = NH.Progress.state;
    /* 가방이 가득이면 창고 우선 적재 */
    const bagFull = NH.Loot && NH.Loot.isFull();
    if (bagFull && NH.Workers){
      if (o.wood) this.toStore('wood', o.wood);
      if (o.plank) this.toStore('plank', o.plank);
    } else {
      if (o.wood) NH.Progress.addMat('wood', o.wood);
      if (o.plank) NH.Progress.addMat('plank', o.plank);
    }
    if (o.gold) NH.Progress.addGold(o.gold);
    NH.UI.updateWallet(); NH.UI.updateBag(); NH.Progress.flush('offline');
  },

  /* ================= 7) 소모품 퀵슬롯 ================= */
  buildQuick(){
    if (this.quickEl) return;
    const bar = document.createElement('div');
    bar.id = 'quickBar';
    bar.className = 'quick-bar';
    let h = '';
    for (const q of NH_DATA.QUICK913){
      h += '<button class="qslot" data-q="' + q.id + '" aria-label="' + q.name + '">' +
        '<span class="q-ico">' + NH.UI.itemIcon(q.id) + '</span>' +
        '<i class="q-cd"></i>' +
        '<b class="q-n">0</b>' +
        '<span class="q-name">' + q.name.replace('캣닢 젤리 캔디', '캔디').replace('마따따비 츄르', '츄르').replace('설탕 별사탕', '별사탕') + '</span>' +
        '</button>';
    }
    bar.innerHTML = h;
    (document.getElementById('app') || document.body).appendChild(bar);
    this.quickEl = bar;
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-q]');
      if (!b) return;
      this.useQuick(b.dataset.q);
    });
  },
  addQuick(id, n){
    const st = this.st();
    if (st.quick[id] == null) return false;
    st.quick[id] = Math.min(99, st.quick[id] + (n || 1));
    this.renderQuick();
    return true;
  },
  useQuick(id){
    const q = NH_DATA.QUICK913.find(x => x.id === id);
    const st = this.st();
    if (!q) return;
    if (NH.Tut && NH.Tut.active){ NH.UI.hint('튜토리얼이 끝나면 쓸 수 있어요', 900); return; }
    if ((st.qcd[id] || 0) > 0){
      NH.UI.hint(q.name + ' 재사용까지 ' + Math.ceil(st.qcd[id]) + '초', 900);
      NH.Audio.error();
      return;
    }
    if ((st.quick[id] || 0) <= 0){
      NH.UI.hint(q.name + '이 없어요 · 상점 [간식]에서 구매', 1200);
      NH.Audio.error();
      return;
    }
    st.quick[id]--;
    st.qcd[id] = q.cd;
    if (q.buff === 'candy' && NH.Nyang910) NH.Nyang910.addBuff('candy', q.dur);
    else if (q.buff === 'churu' && NH.Nyang910){
      NH.Nyang910.addBuff('churu', q.dur);
      const heal = Math.round(NH.Hero.maxHp * 0.3);
      NH.Hero.hp = Math.min(NH.Hero.maxHp, NH.Hero.hp + heal);
      NH.FX.floatText(NH.Hero.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '+' + heal + ' HP', 'heal', { life: 0.9 });
    } else if (q.buff === 'star') this.starT = q.dur;
    NH.Audio.buy();
    NH.Util.vibrate(14);
    NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), q.color, 8, { speed: 1.8, up: 2.4, life: 0.45 });
    NH.UI.hint(q.name + ' 사용!', 800);
    this.renderQuick();
    NH.Progress.save();
  },
  starMul(){ return this.starT > 0 ? 1.12 : 1; },
  renderQuick(){
    if (!this.quickEl) return;
    const st = this.st();
    for (const q of NH_DATA.QUICK913){
      const el = this.quickEl.querySelector('[data-q="' + q.id + '"]');
      if (!el) continue;
      const n = st.quick[q.id] || 0;
      const cd = st.qcd[q.id] || 0;
      const nb = el.querySelector('.q-n');
      if (nb) nb.textContent = n;
      const cdEl = el.querySelector('.q-cd');
      if (cdEl) cdEl.style.height = Math.min(100, (cd / q.cd) * 100) + '%';
      el.classList.toggle('empty', n <= 0);
      el.classList.toggle('cool', cd > 0);
    }
  },

  /* ================= 공통 유틸 ================= */
  /* 상황별 컨텍스트 버튼 (공격 → 대화 / 열기 / 사용 / 입장) */
  ctx: { kind: 'attack', target: null, label: '공격' },
  ctxIcons: {
    attack: '<path fill="currentColor" d="M14.4 2.4h3.2v16.2h-3.2z"/><path fill="currentColor" d="M11.2 18.4h9.6v2.6h-9.6z"/><path fill="currentColor" d="M14.7 21h2.6v5.6h-2.6z"/><circle fill="currentColor" cx="16" cy="28.2" r="1.8"/>',
    talk: '<path d="M5.4 5.6h13.2a2 2 0 012 2v6.4a2 2 0 01-2 2H11l-3.6 3v-3H5.4a2 2 0 01-2-2V7.6a2 2 0 012-2z" fill="#FFFBEB" stroke="#3D2E24" stroke-width="2" stroke-linejoin="round"/><circle cx="8.6" cy="10.8" r="1.1" fill="#3D2E24"/><circle cx="12" cy="10.8" r="1.1" fill="#3D2E24"/><circle cx="15.4" cy="10.8" r="1.1" fill="#3D2E24"/>',
    open: '<path d="M4.6 9.4h14.8v9.2a1.8 1.8 0 01-1.8 1.8H6.4a1.8 1.8 0 01-1.8-1.8z" fill="#B5793C" stroke="#3D2E24" stroke-width="2" stroke-linejoin="round"/><path d="M4.6 9.4l1.8-4.4h11.2l1.8 4.4z" fill="#D9A05B" stroke="#3D2E24" stroke-width="2" stroke-linejoin="round"/><path d="M9.4 12.6h5.2v3.4H9.4z" fill="#F5B82E" stroke="#3D2E24" stroke-width="1.8" stroke-linejoin="round"/>',
    use: '<path d="M12 3.4l2.2 4.6 5 .7-3.6 3.6.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.7l5-.7z" fill="#FFFBEB" stroke="#3D2E24" stroke-width="2" stroke-linejoin="round"/>',
    enter: '<path d="M5 21V9a7 7 0 0114 0v12" fill="none" stroke="#3D2E24" stroke-width="2.4" stroke-linejoin="round"/><path d="M8.6 21V9.6a3.4 3.4 0 016.8 0V21" fill="#A794FF" stroke="#3D2E24" stroke-width="2" stroke-linejoin="round"/>'
  },

  ctxActive(){ return this.ctx.kind !== 'attack'; },

  /* 공격 버튼은 그대로 두고, 상황 버튼(대화/열기/사용/입장)을 따로 띄운다 */
  buildCtxBtn(){
    if (this.ctxEl) return;
    const b = document.createElement('button');
    b.id = 'ctxBtn';
    b.className = 'ctx-btn hidden';
    b.setAttribute('aria-label', '확인');
    b.innerHTML = '<span class="ctx-ico"></span><b class="ctx-label">확인</b>';
    (document.getElementById('app') || document.body).appendChild(b);
    this.ctxEl = b;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      NH.Audio.resume();
      this.ctxAction();
    });
  },

  detectCtx(){
    const h = NH.Hero;
    if (!h || h.dead || !NH.Game.started) return { kind: 'attack', target: null, label: '공격' };
    /* 튜토리얼 중에는 공격 버튼 하나로 고정 (단계 안내와 섞이지 않게) */
    if (NH.Tut && NH.Tut.active) return { kind: 'attack', target: null, label: '공격' };
    /* 적이 가까우면 무조건 공격 */
    const enemy = NH.Enemies && NH.Enemies.nearest ? NH.Enemies.nearest(h.pos, 5.2) : null;
    if (enemy) return { kind: 'attack', target: null, label: '공격' };
    const near = (x, z, r) => Math.hypot(h.pos.x - x, h.pos.z - z) <= r;
    /* 보물상자 */
    if (this.chests){
      let best = null, bd = 3.0;
      for (const c of this.chests){
        if (c.opened) continue;
        const d = Math.hypot(c.x - h.pos.x, c.z - h.pos.z);
        if (d < bd){ bd = d; best = c; }
      }
      if (best) return { kind: 'open', target: best, label: '열기' };
    }
    /* NPC */
    if (NH.World.npcs){
      for (const n of NH.World.npcs){
        if (!n.pos) continue;
        if (near(n.pos.x, n.pos.z, 2.5)) return { kind: 'talk', target: n, label: '대화' };
      }
    }
    /* 거점 건물 발판(비표시) — 제작·상점·건설·펫·훈련·현상·물약 */
    if (NH.World.hubPads){
      for (const hp of NH.World.hubPads) if (near(hp.x, hp.z, 2.3)) return { kind: 'use', target: hp, label: '사용' };
    }
    /* 미니게임 스테이션 */
    if (NH.Nyang910){
      const b = NH.Nyang910.bell, p = NH.Nyang910.paw;
      if (b && !b.active && near(b.x, b.z, 2.8)) return { kind: 'use', target: { kind: 'bell' }, label: '시작' };
      if (p && !p.active && near(p.x, p.z, 2.6)) return { kind: 'use', target: { kind: 'paw' }, label: '시작' };
    }
    /* 신단 */
    if (NH.World.shrines){
      for (const s of NH.World.shrines) if (near(s.x, s.z, 2.6)) return { kind: 'use', target: { kind: 'shrine', s }, label: '사용' };
    }
    /* 제재소 발판 */
    if (NH.Nyang910 && NH.Nyang910.mill && near(NH.Nyang910.mill.padX, NH.Nyang910.mill.padZ, 2.4)){
      return { kind: 'use', target: { kind: 'mill' }, label: '사용' };
    }
    /* 11차 C: 시설 — 지나가면 자동으로 열리지 않고, 가까울 때만 「확인」 버튼 */
    if (NH.P934 && NH.P934.nearStation){
      const st = NH.P934.nearStation(NH.Hero);
      if (st) return st;
    }
    /* 포탈·던전 입구 */
    if (NH.World.town && NH.World.town.portal && near(NH.World.town.portal.x, NH.World.town.portal.z, 2.4)){
      return { kind: 'enter', target: { kind: 'portal' }, label: '입장' };
    }
    return { kind: 'attack', target: null, label: '공격' };
  },

  ctxUpdate(){
    this.buildCtxBtn();
    const btn = this.ctxEl;
    if (!btn) return;
    const c = this.detectCtx();
    const changed = c.kind !== this.ctx.kind || c.label !== this.ctx.label;
    this.ctx = c;
    const on = c.kind !== 'attack' && !(NH.UI && (NH.UI.modalOpen || NH.UI.sheetOpen || NH.UI.worldMapOpen));
    btn.classList.toggle('hidden', !on);
    if (!on || !changed) return;
    const ico = btn.querySelector('.ctx-ico');
    const lab = btn.querySelector('.ctx-label');
    if (ico) ico.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (this.ctxIcons[c.kind] || this.ctxIcons.use) + '</svg>';
    if (lab) lab.textContent = c.label;
    btn.className = 'ctx-btn ctx-' + c.kind;
    btn.setAttribute('aria-label', c.label);
  },

  ctxAction(){
    const c = this.ctx;
    const target = c.target;
    if (c.kind === 'talk' && target){
      const k = target.kind;
      if (k === 'merchant'){ NH.UI.showMerchant('sell'); NH.Audio.ui(); }
      else if (k === 'smith'){ NH.UI.showForge(); NH.Audio.ui(); }
      else if (k === 'alchemist'){ NH.UI.showConverter(); NH.Audio.ui(); }
      else { NH.UI.hint((target.name || '냥이 주민') + ' · 오늘도 수고했어요!', 1400); NH.Audio.ui(); }
      NH.Util.vibrate(10);
      return;
    }
    if (c.kind === 'open' && target){ this.openChest(target); return; }
    if (c.kind === 'enter'){ if (NH.Dungeon && NH.Dungeon.enter) NH.Dungeon.enter(); else NH.UI.hint('지금은 입장할 수 없어요', 1000); return; }
    if (c.kind === 'use' && target){
      const k = target.kind;
      if (k === 'bell'){ NH.Nyang910.startBell(); return; }
      if (k === 'paw'){ NH.Nyang910.startPaw(); return; }
      if (k === 'mill'){ NH.UI._modalSource = 'mill'; NH.Nyang910.openMill(); return; }
      if (k === 'shrine'){ NH.UI.hint('신단 가까이 서 있으면 축복이 깃들어요', 1200); NH.Audio.ui(); return; }
      if (k === 'station' && target.fn){ target.fn(); return; }
      if (target.action){ NH.UI.openHub(target.action); return; }
    }
  },

  /* 연속 납품 피드백 0.6초 간격 */
  fxGate(){
    const now = NH.Game ? NH.Game.elapsed : 0;
    if (now - this._fxT >= 0.6){ this._fxT = now; return true; }
    return false;
  },
  refreshPanels(){
    try { if (NH.UI && NH.UI.sheetOpen) NH.UI.renderPanel(); } catch (e){}
  },

  /* 가방 배지 85% 경고 톤 / 100% 표시 */
  decorateBag(){
    const chip = document.getElementById('bagChip');
    if (!chip) return;
    const p = this.bagPct();
    chip.classList.toggle('warn85', p >= NH_DATA.BAG913.warnAt && p < 1);
    chip.classList.toggle('full100', p >= 1);
  },

  /* 도우미 상태 칩 (실을 게 있을 때만) */
  updateHelperChip(){
    const total = this.cats.reduce((a, c) => a + (c.active ? c.carry.length : 0), 0);
    if (!this.helperChip){
      if (!this.helperCats()) return;
      const d = document.createElement('div');
      d.id = 'helperChip';
      d.className = 'helper-chip';
      d.innerHTML = '<span class="hc-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12.6c2.6 0 4.8 2 4.8 4.2 0 1.5-1.2 2.4-2.7 2.4-.9 0-1.4-.3-2.1-.3s-1.2.3-2.1.3c-1.5 0-2.7-.9-2.7-2.4 0-2.2 2.2-4.2 4.8-4.2z" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7.1" cy="8.6" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/><circle cx="10.7" cy="6.4" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/><circle cx="13.9" cy="6.4" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/><circle cx="17.2" cy="8.8" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/></svg></span>' +
        '<span class="hc-txt">집사</span><b id="helperN">0</b>';
      (document.getElementById('app') || document.body).appendChild(d);
      this.helperChip = d;
    }
    const chip = this.helperChip;
    chip.classList.toggle('hidden', total <= 0);
    const b = chip.querySelector('#helperN');
    if (b) b.textContent = this.helperCats() + '마리 · ' + total;
  },

  /* ================= 초기화 / 프레임 ================= */
  init(){
    if (!NH.Progress || !NH.Progress.state) return;
    this.st();
    this.temp = (this.st().temp || []).map(t => ({ type: t.type, value: t.value || 1, at: NH.Game ? NH.Game.elapsed : 0, key: null, bag: null }));
    try { this.spawnChests(); } catch (e){ console.warn('chest913', e); }
    try { this.syncCats(); } catch (e){ console.warn('helper913', e); }
    try { this.buildQuick(); this.renderQuick(); } catch (e){ console.warn('quick913', e); }
    this._ready = true;
  },

  tickUi(dt){
    const st = this.st();
    for (const q of NH_DATA.QUICK913){
      if (st.qcd[q.id] > 0) st.qcd[q.id] = Math.max(0, st.qcd[q.id] - dt);
    }
    if (this.starT > 0) this.starT = Math.max(0, this.starT - dt);
    /* DOM 갱신은 0.12초 간격으로 묶어 60FPS 유지 */
    this._uiT = (this._uiT || 0) + dt;
    if (this._uiT > 0.12){
      this._uiT = 0;
      this.decorateBag();
      this.renderQuick();
      this.updateHelperChip();
      this._ctxT = (this._ctxT || 0) + 0.12;
      if (this._ctxT > 0.2){ this._ctxT = 0; try { this.ctxUpdate(); } catch (e){} }
    }
    /* 튜토리얼/모달 중에는 안내 창이 겹치지 않게 */
    const modalOn = !!(NH.UI && (NH.UI.modalOpen || NH.UI.sheetOpen));
    document.body.classList.toggle('nh-modal-on', modalOn);
    document.body.classList.toggle('nh-tut-on', !!(NH.Tut && NH.Tut.active));
  },

  update(dt){
    if (!this._ready) return;
    this.tickUi(dt);
    /* 도우미는 AUTO ON/OFF와 무관하게 독립 운행 */
    this.updateCats(dt);
    this.updateChests(dt);
    /* 도우미 납품 합산 알림 (0.6초 간격 · 단일) */
    if (this._depAcc && this.fxGate()){
      const at = this._depAt || { x: NH.Hero.pos.x, z: NH.Hero.pos.z };
      const gy = NH.World ? NH.World.getGroundHeight(at.x, at.z) : 0;
      NH.FX.floatText(new THREE.Vector3(at.x, gy + 1.2, at.z), '집사 납품 +' + this._depAcc, 'gain', { life: 0.6 });
      this._depAcc = 0;
    }
    this._flushTemp(false);
    /* 거점(창고) 앞이면 임시 적재 즉시 수령 */
    const b = NH.Workers && NH.Workers.barn;
    if (b && this.temp.length && NH.Hero && Math.hypot(NH.Hero.pos.x - b.x, NH.Hero.pos.z - b.z) < 3.0) this._flushTemp(true);
    this.showOfflineIfReady();
  },

  /* 모달·시트 액션 */
  onAct(act, b){
    if (act === 'n13_salvage'){ this.runSalvage(); return true; }
    if (act === 'n13_salvageOpen'){ this.openSalvage(); return true; }
    if (act === 'n13_bagup'){ this.upgradeBag(); if (NH.UI.sheetOpen) NH.UI.renderPanel(); return true; }
    if (act === 'n13_storeup'){ this.upgradeStore(); if (NH.UI.sheetOpen) NH.UI.renderPanel(); return true; }
    if (act === 'n13_helperup'){ this.upgradeHelper(); if (NH.UI.sheetOpen) NH.UI.renderPanel(); return true; }
    if (act === 'n13_offline'){ this.claimOffline(); return true; }
    if (act === 'n13_storeOpen'){ NH.UI.showBarn(); return true; }
    return false;
  },

  /* 9-13차 전용 컬러 SVG (시스템 이모지 금지) */
  ico(kind){
    const K = 'stroke="#3D2E24" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const W = (inner) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
    if (kind === 'bag') return W('<path d="M6.6 8.6h10.8a2.4 2.4 0 012.4 2.4v7.4a2.4 2.4 0 01-2.4 2.4H6.6a2.4 2.4 0 01-2.4-2.4V11a2.4 2.4 0 012.4-2.4z" fill="#C97B3F" '+K+'/><path d="M8.4 9V7.4a3.6 3.6 0 017.2 0V9" fill="none" '+K+'/><path d="M6 13.2h12v2.2H6z" fill="#FFE2A8" '+K+'/>');
    if (kind === 'barn') return W('<path d="M4 10.4l8-5 8 5v9.2a1.6 1.6 0 01-1.6 1.6H5.6a1.6 1.6 0 01-1.6-1.6z" fill="#D9A05B" '+K+'/><path d="M4 10.4l8-5 8 5z" fill="#B5793C" '+K+'/><path d="M9.4 21v-6.2h5.2V21" fill="#7D4E24" '+K+'/><path d="M9.4 17.4h5.2" stroke="#FFE2A8" stroke-width="1.6"/>');
    if (kind === 'paw') return W('<path d="M12 12.4c2.5 0 4.6 1.9 4.6 4 0 1.4-1.1 2.3-2.6 2.3-.9 0-1.4-.3-2-.3s-1.1.3-2 .3c-1.5 0-2.6-.9-2.6-2.3 0-2.1 2.1-4 4.6-4z" fill="#F8B4A6" '+K+'/><circle cx="7.2" cy="8.7" r="1.5" fill="#F8B4A6" '+K+'/><circle cx="10.7" cy="6.5" r="1.5" fill="#F8B4A6" '+K+'/><circle cx="13.9" cy="6.5" r="1.5" fill="#F8B4A6" '+K+'/><circle cx="17.1" cy="8.9" r="1.5" fill="#F8B4A6" '+K+'/>');
    return W('<circle cx="12" cy="12" r="8" fill="#FDE68A" '+K+'/>');
  },

  /* 빌드 패널 카드 (가방/창고/도우미) */
  buildHTML(){
    const st = this.st();
    const s = NH.Progress.state;
    let h = '<div class="sec-title">가방 · 거점 창고</div>';
    /* 가방 */
    const bc = this.bagNextCost();
    h += '<div class="bcard"><div class="bhead"><div class="bico">' + this.ico('bag') + '</div>' +
      '<div class="bname"><b>플레이어 가방 <span class="now">' + this.bagCap() + '칸</span></b>' +
      '<small>장비·핵심 열쇠·우표는 별도 슬롯 · 85%부터 경고, 100%는 임시 적재</small>' +
      '<div class="pips">' + Array.from({ length: NH_DATA.BAG913.maxLv }).map((_, i) => '<i class="' + (i < st.bagLv ? 'on' : '') + '"></i>').join('') + '</div></div></div>' +
      (bc
        ? '<div class="cost"><span class="' + (s.gold >= bc.gold ? 'ok' : 'no') + '">🪙 ' + NH.Util.fmt(bc.gold) + '</span>' +
          '<span class="' + (s.wood >= bc.wood ? 'ok' : 'no') + '">목재 ' + bc.wood + '</span>' +
          '<span class="' + (NH.Progress.matCount('plank') >= bc.plank ? 'ok' : 'no') + '">목판 ' + bc.plank + '</span></div>' +
          '<button class="big-btn alt" data-act="n13_bagup">가방 확장 (+50칸 → ' + (this.bagCap() + 50) + ')</button>'
        : '<div class="note" style="margin:8px 0 0">최대 250칸 달성 ✓</div>') +
      '</div>';
    /* 창고 */
    const sc = this.storeUpCost();
    h += '<div class="bcard"><div class="bhead"><div class="bico">' + this.ico('barn') + '</div>' +
      '<div class="bname"><b>거점 공용 창고 <span class="now">' + this.storeTotal() + ' / ' + this.storeCap() + '</span></b>' +
      '<small>도우미·일꾼이 모은 자원 적재 · 가득 차면 임시 적재에서 대기</small>' +
      '<div class="pips">' + Array.from({ length: NH_DATA.STORE913.maxLv }).map((_, i) => '<i class="' + (i < ((s.barn && s.barn.lv) || 1) ? 'on' : '') + '"></i>').join('') + '</div></div></div>' +
      (sc
        ? '<div class="cost"><span class="' + (s.wood >= sc.wood ? 'ok' : 'no') + '">목재 ' + sc.wood + '</span>' +
          '<span class="' + (NH.Progress.matCount('plank') >= sc.plank ? 'ok' : 'no') + '">목판 ' + sc.plank + '</span></div>' +
          '<button class="big-btn alt" data-act="n13_storeup">창고 확장 (+150칸 → ' + (this.storeCap() + 150) + ')</button>'
        : '<div class="note" style="margin:8px 0 0">최대 ' + this.storeCap() + '칸 달성 ✓</div>') +
      '</div>';
    /* 도우미 */
    const nx = this.helperNext();
    h += '<div class="sec-title">고양이 집사 도우미</div>';
    h += '<div class="bcard"><div class="bhead"><div class="bico">' + this.ico('paw') + '</div>' +
      '<div class="bname"><b>도우미 <span class="now">' + this.helperCats() + '마리 · 운반 ' + (this.helperCats() ? this.helperCarry() : 0) + '개</span></b>' +
      '<small>바닥 드롭 회수 → 납품처 · 제재소 · 창고 순으로 운반 (AUTO와 별개로 항상 운행)</small></div></div>';
    if (nx){
      h += '<div class="cost">' + Object.keys(nx.cost).map(k =>
        '<span class="' + (((k === 'plank' || k === 'iron_ingot') ? NH.Progress.matCount(k) : (s[k] || 0)) >= nx.cost[k] ? 'ok' : 'no') + '">' +
        (k === 'plank' ? '목판' : k === 'iron_ingot' ? '강철 괴' : k === 'wood' ? '목재' : k) + ' ' + nx.cost[k] + '</span>').join('') + '</div>' +
        '<button class="big-btn alt" data-act="n13_helperup">' + nx.name + ' 해금 <small>' + nx.effect + '</small></button>';
    } else {
      h += '<div class="note" style="margin:8px 0 0">최대 단계 달성 ✓ 3마리 · 운반 25개</div>';
    }
    h += '</div>';
    return h;
  },

  /* 상점(간식) 안내: 구매 → 퀵슬롯 충전 */
  quickHTML(){
    const st = this.st();
    let h = '<div class="note">구매한 간식은 <b>퀵슬롯</b>에 쌓이고, 눌러서 즉시 사용합니다 (쿨 6~10초).</div>';
    h += '<div class="n13-qrow">';
    for (const q of NH_DATA.QUICK913){
      h += '<div class="n13-qcard"><span>' + NH.UI.itemIcon(q.id) + '</span><b>' + q.name + '</b><small>보유 ' +
        (st.quick[q.id] || 0) + ' · 쿨 ' + q.cd + '초</small></div>';
    }
    h += '</div>';
    return h;
  }
};

/* ---------------- 9-13차 CSS 보조 클래스용 스타일 주입은 v29.css ---------------- */
