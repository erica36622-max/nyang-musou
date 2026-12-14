/* ============================================================
 * 냥이 무쌍 · 9-10차 시스템
 *  1) 점증 비용 · 순차 해금 사다리 (나무토막 50 → 목판 10/20/35/50/65)
 *     · 목재 제재소 3D 건물 + 발판 + 가공 UI (나무토막 5 → 목판 1, 확장 시 9 → 2)
 *  2) 필드 미니게임 2종
 *     · 냥이 방울 리듬 두드리기 (20초 · 표적 8 · 반짝이 방울 2~3 + 골드 · 쿨 15초)
 *     · 숨은 냥이 발자국 따라가기 (30초 · 6스텝 · 냥이 우표 1~2 + 간식 1 · 쿨 15초)
 *  3) 신규 상점 아이템 5종(골드) + 특별 교환
 *  4) 연출: 골골 펄스 · 수염 센서 · 햇살 림라이트 · 소품 접촉 탄성
 * ============================================================ */
window.NH = window.NH || {};

NH.Nyang910 = {
  mill: null, millPad: null, bell: null, paw: null,
  props: [], hud: null, rim: null,
  _swingT: 0, _purr: 0, _purrT: 0, _lastAtk: 0, _lastDash: 0,
  _sunT: 0, _saved: false,

  /* ================= 상태 ================= */
  st(){
    const s = NH.Progress.state;
    if (!s.n10 || typeof s.n10 !== 'object') s.n10 = {};
    const n = s.n10;
    if (typeof n.sparkle !== 'number') n.sparkle = 0;
    if (typeof n.stamp !== 'number') n.stamp = 0;
    if (!n.steps || typeof n.steps !== 'object') n.steps = {};
    if (!n.buffs || typeof n.buffs !== 'object') n.buffs = { candy: 0, churu: 0, bait: 0 };
    if (!n.mg || typeof n.mg !== 'object') n.mg = { bellCd: 0, pawCd: 0, bellBest: 0, pawBest: 0, plays: 0 };
    return n;
  },
  unlocked(id){
    if (id === 'mill' && this.st().steps.mill) return true;
    return !!this.st().steps[id];
  },
  stage(){ let k = 0; for (const s of NH_DATA.UNLOCK_STEPS) if (this.unlocked(s.id)) k = Math.max(k, s.stage); return k; },

  /* ================= 원목(나무토막) · 목판 ================= */
  LOG_ORDER: ['wood', 'log_palm', 'log_cherry', 'log_willow', 'log_fossil', 'log_flame', 'log_frost', 'log_star'],
  logCount(){
    let n = 0;
    for (const k of this.LOG_ORDER) n += NH.Progress.matCount(k) || 0;
    return n;
  },
  takeLogs(n){
    let need = n;
    for (const k of this.LOG_ORDER){
      if (need <= 0) break;
      const have = NH.Progress.matCount(k) || 0;
      if (have <= 0) continue;
      const take = Math.min(have, need);
      NH.Progress.takeMat(k, take);
      need -= take;
    }
    return need === 0;
  },
  plank(){ return NH.Progress.matCount('plank') || 0; },
  resName(k){
    return k === 'log' ? '나무토막' : k === 'plank' ? '목판' : k === 'wood' ? '목재' : k === 'ore' ? '광석'
      : k === 'gold' ? '골드' : k === 'gem' ? '보석' : (NH.UI && NH.UI.itemName ? NH.UI.itemName(k) : k);
  },
  have(k){
    if (k === 'log') return this.logCount();
    if (k === 'plank') return this.plank();
    if (k === 'gold') return NH.Progress.state.gold || 0;
    if (k === 'gems') return NH.Progress.state.gems || 0;
    return NH.Progress.matCount(k) || 0;
  },

  /* ================= 순차 해금 ================= */
  step(id){ return NH_DATA.UNLOCK_STEPS.find(s => s.id === id) || null; },
  nextStep(){
    for (const s of NH_DATA.UNLOCK_STEPS) if (!this.unlocked(s.id)) return s;
    return null;
  },
  check(step){
    const lacks = [];
    const preOk = (step.pre || []).every(p => this.unlocked(p));
    for (const k in step.cost){
      const need = step.cost[k], have = this.have(k);
      if (have < need) lacks.push({ k, need, have, short: need - have });
    }
    return { ok: preOk && lacks.length === 0, preOk, lacks };
  },
  costText(step){
    return Object.keys(step.cost).map(k => this.resName(k) + ' ' + NH.Util.fmt(step.cost[k])).join(' · ');
  },
  unlock(id){
    const step = this.step(id);
    if (!step || this.unlocked(id)) return false;
    const c = this.check(step);
    if (!c.preOk){
      NH.Audio.error();
      NH.UI.toast('선행 해금이 필요합니다: ' + (step.pre || []).map(p => (this.step(p) || {}).name).join(' → '), 'warn');
      return false;
    }
    if (!c.ok){
      NH.Audio.error();
      NH.UI.toast('재료 부족 · ' + c.lacks.map(l => this.resName(l.k) + ' ' + l.short + '개 부족').join(' · '), 'warn');
      return false;
    }
    for (const k in step.cost){
      if (k === 'log') this.takeLogs(step.cost[k]);
      else if (k === 'gold') NH.Progress.state.gold -= step.cost[k];
      else if (k === 'gem') NH.Progress.state.gems -= step.cost[k];
      else NH.Progress.takeMat(k, step.cost[k]);
    }
    this.st().steps[id] = true;
    NH.Progress.save();
    NH.Audio.levelUp();
    NH.World.shake(0.2);
    if (id === 'mill') this.spawnMill();
    if (id === 'saw2' && this.mill) this.refreshMillVisual();
    const p = new THREE.Vector3(NH.Hero.pos.x, NH.Hero.pos.y + 1.2, NH.Hero.pos.z);
    NH.FX.ring(new THREE.Vector3(p.x, (NH.Hero.pos.y || 0) + 0.1, p.z), step.color, { to: 6, life: 0.8, from: 0.3 });
    NH.FX.spawnSparks(p, step.color, 24, { speed: 4, up: 5, life: 0.8 });
    NH.UI.toast('🔓 ' + step.name + ' 해금! ' + step.effect, 'gold');
    NH.UI.updateAll();
    this.refreshShop();
    return true;
  },

  ladderHTML(){
    const list = NH_DATA.UNLOCK_STEPS;
    let h = '<div class="sec-title">순차 해금 · 점증 비용 (나무토막 → 목판)</div>';
    h += '<div class="note" style="margin-bottom:6px">나무토막 ' + NH.Util.fmt(this.logCount()) + '개 · 목판 ' + NH.Util.fmt(this.plank()) +
      '개 보유 · ' + (this.unlocked('mill') ? '제재소에서 나무토막 5개 → 목판 1개' : '먼저 제재소(나무토막 50)를 세우세요') + '</div>';
    for (const s of list){
      const done = this.unlocked(s.id);
      const c = this.check(s);
      const preNames = (s.pre || []).map(p => (this.step(p) || {}).name).join(' · ');
      h += '<div class="bcard" style="' + (done ? 'opacity:.72' : '') + '"><div class="bhead"><div class="bico">' +
        (done ? '✓' : s.stage) + '</div><div class="bname"><b>' + s.name + ' <span class="now">' + s.stage + '단계</span></b>' +
        '<small>' + s.effect + '</small></div></div>';
      if (done){
        h += '<div class="note" style="margin:6px 0 0">해금 완료 ✓</div>';
      } else {
        h += '<div class="cost">' + Object.keys(s.cost).map(k =>
          '<span class="' + (this.have(k) >= s.cost[k] ? 'ok' : 'no') + '">' + this.resName(k) + ' ' + NH.Util.fmt(s.cost[k]) + '</span>').join('') + '</div>';
        if (preNames) h += '<div class="note" style="margin:2px 0 0">선행: ' + preNames + (c.preOk ? ' ✓' : ' (미해금)') + '</div>';
        if (!c.ok) h += '<div class="note" style="margin:2px 0 0;color:#9F1239">' +
          (c.preOk ? c.lacks.map(l => this.resName(l.k) + ' ' + l.short + '개 부족').join(' · ') : '선행 해금이 먼저 필요합니다') + '</div>';
        h += '<button class="big-btn ' + (c.ok ? 'alt' : '') + '" data-act="n10_unlock" data-id="' + s.id + '" ' + (c.ok ? '' : 'disabled') + '>' +
          '해금하기 <small>' + this.costText(s) + '</small></button>';
      }
      h += '</div>';
    }
    return h;
  },

  /* ================= 제재소 ================= */
  millSpot(){
    const W = NH.World;
    /* 마을 동쪽 외곽 — 광장·거점·길·부지와 겹치지 않는 자리 */
    const cands = [[21, 14], [20, 17], [23, 10], [18, 20], [26, 6]];
    for (const [x, z] of cands){
      const p = W._freeSpot(x, z, 2.6, 10);
      if (!p) continue;
      if (W.nearRoad(p.x, p.z, 3.2)) continue;
      if (W.zoneAt(p.x, p.z) !== -1) continue;
      if (W.getGroundHeight(p.x, p.z) < W.beach.waterY + 0.4) continue;
      return p;
    }
    return W._freeSpot(21, 15, 2.6, 12);
  },

  spawnMill(){
    if (this.mill) return this.mill;
    const W = NH.World;
    const p = this.millSpot();
    const gy = W.getGroundHeight(p.x, p.z);
    const g = NH.Props910.mill(this.unlocked('saw2') ? 2 : 1);
    g.position.set(p.x, gy, p.z);
    g.scale.setScalar(1.55);
    const rot = Math.atan2(-p.x, -p.z);
    g.rotation.y = rot;
    (W.overworldGroup || W.scene).add(g);
    /* 발판: 건물 앞 마을 쪽 */
    const fx = p.x + Math.sin(rot) * 2.7, fz = p.z + Math.cos(rot) * 2.7;
    const pad = NH.Props910.millPad();
    pad.position.set(fx, W.getGroundHeight(fx, fz) + 0.02, fz);
    (W.overworldGroup || W.scene).add(pad);
    this.mill = { x: p.x, z: p.z, y: gy, group: g, pad, padX: fx, padZ: fz, rot };
    /* 건물 충돌체 */
    const obs = { type: 'circle', x: p.x, z: p.z, r: 2.6 };
    if (!W.obstacles.some(o => Math.abs(o.x - p.x) < 0.01 && Math.abs(o.z - p.z) < 0.01)) W.obstacles.push(obs);
    this.mill.obstacle = obs;
    return this.mill;
  },

  refreshMillVisual(){
    if (!this.mill) return;
    const W = NH.World;
    const old = this.mill.group;
    const g = NH.Props910.mill(this.unlocked('saw2') ? 2 : 1);
    g.position.copy(old.position); g.rotation.copy(old.rotation); g.scale.copy(old.scale);
    (W.overworldGroup || W.scene).add(g);
    (W.overworldGroup || W.scene).remove(old);
    this.mill.group = g;
  },

  millHTML(){
    const s = this.st();
    const logs = this.logCount(), planks = this.plank();
    const two = this.unlocked('saw2');
    const per = two ? NH_DATA.MILL.logsPerPlank2 : NH_DATA.MILL.logsPerPlank;
    const out = two ? NH_DATA.MILL.planksPer2 : 1;
    const maxN = Math.floor(logs / per) * out;
    let h = '<h2>목재 제재소</h2><p>나무토막을 목판으로 제재합니다. 목판은 다음 단계 건물·시설·강화의 핵심 재료입니다.</p>';
    h += '<div class="cost" style="margin-bottom:8px"><span class="' + (logs > 0 ? 'ok' : 'no') + '">나무토막 ' + NH.Util.fmt(logs) + '개</span>' +
      '<span class="' + (planks > 0 ? 'ok' : 'no') + '">목판 ' + NH.Util.fmt(planks) + '개</span></div>';
    h += '<div class="bcard"><div class="bhead"><div class="bico">' + (NH.UI.itemIcon ? NH.UI.itemIcon('plank') : '') + '</div>' +
      '<div class="bname"><b>목판 제재</b><small>나무토막 ' + per + '개 → 목판 ' + out + '장' + (two ? ' (제재대 확장)' : '') + '</small></div></div>';
    h += '<div style="display:flex;gap:6px;margin-top:6px">' +
      '<button class="big-btn alt" style="flex:1" data-act="n10_mill" data-n="1">1회<small>' + per + '개</small></button>' +
      '<button class="big-btn alt" style="flex:1" data-act="n10_mill" data-n="5">5회<small>' + (per * 5) + '개</small></button>' +
      '<button class="big-btn" style="flex:1" data-act="n10_mill" data-n="max">최대<small>' + (maxN ? maxN + '장' : '불가') + '</small></button>' +
      '</div>';
    if (logs < per) h += '<div class="note" style="color:#9F1239;margin-top:6px">나무토막이 ' + (per - logs) + '개 부족합니다 · 필드에서 나무를 벌목하세요</div>';
    else h += '<div class="note" style="margin-top:6px">보유 나무토막으로 목판 ' + maxN + '장까지 제작할 수 있습니다.</div>';
    h += '</div>';
    /* 다음 해금 안내 */
    const nxt = this.nextStep();
    if (nxt){
      const c = this.check(nxt);
      h += '<div class="bcard" style="margin-top:8px"><div class="bhead"><div class="bico">' + nxt.stage + '</div><div class="bname"><b>다음 해금 · ' + nxt.name + '</b>' +
        '<small>' + nxt.effect + '</small></div></div><div class="cost">' +
        Object.keys(nxt.cost).map(k => '<span class="' + (this.have(k) >= nxt.cost[k] ? 'ok' : 'no') + '">' + this.resName(k) + ' ' + NH.Util.fmt(nxt.cost[k]) + '</span>').join('') + '</div>' +
        (c.ok ? '<button class="big-btn alt" data-act="n10_unlock" data-id="' + nxt.id + '">해금하기</button>'
              : '<div class="note" style="color:#9F1239;margin:6px 0 0">' + (c.preOk ? c.lacks.map(l => this.resName(l.k) + ' ' + l.short + '개 부족').join(' · ') : '선행 해금 필요') + '</div>') +
        '</div>';
    }
    h += '<div style="margin-top:10px">' + this.ladderHTML() + '</div>';
    h += '<button class="big-btn" data-act="closeModal" style="margin-top:8px">닫기</button>';
    return h;
  },

  openMill(){
    NH.Audio.ui();
    NH.UI.openModal(this.millHTML(), '목재 제재소');
  },
  refreshShop(){
    try { if (NH.UI && NH.UI.modalOpen && NH.UI._modalSource === 'mill') NH.UI.openModal(this.millHTML(), '목재 제재소'); } catch (e){}
  },
  craft(n){
    const two = this.unlocked('saw2');
    const per = two ? NH_DATA.MILL.logsPerPlank2 : NH_DATA.MILL.logsPerPlank;
    const outU = two ? NH_DATA.MILL.planksPer2 : 1;
    const logs = this.logCount();
    const maxUnits = Math.floor(logs / per);
    const units = n === 'max' ? maxUnits : Math.max(1, n | 0);
    if (units < 1){
      NH.Audio.error();
      NH.UI.toast('나무토막이 ' + (per - logs) + '개 부족합니다 (나무토막 ' + per + '개 필요)', 'warn');
      NH.UI.openModal(this.millHTML(), '목재 제재소');
      return;
    }
    const use = units * per;
    if (logs < use){
      NH.Audio.error();
      NH.UI.toast('나무토막이 ' + (use - logs) + '개 부족합니다 (' + use + '개 필요)', 'warn');
      NH.UI.openModal(this.millHTML(), '목재 제재소');
      return;
    }
    this.takeLogs(use);
    const got = units * outU;
    NH.Progress.addMat('plank', got);
    NH.Audio.buy();
    NH.FX.floatText(new THREE.Vector3(NH.Hero.pos.x, (NH.Hero.pos.y || 0) + 2.2, NH.Hero.pos.z), '목판 +' + got, 'gold', { life: 0.9 });
    NH.UI.toast('🪵 나무토막 ' + use + '개 → 목판 ' + got + '장 제재 완료', 'good');
    NH.UI.updateAll(); NH.Progress.save();
    NH.UI.openModal(this.millHTML(), '목재 제재소');
  },

  /* ================= 신규 상점 아이템 5종 ================= */
  buffLeft(k){ return Math.max(0, (this.st().buffs[k] || 0)); },
  buffActive(k){ return this.buffLeft(k) > 0.01; },
  addBuff(k, sec){ this.st().buffs[k] = Math.max(this.st().buffs[k] || 0, 0) + sec; },
  shopHTML(){
    const s = this.st();
    let h = '<div class="note">골드로 사는 냥이 간식·수집 재화 · 캔디·츄리는 <b>퀵슬롯</b>에 충전되어 눌러서 사용해요.</div>';
    h += '<div class="cost" style="margin-bottom:8px"><span class="ok">🪙 ' + NH.Util.fmt(NH.Progress.state.gold) + '</span>' +
      '<span>반짝이 방울 ' + NH.Util.fmt(s.sparkle) + '</span><span>냥이 우표 ' + NH.Util.fmt(s.stamp) + '</span></div>';
    for (const it of NH_DATA.SHOP910){
      const have = NH.Progress.state.gold >= it.price;
      const active = it.kind === 'buff' || it.kind === 'bait' ? this.buffLeft(it.kind === 'bait' ? 'bait' : (it.id === 'catnip_candy' ? 'candy' : 'churu')) : 0;
      h += '<div class="row"><div class="ico">' + (NH.UI.itemIcon ? NH.UI.itemIcon(it.icon) : '') + '</div>' +
        '<div class="mid"><b>' + it.name + (active > 0 ? ' <span class="now">' + Math.ceil(active) + '초</span>' : '') + '</b>' +
        '<small>' + it.desc + '</small></div>' +
        '<button class="buy ' + (have ? 'can' : 'cant') + '" data-act="n10_buy" data-id="' + it.id + '"' + (have ? '' : ' disabled') + '>' +
          (NH.UI.itemIcon ? '<i class="n11-price-ico">' + NH.UI.itemIcon('gold') + '</i>' : '') + NH.Util.fmt(it.price) + '</button></div>';
    }
    h += '<div class="note" style="margin-top:6px">꾹 누르면 설명이 보여요 · 부족 시 골드를 모아 오세요</div>';
    return h;
  },
  buyShop(id){
    const it = NH_DATA.SHOP910.find(x => x.id === id);
    if (!it) return false;
    const gold = NH.Progress.state.gold || 0;
    if (gold < it.price){
      NH.Audio.error();
      NH.UI.toast('골드가 ' + NH.Util.fmt(it.price - gold) + ' 부족합니다 (필요 ' + NH.Util.fmt(it.price) + ')', 'warn');
      return false;
    }
    NH.Progress.state.gold -= it.price;
    const s = this.st();
    /* 9-13차: 간식 2종은 퀵슬롯에 충전 (눌러서 즉시 사용 · 쿨 6~10초) */
    if (it.id === 'catnip_candy' || it.id === 'matatabi_churu'){
      if (NH.P913 && NH.P913.addQuick) NH.P913.addQuick(it.id, 1);
      NH.Audio.buy();
      NH.UI.toast(it.name + ' +1 → 퀵슬롯에 충전했어요', 'good');
      NH.UI.updateAll(); NH.Progress.save();
      this.refreshShop();
      return true;
    }
    if (it.id === 'feather_bait') this.addBuff('bait', it.dur);
    else if (it.cur === 'sparkle'){ s.sparkle += (it.n || 1); }
    else if (it.cur === 'stamp'){ s.stamp += (it.n || 1); }
    NH.Audio.buy();
    NH.UI.toast(it.name + ' 구매! ' + it.desc, 'good');
    NH.UI.updateAll(); NH.Progress.save();
    if (NH.UI.modalOpen && NH.UI._modalSource === 'shop910') NH.UI.openModal(this.shopHTML(), '냥이 간식 상점');
    return true;
  },

  /* ================= 목판 비용 연동 (다른 콘텐츠) ================= */
  plankForEnhance(targetLv){ return targetLv >= 5 ? 2 : 0; },
  plankForDye(){ return 2; },
  plankForEgg(grade){ return (grade === 'EPIC' || grade === 'LEGENDARY') ? 3 : 0; },
  gateBonus(){ return this.unlocked('gate2') ? 1.2 : 1; },

  /* ================= 월드 배치 ================= */
  init(){
    const W = NH.World;
    this.props = [];
    this._swingT = 0;
    /* 해금된 경우 제재소 복원 */
    if (this.unlocked('mill')) this.spawnMill();
    this.spawnDecor();
    this.spawnVillageDetail();
    this.spawnFieldClusters();
    this.spawnBeachDetail();
    this.spawnTreatPockets();
    this.spawnStations();
    this.spawnRoofDetail();
    /* 9-10차: 바닥 링 정리 + 따뜻한 톤 조율 */
    this.declutterGround();
    this.tonePass();
    this.buildHud();
    this.ensureRim();
    /* 저장되지 않은 첫 프레임 상태 정리 */
    this.st();
  },

  _add(group, x, z, yOff, rotY){
    const W = NH.World;
    const y = W.getGroundHeight(x, z) + (yOff || 0);
    group.position.set(x, y, z);
    if (rotY != null) group.rotation.y = rotY;
    (W.overworldGroup || W.scene).add(group);
    this.props.push(group);
    return group;
  },

  spawnDecor(){
    const W = NH.World;
    const rand = W._rng(91055);
    const near = (x, z, r) => this.props.some(p => Math.hypot(p.position.x - x, p.position.z - z) < (r || 3));
    const ok = (x, z, r) => {
      if (W.zoneAt(x, z) === 0 && Math.hypot(x, z) < 18) return false;
      if (W.getGroundHeight(x, z) < W.beach.waterY + 0.35) return false;
      if (W.nearRoad(x, z, 2.2)) return false;
      if (W.blockedAt(x, z, 1.2)) return false;
      if (W.inGate(x, z, 1.5) > 0) return false;
      for (const zi of NH_DATA.ZONES) if (Math.hypot(zi.boss.x - x, zi.boss.z - z) < 6) return false;
      for (const n of W.nodes) if (Math.hypot(n.x - x, n.z - z) < 2.0) return false;
      for (const c of W.chests) if (Math.hypot(c.x - x, c.z - z) < 2.0) return false;
      for (const s of (W.shrines || [])) if (Math.hypot(s.x - x, s.z - z) < 3.4) return false;
      for (const p of (W.pads || [])) if (Math.hypot(p.x - x, p.z - z) < 2.6) return false;
      if (near(x, z, r || 3.2)) return false;
      return true;
    };

    /* --- 마을·들판 생활 소품 --- */
    const spots1 = [
      ['gacha', 14.5, 6.5], ['stall', 9.0, 16.8], ['sign', -17.5, 11.0], ['sign', 16.2, -12.6],
      ['crates', 18.0, 8.2], ['crates', -18.5, -8.0], ['lantern', 6.4, 12.2], ['lantern', -9.4, 15.0],
      ['banner', 11.6, -6.2], ['banner', -13.6, 6.6], ['pinwheel', 3.2, 17.6], ['pinwheel', -6.2, -16.4],
      ['flag', 13.2, 12.4], ['flag', -15.2, -13.2], ['kiln', 20.6, 16.4]
    ];
    for (const [kind, x, z] of spots1){
      const p = W._freeSpot(x, z, 1.8, 10);
      if (!ok(p.x, p.z, 2.6)) continue;
      let g = null;
      if (kind === 'gacha') g = NH.Props910.gachaMachine();
      else if (kind === 'stall') g = NH.Props910.snackStall();
      else if (kind === 'sign') g = NH.Props910.signpost('#FF8FAB');
      else if (kind === 'crates') g = NH.Props910.fishCrates();
      else if (kind === 'lantern') g = NH.Props910.campLantern();
      else if (kind === 'banner') g = NH.Props910.bannerStake('#FF5D8F');
      else if (kind === 'pinwheel') g = NH.Props910.pinwheel();
      else if (kind === 'flag') g = NH.Props910.flagPoint('#FFD166');
      else if (kind === 'kiln') g = NH.Props910.charcoalKiln();
      if (!g) continue;
      this._tagInteract(kind, g);
      this._add(g, p.x, p.z, 0, rand() * 6.28);
    }

    /* --- 발바닥 디딤돌: 마을 길목 --- */
    const pawLine = [[4.4, 4.2], [5.6, 6.4], [6.6, 8.8], [-4.2, 7.4], [-5.6, 9.6], [-7.0, 11.8]];
    for (const [x, z] of pawLine){
      const g = NH.Props910.pawStep('#F3E3C8', 0.34);
      this._add(g, x + (rand() - 0.5) * 0.3, z + (rand() - 0.5) * 0.3, 0.06, rand() * 6.28);
    }

    /* --- 구역별 소품 --- */
    const zoneSpots = {
      1: [['mush', 3], ['moss', 2], ['banner', 2], ['pin', 2], ['shell', 1]],
      2: [['mush', 4], ['moss', 3], ['lantern', 2], ['banner', 2], ['flag', 2]],
      3: [['moss', 4], ['crates', 2], ['lantern', 2], ['flag', 2], ['pin', 1]],
      4: [['moss', 3], ['kiln', 2], ['banner', 3], ['flag', 2], ['mush', 2]],
      5: [['moss', 3], ['lantern', 3], ['banner', 2], ['flag', 2], ['mush', 1]],
      6: [['moss', 3], ['lantern', 3], ['flag', 3], ['banner', 2], ['mush', 2]]
    };
    for (const zi of NH_DATA.ZONES){
      const spec = zoneSpots[zi.id] || [];
      for (const [kind, n] of spec){
        for (let i = 0; i < n; i++){
          const sp = W._zoneSpot(zi, rand, 0.24, 0.88, 2.0);
          if (!sp || !ok(sp.x, sp.z, 3.0)) continue;
          let g = null;
          if (kind === 'mush') g = NH.Props910.mushroomCluster(zi.id >= 4 ? ['#F472B6', '#A78BFA', '#38BDF8'] : ['#EF4444', '#A78BFA', '#FBBF24']);
          else if (kind === 'moss') g = NH.Props910.mossyRock(0.8 + rand() * 0.5);
          else if (kind === 'lantern') g = NH.Props910.campLantern();
          else if (kind === 'banner') g = NH.Props910.bannerStake(zi.gateColor || zi.color);
          else if (kind === 'pin') g = NH.Props910.pinwheel([zi.color, zi.gateColor || '#FFD166', '#FFFBEB', '#FF8FAB']);
          else if (kind === 'flag') g = NH.Props910.flagPoint(zi.gateColor || zi.color);
          else if (kind === 'crates') g = NH.Props910.fishCrates();
          else if (kind === 'kiln') g = NH.Props910.charcoalKiln();
          else if (kind === 'shell') g = NH.Props910.shellPocket('shells');
          if (!g) continue;
          this._tagInteract(kind === 'pin' ? 'pinwheel' : kind, g);
          this._add(g, sp.x, sp.z, 0, rand() * 6.28);
        }
      }
    }

    /* --- 해변 조개·소라·불가사리·모래성 포켓 --- */
    for (let i = 0; i < 14; i++){
      const z = -30 + i * 6.2 + (rand() - 0.5) * 3;
      const cx = W.getCoastlineX(z);
      const x = cx + 0.9 + rand() * 2.6;
      if (Math.hypot(x, z) < 8) continue;
      if (near(x, z, 2.4)) continue;
      const kind = i % 4 === 3 ? 'castle' : 'shells';
      const g = NH.Props910.shellPocket(kind);
      this._tagInteract('shell', g);
      this._add(g, x, z, 0, rand() * 6.28);
    }

    /* --- 암석 단차: 구역 경사면의 바위 지대 --- */
    for (const zi of NH_DATA.ZONES){
      if (zi.id === 5) continue;
      for (let i = 0; i < 4; i++){
        const sp = W._zoneSpot(zi, rand, 0.42, 0.86, 2.2);
        if (!sp || !ok(sp.x, sp.z, 3.4)) continue;
        const g = NH.Props910.rockLedge(2.4 + rand() * 1.6, 0.5 + rand() * 0.3, zi.id >= 3 ? '#6E7480' : '#8B93A7');
        this._add(g, sp.x, sp.z, -0.1, rand() * 6.28);
      }
    }
  },

  /* ================= 들판·마을 외곽 여백 보강 ================= */
  _decorOk(x, z, pad){
    const W = NH.World;
    const p = pad == null ? 1.4 : pad;
    if (W.getGroundHeight(x, z) < W.beach.waterY + 0.3) return false;
    if (W.nearRoad(x, z, 1.6)) return false;
    if (W.blockedAt(x, z, p)) return false;
    if (W.inGate(x, z, 1.2) > 0) return false;
    if (W.spawnBlocked(x, z)) return false;
    for (const n of W.nodes) if (Math.hypot(n.x - x, n.z - z) < 1.7) return false;
    for (const c of W.chests) if (Math.hypot(c.x - x, c.z - z) < 1.7) return false;
    for (const s of (W.shrines || [])) if (Math.hypot(s.x - x, s.z - z) < 2.8) return false;
    for (const pd of (W.pads || [])) if (Math.hypot(pd.x - x, pd.z - z) < 2.2) return false;
    if (NH.Land && NH.Land.sites){ for (const s of NH.Land.sites) if (Math.hypot(s.x - x, s.z - z) < 4.6) return false; }
    if (this.mill && Math.hypot(this.mill.x - x, this.mill.z - z) < 5.2) return false;
    if (this.bell && Math.hypot(this.bell.x - x, this.bell.z - z) < 6.0) return false;
    if (this.paw && Math.hypot(this.paw.x - x, this.paw.z - z) < 4.0) return false;
    if (W.npcs){ for (const np of W.npcs) if (np.pos && Math.hypot(np.pos.x - x, np.pos.z - z) < 1.8) return false; }
    if (this.props.some(g => Math.hypot(g.position.x - x, g.position.z - z) < 1.5)) return false;
    return true;
  },

  _shadowOff(g){
    g.traverse(o => { if (o.isMesh) o.castShadow = false; });
    return g;
  },

  spawnVillageDetail(){
    const W = NH.World;
    const rand = W._rng(91023);
    /* 거점·거리 주변: 벤치 · 화분 · 랜턴 · 소품 묶음 */
    const near = [[-8.4, -6.2, 'bench'], [-13.6, -6.4, 'pot'], [8.6, -6.6, 'bench'], [13.6, -6.2, 'pot'],
      [4.6, 11.4, 'pot'], [-4.8, 11.8, 'bench'], [9.8, 1.4, 'lantern'], [-9.6, 1.2, 'lantern'],
      [1.8, -12.2, 'banner'], [-2.2, -12.6, 'flag'], [14.2, 13.2, 'crates'], [-15.0, 12.8, 'crates'],
      [6.6, 6.8, 'pot'], [-6.4, 7.2, 'pot']];
    for (const [x, z, kind] of near){
      if (!this._decorOk(x, z, 1.5)) continue;
      let g = null;
      if (kind === 'bench') g = NH.Props910.bench();
      else if (kind === 'pot') g = NH.Props910.flowerPot(rand() < 0.5 ? '#F472B6' : '#FBBF24');
      else if (kind === 'lantern') g = NH.Props910.campLantern();
      else if (kind === 'banner') g = NH.Props910.bannerStake('#FF5D8F');
      else if (kind === 'flag') g = NH.Props910.flagPoint('#FFD166');
      else if (kind === 'crates') g = NH.Props910.fishCrates();
      if (!g) continue;
      if (kind === 'bench'){ g.userData = { hint: '냥이 벤치 · 잠시 앉아 쉬어 가세요', warm: true }; }
      else if (kind === 'pot'){ g.userData = { hint: '화분 · 꽃이 피었어요' }; }
      else this._tagInteract(kind, g);
      g.rotation.y = Math.atan2(-x, -z) + (rand() - 0.5) * 0.8;
      this._add(this._shadowOff(g), x, z, 0);
    }
    /* 길 갓길: 이정표 · 방울 말뚝 */
    const shoulders = [[3.6, -20.2, 'sign'], [-3.8, -22.4, 'sign'], [16.4, 4.2, 'sign'], [-18.4, -4.6, 'sign'],
      [10.2, 18.6, 'bell'], [-12.6, 16.2, 'bell']];
    for (const [x, z, kind] of shoulders){
      if (!this._decorOk(x, z, 1.2)) continue;
      const g = kind === 'sign' ? NH.Props910.signpost('#FF8FAB') : NH.Props910.bannerStake('#FFB703');
      this._tagInteract(kind === 'sign' ? 'sign' : 'banner', g);
      g.rotation.y = Math.atan2(-x, -z);
      this._add(this._shadowOff(g), x, z, 0);
    }
    /* 발바닥 자국(큰 육구 + 작은 젤리 3개) 리듬 배치 */
    const lines = [[[2.6, 20.4], [4.0, 18.4], [5.6, 16.6], [7.4, 15.2]],
      [[-5.2, 20.0], [-6.8, 18.2], [-8.2, 16.4]],
      [[19.0, 9.0], [20.4, 7.4], [21.8, 5.8]],
      [[-20.4, 2.4], [-19.0, 0.8], [-17.6, -0.8]]];
    for (const line of lines){
      for (let i = 0; i < line.length; i++){
        const [x, z] = line[i];
        if (!this._decorOk(x, z, 0.5)) continue;
        const g = NH.Props910.pawStep(i % 2 ? '#F3E3C8' : '#FFD9E0', 0.36);
        g.rotation.y = Math.atan2(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]);
        this._add(this._shadowOff(g), x + (rand() - 0.5) * 0.4, z + (rand() - 0.5) * 0.4, 0.05);
      }
    }
    /* 작은 돌멩이 리듬 */
    for (let i = 0; i < 16; i++){
      const a = rand() * Math.PI * 2, r = 6.4 + rand() * 12.0;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (!this._decorOk(x, z, 0.4)) continue;
      const g = NH.Props.pebbles ? NH.Props.pebbles(2, 0.6, { center: { x, z }, colors: ['#C9C4B6', '#B7AE9C'], yFn: (px, pz) => NH.World.getGroundHeight(px, pz) }) : null;
      if (g){ this._shadowOff(g); this._add(g, x, z, 0.02); }
    }
  },

  spawnFieldClusters(){
    const W = NH.World;
    const rand = W._rng(91041);
    const GEMS = ['#EF4444', '#3B82F6', '#10B981', '#F472B6'];
    /* 들판·외곽·구역 여백: 수풀·바위·버섯·4색 광맥 2~4개 엇갈림 군집 */
    const anchors = [];
    /* 마을 외곽 둘레 */
    for (let i = 0; i < 14; i++){
      const a = (i / 14) * Math.PI * 2 + 0.3;
      anchors.push({ x: Math.sin(a) * (26 + rand() * 12), z: Math.cos(a) * (26 + rand() * 12), kind: null });
    }
    /* 구역 안쪽 여백 */
    for (const zi of NH_DATA.ZONES){
      for (let i = 0; i < 3; i++){
        const sp = W._zoneSpot(zi, rand, 0.34, 0.9, 2.2);
        if (sp) anchors.push({ x: sp.x, z: sp.z, kind: zi.id });
      }
    }
    for (let ai = 0; ai < anchors.length; ai++){
      const a = anchors[ai];
      const n = 2 + Math.floor(rand() * 3);
      for (let i = 0; i < n; i++){
        const ox = a.x + (rand() - 0.5) * 4.4, oz = a.z + (rand() - 0.5) * 4.4;
        if (!this._decorOk(ox, oz, 1.3)) continue;
        if (this.props.some(g => Math.hypot(g.position.x - ox, g.position.z - oz) < 2.1)) continue;
        const pick = (i + ai) % 4;
        let g = null;
        if (pick === 0) g = NH.Props910.bushClump(a.kind >= 4 ? ['#3F8F5B', '#4FA96B', '#2F7A4B'] : null);
        else if (pick === 1) g = NH.Props910.mossyRock(0.62 + rand() * 0.45);
        else if (pick === 2) g = NH.Props910.mushroomCluster(a.kind >= 4 ? ['#F472B6', '#A78BFA', '#38BDF8'] : null);
        else g = NH.Props910.gemVein(GEMS[Math.floor(rand() * 4)]);
        if (!g) continue;
        if (pick === 0) g.userData = { hint: '수풀 덤불 · 바스락', pick: null };
        else if (pick === 2) this._tagInteract('mush', g);
        else if (pick === 1) this._tagInteract('moss', g);
        else { g.userData = { hint: '보석 광맥 · 반짝인다', pick: 'gem_sapphire' }; }
        g.rotation.y = rand() * 6.28;
        this._add(this._shadowOff(g), ox, oz, -0.02);
      }
      /* 가끔 외곽 큰 바위 하나 */
      if (ai % 5 === 2 && this._decorOk(a.x + 3, a.z + 2, 1.8)){
        const rk = NH.Props.boulder ? NH.Props.boulder(Math.floor(rand() * 3)) : NH.Props910.mossyRock(1.2);
        rk.rotation.y = rand() * 6.28;
        this._add(this._shadowOff(rk), a.x + 3, a.z + 2, -0.1);
      }
    }
  },

  spawnBeachDetail(){
    const W = NH.World;
    const rand = W._rng(91063);
    /* 해변·무인도·수변: 부표 · 양동이 · 조개 · 깃발 */
    for (let i = 0; i < 10; i++){
      const z = -34 + i * 9.6 + (rand() - 0.5) * 4;
      const cx = W.getCoastlineX(z);
      const x = cx + 0.6 + rand() * 3.0;
      if (Math.hypot(x, z) < 9) continue;
      if (!this._decorOk(x, z, 0.9)) continue;
      const kind = i % 3;
      let g = null;
      if (kind === 0) g = NH.Props910.bucket();
      else if (kind === 1) g = NH.Props910.flagPoint('#38BDF8');
      else g = NH.Props910.shellPocket('shells');
      if (!g) continue;
      g.rotation.y = rand() * 6.28;
      this._add(this._shadowOff(g), x, z, 0.02);
    }
    /* 수면 부표 (물 위 · bob 연출) */
    for (let i = 0; i < 6; i++){
      const z = -40 + i * 13 + (rand() - 0.5) * 5;
      const cx = W.getCoastlineX(z);
      const x = cx - (2.0 + rand() * 2.4);
      const g = NH.Props910.buoy();
      g.position.set(x, W.beach.waterY + 0.02, z);
      g.userData = { bob: 0.08 + rand() * 0.05, ph: rand() * 6.28, baseY: W.beach.waterY + 0.02 };
      this._shadowOff(g);
      (W.overworldGroup || W.scene).add(g);
      this.props.push(g);
    }
    /* 무인도 소품 */
    const I = W.island;
    for (let i = 0; i < 4; i++){
      const a = rand() * Math.PI * 2, rr = 1.2 + rand() * (I.r - 2.4);
      const x = I.x + Math.cos(a) * rr, z = I.z + Math.sin(a) * rr;
      if (!this._decorOk(x, z, 0.8)) continue;
      const g = i % 2 ? NH.Props910.shellPocket('castle') : NH.Props910.bucket();
      if (i % 2) this._tagInteract('shell', g); else g.userData = { hint: '양동이 · 모래놀이' };
      g.rotation.y = rand() * 6.28;
      this._add(this._shadowOff(g), x, z, 0.02);
    }
  },

  spawnRoofDetail(){
    const W = NH.World;
    /* 마을 건물 지붕 위 고양이 실루엣 + 굴뚝 몽글 연기 */
    const roofs = [];
    if (W.buildings){
      for (const id in W.buildings){
        const b = W.buildings[id];
        if (b && b.x != null) roofs.push({ x: b.x, z: b.z, y: W.getGroundHeight(b.x, b.z) + 4.05, s: (b.scale || 1) });
      }
    }
    roofs.push({ x: -11, z: -9, y: W.getGroundHeight(-11, -9) + 3.5, s: 1 });   /* 상점·창고 지붕 */
    roofs.push({ x: 13, z: 3, y: W.getGroundHeight(13, 3) + 3.7, s: 1 });       /* 가공 공장 */
    if (this.mill) roofs.push({ x: this.mill.x, z: this.mill.z, y: this.mill.y + 4.35, s: 1.55 });
    let n = 0;
    for (const r of roofs){
      if (n >= 4) break;
      const cat = NH.Props910.roofCat(n % 2 ? '#4B5563' : '#5B3A15');
      cat.scale.setScalar(r.s * 0.9);
      cat.position.set(r.x + 0.9, r.y, r.z + 0.4);
      cat.rotation.y = Math.random() * 6.28;
      (W.overworldGroup || W.scene).add(cat);
      this.props.push(cat);
      /* 굴뚝 연기: 둥근 카툰 몽글 */
      const smokeGrp = new THREE.Group();
      for (let i = 0; i < 3; i++){
        const p = NH.Parts.sph(0.22 + i * 0.05, NH.Parts.clay('#F8FAFC', { transparent: true, opacity: 0.34 - i * 0.07 }), 8);
        p.position.set(i * 0.06, i * 0.26, 0);
        p.userData.noOutline = true;
        smokeGrp.add(p);
      }
      smokeGrp.position.set(r.x - 0.9, r.y + 0.3, r.z - 0.2);
      smokeGrp.userData = { smoke: true };
      (W.overworldGroup || W.scene).add(smokeGrp);
      this.props.push(smokeGrp);
      n++;
    }
  },

  spawnTreatPockets(){
    const W = NH.World;
    /* 캣닢·츄르 포켓: 은은한 반짝임 입자 */
    const spots = [[-6.0, 14.2, '#A3E635'], [7.2, 13.8, '#F97316'], [-15.2, 7.8, '#A3E635'], [15.4, -3.4, '#F97316']];
    for (const [x, z, c] of spots){
      if (!this._decorOk(x, z, 0.8)) continue;
      const g = new THREE.Group();
      const bush = NH.Props910.bushClump(c === '#A3E635' ? ['#65A30D', '#84CC16', '#4D7C0F'] : ['#C2410C', '#F97316', '#9A3412'], 2);
      bush.scale.setScalar(0.72); g.add(bush);
      const glow = NH.Parts.glowSprite(c, 1.5, 0.3);
      glow.position.y = 0.4; g.add(glow);
      g.userData = { glow, shimmer: c };
      this._add(this._shadowOff(g), x, z, 0.02);
    }
  },

  /* ================= 바닥 링·발광 정리 & 톤 조율 ================= */
  declutterGround(){
    const W = NH.World;
    const keep = new Set();
    const add = g => { if (g) keep.add(g); };
    (W.hubPads || []).forEach(p => add(p.group));
    (W.shrines || []).forEach(s => add(s.group));
    (W.pads || []).forEach(p => add(p.group));
    (W.teleports || []).forEach(t => add(t.group));
    if (W.statue) add(W.statue);
    if (W.converter) add(W.converter);
    if (W.buildPadMesh) add(W.buildPadMesh);
    if (W.deliveryRing) add(W.deliveryRing);
    if (this.mill){ add(this.mill.pad); add(this.mill.group); }
    if (this.bell){ add(this.bell.ring); add(this.bell.sign); }
    if (this.paw){ add(this.paw.start); }
    if (W.town){
      ['portal', 'delivery', 'converter', 'pad'].forEach(k => { if (W.town[k] && W.town[k].group) add(W.town[k].group); });
    }
    const inKeep = o => { let p = o; while (p){ if (keep.has(p)) return true; p = p.parent; } return false; };
    const root = W.overworldGroup || W.scene;
    let hidden = 0;
    root.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      if (o.userData && (o.userData.isOutline || o.userData.keepRing)) return;
      if (o.geometry.type !== 'RingGeometry') return;
      if (Math.abs(o.rotation.x) < 0.9) return;       /* 지면에 눕힌 링만 */
      if (inKeep(o)) return;
      o.visible = false; hidden++;
    });
    this._hiddenRings = hidden;
    return hidden;
  },

  tonePass(){
    /* 11차 배치 A (?v=32): ACES + 웜 3점 조명·파스텔 카툰 레이어가 톤을 전담한다.
       구 9-10차 '어둡게 조이기' 패스는 끄고 재질 손상(투명도 0.5 강제)도 막는다. */
    if (NH.V32) return this._toneDim || 0;
    const W = NH.World;
    const root = W.overworldGroup || W.scene;
    let dim = 0;
    root.traverse(o => {
      if (o.isSprite && o.material){
        if (!o.userData || !o.userData.keepGlow){
          o.material.opacity = Math.min(o.material.opacity == null ? 0.3 : o.material.opacity, 0.3);
        }
        return;
      }
      if (!o.isMesh || !o.material) return;
      if (o.userData && o.userData.keepGlow) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats){
        if (!m) continue;
        if (m.wireframe) o.visible = false;
        if (m.emissive && m.emissiveIntensity > 0.5){ m.emissiveIntensity = 0.5; dim++; }
        if (m.isMeshBasicMaterial && m.transparent && m.opacity > 0.5 && m.blending === THREE.NormalBlending){
          m.opacity = 0.5; dim++;
        }
      }
    });
    /* 따뜻한 크림·목재 톤으로 빛 온도 조율 */
    if (W.hemi){
      W.hemi.color.set('#ffeedd');
      W.hemi.groundColor.set('#6f9a6f');
      W.hemi.intensity = Math.max(W.hemi.intensity, 0.30);
    }
    if (W.sun){
      W.sun.color.set('#fff4dc');
      W.sun.intensity = Math.min(W.sun.intensity, 0.68);
    }
    /* 핵심 거점 발판만 남기되 톤을 차분하게 (과한 발광·링 대비 완화) */
    (W.hubPads || []).forEach(hp => {
      if (!hp || !hp.group) return;
      hp.group.traverse(o => {
        if (o.isSprite && o.material) o.material.opacity = Math.min(o.material.opacity == null ? 0.16 : o.material.opacity, 0.16);
        else if (o.isMesh && o.material && o.material.transparent && o.material.opacity > 0.2) o.material.opacity *= 0.55;
      });
    });
    this._toneDim = dim;
    return dim;
  },

  /* ================= 소품 상호작용 ================= */
  /* 소품에 붙일 상호작용 정보 (힌트 · 반응 · 보상) */
  _tagInteract(kind, g){
    const u = g.userData || (g.userData = {});
    if (kind === 'gacha'){ u.hint = '냥이 뽑기 머신 · 잠시 서면 무기 소환'; u.open = 'gacha'; }
    else if (kind === 'stall'){ u.hint = '간식 가판대 · 잠시 서면 냥이 간식 상점'; u.open = 'shop910'; }
    else if (kind === 'sign'){ u.hint = '고양이 이정표 · 4방향을 가리킨다'; u.sign = true; }
    else if (kind === 'lantern'){ u.hint = '캠프 랜턴 · 따뜻한 기운이 돈다'; u.warm = true; }
    else if (kind === 'kiln'){ u.hint = '숯가마 · 쉬어 가면 체력이 회복돼요'; u.warm = true; }
    else if (kind === 'banner'){ u.hint = '고양이 깃발 말뚝 · 바람에 펄럭'; u.sign = true; }
    else if (kind === 'flag'){ u.hint = '작은 깃발 포인트'; u.sign = true; }
    else if (kind === 'mush'){ u.hint = '버섯 군락 · 툭 치면 흔들린다'; u.pick = 'spore_cap'; }
    else if (kind === 'moss'){ u.hint = '이끼 바위 · 툭 치면 흔들린다'; u.pick = 'stone'; }
    else if (kind === 'shell'){ u.hint = '조개·소라 포켓 · 툭 치면 조개가 나온다'; u.pick = 'shell'; }
    else if (kind === 'crates'){ u.hint = '생선 상자 · 상점에서 정산하세요'; u.sign = true; }
    else if (kind === 'pinwheel'){ u.hint = '바람개비 · 사르르 돈다'; u.spin = true; }
    return g;
  },
  /* 근접 상호작용: 힌트/반응/열기 + 휴식 회복 */
  updateInteract(dt, t){
    const h = NH.Hero;
    if (!h || h.dead || NH.Input.locked) return;
    const st = this.st();
    this._iT = (this._iT || 0) + dt;
    if (this._iT < 0.14) return;
    const tick = this._iT;
    this._iT = 0;
    let best = null, bd = 3.0;
    for (const g of this.props){
      const u = g.userData; if (!u) continue;
      const d = Math.hypot(g.position.x - h.pos.x, g.position.z - h.pos.z);
      /* 휴식 피드백: 랜턴·숯가마 근처 */
      if (u.warm && d < 3.4){
        if (h.hp < h.maxHp){
          h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.012 * tick);
          if (Math.random() < 0.25) NH.FX.spawnSparks(new THREE.Vector3(g.position.x + (Math.random() - 0.5), g.position.y + 1.1, g.position.z + (Math.random() - 0.5)), '#FFB703', 1, { speed: 0.5, up: 1.4, life: 0.8 });
        }
        if (d < 2.4 && !this._warmHintT){ this._warmHintT = 4; NH.UI.hint('따뜻한 자리 · 잠시 쉬면 체력이 차요', 1400); }
      }
      if (u.spin) u.spinK = Math.min(1, (u.spinK || 0) + 0.04);
      if (u.hint && d < bd){ bd = d; best = g; }
    }
    if (this._warmHintT > 0) this._warmHintT -= tick;
    if (!best) return;
    const u = best.userData;
    const now = NH.Game.elapsed;
    /* 힌트는 1.6초에 한 번만 · 가장 가까운 1개만 */
    if (u.hint && (!u.hintAt || now - u.hintAt > 1.6)){
      u.hintAt = now;
      NH.UI.hint(u.hint, 900);
    }
    /* 가판대·뽑기 머신: 잠시 서면 상점 */
    if (u.open && !h.moving && bd < 2.2 && NH.Game.elapsed > (NH.UI.sheetCooldown || 0)){
      this._openDwell = (this._openDwell || 0) + tick;
      if (this._openDwell > 0.6){
        this._openDwell = 0;
        if (u.open === 'gacha'){
          NH.UI.shopTab = 'gacha';
          NH.UI.openSheet('shop');
        } else {
          NH.UI._modalSource = 'shop910';
          NH.UI.openModal(this.shopHTML(), '냥이 간식 상점');
        }
      }
    } else if (!u.open) this._openDwell = 0;
  },

  /* 공격 스윙: 주변 소품 탄성·빛·소소한 재료 */
  trySwingProps(){
    const h = NH.Hero;
    if (!h) return;
    let best = null, bd = 2.9;
    for (const g of this.props){
      const u = g.userData; if (!u) continue;
      const d = Math.hypot(g.position.x - h.pos.x, g.position.z - h.pos.z);
      if (d < bd && (u.pick || u.sign)){ bd = d; best = g; }
    }
    if (!best) return;
    const u = best.userData;
    u.wob = 1;
    const gp = best.position.clone(); gp.y += 0.7;
    NH.FX.spawnSparks(gp, u.pick === 'spore_cap' ? '#A78BFA' : u.pick === 'shell' ? '#FBCFE8' : '#FFE9A8', 7, { speed: 2.2, up: 2.6, life: 0.4 });
    NH.Audio.swing(1.1);
    if (u.pick){
      const now = NH.Game.elapsed;
      if (!u.pickAt || now - u.pickAt > 12){
        u.pickAt = now;
        NH.Loot._add(u.pick, gp, 1);
        NH.FX.floatText(gp, '+1 ' + (NH.UI.itemName ? NH.UI.itemName(u.pick) : ''), 'gold', { life: 0.7 });
      } else {
        NH.UI.hint('방금 챙겼어요 · 잠시 뒤 다시 열려요', 900);
      }
    }
  },

  /* ================= 미니게임 스테이션 ================= */
  spawnStations(){
    const W = NH.World;
    /* 방울 스테이지: 마을 남동쪽 들판 */
    const bp = W._freeSpot(26, -6, 2.6, 12);
    const bg = NH.Props910.bellTarget();
    bg.scale.setScalar(1.35);
    bg.position.set(bp.x, W.getGroundHeight(bp.x, bp.z), bp.z);
    (W.overworldGroup || W.scene).add(bg);
    /* 스테이지 표식 링 */
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.45, 28),
      new THREE.MeshBasicMaterial({ color: '#FFD166', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(bp.x, W.getGroundHeight(bp.x, bp.z) + 0.06, bp.z);
    (W.overworldGroup || W.scene).add(ring);
    this.bell = {
      id: 'bell', x: bp.x, z: bp.z, y: W.getGroundHeight(bp.x, bp.z), sign: bg, ring,
      targets: [], active: false, t: 0, hits: 0, dwell: 0, cd: 0, fadeT: 0
    };

    /* 발자국 트레일: 마을 북서쪽 들판 */
    const pp = W._freeSpot(-25, 5, 2.4, 12);
    const startMark = NH.Props910.pawMarker('#FF8FAB');
    startMark.scale.setScalar(1.3);
    startMark.position.set(pp.x, W.getGroundHeight(pp.x, pp.z) + 0.05, pp.z);
    (W.overworldGroup || W.scene).add(startMark);
    this.paw = {
      id: 'paw', x: pp.x, z: pp.z, y: W.getGroundHeight(pp.x, pp.z), start: startMark,
      marks: [], active: false, t: 0, step: 0, dwell: 0, cd: 0
    };
    this.buildPawRoute();
  },

  buildPawRoute(){
    const W = NH.World;
    const rand = W._rng(91077);
    const M = NH_DATA.MINIGAME.paw;
    if (!this.paw) return;
    for (const m of this.paw.marks) if (m.group) (W.overworldGroup || W.scene).remove(m.group);
    this.paw.marks = [];
    let px = this.paw.x, pz = this.paw.z;
    let dir = rand() * Math.PI * 2;
    for (let i = 0; i < M.steps; i++){
      let ok = null;
      for (let k = 0; k < 14; k++){
        dir += (rand() - 0.5) * 1.5;
        const d = 3.4 + rand() * 1.6;
        const x = px + Math.sin(dir) * d, z = pz + Math.cos(dir) * d;
        if (W.getGroundHeight(x, z) < W.beach.waterY + 0.4) continue;
        if (W.blockedAt(x, z, 0.8)) continue;
        if (W.inGate(x, z, 1.0) > 0) continue;
        if (Math.hypot(x - this.paw.x, z - this.paw.z) > 24) continue;
        if (this.paw.marks.some(m => Math.hypot(m.x - x, m.z - z) < 2.4)) continue;
        ok = { x, z }; break;
      }
      if (!ok) ok = { x: px + Math.sin(dir) * 3.4, z: pz + Math.cos(dir) * 3.4 };
      const g = NH.Props910.pawMarker(i === M.steps - 1 ? '#FFD166' : '#FF8FAB');
      g.position.set(ok.x, W.getGroundHeight(ok.x, ok.z) + 0.05, ok.z);
      g.rotation.y = dir;
      g.visible = false;
      (W.overworldGroup || W.scene).add(g);
      this.paw.marks.push({ x: ok.x, z: ok.z, group: g, idx: i });
      px = ok.x; pz = ok.z;
    }
  },

  startBell(){
    const M = NH_DATA.MINIGAME.bell, b = this.bell;
    if (!b || b.active) return;
    if (this.st().mg.bellCd > 0) return;
    b.active = true; b.t = M.dur; b.hits = 0;
    b.targets = [];
    const W = NH.World;
    for (let i = 0; i < M.targets; i++){
      const a = (i / M.targets) * Math.PI * 2 + Math.random() * 0.4;
      const r = 3.0 + Math.random() * 1.6;
      const x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r;
      const g = NH.Props910.bellTarget();
      g.scale.setScalar(0.9);
      g.position.set(x, W.getGroundHeight(x, z) + 0.05, z);
      (W.overworldGroup || W.scene).add(g);
      b.targets.push({ x, z, group: g, alive: true, ph: Math.random() * 6.28 });
    }
    NH.Audio.levelUp();
    NH.UI.toast('🔔 방울 리듬 시작! ' + M.dur + '초 안에 표적 ' + M.targets + '개를 두드려요', 'gold');
    NH.FX.ring(new THREE.Vector3(b.x, b.y + 0.1, b.z), '#FFD166', { to: 6, life: 0.7, from: 0.4 });
  },

  endBell(success){
    const M = NH_DATA.MINIGAME.bell, b = this.bell;
    if (!b) return;
    b.active = false;
    b.t = 0;
    for (const t of b.targets){
      if (t.group) (NH.World.overworldGroup || NH.World.scene).remove(t.group);
    }
    b.targets = [];
    const st = this.st();
    st.mg.bellCd = M.cd;
    st.mg.plays++;
    st.mg.bellBest = Math.max(st.mg.bellBest, b.hits);
    const full = b.hits >= M.targets;
    if (b.hits >= M.partialMin){
      const rw = full ? M.rewardFull : M.rewardPart;
      const bell = rw.sparkle[0] + Math.floor(Math.random() * (rw.sparkle[1] - rw.sparkle[0] + 1));
      const gold = rw.gold[0] + Math.floor(Math.random() * (rw.gold[1] - rw.gold[0] + 1));
      st.sparkle += bell;
      NH.Progress.addGold(gold);
      NH.Audio.levelUp();
      NH.FX.ring(NH.Hero.pos.clone(), '#FFD166', { to: 5.5, life: 0.7, from: 0.3 });
      NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#FFE066', 24, { speed: 4, up: 5, life: 0.8 });
      NH.UI.toast('🔔 방울 ' + b.hits + '/' + M.targets + ' · 반짝이 방울 +' + bell + ' · 골드 +' + gold, 'gold');
    } else {
      NH.Audio.error();
      NH.UI.toast('방울 ' + b.hits + '/' + M.targets + ' · ' + M.partialMin + '개 이상 맞춰야 보상이 있어요', 'warn');
    }
    NH.Progress.save();
    this.updateHud(true);
  },

  startPaw(){
    const M = NH_DATA.MINIGAME.paw, p = this.paw;
    if (!p || p.active) return;
    if (this.st().mg.pawCd > 0) return;
    p.active = true; p.t = M.dur; p.step = 0;
    for (const m of p.marks) m.group.visible = false;
    if (p.marks[0]) p.marks[0].group.visible = true;
    NH.Audio.levelUp();
    NH.UI.toast('🐾 숨은 발자국 추적 시작! ' + M.dur + '초 안에 발자국 ' + M.steps + '스텝을 따라가요', 'gold');
  },

  endPaw(success){
    const M = NH_DATA.MINIGAME.paw, p = this.paw;
    if (!p) return;
    p.active = false; p.t = 0;
    for (const m of p.marks) m.group.visible = false;
    const st = this.st();
    st.mg.pawCd = M.cd;
    st.mg.plays++;
    const done = p.step;
    st.mg.pawBest = Math.max(st.mg.pawBest, done);
    if (success && done >= M.steps){
      const rw = M.reward;
      const stamp = rw.stamp[0] + Math.floor(Math.random() * (rw.stamp[1] - rw.stamp[0] + 1));
      st.stamp += stamp;
      const item = rw.item[Math.floor(Math.random() * rw.item.length)];
      const it = NH_DATA.SHOP910.find(x => x.id === item);
      if (it && it.kind === 'buff') this.addBuff(it.id === 'catnip_candy' ? 'candy' : 'churu', it.dur);
      NH.Audio.levelUp();
      NH.FX.ring(NH.Hero.pos.clone(), '#FF8FAB', { to: 6, life: 0.8, from: 0.3 });
      NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#FFB3C6', 26, { speed: 4.2, up: 5, life: 0.9 });
      NH.UI.toast('🐾 숨은 냥이 발견! 냥이 우표 +' + stamp + ' · ' + (it ? it.name : '간식') + ' 1개', 'gold');
    } else {
      NH.UI.toast('발자국 ' + done + '/' + M.steps + ' · ' + M.dur + '초가 지나 숨은 냥이가 도망갔어요', 'warn');
    }
    NH.Progress.save();
    this.updateHud(true);
  },

  /* ================= HUD ================= */
  buildHud(){
    if (this.hud) return;
    const d = document.createElement('div');
    d.id = 'n10Hud';
    d.style.cssText = 'position:fixed;left:50%;top:186px;transform:translateX(-50%);z-index:46;pointer-events:none;' +
      'background:linear-gradient(180deg,#FFFDF7,#FEF3C7);border:2.5px solid #92400E;border-radius:14px;' +
      'box-shadow:0 4px 0 #B45309,0 8px 18px rgba(0,0,0,.25);padding:6px 11px 7px;min-width:206px;display:none;' +
      'font-family:Pretendard,system-ui,sans-serif;color:#5B3A15;';
    d.innerHTML =
      '<div style="display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:900;letter-spacing:-.2px">' +
      '<span id="n10Ico" style="display:inline-flex;width:16px;height:16px"></span>' +
      '<span id="n10Name">방울 리듬</span><b id="n10Pct" style="margin-left:auto;color:#B45309">0/8</b></div>' +
      '<div style="height:7px;background:#FDE68A;border:1.5px solid #B45309;border-radius:5px;overflow:hidden;margin-top:4px">' +
      '<div id="n10Fill" style="height:100%;width:100%;background:linear-gradient(90deg,#D97706,#FBBF24);transition:width .1s linear"></div></div>' +
      '<div id="n10Sub" style="font-size:10px;font-weight:800;color:#92400E;margin-top:3px">20초</div>';
    document.body.appendChild(d);
    this.hud = d;
  },
  updateHud(force){
    if (!this.hud) return;
    const b = this.bell, p = this.paw;
    const active = (b && b.active) ? b : (p && p.active) ? p : null;
    if (!active){
      if (this.hud.style.display !== 'none') this.hud.style.display = 'none';
      return;
    }
    const M = NH_DATA.MINIGAME[active.id];
    const pct = active.id === 'bell' ? (active.hits / M.targets) : (active.step / M.steps);
    const time = Math.max(0, active.t);
    this.hud.style.display = 'block';
    const nameEl = this.hud.querySelector('#n10Name');
    const pctEl = this.hud.querySelector('#n10Pct');
    const fillEl = this.hud.querySelector('#n10Fill');
    const subEl = this.hud.querySelector('#n10Sub');
    if (nameEl) nameEl.textContent = M.short;
    if (pctEl) pctEl.textContent = active.id === 'bell' ? (active.hits + '/' + M.targets) : (active.step + '/' + M.steps);
    if (fillEl) fillEl.style.width = Math.round(pct * 100) + '%';
    if (subEl) subEl.textContent = time.toFixed(1) + '초 · ' + (active.id === 'bell' ? '방울을 두드려요' : '다음 발자국으로 이동');
  },

  ensureRim(){
    if (this.rim) return;
    const mat = NH.Parts.glowMat('#FFD166', 0);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: NH.Parts.glowTex ? NH.Parts.glowTex() : null, color: '#FFD166', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.set(4.6, 4.6, 1);
    sp.position.y = 1.4;
    NH.World.scene.add(sp);
    this.rim = sp;
  },

  /* ================= 연출: 골골 펄스 · 수염 · 햇살 ================= */
  purrPulse(power){
    this._purr = Math.min(1.4, this._purr + (power || 0.5));
    this._purrT = 0.9;
  },

  sensorLevel(){
    const h = NH.Hero; if (!h) return 0;
    let best = 0;
    const R = 6.2;
    for (const n of (NH.World.nodes || [])){
      if (n.kind !== 'ore' && n.kind !== 'rock') continue;
      const d = Math.hypot(n.x - h.pos.x, n.z - h.pos.z);
      if (d < R) best = Math.max(best, 1 - d / R);
    }
    for (const c of (NH.World.chests || [])){
      if (!c.alive) continue;
      const d = Math.hypot(c.x - h.pos.x, c.z - h.pos.z);
      if (d < R) best = Math.max(best, (1 - d / R) * 0.8);
    }
    for (const s of (NH.World.shrines || [])){
      const d = Math.hypot(s.x - h.pos.x, s.z - h.pos.z);
      if (d < R) best = Math.max(best, (1 - d / R) * 0.9);
    }
    const e = NH.Enemies && NH.Enemies.nearest ? NH.Enemies.nearest(h.pos, 4.6) : null;
    if (e) best = Math.max(best, 0.7);
    return Math.min(1, best);
  },

  isSunlit(x, z){
    /* 양지바른 지점: 지형 기복 + 햇빛 방향의 부드러운 노이즈 */
    const gx = NH.World.getGroundHeight(x + 2.2, z) - NH.World.getGroundHeight(x - 2.2, z);
    const gz = NH.World.getGroundHeight(x, z + 2.2) - NH.World.getGroundHeight(x, z - 2.2);
    const facing = -(gx * 0.7 + gz * 0.7) / 4.4;      /* 태양(남동) 쪽 경사면 */
    const n = Math.sin(x * 0.21 + z * 0.13) * Math.cos(z * 0.17 - x * 0.09);
    return (facing * 1.4 + n * 0.6) > 0.42;
  },

  /* ================= 업데이트 ================= */
  update(dt, t){
    const h = NH.Hero; if (!h) return;
    const st = this.st();
    const M = NH_DATA.MINIGAME;

    /* --- 버프 잔여시간 --- */
    for (const k of ['candy', 'churu', 'bait']){
      if (st.buffs[k] > 0){
        st.buffs[k] = Math.max(0, st.buffs[k] - dt);
        if (st.buffs[k] === 0) NH.UI.toast((k === 'candy' ? '캣닢 젤리 캔디' : k === 'churu' ? '마따따비 츄르' : '깃털 낚시 미끼') + ' 효과가 끝났어요', 'warn');
      }
    }
    /* --- 미니게임 쿨타임 --- */
    if (st.mg.bellCd > 0) st.mg.bellCd = Math.max(0, st.mg.bellCd - dt);
    if (st.mg.pawCd > 0) st.mg.pawCd = Math.max(0, st.mg.pawCd - dt);

    /* --- 공격 스윙 감지 (표적·소품 공용) --- */
    const swung = h.atkCd > this._lastAtk + 0.02;
    if (swung && !this.bell.active) this.trySwingProps();

    /* --- 소품 상호작용·휴식 --- */
    this.updateInteract(dt, t);

    /* --- 수변·마을 잔잔한 연출 (60FPS: 저빈도) --- */
    this._ambT = (this._ambT || 0) + dt;
    if (this._ambT > 0.16){
      this._ambT = 0;
      const W = NH.World;
      for (const g of this.props){
        const u = g.userData; if (!u || !u.bob) continue;
        g.position.y = u.baseY + Math.sin(t * 1.6 + u.ph) * u.bob;
        g.rotation.z = Math.sin(t * 1.2 + u.ph) * 0.08;
        if (Math.random() < 0.06) NH.FX.spawnSparks(new THREE.Vector3(g.position.x, W.beach.waterY + 0.06, g.position.z), '#E0F2FE', 1, { speed: 0.8, up: 1.6, life: 0.5 });
      }
      /* 수면 물기둥·물고기 꼬리 튀어오름 */
      if (W.fishZones && Math.random() < 0.55){
        const z = W.fishZones[Math.floor(Math.random() * W.fishZones.length)];
        if (z){
          const px = z.x + (Math.random() - 0.5) * 3.2, pz = z.z + (Math.random() - 0.5) * 3.2;
          NH.FX.spawnSparks(new THREE.Vector3(px, W.beach.waterY + 0.05, pz), '#E0F2FE', 2 + Math.floor(Math.random() * 3), { speed: 1.0, up: 2.6, life: 0.45 });
          NH.FX.ring(new THREE.Vector3(px, W.beach.waterY + 0.02, pz), '#d8f6ff', { to: 1.4, life: 0.55, from: 0.15, fade: 0.6 });
        }
      }
      /* 캣닢·츄르 포켓 반짝임 */
      for (const g of this.props){
        const u = g.userData;
        if (!u || !u.shimmer) continue;
        if (Math.random() < 0.3) NH.FX.spawnSparks(new THREE.Vector3(g.position.x + (Math.random() - 0.5) * 1.2, g.position.y + 0.4 + Math.random() * 0.5, g.position.z + (Math.random() - 0.5) * 1.2), u.shimmer, 1, { speed: 0.4, up: 1.2, life: 0.8 });
      }
    }

    /* --- 제재소 연출 --- */
    if (this.mill){
      const u = this.mill.group.userData;
      if (u.wheel) u.wheel.rotation.x += dt * 1.8;
      if (this.mill.pad && this.mill.pad.userData){
        const pu = this.mill.pad.userData;
        if (pu.ring) pu.ring.material.opacity = 0.22 + Math.abs(Math.sin(t * 2.2)) * 0.16;
        if (pu.glow) pu.glow.material.opacity = 0.14 + Math.abs(Math.sin(t * 1.8)) * 0.1;
      }
    }
    /* --- 소품 미세 연출 --- */
    for (let i = 0; i < this.props.length; i++){
      const g = this.props[i];
      const u = g.userData;
      if (!u) continue;
      const dx = g.position.x - h.pos.x, dz = g.position.z - h.pos.z;
      if (dx * dx + dz * dz > 62 * 62) continue;
      if (u.head) u.head.rotation.z += dt * 1.4;
      if (u.glow && u.glow.material) u.glow.material.opacity = 0.26 + Math.abs(Math.sin(t * 2.4 + i)) * 0.16;
      if (u.flag) u.flag.rotation.z = Math.sin(t * 2.6 + i) * 0.12;
      if (u.smoke && u.smoke.material) u.smoke.material.opacity = 0.14 + Math.abs(Math.sin(t * 1.6 + i)) * 0.1;
      /* 접촉 탄성: 스치는 것만 살짝 (원래 좌표 불변, 회전만) */
      const d2 = Math.hypot(dx, dz);
      if (d2 < 2.4 && h.moving){
        u.wob = Math.min(1, (u.wob || 0) + dt * 0.9);
      } else if (u.wob > 0){
        u.wob = Math.max(0, u.wob - dt * 2.2);
      }
      if (u.wob > 0){
        const k = u.wob;
        g.rotation.z = Math.sin(k * 22 + i) * 0.05 * k;
        g.rotation.x = Math.cos(k * 17 + i) * 0.03 * k;
      } else if (g.rotation.z || g.rotation.x){
        g.rotation.z = 0; g.rotation.x = 0;
      }
    }

    /* --- 방울 스테이지 --- */
    const b = this.bell;
    if (b){
      /* 대기 연출 */
      if (b.sign && b.sign.userData){
        if (b.sign.userData.glow) b.sign.userData.glow.material.opacity = 0.28 + Math.abs(Math.sin(t * 2.6)) * 0.2;
        if (b.sign.userData.bell) b.sign.userData.bell.rotation.z = Math.sin(t * 3.2) * 0.08;
      }
      if (b.ring) b.ring.material.opacity = b.active ? 0.5 : 0.2 + Math.abs(Math.sin(t * 2.0)) * 0.14;
      const near = Math.hypot(h.pos.x - b.x, h.pos.z - b.z);
      if (!b.active && !h.dead && NH.Game.started){
        if (near < 2.6 && !h.moving && st.mg.bellCd <= 0){
          b.dwell += dt;
          if (b.dwell > 0.55){ b.dwell = 0; this.startBell(); }
        } else {
          b.dwell = 0;
          if (near < 3.4 && st.mg.bellCd > 0) NH.UI.hint('방울 리듬 재도전까지 ' + Math.ceil(st.mg.bellCd) + '초', 1000);
          else if (near < 3.4) NH.UI.hint('방울 스테이지 · 잠시 서 있으면 리듬이 시작됩니다', 1000);
        }
      }
      if (b.active){
        b.t -= dt;
        this._swingT -= dt;
        for (const tg of b.targets){
          if (!tg.alive) continue;
          tg.group.position.y = NH.World.getGroundHeight(tg.x, tg.z) + 0.06 + Math.sin(t * 3 + tg.ph) * 0.05;
          if (tg.group.userData){
            if (tg.group.userData.bell) tg.group.userData.bell.rotation.z = Math.sin(t * 5 + tg.ph) * 0.16;
            if (tg.group.userData.glow) tg.group.userData.glow.material.opacity = 0.3 + Math.abs(Math.sin(t * 4 + tg.ph)) * 0.2;
          }
          const d = Math.hypot(tg.x - h.pos.x, tg.z - h.pos.z);
          if (d < 2.9 && (swung || NH.Input.attackHeld || NH.Input.attackTap) && this._swingT <= 0){
            this._swingT = 0.24;
            tg.alive = false;
            b.hits++;
            (NH.World.overworldGroup || NH.World.scene).remove(tg.group);
            const p = new THREE.Vector3(tg.x, NH.World.getGroundHeight(tg.x, tg.z) + 1.0, tg.z);
            NH.FX.spawnSparks(p, '#FFD166', 12, { speed: 3, up: 3.4, life: 0.5 });
            NH.FX.ring(new THREE.Vector3(tg.x, p.y - 0.9, tg.z), '#FFB703', { to: 2.2, life: 0.4, from: 0.2 });
            NH.FX.floatText(p, '+1', 'gold', { life: 0.5 });
            NH.Audio.coin(1.1);
            if (b.hits === M.bell.targets){
              this.endBell(true);
              return;
            }
            break;
          }
        }
        if (b.t <= 0) { this.endBell(false); }
        else if (near > 12 || h.dead){ this.endBell(false); NH.UI.toast('스테이지를 벗어나 리듬이 초기화됐어요', 'warn'); }
        this.updateHud();
      }
    }

    /* --- 발자국 트레일 --- */
    const p = this.paw;
    if (p){
      if (p.start && p.start.userData && p.start.userData.halo){
        p.start.userData.halo.material.opacity = 0.2 + Math.abs(Math.sin(t * 2.2)) * 0.16;
      }
      const near = Math.hypot(h.pos.x - p.x, h.pos.z - p.z);
      if (!p.active && !h.dead && NH.Game.started){
        if (near < 2.4 && !h.moving && st.mg.pawCd <= 0){
          p.dwell += dt;
          if (p.dwell > 0.55){ p.dwell = 0; this.startPaw(); }
        } else {
          p.dwell = 0;
          if (near < 3.2 && st.mg.pawCd > 0) NH.UI.hint('발자국 추적 재도전까지 ' + Math.ceil(st.mg.pawCd) + '초', 1000);
          else if (near < 3.2) NH.UI.hint('숨은 발자국 · 잠시 서 있으면 추적이 시작됩니다', 1000);
        }
      }
      if (p.active){
        p.t -= dt;
        const cur = p.marks[p.step];
        for (const m of p.marks){
          const u = m.group.userData;
          if (u && u.halo) u.halo.material.opacity = m.group.visible ? (0.32 + Math.abs(Math.sin(t * 3.4 + m.idx)) * 0.24) : 0;
        }
        if (cur){
          const d = Math.hypot(cur.x - h.pos.x, cur.z - h.pos.z);
          if (d < 1.35){
            cur.group.userData.done = true;
            p.step++;
            NH.Audio.coin(1 + p.step * 0.05);
            NH.FX.ring(new THREE.Vector3(cur.x, NH.World.getGroundHeight(cur.x, cur.z) + 0.08, cur.z), '#FF8FAB', { to: 2.2, life: 0.45, from: 0.2 });
            NH.FX.spawnSparks(new THREE.Vector3(cur.x, NH.World.getGroundHeight(cur.x, cur.z) + 0.6, cur.z), '#FFB3C6', 10, { speed: 2.4, up: 3, life: 0.5 });
            if (p.step >= p.marks.length){
              this.endPaw(true);
              return;
            } else if (p.marks[p.step]){
              p.marks[p.step].group.visible = true;
              NH.UI.toast('발자국 ' + p.step + '/' + M.paw.steps + ' · 다음 발자국이 빛났어요', 'good');
            }
          }
        }
        if (p.t <= 0) this.endPaw(false);
        else if (Math.hypot(h.pos.x - p.x, h.pos.z - p.z) > 34 || h.dead){
          this.endPaw(false);
          NH.UI.toast('발자국 추적이 초기화됐어요', 'warn');
        }
        this.updateHud();
      }
    }

    /* --- 제재소 발판 상호작용 --- */
    if (this.mill && !NH.Input.locked && NH.Game.started && !h.dead){
      const d = Math.hypot(h.pos.x - this.mill.padX, h.pos.z - this.mill.padZ);
      if (d < 2.3 && !h.moving && NH.Game.elapsed > (NH.UI.sheetCooldown || 0) && h._autoOpenOk('n10_mill', this.mill.padX, this.mill.padZ, 2.3)){
        this._millDwell = (this._millDwell || 0) + dt;
        if (this._millDwell > 0.5){
          this._millDwell = 0;
          h._markAutoOpen('n10_mill', this.mill.padX, this.mill.padZ);
          NH.UI._modalSource = 'mill';
          this.openMill();
          NH.UI.hint('');
        }
      } else if (d >= 2.3) this._millDwell = 0;
      else if (d < 3.2 && !this.mill.pad.userData.hintT){
        NH.UI.hint('목재 제재소 · 나무토막을 목판으로 제재', 1200);
      }
    }

    /* --- 골골 펄스 (연속 타격/회피) --- */
    if (h.atkCd > this._lastAtk + 0.02){
      this._purrT > 0 ? this._purr += 0.34 : (this._purr = 0.34);
      this._purrT = 1.1;
    }
    this._lastAtk = h.atkCd;
    if (h.dashT > 0 && this._lastDash <= 0) this.purrPulse(0.9);
    this._lastDash = h.dashT;
    if (this._purrT > 0) this._purrT -= dt;
    if (this._purr > 0){
      this._purr = Math.max(0, this._purr - dt * 1.5);
      if (this._purr > 0.75 && !this._purrOn){
        this._purrOn = true;
        NH.FX.ring(new THREE.Vector3(h.pos.x, (h.pos.y || 0) + 0.08, h.pos.z), '#FFD166', { to: 2.6, life: 0.45, from: 0.5, fade: 0.7 });
      }
      if (this._purr < 0.6) this._purrOn = false;
    }

    /* --- 수염 센서 --- */
    const sense = this.sensorLevel();
    if (h.rig && h.rig.whiskers){
      const tw = sense * 0.34 + Math.sin(t * 2.2) * 0.02;
      for (let i = 0; i < h.rig.whiskers.length; i++){
        const w = h.rig.whiskers[i];
        if (!w) continue;
        w.rotation.z = w.userData.baseRz + (i % 2 ? tw : -tw) * (0.6 + (i % 3) * 0.2);
      }
    }
    /* --- 햇살 림라이트 --- */
    if (this.rim){
      const sun = this.isSunlit(h.pos.x, h.pos.z) && !h.swimming;
      this._sunT += dt;
      const target = sun ? 0.2 + Math.abs(Math.sin(this._sunT * 2.4)) * 0.08 : 0;
      const m = this.rim.material;
      m.opacity += (target - m.opacity) * Math.min(1, dt * 4);
      this.rim.position.set(h.pos.x, (h.pos.y || 0) + 1.5, h.pos.z);
      this.rim.visible = m.opacity > 0.01;
      if (sun && Math.random() < dt * 3) NH.FX.spawnSparks(new THREE.Vector3(h.pos.x + (Math.random() - 0.5) * 1.2, (h.pos.y || 0) + 2.2, h.pos.z + (Math.random() - 0.5) * 1.2), '#FFE9A8', 1, { speed: 0.5, up: 1.2, life: 0.6 });
    }
  },

  /* ================= 입력(모달/시트 공용) ================= */
  onAct(act, b){
    if (!act) return false;
    if (act === 'n10_unlock'){
      const id = b.dataset.id;
      if (this.unlock(id)){
        if (NH.UI.modalOpen && NH.UI._modalSource === 'mill') NH.UI.openModal(this.millHTML(), '목재 제재소');
        else if (NH.UI.sheetOpen) NH.UI.renderPanel();
      } else if (NH.UI.modalOpen && NH.UI._modalSource === 'mill') NH.UI.openModal(this.millHTML(), '목재 제재소');
      return true;
    }
    if (act === 'n10_mill'){ this.craft(b.dataset.n === 'max' ? 'max' : parseInt(b.dataset.n, 10)); return true; }
    if (act === 'n10_buy'){ this.buyShop(b.dataset.id); return true; }
    if (act === 'n10_special'){ this.specialExchange(b.dataset.id); return true; }
    if (act === 'n10_openMill'){ NH.UI._modalSource = 'mill'; this.openMill(); return true; }
    if (act === 'n10_openShop'){ NH.UI._modalSource = 'shop910'; NH.UI.openModal(this.shopHTML(), '냥이 간식 상점'); return true; }
    return false;
  },

  specialExchange(id){
    if (!this.unlocked('shop2')){
      NH.Audio.error();
      NH.UI.toast('상점 특별 교환대 해금이 필요합니다 (목판 50 · 5단계)', 'warn');
      return false;
    }
    const ex = NH_DATA.SPECIAL_EX.find(x => x.id === id);
    if (!ex) return false;
    const st = this.st();
    const have = ex.cur === 'sparkle' ? st.sparkle : st.stamp;
    if (have < ex.n){
      NH.Audio.error();
      NH.UI.toast((ex.cur === 'sparkle' ? '반짝이 방울' : '냥이 우표') + '이 ' + (ex.n - have) + '개 부족합니다', 'warn');
      return false;
    }
    if (ex.cur === 'sparkle') st.sparkle -= ex.n; else st.stamp -= ex.n;
    if (ex.give === 'gems') NH.Progress.addGems(ex.giveN);
    else if (ex.give === 'blue') NH.Progress.addBlue(ex.giveN);
    else NH.Progress.addMat(ex.give, ex.giveN);
    NH.Audio.buy();
    NH.UI.toast('교환 완료 · ' + ex.name, 'good');
    NH.Progress.save();
    if (NH.UI.sheetOpen) NH.UI.renderPanel();
    return true;
  },

  /* 낚시 보너스: 수변에서 물고기를 잡을 때 호출 */
  onFishCatch(type, pos){
    if (!this.buffActive('bait')) return;
    NH.FX.spawnSparks(pos.clone(), '#38BDF8', 8, { speed: 2.2, up: 3, life: 0.5 });
    if (Math.random() < 0.55) NH.Loot._add('fish', pos.clone(), 1);
    if (Math.random() < 0.22) NH.Loot._add('gold', pos.clone(), 12 + Math.floor(Math.random() * 10));
  }
};
