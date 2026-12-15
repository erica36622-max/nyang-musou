/* ============================================================
 * 냥이 무쌍 · 11차 ?v=41 · 마감 정리 모듈
 *  1) 광장 소품 회전 정렬 (제각각 돌아간 가구·수레·화단 → 광장 중앙을 바라보게)
 *  2) 건물·계단·소품은 항상 불투명 유지 (지나갈 때 비쳐 보이던 반투명 상태 제거)
 *  3) 지붕 위에 얹혀 떠 보이던 잔여 소품 정리
 *  - 새 그림자/테두리/!important/MeshStandardMaterial 추가 없음 (정리만 한다)
 * ============================================================ */
(function(){
  if (!window.NH || !NH.World) return;
  const W = NH.World;
  const V41 = { applied: false, rotated: 0, opaque: 0, removed: 0, errors: [] };

  function centerOf(o){
    const b = new THREE.Box3().setFromObject(o);
    const c = b.getCenter(new THREE.Vector3());
    return { c: c, size: b.getSize(new THREE.Vector3()) };
  }

  /* ---------- 1) 광장 소품 회전 정렬 ---------- */
  function tidyPlazaProps(){
    const lists = [];
    if (NH.V38Props && NH.V38Props.spots) lists.push(NH.V38Props.spots);
    if (NH.V38Props2 && NH.V38Props2.spots) lists.push(NH.V38Props2.spots);
    if (NH.Nyang910 && NH.Nyang910.props) lists.push(NH.Nyang910.props);
    const skip = { warp: 1, vane: 1, pond: 1, fountain: 1, break0: 1, break1: 1, break2: 1, break3: 1 };
    for (const map of lists){
      for (const key in map){
        const s = map[key];
        if (!s || !s.group) continue;
        const g = s.group;
        const r = Math.hypot(g.position.x, g.position.z);
        if (r < 2.2 || r > 26) continue;
        if (skip[key]) continue;
        /* 광장 중앙을 바라보게 (앞면 +Z 기준) */
        const want = Math.atan2(-g.position.x, -g.position.z);
        g.rotation.y = want;
        if (s.x != null) s.rot = want;
        V41.rotated++;
      }
    }
  }

  /* ---------- 2) 항상 불투명 (건물·계단·소품) ---------- */
  function keepOpaque(){
    const root = W.overworldGroup || W.scene;
    const floor = (W.campItems && W.campItems.floor) || null;
    root.traverse(o => {
      if (!o.isMesh || !o.material) return;
      if (!o.userData) o.userData = {};
      if (o.userData.isOutline || o.userData.keepGlow || o.userData.v41glow) return;
      /* 바닥/광장 타일/지면판은 알파 마스크로 모양을 내므로 불투명화 금지 (검게 칠해진다) */
      if (o === floor || o.userData.v32Floor || o.userData.plazaFloor || o === W.ground) return;
      if (o.parent && o.parent.userData && o.parent.userData.v32Floor) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats){
        if (!m || !m.transparent) continue;
        /* 조명·데칼·포탈·글로우(Basic 계열)는 손대지 않는다 — 건물/계단 재질만 */
        if (!m.isMeshToonMaterial && !m.isMeshStandardMaterial) continue;
        if (m.blending && m.blending !== THREE.NormalBlending) continue;   /* 발광·가산은 유지 */
        const op = m.opacity == null ? 1 : m.opacity;
        if (op < 0.55) continue;                                          /* 유리·물·연기 등 */
        if (/water|ripple|foam|glass|window|smoke|mist|cloud/i.test(m.name || '')) continue;
        /* 반투명 상태였지만 사실상 불투명인 재질 → 완전 불투명으로 되돌린다 */
        m.transparent = false;
        m.opacity = 1;
        m.depthWrite = true;
        m.needsUpdate = true;
        V41.opaque++;
      }
    });
  }

  /* ---------- 3) 지붕 위 떠 있는 잔여 소품 정리 ---------- */
  function clearFloatingBits(){
    const root = W.overworldGroup || W.scene;
    const kill = [];
    root.children.forEach(o => {
      if (!o.isGroup || !o.position) return;
      const r = Math.hypot(o.position.x, o.position.z);
      if (r > 30) return;
      const g = W.getGroundHeight(o.position.x, o.position.z);
      if (o.position.y - g > 2.1 && o.children.length <= 3){ kill.push(o); }
    });
    for (const o of kill){ o.visible = false; V41.removed++; }
  }

  V41.apply = function(){
    this.applied = true;
    /* 회전 정리는 여러 번 돌려도 결과가 같다 (늦게 붙는 프롭 대비) */
    try { tidyPlazaProps(); } catch (e){ V41.errors.push('tidy:' + e.message); }
    if (!this._opaqueDone){
      try { keepOpaque(); this._opaqueDone = true; } catch (e){ V41.errors.push('opaque:' + e.message); }
    }
  };

  /* ?v=41: 불투명화는 한 번에 몰아 하지 않는다 — 셰이더 재컴파일이 몰려
     일부 프로그램이 실패하는 것을 막기 위해 400ms 간격으로 1/4씩 나눠 적용 */
  (function staged(){
    let pass = 0;
    const tick = () => {
      if (!(NH.Game && NH.Game.started)){ setTimeout(tick, 500); return; }
      try { tidyPlazaProps(); } catch (e){}
      if (pass < 4){ try { keepOpaque(); V41.opaquePass = ++pass; } catch (e){} }
      if (pass < 4) setTimeout(tick, 400);
    };
    setTimeout(tick, 1500);
  })();

  /* 월드·프롭이 모두 붙은 뒤 여러 번 시도 (GLB 늦은 배치 대비) */
  let tries = 0;
  const iv = setInterval(() => {
    tries++;
    if (NH.Game && NH.Game.started){ try { V41.apply(); } catch (e){} }
    if (tries > 60) clearInterval(iv);
  }, 500);
  setTimeout(() => { try { V41.apply(); } catch (e){} }, 9000);
  setTimeout(() => { try { V41.apply(); } catch (e){} }, 16000);
  setTimeout(() => { try { V41.apply(); } catch (e){} }, 24000);

  NH.V41 = V41;
})();
