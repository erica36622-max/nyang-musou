/* ============================================================
 * 냥이 무쌍 · 11차 배치 F (?v=37) · 시스템 레이어
 *  - #101: 거대 보물상자 → 땅바닥에 딱 붙여 끌기 + 접지 그림자
 *  - #186: 드롭 원목 → 자연 갈색 통나무 + 획득 텍스트 통합
 *  - #189: 6구역 최종보스 전용 거대 미로 관문
 *  - #1(IMG0870): 사다리 등반 중 AUTO 잠금은 p936 유지, 캐릭터 파묻힘 방지
 *  - 상단 HUD 가로 1줄 (가방·지도·AUTO를 퀘스트 줄로 이동)
 *  - 미용실 3D 전신 미리보기 + 3D 썸네일
 * ============================================================ */
(function(){
  if (!window.NH) return;

  NH.P937 = { applied: false, counts: {} };

  function afterGame(){
    if (NH.P937.applied) return;
    if (!NH.World || !NH.World.scene) return;
    NH.P937.applied = true;

    /* ============================================================
     * 1) 상단 HUD 가로 1줄 — 가방·지도·AUTO를 퀘스트 줄로 이동
     * ============================================================ */
    try {
      const hudLeft = document.getElementById('hudLeft');
      const bag = document.getElementById('bagChip');
      const map = document.getElementById('mapBtn');
      const auto = document.getElementById('autoBtn');
      const quest = document.getElementById('questPill');
      if (hudLeft && quest){
        if (bag && bag.parentElement !== hudLeft) hudLeft.appendChild(bag);
        if (map && map.parentElement !== hudLeft) hudLeft.appendChild(map);
        if (auto && auto.parentElement !== hudLeft) hudLeft.appendChild(auto);
        /* 퀘스트를 맨 왼쪽(구역 배지 옆)에 두고, 가방·지도·AUTO가 이어지게 */
        hudLeft.insertBefore(quest, hudLeft.firstChild.nextSibling || hudLeft.firstChild);
        NH.P937.counts.hudRow = 1;
      }
    } catch (e){ console.warn('p937 hud', e); }

    /* ============================================================
     * 2) 거대 보물상자 — 땅바닥에 붙여 끌기 + 접지 그림자
     * ============================================================ */
    try {
      const D = NH.Destruct;
      if (D && D.updateGiant && !D._b37){
        D._b37 = true;
        D.updateGiant = function(dt, elapsed){
          const g = this.giant, hero = NH.Hero;
          if (!g){ if (this.gaugeEl && this.gaugeEl.style.display === 'block') this.setGauge(null); return; }
          if (g.state === 'done') return;
          const W = NH.World;
          if (g.state === 'idle'){
            const d = Math.hypot(hero.pos.x - g.x, hero.pos.z - g.z);
            if (g.group){
              g.group.userData.glow.material.opacity = 0.3 + Math.abs(Math.sin(elapsed * 2.6)) * 0.22;
              if (Math.sin(elapsed * 4.4) > 0.94) NH.FX.spawnSparks(new THREE.Vector3(g.x, g.group.position.y + 1.1, g.z), '#FFE066', 2, { speed: 1.4, up: 2.2, life: 0.5 });
            }
            if (d < 3.8 && !hero.dead && NH.Game.started){
              g.state = 'carry';
              g.startDist = Math.max(7, Math.hypot(hero.pos.x, hero.pos.z));
              g.pct = 0; g.t = 0;
              NH.FX.ring(new THREE.Vector3(g.x, g.group.position.y + 0.1, g.z), '#FFD166', { to: 4, life: 0.5, from: 0.3 });
              NH.Audio.coin(1.1);
              this.setGauge(0);
            }
            return;
          }
          if (g.state === 'carry'){
            if (!hero || hero.dead){
              g.pct = Math.max(20, g.pct);
              this.setGauge(null);
              if (g.group){ g.group.position.set(hero.pos.x, NH.World.getGroundHeight(hero.pos.x, hero.pos.z), hero.pos.z); g.x = hero.pos.x; g.z = hero.pos.z; }
              g.state = 'idle';
              return;
            }
            g.t += dt;
            /* 끌고 오기: 땅바닥에 딱 붙이고 주인공 뒤쪽에 끈다 */
            const back = 1.15;
            const bx = hero.pos.x - Math.sin(hero.facing) * back;
            const bz = hero.pos.z - Math.cos(hero.facing) * back;
            const gy = NH.World.getGroundHeight(bx, bz);
            g.group.position.set(bx, gy + 0.02 + Math.abs(Math.sin(g.t * 6)) * 0.05, bz);
            g.group.rotation.y = hero.facing;
            g.group.rotation.z = Math.sin(g.t * 2.2) * 0.03;
            /* 접지 그림자 */
            if (!g.shadow){
              const sm = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: '#2A1C10', transparent: true, opacity: 0.28, depthWrite: false }));
              sm.rotation.x = -Math.PI / 2; sm.renderOrder = 3;
              NH.World.scene.add(sm);
              g.shadow = sm;
            }
            g.shadow.position.set(bx, gy + 0.04, bz);
            g.shadow.visible = true;
            const d0 = Math.hypot(hero.pos.x, hero.pos.z);
            g.pct = Math.max(g.pct, Math.min(100, 100 * (1 - d0 / g.startDist)));
            this.setGauge(g.pct);
            if (Math.random() < dt * 2.2) NH.FX.spawnSparks(new THREE.Vector3(bx, gy + 0.15, bz), '#D9C29A', 2, { speed: 0.9, up: 1.0, life: 0.4 });
            if (Math.hypot(hero.pos.x, hero.pos.z) < 6.6 || g.pct >= 100){
              if (g.shadow){ NH.World.scene.remove(g.shadow); g.shadow = null; }
              this.openGiant();
            }
            return;
          }
        };
      }
    } catch (e){ console.warn('p937 giant', e); }

    /* ============================================================
     * 3) 드롭 원목 — 핑크 롤케이크 → 자연 갈색 통나무
     * ============================================================ */
    try {
      const L = NH.Loot;
      if (L && L.dropMeshes === undefined){
        /* loot.js 내부 아이템 메쉬 생성기 중 '원목' 계열을 찾아 색만 교체한다 */
        L._b37 = true;
        const scan = () => {
          let n = 0;
          NH.World.scene.traverse(o => {
            if (!o.isMesh) return;
            const m = o.material;
            if (!m || !m.color) return;
            const c = m.color;
            /* 분홍/핑크 계열 드롭 (롤케이크 톤) */
            if (c.r > 0.85 && c.g < 0.65 && c.b > 0.6 && c.b < 0.85 && o.parent && o.parent.userData && o.parent.userData.drop){
              m.color.set('#8B5A2B');
              n++;
            }
          });
          return n;
        };
        NH.P937._scanDrops = scan;
      }
    } catch (e){}

    /* ============================================================
     * 4) 획득 텍스트 겹침 — loot floatText를 floatCount(통합)로
     * ============================================================ */
    try {
      if (NH.Loot && !NH.Loot._b37f){
        NH.Loot._b37f = true;
        /* loot.js 의 floatText(label) 호출을 그대로 두되, FX 쪽에서 같은 아이템 라벨을 합친다 */
        const FT = NH.FX;
        if (FT && !FT._b37merge){
          FT._b37merge = true;
          const orig = FT.floatText.bind(FT);
          FT.floatText = function(pos, text, cls, opts){
            const t = String(text || '');
            /* "+1 들꽃 약초" 같은 획득 텍스트는 0.35초 안에 같은 라벨이면 하나로 합침 */
            if (/^\+\d+ \S+/.test(t) && !opts){
              FT._m = FT._m || {};
              const cur = FT._m[t.replace(/^\+/, '')];
              if (cur && cur.f && cur.f.life > 0){
                cur.n += parseInt(t.slice(1), 10) || 1;
                cur.f.el.textContent = '+' + NH.Util.fmt(cur.n) + t.replace(/^\+\d+/, '');
                cur.f.life = Math.max(cur.f.life, 0.4);
                return;
              }
              const before = FT.floaters.length;
              orig(pos, t, cls, opts);
              const f = FT.floaters[FT.floaters.length - 1];
              if (FT.floaters.length > before && f){
                FT._m[t.replace(/^\+\d+/, '')] = { f, life: f.life };
                setTimeout(() => { delete FT._m[t.replace(/^\+\d+/, '')]; }, 500);
              }
              return;
            }
            return orig(pos, t, cls, opts);
          };
        }
      }
    } catch (e){ console.warn('p937 merge', e); }

    /* ============================================================
     * 5) 미용실 — 3D 전신 미리보기 + 3D 썸네일 (이모지 글리프 대체)
     * ============================================================ */
    try {
      const S = NH.P935;
      if (S && !S._b37){
        S._b37 = true;
        /* 3D 썸네일 렌더러 (thumbs.js 재사용) — skinSel을 임시 교체해 스킨별로 렌더 */
        const ensureCat = (fur, eyes, hat, cape, zoom) => {
          if (!NH.Thumbs || !NH.Thumbs.init || !NH.Thumbs.init()) return null;
          const key = [fur, eyes, hat, cape, zoom === 'head' ? 'h' : 'f'].join('|');
          if (NH.Thumbs._c['cat' + key]) return NH.Thumbs._c['cat' + key];
          let model = null;
          try { model = NH.Cat.build({}); } catch (e){ return null; }
          if (!model) return null;
          /* 임시로 skinSel 교체 → applySkin → 복원 */
          const origSel = S.skinSel.bind(S);
          const tmp = { fur, eyes, hat, cape };
          S.skinSel = (kind) => tmp[kind] || origSel(kind);
          try { S.applySkin(model); } catch (e){}
          S.skinSel = origSel;
          const root = model.rig.root;
          NH.Thumbs.scene.add(root);
          root.rotation.y = 0.35;
          const box = new THREE.Box3().setFromObject(root);
          const c = box.getCenter(new THREE.Vector3());
          const sz = box.getSize(new THREE.Vector3());
          root.position.sub(c);
          const maxDim = Math.max(sz.x, sz.y, sz.z) || 1;
          const holder = new THREE.Group();
          holder.add(root);
          /* 스워치(작은 썸네일)는 머리 위주로 확대해 알아볼 수 있게 */
          if (zoom === 'head'){
            const headR = Math.max(0.5, sz.y * 0.42);
            holder.position.y = -(sz.y * 0.36) * (2.6 / headR);
            holder.scale.setScalar(2.6 / headR);
          } else {
            holder.scale.setScalar(Math.min(1.6, 2.6 / maxDim));
          }
          NH.Thumbs.scene.add(holder);
          NH.Thumbs._rv.render(NH.Thumbs.scene, NH.Thumbs.camera);
          const url = NH.Thumbs.canvas.toDataURL('image/png');
          NH.Thumbs.scene.remove(holder);
          try { NH.Thumbs.scene.remove(root); } catch (e){}
          try { NH.Parts.disposeTree(root); } catch (e){}
          NH.Thumbs._c['cat' + key] = url;
          /* 필드 주인공 원래 스킨 복원 */
          try { if (NH.Hero && NH.Hero.model) S.applySkin(NH.Hero.model); } catch (e){}
          return url;
        };
        S._b37thumb = ensureCat;
        /* 개별 실패가 전체 렌더를 무너뜨리지 않게 안전 래퍼 */
        const safeThumb = (f, e, h, c) => {
          try { return ensureCat(f, e, h, c) || null; } catch (err){ return null; }
        };
        /* renderSalon 교체 — 미리보기도 3D로 */
        const origRender = S.renderSalon.bind(S);
        S.renderSalon = function(){
          try {
            const body = this.salonWrap && this.salonWrap.querySelector('#salonBody');
            if (body){
              const f = this.SKIN.fur.find(o => o.id === this.skinSel('fur')) || this.SKIN.fur[0];
              const url = safeThumb(f.id, this.skinSel('eyes'), this.skinSel('hat'), this.skinSel('cape'));
              if (url){
                /* 3D 전신 미리보기로 교체 후 원본 렌더는 건너뜄 */
                const st = NH.Progress.state;
                let html = '<div class="salon-wallet">🪙 ' + NH.Util.fmt(st.gold) + ' · 💎 ' + NH.Util.fmt(st.gems) + '</div>';
                html += '<div class="salon-preview"><b>지금 내 냥이</b><span>' +
                  f.name + ' 털 · ' + this.SKIN.eyes.find(o => o.id === this.skinSel('eyes')).name + ' 눈 · ' +
                  this.SKIN.hat.find(o => o.id === this.skinSel('hat')).name + ' · ' +
                  this.SKIN.cape.find(o => o.id === this.skinSel('cape')).name + ' 망토</span></div>';
                html += '<div class="salon-cat"><img src="' + url + '" alt="" style="width:150px;height:150px;image-rendering:auto"/></div>';
                const group = (kind, title) => {
                  let h = '<div class="salon-sec">' + title + '</div><div class="salon-grid">';
                  for (const o of this.SKIN[kind]){
                    const owned = this.skinOwned(kind, o.id);
                    const on = this.skinSel(kind) === o.id;
                    const price = o.free ? '보유' : (o.gems ? '💎 ' + o.gems : '🪙 ' + NH.Util.fmt(o.gold));
                    const turl = safeThumb(
                      kind === 'fur' ? o.id : this.skinSel('fur'),
                      kind === 'eyes' ? o.id : this.skinSel('eyes'),
                      kind === 'hat' ? o.id : this.skinSel('hat'),
                      kind === 'cape' ? o.id : this.skinSel('cape'), 'head');
                    const inner = turl
                      ? '<i class="si-swatch" style="overflow:hidden;padding:0"><img src="' + turl + '" style="width:100%;height:100%;object-fit:cover" alt=""/></i>'
                      : '<i class="si-swatch"' + (o.c1 ? ' style="background:' + o.c1 + ';border-color:' + (o.c3 || o.c2 || '#3D2E24') + '"' : '') + '>' + this.skinGlyph(kind, o.id) + '</i>';
                    h += '<button class="salon-item' + (on ? ' on' : '') + (owned ? '' : ' locked') + '" data-kind="' + kind + '" data-skin="' + o.id + '">' +
                      inner + '<b>' + o.name + '</b><em>' + (on ? '착용 중' : owned ? '착용' : price) + '</em></button>';
                  }
                  return h + '</div>';
                };
                html += group('fur', '털색');
                html += group('eyes', '눈 모양');
                html += group('hat', '모자');
                html += group('cape', '망토');
                html += '<div class="note">구매한 스킨은 마네킹과 필드의 냥이에 바로 적용됩니다.</div>';
                html += '<button class="big-btn alt" data-act="salonClose">닫기</button>';
                body.innerHTML = html;
                return;
              }
            }
          } catch (e){ console.warn('p937 salon', e); }
          origRender();
        };
      }
    } catch (e){ console.warn('p937 salon wrap', e); }

    /* ============================================================
     * 5.5) 회오리 베기 아이콘 — 이모지 대신 SVG 소용들이 (이모지 폰트 깨짐 대비)
     * ============================================================ */
    try {
      const S937 = NH.P935;
      if (S937 && S937.updateSkillUI && !S937._b37ico){
        S937._b37ico = true;
        const origU = S937.updateSkillUI.bind(S937);
        const SWIRL = '<svg viewBox="0 0 24 24" style="width:17px;height:17px;display:block;margin:-6px auto 0"><path d="M12 3.4c4.6 0 7.6 2.8 7.6 6.2 0 2.8-2.2 4.6-4.8 4.6-2.2 0-3.8-1.4-3.8-3.2 0-1.5 1.1-2.6 2.6-2.6 1.1 0 1.9.7 1.9 1.7 0 .8-.6 1.4-1.4 1.4" fill="none" stroke="#6B4390" stroke-width="2.1" stroke-linecap="round"/><path d="M5.4 20.6l2.2-4.2M9.8 20.8l1.6-3.4M14.4 20.4l1.4-3.2" stroke="#6B4390" stroke-width="1.8" stroke-linecap="round"/></svg>';
        S937.updateSkillUI = function(dt){
          origU(dt);
          try {
            const ico = document.getElementById('skillIco');
            if (ico && ico.dataset.b37 !== '1'){ ico.innerHTML = SWIRL; ico.dataset.b37 = '1'; }
          } catch (e){}
        };
      }
    } catch (e){}

    /* ============================================================
     * 6) 캐릭터 파묻힘 방지 — 매 프레임 실제 바닥 위로 고정
     * ============================================================ */
    try {
      const H = NH.Hero;
      if (H && H.update && !H._b37fix){
        H._b37fix = true;
        const origUpdate = H.update.bind(H);
        H.update = function(dt, elapsed){
          origUpdate(dt, elapsed);
          try {
            if (!this.swimming && !this.dead && !NH.P936.climbState && this.rig && this.rig.root){
              const gy = NH.World.getGroundHeight(this.pos.x, this.pos.z);
              if (this.pos.y < gy - 0.06 || this.pos.y > gy + 0.06){
                this.pos.y = gy;
                this.rig.root.position.y = gy;
              }
            }
          } catch (e){}
        };
      }
    } catch (e){ console.warn('p937 hero fix', e); }
  }

  /* 게임 초기화 이후 1회 적용 */
  const iv = setInterval(() => {
    try {
      if (NH.Game && NH.Game.started){ clearInterval(iv); afterGame(); }
    } catch (e){ clearInterval(iv); }
  }, 300);
  setTimeout(() => clearInterval(iv), 30000);

  /* ============================================================
   * 7) 6구역 최종보스 전용 거대 미로 (v36 월드가 준비된 뒤)
   * ============================================================ */
  NH.P937.buildFinalMaze = function(){
    const W = NH.World;
    const boss = NH_DATA.ZONES[5].boss;
    const V = NH.V36;
    if (!V || V.finalMaze) return false;
    V.finalMaze = true;
    /* 보스 제단 둘레 S자 관문 — 수호 정예를 잡아야 통과 */
    try {
      const g = new THREE.Group();
      const stone = NH.Parts.clay('#4A3B5E', { roughness: 0.9, map: NH.Parts.tex('rock') });
      const cx = boss.x, cz = boss.z;
      /* ㄷ자 3벽 — 남쪽 입구만 개방 */
      const walls = [
        [cx - 9, cz - 7, cx + 9, cz - 7],
        [cx + 9, cz - 7, cx + 9, cz + 5],
        [cx + 3, cz + 5, cx + 9, cz + 5],
        [cx - 3, cz + 5, cx - 3, cz - 1],
        [cx - 9, cz - 1, cx - 3, cz - 1]
      ];
      for (const [x1, z1, x2, z2] of walls){
        const len = Math.hypot(x2 - x1, z2 - z1);
        const mid = new THREE.Mesh(new THREE.BoxGeometry(len, 3.4, 1.4), stone);
        mid.position.set((x1 + x2) / 2, NH.World.getGroundHeight((x1 + x2) / 2, (z1 + z2) / 2) + 1.7, (z1 + z2) / 2);
        mid.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
        mid.castShadow = true;
        g.add(mid);
        /* 충돌 세그먼트 등록 */
        const steps = Math.ceil(len / 1.6);
        for (let i = 0; i <= steps; i++){
          const t = i / steps;
          W.obstacles.push({ type: 'circle', x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, r: 0.9, keep: true, finalMaze: true });
        }
      }
      /* 봉인 수호 정예 — 6구역 최상위 몬스터 기반 */
      const gate = { x: cx, z: cz + 6.4 };
      let guard = null;
      try {
        guard = NH.Enemies.spawnAt('abyss_executor', gate.x, gate.z, false, true);
      } catch (e){}
      if (!guard){ try { guard = NH.Enemies.spawnAt('void_mage', gate.x, gate.z, false, true); } catch (e){} }
      if (guard){
        guard.isFinalGuard = true;
        guard.hpMax = guard.hpMax * 2.4; guard.hp = guard.hpMax;
        NH.P937.finalGuard = guard;
        /* 수호 처치 시 벽 해제 */
        const watch = setInterval(() => {
          try {
            const gd = NH.P937.finalGuard;
            if (!gd || gd.dead || gd.hp <= 0){
              clearInterval(watch);
              for (let i = W.obstacles.length - 1; i >= 0; i--){
                if (W.obstacles[i].finalMaze){ W.obstacles.splice(i, 1); }
              }
              g.traverse(o => { if (o.isMesh) o.visible = false; });
              try { NH.UI.toast('심연의 문지기 처치! 최종보스 관문이 열렸습니다', 'gold'); } catch (e){}
            }
          } catch (e){ clearInterval(watch); }
        }, 700);
      }
      NH.World.scene.add(g);
      NH.P937.finalMazeGroup = g;
      NH.P937.counts.finalMaze = walls.length;
      return true;
    } catch (e){ console.warn('p937 maze', e); return false; }
  };
})();
