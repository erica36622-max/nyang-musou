/* ============================================================
 * 냥이 무쌍 · 8차: 고양이 기사 하이브리드 (Knight.glb 몸통 + SD 고양이 머리)
 * - Knight.glb: 몸통·망토·팔다리·1H_Sword·Badge_Shield 유지
 * - Knight_Head / Knight_Helmet / 2H_Sword / Offhand / 중복 방패 숨김
 * - 전 해상도 MeshToonMaterial + #111827 카툰 외곽선 통일
 * - Idle / Run / Attack 실제 애니메이션 연동
 * - 장비(투구·갑옷·방패·망토·부적) 외형 실제 장착
 * ============================================================ */
window.NH = window.NH || {};

NH.Knight = {
  VER: 'v8.1',
  URL: 'assets/models/Knight.glb',
  INK: '#111827',
  _cache: null,
  _queue: null,
  _loading: false,

  /* 한 번만 로드 후 콜백 대기열 처리 (실패 시 null 전달 → 절차적 고양이 유지) */
  load(cb){
    if (this._cache){ try { cb(this._cache); } catch (e){ console.warn(e); } return; }
    this._queue = this._queue || [];
    if (cb) this._queue.push(cb);
    if (this._loading) return;
    if (!THREE.GLTFLoader){
      const q = this._queue; this._queue = [];
      q.forEach(f => { try { f(null); } catch (e){ console.warn(e); } });
      return;
    }
    this._loading = true;
    const loader = new THREE.GLTFLoader();
    loader.load(this.URL, (gltf) => {
      this._cache = gltf; this._loading = false;
      const q = this._queue; this._queue = [];
      q.forEach(f => { try { f(gltf); } catch (e){ console.warn(e); } });
    }, undefined, (err) => {
      console.warn('[knight] load failed', err && err.message);
      this._loading = false;
      const q = this._queue; this._queue = [];
      q.forEach(f => { try { f(null); } catch (e){ console.warn(e); } });
    });
  },

  /* 미리보기용 별도 인스턴스 로드 (스킨 메쉬는 복제가 아니라 재파싱) */
  loadFresh(cb){
    if (!THREE.GLTFLoader) { cb(null); return; }
    const loader = new THREE.GLTFLoader();
    loader.load(this.URL, g => cb(g), undefined, () => cb(null));
  },

  /* SD 고양이 머리 (얼굴 대비 또렷: 크림 톤·눈·코·ω입·수염·볼터치) */
  buildCatHead(){
    const G = new THREE.Group();
    const furC = '#FFE0B8';
    const fur = NH.Parts.clay(furC, { roughness: 0.66 });
    const furShade = NH.Parts.clay('#F7D3A8', { roughness: 0.7 });
    const muzzleMat = NH.Parts.clay('#FFF6E8', { roughness: 0.6 });
    const pinkMat = NH.Parts.clay('#F9A8C0', { roughness: 0.62 });
    const inkMat = new THREE.MeshBasicMaterial({ color: this.INK });
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#231A33' });
    const whiteMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });

    const head = NH.Parts.sph(0.30, fur, 24);
    head.scale.set(1.1, 0.97, 1.0);
    G.add(head);
    /* 볼 살 (턱선 보강) */
    const cheekL = NH.Parts.sph(0.105, furShade, 12);
    cheekL.position.set(-0.185, -0.075, 0.16); cheekL.scale.set(1, 0.86, 0.75);
    G.add(cheekL);
    const cheekR = cheekL.clone(); cheekR.position.x = 0.185; G.add(cheekR);

    const muzzle = NH.Parts.sph(0.125, muzzleMat, 16);
    muzzle.position.set(0, -0.082, 0.225); muzzle.scale.set(1.16, 0.86, 0.8);
    G.add(muzzle);

    /* 코 */
    const nose = NH.Parts.cone(0.042, 0.05, pinkMat, 3);
    nose.position.set(0, -0.022, 0.315);
    nose.rotation.set(Math.PI * 0.5, 0, Math.PI);
    G.add(nose);

    /* ω 입 (작은 반원 두 개) */
    const mouthMat = new THREE.MeshBasicMaterial({ color: '#7A3B2E' });
    for (const s of [-1, 1]){
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0075, 6, 14, Math.PI), mouthMat);
      arc.position.set(s * 0.031, -0.085, 0.318);
      arc.rotation.z = Math.PI;
      G.add(arc);
    }

    /* 눈 (검은 테두리 + 큰 눈알 + 하이라이트 2개) */
    for (const s of [-1, 1]){
      const rim = NH.Parts.sph(0.078, inkMat, 14);
      rim.position.set(s * 0.118, 0.062, 0.238); rim.scale.set(0.94, 1.12, 0.55);
      G.add(rim);
      const eye = NH.Parts.sph(0.066, eyeMat, 14);
      eye.position.set(s * 0.118, 0.062, 0.262); eye.scale.set(0.92, 1.1, 0.5);
      G.add(eye);
      const hi = NH.Parts.sph(0.026, whiteMat, 8);
      hi.position.set(s * 0.098, 0.092, 0.30);
      G.add(hi);
      const hi2 = NH.Parts.sph(0.013, whiteMat, 6);
      hi2.position.set(s * 0.142, 0.032, 0.30);
      G.add(hi2);
      /* 분홍 볼터치 */
      const blush = NH.Parts.sph(0.058, NH.Parts.clay('#F9A8C0', { transparent: true, opacity: 0.55, roughness: 0.9 }), 10);
      blush.position.set(s * 0.205, -0.048, 0.215); blush.scale.set(1.1, 0.62, 0.3);
      G.add(blush);
    }

    /* 수염 */
    const whMat = new THREE.MeshBasicMaterial({ color: '#9A7550', transparent: true, opacity: 0.75 });
    for (const s of [-1, 1]){
      for (let i = 0; i < 3; i++){
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0035, 0.2, 4), whMat);
        w.position.set(s * 0.21, -0.075 + i * 0.042, 0.27);
        w.rotation.z = Math.PI / 2 - s * (0.3 + i * 0.14);
        w.rotation.y = s * 0.42;
        G.add(w);
      }
    }

    /* 귀 */
    for (const s of [-1, 1]){
      const earG = new THREE.Group();
      earG.position.set(s * 0.185, 0.275, 0.0);
      earG.rotation.z = -s * 0.28;
      const ear = NH.Parts.cone(0.132, 0.30, fur, 14);
      ear.position.y = 0.13;
      earG.add(ear);
      const inner = NH.Parts.cone(0.078, 0.185, pinkMat, 12);
      inner.position.set(0, 0.115, 0.055);
      earG.add(inner);
      const edge = new THREE.Mesh(new THREE.ConeGeometry(0.142, 0.32, 14), inkMat);
      edge.position.y = 0.13;
      edge.scale.setScalar(1.02);
      /* 뒤집힌 헐 외곽선 */
      edge.material = new THREE.MeshBasicMaterial({ color: this.INK, side: THREE.BackSide });
      earG.add(edge);
      G.add(earG);
      if (s < 0) G.userData.earL = earG; else G.userData.earR = earG;
    }

    /* 머리 외곽선 */
    const haloEdge = new THREE.Mesh(new THREE.SphereGeometry(0.30, 24, 20), new THREE.MeshBasicMaterial({ color: this.INK, side: THREE.BackSide }));
    haloEdge.scale.set(1.14, 1.03, 1.05);
    G.add(haloEdge);

    /* 장비 부착 지점 (투구·왕관) */
    const helmSocket = new THREE.Group();
    helmSocket.position.set(0, 0.12, 0);
    G.add(helmSocket);
    G.userData.helmSocket = helmSocket;

    return G;
  },

  /* 몸통 메쉬 → MeshToonMaterial + 두꺼운 카툰 외곽선 */
  toonify(meshes){
    const grad = NH.Parts.gradientMap();
    for (const mesh of meshes){
      const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const map = src && src.map ? src.map : null;
      if (map && 'encoding' in map) map.encoding = THREE.sRGBEncoding;
      const mat = new THREE.MeshToonMaterial({
        color: 0xffffff,
        gradientMap: grad,
        map: map || null,
        transparent: !!(src && src.transparent),
        opacity: src && src.opacity != null ? src.opacity : 1
      });
      mat.userData.baseColor = new THREE.Color(0xffffff);
      mat.userData.knightMat = true;
      mesh.material = mat;
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.userData.noOutline = false;
      mesh.frustumCulled = false;
    }
  },

  /* 정점 노멀 방향으로 살짝 부풀린 외곽선 지오메트리 (리지드 파츠 완벽 대응) */
  outlineGeometry(geo, thick){
    const g = geo.clone();
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    if (!pos) return null;
    let t = thick;
    if (t == null){
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const r = geo.boundingSphere ? geo.boundingSphere.radius : 0.2;
      t = Math.min(0.02, Math.max(0.005, r * 0.05));
    }
    if (nor){
      for (let i = 0; i < pos.count; i++){
        pos.setXYZ(i, pos.getX(i) + nor.getX(i) * t, pos.getY(i) + nor.getY(i) * t, pos.getZ(i) + nor.getZ(i) * t);
      }
      pos.needsUpdate = true;
    }
    return g;
  },

  addSkinnedOutlines(root, thick){
    const ink = new THREE.MeshBasicMaterial({ color: this.INK, side: THREE.BackSide, depthWrite: true });
    const list = [];
    root.traverse(o => { if (o.isMesh && !o.userData.isOutline && !o.userData.noOutline) list.push(o); });
    const cache = new Map();
    for (const mesh of list){
      const geo = mesh.geometry;
      if (!geo) continue;
      /* 숨긴 파츠(사람 머리·투구·중복 무기)는 상위 노드가 꺼져 있으므로 외곽선도 만들지 않는다 */
      let hid = false;
      let pn = mesh;
      while (pn){ if (pn.visible === false){ hid = true; break; } pn = pn.parent; }
      if (hid) continue;
      let outGeo = cache.get(geo);
      if (!outGeo){
        outGeo = this.outlineGeometry(geo, thick == null ? null : thick);
        cache.set(geo, outGeo);
      }
      if (!outGeo) continue;
      /* 9-2차: 스킨 메쉬는 SkinnedMesh 외곽선으로 만들어야 본 포즈를 따라간다.
         (기존 Mesh 외곽선은 바인드 포즈=T포즈에 굳어 어깨 양옆으로 검은 원통이 튀어나왔다) */
      let out;
      if (mesh.isSkinnedMesh && mesh.skeleton){
        out = new THREE.SkinnedMesh(outGeo, ink);
        out.bindMode = mesh.bindMode || 'attached';
        out.bind(mesh.skeleton, mesh.bindMatrix);
      } else {
        out = new THREE.Mesh(outGeo, ink);
      }
      out.position.copy(mesh.position);
      out.quaternion.copy(mesh.quaternion);
      out.scale.copy(mesh.scale);
      out.frustumCulled = false;
      out.castShadow = false;
      out.receiveShadow = false;
      out.renderOrder = (mesh.renderOrder || 0) - 1;
      out.userData.isOutline = true;
      out.userData.srcMesh = mesh;
      mesh.userData.outline = out;
      mesh.parent.add(out);
      this._outlines = this._outlines || [];
      this._outlines.push(out);
    }
  },

  /* 미리보기에서 쓰는 모델을 히어로에 연결 (최초 1회) */
  attach(hero){
    this.load((gltf) => {
      if (!gltf || !hero || !hero.rig) return;
      try {
        const km = this.buildModel(gltf, {});
        const old = hero.rig.root;
        const scene = NH.World.scene;
        if (old && old.parent) old.parent.remove(old);
        scene.add(km.rig.root);
        km.rig.root.position.copy(hero.pos);
        km.rig.root.rotation.y = hero.facing;
        hero.model = km;
        hero.rig = km.rig;
        hero.mats = km.mats;
        hero.useKnight = true;
        /* 9-1차: 2배 커진 주인공 스케일을 기사 모델에도 동일 적용 */
        km.rig.root.scale.setScalar(NH.Hero && NH.Hero.SCALE ? NH.Hero.SCALE : 1);
        try { hero.refreshWeapons(false); } catch (e){ console.warn(e); }
        if (NH.Gear){ try { NH.Gear.refresh(); } catch (e){ console.warn(e); } }
      } catch (e){ console.warn('[knight] attach failed', e); }
    });
  },

  /* ============================================================
   * 모델 조립 — NH.Hero 모델과 동일한 API를 노출한다
   * ============================================================ */
  buildModel(gltf, opts){
    const o = opts || {};
    const rig = {
      isKnight: true, root: new THREE.Group(), subWeapons: [], weaponMesh: null,
      catHeight: 1.62, rangeRing: null, socket: null, headGear: []
    };
    const root = rig.root;
    const inner = new THREE.Group();
    root.add(inner);
    const src = gltf.scene;
    inner.add(src);

    /* ---- 사람 머리·투구·중복 무기/방패 숨김 ---- */
    const HIDE = ['Knight_Head', 'Knight_Helmet', '2H_Sword', '1H_Sword_Offhand', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield'];
    const found = {};
    src.traverse(n => {
      if (HIDE.indexOf(n.name) >= 0){ n.visible = false; found[n.name] = n; }
    });
    /* 9-1차: GLB 기본 무기·방패 슬롯 전체 숨김 (게임 무기를 소켓에 따로 장착) */
    let refWeapon = null;
    for (const hn of ['handslotl', 'handslotr', 'handslot.l', 'handslot.r']){
      src.traverse(n => {
        if (n.name !== hn) return;
        /* 뼈 자체는 살려 두고(무기 소켓 부모) GLB 기본 무기 메쉬만 숨긴다 */
        n.traverse(o => {
          if (o.isMesh && o !== n) o.visible = false;
          if (o.name === '1H_Sword' && !refWeapon) refWeapon = o;
        });
      });
    }

    /* ---- 메쉬 수집 ---- */
    const meshes = [];
    src.traverse(n => { if (n.isMesh) meshes.push(n); });
    this.toonify(meshes);
    this.addSkinnedOutlines(src, null);

    /* ---- 크기 정규화 (키 1.62m, 발이 y=0) ---- */
    src.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(src);
    let h = Math.max(0.001, box.max.y - box.min.y);
    src.scale.multiplyScalar(1.62 / h);
    src.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(src);
    src.position.y -= box.min.y;
    src.position.x -= (box.min.x + box.max.x) / 2;
    src.position.z -= (box.min.z + box.max.z) / 2;

    /* ---- 주요 본 ---- */
    const bones = {};
    src.traverse(n => {
      if (n.isBone && ['head', 'chest', 'spine', 'hips', 'hand.r', 'hand.l', 'handslot.r', 'handslot.l', 'upperarm.l', 'upperarm.r',
        'handr', 'handl', 'handslotr', 'handslotl', 'upperarmr', 'upperarml'].indexOf(n.name) >= 0){
        bones[n.name] = n;
      }
    });
    /* 이름 별칭 (GLB에 점 없는 본 이름) */
    const alias = { 'hand.r': 'handr', 'hand.l': 'handl', 'handslot.r': 'handslotr', 'handslot.l': 'handslotl', 'upperarm.r': 'upperarmr', 'upperarm.l': 'upperarml' };
    for (const k in alias) if (!bones[k] && bones[alias[k]]) bones[k] = bones[alias[k]];
    rig.bones = bones;
    rig.headBone = bones['head'] || null;
    rig.chestBone = bones['chest'] || null;

    /* ---- SD 고양이 머리 결합 ---- */
    const catHead = this.buildCatHead();
    const headBone = bones['head'];
    if (headBone){
      /* 사람 머리 크기에 맞춰 축소/이동 */
      const HP = window.__KNIGHT_HEAD || {};
      catHead.scale.setScalar(HP.scale == null ? 0.92 : HP.scale);
      catHead.position.set(HP.x || 0, HP.y == null ? 0.27 : HP.y, HP.z == null ? 0.03 : HP.z);
      headBone.add(catHead);
    } else {
      catHead.position.set(0, 1.45, 0);
      root.add(catHead);
    }
    rig.catHead = catHead;
    rig.earL = catHead.userData.earL;
    rig.earR = catHead.userData.earR;

    /* ---- 무기 소켓 (오른손) ---- */
    const wslot = bones['handslot.r'];
    const socket = new THREE.Group();
    if (wslot){
      /* GLB 기본 검의 손 기준 트랜스폼을 그대로 소켓 기준으로 사용 */
      if (refWeapon){
        socket.position.copy(refWeapon.position);
        socket.quaternion.copy(refWeapon.quaternion);
        socket.rotateZ(-Math.PI / 2);
        socket.rotateX(0.08);
        const wrap = new THREE.Group();
        wrap.add(socket);
        wslot.add(wrap);
        rig.socketWrap = wrap;
      } else {
        socket.position.set(0, 0, 0);
        socket.rotation.set(0, Math.PI, 0);
        wslot.add(socket);
      }
    } else {
      socket.position.set(0.36, 0.9, 0.1);
      root.add(socket);
    }
    rig.socket = socket;

    /* ---- 기본 검(1H_Sword)은 장비 무기가 없을 때만 보인다 ---- */
    rig.defaultSword = found['1H_Sword_Offhand'] || null;
    rig.glbSword = null;
    src.traverse(n => { if (n.name === '1H_Sword') rig.glbSword = n; });

    /* ---- 방패: 원본 배지 방패는 숨기고 장비 외형을 따로 장착 ---- */
    let shieldNode = null;
    src.traverse(n => { if (n.name === 'Badge_Shield') shieldNode = n; });
    rig.shieldNode = shieldNode;
    rig.shieldMats = [];
    if (shieldNode) shieldNode.visible = false;
    const lslot = bones['handslot.l'];
    if (lslot){
      const sSocket = new THREE.Group();
      sSocket.position.set(0, 0, 0);
      sSocket.rotation.set(0, 0, 0);
      lslot.add(sSocket);
      rig.shieldSocket = sSocket;
    } else rig.shieldSocket = root;

    /* ---- 망토 ---- */
    let capeNode = null;
    src.traverse(n => { if (n.name === 'Knight_Cape') capeNode = n; });
    rig.capeNode = capeNode;
    rig.capeMats = [];
    if (capeNode){
      capeNode.traverse(m => { if (m.isMesh){
        const mat = new THREE.MeshToonMaterial({ color: '#B91C1C', gradientMap: NH.Parts.gradientMap() });
        m.material = mat; rig.capeMats.push(mat);
      }});
    }

    /* ---- 몸통(갑옷) 틴트 대상 ---- */
    rig.bodyMats = meshes.map(m => m.material).filter(m => m && m.userData && m.userData.knightMat);

    /* ---- 애니메이션 ---- */
    const mixer = new THREE.AnimationMixer(src);
    const clips = {};
    (gltf.animations || []).forEach(c => { clips[c.name] = c; });
    const mk = (name) => {
      const c = clips[name];
      if (!c) return null;
      const a = mixer.clipAction(c);
      a.enabled = true;
      return a;
    };
    const A = {
      idle: mk('Idle') || mk('Unarmed_Idle'),
      run: mk('Running_A') || mk('Walking_A'),
      walk: mk('Walking_A'),
      slash: mk('1H_Melee_Attack_Slice_Horizontal') || mk('1H_Melee_Attack_Chop'),
      smash: mk('1H_Melee_Attack_Chop') || mk('1H_Melee_Attack_Slice_Diagonal'),
      shot: mk('1H_Ranged_Shoot') || mk('1H_Ranged_Shooting'),
      cast: mk('Spellcast_Shoot') || mk('1H_Ranged_Shoot'),
      hit: mk('Hit_A'),
      dodge: mk('Dodge_Forward')
    };
    rig.actions = A;
    let cur = null;
    const setLoco = (a, fade) => {
      if (!a || cur === a) return;
      a.reset();
      a.setLoop(THREE.LoopRepeat, Infinity);
      a.setEffectiveTimeScale(1);
      a.setEffectiveWeight(1);
      a.fadeIn(fade == null ? 0.18 : fade).play();
      if (cur) cur.fadeOut(fade == null ? 0.18 : fade);
      cur = a;
    };
    let atkAction = null, atkT = 0;
    const locoName = () => (rig.moving ? A.run : A.idle);

    /* ---- 사거리 링 ---- */
    const ringCanvas = document.createElement('canvas');
    ringCanvas.width = ringCanvas.height = 256;
    const rx = ringCanvas.getContext('2d');
    rx.clearRect(0, 0, 256, 256);
    rx.strokeStyle = 'rgba(255,255,255,0.95)';
    rx.lineWidth = 9; rx.lineCap = 'round';
    for (let i = 0; i < 26; i++){
      const a0 = (i / 26) * Math.PI * 2;
      rx.beginPath(); rx.arc(128, 128, 120, a0, a0 + 0.11); rx.stroke();
    }
    const ringTex = new THREE.CanvasTexture(ringCanvas);
    const rangeRing = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({ map: ringTex, color: 0x9fe8ff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
    );
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = 0.05;
    root.add(rangeRing);
    rig.rangeRing = rangeRing;
    /* 9-6차: 사거리 링 대비 보강 — 짙은 보조 링 */
    const rangeDark = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({ map: ringTex, color: 0x141024, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    rangeDark.rotation.x = -Math.PI / 2;
    rangeDark.position.y = 0.046;
    rangeDark.scale.setScalar(1.035);
    root.add(rangeDark);
    rig.rangeDark = rangeDark;

    /* ============================================================
     * 스킨/장비 부착 앵커 (기본 스킨 아키텍처)
     *  - 이후 모든 무기·방어구·장식(투구/귀장식/견갑/목줄/꼬리리본)과
     *    다른 스킨·염색을 이 앵커 위에 얹으면 기본 스킨을 건드리지 않는다.
     *  slots: head / earL / earR / neck / shoulderL / shoulderR / handR(무기)
     *         handL(방패) / body / back(망토) / tail / feet
     * ============================================================ */
    const anchors = {
      head: catHead,
      headTop: (catHead.userData.helmSocket || catHead),
      earL: rig.earL || catHead,
      earR: rig.earR || catHead,
      neck: (bones['chest'] ? (rig.neckSocket || (rig.neckSocket = (() => { const g = new THREE.Group(); g.name = 'anchor_neck'; g.position.set(0, 0.34, 0.06); bones['chest'].add(g); return g; })())) : root),
      shoulderL: (rig.shoulderSocketL || (rig.shoulderSocketL = (() => { const g = new THREE.Group(); g.name = 'anchor_shoulderL'; g.position.set(-0.22, 0.3, 0.02); (bones['chest'] || root).add(g); return g; })())),
      shoulderR: (rig.shoulderSocketR || (rig.shoulderSocketR = (() => { const g = new THREE.Group(); g.name = 'anchor_shoulderR'; g.position.set(0.22, 0.3, 0.02); (bones['chest'] || root).add(g); return g; })())),
      handR: socket,
      handL: rig.shieldSocket || root,
      body: (bones['chest'] || root),
      back: (bones['chest'] || root),
      tail: (rig.tailSocket || (rig.tailSocket = (() => { const g = new THREE.Group(); g.name = 'anchor_tail'; g.position.set(0, 0.02, -0.22); (bones['hips'] || root).add(g); return g; })())),
      feet: root
    };
    rig.anchors = anchors;
    /* 기본 스킨 머티리얼(몸통)과 장비 머티리얼을 분리 노출 */
    rig.baseMats = rig.bodyMats.slice();
    rig.gearMats = [];
    rig.attachPart = (slot, obj) => {
      const a = anchors[slot] || anchors.body;
      a.add(obj);
      return obj;
    };
    rig.setDye = (color) => {
      for (const m of rig.baseMats) if (m.color) m.color.set(color);
    };
    rig.resetDye = () => {
      for (const m of rig.baseMats) if (m.color) m.color.set('#FFFFFF');
    };

    const mats = NH.Parts.collectMats(root);
    NH.Knight._lastRoot = root;

    const api = {
      rig, mats,
      update(dt, st){
        st = st || {};
        const spd = Math.max(0, Math.min(1, st.speedRatio || 0));
        /* 9-12차: 최소 이동 임계값 — 제자리 방향 떨림 없이 자연스럽게 정지 */
        rig.moving = spd > 0.12;
        rig.t = (rig.t || 0) + dt;
        /* 이동/대기 전환 */
        if (atkT <= 0){
          const want = spd > 0.55 ? (A.run || A.walk || A.idle) : spd > 0.12 ? (A.walk || A.run || A.idle) : A.idle;
          setLoco(want, 0.18);
        }
        /* 9-12차: 걷기/달리기 재생 속도를 실제 이동 속도에 맞춰 보폭 미끌림 제거 */
        if (A.run) A.run.setEffectiveTimeScale(0.92 + spd * 0.85);
        if (A.walk && A.walk !== A.run) A.walk.setEffectiveTimeScale(0.95 + spd * 0.9);
        /* 9-12차: 걷기 위상 기반 상하 바운스·좌우 미세 흔들림 */
        rig.walkPhase = (rig.walkPhase || 0) + dt * (3.2 + spd * 9.6);
        const amp = Math.min(1, spd * 1.6);
        if (inner){
          inner.position.y = Math.abs(Math.sin(rig.walkPhase)) * 0.03 * amp;
          inner.rotation.z = Math.sin(rig.walkPhase) * 0.014 * amp;
        }
        /* 9-5차: 원본 메쉬가 꾸어졌는데 외곽선(검은 막대)만 남는 문제 방지 */
        if (this._outlines){
          for (let i = 0; i < this._outlines.length; i++){
            const o = this._outlines[i];
            const sm = o.userData.srcMesh;
            if (sm && o.visible !== sm.visible) o.visible = sm.visible;
          }
        }
        /* 9-5차: 달리기 애니메이션 배속 (rig.running 미정의 → rig.moving) · 기본 1.42배 */
        /* 점프/스쿼시 */
        if (rig.squashV){
          rig.squashV *= Math.max(0, 1 - dt * 8);
          inner.scale.set(1 + rig.squashV * 0.25, 1 - rig.squashV * 0.3, 1 + rig.squashV * 0.25);
        } else inner.scale.set(1, 1, 1);
        /* 공격 애니메이션 복귀 */
        if (atkT > 0){
          atkT -= dt;
          if (atkT <= 0 && atkAction){
            atkAction.fadeOut(0.12);
            atkAction = null;
            cur = null;
            setLoco(locoName(), 0.12);
          }
        }
        /* 귀 흔들림 */
        if (rig.earL) rig.earL.rotation.z = 0.3 + Math.sin(rig.t * 3.1) * 0.045;
        if (rig.earR) rig.earR.rotation.z = -0.3 - Math.sin(rig.t * 3.4) * 0.045;
        mixer.update(dt);
        if (rangeRing) rangeRing.material.opacity = 0.3 + Math.sin(rig.t * 2.6) * 0.05;
      },
      attack(kind){
        const a = kind === 'smash' ? A.smash : kind === 'shot' ? A.shot : kind === 'cast' ? A.cast : A.slash;
        if (!a) return;
        if (atkAction && atkAction !== a) atkAction.stop();
        a.reset();
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
        a.setEffectiveTimeScale(kind === 'shot' ? 1.25 : 1.1);
        a.setEffectiveWeight(1);
        a.fadeIn(0.06).play();
        if (cur && cur !== a) cur.fadeOut(0.08);
        atkAction = a;
        atkT = Math.max(0.2, (a.getClip().duration || 0.7) * 0.55);
      },
      gather(){ this.attack('smash'); },
      squash(v){ rig.squashV = v; },
      setRangeRadius(r){
        const k = r / (NH.Hero && NH.Hero.SCALE ? NH.Hero.SCALE : 1);
        if (rangeRing) rangeRing.scale.setScalar(k);
        if (rig.rangeDark) rig.rangeDark.scale.setScalar(k * 1.035);
      },
      setVisible(v){ root.visible = v; },
      setWeapon(famId, gradeId, level, animate, dye){
        if (rig.weaponMesh){ rig.socket.remove(rig.weaponMesh); NH.Parts.disposeTree(rig.weaponMesh); rig.weaponMesh = null; }
        const setVis = (node, v) => {
          if (!node) return;
          node.visible = v;
          if (node.userData && node.userData.outline) node.userData.outline.visible = v;
        };
        if (!famId){
          setVis(rig.glbSword, true);
          return null;
        }
        setVis(rig.glbSword, false);
        const w = NH.Cat.buildWeapon(famId, gradeId, level, 1.22, 0.94, dye);
        NH.Parts.addOutline(w, 0.09, 1.05);
        w.rotation.set(0, 0, 0);
        w.position.set(0.02, 0.02, 0);
        rig.socket.add(w);
        rig.weaponMesh = w;
        if (animate){ w.scale.multiplyScalar(0.2); w.userData.popT = 0; w.userData.scaleVec = w.scale.clone(); }
        return w;
      },
      setSubWeapons(list){
        for (const s of rig.subWeapons){ if (s.mesh.parent) s.mesh.parent.remove(s.mesh); NH.Parts.disposeTree(s.mesh); }
        rig.subWeapons = [];
        if (!list || !list.length) return;
        /* 등 뒤 반원 궤도 (8차: 몸에 겹치지 않게 뒤쪽으로) */
        const orbit = rig.orbit || (rig.orbit = new THREE.Group());
        if (!orbit.parent){ orbit.position.set(0, 1.35, -0.42); root.add(orbit); }
        list.forEach((inst, i) => {
          if (!inst) return;
          const mesh = NH.Cat.buildWeapon(inst.baseId, inst.grade, inst.level, 0.80, 0.76, inst.dye);
          const halo = NH.Parts.glowSprite(NH_DATA.WEAPON.gradeById(inst.grade).color, 1.2, 0.34);
          halo.position.y = 0.3;
          mesh.add(halo);
          mesh.userData.slot = i;
          orbit.add(mesh);
          rig.subWeapons.push({ mesh, slot: i, lunge: 0, dir: 0 });
        });
      },
      /* 장비 외형 반영 */
      applyGear(gear){ NH.Knight.applyGearVisual(api, gear); }
    };

    /* 궤도 갱신을 update에 연결 */
    const baseUpdate = api.update;
    api.update = function(dt, st){
      baseUpdate.call(this, dt, st);
      const orbit = rig.orbit;
      if (!orbit) return;
      const n = rig.subWeapons.length;
      rig.subWeapons.forEach((s, i) => {
        /* 9-9차: 등 뒤 반원에 고르게 펼쳐 무기가 뭉치지 않게 (간격 확보) */
        const spread = Math.PI * 0.92;
        const base = n <= 1 ? 0 : (i / (n - 1) - 0.5) * spread;
        const ang = base + Math.sin((rig.t || 0) * 0.9 + i * 0.4) * 0.1;
        s.mesh.position.set(Math.sin(ang) * 0.92, Math.sin((rig.t || 0) * 2 + i) * 0.07, -0.34 - Math.cos(ang) * 0.34);
        s.mesh.rotation.set(0.05, -ang + Math.PI / 2, Math.PI + Math.sin(ang) * 0.06);
        if (s.lunge > 0){ s.lunge = Math.max(0, s.lunge - dt * 6); s.mesh.position.z += s.lunge * 0.6; }
      });
      /* 무기 팝인 */
      if (rig.weaponMesh && rig.weaponMesh.userData.popT != null){
        const w = rig.weaponMesh;
        w.userData.popT += dt * 6;
        const k = Math.min(1, w.userData.popT);
        const sc = 0.2 + 0.8 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.16;
        const base = w.userData.scaleVec || new THREE.Vector3(1, 1, 1);
        w.scale.copy(base).multiplyScalar(sc);
        if (k >= 1){ w.scale.copy(base); w.userData.popT = null; }
      }
    };

    if (A.idle){ A.idle.play(); cur = A.idle; }
    api.mixer = mixer;
    return api;
  },

  /* ============================================================
   * 장비 3D 외형 (투구·갑옷·방패·망토·부적)
   * ============================================================ */
  makeHelmet(def){
    const G = new THREE.Group();
    const ink = new THREE.MeshBasicMaterial({ color: this.INK });
    const col = def ? def.color : '#94A3B8';
    const mat = NH.Parts.clay(col, { roughness: 0.34 });
    const metal = NH.Parts.clay('#E9EEF6', { roughness: 0.22 });
    const gold = NH.Parts.clay('#FBBF24', { roughness: 0.3 });
    const shape = def ? def.shape : 'none';

    if (shape === 'cap'){
      const cap = NH.Parts.sph(0.245, mat, 16);
      cap.scale.set(1.06, 0.7, 1.04); cap.position.y = 0.12;
      G.add(cap);
      const band = NH.Parts.cyl(0.25, 0.255, 0.05, NH.Parts.clay('#7C4A1E', { roughness: 0.8 }), 18);
      band.position.y = 0.02; G.add(band);
      const tassel = NH.Parts.sph(0.05, NH.Parts.clay('#DC2626', { roughness: 0.7 }), 10);
      tassel.position.set(0.06, 0.27, 0); G.add(tassel);
    } else if (shape === 'helm'){
      const dome = NH.Parts.sph(0.25, mat, 18);
      dome.scale.set(1.05, 0.92, 1.04); dome.position.y = 0.12;
      G.add(dome);
      const brim = NH.Parts.cyl(0.255, 0.268, 0.055, NH.Parts.clay('#64748B', { roughness: 0.4 }), 20);
      brim.position.y = 0.02; G.add(brim);
      const nose = NH.Parts.box(0.05, 0.19, 0.04, metal);
      nose.position.set(0, 0.0, 0.245); G.add(nose);
      const crest = NH.Parts.torus(0.19, 0.022, gold, 16);
      crest.position.set(0, 0.24, -0.01); crest.rotation.x = Math.PI / 2; G.add(crest);
    } else if (shape === 'horn'){
      const dome = NH.Parts.sph(0.25, mat, 18);
      dome.scale.set(1.05, 0.95, 1.03); dome.position.y = 0.12;
      G.add(dome);
      const brim = NH.Parts.cyl(0.26, 0.275, 0.06, NH.Parts.clay('#7C3AED', { roughness: 0.45 }), 20);
      brim.position.y = 0.02; G.add(brim);
      const nose = NH.Parts.box(0.055, 0.2, 0.045, metal);
      nose.position.set(0, 0.0, 0.25); G.add(nose);
      for (const s of [-1, 1]){
        const horn = NH.Parts.cone(0.06, 0.24, gold, 8);
        horn.position.set(s * 0.22, 0.26, 0);
        horn.rotation.z = -s * 0.7; horn.rotation.x = -0.2;
        G.add(horn);
      }
      const gem = NH.Parts.sph(0.045, NH.Parts.clay('#F472B6', { emissive: '#F472B6', emissiveIntensity: 0.7, roughness: 0.3 }), 10);
      gem.position.set(0, 0.16, 0.235); G.add(gem);
    } else if (shape === 'crown'){
      const band = NH.Parts.cyl(0.245, 0.25, 0.1, gold, 20);
      band.position.y = 0.12; G.add(band);
      for (let i = 0; i < 5; i++){
        const a = (i / 5) * Math.PI * 2;
        const sp = NH.Parts.cone(0.05, 0.17, gold, 6);
        sp.position.set(Math.cos(a) * 0.2, 0.24, Math.sin(a) * 0.2);
        G.add(sp);
      }
      const gem = NH.Parts.sph(0.05, NH.Parts.clay('#67E8F9', { emissive: '#22D3EE', emissiveIntensity: 0.8, roughness: 0.25 }), 10);
      gem.position.set(0, 0.13, 0.235); G.add(gem);
    }
    if (G.children.length){
      const outline = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), ink);
      outline.material = new THREE.MeshBasicMaterial({ color: this.INK, side: THREE.BackSide });
      outline.scale.set(1.06, 0.86, 1.05); outline.position.y = 0.12;
      outline.visible = shape !== 'cap';
      G.add(outline);
    }
    return G;
  },

  makeArmor(def){
    const G = new THREE.Group();
    const col = def ? def.color : '#94A3B8';
    const mat = NH.Parts.clay(col, { roughness: 0.36 });
    const gold = NH.Parts.clay('#FBBF24', { roughness: 0.32 });
    const shape = def ? def.shape : 'plate';
    /* 어깨 견갑 */
    for (const s of [-1, 1]){
      const pad = NH.Parts.sph(0.155, mat, 14);
      pad.position.set(s * 0.30, 0.14, 0.02);
      pad.scale.set(1.05, 0.72, 1.05);
      G.add(pad);
      const rim = NH.Parts.torus(0.145, 0.02, shape === 'gold' ? gold : mat, 14);
      rim.position.set(s * 0.30, 0.075, 0.02);
      rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1, 0.8);
      G.add(rim);
    }
    /* 가슴 장식 */
    const badge = NH.Parts.sph(0.055, shape === 'gold' ? gold : NH.Parts.clay('#E2E8F0', { roughness: 0.3 }), 12);
    badge.position.set(0, 0.12, 0.2); badge.scale.set(1, 1.2, 0.5);
    G.add(badge);
    if (shape === 'gold'){
      const halo = NH.Parts.glowSprite('#FBBF24', 0.7, 0.35);
      halo.position.set(0, 0.12, 0.2);
      G.add(halo);
    }
    NH.Parts.addOutline(G, 0.1, 1.06);
    return G;
  },

  makeShield(def){
    const G = new THREE.Group();
    const col = def ? def.color : '#B45309';
    const woodMat = NH.Parts.clay(col, { roughness: 0.62 });
    const rimMat = NH.Parts.clay('#8A6A4A', { roughness: 0.5, metalness: 0.3 });
    const goldMat = NH.Parts.clay('#FBBF24', { roughness: 0.3, metalness: 0.4 });
    const tier = def ? def.tier : 0;
    /* 연(kite) 방패 실루엣 */
    const sh = new THREE.Shape();
    const w = 0.19, h = 0.46;
    sh.moveTo(0, h * 0.55);
    sh.bezierCurveTo(w, h * 0.5, w, h * 0.12, 0, -h * 0.5);
    sh.bezierCurveTo(-w, h * 0.12, -w, h * 0.5, 0, h * 0.55);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
    geo.center();
    const face = new THREE.Mesh(geo, woodMat);
    face.castShadow = true;
    G.add(face);
    /* 테두리 */
    const rim = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#111827', side: THREE.BackSide }));
    rim.scale.set(1.07, 1.035, 1.5);
    G.add(rim);
    /* 보스 + 문장 */
    const boss = NH.Parts.sph(0.05, tier >= 2 ? goldMat : rimMat, 12);
    boss.position.z = 0.035; boss.scale.set(1, 1, 0.6);
    G.add(boss);
    const emblem = NH.Parts.star(0.055, goldMat, 0.012);
    emblem.position.set(0, -0.12, 0.035);
    G.add(emblem);
    if (tier >= 2){
      for (let i = 0; i < 3; i++){
        const sp = NH.Parts.cone(0.028, 0.09, goldMat, 5);
        sp.position.set(0, 0.12 - i * 0.1, 0.04);
        sp.rotation.x = Math.PI / 2;
        G.add(sp);
      }
    }
    if (tier >= 3){
      const glow = NH.Parts.glowSprite('#FFE066', 0.8, 0.4);
      glow.position.z = 0.05;
      G.add(glow);
    }
    return G;
  },

  makeCharm(def){
    const G = new THREE.Group();
    const col = def ? def.color : '#67E8F9';
    const gem = NH.Parts.clay(col, { roughness: 0.22, emissive: col, emissiveIntensity: 0.55 });
    const gold = NH.Parts.clay('#FBBF24', { roughness: 0.3 });
    const chain = NH.Parts.torus(0.2, 0.012, gold, 20);
    chain.rotation.x = Math.PI / 2.4; chain.position.y = 0.06;
    G.add(chain);
    const star = NH.Parts.star(0.075, gem, 0.03);
    star.position.set(0, -0.08, 0.16);
    G.add(star);
    G.add(NH.Parts.glowSprite(col, 0.6, 0.35));
    return G;
  },

  applyGearVisual(model, gear){
    const rig = model.rig;
    if (!rig || !rig.isKnight) return;
    const eq = gear || {};
    const G = (NH_DATA.GEAR && NH_DATA.GEAR.item) ? NH_DATA.GEAR : null;
    const item = (slot) => {
      if (!G) return null;
      const inst = eq[slot];
      if (!inst) return null;
      const def = NH_DATA.GEAR.item(inst.baseId);
      if (!def) return null;
      /* 9-8차: 염색 스와치가 있으면 갑주·투구·방패·망토 색을 덮어쓴다 */
      const dye = NH_DATA.WEAPON && NH_DATA.WEAPON.dyeById ? NH_DATA.WEAPON.dyeById(inst.dye) : null;
      if (dye && dye.id !== 'base') return Object.assign({}, def, { color: dye.c1, tint: dye.c1 });
      return def;
    };
    /* ---- 투구 ---- */
    if (rig.helmMesh){ if (rig.helmMesh.parent) rig.helmMesh.parent.remove(rig.helmMesh); rig.helmMesh = null; }
    const helm = item('helmet');
    const socket = rig.catHead && rig.catHead.userData.helmSocket;
    if (helm && socket){
      const mesh = this.makeHelmet(helm);
      const HH = window.__KNIGHT_HELM || {};
      mesh.position.set(HH.x || 0, HH.y == null ? 0.2 : HH.y, HH.z == null ? -0.02 : HH.z);
      mesh.scale.setScalar(HH.scale == null ? 0.98 : HH.scale);
      socket.add(mesh);
      rig.helmMesh = mesh;
    }
    /* ---- 갑옷 ---- */
    if (rig.armorMesh){ if (rig.armorMesh.parent) rig.armorMesh.parent.remove(rig.armorMesh); rig.armorMesh = null; }
    const armor = item('armor');
    const chest = rig.chestBone;
    if (armor && chest){
      const mesh = this.makeArmor(armor);
      mesh.position.set(0, 0.3, 0.02);
      mesh.scale.setScalar(1.1);
      chest.add(mesh);
      rig.armorMesh = mesh;
    }
    /* 몸통 색 틴트(갑옷 등급감) */
    if (rig.bodyMats){
      const tint = armor ? armor.tint || '#FFFFFF' : '#FFFFFF';
      for (const m of rig.bodyMats){
        if (!m.color) continue;
        m.color.set(tint);
      }
    }
    /* ---- 방패 ---- */
    if (rig.shieldMesh){ if (rig.shieldMesh.parent) rig.shieldMesh.parent.remove(rig.shieldMesh); rig.shieldMesh = null; }
    const shDef = item('shield');
    if (rig.shieldSocket){
      const mesh = this.makeShield(shDef);
      mesh.position.set(-0.02, 0.17, 0.05);
      mesh.rotation.set(0.08, Math.PI, 0.1);
      mesh.scale.setScalar(0.8);
      rig.shieldSocket.add(mesh);
      rig.shieldMesh = mesh;
    }
    /* ---- 망토 ---- */
    if (rig.capeMats && rig.capeMats.length){
      const cp = item('cape');
      for (const m of rig.capeMats) m.color.set(cp ? (cp.color || '#B91C1C') : '#B91C1C');
      if (rig.capeNode) rig.capeNode.visible = true;
    }
    /* ---- 부적 ---- */
    if (rig.charmMesh){ if (rig.charmMesh.parent) rig.charmMesh.parent.remove(rig.charmMesh); rig.charmMesh = null; }
    const charm = item('charm');
    if (charm && chest){
      const mesh = this.makeCharm(charm);
      mesh.position.set(0, 0.16, 0.26);
      mesh.scale.setScalar(1.25);
      chest.add(mesh);
      rig.charmMesh = mesh;
    }
  }
};
