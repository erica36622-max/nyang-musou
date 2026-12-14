/* ============================================================
 * 냥이 무쌍 · 9-12차 (?v=28)
 *  - 튜토리얼 5단계 입력 잠금 + 키/버튼 힌트
 *  - 시선 따라가기(납품처·건물 비추기) 카메라 3구간
 *  - 오프스크린 거리 칩 좌측 여백 보정 등 UI 잔손질
 * ============================================================ */
window.NH = window.NH || {};

/* ============================================================
 * 1) 시선 따라가기 — 진입(Pan Out) → 응시(Hold) → 복귀(Return)
 *    World.update() 가 매 프레임 NH.Gaze.weight() 를 보고
 *    카메라 기준점을 목표 지점 쪽으로 부드럽게 옮긴다.
 * ============================================================ */
NH.Gaze = {
  active: false,
  phase: 'in',
  t: 0,
  done: false,
  cancelled: false,
  target: null,
  ring: null,
  ringT: 0,
  chip: null,
  dur: { in: 0.68, hold: 1.05, out: 0.58 },

  _ease(k){ return k <= 0 ? 0 : k >= 1 ? 1 : (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); },

  _ensureRing(){
    if (this.ring) return this.ring;
    if (!NH.World || !NH.World.scene || !THREE) return null;
    const g = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.32, 40),
      new THREE.MeshBasicMaterial({ color: '#FBEBB5', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    outer.rotation.x = -Math.PI / 2;
    g.add(outer);
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.66, 32),
      new THREE.MeshBasicMaterial({ color: '#B7E0DE', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.02;
    g.add(inner);
    /* 위에서 아래로 내려오는 얇은 빛기둥 (위치를 알아보기 쉽게) */
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.34, 7.0, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#FFF3C4', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    beam.position.y = 3.5;
    g.add(beam);
    g.userData.parts = { outer, inner, beam };
    g.visible = false;
    NH.World.scene.add(g);
    this.ring = g;
    return g;
  },

  play(x, z, label, opts){
    if (!NH.World || !NH.World.scene) return false;
    opts = opts || {};
    const gy = NH.World.getGroundHeight ? NH.World.getGroundHeight(x, z) : 0;
    this.target = { x, y: gy, z, label: label || '목표', dist: Math.round(Math.hypot(x - (NH.Hero ? NH.Hero.pos.x : 0), z - (NH.Hero ? NH.Hero.pos.z : 0))) };
    this.active = true; this.phase = 'in'; this.t = 0; this.done = false; this.cancelled = false;
    this.dur.in = opts.in || 0.68;
    this.dur.hold = opts.hold || 1.05;
    this.dur.out = opts.out || 0.58;
    const g = this._ensureRing();
    if (g){
      g.position.set(x, gy + 0.06, z);
      g.visible = true;
      this.ringT = 0;
    }
    if (this.chip){
      this.chip.querySelector('b').textContent = this.target.label;
      this.chip.querySelector('i').textContent = this.target.dist + 'm';
      this.chip.classList.remove('hidden');
    }
    try { NH.Audio.ui(); } catch (e) {}
    return true;
  },

  cancel(){
    if (!this.active || this.cancelled) return;
    this.cancelled = true;
    this.phase = 'out';
    this.t = 0;
  },

  weight(){
    if (!this.active) return 0;
    if (this.phase === 'in') return this._ease(Math.min(1, this.t / this.dur.in));
    if (this.phase === 'hold') return 1;
    return 1 - this._ease(Math.min(1, this.t / this.dur.out));
  },

  focusVec(){
    const t = this.target;
    return { x: t.x, y: t.y + 1.1, z: t.z };
  },

  update(dt){
    if (!this.active) return;
    this.t += dt;
    if (this.phase === 'in' && this.t >= this.dur.in){ this.phase = 'hold'; this.t = 0; }
    else if (this.phase === 'hold' && this.t >= this.dur.hold){ this.phase = 'out'; this.t = 0; }
    else if (this.phase === 'out' && this.t >= this.dur.out){ this._finish(); return; }
    if (this.ring && this.ring.visible){
      this.ringT += dt;
      const pulse = 0.5 + 0.5 * Math.sin(this.ringT * 5.2);
      const parts = this.ring.userData.parts;
      if (parts){
        parts.outer.material.opacity = 0.55 + pulse * 0.35;
        parts.inner.material.opacity = 0.4 + pulse * 0.3;
        parts.beam.material.opacity = 0.14 + pulse * 0.12;
      }
      const s = 1 + Math.sin(this.ringT * 5.2) * 0.06;
      this.ring.scale.set(s, 1, s);
    }
    /* 화면 위 안내 칩: 목표 지점을 화면 좌표로 투영 */
    if (this.chip && this.target && NH.World && NH.World.camera){
      const v = new THREE.Vector3(this.target.x, this.target.y + 2.2, this.target.z).project(NH.World.camera);
      const W = window.innerWidth, H = window.innerHeight;
      const sx = (v.x * 0.5 + 0.5) * W;
      const sy = (-v.y * 0.5 + 0.5) * H;
      const visible = v.z < 1 && sx > -80 && sx < W + 80 && sy > 40 && sy < H - 40;
      if (visible) this.chip.classList.remove('off');
      else this.chip.classList.add('off');
      this.chip.style.transform = 'translate(-50%,-50%) translate(' + Math.round(Math.max(46, Math.min(W - 46, sx))) + 'px,' + Math.round(Math.max(96, Math.min(H - 150, sy - 34))) + 'px)';
      const live = Math.round(Math.hypot(this.target.x - NH.Hero.pos.x, this.target.z - NH.Hero.pos.z));
      const iv = this.chip.querySelector('i');
      if (iv && iv.textContent !== live + 'm') iv.textContent = live + 'm';
    }
  },

  _finish(){
    this.active = false; this.done = true;
    if (this.ring) this.ring.visible = false;
    if (this.chip) this.chip.classList.add('hidden');
  },

  /* 가장 가까운 '납품처·목표 건물'을 골라 시선 따라가기를 재생 */
  playNearestDelivery(){
    const h = NH.Hero;
    if (!h || !h.pos) return false;
    const cands = [];
    const push = (x, z, label) => { if (x != null && z != null) cands.push({ x, z, label, d: Math.hypot(x - h.pos.x, z - h.pos.z) }); };
    /* 1순위: 수거 창고(납품) · 건설 부지 납품 존 · 마을 광장 */
    if (NH.Workers && NH.Workers.barn) push(NH.Workers.barn.x, NH.Workers.barn.z, '수거 창고');
    if (NH.Construction && NH.Construction.pads){
      for (const p of NH.Construction.pads){
        if (!p.done && p.front) push(p.front.x, p.front.z, (p.def && p.def.name ? p.def.name : '건설 부지') + ' 납품처');
      }
    }
    if (NH.World.town && NH.World.town.forge) push(NH.World.town.forge.x, NH.World.town.forge.z, '대장간 부지');
    if (NH.Land && NH.Land.sites){
      for (const s of NH.Land.sites){
        const f = NH.Land.front ? NH.Land.front(s) : null;
        if (f && !s.done) push(f.x, f.z, (s.def && s.def.name ? s.def.name : '발주처') + ' 납품처');
      }
    }
    /* 납품처가 하나도 없을 때만 광장을 안내 */
    if (!cands.length) push(NH.World.camp.x, NH.World.camp.z, '마을 광장');
    if (!cands.length) return false;
    cands.sort((a, b) => a.d - b.d);
    const c = cands[0];
    return this.play(c.x, c.z, c.label);
  }
};

/* ============================================================
 * 2) 튜토리얼 — 5단계 지정 입력 잠금 + 키/버튼 힌트
 * ============================================================ */
NH.Tut = {
  active: false,
  step: 0,
  t: 0,
  moved: 0,
  lastX: 0,
  lastZ: 0,
  gazeDone: false,
  dashSeen: false,
  bar: null,
  keyWrap: null,
  keys: [],
  STEPS: [
    {
      key: 'move', title: '이동 익히기', tip: '조이스틱을 끌거나 WASD·방향키로 움직여요',
      allow: ['move'], want: 1.6,
      keys: [{ el: 'joyZone', label: 'WASD · 방향키', at: 'bottom-left' }]
    },
    {
      key: 'attack', title: '공격 & 채집', tip: '공격 버튼을 눌러 나무·광석을 캐요',
      allow: ['move', 'attack'],
      keys: [{ el: 'atkBtn', label: 'J', at: 'top-right' }]
    },
    {
      key: 'gaze', title: '납품처 확인', tip: '카메라가 납품처를 비춰요 · 잠깐 따라가 보세요',
      allow: ['move', 'attack'],
      keys: []
    },
    {
      key: 'build', title: '건설 · 상점 열기', tip: '아래 [건설] 탭에서 부지를 확인해요',
      allow: ['move', 'attack', 'tabs'],
      keys: [{ el: 'navBuild', label: '건설', at: 'top' }]
    },
    {
      key: 'dash', title: '대시 · 궁극기 · 귀환', tip: '대시(Shift)로 빠르게 이동하면 자유 플레이!',
      allow: ['move', 'attack', 'dash', 'ult', 'portal', 'tabs', 'auto', 'settings', 'map', 'bag'],
      keys: [{ el: 'dashBtn', label: 'Shift', at: 'top-right' }, { el: 'ultBtn', label: 'Q', at: 'top-right' }]
    }
  ],

  cur(){ return this.STEPS[Math.min(this.step, this.STEPS.length - 1)]; },

  /* 터치 전용 기기인지 (키캡 힌트 표시 여부) */
  touchOnly(){
    try {
      const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
      return !fine;
    } catch (e){ return true; }
  },

  /* ---- 잠금 규칙: 이름이 허용 목록에 있어야 입력 통과 ---- */
  allows(name){
    if (!this.active) return true;
    const c = this.cur();
    return !!c && c.allow.indexOf(name) >= 0;
  },
  allowsTab(panel){
    if (!this.active) return true;
    const c = this.cur();
    if (!c) return true;
    return !!c.allow && (c.allow.indexOf('tabs') >= 0);
  },

  nudge(name){
    const el = this.elFor(name);
    if (el){
      el.classList.remove('tut-shake');
      void el.offsetWidth;
      el.classList.add('tut-shake');
      setTimeout(() => { try { el.classList.remove('tut-shake'); } catch (e) {} }, 460);
    }
    const c = this.cur();
    const msg = name === 'move' ? '지금은 이동부터 해요' : (c ? c.title + ' 단계예요' : '');
    if (msg && NH.UI && NH.UI.hint) NH.UI.hint(msg, 1100);
    try { NH.Audio.error(); } catch (e) {}
  },
  elFor(name){
    const q = (id) => document.getElementById(id);
    if (name === 'atkBtn' || name === 'attack') return q('atkBtn');
    if (name === 'dash' || name === 'dashBtn') return q('dashBtn');
    if (name === 'ult' || name === 'ultBtn') return q('ultBtn');
    if (name === 'portal') return q('portalBtn');
    if (name === 'auto') return q('autoBtn');
    if (name === 'settings') return q('settingsBtn');
    if (name === 'move') return q('joyZone');
    return null;
  },

  init(){
    if (this.bar) return;
    const wrap = document.createElement('div');
    wrap.id = 'tutBar';
    wrap.className = 'hidden';
    wrap.innerHTML = '<span class="tb-paw" aria-hidden="true"><svg viewBox="0 0 24 24">' +
      '<path d="M12 12.6c2.6 0 4.8 2 4.8 4.2 0 1.5-1.2 2.4-2.7 2.4-.9 0-1.4-.3-2.1-.3s-1.2.3-2.1.3c-1.5 0-2.7-.9-2.7-2.4 0-2.2 2.2-4.2 4.8-4.2z" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<circle cx="7.1" cy="8.6" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/>' +
      '<circle cx="10.7" cy="6.4" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/>' +
      '<circle cx="13.9" cy="6.4" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/>' +
      '<circle cx="17.2" cy="8.8" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/></svg></span>' +
      '<span class="tb-step" id="tutStep">1/5</span>' +
      '<div class="tb-txt"><b id="tutTitle">이동 익히기</b><span id="tutTip"></span></div>' +
      '<button id="tutSkip" class="tb-skip">건너뛰기</button>';
    document.body.appendChild(wrap);
    this.bar = wrap;

    const kw = document.createElement('div');
    kw.id = 'tutKeys';
    document.body.appendChild(kw);
    this.keyWrap = kw;

    const chip = document.createElement('div');
    chip.id = 'gazeChip';
    chip.className = 'hidden';
    chip.innerHTML = '<b>납품처</b><i>0m</i>';
    document.body.appendChild(chip);
    NH.Gaze.chip = chip;

    const skip = document.getElementById('tutSkip');
    if (skip) skip.addEventListener('click', () => this.finish('skip'));
    window.addEventListener('resize', () => { if (this.active) this.layout(); });
    /* 시선 따라가기 중 사용자 입력 → 즉시 캐릭터로 복귀 */
    const cancel = () => { if (NH.Gaze.active) NH.Gaze.cancel(); };
    document.addEventListener('pointerdown', cancel, true);
    window.addEventListener('wheel', cancel, { passive: true });
  },

  maybeStart(){
    const st = NH.Progress && NH.Progress.state;
    if (!st || st.tutDone) return false;
    if (!NH.Game || !NH.Game.started) return false;
    this.begin();
    return true;
  },

  begin(){
    this.active = true;
    this.step = 0;
    this.t = 0;
    this.moved = 0;
    this.gazeDone = false;
    this.dashSeen = false;
    this.lastX = NH.Hero ? NH.Hero.pos.x : 0;
    this.lastZ = NH.Hero ? NH.Hero.pos.z : 0;
    this.bar.classList.remove('hidden');
    document.body.classList.add('tut-on');
    this.layout();
    this.apply();
  },

  apply(){
    const c = this.cur();
    if (!c) return;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    /* 9-13차: 터치 기기에서는 키보드 안내 대신 버튼 안내로 */
    const TIP_TOUCH = {
      move: '화면을 끌어 조이스틱처럼 이동해요',
      attack: '공격 버튼을 눌러 나무·광석을 캐요',
      dash: '대시 버튼으로 빠르게 이동하면 자유 플레이!'
    };
    set('tutStep', (this.step + 1) + '/5');
    set('tutTitle', c.title);
    set('tutTip', (this.touchOnly() && TIP_TOUCH[c.key]) ? TIP_TOUCH[c.key] : c.tip);
    /* 카툰 바운스 팝 */
    if (this.bar){
      this.bar.classList.remove('pop');
      void this.bar.offsetWidth;
      this.bar.classList.add('pop');
    }
    /* 버튼 딤 처리 */
    const dim = (el, on) => { if (el) el.classList.toggle('tut-dim', !!on); };
    const q = (id) => document.getElementById(id);
    const a = c.allow;
    dim(q('atkBtn'), a.indexOf('attack') < 0);
    dim(q('dashBtn'), a.indexOf('dash') < 0);
    dim(q('ultBtn'), a.indexOf('ult') < 0);
    dim(q('portalBtn'), a.indexOf('portal') < 0);
    dim(q('autoBtn'), a.indexOf('auto') < 0);
    dim(q('settingsBtn'), a.indexOf('settings') < 0);
    dim(q('muteBtn'), a.indexOf('settings') < 0);
    const tabsOn = a.indexOf('tabs') >= 0;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('tut-dim', !tabsOn));
    /* 단계별 강조 링 */
    document.querySelectorAll('.tut-focus').forEach(e => e.classList.remove('tut-focus'));
    if (c.key === 'attack') { const e = q('atkBtn'); if (e) e.classList.add('tut-focus'); }
    if (c.key === 'build') { const e = q('navBuild'); if (e) e.classList.add('tut-focus'); }
    if (c.key === 'dash') { const e = q('dashBtn'); if (e) e.classList.add('tut-focus'); }
    if (c.key === 'move') { const e = q('joyZone'); if (e) e.classList.add('tut-focus-zone'); }
    this.layout();
  },

  layout(){
    const c = this.cur();
    if (!c || !this.keyWrap) return;
    /* 9-13차: 키보드 키캡은 데스크톱(마우스·키보드) 환경에서만 — 모바일 터치에서는 숨김 */
    if (this.touchOnly()){ this.keyWrap.innerHTML = ''; return; }
    this.keyWrap.innerHTML = '';
    const W = window.innerWidth, H = window.innerHeight;
    for (const k of (c.keys || [])){
      const target = k.el === 'navBuild' ? document.querySelector('.nav-btn[data-panel="build"]') : document.getElementById(k.el);
      if (!target) continue;
      const r = target.getBoundingClientRect();
      const d = document.createElement('div');
      d.className = 'tut-key' + (k.at === 'top' ? ' up' : '');
      d.textContent = k.label;
      let x, y;
      if (k.at === 'bottom-left'){ x = 24; y = H - 168; }
      else if (k.at === 'top'){ x = r.left + r.width / 2 - 26; y = r.top - 40; }
      else { x = Math.min(W - 96, r.right - 54); y = Math.max(78, r.top - 30); }
      d.style.left = Math.round(x) + 'px';
      d.style.top = Math.round(y) + 'px';
      this.keyWrap.appendChild(d);
    }
  },

  notify(name){
    if (!this.active) return;
    if (name === 'attack' && this.step === 1) this.advance();
    if (name === 'dash' && this.step === 4){ this.dashSeen = true; this.advance(); }
  },

  update(dt){
    if (!this.active) return;
    this.t += dt;
    const h = NH.Hero;
    const c = this.cur();
    if (!h || !c) return;
    if (this.step === 0){
      this.moved += Math.hypot(h.pos.x - this.lastX, h.pos.z - this.lastZ);
      this.lastX = h.pos.x; this.lastZ = h.pos.z;
      if (this.moved >= c.want) this.advance();
      else if (this.t > 9) this.advance();
    } else if (this.step === 2){
      if (!this.gazeDone){
        if (!NH.Gaze.active && !this._gazeStarted){
          this._gazeStarted = true;
          const ok = NH.Gaze.playNearestDelivery();
          if (!ok) this.advance();
        }
        if (NH.Gaze.done){ this.gazeDone = true; this._gazeStarted = true; this.t = 0; }
      } else if (this.t > 1.2) this.advance();
    } else if (this.step === 3){
      if (NH.UI && NH.UI.sheetOpen && NH.UI.panel === 'build') this.advance();
      else if (this.t > 12) this.advance();
    }
  },

  advance(){
    if (!this.active) return;
    this.step++;
    this.t = 0;
    this._gazeStarted = false;
    if (this.step >= this.STEPS.length){ this.finish('done'); return; }
    this.layout();
    this.apply();
    try { NH.Audio.ui(); } catch (e) {}
  },

  finish(how){
    if (!this.active && how !== 'done') return;
    this.active = false;
    this._gazeStarted = false;
    document.body.classList.remove('tut-on');
    document.querySelectorAll('.tut-dim').forEach(e => e.classList.remove('tut-dim'));
    document.querySelectorAll('.tut-focus,.tut-focus-zone').forEach(e => e.classList.remove('tut-focus', 'tut-focus-zone'));
    if (this.keyWrap) this.keyWrap.innerHTML = '';
    if (this.bar) this.bar.classList.add('hidden');
    if (NH.Gaze.active) NH.Gaze.cancel();
    /* 완료/스킵 → 입력 잠금 전면 해제 + AUTO ON 자유 플레이 */
    const st = NH.Progress && NH.Progress.state;
    if (st){
      st.tutDone = true;
      st.autoHunt = true;
      NH.Input.autoHunt = true;
      try {
        NH.UI.el.auto.classList.add('on'); NH.UI.el.auto.classList.remove('off');
        const as = document.getElementById('autoState'); if (as) as.textContent = 'ON';
      } catch (e) {}
      try { NH.Progress.flush(how === 'skip' ? 'tutorial-skip' : 'tutorial-done'); } catch (e) {}
    }
    if (how === 'skip') NH.UI.toast('튜토리얼을 건너뛰고 자유 플레이로 전환했어요', 'good');
    else NH.UI.toast('튜토리얼 완료! 이제 자유롭게 모험해요', 'gold');
    try { NH.Audio.levelUp(); } catch (e) {}
  },

  /* 디버그/재시작 훅 */
  restart(){
    this.active = false;
    this.bar.classList.remove('hidden');
    this.begin();
  }
};

/* ============================================================
 * 3) P912 — 매 프레임 갱신 + 초기화
 * ============================================================ */
NH.P912 = {
  init(){
    try { NH.Tut.init(); } catch (e) { console.warn('tut init', e); }
  },
  update(dt){
    if (NH.Gaze) { try { NH.Gaze.update(dt); } catch (e) {} }
    if (NH.Tut) { try { NH.Tut.update(dt); } catch (e) {} }
  }
};
