/* ============================================================
 * 냥이 무쌍 · 11차 배치 H (?v=39) · HUD 정밀 보정 + 파스텔 젤리 SVG 아이콘
 *  - HP 하트 아이콘 + 숫자 flex 나란히 (겹침 0)
 *  - 코인(이중 원 #ffb703) · 퀘스트(동심원 #e23e57) 구분
 *  - 톱니 8개 설정 · 스킬 라벨 여백 · 귀환/궁극기 점선 링 제거
 *  - 0개 슬롯 opacity .55 + 라벨 #2b1e16, 가방 85% 경고 펄스
 *  - 시스템 이모지 금지 → 직접 그린 24×24 파스텔 젤리 SVG
 * ============================================================ */
(function(){
  if (!window.NH) return;
  const H = NH.V39HUD = { applied: false, icons: 0 };

  /* ---------------- 24×24 파스텔 젤리 아이콘 세트 ---------------- */
  const S = 'stroke="#8a5a3b" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"';
  const ICON = {
    sword: '<path d="M18.4 5.2l-8.6 8.6-2.6-2.6 8.6-8.6h2.6z" fill="#ffd9e4" ' + S + '/><path d="M6.2 14.2l3.6 3.6" ' + S + '/><path d="M4.6 19.4l2.4-2.4" ' + S + '/>',
    swirl: '<path d="M12 12.4c-1.4-1.4-1.2-3.8.6-4.6 2-1 4.4.3 4.6 2.6.3 3-2.2 5.6-5.2 5.6-3.6 0-6.2-2.8-6.2-6.2" fill="none" stroke="#8fc7b4" stroke-width="2.2" stroke-linecap="round"/>' +
           '<path d="M12 12.4c1.4-1.4 1.2-3.8-.6-4.6" fill="none" stroke="#b8e6d6" stroke-width="2.2" stroke-linecap="round"/>',
    dash: '<path d="M5 7.8h7M5 12h10.4M5 16.2h6.4" ' + S + '/><path d="M14.2 7.4l4.6 4.6-4.6 4.6" fill="#dcefff" ' + S + '/>',
    star: '<path d="M12 3.6l2.4 5.6 6 .6-4.5 4 1.3 5.9-5.2-3.1-5.2 3.1 1.3-5.9-4.5-4 6-.6z" fill="#ffe9a8" ' + S + '/>',
    paw: '<path d="M12 12.8c2.4 0 4.4 1.9 4.4 4 0 1.4-1.1 2.2-2.5 2.2-.8 0-1.3-.3-1.9-.3s-1.1.3-1.9.3c-1.4 0-2.5-.8-2.5-2.2 0-2.1 2-4 4.4-4z" fill="#ffd9e4" ' + S + '/>' +
          '<circle cx="7.2" cy="8.8" r="1.5" fill="#ffd9e4" ' + S + '/><circle cx="10.7" cy="6.6" r="1.5" fill="#ffd9e4" ' + S + '/><circle cx="14.1" cy="6.6" r="1.5" fill="#ffd9e4" ' + S + '/><circle cx="17.2" cy="9.1" r="1.5" fill="#ffd9e4" ' + S + '/>',
    heart: '<path d="M12 20s-6.8-4.2-6.8-8.8a3.9 3.9 0 016.8-2.4 3.9 3.9 0 016.8 2.4C18.8 15.8 12 20 12 20z" fill="#ff9db4" ' + S + '/>',
    coin: '<circle cx="12" cy="12" r="8.4" fill="#ffb703" ' + S + '/><circle cx="12" cy="12" r="4.4" fill="#ffe9a8" ' + S + '/>',
    gem: '<path d="M12 3.4l6.4 6-6.4 11.2L5.6 9.4z" fill="#a9e4f5" ' + S + '/><path d="M12 5.6l3.2 3.2L12 15.8 8.8 8.8z" fill="#e8fbff"/>',
    quest: '<circle cx="12" cy="12" r="8.6" fill="none" stroke="#e23e57" stroke-width="2.1"/><circle cx="12" cy="12" r="5" fill="none" stroke="#e23e57" stroke-width="2.1"/><circle cx="12" cy="12" r="2" fill="#e23e57"/>',
    gear: (function(){
      /* 톱니 8개 + 가운데 구멍이 뚫린 링 */
      let t = '';
      for (let i = 0; i < 8; i++){
        const a = (i / 8) * Math.PI * 2;
        const cx = 12 + Math.cos(a) * 7.0, cy = 12 + Math.sin(a) * 7.0;
        const deg = (a * 180 / Math.PI).toFixed(1);
        t += '<rect x="' + (cx - 1.5).toFixed(2) + '" y="' + (cy - 1.5).toFixed(2) + '" width="3" height="3" rx="0.8" transform="rotate(' + deg + ' ' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ')" fill="#e9dcc4" stroke="#8a5a3b" stroke-width="1.5"/>';
      }
      return t + '<circle cx="12" cy="12" r="5.6" fill="none" stroke="#8a5a3b" stroke-width="3.4"/>' +
        '<circle cx="12" cy="12" r="2.4" fill="#fffaf0" stroke="#8a5a3b" stroke-width="1.5"/>';
    })(),
    sound: '<path d="M4.4 9.4h3l4.2-3.6v12.4l-4.2-3.6h-3z" fill="#f1e8d8" ' + S + '/><path d="M15.6 9a4.4 4.4 0 010 6M18 6.6a7.8 7.8 0 010 10.8" fill="none" stroke="#8a5a3b" stroke-width="2" stroke-linecap="round"/>',
    bag: '<path d="M7 8.6h10a2.4 2.4 0 012.4 2.4v6.8A2.4 2.4 0 0117 20.2H7a2.4 2.4 0 01-2.4-2.4V11A2.4 2.4 0 017 8.6z" fill="#ffd9b0" ' + S + '/><path d="M8.8 9V7.8a3.2 3.2 0 016.4 0V9" fill="none" stroke="#8a5a3b" stroke-width="1.9" stroke-linecap="round"/>',
    map: '<path d="M3.8 6.8l5.4-1.9 5.6 1.9 5-1.9v13l-5 1.9-5.6-1.9-5.4 1.9z" fill="#cdeedb" ' + S + '/><path d="M9.2 4.9v13M14.8 6.8v13" stroke="#8a5a3b" stroke-width="1.6"/>',
    growth: '<path d="M4 19.6h16" ' + S + '/><rect x="5.2" y="11.4" width="3.4" height="7.4" rx="1.1" fill="#bfe8c8" ' + S + '/><rect x="10.3" y="8.2" width="3.4" height="10.6" rx="1.1" fill="#9fd9ae" ' + S + '/><rect x="15.4" y="5" width="3.4" height="13.8" rx="1.1" fill="#ffe0a3" ' + S + '/>',
    weapon: '<path d="M17.8 5.4l-7.4 7.4-2.2-2.2 7.4-7.4h2.2z" fill="#dbe9ff" ' + S + '/><path d="M7.2 13.4l3 3" ' + S + '/><path d="M5 19.4l2.2-2.2" ' + S + '/>',
    trait: '<path d="M11.4 3.6l1.9 4.6 4.6 1.9-4.6 1.9-1.9 4.6-1.9-4.6-4.6-1.9 4.6-1.9z" fill="#e6d8ff" ' + S + '/><path d="M17.4 15.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#fff0b8" ' + S + '/>',
    build: '<rect x="4.2" y="3.8" width="7.6" height="4" rx="1.2" transform="rotate(-45 8 5.8)" fill="#e3e8ef" ' + S + '/><path d="M11.2 6.8l5.6 5.6-3.8 3.8-5.6-5.6z" fill="#ffe0a3" ' + S + '/><path d="M4 20.4l3.2-3.2" stroke="#8a5a3b" stroke-width="2.6" stroke-linecap="round"/>',
    shop: '<path d="M4.6 8.4h14.8l-1.2 3.2H5.8z" fill="#ffd9e4" ' + S + '/><path d="M6.2 11.6h11.6v7.6a1.5 1.5 0 01-1.5 1.5H7.7a1.5 1.5 0 01-1.5-1.5z" fill="#fff1d6" ' + S + '/><circle cx="12" cy="15.8" r="2.4" fill="#ffe09a" ' + S + '/>',
    candy: '<path d="M8.4 8.4h7.2v4.4a3.6 3.6 0 01-7.2 0z" fill="#ffc9d8" ' + S + '/><path d="M8.4 8.4l-2.2-1.8v3M15.6 8.4l2.2-1.8v3" ' + S + '/><path d="M10.4 12.4h3.2" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>',
    churu: '<path d="M7.4 7.2h9.2l-1 10.4a2 2 0 01-2 1.8h-3.2a2 2 0 01-2-1.8z" fill="#ffe6b8" ' + S + '/><path d="M9.6 5.6h4.8l.6 1.6H9z" fill="#ffd0a0" ' + S + '/><path d="M9.4 11.4h5.2" stroke="#f0a868" stroke-width="1.6" stroke-linecap="round"/>',
    sugar: '<path d="M12 3.8l2.4 5.2 5.6.7-4.1 3.9 1.1 5.5-5-2.9-5 2.9 1.1-5.5-4.1-3.9 5.6-.7z" fill="#fff0b8" ' + S + '/>',
    flame: '<path d="M12 3.8c3.2 3 4.8 5.6 4.8 8.4a4.8 4.8 0 01-9.6 0c0-1.6.6-3 1.8-4.4.4 1.4 1 2.2 2 2.6-.2-2.2.2-4.2 1-6.6z" fill="#ffd0a0" ' + S + '/>'
  };
  H.ICON = ICON;
  const svg = (k, size) => '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" aria-hidden="true">' + (ICON[k] || ICON.paw) + '</svg>';

  function put(el, k, size){
    if (!el) return;
    el.innerHTML = svg(k, size);
    H.icons++;
  }
  function one(sel){ return document.querySelector(sel); }
  function all(sel){ return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  /* ---------------- HP 하트 + 숫자 나란히 ---------------- */
  function fixHealthBar(){
    const bar = one('.bar.hp');
    if (!bar || bar.dataset.v39) return;
    bar.dataset.v39 = '1';
    const txt = bar.querySelector('span');
    if (txt){
      /* 숫자만 남기고 하트 아이콘을 앞에 flex로 */
      txt.style.display = 'flex';
      txt.style.alignItems = 'center';
      txt.style.justifyContent = 'center';
      txt.style.gap = '3px';
      const ic = document.createElement('i');
      ic.className = 'v39-hp-ico';
      ic.innerHTML = svg('heart', 11);
      ic.style.cssText = 'display:inline-flex;align-items:center;filter:drop-shadow(0 1px 0 rgba(120,60,80,.5));';
      txt.insertBefore(ic, txt.firstChild);
    }
  }

  /* ---------------- 코인 / 퀘스트 / 설정 / 사운드 / 지도 아이콘 교체 ---------------- */
  function fixTopIcons(){
    /* 지갑: 골드 = 이중 원(#ffb703), 보석 = 다이아 */
    const gold = one('.coin.gold');
    if (gold && !gold.dataset.v39){ gold.dataset.v39 = '1'; put(gold.querySelector('.ico-svg'), 'coin', 14); }
    const gemc = one('.coin.gem');
    if (gemc && !gemc.dataset.v39){ gemc.dataset.v39 = '1'; put(gemc.querySelector('.ico-svg'), 'gem', 14); }
    /* 퀘스트 아이콘 = 동심원 #e23e57 */
    const q = one('#questPill .q-ico');
    if (q && !q.dataset.v39){ q.dataset.v39 = '1'; put(q, 'quest', 15); }
    /* 설정 8톱니 · 사운드 */
    if (one('#settingsBtn') && !one('#settingsBtn').dataset.v39){ one('#settingsBtn').dataset.v39 = '1'; put(one('#settingsBtn'), 'gear', 15); }
    if (one('#muteBtn') && !one('#muteBtn').dataset.v39){ one('#muteBtn').dataset.v39 = '1'; put(one('#muteBtn'), 'sound', 15); }
    /* 가방 · 지도 */
    const bagIco = one('#bagChip .bag-ico');
    if (bagIco && !bagIco.dataset.v39){ bagIco.dataset.v39 = '1'; put(bagIco, 'bag', 14); }
    const mapBtn = one('#mapBtn');
    if (mapBtn && !mapBtn.dataset.v39){
      mapBtn.dataset.v39 = '1';
      const sp = mapBtn.querySelector('span');
      mapBtn.innerHTML = svg('map', 14) + '<span>지도</span>';
      if (sp) mapBtn.querySelector('span').textContent = sp.textContent || '지도';
    }
    /* 하단 5탭 */
    const navIcon = { stats: 'growth', weapons: 'weapon', traits: 'trait', build: 'build', shop: 'shop' };
    all('#nav .nav-btn').forEach(b => {
      if (b.dataset.v39) return;
      b.dataset.v39 = '1';
      const k = navIcon[b.dataset.panel] || 'paw';
      const old = b.querySelector('svg');
      if (!old) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = svg(k, 19);
      const fresh = tmp.firstChild;
      fresh.setAttribute('width', '19'); fresh.setAttribute('height', '19');
      b.replaceChild(fresh, old);
      H.icons++;
    });
    /* 액션 버튼 */
    const atk = one('#atkBtn .btn-svg');
    if (atk && !atk.dataset.v39){ atk.dataset.v39 = '1'; put(atk.parentNode.querySelector('.btn-svg'), 'sword', 23); }
    const dash = one('#dashBtn .btn-svg');
    if (dash && !dash.dataset.v39){ dash.dataset.v39 = '1'; put(dash.parentNode.querySelector('.btn-svg'), 'dash', 19); }
    const ult = one('#ultBtn .btn-svg');
    if (ult && !ult.dataset.v39){ ult.dataset.v39 = '1'; put(ult.parentNode.querySelector('.btn-svg'), 'star', 20); }
    const pt = one('#portalBtn .btn-svg');
    if (pt && !pt.dataset.v39){ pt.dataset.v39 = '1'; put(pt.parentNode.querySelector('.btn-svg'), 'paw', 17); }
    /* 스킬: 이모지 → 젤리 회오리 SVG */
    const sk = one('#skillBtn .sk-ico');
    if (sk && !sk.dataset.v39){ sk.dataset.v39 = '1'; sk.innerHTML = svg('swirl', 20); }
    /* 귀환·궁극기 점선 링 제거 (conic 게이지로 통일) */
    all('.paw-ring, .ult-btn .ring-dash, .portal-btn .ring').forEach(el => { el.style.display = 'none'; });
    const pr = one('#portalBtn .paw-ring'); if (pr) pr.style.display = 'none';
  }

  /* ---------------- 퀵슬롯: 0개 슬롯 흐리게 + 아이콘 모양 맞춤 ---------------- */
  function fixQuickSlots(){
    all('#quickBar .q-slot, .quick-slot, .qslot').forEach(sl => {
      const cnt = sl.querySelector('.q-cnt, .q-count, .cnt');
      const n = cnt ? parseInt((cnt.textContent || '0').replace(/[^0-9]/g, ''), 10) : 1;
      if (!isNaN(n) && n <= 0){
        sl.classList.add('v39-empty');
        sl.style.opacity = '0.55';
      }
      const nm = sl.querySelector('.q-name');
      if (nm){ nm.style.color = '#2b1e16'; nm.style.opacity = '1'; }
    });
    all('.v39-empty .q-cnt, .v39-empty .q-count, .v39-empty .cnt').forEach(b => {
      b.style.background = '#fff6dd'; b.style.color = '#5b4030'; b.style.opacity = '1';
      b.style.border = '1px solid #8a5a3b';
    });
  }

  /* ---------------- 가방 85% 경고 (노란 배경 + 0.9s 펄스 + 정산 예상 →N) ---------------- */
  let bagWarn = false, bagTag = null;
  function watchBag(){
    const chip = one('#bagChip'), txt = one('#bagText');
    if (!chip || !txt) return;
    const m = (txt.textContent || '').match(/(\d+)\s*\/\s*(\d+)/);
    if (!m) return;
    const cur = parseInt(m[1], 10), max = Math.max(1, parseInt(m[2], 10));
    const k = cur / max;
    const warn = k >= 0.85;
    if (warn !== bagWarn){
      bagWarn = warn;
      chip.classList.toggle('v39-bag-warn', warn);
    }
    /* 정산 예상 다이아 (실제 정산 규칙: 아이템 20개당 1) */
    if (warn){
      if (!bagTag){
        bagTag = document.createElement('em');
        bagTag.className = 'v39-bag-est';
        chip.appendChild(bagTag);
      }
      const est = Math.max(1, Math.floor(cur / 20));
      bagTag.textContent = '→' + est;
    } else if (bagTag){
      bagTag.remove(); bagTag = null;
    }
  }

  H.apply = function(){
    try { fixHealthBar(); } catch (e){}
    try { fixTopIcons(); } catch (e){ console.warn('v39 hud icons', e); }
    try { fixQuickSlots(); } catch (e){}
    try { watchBag(); } catch (e){}
    H.applied = true;
  };
  H.tick = function(){ try { watchBag(); } catch (e){} };
})();
