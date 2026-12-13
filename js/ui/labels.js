/* ============================================================
 * 냥이 무쌍 · 3D 좌표 → 2D 오버레이 라벨 (건물·부지)
 * ============================================================ */
window.NH = window.NH || {};

NH.Labels = {
  wrap: null,
  nodes: {},

  icon(kind, color){
    const c = color || '#FFD166';
    const S = 'stroke="#090d16" stroke-width="2" stroke-linejoin="round"';
    if (kind === 'hammer') return '<svg viewBox="0 0 24 24"><path d="M4 20l7-7 2.4 2.4-7 7z" fill="' + c + '" ' + S + '/><path d="M12.5 3.2l8.3 8.3-3 3-8.3-8.3z" fill="' + c + '" ' + S + '/><path d="M10.2 5.5l6.4 6.4" stroke="#fff" stroke-width="1.6" opacity=".7"/></svg>';
    if (kind === 'shop') return '<svg viewBox="0 0 24 24"><path d="M3.6 8.6h16.8l-1 3.2H4.6z" fill="' + c + '" ' + S + '/><path d="M5.2 11.8h13.6V20H5.2z" fill="' + c + '" ' + S + '/><path d="M9.6 11.8V9.4a2.4 2.4 0 014.8 0v2.4" fill="none" ' + S + '/></svg>';
    if (kind === 'portal') return '<svg viewBox="0 0 24 24"><path d="M6.4 20V9.6a5.6 5.6 0 0111.2 0V20z" fill="' + c + '" ' + S + '/><ellipse cx="12" cy="14.6" rx="2.6" ry="3.6" fill="#fff" opacity=".75"/></svg>';
    if (kind === 'orb') return '<svg viewBox="0 0 24 24"><path d="M12 2.6l7.4 7.4L12 21.4 4.6 10z" fill="' + c + '" ' + S + '/><path d="M12 6.2l3.8 3.8L12 17.4 8.2 10z" fill="#fff" opacity=".55"/></svg>';
    if (kind === 'blueprint') return '<svg viewBox="0 0 24 24"><path d="M4.4 5.4h15.2v13.2H4.4z" fill="' + c + '" ' + S + '/><path d="M7.2 8.4h9.6M7.2 11.4h9.6M7.2 14.4h5.6" stroke="#090d16" stroke-width="1.6"/></svg>';
    return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="' + c + '" ' + S + '/></svg>';
  },

  init(){
    if (this.wrap) return;
    const w = document.createElement('div');
    w.id = 'worldLabels';
    document.getElementById('app').appendChild(w);
    this.wrap = w;
    this.nodes = {};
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
    this.wrap.appendChild(el);
    n = this.nodes[key] = { el, txt, sub, ico, key };
    return n;
  },

  _on(){
    return document.body.classList.contains('title-mode') ? false : true;
  },

  update(){
    if (!this.wrap) this.init();
    if (!NH.World.town || !NH.World.camera) return;
    const cam = NH.World.camera;
    const W = this.wrap.clientWidth || 390, H = this.wrap.clientHeight || 844;
    const hero = NH.Hero;
    const list = [];
    const T = NH.World.town;
    const forge = NH.World.buildings.forge;

    if (forge && forge.mesh) list.push({ key: 'forge', pos: new THREE.Vector3(forge.x, NH.World.getGroundHeight(forge.x, forge.z) + 3.2, forge.z), kind: 'hammer', color: '#FFB454', text: '대장간' });
    list.push({ key: 'delivery', pos: new THREE.Vector3(T.delivery.x, NH.World.getGroundHeight(T.delivery.x, T.delivery.z) + 2.7, T.delivery.z), kind: 'shop', color: '#5FF0C6', text: '납품소' });
    list.push({ key: 'converter', pos: new THREE.Vector3(T.converter.x, NH.World.getGroundHeight(T.converter.x, T.converter.z) + 2.4, T.converter.z), kind: 'orb', color: '#C084FC', text: '오브 변환기' });
    list.push({ key: 'portal', pos: new THREE.Vector3(0, NH.World.getGroundHeight(0, -5.4) + 4.3, -5.4), kind: 'portal', color: '#A794FF', text: '던전 포털' });
    /* 건설 부지 */
    if (NH.Construction && NH.Construction.pads){
      for (const pad of NH.Construction.pads){
        if (pad.done) continue;
        list.push({
          key: 'pad_' + pad.def.id,
          pos: new THREE.Vector3(pad.x, pad.y + (pad.def.id === 'forge' ? 1.9 : 1.15), pad.z),
          kind: 'blueprint', color: pad.def.color,
          text: pad.def.label,
          sub: NH.Construction.labelText(pad)
        });
      }
    }

    const seen = {};
    const v = this._v || (this._v = new THREE.Vector3());
    for (const item of list){
      seen[item.key] = true;
      const n = this.ensure(item.key, item.kind, item.color);
      v.copy(item.pos).project(cam);
      const behind = v.z > 1 || v.z < -1;
      let sx = (v.x * 0.5 + 0.5) * W;
      let sy = (-v.y * 0.5 + 0.5) * H;
      /* 화면 밖으로 나가도 라벨이 잘리지 않게 클램프 */
      sx = Math.max(56, Math.min(sx, W - 56));
      sy = Math.max(120, Math.min(sy, H - 210));
      const dist = hero ? Math.hypot(item.pos.x - hero.pos.x, item.pos.z - hero.pos.z) : 20;
      const vis = this._on() && !behind && dist < 52 && sx > -80 && sx < W + 80 && sy > -40 && sy < H + 40;
      n.el.style.display = vis ? 'flex' : 'none';
      if (!vis) continue;
      n.el.style.transform = 'translate(-50%,-100%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px)';
      n.el.style.opacity = String(Math.max(0.25, Math.min(1, 1.25 - dist / 46)));
      n.el.style.zIndex = String(2000 - Math.round(dist * 10));
      if (n.txt.textContent !== item.text) n.txt.textContent = item.text;
      if (item.sub){
        n.sub.style.display = 'block';
        if (n.sub.textContent !== item.sub) n.sub.textContent = item.sub;
      } else if (n.sub) n.sub.style.display = 'none';
      n.el.style.setProperty('--lc', item.color);
    }
    for (const k in this.nodes){
      if (!seen[k]) this.nodes[k].el.style.display = 'none';
    }
  }
};
