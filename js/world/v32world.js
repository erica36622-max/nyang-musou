/* ============================================================
 * 냥이 무쌍 · 11차 배치 A (?v=32) · 월드 화풍 레이어
 *  기준: assets/redesign_1_full_ui.png · zone2/3_cartoon3d_pastel.png · plaza_floor_catpaw.png
 *  - ACES 필름 톤매핑 + 웜 3점 조명 + PCFSoft 그림자 + PMREM 환경 반사
 *  - 광장 = 발바닥 벽돌 타일(외곽 페이드) / 전 구역 = 파스텔 카툰 바닥 (형광 육각 격자 제거)
 *  - MeshToon(2단 명암) → MeshStandard(부드러운 카툰 셰이딩)
 *  - 밀밭 철거 자리 = 낮은 원목 울타리 + 파스텔 야생화 꽃밭 + 둥근 덤불
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World) return;
  const W = NH.World;
  NH.V32World = NH.V32World || { floors: [], applied: false };

  /* 밀바닥 disc(지형 높이 추종) — 기존 _addHexDisc 대체 */
  function makeDisc(cx, cz, radius, tex, opt){
    opt = opt || {};
    const rings = 16, segs = 72;
    const verts = [0, 0, 0], uvs = [cx / opt.uv, cz / opt.uv], idx = [];
    for (let ri = 1; ri <= rings; ri++){
      const rad = radius * (ri / rings);
      for (let si = 0; si < segs; si++){
        const a = (si / segs) * Math.PI * 2;
        const px = Math.cos(a) * rad, pz = Math.sin(a) * rad;
        verts.push(px, 0, pz);
        uvs.push((cx + px) / opt.uv, (cz + pz) / opt.uv);
      }
    }
    for (let si = 0; si < segs; si++){
      const a1 = 1 + si, a2 = 1 + ((si + 1) % segs);
      idx.push(0, a2, a1);
    }
    for (let ri = 1; ri < rings; ri++){
      const b0 = 1 + (ri - 1) * segs, b1 = 1 + ri * segs;
      for (let si = 0; si < segs; si++){
        const n1 = (si + 1) % segs;
        idx.push(b0 + si, b0 + n1, b1 + si);
        idx.push(b0 + n1, b1 + n1, b1 + si);
      }
    }
    const geo = new THREE.BufferGeometry();
    for (let i = 0; i < verts.length; i += 3){
      const wx = cx + verts[i], wz = cz + verts[i + 2];
      verts[i + 1] = W.getGroundHeight(wx, wz) + (opt.lift == null ? 0.03 : opt.lift);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.97, metalness: 0.0,
      transparent: true, opacity: 1, depthWrite: false,
      alphaMap: NH.V32.radialAlpha(opt.inner),
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, 0, cz);
    mesh.receiveShadow = true;
    mesh.renderOrder = 2;
    mesh.userData.v32Floor = true;
    (W.overworldGroup || W.scene).add(mesh);
    return mesh;
  }

  NH.V32World.apply = function(){
    if (this.applied) return;
    this.applied = true;
    const R = W.renderer;
    const scene = W.scene;

    /* ---------- 1) 렌더러 톤매핑 ---------- */
    if (THREE.ACESFilmicToneMapping != null){
      R.toneMapping = THREE.ACESFilmicToneMapping;
      /* 11차 C: 파스텔 과노출로 물빠져 보이던 화면 → 대비 살리기 */
      R.toneMappingExposure = 0.81;
    }
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    if ('outputEncoding' in R) R.outputEncoding = THREE.sRGBEncoding;
    if ('useLegacyLights' in R) R.useLegacyLights = true;

    /* ---------- 2) 웜 3점 조명 ---------- */
    if (W.sun){
      W.sun.color.set('#FFF3D6');
      W.sun.intensity = 1.32;
      W.sun.shadow.mapSize.set(2048, 2048);
      W.sun.shadow.bias = -0.0005;
      W.sun.shadow.normalBias = 0.035;
      const s = 30;
      W.sun.shadow.camera.left = -s; W.sun.shadow.camera.right = s;
      W.sun.shadow.camera.top = s; W.sun.shadow.camera.bottom = -s;
      W.sun.shadow.camera.near = 1; W.sun.shadow.camera.far = 120;
      W.sun.shadow.camera.updateProjectionMatrix();
    }
    if (W.hemi){
      W.hemi.color.set('#FFF7E8');
      W.hemi.groundColor.set('#B9CFA2');
      W.hemi.intensity = 0.52;
    }
    scene.children.forEach(o => {
      if (o.isDirectionalLight && o !== W.sun){
        o.color.set('#FFE3BC');
        o.intensity = 0.20;
      }
    });

    /* ---------- 3) 파스텔 환경맵(PMREM) ---------- */
    try{
      const pm = new THREE.PMREMGenerator(R);
      const cv = document.createElement('canvas');
      cv.width = 32; cv.height = 128;
      const g = cv.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 128);
      grd.addColorStop(0, '#BFE3FF');
      grd.addColorStop(0.45, '#FFF8E8');
      grd.addColorStop(0.7, '#FFF1D8');
      grd.addColorStop(1, '#B9CFA2');
      g.fillStyle = grd; g.fillRect(0, 0, 32, 128);
      const et = new THREE.CanvasTexture(cv);
      et.mapping = THREE.EquirectangularReflectionMapping;
      if ('encoding' in et) et.encoding = THREE.sRGBEncoding;
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12),
        new THREE.MeshBasicMaterial({ map: et, side: THREE.BackSide })));
      const rt = pm.fromScene(envScene, 0.03);
      scene.environment = rt.texture;
      pm.dispose();
    } catch (e){ console.warn('v32 env', e); }

    /* ---------- 4) 하늘 · 안개 (파스텔 크림) ---------- */
    try{
      if (W.sky && W.sky.material){
        const cv = document.createElement('canvas');
        cv.width = 16; cv.height = 256;
        const g = cv.getContext('2d');
        const grd = g.createLinearGradient(0, 0, 0, 256);
        grd.addColorStop(0, '#8FCBF0');
        grd.addColorStop(0.34, '#BFE6F7');
        grd.addColorStop(0.62, '#EAF7EA');
        grd.addColorStop(0.82, '#FFF6DE');
        grd.addColorStop(1, '#F3EBD6');
        g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
        const tex = new THREE.CanvasTexture(cv);
        if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
        W.sky.material.map = tex;
        W.sky.material.needsUpdate = true;
      }
    } catch (e){}
    /* 구역별 안개 팔레트 — 어둡고 탁한 색 → 크림 파스텔 */
    const palVillage = { fog: '#F6EEDC', sky: '#FFFDF6', hemi: '#FFF7E8', ground: '#B9CFA2' };
    const palZones = [
      { fog: '#EFF6DE', sky: '#FFFDF6', hemi: '#FFF7E8', ground: '#A9CF92' },
      { fog: '#E6F0E4', sky: '#FFFDF6', hemi: '#F3F8E8', ground: '#9CC49A' },
      { fog: '#EEF2F8', sky: '#FFFDF6', hemi: '#F4F7FF', ground: '#B9C6D6' },
      { fog: '#F7E7DA', sky: '#FFFDF6', hemi: '#FFEEDC', ground: '#C8A894' },
      { fog: '#F2F8FC', sky: '#FFFDF6', hemi: '#F0F8FF', ground: '#C6DCE6' },
      { fog: '#EDE6F4', sky: '#FFFDF6', hemi: '#F3ECFF', ground: '#A796BE' }
    ];
    W.zoneFog = [palVillage].concat(palZones);
    if (scene.fog){
      scene.fog.color.set(palVillage.fog);
      /* 11차 C: 카메라 시야 안이 뿌옇지 않게 안개를 뒤로 민다 */
      scene.fog.density = 0.0034;
    }
    R.setClearColor(new THREE.Color(palVillage.fog));

    /* ---------- 5) 바닥 텍스처(초원) 교체 ---------- */
    try{
      if (W.ground && W.ground.material){
        const gt = NH.V32.grassTile(R, { base:'#A8DE90', mid:'#93D47B', light:'#C9EFA9', dark:'#7FC468', flowerA:'#FFF8E6', flowerB:'#FFD0E2' });
        gt.repeat.set(64, 76);
        W.ground.material.map = gt;
        W.ground.material.roughness = 0.95;
        W.ground.material.metalness = 0.0;
        W.ground.material.needsUpdate = true;
      }
    } catch (e){ console.warn('v32 ground', e); }

    /* ---------- 5b) 바닥 색면 — 고주파 육각 무늬 제거 (부드러운 파스텔) ---------- */
    try{ this.repaintGround(); } catch (e){ console.warn('v32 ground paint', e); }

    /* ---------- 6) 기존 육각 바닥 제거 → 파스텔 바닥 재구성 ---------- */
    for (const f of this.floors){
      try{ if (f.m && f.m.parent) f.m.parent.remove(f.m); else W.scene.remove(f.m); } catch (e){}
    }
    this.floors = [];
    /* 광장: 발바닥 벽돌 — 기존 campItems.floor 평면을 그대로 쓰고 텍스처만 교체 */
    const maskCv = this.blobMaskCanvas();
    const applyPaw = (tex) => {
      try{
        if (this.plazaMat){
          this.plazaMat.map = tex;
          this.plazaMat.needsUpdate = true;
        }
      } catch (e){}
    };
    const floor = W.campItems && W.campItems.floor;
    if (floor){
      const mat = new THREE.MeshStandardMaterial({
        map: NH.V32.pawFloor(R, maskCv, applyPaw),
        transparent: true, opacity: 1, depthWrite: false,
        roughness: 0.95, metalness: 0.0,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      });
      this.plazaMat = mat;
      floor.material = mat;
      floor.receiveShadow = true;
      floor.renderOrder = 4;
      this.plaza = floor;
    }
    /* 구역 1~6: 파스텔 카툰 바닥 */
    this.zoneMeshes = [];
    for (const zi of NH_DATA.ZONES){
      const tex = NH.V32.zoneTile(R, zi.id);
      const m = makeDisc(zi.cx, zi.cz, zi.r + 1.2, tex, { uv: 5.4, lift: 0.035, inner: 0.78 });
      this.zoneMeshes.push(m);
    }

    /* ---------- 7) 머티리얼 카툰 셰이딩 통일 ---------- */
    this.toonToStd(scene);

    /* ---------- 8) 밀밭 철거 자리 — 울타리 + 꽃밭 + 덤불 ---------- */
    this.buildFlowerEdge();

    /* ---------- 9) 농사 잔재 청소 ---------- */
    this.stripFarmRemnants();
  };

  /* 지면 버텍스 컬러를 부드러운 파스텔 색면으로 다시 칠한다 (육각 격자 제거) */
  NH.V32World.repaintGround = function(){
    const g = W.ground;
    if (!g || !g.geometry) return;
    const geo = g.geometry;
    const pos = geo.attributes.position;
    const colAttr = geo.attributes.color;
    if (!pos || !colAttr) return;
    const ZS = NH_DATA.ZONES;
    const base = new THREE.Color('#A6DC8C');
    const base2 = new THREE.Color('#8FCF7A');
    const village = new THREE.Color('#9EDB93');
    const sand = new THREE.Color('#F3DFAF');
    const wet = new THREE.Color('#E3C88E');
    const seabed = new THREE.Color('#8FBFAE');
    const zoneCol = ZS.map(z => new THREE.Color(z.floorA));
    const zoneCol2 = ZS.map(z => new THREE.Color(z.floorB));
    const tmp = new THREE.Color(), tmp2 = new THREE.Color();
    const B = W.beach;
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), z = pos.getZ(i);
      const n = 0.5 + 0.5 * Math.sin(x * 0.07 + 1.2) * Math.cos(z * 0.06 - 0.7);
      const n2 = 0.5 + 0.5 * Math.sin((x + z) * 0.031 + 2.1);
      tmp.copy(base).lerp(base2, n * 0.55 + n2 * 0.35);
      const rr = Math.hypot(x, z);
      if (rr < 26) tmp.lerp(village, Math.min(1, (26 - rr) / 8));
      /* 가장 가까운 구역 색을 부드럽게 가중 평균 */
      let wsum = 0, cr = 0, cg = 0, cb = 0;
      for (let k = 0; k < ZS.length; k++){
        const zi = ZS[k];
        const d = Math.hypot(x - zi.cx, z - zi.cz);
        if (d > zi.r + 22) continue;
        const w = Math.pow(Math.max(0, 1 - (d - zi.r) / 22), 1.6);
        if (w <= 0) continue;
        tmp2.copy(zoneCol[k]).lerp(zoneCol2[k], n2);
        /* 구역 색은 파스텔로 톤다운 */
        tmp2.lerp(new THREE.Color('#FFF7E8'), 0.34);
        cr += tmp2.r * w; cg += tmp2.g * w; cb += tmp2.b * w; wsum += w;
      }
      if (wsum > 0){
        const k2 = Math.min(1, wsum) * 0.92;
        tmp.lerp(new THREE.Color(cr / wsum, cg / wsum, cb / wsum), k2);
      }
      /* 해변 */
      const cx = W.getCoastlineX(z);
      const dCoast = cx - x;
      if (dCoast > -2.0){
        const k = Math.min(1, (dCoast + 2.0) / 3.2);
        tmp.lerp(sand, k * 0.95);
        if (dCoast > B.sandEnd * 0.62) tmp.lerp(wet, Math.min(1, (dCoast - B.sandEnd * 0.62) / 2.4) * 0.7);
        if (dCoast > B.shelfEnd) tmp.lerp(seabed, Math.min(1, (dCoast - B.shelfEnd) / 6) * 0.8);
      }
      colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    colAttr.needsUpdate = true;
  };

  /* 광장 외곽 자연 블렌딩용 알파 마스크 (불규칙 흙 경계) */
  NH.V32World.blobMaskCanvas = function(){
    const S = 512;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const R = NH.V32._rng(9128);
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    const blobR = (a) => 240 + Math.sin(a * 3.1) * 10 + Math.sin(a * 7.7 + 1.4) * 6 + (R() - 0.5) * 10;
    const path = () => {
      g.beginPath();
      for (let i = 0; i <= 96; i++){
        const a = (i / 96) * Math.PI * 2;
        const r = blobR(a);
        const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
    };
    try{ g.filter = 'blur(10px)'; } catch (e){}
    g.fillStyle = '#fff';
    path(); g.fill();
    try{ g.filter = 'none'; } catch (e){}
    g.fillStyle = '#fff';
    path(); g.fill();
    return c;
  };

  /* MeshToon(2단) → MeshStandard(부드러운 파스텔) + 검정 외곽선 → 코코아 */
  NH.V32World.toonToStd = function(scene){
    const cache = new Map();
    /* 구규칙 #111827 순검정 외곽선 → 연한 코코아 (74절) */
    try{
      if (NH.Parts && NH.Parts._outlineMat && NH.Parts._outlineMat.color) NH.Parts._outlineMat.color.set('#8A6A55');
    } catch (e){}
    const std = (m) => {
      if (cache.has(m.uuid)) return cache.get(m.uuid);
      if (m.userData && m.userData.sharedMat && m.color && m.color.getHexString().toLowerCase() === '111827'){
        m.color.set('#8A6A55');
        cache.set(m.uuid, m);
        return m;
      }
      const n = new THREE.MeshStandardMaterial({
        color: m.color ? m.color.clone() : new THREE.Color('#FFFFFF'),
        map: m.map || null,
        roughness: 0.76,
        metalness: 0.05,
        emissive: m.emissive ? m.emissive.clone() : new THREE.Color('#000000'),
        emissiveIntensity: m.emissiveIntensity == null ? 0 : m.emissiveIntensity,
        transparent: !!m.transparent,
        opacity: m.opacity == null ? 1 : m.opacity,
        side: m.side,
        depthWrite: m.depthWrite !== false,
        vertexColors: !!m.vertexColors
      });
      n.name = m.name || '';
      n.envMapIntensity = 0.30;
      cache.set(m.uuid, n);
      return n;
    };
    const seen = new Set();
    scene.traverse(o => {
      if (!(o.isMesh || o.isInstancedMesh)) return;
      const m = o.material;
      if (!m) return;
      if (Array.isArray(m)) return;
      if (m.isMeshToonMaterial){ o.material = std(m); return; }
      if (m.isMeshBasicMaterial && m.blending === THREE.AdditiveBlending && m.opacity > 0.5 && !m.userData.v32Glow){
        m.userData.v32Glow = true;
        m.opacity = Math.min(0.55, m.opacity * 0.7);
      }
      if (m.isMeshStandardMaterial && !seen.has(m.uuid)){
        seen.add(m.uuid);
        if (m.roughness < 0.6) m.roughness = 0.7;
        if (m.metalness > 0.22) m.metalness = 0.18;
        m.envMapIntensity = 0.30;
      }
    });
  };

  /* 마을 하단 — 낮은 원목 울타리 + 파스텔 야생화 + 둥근 덤불 */
  NH.V32World.buildFlowerEdge = function(){
    const P = NH.Props;
    if (!P || !P.fence) return;
    const G = (x, z) => W.getGroundHeight(x, z);
    const grp = new THREE.Group();
    grp.name = 'v32FlowerEdge';
    const R = 18.6;
    /* 관문(길) 방향은 비워 둔다 */
    const gaps = [];
    for (const zi of NH_DATA.ZONES){
      if (!zi.gate) continue;
      gaps.push(Math.atan2(zi.gate.z, zi.gate.x));
    }
    const inGap = (a) => {
      for (const gp of gaps){
        let d = Math.abs(((a - gp) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
        if (d < 0.30) return true;
      }
      return false;
    };
    /* 울타리 — 낮은 원목 말뚝 울타리 (인스턴스 1덩이, 길·관문은 비움) */
    if (P.campFence){
      const fence = P.campFence(R - 0.4, gaps);
      fence.position.y = 0.0;
      fence.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
      grp.add(fence);
    }
    /* 꽃밭 — 울타리 안팎으로 파스텔 야생화 */
    let vi = 0;
    for (let a = -Math.PI; a < Math.PI; a += 0.085){
      if (inGap(a)) continue;
      const rr = R - 1.1 - Math.random() * 1.2;
      const x = Math.cos(a + (Math.random() - 0.5) * 0.05) * rr;
      const z = Math.sin(a + (Math.random() - 0.5) * 0.05) * rr;
      const fl = P.flowerCluster(vi++ % 5);
      fl.scale.setScalar(0.85 + Math.random() * 0.4);
      fl.position.set(x, G(x, z), z);
      fl.rotation.y = Math.random() * 6.28;
      fl.traverse(o => { if (o.isMesh){ o.castShadow = true; } });
      grp.add(fl);
    }
    /* 둥근 덤불 — 꽃밭 뒤쪽 */
    let si = 0;
    for (let a = -Math.PI; a < Math.PI; a += 0.16){
      if (inGap(a)) continue;
      if (Math.random() > 0.72) continue;
      const rr = R - 3.0 - Math.random() * 1.4;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (W.propClear && W.propClear(x, z)) continue;
      const sh = P.shrub(si++ % 4);
      sh.scale.setScalar(0.95 + Math.random() * 0.5);
      sh.position.set(x, G(x, z), z);
      sh.rotation.y = Math.random() * 6.28;
      grp.add(sh);
    }
    /* 마을 하단(옛 밀밭 자리) 안쪽에도 꽃·덤불 몇 점 */
    for (let i = 0; i < 14; i++){
      const x = -9 + Math.random() * 18;
      const z = 12.6 + Math.random() * 5.2;
      if (Math.hypot(x, z) > 18.4) continue;
      if (W.propClear && W.propClear(x, z)) continue;
      if (Math.hypot(x - W.town.pad.x, z - W.town.pad.z) < 2.6) continue;
      const fl = P.flowerCluster(i % 5);
      fl.scale.setScalar(0.8 + Math.random() * 0.35);
      fl.position.set(x, G(x, z), z);
      grp.add(fl);
    }
    (W.overworldGroup || W.scene).add(grp);
    this.edge = grp;
  };

  /* 밀밭·농부 오두막 3D 잔재 제거 (구세이브 포함) */
  NH.V32World.stripFarmRemnants = function(){
    const Wp = W.farm && W.farm.wheat;
    if (!Wp) return;
    const kill = [];
    const box = new THREE.Box3();
    W.scene.traverse(o => {
      if (!(o.isMesh || o.isGroup)) return;
      if (o.userData && o.userData.type === 'cut') return;
      try{ box.setFromObject(o); } catch (e){ return; }
      if (box.isEmpty()) return;
      const c = box.getCenter(new THREE.Vector3());
      const s = box.getSize(new THREE.Vector3());
      /* 옛 밀밭 판(6.8×7.6)과 정확히 겹치는 밀 관련 메쉬만 */
      if (Math.abs(c.x - Wp.x) < 3.6 && Math.abs(c.z - Wp.z) < 4.0 && s.x > 4 && s.z > 4 && s.y < 1.2){
        if (o.parent && o.parent.userData && o.parent.userData.v32Floor) return;
        if (o.userData && o.userData.v32Floor) return;
        kill.push(o);
      }
    });
    for (const o of kill){
      if (o.parent) o.parent.remove(o);
    }
  };

  /* ---------- World.init 래핑 ---------- */
  const origInit = W.init.bind(W);
  W.init = function(container){
    try{ NH.V32.cleanOldSaveKeys(); } catch (e){}
    try{ NH.V32.cleanFarmState(); } catch (e){}
    const origAdd = W._addHexDisc.bind(W);
    W._addHexDisc = function(cx, cz, radius, tex, lift, opacity){
      const m = origAdd(cx, cz, radius, tex, lift, opacity);
      NH.V32World.floors.push({ m, cx, cz, radius });
      return m;
    };
    const r = origInit(container);
    try{ NH.V32World.apply(); } catch (e){ console.warn('v32 world apply', e); }
    return r;
  };
})();
