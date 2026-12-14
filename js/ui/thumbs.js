/* ============================================================
 * 냥이 무쌍 · 11차 배치 B (?v=33) · 장비창 오프스크린 3D 썸네일
 *  기준 시안: assets/equip_redesign_simple.png (4열 그리드 = 큰 3D 카툰 아이콘)
 *  - 160px 오프스크린 WebGLRenderer에 실제 3D 무기 메시를 렌더해 dataURL 로 캐시
 *  - 파스텔 3D 카툰 조명(헤미+키라이트+림)으로 쫀득한 점토 질감
 *  - 실패(WebGL 불가) 시 null → 호출부가 기존 SVG 아이콘으로 폴백
 * ============================================================ */
window.NH = window.NH || {};

NH.Thumbs = {
  SIZE: 168,
  _c: {},
  _rv: null,
  _fail: false,

  init(){
    if (this._rv) return true;
    if (this._fail) return false;
    try{
      const cv = document.createElement('canvas');
      cv.width = cv.height = this.SIZE;
      this.canvas = cv;
      const rv = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
      rv.setPixelRatio(1);
      rv.setSize(this.SIZE, this.SIZE, false);
      if ('outputEncoding' in rv) rv.outputEncoding = THREE.sRGBEncoding;
      this._rv = rv;
      const sc = new THREE.Scene();
      this.scene = sc;
      const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
      cam.position.set(0, 0, 6.4);
      cam.lookAt(0, 0, 0);
      this.camera = cam;
      sc.add(new THREE.HemisphereLight('#FFF9EC', '#D8C39E', 1.5));
      const key = new THREE.DirectionalLight('#FFFFFF', 1.5);
      key.position.set(3.2, 4.6, 4.4);
      sc.add(key);
      const rim = new THREE.DirectionalLight('#FFD9B0', 0.85);
      rim.position.set(-3.4, 1.6, -3.0);
      sc.add(rim);
      const fill = new THREE.DirectionalLight('#CFE6FF', 0.35);
      fill.position.set(-2.0, -2.6, 2.4);
      sc.add(fill);
      return true;
    } catch (e){
      this._fail = true;
      return false;
    }
  },

  clear(){ this._c = {}; },

  /* 무기 3D 썸네일 — 실패 시 null */
  weapon(baseId, grade, level, dye, tierColor){
    const key = [baseId, grade, level || 1, dye || 'base'].join('|');
    const hit = this._c[key];
    if (hit) return hit;
    if (!this.init()) return null;
    let url = null, holder = null, w = null;
    try{
      w = NH.Cat.buildWeapon(baseId, grade, level || 1, 2.05, 1, dye);
      const box = new THREE.Box3().setFromObject(w);
      const c = box.getCenter(new THREE.Vector3());
      w.position.sub(c);
      holder = new THREE.Group();
      holder.add(w);
      holder.rotation.set(0.16, -0.62, -0.30);
      this.scene.add(holder);
      /* 살짝 키워 프레임을 꽉 채운다 */
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      holder.scale.setScalar(Math.min(1.5, 3.0 / maxDim));
      this._rv.render(this.scene, this.camera);
      url = this.canvas.toDataURL('image/png');
      this.scene.remove(holder);
      try { NH.Parts.disposeTree(w); } catch (e){}
    } catch (e){
      try { if (holder) this.scene.remove(holder); } catch (e2){}
      return null;
    }
    this._c[key] = url;
    return url;
  },

  /* 장비(투구·갑옷·방패·망토·부적) — 단순 도형 조합 3D 썸네일 */
  gear(slot, tierColor, color2){
    const key = 'gear|' + slot + '|' + (tierColor || '') + '|' + (color2 || '');
    const hit = this._c[key];
    if (hit) return hit;
    if (!this.init()) return null;
    let url = null, holder = null;
    const clay = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(c), roughness: 0.55, metalness: 0.12 }, o || {}));
    const metal = (c) => clay(c, { roughness: 0.28, metalness: 0.72 });
    try{
      const g = new THREE.Group();
      if (slot === 'helmet'){
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), metal('#D6DCE5'));
        dome.scale.set(1, 0.95, 1); g.add(dome);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.34, 20), metal('#B9C1CD'));
        band.position.y = -0.28; g.add(band);
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 0.4), metal('#E9C083'));
        crest.position.set(0, 0.5, -0.9); crest.rotation.x = 0.2; g.add(crest);
        const slit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.22, 0.2), clay('#3A2A1E'));
        slit.position.set(0, -0.34, 1.02); g.add(slit);
      } else if (slot === 'armor'){
        const body = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 16), metal('#DCE2EA'));
        body.scale.set(0.95, 1.05, 0.6); g.add(body);
        const trim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.09, 8, 20), metal('#E9C083'));
        trim.position.set(0, -0.62, 0.16); trim.rotation.x = Math.PI / 2.1; g.add(trim);
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), clay(tierColor || '#FFC2D6'));
        paw.position.set(0, 0.15, 0.52); paw.scale.set(1.25, 1, 0.4); g.add(paw);
        for (let i = 0; i < 3; i++){
          const toe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), clay(tierColor || '#FFC2D6'));
          toe.position.set(-0.26 + i * 0.26, 0.42, 0.5); toe.scale.set(1, 1, 0.4); g.add(toe);
        }
      } else if (slot === 'shield'){
        const s = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.26, 24), metal('#E4E9F0'));
        s.rotation.x = Math.PI / 2; g.add(s);
        const face = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.30, 24), metal('#B7BFCC'));
        face.rotation.x = Math.PI / 2; face.position.z = 0.02; g.add(face);
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), clay('#4C5563'));
        paw.position.set(0, -0.05, 0.22); paw.scale.set(1.2, 1, 0.35); g.add(paw);
        for (let i = 0; i < 3; i++){
          const toe = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), clay('#4C5563'));
          toe.position.set(-0.28 + i * 0.28, 0.26, 0.22); toe.scale.set(1, 1, 0.35); g.add(toe);
        }
      } else if (slot === 'cape'){
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.05, 1.9, 18, 1, true), clay(tierColor || '#EE8A72', { side: THREE.DoubleSide, roughness: 0.85 }));
        g.add(c);
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.12, 8, 18), clay('#F6F1E6'));
        collar.position.y = 0.95; collar.rotation.x = Math.PI / 2; g.add(collar);
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), clay('#F6C6B4'));
        paw.position.set(0, -0.1, 0.78); paw.scale.set(1.2, 1, 0.25); paw.rotation.x = 1.2; g.add(paw);
      } else if (slot === 'charm'){
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), clay(tierColor || '#FBBF24', { roughness: 0.3, metalness: 0.5 }));
        star.scale.set(1, 1.45, 0.55); g.add(star);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 16), metal('#E9C083'));
        ring.position.y = 1.2; ring.rotation.x = Math.PI / 2; g.add(ring);
      } else {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), clay(color2 || tierColor || '#BFD7EA'));
        g.add(b);
      }
      holder = new THREE.Group();
      holder.add(g);
      holder.rotation.set(0.20, -0.52, 0);
      this.scene.add(holder);
      const box = new THREE.Box3().setFromObject(g);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      holder.scale.setScalar(Math.min(1.5, 2.9 / maxDim));
      this._rv.render(this.scene, this.camera);
      url = this.canvas.toDataURL('image/png');
      this.scene.remove(holder);
      try { NH.Parts.disposeTree(g); } catch (e){}
    } catch (e){
      try { if (holder) this.scene.remove(holder); } catch (e2){}
      return null;
    }
    this._c[key] = url;
    return url;
  }
};
