/* ============================================================
 * 냥이 무쌍 · 11차 배치 A (?v=32) · 공통 텍스처 / 농사 제거 스텁
 *  - 파스텔 3D 카툰 화풍용 CanvasTexture 공장
 *  - farm.js 완전 제거에 따른 NH.Farm 호환 스텁 (밀밭·농부·농사 콜백 100% 무효)
 *  - 구버전 localStorage 키 정리 (MINOR_BUGS_50 #43)
 * ============================================================ */
window.NH = window.NH || {};

/* ------------------------------------------------------------
 * 1) 농사(farm) 완전 제거 스텁
 *    - 밀밭/흙이랑/농부 오두막/농사 데이터 콜백을 만들지 않는다.
 *    - 남아 있는 호출부(hero.js·workers.js·labels.js·construction.js)는
 *      모두 NH.Farm && 가드가 있으므로 빈 구현으로 안전하게 흡수한다.
 * ------------------------------------------------------------ */
NH.Farm = {
  removed: true,
  field: null,
  bake: null,
  flyWheat: [],
  prods: [],
  init(){},
  spawnSoil(){ return null; },
  spawnField(){ return null; },
  spawnBakery(){ return null; },
  inField(){ return false; },
  standingCount(){ return 0; },
  nearestWheat(){ return null; },
  cutArc(){ return 0; },
  cutPlant(){},
  countWheat(){ return 0; },
  takeWheat(){ return false; },
  breadCount(){ return 0; },
  update(){},
  save(){},
  reset(){}
};

/* ------------------------------------------------------------
 * 2) 구버전 세이브 키 정리 (#43) — v20~v27 잔여 데이터 제거
 * ------------------------------------------------------------ */
NH.V32 = NH.V32 || {};
NH.V32.SAVE_EVERY_KEYS_KEEP = null;
NH.V32.cleanOldSaveKeys = function(){
  try{
    const ls = window.localStorage;
    if (!ls) return [];
    const kill = [];
    for (let i = 0; i < ls.length; i++){
      const k = ls.key(i);
      if (!k) continue;
      /* 냥이 무쌍 구버전 세이브 키만: nh_/nyang_ 접두 + 끝이 .v20~.v27 인 키
         (현재 세이브 nyangHero.save.v2 / meta / lock 은 절대 건드리지 않는다) */
      if (!/^(nh|nyang)[\w.-]*[._-]v(2[0-7])$/i.test(k)) continue;
      kill.push(k);
    }
    for (const k of kill){ try { ls.removeItem(k); } catch (e) {} }
    return kill;
  } catch (e){ return []; }
};

/* 농사 잔재 세이브 플래그 제거 */
NH.V32.cleanFarmState = function(){
  try{
    const s = NH.Progress && NH.Progress.state;
    if (!s) return;
    if (s.landmarks){
      delete s.landmarks.wheatfield;
      delete s.landmarks.bakery;
      delete s.landmarks.hut_farmer;
    }
    if (s.pads){
      delete s.pads.wheatfield;
      delete s.pads.bakery;
      delete s.pads.hut_farmer;
    }
  } catch (e){}
};

/* ------------------------------------------------------------
 * 3) CanvasTexture 공장 (파스텔 3D 카툰 바닥/잔디)
 * ------------------------------------------------------------ */
NH.V32._texCache = {};
NH.V32._rng = function(seed){
  let s = seed || 12345;
  return function(){ s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
};

NH.V32.texFromCanvas = function(canvas, renderer, opt){
  opt = opt || {};
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
  if (renderer && renderer.capabilities) t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.repeat.set(opt.repeat || 1, opt.repeat || 1);
  t.needsUpdate = true;
  return t;
};

/* 둥글고 폭신한 파스텔 잔디 타일 */
NH.V32.grassTile = function(renderer, palette){
  const P = palette || {};
  const key = 'grass:' + (P.base || 'default');
  if (this._texCache[key]) return this._texCache[key];
  const base = P.base || '#9FDC86';
  const mid = P.mid || '#8AD274';
  const light = P.light || '#C2EDA4';
  const dark = P.dark || '#77C266';
  const flowerA = P.flowerA || '#FFF6E0';
  const flowerB = P.flowerB || '#FFC3D9';
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const R = this._rng(9137);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  /* 큰 부드러운 얼룩 — 수채화 번짐이 아니라 카툰식 색면 */
  for (let i = 0; i < 90; i++){
    g.fillStyle = i % 3 === 0 ? light : (i % 3 === 1 ? mid : dark);
    g.globalAlpha = 0.16 + R() * 0.22;
    g.beginPath();
    g.ellipse(R() * 512, R() * 512, 26 + R() * 70, 20 + R() * 46, R() * 3.14, 0, 6.3);
    g.fill();
  }
  g.globalAlpha = 1;
  /* 잔디 결 — 짧고 둥근 획 */
  for (let i = 0; i < 1400; i++){
    const x = R() * 512, y = R() * 512;
    g.strokeStyle = R() > 0.55 ? 'rgba(255,255,255,.20)' : 'rgba(70,130,70,.16)';
    g.lineWidth = 1.4 + R() * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (R() - 0.5) * 3, y - 5 - R() * 6, x + (R() - 0.5) * 5, y - 9 - R() * 7);
    g.stroke();
  }
  /* 파스텔 들꽃 */
  for (let i = 0; i < 60; i++){
    const x = R() * 512, y = R() * 512;
    g.fillStyle = R() > 0.5 ? flowerA : flowerB;
    g.globalAlpha = 0.85;
    g.beginPath(); g.arc(x, y, 1.8 + R() * 2.2, 0, 6.3); g.fill();
    g.fillStyle = '#FFE9A8'; g.globalAlpha = 0.9;
    g.beginPath(); g.arc(x, y, 0.9, 0, 6.3); g.fill();
  }
  g.globalAlpha = 1;
  const t = this.texFromCanvas(c, renderer);
  this._texCache[key] = t;
  return t;
};

/* 구역별 파스텔 바닥 타일 (육각 격자·네온 없음) */
NH.V32.zoneTile = function(renderer, id){
  const key = 'zone:' + id;
  if (this._texCache[key]) return this._texCache[key];
  const cfg = {
    1: { base:'#A6DE8C', mid:'#94D47C', light:'#C7EEAB', dark:'#7FC46B', flowerA:'#FFF6E0', flowerB:'#FFC7DC' },
    2: { base:'#8FC79A', mid:'#7CBB8A', light:'#A9DBB0', dark:'#6DA97C', flowerA:'#F6D9E6', flowerB:'#CFF3D8' },
    3: { base:'#EAF2F8', mid:'#DDEAF4', light:'#F7FBFF', dark:'#C9DDEB', flowerA:'#FFFFFF', flowerB:'#BFE3F2' },
    4: { base:'#C2AC9C', mid:'#B29A88', light:'#D8C2B0', dark:'#A08A78', flowerA:'#FFC49B', flowerB:'#F5B08A' },
    5: { base:'#EEF6FB', mid:'#DCEBF5', light:'#FFFFFF', dark:'#CBE3F0', flowerA:'#DFF4FF', flowerB:'#B8E2F4' },
    6: { base:'#8C7AA6', mid:'#7C6A96', light:'#A492BC', dark:'#6C5A86', flowerA:'#F5D98C', flowerB:'#D9C2F0' }
  }[id] || { base:'#A6DE8C' };
  const t = this.grassTile(renderer, cfg);
  /* 구역 특색 점묘 (꽃가루·불티·눈결정·별가루) */
  const c = t.image;
  if (c && c.getContext){
    const g = c.getContext('2d');
    const R = this._rng(4400 + id * 37);
    if (id === 2){
      for (let i = 0; i < 26; i++){
        const x = R() * 512, y = R() * 512;
        g.fillStyle = R() > 0.5 ? '#E8B7C8' : '#D9C6F0';
        g.beginPath(); g.ellipse(x, y, 4 + R() * 3, 3 + R() * 2, 0, 0, 6.3); g.fill();
        g.fillStyle = '#FFF7EA';
        g.beginPath(); g.arc(x, y, 1.4, 0, 6.3); g.fill();
      }
    } else if (id === 4){
      for (let i = 0; i < 22; i++){
        g.fillStyle = 'rgba(255,166,110,.55)';
        g.beginPath(); g.arc(R() * 512, R() * 512, 1.6 + R() * 2.4, 0, 6.3); g.fill();
      }
    } else if (id === 5){
      for (let i = 0; i < 30; i++){
        g.strokeStyle = 'rgba(255,255,255,.85)';
        g.lineWidth = 1.6;
        const x = R() * 512, y = R() * 512;
        g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.moveTo(x, y - 3); g.lineTo(x, y + 3); g.stroke();
      }
    } else if (id === 6){
      for (let i = 0; i < 24; i++){
        g.fillStyle = 'rgba(245,217,140,.75)';
        g.beginPath(); g.arc(R() * 512, R() * 512, 1.4 + R() * 1.8, 0, 6.3); g.fill();
      }
    }
    t.needsUpdate = true;
  }
  this._texCache[key] = t;
  return t;
};

/* 광장 발바닥 벽돌 — plaza_floor_catpaw.png 를 512px로 리사이즈 + 마스크 알파를 구워 넣는다
   (alphaMap 은 map 의 repeat 를 따라가 타일마다 잘리는 문제가 있어 텍스처에 직접 합성) */
NH.V32.pawFloor = function(renderer, maskCanvas, onReady){
  const key = 'pawFloor:' + (maskCanvas ? 'masked' : 'plain');
  if (this._texCache[key]) return this._texCache[key];
  /* ?v=33: 7×7 → 4×4 로 키워 벽돌·발바닥 문양을 큼직하게 (사용자 지시) */
  const S = 1024, N = 4, T = S / N;

  const bake = (img) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#E4C39B'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < N; y++){
      for (let x = 0; x < N; x++) g.drawImage(img, x * T, y * T, T + 1, T + 1);
    }
    /* ?v=33: 조명에 날아간 창백한 베이지 → 따뜻한 살구-테라코타·카라멜 톤으로 채도/명도 보정 */
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(255,228,196,1)';
    g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(255,236,206,.22)';
    g.fillRect(0, 0, S, S);
    if (maskCanvas){
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(maskCanvas, 0, 0, S, S);
      g.globalCompositeOperation = 'source-over';
    }
    const t = new THREE.CanvasTexture(cv);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    if (renderer && renderer.capabilities) t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    /* ?v=33: 벽돌 줄눈·발바닥 음각이 햇살에 살아나도록 명암 bumpMap 생성 */
    try{
      const BW = 512;
      const bcv = document.createElement('canvas');
      bcv.width = bcv.height = BW;
      const bg = bcv.getContext('2d');
      bg.drawImage(cv, 0, 0, BW, BW);
      const bd = bg.getImageData(0, 0, BW, BW);
      const px = bd.data;
      for (let i = 0; i < px.length; i += 4){
        const v = Math.round(px[i] * 0.34 + px[i + 1] * 0.5 + px[i + 2] * 0.16);
        px[i] = px[i + 1] = px[i + 2] = v;
        px[i + 3] = 255;
      }
      bg.putImageData(bd, 0, 0);
      const bt = new THREE.CanvasTexture(bcv);
      bt.wrapS = bt.wrapT = THREE.ClampToEdgeWrapping;
      bt.needsUpdate = true;
      t.userData.bump = bt;
      this._pawBump = bt;
    } catch (e){}
    this._texCache[key] = t;
    return t;
  };

  /* 로드 전 임시: 웜 크림-테라코타 벽돌 절차 타일 */
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const R = this._rng(7771);
  g.fillStyle = '#F0DBBC'; g.fillRect(0, 0, 512, 512);
  const cols = ['#EFCFA6', '#E8C094', '#DDB287', '#F3DCBB', '#D6A97F'];
  let y = 0;
  while (y < 512){
    const h = 44 + R() * 20;
    let x = -R() * 40;
    while (x < 512){
      const w = 50 + R() * 34;
      g.fillStyle = cols[Math.floor(R() * cols.length)];
      g.beginPath();
      if (g.roundRect) g.roundRect(x + 2, y + 2, w - 4, h - 4, 5);
      else g.rect(x + 2, y + 2, w - 4, h - 4);
      g.fill();
      x += w;
    }
    y += h;
  }
  const tmp = bake(c);
  const url = 'assets/plaza_floor_catpaw.png';
  const img = new Image();
  img.onload = () => {
    try{
      const S2 = 512;
      const cv = document.createElement('canvas');
      cv.width = cv.height = S2;
      const cg = cv.getContext('2d');
      cg.imageSmoothingQuality = 'high';
      cg.drawImage(img, 0, 0, S2, S2);
      const tex = bake(cv);
      this._texCache[key] = tex;
      if (onReady) onReady(tex);
    } catch (e){}
  };
  img.onerror = () => {};
  img.src = url;
  return tmp;
};

/* 원형 알파 마스크 — 광장/구역 외곽 자연 블렌딩 */
NH.V32.radialAlpha = function(inner){
  const key = 'alpha:' + inner;
  if (this._texCache[key]) return this._texCache[key];
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  const grd = g.createRadialGradient(S / 2, S / 2, S * 0.5 * (inner == null ? 0.84 : inner), S / 2, S / 2, S * 0.5);
  grd.addColorStop(0, '#ffffff');
  grd.addColorStop(0.55, '#d8d8d8');
  grd.addColorStop(1, '#f6e7cf');
  g.fillStyle = grd;
  g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 6.3); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  this._texCache[key] = t;
  return t;
};
