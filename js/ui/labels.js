/* ============================================================
 * 냥이 무쌍 · 3D 좌표 → 2D 오버레이 라벨 (건물·부지)
 * 규칙: 화면 밖 클램핑 없음 · 4.5m 이내 가장 가까운 1개만 · HUD 아래 레이어 · 슬림 캡슐
 * ============================================================ */
window.NH = window.NH || {};

NH.Labels = {
  wrap: null,
  nodes: {},
  activeKey: null,
  RANGE: 4.5,

  icon(kind, color){
    const c = color || '#FFD166';
    const S = 'stroke="#090d16" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    if (kind === 'hammer') return '<svg viewBox="0 0 24 24"><path d="M4 20l7-7 2.4 2.4-7 7z" fill="' + c + '" ' + S + '/><path d="M12.5 3.2l8.3 8.3-3 3-8.3-8.3z" fill="' + c + '" ' + S + '/><path d="M10.2 5.5l6.4 6.4" stroke="#fff" stroke-width="1.6" opacity=".7"/></svg>';
    if (kind === 'shop') return '<svg viewBox="0 0 24 24"><path d="M3.6 8.6h16.8l-1 3.2H4.6z" fill="' + c + '" ' + S + '/><path d="M5.2 11.8h13.6V20H5.2z" fill="' + c + '" ' + S + '/><path d="M9.6 11.8V9.4a2.4 2.4 0 014.8 0v2.4" fill="none" ' + S + '/></svg>';
    if (kind === 'portal') return '<svg viewBox="0 0 24 24"><path d="M6.4 20V9.6a5.6 5.6 0 0111.2 0V20z" fill="' + c + '" ' + S + '/><ellipse cx="12" cy="14.6" rx="2.6" ry="3.6" fill="#fff" opacity=".75"/></svg>';
    if (kind === 'orb') return '<svg viewBox="0 0 24 24"><path d="M12 2.6l7.4 7.4L12 21.4 4.6 10z" fill="' + c + '" ' + S + '/><path d="M12 6.2l3.8 3.8L12 17.4 8.2 10z" fill="#fff" opacity=".55"/></svg>';
    if (kind === 'blueprint') return '<svg viewBox="0 0 24 24"><path d="M4.4 5.4h15.2v13.2H4.4z" fill="' + c + '" ' + S + '/><path d="M7.2 8.4h9.6M7.2 11.4h9.6M7.2 14.4h5.6" stroke="#090d16" stroke-width="1.6"/></svg>';
    if (kind === 'wheat') return '<svg viewBox="0 0 24 24"><path d="M12 21V7.4" ' + 'stroke="#4E7A2E" stroke-width="2.6" stroke-linecap="round"/><path d="M12 6.2c-2.2 0-3.4 1.6-3.4 3.6 2 0 3.4-1.6 3.4-3.6zM12 6.2c2.2 0 3.4 1.6 3.4 3.6-2 0-3.4-1.6-3.4-3.6z" fill="' + c + '" ' + S + '/><path d="M12 11.2c-2.2 0-3.4 1.6-3.4 3.6 2 0 3.4-1.6 3.4-3.6zM12 11.2c2.2 0 3.4 1.6 3.4 3.6-2 0-3.4-1.6-3.4-3.6z" fill="' + c + '" ' + S + '/><path d="M8.6 15.4h6.8" stroke="#090d16" stroke-width="2" stroke-linecap="round"/></svg>';
    if (kind === 'bread') return '<svg viewBox="0 0 24 24"><path d="M3.4 14.2c0-3.4 3.4-5.8 8.6-5.8s8.6 2.4 8.6 5.8c0 1.4-1 2.4-2.6 2.4H6C4.4 16.6 3.4 15.6 3.4 14.2z" fill="' + c + '" ' + S + '/><path d="M8.4 11.4l1 3.2M12 10.8v3.8M15.6 11.4l-1 3.2" stroke="#7C4A12" stroke-width="1.8" stroke-linecap="round"/></svg>';
    if (kind === 'statue') return '<svg viewBox="0 0 24 24"><path d="M6.4 20.4h11.2" ' + S + '/><path d="M8 20.2V11l4-3 4 3v9.2z" fill="' + c + '" ' + S + '/><path d="M12 2.6l1.2 2.8 2.8 1.2-2.8 1.2L12 10.6 10.8 7.8 8 6.6l2.8-1.2z" fill="#FDE047" ' + S + '/></svg>';
    return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="' + c + '" ' + S + '/></svg>';
  },

  init(){
    if (this.wrap) return;
    const w = document.createElement('div');
    w.id = 'worldLabels';
    document.getElementById('app').appendChild(w);
    this.wrap = w;
    this.nodes = {};
    this.activeKey = null;
  },

  ensure(key, kind, color){
    let n = this.nodes[key];
    if (n) return n;
    const el = document.createElement('div');
    el.className = 'wlabel';
    const ico = document.createElement('span');
    ico.className = 'wl-ico';
    ico.innerHTML = this.icon(kind, color);
    const txt = document.createElement('span');
    txt.className = 'wl-txt';
    const sub = document.createElement('em');
    sub.className = 'wl-sub';
    el.appendChild(ico); el.appendChild(txt); el.appendChild(sub);
    el.style.display = 'none';
    this.wrap.appendChild(el);
    n = this.nodes[key] = { el, txt, sub, ico, key };
    return n;
  },

  _on(){
    return !document.body.classList.contains('title-mode');
  },

  update(){
    if (!this.wrap) this.init();
    if (!NH.World || !NH.World.town || !NH.World.camera || !NH.Hero) return;
    const cam = NH.World.camera;
    const W = this.wrap.clientWidth || 390, H = this.wrap.clientHeight || 844;
    const hero = NH.Hero.pos;
    const T = NH.World.town;
    const G = (x, z) => NH.World.getGroundHeight(x, z);
    const list = [];
    const forge = NH.World.buildings.forge;

    if (forge && forge.mesh) list.push({ key: 'forge', pos: new THREE.Vector3(forge.x, G(forge.x, forge.z) + 2.6, forge.z), kind: 'hammer', color: '#FFB454', text: '대장간' });
    if (T) list.push({ key: 'delivery', pos: new THREE.Vector3(T.delivery.x, G(T.delivery.x, T.delivery.z) + 2.4, T.delivery.z), kind: 'shop', color: '#5FF0C6', text: '상점 · 납품소' });
    if (T) list.push({ key: 'converter', pos: new THREE.Vector3(T.converter.x, G(T.converter.x, T.converter.z) + 2.2, T.converter.z), kind: 'orb', color: '#C084FC', text: '오브 변환기' });
    if (T && T.portal) list.push({ key: 'portal', pos: new THREE.Vector3(T.portal.x, G(T.portal.x, T.portal.z) + 4.2, T.portal.z), kind: 'portal', color: '#A794FF', text: '던전 포털' });
    /* 별빛 석상 */
    if (NH.World.statue && T && T.pad) list.push({ key: 'statue', pos: new THREE.Vector3(T.pad.x, G(T.pad.x, T.pad.z) + 2.9, T.pad.z), kind: 'statue', color: '#60A5FA', text: '별빛 석상' });
    /* 밀밭 · 빵집 */
    if (NH.Farm){
      if (NH.Farm.field){
        const f = NH.Farm.field;
        list.push({ key: 'wheatfield', pos: new THREE.Vector3(f.x, G(f.x, f.z) + 1.6, f.z), kind: 'wheat', color: '#F2CE5A', text: '밀밭', sub: '밀 ' + NH.Farm.standingCount() + '/' + f.plants.length });
      }
      if (NH.Farm.bake){
        const b = NH.Farm.bake;
        list.push({
          key: 'bakery', pos: new THREE.Vector3(b.x, b.y + 3.7, b.z), kind: 'bread', color: '#FFB347', text: '빵집',
          sub: '화덕 ' + Math.min(3, b.buffer) + '/3 · 빵 ' + NH.Farm.breadCount()
        });
      }
    }
    /* 건설 부지 */
    if (NH.Construction && NH.Construction.pads){
      for (const pad of NH.Construction.pads){
        if (pad.done) continue;
        list.push({
          key: 'pad_' + pad.def.id,
          pos: new THREE.Vector3(pad.x, pad.y + (pad.def.id === 'forge' ? 1.9 : 1.35), pad.z),
          kind: 'blueprint', color: pad.def.color,
          text: pad.def.label,
          sub: NH.Construction.labelText(pad)
        });
      }
    }
    /* 6-2차: 2차 가공 공장 · 일꾼 오두막 · 수거 창고 */
    if (NH.Factory && NH.Factory.list){
      for (const b of NH.Factory.list){
        list.push({
          key: 'fac_' + b.kind,
          pos: new THREE.Vector3(b.x, b.y + 2.4, b.z),
          kind: 'hammer', color: b.recipe.color,
          text: b.kind === 'sawmill' ? '제재소' : b.kind === 'brickkiln' ? '벽돌공장' : '용광로',
          sub: b.recipe.name + ' ' + NH.Factory.count(b) + '/10'
        });
      }
    }
    if (NH.Workers){
      for (const h of NH.Workers.huts){
        list.push({
          key: 'hut_' + h.kind, pos: new THREE.Vector3(h.x, h.y + 2.2, h.z),
          kind: 'hammer', color: h.kind === 'lumber' ? '#C8A06A' : h.kind === 'miner' ? '#94A3B8' : '#FACC15',
          text: h.kind === 'lumber' ? '벌목꾼 오두막' : h.kind === 'miner' ? '광부 오두막' : '농부 오두막'
        });
      }
      if (NH.Workers.barn){
        const b = NH.Workers.barn;
        list.push({
          key: 'barn', pos: new THREE.Vector3(b.x, b.y + 2.4, b.z),
          kind: 'shop', color: '#FFB454', text: '수거 창고',
          sub: NH.Workers.barnTotal() + ' / ' + NH.Workers.barnCap()
        });
      }
    }

    /* 가장 가까운 1개만 (4.5m 이내) */
    let best = null, bestDist = this.RANGE * this.RANGE;
    const v = this._v || (this._v = new THREE.Vector3());
    for (const item of list){
      const dx = item.pos.x - hero.x, dz = item.pos.z - hero.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > bestDist) continue;
      v.copy(item.pos).project(cam);
      if (v.z > 1 || v.z < -1) continue;            /* 카메라 뒤 */
      const sx = (v.x * 0.5 + 0.5) * W;
      const sy = (-v.y * 0.5 + 0.5) * H;
      /* 화면 밖이면 표시하지 않는다 (클램핑 없음) */
      if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
      bestDist = d2;
      best = { item, sx, sy };
    }

    if (best){
      const n = this.ensure(best.item.key, best.item.kind, best.item.color);
      if (this.activeKey !== best.item.key){
        if (this.activeKey && this.nodes[this.activeKey]) this.nodes[this.activeKey].el.style.display = 'none';
        this.activeKey = best.item.key;
        n.el.style.display = 'flex';
        n.el.style.opacity = '0';
        const el = n.el;
        requestAnimationFrame(() => { el.style.opacity = '1'; });
      }
      /* ?v=40: 화면 왼쪽 끝에서 칩이 잘리지 않도록 좌우 최소 여백만 확보 */
      const halfW = (n.el.offsetWidth || 120) / 2 + 6;
      const cx = Math.max(halfW, Math.min(W - halfW, best.sx));
      n.el.style.transform = 'translate(-50%,-100%) translate(' + cx.toFixed(0) + 'px,' + best.sy.toFixed(0) + 'px)';
      n.el.style.setProperty('--lc', best.item.color);
      if (n.txt.textContent !== best.item.text) n.txt.textContent = best.item.text;
      if (best.item.sub){
        n.sub.style.display = 'block';
        if (n.sub.textContent !== best.item.sub) n.sub.textContent = best.item.sub;
      } else if (n.sub) n.sub.style.display = 'none';
    } else if (this.activeKey){
      if (this.nodes[this.activeKey]) this.nodes[this.activeKey].el.style.display = 'none';
      this.activeKey = null;
    }
    /* 나머지는 모두 숨김 */
    for (const k in this.nodes){
      if (k !== this.activeKey) this.nodes[k].el.style.display = 'none';
    }
  }
};
