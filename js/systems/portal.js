/* ============================================================
 * 냥이 무쌍 · 9-8차: 고양이 발바닥 빠른 귀환 포탈
 *  - 1.5초 시전 후 마을 광장(또는 해금된 구역 거점)으로 안전 복귀
 *  - 시전 중 피격당하면 취소 · 완료 시 어그로 해제 + 짧은 보호
 * ============================================================ */
window.NH = window.NH || {};

NH.Portal = {
  CAST: 1.5,
  casting: null,
  _ring: null,
  _beamT: 0,

  villageTarget(){ return { id:'village', name:'마을 광장', x:0, z:3.6, face:Math.PI }; },

  targets(){
    const list = [this.villageTarget()];
    const W = NH.World;
    const st = NH.Progress.state;
    for (const zi of NH_DATA.ZONES){
      if (!st || (st.zoneMax || 1) < zi.id) continue;
      const b = W.zoneBasis(zi);
      list.push({
        id: 'zone' + zi.id, name: zi.short + ' · ' + zi.name,
        x: zi.gate.x - b.ux * 5.6, z: zi.gate.z - b.uz * 5.6, face: Math.atan2(-b.ux, -b.uz)
      });
    }
    return list;
  },
  targetById(id){
    return this.targets().find(t => t.id === id) || this.villageTarget();
  },

  start(idOrTarget){
    if (NH.Dungeon && NH.Dungeon.active){
      NH.Audio.error();
      NH.UI.toast('던전 안에서는 던전 탈출 버튼을 사용하세요', 'warn');
      return false;
    }
    if (NH.Hero.dead){
      NH.Audio.error();
      return false;
    }
    const t = typeof idOrTarget === 'object' && idOrTarget
      ? idOrTarget : this.targetById(idOrTarget || 'village');
    if (this.casting){
      /* 다시 누르면 취소 */
      this.cancel('취소');
      return false;
    }
    const d = Math.hypot(NH.Hero.pos.x - t.x, NH.Hero.pos.z - t.z);
    if (d < 4.5){
      NH.UI.toast('이미 ' + t.name + '에 있습니다', 'warn');
      return false;
    }
    this.casting = { t: 0, target: t };
    this._autoHunt = NH.Input.autoHunt;
    NH.Input.autoHunt = false;
    NH.Audio.ui();
    this._showCast(true, t.name);
    this._spawnRing();
    NH.UI.toast(t.name + '으로 귀환 준비 · 1.5초', 'good');
    return true;
  },

  cancel(reason){
    if (!this.casting) return;
    this.casting = null;
    if (this._autoHunt) NH.Input.autoHunt = true;
    this._showCast(false);
    this._clearRing();
    if (reason) NH.UI.toast('귀환 취소 · ' + reason, 'warn');
  },

  update(dt){
    /* 시전 링 회전 */
    if (!this.casting) return;
    const c = this.casting;
    c.t += dt;
    const pct = Math.min(1, c.t / this.CAST);
    if (this._ring && this._ring.parent){
      this._ring.rotation.z += dt * 5.5;
      this._ring.position.set(NH.Hero.pos.x, NH.World.getGroundHeight(NH.Hero.pos.x, NH.Hero.pos.z) + 0.06, NH.Hero.pos.z);
      const s = 1.15 + pct * 1.0;
      this._ring.scale.setScalar(s);
      if (this._ring.material) this._ring.material.opacity = 0.35 + pct * 0.45;
    }
    if (this._beamT <= 0){
      this._beamT = 0.22;
      NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.2, (Math.random() - 0.5) * 1.4)),
        '#FFE9A8', 3, { speed: 0.8, up: 2.6, life: 0.4 });
    } else this._beamT -= dt;
    this._showCast(true, c.target.name, pct);
    if (pct >= 1) this.complete();
  },

  complete(){
    const t = this.casting ? this.casting.target : this.villageTarget();
    this.casting = null;
    if (this._autoHunt) NH.Input.autoHunt = true;
    this._showCast(false);
    this._clearRing();
    const y = NH.World.getGroundHeight(t.x, t.z);
    NH.Hero.pos.set(t.x, y, t.z);
    if (NH.Hero.rig && NH.Hero.rig.root) NH.Hero.rig.root.position.set(t.x, y, t.z);
    if (t.face != null){ NH.Hero.facing = t.face; NH.Hero.targetFacing = t.face; }
    NH.Hero.vel.set(0, 0, 0);
    NH.Hero.invuln = Math.max(NH.Hero.invuln || 0, 1.4);
    try { NH.Enemies.resetAggro(); } catch (e){}
    try { NH.World.camState.pos.x = t.x; NH.World.camState.pos.z = t.z + 9; } catch (e){}
    NH.FX.ring(new THREE.Vector3(t.x, y + 0.08, t.z), '#FFE066', { to: 4.6, life: 0.6, from: 0.3 });
    NH.FX.beam(new THREE.Vector3(t.x, y, t.z), '#FFE9A8', { height: 8, life: 0.6, r0: 0.4, r1: 2.2 });
    NH.World.shake(0.12);
    NH.Audio.levelUp();
    NH.UI.toast('🐾 ' + t.name + '으로 귀환했습니다', 'gold');
    NH.Progress.save();
  },

  _spawnRing(){
    this._clearRing();
    const mat = new THREE.MeshBasicMaterial({
      color: '#FFD166', transparent: true, opacity: 0.65, side: THREE.DoubleSide,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.78, 30), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(NH.Hero.pos.x, NH.World.getGroundHeight(NH.Hero.pos.x, NH.Hero.pos.z) + 0.06, NH.Hero.pos.z);
    ring.userData.paw = true;
    NH.World.scene.add(ring);
    this._ring = ring;
  },
  _clearRing(){
    if (this._ring && this._ring.parent) this._ring.parent.remove(this._ring);
    this._ring = null;
  },

  _showCast(on, name, pct){
    const el = document.getElementById('portalCast');
    if (!el) return;
    if (!on){
      el.classList.add('hidden');
      const btn0 = document.getElementById('portalBtn');
      if (btn0) btn0.classList.remove('casting');
      return;
    }
    el.classList.remove('hidden');
    const label = el.querySelector('.pc-name');
    const fill = el.querySelector('.pc-fill');
    const num = el.querySelector('.pc-pct');
    if (label) label.textContent = '귀환 · ' + (name || '마을 광장');
    const p = Math.round((pct || 0) * 100);
    if (fill) fill.style.width = p + '%';
    if (num) num.textContent = p + '%';
    const btn = document.getElementById('portalBtn');
    if (btn) btn.classList.add('casting');
  }
};
