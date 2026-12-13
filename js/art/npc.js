/* ============================================================
 * 냥이 무쌍 · 마을 상주 NPC (카툰 툰 셰이딩 + 검은 외곽선)
 * 대장장이 · 상인 · 연금술사 · 주민
 * ============================================================ */
window.NH = window.NH || {};

NH.Npc = {
  /* 공통 고양이 몸체 */
  _catBody(opts){
    const root = new THREE.Group();
    const bodyG = new THREE.Group();
    bodyG.position.y = 0.56;
    root.add(bodyG);

    const fur = NH.Parts.clay(opts.fur, { roughness: 0.62 });
    const furDark = NH.Parts.clay(opts.furDark || opts.fur, { roughness: 0.66 });
    const white = NH.Parts.clay('#FFF7EA', { roughness: 0.6 });
    const eyeMat = NH.Parts.clay('#2a2440', { roughness: 0.3 });
    const noseMat = NH.Parts.clay('#FF9EC0', { roughness: 0.55 });

    const torso = NH.Parts.capsule(0.24, 0.16, fur, 14);
    torso.scale.set(1, 1, 0.92);
    bodyG.add(torso);
    const belly = NH.Parts.sph(0.2, white, 12);
    belly.position.set(0, -0.01, 0.12); belly.scale.set(1, 1.05, 0.5);
    bodyG.add(belly);

    const headG = new THREE.Group();
    headG.position.set(0, 0.46, 0);
    bodyG.add(headG);
    const head = NH.Parts.sph(0.28, fur, 18);
    head.scale.set(1.05, 0.98, 0.96);
    headG.add(head);
    const muzzle = NH.Parts.sph(0.12, white, 12);
    muzzle.position.set(0, -0.07, 0.2); muzzle.scale.set(1.15, 0.85, 0.9);
    headG.add(muzzle);
    const nose = NH.Parts.cone(0.035, 0.045, noseMat, 3);
    nose.position.set(0, -0.02, 0.31); nose.rotation.x = Math.PI / 2;
    headG.add(nose);
    for (const s of [-1, 1]){
      const eye = NH.Parts.sph(0.072, eyeMat, 10);
      eye.position.set(s * 0.115, 0.05, 0.22); eye.scale.set(0.95, 1.12, 0.7);
      headG.add(eye);
      const hi = NH.Parts.sph(0.026, white, 6);
      hi.position.set(s * 0.104, 0.085, 0.28);
      headG.add(hi);
      const blush = NH.Parts.sph(0.055, NH.Parts.clay('#FFC6D4', { transparent: true, opacity: 0.5, roughness: 0.8 }), 8);
      blush.position.set(s * 0.19, -0.05, 0.19); blush.scale.set(1, 0.7, 0.35);
      headG.add(blush);
    }
    /* 귀 */
    const ears = [];
    for (const s of [-1, 1]){
      const ear = new THREE.Group();
      ear.position.set(s * 0.15, 0.2, 0);
      const m = NH.Parts.cone(0.115, 0.24, fur, 10);
      m.position.y = 0.1; ear.add(m);
      const inner = NH.Parts.cone(0.065, 0.14, NH.Parts.clay('#FFC6D4', { roughness: 0.6 }), 8);
      inner.position.set(0, 0.08, 0.04); ear.add(inner);
      ear.rotation.z = s * 0.22;
      headG.add(ear);
      ears.push(ear);
    }
    /* 수염 */
    const whMat = NH.Parts.clay('#ffffff', { transparent: true, opacity: 0.8, roughness: 0.5 });
    for (const s of [-1, 1]){
      for (let i = 0; i < 2; i++){
        const w = NH.Parts.cyl(0.005, 0.005, 0.18, whMat, 4);
        w.position.set(s * 0.19, -0.06 + i * 0.04, 0.25);
        w.rotation.z = Math.PI / 2 - s * (0.3 + i * 0.14);
        w.rotation.y = s * 0.3;
        headG.add(w);
      }
    }
    /* 팔 */
    const arms = {};
    for (const s of [-1, 1]){
      const arm = new THREE.Group();
      arm.position.set(s * 0.23, 0.14, 0.02);
      const up = NH.Parts.capsule(0.07, 0.09, fur, 9);
      up.position.y = -0.08; arm.add(up);
      const paw = NH.Parts.sph(0.078, white, 9);
      paw.position.set(0, -0.18, 0.02); arm.add(paw);
      arm.rotation.z = s * -0.18;
      bodyG.add(arm);
      arms[s < 0 ? 'L' : 'R'] = arm;
    }
    /* 다리 */
    const legs = {};
    for (const s of [-1, 1]){
      const leg = new THREE.Group();
      leg.position.set(s * 0.11, 0.34, 0);
      const th = NH.Parts.capsule(0.075, 0.09, fur, 9);
      th.position.y = -0.08; leg.add(th);
      const foot = NH.Parts.capsule(0.085, 0.05, white, 9);
      foot.position.set(0, -0.19, 0.04); foot.rotation.x = Math.PI / 2; leg.add(foot);
      root.add(leg);
      legs[s < 0 ? 'L' : 'R'] = leg;
    }
    /* 꼬리 */
    const tail = new THREE.Group();
    tail.position.set(0, 0.02, -0.2);
    const t1 = NH.Parts.capsule(0.05, 0.2, fur, 8);
    t1.position.set(0, 0.14, -0.04); t1.rotation.x = -0.35; t1.rotation.z = 0.2; tail.add(t1);
    const t2 = NH.Parts.capsule(0.042, 0.18, furDark, 8);
    t2.position.set(0.12, 0.36, -0.06); t2.rotation.x = -0.1; t2.rotation.z = 0.75; tail.add(t2);
    const tip = NH.Parts.sph(0.05, white, 8);
    tip.position.set(0.26, 0.44, -0.06); tail.add(tip);
    bodyG.add(tail);

    NH.Parts.addOutline(bodyG, 0.2, 1.045);
    return { root, bodyG, headG, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R, tail, ears, headY: 0.46 };
  },

  /* 상인 말풍선 (코인 + 상자 SVG) */
  _bubble(){
    const c = document.createElement('canvas');
    c.width = 128; c.height = 96;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 96);
    /* 말풍선 */
    g.fillStyle = 'rgba(255,255,255,0.96)';
    g.strokeStyle = '#090d16'; g.lineWidth = 6;
    const r = 22;
    g.beginPath();
    g.moveTo(14 + r, 8); g.lineTo(114 - r, 8); g.quadraticCurveTo(114, 8, 114, 8 + r);
    g.lineTo(114, 56 - r); g.quadraticCurveTo(114, 56, 114 - r, 56);
    g.lineTo(70, 56); g.lineTo(56, 78); g.lineTo(56, 56);
    g.lineTo(14 + r, 56); g.quadraticCurveTo(14, 56, 14, 56 - r);
    g.lineTo(14, 8 + r); g.quadraticCurveTo(14, 8, 14 + r, 8);
    g.closePath(); g.fill(); g.stroke();
    /* 코인 */
    g.fillStyle = '#FFC93C'; g.strokeStyle = '#090d16'; g.lineWidth = 4;
    g.beginPath(); g.arc(40, 32, 15, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#B45309'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('$', 40, 33);
    /* 상자 */
    g.fillStyle = '#C97B3F';
    g.beginPath(); g.rect(66, 22, 30, 24); g.fill(); g.stroke();
    g.fillStyle = '#FFE2A8'; g.fillRect(79, 22, 5, 24);
    g.fillStyle = '#8B4A1E'; g.fillRect(66, 22, 30, 6);
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    sp.scale.set(0.86, 0.64, 1);
    sp.position.set(0, 1.62, 0);
    sp.visible = false;
    sp.renderOrder = 6;
    return sp;
  },

  make(kind, seed){
    const P = {
      smith:     { fur: '#F2A25C', furDark: '#D9823C' },
      merchant:  { fur: '#FFF0D9', furDark: '#EBD3B4' },
      alchemist: { fur: '#B9BED8', furDark: '#9AA0BF' },
      villager:  [{ fur: '#F6C6D8', furDark: '#E4A5BD' }, { fur: '#C9E4B8', furDark: '#A9CD95' }][(seed || 0) % 2]
    }[kind];
    const m = this._catBody(P);
    const rig = {
      kind, group: m.root, bodyG: m.bodyG, headG: m.headG,
      armL: m.armL, armR: m.armR, legL: m.legL, legR: m.legR, tail: m.tail, ears: m.ears,
      t: Math.random() * 10, swingT: 0, bubble: null, jump: 0,
      target: null, waitT: 0, walking: false, faceT: 0
    };

    if (kind === 'smith'){
      /* 가죽 앞치마 */
      const apron = NH.Parts.box(0.34, 0.34, 0.04, NH.Parts.clay('#7A4A2A', { roughness: 0.85 }));
      apron.position.set(0, -0.02, 0.2);
      m.bodyG.add(apron);
      const strap = NH.Parts.box(0.05, 0.26, 0.04, NH.Parts.clay('#5C3418', { roughness: 0.85 }));
      strap.position.set(0, 0.16, 0.2); m.bodyG.add(strap);
      /* 망치 (오른손) */
      const hammer = new THREE.Group();
      const handle = NH.Parts.cyl(0.022, 0.026, 0.36, NH.Parts.clay('#8B5A2B', { roughness: 0.85 }), 6);
      handle.position.y = 0.12; hammer.add(handle);
      const headM = NH.Parts.box(0.14, 0.09, 0.09, NH.Parts.clay('#9AA3C4', { roughness: 0.35, metalness: 0.5 }));
      headM.position.y = 0.3; hammer.add(headM);
      hammer.position.set(0, -0.16, 0.04);
      hammer.rotation.x = -0.4;
      m.armR.add(hammer);
      rig.hammer = hammer;
      /* 머리 수건 */
      const band = NH.Parts.torus(0.27, 0.035, NH.Parts.clay('#E8503F', { roughness: 0.7 }), 16);
      band.position.set(0, 0.16, 0); band.rotation.x = Math.PI / 2;
      m.headG.add(band);
    } else if (kind === 'merchant'){
      /* 모자 */
      const brim = NH.Parts.cyl(0.34, 0.34, 0.03, NH.Parts.clay('#8B5E3C', { roughness: 0.8 }), 16);
      brim.position.y = 0.24; m.headG.add(brim);
      const crown = NH.Parts.cyl(0.2, 0.22, 0.2, NH.Parts.clay('#A9713F', { roughness: 0.78 }), 14);
      crown.position.y = 0.35; m.headG.add(crown);
      const hatBand = NH.Parts.torus(0.21, 0.022, NH.Parts.clay('#E8503F', { roughness: 0.7 }), 14);
      hatBand.position.y = 0.27; hatBand.rotation.x = Math.PI / 2; m.headG.add(hatBand);
      /* 배낭 (등 뒤) */
      const pack = NH.Parts.box(0.26, 0.3, 0.18, NH.Parts.clay('#6B4A2A', { roughness: 0.88 }));
      pack.position.set(0, 0.02, -0.24); m.bodyG.add(pack);
      const flap = NH.Parts.box(0.28, 0.1, 0.04, NH.Parts.clay('#8B5E3C', { roughness: 0.85 }));
      flap.position.set(0, 0.12, -0.33); m.bodyG.add(flap);
      rig.bubble = this._bubble();
      m.root.add(rig.bubble);
    } else if (kind === 'alchemist'){
      /* 뾰족 마법사 모자 */
      const brim = NH.Parts.cyl(0.38, 0.38, 0.03, NH.Parts.clay('#4C2A85', { roughness: 0.8 }), 16);
      brim.position.y = 0.22; m.headG.add(brim);
      const cone = NH.Parts.cone(0.22, 0.5, NH.Parts.clay('#6D3FB5', { roughness: 0.75 }), 14);
      cone.position.y = 0.46; m.headG.add(cone);
      const tipBall = NH.Parts.sph(0.06, NH.Parts.clay('#FFD166', { emissive: '#ffcf5c', emissiveIntensity: 0.8, roughness: 0.4 }), 8);
      tipBall.position.set(0, 0.72, 0); m.headG.add(tipBall);
      const star = NH.Parts.star(0.08, NH.Parts.clay('#FFD166', { emissive: '#ffcf5c', emissiveIntensity: 0.9, roughness: 0.35 }), 0.02);
      star.position.set(0.12, 0.34, 0.2); m.headG.add(star);
      /* 지팡이 (오른손) */
      const staff = new THREE.Group();
      const stick = NH.Parts.cyl(0.022, 0.028, 0.9, NH.Parts.clay('#7B5A34', { roughness: 0.85 }), 6);
      staff.add(stick);
      const orb = NH.Parts.sph(0.075, NH.Parts.clay('#C084FC', { emissive: '#A855F7', emissiveIntensity: 1.4, roughness: 0.25 }), 10);
      orb.position.y = 0.5; staff.add(orb);
      const glow = NH.Parts.glowSprite('#C084FC', 0.9, 0.45); glow.position.y = 0.5; staff.add(glow);
      staff.position.set(0, -0.16, 0.06);
      staff.rotation.z = -0.12;
      m.armR.add(staff);
      rig.staff = staff;
      rig.orb = orb;
    }

    /* 상태별 갱신 */
    rig.update = (dt, t, heroDist, heroPos) => {
      rig.t += dt;
      if (rig.baseY == null) rig.baseY = rig.group.position.y;
      const tt = rig.t;
      /* 호흡 */
      m.bodyG.position.y = 0.56 + Math.sin(tt * 2.1) * 0.012;
      m.ears[0].rotation.z = 0.22 + Math.sin(tt * 3.3) * 0.05;
      m.ears[1].rotation.z = -0.22 - Math.sin(tt * 3.7) * 0.05;
      m.tail.rotation.y = Math.sin(tt * 1.6) * 0.22;

      if (kind === 'smith'){
        rig.swingT += dt;
        const cyc = 1.55;
        const k = (rig.swingT % cyc) / cyc;
        /* 들어올렸다가 내리치기 */
        let ang;
        if (k < 0.45) ang = -0.3 - (k / 0.45) * 1.5;
        else if (k < 0.62) ang = -1.8 + ((k - 0.45) / 0.17) * 2.5;
        else ang = 0.7 - ((k - 0.62) / 0.38) * 1.0;
        m.armR.rotation.x = ang;
        m.armR.rotation.z = -0.18;
        m.headG.rotation.x = 0.12 + Math.sin(tt * 2) * 0.03;
        if (rig.lastK != null && rig.lastK < 0.62 && k >= 0.62){
          /* 모루 타격 */
          const ap = rig.anvil || rig.group.position;
          const at = new THREE.Vector3(ap.x, rig.group.position.y + 0.85, ap.z);
          NH.FX.spawnSparks(at, '#FFD166', 9, { speed: 2.6, up: 3.4, life: 0.42 });
          NH.FX.spawnSparks(at, '#FF8A3C', 5, { speed: 1.8, up: 2.6, life: 0.35 });
          if (rig.group.position.distanceTo(NH.Hero.rig.root.position) < 12) NH.Audio.smash();
          m.bodyG.rotation.x = 0.1;
        }
        rig.lastK = k;
        m.bodyG.rotation.x *= 0.9;
      } else if (kind === 'merchant'){
        const near = heroDist < 4.6;
        if (near){
          rig.jump += dt;
          const j = Math.abs(Math.sin(rig.jump * 6));
          rig.group.position.y = rig.baseY + j * 0.14;
          m.armR.rotation.z = -0.18 - Math.abs(Math.sin(rig.jump * 7)) * 1.5;
          m.armL.rotation.z = 0.18 + Math.abs(Math.sin(rig.jump * 7 + 1)) * 0.5;
          if (rig.bubble) rig.bubble.visible = true;
          if (heroPos){
            const want = Math.atan2(heroPos.x - rig.group.position.x, heroPos.z - rig.group.position.z);
            rig.group.rotation.y = NH.Util.rotateTowards(rig.group.rotation.y, want, dt * 4);
            if (rig.bubble) rig.bubble.position.set(0, 1.62 + j * 0.10, 0);
          }
          if (!rig.wasNear) NH.Audio.ui();
          rig.wasNear = true;
        } else {
          rig.group.position.y = rig.baseY;
          m.armR.rotation.z = -0.18 + Math.sin(tt * 1.4) * 0.05;
          m.armL.rotation.z = 0.18 - Math.sin(tt * 1.4) * 0.05;
          if (rig.bubble) rig.bubble.visible = false;
          rig.wasNear = false;
        }
      } else if (kind === 'alchemist'){
        m.armR.rotation.x = -0.5 + Math.sin(tt * 1.3) * 0.22;
        m.armR.rotation.z = -0.18 + Math.sin(tt * 1.9) * 0.1;
        m.headG.rotation.y = Math.sin(tt * 0.7) * 0.3;
        if (rig.staff) rig.staff.rotation.z = -0.12 + Math.sin(tt * 1.6) * 0.08;
        if (rig.orb) rig.orb.scale.setScalar(1 + Math.sin(tt * 3) * 0.12);
        if (Math.random() < dt * 1.4){
          const p = new THREE.Vector3(rig.group.position.x, rig.group.position.y + 1.55, rig.group.position.z);
          NH.FX.spawnSparks(p, '#C084FC', 1, { speed: 0.5, up: 1.4, life: 0.7, gravity: -1 });
        }
      } else {
        /* 주민: 광장 순찰 */
        const home = rig.home || { x: 0, z: 0 };
        if (!rig.target) rig.target = { x: home.x, z: home.z };
        const dx = rig.target.x - rig.group.position.x, dz = rig.target.z - rig.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.25 && rig.waitT <= 0){
          rig.walking = true;
          const sp = 0.85;
          const step = Math.min(d, sp * dt);
          const nx = rig.group.position.x + dx / d * step;
          const nz = rig.group.position.z + dz / d * step;
          rig.group.position.x = nx; rig.group.position.z = nz;
          rig.group.position.y = NH.World.getGroundHeight(nx, nz);
          const want = Math.atan2(dx, dz);
          rig.group.rotation.y = NH.Util.rotateTowards(rig.group.rotation.y, want, dt * 6);
          m.legL.rotation.x = Math.sin(tt * 9) * 0.55;
          m.legR.rotation.x = -Math.sin(tt * 9) * 0.55;
          m.armL.rotation.x = -Math.sin(tt * 9) * 0.35;
          m.armR.rotation.x = Math.sin(tt * 9) * 0.35;
          m.bodyG.position.y = 0.56 + Math.abs(Math.sin(tt * 9)) * 0.035;
        } else {
          rig.walking = false;
          m.legL.rotation.x *= 0.85; m.legR.rotation.x *= 0.85;
          m.armL.rotation.x *= 0.85; m.armR.rotation.x *= 0.85;
          if (rig.waitT <= 0){
            rig.waitT = 1.6 + Math.random() * 2.4;
            rig.lookT = 0;
            const a = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 2.2;
            rig.target = { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.9 };
          }
          rig.waitT -= dt;
          /* 두리번거리기 */
          m.headG.rotation.y = Math.sin(tt * 1.1 + (rig.seed || 0)) * 0.55;
        }
      }
    };
    rig.baseY = 0;
    return rig;
  }
};
