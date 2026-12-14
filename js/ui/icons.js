/* ============================================================
 * 냥이 무쌍 · 컬러 게임 SVG 아이콘 (시스템 이모지 대체)
 * 두꺼운 검은 외곽선(#090d16) + 선명한 컬러 채움 + 상단 흰색 광택
 * ============================================================ */
window.NH = window.NH || {};

NH.Icons = {
  S: 'stroke="#090d16" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"',

  wrap(inner, size){
    const s = size || 24;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' + inner + '</svg>';
  },

  /* ---------- 재화 ---------- */
  cur(kind, size){
    const S = this.S;
    let inner = '';
    if (kind === 'gold'){
      inner = '<circle cx="12" cy="12" r="8.6" fill="#FACC15" ' + S + '/><circle cx="12" cy="12" r="4.8" fill="#FDE68A" ' + S + '/><path d="M12 8.6v6.8M10 10.4h3.4" stroke="#92400E" stroke-width="1.8" stroke-linecap="round"/><path d="M7.6 5.6c2-1.6 4.6-2 6.8-.8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>';
    } else if (kind === 'gem'){
      inner = '<path d="M12 2.6l5.6 5.4L12 21.4 6.4 8z" fill="#67E8F9" ' + S + '/><path d="M12 5.6l2.8 2.8L12 15.4 9.2 8.4z" fill="#fff" opacity=".65"/>';
    } else if (kind === 'blue'){
      inner = '<path d="M12 3l6.4 6.2L12 21 5.6 9.2z" fill="#60A5FA" ' + S + '/><path d="M12 6.4l3.4 3.4L12 16 8.6 9.8z" fill="#DBEAFE" opacity=".7"/>';
    } else if (kind === 'wood'){
      inner = '<rect x="2.6" y="8.2" width="18.8" height="7.6" rx="3.8" fill="#8B5A2B" ' + S + '/><ellipse cx="6.4" cy="12" rx="2.6" ry="3.1" fill="#D7B899" ' + S + '/><ellipse cx="6.4" cy="12" rx="1.1" ry="1.4" fill="#A1887F"/>';
    } else if (kind === 'ore'){
      inner = '<path d="M4.4 15.4l3-7 5.2-2.4 5 3.4 1.8 6.6-4.6 3.4H8.6z" fill="#64748B" ' + S + '/><path d="M13 11.8l1.4 4.6" fill="none" stroke="#38BDF8" stroke-width="2.4"/>';
    } else if (kind === 'stone'){
      inner = '<path d="M5 16.4l2.4-6 5-2.2 5 2.8 1.6 5.4-3.4 2.6H8z" fill="#94A3B8" ' + S + '/>';
    } else if (kind === 'bread'){
      inner = '<path d="M3.6 14.4c0-3.4 3.4-5.8 8.4-5.8s8.4 2.4 8.4 5.8c0 1.4-1 2.4-2.6 2.4H6.2c-1.6 0-2.6-1-2.6-2.4z" fill="#C98A3E" ' + S + '/><path d="M8.4 11.2l1 3.4M12 10.6v4M15.6 11.2l-1 3.4" stroke="#F6DFAF" stroke-width="1.8" stroke-linecap="round"/>';
    } else {
      inner = '<circle cx="12" cy="12" r="8" fill="#94A3B8" ' + S + '/>';
    }
    return this.wrap(inner, size);
  },

  /* ---------- 무기 (패밀리별) ---------- */
  weapon(famId, tint, grade, size){
    const S = this.S;
    const c = tint || '#c8a06a';
    const dk = '#090d16';
    let inner = '';
    /* ---------- 9-8차: 고양이 무기 10종 ---------- */
    const CI = {
      churu_sword:       ['#FF758F', '#FF9E6D', '#FFF8F0'],
      claw_sword:        ['#E2E8F0', '#94A3B8', '#FF8FAB'],
      catnip_greatsword: ['#52B788', '#A7C957', '#7C4D25'],
      fishbone_spear:    ['#48CAE4', '#F7EFE2', '#FFB703'],
      starbell_wand:     ['#9B5DE5', '#FFD166', '#4CC9F0'],
      scratcher_saw:     ['#D4A373', '#A97142', '#E63946'],
      paw_hammer:        ['#FF8FAB', '#FFF8F0', '#7C4D25'],
      mackerel_katana:   ['#4EA8DE', '#64DFDF', '#334155'],
      moon_fishing_whip: ['#90E0EF', '#FFD166', '#5E60CE'],
      abyss_cat_blade:   ['#3A2E5C', '#C77DFF', '#FF5400']
    };
    if (CI[famId]){
      const q = CI[famId];
      if (famId === 'churu_sword'){
        inner = '<g transform="rotate(38 12 12)">' +
          '<rect x="9.4" y="3.2" width="5.2" height="11.4" rx="2.6" fill="' + q[0] + '" ' + S + '/>' +
          '<path d="M9.4 6.4h5.2M9.4 9.4h5.2" stroke="' + q[2] + '" stroke-width="1.1"/>' +
          '<circle cx="9.6" cy="2.8" r="1.5" fill="' + q[0] + '" ' + S + '/><circle cx="12" cy="2.2" r="1.5" fill="' + q[1] + '" ' + S + '/><circle cx="14.4" cy="2.8" r="1.5" fill="' + q[2] + '" ' + S + '/>' +
          '<rect x="8.6" y="14.2" width="6.8" height="1.8" rx=".9" fill="' + q[1] + '" ' + S + '/>' +
          '<rect x="11" y="15.6" width="2" height="5" rx="1" fill="#8B5A2B" ' + S + '/></g>' +
          '<path d="M11 6.6l1-.6-.8 2.2" stroke="#fff" stroke-width=".9" opacity=".8"/>';
      } else if (famId === 'claw_sword'){
        inner = '<g transform="rotate(28 12 12)">' +
          '<path d="M8.2 3.4l1.8 10-2.6-.4zM11.6 2.4l1.8 11-2.6-.4zM15 3.4l1.8 10-2.6-.4z" fill="' + q[0] + '" ' + S + '/>' +
          '<path d="M11.4 3.4l1 8" stroke="#fff" stroke-width=".9" opacity=".7"/>' +
          '<path d="M6.6 15.2c0-2 2.4-3.6 5.4-3.6s5.4 1.6 5.4 3.6c0 1.8-2.4 3-5.4 3s-5.4-1.2-5.4-3z" fill="' + q[2] + '" ' + S + '/>' +
          '<circle cx="9.4" cy="14.6" r="1.2" fill="#FFC2D1"/><circle cx="12" cy="14.2" r="1.2" fill="#FFC2D1"/><circle cx="14.6" cy="14.6" r="1.2" fill="#FFC2D1"/>' +
          '<rect x="10.6" y="17.6" width="2.8" height="3.4" rx="1.2" fill="#8B5A2B" ' + S + '/></g>';
      } else if (famId === 'catnip_greatsword'){
        inner = '<g transform="rotate(34 12 12)">' +
          '<path d="M12 2.2c3.6 2.4 5.2 6 4.6 9.8-.4 2.6-2.4 4.6-4.6 5.4-2.2-.8-4.2-2.8-4.6-5.4C6.8 8.2 8.4 4.6 12 2.2z" fill="' + q[0] + '" ' + S + '/>' +
          '<path d="M12 4v13" stroke="' + q[1] + '" stroke-width="1.5"/>' +
          '<path d="M12 8.2l2.8-1.6M12 11.4l-3-1.6" stroke="' + q[1] + '" stroke-width="1.2"/>' +
          '<rect x="10.8" y="17" width="2.4" height="4.4" rx="1.1" fill="' + q[2] + '" ' + S + '/>' +
          '<path d="M8.6 19.6c-1.8-.6-2.6-1.8-2.6-1.8s1.8-.8 3.4 0z" fill="' + q[1] + '" ' + S + '/></g>';
      } else if (famId === 'fishbone_spear'){
        const bone = '#7FD8EC';
        inner = '<g transform="rotate(38 12 12)">' +
          '<path d="M12 2.4v17.2" stroke="' + bone + '" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M12 6.4l-4 1.6M12 9.4l4 1.6M12 12.4l-4 1.6M12 15.4l4 1.6" stroke="' + bone + '" stroke-width="1.9" stroke-linecap="round"/>' +
          '<circle cx="12" cy="3.6" r="2.5" fill="#EAF9FB" ' + S + '/>' +
          '<circle cx="13" cy="3.4" r=".7" fill="#2B2140"/>' +
          '<path d="M12 19.6l-2.6 2-1.2-2.4zM12 19.6l2.6 2 1.2-2.4z" fill="' + q[2] + '" ' + S + '/></g>';
      } else if (famId === 'starbell_wand'){
        inner = '<g transform="rotate(30 12 12)">' +
          '<path d="M10.6 12.4h2.8v8.2h-2.8z" fill="#5B4A7A" ' + S + '/>' +
          '<path d="M6.4 10.2c0-3.4 2.6-5.8 5.6-5.8s5.6 2.4 5.6 5.8c0 2.2-1.2 3.6-2.8 4H9.2c-1.6-.4-2.8-1.8-2.8-4z" fill="' + q[0] + '" ' + S + '/>' +
          '<path d="M8.2 12.6h7.6" stroke="' + q[1] + '" stroke-width="1.4"/>' +
          '<path d="M12 1.8l1.2 2.8 2.8 1.2-2.8 1.2L12 9.8l-1.2-2.8L8 5.8l2.8-1.2z" fill="' + q[1] + '" ' + S + '/>' +
          '<circle cx="12" cy="13.6" r="1.4" fill="' + q[2] + '" ' + S + '/></g>';
      } else if (famId === 'scratcher_saw'){
        inner = '<g transform="rotate(30 12 12)">' +
          '<rect x="8.6" y="2.6" width="6.8" height="12.4" rx="1" fill="' + q[0] + '" ' + S + '/>' +
          '<path d="M8.6 5.8h6.8M8.6 8.8h6.8M8.6 11.8h6.8" stroke="' + q[1] + '" stroke-width="1.2"/>' +
          '<path d="M15.4 4l1.8 1.4-1.8 1.4zM15.4 8l1.8 1.4-1.8 1.4zM15.4 12l1.8 1.4-1.8 1.4z" fill="#FFF8F0" ' + S + '/>' +
          '<rect x="7.4" y="14.2" width="9.2" height="1.8" rx=".9" fill="' + q[2] + '" ' + S + '/>' +
          '<rect x="10.8" y="15.6" width="2.4" height="5.4" rx="1.2" fill="#8B5A2B" ' + S + '/></g>';
      } else if (famId === 'paw_hammer'){
        inner = '<g transform="rotate(30 12 12)">' +
          '<rect x="10.8" y="10.6" width="2.4" height="10" rx="1.2" fill="' + q[2] + '" ' + S + '/>' +
          '<path d="M5.6 5.2c0-1.8 2.8-3.2 6.4-3.2s6.4 1.4 6.4 3.2v3.2c0 1.8-2.8 3.4-6.4 3.4s-6.4-1.6-6.4-3.4z" fill="' + q[0] + '" ' + S + '/>' +
          '<ellipse cx="12" cy="6.4" rx="2.6" ry="2" fill="' + q[1] + '" ' + S + '/>' +
          '<circle cx="9.4" cy="4.2" r=".8" fill="' + q[1] + '"/><circle cx="12" cy="3.6" r=".8" fill="' + q[1] + '"/><circle cx="14.6" cy="4.2" r=".8" fill="' + q[1] + '"/>' +
          '<path d="M7.4 9.8h9.2" stroke="#FFF8F0" stroke-width="1.2" stroke-dasharray="1.4 1.2"/></g>';
      } else if (famId === 'mackerel_katana'){
        inner = '<g transform="rotate(36 12 12)">' +
          '<path d="M13.6 2.2c2.6 3 3.2 8.2 1.4 13.4l-2.2.6C11 10.4 11.2 5.4 13.6 2.2z" fill="' + q[0] + '" ' + S + '/>' +
          '<path d="M12.8 5.4l2.2-.6M12.6 8.4l2.4-.6M12.6 11.4l2.2-.6" stroke="' + q[2] + '" stroke-width="1.2"/>' +
          '<path d="M14.8 4.2l1.8-1.4.4 2.4zM14.6 9.2l1.8-1.2.2 2.2z" fill="' + q[1] + '" ' + S + '/>' +
          '<rect x="9" y="15" width="6.4" height="1.8" rx=".9" fill="#334155" ' + S + '/>' +
          '<rect x="11" y="16.4" width="2.4" height="4.8" rx="1.2" fill="#5B4A7A" ' + S + '/>' +
          '<path d="M11 19.8l-2 2 2-0.2z" fill="' + q[0] + '" ' + S + '/></g>';
      } else if (famId === 'moon_fishing_whip'){
        inner = '<g transform="rotate(28 12 12)">' +
          '<path d="M9.6 20.4c0-5.4 1.4-9.4 4-12.6C15.2 5.6 17 4 19 3" fill="none" stroke="' + q[0] + '" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M19 3c.6 3-1 4.6-2.6 5.4" fill="none" stroke="' + q[2] + '" stroke-width="1.2" stroke-linecap="round"/>' +
          '<path d="M16.4 8.4l-1.6 4.6" stroke="#E2E8F0" stroke-width=".9"/>' +
          '<path d="M13.4 13.6l1 2 2.2.4-1.6 1.6.4 2.2-2-1-2 1 .4-2.2-1.6-1.6 2.2-.4z" fill="' + q[1] + '" ' + S + '/>' +
          '<circle cx="10.8" cy="18.6" r="1.6" fill="' + q[1] + '" ' + S + '/></g>';
      } else {
        inner = '<g transform="rotate(34 12 12)">' +
          '<path d="M13.4 2.2l2.6 6.4-1.6 9.2-3.4 1-1.6-9.4z" fill="' + q[0] + '" ' + S + '/>' +
          '<path d="M15.6 3.2l1.4 4-1 6-1.8.4" fill="none" stroke="' + q[1] + '" stroke-width="1.4"/>' +
          '<path d="M12.4 6.4l1.8 6.4" stroke="' + q[2] + '" stroke-width="1.4"/>' +
          '<path d="M8.4 15.4h8.4" stroke="' + q[1] + '" stroke-width="1.6"/>' +
          '<circle cx="9.8" cy="15.4" r=".8" fill="' + q[1] + '"/><circle cx="15.4" cy="15.4" r=".8" fill="' + q[1] + '"/>' +
          '<rect x="10.8" y="16" width="2.4" height="5.2" rx="1.2" fill="#1B1633" ' + S + '/></g>';
      }
      return this.wrap(inner, size || 26);
    }
    if (famId === 'tuna_dagger' || famId === 'salmon_great'){
      /* 생선 검 */
      const col = famId === 'tuna_dagger' ? '#8FD3FF' : '#FF8F6B';
      inner = '<path d="M3.4 15.6c1.6-4.6 5.4-7.2 9.6-7.2 2 0 3.8.5 5.4 1.4l-1.8 3c-1.4 2.6-3.8 4.2-6.8 4.6-2.2.3-4.4 0-6.4-1.8z" fill="' + col + '" ' + S + '/>' +
        '<path d="M18.4 9.8l3.2-2v6.8l-3.2-1.4z" fill="#F87171" ' + S + '/>' +
        '<circle cx="7.6" cy="13.4" r="1.1" fill="' + dk + '"/>' +
        '<path d="M10.4 12.4l2.6 2.6M12.8 11.6l2.4 2.4" stroke="' + dk + '" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>';
    } else if (famId === 'claw_hammer'){
      inner = '<path d="M12.6 3.4l1.6 4.2 4.4.4-3.4 2.8 1 4.4-3.6-2.4-3.6 2.4 1-4.4-3.4-2.8 4.4-.4z" fill="' + c + '" ' + S + '/><path d="M12 13.4v7.2" stroke="#8B5A2B" stroke-width="2.6" stroke-linecap="round"/><path d="M8.6 20.4h6.8" stroke="#8B5A2B" stroke-width="2.6" stroke-linecap="round"/>';
    } else if (famId === 'star_wand'){
      inner = '<path d="M6.4 20.6l8.4-8.4" stroke="#8B5A2B" stroke-width="2.8" stroke-linecap="round"/><path d="M16.6 2.6l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4L12 7.4l3.4-1.4z" fill="#C084FC" ' + S + '/><circle cx="8.4" cy="18.6" r="1.4" fill="#FDE047" ' + S + '/>';
    } else if (famId === 'rainbow_bow'){
      inner = '<path d="M5.2 4.4c8.4 0 14.4 6 14.4 14.4" fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/><path d="M5.2 4.4c8.4 0 14.4 6 14.4 14.4" fill="none" stroke="' + dk + '" stroke-width="1" stroke-linecap="round" opacity=".5"/><path d="M5.2 18.8L18.8 5.2" stroke="' + dk + '" stroke-width="1.8"/><path d="M18.8 5.2l-1.6 4.6-3-2z" fill="#F87171" ' + S + '/>';
    } else if (famId === 'nyan_gun' || famId === 'star_pistol'){
      inner = '<path d="M3.4 8.6h12.4v4.2H9.6v1.8H6.2v-1.8H3.4z" fill="' + c + '" ' + S + '/><path d="M9.6 14.2h3.4l-1 5.6H8.6z" fill="#64748B" ' + S + '/><path d="M15.8 9.4h3.2v2.6h-3.2z" fill="#FDE047" ' + S + '/>';
    } else if (famId === 'galaxy_scythe'){
      inner = '<path d="M4.2 19.6C6 10.4 12.4 5 20.4 4.4c-4.4 3-7 7-8 13.4" fill="none" stroke="' + c + '" stroke-width="3.4" stroke-linecap="round"/><path d="M4.6 20.6l4-4" stroke="#8B5A2B" stroke-width="3" stroke-linecap="round"/>';
    } else {
      /* 검 */
      inner = '<g transform="rotate(42 12 12)">' +
        '<path d="M10.6 2.2h2.8v12.4h-2.8z" fill="' + c + '" ' + S + '/>' +
        '<path d="M8 14.2h8v2.4H8z" fill="#FBBF24" ' + S + '/>' +
        '<path d="M10.9 16.2h2.2v4.2h-2.2z" fill="#8B5A2B" ' + S + '/>' +
        '<circle cx="12" cy="21.4" r="1.5" fill="#FBBF24" ' + S + '/>' +
        '</g>' +
        '<path d="M13.4 4.6l1.2 1.2-6 6-1.2-1.2z" fill="#fff" opacity=".45"/>';
    }
    return this.wrap(inner, size || 26);
  },

  /* ---------- 행동 버튼 ---------- */
  action(kind, size){
    const S = this.S;
    let inner = '';
    if (kind === 'autoequip'){
      inner = '<path d="M12 2.4l2.4 5.6 5.6 2.4-5.6 2.4L12 18.4l-2.4-5.6L4 10.4l5.6-2.4z" fill="#4ADE80" ' + S + '/><path d="M18.6 15.4l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#FDE047" ' + S + '/>';
    } else if (kind === 'merge'){
      inner = '<circle cx="8.4" cy="12" r="5" fill="#A78BFA" ' + S + '/><circle cx="15.6" cy="12" r="5" fill="#60A5FA" ' + S + '/><path d="M12 6.4v11.2" stroke="' + '#090d16' + '" stroke-width="1.6" opacity=".45"/>';
    } else if (kind === 'trash'){
      inner = '<path d="M5.4 7.4h13.2l-1.2 12.2a2 2 0 01-2 1.8H8.6a2 2 0 01-2-1.8z" fill="#94A3B8" ' + S + '/><path d="M4 5.6h16" stroke="' + '#090d16' + '" stroke-width="2.4" stroke-linecap="round"/><path d="M9.4 8.6v9M14.6 8.6v9" stroke="#475569" stroke-width="1.8" stroke-linecap="round"/>';
    } else if (kind === 'cp'){
      inner = '<path d="M12 2.6l2.6 6.4 6.8.6-5.2 4.4 1.6 6.6L12 17.2 6.2 20.6l1.6-6.6L2.6 9.6l6.8-.6z" fill="#FBBF24" ' + S + '/>';
    } else {
      inner = '<circle cx="12" cy="12" r="8" fill="#94A3B8" ' + S + '/>';
    }
    return this.wrap(inner, size || 22);
  }

,
  /* ---------- 9-9차: 버프 · 거점 · 물약 (시스템 이모지 대체) ---------- */
  hud(kind, size){
    const S = this.S;
    let inner = '';
    if (kind === 'atk'){           /* 교차 검 */
      inner = '<path d="M4.6 4.4l14.8 14.8M19.4 4.4L4.6 19.2" stroke="#F87171" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M4.6 4.4l3.6-.4-.4 3.6M19.4 4.4l-3.6-.4.4 3.6" fill="none" ' + S + '/>' +
        '<path d="M7.4 16.4l-3 3" stroke="#FBBF24" stroke-width="3" stroke-linecap="round"/>';
    } else if (kind === 'move' || kind === 'speed'){  /* 질풍 */
      inner = '<path d="M3.4 8.6h9.2a2.8 2.8 0 100-5.6 2.6 2.6 0 00-2.4 1.6" fill="none" stroke="#67E8F9" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M3.4 13.2h12.4a2.8 2.8 0 110 5.6 2.6 2.6 0 01-2.4-1.6" fill="none" stroke="#38BDF8" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M3.4 17.6h6" stroke="#7DD3FC" stroke-width="2.4" stroke-linecap="round"/>';
    } else if (kind === 'crit'){   /* 과녁 */
      inner = '<circle cx="12" cy="12" r="8.4" fill="#FFFBEB" ' + S + '/><circle cx="12" cy="12" r="5.2" fill="#F87171" ' + S + '/><circle cx="12" cy="12" r="2" fill="#FFFBEB" ' + S + '/>';
    } else if (kind === 'drop'){   /* 선물 상자 */
      inner = '<rect x="3.6" y="9.4" width="16.8" height="10.6" rx="2" fill="#FFD166" ' + S + '/>' +
        '<path d="M3.6 12.8h16.8" stroke="#090d16" stroke-width="2"/><path d="M12 9.4v10.6" stroke="#090d16" stroke-width="2"/>' +
        '<path d="M12 9.4c-1.6-3.6-6-3.6-6-.4 0 1.6 2.6 1.8 6 .4zm0 0c1.6-3.6 6-3.6 6-.4 0 1.6-2.6 1.8-6 .4z" fill="#EF4444" ' + S + '/>';
    } else if (kind === 'heal'){   /* 하트 */
      inner = '<path d="M12 20.2s-7.2-4.4-7.2-9.4A4.2 4.2 0 0112 8.2a4.2 4.2 0 017.2 2.6c0 5-7.2 9.4-7.2 9.4z" fill="#F87171" ' + S + '/>';
    } else if (kind === 'stats'){  /* 막대 그래프 */
      inner = '<rect x="3.4" y="12.6" width="4.4" height="8" rx="1.2" fill="#4ADE80" ' + S + '/><rect x="9.8" y="8.8" width="4.4" height="11.8" rx="1.2" fill="#22C55E" ' + S + '/><rect x="16.2" y="4.6" width="4.4" height="16" rx="1.2" fill="#FBBF24" ' + S + '/>';
    } else if (kind === 'traits'){ /* 별 */
      inner = '<path d="M12 2.6l2.6 6.4 6.8.6-5.2 4.4 1.6 6.6L12 17.2 6.2 20.6l1.6-6.6L2.6 9.6l6.8-.6z" fill="#C084FC" ' + S + '/>';
    } else if (kind === 'forge'){  /* 모루 */
      inner = '<path d="M3.4 8.6h11.4l2.4 1.6h3.4v3.4h-3.4l-2.4 1.6H3.4z" fill="#94A3B8" ' + S + '/><path d="M6.6 15.2h8.8l-1.4 4.4H8z" fill="#64748B" ' + S + '/>';
    } else if (kind === 'pets'){   /* 발바닥 */
      inner = '<ellipse cx="12" cy="15.4" rx="4.2" ry="3.4" fill="#FFC2D6" ' + S + '/>' +
        '<ellipse cx="6.6" cy="10.4" rx="1.6" ry="1.9" fill="#FFC2D6" ' + S + '/><ellipse cx="10" cy="7.4" rx="1.6" ry="1.9" fill="#FFC2D6" ' + S + '/>' +
        '<ellipse cx="14" cy="7.4" rx="1.6" ry="1.9" fill="#FFC2D6" ' + S + '/><ellipse cx="17.4" cy="10.4" rx="1.6" ry="1.9" fill="#FFC2D6" ' + S + '/>';
    } else if (kind === 'potion' || kind === 'herb'){ /* 플라스크 */
      inner = '<path d="M10.2 3.4h3.6v3.2l3.2 7.2a4.6 4.6 0 01-4.2 6.4h-1.6a4.6 4.6 0 01-4.2-6.4l3.2-7.2z" fill="#7CFFB2" ' + S + '/>' +
        '<path d="M8.4 14.4h7.2" stroke="#fff" stroke-width="1.8"/><rect x="10" y="2.2" width="4" height="1.8" rx=".8" fill="#8B5A2B" ' + S + '/>';
    } else if (kind === 'map'){    /* 지도 */
      inner = '<path d="M3.6 6.6l5.6-2 6 2 5.2-2v13.4l-5.2 2-6-2-5.6 2z" fill="#7DD3A0" ' + S + '/><path d="M9.2 4.6v13.4M15.2 6.6v13.4" stroke="#090d16" stroke-width="1.8"/>';
    } else if (kind === 'bread'){  /* 빵 */
      inner = '<path d="M3.6 14.4c0-3.4 3.4-5.8 8.4-5.8s8.4 2.4 8.4 5.8c0 1.4-1 2.4-2.6 2.4H6.2c-1.6 0-2.6-1-2.6-2.4z" fill="#C98A3E" ' + S + '/><path d="M8.4 11.2l1 3.4M12 10.6v4M15.6 11.2l-1 3.4" stroke="#F6DFAF" stroke-width="1.8" stroke-linecap="round"/>';
    } else {
      inner = '<circle cx="12" cy="12" r="8" fill="#FFD166" ' + S + '/>';
    }
    return this.wrap(inner, size || 20);
  }
};
