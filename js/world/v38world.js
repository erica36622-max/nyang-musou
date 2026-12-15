/* ============================================================
 * 냥이 무쌍 · 11차 배치 G (?v=38) · 월드 레이어 5 — GLB · 동화풍 재질
 *  - Zsky/EmaceArt GLB 마을 건물 (베이커리·풍차·대장간·마법상점·모루·가마솥)
 *  - Kenney 성문/성벽/탑/넓은 돌다리/철창문/깃발/큰 바위
 *  - 7단계 툰 램프 + 트라이플래너 석조 UV + 지붕 파스텔 틴트 분리
 *  - BackSide 셸 외곽선 셰이더 #8a5a3b (뷰 공간 일정 두께 · 42~62 페이드)
 *  - 파스텔 수정(반투명 0.78 + 정점 그라데이션 + PointLight)
 *  - 구운 천막(종잇장) 제거 → 구불구불 스트라이프 천막
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World || !NH.Props) return;
  const W = NH.World;
  const P = NH.Parts;

  NH.V38 = {
    applied: false, ready: false, counts: {}, errors: [],
    models: {}, mats: {}, tone: 'v38'
  };

  /* ============================================================
   * 0) 텍스처
   * ============================================================ */
  const _tex = {};
  function tex(file, linear){
    const key = file + (linear ? '|l' : '');
    if (_tex[key]) return _tex[key];
    const t = new THREE.TextureLoader().load('assets/' + file);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if ('colorSpace' in t) t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    else t.encoding = linear ? THREE.LinearEncoding : THREE.sRGBEncoding;
    _tex[key] = t;
    return t;
  }
  NH.V38.tex = tex;

  /* 은은한 요철을 담은 법선 정보가 없는 상태 → 범프는 트라이플래너 셰이더가 담당 */
  function toon(color, opts){
    opts = opts || {};
    const m = new THREE.MeshToonMaterial({
      color: new THREE.Color(color),
      gradientMap: P.gradientMap(),
      transparent: !!opts.transparent,
      opacity: opts.opacity == null ? 1 : opts.opacity
    });
    if (opts.map) m.map = opts.map;
    if (opts.emissive){ m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.emissiveIntensity == null ? 0.35 : opts.emissiveIntensity; }
    if (opts.side) m.side = opts.side;
    return m;
  }
  NH.V38.toon = toon;

  /* ============================================================
   * 1) 트라이플래너(법선 기준 직교) UV 재질 — 성벽·돌다리·큰 바위
   *    ny 우세 → (x,z) · nx 우세 → (z,y) · nz 우세 → (x,y)
   *    대각선 줄무늬 0건 · 크림-베이지 석조
   * ============================================================ */
  function triplanar(file, opts){
    opts = opts || {};
    const map = tex(file), bumpTex = tex(file, true);
    const scale = opts.scale == null ? 0.34 : opts.scale;
    const bumpAmt = opts.bump == null ? 0.16 : opts.bump;
    const mat = new THREE.MeshToonMaterial({
      color: new THREE.Color(opts.tint || '#ffffff'),
      gradientMap: P.gradientMap()
    });
    mat.map = map;
    mat.userData.v38tri = { file, scale, bump: bumpAmt };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTriScale = { value: scale };
      sh.uniforms.uTriMap = { value: map };
      sh.uniforms.uTriBump = { value: bumpTex };
      sh.uniforms.uTriBumpAmt = { value: bumpAmt };
      sh.vertexShader = 'varying vec3 vTriPos;\nvarying vec3 vTriNrm;\nvarying vec3 vTriVP;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' +
          'vec4 triWP = modelMatrix * vec4(transformed, 1.0);\n' +
          'vTriPos = triWP.xyz;\n' +
          'vTriNrm = normalize(mat3(modelMatrix) * objectNormal);\n' +
          'vTriVP = (modelViewMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = '' +
        'varying vec3 vTriPos;\nvarying vec3 vTriNrm;\nvarying vec3 vTriVP;\n' +
        'uniform float uTriScale;\nuniform sampler2D uTriMap;\nuniform sampler2D uTriBump;\nuniform float uTriBumpAmt;\n' +
        'vec4 triSample(sampler2D t, vec3 p, vec3 n){\n' +
        '  vec3 w = pow(abs(n), vec3(3.0));\n' +
        '  w /= max(w.x + w.y + w.z, 0.0001);\n' +
        '  vec4 cx = texture2D(t, p.zy * uTriScale);\n' +
        '  vec4 cy = texture2D(t, p.xz * uTriScale);\n' +
        '  vec4 cz = texture2D(t, p.xy * uTriScale);\n' +
        '  return cx * w.x + cy * w.y + cz * w.z;\n' +
        '}\n' + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' +
          'diffuseColor.rgb *= triSample(uTriMap, vTriPos, normalize(vTriNrm)).rgb;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' +
          '{\n' +
          '  vec3 tn = normalize(vTriNrm);\n' +
          '  float h0 = dot(triSample(uTriBump, vTriPos, tn).rgb, vec3(0.3333));\n' +
          '  float pxs = 0.06 / uTriScale;\n' +
          '  float hx = dot(triSample(uTriBump, vTriPos + vec3(pxs, 0.0, 0.0), tn).rgb, vec3(0.3333));\n' +
          '  float hy = dot(triSample(uTriBump, vTriPos + vec3(0.0, pxs, 0.0), tn).rgb, vec3(0.3333));\n' +
          '  vec3 dpx = dFdx(vTriVP), dpy = dFdy(vTriVP);\n' +
          '  vec3 R1 = cross(dpy, normal), R2 = cross(normal, dpx);\n' +
          '  float det = dot(dpx, R1);\n' +
          '  vec3 grad = sign(det) * ((hx - h0) * R1 + (hy - h0) * R2);\n' +
          '  normal = normalize(abs(det) * normal - uTriBumpAmt * 26.0 * grad);\n' +
          '}');
    };
    mat.customProgramCacheKey = () => 'v38tri_' + file + '_' + scale + '_' + bumpAmt;
    return mat;
  }
  NH.V38.triplanar = triplanar;

  /* ============================================================
   * 2) BackSide 셸 외곽선 셰이더 (뷰 공간 일정 두께 · 거리 페이드)
   * ============================================================ */
  const _outline = {};
  const OUT_VS = [
    'uniform float uThick;',
    'varying float vFade;',
    'void main(){',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  vec3 n = normalize(normalMatrix * normal);',
    '  mv.xyz += n * uThick;',
    '  vFade = -mv.z;',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');
  const OUT_FS = [
    'uniform vec3 uColor;',
    'uniform float uNear;',
    'uniform float uFar;',
    'varying float vFade;',
    'void main(){',
    '  float a = 1.0 - smoothstep(uNear, uFar, vFade);',
    '  if (a <= 0.02) discard;',
    '  gl_FragColor = vec4(uColor, a);',
    '}'
  ].join('\n');
  function outlineMat(thick, color){
    const key = thick + '|' + (color || '#8a5a3b');
    if (_outline[key]) return _outline[key];
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color || '#8a5a3b') },
        uThick: { value: thick == null ? 0.03 : thick },
        uNear: { value: 42 }, uFar: { value: 62 }
      },
      vertexShader: OUT_VS, fragmentShader: OUT_FS,
      side: THREE.BackSide, transparent: true, depthWrite: false
    });
    m.userData.sharedMat = true;
    _outline[key] = m;
    return m;
  }
  NH.V38.outlineMat = outlineMat;

  function addShell(root, thick, color, minR){
    const mat = outlineMat(thick, color);
    const list = [];
    root.traverse(o => { if (o.isMesh && o.geometry && !o.userData.v38shell) list.push(o); });
    const mr = minR == null ? 0.55 : minR;
    for (const mesh of list){
      if (!mesh.geometry.attributes.normal){ try { mesh.geometry.computeVertexNormals(); } catch (e){ continue; } }
      /* 작은 부품은 외곽선 생략 — 드로우콜 절감 */
      try {
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        const r = mesh.geometry.boundingSphere ? mesh.geometry.boundingSphere.radius : 0;
        if (r < mr) continue;
      } catch (e){}
      const sh = new THREE.Mesh(mesh.geometry, mat);
      sh.userData.v38shell = true;
      sh.castShadow = false; sh.receiveShadow = false;
      sh.renderOrder = -1;
      mesh.add(sh);
    }
    return root;
  }
  NH.V38.addShell = addShell;

  /* ============================================================
   * 3) GLB 로드 + 재질 변환
   * ============================================================ */
  const MODELS = {
    Bakery: 'Bakery.glb', Windmill: 'Windmill.glb', BlackSmithShop: 'BlackSmithShop.glb',
    WizardShop: 'WizardShop.glb', Anvil: 'Anvil.glb', Cauldron: 'Cauldron.glb',
    Cake: 'Cake.glb', Donut: 'Donut.glb', Cupcake: 'Cupcake.glb', Bread: 'Bread.glb', Pie: 'Pie.glb',
    Fence: 'Fence_01.glb', rocksLarge: 'rocks-large.glb',
    gate: 'gate.glb', wall: 'wall.glb', wallCorner: 'wall-corner.glb', wallDoorway: 'wall-doorway.glb',
    metalGate: 'metal-gate.glb', tower: 'tower-square.glb', towerRoof: 'tower-square-top-roof.glb',
    bridge: 'bridge-straight.glb', flag: 'flag.glb', treeLarge: 'tree-large.glb'
  };
  NH.V38.MODELS = MODELS;

  /* 파스텔 색 보정 (명도 0.64~0.86 · 채도 0.45~0.80) */
  function pastel(color, lo, hi, sLo, sHi){
    const hsl = { h: 0, s: 0, l: 0 };
    color.getHSL(hsl);
    let s = hsl.s < 0.08 ? 0.10 : Math.min(sHi == null ? 0.80 : sHi, Math.max(sLo == null ? 0.45 : sLo, hsl.s));
    let l = Math.min(hi == null ? 0.86 : hi, Math.max(lo == null ? 0.64 : lo, hsl.l * 0.55 + 0.45));
    let h = hsl.h;
    if (hsl.s < 0.08) h = 0.10;   /* 거의 무채색(크림)은 따뜻한 크림으로 */
    const out = new THREE.Color();
    out.setHSL(h, s, l);
    return out;
  }
  NH.V38.pastel = pastel;

  /* 건물별 규격 (지붕 색 분리 · 회벽 · 목재 · 유리) */
  const BUILD_CFG = {
    Bakery:         { height: 7.4, roof: '#e8a294', wall: '#ffe9c9', wood: '#e9c9a0', glass: '#bfe9f7', brick: '#eec2a0', hide: ['Material', 'Material.002'] },
    Windmill:       { height: 13.5, roof: '#9ecfb8', wall: '#fbeeda', wood: '#e3c49a', glass: '#cfeafa', brick: '#e6bb95', wings: '#fff6e0' },
    BlackSmithShop: { height: 6.0, roof: '#a3a6c2', wall: '#f7e9d6', wood: '#dcb98c', glass: '#cfe3f2', brick: '#d8b492' },
    WizardShop:     { height: 7.2, roof: '#c4ace6', wall: '#efe6f8', wood: '#e0bd93', glass: '#cfe6fa', brick: '#e6d8f4' }
  };
  NH.V38.BUILD_CFG = BUILD_CFG;

  function metalMat(color, metalness, roughness){
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), metalness: metalness, roughness: roughness });
    m.envMapIntensity = 0.5;
    return m;
  }

  /* GLB 1개 인스턴스의 재질을 동화풍으로 변환 */
  function convert(root, cfg){
    cfg = cfg || {};
    const hide = new Set(cfg.hide || []);
    const metals = cfg.metals || {};
    root.traverse(o => {
      if (!o.isMesh) return;
      const src = Array.isArray(o.material) ? o.material : [o.material];
      const nm = (src[0] && (src[0].name || '')) || '';
      if (hide.has(nm)){ o.visible = false; return; }
      let m = null;
      if (cfg.tri){                                   /* 통짜 석조/바위 모델 */
        m = triplanar(cfg.tri.file, { tint: cfg.tri.tint, scale: cfg.tri.scale, bump: cfg.tri.bump });
      } else if (metals[nm] || /Anvil|Steel|Iron|Bronze|Silver|Metal|BlacksmithForge/i.test(nm)){
        const mc = metals[nm] || {};
        m = metalMat(mc.color || cfg.metal || '#c9d3e0', mc.metalness == null ? 0.62 : mc.metalness, mc.roughness == null ? 0.3 : mc.roughness);
      } else if (/Roof/i.test(nm)){
        m = triplanar('tex_roof_clean.png', { tint: cfg.roof || '#e8a294', scale: cfg.roofScale || 0.55, bump: cfg.roofBump || 0.14 });
      } else if (/Plaster|Stucco/i.test(nm)){
        m = triplanar('tex_building_stucco.png', { tint: cfg.wall || '#ffe9c9', scale: 0.42, bump: 0.1 });
      } else if (/Window|Glass/i.test(nm)){
        m = toon('#bfe9f7', { map: tex('tex_water_ripples.png'), transparent: true, opacity: 0.74, emissive: '#8fd8f2', emissiveIntensity: 0.22 });
        m.color.set(cfg.glass || '#bfe9f7');
      } else if (/Wings/i.test(nm)){
        m = triplanar('tex_wood_planks.png', { tint: cfg.wings || '#fff6e0', scale: 0.5, bump: 0.12 });
      } else if (/Rock/i.test(nm)){
        m = triplanar('tex_cliff_rock.png', { tint: cfg.rock || '#d3cdc0', scale: 0.5, bump: 0.22 });
      } else if (/Brick/i.test(nm)){
        m = triplanar('tex_stone_clean.png', { tint: cfg.brick || '#eec2a0', scale: 0.62, bump: 0.16 });
      } else if (/Wood|Door|Fence|Barrel|Stump|Branch/i.test(nm)){
        m = triplanar('tex_wood_planks.png', { tint: cfg.wood || '#ffe8cc', scale: 0.55, bump: 0.14 });
      } else if (/Stone|Rock|Block|Bricks/i.test(nm)){
        m = triplanar('tex_stone_clean.png', { tint: cfg.stone || '#f3e7d4', scale: 0.45, bump: 0.14 });
      } else {
        /* 이름 없는 재질 — 원래 색을 파스텔로 보정 (빵·케이크·도넛 등) */
        m = toon('#ffffff');
        const base = src[0] && src[0].color ? src[0].color.clone() : new THREE.Color('#ffd9a8');
        m.color.copy(pastel(base, cfg.pLo, cfg.pHi, cfg.pS, cfg.pSHi));
        if (cfg.tone === 'food') m.emissive = m.color.clone().multiplyScalar(0.06);
      }
      o.material = m;
      /* 큰 부위만 그림자를 드리워 모바일 그림자 패스 비용을 줄인다 */
      let big = 1;
      try {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        big = o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 1;
      } catch (e){}
      o.castShadow = big > 0.55;
      o.receiveShadow = false;
    });
    return root;
  }


  /* 보이는 메쉬만으로 바운딩 박스 (숨긴 장식·화면판 제외) */
  function visibleBox(obj){
    const box = new THREE.Box3();
    const tmp = new THREE.Box3();
    obj.updateMatrixWorld(true);
    obj.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      let vis = true, p = o;
      while (p && p !== obj.parent){ if (p.visible === false) { vis = false; break; } p = p.parent; }
      if (!vis) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      box.union(tmp);
    });
    if (box.isEmpty()) return new THREE.Box3().setFromObject(obj);
    return box;
  }

  /* 모델 인스턴스: 높이 정규화 + 바닥 정렬 + 외곽선 */
  function makeModel(name, cfg){
    cfg = cfg || {};
    const src = NH.V38.models[name];
    if (!src){ NH.V38.errors.push('no model ' + name); return null; }
    const g = src.scene.clone(true);
    convert(g, cfg);
    g.updateMatrixWorld(true);
    const box = visibleBox(g);
    const size = box.getSize(new THREE.Vector3());
    const s = (cfg.height || 6) / (size.y || 1);
    g.scale.setScalar(s);
    g.updateMatrixWorld(true);
    const b2 = visibleBox(g);
    g.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
    const wrap = new THREE.Group();
    wrap.add(g);
    if (cfg.outline !== false) addShell(wrap, cfg.outlineWidth || 0.03);
    wrap.userData.v38model = name;
    produce(name, wrap, cfg);
    return wrap;
  }
  NH.V38.makeModel = makeModel;

  /* 모델별 후처리 (풍차 날개 회전 등록 · 천막 교체 · 진열대) */
  const spinners = [];
  function produce(name, group, cfg){
    if (name === 'Windmill'){
      group.traverse(o => {
        if (o.isMesh && o.material && o.material.userData && o.material.userData.v38tri && /Wings/i.test(o.name || '')) spinners.push(o);
      });
      /* 날개를 메쉬 이름 없이도 돌리기 위해 유리·날개 재질 메쉬를 수집 */
      const wings = [];
      group.traverse(o => { if (o.isMesh && /Wings/i.test((o.material && o.material.name) || '')) wings.push(o); });
    }
  }

  function loadAll(cb){
    if (NH.V38.ready){ cb && cb(); return; }
    if (NH.V38._queue){ if (cb) NH.V38._queue.push(cb); return; }
    NH.V38._queue = cb ? [cb] : [];
    const names = Object.keys(MODELS);
    let left = names.length;
    const done = () => {
      if (--left > 0) return;
      NH.V38.ready = true;
      const q = NH.V38._queue || []; NH.V38._queue = null;
      q.forEach(f => { try { f(); } catch (e){ console.warn('v38 load cb', e); } });
      try { placeAll(); } catch (e){ console.warn('v38 place', e); }
    };
    if (!THREE.GLTFLoader){ NH.V38.errors.push('no GLTFLoader'); NH.V38.ready = true; return; }
    for (const key of names){
      const loader = new THREE.GLTFLoader();
      loader.load('assets/models/' + MODELS[key], (gltf) => {
        NH.V38.models[key] = gltf;
        done();
      }, undefined, (err) => {
        NH.V38.errors.push(key + ': ' + (err && err.message));
        done();
      });
    }
  }
  NH.V38.loadAll = loadAll;

  /* ============================================================
   * 4) 구불구불 스트라이프 천막 (종잇장 천막 대체)
   * ============================================================ */
  function awningTex(){
    if (NH.V38._awnTex) return NH.V38._awnTex;
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    const cols = ['#fff4e2', '#f7b3a3', '#a9dfd0', '#fff4e2', '#c9b6e6'];
    const w = 512 / 10;
    for (let i = 0; i < 10; i++){
      g.fillStyle = cols[i % cols.length];
      g.fillRect(i * w, 0, w + 1, 256);
      g.fillStyle = 'rgba(255,255,255,.32)';
      g.fillRect(i * w, 0, w * 0.22, 256);
    }
    for (let i = 0; i < 900; i++){
      g.fillStyle = 'rgba(140,109,90,' + (0.02 + Math.random() * 0.05) + ')';
      g.fillRect(Math.random() * 512, Math.random() * 256, 2 + Math.random() * 6, 1 + Math.random() * 2);
    }
    const t = new THREE.CanvasTexture(c);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    NH.V38._awnTex = t;
    return t;
  }

  function wavyAwning(width, depth, opts){
    opts = opts || {};
    const g = new THREE.Group();
    const segX = 26, segZ = 8;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), y = pos.getY(i);
      const t = (y + depth / 2) / depth;              /* 0 = 앞, 1 = 건물 쪽 */
      const sag = Math.sin((x / width + 0.5) * Math.PI * 3.4) * 0.11 * (1 - t);
      pos.setZ(i, -t * depth * 0.42 + sag * 0.6);
      pos.setY(i, y - (1 - t) * 0.62 - Math.sin((x / width + 0.5) * Math.PI) * 0.10);
    }
    geo.computeVertexNormals();
    const mat = toon('#ffffff', { map: awningTex(), side: THREE.DoubleSide });
    const cloth = new THREE.Mesh(geo, mat);
    cloth.rotation.x = -Math.PI / 2 + 0.28;
    cloth.castShadow = true;
    g.add(cloth);
    /* 앞단 물결 스캘럽 */
    const n = Math.max(4, Math.round(width / 0.42));
    const front = toon(opts.scallop || '#fff4e2', { side: THREE.DoubleSide });
    for (let i = 0; i < n; i++){
      const sx = -width / 2 + (i + 0.5) * (width / n);
      const sc = new THREE.Mesh(new THREE.CircleGeometry(width / n * 0.5, 10, 0, Math.PI), front);
      sc.position.set(sx, -0.30 - Math.sin((i + 0.5) / n * Math.PI) * 0.06, depth * 0.42 + 0.05);
      sc.rotation.x = -Math.PI / 2 + 0.35;
      g.add(sc);
    }
    return g;
  }
  NH.V38.wavyAwning = wavyAwning;

  /* ============================================================
   * 5) 파스텔 수정 (포탈·광맥·성문 옆)
   * ============================================================ */
  function crystalCluster(opts){
    opts = opts || {};
    const g = new THREE.Group();
    const base = opts.color || '#c9b6ff';
    const top = opts.top || '#f3e9ff';
    const map = tex('tex_crystal_ore.png');
    const n = opts.count || 3;
    const mat = new THREE.MeshToonMaterial({
      color: new THREE.Color(base), map: map, vertexColors: true,
      transparent: true, opacity: 0.78, gradientMap: P.gradientMap()
    });
    mat.userData.v38crystal = true;
    for (let i = 0; i < n; i++){
      const h = (opts.h || 1.15) * (0.62 + Math.random() * 0.75);
      const r = h * (0.16 + Math.random() * 0.08);
      const geo = new THREE.ConeGeometry(r, h, 6, 1);
      /* 정점 그라데이션: 아래 진하고 위로 갈수록 연한 파스텔 */
      const cBase = new THREE.Color(base), cTop = new THREE.Color(top);
      const posA = geo.attributes.position;
      const col = new Float32Array(posA.count * 3);
      for (let k = 0; k < posA.count; k++){
        const t = (posA.getY(k) + h / 2) / h;
        const c = cBase.clone().lerp(cTop, Math.min(1, Math.max(0, t)));
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, mat);
      const a = Math.random() * Math.PI * 2, d = i === 0 ? 0 : 0.20 + Math.random() * 0.34;
      m.position.set(Math.cos(a) * d, h / 2 - 0.04, Math.sin(a) * d);
      m.rotation.z = (Math.random() - 0.5) * (i === 0 ? 0.12 : 0.42);
      m.rotation.y = Math.random() * 3;
      m.castShadow = true;
      g.add(m);
    }
    /* 바닥 자갈 받침 */
    const rockMat = toon('#e6dfd2', { map: P.tex('rock') });
    for (let i = 0; i < 3; i++){
      const r = 0.16 + Math.random() * 0.12;
      const s = P.sph(r, rockMat, 8);
      s.position.set((Math.random() - 0.5) * 0.7, r * 0.4, (Math.random() - 0.5) * 0.7);
      s.scale.y = 0.6;
      g.add(s);
    }
    /* 글로우 + 은은한 빛 */
    const glowTex = glowTexture();
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(top), transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.setScalar((opts.h || 1.15) * 2.3);
    sp.position.y = (opts.h || 1.15) * 0.55;
    g.add(sp);
    const pl = new THREE.PointLight(new THREE.Color(base), opts.light || 0.55, 7.5, 2);
    pl.position.y = (opts.h || 1.15) * 0.7;
    g.add(pl);
    return g;
  }
  NH.V38.crystalCluster = crystalCluster;

  function glowTexture(){
    if (NH.V38._glowTex) return NH.V38._glowTex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    NH.V38._glowTex = t;
    return t;
  }
  NH.V38.glowTexture = glowTexture;

  /* ============================================================
   * 6) 배치
   * ============================================================ */
  function group(){ return W.overworldGroup || W.scene; }
  function ground(x, z){ return W.getGroundHeight(x, z); }

  /* 6-1) 마을 대장간 / 상점 — 절차 건물 몸체를 GLB로 교체 */
  function swapBuilding(id, modelName, cfg){
    const rec = W.buildings && W.buildings[id];
    if (!rec) return null;
    /* 같은 id의 절차 건물 그룹을 씬 어디에 있든 찾아 숨긴다
       (v33 이후 건물이 재생성되며 buildings[id].mesh가 비는 경우 대비) */
    const host = rec.mesh;
    const stale = [];
    W.scene.traverse(o => {
      if (o === W.scene || o === host) return;
      if (host && host.getObjectById && host.getObjectById(o.id)) return;
      if (o.userData && o.userData.building === id && !o.userData.v38swap && o.visible) stale.push(o);
    });
    for (const o of stale) o.visible = false;
    const m = makeModel(modelName, cfg);
    if (!m) return null;
    if (host && host.parent){
      const holder = new THREE.Group();
      const s = host.scale.x || 1;
      holder.scale.setScalar(1 / s);
      holder.userData.v38swap = true;
      holder.add(m);
      for (const c of host.children.slice()){
        if (c === holder) continue;
        if (c.userData && c.userData.v38keep) continue;
        c.visible = false;
      }
      host.add(holder);
      rec.glb = m;
    } else {
      m.position.set(rec.x, ground(rec.x, rec.z), rec.z);
      m.rotation.y = rec.rot || 0;
      m.userData.v38swap = true;
      group().add(m);
      rec.glb = m;
      rec.v38model = m;
    }
    return m;
  }

  /* 6-2) 마법 상점 · 풍차 (마을 외곽) */
  function freeSpot(cands, r, extra){
    for (const [x, z] of cands){
      if (W.zoneAt(x, z) > 0) continue;
      if (W.getGroundHeight(x, z) < W.beach.waterY + 0.6) continue;
      if (W.blockedAt && W.blockedAt(x, z, r)) continue;
      if (W.nearRoad && W.nearRoad(x, z, r + 1)) continue;
      let bad = false;
      for (const n of (W.nodes || [])) if (Math.hypot(n.x - x, n.z - z) < r + 2.2){ bad = true; break; }
      if (!bad && extra) bad = !!extra(x, z, r);
      if (!bad) return { x, z };
    }
    return null;
  }

  const placed = {};
  NH.V38.placed = placed;

  function placeVillage(){
    swapBuilding('forge', 'BlackSmithShop', Object.assign({ outlineWidth: 0.03 }, BUILD_CFG.BlackSmithShop));
    swapBuilding('warehouse', 'WizardShop', Object.assign({ outlineWidth: 0.03 }, BUILD_CFG.WizardShop));

    /* 대장간 앞 모루·가마솥 */
    const f = W.buildings.forge;
    if (f){
      const a = makeModel('Anvil', { height: 1.15, outlineWidth: 0.025, metals: { Anvil: { color: '#a9b4c6', metalness: 0.52, roughness: 0.42 }, Anvil_Screen: { color: '#cfd8e6', metalness: 0.35, roughness: 0.5 } } });
      if (a){
        const fx = f.x + Math.sin(f.rot) * 3.4 + 1.6, fz = f.z + Math.cos(f.rot) * 3.4 - 0.6;
        a.position.set(fx, ground(fx, fz), fz);
        a.rotation.y = f.rot + 0.5;
        group().add(a);
      }
      const c1 = makeModel('Cauldron', { height: 0.95, outlineWidth: 0.024, metals: { Black_Cauldron: { color: '#8e8aa0', metalness: 0.4, roughness: 0.5 } } });
      if (c1){
        const cx = f.x + Math.sin(f.rot) * 3.0 - 2.0, cz = f.z + Math.cos(f.rot) * 3.0 + 0.9;
        c1.position.set(cx, ground(cx, cz), cz);
        c1.rotation.y = f.rot - 0.4;
        group().add(c1);
        placed.cauldron = c1;
      }
    }
    /* 풍차 — 마을 북쪽 들판 */
    const cands = [[-21, -20], [-25, -13], [-19, 21], [24, 6], [21, 18], [-24, 12], [-28, -8], [-30, 4], [26, -6], [-20, 26], [12, 24], [-12, -26]];
    NH.V38.windmillTries = [];
    let wSpot = null;
    for (const [x, z] of cands){
      const why = [];
      if (W.zoneAt(x, z) > 0) why.push('zone');
      if (W.waterDepth && W.waterDepth(x, z) > 0.05) why.push('water');
      if (W.blockedAt && W.blockedAt(x, z, 2.6)) why.push('blocked');
      if (W.nearRoad && W.nearRoad(x, z, 2.4)) why.push('road');
      for (const n of (W.nodes || [])) if (Math.hypot(n.x - x, n.z - z) < 3.6){ why.push('node'); break; }
      NH.V38.windmillTries.push(x + ',' + z + ':' + (why.join('|') || 'ok'));
      if (!why.length && !wSpot) wSpot = { x, z };
    }
    if (!wSpot) wSpot = { x: -27, z: -16 };
    if (wSpot){
      const w = makeModel('Windmill', Object.assign({}, BUILD_CFG.Windmill));
      if (w){
        w.position.set(wSpot.x, ground(wSpot.x, wSpot.z), wSpot.z);
        w.rotation.y = Math.atan2(-wSpot.x, -wSpot.z);
        group().add(w);
        placed.windmill = w;
        W.obstacles.push({ type: 'circle', x: wSpot.x, z: wSpot.z, r: 3.4 });
        /* 날개 회전 대상 */
        w.traverse(o => { if (o.isMesh && /Wings/i.test((o.material && o.material.name) || '')) spinners.push(o); });
      }
    }
  }

  /* 6-3) 마을 거리 베이커리 — 문 연 뒤 GLB 빵집 + 진열 빵 */
  NH.V38.dressBakeryStreet = function(){
    try { return dressBakeryStreet(); } catch (e){ NH.V38.errors.push('bakery:' + e.message); return null; }
  };
  function dressBakeryStreet(){
    const n11 = NH.Nyang911;
    if (!n11 || !n11.builds) return null;
    const rec = n11.builds.bakery;
    if (!rec || !rec.group){ return null; }
    if (rec.glb) return rec.glb;
    const host = rec.group;
    const holder = new THREE.Group();
    holder.scale.setScalar(1 / (host.scale.x || 1));
    const cfg = Object.assign({ outlineWidth: 0.03 }, BUILD_CFG.Bakery);
    /* GLB 천막(종잇장) 숨기고 구불구불 천막으로 */
    const m = makeModel('Bakery', cfg);
    if (!m) return null;
    const bb = visibleBox(m);
    const size = bb.getSize(new THREE.Vector3());
    const awn = wavyAwning(size.x * 0.92, Math.min(size.z * 0.5, 2.6));
    awn.position.set(0, size.y * 0.52, size.z * 0.5 - 0.35);
    m.add(awn);
    holder.add(m);
    for (const c of host.children.slice()){ if (c !== holder && !(c.userData && c.userData.v38keep)) c.visible = false; }
    host.add(holder);
    rec.glb = m;
    /* 빵 진열 (케이크·도넛·컵케이크·빵·파이) */
    const front = (d) => ({ x: rec.x + Math.sin(rec.rot) * d, z: rec.z + Math.cos(rec.rot) * d });
    const items = [['Cake', 0.62], ['Donut', 0.22], ['Cupcake', 0.30], ['Bread', 0.34], ['Pie', 0.40]];
    const g = new THREE.Group();
    items.forEach(([n, h], i) => {
      const it = makeModel(n, { height: h, tone: 'food', outlineWidth: 0.012 });
      if (!it) return;
      const p = front(2.35 + (i % 2) * 0.42);
      const side = (i - 2) * 0.46;
      it.position.set(p.x + Math.cos(rec.rot) * side, ground(p.x, p.z) + 0.72 + (i % 2) * 0.16, p.z - Math.sin(rec.rot) * side);
      it.rotation.y = rec.rot + (i * 0.4);
      g.add(it);
    });
    group().add(g);
    placed.bakeryGoods = g;
  }

  /* 6-4) 구역 관문 성문 (성벽 + 탑 + 깃발) */
  const GATE_ROOF = ['#a6dfd0', '#a6cef0', '#f0b3a0', '#cdb3e6', '#e5c687', '#b6b3dc'];
  function buildGatehouses(){
    let n = 0;
    for (const br of (W.barriers || [])){
      const zi = NH_DATA.ZONES[br.zone - 1];
      if (!zi) continue;
      const g = new THREE.Group();
      g.name = 'v38gate:' + br.zone;
      const px = br.x, pz = br.z, rot = br.rot;
      const tx = Math.cos(rot), tz = -Math.sin(rot);      /* 접선 방향 */
      const nx = Math.sin(rot), nz = Math.cos(rot);       /* 통로 법선 */
      const half = W.gateW / 2 + 1.9;
      const roofC = GATE_ROOF[(br.zone - 1) % GATE_ROOF.length];
      const stone = triplanar('tex_stone_clean.png', { tint: '#f4ead8', scale: 0.30, bump: 0.14 });
      const towerCfg = { tri: { file: 'tex_stone_clean.png', tint: '#f6ecda', scale: 0.30, bump: 0.14 }, outlineWidth: 0.03, height: 1 };
      for (const side of [-1, 1]){
        const bx = px + tx * half * side, bz = pz + tz * half * side;
        const by = ground(bx, bz);
        /* 탑 몸체 */
        const tw = makeModel('tower', { height: 5.6, outlineWidth: 0.03, tri: { file: 'tex_stone_clean.png', tint: '#f6ecda', scale: 0.30, bump: 0.14 } });
        if (tw){
          tw.position.set(bx, by, bz);
          tw.rotation.y = rot;
          g.add(tw);
        }
        /* 탑 지붕 (파스텔 분리) */
        const rf = makeModel('towerRoof', { height: 2.5, outlineWidth: 0.028, tri: { file: 'tex_roof_clean.png', tint: roofC, scale: 0.62, bump: 0.14 } });
        if (rf){
          rf.position.set(bx, by + 5.5, bz);
          rf.rotation.y = rot + Math.PI / 4;
          g.add(rf);
        }
        /* 깃발 */
        const fg = makeModel('flag', { height: 1.9, outlineWidth: 0.02, tri: { file: 'tex_roof_clean.png', tint: roofC, scale: 1.6, bump: 0.08 } });
        if (fg){
          fg.position.set(bx + tx * 0.8 * side, by + 7.4, bz + tz * 0.8 * side);
          fg.rotation.y = rot + (side > 0 ? 0.4 : -0.4);
          g.add(fg);
        }
        /* 성벽 3칸 */
        for (let i = 1; i <= 3; i++){
          const wx = px + tx * (half + i * 2.55) * side, wz = pz + tz * (half + i * 2.55) * side;
          const wm = makeModel('wall', { height: 3.5, outlineWidth: 0.028, tri: { file: 'tex_stone_clean.png', tint: '#f2e7d3', scale: 0.30, bump: 0.14 } });
          if (!wm) break;
          wm.position.set(wx, ground(wx, wz), wz);
          wm.rotation.y = rot;
          g.add(wm);
        }
        /* 끝 모서리 성벽 */
        const ex = px + tx * (half + 3 * 2.55 + 1.2) * side, ez = pz + tz * (half + 3 * 2.55 + 1.2) * side;
        const cm = makeModel('wallCorner', { height: 3.6, outlineWidth: 0.028, tri: { file: 'tex_stone_clean.png', tint: '#f2e7d3', scale: 0.30, bump: 0.14 } });
        if (cm){
          cm.position.set(ex, ground(ex, ez), ez);
          cm.rotation.y = rot;
          g.add(cm);
        }
        /* 문짝 (활짝 열린 상태로 탑 옆에 붙임) */
        const gm = makeModel('gate', { height: 3.9, outlineWidth: 0.024, tri: { file: 'tex_wood_planks.png', tint: '#f0cda2', scale: 0.9, bump: 0.12 } });
        if (gm){
          gm.position.set(px + tx * (half - 2.6) * side + nx * 0.6, ground(px, pz), pz + tz * (half - 2.6) * side + nz * 0.6);
          gm.rotation.y = rot + (side > 0 ? -1.35 : 1.35);
          g.add(gm);
        }
      }
      group().add(g);
      placed['gate' + br.zone] = g;
      n++;
      /* 성문 옆 파스텔 수정 */
      if (br.zone !== 5){
        const cxp = px + tx * (half + 8.6) + nx * 1.2, czp = pz + tz * (half + 8.6) + nz * 1.2;
        const cr = crystalCluster({ h: 1.25, color: br.zone === 4 ? '#f7c0a0' : (br.zone === 1 ? '#a9e6cf' : '#c9b6ff'), top: '#fff2fb', count: 4, light: 0.5 });
        cr.position.set(cxp, ground(cxp, czp), czp);
        group().add(cr);
      }
    }
    NH.V38.counts.gatehouses = n;
  }

  /* 6-5) 큰 바위 · 울타리 · 나무 (성문 주변 · 마을 절벽) */
  function scatterProps(){
    let rocks = 0, fences = 0;
    for (const zi of NH_DATA.ZONES){
      const b = W.zoneBasis(zi);
      for (let i = 0; i < 3; i++){
        const a = (i / 3) * Math.PI * 2 + zi.id;
        const x = zi.cx + Math.cos(a) * (zi.r - 6) + (i - 1) * 2.2;
        const z = zi.cz + Math.sin(a) * (zi.r - 6);
        if (W.inGate(x, z, 3) > 0) continue;
        if (Math.hypot(x - zi.boss.x, z - zi.boss.z) < 6) continue;
        const r = makeModel('rocksLarge', { height: 1.5 + (i % 2) * 0.4, outlineWidth: 0.026, tri: { file: 'tex_cliff_rock.png', tint: zi.id === 5 ? '#e8eef5' : '#dcd3c4', scale: 0.55, bump: 0.22 } });
        if (!r) break;
        r.position.set(x, ground(x, z), z);
        r.rotation.y = a * 1.7;
        group().add(r);
        rocks++;
      }
    }
    /* 마을 절벽·해변 울타리 */
    const fenceSpots = [[-30, -6, 0.4], [-30, 2, 1.2], [-29, 10, 2.0], [22, -22, -0.5], [26, -12, 0.6], [-16, 26, 0.2], [14, 26, -0.3]];
    for (const [x, z, ry] of fenceSpots){
      if (W.zoneAt(x, z) > 0) continue;
      if (ground(x, z) < W.beach.waterY + 0.5) continue;
      const f = makeModel('Fence', { height: 2.35, outlineWidth: 0.024, tri: { file: 'tex_wood_planks.png', tint: '#ffe8cc', scale: 0.9, bump: 0.14 } });
      if (!f) break;
      f.position.set(x, ground(x, z), z);
      f.rotation.y = ry;
      group().add(f);
      fences++;
    }
    NH.V38.counts.bigRocks = rocks;
    NH.V38.counts.fences = fences;
  }

  /* 6-6) 무인도로 놓인 넓은 돌다리 + 성문 옆 수정 광맥 */
  function buildBridge(){
    const isl = W.island;
    if (!isl) return;
    /* 섬 가장자리 ↔ 모래사장 사이 물길 */
    const y = W.beach.waterY;
    const segs = 3;
    const g = new THREE.Group();
    const startX = isl.x + 5.6, endX = -46.4;
    const step = (endX - startX) / (segs - 1);
    for (let i = 0; i < segs; i++){
      const x = startX + step * i;
      const z = isl.z;
      const m = makeModel('bridge', { height: 4.4, outlineWidth: 0.028, tri: { file: 'tex_stone_clean.png', tint: '#f2e7d5', scale: 0.30, bump: 0.14 } });
      if (!m) break;
      m.position.set(x, y - 1.1, z);
      m.rotation.y = Math.PI / 2;
      g.add(m);
    }
    group().add(g);
    placed.islandBridge = g;
    NH.V38.counts.bridgeSegs = segs;
  }

  /* 6-7) 6구역 최종 미로 입구 철창문 + 입구 수정 */
  function dressFinalMaze(){
    const maze = NH.P937 && NH.P937.finalMazeGroup;
    if (!maze || maze.userData.v38) return;
    maze.userData.v38 = true;
    const boss = NH_DATA.ZONES[5].boss;
    const cx = boss.x, cz = boss.z + 5;
    const stoneCfg = { height: 4.6, outlineWidth: 0.026, tri: { file: 'tex_stone_clean.png', tint: '#e9dff2', scale: 0.32, bump: 0.14 } };
    for (const s of [-1, 1]){
      const d = makeModel('wallDoorway', stoneCfg);
      if (!d) break;
      d.position.set(cx + s * 2.4, ground(cx + s * 2.4, cz), cz);
      d.rotation.y = 0;
      maze.add(d);
    }
    const mg = makeModel('metalGate', { height: 4.0, outlineWidth: 0.02, metals: { colormap: { color: '#d4dce8', metalness: 0.62, roughness: 0.28 } } });
    if (mg){
      mg.position.set(cx, ground(cx, cz), cz);
      maze.add(mg);
    }
    const cr = crystalCluster({ h: 1.4, color: '#c9b6ff', top: '#f7f0ff', count: 5, light: 0.7 });
    cr.position.set(cx + 4.6, ground(cx + 4.6, cz + 1.2), cz + 1.2);
    maze.add(cr);
  }

  /* ============================================================
   * 7) 톤 · 조명 (ACES + 파스텔)
   * ============================================================ */
  function applyTone(){
    const R = W.renderer;
    if (!R) return;
    /* 조명·톤: 파스텔 + 따뜻한 색감 (ACES 0.72 — 하얗게 뜨지 않는 스윗스팟) */
    if (THREE.ACESFilmicToneMapping != null){
      R.toneMapping = THREE.ACESFilmicToneMapping;
      R.toneMappingExposure = 0.72;
    }
    if (W.sun){
      W.sun.color.set('#fff3d6');
      W.sun.intensity = 1.45;
      W.sun.shadow.normalBias = 0.03;
      W.sun.shadow.bias = -0.0006;
    }
    if (W.hemi){ W.hemi.intensity = 0.62; }
    /* 채움광·림라이트 */
    if (!W.v38fill){
      const fill = new THREE.DirectionalLight('#d8ecff', 0.22);
      fill.position.set(-12, 9, -14);
      W.scene.add(fill);
      W.v38fill = fill;
      const rim = new THREE.DirectionalLight('#ffd9b0', 0.30);
      rim.position.set(-6, 4, -18);
      W.scene.add(rim);
      W.v38rim = rim;
      if (W.overworldGroup){ W.overworldGroup.add(fill); W.overworldGroup.add(rim); }
    }
    /* 금속·유리 재질용 환경 반사 (RoomEnvironment 유사 — 은은한 하이라이트) */
    try {
      if (THREE.PMREMGenerator && !W.scene.environment){
        const pm = new THREE.PMREMGenerator(R);
        const es = new THREE.Scene();
        es.background = new THREE.Color('#e6f0fa');
        const mk = (color, intensity, w, h, pos, rot) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color) }));
          m.material.color.multiplyScalar(intensity);
          m.position.set(pos[0], pos[1], pos[2]);
          if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
          es.add(m);
        };
        mk('#ffffff', 1.6, 18, 12, [0, 9, 0], [Math.PI / 2, 0, 0]);      /* 천장 */
        mk('#fff3d6', 1.2, 10, 8, [8, 4, 6], [0, -Math.PI / 3, 0]);    /* 따뜻한 측광 */
        mk('#d8ecff', 0.9, 8, 8, [-9, 3, -7], [0, Math.PI / 3, 0]);    /* 차가운 반대편 */
        mk('#ffe6c4', 0.7, 14, 5, [0, 1, 10], [0, Math.PI, 0]);        /* 바닥 반사 */
        W.scene.environment = pm.fromScene(es, 0.05).texture;
        pm.dispose();
        /* r147: scene.environmentIntensity 미지원 → 재질별 envMapIntensity로 제어 */
        W.scene.userData.envIntensity = 0.5;
      }
    } catch (e){ console.warn('v38 env', e); }
    /* 11차 H(?v=39): 구 카메라 거리(33.4) 덮어쓰기 삭제 — 카메라는 world.js/v39(32°·20.5) 단독 소유 */
    W.CAM.fov = 42;
    if (W.camera){ W.camera.fov = 42; W.camera.updateProjectionMatrix(); }
  }

  NH.V38.dressBakeryStreet = dressBakeryStreet;

  /* ============================================================
   * 8) 적용 & 상태
   * ============================================================ */
  function placeAll(){
    try { placeVillage(); } catch (e){ NH.V38.errors.push('village:' + e.message); }
    try { dressBakeryStreet(); } catch (e){ NH.V38.errors.push('bakery:' + e.message); }
    try { buildGatehouses(); } catch (e){ NH.V38.errors.push('gate:' + e.message); }
    try { scatterProps(); } catch (e){ NH.V38.errors.push('scatter:' + e.message); }
    try { buildBridge(); } catch (e){ NH.V38.errors.push('bridge:' + e.message); }
    try { dressFinalMaze(); } catch (e){ NH.V38.errors.push('maze:' + e.message); }
    try { if (NH.V38Props && NH.V38Props.placeAll) NH.V38Props.placeAll(); } catch (e){ NH.V38.errors.push('props:' + e.message); }
    try { if (NH.V38Props2 && NH.V38Props2.placeAll) NH.V38Props2.placeAll(); } catch (e){ NH.V38.errors.push('props2:' + e.message); }
    try { if (NH.V38Kaykit && NH.V38Kaykit.placeAll) NH.V38Kaykit.placeAll(); } catch (e){ NH.V38.errors.push('kaykit:' + e.message); }
    try { limitLights(6); } catch (e){}
  }
  NH.V38.placeAll = placeAll;

  /* 모바일 프레임 보호 — 점광원은 가장 가까운 6개만 유지 (나머지는 발광 스프라이트로 충분) */
  function limitLights(max){
    const list = [];
    W.scene.traverse(o => { if (o.isPointLight) list.push(o); });
    list.forEach((l, i) => { if (i >= (max || 6)) l.visible = false; });
    NH.V38.counts.pointLights = Math.min(list.length, max || 6);
    NH.V38.counts.pointLightsAll = list.length;
    if (W.renderer && W.renderer.shadowMap){
      try { W.renderer.shadowMap.type = THREE.PCFShadowMap; } catch (e){}
    }
    return list.length;
  }
  NH.V38.limitLights = limitLights;

  NH.V38.apply = function(){
    if (this.applied) return;
    this.applied = true;
    try { applyTone(); } catch (e){ console.warn('v38 tone', e); }
    loadAll(null);
  };

  NH.V38.status = function(){
    return {
      applied: !!this.applied, ready: !!this.ready,
      models: Object.keys(this.models).length,
      counts: this.counts, errors: this.errors.slice(0, 6),
      tone: W.renderer ? W.renderer.toneMappingExposure : null,
      windmill: !!placed.windmill, cauldron: !!placed.cauldron, camDist: W.CAM.dist, fov: W.CAM.fov, lights: this.counts.pointLightsAll,
      bakeryGoods: placed.bakeryGoods ? placed.bakeryGoods.children.length : 0
    };
  };

  /* World.init 래핑 (v37 다음) */
  const prevInit = W.init.bind(W);
  W.init = function(container){
    const r = prevInit(container);
    try { NH.V38.apply(); } catch (e){ console.warn('v38 apply', e); }
    return r;
  };

  /* 빵집 문 열리면 GLB 교체 */
  if (NH.Nyang911 && NH.Nyang911.spawnBuilding){
    const origSpawn = NH.Nyang911.spawnBuilding.bind(NH.Nyang911);
    NH.Nyang911.spawnBuilding = function(d, silent){
      const r = origSpawn(d, silent);
      try { if (d && d.id === 'bakery') setTimeout(() => { try { dressBakeryStreet(); } catch (e){} }, 30); } catch (e){}
      return r;
    };
  }

  /* 풍차 날개 회전 (update 훅) */
  NH.V38.spin = function(dt){
    for (const o of spinners){
      try { o.rotation.z -= dt * 0.45; } catch (e){}
    }
  };
})();
