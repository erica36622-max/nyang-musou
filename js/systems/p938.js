/* ============================================================
 * 냥이 무쌍 · 11차 배치 G (?v=38) · 시스템 접착제
 *  - V38 월드/프롭 업데이트 훅 (풍차 날개 · 모닥불 · 소원 우물 · 쉼터 회복)
 *  - 빵집 개방 시 GLB 교체 재시도 · 6구역 미로 철창문 장식
 *  - 부숴지는 통/상자 → 골드 + 캣닙 사탕 드롭
 * ============================================================ */
(function(){
  if (!window.NH) return;
  NH.P938 = { applied: false, counts: {}, candy: 0 };

  NH.P938.apply = function(){
    if (this.applied) return;
    this.applied = true;

    /* 1) 게임 루프 훅 */
    if (NH.Game && NH.Game.update){
      const orig = NH.Game.update.bind(NH.Game);
      NH.Game.update = function(dt){
        const r = orig(dt);
        try {
          if (NH.V38 && NH.V38.spin) NH.V38.spin(dt || 0.016);
          if (NH.V38Props && NH.V38Props.update) NH.V38Props.update(dt || 0.016, this.elapsed || 0);
          if (NH.V38Props2 && NH.V38Props2.update) NH.V38Props2.update(dt || 0.016, this.elapsed || 0);
        } catch (e){}
        return r;
      };
    }

    /* 2) 최종 미로 철창문 (미로가 나중에 만들어져도 붙게) */
    if (NH.P937 && NH.P937.buildFinalMaze){
      const origMaze = NH.P937.buildFinalMaze.bind(NH.P937);
      NH.P937.buildFinalMaze = function(){
        const r = origMaze();
        try {
          if (NH.V38 && NH.V38.dressFinalMaze) NH.V38.dressFinalMaze();
          else if (NH.V38 && NH.V38.placeAll) setTimeout(() => { try { NH.V38.placeAll(); } catch (e){} }, 60);
        } catch (e){}
        return r;
      };
    }

    /* 3) 부숴지는 프롭 → 사탕 드롭 */
    if (NH.Destruct && NH.Destruct.hit){
      const origHit = NH.Destruct.hit.bind(NH.Destruct);
      NH.Destruct.hit = function(o){
        const before = o && o.hitsLeft;
        const r = origHit(o);
        try {
          if (r && o && o.v38candy && o.hitsLeft !== before && Math.random() < 0.55){
            const at = new THREE.Vector3(o.x, NH.World.getGroundHeight(o.x, o.z) + 0.6, o.z);
            NH.Loot._add('catnip_candy', at, 1);
            NH.P938.candy++;
            NH.UI.toast('🍬 통에서 캣닙 젤리 사탕이 튀어나왔어요', 'good');
          } else if (r && o && o.v38candy && o.hitsLeft === 0){
            const at = new THREE.Vector3(o.x, NH.World.getGroundHeight(o.x, o.z) + 0.6, o.z);
            NH.Loot._add('gold', at, 40 + Math.floor(Math.random() * 40));
          }
        } catch (e){}
        return r;
      };
    }

    /* 3-2) 마을 거리 빵집 개방 시 GLB 교체 훅 (Nyang911이 나중에 로드되므로 여기서 설치) */
    if (NH.Nyang911 && NH.Nyang911.spawnBuilding){
      const origSpawn = NH.Nyang911.spawnBuilding.bind(NH.Nyang911);
      NH.Nyang911.spawnBuilding = function(d, silent){
        const r = origSpawn(d, silent);
        try {
          if (d && d.id === 'bakery' && NH.V38 && NH.V38.dressBakeryStreet){
            setTimeout(() => { try { NH.V38.dressBakeryStreet(); } catch (e){} }, 40);
          }
        } catch (e){}
        return r;
      };
    }

    /* 4) 빵집(마을 거리) 개방 감지 */
    let tries = 0;
    const iv = setInterval(() => {
      tries++;
      try {
        if (NH.V38 && NH.V38.ready && NH.Nyang911 && NH.Nyang911.builds && NH.Nyang911.builds.bakery && NH.Nyang911.builds.bakery.group){
          if (!NH.Nyang911.builds.bakery.glb && NH.V38.placeAll){
            /* 개별 교체만 다시 시도 */
            if (NH.V38.dressBakeryStreet) NH.V38.dressBakeryStreet();
          }
          if (NH.Nyang911.builds.bakery.glb) clearInterval(iv);
        }
      } catch (e){}
      if (tries > 40) clearInterval(iv);
    }, 700);
  };

  NH.P938.status = function(){
    return {
      applied: !!this.applied,
      v38: (NH.V38 && NH.V38.status) ? NH.V38.status() : null,
      props: (NH.V38Props && NH.V38Props.counts) || {},
      props2: (NH.V38Props2 && NH.V38Props2.counts) || {},
      kaykit: (NH.V38Kaykit && { loaded: NH.V38Kaykit.loaded, counts: NH.V38Kaykit.counts, errors: NH.V38Kaykit.errors.slice(0, 5) }) || null,
      spots: Object.keys((NH.V38Props && NH.V38Props.spots) || {}).concat(Object.keys((NH.V38Props2 && NH.V38Props2.spots) || {})),
      candyDrops: this.candy
    };
  };

  NH.P938.apply();
})();
