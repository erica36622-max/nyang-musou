/* ============================================================
 * 냥이 무쌍 · 6-2차 바닷가 무역선 (납품 → 보석·청사진·룬 석판)
 * 부두 끝 범선의 갑판 투입존에 서면 0.08초마다 2차 베지어로 납품.
 * 주문 완료 → 보상 → 30초 출항/귀항 후 새 주문 갱신.
 * ============================================================ */
window.NH = window.NH || {};

NH.Trade = {
  ship: null,
  order: null,
  phase: 'wait',
  t: 0,
  sailK: 0,
  acc: 0,
  boardCtx: null,
  boardTex: null,

  POOL: [
    { k: 'bread', w: 10, n: [2, 4], v: 3 },
    { k: 'plank', w: 10, n: [2, 4], v: 3 },
    { k: 'brick', w: 8, n: [2, 4], v: 3 },
    { k: 'fish', w: 8, n: [3, 5], v: 2 },
    { k: 'wheat', w: 8, n: [3, 5], v: 2 },
    { k: 'wool', w: 6, n: [2, 4], v: 3 },
    { k: 'honey', w: 6, n: [2, 3], v: 4 },
    { k: 'iron_ingot', w: 5, n: [2, 3], v: 5 },
    { k: 'spore_cap', w: 5, n: [3, 5], v: 2 },
    { k: 'rough_leather', w: 4, n: [2, 4], v: 2 },
    { k: 'soul_orb', w: 3, n: [1, 2], v: 7 },
    { k: 'gem_emerald', w: 2, n: [1, 2], v: 9 },
    { k: 'crown_jelly_core', w: 1, n: [1, 1], v: 14 },
    /* 9-3차: 구역 재료도 배 납품 주문으로 돌아간다 */
    { k: 'log_cherry', w: 4, n: [2, 4], v: 8 },
    { k: 'log_frost', w: 3, n: [2, 3], v: 12 },
    { k: 'ghost_moss', w: 3, n: [2, 4], v: 6 },
    { k: 'obsidian', w: 2, n: [2, 3], v: 10 },
    { k: 'abyss_crystal', w: 1, n: [1, 2], v: 16 }
  ],

  init(){
    this.initShip();
    this.newOrder();
  },

  initShip(){
    if (this.ship) return this.ship;
    const S = NH.World.shipPos;
    const waterY = NH.World.beach.waterY;
    const g = NH.Props.tradeShip((o) => NH.Cat.build(o));
    g.position.set(S.x, waterY - 0.15, S.z);
    /* 부두와 나란히(길이 방향 Z) 정박 — 부두를 가로지르지 않는다 */
    g.rotation.y = S.rot == null ? Math.PI / 2 : S.rot;
    NH.World.scene.add(g);
    /* 부두 끝 → 배 갑판 잇는 나무 발판 */
    const gang = new THREE.Group();
    const plankM = NH.Parts.clay('#9A7040', { map: NH.Parts.tex('bark'), roughness: 0.9 });
    const gangBoard = NH.Parts.box(3.0, 0.12, 1.2, plankM);
    gangBoard.position.set(0, 0, 0);
    gang.add(gangBoard);
    for (const s of [-1, 1]){
      const post = NH.Parts.cyl(0.07, 0.08, 0.9, NH.Parts.clay('#6E4A28', { roughness: 0.9 }), 6);
      post.position.set(s * 1.3, -0.35, 0); gang.add(post);
    }
    gang.position.set(S.deck.x - 0.6, waterY + 0.22, S.z);
    NH.World.scene.add(gang);
    this.gangway = gang;

    /* 요청서 게시판 (돛대 사이 캔버스 스프라이트) */
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 320;
    const tex = new THREE.CanvasTexture(cv);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const board = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    board.scale.set(4.6, 2.9, 1);
    board.position.set(0, 7.0, 0);
    g.add(board);

    this.ship = {
      group: g, x: S.x, z: S.z, baseY: waterY - 0.15, board,
      deck: { x: S.deck.x, z: S.deck.z, r: S.deck.r }
    };
    this.boardCtx = cv.getContext('2d');
    this.boardTex = tex;
    /* 납품 링 */
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.45, 36),
      new THREE.MeshBasicMaterial({ color: '#FFD166', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.ship.deck.x, waterY + 0.04, this.ship.deck.z);
    NH.World.scene.add(ring);
    this.ship.ring = ring;
    return this.ship;
  },

  newOrder(){
    const picks = [];
    const used = {};
    const count = 2 + (Math.random() < 0.5 ? 1 : 0);
    let guard = 0;
    while (picks.length < count && guard++ < 30){
      const p = NH.Util.weighted(this.POOL.map(o => ({ o, w: o.w }))).o;
      if (used[p.k]) continue;
      used[p.k] = 1;
      const n = p.n[0] + Math.floor(Math.random() * (p.n[1] - p.n[0] + 1));
      picks.push({ k: p.k, n, got: 0, v: p.v });
    }
    let units = 0, value = 0;
    for (const p of picks){ units += p.n; value += p.n * p.v; }
    this.order = {
      items: picks,
      gems: Math.round(6 + value * 0.55),
      blue: Math.round(4 + units * 1.2),
      tablets: units >= 9 ? 2 : 1
    };
    this.phase = 'wait';
    this.acc = 0;
    this.age = 0;
    this.drawBoard();
  },

  doneAll(){
    if (!this.order) return false;
    return this.order.items.every(i => i.got >= i.n);
  },

  drawBoard(){
    const g = this.boardCtx;
    if (!g || !this.order) return;
    const W = 512, H = 320;
    g.clearRect(0, 0, W, H);
    /* 나무 판 + 리본 타이틀 */
    g.fillStyle = 'rgba(12,16,30,0.86)';
    g.beginPath();
    const r = 26;
    g.moveTo(r, 10); g.lineTo(W - r, 10); g.quadraticCurveTo(W - 10, 10, W - 10, r);
    g.lineTo(W - 10, H - r); g.quadraticCurveTo(W - 10, H - 10, W - r, H - 10);
    g.lineTo(r, H - 10); g.quadraticCurveTo(10, H - 10, 10, H - r);
    g.lineTo(10, r); g.quadraticCurveTo(10, 10, r, 10); g.fill();
    g.strokeStyle = '#FFD166'; g.lineWidth = 6; g.stroke();
    /* 리본 */
    g.fillStyle = '#E8503F';
    g.fillRect(96, 22, W - 192, 46);
    g.beginPath(); g.moveTo(96, 22); g.lineTo(66, 45); g.lineTo(96, 68); g.fill();
    g.beginPath(); g.moveTo(W - 96, 22); g.lineTo(W - 66, 45); g.lineTo(W - 96, 68); g.fill();
    g.fillStyle = '#FFF3DC';
    g.font = 'bold 34px "Jua", "Black Han Sans", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('무역선 요청', W / 2, 46);
    /* 항목 */
    g.textAlign = 'left';
    g.font = 'bold 30px "Jua", sans-serif';
    const items = this.order.items;
    for (let i = 0; i < items.length; i++){
      const it = items[i];
      const y = 108 + i * 52;
      const ok = it.got >= it.n;
      g.fillStyle = ok ? '#7DE3FF' : '#FFE9B0';
      g.fillText((NH.UI && NH.UI.itemName ? NH.UI.itemName(it.k) : it.k), 42, y);
      g.textAlign = 'right';
      g.fillStyle = ok ? '#4ADE80' : '#FFFFFF';
      g.fillText(it.got + ' / ' + it.n, W - 42, y);
      g.textAlign = 'left';
    }
    g.fillStyle = '#FFD166';
    g.font = 'bold 26px "Jua", sans-serif';
    g.fillText('보상  보석 ' + this.order.gems + ' · 청사진 ' + this.order.blue + ' · 룬 석판 ' + this.order.tablets, 42, H - 46);
    this.boardTex.needsUpdate = true;
  },

  has(kind, n){
    if (NH.Progress.matCount(kind) >= n) return true;
    let c = 0;
    for (const it of NH.Loot.bag) if (it.type === kind) c++;
    return c >= n;
  },
  take(kind){
    if (NH.Progress.takeMat(kind, 1)) return true;
    for (let i = NH.Loot.bag.length - 1; i >= 0; i--){
      if (NH.Loot.bag[i].type === kind){ NH.Loot.bag.splice(i, 1); NH.UI.updateBag(); return true; }
    }
    return false;
  },

  update(dt, t){
    const s = this.ship;
    if (!s) return;
    /* 범선 흔들림 */
    s.group.position.y = s.baseY + Math.sin(t * 1.1) * 0.08 + Math.sin(t * 0.7 + 1.3) * 0.04;
    s.group.rotation.z = Math.sin(t * 0.9) * 0.014;
    s.group.rotation.x = Math.sin(t * 1.3 + 0.6) * 0.01;
    const u = s.group.userData;
    if (u.sails){
      for (let i = 0; i < u.sails.length; i++){
        u.sails[i].rotation.y = Math.sin(t * 1.6 + i) * 0.06;
      }
    }
    if (u.sailor && u.sailor.update) u.sailor.update(dt, { speedRatio: 0, moving: false });
    if (s.ring) s.ring.material.opacity = 0.3 + Math.sin(t * 2.4) * 0.14;

    /* 출항/귀항 */
    if (this.phase === 'sail'){
      this.t += dt;
      this.sailK = Math.min(1, this.t / 3.2);
      s.group.position.x = s.x - this.sailK * 26;
      if (this.t > 3.4 && s.group.visible) s.group.visible = false;
      if (this.t > 30){
        this.t = 0;
        this.sailK = 1;
        s.group.visible = true;
        this.phase = 'return';
      }
      return;
    }
    if (this.phase === 'return'){
      this.t += dt;
      const k = Math.min(1, this.t / 2.6);
      this.sailK = 1 - k;
      s.group.position.x = s.x - this.sailK * 26;
      if (k >= 1){
        s.group.position.x = s.x;
        this.phase = 'wait';
        this.newOrder();
        NH.UI.toast('무역선 입항! 새 요청이 걸렸어요', 'gold');
      }
      return;
    }

    /* 납품 */
    if (!this.order || !NH.Hero || NH.Hero.dead || !NH.Game.started) return;
    /* 주문이 150초 넘게 남아 있으면 배가 다녀오며 새 주문으로 바뀐다 */
    this.age = (this.age || 0) + dt;
    if (this.age > 150){
      this.age = 0;
      this.phase = 'sail';
      this.t = 0;
      NH.UI.toast('무역선이 새 요청을 받으러 출항합니다', 'warn');
      return;
    }
    const hero = NH.Hero;
    const d = Math.hypot(hero.pos.x - s.deck.x, hero.pos.z - s.deck.z);
    if (d < s.deck.r){
      NH.UI.hint('무역선 납품 중 · ' + this.order.items.map(i => NH.UI.itemName(i.k) + ' ' + i.got + '/' + i.n).join('  '), 1200);
      this.acc += dt;
      let guard = 0;
      while (this.acc >= 0.08 && guard++ < 4){
        this.acc -= 0.08;
        const it = this.order.items.find(i => i.got < i.n && this.has(i.k, 1));
        if (!it){ this.acc = 0; break; }
        if (!this.take(it.k)){ this.acc = 0; break; }
        it.got++;
        this.deliverFx(it.k, s);
        this.drawBoard();
        if (this.doneAll()){
          this.complete();
          break;
        }
      }
    } else {
      this.acc = 0;
    }
  },

  deliverFx(kind, s){
    const hero = NH.Hero;
    const mesh = NH.Factory._mesh(kind);
    const to = new THREE.Vector3(s.deck.x + (Math.random() - 0.5) * 1.4, s.baseY + 1.6, s.deck.z + (Math.random() - 0.5) * 1.2);
    if (mesh){
      mesh.scale.setScalar(0.8);
      const from = new THREE.Vector3(hero.pos.x, (hero.pos.y || 0) + 1.0, hero.pos.z);
      mesh.position.copy(from);
      NH.World.scene.add(mesh);
      NH.Fly.add(mesh, from, to, {
        dur: 0.08, spin: 8, pop: false,
        onArrive: () => NH.FX.spawnSparks(to.clone(), '#FFD166', 3, { speed: 1.6, up: 2, life: 0.28 })
      });
    }
    NH.Audio.playPop(Math.floor(Math.random() * 4));
  },

  complete(){
    const o = this.order;
    NH.Progress.addGems(o.gems);
    NH.Progress.addBlue(o.blue);
    NH.Progress.addMat('rune_tablet', o.tablets);
    NH.Progress.addGold(Math.round(120 * NH.Progress.goldMul()), true);
    NH.Audio.levelUp();
    NH.World.shake(0.2);
    const p = new THREE.Vector3(this.ship.deck.x, this.ship.baseY + 1.2, this.ship.deck.z);
    NH.FX.ring(p, '#FFD166', { to: 7, life: 0.8, from: 0.4 });
    NH.FX.beam(p, '#FFF3C4', { height: 12, life: 0.9, r0: 0.5, r1: 2.2 });
    NH.FX.spawnSparks(p, '#FFD166', 40, { speed: 5, up: 6, life: 0.9 });
    NH.UI.floatGain([
      { text: '+' + o.gems + ' 보석', color: '#67E8F9' },
      { text: '+' + o.blue + ' 청사진', color: '#93C5FD' },
      { text: '+ 룬 석판 ' + o.tablets, color: '#67E8F9' }
    ], NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.4, 0)));
    NH.UI.toast('무역 납품 완료! 보석 +' + o.gems + ' · 청사진 +' + o.blue + ' · 룬 석판 +' + o.tablets, 'gold');
    this.phase = 'sail';
    this.t = 0;
    NH.Progress.save();
  },

  reset(){
    if (this.ship && this.ship.group) NH.World.scene.remove(this.ship.group);
    this.ship = null;
  }
};
