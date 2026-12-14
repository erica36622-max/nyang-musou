/* ============================================================
 * 냥이 무쌍 · 9-11차 마을 거리 건물 3종 (냥이 베이커리 · 냥이 우체국 · 냥이 잡화점)
 *  - SD 고양이 비율 + MeshToonMaterial + #111827 카툰 외곽선
 *  - 차양·간판·깃발·종·등불·진열대 반응용 userData 훅 포함
 *  - 시스템 이모지 없이 컬러 SVG/3D 파츠만 사용
 * ============================================================ */
window.NH = window.NH || {};

NH.Props911 = {
  _m(color, opts){ return NH.Parts.clay(color, opts || {}); },

  /* ---------- 통나무 3-2-1 피라미드 묶음 (SD 비율) ---------- */
  logBundle(opt){
    opt = opt || {};
    const g = new THREE.Group();
    const R = opt.r || 0.28, L = opt.len || 1.5;
    const bark = this._m(opt.color || '#8B5A2B');
    const barkD = this._m('#6E4220');
    const cut = this._m('#E7C79A');
    const ring = this._m('#C8A274');
    const rows = [opt.base || [-0.68, 0, 0.68], [-0.34, 0.34], [0]];
    for (let r = 0; r < rows.length; r++){
      for (const z of rows[r]){
        const y = R + r * R * 1.74;
        const log = NH.Parts.cyl(R, R, L, r === 1 ? barkD : bark, 10);
        log.rotation.z = Math.PI / 2;
        log.position.set(0, y, z);
        g.add(log);
        for (const s of [-1, 1]){
          const end = NH.Parts.cyl(R * 0.94, R * 0.94, 0.05, cut, 10);
          end.rotation.z = Math.PI / 2;
          end.position.set(s * (L / 2 + 0.01), y, z);
          g.add(end);
          const rg = NH.Parts.cyl(R * 0.48, R * 0.48, 0.02, ring, 8);
          rg.rotation.z = Math.PI / 2;
          rg.position.set(s * (L / 2 + 0.04), y, z);
          g.add(rg);
        }
      }
    }
    g.userData = { bundle: true };
    return g;
  },

  /* ---------- 목판 더미 (2열 x 3단) ---------- */
  plankStack(opt){
    opt = opt || {};
    const g = new THREE.Group();
    const w = opt.w || 1.5, d = opt.d || 0.46, layers = opt.layers || 3;
    const a = this._m('#FFFBEB'), b = this._m('#FFF3E0'), edge = this._m('#D4A373');
    for (let i = 0; i < layers; i++){
      for (const s of [-1, 1]){
        const pl = NH.Parts.box(w, 0.14, d, i % 2 ? b : a);
        pl.position.set(0, 0.07 + i * 0.148, s * (d / 2 + 0.02) + (i % 2 ? 0.03 : 0));
        pl.rotation.y = 0.07 * (i + 1) * s;
        g.add(pl);
      }
      const band = NH.Parts.box(w + 0.02, 0.02, 0.05, edge);
      band.position.set(0, 0.14 + i * 0.148, 0);
      g.add(band);
    }
    g.userData = { stack: true };
    return g;
  },

  /* ---------- 캔버스 글자판 (간판·게시판 공용) ---------- */
  tex(lines, opt){
    opt = opt || {};
    const w = opt.w || 512, h = opt.h || 256;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    /* 크림 판 + 목재 테두리 */
    const r = Math.min(38, h * 0.16);
    g.fillStyle = opt.bg || '#FFFBEB';
    g.beginPath();
    g.moveTo(r, 6); g.lineTo(w - r, 6); g.quadraticCurveTo(w - 6, 6, w - 6, 6 + r);
    g.lineTo(w - 6, h - 6 - r); g.quadraticCurveTo(w - 6, h - 6, w - r, h - 6);
    g.lineTo(r, h - 6); g.quadraticCurveTo(6, h - 6, 6, h - 6 - r);
    g.lineTo(6, 6 + r); g.quadraticCurveTo(6, 6, r, 6); g.closePath();
    g.fill();
    g.lineWidth = opt.border || 10;
    g.strokeStyle = opt.borderColor || '#111827';
    g.stroke();
    const rows = Array.isArray(lines) ? lines : [lines];
    const base = rows.length > 1 ? Math.min(74, h * 0.36) : Math.min(88, h * 0.46);
    const fg = opt.fg || '#2B1E16';
    let y = h * 0.5 - (rows.length - 1) * base * 0.52;
    for (let i = 0; i < rows.length; i++){
      let fs = i === 0 ? base : Math.round(base * 0.62);
      g.font = '900 ' + fs + 'px Jua, Pretendard, sans-serif';
      while (g.measureText(rows[i]).width > w - 56 && fs > 18){
        fs -= 2;
        g.font = '900 ' + fs + 'px Jua, Pretendard, sans-serif';
      }
      g.fillStyle = i === 0 ? fg : (opt.subFg || '#7C4D25');
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(rows[i], w / 2, y);
      y += base * 0.96;
    }
    const t = new THREE.CanvasTexture(cv);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  },

  /* ---------- 글자 간판 메쉬 ---------- */
  signPlate(lines, color, w, h){
    const g = new THREE.Group();
    const wood = this._m('#8A5A2B');
    const plane = new THREE.PlaneGeometry(w, h);
    const tex = this.tex(lines, { w: 512, h: lines.length > 1 ? 256 : 200, borderColor: '#111827' });
    const mesh = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    mesh.position.z = 0.045;
    g.add(mesh);
    const back = NH.Parts.box(w + 0.09, h + 0.09, 0.07, wood);
    back.position.z = 0; g.add(back);
    /* 고양이 귀 장식 */
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.077, 0.14, this._m(color || '#FF8FAB'), 6);
      ear.position.set(s * (w / 2 - 0.05), h / 2 + 0.06, 0);
      ear.rotation.z = s * 0.22; g.add(ear);
    }
    NH.Parts.addOutline(g, 0.16, 1.04);
    return g;
  },

  /* ---------- 건물 위 이름표 스프라이트 ---------- */
  tag(name, sub, color){
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 168;
    const g = cv.getContext('2d');
    const r = 40;
    g.fillStyle = 'rgba(255,251,235,0.96)';
    g.beginPath();
    g.moveTo(r, 10); g.lineTo(512 - r, 10); g.quadraticCurveTo(502, 10, 502, 10 + r);
    g.lineTo(502, 158 - r); g.quadraticCurveTo(502, 158, 512 - r, 158);
    g.lineTo(r, 158); g.quadraticCurveTo(10, 158, 10, 158 - r);
    g.lineTo(10, 10 + r); g.quadraticCurveTo(10, 10, r, 10); g.closePath();
    g.fill();
    g.lineWidth = 8; g.strokeStyle = '#111827'; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#2B1E16';
    g.font = '900 68px Jua, Pretendard, sans-serif';
    g.fillText(name, 256, sub ? 72 : 84);
    if (sub){
      g.fillStyle = color || '#B45309';
      g.font = '900 40px Jua, Pretendard, sans-serif';
      g.fillText(sub, 256, 128);
    }
    const tex = new THREE.CanvasTexture(cv);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: true }));
    sp.scale.set(4.4, 1.44, 1);
    sp.userData.keepGlow = true;
    return sp;
  },

  /* ---------- 냥이 베이커리 / 츄르 카페 ---------- */
  bakery(){
    const g = new THREE.Group();
    const cream = this._m('#FFFBEB');
    const cream2 = this._m('#FFF3E0');
    const wood = this._m('#B07D4F');
    const woodD = this._m('#7C4D25');
    const rose = this._m('#FF8FAB');
    const roseD = this._m('#FF5D8F');
    const bread = this._m('#D9963F');
    const breadL = this._m('#F0B968');
    const glass = NH.Parts.clay('#E8F6FF', { transparent: true, opacity: 0.48 });

    /* 몸체: 크림 벽 + 목재 골조 */
    const body = NH.Parts.box(3.3, 1.9, 2.5, cream); body.position.y = 0.95; g.add(body);
    const wainscot = NH.Parts.box(3.36, 0.52, 2.56, wood); wainscot.position.y = 0.26; g.add(wainscot);
    for (const sx of [-1.5, -0.5, 0.5, 1.5]){
      const beam = NH.Parts.box(0.12, 1.9, 0.1, woodD);
      beam.position.set(sx, 0.95, 1.27); g.add(beam);
    }
    const cornice = NH.Parts.box(3.5, 0.16, 2.68, woodD); cornice.position.y = 1.94; g.add(cornice);

    /* 지붕 + 고양이 귀 */
    const roofA = NH.Parts.box(3.62, 0.18, 1.62, NH.Parts.clay('#C4704F'));
    roofA.position.set(0, 2.34, 0.72); roofA.rotation.x = -0.42; g.add(roofA);
    const roofB = NH.Parts.box(3.62, 0.18, 1.62, NH.Parts.clay('#D98B6A'));
    roofB.position.set(0, 2.34, -0.72); roofB.rotation.x = 0.42; g.add(roofB);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.3, 0.46, roseD, 8);
      ear.position.set(s * 1.16, 2.86, 0); ear.rotation.z = s * 0.18; g.add(ear);
    }

    /* 차양 (줄무늬 · 살랑 반응) */
    const awning = new THREE.Group();
    awning.position.set(0, 1.82, 1.34);
    g.add(awning);
    for (let i = 0; i < 6; i++){
      const strip = NH.Parts.box(0.52, 0.08, 0.92, i % 2 ? cream : roseD);
      strip.position.set(-1.31 + i * 0.525, 0, 0.2);
      strip.rotation.x = -0.3;
      awning.add(strip);
    }
    const awningBar = NH.Parts.box(3.3, 0.09, 0.09, woodD);
    awningBar.position.set(0, -0.1, 0.62); awning.add(awningBar);

    /* 진열창 + 빵 */
    const win = NH.Parts.box(1.24, 0.82, 0.08, glass); win.position.set(-0.72, 1.05, 1.24); g.add(win);
    const winFrame = NH.Parts.box(1.36, 0.94, 0.06, woodD); winFrame.position.set(-0.72, 1.05, 1.18); g.add(winFrame);
    const shelf = NH.Parts.box(1.2, 0.07, 0.3, cream2); shelf.position.set(-0.72, 0.86, 1.28); g.add(shelf);
    const breads = [];
    for (let i = 0; i < 3; i++){
      const b = NH.Parts.sph(0.17, i === 1 ? breadL : bread, 10);
      b.position.set(-1.08 + i * 0.34, 0.98, 1.32); b.scale.set(1.25, 0.8, 0.9);
      g.add(b); breads.push(b);
      const cut = NH.Parts.box(0.16, 0.02, 0.04, this._m('#FFF1D0'));
      cut.position.set(-1.08 + i * 0.34, 1.08, 1.36); g.add(cut);
    }

    /* 문 + 발바닥 손잡이 + 현판 */
    const door = NH.Parts.box(0.78, 1.24, 0.1, woodD); door.position.set(0.92, 0.62, 1.24); g.add(door);
    const doorTop = NH.Parts.box(0.9, 0.3, 0.12, cream2); doorTop.position.set(0.92, 1.3, 1.24); g.add(doorTop);
    const paw = NH.Parts.sph(0.1, cream, 8); paw.position.set(0.92, 0.86, 1.31); paw.scale.set(1.2, 0.9, 0.4); g.add(paw);
    const sign = this.signPlate(['냥이 베이커리', '츄르 카페'], '#FF5D8F', 1.66, 0.74);
    sign.position.set(0.02, 2.02, 1.42); g.add(sign);

    /* 굴뚝 + 연기 */
    const chimney = NH.Parts.box(0.34, 0.72, 0.34, this._m('#9C6B45'));
    chimney.position.set(-1.16, 2.94, -0.3); g.add(chimney);
    const chimneyCap = NH.Parts.box(0.44, 0.12, 0.44, woodD);
    chimneyCap.position.set(-1.16, 3.32, -0.3); g.add(chimneyCap);
    const smoke = [];
    for (let i = 0; i < 3; i++){
      const s = NH.Parts.sph(0.2 + i * 0.05, this._m('#FFFFFF', { transparent: true, opacity: 0.34 - i * 0.07 }), 8);
      s.position.set(-1.16 + i * 0.06, 3.5 + i * 0.26, -0.3);
      s.userData.noOutline = true; g.add(s); smoke.push(s);
    }

    /* 화분 · 우유통 */
    for (const s of [-1, 1]){
      const pot = NH.Parts.cyl(0.17, 0.13, 0.28, this._m('#D97706'), 10);
      pot.position.set(s * 1.72, 0.14, 1.34); g.add(pot);
      const fl = NH.Parts.sph(0.11, this._m(s > 0 ? '#FBBF24' : '#FFB3C6'), 7);
      fl.position.set(s * 1.72, 0.32, 1.34); g.add(fl);
    }
    const milk = NH.Parts.cyl(0.16, 0.16, 0.32, cream2, 10);
    milk.position.set(-1.9, 0.16, 1.0); g.add(milk);

    g.userData = { kind: 'bakery', awning, sign, breads, smoke, glowRing: null };
    NH.Parts.addOutline(g, 0.2, 1.035);
    return g;
  },

  /* ---------- 냥이 우체국 / 전령 초소 ---------- */
  postOffice(){
    const g = new THREE.Group();
    const cream = this._m('#FFFBEB');
    const wood = this._m('#A97142');
    const woodD = this._m('#6E4220');
    const mint = this._m('#9FD8C8');
    const mintD = this._m('#3F8F7A');
    const sky = this._m('#BAE6FD');
    const gold = this._m('#FFD166');
    const pink = this._m('#FF5D8F');

    const body = NH.Parts.box(3.4, 2.1, 2.6, cream); body.position.y = 1.05; g.add(body);
    const base = NH.Parts.box(3.5, 0.34, 2.7, wood); base.position.y = 0.17; g.add(base);
    for (const sx of [-1.55, -0.52, 0.52, 1.55]){
      const beam = NH.Parts.box(0.12, 2.1, 0.1, woodD);
      beam.position.set(sx, 1.05, 1.32); g.add(beam);
    }
    const cornice = NH.Parts.box(3.6, 0.16, 2.78, woodD); cornice.position.y = 2.14; g.add(cornice);

    /* 지붕 (민트) + 용마루 장식 */
    const roofA = NH.Parts.box(3.72, 0.18, 1.7, mintD);
    roofA.position.set(0, 2.54, 0.76); roofA.rotation.x = -0.44; g.add(roofA);
    const roofB = NH.Parts.box(3.72, 0.18, 1.7, mint);
    roofB.position.set(0, 2.54, -0.76); roofB.rotation.x = 0.44; g.add(roofB);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.29, 0.44, mintD, 8);
      ear.position.set(s * 1.2, 3.04, 0); ear.rotation.z = s * 0.18; g.add(ear);
    }

    /* 게시판 + 봉투들 */
    const board = NH.Parts.box(1.5, 0.86, 0.09, this._m('#F3E3C8'));
    board.position.set(-0.8, 1.42, 1.35); g.add(board);
    const boardFrame = NH.Parts.box(1.62, 0.98, 0.06, woodD);
    boardFrame.position.set(-0.8, 1.42, 1.29); g.add(boardFrame);
    for (let i = 0; i < 3; i++){
      const env = NH.Parts.box(0.34, 0.24, 0.03, i % 2 ? cream : sky);
      env.position.set(-1.34 + i * 0.42, 1.52 - (i % 2) * 0.08, 1.42);
      env.rotation.z = (i - 1) * 0.06; g.add(env);
      const seal = NH.Parts.cyl(0.05, 0.05, 0.02, pink, 8);
      seal.rotation.x = Math.PI / 2; seal.position.set(-1.34 + i * 0.42, 1.5 - (i % 2) * 0.08, 1.44); g.add(seal);
    }
    const letter = NH.Parts.box(0.44, 0.32, 0.04, cream);
    letter.position.set(-0.22, 1.14, 1.42); letter.rotation.z = -0.12; g.add(letter);

    /* 문 + 창 */
    const door = NH.Parts.box(0.8, 1.32, 0.1, woodD); door.position.set(0.98, 0.66, 1.32); g.add(door);
    const win = NH.Parts.box(0.62, 0.5, 0.07, NH.Parts.clay('#E8F6FF', { transparent: true, opacity: 0.5 }));
    win.position.set(0.98, 1.72, 1.34); g.add(win);

    /* 현판 */
    const sign = this.signPlate(['냥이 우체국', '전령 초소'], '#3F8F7A', 1.7, 0.76);
    sign.position.set(0.08, 2.22, 1.46); g.add(sign);

    /* 깃대 + 깃발 (펄럭 반응) */
    const pole = NH.Parts.cyl(0.045, 0.05, 2.5, this._m('#94A3B8'), 6);
    pole.position.set(1.72, 1.25, -0.6); g.add(pole);
    const flagPivot = new THREE.Group();
    flagPivot.position.set(1.72, 2.3, -0.6); g.add(flagPivot);
    const flag = NH.Parts.box(0.05, 0.42, 0.62, pink);
    flag.position.set(0, 0, 0.33); flagPivot.add(flag);
    const flagTip = NH.Parts.cone(0.12, 0.16, pink, 4);
    flagTip.rotation.x = Math.PI / 2; flagTip.position.set(0, 0, 0.68); flagPivot.add(flagTip);

    /* 종 + 등불 */
    const bell = NH.Parts.sph(0.15, gold, 10);
    bell.position.set(-1.5, 2.06, 1.34); bell.scale.set(1, 1.1, 1); g.add(bell);
    const bellLip = NH.Parts.torus(0.12, 0.028, gold, 10);
    bellLip.rotation.x = Math.PI / 2; bellLip.position.set(-1.5, 1.94, 1.34); g.add(bellLip);
    const lamp = NH.Parts.sph(0.13, NH.Parts.clay('#FFE9A8', { emissive: '#FFB703', emissiveIntensity: 0.42 }), 10);
    lamp.position.set(1.42, 2.02, 1.36); g.add(lamp);
    const lampGlow = NH.Parts.glowSprite('#FFD166', 1.5, 0.32);
    lampGlow.position.set(1.42, 2.02, 1.4); g.add(lampGlow);

    /* 우체통 (집 모양) */
    const boxBody = NH.Parts.box(0.46, 0.4, 0.4, pink); boxBody.position.set(-2.0, 0.62, 1.16); g.add(boxBody);
    const boxRoof = NH.Parts.box(0.54, 0.12, 0.46, this._m('#C81E45')); boxRoof.position.set(-2.0, 0.86, 1.16); g.add(boxRoof);
    const slot = NH.Parts.box(0.26, 0.03, 0.03, woodD); slot.position.set(-2.0, 0.7, 1.37); g.add(slot);
    const post = NH.Parts.cyl(0.05, 0.05, 0.6, woodD, 6); post.position.set(-2.0, 0.3, 1.16); g.add(post);

    /* 지붕 위 비둘기 (전령) */
    const pigeon = new THREE.Group();
    const pb = NH.Parts.sph(0.15, cream, 10); pb.scale.set(1, 0.9, 1.25); pigeon.add(pb);
    const ph = NH.Parts.sph(0.1, cream, 8); ph.position.set(0, 0.14, 0.12); pigeon.add(ph);
    const beak = NH.Parts.cone(0.035, 0.09, this._m('#F59E0B'), 5);
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.13, 0.22); pigeon.add(beak);
    const tail = NH.Parts.box(0.12, 0.04, 0.18, this._m('#E2E8F0'));
    tail.position.set(0, 0.02, -0.2); pigeon.add(tail);
    pigeon.position.set(0.5, 2.86, -0.4); g.add(pigeon);

    g.userData = { kind: 'post', flag: flagPivot, bell, lampGlow, sign, pigeon };
    NH.Parts.addOutline(g, 0.2, 1.035);
    return g;
  },

  /* ---------- 냥이 잡화점 / 젤리 공방 ---------- */
  generalStore(){
    const g = new THREE.Group();
    const cream = this._m('#FFFBEB');
    const cream2 = this._m('#FFF3E0');
    const wood = this._m('#9C6B45');
    const woodD = this._m('#6E4220');
    const amber = this._m('#F2B33D');
    const amberD = this._m('#B4711A');
    const lav = this._m('#C4B5FD');
    const lavD = this._m('#7C5CE0');
    const glass = NH.Parts.clay('#F2FBFF', { transparent: true, opacity: 0.42 });

    const body = NH.Parts.box(3.6, 2.0, 2.7, cream2); body.position.y = 1.0; g.add(body);
    const base = NH.Parts.box(3.7, 0.4, 2.8, wood); base.position.y = 0.2; g.add(base);
    const band = NH.Parts.box(3.66, 0.2, 2.76, lavD); band.position.y = 1.86; g.add(band);
    for (const sx of [-1.62, -0.55, 0.55, 1.62]){
      const beam = NH.Parts.box(0.13, 2.0, 0.1, woodD);
      beam.position.set(sx, 1.0, 1.37); g.add(beam);
    }

    /* 지붕 (목재 + 호박색 차양) */
    const roofA = NH.Parts.box(3.9, 0.2, 1.78, amberD);
    roofA.position.set(0, 2.5, 0.8); roofA.rotation.x = -0.4; g.add(roofA);
    const roofB = NH.Parts.box(3.9, 0.2, 1.78, amber);
    roofB.position.set(0, 2.5, -0.8); roofB.rotation.x = 0.4; g.add(roofB);
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.32, 0.48, lavD, 8);
      ear.position.set(s * 1.28, 3.02, 0); ear.rotation.z = s * 0.18; g.add(ear);
    }

    /* 진열창 (젤리 항아리) */
    const shelf = new THREE.Group();
    shelf.position.set(-0.9, 0, 1.36); g.add(shelf);
    const glassBox = NH.Parts.box(1.9, 1.0, 0.5, glass); glassBox.position.set(0, 1.02, 0.02); shelf.add(glassBox);
    const glassFrame = NH.Parts.box(2.0, 0.1, 0.56, woodD); glassFrame.position.set(0, 1.54, 0.02); shelf.add(glassFrame);
    const sill = NH.Parts.box(2.0, 0.12, 0.6, woodD); sill.position.set(0, 0.5, 0.02); shelf.add(sill);
    for (let r = 0; r < 2; r++){
      for (let i = 0; i < 3; i++){
        const jar = NH.Parts.cyl(0.13, 0.15, 0.26, NH.Parts.clay(r === 0 ? (i % 2 ? '#FFB3C6' : '#A3E635') : (i % 2 ? '#BAE6FD' : '#FBBF24'), { transparent: true, opacity: 0.86 }), 10);
        jar.position.set(-0.6 + i * 0.6, 0.72 + r * 0.42, 0.02); shelf.add(jar);
        const lid = NH.Parts.cyl(0.14, 0.14, 0.05, cream, 10);
        lid.position.set(-0.6 + i * 0.6, 0.87 + r * 0.42, 0.02); shelf.add(lid);
      }
    }

    /* 문 + 종 */
    const door = NH.Parts.box(0.82, 1.34, 0.1, woodD); door.position.set(0.92, 0.67, 1.37); g.add(door);
    const doorWin = NH.Parts.box(0.5, 0.44, 0.05, glass); doorWin.position.set(0.92, 1.14, 1.42); g.add(doorWin);
    const doorBell = NH.Parts.sph(0.1, amber, 10); doorBell.position.set(0.92, 1.52, 1.44); g.add(doorBell);

    /* 간판 (벽면 부착 + 살랑 흔들림) */
    const signPivot = new THREE.Group();
    signPivot.position.set(0.98, 2.02, 1.44); g.add(signPivot);
    const arm = NH.Parts.box(0.1, 0.1, 0.16, woodD);
    arm.position.set(0, 0.42, -0.02); signPivot.add(arm);
    const sign = this.signPlate(['냥이 잡화점', '젤리 공방'], '#B4711A', 1.62, 0.72);
    sign.position.set(0, 0, 0);
    signPivot.add(sign);

    /* 바깥 진열대 (상자·병) */
    const stall = new THREE.Group();
    stall.position.set(-2.1, 0, 1.15); g.add(stall);
    const table = NH.Parts.box(1.0, 0.1, 0.7, wood); table.position.y = 0.56; stall.add(table);
    for (const sx of [-0.38, 0.38]) for (const sz of [-0.24, 0.24]){
      const leg = NH.Parts.box(0.09, 0.56, 0.09, woodD);
      leg.position.set(sx, 0.28, sz); stall.add(leg);
    }
    for (let i = 0; i < 3; i++){
      const b = NH.Parts.sph(0.14, NH.Parts.clay(['#A3E635', '#FF8FAB', '#60A5FA'][i], { transparent: true, opacity: 0.9 }), 8);
      b.position.set(-0.32 + i * 0.32, 0.68, 0.02); b.scale.set(1, 1.1, 1); stall.add(b);
    }
    const crate = NH.Parts.box(0.5, 0.36, 0.46, woodD); crate.position.set(-2.4, 0.18, 0.4); g.add(crate);

    /* 지붕 위 고양이 실루엣 대신 젤리 깃발 */
    const pin = NH.Parts.cyl(0.03, 0.03, 0.7, this._m('#94A3B8'), 5);
    pin.position.set(1.5, 2.86, -0.5); g.add(pin);
    const pen = NH.Parts.box(0.02, 0.22, 0.3, lavD); pen.position.set(1.5, 3.06, -0.35); g.add(pen);

    g.userData = { kind: 'store', shelf, signPivot, doorBell };
    NH.Parts.addOutline(g, 0.2, 1.035);
    return g;
  },

  /* ---------- 거리 발판 (건물별 색) ---------- */
  pad(kind){
    const g = new THREE.Group();
    const C = kind === 'bakery' ? { a: '#FFE3E8', b: '#FF8FAB', d: '#FF5D8F' }
      : kind === 'post' ? { a: '#E4F7F1', b: '#7FD8C0', d: '#3F8F7A' }
      : { a: '#FFF3D6', b: '#F2B33D', d: '#B4711A' };
    const stone = this._m('#EADFCF');
    const cream = this._m('#FFFBEB');
    const disc = NH.Parts.cyl(1.14, 1.24, 0.12, stone, 22); disc.position.y = 0.06; g.add(disc);
    const inner = NH.Parts.cyl(0.94, 0.98, 0.05, cream, 22); inner.position.y = 0.13; g.add(inner);
    /* 발바닥 문양 */
    const pawMat = this._m(C.b);
    const pad0 = NH.Parts.sph(0.26, pawMat, 10);
    pad0.position.set(0, 0.16, 0.06); pad0.scale.set(1.05, 0.22, 1.15); g.add(pad0);
    for (const j of [[-0.2, -0.2], [0, -0.3], [0.2, -0.2]]){
      const s = NH.Parts.sph(0.1, pawMat, 7);
      s.position.set(j[0], 0.16, j[1]); s.scale.set(1, 0.24, 1.1); g.add(s);
    }
    /* 건물별 상징 소품 */
    if (kind === 'bakery'){
      const b = NH.Parts.sph(0.2, this._m('#D9963F'), 10);
      b.position.set(0, 0.3, 0.62); b.scale.set(1.2, 0.85, 0.9); g.add(b);
    } else if (kind === 'post'){
      const env = NH.Parts.box(0.42, 0.3, 0.05, cream);
      env.position.set(0, 0.28, 0.6); env.rotation.x = -0.5; g.add(env);
    } else {
      const jar = NH.Parts.cyl(0.16, 0.18, 0.3, NH.Parts.clay('#A3E635', { transparent: true, opacity: 0.9 }), 10);
      jar.position.set(0, 0.3, 0.6); g.add(jar);
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.42, 30),
      new THREE.MeshBasicMaterial({ color: C.b, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14; g.add(ring);
    const glow = NH.Parts.glowSprite(C.b, 2.2, 0.18); glow.position.y = 0.42; g.add(glow);
    g.userData = { ring, glow, kind, color: C.b, deep: C.d };
    return g;
  },

  /* ---------- 미해금 공사 터 (게시판 + 자재 더미 + 청사진) ---------- */
  plot(kind, name, costText){
    const g = new THREE.Group();
    const C = kind === 'bakery' ? '#FF8FAB' : kind === 'post' ? '#3F8F7A' : '#B4711A';
    const wood = this._m('#B07D4F');
    const woodD = this._m('#7C4D25');
    const cream = this._m('#FFFBEB');
    /* 터 표시: 반듯한 목재 울타리 (뒤·양옆만, 앞은 게시판) */
    const HW = 2.35, HD = 1.75;
    const posts = [[-HW, -HD], [HW, -HD], [HW, HD], [-HW, HD]];
    for (const [px, pz] of posts){
      const post = NH.Parts.box(0.17, 0.94, 0.17, woodD);
      post.position.set(px, 0.47, pz); g.add(post);
      const cap = NH.Parts.box(0.22, 0.08, 0.22, wood);
      cap.position.set(px, 0.96, pz); g.add(cap);
    }
    /* 뒤·왼·오른쪽 가로대 2단 */
    const rails = [
      { x: 0, z: -HD, len: HW * 2, rot: 0 },
      { x: -HW, z: 0, len: HD * 2, rot: Math.PI / 2 },
      { x: HW, z: 0, len: HD * 2, rot: Math.PI / 2 }
    ];
    for (const r of rails){
      for (let i = 0; i < 2; i++){
        const bar = NH.Parts.box(r.len, 0.09, 0.07, wood);
        bar.position.set(r.x, 0.4 + i * 0.34, r.z);
        bar.rotation.y = r.rot; g.add(bar);
      }
    }
    /* 자재 더미: 통나무 3-2-1 묶음 + 목판 2열 3단 (게시판 뒤편, 통행 앞은 비워 둔다) */
    const logs = this.logBundle({ r: 0.3, len: 1.55, color: kind === 'store' ? '#9C6B45' : '#8B5A2B' });
    logs.position.set(1.02, 0, -0.5);
    logs.rotation.y = 0.12;
    g.add(logs);
    const planks = this.plankStack({ w: 1.55, d: 0.5, layers: 3 });
    planks.position.set(-1.22, 0, -0.42);
    planks.rotation.y = -0.1;
    g.add(planks);
    /* 끈으로 묶은 자루 하나 (여백 채우기) */
    const sack = NH.Parts.sph(0.34, this._m('#E9C46A'), 10);
    sack.position.set(0.02, 0.32, -1.28); sack.scale.set(0.9, 1.0, 0.9); g.add(sack);
    const tie = NH.Parts.cyl(0.1, 0.14, 0.1, woodD, 6);
    tie.position.set(0.02, 0.64, -1.28); g.add(tie);
    /* 게시판 */
    const board = this.signPlate([name, costText], C, 2.3, 1.06);
    board.position.set(0, 1.42, 1.28);
    g.add(board);
    const legL = NH.Parts.box(0.13, 1.0, 0.13, woodD); legL.position.set(-0.86, 0.5, 1.26); g.add(legL);
    const legR = NH.Parts.box(0.13, 1.0, 0.13, woodD); legR.position.set(0.86, 0.5, 1.26); g.add(legR);
    const roofBar = NH.Parts.box(2.5, 0.12, 0.2, woodD); roofBar.position.set(0, 1.98, 1.28); g.add(roofBar);
    /* 고양이 귀 게시판 장식 */
    for (const s of [-1, 1]){
      const ear = NH.Parts.cone(0.14, 0.24, this._m(C), 6);
      ear.position.set(s * 1.14, 2.1, 1.28); ear.rotation.z = s * 0.2; g.add(ear);
    }
    /* 반투명 설계도(청사진) 링 */
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.62, 28),
      new THREE.MeshBasicMaterial({ color: C, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    const glow = NH.Parts.glowSprite('#FFF3C4', 2.0, 0.16); glow.position.y = 0.5; g.add(glow);
    g.userData = { ring, glow, kind, plot: true };
    NH.Parts.addOutline(g, 0.18, 1.04);
    return g;
  }
};
