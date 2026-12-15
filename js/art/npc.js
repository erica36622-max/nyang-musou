/* ============================================================
 * 냥이 무쌍 · 마을 상주 NPC
 * 플레이어 고양이(NH.Cat) 공용 베이스 그대로 복제 — 머리·귀·눈·코·몸통·팔다리·꼬리 비율 + 두꺼운 검은 외곽선
 * 대장장이 · 상인 · 연금술사 · 주민
 * ============================================================ */
window.NH = window.NH || {};

NH.Npc = {
  /* 플레이어와 같은 공용 고양이 베이스 (털색만 교체) */
  _catBody(opts){
    const built = NH.Cat.build({ npc: true, fur: opts.fur, furDark: opts.furDark });
    const rig = built.rig;
    return {
      root: rig.root, bodyG: rig.bodyG, headG: rig.headG,
      armL: rig.armL, armR: rig.armR, legL: rig.legL, legR: rig.legR,
      tailG: rig.tailG, ears: [rig.earL, rig.earR], mats: built.mats
    };
  },

  /* 상인 말풍선 (코인 + 상자 SVG) */
  _bubble(){
    const c = document.createElement('canvas');
    c.width = 128; c.height = 96;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 96);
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
    g.fillStyle = '#FFC93C'; g.strokeStyle = '#090d16'; g.lineWidth = 4;
    g.beginPath(); g.arc(40, 32, 15, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#B45309'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('$', 40, 33);
    g.fillStyle = '#C97B3F';
    g.beginPath(); g.rect(66, 22, 30, 24); g.fill(); g.stroke();
    g.fillStyle = '#FFE2A8'; g.fillRect(79, 22, 5, 24);
    g.fillStyle = '#8B4A1E'; g.fillRect(66, 22, 30, 6);
    const tex = new THREE.CanvasTexture(c);
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    sp.scale.set(0.86, 0.64, 1);
    sp.position.set(0, 2.05, 0);
    sp.visible = false;
    sp.renderOrder = 6;
    return sp;
  },

  make(kind, seed, opts){
    opts = opts || {};
    const P = {
      /* 치즈태비 대장장이 · 크림 삼색 상인 · 연금술사 · 러시안블루/턱시도 주민 */
      smith:     { fur: '#F59E0B', furDark: '#C2760B' },
      merchant:  { fur: '#FEF3C7', furDark: '#C9A46A' },
      alchemist: { fur: '#B9BED8', furDark: '#9AA0BF' },
      villager:  [
        { fur: '#94A3B8', furDark: '#6B7688' },
        { fur: '#3F4657', furDark: '#F1F5F9' },
        { fur: '#E7C9A0', furDark: '#B98C55' },
        { fur: '#A8B5A0', furDark: '#6E7B66' }
      ][(seed || 0) % 4]
    }[kind];
    const m = this._catBody(P);
    const rig = {
      kind, group: m.root, bodyG: m.bodyG, headG: m.headG,
      armL: m.armL, armR: m.armR, legL: m.legL, legR: m.legR, tailG: m.tailG, ears: m.ears,
      t: Math.random() * 10, swingT: 0, bubble: null, jump: 0,
      target: null, waitT: 0, walking: false, faceT: 0
    };

    if (kind === 'smith'){
      /* 진한 갈색 가죽 앞치마 */
      const apron = NH.Parts.box(0.44, 0.44, 0.05, NH.Parts.clay('#7A4A2A', { roughness: 0.85 }));
      apron.position.set(0, -0.04, 0.3);
      m.bodyG.add(apron);
      const strap = NH.Parts.box(0.06, 0.3, 0.05, NH.Parts.clay('#5C3418', { roughness: 0.85 }));
      strap.position.set(0, 0.2, 0.3); m.bodyG.add(strap);
      const pocket = NH.Parts.box(0.2, 0.12, 0.04, NH.Parts.clay('#8B5A2B', { roughness: 0.85 }));
      pocket.position.set(0, -0.12, 0.33); m.bodyG.add(pocket);
      /* 망치 (오른손) */
      const hammer = new THREE.Group();
      const handle = NH.Parts.cyl(0.024, 0.028, 0.38, NH.Parts.clay('#8B5A2B', { roughness: 0.85 }), 6);
      handle.position.y = 0.12; hammer.add(handle);
      const headM = NH.Parts.box(0.15, 0.1, 0.1, NH.Parts.clay('#9AA3C4', { roughness: 0.35, metalness: 0.5 }));
      headM.position.y = 0.32; hammer.add(headM);
      hammer.position.set(0, -0.34, 0.06);
      hammer.rotation.x = -0.4;
      m.armR.add(hammer);
      rig.hammer = hammer;
      /* 붉은 반다나 (머리) */
      const band = NH.Parts.torus(0.36, 0.04, NH.Parts.clay('#E8503F', { roughness: 0.7 }), 18);
      band.position.set(0, 0.13, 0); band.rotation.x = Math.PI / 2;
      m.headG.add(band);
      const knot = NH.Parts.box(0.07, 0.07, 0.05, NH.Parts.clay('#C0392B', { roughness: 0.7 }));
      knot.position.set(0.3, 0.13, -0.16); m.headG.add(knot);
    } else if (kind === 'merchant'){
      /* 초록 상인 조끼 + 빨간 스카프 + 베레모 */
      const vest = NH.Parts.sph(0.32, NH.Parts.clay('#3F9D63', { roughness: 0.78 }), 16);
      vest.position.set(0, 0.05, 0.02); vest.scale.set(1.0, 0.92, 0.94);
      m.bodyG.add(vest);
      const vestBack = NH.Parts.box(0.5, 0.3, 0.06, NH.Parts.clay('#2F7C50', { roughness: 0.8 }));
      vestBack.position.set(0, 0.06, -0.28); m.bodyG.add(vestBack);
      for (const s of [-1, 1]){
        const button = NH.Parts.sph(0.03, NH.Parts.clay('#FFD166', { roughness: 0.4 }), 8);
        button.position.set(0, 0.14 - (s < 0 ? 0 : 0.1), 0.31); m.bodyG.add(button);
      }
      const scarf = NH.Parts.torus(0.24, 0.06, NH.Parts.clay('#DC2626', { roughness: 0.7 }), 16);
      scarf.position.set(0, 0.42, 0); scarf.rotation.x = Math.PI / 2;
      m.bodyG.add(scarf);
      const scarfTail = NH.Parts.box(0.12, 0.26, 0.04, NH.Parts.clay('#B91C1C', { roughness: 0.7 }));
      scarfTail.position.set(0.12, 0.26, 0.26); scarfTail.rotation.z = 0.2; m.bodyG.add(scarfTail);
      /* 베레모 */
      const beret = NH.Parts.sph(0.3, NH.Parts.clay('#B91C1C', { roughness: 0.75 }), 16);
      beret.position.set(0, 0.34, -0.02); beret.scale.set(1.1, 0.42, 1.1);
      beret.rotation.z = 0.14; m.headG.add(beret);
      const knob = NH.Parts.sph(0.04, NH.Parts.clay('#7F1D1D', { roughness: 0.7 }), 8);
      knob.position.set(0, 0.44, -0.02); m.headG.add(knob);
      /* 귀 끝 갈색 (삼색) */
      for (const s of [-1, 1]){
        const tip = NH.Parts.cone(0.06, 0.13, NH.Parts.clay('#8B5A2B', { roughness: 0.8 }), 8);
        tip.position.set(s * 0.19, 0.42, 0); tip.rotation.z = s * -0.24;
        m.headG.add(tip);
      }
      rig.bubble = this._bubble();
      m.root.add(rig.bubble);
    } else if (kind === 'alchemist'){
      /* 뾰족 마법사 모자 */
      const brim = NH.Parts.cyl(0.42, 0.42, 0.035, NH.Parts.clay('#4C2A85', { roughness: 0.8 }), 18);
      brim.position.y = 0.3; m.headG.add(brim);
      const cone = NH.Parts.cone(0.24, 0.56, NH.Parts.clay('#6D3FB5', { roughness: 0.75 }), 16);
      cone.position.y = 0.6; cone.rotation.z = 0.06; m.headG.add(cone);
      const tipBall = NH.Parts.sph(0.06, NH.Parts.clay('#FFD166', { emissive: '#ffcf5c', emissiveIntensity: 0.6, roughness: 0.4 }), 8);
      tipBall.position.set(0.04, 0.88, 0); m.headG.add(tipBall);
      const star = NH.Parts.star(0.075, NH.Parts.clay('#FFD166', { emissive: '#ffcf5c', emissiveIntensity: 0.7, roughness: 0.35 }), 0.02);
      star.position.set(0.14, 0.36, 0.24); m.headG.add(star);
      /* 지팡이 (오른손) */
      const staff = new THREE.Group();
      const stick = NH.Parts.cyl(0.024, 0.03, 0.95, NH.Parts.clay('#7B5A34', { roughness: 0.85 }), 6);
      staff.add(stick);
      const orb = NH.Parts.sph(0.08, NH.Parts.clay('#C084FC', { emissive: '#A855F7', emissiveIntensity: 1.0, roughness: 0.25 }), 10);
      orb.position.y = 0.52; staff.add(orb);
      const glow = NH.Parts.glowSprite('#C084FC', 0.9, 0.4); glow.position.y = 0.52; staff.add(glow);
      staff.position.set(0, -0.34, 0.08);
      staff.rotation.z = -0.12;
      m.armR.add(staff);
      rig.staff = staff;
      rig.orb = orb;
    } else {
      /* 주민: 앞치마 · 모자/두건 · 도구·바구니 (9-1차 상주 주민 복장) */
      if (opts.apron){
        const apron = NH.Parts.box(0.4, 0.46, 0.05, NH.Parts.clay(opts.apron, { roughness: 0.85 }));
        apron.position.set(0, -0.04, 0.3); m.bodyG.add(apron);
        const strap = NH.Parts.box(0.055, 0.28, 0.04, NH.Parts.clay('#8D5B4C', { roughness: 0.85 }));
        strap.position.set(0, 0.2, 0.31); m.bodyG.add(strap);
        const hem = NH.Parts.box(0.4, 0.06, 0.06, NH.Parts.clay('#FFFDF7', { roughness: 0.9 }));
        hem.position.set(0, -0.26, 0.31); m.bodyG.add(hem);
      }
      if (opts.hat){
        const brim = NH.Parts.cyl(0.38, 0.38, 0.04, NH.Parts.clay(opts.hat, { roughness: 0.88 }), 16);
        brim.position.y = 0.3; m.headG.add(brim);
        const crown = NH.Parts.cyl(0.19, 0.22, 0.14, NH.Parts.clay(opts.hat, { roughness: 0.88 }), 14);
        crown.position.y = 0.38; m.headG.add(crown);
      } else {
        /* 두건 */
        const hood = NH.Parts.sph(0.3, NH.Parts.clay(opts.apron || '#84A98C', { roughness: 0.88 }), 16);
        hood.scale.set(1.04, 0.72, 1.04);
        hood.position.y = 0.42; m.headG.add(hood);
      }
      if (opts.tool === 'basket'){
        const basket = NH.Parts.cyl(0.14, 0.11, 0.16, NH.Parts.clay('#C08552', { roughness: 0.88 }), 10);
        basket.position.set(0, -0.34, 0.1); m.armL.add(basket);
        const handle = NH.Parts.torus(0.12, 0.018, NH.Parts.clay('#8D5B4C', { roughness: 0.9 }), 10);
        handle.position.set(0, -0.26, 0.1); handle.rotation.x = 0.2; m.armL.add(handle);
        for (let i = 0; i < 3; i++){
          const berry = NH.Parts.sph(0.035, NH.Parts.clay(i ? '#E8503F' : '#F2CC8F', { roughness: 0.6 }), 8);
          berry.position.set((i - 1) * 0.05, -0.28, 0.1); m.armL.add(berry);
        }
      } else if (opts.tool === 'broom'){
        const stick = NH.Parts.cyl(0.022, 0.026, 0.7, NH.Parts.clay('#8D5B4C', { roughness: 0.9 }), 6);
        stick.position.set(0, -0.1, 0.12); stick.rotation.z = 0.24; m.armR.add(stick);
        const head = NH.Parts.box(0.16, 0.14, 0.08, NH.Parts.clay('#D9B45C', { roughness: 0.95 }));
        head.position.set(0.12, -0.44, 0.12); m.armR.add(head);
      }
      if ((seed || 0) % 2 === 0){
        const brim = NH.Parts.cyl(0.4, 0.4, 0.03, NH.Parts.clay('#E8C874', { roughness: 0.85 }), 16);
        brim.position.y = 0.3; m.headG.add(brim);
        const crown = NH.Parts.cyl(0.2, 0.23, 0.16, NH.Parts.clay('#D9B45C', { roughness: 0.85 }), 14);
        crown.position.y = 0.39; m.headG.add(crown);
        const band = NH.Parts.torus(0.21, 0.022, NH.Parts.clay('#B91C1C', { roughness: 0.7 }), 14);
        band.position.y = 0.33; band.rotation.x = Math.PI / 2; m.headG.add(band);
      } else {
        const scarf = NH.Parts.torus(0.24, 0.055, NH.Parts.clay('#2563EB', { roughness: 0.7 }), 16);
        scarf.position.set(0, 0.42, 0); scarf.rotation.x = Math.PI / 2; m.bodyG.add(scarf);
        const t = NH.Parts.box(0.11, 0.24, 0.04, NH.Parts.clay('#1D4ED8', { roughness: 0.7 }));
        t.position.set(-0.11, 0.26, 0.26); t.rotation.z = -0.18; m.bodyG.add(t);
      }
    }

    /* 상태별 갱신 */
    const BODY_Y = 0.66;
    rig.update = (dt, t, heroDist, heroPos) => {
      rig.t += dt;
      if (rig.baseY == null) rig.baseY = rig.group.position.y;
      const tt = rig.t;
      m.bodyG.position.y = BODY_Y + Math.sin(tt * 2.1) * 0.012;
      m.ears[0].rotation.z = 0.24 + Math.sin(tt * 3.3) * 0.05;
      m.ears[1].rotation.z = -0.24 - Math.sin(tt * 3.7) * 0.05;
      m.tailG.rotation.y = Math.sin(tt * 1.6) * 0.22;

      if (kind === 'smith'){
        rig.swingT += dt;
        const cyc = 1.55;
        const k = (rig.swingT % cyc) / cyc;
        let ang;
        if (k < 0.45) ang = -0.3 - (k / 0.45) * 1.5;
        else if (k < 0.62) ang = -1.8 + ((k - 0.45) / 0.17) * 2.5;
        else ang = 0.7 - ((k - 0.62) / 0.38) * 1.0;
        m.armR.rotation.x = ang;
        m.armR.rotation.z = -0.24;
        m.headG.rotation.x = 0.12 + Math.sin(tt * 2) * 0.03;
        if (rig.lastK != null && rig.lastK < 0.62 && k >= 0.62){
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
          m.armR.rotation.z = -0.24 - Math.abs(Math.sin(rig.jump * 7)) * 1.5;
          m.armL.rotation.z = 0.24 + Math.abs(Math.sin(rig.jump * 7 + 1)) * 0.5;
          if (rig.bubble) rig.bubble.visible = true;
          if (heroPos){
            const want = Math.atan2(heroPos.x - rig.group.position.x, heroPos.z - rig.group.position.z);
            rig.group.rotation.y = NH.Util.rotateTowards(rig.group.rotation.y, want, dt * 4);
            if (rig.bubble) rig.bubble.position.set(0, 2.05 + j * 0.10, 0);
          }
          if (!rig.wasNear) NH.Audio.ui();
          rig.wasNear = true;
        } else {
          rig.group.position.y = rig.baseY;
          m.armR.rotation.z = -0.24 + Math.sin(tt * 1.4) * 0.05;
          m.armL.rotation.z = 0.24 - Math.sin(tt * 1.4) * 0.05;
          if (rig.bubble) rig.bubble.visible = false;
          rig.wasNear = false;
        }
      } else if (kind === 'alchemist'){
        m.armR.rotation.x = -0.5 + Math.sin(tt * 1.3) * 0.22;
        m.armR.rotation.z = -0.24 + Math.sin(tt * 1.9) * 0.1;
        m.headG.rotation.y = Math.sin(tt * 0.7) * 0.3;
        if (rig.staff) rig.staff.rotation.z = -0.12 + Math.sin(tt * 1.6) * 0.08;
        if (rig.orb) rig.orb.scale.setScalar(1 + Math.sin(tt * 3) * 0.12);
        if (Math.random() < dt * 1.4){
          const p = new THREE.Vector3(rig.group.position.x, rig.group.position.y + 1.55, rig.group.position.z);
          NH.FX.spawnSparks(p, '#C084FC', 1, { speed: 0.5, up: 1.4, life: 0.7, gravity: -1 });
        }
      } else {
        /* 주민: 자기 자리(거점 앞) 주변 순찰 */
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
          m.bodyG.position.y = BODY_Y + Math.abs(Math.sin(tt * 9)) * 0.035;
        } else {
          rig.walking = false;
          m.legL.rotation.x *= 0.85; m.legR.rotation.x *= 0.85;
          m.armL.rotation.x *= 0.85; m.armR.rotation.x *= 0.85;
          if (rig.waitT <= 0){
            rig.waitT = 1.6 + Math.random() * 2.4;
            /* ?v=41: 표지판·울타리 안으로 걸어 들어가 끼지 않게 막힌 목적지는 다시 뽑는다 */
            let tx = home.x, tz = home.z;
            const W = NH.World;
            for (let k = 0; k < 6; k++){
              const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * 1.2;
              const cx = home.x + Math.cos(a) * r, cz = home.z + Math.sin(a) * r;
              if (W && W.blockedAt && W.blockedAt(cx, cz, 0.55)) continue;
              tx = cx; tz = cz; break;
            }
            rig.target = { x: tx, z: tz };
          }
          /* 이미 소품 안에 들어가 있으면 집 쪽으로 빠져나온다 */
          if (NH.World && NH.World.blockedAt && NH.World.blockedAt(rig.group.position.x, rig.group.position.z, 0.45)){
            const bx = home.x - rig.group.position.x, bz = home.z - rig.group.position.z;
            const bd = Math.hypot(bx, bz) || 1;
            rig.group.position.x += (bx / bd) * Math.min(0.35, dt * 1.4);
            rig.group.position.z += (bz / bd) * Math.min(0.35, dt * 1.4);
            rig.group.position.y = NH.World.getGroundHeight(rig.group.position.x, rig.group.position.z);
          }
          rig.waitT -= dt;
          m.headG.rotation.y = Math.sin(tt * 1.1 + (rig.seed || 0)) * 0.55;
        }
      }
    };
    rig.baseY = 0;
    return rig;
  }
};
