/* ============================================================
 * 냥이 무쌍 · 전리품 (자석 흡수·가방·마을 정산 폭풍)
 * ============================================================ */
window.NH = window.NH || {};

NH.Loot = {
  items: [],
  bag: [],
  settling: false,
  settleQueue: [],
  pickCombo: 0,
  comboT: 0,
  lastFullWarn: 0,
  geo: null,

  init(scene){
    this.scene = scene;
    this.geo = {
      gem: new THREE.OctahedronGeometry(0.19, 0),
      coin: new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12),
      stone: new THREE.DodecahedronGeometry(0.17, 0),
      wood: new THREE.BoxGeometry(0.26, 0.16, 0.16),
      ore: new THREE.DodecahedronGeometry(0.18, 0),
      heal: new THREE.SphereGeometry(0.16, 10, 8)
    };
    this.mats = {
      gem: new THREE.MeshStandardMaterial({ color: '#5de3ff', emissive: '#2fa8c8', emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.3 }),
      coin: new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#a07a1a', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.6 }),
      stone: new THREE.MeshStandardMaterial({ color: '#8fb3ff', emissive: '#3d5fd0', emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.3 }),
      wood: new THREE.MeshStandardMaterial({ color: '#b07d43', roughness: 0.8 }),
      ore: new THREE.MeshStandardMaterial({ color: '#9aa8c8', emissive: '#5b6a9a', emissiveIntensity: 0.4, roughness: 0.5, metalness: 0.4 }),
      heal: new THREE.MeshStandardMaterial({ color: '#ff8fb8', emissive: '#ff4d7d', emissiveIntensity: 1.0, roughness: 0.3 })
    };
  },

  bagCap(){ return NH.Progress.bagCap(); },
  bagCount(){ return this.bag.length; },
  isFull(){ return this.bag.length >= this.bagCap(); },

  spawn(type, pos, value){
    const mesh = new THREE.Mesh(this.geo[type], this.mats[type]);
    mesh.position.set(pos.x + (Math.random() - 0.5) * 0.8, 0.5, pos.z + (Math.random() - 0.5) * 0.8);
    mesh.castShadow = true;
    this.scene.add(mesh);
    const glow = NH.Parts.glowSprite(type === 'gem' ? '#5de3ff' : type === 'coin' ? '#ffd166' : '#8fb3ff', 0.7, 0.5);
    mesh.add(glow);
    const it = {
      type, value: value == null ? (type === 'gem' ? 5 : type === 'coin' ? 3 : 1) : value,
      mesh, pos: mesh.position, vel: new THREE.Vector3((Math.random() - 0.5) * 3.2, 4 + Math.random() * 2, (Math.random() - 0.5) * 3.2),
      state: 'drop', delay: 0.25, magnet: false, t: 0, spin: 4 + Math.random() * 4
    };
    mesh.scale.setScalar(1);
    this.items.push(it);
    return it;
  },

  spawnResource(kind, pos, type, value){
    const mesh = new THREE.Mesh(type === 'wood' ? this.geo.wood : this.geo[type] || this.geo.ore,
      type === 'gold' ? this.mats.coin : type === 'wood' ? this.mats.wood : this.mats.ore);
    mesh.position.copy(pos);
    mesh.position.y = 0.9;
    this.scene.add(mesh);
    const it = {
      type: type || (kind === 'tree' ? 'wood' : 'ore'), kind, value: value == null ? 1 : value,
      mesh, pos: mesh.position,
      vel: new THREE.Vector3((Math.random() - 0.5) * 3.4, 3.5 + Math.random() * 2.4, (Math.random() - 0.5) * 3.4),
      state: 'resource', delay: 0.18, magnet: false, t: 0, spin: 8
    };
    mesh.castShadow = true;
    this.items.push(it);
    return it;
  },

  spawnHeal(pos){
    const mesh = new THREE.Mesh(this.geo.heal, this.mats.heal);
    mesh.position.copy(pos);
    this.scene.add(mesh);
    mesh.add(NH.Parts.glowSprite('#ff8fb8', 1.1, 0.7));
    const it = { type: 'heal', value: 0.15, mesh, pos: mesh.position, vel: new THREE.Vector3((Math.random() - 0.5) * 3, 4, (Math.random() - 0.5) * 3), state: 'drop', delay: 0.2, t: 0, spin: 5 };
    this.items.push(it);
    return it;
  },

  update(dt, elapsed){
    /* 콤보 타이머 */
    this.comboT -= dt;
    if (this.comboT <= 0) this.pickCombo = 0;

    const hero = NH.Hero;
    const magnet = NH.Progress.magnetRange();
    for (let i = this.items.length - 1; i >= 0; i--){
      const it = this.items[i];
      it.t += dt;
      /* 낙하 */
      if (it.state === 'drop' || it.state === 'resource'){
        it.vel.y -= 20 * dt;
        it.pos.addScaledVector(it.vel, dt);
        if (it.pos.y < 0.24){
          it.pos.y = 0.24;
          it.vel.y *= -0.45;
          it.vel.x *= 0.6; it.vel.z *= 0.6;
          if (Math.abs(it.vel.y) < 0.6) it.vel.y = 0;
        }
        it.mesh.rotation.y += it.spin * dt;
        if (it.t > it.delay){
          /* 반동 후 흡수 */
          if (!it.magnet && !this.isFull() && Math.hypot(it.pos.x - hero.pos.x, it.pos.z - hero.pos.z) < magnet){
            it.magnet = true;
            it.bounceT = 0.08;
            it.bounceDir = new THREE.Vector3(it.pos.x - hero.pos.x, 0, it.pos.z - hero.pos.z).normalize();
            it.speed = 3;
          }
          if (it.magnet){
            if (it.bounceT > 0){
              it.bounceT -= dt;
              it.pos.addScaledVector(it.bounceDir, 2.4 * dt);
            } else {
              it.speed += 1600 * dt * dt * 6;
              const dir = new THREE.Vector3(hero.pos.x - it.pos.x, 1.0 - it.pos.y, hero.pos.z - it.pos.z).normalize();
              it.pos.addScaledVector(dir, it.speed * dt);
              if (Math.hypot(it.pos.x - hero.pos.x, it.pos.z - hero.pos.z) < 0.75){
                this.pickup(it, i);
                continue;
              }
            }
          }
        }
        if (it.t > 45) this.remove(i);
      } else if (it.state === 'fly'){
        /* 정산 연출 */
        it.progress = Math.min(1, it.progress + dt / (it.dur || 0.42));
        const k = it.progress;
        const px = NH.Util.lerp(it.from.x, it.to.x, k);
        const pz = NH.Util.lerp(it.from.z, it.to.z, k);
        const py = NH.Util.lerp(it.from.y, it.to.y, k) + Math.sin(k * Math.PI) * (it.arc || 2.4);
        it.pos.set(px, py, pz);
        it.mesh.rotation.y += 10 * dt;
        if (k >= 1){
          NH.FX.spawnSparks(it.to.clone(), it.color || '#ffd166', 6, { speed: 2, up: 2.5, life: 0.4 });
          this.scene.remove(it.mesh);
          this.items.splice(i, 1);
          if (it.onArrive) it.onArrive();
        }
      }
    }
  },

  pickup(it, idx){
    if (it.type === 'wood' || it.type === 'ore'){
      NH.Progress.addResource(it.type, it.value);
      this.pickCombo++;
      this.comboT = 0.6;
      NH.Audio.pickup(1 + Math.min(0.8, this.pickCombo * 0.06));
      NH.FX.floatText(it.pos.clone(), (it.type === 'wood' ? '🪵 +' : '🪨 +') + it.value, it.type === 'wood' ? 'wood' : 'ore', { life: 0.7 });
      this.scene.remove(it.mesh);
      this.items.splice(idx, 1);
      return;
    }
    if (it.type === 'heal'){
      NH.Hero.heal(NH.Hero.maxHp * it.value);
      NH.Audio.heal();
      this.scene.remove(it.mesh);
      this.items.splice(idx, 1);
      return;
    }
    if (this.isFull()){
      it.magnet = false;
      if (performance.now() - this.lastFullWarn > 4000){
        this.lastFullWarn = performance.now();
        NH.Audio.bagFull();
        NH.UI.toast('🎒 가방이 가득! 마을 빛의 원에서 정산하세요', 'warn');
      }
      return;
    }
    /* 가방 적재 */
    this.bag.push({ type: it.type, value: it.value });
    this.pickCombo++;
    this.comboT = 0.7;
    NH.Audio.pickup(1 + Math.min(0.8, this.pickCombo * 0.07));
    NH.FX.spawnSparks(it.pos.clone(), it.type === 'gem' ? '#5de3ff' : it.type === 'coin' ? '#ffd166' : '#8fb3ff', 4, { speed: 1.4, up: 2, life: 0.3 });
    this.scene.remove(it.mesh);
    this.items.splice(idx, 1);
    NH.UI.updateBag();
  },

  remove(i){
    this.scene.remove(this.items[i].mesh);
    this.items.splice(i, 1);
  },

  /* ---------- 마을 정산 폭풍 ---------- */
  settle(){
    if (this.settling || this.bag.length === 0) return;
    this.settling = true;
    const total = this.bag.length;
    const camp = new THREE.Vector3(2.6, 1.9, 1.4);
    const hero = NH.Hero;
    const sums = { xp: 0, gold: 0, blue: 0 };
    const list = this.bag.slice();
    this.bag = [];
    /* 재화는 즉시 적립 (연출과 분리해 저사양에서도 정산 누락 없음) */
    for (const item of list){
      if (item.type === 'gem') sums.xp += item.value;
      else if (item.type === 'coin') sums.gold += item.value;
      else sums.blue += item.value;
    }
    const goldGain = Math.round(sums.gold * NH.Progress.goldMul());
    const xpGain = Math.round(sums.xp * NH.Progress.xpMul());
    NH.Progress.addGold(goldGain, true);
    NH.Progress.addBlue(sums.blue);
    NH.Progress.addXp(xpGain);
    NH.Progress.questEvent('settle', 1);
    NH.UI.updateWallet();
    list.forEach((item, i) => {
      const mesh = new THREE.Mesh(this.geo[item.type], this.mats[item.type]);
      mesh.position.copy(hero.pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.0, (Math.random() - 0.5) * 0.8));
      this.scene.add(mesh);
      const from = mesh.position.clone();
      const to = camp.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5));
      const obj = {
        type: item.type, value: item.value, mesh, pos: mesh.position, state: 'fly',
        progress: 0, from, to, dur: 0.38 + Math.random() * 0.12, arc: 2.2 + Math.random(),
        color: item.type === 'gem' ? '#5de3ff' : item.type === 'coin' ? '#ffd166' : '#8fb3ff',
        onArrive: () => {
          NH.Audio.coin(1 + Math.min(0.9, (i / Math.max(1, total)) * 0.9));
        }
      };
      /* 등장 지연 */
      obj.progress = -i * 0.012;
      this.items.push(obj);
    });
    NH.Audio.settle();
    NH.FX.ring(new THREE.Vector3(hero.pos.x, 0.1, hero.pos.z), '#5ff0c6', { to: 7, life: 0.8, from: 0.4 });
    NH.FX.ring(new THREE.Vector3(0, 0.1, 0), '#ffd166', { to: 10, life: 1.0, from: 0.5 });
    NH.FX.beam(camp.clone().setY(0), '#7df9ff', { height: 10, life: 0.9, r0: 0.4, r1: 1.8 });
    NH.World.shake(0.1);
    NH.UI.updateBag();
    /* 정산 완료 처리 */
    const dur = 0.55 + total * 0.012 + 0.45;
    setTimeout(() => {
      this.settling = false;
      NH.UI.toast('🎒 정산 완료!  +' + NH.Util.fmt(goldGain) + ' 골드 · +' + NH.Util.fmt(xpGain) + ' EXP' + (sums.blue ? ' · 🔷+' + sums.blue : ''), 'gold');
      NH.FX.floatText(new THREE.Vector3(0, 2.2, 0), '+' + NH.Util.fmt(goldGain) + '🪙', 'gain', { life: 1.1, vy: 2 });
      NH.FX.spawnSparks(new THREE.Vector3(0, 1.5, 0), '#ffd166', 26, { speed: 4, up: 5, life: 0.8 });
      NH.UI.updateAll();
      NH.Progress.save();
    }, dur * 1000);
  },

  clear(){
    for (const it of this.items) if (it.mesh) this.scene.remove(it.mesh);
    this.items = [];
    this.bag = [];
    this.settling = false;
  }
};
