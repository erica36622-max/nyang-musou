/* ============================================================
 * 냥이 무쌍 · 9-4차 땅 확장 (드림데일식 타일 팝업 4곳)
 *  - 외곽 4곳에 미해금 확장 부지: 안쪽은 통나무로 막고 앞쪽 납품 존에서만 재료 투입
 *  - 0.08초마다 3D 재료가 2차 베지어(C.y = max + 3.2) '쇽-쇽-쇽' 비행
 *  - 100% 달성 시 EaseOutBack 연출로 새 땅 + 시설이 솟아오른다
 *  - 해금 후 고급 재료 소비처(허니브레드 · 연금 강화 · 방어구 승급 · 룬 각성)가 열린다
 * ============================================================ */
window.NH = window.NH || {};

NH.Land = {
  sites: [],
  uiCd: 0,
  dwell: 0,

  defs(){
    return [
      {
        id: 'honey', name: '벌꿀 숲 다리', facility: '허니브레드 제작소',
        color: '#F5B82E', glow: '#FFC93C', anchor: { x: 34, z: 8 },
        desc: '동쪽 벌꿀 숲으로 놓인 나무다리. 벚꽃 원목과 벌꿀로 허니브레드를 굽는다.',
        cost: [['log_cherry', 5], ['honey', 6], ['wood', 18], ['plank', 3]],
        recipe: {
          kind: 'craft', key: 'bread', label: '허니브레드 굽기', max: 5,
          cost: [['honey', 3], ['log_cherry', 1]],
          desc: 'HP가 40% 아래로 떨어지면 자동으로 먹어 최대 체력의 55%를 회복한다.',
          effect: '제작 n개 보유 · 회복 + 공격력 10%(20초)'
        }
      },
      {
        id: 'mine', name: '금광·버섯 동굴', facility: '연금·강화 제단',
        color: '#34D399', glow: '#7CFFB2', anchor: { x: -28, z: -22 },
        desc: '북서쪽 폐금광 입구. 화석 원목과 유황으로 영구 강화약을 달인다.',
        cost: [['log_fossil', 5], ['sulfur', 5], ['ore', 16], ['iron_ingot', 3]],
        recipe: {
          kind: 'upgrade', key: 'alchemy', label: '영구 공격 강화', max: 10,
          cost: [['sulfur', 3], ['obsidian', 2], ['log_flame', 1]],
          desc: '연금술로 공격력을 영구히 +1.5%씩 끌어올린다. (최대 10회)',
          effect: '공격력 +1.5% / 회'
        }
      },
      {
        id: 'ranch', name: '양털 목장', facility: '방어구 승급소',
        color: '#A5B4FC', glow: '#D8DCFF', anchor: { x: 10, z: 34 },
        desc: '남서쪽 언덕 목장. 서리 원목과 양털로 갑옷을 수선·승급한다.',
        cost: [['log_frost', 5], ['wool', 6], ['stone', 18], ['frost_crystal', 4]],
        recipe: {
          kind: 'upgrade', key: 'armor', label: '방어구 승급', max: 10,
          cost: [['wool', 4], ['iron_ingot', 2], ['log_frost', 1]],
          desc: '갑옷을 덧대 최대 체력을 영구히 +2.5%씩 올린다. (최대 10회)',
          effect: '최대 체력 +2.5% / 회'
        }
      },
      {
        id: 'rune', name: '고대 룬 성소', facility: '고대 룬 각성단',
        color: '#FFD166', glow: '#FFE9A8', anchor: { x: 18, z: -32 },
        desc: '던전과 보스로 이어지는 길목의 옛 성소. 심연 결정과 별빛 원목으로 룬을 깨운다.',
        cost: [['log_star', 5], ['abyss_crystal', 6], ['rune_tablet', 2], ['obsidian', 5]],
        recipe: {
          kind: 'upgrade', key: 'rune', label: '룬 스킬 각성', max: 8,
          cost: [['abyss_crystal', 3], ['log_star', 2], ['rune_tablet', 1]],
          desc: '룬의 힘을 깨워 공격 속도 +2%, 치명타 +0.6%씩 영구히 얻는다. (최대 8회)',
          effect: '공속 +2% · 치명타 +0.6% / 회'
        }
      }
    ];
  },

  def(id){ return this.defs().find(d => d.id === id) || null; },

  state(){
    const s = NH.Progress.state;
    s.land = s.land || {};
    s.land.unlocked = s.land.unlocked || {};
    s.land.spent = s.land.spent || {};
    s.land.alchemy = s.land.alchemy || 0;
    s.land.armor = s.land.armor || 0;
    s.land.rune = s.land.rune || 0;
    s.land.bread = s.land.bread || 0;
    return s.land;
  },

  /* ---------------- 월드 배치 ---------------- */
  init(){
    this.sites = [];
    const st = this.state();
    for (const def of this.defs()){
      const pos = this.findSpot(def.anchor, def.id);
      const site = {
        def, x: pos.x, z: pos.z, y: NH.World.getGroundHeight(pos.x, pos.z),
        rot: Math.atan2(-pos.x, -pos.z),       /* 마을 중앙을 바라본다 */
        group: null, facility: null, obstacle: null, arc: null, mark: null,
        label: null, acc: 0, done: !!st.unlocked[def.id], phase: 'idle', riseT: 0,
        pop: null, dwell: 0, opened: 0, uiWait: 0
      };
      this.sites.push(site);
      if (site.done) this.spawnFacility(site, true);
      else this.spawnPlot(site);
    }
    return this;
  },

  /* 부지 자리 찾기 — 길·나무·물·다른 부지와 겹치지 않는 들판 */
  findSpot(anchor, selfId){
    const W = NH.World;
    const ok = (x, z) => {
      if (W.zoneAt(x, z) !== -1) return false;
      if (x < W.getCoastlineX(z) + 7) return false;
      if (W.getGroundHeight(x, z) < W.beach.waterY + 0.2) return false;
      if (W.nearRoad(x, z, 4.8)) return false;
      if (W.blockedAt(x, z, 3.1)) return false;
      if (W.inFarmArea && W.inFarmArea(x, z)) return false;
      for (const n of W.nodes){ if (Math.hypot(n.x - x, n.z - z) < 4.2) return false; }
      for (const c of W.chests){ if (Math.hypot(c.x - x, c.z - z) < 4.2) return false; }
      for (const zi of NH_DATA.ZONES){ if (Math.hypot(zi.gate.x - x, zi.gate.z - z) < 9) return false; }
      for (const s of this.sites){
        if (s.def.id === selfId) continue;
        if (Math.hypot(s.x - x, s.z - z) < 17) return false;
      }
      return true;
    };
    if (ok(anchor.x, anchor.z)) return { x: anchor.x, z: anchor.z };
    for (let r = 2; r <= 16; r += 2){
      for (let i = 0; i < 16; i++){
        const a = (i / 16) * Math.PI * 2;
        const x = anchor.x + Math.cos(a) * r, z = anchor.z + Math.sin(a) * r;
        if (ok(x, z)) return { x, z };
      }
    }
    return { x: anchor.x, z: anchor.z };
  },

  addToWorld(obj){
    if (NH.World.overworldGroup) NH.World.overworldGroup.add(obj);
    else NH.World.scene.add(obj);
  },

  front(site){
    /* 부지 중심에서 마을 쪽(안쪽 차단 반대편) 납품 존 */
    return { x: site.x + Math.sin(site.rot) * 3.5, z: site.z + Math.cos(site.rot) * 3.5, r: 2.1 };
  },

  spawnPlot(site){
    const g = NH.Props.landPlot(site.def);
    g.position.set(site.x, site.y, site.z);
    g.rotation.y = site.rot;
    g.scale.setScalar(1.08);   /* 11차 C: 마을 건물 체급에 맞춰 축소 해제 */
    this.addToWorld(g);
    site.group = g;
    /* 안쪽(통나무 더미)은 못 지나가게 막는다 */
    site.obstacle = { type: 'circle', x: site.x, z: site.z, r: 2.15 };
    NH.World.obstacles.push(site.obstacle);
    /* 납품 존 표식 */
    const f = this.front(site);
    const mark = NH.Props.depositMark(site.def.color);
    mark.position.set(f.x, NH.World.getGroundHeight(f.x, f.z) + 0.04, f.z);
    mark.scale.setScalar(1.15);
    this.addToWorld(mark);
    site.mark = mark;
    /* 진행률 링 (땅 위 부채꼴) */
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(1.95, 2.2, 48, 1, 0, 0.001),
      new THREE.MeshBasicMaterial({ color: site.def.color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(site.x, site.y + 0.24, site.z);
    this.addToWorld(arc);
    site.arc = arc;
    /* 이름 라벨 */
    const label = this.makeTag('🔒 ' + site.def.name, site.def.color);
    label.position.set(site.x, site.y + 2.9, site.z);
    label.scale.set(3.0, 0.75, 1);
    this.addToWorld(label);
    site.label = label;
    this.updateArc(site);
  },

  drawTag(c, text, color){
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const r = 34;
    g.fillStyle = 'rgba(12,15,30,0.9)';
    g.beginPath();
    g.moveTo(r, 8); g.lineTo(512 - r, 8); g.quadraticCurveTo(504, 8, 504, 8 + r);
    g.lineTo(504, 120 - r); g.quadraticCurveTo(504, 120, 512 - r, 120);
    g.lineTo(r, 120); g.quadraticCurveTo(8, 120, 8, 120 - r);
    g.lineTo(8, r + 8); g.quadraticCurveTo(8, 8, r, 8); g.fill();
    g.strokeStyle = color || '#FFD166'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#fff7e6'; g.font = 'bold 52px Jua, Pretendard, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 52;
    while (g.measureText(text).width > 452 && fs > 30){ fs -= 2; g.font = 'bold ' + fs + 'px Jua, Pretendard, sans-serif'; }
    g.fillText(text, 256, 62);
    /* 진행 바 — 퍼센트가 한눈에 읽히게 */
    const pctM = /(\d+)%$/.exec(text || '');
    if (pctM){
      const pct = Math.max(0, Math.min(100, parseInt(pctM[1], 10)));
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(60, 96, 392, 14);
      g.fillStyle = color || '#FFD166';
      g.fillRect(60, 96, Math.max(6, 392 * pct / 100), 14);
    }
  },

  makeTag(text, color){
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    this.drawTag(c, text, color);
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(8.8, 2.2, 1);
    sp.userData = { canvas: c, text, color };
    return sp;
  },

  setTag(sp, text, color){
    if (!sp) return;
    sp.userData.text = text;
    sp.userData.color = color;
    this.drawTag(sp.userData.canvas, text, color);
    sp.material.map.needsUpdate = true;
  },

  delivered(site){
    const spent = this.state().spent[site.def.id] || {};
    let n = 0;
    for (const c of site.def.cost) n += Math.min(c[1], spent[c[0]] || 0);
    return n;
  },
  total(site){
    let n = 0;
    for (const c of site.def.cost) n += c[1];
    return n;
  },

  updateArc(site){
    const p = this.total(site) ? this.delivered(site) / this.total(site) : 0;
    if (site.arc){
      site.arc.geometry.dispose();
      site.arc.geometry = new THREE.RingGeometry(1.95, 2.2, 48, 1, Math.PI / 2, Math.max(0.0001, p * Math.PI * 2));
      site.arc.visible = p > 0.001;
    }
    if (site.label){
      const pct = Math.round(p * 100);
      if (site._pct !== pct){
        site._pct = pct;
        this.setTag(site.label, site.def.name + '  ' + pct + '%', site.def.color);
      }
    }
  },

  /* 한 개 납품 */
  step(site){
    const def = site.def;
    const st = this.state();
    st.spent[def.id] = st.spent[def.id] || {};
    const spent = st.spent[def.id];
    let kind = null;
    for (const c of def.cost){
      if ((spent[c[0]] || 0) < c[1] && NH.Progress.matCount(c[0]) > 0){ kind = c[0]; break; }
    }
    if (!kind) return false;
    NH.Progress.takeMat(kind, 1);
    spent[kind] = (spent[kind] || 0) + 1;
    this.updateArc(site);
    this.spawnFly(site, kind);
    NH.UI.updateWallet();
    site.bump = 1;
    return true;
  },

  spawnFly(site, kind){
    const hero = NH.Hero;
    let mesh = null;
    try {
      const d = NH.Loot.defs[kind];
      if (d && d.build) mesh = d.build();
    } catch (e){ mesh = null; }
    if (!mesh){
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8), NH.Parts.clay('#E0C08A'));
      NH.Parts.addOutline(mesh, 0.1, 1.06);
    }
    mesh.traverse(o => { if (o.isMesh) o.castShadow = false; });
    const from = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.6, hero.pos.z);
    const to = new THREE.Vector3(site.x + (Math.random() - 0.5) * 1.4, site.y + 0.7, site.z + (Math.random() - 0.5) * 1.4);
    NH.Fly.add(mesh, from, to, {
      dur: 0.3, spin: 10,
      onArrive: () => {
        NH.FX.spawnSparks(to.clone(), site.def.glow || '#FFE066', 5, { speed: 2.0, up: 2.6, life: 0.35 });
        site.bump = 1;
      }
    });
    /* 9-13차: 연속 납품 피드백은 0.6초 간격으로 (단일 알림) */
    if (!NH.P913 || NH.P913.fxGate()) NH.Audio.wood();
  },

  /* 100% → 새 땅 + 시설이 EaseOutBack 으로 솟아오른다 */
  complete(site){
    const st = this.state();
    if (st.unlocked[site.def.id]) return;
    st.unlocked[site.def.id] = 1;
    site.done = true;
    const detach = (o) => { if (o && o.parent) o.parent.remove(o); };
    if (site.group){ detach(site.group); site.group = null; }
    if (site.arc){ detach(site.arc); site.arc = null; }
    if (site.mark){ detach(site.mark); site.mark = null; }
    if (site.label){ detach(site.label); site.label = null; }
    if (site.obstacle){
      const i = NH.World.obstacles.indexOf(site.obstacle);
      if (i >= 0) NH.World.obstacles.splice(i, 1);
      site.obstacle = null;
    }
    /* 개척 연출 */
    const c = new THREE.Vector3(site.x, site.y + 0.2, site.z);
    NH.FX.beam(c, '#FFFFFF', { height: 16, life: 1.2, r0: 0.6, r1: 3.2 });
    NH.FX.ring(c, site.def.color, { to: 11, life: 0.95, from: 0.3 });
    NH.FX.ring(c, '#FFFFFF', { to: 6, life: 0.6, from: 0.2 });
    NH.FX.spawnSparks(new THREE.Vector3(site.x, site.y + 1.4, site.z), site.def.color, 52, { speed: 7, up: 8, life: 1.15 });
    NH.FX.spawnSparks(new THREE.Vector3(site.x, site.y + 0.6, site.z), '#FFF7E6', 30, { speed: 4.4, up: 5.2, life: 0.9 });
    NH.FX.spawnDebris(new THREE.Vector3(site.x, site.y + 0.5, site.z), '#8A5A2E', 10, { size: 1.2 });
    NH.World.shake(0.34);
    NH.Audio.levelUp();
    NH.UI.toast(site.def.name + ' 개척 완료! ' + site.def.facility + NH.Util.josa(site.def.facility, '이가') + ' 생겼어요', 'gold');
    site.uiWait = 3.2;
    this.spawnFacility(site, false);
    NH.Progress.save();
  },

  spawnFacility(site, instant){
    const f = NH.Props.landFacility(site.def.id, site.def);
    f.position.set(site.x, site.y - (instant ? 0 : 2.6), site.z);
    f.rotation.y = site.rot;
    f.scale.setScalar(instant ? 1 : 0.02);
    this.addToWorld(f);
    site.facility = f;
    /* 시설도 통행 차단 */
    site.fObstacle = { type: 'circle', x: site.x, z: site.z, r: 2.35 };
    NH.World.obstacles.push(site.fObstacle);
    /* 시설 이름 표지 */
    const tag = this.makeTag(site.def.facility, site.def.color);
    tag.position.set(site.x, site.y + 4.4, site.z);
    tag.scale.set(3.2, 0.8, 1);
    this.addToWorld(tag);
    site.facilityTag = tag;
    if (!instant){
      site.pop = { t: 0, dur: 0.95, fromY: site.y - 2.6, toY: site.y };
      NH.FX.ring(new THREE.Vector3(site.x, site.y + 0.1, site.z), '#FFF7E6', { to: 7, life: 0.8, from: 0.3 });
    }
  },

  /* EaseOutBack */
  easeOutBack(k){
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
  },

  nearFacility(x, z){
    for (const s of this.sites){
      if (!s.done || !s.facility) continue;
      if (Math.hypot(x - s.x, z - s.z) < 4.3) return s;
    }
    return null;
  },

  update(dt, elapsed){
    const hero = NH.Hero;
    const st = this.state();
    for (const site of this.sites){
      /* 부지 반짝임 · 링 펄스 */
      if (site.group){
        const u = site.group.userData;
        if (u.glow) u.glow.material.opacity = 0.22 + Math.abs(Math.sin(elapsed * 2.1)) * 0.16;
        if (u.ring){ u.ring.material.opacity = 0.16 + Math.abs(Math.sin(elapsed * 1.8)) * 0.18; u.ring.rotation.z += dt * 0.35; }
        if (u.sprout){ u.sprout.rotation.z = Math.sin(elapsed * 1.7) * 0.09; u.sprout.scale.setScalar(0.92 + Math.sin(elapsed * 2.4) * 0.05); }
        if (u.flag) u.flag.rotation.y = Math.sin(elapsed * 1.3) * 0.16;
        if (site.bump > 0){
          site.bump = Math.max(0, site.bump - dt * 4);
          const k = 1 + Math.sin((1 - site.bump) * Math.PI) * 0.035 * site.bump;
          site.group.scale.setScalar(k);
        }
      }
      if (site.mark){
        const m = site.mark.userData;
        if (m && m.ring) m.ring.material.opacity = 0.3 + Math.abs(Math.sin(elapsed * 2.2)) * 0.28;
        if (m && m.arrow){ m.arrow.position.y = 0.6 + Math.sin(elapsed * 2.6) * 0.14; m.arrow.rotation.y = elapsed * 1.2; }
      }
      /* 미해금: 앞쪽 납품 존에 서면 0.08초마다 재료 투입 */
      if (!site.done){
        const f = this.front(site);
        const inside = hero && !hero.dead && NH.Game.started && Math.hypot(hero.pos.x - f.x, hero.pos.z - f.z) < f.r;
        if (inside){
          site.acc += dt;
          if (site.acc >= 0.08){
            site.acc = 0;
            if (!this.step(site)){
              site.acc = 0.08;
              if (!site.warned || elapsed - site.warned > 5){
                site.warned = elapsed;
                const lack = site.def.cost.find(c => (st.spent[site.def.id] || {})[c[0]] < c[1]) || site.def.cost[0];
                const lackNm = NH.UI.itemName(lack[0]); NH.UI.toast(lackNm + NH.Util.josa(lackNm, '이가') + ' 부족해요 · ' + this.delivered(site) + '/' + this.total(site) + '개 투입', 'warn');
              }
            }
          }
          if (this.delivered(site) >= this.total(site)) this.complete(site);
        } else site.acc = 0;
      } else {
        /* 해금 시설: 가까이 0.6초 머무르면 제작/강화 창 */
        if (site.pop){
          site.pop.t += dt;
          const k = Math.min(1, site.pop.t / site.pop.dur);
          const e = this.easeOutBack(k);
          site.facility.position.y = site.pop.fromY + (site.pop.toY - site.pop.fromY) * e;
          site.facility.scale.setScalar(Math.max(0.02, e));
          if (k >= 1){
            site.facility.position.y = site.pop.toY;
            site.facility.scale.setScalar(1);
            site.pop = null;
            NH.FX.spawnSparks(new THREE.Vector3(site.x, site.y + 1.2, site.z), '#FFF7E6', 22, { speed: 3.6, up: 4.6, life: 0.6 });
          }
        }
        if (site.facility){
          const u = site.facility.userData;
          if (u.glow) u.glow.material.opacity = 0.3 + Math.sin(elapsed * 2.4 + site.x) * 0.14;
          if (u.spin) for (const o of u.spin){ if (o === u.spin[0]) o.rotation.y += dt * 0.5; else o.rotation.z += dt * 0.4; }
        }
        if (site.facilityTag) site.facilityTag.position.y = site.y + 4.4 + Math.sin(elapsed * 1.6) * 0.08;
        if (site.uiWait > 0) site.uiWait -= dt;
        const near = hero && !hero.dead && NH.Game.started && Math.hypot(hero.pos.x - site.x, hero.pos.z - site.z) < 4.6;
        if (near && !hero.moving && !NH.Input.locked && site.uiWait <= 0 && !(NH.UI && NH.UI.modalOpen)){
          site.dwell += dt;
          if (site.dwell > 0.65){
            site.dwell = 0;
            site.uiWait = 4;
            NH.UI.showLand(site.def.id);
          }
        } else site.dwell = 0;
      }
    }
    /* 허니브레드 자동 회복 */
    if (st.bread > 0 && hero && !hero.dead && hero.hp < hero.maxHp * 0.4){
      st.bread--;
      hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.55);
      hero.buffT = 20;
      NH.FX.spawnSparks(hero.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#FFC93C', 16, { speed: 3, up: 3.2, life: 0.5 });
      NH.FX.floatText(hero.pos.clone().add(new THREE.Vector3(0, 2.4, 0)), '🍯 허니브레드', 'good');
      NH.UI.toast('허니브레드로 체력을 회복했어요 (남은 ' + st.bread + '개)', 'good');
      NH.Audio.heal();
      NH.UI.updateBars();
    }
  },

  /* ---------------- 제작 / 강화 ---------------- */
  make(id){
    const def = this.def(id);
    if (!def) return null;
    const st = this.state();
    if (!st.unlocked[id]){ NH.UI.toast('아직 개척하지 않은 구역이에요', 'warn'); return null; }
    const rec = def.recipe;
    const lv = st[rec.key] || 0;
    if (lv >= rec.max){ NH.Audio.error(); NH.UI.toast('이미 최대 단계예요', 'warn'); return null; }
    for (const c of rec.cost){
      if (NH.Progress.matCount(c[0]) < c[1]){
        NH.Audio.error();
        const cn = NH.UI.itemName(c[0]); NH.UI.toast(cn + NH.Util.josa(cn, '이가') + ' 부족해요 (' + NH.Progress.matCount(c[0]) + '/' + c[1] + ')', 'warn');
        return null;
      }
    }
    for (const c of rec.cost) NH.Progress.takeMat(c[0], c[1]);
    st[rec.key] = lv + 1;
    const site = this.sites.find(s => s.def.id === id);
    if (site && site.facility){
      NH.FX.spawnSparks(new THREE.Vector3(site.x, site.y + 1.6, site.z), def.glow || '#FFE066', 20, { speed: 3, up: 4, life: 0.6 });
      NH.FX.ring(new THREE.Vector3(site.x, site.y + 0.12, site.z), def.color, { to: 4.2, life: 0.55, from: 0.4 });
    }
    NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), '#FFF7E6', 12, { speed: 2.4, up: 3, life: 0.5 });
    NH.Audio.buy();
    NH.UI.updateWallet();
    NH.UI.updateBars();
    NH.Progress.save();
    const msg = rec.kind === 'craft'
      ? '🍯 허니브레드 ' + st[rec.key] + '개 준비 완료!'
      : '✨ ' + rec.label + ' ' + st[rec.key] + '/' + rec.max + ' 달성!';
    NH.UI.toast(msg, 'gold');
    return rec.kind === 'craft' ? st[rec.key] : st[rec.key];
  },

  /* 상시 효과 (Progress가 호출) */
  effect(key){
    const s = NH.Progress.state;
    if (!s || !s.land) return 0;
    return s.land[key] || 0;
  },

  reset(){
    for (const s of this.sites){
      for (const o of [s.group, s.arc, s.mark, s.label, s.facility, s.facilityTag]){
        if (o && o.parent) o.parent.remove(o);
      }
    }
    this.sites = [];
  }
};
