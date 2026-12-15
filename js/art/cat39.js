/* ============================================================
 * 냥이 무쌍 · 11차 배치 H (?v=39) · 고양이 얼굴·귀·망토 스펙 구현
 *  - 640×512 곡면 얼굴 데칼 (앞머리·속눈썹·세로동공 0%)
 *  - 짧은 삼각 귀 (높이 = 너비 × 0.75, 넓은 밑변, 뒤에서도 좌우 대칭)
 *  - 7주름 망토 + 등 전체 빨간 천(#e23e57) — cat.js 쪽 지오메트리에서 처리
 *  - 미용실 털색 변경 시 얼굴 데칼까지 동기화 (전신 털색 버그 수정)
 *  기준: work/nyang-hero/CAT_CHARACTER_SPEC_EV.md
 * ============================================================ */
(function(){
  if (!window.NH || !NH.Cat) return;
  const C39 = NH.Cat39 = { faces: 0, ears: 0, syncs: 0 };
  const EYE_DEFAULT = '#5a3418';
  const HEAD_R = new THREE.Vector3(0.375 * 1.14, 0.375 * 0.96, 0.375 * 1.06);
  C39.HEAD_R = HEAD_R;

  /* ---------------- 640×512 얼굴 캔버스 ---------------- */
  const faceCache = {};
  function faceTex(furHex, eyeHex){
    const key = (furHex || '#fff6ec') + '|' + (eyeHex || EYE_DEFAULT);
    if (faceCache[key]) return faceCache[key];
    const W = 640, H = 512;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.clearRect(0, 0, W, H);
    const CX = 320;
    /* 주둥이 워시 — ?v=42: 어두운 털(밤하늘 등)에서는 흰 판처럼 보이지 않게 알파를 낮춘다 */
    let furL = 0.9;
    try { const c0 = new THREE.Color(furHex || '#fff6ec'); furL = c0.getHSL({ h: 0, s: 0, l: 0 }).l; } catch (e){}
    const washA = furL < 0.45 ? 0.34 : 0.85;
    const mz = g.createRadialGradient(CX, 356, 8, CX, 356, 130);
    mz.addColorStop(0, 'rgba(255,250,240,' + washA + ')');
    mz.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = mz;
    g.beginPath(); g.arc(CX, 356, 130, 0, Math.PI * 2); g.fill();
    /* 볼터치 — 눈 아래 낮게, 세로 0.52배 타원 */
    for (const s of [-1, 1]){
      g.save();
      g.translate(CX + s * 198, 346);
      g.scale(1, 0.52);
      const bl = g.createRadialGradient(0, 0, 6, 0, 0, 92);
      bl.addColorStop(0, 'rgba(255,140,170,.62)');
      bl.addColorStop(0.55, 'rgba(255,158,181,.38)');
      bl.addColorStop(1, 'rgba(255,158,181,0)');
      g.fillStyle = bl;
      g.beginPath(); g.arc(0, 0, 92, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    /* 눈 — 아기 고양이: 홍채가 눈을 가득 채운다 (흰자·속눈썹·세로동공 없음) */
    const EYE = eyeHex || EYE_DEFAULT;
    for (const s of [-1, 1]){
      const ex = CX + s * 128, ey = 250;
      g.save();
      g.beginPath();
      g.ellipse(ex, ey, 62, 66, 0, 0, Math.PI * 2);
      g.clip();
      const ig = g.createRadialGradient(ex, ey + 10, 8, ex, ey + 10, 68);
      ig.addColorStop(0, '#8a5a30');
      ig.addColorStop(0.45, EYE);
      ig.addColorStop(0.82, '#4a2c12');
      ig.addColorStop(1, '#2a1608');
      g.fillStyle = ig;
      g.beginPath(); g.ellipse(ex, ey, 62, 66, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(90,52,16,.35)';
      g.beginPath(); g.ellipse(ex, ey - 42, 60, 30, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(201,141,95,.45)';
      g.beginPath(); g.ellipse(ex, ey + 40, 46, 22, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(46,26,10,.4)';
      g.lineWidth = 3;
      for (let i = 0; i < 14; i++){
        const a = (i / 14) * Math.PI * 2;
        g.beginPath();
        g.moveTo(ex + Math.cos(a) * 26, ey + Math.sin(a) * 28);
        g.lineTo(ex + Math.cos(a) * 58, ey + Math.sin(a) * 62);
        g.stroke();
      }
      g.fillStyle = 'rgba(74,44,18,.45)';
      g.beginPath(); g.ellipse(ex, ey + 4, 40, 44, 0, 0, Math.PI * 2); g.fill();
      const pg = g.createRadialGradient(ex, ey, 4, ex, ey, 42);
      pg.addColorStop(0, '#3d2312');
      pg.addColorStop(0.7, '#2a1608');
      pg.addColorStop(1, '#1f0f04');
      g.fillStyle = pg;
      g.beginPath(); g.ellipse(ex, ey + 2, 36, 40, 0, 0, Math.PI * 2); g.fill();
      g.restore();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(ex - 16, ey - 24, 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,246,224,.95)';
      g.beginPath(); g.arc(ex + 15, ey + 28, 6.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(74,44,18,.85)';
      g.lineWidth = 6;
      g.beginPath(); g.ellipse(ex, ey, 62, 66, 0, 0, Math.PI * 2); g.stroke();
    }
    /* 코 — 분홍 둥근 삼각형 */
    g.fillStyle = '#ff8296';
    g.beginPath();
    g.moveTo(296, 322);
    g.quadraticCurveTo(308, 306, 320, 310);
    g.quadraticCurveTo(332, 306, 344, 322);
    g.quadraticCurveTo(332, 344, 320, 352);
    g.quadraticCurveTo(308, 344, 296, 322);
    g.closePath(); g.fill();
    g.save();
    g.translate(311, 324); g.rotate(-0.4);
    g.fillStyle = 'rgba(255,194,204,.9)';
    g.beginPath(); g.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2); g.fill();
    g.restore();
    /* 입 — 작은 ω */
    g.strokeStyle = '#9a5a4a';
    g.lineWidth = 7;
    g.lineCap = 'round';
    for (const s of [-1, 1]){
      g.beginPath();
      g.moveTo(320, 362);
      g.quadraticCurveTo(320 + s * 22, 374, 320 + s * 42, 366);
      g.stroke();
    }
    /* 수염 */
    g.strokeStyle = 'rgba(255,252,246,.85)';
    g.lineWidth = 4;
    for (const s of [-1, 1]){
      const ys = [332, 356, 380], lens = [30, 44, 34], dy = [-14, 4, 22];
      for (let i = 0; i < 3; i++){
        g.beginPath();
        g.moveTo(CX + s * 108, ys[i]);
        g.lineTo(CX + s * (108 + lens[i]), ys[i] + dy[i]);
        g.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    faceCache[key] = t;
    C39.faces++;
    return t;
  }
  C39.faceTex = faceTex;

  /* ---------------- 굽힌 얼굴 데칼 (두개골 타원체 밀착) ---------------- */
  function faceDecal(headG, M){
    const R = HEAD_R;
    const w = R.x * 1.72, h = R.y * 1.74;
    const geo = new THREE.PlaneGeometry(w, h, 28, 20);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++){
      const x = p.getX(i), y = p.getY(i);
      const nx = x / R.x, ny = y / R.y;
      const k = Math.max(0.004, 1 - nx * nx - ny * ny);
      p.setZ(i, R.z * Math.sqrt(k) + 0.010);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    const furHex = (M && M.fur && M.fur.color) ? '#' + M.fur.color.getHexString() : '#fff6ec';
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
      map: faceTex(furHex, EYE_DEFAULT), transparent: true, depthWrite: false, toneMapped: false
    }));
    m.geometry.dispose();
    m.geometry = geo;
    m.name = 'faceDecal39';
    m.renderOrder = 4;
    m.raycast = function(){};
    m.userData.noOutline = true;
    m.userData.v39face = 1;
    return m;
  }
  C39.faceDecal = faceDecal;

  /* ---------------- 짧은 삼각 귀 ---------------- */
  function earShape(){
    const s = new THREE.Shape();
    s.moveTo(-0.34, 0);
    s.bezierCurveTo(-0.35, 0.20, -0.24, 0.42, -0.05, 0.53);
    s.quadraticCurveTo(0, 0.57, 0.05, 0.53);
    s.bezierCurveTo(0.24, 0.42, 0.35, 0.20, 0.34, 0);
    s.quadraticCurveTo(0, -0.10, -0.34, 0);
    return s;
  }
  function innerEarShape(){
    const s = new THREE.Shape();
    s.moveTo(-0.21, 0.05);
    s.bezierCurveTo(-0.21, 0.18, -0.13, 0.34, -0.03, 0.42);
    s.quadraticCurveTo(0, 0.45, 0.03, 0.42);
    s.bezierCurveTo(0.13, 0.34, 0.21, 0.18, 0.21, 0.05);
    s.quadraticCurveTo(0, -0.03, -0.21, 0.05);
    return s;
  }
  const earGeoCache = {};
  const innerGeoCache = {};
  function buildEar(M, mirror){
    const g = new THREE.Group();
    if (!earGeoCache.g){
      const geo = new THREE.ExtrudeGeometry(earShape(), {
        depth: 0.15, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.045, bevelSegments: 3, curveSegments: 16
      });
      geo.translate(0, 0, -0.075);
      geo.scale(0.44, 0.44, 0.44);
      earGeoCache.g = geo;
      const ig = new THREE.ShapeGeometry(innerEarShape(), 14);
      ig.scale(0.44, 0.44, 0.44);
      innerGeoCache.g = ig;
    }
    const furMat = (M && M.fur) || NH.Parts.clay('#fff6ec', {});
    const shell = new THREE.Mesh(earGeoCache.g, furMat);
    g.add(shell);
    const innerMat = NH.Parts.clay('#ff9fb4', { roughness: 0.7 });
    const im = new THREE.Mesh(innerGeoCache.g, innerMat);
    im.position.set(0, 0.020, 0.060);
    im.renderOrder = 4;
    im.userData.noOutline = true;
    im.material.transparent = false;
    g.add(im);
    const inner2Mat = NH.Parts.clay('#ffccd6', { roughness: 0.7 });
    const im2 = new THREE.Mesh(innerGeoCache.g, inner2Mat);
    im2.position.set(0, 0.024, 0.064);
    im2.scale.set(0.66, 0.72, 1);
    im2.userData.noOutline = true;
    g.add(im2);
    g.rotation.z = mirror ? 0.2 : -0.2;
    g.userData.v39ear = 1;
    C39.ears++;
    return g;
  }
  C39.buildEar = buildEar;

  /* ---------------- 미용실 털색 → 얼굴 데칼 동기화 ---------------- */
  C39.refresh = function(model){
    if (!model) return false;
    const M = (model.skinParts && model.skinParts.M) || {};
    const furHex = (M.fur && M.fur.color) ? '#' + M.fur.color.getHexString() : '#fff6ec';
    let decal = null;
    try {
      model.traverse(o => { if (o.userData && o.userData.v39face) decal = o; });
    } catch (e){}
    if (!decal) return false;
    decal.material.map = faceTex(furHex, EYE_DEFAULT);
    decal.material.needsUpdate = true;
    C39.syncs++;
    return true;
  };
})();
