/* ============================================================
 * 냥이 무쌍 · 11차 배치 B (?v=33) · 심리스 텍스처 + bumpMap 라이브러리
 *  사용자 제공 6종 파스텔 텍스처(assets/tex_*.png, 512px)를
 *  TextureLoader + RepeatWrapping + 명암 기반 bumpMap(bumpScale .12~.18)로 적용한다.
 *   - tex_roof_tiles   → 지붕 기와(대장간은 슬레이트 톤으로 색 변환)
 *   - tex_meadow_grass → 마을 외곽·1구역 초원
 *   - tex_dirt_path    → 전 구역 흙길
 *   - tex_wood_planks  → 울타리·벤치·가판대·다리·데크·제재소
 *   - tex_shop_awning  → 상점 천막(파스텔 핑크-크림)
 *   - tex_stone_wall   → 포탈·대장간 벽체·돌기둥·바위
 * ============================================================ */
window.NH = window.NH || {};

NH.V33Tex = {
  FILES: {
    roof:   'assets/tex_roof_tiles.png',
    grass:  'assets/tex_meadow_grass.png',
    dirt:   'assets/tex_dirt_path.png',
    wood:   'assets/tex_wood_planks.png',
    awning: 'assets/tex_shop_awning.png',
    stone:  'assets/tex_stone_wall.png',
    moss:   'assets/tex_forest_moss.png',
    snow:   'assets/tex_snow_ground.png',
    sand:   'assets/tex_beach_sand.png',
    dungeon:'assets/tex_dungeon_stone.png',
    bark:   'assets/tex_tree_bark.png',
    leaves: 'assets/tex_foliage_leaves.png',
    water:  'assets/tex_water_ripples.png',
    cliff:  'assets/tex_cliff_rock.png',
    stairs: 'assets/tex_stone_stairs.png',
    stucco: 'assets/tex_building_stucco.png',
    hull:   'assets/tex_ship_hull.png',
    sail:   'assets/tex_ship_sail.png',
    chest:  'assets/tex_treasure_chest.png',
    ore:    'assets/tex_crystal_ore.png',
    lava:   'assets/tex_lava_glow.png'
  },
  /* 재질별 물리 프로필 — 홈은 들어가고 판자·벽돌은 튀어나오게, 광택은 재질별로 분리 */
  PROFILE: {
    grass:  { rough: 0.94, metal: 0.00, bump: 0.12 },
    moss:   { rough: 0.92, metal: 0.00, bump: 0.13 },
    dirt:   { rough: 0.90, metal: 0.00, bump: 0.16 },
    sand:   { rough: 0.90, metal: 0.00, bump: 0.13 },
    snow:   { rough: 0.86, metal: 0.00, bump: 0.11 },
    awning: { rough: 0.88, metal: 0.00, bump: 0.12 },
    stucco: { rough: 0.86, metal: 0.00, bump: 0.12 },
    leaves: { rough: 0.86, metal: 0.00, bump: 0.12 },
    roof:   { rough: 0.64, metal: 0.04, bump: 0.18 },
    stone:  { rough: 0.70, metal: 0.04, bump: 0.16 },
    stairs: { rough: 0.66, metal: 0.04, bump: 0.17 },
    cliff:  { rough: 0.74, metal: 0.04, bump: 0.19 },
    dungeon:{ rough: 0.68, metal: 0.04, bump: 0.17 },
    wood:   { rough: 0.62, metal: 0.08, bump: 0.15 },
    bark:   { rough: 0.78, metal: 0.02, bump: 0.18 },
    hull:   { rough: 0.60, metal: 0.08, bump: 0.15 },
    sail:   { rough: 0.86, metal: 0.00, bump: 0.10 },
    chest:  { rough: 0.60, metal: 0.08, bump: 0.15 },
    ore:    { rough: 0.30, metal: 0.20, bump: 0.14 },
    water:  { rough: 0.22, metal: 0.16, bump: 0.08 },
    lava:   { rough: 0.34, metal: 0.06, bump: 0.12 }
  },

  _img: {},        /* kind → HTMLImageElement(로드 완료) */
  _tex: {},        /* kind|tint|rx|ry → THREE.Texture */
  _bump: {},       /* kind|tint → CanvasTexture */
  _rough: {},      /* kind → roughnessMap */
  _wait: {},       /* kind → [fn] */
  _loading: {},
  loader: null,

  _lazy(){ if (!this.loader && THREE && THREE.TextureLoader) this.loader = new THREE.TextureLoader(); return this.loader; },

  /* 원본 이미지 로드 (한 번) */
  load(kind, cb){
    const file = this.FILES[kind];
    if (!file){ if (cb) cb(null); return; }
    if (this._img[kind]){ if (cb) cb(this._img[kind]); return; }
    if (cb) (this._wait[kind] = this._wait[kind] || []).push(cb);
    if (this._loading[kind]) return;
    this._loading[kind] = true;
    const img = new Image();
    img.onload = () => {
      this._img[kind] = img;
      const q = this._wait[kind] || [];
      this._wait[kind] = [];
      for (const f of q){ try { f(img); } catch (e){} }
    };
    img.onerror = () => {
      this._loading[kind] = false;
      const q = this._wait[kind] || [];
      this._wait[kind] = [];
      for (const f of q){ try { f(null); } catch (e){} }
    };
    img.src = file;
  },

  /* 파스텔 톤 변환(색조만) — 같은 심리스 패턴을 다른 색으로 */
  _tintedCanvas(img, opt){
    const S = 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    g.drawImage(img, 0, 0, S, S);
    if (opt && opt.gray){
      /* 명암만 남기고 회색 → 색조 입히기 (슬레이트 지붕) */
      const d = g.getImageData(0, 0, S, S);
      const px = d.data;
      const tint = new THREE.Color(opt.tint || '#FFFFFF');
      const sat = opt.sat == null ? 0.0 : opt.sat;
      const lift = opt.lift == null ? 0 : opt.lift;
      for (let i = 0; i < px.length; i += 4){
        const lum = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) / 255;
        const mix = 0.5 + (lum - 0.5) * (opt.contrast == null ? 1.0 : opt.contrast);
        px[i]     = Math.round(Math.min(255, (mix * (1 - sat) + (tint.r) * sat * mix * 2) * 255 + lift * 255));
        px[i + 1] = Math.round(Math.min(255, (mix * (1 - sat) + (tint.g) * sat * mix * 2) * 255 + lift * 255));
        px[i + 2] = Math.round(Math.min(255, (mix * (1 - sat) + (tint.b) * sat * mix * 2) * 255 + lift * 255));
      }
      g.putImageData(d, 0, 0);
    }
    if (opt && opt.overlay){
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = opt.overlay;
      g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = 'source-over';
    }
    return cv;
  },

  /* 텍스처 획득 (repeat 지정) */
  tex(kind, rx, ry, opt){
    opt = opt || {};
    const key = kind + '|' + (opt.tint || '') + '|' + (rx || 1) + '|' + (ry || 1) + '|' + (opt.gray ? 'g' : '');
    if (this._tex[key]) return this._tex[key];
    const img = this._img[kind];
    if (!img) { this.load(kind); return null; }
    /* GPU 메모리 절약 — 512 소스를 384 로 한 번 구워 텍스처 수를 줄인다 */
    let cv = null;
    if (opt.gray || opt.overlay) cv = this._tintedCanvas(img, opt);
    else {
      cv = document.createElement('canvas');
      cv.width = cv.height = 384;
      const g2 = cv.getContext('2d');
      g2.imageSmoothingQuality = 'high';
      g2.drawImage(img, 0, 0, 384, 384);
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 4;
    t.needsUpdate = true;
    this._tex[key] = t;
    return t;
  },

  /* 명암 → bumpMap (CanvasTexture) */
  bump(kind, opt){
    opt = opt || {};
    const key = kind + '|' + (opt.tint || '') + '|' + (opt.gray ? 'g' : '');
    if (this._bump[key]) return this._bump[key];
    const img = this._img[kind];
    if (!img) return null;
    const S = 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    const src = (opt.gray || opt.overlay) ? this._tintedCanvas(img, opt) : img;
    g.drawImage(src, 0, 0, S, S);
    const d = g.getImageData(0, 0, S, S);
    const px = d.data;
    for (let i = 0; i < px.length; i += 4){
      const v = Math.round(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114);
      px[i] = px[i + 1] = px[i + 2] = v;
      px[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opt.rx || 1, opt.ry || 1);
    t.needsUpdate = true;
    this._bump[key] = t;
    return t;
  },

  /* 명암 → roughnessMap (0.70~1.0 범위; 홈은 살짝 거칠고 볼록면은 매끈) */
  roughTex(kind, opt){
    const key = kind + '|' + (opt && opt.tint ? opt.tint : '');
    if (this._rough[key]) return this._rough[key];
    const img = this._img[kind];
    if (!img) return null;
    const S = 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    g.drawImage(img, 0, 0, S, S);
    const d = g.getImageData(0, 0, S, S);
    const px = d.data;
    for (let i = 0; i < px.length; i += 4){
      const lum = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) / 255;
      const v = Math.round((0.72 + 0.28 * lum) * 255);
      px[i] = px[i + 1] = px[i + 2] = v;
      px[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set((opt && opt.rx) || 1, (opt && opt.ry) || 1);
    t.needsUpdate = true;
    this._rough[key] = t;
    return t;
  },

  /* 머티리얼에 텍스처+bump 적용 (지연 로드 지원) */
  apply(mat, kind, opt){
    if (!mat) return mat;
    opt = opt || {};
    const rx = opt.rx || 1, ry = opt.ry || 1;
    const paint = () => {
      const t = this.tex(kind, rx, ry, opt);
      if (!t) return false;
      mat.map = t;
      const P = this.PROFILE[kind] || {};
      const b = this.bump(kind, Object.assign({ rx: rx, ry: ry }, opt));
      if (b && opt.bump !== false){
        mat.bumpMap = b;
        mat.bumpScale = opt.bumpScale == null ? (P.bump == null ? 0.15 : P.bump) : opt.bumpScale;
      }
      /* 재질별 물리 분리 — 무광(잔디·천막) vs 반무광(기와·석재) vs 우드 사틴 vs 광택(수정·물) */
      if (opt.roughness != null) mat.roughness = opt.roughness;
      else if (P.rough != null) mat.roughness = P.rough;
      if (opt.metalness != null) mat.metalness = opt.metalness;
      else if (P.metal != null) mat.metalness = P.metal;
      if (opt.roughMap !== false && P.rough != null && P.rough < 0.8){
        /* 광택 재질(기와·석재·판자·수정·물)만 roughnessMap — 무광 잔디·천막은 생략해 GPU 부담↓ */
        const r = this.roughTex(kind, Object.assign({ rx: rx, ry: ry }, opt));
        if (r && mat.roughness > 0.2){ mat.roughnessMap = r; mat.roughness = Math.min(0.98, mat.roughness / 0.86); }
      }
      if (opt.tint) mat.color = new THREE.Color(opt.tint);
      else if (opt.lighten !== false) mat.color = new THREE.Color('#FFFDF8');
      mat.needsUpdate = true;
      return true;
    };
    if (!paint()){
      this.load(kind, () => { paint(); });
    }
    return mat;
  },

  /* 이미 만들어진 메시 나무/돌 표면에 텍스처를 입힌다 (그룹 단위) */
  dress(root, rules){
    if (!root || !rules) return root;
    const seen = new Set();
    root.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const m = o.material;
      if (Array.isArray(m) || seen.has(m.uuid)) return;
      if (o.userData && o.userData.isOutline) return;
      seen.add(m.uuid);
      const hex = m.color ? '#' + m.color.getHexString() : '';
      for (const r of rules){
        if (r.colors.indexOf(hex) >= 0){
          this.apply(m, r.kind, r);
          break;
        }
      }
    });
    return root;
  }
};
