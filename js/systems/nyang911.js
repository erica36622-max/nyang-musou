/* ============================================================
 * 냥이 무쌍 · 9-11차 마을 거리 건물 3종 시스템
 *  1) 점증 순차 해금: 목재 제재소 → 냥이 베이커리(목판 10·원목 60)
 *     → 냥이 우체국(목판 20·원목 100·포자 젤리 50)
 *     → 냥이 잡화점(목판 35·원목 150·반짝이 방울 2 또는 냥이 우표 1)
 *  2) 미해금 공사 터 게시판: 앞쪽에서 필요/부족 수량 안내 → 해금 시 '뿅!' 생성
 *  3) 발판 효과 & 쿨타임: 베이커리 12초 · 우체국 8초 · 잡화점 10초
 *     - 베이커리: 체력 회복 + 채집/이동 리듬 버프 18초 + 간식 힌트
 *     - 우체국: 퀘스트·탐험·미니게임 동선을 발바닥 길로 안내
 *     - 잡화점: 신규 아이템 5종 활용 안내 + 젤리→반짝이 방울 교환
 *  4) 접지 배치: 마을 거리 광장형 배치 + 고양이 가로등·화단 소품
 * ============================================================ */
window.NH = window.NH || {};

NH.Nyang911 = {
  builds: {}, lamps: [], beds: [], pops: [], guideMarks: [],
  _inside: {}, _hintAt: 0, _nearId: null, _popT: 0, _guideT: 0,
  _panel: null,

  /* ================= 상태 ================= */
  st(){
    const s = NH.Progress.state;
    if (!s.n11 || typeof s.n11 !== 'object') s.n11 = {};
    const n = s.n11;
    if (!n.steps || typeof n.steps !== 'object') n.steps = {};
    if (!n.cd || typeof n.cd !== 'object') n.cd = {};
    if (!n.uses || typeof n.uses !== 'object') n.uses = {};
    if (typeof n.buff !== 'number') n.buff = 0;
    if (typeof n.exchanged !== 'number') n.exchanged = 0;
    return n;
  },
  def(id){ return (NH_DATA.STREET911_BY_ID || {})[id] || null; },
  unlocked(id){ return !!this.st().steps[id]; },
  nextDef(){ for (const d of NH_DATA.STREET911) if (!this.unlocked(d.id)) return d; return null; },
  uses(id){ return this.st().uses[id] || 0; },

  /* ================= 재화 ================= */
  resName(k){
    if (k === 'log') return '원목';
    if (k === 'plank') return '목판';
    if (k === 'spore_jelly') return '포자 젤리';
    if (k === 'sparkle') return '반짝이 방울';
    if (k === 'stamp') return '냥이 우표';
    return (NH.UI && NH.UI.itemName) ? NH.UI.itemName(k) : k;
  },
  have(k){
    if (k === 'log') return NH.Nyang910 ? NH.Nyang910.logCount() : (NH.Progress.matCount('log') || 0);
    if (k === 'plank') return NH.Progress.matCount('plank') || 0;
    if (k === 'sparkle') return NH.Nyang910 ? NH.Nyang910.st().sparkle : 0;
    if (k === 'stamp') return NH.Nyang910 ? NH.Nyang910.st().stamp : 0;
    return NH.Progress.matCount(k) || 0;
  },
  take(k, n){
    if (n <= 0) return;
    if (k === 'log'){ if (NH.Nyang910) NH.Nyang910.takeLogs(n); return; }
    if (k === 'sparkle'){ if (NH.Nyang910) NH.Nyang910.st().sparkle = Math.max(0, NH.Nyang910.st().sparkle - n); return; }
    if (k === 'stamp'){ if (NH.Nyang910) NH.Nyang910.st().stamp = Math.max(0, NH.Nyang910.st().stamp - n); return; }
    NH.Progress.takeMat(k, n);
  },

  /* ================= 해금 판정 ================= */
  check(d){
    const preOk = (d.pre || []).every(p => (this.unlocked(p) || (p === 'mill' && NH.Nyang910 && NH.Nyang910.unlocked('mill'))));
    const lacks = [];
    for (const k in (d.cost || {})){
      const need = d.cost[k], have = this.have(k);
      if (have < need) lacks.push({ k, need, have, short: need - have });
    }
    let altOk = true, altHave = [];
    if (d.alt){
      const a1 = this.have('sparkle'), a2 = this.have('stamp');
      altOk = (a1 >= d.alt.sparkle) || (a2 >= d.alt.stamp);
      altHave = [{ k: 'sparkle', have: a1, need: d.alt.sparkle }, { k: 'stamp', have: a2, need: d.alt.stamp }];
    }
    return { ok: preOk && lacks.length === 0 && altOk, preOk, lacks, altOk, altHave };
  },
  costChips(d, c){
    const out = [];
    for (const k in (d.cost || {})){
      const need = d.cost[k], have = this.have(k);
      out.push('<span class="' + (have >= need ? 'ok' : 'no') + '">' + this.resName(k) + ' ' + NH.Util.fmt(need) + '</span>');
    }
    if (d.alt){
      const a1 = this.have('sparkle'), a2 = this.have('stamp');
      const okS = a1 >= d.alt.sparkle, okP = a2 >= d.alt.stamp;
      out.push('<span class="' + (okS ? 'ok' : 'no') + '">반짝이 방울 ' + d.alt.sparkle + '</span>' +
        '<span class="alt-or">또는</span>' +
        '<span class="' + (okP ? 'ok' : 'no') + '">냥이 우표 ' + d.alt.stamp + '</span>');
    }
    return out.join('');
  },
  shortText(d, c){
    if (!c.preOk){
      const need = (d.pre || []).map(p => (this.def(p) || {}).name || (p === 'mill' ? '목재 제재소' : p)).join(' → ');
      return '선행 해금 필요: ' + need;
    }
    const parts = c.lacks.map(l => this.resName(l.k) + ' ' + l.short + '개 부족');
    if (!c.altOk) parts.push('반짝이 방울 ' + d.alt.sparkle + '개 또는 냥이 우표 ' + d.alt.stamp + '개 부족');
    return parts.join(' · ');
  },

  /* ================= 배치 ================= */
  /* 마을 거리 안쪽 광장형 배치 (통행 중심선 비켜섬) */
  SPOT: {
    bakery: { x: 8.6, z: -16.6 },
    post: { x: 13.5, z: -19.5 },
    store: { x: 18.4, z: -20.6 }
  },
  CENTER: { x: 0.6, z: -6.0 },   /* 마을 광장 쪽을 바라본다 */

  _ok(p, radius){
    const W = NH.World;
    const r = radius == null ? 2.0 : radius;
    if (W.zoneAt(p.x, p.z) > 0) return false;
    if (W.getGroundHeight(p.x, p.z) < W.beach.waterY + 0.2) return false;
    if (W.blockedAt(p.x, p.z, r)) return false;
    if (W.nearRoad && W.nearRoad(p.x, p.z, 2.2)) return false;
    for (const n of W.nodes){ if (Math.hypot(n.x - p.x, n.z - p.z) < 2.6) return false; }
    for (const c of W.chests){ if (Math.hypot(c.x - p.x, c.z - p.z) < 2.8) return false; }
    for (const h of (W.hubPads || [])){ if (Math.hypot(h.x - p.x, h.z - p.z) < 3.0) return false; }
    for (const id in this.builds){
      const b = this.builds[id];
      if (Math.hypot(b.x - p.x, b.z - p.z) < 5.4) return false;
    }
    if (NH.Land && NH.Land.sites){
      for (const s of NH.Land.sites) if (Math.hypot(s.x - p.x, s.z - p.z) < 5.2) return false;
    }
    if (NH.Nyang910 && NH.Nyang910.props){
      for (const g of NH.Nyang910.props){
        if (Math.hypot(g.position.x - p.x, g.position.z - p.z) < 1.6) return false;
      }
    }
    return true;
  },
  _spot(def){
    const s = this.SPOT[def.id];
    const cands = [s,
      { x: s.x + 1.0, z: s.z - 0.6 }, { x: s.x - 1.0, z: s.z + 0.6 },
      { x: s.x + 0.6, z: s.z + 1.2 }, { x: s.x - 0.6, z: s.z - 1.2 },
      { x: s.x + 1.6, z: s.z + 0.4 }, { x: s.x - 1.6, z: s.z + 0.4 }
    ];
    for (const p of cands) if (this._ok(p, 2.0)) return p;
    return s;
  },

  /* ================= 생성 ================= */
  init(){
    if (!NH_DATA.STREET911) return;
    this.builds = {}; this.lamps = []; this.beds = [];
    for (const d of NH_DATA.STREET911){
      if (this.unlocked(d.id)) this.spawnBuilding(d, true);
      else this.spawnPlot(d);
    }
    this.spawnStreetDecor();
    this.buildPanel();
  },

  spawnPlot(d){
    if (this.builds[d.id] && this.builds[d.id].plot) return this.builds[d.id].plot;
    const W = NH.World;
    const p = this._spot(d);
    const gy = W.getGroundHeight(p.x, p.z);
    const dx = this.CENTER.x - p.x, dz = this.CENTER.z - p.z;
    const rot = Math.atan2(dx, dz);
    const g = NH.Props911.plot(d.kind, d.name, '목판 ' + d.cost.plank + ' · 원목 ' + d.cost.log + (d.cost.spore_jelly ? ' · 젤리 ' + d.cost.spore_jelly : ''));
    g.position.set(p.x, gy, p.z);
    g.rotation.y = rot;
    g.scale.setScalar(1.18);
    /* 공사 터 이름표 */
    const tag = NH.Props911.tag(d.name, '공사 터 · 목판 ' + d.cost.plank + (d.cost.spore_jelly ? ' · 젤리 ' + d.cost.spore_jelly : ''), d.deep);
    tag.position.set(0, 2.9, 0);
    tag.scale.set(2.5, 0.82, 1);
    g.add(tag);
    (W.overworldGroup || W.scene).add(g);
    const rec = this.builds[d.id] || {};
    rec.x = p.x; rec.z = p.z; rec.y = gy; rec.rot = rot; rec.plot = g; rec.def = d; rec.unlocked = false;
    this.builds[d.id] = rec;
    return g;
  },

  spawnBuilding(d, silent){
    const W = NH.World;
    const rec = this.builds[d.id] || (this.builds[d.id] = {});
    const p = (rec.x != null && !rec.plot) ? { x: rec.x, z: rec.z } : this._spot(d);
    const gy = W.getGroundHeight(p.x, p.z);
    const dx = this.CENTER.x - p.x, dz = this.CENTER.z - p.z;
    const rot = Math.atan2(dx, dz);
    let g = null;
    if (d.kind === 'bakery') g = NH.Props911.bakery();
    else if (d.kind === 'post') g = NH.Props911.postOffice();
    else g = NH.Props911.generalStore();
    g.position.set(p.x, gy, p.z);
    g.rotation.y = rot;
    const S = 1.3;
    g.scale.setScalar(silent ? S : 0.06);
    (W.overworldGroup || W.scene).add(g);
    /* 이름표 */
    const tag = NH.Props911.tag(d.name, d.sub, d.deep);
    tag.position.set(0, 3.62, 0);
    tag.scale.set(2.7, 0.9, 1);
    g.add(tag);
    /* 발판 (건물 앞 · 광장 쪽) */
    const len = Math.hypot(dx, dz) || 1;
    const fx = p.x + (dx / len) * 3.0, fz = p.z + (dz / len) * 3.0;
    const pad = NH.Props911.pad(d.kind);
    pad.position.set(fx, W.getGroundHeight(fx, fz) + 0.02, fz);
    (W.overworldGroup || W.scene).add(pad);
    /* 충돌체 */
    let obs = rec.obstacle;
    if (!obs){
      obs = { type: 'circle', x: p.x, z: p.z, r: 2.15 };
      if (!W.obstacles.some(o => Math.abs(o.x - p.x) < 0.01 && Math.abs(o.z - p.z) < 0.01)) W.obstacles.push(obs);
    }
    if (rec.plot){
      (W.overworldGroup || W.scene).remove(rec.plot);
      rec.plot = null;
    }
    rec.x = p.x; rec.z = p.z; rec.y = gy; rec.rot = rot; rec.group = g; rec.pad = pad;
    rec.padX = fx; rec.padZ = fz; rec.unlocked = true; rec.def = d; rec.obstacle = obs; rec.anim = 0;
    if (!silent){
      this.pops.push({ rec, t: 0 });
      NH.FX.ring(new THREE.Vector3(p.x, gy + 0.1, p.z), d.color, { to: 9, life: 1.0, from: 0.4 });
      NH.FX.ring(new THREE.Vector3(p.x, gy + 0.12, p.z), '#FFFBEB', { to: 6.5, life: 0.8, from: 0.3 });
      NH.FX.spawnSparks(new THREE.Vector3(p.x, gy + 1.6, p.z), d.color, 30, { speed: 5, up: 6, life: 1.0 });
      NH.FX.spawnSparks(new THREE.Vector3(p.x, gy + 1.0, p.z), '#FFE9A8', 18, { speed: 3.4, up: 5, life: 1.1, gravity: -1.4 });
      NH.FX.floatText(new THREE.Vector3(p.x, gy + 3.2, p.z), '뿅!', 'gold', { life: 1.4, size: 34, vy: 1.6 });
      NH.Audio.levelUp();
      NH.World.shake(0.28);
    }
    return g;
  },

  /* ================= 거리 소품: 고양이 가로등 · 화단 ================= */
  spawnStreetDecor(){
    const W = NH.World;
    const spots = [
      ['lamp', 11.2, -17.8], ['lamp', 16.3, -19.9],
      ['bed', 6.2, -15.6], ['bed', 12.5, -21.9]
    ];
    const rand = W._rng(91127);
    for (const [kind, x, z] of spots){
      if (W.blockedAt(x, z, 0.7)) continue;
      if (W.nearRoad(x, z, 1.4)) continue;
      const gy = W.getGroundHeight(x, z);
      let g = null;
      if (kind === 'lamp') g = this.catLamp();
      else g = this.flowerBed(rand);
      if (!g) continue;
      g.position.set(x, gy, z);
      g.rotation.y = Math.atan2(this.CENTER.x - x, this.CENTER.z - z);
      (W.overworldGroup || W.scene).add(g);
      if (kind === 'lamp') this.lamps.push(g); else this.beds.push(g);
    }
  },

  catLamp(){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#7C4D25');
    const cream = NH.Parts.clay('#FFFBEB');
    const pink = NH.Parts.clay('#FF8FAB');
    const glowMat = NH.Parts.clay('#FFE9A8', { emissive: '#FFB703', emissiveIntensity: 0.5 });
    const pole = NH.Parts.cyl(0.09, 0.11, 2.1, wood, 8); pole.position.y = 1.05; g.add(pole);
    const base = NH.Parts.cyl(0.26, 0.3, 0.16, NH.Parts.clay('#CBD5E1'), 10);
    base.position.y = 0.08; g.add(base);
    /* 고양이 머리 등잔 */
    const head = NH.Parts.sph(0.34, cream, 12); head.position.y = 2.32; head.scale.set(1, 0.95, 0.95); g.add(head);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.14, 0.24, pink, 7);
      ear.position.set(s * 0.2, 2.62, 0); ear.rotation.z = s * 0.2; g.add(ear);
    }
    const eyeL = NH.Parts.sph(0.05, NH.Parts.clay('#2B1E16'), 6); eyeL.position.set(-0.12, 2.34, 0.3); g.add(eyeL);
    const eyeR = NH.Parts.sph(0.05, NH.Parts.clay('#2B1E16'), 6); eyeR.position.set(0.12, 2.34, 0.3); g.add(eyeR);
    const lamp = NH.Parts.sph(0.19, glowMat, 10); lamp.position.y = 1.94; g.add(lamp);
    const glow = NH.Parts.glowSprite('#FFD166', 1.8, 0.3); glow.position.y = 1.96; g.add(glow);
    const ring = NH.Parts.torus(0.2, 0.03, wood, 10);
    ring.rotation.x = Math.PI / 2; ring.position.y = 2.06; g.add(ring);
    g.userData = { lamp, glow, catLamp: true };
    NH.Parts.addOutline(g, 0.16, 1.05);
    return g;
  },

  flowerBed(rand){
    const g = new THREE.Group();
    const wood = NH.Parts.clay('#9C6B45');
    const soil = NH.Parts.clay('#5B3A15');
    const green = NH.Parts.clay('#4FA96B');
    const C = ['#FFB3C6', '#FBBF24', '#FF8FAB', '#A3E635'];
    const box = NH.Parts.box(1.5, 0.42, 0.9, wood); box.position.y = 0.21; g.add(box);
    const rim = NH.Parts.box(1.6, 0.1, 1.0, NH.Parts.clay('#7C4D25')); rim.position.y = 0.44; g.add(rim);
    const so = NH.Parts.box(1.36, 0.06, 0.76, soil); so.position.y = 0.46; g.add(so);
    for (let i = 0; i < 5; i++){
      const x = -0.56 + i * 0.28;
      const st = NH.Parts.cyl(0.03, 0.04, 0.26, green, 5);
      st.position.set(x, 0.6, (rand() - 0.5) * 0.4); g.add(st);
      const fl = NH.Parts.sph(0.09 + rand() * 0.03, NH.Parts.clay(C[i % C.length]), 7);
      fl.position.set(x + (rand() - 0.5) * 0.08, 0.76, (rand() - 0.5) * 0.4); g.add(fl);
    }
    const leaf = NH.Parts.ico(0.16, green, 0); leaf.position.set(0.62, 0.56, 0.2); leaf.scale.set(1, 0.6, 1); g.add(leaf);
    NH.Parts.addOutline(g, 0.16, 1.05);
    return g;
  },

  /* ================= 해금 ================= */
  unlock(id){
    const d = this.def(id);
    if (!d) return false;
    if (this.unlocked(id)) return false;
    const c = this.check(d);
    if (!c.preOk){
      NH.Audio.error();
      NH.UI.toast('선행 해금이 필요합니다 · ' + (d.pre || []).map(p => (this.def(p) || {}).name || (p === 'mill' ? '목재 제재소' : p)).join(' → '), 'warn');
      return false;
    }
    if (!c.ok){
      NH.Audio.error();
      NH.UI.toast('재료 부족 · ' + this.shortText(d, c), 'warn');
      return false;
    }
    for (const k in (d.cost || {})) this.take(k, d.cost[k]);
    if (d.alt){
      if (this.have('sparkle') >= d.alt.sparkle) this.take('sparkle', d.alt.sparkle);
      else this.take('stamp', d.alt.stamp);
    }
    this.st().steps[id] = true;
    NH.Progress.save();
    this.spawnBuilding(d);
    NH.UI.toast('뿅! ' + d.name + ' 완성 · 발판 효과: ' + d.effect, 'gold');
    NH.UI.updateAll();
    this.refreshPanel();
    return true;
  },

  /* ================= 발판 효과 ================= */
  buffActive(){ return this.st().buff > 0.01; },
  buffLeft(){ return Math.max(0, this.st().buff || 0); },

  firePad(id){
    const d = this.def(id);
    const rec = this.builds[id];
    if (!d || !rec || !rec.pad) return;
    const st = this.st();
    if ((st.cd[id] || 0) > 0) return;
    st.cd[id] = d.cd;
    st.uses[id] = (st.uses[id] || 0) + 1;
    const padY = NH.World.getGroundHeight(rec.padX, rec.padZ);
    const padPos = new THREE.Vector3(rec.padX, padY + 0.15, rec.padZ);
    if (id === 'bakery') this.padBakery(d, rec, padPos);
    else if (id === 'post') this.padPost(d, rec, padPos);
    else this.padStore(d, rec, padPos);
    NH.Progress.save();
  },

  padBakery(d, rec, p){
    const h = NH.Hero;
    const heal = Math.max(6, Math.round(h.maxHp * d.heal));
    const before = h.hp;
    h.hp = Math.min(h.maxHp, h.hp + heal);
    const real = Math.round(h.hp - before);
    this.st().buff = Math.max(this.st().buff, d.buff);
    NH.FX.ring(p.clone().setY(p.y - 0.06), '#FFE3E8', { to: 5.2, life: 0.9, from: 0.4, fade: 0.85 });
    NH.FX.ring(p.clone().setY(p.y - 0.04), '#FF8FAB', { to: 3.4, life: 0.7, from: 0.2, fade: 0.9 });
    NH.FX.spawnSparks(p.clone().add(new THREE.Vector3(0, 0.6, 0)), '#FFD9E0', 20, { speed: 3.2, up: 4.4, life: 0.9, gravity: -1.2 });
    NH.FX.spawnSparks(p.clone().add(new THREE.Vector3(0, 1.2, 0)), '#FFFBEB', 12, { speed: 2.4, up: 4.0, life: 0.8, gravity: -1.0 });
    if (real > 0) NH.FX.floatText(h.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), '+' + real + ' HP', 'heal', { life: 1.0 });
    /* 차양 살랑 · 간판 흔들림 */
    if (rec.group && rec.group.userData){
      const u = rec.group.userData;
      u.swing = 1;
      if (u.breads) for (const b of u.breads) b.userData.hop = 1;
      if (u.smoke) for (const s of u.smoke) s.userData.puff = 1;
    }
    NH.Audio.pad('heal');
    NH.UI.toast('뿅! 냥이 베이커리 · 체력 +' + real + ' · 채집·이동 리듬 ' + d.buff + '초', 'good');
    NH.UI.hint('따끈한 간식 힌트 · 캣닢 젤리 캔디 120골드 · 마따따비 츄르 150골드', 2400);
    this.refreshPanel();
  },

  _questTarget(){
    const q = NH.Progress.quest();
    if (!q) return null;
    const h = NH.Hero;
    if (q.type === 'wood' || q.type === 'ore'){
      const woodQ = q.type === 'wood';
      let best = null, bd = 1e9;
      for (const n of NH.World.nodes){
        if (!n.alive) continue;
        if (woodQ ? !NH.World.isTreeKind(n.kind) : n.kind !== 'ore') continue;
        const dd = Math.hypot(n.x - h.pos.x, n.z - h.pos.z);
        if (dd < bd){ bd = dd; best = n; }
      }
      return best ? { x: best.x, z: best.z, label: woodQ ? '나무 채집' : '광석 채집' } : null;
    }
    if (q.type === 'kill'){
      let best = null, bd = 1e9;
      for (const e of NH.Enemies.list){
        if (!e.alive) continue;
        const dd = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z);
        if (dd < bd){ bd = dd; best = e; }
      }
      return best ? { x: best.pos.x, z: best.pos.z, label: '몬스터 사냥' } : null;
    }
    if (q.type === 'supply' && NH.World.town) return { x: NH.World.town.forge.x, z: NH.World.town.forge.z, label: '대장간 납품' };
    if (q.type === 'settle' && NH.World.town) return { x: NH.World.town.delivery.x, z: NH.World.town.delivery.z, label: '납품소 정산' };
    if (q.type === 'build'){
      const need = q.target === 1 ? 'forge' : q.target === 2 ? 'warehouse' : 'altar';
      const b = NH.World.buildings[need];
      if (b) return { x: b.x, z: b.z, label: '건설 부지' };
    }
    if (q.type === 'boss'){
      const zi = NH_DATA.ZONES[Math.max(0, Math.min(NH_DATA.ZONES.length - 1, (q.target | 0) - 1))];
      if (zi) return { x: zi.boss.x, z: zi.boss.z, label: zi.short + ' 보스' };
    }
    return null;
  },

  padPost(d, rec, p){
    const h = NH.Hero;
    const cands = [];
    const qt = this._questTarget();
    if (qt) cands.push(qt);
    const q = NH.Progress.quest();
    if (q) cands.push({ x: 0, z: 0, label: '마을 광장 퀘스트' });
    if (NH.Nyang910){
      if (NH.Nyang910.bell) cands.push({ x: NH.Nyang910.bell.x, z: NH.Nyang910.bell.z, label: '방울 리듬 (20초)' });
      if (NH.Nyang910.paw) cands.push({ x: NH.Nyang910.paw.x, z: NH.Nyang910.paw.z, label: '숨은 발자국 (30초)' });
    }
    if (NH.World.town && NH.World.town.portal) cands.push({ x: NH.World.town.portal.x, z: NH.World.town.portal.z, label: '던전 포털' });
    let best = null, bd = 1e9;
    for (const c of cands){
      const dd = Math.hypot(c.x - h.pos.x, c.z - h.pos.z);
      if (dd < bd){ bd = dd; best = c; }
    }
    /* 깃발·종 반응 */
    if (rec.group && rec.group.userData){
      rec.group.userData.swing = 1;
      rec.group.userData.bellRing = 1;
    }
    NH.FX.ring(p.clone().setY(p.y - 0.06), '#9FD8C8', { to: 4.8, life: 0.9, from: 0.3, fade: 0.85 });
    NH.FX.spawnSparks(p.clone().add(new THREE.Vector3(0, 0.8, 0)), '#BFF3E4', 16, { speed: 3.0, up: 4.2, life: 0.8, gravity: -1.1 });
    NH.Audio.pad('speed');
    if (!best){
      NH.UI.toast('전령 초소 · 지금은 안내할 동선이 없어요. 마을 광장에서 퀘스트를 확인하세요', 'warn');
      this.refreshPanel();
      return;
    }
    this.guideTrail(best.x, best.z);
    NH.FX.floatText(h.pos.clone().add(new THREE.Vector3(0, 2.4, 0)), best.label, 'gold', { life: 1.3, size: 18, vy: 1.2 });
    NH.UI.toast('전령 안내 · ' + best.label + ' ' + Math.round(bd) + 'm · 발바닥 길을 따라가세요', 'good');
    NH.UI.hint('전령이 동선을 알려 줬어요 · ' + best.label, 2200);
    this.refreshPanel();
  },

  guideTrail(tx, tz){
    const W = NH.World;
    for (const m of this.guideMarks) (W.overworldGroup || W.scene).remove(m.group);
    this.guideMarks = [];
    const h = NH.Hero;
    const dx = tx - h.pos.x, dz = tz - h.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.6) return;
    const n = Math.min(7, Math.max(3, Math.round(Math.min(dist, 18) / 2.6)));
    const ux = dx / dist, uz = dz / dist;
    for (let i = 1; i <= n; i++){
      const x = h.pos.x + ux * i * 2.4, z = h.pos.z + uz * i * 2.4;
      const g = NH.Props910.pawMarker(i === n ? '#FFD166' : '#9FD8C8');
      g.position.set(x, W.getGroundHeight(x, z) + 0.05, z);
      g.rotation.y = Math.atan2(ux, uz);
      if (g.userData && g.userData.halo) g.userData.halo.material.opacity = 0.36;
      (W.overworldGroup || W.scene).add(g);
      this.guideMarks.push({ group: g, x, z, i });
    }
    this._guideT = 7.0;
  },

  padStore(d, rec, p){
    if (rec.group && rec.group.userData) rec.group.userData.swing = 1;
    NH.FX.ring(p.clone().setY(p.y - 0.06), '#FFF3D6', { to: 4.6, life: 0.9, from: 0.3, fade: 0.85 });
    NH.FX.spawnSparks(p.clone().add(new THREE.Vector3(0, 0.7, 0)), '#F2B33D', 20, { speed: 3.0, up: 4.2, life: 0.85, gravity: -1.1 });
    NH.FX.spawnSparks(p.clone().add(new THREE.Vector3(0, 1.0, 0)), '#C4B5FD', 10, { speed: 2.2, up: 3.6, life: 0.9, gravity: -1.0 });
    NH.Audio.buy();
    NH.UI.toast('냥이 잡화점 · 신규 아이템 5종 활용 안내', 'gold');
    this.showGuide(d);
    this.refreshPanel();
  },

  showGuide(d){
    if (!this._panel){
      const el = document.createElement('div');
      el.id = 'n11Guide';
      el.style.cssText = 'position:fixed;left:50%;top:calc(228px + env(safe-area-inset-top,0px));transform:translateX(-50%);' +
        'z-index:44;pointer-events:none;display:none;width:min(320px,calc(100vw - 32px));' +
        'background:linear-gradient(180deg,#FFFBEB,#FFF3E0);border:2.5px solid #111827;border-radius:18px;' +
        'box-shadow:0 4px 0 #111827,0 10px 24px rgba(43,30,22,.28);padding:10px 12px;' +
        'font-family:Jua,Pretendard,sans-serif;color:#2B1E16;';
      document.body.appendChild(el);
      this._panel = el;
    }
    const rows = (NH_DATA.STREET911_GUIDE || []).map(it =>
      '<div style="display:flex;align-items:center;gap:7px;padding:3px 0">' +
      '<i style="width:20px;height:20px;display:flex;flex:none">' + (NH.UI.itemIcon ? NH.UI.itemIcon(it.icon) : '') + '</i>' +
      '<span style="font-size:11.5px;font-weight:800;letter-spacing:-.2px">' + it.text + '</span></div>').join('');
    const jelly = this.have('spore_jelly');
    this._panel.innerHTML =
      '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">' +
      '<b style="font-size:13px;color:#8A530F">' + d.name + ' · 젤리 공방</b>' +
      '<span style="margin-left:auto;font-size:10.5px;font-weight:900;color:#7C4D25">보유 젤리 ' + NH.Util.fmt(jelly) + '</span></div>' +
      rows +
      '<div style="margin-top:5px;border-top:1px dashed #D4A373;padding-top:5px;font-size:10.5px;font-weight:800;color:#6B5546">' +
      '포자 젤리 5개 → 반짝이 방울 1개 교환은 발판 옆 [잡화점] 창에서</div>';
    this._panel.style.display = 'block';
    clearTimeout(this._guideHide);
    this._guideHide = setTimeout(() => { if (this._panel) this._panel.style.display = 'none'; }, 6500);
  },

  exchangeJelly(n){
    const st = this.st();
    n = n == null ? 1 : Math.max(1, n | 0);
    const need = 5 * n;
    const have = this.have('spore_jelly');
    if (have < need){
      NH.Audio.error();
      NH.UI.toast('포자 젤리가 ' + (need - have) + '개 부족합니다 (5개 → 반짝이 방울 1개)', 'warn');
      return false;
    }
    this.take('spore_jelly', need);
    if (NH.Nyang910) NH.Nyang910.st().sparkle += n;
    st.exchanged += n;
    NH.Audio.buy();
    NH.UI.toast('교환 완료 · 포자 젤리 ' + need + '개 → 반짝이 방울 ' + n + '개', 'good');
    NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), '#FFD166', 18, { speed: 3, up: 4.2, life: 0.8 });
    NH.Progress.save();
    NH.UI.updateAll();
    this.refreshPanel();
    return true;
  },

  /* ================= UI ================= */
  streetHTML(){
    const next = this.nextDef();
    let h = '<div class="sec-title">마을 거리 · 점증 순차 해금</div>';
    h += '<div class="note" style="margin-bottom:6px">목재 제재소에서 제재한 <b>목판</b>과 필드에서 벌목한 <b>원목</b>으로 거리 건물을 세웁니다. 해금하면 발판 효과가 열립니다.</div>';
    for (const d of NH_DATA.STREET911){
      const done = this.unlocked(d.id);
      const c = done ? null : this.check(d);
      const rec = this.builds[d.id] || {};
      const isNext = next && next.id === d.id;
      h += '<div class="bcard n11-card' + (done ? ' done' : '') + '" style="--n11c:' + d.color + '">';
      h += '<div class="bhead"><div class="bico n11-ico" style="background:' + d.soft + ';border-color:' + d.deep + '">' +
        '<span class="n11-badge">' + d.stage + '</span></div>' +
        '<div class="bname"><b>' + d.name + ' <span class="now">' + d.sub + '</span></b>' +
        '<small>' + d.detail + '</small></div>' +
        (done ? '<em class="n11-state done">해금 완료</em>' : isNext ? '<em class="n11-state next">다음 차례</em>' : '<em class="n11-state">준비 중</em>') +
        '</div>';
      if (done){
        const cd = Math.ceil(this.st().cd[d.id] || 0);
        h += '<div class="cost" style="margin-top:6px"><span class="ok">발판 효과: ' + d.effect + '</span>' +
          '<span class="ok">쿨타임 ' + d.cd + '초</span><span>이용 ' + this.uses(d.id) + '회</span></div>';
        if (cd > 0) h += '<div class="note" style="margin-top:4px;color:#9F1239">발판 재충전까지 ' + cd + '초</div>';
        if (d.id === 'store'){
          const have = this.have('spore_jelly');
          h += '<div class="cost" style="margin-top:5px"><span class="' + (have >= 5 ? 'ok' : 'no') + '">포자 젤리 ' + NH.Util.fmt(have) + ' / 5</span></div>' +
            '<button class="big-btn ' + (have >= 5 ? 'alt' : 'dim') + '" data-act="n11_exchange" data-n="1">포자 젤리 5 → 반짝이 방울 1 교환</button>';
        }
      } else {
        h += '<div class="cost" style="margin-top:6px">' + this.costChips(d, c) + '</div>';
        const preNames = (d.pre || []).map(p => (this.def(p) || {}).name || (p === 'mill' ? '목재 제재소' : p)).join(' · ');
        if (preNames) h += '<div class="note" style="margin:2px 0 0">선행: ' + preNames + (c.preOk ? ' ✓' : ' (미해금)') + '</div>';
        if (!c.ok) h += '<div class="note" style="margin:2px 0 0;color:#9F1239">' + this.shortText(d, c) + '</div>';
        h += '<button class="big-btn ' + (c.ok ? 'alt' : 'dim') + '" data-act="n11_unlock" data-id="' + d.id + '">해금하기 <small>' + (c.ok ? '뿅! 하고 완성' : '재료 모으기') + '</small></button>';
      }
      h += '</div>';
    }
    h += '<div class="note" style="margin-top:6px">발판은 건물 앞 광장 쪽에 있습니다 · 가까이 서면 자동으로 효과가 발동합니다.</div>';
    return h;
  },

  buildPanel(){ /* 9-11차: 전용 HUD 없음 (안내 칩만 사용) */ },

  refreshPanel(){
    try {
      if (NH.UI.modalOpen && NH.UI._modalSource === 'street911') NH.UI.openModal(this.streetHTML(), '마을 거리');
      else if (NH.UI.sheetOpen && NH.UI.panel === 'build') NH.UI.renderPanel();
    } catch (e){}
  },

  open(){
    if (!NH.Progress.state.n11) this.st();
    NH.Audio.ui();
    NH.UI._modalSource = 'street911';
    NH.UI.openModal(this.streetHTML(), '마을 거리');
  },

  onAct(act, b){
    if (!act) return false;
    if (act === 'n11_unlock'){
      this.unlock(b.dataset.id);
      if (NH.UI.modalOpen && NH.UI._modalSource === 'street911') this.refreshPanel();
      return true;
    }
    if (act === 'n11_open'){ this.open(); return true; }
    if (act === 'n11_exchange'){ this.exchangeJelly(parseInt(b.dataset.n || '1', 10)); return true; }
    return false;
  },

  /* ================= 매 프레임 ================= */
  update(dt, t){
    const st = this.st();
    /* 리듬 버프 · 쿨타임 */
    if (st.buff > 0){
      st.buff = Math.max(0, st.buff - dt);
      if (st.buff === 0) NH.UI.toast('베이커리 리듬 버프가 끝났어요', 'warn');
    }
    for (const id in st.cd){
      if (st.cd[id] > 0) st.cd[id] = Math.max(0, st.cd[id] - dt);
    }
    /* 생성 애니메이션 */
    for (let i = this.pops.length - 1; i >= 0; i--){
      const po = this.pops[i];
      po.t += dt;
      const k = Math.min(1, po.t / 0.62);
      const e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   /* easeOutBack 근사 */
      const s = 1.3 * Math.max(0.05, e);
      if (po.rec.group) po.rec.group.scale.setScalar(s);
      if (po.rec.pad) po.rec.pad.scale.setScalar(Math.min(1, 0.4 + k * 0.9));
      if (k >= 1){
        if (po.rec.group) po.rec.group.scale.setScalar(1.3);
        if (po.rec.pad) po.rec.pad.scale.setScalar(1);
        this.pops.splice(i, 1);
      }
    }
    /* 건물 연출 */
    const h = NH.Hero;
    for (const id in this.builds){
      const rec = this.builds[id];
      if (rec.plot) this._animPlot(rec, dt, t);
      /* 공사 터 안내 · 게시판 앞에 서면 자동으로 해금 창 */
      if (rec.plot && h && !h.dead){
        const frontX = rec.plot.position.x + Math.sin(rec.rot) * 2.6;
        const frontZ = rec.plot.position.z + Math.cos(rec.rot) * 2.6;
        const fd = Math.hypot(h.pos.x - frontX, h.pos.z - frontZ);
        const busy = NH.Input.locked || NH.UI.modalOpen || NH.UI.sheetOpen;
        this._plotDwell = this._plotDwell || {};
        if (fd < 2.4 && NH.Game.started && !busy &&
            (NH.Game.elapsed > (NH.UI.sheetCooldown || 0)) &&
            h._autoOpenOk && h._autoOpenOk('n11_' + rec.def.id, frontX, frontZ, 2.4)){
          this._plotDwell[id] = (this._plotDwell[id] || 0) + dt;
          if (this._plotDwell[id] > 0.45){
            this._plotDwell[id] = 0;
            h._markAutoOpen('n11_' + rec.def.id, frontX, frontZ);
            NH.UI.hint('');
            this.open();
          }
        } else if (fd >= 2.4 || busy) this._plotDwell[id] = 0;
      }
      if (!rec.group) continue;
      const u = rec.group.userData || {};
      const near = Math.hypot(rec.x - h.pos.x, rec.z - h.pos.z);
      const dist = near;
      if (u.awning) u.awning.rotation.z = Math.sin(t * 1.4 + rec.x) * 0.035 + (u.swing || 0) * Math.sin(t * 12) * 0.09;
      if (u.sign) u.sign.rotation.z = Math.sin(t * 1.7 + rec.z) * 0.02 + (u.swing || 0) * Math.sin(t * 14) * 0.06;
      if (u.flag) u.flag.rotation.y = Math.sin(t * 2.4 + rec.x) * 0.18 + (u.swing || 0) * Math.sin(t * 16) * 0.3;
      if (u.bell) u.bell.rotation.z = Math.sin(t * 2.8) * 0.05 + (u.bellRing || 0) * Math.sin(t * 22) * 0.4;
      if (u.lampGlow && u.lampGlow.material) u.lampGlow.material.opacity = 0.26 + Math.abs(Math.sin(t * 2.0 + rec.z)) * 0.1;
      if (u.pigeon) u.pigeon.position.y = 2.86 + Math.abs(Math.sin(t * 1.6)) * 0.04;
      if (u.shelf) u.shelf.rotation.y = Math.sin(t * 0.9) * 0.012 + (u.swing || 0) * Math.sin(t * 9) * 0.03;
      if (u.breads) for (const b of u.breads){
        if (b.userData.hop > 0){
          b.userData.hop = Math.max(0, b.userData.hop - dt * 2.4);
          b.position.y = 0.98 + Math.sin(b.userData.hop * 8) * 0.06 * b.userData.hop;
        }
      }
      if (u.smoke) for (let i = 0; i < u.smoke.length; i++){
        const s = u.smoke[i];
        s.position.y = 3.5 + i * 0.26 + Math.sin(t * 1.1 + i) * 0.05;
        if (s.material) s.material.opacity = 0.32 - i * 0.07;
      }
      if (u.swing > 0) u.swing = Math.max(0, u.swing - dt * 2.2);
      if (u.bellRing > 0) u.bellRing = Math.max(0, u.bellRing - dt * 1.6);
      /* 발판 링 펄스 */
      if (rec.pad && rec.pad.userData){
        const pu = rec.pad.userData;
        const ready = (st.cd[id] || 0) <= 0;
        if (pu.ring) pu.ring.material.opacity = ready ? 0.3 + Math.abs(Math.sin(t * 2.2 + rec.x)) * 0.2 : 0.14;
        if (pu.glow) pu.glow.material.opacity = ready ? 0.16 + Math.abs(Math.sin(t * 1.7)) * 0.1 : 0.07;
      }
      /* 발판 접촉 */
      if (rec.pad && h && !h.dead && NH.Game.started){
        const pd = Math.hypot(h.pos.x - rec.padX, h.pos.z - rec.padZ);
        if (pd < 1.9){
          if (!this._inside[id]){
            this._inside[id] = true;
            this.firePad(id);
          }
        } else if (pd > 2.6) this._inside[id] = false;
      }
    }
    /* 가장 가까운 1개 건물만 슬림 힌트 (중복·연타 방지) */
    if (h && !h.dead && NH.Game.started && !NH.Input.locked && !NH.UI.modalOpen && !NH.UI.sheetOpen){
      let best = null, bd = 4.6, bestPlot = false;
      for (const id in this.builds){
        const rec = this.builds[id];
        if (!rec.def) continue;
        let anchorX, anchorZ;
        if (rec.plot){
          anchorX = rec.plot.position.x + Math.sin(rec.rot) * 2.4;
          anchorZ = rec.plot.position.z + Math.cos(rec.rot) * 2.4;
        } else {
          anchorX = rec.padX != null ? rec.padX : rec.x;
          anchorZ = rec.padZ != null ? rec.padZ : rec.z;
        }
        const dd = Math.hypot(h.pos.x - anchorX, h.pos.z - anchorZ);
        if (dd < bd){ bd = dd; best = rec; bestPlot = !!rec.plot; }
      }
      if (best) this._nearHint(best.def, bestPlot);
    }
    /* 가로등 · 화단 */
    for (const g of this.lamps){
      const u = g.userData || {};
      if (u.lamp && u.lamp.material) u.lamp.material.emissiveIntensity = 0.4 + Math.abs(Math.sin(t * 1.8 + g.position.x)) * 0.14;
      if (u.glow && u.glow.material) u.glow.material.opacity = 0.24 + Math.abs(Math.sin(t * 1.5 + g.position.z)) * 0.1;
    }
    /* 발자국 안내 페이드 */
    if (this.guideMarks.length){
      this._guideT -= dt;
      const k = Math.max(0, Math.min(1, this._guideT / 7));
      for (const m of this.guideMarks){
        const u = m.group.userData || {};
        if (u.halo) u.halo.material.opacity = 0.34 * k;
        m.group.visible = this._guideT > 0;
      }
      if (this._guideT <= 0){
        for (const m of this.guideMarks) (NH.World.overworldGroup || NH.World.scene).remove(m.group);
        this.guideMarks = [];
      }
    }
  },

  _animPlot(rec, dt, t){
    const g = rec.plot;
    if (!g || !g.userData) return;
    const u = g.userData;
    if (u.ring) u.ring.material.opacity = 0.22 + Math.abs(Math.sin(t * 1.9 + rec.z)) * 0.14;
    if (u.glow) u.glow.material.opacity = 0.12 + Math.abs(Math.sin(t * 1.4)) * 0.08;
  },

  _nearHint(d, isPlot){
    const now = NH.Game.elapsed;
    if (now - this._hintAt < 1.8) return;
    this._hintAt = now;
    const h = NH.Hero;
    if (isPlot){
      const c = this.check(d);
      const short = c.ok ? '바로 해금할 수 있어요' : this.shortText(d, c);
      NH.UI.hint(d.name + ' 공사 터 · ' + short, 1500);
      return;
    }
    const st = this.st();
    const cd = Math.ceil(st.cd[d.id] || 0);
    if (cd > 0) NH.UI.hint(d.name + ' 발판 재충전 ' + cd + '초', 1200);
    else NH.UI.hint(d.name + ' 발판 · ' + d.effect, 1400);
  }
};
