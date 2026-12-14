/* ============================================================
 * 냥이 무쌍 · 8차: 실시간 3D 캐릭터 프리뷰 + [장비]/[재료] 통합 인벤토리
 * 크림/목재 톤 · 컬러 SVG 아이콘 · 빨간 3D X · 배경 터치 닫기
 * ============================================================ */
window.NH = window.NH || {};

NH.InvUI = {
  open: false,
  tab: 'gear',
  sel: null,
  ready: false,
  dragging: false,
  /* 11차 C: 열자마자 정면-약간 측면(0.25rad)에서 귀여운 얼굴이 보이게 */
  rotY: 0.25,
  autoRot: true,

  el(id){ return document.getElementById(id); },

  /* ---------- 컬러 SVG 아이콘 ---------- */
  icon(kind, size){
    const K = 'stroke="#111827" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const svg = (inner) => '<svg viewBox="0 0 24 24" width="' + (size || 24) + '" height="' + (size || 24) + '">' + inner + '</svg>';
    switch (kind){
      case 'helmet': return svg('<path d="M5.6 15.2C5.6 9.6 8.4 5.4 12 5.4s6.4 4.2 6.4 9.8" fill="#CBD5E1" ' + K + '/><path d="M4.4 15.4h15.2v2.4H4.4z" fill="#94A3B8" ' + K + '/><path d="M11 12.4h2v5.6h-2z" fill="#E2E8F0" ' + K + '/><path d="M8.6 8.2L9.8 6M15.4 8.2L14.2 6" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/>');
      case 'weapon': return svg('<path d="M12 2.6l2.6 4.2v8.4h-5.2V6.8z" fill="#93C5FD" ' + K + '/><path d="M8.6 15.2h6.8v2H8.6z" fill="#F59E0B" ' + K + '/><path d="M11 17.4h2v3.6h-2z" fill="#7C2D12" ' + K + '/>');
      case 'cape': return svg('<path d="M8.4 4.4h7.2l3.2 15.4c-4.6 1.6-9 1.6-13.6 0z" fill="#B91C1C" ' + K + '/><path d="M9.6 6.4l1.2 12M14.4 6.4l-1.2 12" stroke="#FCA5A5" stroke-width="1.6" stroke-linecap="round"/>');
      case 'armor': return svg('<path d="M6.4 6.6l5.6-2.4 5.6 2.4c.6 4.8-1.6 9-5.6 11-4-2-6.2-6.2-5.6-11z" fill="#CBD5E1" ' + K + '/><path d="M12 6.2v9.6" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="10.6" r="1.6" fill="#FBBF24" ' + K + '/>');
      case 'shield': return svg('<path d="M12 3.4l7 2.4c.4 5.4-2.2 10.4-7 12.8-4.8-2.4-7.4-7.4-7-12.8z" fill="#93C5FD" ' + K + '/><path d="M12 6.6l4.2 1.6c.2 3.2-1.4 6.2-4.2 7.6-2.8-1.4-4.4-4.4-4.2-7.6z" fill="#DBEAFE"/>');
      case 'charm': return svg('<path d="M12 3.2l2.4 4.4 4.8.8-3.4 3.6.8 5.2L12 15l-4.6 2.2.8-5.2L4.8 8.4l4.8-.8z" fill="#FDE047" ' + K + '/>');
      case 'bag': return svg('<path d="M6.6 8.4h10.8a2.4 2.4 0 012.4 2.4v6.8a2.4 2.4 0 01-2.4 2.4H6.6a2.4 2.4 0 01-2.4-2.4v-6.8a2.4 2.4 0 012.4-2.4z" fill="#C97B3F" ' + K + '/><path d="M8.8 9V7.6a3.2 3.2 0 016.4 0V9" fill="none" ' + K + '/>');
      case 'sparkle': return svg('<path d="M12 3.4l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z" fill="#FDE047" ' + K + '/><path d="M18.6 15.4l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z" fill="#FDE047" ' + K + '/>');
      case 'merge': return svg('<path d="M4.6 6.4h5.2l1.6 5.6-1.6 5.6H4.6" fill="none" ' + K + '/><path d="M19.4 6.4H14l-1.6 5.6 1.6 5.6h5.4" fill="none" ' + K + '/><circle cx="12" cy="12" r="2" fill="#F59E0B" ' + K + '/>');
      case 'trash': return svg('<path d="M6.2 7.4h11.6l-1 12.2H7.2z" fill="#CBD5E1" ' + K + '/><path d="M5 7.4h14M9.4 7.4V4.6h5.2v2.8" fill="none" ' + K + '/><path d="M10.4 10.6v6M13.6 10.6v6" stroke="#64748B" stroke-width="1.6" stroke-linecap="round"/>');
      case 'close': return svg('<path d="M6.8 6.8l10.4 10.4M17.2 6.8L6.8 17.2" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>');
      case 'map': return svg('<path d="M3.6 6.6l5.6-2 6 2 5.2-2v13.4l-5.2 2-6-2-5.6 2z" fill="#7DD3A0" ' + K + '/><path d="M9.2 4.6v13.4M15.2 6.6v13.4" stroke="#111827" stroke-width="1.8"/>');
      case 'heart': return svg('<path d="M12 20.4s-7.4-4.6-7.4-9.6a4.2 4.2 0 017.4-2.6 4.2 4.2 0 017.4 2.6c0 5-7.4 9.6-7.4 9.6z" fill="#F43F5E" ' + K + '/>');
      case 'swordAtk': return svg('<path d="M13.4 2.6h7.8v7.8l-8.6 8.6-7.8-7.8z" fill="#93C5FD" ' + K + '/><path d="M4.2 19.8l4.4-4.4" stroke="#F59E0B" stroke-width="2.6" stroke-linecap="round"/>');
      default: return svg('<rect x="5" y="5" width="14" height="14" rx="3" fill="#CBD5E1" ' + K + '/>');
    }
  },
  slotIcon(slot){ return this.icon(slot); },

  /* ---------- 열기 / 닫기 ---------- */
  init(){
    const wrap = this.el('invModal');
    if (!wrap) return;
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) this.close();
    });
    const x = this.el('invClose');
    if (x) x.addEventListener('click', () => this.close());
    const body = this.el('invBody');
    if (body) body.addEventListener('click', (e) => this.onClick(e));
    /* 탭 */
    wrap.querySelectorAll('[data-invtab]').forEach(b => {
      b.addEventListener('click', () => { this.tab = b.dataset.invtab; this.render(); });
    });
    const ba = this.el('invAuto'); if (ba) ba.addEventListener('click', () => this.doAutoEquip());
    const bm = this.el('invMerge'); if (bm) bm.addEventListener('click', () => this.doMerge());
    const bd = this.el('invAutoDis'); if (bd) bd.addEventListener('click', () => this.doAutoDis());
    const bb = this.el('invBulk'); if (bb) bb.addEventListener('click', () => this.showBulkDis());
    /* 프리뷰 드래그 회전 */
    const cv = this.el('invCanvas');
    if (cv){
      const dn = (e) => { this.dragging = true; this.autoRot = false; this._lx = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch (err) {} };
      const mv = (e) => {
        if (!this.dragging) return;
        this.rotY += (e.clientX - this._lx) * 0.012;
        this._lx = e.clientX;
        this.renderPreview();
      };
      const up = () => { this.dragging = false; };
      cv.addEventListener('pointerdown', dn);
      cv.addEventListener('pointermove', mv);
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener('pointerleave', up);
    }
  },

  /* ---------- 실시간 3D 프리뷰 ---------- */
  ensurePreview(){
    const cv = this.el('invCanvas');
    if (!cv) return;
    if (!this.renderer){
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
      } catch (e){ console.warn('preview renderer', e); return; }
      this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      if ('outputEncoding' in this.renderer) this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
      /* 9-1차: 검끝이 얼굴을 가리지 않게 살짝 왼쪽·위에서 본다 */
      /* ?v=33: 커진 만두형 고양이 기사(높이 1.85)가 박스에 꽉 차게 */
      this.camera.position.set(0.20, 1.62, 4.75);
      this.camera.lookAt(0, 1.02, 0);
      this.scene.add(new THREE.HemisphereLight('#FFF6E4', '#9A7A50', 1.25));
      const dir = new THREE.DirectionalLight('#FFFFFF', 1.15);
      dir.position.set(2.6, 4.6, 3.4);
      this.scene.add(dir);
      const rim = new THREE.DirectionalLight('#FFE0B0', 0.55);
      rim.position.set(-3.2, 2.4, -2.8);
      this.scene.add(rim);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 40),
        new THREE.MeshBasicMaterial({ color: '#D9A05B', transparent: true, opacity: 0.35, depthWrite: false })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.01;
      this.scene.add(disc);
      this.pivot = new THREE.Group();
      this.scene.add(this.pivot);
    }
    this.resizePreview();
    const cv2 = this.el('invCanvas');
    if (cv2 && !this._ro && window.ResizeObserver){
      try {
        this._ro = new ResizeObserver(() => {
          if (!this.open) return;
          const r = cv2.getBoundingClientRect();
          if (r.width < 40 || r.height < 40) return;
          this.renderer.setSize(Math.round(r.width), Math.round(r.height), false);
          this.camera.aspect = r.width / r.height;
          this.camera.updateProjectionMatrix();
          this.framePreviewOnce();
        });
        this._ro.observe(cv2);
      } catch (e){}
    }
    if (cv2){
      const r = cv2.getBoundingClientRect();
      const w = Math.max(60, Math.round(r.width));
      const h = Math.max(60, Math.round(r.height));
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    this.renderPreview();
    if (!this._loop){
      let last = performance.now();
      const step = (ts) => {
        if (!this.open){ this._loop = 0; return; }
        const dt = Math.min(0.06, (ts - last) / 1000);
        last = ts;
        if (this.autoRot && !this.dragging) this.rotY += dt * 0.5;
        if (this.previewModel && this.previewModel.update) this.previewModel.update(dt, { moving: false, speedRatio: 0 });
        if (this.pivot) this.pivot.rotation.y = this.rotY;
        try { this.renderer.render(this.scene, this.camera); } catch (e){}
        this._loop = requestAnimationFrame(step);
      };
      this._loop = requestAnimationFrame(step);
    }
  },

  resizePreview(){
    const cv = this.el('invCanvas');
    if (!cv || !this.renderer) return;
  },

  renderPreview(){
    if (!this.renderer) return;
    this.renderPreview.needed = false;
  },

  buildPreviewModel(){
    if (this._building) return;
    this._building = true;
    const finish = () => {
      this._building = false;
      if (!this.pivot) return;
      let model = null;
      try {
        /* ?v=33: 필드 주인공과 동일한 3D 고양이 기사 모델을 마네킹에 그대로 연결 */
        model = NH.Cat.build({});
      } catch (e){ console.warn('preview build', e); }
      if (!model) return;
      this.previewModel = model;
      this.pivot.add(model.rig.root);
      /* 11차 C: 마네킹 초기 각도를 정면-약간 측면으로 고정 (열자마자 얼굴 노출) */
      if (model.rig && model.rig.root) model.rig.root.rotation.y = 0.25;
      this.rotY = 0.25;
      if (this.pivot) this.pivot.rotation.y = 0.25;
      model.setVisible(true);
      if (model.setRangeRadius) model.setRangeRadius(0.001);
      if (model.rig && model.rig.rangeRing) model.rig.rangeRing.visible = false;
      try {
        if (model.applyGear) model.applyGear(NH.Gear.equippedMap());
        else if (NH.Knight && NH.Knight.applyGearVisual) NH.Knight.applyGearVisual(model, NH.Gear.equippedMap());
      } catch (e){ console.warn(e); }
      const w = NH.Progress.state.equipped.map(u => NH.Progress.weaponByUid(u)).filter(Boolean)[0];
      if (w && model.setWeapon) model.setWeapon(w.baseId, w.grade, w.level, false);
      this.hidePreviewOutlines();
      this.framePreview();
    };
    finish();
  },

  /* ?v=33: 마네킹 박스에 모델이 꽉 차게 카메라 자동 프레이밍 */
  framePreview(){
    if (!this.previewModel || !this.camera || !this.pivot) return;
    const root = this.previewModel.rig.root;
    const box = new THREE.Box3();
    root.updateMatrixWorld(true);
    const wm = this.previewModel.rig.weaponMesh;
    root.traverse(o => {
      if (!o.isMesh || o.userData.isOutline) return;
      if (o.geometry && o.geometry.type === 'CircleGeometry') return;   /* 사거리 링 제외 */
      /* 들고 있는 무기는 프레이밍에서 제외 — 고양이 몸에 맞춰 크게 보여준다 */
      for (let a = o; a; a = a.parent){ if (a === wm) return; if (a === root) break; }
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const b = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
      box.union(b);
    });
    if (box.isEmpty()) return;
    const size = new THREE.Vector3(), center = new THREE.Vector3();
    box.getSize(size); box.getCenter(center);
    const vfov = (this.camera.fov || 30) * Math.PI / 180;
    /* 캔버스 실제 크기로 aspect를 매번 다시 확정 (모달이 열리기 전 0px로 잡히던 문제) */
    const cv = this.el('invCanvas');
    if (cv){
      const r = cv.getBoundingClientRect();
      const w = Math.max(60, Math.round(r.width)), h = Math.max(60, Math.round(r.height));
      if (this.renderer && (this.renderer.domElement.width !== w || this.renderer.domElement.height !== h)){
        this.renderer.setSize(w, h, false);
      }
      this.camera.aspect = w / h;
    }
    const aspect = this.camera.aspect || 1;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    /* 세로(높이)와 가로(폭) 중 더 빡빡한 쪽에 맞춰 박스를 88% 채운다 */
    const distV = (size.y / 2) / Math.max(0.05, Math.tan(vfov / 2));
    const distH = (size.x / 2) / Math.max(0.05, Math.tan(hfov / 2));
    const dist = Math.max(1.4, Math.max(distV, distH) * 1.03);   /* 박스를 최대한 채운다 */
    this.camera.position.set(center.x + dist * 0.04, center.y + size.y * 0.03 + 0.04, center.z + dist);
    this.camera.lookAt(center.x, center.y + size.y * 0.01, center.z);
    this.camera.updateProjectionMatrix();
    /* 레이아웃이 한 프레임 늦게 확정되는 모바일 Safari 대응 */
    if (!this._frameRaf){
      this._frameRaf = requestAnimationFrame(() => {
        this._frameRaf = 0;
        if (this.open && this.previewModel) this.framePreviewOnce();
      });
    }
  },

  /* rAF 재호출용 — 예약 플래그 없이 1회만 계산 */
  framePreviewOnce(){
    if (!this.previewModel || !this.camera) return;
    const save = this._frameRaf;
    this._frameRaf = 1;
    try { this.framePreview(); } finally { this._frameRaf = save || 0; }
  },

  /* 9-1차: 프리뷰에서는 외곽선 파츠(검은 막대)를 끄고 깔끔한 조형만 보여준다 */
  hidePreviewOutlines(){
    const m = this.previewModel;
    if (!m || !m.rig || !m.rig.root) return;
    m.rig.root.traverse(o => {
      if (o.isMesh && o.userData && o.userData.isOutline) o.visible = false;
    });
  },

  refreshPreview(){
    if (!this.previewModel) return;
    const w = NH.Progress.state.equipped.map(u => NH.Progress.weaponByUid(u)).filter(Boolean)[0];
    try {
      if (this.previewModel.applyGear) this.previewModel.applyGear(NH.Gear.equippedMap());
      else if (NH.Knight && NH.Knight.applyGearVisual) NH.Knight.applyGearVisual(this.previewModel, NH.Gear.equippedMap());
      if (this.previewModel.setWeapon) this.previewModel.setWeapon(w && w.baseId, w && w.grade, w && w.level, false);
    } catch (e){ console.warn(e); }
    this.hidePreviewOutlines();
    if (this.framePreview) this.framePreview();
  },

  show(tab){
    const wrap = this.el('invModal');
    if (!wrap) return;
    this.tab = tab || this.tab || 'gear';
    wrap.classList.remove('hidden');
    this.open = true;
    NH.Input.locked = true;
    if (NH.UI){ NH.UI.invOpen = true; NH.UI.el.joy && NH.UI.el.joy.classList.add('hidden'); }
    NH.Input.move.x = 0; NH.Input.move.y = 0;
    this.render();
    this.ensurePreview();
    if (!this.previewModel) this.buildPreviewModel();
    /* 열 때마다 정면-약간 측면 + 박스에 꽉 차게 */
    this.rotY = 0.25;
    if (this.pivot) this.pivot.rotation.y = 0.25;
    if (this.previewModel && this.previewModel.rig) this.previewModel.rig.root.rotation.y = 0.25;
    setTimeout(() => { if (this.open) this.framePreviewOnce(); }, 40);
    NH.Audio.ui();
  },

  close(){
    const wrap = this.el('invModal');
    if (wrap) wrap.classList.add('hidden');
    this.open = false;
    if (NH.UI){
      NH.UI.invOpen = false;
      NH.Input.locked = !!(NH.UI.modalOpen || NH.UI.sheetOpen || NH.UI.worldMapOpen);
    } else NH.Input.locked = false;
  },

  /* ---------- 본문 렌더 ---------- */
  render(){
    const P = NH.Progress;
    const s = P.state;
    const hpNow = Math.ceil(NH.Hero.hp), hpMax = Math.max(1, P.maxHp());
    const lvEl = this.el('invLv'); if (lvEl) lvEl.textContent = s.level;
    const nmEl = this.el('invName'); if (nmEl) nmEl.textContent = '냥이 기사';
    const hpFill = this.el('invHpFill');
    if (hpFill) hpFill.style.width = Math.max(0, Math.min(1, hpNow / hpMax)) * 100 + '%';
    const hpText = this.el('invHpText');
    if (hpText) hpText.textContent = Math.round(hpNow) + ' / ' + Math.round(hpMax);
    const atkEl = this.el('invAtk'); if (atkEl) atkEl.textContent = NH.Util.fmt(P.attackPower());
    const cpEl = this.el('invCp'); if (cpEl) cpEl.textContent = NH.Util.fmt(P.cp());

    /* 슬롯 6칸 */
    const slots = this.el('invSlots');
    if (slots){
      const eqW = P.state.equipped.map(uid => P.weaponByUid(uid)).filter(Boolean);
      const gear = NH.Gear.equippedMap();
      const cellOf = (sl) => {
        if (sl.id === 'weapon'){
          const w = eqW[0];
          const fam = w ? NH_DATA.WEAPON.familyById(w.baseId) : null;
          const g = w ? NH_DATA.WEAPON.gradeById(w.grade) : null;
          return '<button class="inv-slot' + (w ? ' filled' : '') + '" data-slot="weapon" data-uid="' + (w ? w.uid : '') + '" style="' + (g ? '--sc:' + g.color : '') + '">' +
            '<i class="is-ico">' + this.icon('weapon', 30) + '</i>' +
            (w ? '<em>Lv.' + w.level + '</em>' : '<em class="dim">＋</em>') +
            '<span class="is-name">' + (w ? fam.name : '무기') + '</span>' + (w ? '<i class="is-eq">E</i>' : '') + '</button>';
        }
        const inst = gear[sl.id];
        const def = inst ? NH_DATA.GEAR.item(inst.baseId) : null;
        return '<button class="inv-slot' + (inst ? ' filled' : '') + '" data-slot="' + sl.id + '" data-uid="' + (inst ? inst.uid : '') + '" style="' + (def ? '--sc:' + NH_DATA.GEAR.tierColor(def.tier) : '') + '">' +
          '<i class="is-ico">' + this.icon(sl.id, 30) + '</i>' +
          (inst ? '<em class="is-lv">Lv.' + inst.lv + '</em>' : '<em class="dim">＋</em>') +
          '<span class="is-name">' + (def ? def.name : sl.name) + '</span>' +
          (inst ? '<i class="is-eq">E</i>' : '') + '</button>';
      };
      /* 2열 × 3행: 좌(투구·무기·망토) 우(갑옷·방패·부적) */
      const order = ['helmet', 'armor', 'weapon', 'shield', 'cape', 'charm'];
      slots.innerHTML = order.map(id => {
        const sl = NH_DATA.GEAR.SLOTS.find(x => x.id === id);
        return sl ? cellOf(sl) : '';
      }).join('');
    }

    /* 탭 내용 */
    const body = this.el('invBody');
    if (body){
      if (this.tab === 'gear') body.innerHTML = this.renderGearGrid();
      else body.innerHTML = this.renderMatGrid();
    }
    this.syncTabs();
    this.syncButtons();
  },

  syncTabs(){
    document.querySelectorAll('[data-invtab]').forEach(b => b.classList.toggle('on', b.dataset.invtab === this.tab));
  },

  syncButtons(){
    const P = NH.Progress;
    const mergeN = P.mergeCandidates ? P.mergeCandidates().length : 0;
    const mb = this.el('invMerge');
    if (mb){
      mb.classList.toggle('glow', mergeN > 0);
      mb.querySelector('.btn-sub') && (mb.querySelector('.btn-sub').textContent = mergeN > 0 ? mergeN + '세트 가능' : '합성 불가');
    }
    const ad = this.el('invAutoDis');
    if (ad){
      const on = !!P.state.autoDisenchant;
      ad.classList.toggle('on', on);
      const sub = ad.querySelector('.btn-sub');
      if (sub) sub.textContent = on ? '켜짐' : '꺼짐';
    }
  },

  renderGearGrid(){
    const P = NH.Progress;
    const s = P.state;
    const WP = NH_DATA.WEAPON;
    const items = [];
    /* 장비(투구·갑옷·방패·망토·부적) */
    const gear = NH.Gear.all();
    for (const inst of gear){
      const def = NH_DATA.GEAR.item(inst.baseId);
      if (!def) continue;
      const eqd = NH.Gear.equipped(def.slot);
      let gthumb = null;
      try { if (NH.Thumbs) gthumb = NH.Thumbs.gear(def.slot, NH_DATA.GEAR.tierColor(def.tier), def.color); } catch (e){}
      items.push({
        kind: 'gear', uid: inst.uid, lv: inst.lv,
        name: def.name, slot: def.slot,
        color: NH_DATA.GEAR.tierColor(def.tier),
        border: def.tier,
        eq: !!(eqd && eqd.uid === inst.uid),
        icon: gthumb ? ('<img class="ic-img" src="' + gthumb + '" alt="">') : this.icon(def.slot, 30),
        thumb: !!gthumb,
        tier: def.tier
      });
    }
    /* 무기 */
    const wsorted = s.weapons.slice().sort((a, b) => WP.dps(b) - WP.dps(a));
    for (const w of wsorted){
      const fam = WP.familyById(w.baseId);
      const g = WP.gradeById(w.grade);
      /* ?v=33: 오프스크린 3D 썸네일 (실패 시 SVG 폴백) */
      let thumb = null;
      try { if (NH.Thumbs) thumb = NH.Thumbs.weapon(w.baseId, w.grade, w.level, w.dye); } catch (e){}
      items.push({
        kind: 'weapon', uid: w.uid, lv: w.level, name: WP.displayName(w), slot: 'weapon',
        color: g.color, border: WP.GRADES.indexOf(g),
        eq: s.equipped.indexOf(w.uid) >= 0,
        icon: thumb ? ('<img class="ic-img" src="' + thumb + '" alt="">') : NH.Icons.weapon(w.baseId, WP.colorsOf(w).c1, w.grade, 30),
        thumb: !!thumb, fam: fam
      });
    }
    /* 등급 높은 순, 장착 먼저 */
    items.sort((a, b) => (b.eq ? 1 : 0) - (a.eq ? 1 : 0) || b.border - a.border || b.lv - a.lv);
    let html = '<div class="inv-grid">';
    for (const it of items){
      html += '<button class="inv-cell" data-kind="' + it.kind + '" data-uid="' + it.uid + '" style="--ic:' + it.color + '">' +
        '<span class="ic-ico">' + it.icon + '</span>' +
        '<span class="ic-lv">Lv.' + it.lv + '</span>' +
        (it.eq ? '<i class="ic-eq">E</i>' : '') +
        '<span class="ic-bar"></span></button>';
    }
    html += '</div>';
    if (!items.length) html = '<div class="inv-empty">보유 장비가 없습니다</div>';
    return html + '<div class="inv-pad"></div>';
  },

  renderMatGrid(){
    const s = NH.Progress.state;
    const P = NH.Progress;
    const groups = [
      ['채집', ['wood', 'hardwood', 'stone', 'ore', 'apple', 'coconut', 'wheat', 'berry', 'pine_resin', 'wool', 'honey']],
      ['구역 원목 · 재료', ['log_palm', 'log_cherry', 'log_willow', 'log_fossil', 'log_flame', 'log_frost', 'log_star', 'ghost_moss', 'soul_shard', 'obsidian', 'sulfur', 'frost_crystal', 'abyss_crystal', 'wild_herb']],
      ['가공', ['plank', 'brick', 'iron_ingot', 'bread']],
      ['전리품', ['spore_cap', 'spore_jelly', 'mushroom_spore', 'soul_orb', 'ghost_cloth', 'rusty_scrap', 'rough_leather', 'goblin_badge', 'rune_crystal', 'slime_core', 'crown_jelly_core', 'ancient_gold_pile', 'gem_ruby', 'gem_sapphire', 'gem_emerald', 'gem_pink', 'rune_tablet', 'pet_egg', 'golden_key']],
      ['재화', ['gold', 'gem']]
    ];
    let html = '';
    for (const g of groups){
      const cells = [];
      for (const t of g[1]){
        const n = t === 'gold' ? s.gold : t === 'gem' ? s.gems : P.matCount(t);
        if (n <= 0) continue;
        cells.push('<div class="inv-cell mat' + '"><span class="ic-ico">' + NH.UI.itemIcon(t) + '</span><span class="ic-lv">' + NH.Util.fmt(n) + '</span><span class="ic-bar"></span></div>');
      }
      if (cells.length){
        html += '<div class="inv-sec">' + g[0] + '</div><div class="inv-grid">' + cells.join('') + '</div>';
      }
    }
    return (html || '<div class="inv-empty">재료가 없습니다</div>') + '<div class="inv-pad"></div>';
  },

  /* ---------- 클릭 처리 ---------- */
  onClick(e){
    const cell = e.target.closest('.inv-cell');
    if (cell){
      const kind = cell.dataset.kind;
      const uid = cell.dataset.uid;
      if (kind === 'gear') this.showGear(uid);
      else if (kind === 'weapon') NH.UI.showWeapon(uid);
      return;
    }
    const slot = e.target.closest('.inv-slot');
    if (slot){
      const s = slot.dataset.slot;
      const uid = slot.dataset.uid;
      if (!uid){
        NH.UI.toast(s === 'weapon' ? '아래 보유 무기를 탭해 장착하세요' : '아래 목록에서 ' + (NH_DATA.GEAR.SLOTS.find(x => x.id === s) || {}).name + ' 장비를 탭해 장착하세요', 'warn');
        this.tab = 'gear';
        this.render();
        return;
      }
      if (s === 'weapon') NH.UI.showWeapon(uid);
      else this.showGear(uid);
    }
  },

  /* ---------- 버튼 액션 ---------- */
  doAutoEquip(){
    const n = NH.Gear.autoEquip();
    this.render();
    this.refreshPreview();
    NH.UI.toast(n > 0 ? '최적 장비로 교체했습니다' : '이미 최적 장비를 착용 중입니다', n > 0 ? 'good' : 'warn');
  },
  doMerge(){
    const P = NH.Progress;
    const cands = P.mergeCandidates ? P.mergeCandidates() : [];
    if (!cands.length){
      NH.UI.toast('합성할 동일 무기 3개가 없습니다', 'warn');
      NH.Audio.error();
      return;
    }
    let n = 0;
    for (let i = 0; i < 20; i++){
      const c = P.mergeCandidates();
      if (!c.length) break;
      P.mergeAll();
      n += c.length;
    }
    this.render();
    this.refreshPreview();
    NH.UI.toast(n + '세트 합성 완료', 'gold');
  },
  doAutoDis(){
    const s = NH.Progress.state;
    s.autoDisenchant = !s.autoDisenchant;
    if (s.autoDisenchant && NH.Progress.autoDisenchantNew) NH.Progress.autoDisenchantNew();
    NH.Progress.save();
    this.render();
    this.render();
    NH.UI.toast('자동 분해 ' + (s.autoDisenchant ? 'ON · 새 일반/고급 장비가 자동 분해됩니다' : 'OFF'), s.autoDisenchant ? 'good' : 'warn');
  },

  /* ---------- 9-7차: 장착 아이템 대비 승강 비교 패널 ---------- */
  cmpRow(label, d, unit){
    const cls = d > 0 ? 'up' : d < 0 ? 'down' : 'same';
    const sign = d > 0 ? '+' : d < 0 ? '-' : '';
    const arrow = d > 0 ? ' ▲' : d < 0 ? ' ▼' : '';
    return '<div class="cmp-row"><span>' + label + '</span><b class="' + cls + '">' + sign + NH.Util.fmt(Math.abs(d)) + (unit || '') + arrow + '</b></div>';
  },
  gearCmpBlock(inst){
    const c = NH.Gear.compare(inst);
    if (!c) return '';
    if (c.self) return '<div class="cmp-panel on"><div class="cmp-head">지금 장착 중인 장비</div></div>';
    const curDef = c.equipped ? NH_DATA.GEAR.item(c.equipped.baseId) : null;
    const head = curDef ? ('장착 중인 ' + curDef.name + ' 대비') : '비어 있는 슬롯에 장착 시';
    return '<div class="cmp-panel">' +
      '<div class="cmp-head">' + head + '</div>' +
      this.cmpRow('공격력', c.dAtk) +
      this.cmpRow('체력', c.dHp) +
      this.cmpRow('전투력', c.dCp) +
      '</div>';
  },

  /* ---------- 9-7차: 등급별 일괄 자동 분해 ---------- */
  showBulkDis(){
    const P = NH.Progress;
    const tiers = [{ t: 0, name: '일반' }, { t: 1, name: '고급' }, { t: 2, name: '희귀' }];
    let html = '<h2>일괄 자동 분해</h2>' +
      '<p>장착 중인 아이템과 슬롯·패밀리별 최고 장비는 남깁니다.<br>선택한 등급 이하의 중복·하위 장비만 정리합니다.</p>';
    for (const ti of tiers){
      const gp = NH.Gear.bulkPlan(ti.t);
      const wp = P.weaponBulkPlan(ti.t);
      const n = gp.count + wp.count;
      const gold = gp.gold + wp.gold, blue = gp.blue + wp.blue;
      const parts = [];
      if (gp.count) parts.push('장비 ' + gp.count);
      if (wp.count) parts.push('무기 ' + wp.count);
      html += '<button class="big-btn' + (n ? '' : ' dim') + '" data-act="bulkdis" data-tier="' + ti.t + '"' +
        (n ? '' : ' disabled data-why="' + ti.name + ' 이하에 정리할 장비가 없습니다"') + '>' +
        ti.name + ' 이하 정리 <small>' + (n ? parts.join(' · ') + ' · ' + NH.Util.fmt(gold) + '골드 · 강화석 ' + blue : '정리할 아이템 없음') + '</small></button>';
    }
    html += '<div class="note">분해 보상은 골드와 강화석으로 즉시 지급됩니다.</div>' +
      '<button class="big-btn alt" data-act="closeModal">취소</button>';
    NH.UI.openModal(html, '일괄 분해');
  },
  runBulkDis(tier){
    const gp = NH.Gear.bulkDismantle(tier);
    const wp = NH.Progress.weaponBulkDisenchant(tier);
    const n = gp.count + wp.count;
    if (!n){ NH.UI.toast('정리할 아이템이 없습니다', 'warn'); NH.Audio.error(); return; }
    NH.Audio.levelUp();
    NH.UI.toast(n + '개 일괄 분해 · ' + NH.Util.fmt(gp.gold + wp.gold) + '골드 · 강화석 ' + (gp.blue + wp.blue), 'gold');
    NH.UI.closeModal();
    if (this.open){ this.render(); this.refreshPreview(); }
    NH.UI.updateAll();
  },

  /* ---------- 장비 상세 ---------- */
  showGear(uid){
    const inst = NH.Gear.byUid(uid);
    if (!inst) return;
    const def = NH_DATA.GEAR.item(inst.baseId);
    if (!def) return;
    const st = NH.Gear.stat(inst);
    const eqd = NH.Gear.equipped(def.slot);
    const on = !!(eqd && eqd.uid === uid);
    const c = NH_DATA.GEAR.tierColor(def.tier);
    const cost = NH.Gear.upgradeCost(inst);
    const canUp = NH.Progress.state.gold >= cost.gold;
    const slotName = (NH_DATA.GEAR.SLOTS.find(x => x.id === def.slot) || {}).name || '';
    let html = '<div class="gear-detail" style="--ic:' + c + '">' +
      '<div class="gd-head"><span class="gd-ico">' + this.icon(def.slot, 40) + '</span>' +
      '<div><h2 style="text-align:left;margin:0">' + def.name + '</h2>' +
      '<div class="gd-sub" style="color:' + c + '">' + slotName + ' · ' + NH_DATA.GEAR.TIER_NAME[def.tier] + ' · Lv.' + inst.lv + '</div></div></div>' +
      '<div class="gd-stats"><div><small>공격력</small><b>+' + st.atk + '</b></div><div><small>체력</small><b>+' + st.hp + '</b></div></div>' +
      this.gearCmpBlock(inst) +
      '<div class="note">' + def.desc + '</div>' +
      (function(){
        const D = NH_DATA.WEAPON.DYES;
        let h = '<div class="dye-row"><span class="dye-label">염색</span>';
        for (const d of D){
          const on = (inst.dye || 'base') === d.id;
          h += '<button class="dye-btn' + (on ? ' on' : '') + '" data-act="gdye" data-uid="' + uid + '" data-dye="' + d.id + '" title="' + d.name + '" style="background:' + d.swatch[0] + '">' +
            '<i></i><i class="half" style="background:' + d.swatch[1] + '"></i></button>';
        }
        h += '<span class="dye-name">' + NH_DATA.WEAPON.dyeById(inst.dye).name + '</span></div>';
        return h;
      })();
    html += '<button class="big-btn' + (canUp ? '' : ' dim') + '" data-act="gup" data-uid="' + uid + '"' + (canUp ? '' : ' data-why="골드가 ' + NH.Util.fmt(cost.gold - NH.Progress.state.gold) + ' 부족합니다"') + '>강화 Lv.' + (inst.lv + 1) +
      ' <small>' + (canUp ? '골드 ' + NH.Util.fmt(cost.gold) : '골드 부족 · ' + NH.Util.fmt(cost.gold) + ' 필요') + '</small></button>';
    html += on
      ? '<button class="big-btn alt" data-act="gunw" data-slot="' + def.slot + '">장착 해제</button>'
      : '<button class="big-btn alt" data-act="geq" data-uid="' + uid + '">장착하기</button>';
    html += '<button class="mini-btn" style="width:100%;margin-top:8px" data-act="gdis" data-uid="' + uid + '">분해하기 (골드 환급)</button>';
    html += '</div>';
    NH.UI.openModal(html, def.name);
  }
};

/* 모달 액션 위임 (장비) */
(function(){
  const orig = NH.UI.onModalClick;
  NH.UI.onModalClick = function(e){
    const b = e.target.closest('[data-act]');
    const act = b ? b.dataset.act : null;
    if (act === 'gdye'){
      NH.Gear.setDye(b.dataset.uid, b.dataset.dye);
      if (NH.InvUI.open){ NH.InvUI.render(); NH.InvUI.refreshPreview(); }
      NH.InvUI.showGear(b.dataset.uid);
      return;
    }
    if (act === 'geq'){
      NH.Gear.equip(b.dataset.uid);
      NH.UI.closeModal();
      if (NH.InvUI.open){ NH.InvUI.render(); NH.InvUI.refreshPreview(); }
      NH.UI.updateAll();
      NH.UI.toast('장비를 착용했습니다', 'good');
      return;
    }
    if (act === 'gunw'){
      NH.Gear.unequip(b.dataset.slot);
      NH.UI.closeModal();
      if (NH.InvUI.open){ NH.InvUI.render(); NH.InvUI.refreshPreview(); }
      NH.UI.updateAll();
      return;
    }
    if (act === 'gup'){
      const ok = NH.Gear.upgrade(b.dataset.uid);
      if (NH.InvUI.open){ NH.InvUI.render(); }
      if (ok) NH.InvUI.showGear(b.dataset.uid);
      return;
    }
    if (act === 'gdis'){
      NH.Gear.dismantle(b.dataset.uid);
      NH.UI.closeModal();
      if (NH.InvUI.open) NH.InvUI.render();
      return;
    }
    if (act === 'bulkdis'){
      NH.InvUI.runBulkDis(parseInt(b.dataset.tier, 10) || 0);
      return;
    }
    if (act === 'petHatch'){
      NH.Pets.hatch();
      return;
    }
    if (act === 'petToggle'){
      NH.Pets.toggleActive(b.dataset.id);
      return;
    }
    if (act === 'newgameYes'){
      NH.Progress.reset();
      location.reload();
      return;
    }
    return orig.call(this, e);
  };
})();
