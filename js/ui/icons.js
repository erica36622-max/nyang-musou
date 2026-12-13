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
};
