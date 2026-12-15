/* ============================================================
 * 냥이 무쌍 · 3D 월드
 * 지형 3단 고저차(해변 0 → 숲 고원 1.8 → 절벽 제단 3.6) · 곡선 흙길
 * 해안선 · 절벽/경사로 충돌 · 채집노드 · 장벽 · 마을
 * ============================================================ */
window.NH = window.NH || {};

/* 9-11차(?v=26): 나무 크기 전면 통일 — 종류와 무관하게 실제 높이 6.0m(±5%)
 *  · 고양이 주인공 대비 2.5~3배 · 목표 5.5~6.5m
 *  · 사과나무·소나무·야자수·일반 나무를 포함한 모든 나무가 이 함수 하나로 스케일을 맞춘다
 *  · (벌목/채집 중 역성장은 grow 파츠에만 적용되므로 이 기준 크기에는 영향 없음) */
const TREE_TARGET_H = 6.0;
const TREE_JITTER = 0.10;   /* ±5% 개체차 → 5.7 ~ 6.3m */
const TREE_VOLUME = {
  cherry: { h: 2.50, v: 2.50 },
  oak:    { h: 2.40, v: 2.50 },
  palm:   { h: 2.30, v: 2.50 },
  willow: { h: 2.65, v: 2.50 },
  fossil: { h: 2.65, v: 2.50 },
  maple:  { h: 2.65, v: 2.50 },
  frost:  { h: 2.65, v: 2.35 },
  star:   { h: 2.55, v: 2.50 },
  tree:   { h: 2.40, v: 2.45 },
  pine:   { h: 2.40, v: 2.45 },
  apple:  { h: 2.35, v: 2.40 }
};

NH.World = {
  scene: null, camera: null, renderer: null, camRig: null, container: null,
  obstacles: [], nodes: [], chests: [], teleports: [], hazards: [],
  buildings: {}, barriers: [], campItems: {},
  hero: null,
  /* 4차: 시야 1.65배 확장 (dist 14.8 → 24.4, fov 36 → 47, 각도 52°) / 9-1차: 주인공 2배에 맞춰 27.6 */
  /* 11차 H(?v=39): FOV 42 · 모바일 거리 20.5 · 피치 32° 고정 */
  CAM: { pitch: 32 * Math.PI / 180, yaw: 0, dist: 20.5, fov: 42, smooth: 0.16, lead: 0.14, ahead: 2.1 },
  camState: { pos: new THREE.Vector3(), target: new THREE.Vector3(), dist: 29.6, shake: 0, shakeT: 0 },
  shakeEnabled: true,
  /* 9-2차: 안개 팔레트 — [0]=마을, [1~6]=구역 (init에서 ZONES로 채운다) */
  zoneFog: [
    { fog: '#cdeee0', sky: '#ffffff', hemi: '#d6f2ff', ground: '#6fa87a' }
  ],
  /* 9-2차: 6구역+무인도 월드 경계 */
  bounds: { minX: -62, maxX: 136, minZ: -108, maxZ: 126 },
  /* 마을(들판) 반경 — HUD '마을' 표기 기준. 9-13차: 광장 확장에 맞춰 넓힘 */
  villageR: 23,
  /* 9-1차: 마을 세이프 존 = 광장 + 5대 거점 전체를 감싼다 */
  camp: { x: 0, z: 0, radius: 18.4 },
  /* 광장(돌바닥·경계석) 반경 — 9-13차: 상점·대장간·포탈 아래까지 닿게 확장 */
  plazaR: 15.2,
  /* 5차: 마을 절대 안전구역 (마을 반경 + 1.5m) */
  SAFE_R: 16.7,
  /* 9-4차: 커진 체급(주인공 2.5 · 몬스터 1.62)에 맞춘 관문 폭 */
  /* 9-1차: 마을 5대 거점 좌표 (원점 광장 기준) */
  /* ?v=42: 5대 거점을 광장(반경 15.2) 바깥 고리(r≈19)로 정렬 — 광장 타일 위에 서지 않게 */
  hubs: {
    shop:    { x: -18.8, z: -5.0 },   /* 상점/교환소 */
    forge:   { x:  18.8, z: -5.0 },   /* 대장간 */
    barn:    { x: -12.2, z: 14.6 },   /* 수거 창고 */
    factory: { x:  13.0, z: 13.9 },   /* 가공 공장 */
    wheat:   { x:   0, z: 17.6 }      /* 밀밭 */
  },
  /* ---------- 지형 ----------
     9-2차: z축 절벽 단차(tiers) 제거 — 6구역은 구역별 완만한 고도(h)로 솟는다.
     tiers 배열은 하위 시스템(계단 판정 등) 호환을 위해 빈 배열로 둔다. */
  tiers: [],
  /* 구역 경계 곡선 절벽·관문 충돌 세그먼트 (원-캡슐 충돌) */
  segs: [],
  gateW: 14.2,
  /* 5차: 곡선 해안선 · 바다 · 무인도 */
  beach: { baseX: -43, waterY: -0.35, sandEnd: 5.0, shelfEnd: 7.0, minX: -61.5, curveAmp: 5.5, curveAmp2: 2.5 },
  island: { x: -57.5, z: -9.5, r: 5.0, y: 0.5 },
  /* 6-1차: 마을 외곽 평지 — 밀밭 부지 / 빵집 부지 (9-1차: 남쪽 거점으로 이동) */
  farm: {
    wheat: { x: 0, z: 17.6, w: 6.8, d: 7.6, r: 4.0 },
    bakery: { x: -8.0, z: 16.6, r: 2.7 }
  },
  /* 6-2차: 2차 가공 공장 3종 · 일꾼 오두막 3종 · 수거 창고 · 무역선
     9-1차: 가공 공장 거점(+13,+3) 안쪽 클러스터로 재배치 */
  /* ?v=42: 부지·오두막도 광장 고리(r≈19)에 균등 간격으로 정렬 (광장 타일 위 금지) */
  factoryPos: {
    sawmill: { x: 16.4, z: 9.5, r: 2.2 },
    brickkiln: { x: 11.0, z: 15.6, r: 2.2 },
    smelter: { x: 3.3, z: 18.7, r: 2.2 }
  },
  hutPos: {
    lumber: { x: -18.4, z: 4.9, r: 2.0 },
    miner: { x: 18.7, z: 3.3, r: 2.0 },
    farmer: { x: -4.9, z: 18.4, r: 2.0 }
  },
  barnPos: { x: -12.2, z: 14.6, r: 2.3 },
  shipPos: { x: -49.2, z: 16.0, rot: Math.PI / 2, deck: { x: -45.8, z: 16.0, r: 2.1 } },
  water: null, foam: null, foamMesh: null, pathMesh: null, fishZones: [],

  /* 해안선 X 좌표 (z에 따라 부드럽게 굽는다) */
  getCoastlineX(z){
    const B = this.beach;
    return B.baseX + Math.sin(z * 0.08) * B.curveAmp + Math.cos(z * 0.19) * B.curveAmp2;
  },
  /* 수심 (양수면 물속) */
  waterDepth(x, z){
    return this.beach.waterY - this.getGroundHeight(x, z);
  },
  isSwimWater(x, z){ return this.waterDepth(x, z) > 0.55; },

  islandHeight(x, z){
    const I = this.island;
    const d = Math.hypot(x - I.x, z - I.z);
    if (d > I.r) return -99;
    const k = 1 - d / I.r;
    return -0.62 + (I.y + 0.62) * Math.pow(k, 0.55);
  },

  /* ================= 높이 함수 ================= */
  /* 9-10차: 구역별 입체 지형 — 부드러운 언덕·고지대·암석 단차(테라스) */
  hillSpec: {
    1: { amp: 0.52, tAmp: 0 },        /* 초원: 완만한 능선 */
    2: { amp: 0.80, tAmp: 0.30 },     /* 숲: 낮은 대지 단차 */
    3: { amp: 0.98, tAmp: 0.42 },     /* 협곡: 암석 단차가 뚜렷 */
    4: { amp: 0.84, tAmp: 0.34 },     /* 화산: 융기된 용암 대지 */
    5: { amp: 0.64, tAmp: 0 },        /* 설원: 눈더미 사면 */
    6: { amp: 0.74, tAmp: 0.26 }      /* 심연: 제단 고원 */
  },
  /* 테라스(암석 단차) — 계단 사이를 부드러운 램프로 이어 끼임이 없다 */
  _ledge(s, step){
    const f = s / step;
    const i = Math.floor(f);
    const fr = f - i;
    const e = fr < 0.22 ? 0 : fr > 0.78 ? 1 : ((fr - 0.22) / 0.56);
    const sm = e * e * (3 - 2 * e);
    return (i + sm) * step;
  },
  /* 구역별 지형 디테일 (통행로·관문·제단·캠프는 평탄) */
  terrainDetail(x, z){
    const ZS = NH_DATA.ZONES;
    let best = null, bd = 1e9;
    for (let i = 0; i < ZS.length; i++){
      const zi = ZS[i];
      const d = Math.hypot(x - zi.cx, z - zi.cz) - zi.r;
      if (d < bd){ bd = d; best = zi; }
    }
    /* 들판 완만한 기복 */
    const field = (Math.sin(x * 0.042 + 1.1) * Math.cos(z * 0.037 - 0.4)) * 0.30;
    if (!best || bd > 18) return field * 0.7;
    const sp = this.hillSpec[best.id] || { amp: 0.5, tAmp: 0 };
    let t = Math.max(0, Math.min(1, (18 - bd) / 16));
    t = t * t * (3 - 2 * t);
    const a = Math.sin(x * 0.049 + z * 0.021 + best.id * 1.7) * Math.cos(z * 0.045 - x * 0.017 + best.id * 0.9);
    const b = Math.sin((x + z) * 0.031 + best.id * 2.1) * Math.cos((x - z) * 0.027 + 0.6);
    let h = sp.amp * (0.62 * a + 0.38 * b);
    if (sp.tAmp){
      const s = Math.sin(x * 0.155 + z * 0.09 + best.id) * 0.5 + Math.cos(z * 0.14 - x * 0.075 + best.id * 1.3) * 0.5;
      h += this._ledge(s, sp.tAmp);
    }
    return h * t + field * (1 - t * 0.6);
  },
  /* 지형 디테일을 눌러 평탄하게 둘 곳 (마을·해안·관문·보스 제단·캠프·무인도) */
  terrainMask(x, z){
    let m = 1;
    const vr = Math.hypot(x, z);
    if (vr < 27) m = Math.min(m, Math.max(0, (vr - 20) / 7));
    const cx = this.getCoastlineX(z);
    if (x < cx + 5) m = Math.min(m, Math.max(0, (x - cx + 3) / 8));
    if (this.inGate(x, z, 5.5) > 0) m = Math.min(m, 0.08);
    for (let i = 0; i < NH_DATA.ZONES.length; i++){
      const zi = NH_DATA.ZONES[i];
      if (zi.boss){
        const d = Math.hypot(x - zi.boss.x, z - zi.boss.z);
        if (d < 11) m = Math.min(m, 0.15 + 0.85 * (d / 11));
      }
    }
    const camps = NH_DATA.CAMPS || {};
    for (const k in camps){
      const arr = camps[k] || [];
      for (let j = 0; j < arr.length; j++){
        const c = arr[j];
        if (!c) continue;
        const d = Math.hypot(x - c.x, z - c.z);
        if (d < 6) m = Math.min(m, 0.12 + 0.88 * (d / 6));
      }
    }
    const I = this.island;
    if (Math.hypot(x - I.x, z - I.z) < I.r + 4) m = Math.min(m, 0.25);
    return m;
  },

  /* 9-2차: 마을(0,0) 평지 → 6구역 완만한 고도 + 서쪽 해안선 + 무인도 */
  getGroundHeight(x, z){
    /* 들판 기복 (아주 완만) */
    let y = 0.18 * Math.sin(x * 0.075 + 0.6) * Math.cos(z * 0.068)
          + 0.10 * Math.sin((x - z) * 0.105)
          + 0.05 * Math.sin(x * 0.19) * Math.cos(z * 0.165);
    /* 잔물결 — 길·발자국이 땅에 파묻히지 않도록 높이 함수에 포함 */
    const rr0 = Math.sqrt(x * x + z * z);
    const rippleK = rr0 < 17 ? 0 : Math.min(1, (rr0 - 17) / 8);
    y += (Math.sin(x * 0.35) * Math.cos(z * 0.3) * 0.15 + Math.sin(x * 0.11 + 1.3) * 0.07) * rippleK;
    /* 구역 고도: 구역 중심으로 갈수록 부드럽게 솟는다 (최대 경사 ~0.12) */
    const ZS = NH_DATA.ZONES;
    let zh = 0;
    for (let i = 0; i < ZS.length; i++){
      const zi = ZS[i];
      const dx = x - zi.cx, dz = z - zi.cz;
      const lim = zi.r + 12;
      const d2 = dx * dx + dz * dz;
      if (d2 > lim * lim) continue;
      let t = (zi.r + 10 - Math.sqrt(d2)) / 20;
      if (t <= 0) continue;
      if (t > 1) t = 1;
      const sm = t * t * (3 - 2 * t);
      const h = zi.h * sm;
      if (h > zh) zh = h;
    }
    y += zh;
    /* 9-10차: 구역별 언덕·고지대·암석 단차 — 실제 지형 높이에 그대로 반영 */
    y += this.terrainDetail(x, z) * this.terrainMask(x, z);
    /* 마을 광장은 평평하게 (안전구역) */
    const vr = Math.sqrt(x * x + z * z);
    if (vr < 22){
      const k = vr < 17 ? 1 : (22 - vr) / 5;
      y *= (1 - k);
    }
    /* 서쪽 곡선 해안선: 육지 높이를 해안가에서 0으로 부드럽게 낮춘 뒤 모래→바다 */
    const B = this.beach;
    const cx = this.getCoastlineX(z);
    if (x < cx + 8 && y > 0){
      const k = Math.min(1, Math.max(0, (cx + 8 - x) / 8));
      y *= (1 - k);
    }
    if (x < cx){
      const d = cx - x;
      if (d < B.sandEnd){
        y += -0.50 * (d / B.sandEnd);
      } else if (d < B.shelfEnd){
        y += -0.50 - 0.45 * ((d - B.sandEnd) / (B.shelfEnd - B.sandEnd));
      } else {
        y += -0.95 - Math.min(2.7, (d - B.shelfEnd) * 0.42);
      }
    }
    /* 무인도(모래톱) */
    const ih = this.islandHeight(x, z);
    if (ih > y) y = ih;
    return y;
  },

  /* ================= 구역 판정 ================= */
  zoneOf(id){ return NH_DATA.ZONES[(id | 0) - 1] || null; },
  /* (x,z) → 1~6 구역 / 0 마을 / -1 들판 / -2 무인도 */
  zoneAt(x, z){
    const I = this.island;
    if (Math.hypot(x - I.x, z - I.z) < I.r + 2.8) return -2;
    const ZS = NH_DATA.ZONES;
    let best = -1, bestD = 1e9;
    for (let i = 0; i < ZS.length; i++){
      const zi = ZS[i];
      const d = Math.hypot(x - zi.cx, z - zi.cz);
      /* 관문(r-1)을 완전히 넘어야 그 구역으로 친다 */
      if (d > zi.r - 1.0) continue;
      if (d < bestD){ bestD = d; best = zi.id; }
    }
    if (best > 0) return best;
    if (Math.hypot(x, z) < this.villageR) return 0;
    return -1;
  },
  /* HUD·지도용 꼬리표 */
  zoneLabel(id){
    if (id === -2) return { text: NH_DATA.ZONE_OF_ISLAND.name, color: NH_DATA.ZONE_OF_ISLAND.color, id: -2 };
    if (id === 0) return { text: NH_DATA.ZONE_OF_VILLAGE.name, color: NH_DATA.ZONE_OF_VILLAGE.color, id: 0 };
    if (id === -1) return { text: NH_DATA.ZONE_OF_FIELD.name, color: NH_DATA.ZONE_OF_FIELD.color, id: -1 };
    const zi = this.zoneOf(id);
    if (!zi) return { text: '들판', color: '#95D5B2', id: -1 };
    return { text: zi.short + ' · ' + zi.name, color: zi.color, id: zi.id };
  },
  /* 관문 방향(라디안) — 구역 중심에서 관문 쪽 */
  gateAngle(zi){ return Math.atan2(zi.gate.x - zi.cx, zi.gate.z - zi.cz); },
  /* 구역 안에서 관문 기준 u(중심→관문), v(옆) 좌표 */
  zoneBasis(zi){
    const a = this.gateAngle(zi);
    return { ux: Math.sin(a), uz: Math.cos(a), vx: Math.cos(a), vz: -Math.sin(a) };
  },
  /* 관문 통로 안인지 (폭 gateW + 여유) — 9-5차: 다리 양 끝 진입/착지 구간까지 11.5m로 확대 */
  inGate(x, z, pad){
    const p = pad == null ? 0 : pad;
    const ALONG = 11.5;
    for (const zi of NH_DATA.ZONES){
      const g = zi.gate;
      const dx = x - g.x, dz = z - g.z;
      const d = Math.hypot(dx, dz);
      if (d > ALONG + p) continue;
      const b = this.zoneBasis(zi);
      /* 통로 축 = 관문 법선(u) 방향 */
      const along = dx * b.ux + dz * b.uz;
      const side = dx * b.vx + dz * b.vz;
      if (Math.abs(side) < this.gateW / 2 + p && Math.abs(along) < ALONG + p) return zi.id;
    }
    return 0;
  },

  /* 9-5차: 관문 다리 위에서 끼지 않도록 축선으로 부드럽게 끌어당기기 */
  snapToGateAxis(pos, force){
    for (const zi of NH_DATA.ZONES){
      const g = zi.gate;
      const dx = pos.x - g.x, dz = pos.z - g.z;
      if (Math.hypot(dx, dz) > 12) continue;
      const b = this.zoneBasis(zi);
      const along = dx * b.ux + dz * b.uz;
      const side = dx * b.vx + dz * b.vz;
      if (Math.abs(along) > 12) continue;
      const lim = this.gateW / 2 - 0.6;
      if (Math.abs(side) <= lim) return false;
      const want = Math.sign(side) * Math.max(0, lim - 0.35);
      const k = force == null ? 0.35 : force;
      const nx = g.x + b.ux * along + b.vx * want;
      const nz = g.z + b.uz * along + b.vz * want;
      if (k >= 0.5){
        /* 9-9차: 강제 모드 — 통로 밖으로 밀려 있으면 즉시 축선 안으로 붙인다 */
        pos.x = nx; pos.z = nz;
      } else {
        pos.x = NH.Util.lerp(pos.x, nx, k);
        pos.z = NH.Util.lerp(pos.z, nz, k);
      }
      return true;
    }
    return false;
  },

  /* 물에 빠지지 않게 / 월드 밖으로 못 나가게 */
  clampCliff(pos, radius, prevZ){
    /* 먼바다 외곽 경계 (해안선에서 13.6m) */
    const cx = this.getCoastlineX(pos.z);
    const limitX = cx - 13.6;
    if (pos.x < limitX) pos.x = limitX;
    /* 무인도는 밟을 수 있으니 통과 */
    return pos;
  },

  init(container){
    this.container = container;
    this.SAFE_R = this.camp.radius + 1.5;
    /* 9-2차: 구역별 안개 팔레트 (마을 + 1~6구역) */
    this.zoneFog = [{ fog: '#cdeee0', sky: '#ffffff', hemi: '#d6f2ff', ground: '#6fa87a' }].concat(
      NH_DATA.ZONES.map(z => ({ fog: z.fog, sky: z.sky, hemi: z.hemi, ground: z.ground }))
    );
    if (THREE.ColorManagement) { THREE.ColorManagement.enabled = true; if ('legacyMode' in THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; }
    const W = container.clientWidth || 390, H = container.clientHeight || 844;

    const canvas = document.createElement('canvas');
    const attrs = {
      antialias: false, alpha: false, depth: true, stencil: false,
      powerPreference: 'default', failIfMajorPerformanceCaveat: false, premultipliedAlpha: false
    };
    let ctx = null;
    try { ctx = canvas.getContext('webgl2', attrs); } catch (e) { ctx = null; }
    if (!ctx) { try { ctx = canvas.getContext('webgl', attrs); } catch (e) { ctx = null; } }
    if (!ctx) { try { ctx = canvas.getContext('experimental-webgl', attrs); } catch (e) { ctx = null; } }
    if (!ctx) throw new Error('WEBGL_BLOCKED');
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: canvas, context: ctx, antialias: false });
    } catch (e) {
      this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'default' });
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(W, H);
    canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
      NH.UI && NH.UI.toast && NH.UI.toast('그래픽 컨텍스트가 잠깐 끊겼어요. 화면을 새로고침합니다', 'warn');
      setTimeout(() => location.reload(), 1200);
    }, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if ('outputEncoding' in this.renderer) this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(new THREE.Color('#bfe6d8').getHex(), 0.0085);
    if (NH.Fly) NH.Fly.init(this.scene);
    if (NH.FX && !NH.FX.scene) NH.FX.scene = this.scene;

    this.camera = new THREE.PerspectiveCamera(this.CAM.fov, W / H, 0.1, 420);
    this.scene.add(this.camera);
    this.camRig = this.camera;

    this._lights();
    this._sky();
    this._ground();
    this._zoneFloors();
    this._cliffs();
    this._beach();
    this._decor();
    this._boundary();
    this._camp();
    this._camps();
    this._barriers();
    this._nodes();
    this._chests();
    this._teleports();
    this._hazards();
    this._buildings();
    this._town();
    this._hubSigns();
    /* 9-9차: 구역 신단·가속/회복 패드·거점 발판·구역 장식 */
    this._zoneDetail();
    this._villageInteract();
    this._shrines();
    /* ?v=41: 가속·회복 발판(_pads) 완전 삭제 — 시각·좌표 트리거 모두 없음 */
    this._fieldDetail();
    this._fish();
    if (NH.Farm && NH.Farm.init) NH.Farm.init();
    if (NH.Factory && NH.Factory.init) NH.Factory.init();
    if (NH.Workers && NH.Workers.init) NH.Workers.init();
    if (NH.Trade && NH.Trade.init) NH.Trade.init();
    if (NH.Construction && NH.Construction.init) NH.Construction.init();
    /* 9-4차: 땅 확장 4곳 + 파괴 소품/거대 상자 */
    if (NH.Land && NH.Land.init) NH.Land.init();
    if (NH.Destruct && NH.Destruct.init) NH.Destruct.init();

    /* 7차: 오버월드 그룹 — 던전 진입 시 통째로 visible=false (씬 전환으로 갱신·렌더 절약) */
    this.overworldGroup = new THREE.Group();
    this.overworldGroup.name = 'overworldGroup';
    const keep = new Set([this.camera, this.hemi, this.sun, this.sun.target]);
    const kids = this.scene.children.slice();
    for (const o of kids){ if (keep.has(o)) continue; this.overworldGroup.add(o); }
    this.scene.add(this.overworldGroup);

    this.camera.position.set(0, 14 + 20, 24);
    this.camera.lookAt(0, 0, 0);
    return this;
  },

  _lights(){
    const hemi = new THREE.HemisphereLight('#cfeaff', '#4d7a58', 0.26);
    this.scene.add(hemi);
    this.hemi = hemi;

    const dir = new THREE.DirectionalLight('#fff0cc', 0.6);
    dir.position.set(14, 26, 12);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 90;
    const s = 24;
    dir.shadow.camera.left = -s; dir.shadow.camera.right = s;
    dir.shadow.camera.top = s; dir.shadow.camera.bottom = -s;
    dir.shadow.bias = -0.0008;
    dir.shadow.normalBias = 0.02;
    this.scene.add(dir);
    this.scene.add(dir.target);
    this.sun = dir;

    const fill = new THREE.DirectionalLight('#8fb0ff', 0.34);
    fill.position.set(-12, 10, -14);
    this.scene.add(fill);
  },

  _sky(){
    const canvas = document.createElement('canvas');
    canvas.width = 16; canvas.height = 256;
    const g = canvas.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#3f6fd6');
    grd.addColorStop(0.35, '#8fd0ee');
    grd.addColorStop(0.62, '#cfeee4');
    grd.addColorStop(0.78, '#ffe6c4');
    grd.addColorStop(1, '#c9e8dc');
    g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
    const tex = new THREE.CanvasTexture(canvas);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(240, 24, 16), mat);
    sky.position.set(0, 0, -30);
    this.scene.add(sky);
    this.sky = sky;
  },

  /* ---------- 잔디 텍스처 (밝은 풀 + 중간 녹색 + 이끼) ---------- */
  _grassTex(){
    if (this._gTex) return this._gTex;
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#e8f3e0'; g.fillRect(0, 0, 512, 512);
    /* 이끼 얼룩 — 명암 차이를 아주 미세하게 */
    for (let i = 0; i < 170; i++){
      g.fillStyle = 'rgba(150,190,140,' + (0.04 + Math.random() * 0.09) + ')';
      g.beginPath();
      g.ellipse(Math.random() * 512, Math.random() * 512, 14 + Math.random() * 46, 10 + Math.random() * 30, Math.random() * 3, 0, 6.3);
      g.fill();
    }
    /* 풀잎 */
    for (let i = 0; i < 2600; i++){
      const x = Math.random() * 512, y = Math.random() * 512;
      const r = Math.random();
      g.strokeStyle = r > 0.66 ? 'rgba(255,255,255,0.18)' : r > 0.33 ? 'rgba(96,150,90,0.18)' : 'rgba(60,110,70,0.15)';
      g.lineWidth = 1 + Math.random();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 3, y - 3 - Math.random() * 7); g.stroke();
    }
    /* 작은 꽃 · 돌무늬 */
    for (let i = 0; i < 140; i++){
      const x = Math.random() * 512, y = Math.random() * 512, r = 1.2 + Math.random() * 2.2;
      g.fillStyle = Math.random() < 0.45 ? 'rgba(255,246,205,0.5)' : Math.random() < 0.6 ? 'rgba(255,205,225,0.35)' : 'rgba(190,190,180,0.3)';
      g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
    }
    /* 밝은 하이라이트 */
    for (let i = 0; i < 600; i++){
      g.fillStyle = 'rgba(255,255,255,' + (0.04 + Math.random() * 0.09) + ')';
      g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2.0, 0, 6.3); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    /* 월드 크기(210×250m)에 맞춰 타일을 약 3.2m로 통일 — 네모 판처럼 보이지 않게 */
    t.repeat.set(64, 76);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    if (this.renderer) t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this._gTex = t;
    return t;
  },

  /* ---------- 바닥: 6구역 HEX 색 + 길 + 잔디 ---------- */
  _ground(){
    const W = 216, D = 258, OGX = 37, OGZ = 8, segW = 132, segD = 148;
    const geo = new THREE.PlaneGeometry(W, D, segW, segD);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = [];
    const ZS = NH_DATA.ZONES;
    const zA = ZS.map(z => new THREE.Color(z.floorA));
    const zB = ZS.map(z => new THREE.Color(z.floorB));
    const zLava = new THREE.Color('#FF6B35'), zLava2 = new THREE.Color('#FF9F1C');
    const zIce = new THREE.Color('#A8DADC'), zGold = new THREE.Color('#FFD166');
    const sand = new THREE.Color('#F4D35E');
    const sand2 = new THREE.Color('#E9C46A');
    const wetSand = new THREE.Color('#D9B763');
    const seabed = new THREE.Color('#7FA79C');
    const villA = new THREE.Color('#95D5B2'), villB = new THREE.Color('#74C69D');
    const field = new THREE.Color('#7ED3A0');
    const B = this.beach;
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i) + OGX, z = pos.getZ(i) + OGZ;
      pos.setX(i, x); pos.setZ(i, z);
      /* 지형판 가장자리에서만 솟는 언덕 (플레이 영역 안은 평평하게) */
      const edgeX = Math.max(0, Math.abs(x - OGX) - 100) / 12;
      const edgeZ = Math.max(0, Math.abs(z - OGZ) - 120) / 12;
      const edge = Math.max(edgeX, edgeZ);
      const rr = Math.hypot(x, z);
      const flat = rr < 14 ? 0 : Math.min(1, (rr - 14) / 9);
      let h = this.getGroundHeight(x, z) + Math.pow(edge, 2) * 6.0;
      pos.setY(i, h);
      /* 기본 잔디(연두) */
      const n = 0.5 + 0.5 * (Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.6 + Math.sin((x + z) * 0.09) * 0.4);
      const c = tmp.copy(field).lerp(villA, n);
      /* 가장 가까운 구역 바닥색 */
      let bi = 0, bd = 1e9;
      for (let k = 0; k < ZS.length; k++){
        const zi = ZS[k];
        const d = Math.hypot(x - zi.cx, z - zi.cz);
        if (d < bd){ bd = d; bi = k; }
      }
      const zi = ZS[bi];
      if (bd < zi.r + 6){
        const k = Math.min(1, Math.max(0, (zi.r + 6 - bd) / 9));
        const hexN = 0.5 + 0.5 * Math.sin(x * 0.83 + z * 0.51) * Math.cos(z * 0.61 - x * 0.27);
        const fc = (zA[bi] === zB[bi]) ? zA[bi].clone() : zA[bi].clone().lerp(zB[bi], hexN);
        c.lerp(fc, k);
        if (zi.id === 4){
          if (hexN > 0.74) c.lerp(zLava, Math.min(0.9, (hexN - 0.74) * 3.0 * k));
          else if (hexN < 0.16) c.lerp(zLava2, 0.06 * k);
        } else if (zi.id === 5 && hexN < 0.34){
          c.lerp(zIce, Math.min(0.85, (0.34 - hexN) * 1.9 * k));
        } else if (zi.id === 6 && hexN > 0.8){
          c.lerp(zGold, Math.min(0.8, (hexN - 0.8) * 2.4 * k));
        }
        /* 구역 경계 살짝 어둡게 (경계 가독성) */
        if (bd > zi.r - 2) c.multiplyScalar(0.9);
      } else if (rr < 30){
        c.copy(villB).lerp(villA, n);
      }
      /* 모래사장 → 젖은 모래 → 해저 */
      const cx = this.getCoastlineX(z);
      const dCoast = cx - x;
      if (dCoast > -1.6){
        const k = Math.min(1, (dCoast + 1.6) / 2.4);
        c.lerp(n > 0.5 ? sand : sand2, k);
        if (dCoast > B.sandEnd * 0.62){
          c.lerp(wetSand, Math.min(1, (dCoast - B.sandEnd * 0.62) / 2.2) * 0.8);
        }
        if (dCoast > B.shelfEnd){
          c.lerp(seabed, Math.min(1, (dCoast - B.shelfEnd) / 6) * 0.85);
        }
      }
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const gtex = this._grassTex();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0, map: gtex });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.ground = ground;
    this.groundOffset = { x: OGX, z: OGZ };

    /* ---------- 길: 광장 → 6개 관문 스포크 + 순환로 + 구역 안 길 ---------- */
    const curves = [];
    this.spokes = [];
    for (const zi of ZS){
      const g = zi.gate, b = this.zoneBasis(zi);
      const sgn = (zi.id % 2 ? 1 : -1);
      const p0 = new THREE.Vector3(b.ux * 7.4, 0, b.uz * 7.4);
      const mid = new THREE.Vector3(g.x * 0.42 + b.vx * 2.2 * sgn, 0, g.z * 0.42 + b.vz * 2.2 * sgn);
      const mid2 = new THREE.Vector3(g.x * 0.74 - b.vx * 1.8 * sgn, 0, g.z * 0.74 - b.vz * 1.8 * sgn);
      const out = new THREE.Vector3(g.x + b.ux * 3.2, 0, g.z + b.uz * 3.2);
      /* 마을 건물을 피하는 구간 (빵집·창고 사이로) */
      const DETOUR = { 6: [[-10.6, 7.6], [-15.4, 17.6]] };
      const pts = [p0];
      if (DETOUR[zi.id]) for (const dp of DETOUR[zi.id]) pts.push(new THREE.Vector3(dp[0], 0, dp[1]));
      pts.push(mid, mid2, out);
      const curve = new THREE.CatmullRomCurve3(pts);
      curves.push(curve);
      this.spokes.push({ zi, curve });
      /* 관문 → 캠프 옆 → 보스 제단 (구역 안 길) */
      const inner = [new THREE.Vector3(g.x - b.ux * 2.6, 0, g.z - b.uz * 2.6)];
      for (const rp of this.zoneRoadPoints(zi).slice(1)) inner.push(new THREE.Vector3(rp[0], 0, rp[1]));
      curves.push(new THREE.CatmullRomCurve3(inner));
    }
    /* 관문 사이를 잇는 순환로 */
    const ringPts = [];
    for (let i = 0; i < 24; i++){
      const a = (i / 24) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.sin(a) * 30, 0, Math.cos(a) * 30));
    }
    curves.push(new THREE.CatmullRomCurve3(ringPts, true));
    /* 9-1차: 광장 → 5대 거점 길 */
    const hubPaths = [
      [[-4.6, -3.9], [-6.6, -5.6], [-8.4, -7.2]],
      [[4.6, -3.9], [6.6, -5.6], [8.4, -7.2]],
      [[-5.3, 1.0], [-8.2, 1.8], [-10.6, 2.7]],
      [[5.3, 1.0], [8.2, 1.8], [10.6, 2.7]],
      [[0.9, 5.6], [1.4, 7.6], [1.2, 9.0]],
      [[-3.9, 4.6], [-6.0, 6.6], [-7.4, 9.4]]
    ];
    for (const hp of hubPaths){
      curves.push(new THREE.CatmullRomCurve3(hp.map(p => new THREE.Vector3(p[0], 0, p[1]))));
    }
    /* 길 폴리라인 캐시 — 장식·자원이 길을 막지 않도록 */
    this.roadLines = [];
    for (const c of curves){
      const pts = [];
      const N = Math.max(8, Math.ceil(c.getLength() / 2.4));
      for (let i = 0; i <= N; i++){ const pp = c.getPointAt(i / N); pts.push([pp.x, pp.z]); }
      this.roadLines.push(pts);
    }
    /* ?v=41: 구버전 연갈색 길/바닥 메쉬(pathRibbon) + 길 위 징검다리 완전 삭제.
       계단을 뚫고 나와 광장 위에서 삼각형으로 접히던 원본 데이터를 코드에서 제거한다.
       (roadLines 좌표 캐시는 소품 배치 판정용으로만 유지 — 눈에 보이는 메쉬 없음) */
    this.pathMesh = null;

    /* 잔디 — 9-13차(사용자 피드백): 낮고 둥근 풀포기 4,500개만, 흙길·마을 바닥 위에는 나지 않게 */
    const grass = NH.Props.grass(4500, 170, (z) => (z > 24 ? 0 : z < -24 ? 1 : 0), {
      center: { x: 0, z: 0 },
      h: 0.46,
      yFn: (x, z) => this.getGroundHeight(x, z) + 0.005,
      skip: (x, z) => x < this.getCoastlineX(z) + 1.2 || this.spawnBlocked(x, z) || this.propClear(x, z) || this.nearRoad(x, z, 1.4)
    });
    this.scene.add(grass);
    this.grass = grass;

    /* 풀숲 뭉치 · 야생화 (마을 주변) — 9-13차: 수를 줄이고 길 위는 제외 */
    const clumps = NH.Props.grassClumps(64, 4, 46, { x: 0, z: 0 });
    this.scene.add(clumps);
    const flowersA = NH.Props.flowers(240, 52);
    flowersA.position.set(4, 0, 2);
    this.scene.add(flowersA);
  },

  /* 길 위 특정 z에 해당하는 점 (가지길 시작점) */
  pathPointAtZ(z){
    if (!this.mainPath) return null;
    let best = null, bd = 1e9;
    for (let i = 0; i <= 60; i++){
      const p = this.mainPath.getPointAt(i / 60);
      const d = Math.abs(p.z - z);
      if (d < bd){ bd = d; best = p; }
    }
    return best;
  },

  /* ================= 9-2차: 구역 바닥 HEX ================= */
  _hexTex(a, b, opt){
    opt = opt || {};
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = a; g.fillRect(0, 0, 256, 256);
    const s = 32;
    const hw = 1.5 * s, hh = Math.sqrt(3) * s;
    const hexPath = (cx, cy) => {
      g.beginPath();
      for (let i = 0; i < 6; i++){
        const ang = (Math.PI / 3) * i;
        const px = cx + Math.cos(ang) * s * 0.98, py = cy + Math.sin(ang) * s * 0.98;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
    };
    for (let col = -1; col < 7; col++){
      for (let row = -1; row < 7; row++){
        const cx = col * hw, cy = row * hh + (Math.abs(col % 2) ? hh / 2 : 0);
        const r = Math.random();
        let fill = null;
        if (r < 0.5){ fill = b; }
        else if (r < 0.72){ fill = opt.dark ? b : null; }
        hexPath(cx, cy);
        if (fill){
          g.fillStyle = fill;
          g.globalAlpha = 0.55 + Math.random() * 0.45;
          g.fill();
          g.globalAlpha = 1;
        }
        /* 이음선 */
        g.strokeStyle = opt.seam || 'rgba(12,16,24,0.16)';
        g.lineWidth = 1.6;
        g.stroke();
        /* 구역 특색 */
        if (opt.lava && Math.random() < 0.26){
          g.strokeStyle = Math.random() < 0.5 ? '#FF6B35' : '#FF9F1C';
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(cx - s * 0.6, cy - s * 0.3);
          g.lineTo(cx + s * 0.05, cy + s * 0.1);
          g.lineTo(cx + s * 0.6, cy - s * 0.15);
          g.stroke();
        }
        if (opt.ice && Math.random() < 0.3){
          g.fillStyle = 'rgba(168,218,220,0.55)';
          g.beginPath(); g.ellipse(cx + (Math.random() - 0.5) * s * 0.5, cy + (Math.random() - 0.5) * s * 0.5, s * 0.42, s * 0.24, Math.random() * 3, 0, 6.3); g.fill();
        }
        if (opt.gold && Math.random() < 0.22){
          g.strokeStyle = 'rgba(255,209,102,0.85)';
          g.lineWidth = 1.8;
          hexPath(cx, cy);
          g.stroke();
          g.fillStyle = 'rgba(255,209,102,0.16)';
          g.fill();
        }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    if (this.renderer) t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    return t;
  },

  /* 원형 디스크(지형 높이를 따라감) + HEX 텍스처 */
  _addHexDisc(cx, cz, radius, tex, lift, opacity){
    const rings = 10, segs = 52;
    const verts = [0, 0, 0], uvs = [(cx) / 2.6, (cz) / 2.6], idx = [];
    for (let ri = 1; ri <= rings; ri++){
      const rad = radius * (ri / rings);
      for (let si = 0; si < segs; si++){
        const a = (si / segs) * Math.PI * 2;
        const px = Math.cos(a) * rad, pz = Math.sin(a) * rad;
        verts.push(px, 0, pz);
        uvs.push((cx + px) / 2.6, (cz + pz) / 2.6);
      }
    }
    /* 중심 팬 */
    for (let si = 0; si < segs; si++){
      const a1 = 1 + si, a2 = 1 + ((si + 1) % segs);
      idx.push(0, a2, a1);
    }
    /* 링 사이 */
    for (let ri = 1; ri < rings; ri++){
      const b0 = 1 + (ri - 1) * segs, b1 = 1 + ri * segs;
      for (let si = 0; si < segs; si++){
        const n1 = (si + 1) % segs;
        idx.push(b0 + si, b0 + n1, b1 + si);
        idx.push(b0 + n1, b1 + n1, b1 + si);
      }
    }
    const geo = new THREE.BufferGeometry();
    /* 지형 높이 반영 */
    for (let i = 0; i < verts.length; i += 3){
      const wx = cx + verts[i], wz = cz + verts[i + 2];
      verts[i + 1] = this.getGroundHeight(wx, wz) + lift;
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: tex, transparent: true, opacity: opacity == null ? 0.92 : opacity,
      roughness: 0.95, metalness: 0.0, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, 0, cz);
    mesh.receiveShadow = true;
    mesh.renderOrder = 2;
    this.scene.add(mesh);
    return mesh;
  },

  _zoneFloors(){
    if (this._floors) return;
    this._floors = true;
    /* 마을 · 연두 HEX */
    this._addHexDisc(0, 0, 23, this._hexTex('#95D5B2', '#74C69D', { seam: 'rgba(20,60,40,0.16)' }), 0.02, 0.8);
    for (const zi of NH_DATA.ZONES){
      const tex = this._hexTex(zi.floorA, zi.floorB, {
        lava: zi.id === 4, ice: zi.id === 5, gold: zi.id === 6, dark: zi.id >= 2,
        seam: zi.id === 5 ? 'rgba(70,120,140,0.16)' : zi.id === 6 ? 'rgba(255,209,102,0.14)' : 'rgba(10,14,22,0.18)'
      });
      this._addHexDisc(zi.cx, zi.cz, zi.r + 1.6, tex, 0.03, 0.92);
    }
  },

  /* ============ 구역 경계 곡선 절벽 · 관문 · 계단 다리 ============ */
  _cliffs(){
    const rockMat = NH.Parts.clay('#7d8496', { map: NH.Parts.tex('rock'), roughness: 0.95 });
    /* 11차 H(?v=39): 계단·관문 돌 = 파스텔 웜스톤 (회색 금지) */
    const stoneMat = NH.Parts.clay('#e3d2bb', { map: NH.Parts.tex('rock'), roughness: 0.93 });
    const stoneDk = NH.Parts.clay('#c4ab8e', { map: NH.Parts.tex('rock'), roughness: 0.94 });
    const woodMat = NH.Parts.clay('#8a6a45', { roughness: 0.9 });
    const woodDk = NH.Parts.clay('#5b3d22', { roughness: 0.92 });
    this.segs = this.segs || [];
    for (const zi of NH_DATA.ZONES){
      const R = zi.r - 1.0;
      const ga = this.gateAngle(zi);
      const b = this.zoneBasis(zi);
      const gateHalf = Math.asin(Math.min(0.92, (this.gateW / 2) / R));
      const startA = ga + gateHalf, endA = ga + Math.PI * 2 - gateHalf;
      const arcLen = (endA - startA) * R;
      const steps = Math.max(10, Math.ceil(arcLen / 2.2));
      /* --- 절벽 바위 (InstancedMesh) --- */
      const cap = steps * 2 + 8;
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), rockMat, cap);
      inst.castShadow = true; inst.receiveShadow = true;
      const d = new THREE.Object3D();
      let n = 0;
      for (let j = 0; j <= steps; j++){
        const a = startA + (endA - startA) * (j / steps);
        const px = zi.cx + Math.sin(a) * R, pz = zi.cz + Math.cos(a) * R;
        const gy = this.getGroundHeight(px, pz);
        const hh = (zi.id >= 4 ? 1.45 : 1.15) + Math.sin(a * 7 + zi.id) * 0.22;
        d.position.set(px, gy + hh / 2 - 0.4, pz);
        d.rotation.set(0, a + Math.PI / 2 + (Math.random() - 0.5) * 0.08, 0);
        d.scale.set(2.5 + Math.random() * 0.5, hh, 1.6);
        d.updateMatrix();
        if (n < cap) inst.setMatrixAt(n++, d.matrix);
        if (j % 2 === 0 && n < cap - 1){
          d.position.set(px + (Math.random() - 0.5) * 1.2, gy + hh - 0.25, pz + (Math.random() - 0.5) * 1.2);
          d.rotation.set(Math.random(), Math.random() * 3, Math.random());
          d.scale.setScalar(0.5 + Math.random() * 0.5);
          d.updateMatrix();
          if (n < cap) inst.setMatrixAt(n++, d.matrix);
        }
      }
      inst.count = n; inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
      /* --- 충돌 세그먼트 (2.2m 코드) --- */
      const segN = Math.ceil(arcLen / 2.2);
      for (let j = 0; j < segN; j++){
        const a0 = startA + (endA - startA) * (j / segN);
        const a1 = startA + (endA - startA) * ((j + 1) / segN);
        this.segs.push({
          ax: zi.cx + Math.sin(a0) * R, az: zi.cz + Math.cos(a0) * R,
          bx: zi.cx + Math.sin(a1) * R, bz: zi.cz + Math.cos(a1) * R, r: 0.7
        });
      }
      /* --- 관문 계단 (v39): 회색 줄무늬 데크 폐기 → 각 단 턱·측면 마감·난간 정렬 --- */
      const g0 = zi.gate;
      const halfW = this.gateW / 2;
      const stairG = new THREE.Group();
      stairG.name = 'v39gateStairs' + zi.id;
      const stepN = 7, tread = 1.55, rise = 0.13;
      const rotY = Math.atan2(b.ux, b.uz);
      const edgeMat = NH.Parts.clay('#b99a78', { roughness: 0.93 });
      const railMat = NH.Parts.clay('#b98f63', { roughness: 0.85 });
      for (let i = 0; i < stepN; i++){
        const t = i / (stepN - 1);
        const dist = 5.5 - 11.0 * t;
        const px = g0.x + b.ux * dist, pz = g0.z + b.uz * dist;
        const gy = this.getGroundHeight(px, pz);
        /* 디딤판 — 단마다 살짝 높아지고 턱(코)이 그림자를 만든다 */
        const slab = NH.Parts.box(this.gateW + 0.5, 0.26, tread + 0.10, stoneMat);
        slab.position.set(px, gy + 0.08 + i * rise, pz);
        slab.rotation.y = rotY;
        slab.receiveShadow = true;
        slab.userData.noOutline = true;
        stairG.add(slab);
        const nose = NH.Parts.box(this.gateW + 0.52, 0.22, 0.20, edgeMat);
        nose.position.set(px - b.ux * (tread / 2 + 0.04), gy - 0.02 + i * rise, pz - b.uz * (tread / 2 + 0.04));
        nose.rotation.y = rotY;
        nose.userData.noOutline = true;
        stairG.add(nose);
      }
      /* 측면 마감벽 + 난간 (단 높이에 맞춰 정렬) */
      for (const sgn of [-1, 1]){
        const wp = (along) => ({
          x: g0.x + b.ux * along + b.vx * sgn * (halfW + 0.42),
          z: g0.z + b.uz * along + b.vz * sgn * (halfW + 0.42)
        });
        const A = wp(6.2), Bp = wp(-6.2);
        const gyA = this.getGroundHeight(A.x, A.z), gyB = this.getGroundHeight(Bp.x, Bp.z);
        const len = Math.hypot(Bp.x - A.x, Bp.z - A.z);
        const side = NH.Parts.box(0.5, 0.55, len, stoneDk);
        side.position.set((A.x + Bp.x) / 2, (gyA + gyB) / 2 + 0.18, (A.z + Bp.z) / 2);
        side.rotation.y = Math.atan2(Bp.x - A.x, Bp.z - A.z);
        side.userData.noOutline = true;
        stairG.add(side);
        let prev = null;
        for (let i = 0; i < 5; i++){
          const P = wp(5.0 - 10.0 * (i / 4));
          const gy = this.getGroundHeight(P.x, P.z);
          const post = NH.Parts.cyl(0.10, 0.12, 1.05, i % 2 ? railMat : woodMat, 7);
          post.position.set(P.x, gy + 0.62, P.z);
          post.userData.noOutline = true;
          stairG.add(post);
          if (prev){
            const mx = (P.x + prev.x) / 2, mz = (P.z + prev.z) / 2;
            const rl = Math.hypot(P.x - prev.x, P.z - prev.z);
            const rail = NH.Parts.box(0.09, 0.09, rl, woodDk);
            rail.position.set(mx, (gy + prev.gy) / 2 + 1.02, mz);
            rail.rotation.y = Math.atan2(P.x - prev.x, P.z - prev.z);
            rail.userData.noOutline = true;
            stairG.add(rail);
          }
          prev = { x: P.x, z: P.z, gy: gy };
        }
      }
      this.scene.add(stairG);
      /* 관문 석주 2개 + 구역 수정 */
      for (const sgn of [-1, 1]){
        const px = g0.x + b.vx * sgn * (halfW + 0.7);
        const pz = g0.z + b.vz * sgn * (halfW + 0.7);
        const gy = this.getGroundHeight(px, pz);
        const post = new THREE.Group();
        const body = NH.Parts.box(1.5, 6.0, 1.5, stoneMat);
        body.position.y = 3.0; post.add(body);
        const cap = NH.Parts.box(1.9, 0.5, 1.9, stoneDk);
        cap.position.y = 6.2; post.add(cap);
        const gc = zi.gateColor || zi.color;
        const cry = NH.Parts.ico(0.5, NH.Parts.clay(gc, { emissive: gc, emissiveIntensity: 0.42, roughness: 0.42 }), 0);
        cry.position.y = 6.9; cry.scale.set(0.8, 1.4, 0.8); post.add(cry);
        const glow = NH.Parts.glowSprite(gc, 2.6, 0.5);
        glow.position.y = 6.9; post.add(glow);
        post.position.set(px, gy - 0.2, pz);
        post.rotation.y = Math.atan2(b.ux, b.uz);
        this.scene.add(post);
        /* 9-9차: 관문 안쪽 통행 구간에서는 기둥 충돌을 제거하고 바깥 쪽만 남긴다 */
        this.segs.push({ ax: px, az: pz, bx: px, bz: pz, r: 0.55, gateSoft: true });
        /* 관문 등불 */
        const l = NH.Props.lantern();
        const lx = g0.x + b.vx * sgn * (halfW - 0.6) + b.ux * 4.2;
        const lz = g0.z + b.vz * sgn * (halfW - 0.6) + b.uz * 4.2;
        l.position.set(lx, this.getGroundHeight(lx, lz), lz);
        this.scene.add(l);
      }
      /* 관문 위 구역 표지는 두지 않는다 (HUD 배지·지도와 중복 + 근접 시 화면을 가림) */
    }
    this.grassTopMat = stoneMat;
  },

  /* ---------- 해안선: 모래 · 바다 · 포말 ---------- */
  _beach(){
    const B = this.beach;
    /* --- 바다 수면 (넓고 탁 트인 청록색) --- */
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#8fd8f2', transparent: true, opacity: 0.82, roughness: 0.3, metalness: 0.05,
      emissive: '#bfeafa', emissiveIntensity: 0.12
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(150, 300, 1, 1), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(B.baseX - 72, B.waterY, -40);
    this.scene.add(water);
    this.water = water;
    /* 깊은 바다 (외곽) */
    const deep = new THREE.Mesh(new THREE.PlaneGeometry(120, 300, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#3d8fc4', transparent: true, opacity: 0.55, roughness: 0.34, metalness: 0.08 }));
    deep.rotation.x = -Math.PI / 2;
    deep.position.set(B.baseX - 118, B.waterY - 0.04, -40);
    this.scene.add(deep);

    /* --- 곡선 해안선을 따라 흐르는 흰 파도(포말) 띠 --- */
    this.foamMesh = this._foamRibbon(0.0, 1.35, 0.9);
    this.foamMesh2 = this._foamRibbon(-1.5, 1.0, 0.45);

    /* 모래사장 디테일: 조개·불가사리·해변 바위 */
    const shellMat = NH.Parts.clay('#fff2e0', { roughness: 0.6 });
    const starMat = NH.Parts.clay('#ff9a6a', { roughness: 0.7 });
    for (let i = 0; i < 30; i++){
      const z = -100 + Math.random() * 130;
      const cx = this.getCoastlineX(z);
      const x = cx + 0.4 + Math.random() * 2.6;
      const y = this.getGroundHeight(x, z);
      if (Math.random() < 0.5){
        const sh = NH.Parts.sph(0.11, shellMat, 8);
        sh.position.set(x, y + 0.06, z); sh.scale.set(1, 0.45, 1.2); sh.rotation.y = Math.random() * 6;
        this.scene.add(sh);
      } else {
        const st = NH.Parts.star(0.14, starMat, 0.04);
        st.position.set(x, y + 0.05, z); st.rotation.x = -Math.PI / 2; st.rotation.z = Math.random() * 6;
        this.scene.add(st);
      }
    }
    for (let i = 0; i < 12; i++){
      const z = -96 + Math.random() * 120;
      const cx = this.getCoastlineX(z);
      const x = cx + 0.2 + Math.random() * 3.4;
      const rk = NH.Props.rock(0.3 + Math.random() * 0.5);
      rk.position.set(x, this.getGroundHeight(x, z), z);
      rk.rotation.y = Math.random() * 6;
      this.scene.add(rk);
    }
    /* 야자수 (해안선 모래사장) — 실제 채집 노드 */
    for (let i = 0; i < 9; i++){
      const z = -22 + i * 7.6 + Math.random() * 2.4;
      const cx = this.getCoastlineX(z);
      const x = cx + 0.9 + Math.random() * 1.4;
      if (this.blockedAt(x, z, 0.9)) continue;
      const n = this.addNode('palm', x, z, i % 2);
      if (!n) continue;
      /* ?v=26: 야자수도 다른 나무와 같은 기준 높이로 통일 */
      this.fitTreeHeight(n.group, 1 + (Math.random() - 0.5) * TREE_JITTER);
      n.scaleK = n.group.scale.x;
    }
    /* 짧은 나무 부두 (z=16 부근) */
    const dock = new THREE.Group();
    const wood = NH.Parts.clay('#8a6a45', { roughness: 0.9 });
    const woodD = NH.Parts.clay('#5b3d22', { roughness: 0.92 });
    for (let i = 0; i < 10; i++){
      const plank = NH.Parts.box(1.1, 0.1, 0.9, i % 2 ? wood : woodD);
      plank.position.set(-i * 0.95, 0.12, 0);
      dock.add(plank);
    }
    for (const s of [-1, 1]){
      for (let i = 0; i < 5; i++){
        const post = NH.Parts.cyl(0.09, 0.11, 1.7, woodD, 6);
        post.position.set(-i * 1.9, -0.4, s * 0.5);
        dock.add(post);
      }
    }
    const dockZ = 16, dockCx = this.getCoastlineX(dockZ);
    dock.position.set(dockCx - 0.2, 0.02, dockZ);
    dock.rotation.y = 0.05;
    this.scene.add(dock);

    /* --- 먼바다 경계 부표 + 암초 --- */
    const buoyMat = NH.Parts.clay('#EF4444', { roughness: 0.5 });
    const buoyTop = NH.Parts.clay('#FFFFFF', { roughness: 0.5 });
    for (let i = 0; i < 7; i++){
      const z = -86 + i * 18;
      const x = this.getCoastlineX(z) - 12.6;
      const g = new THREE.Group();
      const body = NH.Parts.sph(0.34, buoyMat, 12); body.scale.set(1, 0.9, 1); g.add(body);
      const top = NH.Parts.cone(0.2, 0.34, buoyTop, 8); top.position.y = 0.34; g.add(top);
      const glow = NH.Parts.glowSprite('#ff6b6b', 1.2, 0.35); glow.position.y = 0.2; g.add(glow);
      g.position.set(x, B.waterY + 0.05, z);
      this.scene.add(g);
    }
    for (let i = 0; i < 5; i++){
      const z = -70 + i * 22;
      const x = this.getCoastlineX(z) - 15.5;
      const rk = NH.Props.rock(0.7 + Math.random() * 0.6);
      rk.position.set(x, B.waterY - 0.25, z);
      rk.scale.set(1.2, 0.7, 1.2);
      this.scene.add(rk);
    }

    /* --- 무인도(모래톱): 야자수 + 보물상자 + 진주 조개 --- */
    this._island();
  },

  /* 곡선 포말 리본 메시 */
  _foamRibbon(off, width, opacity){
    const z0 = -112, z1 = 34, N = 96;
    const geo = new THREE.BufferGeometry();
    const verts = [], uvs = [], idx = [];
    for (let i = 0; i <= N; i++){
      const z = z0 + (z1 - z0) * (i / N);
      const cx = this.getCoastlineX(z) + off;
      verts.push(cx, 0, z);
      verts.push(cx - width, 0, z);
      uvs.push(i / 6, 0); uvs.push(i / 6, 1);
    }
    for (let i = 0; i < N; i++){
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const foamC = document.createElement('canvas'); foamC.width = 128; foamC.height = 32;
    const fx = foamC.getContext('2d');
    fx.clearRect(0, 0, 128, 32);
    fx.strokeStyle = 'rgba(255,255,255,0.95)'; fx.lineWidth = 3;
    for (let i = 0; i < 5; i++){
      fx.beginPath();
      for (let x = 0; x <= 128; x += 4){
        const y = 5 + i * 5.4 + Math.sin(x * 0.22 + i) * 1.6;
        if (x === 0) fx.moveTo(x, y); else fx.lineTo(x, y);
      }
      fx.stroke();
    }
    const tex = new THREE.CanvasTexture(foamC);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: opacity || 0.85, depthWrite: false, color: '#ffffff' });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 3;
    this.scene.add(mesh);
    return mesh;
  },

  _island(){
    const I = this.island, B = this.beach;
    /* 섬 위 모래 돔 */
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(I.r, 26, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#E8CFA0', roughness: 0.9 })
    );
    dome.scale.set(1, 0.16, 1);
    dome.position.set(I.x, -0.01, I.z);
    dome.receiveShadow = true;
    this.scene.add(dome);
    /* 야자수 3그루 — 실제 채집 노드 */
    const palmSpots = [[-1.4, -0.6], [1.5, -1.0], [0.2, 1.6]];
    for (const p of palmSpots){
      const n = this.addNode('palm', I.x + p[0], I.z + p[1], 0);
      if (!n) continue;
      n.group.position.y -= 0.05;
      /* ?v=26: 무인도 야자수도 동일 기준 높이 */
      this.fitTreeHeight(n.group, 1 + (Math.random() - 0.5) * TREE_JITTER);
      n.scaleK = n.group.scale.x;
    }
    /* 보물상자 */
    const chest = NH.Props.chest();
    this.islandChest = { group: chest, x: I.x + 1.1, z: I.z + 0.9, hitsLeft: 3, maxHits: 3, alive: true, respawnAt: 0, kind: 'chest', wobble: 0 };
    chest.position.set(this.islandChest.x, this.getGroundHeight(this.islandChest.x, this.islandChest.z), this.islandChest.z);
    chest.rotation.y = -0.6;
    this.scene.add(chest);
    this.chests.push(this.islandChest);
    /* 진주 조개 무더기 */
    const shellMat = NH.Parts.clay('#FCE4EC', { roughness: 0.45 });
    const pearlMat = NH.Parts.clay('#FFFFFF', { emissive: '#ffffff', emissiveIntensity: 0.45, roughness: 0.2 });
    for (let i = 0; i < 8; i++){
      const a = Math.random() * Math.PI * 2, r = Math.random() * 2.6;
      const x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r;
      if (Math.hypot(x - this.islandChest.x, z - this.islandChest.z) < 0.8) continue;
      const y = this.getGroundHeight(x, z);
      if (y < B.waterY + 0.03) continue;
      const sh = NH.Parts.sph(0.14, shellMat, 10);
      sh.position.set(x, y + 0.05, z); sh.scale.set(1.1, 0.5, 1); sh.rotation.y = Math.random() * 6;
      this.scene.add(sh);
      const pr = NH.Parts.sph(0.045, pearlMat, 8);
      pr.position.set(x, y + 0.12, z);
      this.scene.add(pr);
    }
    /* 해변 불가사리 */
    for (let i = 0; i < 3; i++){
      const a = Math.random() * Math.PI * 2;
      const x = I.x + Math.cos(a) * (I.r - 0.9), z = I.z + Math.sin(a) * (I.r - 0.9);
      const st = NH.Parts.star(0.16, NH.Parts.clay('#ff9a6a', { roughness: 0.7 }), 0.04);
      st.position.set(x, this.getGroundHeight(x, z) + 0.05, z);
      st.rotation.x = -Math.PI / 2; st.rotation.z = Math.random() * 6;
      this.scene.add(st);
    }
  },

  _palm(){
    const g = new THREE.Group();
    const bark = NH.Parts.clay('#9a7442', { roughness: 0.9 });
    const leaf = NH.Parts.clay('#4fbf7d', { roughness: 0.75 });
    const leaf2 = NH.Parts.clay('#3f9b62', { roughness: 0.8 });
    let prev = g;
    for (let i = 0; i < 5; i++){
      const seg = new THREE.Group();
      seg.position.set(i === 0 ? 0 : 0.05, i === 0 ? 0 : 0.62, 0);
      const trunk = NH.Parts.cyl(0.11 - i * 0.01, 0.13 - i * 0.01, 0.66, bark, 7);
      trunk.position.y = 0.33;
      seg.add(trunk);
      seg.rotation.z = -0.06;
      prev.add(seg);
      prev = seg;
    }
    for (let i = 0; i < 7; i++){
      const a = (i / 7) * Math.PI * 2;
      const dir = new THREE.Group();
      dir.position.y = 3.1;
      dir.rotation.y = a;
      const blade = NH.Parts.box(1.5, 0.07, 0.42, i % 2 ? leaf : leaf2);
      blade.position.set(0.75, 0, 0);
      blade.rotation.z = -0.25;
      blade.scale.z = 1;
      dir.add(blade);
      const tip = NH.Parts.cone(0.14, 0.5, leaf, 4);
      tip.position.set(1.5, -0.12, 0);
      tip.rotation.z = Math.PI / 2 + 0.4;
      dir.add(tip);
      g.add(dir);
    }
    const coco = NH.Parts.sph(0.16, NH.Parts.clay('#6b4620', { roughness: 0.85 }), 8);
    coco.position.y = 3.0; g.add(coco);
    return g;
  },

  /* 마을 외곽 평지(밀밭·빵집) 예약 구역인지 */
  inFarmArea(x, z, pad){
    const p = pad == null ? 2.2 : pad;
    const W = this.farm.wheat, B = this.farm.bakery;
    if (Math.abs(x - W.x) < W.w / 2 + p && Math.abs(z - W.z) < W.d / 2 + p) return true;
    if (Math.hypot(x - B.x, z - B.z) < 4.2 + p) return true;
    /* 6-2차: 공장·오두막·창고·무역선 부두 예약 구역 */
    for (const k in this.factoryPos){
      const f = this.factoryPos[k];
      if (Math.hypot(x - f.x, z - f.z) < 3.4 + p) return true;
    }
    for (const k in this.hutPos){
      const h = this.hutPos[k];
      if (Math.hypot(x - h.x, z - h.z) < 2.9 + p) return true;
    }
    if (Math.hypot(x - this.barnPos.x, z - this.barnPos.z) < 3.0 + p) return true;
    /* 9-1차: 5대 거점 건물·광장·거점 길 예약 구역 */
    if (Math.hypot(x, z) < this.plazaR + 1.2 + p) return true;
    if (this.hubs){
      for (const k in this.hubs){
        const h = this.hubs[k];
        if (Math.hypot(x - h.x, z - h.z) < 4.6 + p) return true;
      }
    }
    return false;
  },

  /* 계단(경사로) + 앞뒤 진입로 여유 2.5m — 이 구역엔 자원/장식/몹 스폰 금지 */
  isInStairZone(x, z){
    /* 9-2차: 단차 계단 대신 관문 통로를 스폰·장식 금지 구역으로 쓴다 */
    return this.inGate(x, z, 2.4) > 0;
  },

  /* 두 지점이 단차로 갈릴 때, 계단(경사로)을 경유하는 웨이포인트 반환 (8차 일꾼 경로용) */
  stairRoute(x1, z1, x2, z2, y1, y2){
    const gy1 = y1 == null ? this.getGroundHeight(x1, z1) : y1;
    const gy2 = y2 == null ? this.getGroundHeight(x2, z2) : y2;
    if (Math.abs(gy2 - gy1) <= 0.35) return null;
    const zLo = Math.min(z1, z2), zHi = Math.max(z1, z2);
    const between = this.tiers.filter(e => e.z > zLo && e.z < zHi);
    if (!between.length) return null;
    const out = [];
    let cx = x1;
    for (const e of between){
      let best = null, bd = 1e9;
      for (const r of e.ramps){
        const mid = (r[0] + r[1]) / 2;
        const d = Math.abs(mid - cx);
        if (d < bd){ bd = d; best = r; }
      }
      if (!best) return null;
      const mid = (best[0] + best[1]) / 2;
      const dir = z2 < z1 ? -1 : 1;
      out.push({ x: mid, z: e.z - dir * 3.0 });
      out.push({ x: mid, z: e.z + dir * 3.0 });
      cx = mid;
    }
    return out;
  },
  /* 나무·바위·풀·몹 등 필드 오브젝트 스폰 금지 판정 */
  spawnBlocked(x, z){
    return this.inFarmArea(x, z) || this.isInStairZone(x, z);
  },

  /* 9-12차: 건물·부지·광장·데크 주변 클리어런스 — 풀·소품이 바닥을 뚫지 않게 */
  propClear(x, z){
    const P = 0.6;
    if (Math.hypot(x, z) < this.plazaR + 0.7) return true;
    for (const k in this.hubs){
      const h = this.hubs[k];
      if (Math.hypot(x - h.x, z - h.z) < 4.4 + P) return true;
    }
    for (const k in this.factoryPos){
      const f = this.factoryPos[k];
      if (Math.hypot(x - f.x, z - f.z) < (f.r || 2.2) + 1.4 + P) return true;
    }
    for (const k in this.hutPos){
      const f = this.hutPos[k];
      if (Math.hypot(x - f.x, z - f.z) < (f.r || 2.0) + 1.2 + P) return true;
    }
    if (this.barnPos && Math.hypot(x - this.barnPos.x, z - this.barnPos.z) < 4.0 + P) return true;
    if (this.shipPos && Math.hypot(x - this.shipPos.deck.x, z - this.shipPos.deck.z) < 3.4 + P) return true;
    return false;
  },

  /* 시드 난수 (배치를 매번 같게) */
  _rng(seed){
    let a = seed >>> 0;
    return function(){
      a += 0x6D2B79F5;
      a = Math.imul(a ^ (a >>> 15), 1 | a);
      a = (a ^ (a >>> 7)) | 61;
      a = a ^ (a >>> 14);
      return ((a >>> 0) % 100000) / 100000;
    };
  },

  /* 길(스포크·순환로·구역 안길·거점 길)에서 pad 안쪽인지 */
  nearRoad(x, z, pad){
    const p = pad == null ? 3.0 : pad;
    const L = this.roadLines;
    if (!L) return false;
    for (let li = 0; li < L.length; li++){
      const pts = L[li];
      for (let i = 0; i < pts.length - 1; i++){
        const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
        let t = L2 > 1e-6 ? ((x - ax) * vx + (z - az) * vz) / L2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = ax + vx * t, qz = az + vz * t;
        if (Math.hypot(x - qx, z - qz) < p) return true;
      }
    }
    return false;
  },

  /* 구역 안길 웨이포인트 (관문 → 캠프 옆 → 보스 제단) */
  zoneRoadPoints(zi){
    const b = this.zoneBasis(zi);
    const pts = [[zi.gate.x, zi.gate.z]];
    const camps = NH_DATA.CAMPS[zi.id] || [];
    for (let i = 0; i < camps.length; i++){
      const c = camps[i];
      const sgn = (i % 2 ? 1 : -1) * 3.4;
      pts.push([c.x + b.vx * sgn, c.z + b.vz * sgn]);
    }
    pts.push([zi.boss.x, zi.boss.z]);
    return pts;
  },

  /* 구역 안길(관문→캠프→보스)에서 벗어난 거리인지 — 길 위 장식/자원 금지용 */
  onZoneRoad(zi, x, z, pad){
    const pts = this.zoneRoadPoints(zi);
    const p = pad == null ? 2.6 : pad;
    for (let i = 0; i < pts.length - 1; i++){
      const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
      const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
      let t = L2 > 1e-6 ? ((x - ax) * vx + (z - az) * vz) / L2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + vx * t, qz = az + vz * t;
      if (Math.hypot(x - qx, z - qz) < p) return true;
    }
    return false;
  },

  /* 구역 안 랜덤 지점 (관문 통로·캠프·보스 제단·안길·경계 절벽 회피) */
  _zoneSpot(zi, rand, rMin, rMax, pad){
    const p = pad == null ? 2.4 : pad;
    for (let tries = 0; tries < 18; tries++){
      const a = rand() * Math.PI * 2;
      const rr = (rMin + rand() * (rMax - rMin)) * zi.r;
      const x = zi.cx + Math.sin(a) * rr, z = zi.cz + Math.cos(a) * rr;
      if (Math.hypot(x - zi.gate.x, z - zi.gate.z) < 7 + p) continue;
      if (Math.hypot(x - zi.boss.x, z - zi.boss.z) < 7 + p) continue;
      if (this.nearRoad(x, z, 3.0)) continue;
      if (this.blockedAt(x, z, p)) continue;
      if (this.spawnBlocked(x, z)) continue;
      if (this.getGroundHeight(x, z) < this.beach.waterY + 0.3) continue;
      return { x, z };
    }
    return null;
  },

  /* 수정 군락 (구역 3·6) */
  _crystalCluster(color){
    const g = new THREE.Group();
    const mat = NH.Parts.clay(color, { emissive: color, emissiveIntensity: 0.22, roughness: 0.42, metalness: 0.08 });
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++){
      const h = 0.5 + Math.random() * 1.1;
      const c = NH.Parts.cone(0.16 + Math.random() * 0.14, h, mat, 5);
      c.position.set((Math.random() - 0.5) * 0.9, h / 2, (Math.random() - 0.5) * 0.9);
      c.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 3, (Math.random() - 0.5) * 0.5);
      g.add(c);
    }
    const glow = NH.Parts.glowSprite(color, 2.2, 0.32);
    glow.position.y = 0.7; g.add(glow);
    return g;
  },

  /* 얼음 조각 (구역 5) */
  _iceShards(){
    const g = new THREE.Group();
    const mat = NH.Parts.clay('#E4F7FB', { emissive: '#CDEFF7', emissiveIntensity: 0.18, roughness: 0.34, metalness: 0.05, transparent: true, opacity: 0.9 });
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++){
      const h = 0.7 + Math.random() * 1.0;
      const c = NH.Parts.cone(0.2 + Math.random() * 0.16, h, mat, 4);
      c.position.set((Math.random() - 0.5) * 1.1, h / 2, (Math.random() - 0.5) * 1.1);
      c.rotation.set((Math.random() - 0.5) * 0.35, Math.random() * 3, (Math.random() - 0.5) * 0.35);
      g.add(c);
    }
    return g;
  },

  /* 별빛 문양 (구역 6) */
  _runeRing(color){
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: color || '#FFD166', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const r1 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.12, 32), mat);
    r1.rotation.x = -Math.PI / 2; r1.position.y = 0.06; g.add(r1);
    for (let i = 0; i < 4; i++){
      const st = NH.Parts.star(0.2, NH.Parts.clay(color || '#FFD166', { emissive: color || '#FFD166', emissiveIntensity: 0.35, roughness: 0.4 }), 0.04);
      const a = (i / 4) * Math.PI * 2;
      st.position.set(Math.cos(a) * 1.25, 0.1, Math.sin(a) * 1.25);
      st.rotation.x = -Math.PI / 2;
      g.add(st);
    }
    g.userData = { ring: r1 };
    return g;
  },

  _decor(){
    const rand = this._rng(92731);
    const G = (x, z) => this.getGroundHeight(x, z);
    const SPEC = {
      1: [ { k:'mushroom', n:12 }, { k:'rock', n:5 }, { k:'tree', n:2 }, { k:'lantern', n:1 } ],
      2: [ { k:'gravestone', n:6 }, { k:'lantern', n:3 }, { k:'mushroom', n:10 }, { k:'rock', n:6 } ],
      3: [ { k:'crystal', n:9, color:'#7FD4FF' }, { k:'pillar', n:6 }, { k:'rock', n:7 } ],
      4: [ { k:'lava', n:5 }, { k:'rock', n:10 }, { k:'pillar', n:3, color:'#5b4a48' } ],
      5: [ { k:'ice', n:11 }, { k:'rock', n:6 }, { k:'mushroom', n:3 } ],
      6: [ { k:'crystal', n:6, color:'#FFD166' }, { k:'pillar', n:6, color:'#3a2f55' }, { k:'rune', n:6 }, { k:'rock', n:4 } ]
    };
    for (const zi of NH_DATA.ZONES){
      const list = SPEC[zi.id] || [];
      for (const it of list){
        for (let i = 0; i < it.n; i++){
          const p = this._zoneSpot(zi, rand, 0.2, 0.93, 2.6);
          if (!p) continue;
          const { x, z } = p;
          if (it.k === 'mushroom'){
            /* 9-9차: 커진 나무·주인공 비율에 맞춰 수풀/버섯 스케일 상향 */
            const m = NH.Props.mushroom(0.85 + rand() * 0.85);
            m.position.set(x, G(x, z), z); m.rotation.y = rand() * 6;
            this.scene.add(m);
          } else if (it.k === 'rock'){
            const r = NH.Props.rock(0.62 + rand() * 0.85);
            r.position.set(x, G(x, z), z); r.rotation.y = rand() * 6;
            this.scene.add(r);
            this.obstacles.push({ type: 'circle', x, z, r: 0.6 });
          } else if (it.k === 'lantern'){
            const l = NH.Props.lantern();
            l.scale.setScalar(1.25);
            l.position.set(x, G(x, z), z);
            this.scene.add(l);
            /* 11차 C: 가로등은 얇은 장식 — 통과 가능 */
          } else if (it.k === 'gravestone'){
            const gs = NH.Props.gravestone();
            gs.position.set(x, G(x, z), z); gs.rotation.y = rand() * 0.9 - 0.45;
            gs.scale.setScalar(1.05 + rand() * 0.6);
            this.scene.add(gs);
          } else if (it.k === 'pillar'){
            const pl = NH.Props.pillar();
            pl.position.set(x, G(x, z), z); pl.rotation.y = rand() * 0.6 - 0.3;
            pl.scale.setScalar(0.8 + rand() * 0.5);
            if (it.color) pl.traverse(o => { if (o.isMesh && o.material && o.material.color) o.material.color.lerp(new THREE.Color(it.color), 0.3); });
            this.scene.add(pl);
            this.obstacles.push({ type: 'circle', x, z, r: 0.6 });
          } else if (it.k === 'crystal'){
            const c = this._crystalCluster(it.color || '#7FD4FF');
            c.position.set(x, G(x, z), z); c.rotation.y = rand() * 6;
            this.scene.add(c);
            /* 11차 C: 수정 군락 장식은 통과 가능 */
          } else if (it.k === 'lava'){
            const lp = NH.Props.lavaPool(1.5 + rand() * 1.4);
            lp.position.set(x, G(x, z), z);
            this.scene.add(lp);
            this.hazards.push({ type: 'lava', x, z, r: 1.7, mesh: lp });
          } else if (it.k === 'ice'){
            const ice = this._iceShards();
            ice.position.set(x, G(x, z), z); ice.rotation.y = rand() * 6;
            this.scene.add(ice);
            /* 11차 C: 얼음 조각 장식은 통과 가능 */
          } else if (it.k === 'rune'){
            const rn = this._runeRing('#FFD166');
            rn.position.set(x, G(x, z) + 0.02, z);
            this.scene.add(rn);
            this.runeRings = this.runeRings || [];
            this.runeRings.push(rn);
          }
        }
      }
    }
    /* 마을 밖 들판 소품 */
    for (let i = 0; i < 16; i++){
      const a = rand() * Math.PI * 2, rr = 24 + rand() * 14;
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
      if (this.getGroundHeight(x, z) < this.beach.waterY + 0.3) continue;
      if (this.blockedAt(x, z, 2.4)) continue;
      if (this.nearRoad(x, z, 3.6)) continue;
      const r = NH.Props.rock(0.55 + rand() * 0.7);
      r.position.set(x, G(x, z), z); r.rotation.y = rand() * 6;
      this.scene.add(r);
    }
  },

  /* 맵 외곽 자연 울타리 — 보이지 않는 벽 대신 큰 나무·바위가 길을 막는다 */
  _boundary(){
    const b = this.bounds;
    const step = 13.0;
    const rand = this._rng(5521);
    const add = (x, z, kind) => {
      if (x < this.getCoastlineX(z) + 3) return;
      if (this.blockedAt(x, z, 1.9)) return;
      if (this.zoneAt(x, z) > 0) return;
      const n = this.addNode(kind, x, z, Math.floor(rand() * 3));
      if (n){
        /* ?v=26: 외곽 울타리 나무도 같은 기준 높이 (그림자만 생략) */
        this.fitTreeHeight(n.group, 1 + (rand() - 0.5) * TREE_JITTER);
        n.scaleK = n.group.scale.x;
        n.group.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = false; });
      }
    };
    for (let z = b.minZ + 4; z <= b.maxZ - 4; z += step){
      add(b.maxX - 2.4, z, rand() < 0.55 ? 'pine' : 'rock');
    }
    for (let x = this.getCoastlineX(b.maxZ) + 8; x <= b.maxX - 4; x += step){
      add(x, b.maxZ - 2.6, rand() < 0.5 ? 'tree' : 'rock');
    }
    for (let x = this.getCoastlineX(b.minZ) + 8; x <= b.maxX - 4; x += step){
      add(x, b.minZ + 2.8, rand() < 0.5 ? 'pine' : 'apple');
    }
  },

  _camp(){
    const R = this.plazaR;
    /* 9-12차: 어색한 원형 링 경계 제거 — 바닥은 흙・모래 패치로 자연스럽게 번지고,
       초원과 맞닿는 부분은 불규칙한 알파 테두리로 이어지게 한다. */

    /* 11차 H(?v=39): 광장 한가운데 모닥불이 스폰 동선을 막던 문제 → 마을 동쪽 캠프 자리로 이동 */
    const fire = NH.Props.campfire();
    fire.position.set(17.8, 0, 10.2);
    fire.scale.setScalar((NH_DATA.BODY && NH_DATA.BODY.campfire) || 1.16);
    this.scene.add(fire);
    this.campItems.fire = fire;
    this.obstacles.push({ type: 'circle', x: 17.8, z: 10.2, r: 1.32 });

    const totem = NH.Props.totem();
    totem.position.set(16.2, 0, 12.6); totem.scale.setScalar(1.16);
    this.scene.add(totem);
    this.campItems.totem = totem;
    this.obstacles.push({ type: 'circle', x: 16.2, z: 12.6, r: 0.45 });

    /* 등불은 거점 길(5개 출구) 사이에만 세운다 */
    const lanternA = [-1.800, -0.672, 0.672, 1.800, 2.699, 3.584];
    for (let i = 0; i < lanternA.length; i++){
      const a = lanternA[i];
      const l = NH.Props.lantern();
      l.position.set(Math.sin(a) * 6.15, 0, Math.cos(a) * 6.15);
      l.scale.setScalar(1.22);
      l.rotation.y = -a - Math.PI / 2;
      this.scene.add(l);
      if (i === 0) this.campItems.lantern = l;
    }

    /* 돌 광장 — 크림・모래 톤 불규칙 패치 (칼로 자른 원 금지) */
    const fc = document.createElement('canvas'); fc.width = fc.height = 512;
    const fx = fc.getContext('2d');
    fx.fillStyle = '#8f8b82'; fx.beginPath(); fx.arc(256, 256, 256, 0, Math.PI * 2); fx.fill();
    for (let r = 1; r <= 7; r++){
      fx.strokeStyle = 'rgba(255,255,255,' + (0.05 + r * 0.022) + ')'; fx.lineWidth = 4;
      fx.beginPath(); fx.arc(256, 256, r * 34, 0, Math.PI * 2); fx.stroke();
    }
    for (let a = 0; a < 32; a++){
      fx.save(); fx.translate(256, 256); fx.rotate(a / 32 * Math.PI * 2);
      fx.strokeStyle = 'rgba(120,112,100,0.28)'; fx.lineWidth = 3;
      fx.beginPath(); fx.moveTo(50, 0); fx.lineTo(250, 0); fx.stroke(); fx.restore();
    }
    for (let i = 0; i < 240; i++){
      const a = Math.random() * Math.PI * 2, rr = Math.random() * 248;
      fx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.07) + ')';
      fx.beginPath(); fx.arc(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr, 1 + Math.random() * 4, 0, Math.PI * 2); fx.fill();
    }

    /* 패치 텍스처: 중심 돌바닥 → 불규칙 흙 번짐 → 알파 0 (초원과 연결)
       9-13차: 광장을 상점·대장간·포탈 아래까지 넓히고, 톤은 어스 토프/웜 스톤 그레이로 차분하게 */
    const pc = document.createElement('canvas'); pc.width = pc.height = 512;
    const px = pc.getContext('2d');
    const rnd = this._rng(9128);
    const blobR = (a) => 196 + Math.sin(a * 3.1) * 13 + Math.sin(a * 7.7 + 1.4) * 9 + (rnd() - 0.5) * 18;
    /* 1) 돌바닥 덩이 — 9-12차: 동심원 무늬 대신 불규칙 한 돌(플래그스톤) */
    px.save();
    px.beginPath();
    for (let i = 0; i <= 96; i++){
      const a = (i / 96) * Math.PI * 2;
      const r = blobR(a);
      const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
      if (i === 0) px.moveTo(x, y); else px.lineTo(x, y);
    }
    px.closePath();
    px.clip();
    px.fillStyle = '#968B7E';
    px.fillRect(0, 0, 512, 512);
    /* 가로질러 울퉁불퉁한 판석 조각 — 9-13차: 어스 토프/웜 스톤 그레이 + 줄눈 #6E655B */
    for (let i = 0; i < 460; i++){
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 210;
      const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
      const w = 15 + rnd() * 28, h = 11 + rnd() * 21;
      const rot = rnd() * Math.PI;
      const tone = ['#8E8478', '#9A8F82', '#9E9385', '#948A7C', '#A2988A', '#8A8073'][Math.floor(rnd() * 6)];
      px.save(); px.translate(x, y); px.rotate(rot);
      px.fillStyle = tone;
      px.beginPath();
      px.moveTo(-w / 2, -h / 2); px.quadraticCurveTo(0, -h / 2 - 2, w / 2, -h / 2 + 1);
      px.quadraticCurveTo(w / 2 + 2, 0, w / 2 - 1, h / 2);
      px.quadraticCurveTo(0, h / 2 + 2, -w / 2 + 1, h / 2);
      px.quadraticCurveTo(-w / 2 - 2, 0, -w / 2, -h / 2);
      px.closePath(); px.fill();
      px.strokeStyle = 'rgba(110,101,91,0.55)'; px.lineWidth = 1.9; px.stroke();
      px.restore();
    }
    px.restore();
    /* 2) 돌바닥 → 흙・모래 톤 번짐 (패치 알갱이) */
    for (let i = 0; i < 320; i++){
      const a = rnd() * Math.PI * 2;
      const r = 186 + Math.pow(rnd(), 0.7) * 70;
      const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
      const rr = 6 + rnd() * 22;
      px.fillStyle = 'rgba(176,156,128,' + (0.12 + rnd() * 0.18) + ')';
      px.beginPath(); px.arc(x, y, rr, 0, Math.PI * 2); px.fill();
    }
    /* 3) 바깥으로 튀는 흙 얼룩 — 원형 경계를 지운다 (작고 은은하게) */
    for (let i = 0; i < 170; i++){
      const a = rnd() * Math.PI * 2;
      const r = 212 + Math.pow(rnd(), 1.3) * 50;
      const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
      const rr = 4 + rnd() * 12;
      px.fillStyle = 'rgba(170,148,116,' + (0.05 + rnd() * 0.11) + ')';
      px.beginPath(); px.arc(x, y, rr, 0, Math.PI * 2); px.fill();
    }
    const ftex = new THREE.CanvasTexture(pc);
    if ('encoding' in ftex) ftex.encoding = THREE.sRGBEncoding;
    ftex.anisotropy = 4;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(R * 2.72, R * 2.72),
      new THREE.MeshStandardMaterial({ map: ftex, transparent: true, roughness: 0.98, metalness: 0.0, depthWrite: false })
    );
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.098; floor.receiveShadow = false;
    floor.renderOrder = 4;
    this.scene.add(floor);
    this.campItems.floor = floor;
    /* 광장 바깥 살짝 솟은 디딤돌・흙 패치 — 길과 초원 사이를 잇는다 */
    const apron = [];
    for (let i = 0; i < 46; i++){
      const a = rnd() * Math.PI * 2;
      const r = R * (1.0 + rnd() * 0.55);
      const ax = Math.cos(a) * r, az = Math.sin(a) * r;
      if (this.nearRoad && this.nearRoad(ax, az, 1.1)) continue;
      apron.push([ax, az, rnd() * 3, 0.5 + rnd() * 0.9]);
    }
    if (apron.length){
      const st = NH.Props.steppingStones(apron);
      st.position.y = 0.045;
      st.material.color = new THREE.Color('#B7A38A');
      this.scene.add(st);
      this.campItems.apron = st;
    }
    /* 9-12차: 광장 가장자리에 끼어든 작은 흙・모래 패치 — 원형 윤곽을 끊는다 */
    const patchGeo = new THREE.CircleGeometry(1, 12);
    const patchMatA = new THREE.MeshBasicMaterial({ color: '#C8A87C', transparent: true, opacity: 0.6, depthWrite: false });
    const patchMatB = new THREE.MeshBasicMaterial({ color: '#D8BE95', transparent: true, opacity: 0.5, depthWrite: false });
    for (let i = 0; i < 22; i++){
      const a = rnd() * Math.PI * 2;
      const rr = R * (1.02 + rnd() * 0.55);
      const px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
      if (this.nearRoad(px, pz, 1.6)) continue;
      const m = new THREE.Mesh(patchGeo, rnd() > 0.5 ? patchMatA : patchMatB);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rnd() * 6.28;
      m.scale.set(0.7 + rnd() * 1.5, 0.55 + rnd() * 1.1, 1);
      m.position.set(px, this.getGroundHeight(px, pz) + 0.052, pz);
      m.renderOrder = 1;
      this.scene.add(m);
    }

    /* 마을 경계석 + 입구 횃불 — 5대 거점 길 + 북쪽 포털 출구 */
    const borderGaps = [Math.PI, -2.257, -1.344, 0, 1.344, 2.257];
    for (const zi of NH_DATA.ZONES) borderGaps.push(Math.PI / 2 - this.gateAngle(zi));
    /* 9-13차: 경계석은 건물 밖 마을 외곽으로 (광장 확장) */
    const border = NH.Props.campBorder(this.plazaR + 2.4, borderGaps, { northWide: true });
    this.scene.add(border);
    this.campItems.border = border;

    /* 마당 소품 */
    const woodpile = NH.Props.woodpile();
    woodpile.position.set(5.9, 0, -2.1); woodpile.rotation.y = -0.6;
    woodpile.scale.setScalar(1.4);
    this.scene.add(woodpile);
    this.obstacles.push({ type: 'circle', x: 5.9, z: -2.1, r: 0.5 });

    const cr = NH.Props.crate(0.56); cr.position.set(6.1, 0, -0.9); cr.rotation.y = 0.4; this.scene.add(cr);
    const cr2 = NH.Props.crate(0.42); cr2.position.set(5.8, 0.56, -1.0); cr2.rotation.y = -0.2; this.scene.add(cr2);
    const br = NH.Props.barrel(); br.position.set(6.4, 0, 0.1); br.scale.setScalar(1.4); this.scene.add(br);
    this.obstacles.push({ type: 'circle', x: 6.1, z: -0.9, r: 0.72 });

    /* 마당 가장자리 바위 — 9-12차: 같은 반경의 원형 배치 대신 길을 피해 드문드문 */
    const rockAngles = [2.95, 3.42, -2.85, -2.28, 0.62, 1.34, -0.72];
    for (let i = 0; i < rockAngles.length; i++){
      const a = rockAngles[i];
      const rr = 8.4 + (i % 3) * 0.85;
      const rx = Math.sin(a) * rr, rz = Math.cos(a) * rr;
      if (this.nearRoad(rx, rz, 2.2)) continue;
      const rk = NH.Props.rock(0.22 + Math.random() * 0.18);
      rk.position.set(rx, this.getGroundHeight(rx, rz), rz);
      rk.rotation.y = Math.random() * 6;
      this.scene.add(rk);
    }
    const clumps = NH.Props.grassClumps(18, 4, 15, { x: 0, z: 0 });
    this.scene.add(clumps);
  },

  /* ---------- 무리 거점 시각 요소 (전 구역) ---------- */
  _camps(){
    this.campMarks = [];
    for (const zi of NH_DATA.ZONES){
      for (const c of (NH_DATA.CAMPS[zi.id] || [])){
        const g = NH.Props.campLandmark(c.landmark, c.name);
        const y = this.getGroundHeight(c.x, c.z);
        g.position.set(c.x, y, c.z);
        g.rotation.y = Math.random() * 6;
        this.scene.add(g);
        this.campMarks.push(g);
      }
    }
  },

  _barriers(){
    const defs = [];
    for (const zi of NH_DATA.ZONES){
      if (zi.id === 1) continue;                    /* 1구역은 처음부터 열려 있다 */
      const prev = NH_DATA.ZONES[zi.id - 2];
      defs.push({ zi, color: zi.gateColor || zi.color, text: zi.short + ' · ' + prev.name.replace(' 보스', '') + ' 보스 처치 시 개방' });
    }
    for (const d of defs){
      const zi = d.zi;
      const b = this.zoneBasis(zi);
      const rot = Math.atan2(b.ux, b.uz);
      const mesh = NH.Props.barrier(this.gateW, 0, d.color);
      mesh.position.set(zi.gate.x, this.getGroundHeight(zi.gate.x, zi.gate.z), zi.gate.z);
      mesh.rotation.y = rot;
      if (mesh.userData && mesh.userData.mat) mesh.userData.mat.opacity = 0;
      this.scene.add(mesh);
      /* 잠금 안내는 화면을 가리는 라벨 대신, 관문에 가까이 가면 토스트로 알린다 */
      const label = null;
      this.barriers.push({
        zone: zi.id, x: zi.gate.x, z: zi.gate.z, rot,
        nx: b.ux, nz: b.uz, tx: b.vx, tz: b.vz,
        halfW: this.gateW / 2, mesh, locked: true, label,
        text: d.text, warned: false
      });
    }
    /* 1구역 관문은 해금 상태 */
    this.setBarrierOpen(1, true);
  },

  makeLabel(text, color){
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(10,12,28,0.82)';
    const r = 44;
    g.beginPath();
    g.moveTo(r, 6); g.lineTo(1024 - r, 6); g.quadraticCurveTo(1024 - 8, 6, 1024 - 8, r);
    g.lineTo(1024 - 8, 154 - r); g.quadraticCurveTo(1024 - 8, 154, 1024 - r, 154);
    g.lineTo(r, 154); g.quadraticCurveTo(8, 154, 8, 154 - r);
    g.lineTo(8, r); g.quadraticCurveTo(8, 6, r, 6); g.fill();
    g.strokeStyle = color || '#ffd166'; g.lineWidth = 5; g.stroke();
    /* 긴 문구는 라벨 폭에 맞춰 자동 축소 */
    let fs = 58;
    g.font = 'bold ' + fs + 'px Pretendard, sans-serif';
    let tw = g.measureText(text).width;
    while (tw > 940 && fs > 26){ fs -= 4; g.font = 'bold ' + fs + 'px Pretendard, sans-serif'; tw = g.measureText(text).width; }
    g.fillStyle = '#eef1ff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 512, 82);
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(16, 2.5, 1);
    return sp;
  },

  _nodes(){
    const rand = this._rng(44177);
    const put = (kind, x, z, variant) => {
      const n = this.addNode(kind, x, z, variant);
      if (n && (TREE_VOLUME[kind] || (NH_DATA.TREE_LOG && NH_DATA.TREE_LOG[kind]))){
        /* ?v=26: 종류별 볼륨표 대신 실제 높이 기준 통일 (5.7~6.3m) */
        this.fitTreeHeight(n.group, 1 + (rand() - 0.5) * TREE_JITTER);
        n.scaleK = n.group.scale.y;
      }
      return n;
    };
    /* 마을 외곽 기본 자원 — 마을의 특색 나무는 참나무 */
    const village = [ ['oak', 7], ['apple', 2], ['berry', 5], ['rock', 3], ['ore', 2] ];
    for (const kv of village){
      for (let i = 0; i < kv[1]; i++){
        let ok = false;
        for (let tries = 0; tries < 16 && !ok; tries++){
          const a = rand() * Math.PI * 2, rr = 21 + rand() * 12;
          const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
          if (this.getGroundHeight(x, z) < this.beach.waterY + 0.4) continue;
          if (this.inFarmArea(x, z)) continue;
          if (this.nearRoad(x, z, 3.0)) continue;
          if (this.blockedAt(x, z, 1.6)) continue;
          ok = !!put(kv[0], x, z, Math.floor(rand() * 3));
        }
      }
    }
    /* 구역별 자원 — 구역마다 그 구역만의 특색 나무가 자란다 */
    const SPEC = {
      1: [ ['cherry', 9], ['apple', 2], ['berry', 7], ['rock', 4], ['ore', 2] ],
      2: [ ['willow', 9], ['pine', 4], ['berry', 6], ['rock', 5], ['ore', 4] ],
      3: [ ['fossil', 7], ['pine', 3], ['ore', 11], ['rock', 7] ],
      4: [ ['maple', 8], ['ore', 8], ['rock', 11] ],
      5: [ ['frost', 9], ['pine', 3], ['rock', 5], ['ore', 4] ],
      6: [ ['star', 6], ['pine', 4], ['ore', 6], ['rock', 5], ['berry', 3] ]
    };
    for (const zi of NH_DATA.ZONES){
      for (const it of (SPEC[zi.id] || [])){
        for (let i = 0; i < it[1]; i++){
          const p = this._zoneSpot(zi, rand, 0.16, 0.9, 1.9);
          if (!p) continue;
          put(it[0], p.x, p.z, Math.floor(rand() * 3));
        }
      }
    }
  },

  /* ?v=26: 나무 모델의 실제 높이를 목표치(6m±5%)에 맞춰 통일 스케일을 적용한다.
     모델 원본 높이는 scale 1 상태에서 한 번만 재서 캐시한다. */
  fitTreeHeight(group, jitter){
    if (!group) return 1;
    let h0 = group.userData.fitH;
    if (!h0){
      group.scale.setScalar(1);
      const b = new THREE.Box3().setFromObject(group);
      h0 = b.getSize(new THREE.Vector3()).y;
      if (!h0 || !isFinite(h0)) h0 = 1;
      group.userData.fitH = h0;
    }
    const j = (jitter == null || !isFinite(jitter)) ? 1 : jitter;
    const s = (TREE_TARGET_H * j) / h0;
    group.scale.setScalar(s);
    group.userData.fitScale = s;
    return s;
  },

  /* 나무 계열 노드 판정 (9-3차 특색 나무 포함) */
  isTreeKind(kind){
    return kind === 'tree' || kind === 'apple' || kind === 'pine' || kind === 'palm' ||
      !!(NH_DATA.TREE_LOG && NH_DATA.TREE_LOG[kind]);
  },

  addNode(kind, x, z, variant){
    /* 계단·입구·마을 외곽 부지에는 자원을 만들지 않는다 */
    if (this.spawnBlocked(x, z)) return null;
    const group = kind === 'tree' ? NH.Props.tree(variant)
      : kind === 'apple' ? NH.Props.appleTree(variant)
      : kind === 'pine' ? NH.Props.pineTree(variant)
      : kind === 'palm' ? NH.Props.palmTree(variant)
      : kind === 'oak' ? NH.Props.oakTree(variant)
      : kind === 'cherry' ? NH.Props.cherryTree(variant)
      : kind === 'willow' ? NH.Props.willowTree(variant)
      : kind === 'fossil' ? NH.Props.fossilTree(variant)
      : kind === 'maple' ? NH.Props.mapleTree(variant)
      : kind === 'frost' ? NH.Props.frostTree(variant)
      : kind === 'star' ? NH.Props.starTree(variant)
      : kind === 'berry' ? NH.Props.berryBush(variant)
      : kind === 'rock' ? NH.Props.boulder(variant)
      : NH.Props.ore(variant);
    group.position.set(x, this.getGroundHeight(x, z), z);
    group.rotation.y = Math.random() * 6;
    /* ?v=26: 나무는 종류와 무관하게 실제 높이 6m로 통일 (사과나무·소나무·야자수 포함) */
    if (this.isTreeKind(kind)) this.fitTreeHeight(group, 1 + (Math.random() - 0.5) * TREE_JITTER);
    this.scene.add(group);
    const u = group.userData;
    /* 9-7차: 채집 필요 타격 7~8회 (나무 8 · 바위 7 · 광석/베리 7~8) */
    const HITS = {
      tree: 8, apple: 8, pine: 8, palm: 8, oak: 8, cherry: 8, willow: 8,
      fossil: 8, maple: 8, frost: 8, star: 8, berry: 7, rock: 7, ore: 8
    };
    const maxHits = HITS[kind] || u.maxHits || 3;
    const radius = kind === 'ore' || kind === 'rock' ? 0.6 : kind === 'berry' ? 0.42 : (kind === 'star' || kind === 'fossil') ? 0.68 : 0.55;
    const obstacle = { type: 'circle', x, z, r: radius };
    const node = {
      kind, x, z, group, base: u.base, grow: u.grow, fruits: u.fruits || null,
      hitsLeft: maxHits, maxHits, alive: true,
      state: 'READY', growthProgress: 1, regrowTime: 18,
      pulseT: 0, pulseStep: 3, sceneVisible: true, dirty: false,
      radius, obstacle, wobble: 0, flash: 0,
      hitScale: 1, hitScaleTarget: 1,
      apples: kind === 'apple' ? (u.apples || []) : null
    };
    if (kind === 'apple') node.regrowTime = 12;
    else if (kind === 'pine') node.regrowTime = 28;
    else if (kind === 'palm') node.regrowTime = 22;
    else if (kind === 'berry') node.regrowTime = 14;
    else if (kind === 'rock') node.regrowTime = 18;
    else if (kind === 'ore') node.regrowTime = 22;
    /* 9-3차 특색 나무: 클수록 회복이 길다 */
    else if (kind === 'oak') node.regrowTime = 24;
    else if (kind === 'cherry') node.regrowTime = 20;
    else if (kind === 'willow') node.regrowTime = 26;
    else if (kind === 'fossil') node.regrowTime = 30;
    else if (kind === 'maple') node.regrowTime = 24;
    else if (kind === 'frost') node.regrowTime = 30;
    else if (kind === 'star') node.regrowTime = 34;
    this.nodes.push(node);
    this.obstacles.push(obstacle);
    return node;
  },

  _chests(){
    const rand = this._rng(8842);
    const spots = [];
    /* 마을 주변 */
    spots.push([-4.6, -11.4, 'pot'], [4.6, -11.2, 'chest']);
    /* 구역별 2개 — 관문에서 보스로 가는 길목 */
    for (const zi of NH_DATA.ZONES){
      const b = this.zoneBasis(zi);
      const camps = NH_DATA.CAMPS[zi.id] || [];
      for (let i = 0; i < 2; i++){
        const c = camps[Math.min(camps.length - 1, 1 + i * 2)];
        if (!c) continue;
        const side = (i % 2 ? 1 : -1) * (3.4 + rand() * 1.2);
        const x = c.x + b.vx * side + b.ux * 2.2;
        const z = c.z + b.vz * side + b.uz * 2.2;
        spots.push([x, z, i % 2 ? 'chest' : 'pot']);
      }
    }
    for (const s of spots){
      /* 9-4차: 필드 보물상자는 경첩 달린 신형 — 가까이 가면 뚜껑이 열린다 */
      const isChest = s[2] === 'chest';
      const g = isChest ? NH.Props.treasureChest({ scale: (NH_DATA.BODY && NH_DATA.BODY.chest) || 1.55 }) : NH.Props.pot();
      g.position.set(s[0], this.getGroundHeight(s[0], s[1]), s[1]);
      g.rotation.y = Math.random() * 6;
      if (!isChest) g.scale.setScalar(1.3);
      this.scene.add(g);
      this.chests.push({ x: s[0], z: s[1], group: g, hitsLeft: 3, maxHits: 3, alive: true, respawnAt: 0, kind: s[2], wobble: 0, looted: false });
    }
  },

  _teleports(){
    /* 구역 입구 회귀 표식 (장식 + 길 안내) */
    for (const zi of NH_DATA.ZONES){
      const b = this.zoneBasis(zi);
      const x = zi.gate.x - b.ux * 5.6, z = zi.gate.z - b.uz * 5.6;
      const t = NH.Props.teleportCircle();
      t.position.set(x, this.getGroundHeight(x, z) + 0.02, z);
      /* 9-13차: 바닥 원형 표식은 숨기고 이동 판정만 유지 (빠른 이동은 지도·포탈에서) */
      t.visible = false;
      this.scene.add(t);
      this.teleports.push({ x, z, group: t, dwell: 0, cd: 0, zone: zi.id });
    }
  },

  _hazards(){
    const disc = (x, z, r, color, opacity, type) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, this.getGroundHeight(x, z) + 0.05, z);
      this.scene.add(m);
      this.hazards.push({ type, x, z, r, mesh: m });
    };
    /* 2구역: 짙은 안개 장판 (이동 둔화) */
    const z2 = NH_DATA.ZONES[1];
    disc(z2.cx - 8, z2.cz + 8, 4.2, '#63d6c0', 0.22, 'slow');
    disc(z2.cx + 9, z2.cz - 6, 4.5, '#63d6c0', 0.22, 'slow');
    disc(z2.cx + 1, z2.cz + 12, 3.6, '#63d6c0', 0.22, 'slow');
    /* 5구역: 빙판 (이동 둔화) */
    const z5 = NH_DATA.ZONES[4];
    disc(z5.cx - 7, z5.cz - 6, 4.6, '#7FD1EA', 0.3, 'slow');
    disc(z5.cx + 8, z5.cz + 5, 4.2, '#7FD1EA', 0.3, 'slow');
    disc(z5.cx, z5.cz + 14, 3.8, '#7FD1EA', 0.3, 'slow');
    /* 4구역: 용암 웅덩이 (화상) */
    const z4 = NH_DATA.ZONES[3];
    for (const s of [[-9, -6, 2.6], [7, 8, 3.0], [-4, 12, 2.2]]){
      const x = z4.cx + s[0], z = z4.cz + s[1];
      const p = NH.Props.lavaPool(s[2]);
      p.position.set(x, this.getGroundHeight(x, z), z);
      this.scene.add(p);
      this.hazards.push({ type: 'lava', x, z, r: s[2] * 1.15, mesh: p });
    }
    /* 3구역: 수정 가루 (둔화) */
    const z3 = NH_DATA.ZONES[2];
    disc(z3.cx - 12, z3.cz + 4, 3.4, '#BFEFFF', 0.2, 'slow');
  },

  _buildings(){
    /* 9-1차: 5대 거점 배치 — 상점(-11,-9) · 대장간(+11,-9) · 포털 북쪽 */
    /* ?v=42: 대장간·상점을 광장 고리(r≈19.4)로 옮겨 광장 중앙을 바라보게 정렬 */
    const spots = { forge: [18.8, -5.0], warehouse: [-18.8, -5.0], altar: [0, -7.6] };
    const SCALE = { forge: 1.78, warehouse: 1.78, altar: 1.2 };
    const OBSR = { forge: 3.6, warehouse: 3.6, altar: 2.6 };
    for (const id in spots){
      const b = NH.Props.building(id, (NH.Progress && NH.Progress.state && NH.Progress.state.buildings[id]) || 0);
      b.position.set(spots[id][0], this.getGroundHeight(spots[id][0], spots[id][1]), spots[id][1]);
      b.rotation.y = Math.atan2(-spots[id][0], -spots[id][1]);
      b.scale.setScalar(SCALE[id] || 1);
      this.scene.add(b);
      this.buildings[id] = { mesh: b, x: spots[id][0], z: spots[id][1], id, rot: b.rotation.y, scale: SCALE[id] || 1 };
      if (id === 'altar'){
        const a = b.rotation.y;
        for (const s of [-1, 1]){
          this.obstacles.push({ type: 'circle', x: spots[id][0] + Math.cos(a) * s * 1.1, z: spots[id][1] - Math.sin(a) * s * 1.1, r: 0.45 });
        }
      } else {
        this.obstacles.push({ type: 'circle', x: spots[id][0], z: spots[id][1], r: OBSR[id] || 2.75 });
      }
    }
  },

  /* ================= 5차: 마을 제작소·NPC·라벨 앵커 (9-1차: 5대 거점) ================= */
  _town(){
    const bForge = this.buildings.forge, bShop = this.buildings.warehouse;
    const front = (b, d) => ({ x: b.x + Math.sin(b.rot) * d, z: b.z + Math.cos(b.rot) * d });
    const fz = bForge ? front(bForge, 3.3) : { x: 8.5, z: -7.0 };
    const dz = bShop ? front(bShop, 3.4) : { x: -8.4, z: -6.9 };

    /* 오브 변환기 (광장 서쪽 · 거점 길과 겹치지 않게) */
    const conv = NH.Props.converter();
    const convPos = { x: -5.1, z: -1.2 };
    conv.position.set(convPos.x, this.getGroundHeight(convPos.x, convPos.z), convPos.z);
    conv.rotation.y = Math.atan2(convPos.x, convPos.z) + Math.PI;
    this.scene.add(conv);
    this.converter = conv;
    this.obstacles.push({ type: 'circle', x: convPos.x, z: convPos.z, r: 0.7 });

    /* 청사진 건설 부지 (광장 남서 · 밀밭 길 밖) */
    const padPos = { x: -3.4, z: 4.3 };
    this.buildPadMesh = null;
    this.statue = null;
    if (NH.Progress && NH.Progress.state){
      NH.Progress.state.landmarks = NH.Progress.state.landmarks || {};
      if (NH.Progress.state.landmarks.statue) this.spawnStatue();
    }

    /* 상점 진열대(납품소) 타겟 — 상점 앞 */
    const stand = bShop ? front(bShop, 2.4) : { x: -9.1, z: -7.5 };
    const portalPos = this.buildings.altar ? { x: this.buildings.altar.x, z: this.buildings.altar.z } : { x: 0, z: -7.6 };
    this.town = {
      forge: { x: fz.x, z: fz.z, r: 2.4, label: '대장간', color: '#FFB454', y: 3.4 },
      delivery: { x: dz.x, z: dz.z, r: 1.9, label: '상점 · 납품소', color: '#5FF0C6', y: 3.4, stand },
      converter: { x: convPos.x, z: convPos.z, r: 2.0, label: '오브 변환기', color: '#C084FC', y: 2.35 },
      pad: { x: padPos.x, z: padPos.z, r: 1.7, label: '건설 부지', color: '#60A5FA', y: 1.6 },
      portal: { x: portalPos.x, z: portalPos.z, r: 2.2, label: '던전 포털', color: '#A794FF', y: 4.4 }
    };
    /* 납품소 반짝이 링 */
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.35, 1.65, 40),
      new THREE.MeshBasicMaterial({ color: '#5FF0C6', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(dz.x, this.getGroundHeight(dz.x, dz.z) + 0.06, dz.z);
    this.scene.add(ring);
    this.deliveryRing = ring;
    /* 9-1차: 상점 진열대 (보유 자원 3D 진열) */
    if (NH.Town && NH.Town.initShelf) setTimeout(() => NH.Town.initShelf(), 0);

    /* NPC 배치 */
    if (NH.Npc){
      this.npcs = [];
      const gy = (x, z) => this.getGroundHeight(x, z);
      const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
      const addNpc = (npc, pos, lookAt) => {
        /* ?v=41: 표지판·울타리 안에 끼어 서지 않게 스폰 좌표를 빈 자리로 보정 */
        try {
          if (this.blockedAt && this.blockedAt(pos.x, pos.z, 0.55)){
            for (let ring = 1; ring <= 3 && this.blockedAt(pos.x, pos.z, 0.55); ring++){
              for (let i = 0; i < 8; i++){
                const a = (i / 8) * Math.PI * 2;
                const nx = pos.x + Math.cos(a) * 0.75 * ring;
                const nz = pos.z + Math.sin(a) * 0.75 * ring;
                if (!this.blockedAt(nx, nz, 0.55)){ pos = { x: nx, z: nz }; break; }
              }
            }
          }
        } catch (e){}
        npc.group.position.set(pos.x, gy(pos.x, pos.z), pos.z);
        /* 9-4차: 주인공(2.5배) 대비 0.65~0.85 정도의 주민 체급 */
        npc.group.scale.setScalar((NH_DATA.BODY && NH_DATA.BODY.npc) || 1.42);
        npc.group.rotation.y = faceTo(pos, lookAt || { x: 0, z: 0 });
        npc.pos = pos;
        this.scene.add(npc.group);
        this.npcs.push(npc);
      };
      /* 대장장이: 모루 옆 (대장간 완공 후) */
      if ((NH.Progress.state.buildings.forge || 0) > 0) this.spawnSmith();
      /* 상인: 상점 카운터 앞 */
      const merchPos = bShop ? { x: bShop.x + Math.sin(bShop.rot) * 1.7 - Math.cos(bShop.rot) * 1.15,
                                z: bShop.z + Math.cos(bShop.rot) * 1.7 + Math.sin(bShop.rot) * 1.15 } : { x: -9.2, z: -6.4 };
      const merch = NH.Npc.make('merchant');
      addNpc(merch, merchPos, { x: bShop ? bShop.x : -11, z: bShop ? bShop.z : -9 });
      /* 연금술사: 변환기 옆 */
      const alchPos = { x: convPos.x + 1.15, z: convPos.z + 0.85 };
      const alch = NH.Npc.make('alchemist');
      addNpc(alch, alchPos, convPos);
      /* 9-1차: 상주 주민 고양이 9명 — 5대 거점 앞에서 대기·순찰 */
      const residents = [
        { pos: { x: -11.9, z: -4.4 }, seed: 0, opts: { apron: '#3D5A80', hat: '#F2CC8F', tool: 'basket' } },
        { pos: { x: -13.6, z: -3.2 }, seed: 1, opts: { apron: '#E07A5F', tool: 'basket' } },
        { pos: { x: 6.4, z: -5.2 },   seed: 2, opts: { apron: '#E07A5F', hat: '#84A98C' } },
        { pos: { x: 11.2, z: -3.4 },  seed: 3, opts: { apron: '#3D5A80', tool: 'broom' } },
        { pos: { x: -10.6, z: 4.4 },  seed: 1, opts: { apron: '#84A98C', hat: '#F2CC8F', tool: 'basket' } },
        { pos: { x: 10.4, z: 4.9 },   seed: 2, opts: { apron: '#E07A5F', tool: 'basket' } },
        { pos: { x: 14.6, z: 6.0 },   seed: 0, opts: { apron: '#3D5A80', hat: '#F2CC8F', tool: 'broom' } },
        { pos: { x: 2.7, z: 16.6 },   seed: 3, opts: { apron: '#84A98C', hat: '#F2CC8F', tool: 'basket' } },
        { pos: { x: -6.4, z: 9.4 },   seed: 0, opts: { apron: '#E07A5F', tool: 'basket' } }
      ];
      for (const r of residents){
        const v = NH.Npc.make('villager', r.seed, r.opts);
        v.home = { x: r.pos.x, z: r.pos.z };
        v.seed = r.seed * 2.3;
        addNpc(v, r.pos, { x: 0, z: 0 });
      }
    }
  },

  /* ================= 9-1차: 5대 거점 표지판 ================= */
  _hubSigns(){
    const signs = [
      { x: -8.85, z: -11.6, text: '상점 · 교환소', color: '#FFB703' },
      { x: 13.15, z: -11.6, text: '대장장이', color: '#E63946' },
      { x: -12.2, z: 6.5, text: '수거 창고', color: '#CCD5AE' },
      { x: 14.7, z: 6.1, text: '가공 공장', color: '#E09F3E' },
      { x: -2.9, z: 9.0, text: '밀밭', color: '#F2CC8F' }
    ];
    for (const s of signs){
      const g = NH.Props.hubSign(s.text, s.color);
      g.position.set(s.x, this.getGroundHeight(s.x, s.z), s.z);
      g.rotation.y = Math.atan2(-s.x, -s.z);
      this.scene.add(g);
      this.obstacles.push({ type: 'circle', x: s.x, z: s.z, r: 0.45 });
    }
  },

  spawnStatue(){
    if (this.statue) return;
    const st = NH.Props.statue();
    const p = this.town ? this.town.pad : { x: 2.55, z: -4.35 };
    st.position.set(p.x, this.getGroundHeight(p.x, p.z), p.z);
    this.scene.add(st);
    this.statue = st;
    if (this.buildPadMesh) this.buildPadMesh.visible = false;    NH.FX.ring(new THREE.Vector3(p.x, this.getGroundHeight(p.x, p.z) + 0.1, p.z), '#60A5FA', { to: 6, life: 0.9 });
  },

  /* ================= 5차: 물고기 떼 ================= */
  _fish(){
    if (!NH.Props.fishMesh) return;
    const B = this.beach;
    const spots = [
      { z: -3.5, off: -7.0, n: 4 },
      { z: -19, off: -8.2, n: 4 },
      { z: -46, off: -7.6, n: 3 },
      { z: -62, off: -7.2, n: 4 },
      { z: -8, off: -9.4, n: 3, island: true }
    ];
    this.fishZones = [];
    this.fish = [];
    const mkGeo = {};
    for (const s of spots){
      const cx = s.island ? this.island.x + 1.6 : this.getCoastlineX(s.z) + s.off;
      const cz = s.island ? this.island.z + 4.2 : s.z;
      const zone = { x: cx, z: cz, r: 2.4, respawnAt: 0, members: [] };
      for (let i = 0; i < s.n; i++){
        const f = NH.Props.fishMesh(i === 0 && Math.random() < 0.18 ? 'golden' : 'fish');
        f.position.set(cx, B.waterY - 0.18, cz);
        this.scene.add(f);
        const rip = new THREE.Mesh(
          new THREE.RingGeometry(0.16, 0.26, 16),
          new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
        );
        rip.rotation.x = -Math.PI / 2;
        rip.position.set(cx, B.waterY + 0.03, cz);
        this.scene.add(rip);
        f.userData.ripple = rip;
        const rec = { mesh: f, zone, alive: true, phase: Math.random() * Math.PI * 2, r: 0.7 + Math.random() * 1.3, sp: 0.5 + Math.random() * 0.5, jumpT: -1, cd: 0, kind: f.userData.kind };
        f.userData.rec = rec;
        zone.members.push(rec);
        this.fish.push(rec);
      }
      this.fishZones.push(zone);
    }
    this._fishClock = 0;
    this._updateFish = (dt, t) => {
      for (const zone of this.fishZones){
        if (zone.respawnAt > 0 && t >= zone.respawnAt){
          zone.respawnAt = 0;
          for (const m of zone.members){
            m.alive = true; m.mesh.visible = true; m.jumpT = -1;
            m.phase = Math.random() * Math.PI * 2;
            if (m.mesh.userData.ripple) m.mesh.userData.ripple.visible = true;
          }
        }
        for (const m of zone.members){
          if (!m.alive) continue;
          if (m.jumpT >= 0){
            m.jumpT += dt;
            const k = Math.min(1, m.jumpT / 0.55);
            m.mesh.position.y = B.waterY - 0.18 + Math.sin(k * Math.PI) * 1.5;
            m.mesh.rotation.z = Math.sin(k * Math.PI * 2) * 1.2;
            if (m.jumpT > 0.55){
              m.alive = false; m.mesh.visible = false; m.jumpT = -1;
              if (m.mesh.userData.ripple) m.mesh.userData.ripple.visible = false;
              zone.respawnAt = t + 12 + Math.random() * 3;
            }
            continue;
          }
          m.phase += dt * m.sp;
          const px = zone.x + Math.cos(m.phase) * m.r;
          const pz = zone.z + Math.sin(m.phase * 0.9) * m.r * 0.8;
          m.mesh.position.set(px, B.waterY - 0.18 + Math.sin(t * 2 + m.phase) * 0.04, pz);
          m.mesh.rotation.y = Math.atan2(-Math.sin(m.phase), Math.cos(m.phase)) + Math.PI / 2;
          if (m.mesh.userData.tail) m.mesh.userData.tail.rotation.y = Math.sin(t * 12 + m.phase) * 0.4;
          if (m.mesh.userData.fin) m.mesh.userData.fin.rotation.z = Math.sin(t * 10 + m.phase) * 0.3;
          if (Math.random() < dt * 1.2 && NH.FX){
            NH.FX.spawnSparks(new THREE.Vector3(px, B.waterY + 0.02, pz), '#d8f6ff', 1, { speed: 0.6, up: 1.2, life: 0.5, gravity: 2 });
          }
          /* 수면 위 작은 물결 표시 */
          if (m.mesh.userData.ripple){
            m.mesh.userData.ripple.position.set(px, B.waterY + 0.03, pz);
            m.mesh.userData.ripple.material.opacity = 0.16 + Math.sin(t * 3 + m.phase) * 0.07;
          }
        }
      }
    };
  },

  /* ============================================================
   * 9-9차: 구역 버프 신단 · 가속/회복 패드 · 상호작용 거점 발판
   *  - 신단: 45초 버프 + 신단별 쿨타임(바닥 링이 줄어드는 시각화)
   *  - 패드: 밟으면 즉시 발동 → 짧은 재충전 게이지
   *  - 거점 발판: 올라서면 해당 모달/시트가 열린다 (닫은 뒤 이탈해야 재진입)
   * ============================================================ */
  SHRINE_DEFS: [
    { zone: 1, kind: 'atk',  name: '벚꽃의 맹세',   color: '#FF8FB1', icon: '⚔', value: 0.20, dur: 45, cd: 70,  text: '공격력 +20%' },
    { zone: 2, kind: 'move', name: '안갯길 발걸음', color: '#7FE3D0', icon: '💨', value: 0.22, dur: 45, cd: 70,  text: '이동 속도 +22%' },
    { zone: 3, kind: 'crit', name: '수정의 예리함', color: '#8FD4FF', icon: '🎯', value: 0.18, dur: 45, cd: 80,  text: '치명타 +18%' },
    { zone: 4, kind: 'atk',  name: '화염의 격노',   color: '#FF9F1C', icon: '⚔', value: 0.30, dur: 45, cd: 90,  text: '공격력 +30%' },
    { zone: 5, kind: 'move', name: '서리 질주',     color: '#BAE6FD', icon: '💨', value: 0.26, dur: 45, cd: 90,  text: '이동 속도 +26%' },
    { zone: 6, kind: 'drop', name: '별빛의 인도',   color: '#FFD166', icon: '🎁', value: 0.45, dur: 45, cd: 100, text: '드롭률 +45%' },
    { zone: -2, kind: 'crit', name: '모래톱의 노래', color: '#F4D35E', icon: '🎯', value: 0.15, dur: 45, cd: 80, text: '치명타 +15%' }
  ],

  shrines: [],
  pads: [],
  hubPads: [],
  shrineBuff: { atk: { t: 0, max: 1, val: 0 }, move: { t: 0, max: 1, val: 0 }, crit: { t: 0, max: 1, val: 0 }, drop: { t: 0, max: 1, val: 0 } },
  _shrineCache: { atk: 0, move: 0, crit: 0, drop: 0 },

  shrineBonus(){ return this._shrineCache || { atk: 0, move: 0, crit: 0, drop: 0 }; },
  dropChance(){ return (this._shrineCache && this._shrineCache.drop) || 0; },

  /* HUD에 띄울 살아있는 버프 목록 */
  activeBuffs(){
    const out = [];
    for (const k in this.shrineBuff){
      const b = this.shrineBuff[k];
      if (b && b.t > 0 && b.name) out.push({ kind: k, t: b.t, max: b.max, name: b.name, text: b.text || '', color: b.color || '#FFD166', icon: b.icon || '✦' });
    }
    return out;
  },

  /* 버프 잔여시간 · 신단 쿨타임 진행 (던전 안에서도 흐르도록 Hero.update가 호출) */
  tickBuffs(dt){
    const c = this._shrineCache || (this._shrineCache = { atk: 0, move: 0, crit: 0, drop: 0 });
    c.atk = 0; c.move = 0; c.crit = 0; c.drop = 0;
    for (const k in this.shrineBuff){
      const b = this.shrineBuff[k];
      if (!b || b.t <= 0) continue;
      b.t -= dt;
      if (b.t > 0) c[k] = b.val;
      else { b.t = 0; this._buffHudDirty = true; }
    }
    for (let i = 0; i < this.shrines.length; i++){
      const s = this.shrines[i];
      if (s.cd > 0){ s.cd = Math.max(0, s.cd - dt); if (s.cd === 0) this._buffHudDirty = true; }
    }
    return c;
  },

  /* 신단 발동 */
  activateShrine(s){
    if (!s || s.cd > 0) return false;
    const def = s.def;
    const b = this.shrineBuff[def.kind] || (this.shrineBuff[def.kind] = { t: 0, max: 1, val: 0 });
    /* 9-10차: 6단계(포탈·패드·신단 정비) 해금 시 지속시간 +20% */
    const gb = (NH.Nyang910 && NH.Nyang910.gateBonus) ? NH.Nyang910.gateBonus() : 1;
    const dur = def.dur * gb;
    b.t = dur; b.max = dur; b.val = def.value;
    b.name = def.name; b.text = def.text; b.color = def.color; b.icon = def.icon;
    s.cd = def.cd; s.cdMax = def.cd; s.pulse = 1; s.used = (s.used || 0) + 1;
    this._buffHudDirty = true;
    const y = this.getGroundHeight(s.x, s.z);
    const at = new THREE.Vector3(s.x, y + 0.16, s.z);
    /* 11차 F(#12·IMG0874): 신단 3중 중복 알림 제거 — 좌측 45s 알약 1개만 유지 */
    if (NH.FX){
      NH.FX.ring(at, '#C4B5FD', { to: 6.6, life: 0.85, from: 0.8 });
      NH.FX.ring(at, '#EDE9FE', { to: 4.0, life: 0.5, from: 0.5 });
      /* 연보라 소프트 광기둥 (과노출 하향) */
      NH.FX.beam(new THREE.Vector3(s.x, y + 0.05, s.z), '#C4B5FD', { height: 5.2, life: 0.8, r0: 0.42, r1: 1.5, opacity: 0.13 });
      NH.FX.spawnSparks(new THREE.Vector3(s.x, y + 2.3, s.z), '#D8CFFA', 16, { speed: 3.4, up: 4.2, life: 0.8 });
    }
    if (NH.Audio && NH.Audio.shrine) NH.Audio.shrine(def.kind);
    this.shakeEnabled && this.shake(0.1);
    return true;
  },

  /* 가까운 신단 (안내용) */
  nearShrine(range){
    const r = range || 3.4;
    for (const s of this.shrines){
      if (s.zone > 0 && !this.unlockedZone(s.zone)) continue;
      if (Math.hypot(s.x - NH.Hero.pos.x, s.z - NH.Hero.pos.z) < r) return s;
    }
    return null;
  },

  /* ---------- 배치 도우미 ---------- */
  _freeSpot(x, z, r, tries){
    const R = r == null ? 1.6 : r;
    const n = tries == null ? 10 : tries;
    for (let i = 0; i < n; i++){
      const a = i * 2.399963;
      const rad = i === 0 ? 0 : 0.8 + i * 0.55;
      const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
      if (this.blockedAt(px, pz, R)) continue;
      if (this.spawnBlocked(px, pz)) continue;
      if (this.inGate(px, pz, 1.6) > 0) continue;
      if (this.getGroundHeight(px, pz) < this.beach.waterY + 0.35) continue;
      return { x: px, z: pz };
    }
    return { x, z };
  },

  /* ---------- 구역 버프 신단 ---------- */
  _shrines(){
    this.shrines = [];
    for (const def of this.SHRINE_DEFS){
      let spot = null;
      if (def.zone > 0){
        const zi = this.zoneOf(def.zone);
        if (!zi) continue;
        const b = this.zoneBasis(zi);
        /* 안길에서 비켜선 후보들 → 첫 번째 유효 지점 */
        const cands = [[0.0, -0.52], [0.40, -0.40], [-0.40, -0.40], [0.0, 0.52], [0.52, 0.06], [-0.52, 0.06], [0.26, -0.68], [-0.26, -0.68], [0.0, 0.66]];
        for (const [su, sv] of cands){
          const x = zi.cx + b.ux * su * zi.r + b.vx * sv * zi.r;
          const z = zi.cz + b.uz * su * zi.r + b.vz * sv * zi.r;
          if (Math.hypot(x - zi.cx, z - zi.cz) > zi.r - 4.5) continue;
          if (this.inGate(x, z, 3.2) > 0) continue;
          if (this.onZoneRoad(zi, x, z, 4.2)) continue;
          if (this.spawnBlocked(x, z)) continue;
          if (this.getGroundHeight(x, z) < this.beach.waterY + 0.4) continue;
          if (this.blockedAt(x, z, 2.1)) continue;
          /* 나무·바위에 둘러싸여 가려지지 않게 주변 여유 확보 */
          let crowded = false;
          for (const n of this.nodes){
            if (Math.hypot(n.x - x, n.z - z) < 4.6){ crowded = true; break; }
          }
          if (crowded) continue;
          let campNear = false;
          for (const c of (NH_DATA.CAMPS ? (NH_DATA.CAMPS[zi.id] || []) : [])){
            if (Math.hypot(c.x - x, c.z - z) < 7.5){ campNear = true; break; }
          }
          if (campNear) continue;
          spot = { x, z };
          break;
        }
        if (!spot) spot = this._freeSpot(zi.cx + b.vx * zi.r * 0.5, zi.cz + b.vz * zi.r * 0.5, 1.8, 14);
      } else if (def.zone === -2){
        const I = this.island;
        spot = { x: I.x + 1.4, z: I.z + 1.2 };
      }
      if (!spot) continue;
      const g = NH.Props.shrine(def.kind, def.color);
      const gy = this.getGroundHeight(spot.x, spot.z);
      g.position.set(spot.x, gy, spot.z);
      g.scale.setScalar(1.32);
      g.rotation.y = Math.random() * 6.28;
      this.scene.add(g);
      this.obstacles.push({ type: 'circle', x: spot.x, z: spot.z, r: 1.65 });
      this.shrines.push({
        id: 'sh_' + def.zone + '_' + def.kind, zone: def.zone, def, x: spot.x, z: spot.z, y: gy,
        group: g, cd: 0, cdMax: def.cd, pulse: 0, dwell: 0, used: 0, armed: true, spin: Math.random() * 6.28
      });
    }
  },

  /* ?v=41: _makePad(가속·회복 발판 생성기) 완전 삭제 */

  _pads(){
    /* ?v=41: 가속·회복 발판 시스템 완전 삭제 (사용자 지시 #54722·#54663)
       — 시각 메쉬와 좌표 기반 순간 가속/부스트 트리거를 남기지 않는다. */
    this.pads = [];
  },

  /* 던전 라운지 패드 — ?v=41: 발판 삭제로 비활성 (호환용 빈 함수) */
  buildDungeonPads(group){
    return null;
  },

  /* ---------- 5대 거점 + 현상수배 게시판 · 물약 공방 · 훈련장 ---------- */
  _villageInteract(){
    this.hubPads = [];
    const G = (x, z) => this.getGroundHeight(x, z);
    /* 새 상호작용 건물 3종 */
    const yard = NH.Props.trainingYard();
    const yp = this._freeSpot(6.0, 8.6, 2.4, 8);
    yard.position.set(yp.x, G(yp.x, yp.z), yp.z);
    yard.rotation.y = Math.atan2(-yp.x, -yp.z);
    this.scene.add(yard);
    this.trainingYard = yard;
    this.obstacles.push({ type: 'circle', x: yp.x - 0.2, z: yp.z - 0.4, r: 1.5 });

    const board = NH.Props.bountyBoard();
    const bp = this._freeSpot(-14.2, -3.6, 1.8, 8);
    board.position.set(bp.x, G(bp.x, bp.z), bp.z);
    board.rotation.y = Math.atan2(-bp.x, -bp.z) + Math.PI;
    this.scene.add(board);
    this.bountyBoard = board;
    this.obstacles.push({ type: 'circle', x: bp.x, z: bp.z, r: 1.1 });

    const hut = NH.Props.potionHut();
    const hp = this._freeSpot(10.6, -2.4, 2.0, 8);
    hut.position.set(hp.x, G(hp.x, hp.z), hp.z);
    hut.rotation.y = Math.atan2(-hp.x, -hp.z);
    this.scene.add(hut);
    this.potionHut = hut;
    this.obstacles.push({ type: 'circle', x: hp.x, z: hp.z - 0.2, r: 1.3 });

    const bForge = this.buildings.forge, bShop = this.buildings.warehouse;
    const front = (b, d) => ({ x: b.x + Math.sin(b.rot) * d, z: b.z + Math.cos(b.rot) * d });
    const fz = bForge ? front(bForge, 4.6) : { x: 8.5, z: -7.0 };
    const dz = bShop ? front(bShop, 3.4) : { x: -8.4, z: -6.9 };
    const shopV = { x: Math.cos(bShop ? bShop.rot : 0), z: -Math.sin(bShop ? bShop.rot : 0) };
    const townPad = this.town ? this.town.pad : { x: -3.4, z: 4.3 };
    const altar = this.buildings.altar || { x: 0, z: -7.6 };

    const list = [
      { id: 'forge',    action: 'forge',    color: '#FFB454', icon: 'anvil',  label: '대장간 · 제작소',   x: fz.x, z: fz.z },
      { id: 'merchant', action: 'merchant', color: '#5FF0C6', icon: 'coins',  label: '교역소 · 창고',     x: dz.x + shopV.x * 3.1, z: dz.z + shopV.z * 3.1 },
      { id: 'build',    action: 'build',    color: '#60A5FA', icon: 'build',  label: '영지 확장 · 건설',  x: townPad.x - 2.9, z: townPad.z + 1.9 },
      { id: 'train',    action: 'train',    color: '#FFD166', icon: 'sword',  label: '훈련장 · 강화',     x: yp.x, z: yp.z + 3.0 },
      { id: 'pets',     action: 'pets',     color: '#C084FC', icon: 'paw',    label: '펫 제단',           x: altar.x + 3.4, z: altar.z + 2.4 },
      { id: 'bounty',   action: 'bounty',   color: '#FF8A5C', icon: 'scroll', label: '현상수배 게시판',    x: bp.x + 1.9, z: bp.z + 1.1 },
      { id: 'potion',   action: 'potion',   color: '#7CFFB2', icon: 'potion', label: '물약 공방',         twist: true, x: hp.x - 2.0, z: hp.z + 1.6 }
    ];
    for (const it of list){
      /* 발판은 통행을 막지 않는다 — 충돌체를 넣지 않고 시각만 배치 */
      if (it.id === 'pets'){
        /* 던전 포털 자동 프롬프트(반경 1.9)와 겹치지 않게 */
        const dPort = Math.hypot(it.x - (this.town ? this.town.portal.x : 0), it.z - (this.town ? this.town.portal.z : -5.8));
        if (dPort < 2.7){
          const k = 2.7 / Math.max(0.001, dPort);
          it.x = (this.town ? this.town.portal.x : 0) + (it.x - (this.town ? this.town.portal.x : 0)) * k;
          it.z = (this.town ? this.town.portal.z : -5.8) + (it.z - (this.town ? this.town.portal.z : -5.8)) * k;
        }
      }
      const g = NH.Props.hubPad(it.color, it.icon);
      const gy = G(it.x, it.z);
      g.position.set(it.x, gy, it.z);
      g.rotation.y = Math.atan2(-it.x, -it.z);
      /* 9-13차(사용자 피드백): 바닥 발광 발판 메쉬는 숨기고 '건물 접근 상호작용'만 유지 */
      g.visible = false;
      this.scene.add(g);
      this.hubPads.push({
        id: it.id, action: it.action, label: it.label, color: it.color,
        x: it.x, z: it.z, y: gy, r: 1.6, group: g, dwell: 0, armed: true, spin: Math.random() * 6.28
      });
    }
    /* 거점 발판 라벨(작은 3D 표지) — 발판 위 마커로 충분하므로 텍스트 라벨은 두지 않는다 */
  },

  /* ---------- 구역별 바닥 장식 · 사각지대 디테일 ---------- */
  _zoneDetail(){
    const G = (x, z) => this.getGroundHeight(x, z);
    const skipAt = (zi, padR) => (x, z) => {
      if (x < this.getCoastlineX(z) + 0.8) return true;
      if (this.inGate(x, z, 1.4) > 0) return true;
      if (this.onZoneRoad(zi, x, z, padR == null ? 2.4 : padR)) return true;
      if (this.inFarmArea(x, z, 0)) return true;
      if (this.blockedAt(x, z, 0.6)) return true;
      /* 신단·패드 위에는 깔지 않는다 */
      for (const s of this.shrines) if (Math.hypot(s.x - x, s.z - z) < 2.4) return true;
      for (const p of this.pads) if (Math.hypot(p.x - x, p.z - z) < 2.0) return true;
      return false;
    };
    const THEME = {
      1: { petals: 260, petalCol: ['#FFC2D6', '#FFD9E4', '#FFA8C4'], peb: 90, pebCol: ['#C9C4B6', '#B7AE9C', '#D8D2C2'], reeds: 0 },
      2: { petals: 200, petalCol: ['#9BD7A8', '#7CC08C', '#BFE3C4'], peb: 110, pebCol: ['#9AA295', '#868E82', '#B4BCA9'], reeds: 70 },
      3: { petals: 90, petalCol: ['#BFD8E6', '#9FB8C6', '#D6E6EF'], peb: 150, pebCol: ['#8E94A6', '#767C90', '#A8AEC0'], reeds: 0 },
      4: { petals: 90, petalCol: ['#FFB07C', '#E0794F', '#FFD2A8'], peb: 140, pebCol: ['#4A4550', '#3A3542', '#5A5562'], reeds: 0 },
      5: { petals: 300, petalCol: ['#FFFFFF', '#E8F6FF', '#D8ECFA'], peb: 90, pebCol: ['#DCE6EE', '#C2D2DE', '#EFF7FC'], reeds: 0 },
      6: { petals: 160, petalCol: ['#FFD166', '#FFE9A8', '#C9B8FF'], peb: 80, pebCol: ['#4B4260', '#3A3350', '#5C5372'], reeds: 0 }
    };
    for (const zi of NH_DATA.ZONES){
      const th = THEME[zi.id];
      if (!th) continue;
      const skip = skipAt(zi);
      const yFn = (x, z) => G(x, z);
      if (th.petals){
        const pm = NH.Props.petals(th.petals, zi.r * 1.7, { center: { x: zi.cx, z: zi.cz }, colors: th.petalCol, yFn, skip });
        this.scene.add(pm);
      }
      if (th.peb){
        const pb = NH.Props.pebbles(th.peb, zi.r * 1.6, { center: { x: zi.cx, z: zi.cz }, colors: th.pebCol, yFn, skip });
        this.scene.add(pb);
      }
      if (th.reeds){
        /* 수변(늪·연못) 쪽에만 갈대 */
        const z5 = NH_DATA.ZONES[1];
        const spots = [[zi.cx - 18, zi.cz + 14], [zi.cx + 16, zi.cz - 12], [zi.cx + 2, zi.cz + 20]];
        for (const [x, z] of spots){
          const r = NH.Props.reeds(th.reeds, 5.0, { center: { x, z }, yFn, skip });
          this.scene.add(r);
        }
      }
      /* 표지판: 관문 안쪽에 보스 방향 안내판 1개 */
      const b = this.zoneBasis(zi);
      const sx = zi.gate.x + b.ux * 2.4 + b.vx * 4.6;
      const sz = zi.gate.z + b.uz * 2.4 + b.vz * 4.6;
      if (this.inGate(sx, sz, 0) > 0 && !this.blockedAt(sx, sz, 0.9)){
        const sign = new THREE.Group();
        const wood = NH.Parts.clay('#8D5B4C', { roughness: 0.9, map: NH.Parts.tex('bark') });
        const woodD = NH.Parts.clay('#6F4518', { roughness: 0.92 });
        const post = NH.Parts.cyl(0.06, 0.075, 1.5, wood, 6); post.position.y = 0.75; sign.add(post);
        const plank = NH.Parts.box(0.9, 0.26, 0.07, woodD); plank.position.set(0.28, 1.28, 0); plank.rotation.z = -0.08; sign.add(plank);
        const arrow = NH.Parts.cone(0.12, 0.22, NH.Parts.clay(zi.gateColor || '#FFD166', { emissive: zi.gateColor || '#FFD166', emissiveIntensity: 0.5, roughness: 0.5 }), 4);
        arrow.rotation.z = -Math.PI / 2; arrow.position.set(0.74, 1.28, 0); sign.add(arrow);
        sign.position.set(sx, G(sx, sz), sz);
        sign.rotation.y = Math.atan2(zi.boss.x - sx, zi.boss.z - sz);
        this.scene.add(sign);
        /* 11차 C: 이정표 간판은 통과 가능 */
      }
    }
    /* 서쪽 무인도 · 마을 주변 잔디 디테일 */
    const isl = this.island;
    const islPet = NH.Props.petals(90, 9.0, { center: { x: isl.x, z: isl.z }, colors: ['#FFE9A8', '#FFF6D8', '#FFC2D6'], yFn: G, skip: (x, z) => this.getGroundHeight(x, z) < this.beach.waterY + 0.2 });
    this.scene.add(islPet);
    const islPeb = NH.Props.pebbles(70, 9.5, { center: { x: isl.x, z: isl.z }, colors: ['#E4D6BC', '#CFC0A4', '#F2E8D2'], yFn: G, skip: (x, z) => this.getGroundHeight(x, z) < this.beach.waterY + 0.2 });
    this.scene.add(islPeb);
    /* 11차 H(?v=39): 마을 조약돌 산포 폐기 — 벽돌 광장 위 자질구레한 돌·데칼 제거
       (무인도 모래 위 조약돌만 유지) */
  },

  /* ============================================================
   * 9-9차: 필드 밀도 — 길가·빈터 군집(클러스터) + 고양이 발자국 데컬
   *  - 길 중심·관문·패드 주변은 비워 두고, 옆 빈터에 2~4개씩 묶어 배치
   * ============================================================ */
  _fieldDetail(){
    const G = (x, z) => this.getGroundHeight(x, z);
    const rand = this._rng(44771);
    const keepClear = (x, z) => {
      if (this.inGate(x, z, 2.2) > 0) return true;
      if (this.nearRoad(x, z, 2.2)) return true;
      if (this.inFarmArea(x, z, 0.6)) return true;
      if (this.blockedAt(x, z, 1.1)) return true;
      for (const s of this.shrines) if (Math.hypot(s.x - x, s.z - z) < 3.6) return true;
      for (const p of this.pads) if (Math.hypot(p.x - x, p.z - z) < 2.8) return true;
      for (const h of this.hubPads) if (Math.hypot(h.x - x, h.z - z) < 2.8) return true;
      if (this.getGroundHeight(x, z) < this.beach.waterY + 0.35) return true;
      return false;
    };
    /* ---- 구역별 군집 ---- */
    const KINDS = {
      1: ['shrub', 'flower', 'rock'],
      2: ['shrub', 'flower', 'rock', 'mushroom'],
      3: ['rock', 'rock', 'flower'],
      4: ['rock', 'rock', 'shrub'],
      5: ['rock', 'shrub', 'flower'],
      6: ['rock', 'flower', 'shrub']
    };
    for (const zi of NH_DATA.ZONES){
      const kinds = KINDS[zi.id] || ['shrub', 'rock'];
      let placed = 0, tries = 0;
      while (placed < 9 && tries < 90){
        tries++;
        const p = this._zoneSpot(zi, rand, 0.22, 0.9, 2.6);
        if (!p) continue;
        if (keepClear(p.x, p.z)) continue;
        if (this.onZoneRoad(zi, p.x, p.z, 3.0)) continue;
        const n = 2 + Math.floor(rand() * 3);
        for (let i = 0; i < n; i++){
          const a = rand() * Math.PI * 2, r = 0.5 + rand() * 1.5;
          const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
          if (keepClear(x, z)) continue;
          const kind = kinds[Math.floor(rand() * kinds.length)];
          let g = null;
          if (kind === 'shrub') g = NH.Props.shrub(Math.floor(rand() * 3));
          else if (kind === 'flower') g = NH.Props.flowerCluster(Math.floor(rand() * 4));
          else if (kind === 'mushroom') g = NH.Props.mushroom(0.9 + rand() * 0.7);
          else g = NH.Props.rock(0.62 + rand() * 0.5);
          if (!g) continue;
          g.position.set(x, G(x, z), z);
          g.rotation.y = rand() * 6;
          /* 11차 C: 잔디 장식은 주인공(1.57) 대비 큼직하게, 바위만 충돌 유지 */
          if (kind === 'shrub') g.scale.setScalar(1.24 + rand() * 0.22);
          else if (kind === 'rock') g.scale.setScalar(1.5 + rand() * 0.4);
          else g.scale.setScalar(1.22 + rand() * 0.3);
          this.scene.add(g);
          if (kind === 'rock') this.obstacles.push({ type: 'circle', x, z, r: 0.8 });
        }
        placed++;
      }
    }
    /* ---- 마을 밖 들판 · 해변 군집 ---- */
    for (let i = 0; i < 14; i++){
      const a = rand() * Math.PI * 2, rr = 22 + rand() * 16;
      const cx = Math.sin(a) * rr, cz = Math.cos(a) * rr;
      if (keepClear(cx, cz)) continue;
      const n = 2 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++){
        const x = cx + (rand() - 0.5) * 3.0, z = cz + (rand() - 0.5) * 3.0;
        if (keepClear(x, z)) continue;
        const g = rand() < 0.5 ? NH.Props.shrub(Math.floor(rand() * 3)) : NH.Props.rock(0.5 + rand() * 0.55);
        if (!g) continue;
        g.position.set(x, G(x, z), z); g.rotation.y = rand() * 6;
        g.scale.setScalar(1.1 + rand() * 0.3);
        this.scene.add(g);
      }
    }
    /* ---- 고양이 발자국 데컬 (육구 + 젤리 3개) ---- */
    const pawTex = (main, pads) => {
      if (!this._pawTex) this._pawTex = {};
      const key = main + pads;
      if (this._pawTex[key]) return this._pawTex[key];
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 128, 128);
      g.fillStyle = main;
      g.beginPath(); g.ellipse(64, 80, 30, 24, 0, 0, 6.3); g.fill();
      g.fillStyle = pads;
      for (const [x, y, rx, ry] of [[34, 44, 11, 13], [56, 30, 11, 13], [80, 32, 11, 13], [100, 52, 10, 12]]){
        g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
      this._pawTex[key] = tex;
      return tex;
    };
    const pawMat = (main, pads) => new THREE.MeshBasicMaterial({ map: pawTex(main, pads), transparent: true, opacity: 0.5, depthWrite: false });
    const mats = {
      grass: pawMat('#FF8FAB', '#FFF7ED'),
      bright: pawMat('#FB7185', '#FFB703'),
      dark: pawMat('#C084FC', '#67E8F9')
    };
    const geo = new THREE.PlaneGeometry(1, 1);
    const addPaw = (x, z, ang, mat, s) => {
      if (keepClear(x, z)) return;
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = ang;
      m.position.set(x, this.getGroundHeight(x, z) + 0.05, z);
      m.scale.setScalar(s || 0.85);
      m.renderOrder = 3;
      m.userData.noOutline = true;
      this.scene.add(m);
    };
    /* 광장 → 길목으로 이어지는 발자국 줄 */
    for (let i = 0; i < 16; i++){
      const t = i / 15;
      const ang = t * Math.PI * 2;
      const x = Math.sin(ang) * (8 + t * 9), z = Math.cos(ang) * (8 + t * 9);
      addPaw(x, z, ang + Math.PI / 2, mats.grass, 0.85);
    }
    /* 들판 · 해변 · 구역 발자국 */
    for (let i = 0; i < 26; i++){
      const a = rand() * Math.PI * 2, rr = 19 + rand() * 17;
      addPaw(Math.sin(a) * rr, Math.cos(a) * rr, rand() * 6, mats.bright, 0.7 + rand() * 0.3);
    }
    for (const zi of NH_DATA.ZONES){
      const mat = zi.id >= 4 ? mats.dark : mats.grass;
      for (let i = 0; i < 10; i++){
        const p = this._zoneSpot(zi, rand, 0.2, 0.92, 2.0);
        if (p) addPaw(p.x, p.z, rand() * 6, mat, 0.75 + rand() * 0.35);
      }
    }
    /* 서쪽 무인도 */
    const I = this.island;
    for (let i = 0; i < 8; i++){
      const a = rand() * Math.PI * 2, rr = rand() * (I.r - 1.2);
      const x = I.x + Math.cos(a) * rr, z = I.z + Math.sin(a) * rr;
      if (this.getGroundHeight(x, z) < this.beach.waterY + 0.15) continue;
      addPaw(x, z, rand() * 6, mats.bright, 0.7 + rand() * 0.3);
    }
  },

  /* 가장 가까운 살아있는 물고기 */
  nearestFish(pos, range){
    let best = null, bd = (range || 1.9) * (range || 1.9);
    for (const f of (this.fish || [])){
      if (!f.alive || f.jumpT >= 0) continue;
      const dx = f.mesh.position.x - pos.x, dz = f.mesh.position.z - pos.z;
      const d = dx * dx + dz * dz;
      if (d < bd){ bd = d; best = f; }
    }
    return best;
  },

  /* 물고기 포획: 물고기가 수면 위로 펄떡 → 잠시 후 자석 흡수 */
  catchFish(f, hero){
    if (!f || !f.alive) return false;
    f.jumpT = 0;
    const p = f.mesh.position.clone();
    NH.FX.ring(new THREE.Vector3(p.x, this.beach.waterY + 0.02, p.z), '#d8f6ff', { to: 2.4, life: 0.5, from: 0.2 });
    NH.FX.spawnSparks(new THREE.Vector3(p.x, this.beach.waterY + 0.1, p.z), '#ffffff', 14, { speed: 3.2, up: 4.2, life: 0.55 });
    NH.Audio.pickup(1.2);
    const type = f.kind === 'golden' ? 'golden_fish' : 'fish';
    const spawnPos = new THREE.Vector3(p.x, this.beach.waterY + 0.9, p.z);
    setTimeout(() => {
      if (NH.Loot && NH.Loot._add) NH.Loot._add(type, spawnPos.clone(), 1);
      /* 9-10차: 깃털 낚시 미끼 — 수변 보너스 드롭 */
      if (NH.Nyang910 && NH.Nyang910.onFishCatch) NH.Nyang910.onFishCatch(type, spawnPos.clone());
    }, 380);
    return true;
  },

  refreshBuilding(id, level){
    const b = this.buildings[id];
    if (!b) return;
    /* 대장간 Lv.0은 건설 부지만 남긴다 */
    if (id === 'forge' && !level){
      if (b.mesh){ this.scene.remove(b.mesh); b.mesh = null; }
      return;
    }
    const pos = new THREE.Vector3(b.x, this.getGroundHeight(b.x, b.z), b.z), rot = b.rot;
    if (b.mesh) this.scene.remove(b.mesh);
    const nm = NH.Props.building(id, level);
    nm.position.copy(pos); nm.rotation.y = rot;
    nm.scale.setScalar(b.scale || 1);
    this.scene.add(nm);
    b.mesh = nm;
    if (level === 1){
      NH.FX.ring(new THREE.Vector3(pos.x, 0.1, pos.z), '#5ff0c6', { to: 5, life: 0.7 });
      /* 건물 충돌체 추가 (건설 부지였을 때는 없었음) */
      if (!this.obstacles.some(o => Math.abs(o.x - b.x) < 0.01 && Math.abs(o.z - b.z) < 0.01)){
        this.obstacles.push({ type: 'circle', x: b.x, z: b.z, r: 2.75 });
      }
    }
  },

  /* 대장장이 NPC 생성 (대장간 완공 후) */
  spawnSmith(){
    if (!NH.Npc) return null;
    if (this.npcs && this.npcs.some(n => n.kind === 'smith')) return this.npcs.find(n => n.kind === 'smith');
    const b = this.buildings.forge;
    if (!b || !b.mesh) return null;
    const k = b.scale || 1;
    const smithPos = { x: b.x + Math.sin(b.rot) * 1.6 * k + Math.cos(b.rot) * 1.6 * k,
                       z: b.z + Math.cos(b.rot) * 1.6 * k - Math.sin(b.rot) * 1.6 * k };
    const anvil = { x: b.x + Math.sin(b.rot) * 1.5 * k, z: b.z + Math.cos(b.rot) * 1.5 * k };
    const smith = NH.Npc.make('smith');
    smith.group.position.set(smithPos.x, this.getGroundHeight(smithPos.x, smithPos.z), smithPos.z);
    smith.group.scale.setScalar((NH_DATA.BODY && NH_DATA.BODY.npc) || 1.42);
    smith.group.rotation.y = Math.atan2(anvil.x - smithPos.x, anvil.z - smithPos.z);
    smith.pos = smithPos; smith.anvil = anvil;
    this.scene.add(smith.group);
    this.npcs = this.npcs || [];
    this.npcs.unshift(smith);
    return smith;
  },

  zoneIndex(x, z){
    /* 레거시 호출(zoneIndex(z))도 허용 */
    if (z == null){ z = x; x = 0; }
    const id = this.zoneAt(x, z);
    return id > 0 ? id : 0;
  },

  /* 반지름 포함 8방향 절벽 검사 */
  /* 계단/경사로 구간인지 (모서리 판정 완화용) */
  inRamp(x, z, pad){
    return this.inGate(x, z, pad == null ? 1.6 : pad) > 0;
  },

  canMoveTo(x, z, radius, currY){
    if (NH.Dungeon && NH.Dungeon.active) return !NH.Dungeon.blocked(x, z, radius == null ? 0.65 : radius);
    const R = radius == null ? 0.65 : radius;
    const k = R * 0.7071;
    /* 바다(수면 아래)·물속은 자유 이동 — 보이지 않는 벽 없음 */
    if (this.getGroundHeight(x, z) <= this.beach.waterY + 0.06) return true;
    const pts = [
      [0, 0], [R, 0], [-R, 0], [0, R], [0, -R],
      [k, k], [k, -k], [-k, k], [-k, -k]
    ];
    const cy = currY == null ? this.getGroundHeight(x, z) : currY;
    const inWater = cy <= this.beach.waterY + 0.06;
    /* 9-2차: 구역 고도는 완만(최대 경사 ~0.12) — 관문 통로는 더 관대하게 */
    const inGate = this.inGate(x, z, 2.0) > 0;
    /* 9-5차: 6구역 2.3m 계단 다리에서도 8방향 높이 검사에 걸리지 않게 크게 완화 */
    const upLimit = inGate ? 2.6 : (inWater ? 1.4 : 0.6);
    const downLimit = inGate ? 2.6 : 1.0;
    for (let i = 0; i < pts.length; i++){
      const g = this.getGroundHeight(x + pts[i][0], z + pts[i][1]);
      if (g - cy > upLimit){
        if (!(inWater && g < this.beach.waterY + 1.1)) return false;
      }
      if (cy - g > downLimit && g > this.beach.waterY + 0.05) return false;
    }
    return true;
  },

  /* ============================================================
   * 9-11차: 나무·바위가 다시 자라 충돌체 안에 갇혔을 때 즉시 바깥으로 탈출
   *  - 충돌체 원 안쪽(dist < r + 캐릭터반경)이면 경계 바깥(+여유)까지 밀어낸다
   *  - 완전히 중심(dist≈0)이면 +z → +x → -x → -z 순으로 막히지 않는 방향
   * ============================================================ */
  escapeObstacles(pos, radius){
    const R = radius == null ? 0.95 : radius;
    let moved = false;
    for (let i = 0; i < this.obstacles.length; i++){
      const o = this.obstacles[i];
      if (!o || o.type !== 'circle' || o.r < 0.05) continue;
      const need = o.r + R + 0.05;
      const dx = pos.x - o.x, dz = pos.z - o.z;
      const d = Math.hypot(dx, dz);
      if (d >= need) continue;
      let ux = 0, uz = 1;
      if (d > 1e-4){
        ux = dx / d; uz = dz / d;
      } else {
        const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071]];
        for (const t of dirs){
          const tx = o.x + t[0] * (need + 0.18), tz = o.z + t[1] * (need + 0.18);
          if (!this.blockedAt(tx, tz, R * 0.8)){ ux = t[0]; uz = t[1]; break; }
        }
      }
      pos.x = o.x + ux * (need + 0.15);
      pos.z = o.z + uz * (need + 0.15);
      moved = true;
    }
    return moved;
  },

  /* 이미 절벽에 끼었으면 가장 가까운 평지/계단 쪽으로 부드럽게 밀어내기 */
  pushOut(pos, radius){
    if (NH.Dungeon && NH.Dungeon.active) return false;
    const R = radius == null ? 0.65 : radius;
    const cy = this.getGroundHeight(pos.x, pos.z);
    /* 9-5차: 관문 다리 위면 먼저 축선으로 끌어당겨 난간 틈새·모서리에서 탈출 */
    if (this.inGate(pos.x, pos.z, 2.0) > 0 && this.snapToGateAxis(pos, 0.45)) return true;
    if (this.escapeObstacles(pos, R)) return true;
    if (this.canMoveTo(pos.x, pos.z, R, cy)) return false;
    for (let ring = 1; ring <= 4; ring++){
      const rad = 0.35 * ring;
      let best = null, bd = 1e9;
      for (let i = 0; i < 12; i++){
        const a = (i / 12) * Math.PI * 2;
        const nx = pos.x + Math.cos(a) * rad, nz = pos.z + Math.sin(a) * rad;
        const g = this.getGroundHeight(nx, nz);
        if (!this.canMoveTo(nx, nz, R, cy)) continue;
        if (this.blockedAt(nx, nz, R * 0.9)) continue;
        const d = Math.abs(g - cy);
        if (d < bd){ bd = d; best = { x: nx, z: nz }; }
      }
      if (best){
        pos.x = NH.Util.lerp(pos.x, best.x, 0.5);
        pos.z = NH.Util.lerp(pos.z, best.z, 0.5);
        return true;
      }
    }
    /* 최후 수단: 단차가 가장 작은 방향으로라도 부드럽게 밀어내기 (모서리 끼임 탈출) */
    let best2 = null, bd2 = 1e9;
    for (let ring = 1; ring <= 3; ring++){
      const rad = 0.4 * ring;
      for (let i = 0; i < 16; i++){
        const a = (i / 16) * Math.PI * 2;
        const nx = pos.x + Math.cos(a) * rad, nz = pos.z + Math.sin(a) * rad;
        const g = this.getGroundHeight(nx, nz);
        const d = Math.abs(g - cy);
        if (d < bd2 && !this.blockedAt(nx, nz, R * 0.6)){ bd2 = d; best2 = { x: nx, z: nz }; }
      }
      if (best2) break;
    }
    if (best2){
      pos.x = NH.Util.lerp(pos.x, best2.x, 0.6);
      pos.z = NH.Util.lerp(pos.z, best2.z, 0.6);
      return true;
    }
    return false;
  },

  /* 원-원 충돌 + 절벽/해안 차단 (슬라이딩 + 서브스텝) */
  resolve(pos, radius, dx, dz){
    /* 7차: 던전 전용 벽·석주 슬라이딩 충돌 */
    if (NH.Dungeon && NH.Dungeon.active) return NH.Dungeon.move(pos, radius, dx, dz);
    /* 9-11차: 어떤 이유로든 충돌체 안에 파고들어 있으면 먼저 바깥으로 탈출 */
    this.escapeObstacles(pos, radius == null ? 0.95 : radius);
    const total = Math.hypot(dx, dz);
    const steps = Math.min(6, Math.max(1, Math.ceil(total / 0.32)));
    const sx = dx / steps, sz = dz / steps;
    for (let s = 0; s < steps; s++){
      const cx = pos.x, cz = pos.z;
      const cy = this.getGroundHeight(cx, cz);
      let nx = cx + sx, nz = cz + sz;
      const ob = this.obstacles;
      for (let i = 0; i < ob.length; i++){
        const o = ob[i];
        if (o.type !== 'circle') continue;
        if (o.r < 0.05) continue;
        const ddx = nx - o.x, ddz = cz - o.z, rr = radius + o.r;
        if (ddx * ddx + ddz * ddz < rr * rr) nx = cx;
      }
      for (let i = 0; i < ob.length; i++){
        const o = ob[i];
        if (o.type !== 'circle') continue;
        if (o.r < 0.05) continue;
        const ddx = nx - o.x, ddz = nz - o.z, rr = radius + o.r;
        if (ddx * ddx + ddz * ddz < rr * rr) nz = cz;
      }
      /* 구역 경계 절벽(곡선 세그먼트) — 원-캡슐 밀어내기로 미끄러진다 */
      const segs = this.segs;
      for (let i = 0; i < segs.length; i++){
        const sg = segs[i];
        const vx = sg.bx - sg.ax, vz = sg.bz - sg.az;
        const wx = nx - sg.ax, wz = nz - sg.az;
        const L2 = vx * vx + vz * vz;
        let t = L2 > 1e-6 ? (wx * vx + wz * vz) / L2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = sg.ax + vx * t, qz = sg.az + vz * t;
        let dx2 = nx - qx, dz2 = nz - qz;
        const rr = radius + sg.r;
        const d2 = dx2 * dx2 + dz2 * dz2;
        if (d2 < rr * rr){
          let d = Math.sqrt(d2);
          if (d < 1e-4){ dx2 = 1; dz2 = 0; d = 1; }
          nx = qx + (dx2 / d) * rr;
          nz = qz + (dz2 / d) * rr;
        }
      }
      /* 구역 관문 마법 장벽 (해금 전에는 통과 불가) */
      for (const b of this.barriers){
        if (!b.locked) continue;
        const s0 = (cx - b.x) * b.nx + (cz - b.z) * b.nz;
        const s1 = (nx - b.x) * b.nx + (nz - b.z) * b.nz;
        /* 양방향 차단 — 잠긴 관문은 안에서도 밖에서도 지나갈 수 없다 */
        const crossing = (s0 <= 0.02 && s1 > 0.02) || (s0 >= -0.02 && s1 < -0.02);
        if (crossing){
          const t1 = (nx - b.x) * b.tx + (nz - b.z) * b.tz;
          if (Math.abs(t1) < b.halfW + radius){ nx = cx; nz = cz; }
        }
      }
      nx = NH.Util.clamp(nx, this.bounds.minX, this.bounds.maxX);
      nz = NH.Util.clamp(nz, this.bounds.minZ, this.bounds.maxZ);
      /* 절벽 판정: 통로가 막히면 X/Z 축별로 미끄러지기 */
      let ok = this.canMoveTo(nx, nz, radius, cy);
      if (!ok && this.canMoveTo(nx, cz, radius, cy)){ nz = cz; ok = true; }
      if (!ok && this.canMoveTo(cx, nz, radius, cy)){ nx = cx; ok = true; }
      if (!ok){ nx = cx; nz = cz; }
      pos.x = nx; pos.z = nz;
      this.clampCliff(pos, radius, cz);
    }
    this.pushOut(pos, radius);
    return pos;
  },

  blockedAt(x, z, radius){
    if (NH.Dungeon && NH.Dungeon.active) return NH.Dungeon.blocked(x, z, radius);
    for (const o of this.obstacles){
      if (o.type !== 'circle') continue;
      if (o.r < 0.05) continue;
      const dx = x - o.x, dz = z - o.z, rr = radius + o.r;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    const segs = this.segs;
    const inGateNow = this.inGate(x, z, 1.2) > 0;
    for (let i = 0; i < segs.length; i++){
      const sg = segs[i];
      /* 9-9차: 관문 통로 안에서는 기둥 충돌로 끼지 않도록 통과 허용 */
      if (sg.gateSoft && inGateNow) continue;
      const vx = sg.bx - sg.ax, vz = sg.bz - sg.az;
      const wx = x - sg.ax, wz = z - sg.az;
      const L2 = vx * vx + vz * vz;
      let t = L2 > 1e-6 ? (wx * vx + wz * vz) / L2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = sg.ax + vx * t, qz = sg.az + vz * t;
      const dx = x - qx, dz = z - qz, rr = radius + sg.r;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    return false;
  },

  unlockedZone(zone){
    const b = this.barriers.find(x => x.zone === zone);
    return b ? !b.locked : true;
  },

  /* 11차 C: 봉인 관문 — 열쇠/물약으로 조기 돌파 */
  trySealUnlock(zone){
    const b = this.barriers.find(x => x.zone === zone);
    if (!b || !b.locked) return false;
    const P = NH.Progress;
    const items = [['golden_key', '황금 열쇠'], ['vine_potion', '덩굴 지우는 물약']];
    for (const it of items){
      if (P.matCount(it[0]) > 0){
        P.takeMat(it[0], 1);
        this.setBarrierOpen(zone, true);
        NH.Progress.unlockZone(zone);
        NH.UI.toast(it[1] + ' 사용 · ' + (NH_DATA.ZONES[zone - 1].name) + ' 봉인 해제', 'gold');
        return true;
      }
    }
    NH.UI.toast('봉인 열쇠가 없어요 · 수호 엘리트를 처치해 모아보세요', 'warn');
    return false;
  },

  setBarrierOpen(zone, open){
    const b = this.barriers.find(x => x.zone === zone);
    if (!b) return;
    const was = b.locked;
    b.locked = !open;
    b.mesh.userData.mat.opacity = open ? 0.0 : 0.62;
    if (b.mesh.userData.plane) b.mesh.userData.plane.visible = !open;
    if (b.label) b.label.visible = !open;
    if (open) b.warned = false;
    if (open && was){
      const gy = this.getGroundHeight(b.x, b.z);
      NH.FX.ring(new THREE.Vector3(b.x, gy + 0.12, b.z), '#ffe066', { to: 10, life: 0.8 });
      for (let i = -3; i <= 3; i++){
        NH.FX.spawnSparks(new THREE.Vector3(b.x + b.tx * i * 1.6, gy + 1, b.z + b.tz * i * 1.6), '#ffe066', 6, { speed: 4, up: 5 });
      }
    }
  },

  /* 구역 경계를 넘을 때: 이전 구역의 장판·투사체·오버레이 정리 */
  onZoneEnter(prev, next){
    if (prev === next) return;
    /* 9-9차: 구역 이동 시 잔여 안내 문구/힌트 정리 */
    try { if (NH.UI && NH.UI.hint) NH.UI.hint(''); } catch (e) {}
    try { if (NH.Hero){ NH.Hero.shrineDwell = 0; NH.Hero.uiHold = null; } } catch (e) {}
    try { NH.Projectiles.clear(); } catch (e) {}
    try { NH.FX.clearAll(); } catch (e) {}
    /* 9-6차: 이전 구역 몬스터의 전조 장판 참조·대기 판정을 모두 해제 */
    try { if (NH.Enemies && NH.Enemies.clearTransient) NH.Enemies.clearTransient(); } catch (e) {}
    try { if (NH.Hero) NH.Hero.invuln = Math.max(NH.Hero.invuln || 0, 0.6); } catch (e) {}
    /* 보스가 다른 구역에 있으면 보스 바만 숨긴다 (전투는 유지) */
    const boss = NH.Enemies && NH.Enemies.boss;
    if (boss && boss.alive){
      const bz = this.zoneAt(boss.pos.x, boss.pos.z);
      if (bz !== next && NH.UI && NH.UI.el && NH.UI.el.bossBar) NH.UI.el.bossBar.classList.add('hidden');
    }
    this.lastZone = next;
    /* 9-5차: 구역 진입 시 적정 레벨 안내 배너 */
    try {
      if (NH.Game && NH.Game.started && NH.UI && NH.UI.showZoneBanner) NH.UI.showZoneBanner(next);
    } catch (e) {}
  },

  setHero(hero){ this.hero = hero; },

  update(dt, elapsed){
    const h = this.hero;
    if (!h) return;
    const gy = this.getGroundHeight(h.pos.x, h.pos.z);
    this.sun.position.set(h.pos.x + 14, gy + 26, h.pos.z + 12);
    this.sun.target.position.set(h.pos.x, gy, h.pos.z);
    this.sun.target.updateMatrixWorld();

    /* 카메라: 지형 높이를 부드럽게 따라간다 */
    /* 9-12차: 대시 중 카메라가 앞질러 튀지 않게 리드값을 줄인다 */
    const leadK = (h.dashT > 0) ? Math.min(0.05, this.CAM.lead * 0.36) : this.CAM.lead;
    const lead = h.vel ? h.vel.clone().multiplyScalar(leadK) : new THREE.Vector3();
    /* 11차 D: 카메라 관성 — 멈출 때 딱 끊기지 않고 살짝 미끄러지며 자리잡는다 */
    if (!this._camFollow) this._camFollow = { x: h.pos.x, z: h.pos.z };
    const CF = this._camFollow;
    CF.x = NH.Util.damp(CF.x, h.pos.x, 0.11, dt);
    CF.z = NH.Util.damp(CF.z, h.pos.z, 0.11, dt);
    /* 11차 D: 사냥터에서는 탑뷰 각을 살짝 눕혀 입체감을 살린다 (마을은 그대로) */
    /* 11차 H(?v=39): 카메라 피치 32° 고정 — 위에서 내려다보는 각도 금지,
     * 고양이 얼굴과 건물 정면이 보이도록 높이=거리×0.66 · 뒤=거리×0.92 */
    const wantPitch = 32 * Math.PI / 180;
    if (this._camPitch == null) this._camPitch = this.CAM.pitch;
    this._camPitch = NH.Util.damp(this._camPitch, wantPitch, 2.2, dt);
    /* 9-10차: 고지대·언덕·절벽·패드 이동 시 높이/거리 스무딩 추종 */
    if (!this._camTerr) this._camTerr = { h: gy, grade: 0, dist: 0 };
    const CT = this._camTerr;
    const gx1 = this.getGroundHeight(h.pos.x + 2.0, h.pos.z), gx2 = this.getGroundHeight(h.pos.x - 2.0, h.pos.z);
    const gz1 = this.getGroundHeight(h.pos.x, h.pos.z + 2.0), gz2 = this.getGroundHeight(h.pos.x, h.pos.z - 2.0);
    const grade = Math.min(1, Math.hypot(gx1 - gx2, gz1 - gz2) / 4.0);
    CT.grade = NH.Util.damp(CT.grade, grade, 0.10, dt);
    CT.h = NH.Util.damp(CT.h, gy, 0.09, dt);
    CT.dist = NH.Util.damp(CT.dist, Math.min(5.2, Math.max(-1.2, CT.h * 0.55)) + CT.grade * 2.2, 0.08, dt);
    const focus = new THREE.Vector3(CF.x + lead.x * 1.1, CT.h + 1.7 + Math.max(0, CT.h) * 0.35, CF.z + lead.z * 1.1);
    focus.z -= this.CAM.ahead;
    /* 9-12차: 시선 따라가기(납품처·건물 비추기) — 진입/응시/복귀 3구간 스무딩 */
    let gazeDist = 0;
    if (NH.Gaze && NH.Gaze.active && NH.Gaze.target){
      const gw = NH.Gaze.weight();
      if (gw > 0.002){
        const gf = NH.Gaze.focusVec();
        focus.x = NH.Util.lerp(focus.x, gf.x, gw);
        focus.y = NH.Util.lerp(focus.y, gf.y, gw);
        focus.z = NH.Util.lerp(focus.z, gf.z, gw);
        gazeDist = 8.0 * gw;
      }
    }
    const bossZoom = (NH.Enemies && NH.Enemies.boss && NH.Enemies.boss.alive) ? (NH.Enemies.boss.isDungeonBoss ? -7.5 : 6.5) : 0;
    this.camState.dist = NH.Util.damp(this.camState.dist, this.CAM.dist - bossZoom + CT.dist + gazeDist, 0.5, dt);
    const off = new THREE.Vector3(
      0,
      this.camState.dist * 0.66,
      this.camState.dist * 0.92
    );
    const desired = focus.clone().add(off);
    /* 카메라가 언덕·절벽을 뚫지 않도록 최소 높이 보정 */
    const camGround = this.getGroundHeight(desired.x, desired.z);
    desired.y = Math.max(desired.y, camGround + 2.4);
    /* ?v=41: 카메라가 건물 안/지붕 아래로 들어가 내부가 비쳐 보이던 문제 —
       건물 바운딩 박스를 기준으로, 막히면 거리를 줄이지 않고 지붕 위로 올려 넘겨 본다. */
    try {
      if (!this._camBoxes || (this._camBoxT || 0) < (NH.Game ? NH.Game.elapsed : 0) - 6){
        const list = [];
        const add = (g) => {
          try {
            if (!g) return;
            const b = new THREE.Box3().setFromObject(g);
            if (b.isEmpty()) return;
            const sz = b.getSize(new THREE.Vector3());
            if (sz.y > 1.7 && Math.max(sz.x, sz.z) > 1.7) list.push(b);
          } catch (e){}
        };
        if (NH.Nyang911 && NH.Nyang911.builds) for (const k in NH.Nyang911.builds){ const bb = NH.Nyang911.builds[k]; if (bb && bb.group) add(bb.group); }
        if (this.buildings) for (const k in this.buildings){ const bb = this.buildings[k]; if (bb && bb.group) add(bb.group); }
        this._camBoxes = list;
        this._camBoxT = NH.Game ? NH.Game.elapsed : 0;
      }
      const boxes = this._camBoxes || [];
      let lift = 0;
      for (let i = 1; i <= 6; i++){
        const t = i / 6;
        const px = focus.x + (desired.x - focus.x) * t;
        const py = focus.y + (desired.y - focus.y) * t;
        const pz = focus.z + (desired.z - focus.z) * t;
        for (let k = 0; k < boxes.length; k++){
          const b = boxes[k];
          if (px > b.min.x - 0.3 && px < b.max.x + 0.3 && pz > b.min.z - 0.3 && pz < b.max.z + 0.3 && py < b.max.y + 0.4){
            if (b.max.y + 1.1 > lift) lift = b.max.y + 1.1;
          }
        }
        if (lift > 0) break;
      }
      if (lift > 0){
        /* 지붕 위로 올리되, 카메라를 조금 당겨 그 건물이 화면을 덮지 않게 */
        const dir2 = desired.clone().sub(focus);
        desired.copy(focus).addScaledVector(dir2, 0.82);
        desired.y = Math.max(desired.y, lift);
      }
    } catch (e){}
    this.camState.pos.x = NH.Util.damp(this.camState.pos.x, desired.x, this.CAM.smooth, dt);
    this.camState.pos.y = NH.Util.damp(this.camState.pos.y, desired.y, this.CAM.smooth, dt);
    this.camState.pos.z = NH.Util.damp(this.camState.pos.z, desired.z, this.CAM.smooth, dt);
    this.camState.target.x = NH.Util.damp(this.camState.target.x, focus.x, this.CAM.smooth, dt);
    this.camState.target.y = NH.Util.damp(this.camState.target.y, focus.y, this.CAM.smooth, dt);
    this.camState.target.z = NH.Util.damp(this.camState.target.z, focus.z, this.CAM.smooth, dt);

    let sx = 0, sy = 0;
    if (this.shakeEnabled && this.camState.shake > 0.001 && !(NH.Gaze && NH.Gaze.active && NH.Gaze.weight() > 0.5)){
      this.camState.shakeT += dt * 40;
      sx = Math.sin(this.camState.shakeT * 1.7) * this.camState.shake;
      sy = Math.cos(this.camState.shakeT * 2.3) * this.camState.shake * 0.6;
      this.camState.shake = NH.Util.damp(this.camState.shake, 0, 0.16, dt);
    }
    this.camera.position.set(this.camState.pos.x + sx, this.camState.pos.y + sy, this.camState.pos.z);
    this.camera.lookAt(this.camState.target);
    if (sx || sy) this.camera.rotateZ(sx * 0.4);

    /* 7차: 던전 안에서는 오버월드 연출·노드·NPC·채집 갱신을 멈춘다 (던전 전용 업데이트만) */
    if (NH.Dungeon && NH.Dungeon.active){
      this.renderer.setClearColor(this.scene.fog ? this.scene.fog.color : 0x171231);
      return;
    }

    /* 구역 안개 + 구역 전환 정리 */
    const zi = this.zoneIndex(h.pos.x, h.pos.z);
    const zid = this.zoneAt(h.pos.x, h.pos.z);
    if (this.lastZone === undefined) this.lastZone = zid;
    else if (zid !== this.lastZone){
      const prev = this.lastZone;
      this.lastZone = zid;
      if (this.onZoneEnter) this.onZoneEnter(prev, zid);
    }
    const pal = this.zoneFog[zi] || this.zoneFog[0];
    const targetFog = new THREE.Color(pal.fog);
    this.scene.fog.color.lerp(targetFog, Math.min(1, dt * 1.2));
    if (this.hemi) this.hemi.color.lerp(new THREE.Color(pal.hemi), Math.min(1, dt * 1.2));
    this.renderer.setClearColor(this.scene.fog.color);

    /* 캠프 연출 */
    const t = elapsed;
    const fire = this.campItems.fire;
    if (fire){
      const flick = 1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 13.7) * 0.05;
      fire.userData.light.intensity = 3.4 * flick;
      fire.userData.fire.scale.set(1, flick, 1);
      fire.userData.glow.material.opacity = 0.45 + 0.12 * flick;
      fire.userData.fire2.rotation.y += dt * 1.5;
      if (fire.userData.fire3) fire.userData.fire3.scale.set(1 + Math.sin(t * 11) * 0.08, 1 + Math.sin(t * 7.3) * 0.1, 1);
      /* 11차 D: 다층 화염 — 층마다 다른 위상으로 일렁이며 부드럽게 휘어진다 */
      if (fire.userData.fireLayers){
        for (let li = 0; li < fire.userData.fireLayers.length; li++){
          const L = fire.userData.fireLayers[li];
          const m = L.mesh;
          if (!m) continue;
          const w1 = Math.sin(t * 7.3 + L.phase), w2 = Math.sin(t * 12.1 + L.phase * 1.7);
          m.scale.set(1 + w1 * 0.06, L.h * (1 + w1 * 0.10 + w2 * 0.05), 1 + w2 * 0.05);
          m.rotation.y += dt * (0.6 + li * 0.25);
          m.rotation.z = Math.sin(t * 3.1 + L.phase) * L.sway;
          m.rotation.x = Math.cos(t * 2.6 + L.phase) * L.sway * 0.6;
          if (m.material) m.material.emissiveIntensity = 1.4 + 0.45 * (0.5 + 0.5 * w2);
        }
      }
      if (fire.userData.haze) fire.userData.haze.material.opacity = 0.18 + Math.abs(Math.sin(t * 2.2)) * 0.12;
      /* 9-4차: 불티가 이글이글 피어오른다 */
      if (fire.userData.embers){
        for (let i = 0; i < fire.userData.embers.length; i++){
          const e = fire.userData.embers[i];
          const ph = (t * 0.55 + e.userData.seed * 0.12) % 1;
          e.position.y = 0.5 + ph * 2.2;
          e.position.x = e.userData.base.x + Math.sin(t * 2.2 + e.userData.seed) * 0.22 * ph;
          e.position.z = e.userData.base.z + Math.cos(t * 1.9 + e.userData.seed) * 0.22 * ph;
          const s = (1 - ph) * 0.95 + 0.18;
          e.scale.setScalar(s);
          e.visible = ph < 0.94;
        }
      }
    }
    if (this.campItems.totem){
      this.campItems.totem.userData.crystal.rotation.y += dt * 1.1;
      this.campItems.totem.userData.crystal.position.y = 1.95 + Math.sin(t * 2) * 0.06;
    }
    const ring = this.campItems.ring;
    if (ring){
      ring.material.opacity = 0.32 + Math.sin(t * 2.2) * 0.1;
      if (this.campItems.ring2) this.campItems.ring2.rotation.z += dt * 0.15;
      ring.rotation.z -= dt * 0.08;
    }
    /* 마을 NPC */
    if (this.npcs){
      for (const n of this.npcs){
        const d = Math.hypot(n.group.position.x - h.pos.x, n.group.position.z - h.pos.z);
        n.update(dt, t, d, h.pos);
      }
    }
    /* 변환기 크리스탈 · 마법진 */
    if (this.converter && this.converter.userData){
      const u = this.converter.userData;
      if (u.crystal){ u.crystal.rotation.y += dt * 0.8; u.crystal.position.y = 1.15 + Math.sin(t * 1.6) * 0.06; }
      if (u.ring1) u.ring1.rotation.z += dt * 0.9;
      if (u.ring2) u.ring2.rotation.z -= dt * 1.3;
      if (u.glow) u.glow.material.opacity = 0.4 + Math.sin(t * 2.2) * 0.14;
    }
    /* 청사진 건설 부지 */
    if (this.buildPadMesh && this.buildPadMesh.visible){
      const u = this.buildPadMesh.userData;
      if (u.disc) u.disc.material.opacity = 0.18 + Math.sin(t * 2) * 0.07;
      if (u.rim) u.rim.rotation.z += dt * 0.5;
      if (u.holo){
        u.holo.rotation.y += dt * 0.9;
        u.holo.position.y = 1.05 + Math.sin(t * 1.8) * 0.09;
      }
    }
    /* 버프 석상 팝 */
    if (this.statue){
      const s = this.statue.scale.x;
      if (s < 1){
        this.statue.scale.setScalar(Math.min(1, s + dt * 3.4));
        if (s > 0.88 && !this._statueBounced){
          this._statueBounced = true;
          NH.World.shake(0.18);
        }
      }
      const u = this.statue.userData;
      if (u.star) u.star.rotation.y += dt * 1.6;
      if (u.glow) u.glow.material.opacity = 0.4 + Math.sin(t * 2.4) * 0.14;
    }
    if (this.deliveryRing){
      this.deliveryRing.material.opacity = 0.3 + Math.sin(t * 2.6) * 0.14;
      this.deliveryRing.rotation.z += dt * 0.4;
    }
    /* 9-9차: 버프 신단 연출 — 결정 부양·룬 회전·쿨타임 링 */
    for (let si = 0; si < this.shrines.length; si++){
      const s = this.shrines[si];
      if (!s) continue;
      const u = s.group.userData;
      const ready = s.cd <= 0;
      const k = ready ? 1 : Math.max(0.18, 1 - s.cd / Math.max(1, s.cdMax));
      if (u.crystal){
        u.crystal.rotation.y += dt * 0.8;
        u.crystal.position.y = 2.3 + Math.sin(t * 1.7 + s.spin) * 0.1;
      }
      if (u.crystalCore){
        u.crystalCore.rotation.y -= dt * 1.2;
        u.crystalCore.position.y = u.crystal ? u.crystal.position.y : 2.3;
        u.crystalCore.scale.setScalar(0.8 + k * 0.35 + Math.sin(t * 4 + s.spin) * 0.06 * k);
      }
      if (u.ringA) u.ringA.rotation.z += dt * (ready ? 0.8 : 0.2);
      if (u.ringB) u.ringB.rotation.z -= dt * (ready ? 1.3 : 0.3);
      if (u.runeMarks) u.runeMarks.rotation.y += dt * (ready ? 0.35 : 0.1);
      if (u.glow) u.glow.material.opacity = (0.12 + 0.14 * k) * (0.85 + Math.sin(t * 2.4 + s.spin) * 0.15);
      if (u.floorRing) u.floorRing.material.opacity = 0.12 + 0.34 * k;
      if (u.cdRing){
        /* 쿨타임 동안 게이지가 줄어드는 것이 보이도록 링을 스케일로 표현 */
        u.cdRing.material.opacity = ready ? 0 : 0.5;
        const sc = ready ? 0.9 : 0.55 + 0.45 * k;
        u.cdRing.scale.set(sc, sc, 1);
        u.cdRing.rotation.z -= dt * 1.6;
      }
      if (u.crystal) u.crystal.material.emissiveIntensity = 0.2 + 0.55 * k;
      if (u.crystalCore) u.crystalCore.material.emissiveIntensity = 0.35 + 0.75 * k;
      if (s.pulse > 0) s.pulse = Math.max(0, s.pulse - dt * 1.6);
    }
    /* 9-9차: 거점 발판 표식 부양 */
    for (let hi = 0; hi < this.hubPads.length; hi++){
      const hp = this.hubPads[hi];
      const u = hp.group.userData;
      if (u.marker){
        u.marker.position.y = 1.22 + Math.sin(t * 2.1 + hp.spin) * 0.09;
        u.marker.rotation.y += dt * 0.9;
      }
      if (u.disc) u.disc.material.opacity = 0.24 + Math.abs(Math.sin(t * 2.2 + hp.spin)) * 0.16;
      if (u.rim) u.rim.material.opacity = 0.65 + Math.abs(Math.sin(t * 2.6 + hp.spin)) * 0.3;
      if (u.beam) u.beam.material.opacity = 0.1 + Math.abs(Math.sin(t * 1.8 + hp.spin)) * 0.09;
      if (u.glow) u.glow.material.opacity = 0.3 + Math.abs(Math.sin(t * 2.4 + hp.spin)) * 0.2;
    }
    /* 바다 물결 · 곡선 포말 */
    if (this.water){
      this.water.position.y = this.beach.waterY + Math.sin(t * 1.5) * 0.025;
      if (this.foamMesh){
        this.foamMesh.material.opacity = 0.66 + Math.sin(t * 2.2) * 0.2;
        this.foamMesh.material.map.offset.x = t * 0.05;
        this.foamMesh.position.z = Math.sin(t * 1.4) * 0.35;
      }
      if (this.foamMesh2){
        this.foamMesh2.material.opacity = 0.28 + Math.sin(t * 1.9 + 2) * 0.14;
        this.foamMesh2.material.map.offset.x = -t * 0.035;
        this.foamMesh2.position.z = Math.sin(t * 1.1 + 1.2) * 0.5;
      }
    }
    if (this._updateFish) this._updateFish(dt, t);
    if (NH.Farm && NH.Farm.update) NH.Farm.update(dt, t);
    if (NH.Factory && NH.Factory.update) NH.Factory.update(dt, t);
    if (NH.Workers && NH.Workers.update) NH.Workers.update(dt, t);
    if (NH.Trade && NH.Trade.update) NH.Trade.update(dt, t);
    if (NH.Town && NH.Town.update) NH.Town.update(dt, t);
    if (NH.Construction && NH.Construction.update) NH.Construction.update(dt, t);
    if (NH.Fly) NH.Fly.update(dt);
    if (NH.Bounce) NH.Bounce.update(dt);
    for (const b of this.barriers){
      if (!b.locked) continue;
      b.mesh.userData.tex.offset.y -= dt * 0.35;
      b.mesh.userData.mat.opacity = 0.55 + Math.sin(t * 3) * 0.09;
      /* 가까이 오면 한 번만 안내 */
      const bd = Math.hypot(h.pos.x - b.x, h.pos.z - b.z);
      if (bd < 9 && !b.warned){
        b.warned = true;
        if (NH.UI && NH.UI.toast) NH.UI.toast(b.text, 'warn');
      } else if (bd > 15 && b.warned){
        b.warned = false;
      }
    }
    if (this.runeRings){
      for (let i = 0; i < this.runeRings.length; i++){
        const rn = this.runeRings[i];
        if (rn.userData && rn.userData.ring) rn.userData.ring.rotation.z += dt * (0.2 + (i % 3) * 0.05);
      }
    }
    for (const tp of this.teleports){
      tp.group.userData.rings[0].rotation.z += dt * 0.6;
      tp.group.userData.rings[1].rotation.z -= dt * 0.9;
      tp.group.userData.glow.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.07;
      if (tp.cd > 0) tp.cd -= dt;
    }
    /* 노드 재생·성장 (state: READY | REGROWING + growthProgress) + 원거리 LOD */
    const camP = this.camera.position;
    for (const n of this.nodes){
      /* --- LOD: 카메라 35m 밖이면 외곽선·그림자 동적 OFF (60FPS) --- */
      if (n.lodOutline === undefined){
        n.lodOutline = []; n.lodShadow = [];
        n.group.traverse(o => {
          if (o.userData && o.userData.isOutline) n.lodOutline.push(o);
          else if (o.isMesh) n.lodShadow.push(o);
        });
        n.lodFar = false;
      }
      const cdx = n.x - camP.x, cdz = n.z - camP.z;
      const far = (cdx * cdx + cdz * cdz) > 35 * 35;
      if (far !== n.lodFar){
        n.lodFar = far;
        for (const o of n.lodOutline) o.visible = !far;
        for (const o of n.lodShadow) o.castShadow = !far;
      }
      if (n.state === 'REGROWING'){
        const prev = n.growthProgress;
        n.growthProgress = Math.min(1, n.growthProgress + dt / n.regrowTime);
        const p = n.growthProgress;
        /* 마일스톤 0.30 / 0.65 / 1.00 통통 바운스 */
        for (const m of [0.30, 0.65, 1.00]){
          if (prev < m && p >= m){
            n.pulseT = 0.4;
            const mp = new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.6, n.z);
            NH.FX.spawnSparks(mp, m >= 1 ? '#FFE9A8' : '#B6F09C', m >= 1 ? 12 : 5, { speed: 2, up: 2.6, life: 0.45 });
          }
        }
        if (p >= 0.85 && !n.crystalsShown && n.group.userData.crystals){
          n.crystalsShown = true;
          n.group.userData.crystals.visible = true;
          NH.FX.spawnSparks(new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.7, n.z), n.group.userData.gemCol || '#7df9ff', 10, { speed: 2.2, up: 3, life: 0.5 });
        }
        if (p >= 1){
          n.state = 'READY'; n.alive = true; n.hitsLeft = n.maxHits;
          n.pulseT = 0.4; n.crystalsShown = false;
          /* 9-11차: 재생 완료 순간 플레이어가 나무 속에 있으면 바깥으로 밀어낸다 */
          if (n.obstacle) n.obstacle.r = n.radius;
          const hh = NH.Hero;
          if (hh && !hh.dead){
            let dxh = hh.pos.x - n.x, dzh = hh.pos.z - n.z;
            const dh = Math.hypot(dxh, dzh);
            const needH = n.radius + 1.0;
            if (dh < needH){
              let ux = 0, uz = 1;
              if (dh > 1e-4){ ux = dxh / dh; uz = dzh / dh; }
              else {
                const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1]];
                for (const t of dirs){
                  if (!this.blockedAt(n.x + t[0] * (needH + 0.2), n.z + t[1] * (needH + 0.2), 1.0)){
                    ux = t[0]; uz = t[1]; break;
                  }
                }
              }
              hh.pos.x = n.x + ux * (needH + 0.18);
              hh.pos.z = n.z + uz * (needH + 0.18);
              hh.pos.y = this.getGroundHeight(hh.pos.x, hh.pos.z);
              if (hh.rig && hh.rig.root) hh.rig.root.position.set(hh.pos.x, hh.pos.y, hh.pos.z);
              NH.FX.ring(new THREE.Vector3(hh.pos.x, hh.pos.y + 0.08, hh.pos.z), '#FFE9A8', { to: 2.0, life: 0.35, from: 0.2 });
              NH.UI.hint('나무가 다시 자라며 비켜섰어요', 1200);
            }
          }
          if (n.fruits) for (const f of n.fruits) f.userData.taken = false;
          /* 1.0 금속 글린트 */
          NH.FX.spawnSparks(new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.9, n.z), '#FFF2C4', 14, { speed: 2.6, up: 3.4, life: 0.55 });
          NH.FX.ring(new THREE.Vector3(n.x, this.getGroundHeight(n.x, n.z) + 0.08, n.z), '#7fe0a8', { to: 2.2, life: 0.4, from: 0.2 });
        }
        /* 카메라 45m 밖이면 타이머만 누적, 시야 진입 시 스케일 동기화 */
        const cd = Math.hypot(n.x - this.camera.position.x, n.z - this.camera.position.z);
        if (cd <= 45){ this.syncNode(n, dt); n.dirty = false; }
        else n.dirty = true;
      }
      /* 9-7차: 타격 역성장 — 목표 스케일로 부드럽게 줄어들며 "덜덜" 떨어진다 */
      if (n.hitScale == null) n.hitScale = 1;
      const hTarget = (n.state === 'READY') ? (n.hitScaleTarget == null ? 1 : n.hitScaleTarget) : 1;
      if (Math.abs(n.hitScale - hTarget) > 0.0015){
        n.hitScale += (hTarget - n.hitScale) * Math.min(1, dt * 11);
        this.applyHitScale(n);
      } else if (n.hitScale !== hTarget){
        n.hitScale = hTarget;
        this.applyHitScale(n);
      }
      if (n.wobble > 0){
        /* 9-3차: 좌우(z) + 앞뒤(x) 탄성 흔들림 — 감쇠하면서 제자리로 */
        n.wobble = Math.max(0, n.wobble - dt * 2.6);
        const k = n.wobble, damp = Math.pow(k, 1.25);
        n.group.rotation.z = Math.sin(k * 26) * 0.11 * damp;
        n.group.rotation.x = Math.cos(k * 19) * 0.055 * damp;
        if (n.wobble === 0) { n.group.rotation.z = 0; n.group.rotation.x = 0; }
      }
      if (n.flash > 0){
        n.flash -= dt;
        if (n.flash <= 0) NH.Parts.unflash(n.group.userData.mats);
      }
    }
    for (const c of this.chests){
      if (!c.alive && c.respawnAt > 0 && t >= c.respawnAt){
        c.alive = true; c.hitsLeft = c.maxHits; c.group.visible = true; c.respawnAt = 0;
        if (NH.Destruct && NH.Destruct.onChestRespawn) NH.Destruct.onChestRespawn(c);
        NH.FX.spawnSparks(new THREE.Vector3(c.x, this.getGroundHeight(c.x, c.z) + 0.4, c.z), '#ffd166', 10, { speed: 2, up: 3 });
      }
      if (c.wobble > 0){
        c.wobble = Math.max(0, c.wobble - dt * 4);
        c.group.rotation.z = Math.sin(c.wobble * 30) * 0.1 * c.wobble;
      }
    }
    for (const hz of this.hazards){
      if (hz.type === 'lava' && hz.mesh.userData.glow){
        hz.mesh.userData.glow.material.opacity = 0.3 + Math.sin(t * 3 + hz.x) * 0.1;
      }
    }
    if (this.grass) this.grass.rotation.y = Math.sin(t * 0.15) * 0.01;
  },

  /* 노드 성장 스케일 반영 — 메시 새로 생성 없이 Base/Grow 스케일 보간 */
  syncNode(n, dt){
    const p = n.growthProgress;
    const hitK = n.hitScale == null ? 1 : n.hitScale;
    const s = Math.max(0.08, Math.pow(p, 0.85)) * hitK;
    let pulse = 0;
    if (n.pulseT > 0){
      n.pulseT = Math.max(0, n.pulseT - (dt || 0));
      pulse = Math.sin((1 - n.pulseT / 0.4) * Math.PI) * 0.14;
    }
    if (n.grow){
      n.grow.scale.setScalar(s * (1 + pulse));
      if (n.base) n.base.visible = (n.state === 'REGROWING') && p < 0.92;
      if (n.group.userData.sprout) n.group.userData.sprout.visible = p < 0.45;
      if (n.fruits){
        const showF = p >= 0.85;
        for (const f of n.fruits){ if (!f.userData.taken) f.visible = showF; }
      }
      if (n.group.userData.crystals) n.group.userData.crystals.visible = p >= 0.85;
    }
    if (n.obstacle){
      n.obstacle.r = (n.state === 'READY') ? n.radius : (p >= 0.55 ? n.radius * 0.45 : 0);
    }
  },

  /* 타격 역성장 스케일만 즉시 반영 (성장·수확 상태는 건드리지 않는다) */
  applyHitScale(n){
    if (!n || !n.grow) return;
    const p = n.growthProgress == null ? 1 : n.growthProgress;
    const s = Math.max(0.08, Math.pow(p, 0.85)) * (n.hitScale == null ? 1 : n.hitScale);
    n.grow.scale.setScalar(s);
  },

  shake(amount){
    if (!this.shakeEnabled) return;
    /* 10차: 멀미 방지 — 약한 진폭·상한 0.34 (저사양 모드에서는 절반) */
    const k = (NH.Progress && NH.Progress.state && NH.Progress.state.lowFx) ? 0.5 : 1;
    const max = 0.34;
    this.camState.shake = Math.min(max, this.camState.shake + amount * k);
  },
  /* 10차: 타격 종류별 감쇠 쉐이크 — 카메라 추종 기준점(camState.pos)과 분리된 오프셋 */
  SHAKE: { hit: 0.028, crit: 0.07, heavy: 0.1, bossHit: 0.12, ult: 0.3, land: 0.1, dash: 0.03, kill: 0.045 },
  shakeHit(kind, mul){
    if (!this.shakeEnabled) return 0;
    const base = this.SHAKE[kind] != null ? this.SHAKE[kind] : this.SHAKE.hit;
    const v = base * (mul == null ? 1 : mul);
    this.shake(v);
    return v;
  },

  resize(){
    const W = this.container.clientWidth, H = this.container.clientHeight;
    if (!W || !H) return;
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(W, H);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  },

  /* ================= 레이더 미니맵 & 전체 지도 ================= */
  /* ================= 지도 공용 페인트 ================= */
  _mapPaint(ctx, S, cx, cz, range, opts){
    const k = S / (range * 2);
    const tx = x => S / 2 + (x - cx) * k;
    const ty = z => S / 2 + (z - cz) * k;
    this._paintWorld(ctx, tx, ty, k, opts || {});
  },

  /* 바다·모래·들판·6구역·마을·길·관문 (지도/미니맵 공용) */
  _paintWorld(ctx, tx, ty, k, opts){
    const pastel = opts.pastel !== false;
    const ZS = NH_DATA.ZONES;
    const B = this.beach;
    /* 들판 바탕 */
    ctx.fillStyle = pastel ? '#74C69D' : '#5FA878';
    ctx.fillRect(tx(-70), ty(-120), 216 * k, 258 * k);
    /* 구역 바닥 */
    for (const zi of ZS){
      ctx.beginPath();
      ctx.arc(tx(zi.cx), ty(zi.cz), zi.r * k, 0, Math.PI * 2);
      ctx.fillStyle = zi.floorA;
      ctx.globalAlpha = 0.92;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = zi.color;
      ctx.lineWidth = Math.max(1.4, k * 0.9);
      ctx.stroke();
      /* 경계 절벽 링 */
      ctx.beginPath();
      ctx.arc(tx(zi.cx), ty(zi.cz), (zi.r - 1) * k, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(24,32,44,0.45)';
      ctx.lineWidth = Math.max(1, k * 0.7);
      ctx.stroke();
    }
    /* 마을 */
    ctx.beginPath(); ctx.arc(tx(0), ty(0), 22 * k, 0, Math.PI * 2);
    ctx.fillStyle = '#95D5B2'; ctx.fill();
    ctx.strokeStyle = '#2F855A'; ctx.lineWidth = Math.max(1.6, k); ctx.stroke();
    ctx.beginPath(); ctx.arc(tx(0), ty(0), this.plazaR * k, 0, Math.PI * 2);
    ctx.fillStyle = '#D9D4C8'; ctx.fill();
    /* 길: 스포크 + 순환로 */
    ctx.strokeStyle = pastel ? '#C9A56A' : '#B98A4E';
    ctx.lineWidth = Math.max(1.6, k * 1.5);
    ctx.lineCap = 'round';
    for (const sp of (this.spokes || [])){
      ctx.beginPath();
      for (let i = 0; i <= 16; i++){
        const p = sp.curve.getPointAt(i / 16);
        if (i === 0) ctx.moveTo(tx(p.x), ty(p.z)); else ctx.lineTo(tx(p.x), ty(p.z));
      }
      ctx.stroke();
    }
    ctx.save();
    ctx.setLineDash([Math.max(2, k * 2.4), Math.max(2, k * 1.8)]);
    ctx.beginPath();
    ctx.arc(tx(0), ty(0), 30 * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    /* 바다 + 모래 */
    ctx.beginPath();
    ctx.moveTo(tx(-140), ty(-150));
    for (let z = -150; z <= 160; z += 3) ctx.lineTo(tx(this.getCoastlineX(z)), ty(z));
    ctx.lineTo(tx(-140), ty(160));
    ctx.closePath();
    ctx.fillStyle = pastel ? '#7DD3FC' : '#2E8BC0';
    ctx.fill();
    ctx.beginPath();
    for (let z = -150; z <= 160; z += 3){
      const px = tx(this.getCoastlineX(z));
      if (z === -150) ctx.moveTo(px, ty(z)); else ctx.lineTo(px, ty(z));
    }
    for (let z = 160; z >= -150; z -= 3) ctx.lineTo(tx(this.getCoastlineX(z) + 4.6), ty(z));
    ctx.closePath();
    ctx.fillStyle = '#F4D35E'; ctx.fill();
    /* 무인도 */
    ctx.beginPath();
    ctx.arc(tx(this.island.x), ty(this.island.z), Math.max(3, this.island.r * k), 0, Math.PI * 2);
    ctx.fillStyle = '#F4D35E'; ctx.fill();
    ctx.strokeStyle = '#B45309'; ctx.lineWidth = Math.max(1, k * 0.6); ctx.stroke();
    /* 관문 다리 */
    for (const zi of ZS){
      const b = this.zoneBasis(zi);
      const half = this.gateW / 2 * k;
      const px = tx(zi.gate.x), pz = ty(zi.gate.z);
      const ux = b.vx * half, uz = b.vz * half;
      ctx.beginPath();
      ctx.moveTo(px - ux, pz - uz); ctx.lineTo(px + ux, pz + uz);
      ctx.strokeStyle = 'rgba(255,244,214,0.95)';
      ctx.lineWidth = Math.max(2.4, k * 1.8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(24,32,44,0.75)';
      ctx.lineWidth = Math.max(0.8, k * 0.5);
      ctx.stroke();
    }
  },

  drawMinimap(ctx, hero, enemies, boss, size){
    if (NH.Dungeon && NH.Dungeon.active){ NH.Dungeon.drawMinimap(ctx, hero, enemies, size); return; }
    const S = size || 120;
    const dpr = 2;
    ctx.clearRect(0, 0, S * dpr, S * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    /* 배경 */
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = '#0B1220'; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); ctx.clip();
    const range = 38;
    const k = S / (range * 2);
    const cx = hero ? hero.pos.x : 0, cz = hero ? hero.pos.z : 0;
    this._mapPaint(ctx, S, cx, cz, range, { pastel: true });
    const tx = x => S / 2 + (x - cx) * k;
    const ty = z => S / 2 + (z - cz) * k;
    /* 마커 여백: 미니맵 반지름의 82% 안쪽으로 클램프 */
    const RM = (S / 2 - 2) * 0.82;
    const cp = (px, pz) => {
      const dx = px - S / 2, dz = pz - S / 2, d = Math.hypot(dx, dz);
      if (d <= RM) return [px, pz];
      const kk = RM / d;
      return [S / 2 + dx * kk, S / 2 + dz * kk];
    };

    /* 몬스터 */
    for (const e of (enemies || [])){
      if (!e.alive) continue;
      if (Math.abs(e.pos.x - cx) > range + 6 || Math.abs(e.pos.z - cz) > range + 6) continue;
      const ep = cp(tx(e.pos.x), ty(e.pos.z));
      const ex = ep[0], ez = ep[1];
      if (e.isBoss || e.isElite){
        ctx.beginPath();
        ctx.arc(ex, ez, e.isBoss ? 6 : 4.6, 0, Math.PI * 2);
        ctx.fillStyle = '#DC2626'; ctx.fill();
        ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2; ctx.stroke();
        /* 해골(별) 마커 */
        ctx.fillStyle = '#fff';
        const rr = e.isBoss ? 3.2 : 2.4;
        ctx.beginPath();
        for (let i = 0; i < 5; i++){
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          const a2 = a + Math.PI / 5;
          ctx.lineTo(ex + Math.cos(a) * rr, ez + Math.sin(a) * rr);
          ctx.lineTo(ex + Math.cos(a2) * rr * 0.45, ez + Math.sin(a2) * rr * 0.45);
        }
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(ex, ez, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444'; ctx.fill();
        ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    }
    /* 현재 퀘스트 목표 */
    const q = NH.Progress.quest();
    let qt = null;
    if (q){
      if (q.type === 'supply' && NH.World.town) qt = { x: NH.World.town.forge.x, z: NH.World.town.forge.z };
      else if (q.type === 'wood' || q.type === 'ore'){
        let best = null, bd = 1e9;
        for (const n of this.nodes){
          if (!n.alive) continue;
          if (q.type === 'wood' ? !this.isTreeKind(n.kind) : n.kind !== 'ore') continue;
          const d = Math.hypot(n.x - cx, n.z - cz);
          if (d < bd){ bd = d; best = n; }
        }
        if (best) qt = { x: best.x, z: best.z };
      } else if (q.type === 'kill'){
        let best = null, bd = 1e9;
        for (const e of (enemies || [])){
          if (!e.alive) continue;
          const d = Math.hypot(e.pos.x - cx, e.pos.z - cz);
          if (d < bd){ bd = d; best = e; }
        }
        if (best) qt = { x: best.pos.x, z: best.pos.z };
      } else if (q.type === 'boss'){
        const zi = Math.min(NH_DATA.ZONES.length, Math.max(1, q.target));
        const bz = NH_DATA.ZONES[zi - 1].boss;
        qt = { x: bz.x, z: bz.z };
      } else if (q.type === 'build' || q.type === 'settle'){
        qt = { x: 0, z: 0 };
      }
    }
    if (qt){
      let qx = tx(qt.x), qz = ty(qt.z);
      const dxq = qx - S / 2, dzq = qz - S / 2;
      const distq = Math.hypot(dxq, dzq);
      const lim = RM - 6;
      if (distq > lim){
        const a = Math.atan2(dzq, dxq);
        qx = S / 2 + Math.cos(a) * lim; qz = S / 2 + Math.sin(a) * lim;
        /* 테두리 고정 노란 화살표 */
        ctx.save();
        ctx.translate(qx, qz); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -4.6); ctx.lineTo(-4, 4.6);
        ctx.closePath();
        ctx.fillStyle = '#FDE047'; ctx.fill();
        ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.restore();
      } else {
        const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 240);
        ctx.beginPath(); ctx.arc(qx, qz, 6 + pulse * 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(253,224,71,' + (0.35 + pulse * 0.3) + ')'; ctx.fill();
        ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        for (let i = 0; i < 5; i++){
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          const a2 = a + Math.PI / 5;
          ctx.lineTo(qx + Math.cos(a) * 4, qz + Math.sin(a) * 4);
          ctx.lineTo(qx + Math.cos(a2) * 1.8, qz + Math.sin(a2) * 1.8);
        }
        ctx.closePath(); ctx.fill();
      }
    }
    /* 플레이어 (중앙 순백 화살표 + 검은 테두리) */
    ctx.save();
    ctx.translate(S / 2, S / 2);
    ctx.rotate(hero ? -hero.facing + Math.PI : 0);
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6.4, 6); ctx.lineTo(0, 3.2); ctx.lineTo(-6.4, 6);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.restore();
    ctx.restore();
    /* 프레임 */
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#090d16'; ctx.lineWidth = 3.4; ctx.stroke();
    /* N */
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 9px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', S / 2, 9);
    ctx.restore();
  },

  /* 큰 전체 지도 (미니맵 터치) */
  drawWorldMap(ctx, S, dprIn){
    const dpr = dprIn || Math.min(2, window.devicePixelRatio || 1);
    ctx.clearRect(0, 0, S * dpr, S * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    /* 월드 범위: x -70..140, z -114..132 */
    const x0 = -70, x1 = 140, z0 = -114, z1 = 132;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const range = Math.max((x1 - x0), (z1 - z0)) / 2;
    const k = (S - 12) / (range * 2);
    const tx = x => S / 2 + (x - cx) * k;
    const ty = z => S / 2 + (z - cz) * k;
    ctx.fillStyle = '#0B1220'; ctx.fillRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, S, S, 14); else ctx.rect(0, 0, S, S);
    ctx.clip();
    this._paintWorld(ctx, tx, ty, k, { pastel: true });
    const ZS = NH_DATA.ZONES;
    const st = (NH.Progress && NH.Progress.state) || { zoneMax: 1 };
    /* 구역 라벨 + 레벨 */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const zi of ZS){
      const px = tx(zi.cx), py = ty(zi.cz);
      const lightFloor = (zi.id === 5);
      const mainInk = lightFloor ? '#12303F' : '#FFFFFF';
      const subInk = lightFloor ? 'rgba(18,48,63,0.8)' : 'rgba(255,255,255,0.82)';
      ctx.font = 'bold 9px Jua, sans-serif';
      ctx.fillStyle = 'rgba(9,13,22,0.45)';
      ctx.fillText(zi.short, px + 0.6, py - 7.4);
      ctx.fillStyle = mainInk;
      ctx.fillText(zi.short, px, py - 8);
      ctx.font = 'bold 7px Jua, sans-serif';
      ctx.fillStyle = lightFloor ? 'rgba(255,255,255,0.6)' : 'rgba(9,13,22,0.7)';
      ctx.fillText(zi.lvLabel, px, py + 8.6);
      ctx.fillStyle = lightFloor ? '#12303F' : '#FFF7D6';
      ctx.fillText(zi.lvLabel, px, py + 8);
      ctx.font = '6px Jua, sans-serif';
      ctx.fillStyle = subInk;
      ctx.fillText(zi.name.length > 8 ? zi.name.slice(0, 8) + '…' : zi.name, px, py + 19);
      /* 보스 마커 */
      const bx = tx(zi.boss.x), by = ty(zi.boss.z);
      ctx.beginPath(); ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = '#B91C1C'; ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.6; ctx.stroke();
      /* 해골 눈 */
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(bx - 1.6, by - 0.8, 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + 1.6, by - 0.8, 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(bx - 1.4, by + 1.4, 2.8, 0.9);
      /* 관문: 해금 여부 */
      const gx = tx(zi.gate.x), gy = ty(zi.gate.z);
      const open = zi.id === 1 || st.zoneMax >= zi.id;
      ctx.beginPath(); ctx.arc(gx, gy, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = open ? '#22C55E' : '#64748B'; ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.2; ctx.stroke();
      if (!open){
        ctx.fillStyle = '#0B1220';
        ctx.fillRect(gx - 1.1, gy - 0.4, 2.2, 1.8);
        ctx.strokeStyle = '#0B1220'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(gx, gy - 0.5, 0.9, Math.PI, 0); ctx.stroke();
      }
    }
    /* 마을 라벨 + 5대 거점 */
    const mx = tx(0), my = ty(0);
    ctx.font = 'bold 9px Jua, sans-serif';
    ctx.fillStyle = 'rgba(9,13,22,0.6)'; ctx.fillText('마을', mx + 0.6, my + 0.6);
    ctx.fillStyle = '#14532D'; ctx.fillText('마을', mx, my);
    const hubs = [[this.hubs.shop.x, this.hubs.shop.z, '#FFB703'], [this.hubs.forge.x, this.hubs.forge.z, '#E63946'],
                  [this.hubs.barn.x, this.hubs.barn.z, '#CCD5AE'], [this.hubs.factory.x, this.hubs.factory.z, '#E09F3E'],
                  [this.hubs.wheat.x, this.hubs.wheat.z, '#F2CC8F'], [0, -7.6, '#A855F7']];
    for (const h of hubs){
      ctx.beginPath(); ctx.arc(tx(h[0]), ty(h[1]), 2.4, 0, Math.PI * 2);
      ctx.fillStyle = h[2]; ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1; ctx.stroke();
    }
    /* 마을 확대 인셋 (거점 이름까지 한눈에)
       11차 D: 우상단 X(닫기) 버튼과 겹치지 않도록 좌하단으로 이동 */
    const IW = Math.min(96, S * 0.27), IX = 8, IY = S - IW - 8;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(IX, IY, IW, IW, 10); else ctx.rect(IX, IY, IW, IW);
    ctx.fillStyle = 'rgba(10,16,28,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.clip();
    const ik = IW / 46;
    const itx = x => IX + IW / 2 + x * ik;
    const ity = z => IY + IW / 2 + z * ik;
    ctx.fillStyle = '#95D5B2';
    ctx.beginPath(); ctx.arc(itx(0), ity(0), 22 * ik, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D9D4C8';
    ctx.beginPath(); ctx.arc(itx(0), ity(0), this.plazaR * ik, 0, Math.PI * 2); ctx.fill();
    const HUBLBL = [
      [this.hubs.shop.x, this.hubs.shop.z, '상점', '#FFB703'],
      [this.hubs.forge.x, this.hubs.forge.z, '대장간', '#E63946'],
      [this.hubs.barn.x, this.hubs.barn.z, '창고', '#CCD5AE'],
      [this.hubs.factory.x, this.hubs.factory.z, '공장', '#E09F3E'],
      [this.hubs.wheat.x, this.hubs.wheat.z, '밀밭', '#F2CC8F'],
      [0, -7.6, '포털', '#C084FC']
    ];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const h of HUBLBL){
      const px = itx(h[0]), py = ity(h[1]);
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = h[3]; ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.font = 'bold 6px Jua, sans-serif';
      ctx.fillStyle = 'rgba(9,13,22,0.85)';
      ctx.fillText(h[2], px, py - 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(h[2], px, py - 6.6);
    }
    ctx.restore();
    ctx.font = 'bold 6.5px Jua, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('마을 확대', IX + IW / 2, IY + IW - 7);
    /* 바다 · 무인도 */
    ctx.font = 'bold 7px Jua, sans-serif';
    ctx.fillStyle = '#0C4A6E';
    ctx.fillText('바다', Math.max(20, tx(this.beach.baseX - 20)), ty(-30));
    ctx.fillStyle = '#78350F';
    ctx.fillText('무인도', tx(this.island.x), ty(this.island.z) + 15);
    /* 현재 위치 */
    const hero = NH.Hero;
    if (hero){
      const px = tx(hero.pos.x), py = ty(hero.pos.z);
      ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-hero.facing + Math.PI);
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.4, 5.4); ctx.lineTo(0, 3); ctx.lineTo(-5.4, 5.4); ctx.closePath();
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = '#090d16'; ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, S - 3, S - 3);
    ctx.restore();
  }

};
