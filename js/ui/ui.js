/* ============================================================
 * 냥이 무쌍 · UI (HUD·조이스틱·패널·모달·미니맵·치트)
 * ============================================================ */
window.NH = window.NH || {};

NH.UI = {
  el: {}, panel: null, sheetOpen: false, modalOpen: false,
  joyActive: false, joyId: null, joyCenter: { x: 0, y: 0 },
  tapCount: 0, tapTimer: 0,
  bossRef: null,
  minimapTimer: 0,
  lastHpRatio: 1,

  q(id){ return document.getElementById(id); },

  /* 아이템 컬러 SVG 아이콘 (검은 외곽선) */
  itemIcon(t){
    const K = 'stroke="#090d16" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const wrap = (inner) => '<svg viewBox="0 0 24 24">' + inner + '</svg>';
    /* 9-8차: 펫 알 10종 — 껍질/문양/포인트 색감 그대로 */
    const EG = NH_DATA.PET_EGG_BY_ID && NH_DATA.PET_EGG_BY_ID[t];
    if (EG){
      return wrap('<path d="M12 2.6c3.6 0 6.4 5.6 6.4 10.2 0 4-2.8 7-6.4 7s-6.4-3-6.4-7C5.6 8.2 8.4 2.6 12 2.6z" fill="' + EG.shell + '" ' + K + '/>' +
        '<path d="M6.6 12.4c3.2 1.8 7.6 1.8 10.8 0" fill="none" stroke="' + EG.pattern + '" stroke-width="1.8"/>' +
        '<path d="M7.6 9.2c2.4 1.2 6.4 1.2 8.8 0" fill="none" stroke="' + EG.pattern + '" stroke-width="1.4" opacity=".8"/>' +
        '<circle cx="10" cy="14.8" r="1.1" fill="' + EG.accent + '"/><circle cx="14.2" cy="15.6" r=".9" fill="' + EG.accent + '"/><circle cx="12" cy="17.4" r=".8" fill="' + EG.accent + '"/>' +
        '<path d="M8.6 4.4c1.2-1 2.4-1.4 3.4-1.4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>');
    }
    switch (t){
      case 'apple': return wrap('<path d="M12 7.4c-3.6-1.4-6 1.2-6 4.4 0 3.4 3 7.6 6 7.6s6-4.2 6-7.6c0-3.2-2.4-5.8-6-4.4z" fill="#EF4444" '+K+'/><path d="M12 7.4c0-2 1-3.2 2.6-3.8" fill="none" '+K+'/><path d="M12.6 4.4c2-.9 3.2-.4 3.2-.4s-.2 1.9-2.2 2.4z" fill="#4ADE80" '+K+'/>');
      case 'wood': return wrap('<rect x="2.6" y="8.2" width="18.8" height="7.6" rx="3.8" fill="#8B5A2B" '+K+'/><ellipse cx="6.4" cy="12" rx="2.6" ry="3.1" fill="#D7B899" '+K+'/><ellipse cx="6.4" cy="12" rx="1.1" ry="1.4" fill="#A1887F" '+K+'/><path d="M14 8.2v7.6" stroke="#5D4037" stroke-width="1.6"/>');
      case 'hardwood': return wrap('<rect x="2.4" y="8" width="19.2" height="8" rx="4" fill="#4E342E" '+K+'/><ellipse cx="6.6" cy="12" rx="2.7" ry="3.3" fill="#C08A5A" '+K+'/><ellipse cx="6.6" cy="12" rx="1.2" ry="1.5" fill="#8D5A34" '+K+'/><path d="M13.6 7.6h1.6v8.8h-1.6z" fill="#F0B429" '+K+'/>');
      case 'coconut': return wrap('<circle cx="12" cy="12.6" r="7.6" fill="#6D4322" '+K+'/><circle cx="9.6" cy="10.4" r="1.1" fill="#38200F"/><circle cx="14.4" cy="10.4" r="1.1" fill="#38200F"/><circle cx="12" cy="14" r="1.1" fill="#38200F"/><path d="M8.6 5.6l1.6 2.2M15.4 5.6l-1.6 2.2" stroke="#B08B5A" stroke-width="2" stroke-linecap="round"/>');
      case 'wheat': return wrap('<path d="M12 21V8" stroke="#8A6A1E" stroke-width="2.4" stroke-linecap="round"/><path d="M12 6.4c-2.4 0-3.6 1.8-3.6 4 2.2 0 3.6-1.8 3.6-4zM12 6.4c2.4 0 3.6 1.8 3.6 4-2.2 0-3.6-1.8-3.6-4z" fill="#F7D96B" '+K+'/><path d="M12 11.8c-2.4 0-3.6 1.8-3.6 4 2.2 0 3.6-1.8 3.6-4zM12 11.8c2.4 0 3.6 1.8 3.6 4-2.2 0-3.6-1.8-3.6-4z" fill="#F7D96B" '+K+'/><path d="M8.4 17.6h7.2" stroke="#DC2626" stroke-width="2.4" stroke-linecap="round"/>');
      case 'bread': return wrap('<path d="M3.6 14.4c0-3.4 3.4-5.8 8.4-5.8s8.4 2.4 8.4 5.8c0 1.4-1 2.4-2.6 2.4H6.2c-1.6 0-2.6-1-2.6-2.4z" fill="#C98A3E" '+K+'/><path d="M3.6 14.4c0-3.4 3.4-5.8 8.4-5.8s8.4 2.4 8.4 5.8" fill="#E0A657" '+K+'/><path d="M8.4 11.2l1 3.4M12 10.6v4M15.6 11.2l-1 3.4" stroke="#F6DFAF" stroke-width="1.8" stroke-linecap="round"/>');
      case 'ore': return wrap('<path d="M4.4 15.4l3-7 5.2-2.4 5 3.4 1.8 6.6-4.6 3.4H8.6z" fill="#64748B" '+K+'/><path d="M10 7.6l3 4.2 3.6-1.6" fill="none" stroke="#94A3B8" stroke-width="1.8"/><path d="M13 11.8l1.4 4.6" fill="none" stroke="#38BDF8" stroke-width="2.4"/>');
      case 'stone': return wrap('<path d="M5 16.4l2.4-6 5-2.2 5 2.8 1.6 5.4-3.4 2.6H8z" fill="#94A3B8" '+K+'/><path d="M8.4 10.6l3.4 2.6 3-1.8" fill="none" stroke="#64748B" stroke-width="1.8"/>');
      case 'blue': return wrap('<path d="M12 3l6.4 6.2L12 21 5.6 9.2z" fill="#60A5FA" '+K+'/><path d="M12 6.4l3.4 3.4L12 16 8.6 9.8z" fill="#DBEAFE" opacity=".7"/>');
      case 'gem': return wrap('<path d="M12 2.8l5.6 5.4L12 21 6.4 8.2z" fill="#67E8F9" '+K+'/><path d="M12 5.6l2.8 2.8L12 15.4 9.2 8.4z" fill="#fff" opacity=".65"/>');
      case 'gold': return wrap('<circle cx="12" cy="12" r="8.4" fill="#FBBF24" '+K+'/><circle cx="12" cy="12" r="4.8" fill="#FDE68A" '+K+'/>');
      case 'fish': return wrap('<path d="M14.6 12c0 3-3.2 4.8-6.2 4.2-2.4-.5-4-2.2-4-4.2s1.6-3.7 4-4.2c3-.6 6.2 1.2 6.2 4.2z" fill="#38BDF8" '+K+'/><path d="M14.6 12l4.6-3.4v6.8z" fill="#0EA5E9" '+K+'/><circle cx="8.4" cy="11" r="1" fill="#0B1220"/>');
      case 'golden_fish': return wrap('<path d="M14.6 12c0 3-3.2 4.8-6.2 4.2-2.4-.5-4-2.2-4-4.2s1.6-3.7 4-4.2c3-.6 6.2 1.2 6.2 4.2z" fill="#FACC15" '+K+'/><path d="M14.6 12l4.6-3.4v6.8z" fill="#EF4444" '+K+'/><circle cx="8.4" cy="11" r="1" fill="#0B1220"/>');
      case 'jelly': return wrap('<path d="M12 3.4c4.4 0 7.6 3.8 7 8.2-.4 3-3.2 5-7 5s-6.6-2-7-5c-.6-4.4 2.6-8.2 7-8.2z" fill="#7DD3FC" '+K+'/><circle cx="9.6" cy="10" r="1.3" fill="#0B1220"/><circle cx="14.4" cy="10" r="1.3" fill="#0B1220"/>');
      case 'meat': return wrap('<path d="M16.6 4.6a5.2 5.2 0 00-7 7l-4 4 2.8 2.8 4-4a5.2 5.2 0 007-7l-2.8 2.8-2.8-2.8z" fill="#C2410C" '+K+'/>');
      case 'shell': return wrap('<path d="M4 15.6c0-4.6 3.6-8.2 8-8.2s8 3.6 8 8.2c0 1.4-1.2 2.2-2.6 2.2H6.6C5.2 17.8 4 17 4 15.6z" fill="#FBCFE8" '+K+'/><path d="M12 7.4v10.4M8.2 8.6l2.4 9.2M15.8 8.6l-2.4 9.2" stroke="#BE185D" stroke-width="1.5"/>');
      case 'orb_orange': return wrap('<circle cx="12" cy="12" r="7.4" fill="#F97316" '+K+'/><circle cx="10" cy="10" r="2.4" fill="#FDE68A" opacity=".85"/>');
      case 'orb_red': return wrap('<circle cx="12" cy="12" r="7.4" fill="#EF4444" '+K+'/><circle cx="10" cy="10" r="2.4" fill="#FCA5A5" opacity=".85"/>');
      case 'orb_soul': return wrap('<circle cx="12" cy="12" r="7.4" fill="#10B981" '+K+'/><circle cx="10" cy="10" r="2.4" fill="#D1FAE5" opacity=".85"/>');
      case 'orb_white': return wrap('<circle cx="12" cy="12" r="7.4" fill="#F8FAFC" '+K+'/><circle cx="10" cy="10" r="2.4" fill="#FDE68A" opacity=".9"/>');
      case 'elixir': return wrap('<path d="M10 3.4h4v3l3 6.4A4.4 4.4 0 0112.8 20h-1.6A4.4 4.4 0 017 12.8l3-6.4z" fill="#F59E0B" '+K+'/><path d="M8.6 14.4h6.8" stroke="#fff" stroke-width="1.6"/>');
      case 'scroll_wpn': return wrap('<path d="M6 4.6h9.4a2.6 2.6 0 012.6 2.6v12.2H8.6A2.6 2.6 0 016 16.8z" fill="#FEF3C7" '+K+'/><path d="M9 8.4h5.4M9 11.4h5.4M9 14.4h3.4" stroke="#92400E" stroke-width="1.5"/>');
      case 'blueprint': return wrap('<path d="M6 4.6h9.4a2.6 2.6 0 012.6 2.6v12.2H8.6A2.6 2.6 0 016 16.8z" fill="#3B82F6" '+K+'/><path d="M9 8.4h5.4M9 11.4h5.4M9 14.4h3.4" stroke="#DBEAFE" stroke-width="1.5"/>');
      case 'berry': return wrap('<circle cx="9.4" cy="13.6" r="3.4" fill="#E11D48" '+K+'/><circle cx="14.8" cy="14.4" r="3" fill="#BE123C" '+K+'/><circle cx="12.2" cy="9.4" r="3" fill="#F43F5E" '+K+'/>');
      case 'boss_core': return wrap('<path d="M12 2.8l6.4 4.8-2.4 9.6H8L5.6 7.6z" fill="#A855F7" '+K+'/><circle cx="12" cy="11" r="2.4" fill="#F5D0FE"/>');
      /* ---------- 6-2차 신규 16+종 ---------- */
      case 'wool': return wrap('<circle cx="9" cy="12" r="5" fill="#F8FAFC" '+K+'/><circle cx="15.4" cy="13.6" r="4.2" fill="#E2E8F0" '+K+'/><circle cx="12.6" cy="8.4" r="3.6" fill="#FFFFFF" '+K+'/><path d="M7.4 16.6l2.6 2.4M14 17.8l2.4 1.8" stroke="#A5B4FC" stroke-width="2" stroke-linecap="round"/>');
      case 'honey': return wrap('<path d="M7 9h10l-.8 9.6a2 2 0 01-2 1.8h-4.4a2 2 0 01-2-1.8z" fill="#F59E0B" '+K+'/><path d="M6.6 7.6h10.8v2.6H6.6z" fill="#FBBF24" '+K+'/><path d="M8.4 5.6h7.2v2.2H8.4z" fill="#FEF3C7" '+K+'/><path d="M9.6 12.6h4.8v3.2H9.6z" fill="#FDE68A" opacity=".8"/>');
      case 'plank': return wrap('<rect x="2.6" y="7.4" width="18.8" height="4.2" rx="1" fill="#D9A05B" '+K+'/><rect x="3.6" y="12.4" width="17" height="4.2" rx="1" fill="#C1854A" '+K+'/><rect x="2.6" y="17.2" width="18.8" height="3.6" rx="1" fill="#A66B33" '+K+'/>');
      /* 9-10차: 간식·수집 재화 */
      case 'catnip_candy': return wrap('<path d="M7.4 6.4h9.2l-1.2 4.4H8.6z" fill="#A3E635" '+K+'/><path d="M8.6 10.8h6.8l-1.4 8.2a1.8 1.8 0 01-1.8 1.4h-1.4a1.8 1.8 0 01-1.8-1.4z" fill="#65A30D" '+K+'/><path d="M9.4 6.4c0-1.6 1.2-2.6 2.6-2.6s2.6 1 2.6 2.6" fill="none" stroke="#4D7C0F" stroke-width="1.8" stroke-linecap="round"/><circle cx="10.6" cy="14.4" r="1" fill="#ECFCCB"/><circle cx="13.4" cy="16.2" r="1" fill="#ECFCCB"/>');
      case 'matatabi_churu': return wrap('<path d="M5.4 8.6h13.2v3.2H5.4z" fill="#F97316" '+K+'/><path d="M6.6 11.8h11.2l-1.4 8.4a1.8 1.8 0 01-1.8 1.5H9.8a1.8 1.8 0 01-1.8-1.5z" fill="#EA580C" '+K+'/><path d="M9 14.4h6M9.6 17.2h4.8" stroke="#FFEDD5" stroke-width="1.6" stroke-linecap="round"/><path d="M18.6 7.2l2.4-2.2" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/>');
      case 'feather_bait': return wrap('<path d="M18.4 4.4c-4.6.4-8.4 4.4-8.4 9.6 0 1.2.4 2.2 1 3.2 4.6-.6 8-4.4 8-9.6 0-1.2-.2-2.2-.6-3.2z" fill="#38BDF8" '+K+'/><path d="M12.2 15.4c1.6-3.6 4-6 6.4-7.6" fill="none" stroke="#E0F2FE" stroke-width="1.6"/><path d="M9.6 17.2l-4.2 3" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/><circle cx="6.2" cy="19.4" r="1.6" fill="#FBBF24" '+K+'/>');
      case 'sparkle_bell': return wrap('<path d="M12 3.4c3 0 5.4 2.4 5.4 5.4v4.2l1.4 2.4H5.2l1.4-2.4V8.8c0-3 2.4-5.4 5.4-5.4z" fill="#FFD166" '+K+'/><path d="M10 17.2h4a2 2 0 01-4 0z" fill="#FFB703" '+K+'/><circle cx="12" cy="8.8" r="1.6" fill="#FFFBEB"/><path d="M18.4 4.2l1.8-1.8M5.6 4.2L3.8 2.4" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/>');
      case 'nyang_stamp': return wrap('<rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2" fill="#A78BFA" '+K+'/><rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2" fill="none" stroke="#DDD6FE" stroke-width="1.4" stroke-dasharray="2 2"/><path d="M12 8.2c1.8 0 3.2 1.4 3.2 3.2 0 1-.6 1.8-1 2.4h-4.4c-.4-.6-1-1.4-1-2.4 0-1.8 1.4-3.2 3.2-3.2z" fill="#FFFBEB"/><circle cx="8.6" cy="8.6" r=".9" fill="#FFFBEB"/><circle cx="15.4" cy="8.6" r=".9" fill="#FFFBEB"/>');
      case 'brick': return wrap('<rect x="2.6" y="12.6" width="8.4" height="5" rx="1" fill="#C0563F" '+K+'/><rect x="12.6" y="12.6" width="8.8" height="5" rx="1" fill="#C0563F" '+K+'/><rect x="7" y="6.6" width="10" height="5" rx="1" fill="#A8452F" '+K+'/><path d="M6.4 19.4h11.2" stroke="#7F1D1D" stroke-width="1.8" stroke-linecap="round"/>');
      case 'iron_ingot': return wrap('<path d="M4.6 15.4h14.8l-1.6 4.2H6.2z" fill="#CBD5E1" '+K+'/><path d="M6.4 9.6h11.2l1.8 4.4H4.6z" fill="#94A3B8" '+K+'/><path d="M8.6 10.6l2.2 3.2" stroke="#F8FAFC" stroke-width="1.6" opacity=".9"/>');
      case 'spore_cap': return wrap('<ellipse cx="12" cy="10.4" rx="7.4" ry="5" fill="#34D399" '+K+'/><rect x="10.2" y="14" width="3.6" height="6.4" rx="1.6" fill="#DCFCE7" '+K+'/><circle cx="9.4" cy="9" r="1.1" fill="#A7F3D0"/><circle cx="14.4" cy="10.2" r="1.3" fill="#A7F3D0"/><circle cx="11.6" cy="7.4" r=".9" fill="#A7F3D0"/>');
      case 'spore_jelly': return wrap('<path d="M4.6 13.4c0-4 3.4-6.6 7.4-6.6s7.4 2.6 7.4 6.6c0 3.2-3.2 5.6-7.4 5.6s-7.4-2.4-7.4-5.6z" fill="#34D399" '+K+'/><path d="M12 7.6l2.4 4-2.4 4-2.4-4z" fill="#A7F3D0"/>');
      case 'mushroom_spore': return wrap('<ellipse cx="12" cy="11" rx="7" ry="5.4" fill="#A78BFA" '+K+'/><rect x="10.4" y="15" width="3.2" height="5.6" rx="1.4" fill="#EDE9FE" '+K+'/><circle cx="5.4" cy="18.4" r="1.4" fill="#DDD6FE"/><circle cx="18.6" cy="17.4" r="1.2" fill="#DDD6FE"/><circle cx="16.6" cy="5.6" r="1.1" fill="#DDD6FE"/>');
      case 'soul_orb': return wrap('<circle cx="12" cy="11" r="6.4" fill="#93C5FD" '+K+'/><circle cx="12" cy="11" r="2.8" fill="#E2E8F0" '+K+'/><path d="M12 17.6c-1.6 1.6-1.2 3.4-1.2 3.4s2.6-.6 3-2.8" fill="#BFDBFE" '+K+'/>');
      case 'ghost_cloth': return wrap('<path d="M6.6 4.4c3.2 1.4 7.6 1.4 10.8 0v7.8c0 3-1.4 6.4-5.4 7.4-4-1-5.4-4.4-5.4-7.4z" fill="#C4B5FD" '+K+'/><path d="M9.4 8.6v7.2M14.6 8.6v7.2" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round"/>');
      case 'rusty_scrap': return wrap('<path d="M4.4 16.6l4-8 6.2 2.6-1.4 7.6z" fill="#64748B" '+K+'/><path d="M13.6 6.4l6 2.4-3.4 4.4z" fill="#B45309" '+K+'/>');
      case 'rough_leather': return wrap('<path d="M3.4 9.4c4-2.6 9.4-3.2 14.4-1.4 1.2.4 1.8 1.6 1.2 2.8-1.2 2.6-2.4 5.6-5.4 6.8-2.4 1-5 0-6.6-1.8C5.2 13.8 4 11.6 3.4 9.4z" fill="#92400E" '+K+'/><path d="M7.4 11.4h8M8.2 14.2h6" stroke="#FDE68A" stroke-width="1.5" stroke-linecap="round"/>');
      case 'goblin_badge': return wrap('<circle cx="12" cy="11" r="6.4" fill="#B45309" '+K+'/><circle cx="12" cy="11" r="4.6" fill="#FACC15" '+K+'/><circle cx="12" cy="10.4" r="2" fill="#F8FAFC" '+K+'/><path d="M9 17.6l1.4-2 1.6 2 1.6-2 1.4 2-3 3z" fill="#FACC15" '+K+'/>');
      case 'rune_crystal': return wrap('<path d="M12 2.4l3.6 8.2-3.6 11-3.6-11z" fill="#EF4444" '+K+'/><path d="M17.6 8.4l3 5-2 5.6-3.4-6.2z" fill="#FB923C" '+K+'/><path d="M6.6 9.2l-2.8 4.6 2 5.4 3.2-6.2z" fill="#FB923C" '+K+'/>');
      case 'slime_core': return wrap('<circle cx="12" cy="12" r="7.4" fill="#4ADE80" opacity=".75" '+K+'/><path d="M12 7.6l2.6 4-2.6 4.4-2.6-4.4z" fill="#15803D" '+K+'/><circle cx="9.4" cy="10" r="1" fill="#D1FAE5"/>');
      case 'crown_jelly_core': return wrap('<circle cx="12" cy="14.4" r="5.6" fill="#7FE0A8" opacity=".9" '+K+'/><path d="M6.6 8.4l2.2-3 1.6 2.4 1.6-2.4 1.6 2.4 1.6-2.4 2.2 3z" fill="#FFD166" '+K+'/><path d="M6.6 8.4h10.8v2H6.6z" fill="#FFD166" '+K+'/><circle cx="12" cy="14.4" r="1.8" fill="#D1FAE5"/>');
      case 'ancient_gold_pile': return wrap('<ellipse cx="8.4" cy="16.4" rx="4.6" ry="2.6" fill="#FACC15" '+K+'/><ellipse cx="15.4" cy="17.4" rx="4.4" ry="2.4" fill="#FBBF24" '+K+'/><ellipse cx="12" cy="12" rx="5" ry="2.8" fill="#FACC15" '+K+'/><path d="M12 7.6l2.2 3.4L12 14.4l-2.2-3.4z" fill="#67E8F9" '+K+'/>');
      case 'gem_ruby': case 'gem_sapphire': case 'gem_emerald': case 'gem_pink':
        const gc = t === 'gem_ruby' ? ['#FB7185', '#FECDD3'] : t === 'gem_sapphire' ? ['#38BDF8', '#E0F2FE'] : t === 'gem_emerald' ? ['#34D399', '#D1FAE5'] : ['#EC4899', '#FBCFE8'];
        return wrap('<path d="M8 8.4l2.4-4.2 2.2 3 1.6-4.2 2.6 4.6-3.4 10.4z" fill="'+gc[0]+'" '+K+'/><path d="M10.6 5.4l2 8.6" stroke="'+gc[1]+'" stroke-width="1.4" opacity=".9"/>');
      case 'wild_herb': return wrap('<path d="M12 21.4V8.6" stroke="#4ADE80" stroke-width="2.4" stroke-linecap="round"/><path d="M12 13.4c-3.4 0-5-2-5-4.4 3 0 5 2 5 4.4zM12 10.4c3.4 0 5-2 5-4.4-3 0-5 2-5 4.4z" fill="#86EFAC" '+K+'/><circle cx="12" cy="6" r="3.2" fill="#F472B6" '+K+'/><circle cx="12" cy="6" r="1.1" fill="#FDE047"/>');
      case 'rune_tablet': return wrap('<path d="M6 3.6h12a1.6 1.6 0 011.6 1.6v14.2H4.4V5.2A1.6 1.6 0 016 3.6z" fill="#94A3B8" '+K+'/><path d="M7.4 7.6h9.2M7.4 10.4h6.4M7.4 13.2h8M7.4 16h4.4" stroke="#67E8F9" stroke-width="1.8" stroke-linecap="round"/>');
      case 'pet_egg': return wrap('<path d="M12 2.8c3.4 0 6 5.2 6 9.4 0 3.6-2.6 6.4-6 6.4s-6-2.8-6-6.4c0-4.2 2.6-9.4 6-9.4z" fill="#FFF7E6" '+K+'/><circle cx="10" cy="8.6" r="1.2" fill="#FDBA74"/><circle cx="14.4" cy="11" r="1" fill="#A5B4FC"/><circle cx="11.6" cy="14" r="1.1" fill="#FDBA74"/><path d="M6.6 20.6h10.8" stroke="#B08B5A" stroke-width="2.4" stroke-linecap="round"/>');
      case 'golden_key': return wrap('<circle cx="9.4" cy="7.6" r="4" fill="#FBBF24" '+K+'/><circle cx="9.4" cy="7.6" r="1.5" fill="#92400E"/><path d="M11.6 10.6l7.4 7.4" stroke="#FBBF24" stroke-width="3" stroke-linecap="round"/><path d="M15.4 15.4l2.2 2.2M17.4 13.4l2.4 2.4" stroke="#FBBF24" stroke-width="2.4" stroke-linecap="round"/>');
      case 'pine_resin': return wrap('<ellipse cx="12" cy="13.6" rx="6" ry="5.4" fill="#F59E0B" '+K+'/><path d="M8.6 8.4c2-1.4 4.8-1.4 6.8 0" fill="none" stroke="#FEF3C7" stroke-width="2" stroke-linecap="round"/><circle cx="10.4" cy="12" r="1.1" fill="#FEF3C7" opacity=".9"/>');
      /* ---------- 9-3차: 구역별 원목·재료 ---------- */
      case 'log_palm': case 'log_cherry': case 'log_willow': case 'log_fossil': case 'log_flame': case 'log_frost': case 'log_star':
        const lc = t === 'log_palm' ? ['#7A5A32', '#E3C08A', '#4FBF7D']
          : t === 'log_cherry' ? ['#8D5B6B', '#FFD9E8', '#FF8FC4']
          : t === 'log_willow' ? ['#5E6B78', '#CFE3DC', '#8FD6C0']
          : t === 'log_fossil' ? ['#6E6A63', '#D6C7A1', '#EFE6D2']
          : t === 'log_flame' ? ['#33262A', '#FFB347', '#FF6B35']
          : t === 'log_frost' ? ['#7A8FA6', '#E8F6FF', '#BAE6FD']
          : ['#2B2140', '#FFD166', '#FFE9A8'];
        return wrap('<rect x="2.6" y="8.2" width="18.8" height="7.6" rx="3.8" fill="'+lc[0]+'" '+K+'/><ellipse cx="6.4" cy="12" rx="2.6" ry="3.1" fill="'+lc[1]+'" '+K+'/><ellipse cx="6.4" cy="12" rx="1.1" ry="1.4" fill="'+lc[0]+'" opacity=".55"/><path d="M14.4 8.4c2.2-.6 3.6.4 3.6.4s-1.2 1.8-3.4 1.8z" fill="'+lc[2]+'" '+K+'/>');
      case 'ghost_moss': return wrap('<path d="M5 16.6c0-3.6 2.6-6.6 7-6.6s7 2.8 7 6.4c0 1.4-1 2.2-2.4 2.2H7.4C6 18.6 5 18 5 16.6z" fill="#4FD1C5" '+K+'/><path d="M7.6 19.4v1.8M12 19.6v2M16.4 19.4v1.8" stroke="#A7F3D0" stroke-width="2" stroke-linecap="round"/>');
      case 'soul_shard': return wrap('<path d="M12 2.6l4.6 8-4.6 10.8L7.4 10.6z" fill="#93C5FD" '+K+'/><path d="M12 6.2l2.2 4-2.2 5.2-2.2-5.2z" fill="#F0F9FF" opacity=".85"/><path d="M15.8 15.6l2.4 3.4M8.2 15.6l-2.4 3.4" stroke="#BFDBFE" stroke-width="1.8" stroke-linecap="round"/>');
      case 'obsidian': return wrap('<path d="M12 2.8l5.6 5.6-2.2 12.8H8.6L6.4 8.4z" fill="#1F1B2E" '+K+'/><path d="M9.4 8.2l2.6 4.6-1.4 7.4" fill="none" stroke="#8B5CF6" stroke-width="1.8"/><path d="M14.4 6.6l1 5" fill="none" stroke="#A78BFA" stroke-width="1.6" opacity=".8"/>');
      case 'sulfur': return wrap('<path d="M6.4 17.2l1.8-6.6 4-3.4 4.6 2.2 1.6 6.2-3 2.6H9z" fill="#FDE047" '+K+'/><path d="M10.4 8.4l1.6 4.6 3.6-1.4" fill="none" stroke="#A16207" stroke-width="1.8"/><circle cx="16.6" cy="19" r="1.2" fill="#FACC15" '+K+'/><circle cx="6.6" cy="20" r="1" fill="#FACC15" '+K+'/>');
      case 'frost_crystal': return wrap('<path d="M12 2.6l2.6 7.2-2.6 11.6-2.6-11.6z" fill="#BAE6FD" '+K+'/><path d="M6.4 8.6l2.4 4-1 5.4-2.6-4.6z" fill="#E8F6FF" '+K+'/><path d="M17.6 8.6l2.6 4.4-2.6 3.6-1-5z" fill="#E8F6FF" '+K+'/>');
      case 'abyss_crystal': return wrap('<path d="M12 2.6l3.4 8-3.4 10.8-3.4-10.8z" fill="#8B5CF6" '+K+'/><path d="M6.4 9.6l2.4 4.2-1 5.2-2.4-4.2z" fill="#4C1D95" '+K+'/><path d="M17.6 9.6l2.4 4.2-2.4 3.8-1-5z" fill="#A78BFA" '+K+'/><circle cx="8" cy="6.4" r="1" fill="#FFD166"/><circle cx="16.6" cy="5.4" r="1.1" fill="#FFD166"/>');
      /* ---------- 9-13차: 보물상자 신규 아이템 5종 ---------- */
      case 'jelly_ribbon': return wrap('<path d="M8.6 6.4c-2.6 0-4.6 1.6-4.6 3.6s2 3.6 4.6 3.6c1.4 0 2.6-.6 3.4-1.6.8 1 2 1.6 3.4 1.6 2.6 0 4.6-1.6 4.6-3.6s-2-3.6-4.6-3.6c-1.4 0-2.6.6-3.4 1.6-.8-1-2-1.6-3.4-1.6z" fill="#F472B6" '+K+'/><circle cx="12" cy="10" r="1.8" fill="#DB2777" '+K+'/><path d="M9.6 13.6l-2.4 6.4M14.4 13.6l2.4 6.4" stroke="#DB2777" stroke-width="2" stroke-linecap="round"/>');
      case 'treasure_map': return wrap('<path d="M3.4 5.4l5.4-1.6 6.4 2 5.4-2v14.4l-5.4 2-6.4-2-5.4 2z" fill="#E8D3A9" '+K+'/><path d="M8.8 3.8v14.4M15.2 5.8v14.4" stroke="#B08B5A" stroke-width="1.4" stroke-dasharray="2 2"/><path d="M11 12.4l2.6-2.6 1 2.8 2-1.4" fill="none" stroke="#B91C1C" stroke-width="1.8" stroke-linecap="round"/><circle cx="16.6" cy="14.4" r="1.4" fill="#B91C1C"/>');
      case 'silver_thread': return wrap('<circle cx="12" cy="12" r="3.4" fill="none" stroke="#94A3B8" stroke-width="2.2"/><path d="M12 8.6c3.4-1.6 6.4.4 6.4 3.4s-3 5-6.4 3.4" fill="none" stroke="#CBD5E1" stroke-width="2.2" stroke-linecap="round"/><path d="M5.6 17.6l4-4" stroke="#E2E8F0" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="1.2" fill="#F8FAFC"/>');
      case 'sugar_star': return wrap('<path d="M12 2.8l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.2l6-.8z" fill="#FFD166" '+K+'/><circle cx="12" cy="11.4" r="1.6" fill="#FFF7E0"/><path d="M6.6 20.4l1.6-1.6M17.4 20.4l-1.6-1.6" stroke="#F59E0B" stroke-width="1.8" stroke-linecap="round"/>');
      case 'nya_medal': return wrap('<circle cx="12" cy="10.4" r="6.2" fill="#A78BFA" '+K+'/><circle cx="12" cy="10.4" r="4.2" fill="#DDD6FE" '+K+'/><path d="M8.8 16.2l-1.6 5 2.8-1.4 2-3.6zM15.2 16.2l1.6 5-2.8-1.4-2-3.6z" fill="#7C3AED" '+K+'/><path d="M12 8.2c1.2 0 2.2 1 2.2 2.2 0 .8-.6 1.4-1 1.8h-2.4c-.4-.4-1-1-1-1.8 0-1.2 1-2.2 2.2-2.2z" fill="#5B21B6"/>');
      default: return wrap('<rect x="5" y="5" width="14" height="14" rx="3" fill="#94A3B8" '+K+'/>');
    }
  },

  itemName(t){
    const m = { apple:'사과', wood:'목재', hardwood:'단단한 목재', ore:'광석', stone:'돌', coconut:'코코넛', wheat:'밀', bread:'빵',
      blue:'청사진', gem:'보석', gold:'골드',
      fish:'물고기', golden_fish:'황금 물고기', jelly:'젤리', meat:'고기', shell:'조개', berry:'베리',
      orb_orange:'주황 오브', orb_red:'붉은 오브', orb_soul:'소울 오브', orb_white:'백색 오브',
      elixir:'영웅 엘릭서', scroll_wpn:'무기 두루마리', blueprint:'청사진', crystal_green:'에메랄드 수정',
      trait_stone:'특성석', hero_shard:'영웅 조각', boss_core:'보스 코어', stone_blue:'푸른 강화석', key_dungeon:'던전 열쇠',
      /* 6-2차 */
      wool:'양털 뭉치', honey:'벌꿀단지', plank:'목재 판자', brick:'벽돌', iron_ingot:'강철 괴',
      spore_cap:'발광 포자 캡', spore_jelly:'포자 젤리', mushroom_spore:'보라 포자',
      soul_orb:'영혼 구슬', ghost_cloth:'유령 천', rusty_scrap:'녹슨 쇠조각', rough_leather:'거친 가죽',
      goblin_badge:'고블린 훈장', rune_crystal:'강화 룬석', slime_core:'슬라임 핵',
      crown_jelly_core:'왕관 젤리 코어', ancient_gold_pile:'고대 금화',
      gem_ruby:'루비 원석', gem_sapphire:'사파이어 원석', gem_emerald:'에메랄드 원석', gem_pink:'핑크 원석',
      wild_herb:'들꽃 약초', rune_tablet:'룬 석판', pet_egg:'점박이 알', golden_key:'황금 열쇠', pine_resin:'송진',
      /* 9-3차 */
      log_palm:'야자 통나무', log_cherry:'벚꽃 원목', log_willow:'버드나무 원목', log_fossil:'화석 원목',
      log_flame:'화염 원목', log_frost:'서리 원목', log_star:'별빛 원목',
      ghost_moss:'유령 이끼', soul_shard:'영혼 파편', obsidian:'흑요석', sulfur:'유황',
      frost_crystal:'만년빙 서리 결정', abyss_crystal:'심연 결정',
      /* 9-10차 */
      catnip_candy:'캣닢 젤리 캔디', matatabi_churu:'마따따비 츄르', feather_bait:'고양이 깃털 낚시 미끼',
      sparkle_bell:'반짝이 방울', nyang_stamp:'냥이 우표',
      /* 9-13차: 보물상자 신규 아이템 */
      jelly_ribbon:'젤리 리본', treasure_map:'보물 지도 조각', silver_thread:'은빛 실패',
      sugar_star:'설탕 별사탕', nya_medal:'냥이 인장',
      /* 11차 배치 C: 다단계 가공 재료 */
      beam:'고급 각목', starlight_ply:'별빛 합판', alloy:'단련 합금', mythril:'신화 미스릴',
      vine_potion:'덩굴 지우는 물약', sun_lantern:'햇살 랜턴', gold_catnip:'황금 캣닢 비약',
      star_dust:'별빛 가루', hourglass:'냥이 모래시계' };
    if (NH_DATA.PET_EGG_BY_ID && NH_DATA.PET_EGG_BY_ID[t]) return NH_DATA.PET_EGG_BY_ID[t].name;
    return m[t] || t;
  },

  init(){
    const $ = id => this.q(id);
    this.el = {
      lvBadge: $('lvBadge'), lvNum: $('lvNum'), hpFill: $('hpFill'), hpText: $('hpText'),
      xpFill: $('xpFill'), gem: $('gemVal'), gold: $('goldVal'),
      zone: $('zoneChip'), bag: $('bagChip'), bagText: $('bagText'), bagRing: $('bagRing'),
      quest: $('questPill'), questText: $('questText'), questNum: $('questNum'),
      bossBar: $('bossBar'), bossName: $('bossName'), bossFill: $('bossFill'),
      zoneBanner: $('zoneBanner'), lvWarn: $('lvWarn'),
      bossTimer: $('bossTimer'), bossTimerText: $('bossTimerText'),
      sheet: $('sheet'), sheetBody: $('sheetBody'), sheetTitle: $('sheetTitle'),
      sheetGold: $('sheetGold'), sheetStone: $('sheetStone'), sheetWood: $('sheetWood'),
      sheetOre: $('sheetOre'), sheetGem: $('sheetGem'),
      modal: $('modal'), modalCard: $('modalCard'),
      joy: $('joy'), joyZone: $('joyZone'), knob: document.querySelector('.joy-knob'),
      dash: $('dashBtn'), dashArc: $('dashArc'), ult: $('ultBtn'), ultArc: $('ultArc'),
      atk: $('atkBtn'),
      auto: $('autoBtn'), autoState: $('autoState'),
      mute: $('muteBtn'), settings: $('settingsBtn'),
      hint: $('hint'), vignette: $('vignette'), arrows: $('arrows'),
      minimap: $('minimap'), cheat: $('cheat'), title: $('title'),
      toastWrap: $('toastWrap'), floaters: $('floaters'),
      bagFull: $('bagFullBanner'), hpBars: $('hpBars')
    };
    this.hpMap = new Map();
    this.hpPool = [];
    this.mmCtx = this.el.minimap ? this.el.minimap.getContext('2d') : null;
    this.bind();
    this.updateAll();
    if (NH.InvUI) NH.InvUI.init();
  },

  bind(){
    const $ = id => this.q(id);
    /* 조이스틱 */
    const zone = this.el.joyZone;
    const onDown = (e) => {
      if (NH.Input.locked || this.sheetOpen || this.modalOpen) return;
      if (NH.Tut && !NH.Tut.allows('move')){ NH.Tut.nudge('move'); return; }
      if (this.joyActive) return;
      this.joyActive = true;
      this.joyId = e.pointerId;
      const r = zone.getBoundingClientRect();
      this.joyCenter.x = e.clientX - r.left;
      this.joyCenter.y = e.clientY - r.top;
      this.el.joy.style.left = this.joyCenter.x + 'px';
      this.el.joy.style.top = this.joyCenter.y + 'px';
      this.el.joy.classList.remove('hidden');
      this.moveKnob(0, 0);
      try { zone.setPointerCapture(e.pointerId); } catch (err) {}
      NH.Audio.resume();
    };
    const onMove = (e) => {
      if (!this.joyActive || e.pointerId !== this.joyId) return;
      if (NH.Tut && !NH.Tut.allows('move')) return;
      const r = zone.getBoundingClientRect();
      let dx = e.clientX - r.left - this.joyCenter.x;
      let dy = e.clientY - r.top - this.joyCenter.y;
      const len = Math.hypot(dx, dy);
      const MAX = 90;
      if (len > MAX){ dx = dx / len * MAX; dy = dy / len * MAX; }
      this.moveKnob(dx, dy);
      const nx = dx / MAX, ny = dy / MAX;
      const l = Math.hypot(nx, ny);
      if (l < 0.12){ NH.Input.move.x = 0; NH.Input.move.y = 0; }
      else {
        NH.Input.move.x = nx * Math.min(1, (l - 0.12) / (1 - 0.12)) * (l > 0 ? 1 : 0) / l * l;
        NH.Input.move.y = ny;
        const k = Math.min(1, (l - 0.12) / 0.88);
        NH.Input.move.x = nx / l * k;
        NH.Input.move.y = ny / l * k;
      }
    };
    const onUp = (e) => {
      if (e.pointerId !== this.joyId) return;
      this.joyActive = false; this.joyId = null;
      NH.Input.move.x = 0; NH.Input.move.y = 0;
      this.el.joy.classList.add('hidden');
    };
    zone.addEventListener('pointerdown', onDown);
    zone.addEventListener('pointermove', onMove);
    zone.addEventListener('pointerup', onUp);
    zone.addEventListener('pointercancel', onUp);
    zone.addEventListener('pointerleave', onUp);

    /* 대시·궁극기 */
    this.el.dash.addEventListener('pointerdown', e => { e.preventDefault(); NH.Audio.resume(); if (NH.Tut && !NH.Tut.allows('dash')){ NH.Tut.nudge('dash'); return; } NH.Input.dash = true; });
    this.el.ult.addEventListener('pointerdown', e => { e.preventDefault(); NH.Audio.resume(); if (NH.Tut && !NH.Tut.allows('ult')){ NH.Tut.nudge('ult'); return; } NH.Input.ult = true; });
    /* 공격 (수동) — 탭/꾹 누르기 모두 무기를 휘두른다 */
    const atk = this.el.atk;
    if (atk){
      const atkDown = e => {
        e.preventDefault();
        NH.Audio.resume();
        if (NH.Tut && !NH.Tut.allows('attack')){ NH.Tut.nudge('attack'); return; }
        NH.Input.attackHeld = true;
        NH.Input.attackTap = true;
        try { atk.setPointerCapture(e.pointerId); } catch (err) {}
      };
      const atkUp = () => { NH.Input.attackHeld = false; };
      atk.addEventListener('pointerdown', atkDown);
      atk.addEventListener('pointerup', atkUp);
      atk.addEventListener('pointercancel', atkUp);
      atk.addEventListener('pointerleave', atkUp);
      atk.addEventListener('contextmenu', e => e.preventDefault());
    }
    /* 자동사냥 */
    this.el.auto.addEventListener('click', () => {
      if (NH.Tut && !NH.Tut.allows('auto')){ NH.Tut.nudge('auto'); return; }
      const s = NH.Progress.state;
      s.autoHunt = !s.autoHunt;
      NH.Input.autoHunt = s.autoHunt;
      this.el.auto.classList.toggle('on', s.autoHunt);
      this.el.auto.classList.toggle('off', !s.autoHunt);
      const as = this.q('autoState'); if (as) as.textContent = s.autoHunt ? 'ON' : 'OFF';
      NH.Audio.ui();
      NH.Progress.save();
    });
    /* 사운드 */
    this.el.mute.addEventListener('click', () => {
      if (NH.Tut && !NH.Tut.allows('settings')){ NH.Tut.nudge('settings'); return; }
      const s = NH.Progress.state;
      /* 10차: 첫 입력에서 오디오 잠금 해제 후 토글 */
      NH.Audio.resume();
      s.muted = !s.muted;
      NH.Audio.setMuted(s.muted);
      this.syncSound();
      if (!s.muted) NH.Audio.ui('select');
      NH.Util.vibrate(12);
      NH.Progress.flush('mute');
    });
    /* 설정 */
    this.el.settings.addEventListener('click', () => {
      if (NH.Tut && !NH.Tut.allows('settings')){ NH.Tut.nudge('settings'); return; }
      this.showSettings();
    });

    /* 가방 상세 */
    if (this.el.bag){ this.el.bag.style.pointerEvents = 'auto'; this.el.bag.addEventListener('click', () => this.showBag()); }
    if (this.el.bagFull){ this.el.bagFull.style.pointerEvents = 'auto'; this.el.bagFull.addEventListener('click', () => this.showBag()); }

    /* 하단 탭 */
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.panel;
        if (NH.Tut && !NH.Tut.allows('tabs')){ NH.Tut.nudge('tabs'); return; }
        if (p === 'weapons'){ this.openInventory('gear'); return; }
        if (this.sheetOpen && this.panel === p) this.closeSheet();
        else this.openSheet(p);
      });
    });
    $('sheetClose').addEventListener('click', () => this.closeSheet());
    /* 9-11차: 시트 배경 탭으로 닫기 */
    const sb = document.getElementById('sheetBack');
    if (sb){ sb.style.pointerEvents = 'auto'; sb.addEventListener('click', () => { NH.Audio.ui(); this.closeSheet(); }); }
    const im = document.getElementById('invModal');
    if (im){ im.addEventListener('click', (e) => { if (e.target === im && NH.InvUI && NH.InvUI.close) NH.InvUI.close(); }); }

    /* 시트 내부 위임 */
    this.el.sheetBody.addEventListener('click', (e) => this.onSheetClick(e));
    const lp = this.bindLongPress(this.el.sheetBody);
    /* 모달 */
    this.el.modal.addEventListener('click', (e) => {
      if (e.target === this.el.modal) this.closeModal();
    });
    this.el.modalCard.addEventListener('click', (e) => this.onModalClick(e));
    const mc = $('modalClose');
    if (mc) mc.addEventListener('click', () => this.closeModal());
    /* 미니맵 → [지도] 버튼으로 전체 지도 */
    const mm = $('minimapWrap');
    if (mm){
      mm.style.pointerEvents = 'auto';
      mm.addEventListener('click', (e) => { e.preventDefault(); this.toggleWorldMap(); });
    }
    const mb = $('mapBtn');
    if (mb){
      mb.style.pointerEvents = 'auto';
      mb.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); NH.Audio.ui(); this.toggleWorldMap(); });
    }
    const wmClose = $('worldMapClose');
    if (wmClose) wmClose.addEventListener('click', () => this.closeWorldMap());
    /* 9-8차: 빠른 귀환 포탈 (탭 = 마을 광장, 1.5초 시전) */
    const pb = $('portalBtn');
    if (pb){
      pb.style.pointerEvents = 'auto';
      pb.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        NH.Audio.resume();
        if (NH.Tut && !NH.Tut.allows('portal')){ NH.Tut.nudge('portal'); return; }
        if (NH.Portal) NH.Portal.start('village');
      });
    }

    /* 레벨 배지: 1탭=스탯, 5연속=치트 */
    this.el.lvBadge.addEventListener('click', () => {
      this.tapCount++;
      clearTimeout(this.tapTimer);
      if (this.tapCount >= 5){
        this.tapCount = 0;
        this.toggleCheat();
        return;
      }
      this.tapTimer = setTimeout(() => {
        if (this.tapCount === 1) this.showProfile();
        this.tapCount = 0;
      }, 420);
    });
    /* 치트 */
    $('cheatClose').addEventListener('click', () => this.toggleCheat(false));
    this.el.cheat.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cheat]');
      if (!b) return;
      this.runCheat(b.dataset.cheat, b);
    });
    /* 시작 */
    $('startBtn').addEventListener('click', () => NH.Game.startAdventure());
    $('resetBtn').addEventListener('click', () => NH.Game.askNewGame());
    /* 키보드 */
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'f9'){ e.preventDefault(); this.toggleCheat(); return; }
      if (NH.Input.locked) return;
      const tut = (name) => (NH.Tut && !NH.Tut.allows(name)) ? (NH.Tut.nudge(name), true) : false;
      if (k === 'w' || k === 'arrowup'){ if (tut('move')) return; NH.Input.move.y = -1; NH.Input.keys = true; }
      else if (k === 's' || k === 'arrowdown'){ if (tut('move')) return; NH.Input.move.y = 1; NH.Input.keys = true; }
      else if (k === 'a' || k === 'arrowleft'){ if (tut('move')) return; NH.Input.move.x = -1; NH.Input.keys = true; }
      else if (k === 'd' || k === 'arrowright'){ if (tut('move')) return; NH.Input.move.x = 1; NH.Input.keys = true; }
      else if (k === ' ' || k === 'shift'){ if (tut('dash')) return; NH.Input.dash = true; }
      else if (k === 'q'){ if (tut('ult')) return; NH.Input.ult = true; }
      else if (k === 'j'){ if (tut('attack')) return; NH.Input.attackHeld = true; NH.Input.attackTap = true; }
      else if (k === 'f'){ if (tut('auto')) return; this.el.auto.click(); }
      else if (k === 'escape'){ if (this.modalOpen) this.closeModal(); else this.closeSheet(); }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'j') NH.Input.attackHeld = false;
      if (k === 'w' || k === 'arrowup' || k === 's' || k === 'arrowdown' || k === 'a' || k === 'arrowleft' || k === 'd' || k === 'arrowright'){
        if (!NH.Input.pressed) NH.Input.move.x = 0, NH.Input.move.y = 0;
      }
    });
    document.addEventListener('pointerdown', (e) => {
      const b = e.target.closest ? e.target.closest('button[disabled]') : null;
      if (b) this.whyDisabled(b);
    }, true);
    window.addEventListener('resize', () => { NH.World.resize(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) NH.Progress.save(); });
  },

  bindLongPress(container){
    let timer = null, act = null, el = null;
    const start = (e) => {
      const b = e.target.closest('[data-act="stat"]');
      if (!b) return;
      el = b; act = b.dataset;
      timer = setTimeout(() => {
        const id = el.dataset.id;
        let n = 0;
        const rep = setInterval(() => {
          const before = NH.Progress.state.stats[id];
          NH.Progress.buyStat(id, 1);
          if (NH.Progress.state.stats[id] === before) { clearInterval(rep); }
          n++;
          if (n > 120) clearInterval(rep);
          this.renderPanel();
        }, 110);
        el._rep = rep;
      }, 380);
    };
    const end = () => {
      clearTimeout(timer);
      if (el && el._rep){ clearInterval(el._rep); el._rep = null; }
    };
    container.addEventListener('pointerdown', start);
    container.addEventListener('pointerup', end);
    container.addEventListener('pointercancel', end);
    container.addEventListener('pointerleave', end);
    return true;
  },

  moveKnob(dx, dy){
    this.el.knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  },

  /* ================= HUD ================= */
  updateAll(){
    this.updateBars();
    this.updateWallet();
    this.updateBag();
    this.updateQuest();
    this.updateNavDots();
    this.updateBossTimer();
    if (this.sheetOpen) this.renderPanel();
    if (NH.InvUI && NH.InvUI.open) NH.InvUI.render();
  },

  updateBars(){
    const s = NH.Progress.state, h = NH.Hero;
    const maxHp = Math.max(1, NH.Progress.maxHp());
    if (h.maxHp !== maxHp){ h.maxHp = maxHp; h.hp = Math.min(h.hp, maxHp); }
    const hpR = NH.Util.clamp(h.hp / maxHp, 0, 1);
    this.el.hpFill.style.transform = 'scaleX(' + hpR.toFixed(3) + ')';
    /* #13(IMG0872): 23/22 역전 버그 — 표시값을 최대체력으로 클램프 */
    const nowTxt = NH.Util.fmt(Math.min(Math.ceil(h.hp), maxHp));
    const maxTxt = NH.Util.fmt(maxHp);
    if (this.el.hpText){
      const stamp = nowTxt + '|' + maxTxt;
      if (this._hpStamp !== stamp){
        this._hpStamp = stamp;
        this.el.hpText.innerHTML = '<b>' + nowTxt + '</b><i>/</i><b>' + maxTxt + '</b>';
      }
    }
    const req = NH_DATA.CURVE.xpReq(s.level);
    const xpR = NH.Util.clamp(s.xp / req, 0, 1);
    this.el.xpFill.style.transform = 'scaleX(' + xpR.toFixed(3) + ')';
    this.el.lvNum.textContent = s.level;
    this.el.lvNum.style.fontSize = String(s.level).length > 2 ? '14px' : '19px';
    /* 비네팅 */
    const low = hpR < 0.3 && !h.dead;
    this.el.vignette.classList.toggle('on', low);
    /* 대시/궁극기 게이지 */
    const cd = NH.Progress.dashCooldown();
    const k = NH.Util.clamp(1 - h.dashCd / cd, 0, 1);
    this.el.dashArc.style.strokeDashoffset = String(276 * (1 - k));
    this.el.dash.classList.toggle('cool', k < 1);
    this.el.dash.style.setProperty('--cd', String(1 - k));
    const dnum = this.q('dashCd');
    if (dnum) dnum.textContent = k < 1 ? Math.max(0, h.dashCd).toFixed(1) : '';
    const uk = NH.Util.clamp(h.ultCharge / 100, 0, 1);
    this.el.ultArc.style.strokeDashoffset = String(276 * (1 - uk));
    this.el.ult.classList.toggle('ready', uk >= 1);
    this.el.ult.style.setProperty('--cd', String(1 - uk));
    this.el.ult.style.setProperty('--chg', String(uk));
    const unum = this.q('ultCd');
    if (unum) unum.textContent = (uk <= 0.02 || uk >= 1) ? '' : Math.round(uk * 100) + '%';
    /* 공격 버튼 쿨타임 */
    const atk = this.el.atk;
    if (atk){
      const acd = NH.Hero.atkCd || 0, amx = NH.Hero.atkCdMax || 0.3;
      const ak = amx > 0 ? NH.Util.clamp(1 - acd / amx, 0, 1) : 1;
      atk.style.setProperty('--cd', String(1 - ak));
      atk.classList.toggle('cool', ak < 0.99);
    }
    /* 보스 바 */
    if (NH.Enemies.boss && NH.Enemies.boss.alive){
      const b = NH.Enemies.boss;
      this.el.bossBar.classList.remove('hidden');
      this.el.bossName.textContent = (b.lv ? 'Lv.' + b.lv + ' ' : '') + (b.name || b.def.name);
      this.el.bossFill.style.transform = 'scaleX(' + NH.Util.clamp(b.hp / b.maxHp, 0, 1).toFixed(3) + ')';
    } else {
      this.el.bossBar.classList.add('hidden');
    }
  },

  updateWallet(){
    const s = NH.Progress.state;
    this.el.gem.textContent = NH.Util.fmt(s.gems);
    this.el.gold.textContent = NH.Util.fmt(s.gold);
    if (this.el.sheetGold){
      this.el.sheetGold.textContent = NH.Util.fmt(s.gold);
      this.el.sheetStone.textContent = NH.Util.fmt(s.blue);
      this.el.sheetWood.textContent = NH.Util.fmt(s.wood);
      this.el.sheetOre.textContent = NH.Util.fmt(s.ore);
      this.el.sheetGem.textContent = NH.Util.fmt(s.gems);
    }
  },

  updateZone(){
    if (!this.el.zone || !NH.Hero) return;
    if (NH.Dungeon && NH.Dungeon.active){
      const t = '던전 · 심연의 회랑';
      if (this.el.zone.textContent !== t) this.el.zone.textContent = t;
      this.el.zone.classList.remove('locked');
      this.el.zone.classList.add('dungeon');
      return;
    }
    this.el.zone.classList.remove('dungeon');
    /* 9-2차: 6구역 + 마을 + 무인도 — 구역 경계를 넘으면 즉시 갱신 */
    const id = NH.World.zoneAt(NH.Hero.pos.x, NH.Hero.pos.z);
    const lab = NH.World.zoneLabel(id);
    const st = NH.Progress.state;
    /* 9-5차: 구역 칩에 적정 레벨을 함께 표시 */
    let text = lab.text;
    let warn = '';
    if (id > 0){
      const zi = NH_DATA.ZONES[id - 1];
      text = zi.short + ' · Lv.' + zi.lv[0] + (id === 6 ? '~50+' : '~' + zi.lv[1]);
      const bal = NH_DATA.balance(st.level, zi.lv[0]);
      if (st.level < zi.lv[0]){
        const pen = Math.round((1 - bal.dmg) * 100);
        warn = '⚠ 권장 Lv.' + zi.lv[0] + '~' + zi.lv[1] + (pen > 0 ? ' · 피해 -' + pen + '%' : '');
      } else if (st.level > zi.lv[1]){
        warn = '아래 구역 · 보상 -' + Math.round((1 - bal.xp) * 100) + '%';
      }
    }
    if (this.el.zone.textContent !== text) this.el.zone.textContent = text;
    if (this.el.lvWarn){
      if (warn){
        if (this.el.lvWarn.textContent !== warn) this.el.lvWarn.textContent = warn;
        this.el.lvWarn.classList.remove('hidden');
      } else {
        this.el.lvWarn.classList.add('hidden');
      }
    }
    this.el.zone.classList.toggle('locked', id > 0 && st.zoneMax < id);
  },

  /* 9-5차: 구역 진입 안내 배너 (적정 레벨 + 레벨 차이 경고) */
  showZoneBanner(id){
    const el = this.el.zoneBanner;
    if (!el) return;
    const st = NH.Progress.state;
    if (id > 0){
      const zi = NH_DATA.ZONES[id - 1];
      const bal = NH_DATA.balance(st.level, zi.lv[0]);
      const band = 'Lv.' + zi.lv[0] + '~' + zi.lv[1] + (id === 6 ? '+' : '');
      let tag, cls;
      if (st.level < zi.lv[0]){
        const pen = Math.round((1 - bal.dmg) * 100);
        tag = '내 Lv.' + st.level + ' · 권장보다 ' + (zi.lv[0] - st.level) + ' 낮음' + (pen > 0 ? ' — 피해 -' + pen + '%' : ' — 곷 더 올려보세요');
        cls = (zi.lv[0] - st.level >= 6) ? 'danger' : 'warn';
      } else if (st.level > zi.lv[1]){
        tag = '내 Lv.' + st.level + ' · 아래 구역 — 보상 -' + Math.round((1 - bal.xp) * 100) + '%';
        cls = 'easy';
      } else {
        tag = '내 Lv.' + st.level + ' · 적정 구역 (효율 +12%)';
        cls = 'ok';
      }
      el.innerHTML = '<div class="zb-top"><b>' + zi.short + '</b><span>' + zi.name + '</span></div>' +
        '<div class="zb-band">적정 ' + band + '</div>' +
        '<div class="zb-tag">' + tag + '</div>';
      el.className = 'zone-banner ' + cls;
    } else {
      const nm = id === 0 ? '냥이 마을' : id === -2 ? '무인도 · 보물섬' : '마을 외곽 들판';
      el.innerHTML = '<div class="zb-top"><b>' + nm + '</b></div>';
      el.className = 'zone-banner safe';
    }
    el.classList.remove('hidden');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this._zbT);
    this._zbT = setTimeout(() => { el.classList.remove('show'); }, 2600);
  },

  updateBag(){
    const cap = NH.Progress.bagCap();
    const n = NH.Loot.bag.length;
    const full = n >= cap;
    this.el.bagText.textContent = n + ' / ' + cap;
    const r = cap ? n / cap : 0;
    this.el.bagRing.style.strokeDashoffset = String(94.2 * (1 - r));
    this.el.bag.classList.toggle('full', full);
    /* 11차 C: 평소 가방 알약 숨김 — 80% 이상 찼을 때만 경고로 노출 */
    this.el.bag.classList.toggle('warn80', r >= 0.8);
    /* 9-13차: 85% 이상 골드/코랄 경고 톤만 (중앙 팝업 없음) */
    if (NH.P913 && NH.P913.decorateBag) NH.P913.decorateBag();
    if (this.el.bagFull) {
      this.el.bagFull.classList.toggle('hidden', !full);
      if (full) this.el.bagFull.querySelector('span:last-of-type').textContent = '임시 적재로 보내요 (15초) · 마을에서 비우세요';
    }
  },

  bumpBag(){
    const el = this.el.bag;
    if (!el) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  },

  /* ================= 대장간 무기 제작 ================= */
  forgeCraft(){
    const s = NH.Progress.state;
    const COST = { blue: 25, gold: 360 };
    if (s.blue < COST.blue || s.gold < COST.gold){
      NH.Audio.error();
      this.toast('청사진(강화석) ' + COST.blue + ' · 골드 ' + COST.gold + ' 필요', 'warn');
      return;
    }
    s.blue -= COST.blue;
    s.gold -= COST.gold;
    const fam = NH.Util.weighted(NH_DATA.WEAPON.FAMILIES.map(f => ({ id: f.id, w: 1 }))).id;
    const w = NH.Progress.addWeapon(fam, 'RARE', true);
    NH.Hero.refreshWeapons(true);
    NH.Audio.fanfare('forge');
    NH.FX.beam(new THREE.Vector3(NH.Hero.pos.x, (NH.Hero.pos.y || 0) + 0.1, NH.Hero.pos.z), '#FFD166', { height: 8, life: 0.7, r0: 0.4, r1: 1.6 });
    this.toast('🗡️ 대장간 제작 완료: ' + NH_DATA.WEAPON.displayName(w), 'gold');
    this.updateAll();
    NH.Progress.save();
    this.showForge();
  },

  showForge(){
    const s = NH.Progress.state;
    const WP = NH_DATA.WEAPON;
    const eq = s.equipped.map(uid => NH.Progress.weaponByUid(uid)).filter(Boolean);
    const best = eq.slice().sort((a, b) => NH.Progress.weaponDps(b) - NH.Progress.weaponDps(a))[0];
    const cost = best ? WP.upgradeCost(best) : null;
    let html = '<h2>대장간</h2><p>청사진으로 무기를 제작하고, 장착 무기를 벼려 강화하세요.</p>';
    html += '<div class="forge-row"><div class="forge-ico"><svg viewBox="0 0 24 24"><path d="M4 20l7-7 2.4 2.4-7 7z" fill="#C8A06A" stroke="#090d16" stroke-width="2" stroke-linejoin="round"/><path d="M12.5 3.2l8.3 8.3-3 3-8.3-8.3z" fill="#94A3B8" stroke="#090d16" stroke-width="2" stroke-linejoin="round"/></svg></div>' +
      '<div class="forge-info"><b>청사진 무기 제작</b><small>청사진(강화석) ' + 25 + ' · 골드 ' + NH.Util.fmt(360) + ' → RARE 등급 무기 1개</small></div>' +
      '<button class="big-btn alt" data-act="forgeCraft" style="width:96px;margin:0;height:38px;font-size:11px">제작</button></div>';
    if (best){
      html += '<div class="forge-row"><div class="forge-ico"><svg viewBox="0 0 24 24"><path d="M12 2.8l2.4 6.2 6.6.5-5 4.2 1.6 6.5L12 16.6 6.4 20.2l1.6-6.5-5-4.2 6.6-.5z" fill="#FDE047" stroke="#090d16" stroke-width="2" stroke-linejoin="round"/></svg></div>' +
        '<div class="forge-info"><b>' + WP.displayName(best) + ' Lv.' + best.level + '</b><small>강화 비용 · 골드 ' + NH.Util.fmt(cost.gold) + ' · 청사진 ' + cost.blue + '</small></div>' +
        '<button class="big-btn" data-act="forgeUpgrade" style="width:96px;margin:0;height:38px;font-size:11px">강화</button></div>';
    }
    html += '<div class="note" style="margin-top:8px">청사진은 몬스터·상자에서 드롭되며, 납품 정산으로도 모입니다.</div>';
    /* ---------- 채집 도구 강화 (Lv.1~10) ---------- */
    html += '<div class="sec-title">채집 도구 강화</div>';
    const toolDefs = [
      ['axe', '도끼', '나무·사과·소나무·야자 베기'],
      ['pickaxe', '곡괭이', '바위·광석 캐기'],
      ['scythe', '낫', '밀밭 수확']
    ];
    for (const td of toolDefs){
      const id = td[0], nm = td[1], desc = td[2];
      const lv = NH.Progress.toolLevel(id);
      const c = NH.Progress.toolCost(id);
      const maxed = lv >= 10;
      const can = !maxed && s.gold >= c.gold && (!c.stone || (s.stone || 0) >= c.stone) && (!c.wheat || (s.wheat || 0) >= c.wheat);
      html += '<div class="forge-row"><div class="forge-ico">' + this.itemIcon(id === 'axe' ? 'wood' : id === 'pickaxe' ? 'ore' : 'wheat') + '</div>' +
        '<div class="forge-info"><b>' + nm + ' <span class="now">Lv.' + lv + '</span></b><small>' + desc + ' · 속도 ×' + NH.Progress.toolGatherMul(id).toFixed(2) + ' · 보너스 ' + Math.round(NH.Progress.toolBonus(id) * 100) + '%</small></div>' +
        '<button class="big-btn ' + (can ? 'alt' : '') + '" data-act="toolup" data-v="' + id + '" ' + (can ? '' : 'disabled') + ' style="width:96px;margin:0;height:38px;font-size:11px">' +
        (maxed ? 'MAX' : '강화 ' + NH.Util.fmt(c.gold)) + '</button></div>';
    }
    this.openModal(html, '대장간');
  },

  /* ================= 오브 변환기 ================= */
  showConverter(){
    this._modalSource = 'converter';
    const recipes = NH.Town.recipes;
    let html = '<h2>오브 변환기</h2><p>가방 속 오브와 열매를 상위 아이템으로 변환합니다.</p>';
    for (const r of recipes){
      const can = NH.Town.canConvert(r);
      const lacks = [];
      const from = r.from.map(f => {
        const nm = f[0] === 'orb_orange' ? '주황 오브' : f[0] === 'orb_red' ? '붉은 오브' : f[0] === 'orb_soul' ? '소울 오브' : f[0] === 'berry' ? '베리' : f[0] === 'shell' ? '조개' : f[0];
        const have = NH.Town.countBag(f[0]);
        if (have < f[1]) lacks.push(nm + ' ' + have + '/' + f[1] + ' 부족');
        return '<span class="' + (have >= f[1] ? 'ok' : 'no') + '">' + nm + ' ' + have + '/' + f[1] + '</span>';
      }).join('');
      html += '<div class="conv-row"><div class="conv-dot" style="background:' + r.icon + '"></div>' +
        '<div class="conv-info"><b>' + r.name + '</b><small>' + r.desc + '</small><div class="conv-cost">' + from + '</div>' +
        (can ? '' : '<small style="color:#9F1239">' + lacks.join(' · ') + '</small>') + '</div>' +
        '<button class="big-btn ' + (can ? 'alt' : '') + '" data-act="convert" data-v="' + r.id + '" ' + (can ? '' : 'disabled') + ' style="width:74px;margin:0;height:38px;font-size:11px">변환</button></div>';
    }
    html += '<button class="big-btn" data-act="openConverter" style="margin-top:6px">새로고침</button>';
    this.openModal(html, '오브 변환기');
  },
  reopenConverter(){ if (this.modalOpen) this.showConverter(); },

  /* ============================================================
   * 9-9차: 상호작용 발판 → 모달/시트 분기
   * ============================================================ */
  openHub(action){
    NH.Audio.resume();
    NH.Audio.ui();
    if (action === 'forge'){ NH.Audio.buy(); this.showForge(); return; }
    if (action === 'merchant'){ NH.Audio.buy(); this.showMerchant('sell'); return; }
    if (action === 'build'){ this.openSheet('build'); return; }
    if (action === 'pets'){ if (NH.Pets) NH.Pets.openHatch(true); return; }
    if (action === 'train'){ this.showTraining(); return; }
    if (action === 'bounty'){ this.showBounty(); return; }
    if (action === 'potion'){ this.showPotion(); return; }
    if (action === 'salon'){ if (NH.P935) NH.P935.openSalon(); return; }
  },

  /* ---------- 훈련장 · 강화 ---------- */
  showTraining(){
    const s = NH.Progress.state;
    const P = NH.Progress;
    const cp = P.cp ? P.cp() : 0;
    const ic = (k, n) => (NH.Icons && NH.Icons.hud) ? NH.Icons.hud(k, n || 16) : '';
    const row = (icon, name, val, unit) => '<div class="tr-row"><span class="tr-ico">' + ic(icon) + '</span><b>' + name + '</b><em>' + val + (unit || '') + '</em></div>';
    let html = '<h2>훈련장 · 강화</h2><p>허수아비 겐 연습대가 서 있다 · 오늘의 전투력을 점검하고 바로 강화하세요</p>';
    html += '<div class="tr-card">' +
      row('atk', '공격력', NH.Util.fmt(Math.round(P.attackPower ? P.attackPower() : 0))) +
      row('heal', '최대 체력', NH.Util.fmt(Math.round(P.maxHp ? P.maxHp() : 0))) +
      row('crit', '치명타', Math.round((P.critChance ? P.critChance() : 0) * 100) + '%') +
      row('move', '이동 속도', Math.round((P.moveSpeedMul ? P.moveSpeedMul() : 1) * 100) + '%') +
      row('traits', '전투력', NH.Util.fmt(cp)) +
      '</div>';
    html += '<div class="tr-links">' +
      '<button class="tr-link" data-act="hubLink" data-v="stats"><span>' + ic('stats', 20) + '</span><b>능력치 강화</b><small>골드로 공·체·속도</small></button>' +
      '<button class="tr-link" data-act="hubLink" data-v="traits"><span>' + ic('traits', 20) + '</span><b>특성</b><small>특성 포인트 투자</small></button>' +
      '<button class="tr-link" data-act="hubLink" data-v="forge"><span>' + ic('forge', 20) + '</span><b>장비 강화</b><small>대장간에서 무기 강화</small></button>' +
      '<button class="tr-link" data-act="hubLink" data-v="pets"><span>' + ic('pets', 20) + '</span><b>동료 정비</b><small>펫 교체·부화</small></button>' +
      '</div>';
    html += '<div class="note">발밑의 초록 원(마을)에서는 초당 10%씩 체력이 차오르고, 길목의 회복 패드를 밟으면 즉시 22%가 찹니다.</div>' +
      '<button class="big-btn alt" data-act="closeModal" style="margin-top:8px">닫기</button>';
    this.openModal(html, '훈련장 · 강화');
  },

  /* ---------- 현상수배 게시판 ---------- */
  showBounty(){
    const s = NH.Progress.state;
    const pl = s.level;
    let html = '<h2>현상수배 게시판</h2><p>구역별 두목의 현상금 · 해금한 구역의 보상이 열립니다</p>';
    for (const zi of NH_DATA.ZONES){
      const b = NH_DATA.BOSSES[zi.id];
      if (!b) continue;
      const unlocked = (s.zoneMax || 1) >= zi.id;
      const killed = s.bossKills[zi.id] || 0;
      const ready = !unlocked ? false : NH.Progress.bossReady(zi.id);
      const remain = NH.Progress.bossRemain(zi.id);
      const state = !unlocked ? '비해금' : (killed === 0 ? '미처치' : (ready ? '재도전 가능' : '대기 ' + NH.Util.fmtTime(remain)));
      const col = !unlocked ? '#8b96c4' : (killed && !ready ? '#FFA24C' : '#7DE3A0');
      html += '<div class="bounty-row" style="--c:' + (zi.gateColor || zi.color) + '">' +
        '<span class="bt-lv">Lv.' + b.lv + '</span>' +
        '<div class="bt-mid"><b>' + b.name + '</b><small>' + zi.short + ' · ' + b.title + ' · 처치 ' + killed + '회</small></div>' +
        '<em class="bt-state" style="color:' + col + '">' + state + '</em>' +
        '</div>';
    }
    html += '<div class="note">보스는 해당 구역 제단 근처(반경 15m)에 가면 등장합니다. 내 레벨 ' + pl + ' · 권장 레벨보다 3 이상 높으면 받는 피해가 커집니다.</div>' +
      '<button class="big-btn" data-act="hubMap" style="margin-top:6px">지도에서 보기</button>' +
      '<button class="big-btn alt" data-act="closeModal" style="margin-top:6px">닫기</button>';
    this.openModal(html, '현상수배 게시판');
  },

  /* ---------- 물약 공방 ---------- */
  POTIONS: [
    { id: 'p_full', name: '회복 물약', icon: 'potion', color: '#FF8FB1', desc: '들꽃 약초 2 + 베리 2 → 지금 바로 HP 를 가득 채운다', from: [['wild_herb', 2], ['berry', 2]], heal: 1 },
    { id: 'p_elixir', name: '영웅 엘릭서', icon: 'potion', color: '#F59E0B', desc: '베리 3 + 조개 2 → 영웅 엘릭서 1개 (판매 60 G)', from: [['berry', 3], ['shell', 2]], give: 'elixir' },
    { id: 'p_bread', name: '허니브레드', icon: 'bread', color: '#E09F3E', desc: '벌꿀 1 + 밀 4 → 빵 2개 (납품 골드)', from: [['honey', 1], ['wheat', 4]], give: 'bread', n: 2 },
    { id: 'p_elixir2', name: '든든한 엘릭서', icon: 'potion', color: '#7CFFB2', desc: '들꽃 약초 3 + 버섯 포자 2 → 영웅 엘릭서 1개', from: [['wild_herb', 3], ['mushroom_spore', 2]], give: 'elixir' }
  ],
  potionHave(k){ return NH.Progress.matCount(k) + (NH.Town ? NH.Town.countBag(k) : 0); },
  showPotion(){
    let html = '<h2>물약 공방</h2><p>가마솥이 보글보글 · 약초와 열매로 회복·판매용 물약을 만듭니다</p>';
    for (const p of this.POTIONS){
      const cost = p.from.map(f => {
        const have = this.potionHave(f[0]);
        return '<span class="' + (have >= f[1] ? 'ok' : 'no') + '">' + this.itemName(f[0]) + ' ' + have + '/' + f[1] + '</span>';
      }).join('');
      const can = p.from.every(f => this.potionHave(f[0]) >= f[1]);
      html += '<div class="potion-row" style="--pc:' + p.color + '">' +
        '<span class="pt-ico">' + ((NH.Icons && NH.Icons.hud) ? NH.Icons.hud(p.icon, 18) : '') + '</span>' +
        '<div class="pt-mid"><b>' + p.name + '</b><small>' + p.desc + '</small><div class="pt-cost">' + cost + '</div></div>' +
        '<button class="big-btn ' + (can ? 'alt' : '') + '" data-act="potionBrew" data-v="' + p.id + '"' + (can ? '' : ' disabled') + ' style="width:74px;margin:0;height:38px;font-size:11px">만들기</button></div>';
    }
    html += '<div class="note">현재 HP ' + Math.round(NH.Hero.hp) + ' / ' + Math.round(NH.Hero.maxHp) + ' · 회복 물약은 바로 마셔서 체력을 채웁니다.</div>' +
      '<button class="big-btn alt" data-act="closeModal" style="margin-top:6px">닫기</button>';
    this.openModal(html, '물약 공방');
  },
  potionBrew(id){
    const p = this.POTIONS.find(x => x.id === id);
    if (!p) return;
    if (!p.from.every(f => this.potionHave(f[0]) >= f[1])){ NH.Audio.error(); this.toast('재료가 부족합니다', 'warn'); return; }
    for (const f of p.from){
      let need = f[1];
      const inStore = Math.min(need, NH.Progress.matCount(f[0]));
      if (inStore > 0){ NH.Progress.takeMat(f[0], inStore); need -= inStore; }
      if (need > 0){
        const bag = NH.Loot.bag;
        for (let i = bag.length - 1; i >= 0 && need > 0; i--){
          if (bag[i].type === f[0]){ bag.splice(i, 1); need--; }
        }
      }
    }
    if (p.heal){
      const before = NH.Hero.hp;
      NH.Hero.hp = NH.Hero.maxHp;
      NH.FX.ring(NH.Hero.pos.clone(), '#FF8FB1', { to: 3.4, life: 0.6, from: 0.3 });
      NH.FX.spawnSparks(NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#BFF7D8', 18, { speed: 1.6, up: 3.2, life: 0.7, gravity: -1.2 });
      this.toast('회복 물약 · HP +' + Math.round(NH.Hero.maxHp - before), 'good');
      NH.Audio.heal();
    } else {
      const n = p.n || 1;
      if (p.give === 'bread'){ NH.Progress.addResource('bread', n); }
      else { for (let i = 0; i < n; i++) NH.Loot.bag.push({ type: p.give, value: 1, bag: 'elixir' }); }
      NH.Audio.buy();
      this.toast(this.itemName(p.give) + ' ×' + n + ' 완성!', 'good');
    }
    const hut = NH.World.potionHut;
    if (hut){
      const gy = NH.World.getGroundHeight(hut.position.x, hut.position.z);
      NH.FX.ring(new THREE.Vector3(hut.position.x, gy + 0.7, hut.position.z), p.color, { to: 2.4, life: 0.5, from: 0.2 });
      NH.FX.spawnSparks(new THREE.Vector3(hut.position.x, gy + 1.1, hut.position.z), p.color, 10, { speed: 1.8, up: 2.6, life: 0.5 });
    }
    this.updateBag(); this.updateWallet(); this.updateAll();
    NH.Progress.save();
    this.showPotion();
  },

  /* 버프 종류 → SVG 아이콘 키 */
  buffIcon(kind){
    return kind === 'atk' ? 'atk' : kind === 'move' ? 'move' : kind === 'crit' ? 'crit' : kind === 'drop' ? 'drop' : 'atk';
  },

  /* ---------- HUD 버프 배지 ---------- */
  updateBuffBadges(){
    const bar = this.q('buffBar');
    if (!bar) return;
    const W = NH.World;
    const list = (W && W.activeBuffs) ? W.activeBuffs() : [];
    if (!list.length){
      if (bar.childElementCount){ bar.innerHTML = ''; bar.classList.add('hidden'); }
      this._buffKey = '';
      return;
    }
    bar.classList.remove('hidden');
    const key = list.map(b => b.kind).join(',') + '|' + list.length;
    if (this._buffKey !== key){
      this._buffKey = key;
      bar.innerHTML = list.map(b =>
        '<div class="buff-badge" data-k="' + b.kind + '" style="--bc:' + b.color + '">' +
        '<span class="bb-ico">' + (NH.Icons && NH.Icons.hud ? NH.Icons.hud(this.buffIcon(b.kind), 14) : '') + '</span>' +
        '<span class="bb-body"><b class="bb-t">' + b.t.toFixed(0) + 's</b><i class="bb-track"><i class="bb-fill"></i></i></span>' +
        '</div>').join('');
    }
    for (const b of list){
      const el = bar.querySelector('.buff-badge[data-k="' + b.kind + '"]');
      if (!el) continue;
      const tt = el.querySelector('.bb-t');
      if (tt) tt.textContent = Math.ceil(b.t) + 's';
      const f = el.querySelector('.bb-fill');
      if (f) f.style.width = Math.max(0, Math.min(100, (b.t / Math.max(1, b.max)) * 100)) + '%';
    }
  },

  /* ================= 6-2차: 상인 — 재료 판매 / 자원 교환 ================= */
  showMerchant(tab){
    this._modalSource = 'merchant';
    tab = tab || this.merchTab || 'sell';
    this.merchTab = tab;
    const P = NH.Progress;
    const S = P.state;
    let html = '<h2>상점 · 교환소</h2><p>판매 · 교환 · 구매 · 조합·승급을 한 곳에서 처리합니다.</p>';
    html += '<div class="bag-tabs">' +
      '<button class="bag-tab' + (tab === 'sell' ? ' on' : '') + '" data-act="merchTab" data-v="sell">판매</button>' +
      '<button class="bag-tab' + (tab === 'ex' ? ' on' : '') + '" data-act="merchTab" data-v="ex">교환</button>' +
      '<button class="bag-tab' + (tab === 'buy' ? ' on' : '') + '" data-act="merchTab" data-v="buy">구매</button>' +
      '<button class="bag-tab' + (tab === 'craft' ? ' on' : '') + '" data-act="merchTab" data-v="craft">조합·승급</button>' +
      '</div>';
    if (tab === 'sell'){
      /* 가방 속 아이템 + 무한 적재 재료 */
      const bagCount = {};
      const bagOrder = [];
      for (const it of NH.Loot.bag){
        if (bagCount[it.type] == null){ bagCount[it.type] = 0; bagOrder.push(it.type); }
        bagCount[it.type]++;
      }
      let rows = '';
      for (const t of bagOrder){
        const price = NH.Town.sellPrice(t);
        rows += '<div class="row"><div class="ico">' + this.itemIcon(t) + '</div><div class="mid"><b>' + this.itemName(t) + ' ×' + bagCount[t] + '</b>' +
          '<small>가방 · 개당 ' + NH.Util.fmt(price) + ' 골드</small></div>' +
          '<button class="buy can" data-act="sell" data-v="' + t + '" data-n="one">1개</button>' +
          '<button class="buy can" data-act="sell" data-v="' + t + '" data-n="all" style="margin-left:4px">전부</button></div>';
      }
      html += '<div class="sec-title">가방 재료 (' + NH.Loot.bag.length + ' / ' + P.bagCap() + ')</div>';
      html += rows || '<div class="bag-empty">가방에 판매할 재료가 없어요</div>';
      html += '<div class="sec-title">창고 재료</div>';
      const mlist = Object.keys(P.state.mats || {}).filter(k => P.state.mats[k] > 0);
      let mrows = '';
      for (const t of mlist){
        const n = P.state.mats[t];
        const price = NH.Town.sellPrice(t);
        mrows += '<div class="row"><div class="ico">' + this.itemIcon(t) + '</div><div class="mid"><b>' + this.itemName(t) + ' ×' + NH.Util.fmt(n) + '</b>' +
          '<small>개당 ' + NH.Util.fmt(price) + ' 골드</small></div>' +
          '<button class="buy can" data-act="sell" data-v="' + t + '" data-n="one">1개</button>' +
          '<button class="buy can" data-act="sell" data-v="' + t + '" data-n="all" style="margin-left:4px">전부</button></div>';
      }
      html += mrows || '<div class="bag-empty">가공·전리품 재료가 없어요</div>';
    } else if (tab === 'buy'){
      html += '<div class="sec-title">재료 구매 · 보유 골드 ' + NH.Util.fmt(S.gold || 0) + '</div>';
      for (const k of NH.Town.buys){
        const price = NH.Town.buyPrice(k);
        const can = (S.gold || 0) >= price;
        const have = P.matCount(k);
        html += '<div class="conv-row"><div class="conv-dot" style="background:#D97706"></div>' +
          '<div class="conv-info"><b>' + this.itemName(k) + ' ×1</b><small>보유 ' + NH.Util.fmt(have) + ' · ' + NH.Util.fmt(price) + ' 골드</small>' +
          (can ? '' : '<div class="conv-cost"><span class="no">골드 ' + NH.Util.fmt(price - (S.gold || 0)) + ' 부족</span></div>') + '</div>' +
          '<button class="big-btn ' + (can ? 'alt' : '') + '" data-act="buy" data-v="' + k + '" ' + (can ? '' : 'disabled') + ' style="width:74px;margin:0;height:38px;font-size:11px">구매</button></div>';
      }
    } else if (tab === 'craft'){
      html += '<div class="sec-title">조합·승급 레시피</div>';
      for (const r of NH.Town.crafts){
        const can = NH.Town.canCraft(r);
        const from = r.from.map(f => {
          const have = NH.Town.craftHave(f[0]);
          return '<span class="' + (have >= f[1] ? 'ok' : 'no') + '">' + this.itemName(f[0]) + ' ' + have + '/' + f[1] + '</span>';
        }).join('');
        html += '<div class="conv-row"><div class="conv-dot" style="background:' + r.color + '"></div>' +
          '<div class="conv-info"><b>' + this.itemName(r.give) + ' ×' + r.n + '</b><small>' + r.desc + '</small><div class="conv-cost">' + from + '</div></div>' +
          '<button class="big-btn ' + (can ? 'alt' : '') + '" data-act="craft" data-v="' + r.id + '" ' + (can ? '' : 'disabled') + ' style="width:74px;margin:0;height:38px;font-size:11px">조합</button></div>';
      }
    } else {
      html += '<div class="sec-title">교환 레시피</div>';
      for (const r of NH.Town.exchanges){
        const can = NH.Town.canExchange(r);
        const from = r.from.map(f => {
          const have = P.matCount(f[0]);
          return '<span class="' + (have >= f[1] ? 'ok' : 'no') + '">' + this.itemName(f[0]) + ' ' + have + '/' + f[1] + '</span>';
        }).join('');
        html += '<div class="conv-row"><div class="conv-dot" style="background:' + (r.color || '#94A3B8') + '"></div>' +
          '<div class="conv-info"><b>' + this.itemName(r.give) + ' ×' + r.n + '</b><small>' + r.desc + '</small><div class="conv-cost">' + from + '</div></div>' +
          '<button class="big-btn ' + (can ? 'alt' : '') + '" data-act="exchange" data-v="' + r.id + '" ' + (can ? '' : 'disabled') + ' style="width:74px;margin:0;height:38px;font-size:11px">교환</button></div>';
      }
    }
    this.openModal(html, '상점 · 교환소');
  },

  /* ================= 9-1차: 가공 공장 (제작 현황 + 조합·승급) ================= */
  showFactory(kind){
    this._modalSource = 'factory';
    this.facKind = kind;
    const list = NH.Factory.list;
    const b = kind ? list.find(x => x.kind === kind) : null;
    let html = '<h2>가공 공장</h2><p>재료를 넣으면 자동 제작되고, 진열대 위 완성품은 다가가면 수거됩니다.</p>';
    const names = { sawmill: '제재소', brickkiln: '벽돌공장', smelter: '용광로' };
    if (!list.length){
      html += '<div class="note">아직 지어진 가공 공장이 없어요. [건설]에서 부지를 완공하세요.</div>';
    }
    for (const f of list){
      const rec = f.recipe;
      const have = rec.in.map(i => this.itemName(i.k) + ' ' + (f.have[i.k] || 0) + '/' + i.n).join(' · ');
      const need = rec.in.map(i => this.itemName(i.k) + ' ' + NH.Progress.matCount(i.k) + '/' + i.n).join(' · ');
      const n = NH.Factory.count(f);
      const ready = rec.in.every(i => (f.have[i.k] || 0) >= i.n);
      const missing = rec.in.filter(i => (f.have[i.k] || 0) < i.n);
      let why = '', whyCls = '';
      if (!ready){
        const lack = missing.filter(i => NH.Progress.matCount(i.k) < i.n - (f.have[i.k] || 0));
        if (lack.length){ why = '재료 부족 · ' + lack.map(i => this.itemName(i.k) + ' ' + NH.Progress.matCount(i.k) + '/' + i.n).join(' · '); whyCls = 'no'; }
        else { why = '납품존(노란 링)에 서면 자동 투입'; whyCls = ''; }
      } else if (n >= 10){
        why = '진열대 10/10 가득 · 수거 후 제작 재개'; whyCls = 'no';
      }
      html += '<div class="conv-row"><div class="conv-dot" style="background:' + rec.color + '"></div>' +
        '<div class="conv-info"><b>' + names[f.kind] + ' · ' + rec.name + '</b><small>투입 ' + have + ' · 진열대 ' + n + '/10</small>' +
        '<div class="conv-cost"><span class="' + (ready ? 'ok' : 'no') + '">보유 ' + need + '</span>' + (why ? '<span class="' + whyCls + '">' + why + '</span>' : '') + '</div></div></div>';
    }
    /* 조합·승급 */
    html += '<div class="sec-title">조합·승급</div>';
    for (const r of NH.Town.crafts){
      const can = NH.Town.canCraft(r);
      const from = r.from.map(f => {
        const have = NH.Town.craftHave(f[0]);
        return '<span class="' + (have >= f[1] ? 'ok' : 'no') + '">' + this.itemName(f[0]) + ' ' + have + '/' + f[1] + '</span>';
      }).join('');
      html += '<div class="conv-row"><div class="conv-dot" style="background:' + r.color + '"></div>' +
        '<div class="conv-info"><b>' + this.itemName(r.give) + ' ×' + r.n + '</b><small>' + r.desc + '</small><div class="conv-cost">' + from + '</div></div>' +
        '<button class="big-btn ' + (can ? 'alt' : '') + '" data-act="craft" data-v="' + r.id + '" ' + (can ? '' : 'disabled') + ' style="width:74px;margin:0;height:38px;font-size:11px">조합</button></div>';
    }
    this.openModal(html, '가공 공장');
  },
  reopenFactory(){ if (this.modalOpen) this.showFactory(this.facKind); },

  /* ================= 9-1차: 수거 창고 ================= */
  showBarn(){
    this._modalSource = 'barn';
    const W = NH.Workers;
    const st = (NH.Progress.state.barn && NH.Progress.state.barn.stored) || {};
    const total = W.barnTotal();
    const cap = W.barnCap();
    const lv = (NH.Progress.state.barn && NH.Progress.state.barn.lv) || 1;
    let html = '<h2>수거 창고</h2><p>일꾼이 모아 온 자원이 쌓입니다. 다가가면 자동으로 흡수되고, 부족한 재료는 바로 꺼낼 수 있어요.</p>';
    html += '<div class="note">적재 ' + total + ' / ' + cap + ' · Lv.' + lv + (total >= cap ? ' · <b>가득 참</b>' : '') + '</div>';
    for (const k in st){
      if (!(st[k] > 0)) continue;
      html += '<div class="row"><div class="ico">' + this.itemIcon(k) + '</div><div class="mid"><b>' + this.itemName(k) + ' ×' + NH.Util.fmt(st[k]) + '</b><small>창고 적재</small></div>' +
        '<button class="buy can" data-act="barnTake" data-v="' + k + '">꺼내기</button></div>';
    }
    if (!Object.keys(st).length) html += '<div class="bag-empty">비어 있어요 · 일꾼이 자원을 모아 오면 채워집니다</div>';
    const c = W.barnUpCost();
    const canUp = lv < 5 && (NH.Progress.state.wood || 0) >= c.wood && NH.Progress.matCount('plank') >= c.plank;
    html += '<div class="sec-title">창고 확장</div>';
    html += '<div class="row"><div class="ico">' + this.itemIcon('wood') + '</div><div class="mid"><b>' + (lv >= 5 ? '최대 Lv.5' : 'Lv.' + lv + ' → Lv.' + (lv + 1)) + '</b><small>' +
      (lv >= 5 ? '더 확장할 수 없습니다' : '목재 ' + (NH.Progress.state.wood || 0) + '/' + c.wood + ' · 판자 ' + NH.Progress.matCount('plank') + '/' + c.plank) + '</small></div>' +
      '<button class="buy ' + (canUp ? 'can' : 'cant') + '" data-act="barnup" ' + (canUp ? '' : 'disabled') + '>확장</button></div>';
    this.openModal(html, '수거 창고');
  },

  /* ================= 전체 지도 ================= */
  toggleWorldMap(){
    if (this.worldMapOpen) this.closeWorldMap();
    else this.openWorldMap();
  },
  openWorldMap(){
    if (this.worldMapOpen) return;
    this.worldMapOpen = true;
    NH.Input.locked = true;
    /* 11차 D: 전체 지도를 열면 우상단 미니맵·지도 버튼을 자동으로 숨겨 X 버튼과 겹치지 않게 */
    try {
      document.body.classList.add('map-open');
      const mmw = document.getElementById('minimapWrap');
      if (mmw) mmw.style.visibility = 'hidden';
    } catch (e){}
    const wrap = document.createElement('div');
    wrap.id = 'worldMap';
    const chips = NH_DATA.ZONES.map(z =>
      '<span class="wm-chip"><i style="background:' + z.floorA + ';border-color:' + z.color + '"></i>' + z.short + '</span>'
    ).join('');
    wrap.innerHTML = '<div class="wm-frame"><div class="wm-ribbon">전체 지도</div>' +
      '<button id="worldMapClose" class="corner-x" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6.8 6.8l10.4 10.4M17.2 6.8L6.8 17.2" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg></button>' +
      '<canvas id="worldMapCanvas" width="640" height="640"></canvas>' +
      '<div class="wm-legend"><span class="wm-chip"><i style="background:#74C69D;border-color:#2F855A"></i>마을</span>' +
      '<span class="wm-chip"><i style="background:#F4D35E;border-color:#B45309"></i>무인도</span>' + chips + '</div>' +
      '<div class="wm-foot">해금 관문은 초록 · 잠긴 관문은 회색 · 붉은 해골은 보스 제단</div>' +
      '<div class="wm-return" id="wmReturn"><b>🐾 빠른 귀환</b><div class="wmr-row">' +
      (NH.Portal ? NH.Portal.targets().map(t => '<button class="wmr-btn" data-portal="' + t.id + '">' + t.name + '</button>').join('') : '') +
      '</div></div></div>';
    document.getElementById('app').appendChild(wrap);
    const cv = wrap.querySelector('#worldMapCanvas');
    const S = Math.min(window.innerWidth - 56, 400);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr);
    cv.style.width = S + 'px'; cv.style.height = S + 'px';
    this.wmCtx = cv.getContext('2d');
    this.wmSize = S;
    NH.World.drawWorldMap(this.wmCtx, S, dpr);
    /* 11차 C: 미개척 구역 안개 */
    try { if (NH.P934 && NH.P934.paintFog) NH.P934.paintFog(this.wmCtx, S); } catch (e){}
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) this.closeWorldMap();
    });
    wrap.querySelector('#worldMapClose').addEventListener('click', () => this.closeWorldMap());
    const ret = wrap.querySelector('#wmReturn');
    if (ret){
      ret.addEventListener('click', (e) => {
        const b = e.target.closest('[data-portal]');
        if (!b) return;
        this.closeWorldMap();
        if (NH.Portal) NH.Portal.start(b.dataset.portal);
      });
    }
  },
  closeWorldMap(){
    const w = document.getElementById('worldMap');
    if (w) w.remove();
    this.worldMapOpen = false;
    try {
      document.body.classList.remove('map-open');
      const mmw = document.getElementById('minimapWrap');
      if (mmw) mmw.style.visibility = '';
    } catch (e){}
    if (!this.sheetOpen && !this.modalOpen) NH.Input.locked = false;
  },

  /* 가방 상세: [현재 가방] / [전체 보유 자원] 2탭 */
  showBag(){
    const s = NH.Progress.state;
    const cap = NH.Progress.bagCap();
    const bag = NH.Loot.bag;
    const tab = this.bagTab || 'bag';
    let html = '<h2>가방</h2>';
    html += '<div class="bag-tabs">' +
      '<button class="bag-tab' + (tab === 'bag' ? ' on' : '') + '" data-act="bagTab" data-v="bag">현재 가방 ' + bag.length + '/' + cap + '</button>' +
      '<button class="bag-tab' + (tab === 'res' ? ' on' : '') + '" data-act="bagTab" data-v="res">전체 보유 자원</button>' +
      '</div>';
    if (tab === 'bag'){
      const count = {};
      const order = [];
      for (const it of bag){
        if (count[it.type] == null){ count[it.type] = 0; order.push(it.type); }
        count[it.type] += (it.value && it.value > 1 ? it.value : 1);
      }
      if (!order.length){
        html += '<div class="bag-empty">가방이 비어 있어요<br><small>필드에서 물품을 주우면 여기에 쌓이고, 납품소에서 비워집니다.</small></div>';
      } else {
        html += '<div class="bag-grid">';
        for (const t of order){
          html += '<div class="bag-cell"><i class="bc-ico">' + this.itemIcon(t) + '</i><b>' + count[t] + '</b><em>' + this.itemName(t) + '</em></div>';
        }
        html += '</div>';
      }
      html += '<div class="bag-cap">적재 ' + bag.length + ' / ' + cap + ' · 납품소에 서면 자동 납품</div>';
      /* 9-13차: 별도 슬롯 · 임시 적재 · 바로가기 */
      const n13 = NH.P913 ? NH.P913.st() : null;
      const keys = NH.Progress.state.keys || 0;
      const stamps = (NH.Nyang910 && NH.Nyang910.st) ? NH.Nyang910.st().stamp : 0;
      html += '<div class="n13-slots"><div class="n13-slot-row"><span>장비</span><b>' +
        (NH.Progress.state.weapons.length + (NH.Progress.state.gear.owned || []).length) + '점</b><small>별도 슬롯</small></div>' +
        '<div class="n13-slot-row"><span>핵심 열쇠</span><b>' + keys + '개</b><small>별도 슬롯</small></div>' +
        '<div class="n13-slot-row"><span>우표</span><b>' + stamps + '개</b><small>별도 슬롯</small></div></div>';
      if (NH.P913 && NH.P913.temp.length){
        html += '<div class="n13-temp">임시 적재 <b>' + NH.P913.temp.length + '개</b> · 15초 뒤 거점 창고로</div>';
      }
      html += '<div class="n13-bagbar">';
      if (NH.P913) html += '<button class="mini-btn" data-act="n13_salvageOpen">♻️ 분해 · 환원</button>';
      html += '<button class="mini-btn" data-act="n13_storeOpen">🏚 거점 창고</button>';
      html += '</div>';
    } else {
      /* 전체 보유 자원 — 채집 / 가공 / 전리품 / 재화 4그룹 */
      const P = NH.Progress;
      const groups = [
        ['채집', ['wood', 'hardwood', 'stone', 'ore', 'apple', 'coconut', 'wheat', 'berry', 'pine_resin', 'wool', 'honey']],
        ['구역 원목 · 재료', ['log_palm', 'log_cherry', 'log_willow', 'log_fossil', 'log_flame', 'log_frost', 'log_star', 'ghost_moss', 'soul_shard', 'obsidian', 'sulfur', 'frost_crystal', 'abyss_crystal', 'wild_herb']],
        ['가공', ['plank', 'brick', 'iron_ingot', 'bread']],
        ['전리품', ['spore_cap', 'spore_jelly', 'mushroom_spore', 'soul_orb', 'ghost_cloth', 'rusty_scrap', 'rough_leather', 'goblin_badge', 'rune_crystal', 'slime_core', 'crown_jelly_core', 'ancient_gold_pile', 'gem_ruby', 'gem_sapphire', 'gem_emerald', 'gem_pink', 'rune_tablet', 'pet_egg', 'golden_key']],
        ['재화', ['blue', 'gem', 'gold']]
      ];
      for (const grp of groups){
        html += '<div class="sec-title">' + grp[0] + '</div><div class="bag-grid" style="grid-template-columns:repeat(4,1fr);max-height:none">';
        for (const t of grp[1]){
          const n = t === 'gem' ? s.gems : t === 'blue' ? s.blue : t === 'gold' ? s.gold : P.matCount(t);
          html += '<div class="bag-cell' + (n > 0 ? '' : ' dim') + '"><i class="bc-ico">' + this.itemIcon(t) + '</i><b>' + NH.Util.fmt(n) + '</b><em>' + this.itemName(t) + '</em></div>';
        }
        html += '</div>';
      }
      html += '<div class="bag-cap">가공·전리품 재료는 칸을 쓰지 않고 무한 적재됩니다</div>';
    }
    html += '<button class="big-btn alt emerald" data-act="gotoCamp">마을로 귀환</button>';
    this.openModal(html, '가방');
  },

  /* 11차 C: HUD 1줄 — 괄호 설명·서술어를 걷어내고 목표만 남긴다 (말줄임 금지) */
  shortQuest(text){
    let t = String(text || '');
    t = t.replace(/\s*\([^)]*\)/g, '');           /* (다가가면 자동 채집) 등 괄호 안내 제거 */
    t = t.replace(/\s*(처치|캐기|모으기|납품|정산|완료|만들기|짓기|잡기)\s*$/,'');
    t = t.replace(/\s*(마리|개)\s*$/,'');
    /* #82: "슬라임·고블린 12  1/12" 중복 — 뒤에 붙는 목표 수치도 제거 */
    t = t.replace(/\s*\d+\s*$/,'');
    t = t.replace(/\s{2,}/g,' ').trim();
    return t || String(text || '');
  },
  updateQuest(){
    const q = NH.Progress.quest();
    if (!q){ this.el.questText.textContent = '모든 퀘스트 완료 · 자유 사냥'; this.el.questNum.textContent = ''; return; }
    this.el.questText.textContent = this.shortQuest(q.text);
    this.el.questNum.textContent = Math.min(q.target, Math.floor(NH.Progress.state.questProg)) + '/' + q.target;
  },

  updateBossTimer(){
    const s = NH.Progress.state;
    let zone = null, remain = 0;
    for (let z = 1; z <= NH_DATA.ZONES.length; z++){
      if (s.bossKills[z] && s.bossReadyAt[z]){
        const r = NH.Progress.bossRemain(z);
        if (r > 0 && (zone === null || r < remain)) { zone = z; remain = r; }
      }
    }
    if (zone){ this.el.bossTimer.classList.remove('hidden'); this.el.bossTimerText.textContent = NH_DATA.BOSSES[zone].name + ' ' + NH.Util.fmtTime(remain); }
    else this.el.bossTimer.classList.add('hidden');
  },

  updateNavDots(){
    /* 11차 C: 하단 5탭 빨간 점은 전부 끈다 (시선 분산) */
    const nav = this.el.nav || document.getElementById('nav');
    if (nav) nav.querySelectorAll('.reddot, .badge-dot').forEach(d => d.classList.add('hidden'));
    return;
    /* eslint-disable no-unreachable */
    const s = NH.Progress.state;
    const dots = {};
    /* 레드닷: '지금 당장 실제로 할 수 있는 핵심 행동'만 */
    /* 스탯: 비용의 3배 이상 여유가 있을 때만 (사소한 알림 금지) */
    dots.stats = NH_DATA.STATS.some(st => s.stats[st.id] < st.cap && s.gold >= NH.Progress.statCost(st.id, s.stats[st.id]) * 3);
    /* 장비: 실제 합성 가능할 때만 */
    dots.weapons = NH.Progress.mergeCandidates().length > 0;
    /* 특성: 지금 바로 리롤 1회 가능할 때만 */
    dots.traits = s.blue >= NH_DATA.TRAITS.REROLL_COST;
    /* 건설: 대장간 부지에 납품할 통나무가 있거나, 다른 건물을 실제로 지을 수 있을 때 */
    let padReady = false;
    if (NH.Construction && (s.buildings.forge || 0) === 0){
      const def = NH.Construction.defs().find(d => d.id === 'forge');
      padReady = NH.Construction.delivered(def) < NH.Construction.total(def) && s.wood >= 1;
    }
    dots.build = padReady || NH_DATA.BUILDINGS.some(b => {
      if (b.id === 'forge' && !s.buildings.forge) return false;
      const c = NH.Progress.buildingCost(b.id);
      return c && s.wood >= c.wood && s.ore >= (c.ore || 0);
    });
    /* 상점: 오늘 무료 뽑기 미수령 */
    dots.shop = s.freePullDay !== NH.Progress.todayKey();
    document.querySelectorAll('.nav-btn').forEach(btn => {
      const dot = btn.querySelector('.reddot');
      if (!dot) return;
      dot.classList.toggle('hidden', !dots[btn.dataset.panel]);
    });
  },

  showBoss(b){ this.bossRef = b; this.el.bossBar.classList.remove('hidden'); document.body.classList.add('boss-on'); },
  hideBoss(){ this.el.bossBar.classList.add('hidden'); this.bossRef = null; document.body.classList.remove('boss-on'); },

  /* ================= 토스트/힌트 ================= */
  /* 정산/획득: 어두운 박스 없이 캐릭터 위 컬러 플로팅 텍스트 (0.18초 시차) */
  floatGain(items, pos){
    const base = pos ? pos.clone() : NH.Hero.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
    const list = (items || []).filter(it => it && it.text && !it.text.startsWith('+0') && !it.text.startsWith('0'));
    list.forEach((it, i) => {
      setTimeout(() => {
        NH.FX.floatText(base.clone().add(new THREE.Vector3(0, 0.5 * i, 0)), it.text, 'gain',
          { color: it.color || '#FFD166', life: 1.2, size: it.size || 17, vy: 1.4 });
      }, i * 180);
    });
  },

  toast(msg, kind){
    if (!msg) return;
    /* 시스템 이모지 제거 — 컬러 SVG 아이콘 UI와 통일 */
    msg = String(msg).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '').replace(/\s{2,}/g, ' ').trim();
    if (!msg) return;
    const wrap = this.el.toastWrap;
    /* 같은 문구 중복 금지 */
    const same = Array.from(wrap.children).find(c => c.dataset.msg === msg);
    if (same){ same.classList.remove('in'); void same.offsetWidth; same.classList.add('in'); return; }
    /* 11차 H(?v=39): 동시 최대 2개 (불투명 알약) — 3번째부터 가장 오래된 것 제거 */
    while (wrap.children.length >= 2) wrap.removeChild(wrap.firstChild);
    const d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.dataset.msg = msg;
    d.textContent = msg;
    wrap.appendChild(d);
    setTimeout(() => d.remove(), 2100);
  },
  /* 비활성 버튼을 눌렀을 때 부족 사유 안내 */
  whyDisabled(btn){
    if (!btn) return;
    const why = btn.dataset ? btn.dataset.why : '';
    if (why){ this.toast(why, 'warn'); NH.Audio.error(); }
  },
  /* 11차 C: 환경 소품·NPC 잡담 말풍선은 화면을 가리므로 띄우지 않는다 (전투·해금 안내만) */
  _decorHint(msg){
    const t = String(msg || '');
    return /(툭 치면|사르르|따뜻한 자리|바람개비|이정표|깃발|버섯 군락|이끼 바위|조개·소라|생선 상자|수고했어요|오늘도|냥이 주민|간식 가판대|숯가마|캠프 랜턴|방금 챙겼어요|다시 자라|얻었어요)/.test(t);
  },
  hint(msg, ms){
    if (!msg){ this.el.hint.classList.add('hidden'); return; }
    if (this.quietHints !== false && this._decorHint(msg)) return;
    const el = this.el.hint;
    /* 9-12차: 카툰 말푼선 — 발바닥 배지 + 꼬리 */
    if (!el.querySelector('.hint-txt')){
      el.innerHTML = '<i class="hint-badge" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24"><path d="M12 12.6c2.6 0 4.8 2 4.8 4.2 0 1.5-1.2 2.4-2.7 2.4-.9 0-1.4-.3-2.1-.3s-1.2.3-2.1.3c-1.5 0-2.7-.9-2.7-2.4 0-2.2 2.2-4.2 4.8-4.2z" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<circle cx="7.1" cy="8.6" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/>' +
        '<circle cx="10.7" cy="6.4" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/>' +
        '<circle cx="13.9" cy="6.4" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/>' +
        '<circle cx="17.2" cy="8.8" r="1.5" fill="#F8B4A6" stroke="#3D2E24" stroke-width="1.4"/></svg></i>' +
        '<span class="hint-txt"></span>';
    }
    el.querySelector('.hint-txt').textContent = msg;
    el.classList.remove('hidden');
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    clearTimeout(this._hintT);
    if (ms) this._hintT = setTimeout(() => this.el.hint.classList.add('hidden'), ms);
  },

  /* ================= 시트(패널) ================= */
  /* ============================================================
   * 9-4차: 땅 확장 시설 — 고급 재료 소비처 (허니브레드 · 연금 · 방어구 · 룬)
   * ============================================================ */
  showLand(id){
    if (!NH.Land) return;
    const d = NH.Land.def(id);
    if (!d) return;
    const L = NH.Land.state();
    const rec = d.recipe;
    const lv = L[rec.key] || 0;
    const maxed = lv >= rec.max;
    const ico = this.itemIcon(id === 'honey' ? 'honey' : id === 'mine' ? 'ore' : id === 'ranch' ? 'wool' : 'rune_tablet');
    let html = '<h2>' + d.facility + '</h2>' +
      '<p>' + d.desc + '</p>' +
      '<div class="forge-row"><div class="forge-ico">' + ico + '</div>' +
      '<div class="forge-info"><b>' + rec.label + ' <span class="now">' + lv + ' / ' + rec.max + '</span></b>' +
      '<small>' + rec.desc + '</small></div>' +
      '<button class="big-btn ' + (!maxed ? 'alt' : '') + '" data-act="landMake" data-v="' + d.id + '" ' + (maxed ? 'disabled' : '') +
      ' style="width:96px;margin:0;height:38px;font-size:11px">' + (maxed ? 'MAX' : (rec.kind === 'craft' ? '굽기' : '강화')) + '</button></div>';
    /* 필요한 재료 */
    html += '<div class="sec-title">필요한 재료</div>';
    for (const c of rec.cost){
      const have = NH.Progress.matCount(c[0]);
      const ok = have >= c[1];
      html += '<div class="row"><div class="ico">' + this.itemIcon(c[0]) + '</div>' +
        '<div class="mid"><b>' + this.itemName(c[0]) + '</b><small>보유 ' + NH.Util.fmt(have) + ' / ' + c[1] + '</small></div>' +
        '<div class="val" style="color:' + (ok ? '#34D399' : '#F87171') + '">' + (ok ? '준비됨' : '부족') + '</div></div>';
    }
    /* 지금까지 쌓인 효과 */
    let now = '';
    if (id === 'honey') now = '보유 허니브레드 ' + (L.bread || 0) + '개 · HP 40% 이하에서 자동 회복';
    else if (id === 'mine') now = '공격력 +' + ((L.alchemy || 0) * 1.5).toFixed(1) + '%';
    else if (id === 'ranch') now = '최대 체력 +' + ((L.armor || 0) * 2.5).toFixed(1) + '%';
    else now = '공격 속도 +' + ((L.rune || 0) * 2) + '% · 치명타 +' + ((L.rune || 0) * 0.6).toFixed(1) + '%';
    html += '<div class="note" style="margin-top:8px">현재 효과 · ' + now + '</div>';
    html += '<div class="note">재료는 1~6구역 채집·벌목·광맥과 상자에서 모입니다.</div>';
    this.openModal(html, d.facility);
  },

  openSheet(panel){
    this.panel = panel;
    this.sheetOpen = true;
    this.el.sheet.classList.remove('hidden');
    const sbEl = document.getElementById('sheetBack');
    if (sbEl) sbEl.classList.remove('hidden');
    const sheetName = { stats:'스탯', weapons:'장비', traits:'영웅', build:'건설', shop:'상점' }[panel] || '메뉴';
    this.el.sheetTitle.textContent = sheetName;
    const rb = this.q('sheetRibbon');
    if (rb) rb.textContent = sheetName;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.panel === panel));
    NH.Input.locked = true;
    this.el.joy.classList.add('hidden');
    NH.Input.move.x = 0; NH.Input.move.y = 0;
    this.renderPanel();
    NH.Audio.ui('open');
  },
  closeSheet(){
    this.sheetOpen = false;
    this.panel = null;
    this.el.sheet.classList.add('hidden');
    const sbEl = document.getElementById('sheetBack');
    if (sbEl) sbEl.classList.add('hidden');
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    this.sheetCooldown = NH.Game.elapsed + 2.5;
    NH.Audio.ui('close');
    NH.Input.locked = this.modalOpen || !!(NH.InvUI && NH.InvUI.open);
    this.updateAll();
  },
  /* ============================================================
   * 10차 (?v=31): 상단 🔊/🔇 사운드 토글 — 상태와 100% 동기화
   *  (아이콘·aria·클래스를 한 곳에서만 바꿔 어긋남을 없앤다)
   * ============================================================ */
  syncSound(){
    const b = this.el && this.el.mute;
    if (!b) return;
    const muted = !!(NH.Progress && NH.Progress.state && NH.Progress.state.muted);
    const on = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4h3.2L12 5.6v12.8L7.2 14.6H4z" fill="#E2E8F0" stroke="#090d16" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M15.4 8.6a4.8 4.8 0 010 6.8M18 6a8.4 8.4 0 010 12" fill="none" stroke="#67E8F9" stroke-width="2.2" stroke-linecap="round"/></svg>';
    const off = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4h3.2L12 5.6v12.8L7.2 14.6H4z" fill="#94A3B8" stroke="#090d16" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M15.4 9.4l5 5M20.4 9.4l-5 5" fill="none" stroke="#F87171" stroke-width="2.2" stroke-linecap="round"/></svg>';
    b.innerHTML = muted ? off : on;
    b.classList.toggle('off', muted);
    b.classList.toggle('muted', muted);
    b.setAttribute('aria-label', muted ? '소리 꺼짐' : '소리 켜짐');
    b.setAttribute('aria-pressed', muted ? 'true' : 'false');
    b.dataset.sound = muted ? 'off' : 'on';
  },

  /* 8차: [무기] 탭 → 통합 인벤토리(3D 프리뷰) */
  openInventory(tab){
    if (this.sheetOpen) this.closeSheet();
    if (NH.InvUI) NH.InvUI.show(tab || 'gear');
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.panel === 'weapons'));
  },
  renderPanel(){
    if (!this.sheetOpen || !this.panel) return;
    const fn = { stats: this.panelStats, weapons: this.panelWeapons, traits: this.panelHero, build: this.panelBuild, shop: this.panelShop }[this.panel];
    if (fn) this.el.sheetBody.innerHTML = fn.call(this);
    this.updateWallet();
  },

  /* ---------- 스탯 ---------- */
  panelStats(){
    const s = NH.Progress.state;
    const bulk = s.statBulk || 1;
    let html = '';
    html += '<div class="sec-title">능력치 강화 <span style="margin-left:auto;display:flex;gap:4px">';
    html += '</div>';
    html += '<div class="tabs" style="margin-bottom:8px">' +
      [1, 10, 'MAX'].map(v => '<button data-act="bulk" data-v="' + v + '" class="' + (String(bulk) === String(v) ? 'on' : '') + '">' + (v === 'MAX' ? 'MAX' : 'x' + v) + '</button>').join('') +
      '</div>';
    html += '<div class="note">길게 누르면 연속 강화 · 전투력 ' + NH.Util.fmt(NH.Progress.cp()) + '</div>';
    for (const st of NH_DATA.STATS){
      const lv = s.stats[st.id];
      const cost = NH.Progress.statCost(st.id, lv);
      const maxed = lv >= st.cap;
      const can = !maxed && s.gold >= cost;
      let effect;
      if (st.id === 'bag') effect = '+' + (lv - 1) + '칸 (' + NH.Progress.bagCap() + '칸)';
      else if (st.id === 'magnet') effect = '+' + ((lv - 1) * 0.4).toFixed(1) + 'm (' + NH.Progress.magnetRange().toFixed(1) + 'm)';
      else if (st.id === 'hp') effect = NH.Util.fmt(NH.Progress.maxHp()) + ' HP';
      else if (st.id === 'atk') effect = '공격력 ' + NH.Util.fmt(NH.Progress.attackPower());
      else if (st.id === 'aspd') effect = '공속 ×' + NH.Progress.aspdMul().toFixed(2);
      else if (st.id === 'crit') effect = (NH.Progress.critChance() * 100).toFixed(0) + '%';
      else if (st.id === 'critDmg') effect = '×' + NH.Progress.critMult().toFixed(2);
      else if (st.id === 'lifesteal') effect = (NH.Progress.lifesteal() * 100).toFixed(1) + '%';
      else if (st.id === 'speed') effect = '×' + NH.Progress.moveSpeedMul().toFixed(2);
      else effect = '+' + ((lv - 1) * 4) + '%';
      html += '<div class="row"><div class="ico">' + st.icon + '</div><div class="mid"><b>' + st.name + ' <span class="now">Lv.' + lv + '</span></b>' +
        '<small>' + st.desc + ' · 현재 ' + effect + '</small></div>' +
        '<button class="buy ' + (can ? 'can' : 'cant') + '" data-act="stat" data-id="' + st.id + '">' +
        (maxed ? 'MAX' : '강화<small>🪙' + NH.Util.fmt(cost) + '</small>') + '</button></div>';
    }
    return html;
  },

  /* ---------- 장비 ---------- */
  panelWeapons(){
    const s = NH.Progress.state;
    const WP = NH_DATA.WEAPON;
    const IC = NH.Icons || { weapon: () => '', action: () => '' };
    let html = '';
    const dx = NH.Codex ? NH.Codex.bonus() : { atkPct:0, hpPct:0, goldPct:0 };
    html += '<div class="row" style="background:linear-gradient(100deg,rgba(94,74,190,.4),rgba(255,255,255,.03))">' +
      '<div class="ico">' + IC.action('cp') + '</div><div class="mid"><b>전투력 CP <span class="now">' + NH.Util.fmt(NH.Progress.cp()) + '</span></b>' +
      '<small>장착 ' + s.equipped.filter(Boolean).length + '/6 · 보유 ' + s.weapons.length + '개 · 무기도감 ' + s.codex.filter(id => WP.FAMILIES.some(f => f.id === id)).length + '/' + WP.FAMILIES.length +
      ' · 도감 보너스 공격 +' + (dx.atkPct * 100).toFixed(1) + '% · 체력 +' + (dx.hpPct * 100).toFixed(1) + '%</small></div></div>';
    /* 도감 · 부화기 바로가기 */
    html += '<div class="btn-row">' +
      '<button class="mini-btn violet" data-act="codex">' + this._dexIcon('mats') + '<span>수집 도감</span></button>' +
      '<button class="mini-btn emerald" data-act="hatchOpen">' + NH.UI.itemIcon('egg_meadow') + '<span>펫 부화기</span></button>' +
      '</div>';
    /* 장착 6슬롯 (컴팩트 3×2) */
    html += '<div class="sec-title">장착 슬롯 (최대 6개 동시 공격)</div><div class="slot-grid">';
    for (let i = 0; i < 6; i++){
      const w = NH.Progress.weaponByUid(s.equipped[i]);
      const g = w ? WP.gradeById(w.grade) : null;
      const fam = w ? WP.familyById(w.baseId) : null;
      const tint = fam ? fam.tint : null;
      html += '<button class="slot' + (w ? ' filled' : ' empty') + '" data-act="slot" data-i="' + i + '" style="' + (g ? '--gc:' + g.color : '') + '">' +
        (w ? '<span class="sic">' + IC.weapon(w.baseId, tint, w.grade, 26) + '</span><em>Lv.' + w.level + '</em>' : '<span class="sic">＋</span>') + '</button>';
    }
    html += '</div>';
    /* 버튼 */
    html += '<div class="btn-row">' +
      '<button class="mini-btn emerald" data-act="autoequip">' + IC.action('autoequip', 15) + '<span>최적 장착</span></button>' +
      '<button class="mini-btn violet' + (NH.Progress.mergeCandidates().length ? ' glow' : '') + '" data-act="merge">' + IC.action('merge', 15) + '<span>일괄 합성</span></button>' +
      '<button class="mini-btn gray' + (s.autoDisenchant ? ' orange' : '') + '" data-act="autodis">' + IC.action('trash', 15) + '<span>자동 분해 ' + (s.autoDisenchant ? 'ON' : 'OFF') + '</span></button>' +
      '</div>';
    /* 9-8차: 무기·펫·특성 시너지 */
    const syn = NH.Synergy ? NH.Synergy.active() : [];
    html += '<div class="sec-title">시너지 패시브 (' + syn.length + ')</div>';
    html += '<div class="syn-list">';
    if (syn.length){
      for (const sc of syn){
        html += '<div class="syn-card" style="--sc:' + sc.color + '">' +
          '<span class="syn-ico">' + IC.weapon(sc.icon, sc.color, 'RARE', 20) + '</span>' +
          '<div><b>' + sc.name + '</b><small>' + sc.desc + '</small></div><span class="syn-on">발동</span></div>';
      }
    } else {
      html += '<div class="syn-empty">무기 · 동행 펫 · 특성 조합으로 시너지가 발동합니다. 예: 츄르/생선 무기 + 고양이 펫 → 공속·치명타.</div>';
    }
    html += '</div>';

    /* 인벤토리 */
    html += '<div class="sec-title">보유 무기 (' + s.weapons.length + ') · 탭해서 강화/분해/염색</div><div class="inv-grid">';
    const sorted = s.weapons.slice().sort((a, b) => WP.dps(b) - WP.dps(a));
    for (const w of sorted){
      const g = WP.gradeById(w.grade);
      const fam = WP.familyById(w.baseId);
      const eq = s.equipped.indexOf(w.uid) >= 0;
      html += '<button class="inv" data-act="wd" data-uid="' + w.uid + '" style="--gc:' + g.color + '" title="' + fam.name + ' · ' + g.name + '">' +
        '<span class="invic">' + IC.weapon(w.baseId, WP.colorsOf(w).c1, w.grade, 24) + '</span>' +
        '<span class="invg" style="background:' + g.color + '"></span>' +
        '<em>Lv.' + w.level + '</em>' + (eq ? '<i class="eqbadge">E</i>' : '') + '</button>';
    }
    html += '</div><div class="inv-pad"></div>';
    return html;
  },

  /* ---------- 영웅(특성+일일) ---------- */
  panelHero(){
    const s = NH.Progress.state;
    const T = NH_DATA.TRAITS;
    let html = '';
    html += '<div class="hero-card"><div class="hc-emoji">🐱</div><div class="hc-info"><b>냥이 기사 Lv.' + s.level + '</b>' +
      '<span>CP ' + NH.Util.fmt(NH.Progress.cp()) + ' · DPS ' + NH.Util.fmt(NH.Progress.equippedWeapons().reduce((a, w) => a + NH.Progress.weaponDps(w), 0)) + '</span>' +
      '<small>치명타 ' + (NH.Progress.critChance() * 100).toFixed(0) + '% · 더블 ' + (NH.Progress.doubleChance() * 100).toFixed(0) + '% · 트리플 ' + (NH.Progress.tripleChance() * 100).toFixed(0) + '% · 흡혈 ' + (NH.Progress.lifesteal() * 100).toFixed(1) + '%</small></div></div>';
    /* 9-8차: 부화기 · 도감 */
    html += '<div class="btn-row">' +
      '<button class="mini-btn emerald" data-act="hatchOpen"><span>펫 부화기 · 동행</span></button>' +
      '<button class="mini-btn violet" data-act="codex"><span>수집 도감</span></button></div>';
    const syn = NH.Synergy ? NH.Synergy.active() : [];
    if (syn.length){
      html += '<div class="sec-title">발동 중인 시너지 (' + syn.length + ')</div><div class="syn-list">';
      for (const sc of syn) html += '<div class="syn-card" style="--sc:' + sc.color + '"><span class="syn-ico">' + NH.Icons.weapon(sc.icon, sc.color, 'RARE', 20) + '</span><div><b>' + sc.name + '</b><small>' + sc.desc + '</small></div><span class="syn-on">발동</span></div>';
      html += '</div>';
    }
    /* 연계 펫 10종 */
    if (NH.Pets){
      const ownedCat = NH.Pets.allDefs().filter(d => NH.Pets.isOwned(d.id) && !d.legacy);
      html += '<div class="sec-title">연계 펫 (' + ownedCat.length + '/' + NH_DATA.CAT_PETS.length + ')</div>';
      for (const d of NH_DATA.CAT_PETS){
        const on = NH.Pets.isActive(d.id);
        const own = NH.Pets.isOwned(d.id);
        const g = NH_DATA.petGrade(d.grade);
        html += '<div class="row pet-row" style="--g:' + g.color + '"><div class="ico" style="background:' + g.color + '22">' + NH.Pets.petIcon(d.id) + '</div>' +
          '<div class="mid"><b>' + d.name + ' ' + NH.Pets.gradeBadge(d.grade) + (on ? ' <span class="now">동행중</span>' : '') + '</b><small>' + (own ? d.effect : '미보유 · ' + d.desc) + '</small></div>' +
          (own ? '<button class="buy ' + (on ? 'can' : '') + '" data-act="petToggle" data-id="' + d.id + '">' + (on ? '해제' : '동행') + '</button>' : '<button class="buy cant" disabled>미보유</button>') + '</div>';
      }
    }
    /* 펫 */
    html += '<div class="sec-title">기존 동료 (소환 제단으로 해금)</div>';
    NH_DATA.PETS.forEach((p, i) => {
      const on = NH.Progress.petActive(i);
      html += '<div class="row"><div class="ico">' + p.icon + '</div><div class="mid"><b>' + p.name + (on ? ' <span class="now">활성</span>' : ' <small>제단 Lv.' + (i + 1) + '</small>') + '</b><small>' + p.desc + '</small></div></div>';
    });
    /* 특성 5슬롯 */
    html += '<div class="sec-title">특성 5슬롯 · 잠그고 리롤</div><div class="trait-grid">';
    s.traits.forEach((t, i) => {
      const d = T.describe(t);
      html += '<div class="tcard" style="border-color:' + d.color + '55"><div class="gem-ico" style="background:' + d.color + '22;color:' + d.color + '">' + d.icon + '</div>' +
        '<div class="tt"><b>' + d.name + ' <i style="color:' + d.color + ';font-style:normal;font-size:9px">' + d.rareName + '</i></b><small>' + d.value + '</small></div>' +
        '<button class="lock ' + (t.locked ? 'on' : '') + '" data-act="lock" data-i="' + i + '">' + (t.locked ? '🔒' : '🔓') + '</button></div>';
    });
    html += '</div>';
    html += '<button class="big-btn" data-act="reroll">✨ 특성 리롤 <small>🔷' + T.REROLL_COST + '</small></button>';
    /* 일일 미션 */
    html += '<div class="sec-title">일일 미션</div>';
    const today = NH.Progress.todayKey();
    const dl = s.dailies.day === today ? s.dailies : { kill: 0, pull: 0, boss: 0, claimed: {} };
    for (const d of NH_DATA.DAILY){
      const map = { d_kill: 'kill', d_pull: 'pull', d_boss: 'boss' };
      const cur = Math.min(d.target, dl[map[d.id]] || 0);
      const done = cur >= d.target;
      const claimed = dl.claimed && dl.claimed[d.id];
      html += '<div class="row"><div class="ico">🎁</div><div class="mid"><b>' + d.text + '</b><small>' + cur + '/' + d.target + ' · 보상 💎' + d.gems + '</small></div>' +
        (claimed ? '<button class="buy done">완료</button>' : '<button class="buy ' + (done ? 'can' : 'cant') + '" data-act="daily" data-id="' + d.id + '">' + (done ? '받기' : '진행중') + '</button>') + '</div>';
    }
    return html;
  },

  /* ---------- 건설 ---------- */
  panelBuild(){
    const s = NH.Progress.state;
    let html = '<div class="note">마을 캠프 주변에 건물을 세우면 영구 능력치가 올라갑니다. 나무·광석은 필드에서 자동 채집!</div>';
    /* 11차 C: 가공 공방 · 일꾼 관리 진입 */
    if (NH.P934){
      const q = (NH.P934.st().craft || []).length;
      const rd = NH.P934.ready ? NH.P934.ready().length : 0;
      html += '<div style="display:flex;gap:6px;margin:0 0 10px">' +
        '<button class="big-btn alt" data-act="p934craft" style="flex:1;margin:0;height:40px;font-size:12px">🍳 가공 공방' + (q ? ' ' + q + '/' + NH.P934.slots() : '') + (rd ? ' · 수령 ' + rd : '') + '</button>' +
        '<button class="big-btn alt" data-act="p934workers" style="flex:1;margin:0;height:40px;font-size:12px">🐾 일꾼 관리</button></div>';
    }
    html += '<div class="cost" style="margin-bottom:10px"><span class="' + (s.wood >= 0 ? 'ok' : '') + '">🪵 목재 ' + NH.Util.fmt(s.wood) + '</span><span>🪨 광석 ' + NH.Util.fmt(s.ore) + '</span></div>';
    for (const b of NH_DATA.BUILDINGS){
      const lv = s.buildings[b.id];
      const cost = NH.Progress.buildingCost(b.id);
      const can = cost && s.wood >= cost.wood && s.ore >= (cost.ore || 0);
      const isPad = (b.id === 'forge' && lv === 0);
      let padNote = '';
      if (isPad && NH.Construction){
        const def = NH.Construction.defs().find(d => d.id === 'forge');
        padNote = NH.Construction.delivered(def) + ' / ' + NH.Construction.total(def);
      }
      html += '<div class="bcard"><div class="bhead"><div class="bico">' + b.icon + '</div>' +
        '<div class="bname"><b>' + b.name + ' <span class="now">Lv.' + lv + '</span></b><small>' + b.effect + '</small>' +
        '<div class="pips">' + Array.from({ length: b.max }).map((_, i) => '<i class="' + (i < lv ? 'on' : '') + '"></i>').join('') + '</div></div></div>' +
        (isPad
          ? '<div class="pad-note"><b>건설 부지에서 직접 납품</b><span>통나무 ' + padNote + '</span></div>' +
            '<div class="note" style="margin:6px 0 0">대장간 자리로 걸어가면 통나무가 자동으로 날아가 완공됩니다.</div>'
          : cost
          ? '<div class="cost"><span class="' + (s.wood >= cost.wood ? 'ok' : 'no') + '">🪵 ' + cost.wood + '</span>' + (cost.ore ? '<span class="' + (s.ore >= cost.ore ? 'ok' : 'no') + '">🪨 ' + cost.ore + '</span>' : '') + '</div>' +
            '<button class="big-btn ' + (can ? 'alt' : '') + '" data-act="build" data-id="' + b.id + '" ' + (can ? '' : 'disabled') +
            ' data-why="목재 ' + (cost ? cost.wood : 0) + ' · 광석 ' + (cost && cost.ore ? cost.ore : 0) + ' 가 필요합니다 (현재 목재 ' + NH.Util.fmt(s.wood) + ' · 광석 ' + NH.Util.fmt(s.ore) + ')">' +
            (lv ? '업그레이드' : b.name + ' 짓기') + '</button>'
          : '<div class="note" style="margin:8px 0 0">최대 레벨 달성 ✓</div>') +
        '</div>';
    }
    /* 9-13차: 거점 공용 창고 카드는 아래 buildHTML 로 통합 (300칸 · +150칸) */
    html += '<div class="note" style="margin-top:6px">일꾼 오두막은 채집으로 모은 목재·판자·골드로 마을 외곽에서 지을 수 있어요.</div>';
    /* 9-13차: 가방 · 거점 창고 · 고양이 도우미 */
    if (NH.P913) html += NH.P913.buildHTML();
    /* 9-10차: 순차 해금 · 점증 비용 사다리 */
    if (NH.Nyang910) html += NH.Nyang910.ladderHTML();
    /* 9-11차: 마을 거리 건물 3종 순차 해금 */
    if (NH.Nyang911) html += NH.Nyang911.streetHTML();
    return html;
  },

  /* ---------- 상점 ---------- */
  panelShop(){
    const s = NH.Progress.state;
    const tab = this.shopTab || 'gacha';
    let html = '<div class="tabs">' +
      [['gacha', '🔮 소환'], ['exchange', '🔄 교환소'], ['snack', '간식'], ['bless', '✨ 축복']].map(t => '<button data-act="shoptab" data-v="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>';
    if (tab === 'gacha'){
      const G = NH_DATA.GACHA;
      const free = s.freePullDay !== NH.Progress.todayKey();
      html += '<div class="gacha-box"><div class="gacha-chest">🎁</div><h3>무기 소환</h3>' +
        '<p>8단계 등급 · 천장 ' + G.PITY + '회 (현재 ' + s.pity + '/' + G.PITY + ')<br>3개 모으면 합성으로 다음 등급!</p>' +
        '<div class="n34-pity"><div class="n34-bar"><i style="width:' + Math.min(100, Math.round(s.pity / G.PITY * 100)) + '%"></i></div><small>' + s.pity + '/' + G.PITY + '</small></div>' +
        '<div class="pull-row">' +
        '<button class="pull" data-act="pull" data-n="1">' + (free ? '무료 1회' : '1회') + '<small>' + (free ? '오늘의 무료' : '💎' + G.COST1) + '</small></button>' +
        '<button class="pull ten" data-act="pull" data-n="10">10회<small>💎' + G.COST10 + '</small></button>' +
        '</div>' +
        '<div class="rates">' + NH_DATA.WEAPON.GRADES.map(g => '<div style="color:' + g.color + '"><b>' + g.name + '</b>' + g.weight + '%</div>').join('') + '</div>' +
        '</div>';
      html += '<div class="note">무료 1회는 매일 초기화됩니다. 10회 뽑기는 최소 고급 이상이 나올 확률이 높아요.</div>';
    } else if (tab === 'exchange'){
      for (const it of NH_DATA.SHOP){
        const can = s.gems >= it.cost.gem;
        html += '<div class="row"><div class="ico">' + it.icon + '</div><div class="mid"><b>' + it.name + '</b><small>' + it.desc + '</small></div>' +
          '<button class="buy ' + (can ? 'can' : 'cant') + '" data-act="buy" data-id="' + it.id + '">💎' + it.cost.gem + '</button></div>';
      }
      /* 9-10차: 반짝이 방울 · 냥이 우표 특별 교환 (5단계 해금) */
      if (NH.Nyang910){
        const n10 = NH.Nyang910.st();
        const open = NH.Nyang910.unlocked('shop2');
        html += '<div class="sec-title">특별 교환 · 반짝이 방울 ' + NH.Util.fmt(n10.sparkle) + ' · 냥이 우표 ' + NH.Util.fmt(n10.stamp) + '</div>';
        if (!open){
          html += '<div class="note" style="color:#9F1239">상점 특별 교환대 해금(목판 50 · 5단계) 후 열립니다.</div>';
        } else {
          for (const ex of NH_DATA.SPECIAL_EX){
            const have = ex.cur === 'sparkle' ? n10.sparkle : n10.stamp;
            const can = have >= ex.n;
            html += '<div class="row"><div class="ico">' + this.itemIcon(ex.cur === 'sparkle' ? 'sparkle_bell' : 'nyang_stamp') + '</div>' +
              '<div class="mid"><b>' + ex.name + '</b><small>' + (ex.cur === 'sparkle' ? '반짝이 방울' : '냥이 우표') + ' ' + ex.n + '개 → ' + ex.name + '</small></div>' +
              '<button class="buy ' + (can ? 'can' : 'cant') + '" data-act="n10_special" data-id="' + ex.id + '"' + (can ? '' : ' disabled') + '>' + ex.n + '개</button></div>';
          }
        }
      }
    } else if (tab === 'snack'){
      /* 9-13차: 퀵슬롯 안내 + 간식 상점 */
      if (NH.P913) html += NH.P913.quickHTML();
      html += NH.Nyang910 ? NH.Nyang910.shopHTML() : '';
    } else {
      html += '<div class="bcard"><div class="bhead"><div class="bico">✨</div><div class="bname"><b>축복 · XP 2배</b><small>20분 동안 경험치 2배 · 💎15</small></div></div>' +
        '<button class="big-btn alt" data-act="buy" data-id="buff">축복 받기</button></div>';
      html += '<div class="bcard"><div class="bhead"><div class="bico">🌱</div><div class="bname"><b>즉시 리젠</b><small>나무·광석을 모두 다시 자라게 · 💎6</small></div></div>' +
        '<button class="big-btn" data-act="buy" data-id="regen">즉시 리젠</button></div>';
      html += '<div class="bcard"><div class="bhead"><div class="bico">💗</div><div class="bname"><b>전체 회복</b><small>HP를 가득 채움 · 💎3</small></div></div>' +
        '<button class="big-btn alt" data-act="buy" data-id="heal">회복하기</button></div>';
    }
    return html;
  },

  onSheetClick(e){
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const s = NH.Progress.state;
    const act = b.dataset.act;
    NH.Audio.resume();
    /* 9-13차: 가방·창고·도우미·분해·오프라인 보상 */
    if (NH.P913 && NH.P913.onAct && NH.P913.onAct(act, b, e)) return;
    /* 9-11차: 마을 거리 건물 해금·교환 */
    if (NH.Nyang911 && NH.Nyang911.onAct && NH.Nyang911.onAct(act, b, e)) return;
    /* 9-10차: 제재소·간식 상점·특별 교환·순차 해금 액션 */
    if (NH.Nyang910 && NH.Nyang910.onAct && NH.Nyang910.onAct(act, b, e)) return;
    /* 9-8차: 도감 · 부화기 진입 */
    if (act === 'codex'){ if (this.sheetOpen) this.closeSheet(); this.showCodex(); return; }
    if (act === 'hatchOpen'){ if (this.sheetOpen) this.closeSheet(); NH.Pets.openHatch(true); return; }
    if (act === 'stat'){
      const n = s.statBulk === 'MAX' ? 500 : (s.statBulk || 1);
      NH.Progress.buyStat(b.dataset.id, n, s.statBulk === 'MAX');
      this.renderPanel();
    } else if (act === 'bulk'){
      s.statBulk = b.dataset.v === 'MAX' ? 'MAX' : parseInt(b.dataset.v, 10);
      this.renderPanel();
    } else if (act === 'autoequip'){
      NH.Progress.autoEquip();
    } else if (act === 'merge'){
      NH.Progress.mergeAll();
      this.renderPanel();
    } else if (act === 'autodis'){
      s.autoDisenchant = !s.autoDisenchant;
      NH.Progress.autoDisenchantNew();
      this.renderPanel();
    } else if (act === 'wd'){
      this.showWeapon(b.dataset.uid);
    } else if (act === 'slot'){
      const idx = parseInt(b.dataset.i, 10);
      const uid = s.equipped[idx];
      if (uid) this.showWeapon(uid);
      else { this.shopTab = this.shopTab; this.openSheet('weapons'); this.toast('아래 보유 무기를 탭해 장착하세요'); }
    } else if (act === 'lock'){
      NH.Progress.toggleTraitLock(parseInt(b.dataset.i, 10));
      this.renderPanel();
    } else if (act === 'reroll'){
      NH.Progress.rerollTraits();
      this.renderPanel();
    } else if (act === 'daily'){
      NH.Progress.claimDaily(b.dataset.id);
      this.renderPanel();
    } else if (act === 'build'){
      NH.Progress.build(b.dataset.id);
      this.renderPanel();
    } else if (act === 'barnup'){
      NH.Workers.upgradeBarn();
      this.renderPanel();
    } else if (act === 'shoptab'){
      this.shopTab = b.dataset.v;
      this.renderPanel();
    } else if (act === 'pull'){
      const n = parseInt(b.dataset.n, 10);
      const res = NH.Progress.pull(n);
      if (res) this.showGachaResult(res);
    } else if (act === 'buy'){
      if (b.dataset && b.dataset.id) this.buyShop(b.dataset.id);
      else { NH.Town.buy(b.dataset.v, 1); this.showMerchant('buy'); }
      this.renderPanel();
    } else if (act === 'bagTab'){
      this.bagTab = b.dataset.v;
      this.showBag();
    } else if (act === 'closeModal'){
      this.closeModal();
    } else if (act === 'forgeCraft'){
      this.forgeCraft();
    } else if (act === 'forgeUpgrade'){
      const eq = NH.Progress.state.equipped.map(uid => NH.Progress.weaponByUid(uid)).filter(Boolean);
      const best = eq.sort((a, b) => NH.Progress.weaponDps(b) - NH.Progress.weaponDps(a))[0];
      if (best) { NH.Progress.upgradeWeapon(best.uid); this.showForge(); }
    } else if (act === 'convert'){
      NH.Town.convert(b.dataset.v);
    } else if (act === 'toolup'){
      NH.Progress.upgradeTool(b.dataset.v);
      this.showForge();
    } else if (act === 'sell'){
      NH.Town.sell(b.dataset.v, b.dataset.n === 'all');
      this.showMerchant(this.merchTab || 'sell');
    } else if (act === 'merchTab'){
      this.merchTab = b.dataset.v;
      this.showMerchant(this.merchTab);
    } else if (act === 'exchange'){
      NH.Town.exchange(b.dataset.v);
      this.showMerchant('ex');
    } else if (act === 'p934craft'){
      if (NH.P934) NH.P934.open('craft');
    } else if (act === 'p934workers'){
      if (NH.P934) NH.P934.open('workers');
    } else if (act === 'craft'){
      NH.Town.craft(b.dataset.v);
      /* 모달을 닫지 않고 수량·버튼 즉시 갱신 */
      if (this._modalSource === 'factory') this.showFactory();
      else this.showMerchant('craft');
    } else if (act === 'buy'){
      NH.Town.buy(b.dataset.v, 1);
      this.showMerchant('buy');
    } else if (act === 'barnTake'){
      const k = b.dataset.v;
      const st = (NH.Progress.state.barn && NH.Progress.state.barn.stored) || {};
      const n = st[k] || 0;
      if (n > 0){
        delete NH.Progress.state.barn.stored[k];
        NH.Progress.addMat(k, n);
        if (NH.Workers) NH.Workers.updateBarnShelf(true);
        this.toast(this.itemName(k) + ' ×' + NH.Util.fmt(n) + ' 꺼냈습니다', 'good');
        NH.UI.updateAll();
        NH.Progress.save();
      }
      this.showBarn();
    } else if (act === 'openConverter'){
      this.showConverter();
    } else if (act === 'landMake'){
      const r = NH.Land && NH.Land.make(b.dataset.v);
      if (r != null) this.showLand(b.dataset.v);
    } else if (act === 'worldMapClose'){
      this.closeWorldMap();
    }
  },

  buyShop(id){
    const s = NH.Progress.state;
    const it = NH_DATA.SHOP.find(x => x.id === id);
    if (!it) return;
    if (s.gems < it.cost.gem){ NH.Audio.error(); this.toast('보석이 부족합니다', 'warn'); return; }
    s.gems -= it.cost.gem;
    const g = it.give;
    if (g.wood) NH.Progress.addResource('wood', g.wood);
    if (g.ore) NH.Progress.addResource('ore', g.ore);
    if (g.blue) NH.Progress.addBlue(g.blue);
    if (g.gold) NH.Progress.addGold(g.gold);
    if (g.heal) NH.Hero.heal(NH.Hero.maxHp);
    if (g.buff){ s.buffUntil = Math.floor(Date.now() / 1000) + 20 * 60; this.toast('✨ 20분간 XP 2배!', 'gold'); }
    if (g.respawn){
      let n = 0;
      for (const node of NH.World.nodes){
        if (!node.alive){ node.alive = true; node.hitsLeft = node.maxHits; node.group.userData.stump.visible = false; node.group.userData.top.visible = true; node.group.scale.setScalar(1); n++; }
      }
      for (const c of NH.World.chests){ if (!c.alive){ c.alive = true; c.hitsLeft = c.maxHits; c.group.visible = true; n++; } }
      this.toast('🌱 ' + n + '개 자원 노드 즉시 리젠!', 'good');
    }
    NH.Audio.buy();
    this.updateAll();
    NH.Progress.save();
  },

  /* ---------- 무기 상세 ---------- */
  showWeapon(uid){
    const w = NH.Progress.weaponByUid(uid);
    if (!w) return;
    const WP = NH_DATA.WEAPON;
    const g = WP.gradeById(w.grade);
    const fam = WP.familyById(w.baseId);
    const type = WP.typeOf(w);
    const cost = WP.upgradeCost(w);
    const eqSlot = NH.Progress.state.equipped.indexOf(uid);
    /* 9-7차: 장착 무기 대비 공격력·DPS·전투력 승강 비교 패널 */
    let cmp = '';
    if (eqSlot < 0 && NH.Progress.compareWeapon){
      const c = NH.Progress.compareWeapon(w);
      if (c && !c.self){
        const row = (label, d, unit) => {
          const cls = d > 0 ? 'up' : d < 0 ? 'down' : 'same';
          const sign = d > 0 ? '+' : d < 0 ? '-' : '';
          const arrow = d > 0 ? ' ▲' : d < 0 ? ' ▼' : '';
          return '<div class="cmp-row"><span>' + label + '</span><b class="' + cls + '">' + sign + NH.Util.fmt(Math.abs(d)) + (unit || '') + arrow + '</b></div>';
        };
        const head = c.empty ? '빈 무기 슬롯에 장착 시' : ('가장 약한 장착 무기 <em>' + WP.displayName(c.cur) + '</em> 교체 시');
        cmp = '<div class="cmp-panel"><div class="cmp-head">' + head + '</div>' +
          row('공격력', Math.round(c.dAtk)) +
          row('DPS', Math.round(c.dDps)) +
          row('전투력', c.dCp) +
          '</div>';
      }
    }
    const html = '' +
      '<div class="wd-head" style="--gc:' + g.color + '">' +
      '<div class="wd-ico">' + NH.Icons.weapon(w.baseId, WP.colorsOf(w).c1, w.grade, 40) + '</div>' +
      '<div><h2 style="text-align:left;margin:0">' + WP.displayName(w) + '</h2>' +
      '<div class="wd-sub" style="color:' + g.color + '">' + g.name + ' · ' + type.name + ' · Lv.' + w.level + '</div></div></div>' +
      cmp +
      '<div class="wd-stats">' +
      '<div><small>공격력</small><b>' + NH.Util.fmt(WP.damage(w)) + '</b></div>' +
      '<div><small>공격 간격</small><b>' + type.interval.toFixed(2) + 's</b></div>' +
      '<div><small>사거리</small><b>' + type.range.toFixed(1) + 'm</b></div>' +
      '<div><small>DPS</small><b>' + NH.Util.fmt(WP.dps(w)) + '</b></div>' +
      '</div>' +
      '<div class="note">' + type.desc + ' · 무기 한 자루당 독립 쿨타임으로 동시 공격합니다.</div>' +
      /* 9-8차: 컬러 스와치 염색 */
      (function(){
        const D = WP.DYES;
        let h = '<div class="dye-row"><span class="dye-label">염색</span>';
        for (const d of D){
          const on = (w.dye || 'base') === d.id;
          h += '<button class="dye-btn' + (on ? ' on' : '') + '" data-act="wdye" data-uid="' + uid + '" data-dye="' + d.id + '" title="' + d.name + '" style="background:' + d.swatch[0] + '">' +
            '<i></i><i class="half" style="background:' + d.swatch[1] + '"></i></button>';
        }
        const cur = WP.dyeById(w.dye);
        h += '<span class="dye-name">' + cur.name + '</span></div>';
        h += '<div class="note" style="margin-top:0">스와치를 누르면 3D 무기 색이 즉시 바뀌고 저장됩니다.</div>';
        return h;
      })() +
      '<div class="cost"><span>투자 골드 🪙' + NH.Util.fmt(w.investedGold) + '</span><span>투자 강화석 🔷' + NH.Util.fmt(w.investedBlueStones) + '</span></div>' +
      '<button class="big-btn" data-act="wup" data-uid="' + uid + '">⬆ 강화 Lv.' + (w.level + 1) + ' <small>🪙' + NH.Util.fmt(cost.gold) + ' 🔷' + cost.blue +
      ((NH.Nyang910 && NH.Nyang910.plankForEnhance && NH.Nyang910.plankForEnhance(w.level + 1) > 0) ? ' 🪵목판' + NH.Nyang910.plankForEnhance(w.level + 1) : '') + '</small></button>' +
      (eqSlot >= 0
        ? '<button class="big-btn alt" data-act="wunequip" data-slot="' + eqSlot + '">장착 해제</button>'
        : '<button class="big-btn alt" data-act="wequip" data-uid="' + uid + '">🗡️ 장착하기</button>') +
      '<button class="mini-btn" style="width:100%;margin-top:8px" data-act="wdown" data-uid="' + uid + '">♻️ 무손실 분해 (Lv.1 · 100% 환급)</button>' +
      '<button class="mini-btn" style="width:100%;margin-top:6px" data-act="wdis" data-uid="' + uid + '">🗑️ 완전 분해 (골드 환급)</button>';
    this.openModal(html);
  },

  /* ---------- 가챠 결과 ---------- */
  showGachaResult(results){
    this.gachaResults = results;
    const WP = NH_DATA.WEAPON;
    let cards = '';
    results.forEach((w, i) => {
      const g = WP.gradeById(w.grade);
      cards += '<div class="g" data-i="' + i + '" style="opacity:0;border-color:' + g.color + '"><span>' + NH.Icons.weapon(w.baseId, WP.colorsOf(w).c1, w.grade, 42) + '</span><i style="background:' + g.color + '"></i></div>';
    });
    const html = '<h2>🎁 소환 결과</h2><p>' + results.length + '회 소환 완료 · 탭하면 바로 장착/강화</p>' +
      '<div class="gres" id="gres">' + cards + '</div>' +
      '<button class="big-btn" data-act="skipReveal">결과 모두 보기 / 장착</button>';
    this.openModal(html, true);
    NH.Audio.gachaRise();
    let i = 0;
    const reveal = () => {
      const card = document.querySelector('#gres .g[data-i="' + i + '"]');
      if (card){
        card.style.opacity = '1';
        card.classList.add(NH_DATA.WEAPON.gradeById(results[i].grade).id.toLowerCase());
        NH.Audio.gachaReveal(NH_DATA.WEAPON.GRADES.findIndex(g => g.id === results[i].grade));
      }
      i++;
      if (i < results.length) this._revealT = setTimeout(reveal, 90);
      else this._revealDone = true;
    };
    this._revealDone = false;
    this._revealT = setTimeout(reveal, 120);
  },

  /* ---------- 유물 선택 ---------- */
  showRelicChoice(zone, choices){
    let cards = '';
    choices.forEach((r, i) => {
      cards += '<button class="relic" data-act="relic" data-id="' + r.id + '"><span class="ri">' + r.icon + '</span><div><b>' + r.name + '</b><small>' + r.desc + '</small></div></button>';
    });
    this.openModal('<h2>💠 유물 선택</h2><p>' + zone + '구역 보스 첫 처치 보상 · 하나를 고르세요</p><div class="relic-list">' + cards + '</div>');
  },


  /* ============================================================
   * 9-8차: 연속 처치 랠리 게이지
   * ============================================================ */
  updateRally(count, need, R){
    const chip = this.q('rallyChip');
    if (!chip) return;
    const n = Math.max(0, count || 0), N = need || 8;
    if (n <= 0){ chip.classList.add('hidden'); chip.classList.remove('hot'); }
    else {
      chip.classList.remove('hidden');
      chip.classList.toggle('hot', n >= N - 1);
    }
    const num = this.q('rallyNum'); if (num) num.textContent = n + '/' + N;
    const fill = this.q('rallyFill'); if (fill) fill.style.width = Math.round(Math.min(1, n / N) * 100) + '%';
  },

  /* ============================================================
   * 9-8차: 수집 도감 모달
   * ============================================================ */
  _dexIcon(kind){
    const S = 'stroke="#111827" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const W = (inner) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
    if (kind === 'weapons') return W('<path d="M13.4 2.6h7.8v7.8l-8.6 8.6-7.8-7.8z" fill="#BFDBFE" ' + S + '/><path d="M4.2 19.8l4.4-4.4" stroke="#F59E0B" stroke-width="2.6" stroke-linecap="round"/>');
    if (kind === 'pets') return W('<path d="M12 12.6c2.6 0 4.8 2 4.8 4.2 0 1.5-1.2 2.4-2.7 2.4-.9 0-1.4-.3-2.1-.3s-1.2.3-2.1.3c-1.5 0-2.7-.9-2.7-2.4 0-2.2 2.2-4.2 4.8-4.2z" fill="#FBCFE8" ' + S + '/><circle cx="6.9" cy="8.4" r="1.6" fill="#FBCFE8" ' + S + '/><circle cx="10.6" cy="5.9" r="1.6" fill="#FBCFE8" ' + S + '/><circle cx="14.2" cy="5.9" r="1.6" fill="#FBCFE8" ' + S + '/><circle cx="17.6" cy="8.6" r="1.6" fill="#FBCFE8" ' + S + '/>');
    if (kind === 'monsters') return W('<path d="M5.4 10.2c0-3.4 2.8-6 6.6-6s6.6 2.6 6.6 6v7.2l-2.6-1.6-2 1.6-2-1.6-2 1.6-2-1.6-2.4 1.6z" fill="#DDD6FE" ' + S + '/><circle cx="9.6" cy="10.4" r="1.5" fill="#4C1D95"/><circle cx="14.4" cy="10.4" r="1.5" fill="#4C1D95"/>');
    return W('<path d="M5 18.6c0-3.6 3.2-6.4 7-6.4s7 2.8 7 6.4c0 1.4-1 2.2-2.4 2.2H7.4C6 20.8 5 20 5 18.6z" fill="#BBF7D0" ' + S + '/><path d="M12 12.2V4.2" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round"/><path d="M12 8.4c-2.8 0-4-1.8-4-3.8 2.6 0 4 1.8 4 3.8zM12 6.4c2.8 0 4-1.8 4-3.8-2.6 0-4 1.8-4 3.8z" fill="#86EFAC" ' + S + '/>');
  },

  showCodex(){
    const C = NH.Codex;
    if (!C) return;
    const cats = C.cats();
    const b = C.bonus();
    let totalO = 0, totalT = 0;
    for (const c of cats){ totalO += c.owned; totalT += c.total; }
    const pct = totalT ? Math.round(totalO / totalT * 100) : 0;
    let html = '<h2>수집 도감</h2>' +
      '<div class="dex-head"><span class="dx-ico">' + this._dexIcon('mats') + '</span>' +
      '<div><b>냥이 대도감</b><small>공격력 +' + (b.atkPct * 100).toFixed(1) + '% · 체력 +' + (b.hpPct * 100).toFixed(1) + '% · 골드 +' + (b.goldPct * 100).toFixed(1) + '% (영구)</small></div>' +
      '<span class="dx-pct">' + pct + '%</span></div>';
    for (const c of cats){
      const p = c.total ? c.owned / c.total : 0;
      const ms = C.milestonesOf(c.owned, c.total);
      html += '<div class="dex-cat" style="--dc:' + c.color + '">' +
        '<div class="dc-top"><span class="dc-ico">' + this._dexIcon(c.key) + '</span>' + c.name +
        '<em>' + c.owned + '/' + c.total + '</em></div>' +
        '<div class="dc-bar"><i style="width:' + Math.round(p * 100) + '%"></i></div>' +
        '<div class="dc-ms">' +
        C.MILESTONES.map((m, i) => '<span class="' + (i < ms ? 'on' : '') + '">' + Math.round(m * 100) + '%<small>' + (c.key === 'mats' ? '+골드' : (c.key === 'pets' ? '+체력' : '+공격')) + '</small></span>').join('') +
        '</div>';
      /* 항목 목록 */
      let items = [];
      if (c.key === 'weapons'){
        items = C.weaponList().map(f => ({ id: f.id, name: f.name, on: NH.Progress.state.codex.indexOf(f.id) >= 0 }));
      } else if (c.key === 'pets'){
        items = C.petList().map(p => ({ id: p.id, name: p.name, on: NH.Pets.isOwned(p.id) }));
      } else if (c.key === 'monsters'){
        items = C.monsterList().map(m => ({ id: m.id, name: m.name, on: !!C.ensure().monsters[m.id] }));
      } else {
        items = C.matList().map(m => ({ id: m.id, name: m.name, on: !!C.ensure().mats[m.id] }));
      }
      html += '<div class="dex-items">' + items.map(it => '<span class="dex-chip' + (it.on ? ' on' : '') + '">' + (it.on ? '✓ ' : '· ') + it.name + '</span>').join('') + '</div>';
      html += '</div>';
    }
    html += '<div class="note">몬스터·재료는 처치·획득 시 자동 등록됩니다. 25/50/75/100%마다 영구 보너스가 추가됩니다.</div>';
    html += '<button class="big-btn alt" data-act="closeModal">닫기</button>';
    NH.UI.openModal(html, '수집 도감');
  },

  /* ---------- 프로필/설정/사망/치트 ---------- */
  showProfile(){
    const P = NH.Progress;
    const dps = P.equippedWeapons().reduce((a, w) => a + P.weaponDps(w), 0);
    const html = '<h2>🐱 냥이 기사 정보</h2><p>Lv.' + P.state.level + ' · CP ' + NH.Util.fmt(P.cp()) + '</p>' +
      '<div class="wd-stats">' +
      '<div><small>DPS</small><b>' + NH.Util.fmt(dps) + '</b></div>' +
      '<div><small>치명타</small><b>' + (P.critChance() * 100).toFixed(1) + '%</b></div>' +
      '<div><small>더블/트리플</small><b>' + (P.doubleChance() * 100).toFixed(0) + '/' + (P.tripleChance() * 100).toFixed(0) + '%</b></div>' +
      '<div><small>흡혈</small><b>' + (P.lifesteal() * 100).toFixed(1) + '%</b></div>' +
      '<div><small>최대 HP</small><b>' + NH.Util.fmt(P.maxHp()) + '</b></div>' +
      '<div><small>이동속도</small><b>×' + P.moveSpeedMul().toFixed(2) + '</b></div>' +
      '<div><small>가방</small><b>' + P.bagCap() + '칸</b></div>' +
      '<div><small>자석</small><b>' + P.magnetRange().toFixed(1) + 'm</b></div>' +
      '</div>' +
      '<div class="note">보유 무기 ' + P.state.weapons.length + '개 · 합성 가능 ' + P.mergeCandidates().length + '세트 · 도감 +' + (P.codexBonus() * 100).toFixed(0) + '% 공격력</div>' +
      '<button class="big-btn" data-act="closeModal">닫기</button>';
    this.openModal(html);
  },

  showSettings(){
    const s = NH.Progress.state;
    const K = 'stroke="#111827" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';
    const ico = {
      hit:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.4 6.2 6.2.4-4.8 4.2 1.5 6.2-5.3-3.3-5.3 3.3 1.5-6.2L3.4 9.2l6.2-.4z" fill="#FFD166" '+K+'/></svg>',
      cam:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7.4" width="12.4" height="9.2" rx="2.4" fill="#BAE6FD" '+K+'/><path d="M15.4 11.2l4.2-2.4v6.4l-4.2-2.4z" fill="#7DD3FC" '+K+'/><circle cx="9.2" cy="12" r="2.2" fill="#FFFBEB" '+K+'/></svg>',
      leaf:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 3.6c-8 0-14 4-14 10.2 0 2.2.7 4 1.8 5.4C10 15 13.4 12 18 10.2" fill="none" stroke="#3F8F7A" stroke-width="1.9" stroke-linecap="round"/><path d="M20.4 3.6c.6 4.6-1.4 8.6-5.2 10.6-2.4 1.2-5 1.4-7.4.8" fill="none" stroke="#3F8F7A" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>',
      sound:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4h3.2L12 5.6v12.8L7.2 14.6H4z" fill="#FFE9A8" '+K+'/><path d="M15.4 8.6a4.8 4.8 0 010 6.8M18 6a8.4 8.4 0 010 12" fill="none" stroke="#B45309" stroke-width="2" stroke-linecap="round"/></svg>',
      gear:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="3.4" fill="#FFFBEB" '+K+'/><path d="M12 2.8l1.9 2.3 3-.6.9 2.9 2.6 1.6-1.3 2.8 1.3 2.8-2.6 1.6-.9 2.9-3-.6-1.9 2.3-1.9-2.3-3 .6-.9-2.9-2.6-1.6L5.4 11.9 4.1 9.1l2.6-1.6.9-2.9 3 .6z" fill="#F2B33D" '+K+'/></svg>',
      save:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.6h11.2L20 7.4V20a.8.8 0 01-.8.8H5a.8.8 0 01-.8-.8V4.4A.8.8 0 015 3.6z" fill="#D9F6FF" '+K+'/><path d="M8 3.6v5.2h7V3.6M8 15.6h8" fill="none" '+K+'/></svg>'
    };
    const row = (k, title, sub, icon) =>
      '<div class="set-row"><i class="set-ico">' + icon + '</i>' +
      '<div class="set-mid"><b>' + title + '</b><small>' + sub + '</small></div>' +
      '<button class="n11-toggle' + (s[k] ? ' on' : '') + '" data-act="toggle" data-k="' + k + '" role="switch" aria-checked="' + (s[k] ? 'true' : 'false') + '" aria-label="' + title + '">' +
      '<i></i><span class="tg-state">' + (s[k] ? 'ON' : 'OFF') + '</span></button></div>';
    let html = '<h2 style="display:flex;align-items:center;justify-content:center;gap:7px">' + ico.gear + ' 설정</h2>' +
      '<p style="margin-bottom:10px">화면과 소리를 내 취향에 맞게 조절하세요.</p>' +
      '<div class="n11-set">' +
      '<div class="set-sec"><b>화면</b>' +
      row('dmgNumbers', '데미지 숫자', '화면에 피해량 표시', ico.hit) +
      row('shake', '카메라 쉐이크', '타격 연출 흔들림', ico.cam) +
      row('lowFx', '저사양 파티클', '파티클 수를 줄여 부드럽게', ico.leaf) +
      '</div>' +
      '<div class="set-sec"><b>소리</b>' +
      row('muted', '효과음', '타격·수집·알림 소리', ico.sound) +
      '</div>' +
      '<div class="set-sec"><b>세이브</b>' +
      '<div style="display:flex;align-items:center;gap:7px;margin-bottom:6px"><i class="set-ico">' + ico.save + '</i>' +
      '<div class="set-mid"><b>세이브 코드</b><small>길게 눌러 복사 · 다른 기기에서 불러오기</small></div></div>' +
      '<textarea id="saveCode" class="code-area" readonly>' + NH.Progress.exportCode() + '</textarea>' +
      '<textarea id="loadCode" class="code-area" placeholder="불러올 세이브 코드를 붙여넣으세요" style="margin-top:6px"></textarea>' +
      '<button class="big-btn alt" style="margin-top:8px" data-act="importSave">세이브 코드 불러오기</button>' +
      '</div>' +
      '</div>' +
      '<button class="big-btn" style="margin-top:12px" data-act="closeModal">닫기</button>';
    this.openModal(html);
  },

  showDeath(){
    const P = NH.Progress;
    const secs = Math.max(0, 3 - (NH.Game.elapsed - NH.Hero.deadAt));
    this.openModal('<h2>💫 쓰러졌습니다</h2><p>잃는 것은 없어요. 3초 뒤 마을에서 부활합니다.</p>' +
      '<div class="death-count" id="deathCount">' + Math.ceil(secs) + '</div>' +
      '<div class="btn-row">' +
      '<button class="mini-btn" data-act="goto" data-p="stats">⚔️ 스탯 강화</button>' +
      '<button class="mini-btn" data-act="goto" data-p="build">🏗️ 대장간</button>' +
      '<button class="mini-btn" data-act="reviveNow">💗 바로 부활</button></div>', true);
    this.deathTimer = setInterval(() => {
      const el = document.getElementById('deathCount');
      if (!el) { clearInterval(this.deathTimer); return; }
      const s = Math.max(0, 3 - (NH.Game.elapsed - NH.Hero.deadAt));
      el.textContent = Math.ceil(s);
      if (s <= 0) clearInterval(this.deathTimer);
    }, 200);
  },
  hideDeath(){ clearInterval(this.deathTimer); if (this.modalOpen) this.closeModal(); },

  toggleCheat(force){
    const on = force == null ? this.el.cheat.classList.contains('hidden') : force;
    this.el.cheat.classList.toggle('hidden', !on);
    if (on) NH.Input.locked = true;
    else NH.Input.locked = this.sheetOpen || this.modalOpen;
  },
  runCheat(kind, btn){
    const s = NH.Progress.state;
    if (kind === 'gold'){ NH.Progress.addGold(100000); this.toast('🪙 +100K', 'gold'); }
    if (kind === 'gems'){ NH.Progress.addGems(500); this.toast('💎 +500', 'gold'); }
    if (kind === 'stones'){ NH.Progress.addBlue(200); this.toast('🔷 +200', 'gold'); }
    if (kind === 'wood'){ NH.Progress.addResource('wood', 300); this.toast('🪵 +300', 'good'); }
    if (kind === 'ore'){ NH.Progress.addResource('ore', 200); this.toast('🪨 +200', 'good'); }
    if (kind === 'level'){ for (let i = 0; i < 10; i++) NH.Progress.addXp(NH_DATA.CURVE.xpReq(s.level)); this.toast('⭐ 레벨 +10', 'gold'); }
    if (kind === 'boss'){ const z = NH.Hero.pos.z > -34 ? 1 : NH.Hero.pos.z > -68 ? 2 : 3; NH.Enemies.spawnBoss(z); this.toast('👑 보스 소환', 'warn'); }
    if (kind === 'invincible'){ s.invincible = !s.invincible; btn.textContent = '🛡 무적: ' + (s.invincible ? 'ON' : 'OFF'); }
    if (kind === 'bag'){ const cap = NH.Progress.bagCap(); while (NH.Loot.bag.length < cap) NH.Loot.bag.push({ type: Math.random() < 0.6 ? 'gem' : 'coin', value: 5 }); this.updateBag(); this.toast('🎒 가방 채움', 'good'); }
    if (kind === 'reset'){ NH.Progress.reset(); location.reload(); }
    NH.UI.updateAll();
  },

  /* ---------- 모달 ---------- */
  openModal(html, ribbonTitle){
    this.el.modalCard.innerHTML = html;
    /* 리본 타이틀: 직접 지정이 없으면 <h2> 텍스트를 사용 */
    let title = (typeof ribbonTitle === 'string') ? ribbonTitle : null;
    if (!title){
      const m = String(html).match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
      if (m) title = m[1].replace(/<[^>]+>/g, '').trim();
    }
    const rb = this.q('modalRibbon');
    if (rb) rb.textContent = title || '냥이 무쌍';
    /* 리본과 중복되는 h2는 숨긴다 */
    const h2 = this.el.modalCard.querySelector('h2');
    if (h2 && title && h2.textContent.trim() === title.trim()) h2.style.display = 'none';
    this.el.modal.classList.remove('hidden');
    this.modalOpen = true;
    /* 10차: UI 클릭음(열기) */
    NH.Audio.ui('open');
    NH.Input.locked = true;
    this.el.joy.classList.add('hidden');
    NH.Input.move.x = 0; NH.Input.move.y = 0;
  },
  closeModal(){
    this.el.modal.classList.add('hidden');
    NH.Audio.ui('close');
    this.modalOpen = false;
    if (this._hatchModal && NH.Pets) NH.Pets._hintT = Math.min(NH.Pets._hintT || 0, -4);
    this._hatchModal = false;
    clearTimeout(this._revealT);
    NH.Input.locked = this.sheetOpen;
    /* 닫은 직후 같은 건물이 바로 다시 열지 않게 쿨타임 */
    this.sheetCooldown = NH.Game.elapsed + 3.0;
  },
  onModalClick(e){
    const b = e.target.closest('[data-act]');
    if (!b){
      const card = e.target.closest('#gres .g');
      if (card && this.gachaResults){
        const w = this.gachaResults[parseInt(card.dataset.i, 10)];
        if (w) { this.closeModal(); this.showWeapon(w.uid); }
      }
      return;
    }
    const act = b.dataset.act;
    /* 9-13차: 가방·창고·도우미·분해·오프라인 보상 */
    if (NH.P913 && NH.P913.onAct && NH.P913.onAct(act, b, e)) return;
    /* 9-11차: 마을 거리 건물 액션 */
    if (NH.Nyang911 && NH.Nyang911.onAct && NH.Nyang911.onAct(act, b, e)) return;
    /* 9-10차: 제재소·간식 상점·특별 교환 액션 */
    if (NH.Nyang910 && NH.Nyang910.onAct && NH.Nyang910.onAct(act, b, e)) return;
    /* 9-8차: 염색 · 도감 · 부화기 */
    if (act === 'wdye'){
      const uid = b.dataset.uid;
      NH.Progress.setWeaponDye(uid, b.dataset.dye);
      if (this.modalOpen) this.showWeapon(uid);
      if (NH.InvUI && NH.InvUI.open){ NH.InvUI.render(); NH.InvUI.refreshPreview(); }
      return;
    }
    if (act === 'codex'){ this.showCodex(); return; }
    if (act === 'hatchOpen'){ NH.Pets.openHatch(true); return; }
    if (act === 'hatchEgg'){
      const eggId = b.dataset.id;
      NH.Pets.hatchEgg(eggId);
      this.closeModal();
      return;
    }
    if (act === 'petToggle'){
      NH.Pets.toggleActive(b.dataset.id);
      return;
    }
    /* 모달에서도 쓰는 시트 액션은 시트 핸들러로 위임 */
    if (act === 'convert' || act === 'openConverter' || act === 'toolup' || act === 'sell' || act === 'merchTab' || act === 'exchange' || act === 'bagTab' || act === 'barnup'
        || act === 'craft' || act === 'buy' || act === 'barnTake'){
      this.onSheetClick(e);
      return;
    }
    if (act === 'closeModal') this.closeModal();
    else if (act === 'potionBrew'){
      this.potionBrew(b.dataset.v);
    } else if (act === 'hubLink'){
      const v = b.dataset.v;
      if (v === 'stats' || v === 'traits' || v === 'build'){ this.closeModal(); this.openSheet(v); }
      else if (v === 'forge'){ this.showForge(); }
      else if (v === 'pets'){ if (NH.Pets) NH.Pets.openHatch(true); }
    } else if (act === 'hubMap'){
      this.closeModal();
      this.toggleWorldMap();
    } else if (act === 'skipReveal'){
      clearTimeout(this._revealT);
      document.querySelectorAll('#gres .g').forEach((el, i) => {
        el.style.opacity = '1';
        const w = this.gachaResults[i];
        if (w) el.classList.add(NH_DATA.WEAPON.gradeById(w.grade).id.toLowerCase());
      });
      this._revealDone = true;
      b.textContent = '닫기';
      b.dataset.act = 'closeModal';
    } else if (act === 'relic'){
      const r = b.dataset.id;
      NH.Progress.applyRelic(r);
      const info = (() => { for (const z in NH_DATA.RELICS){ const f = NH_DATA.RELICS[z].find(x => x.id === r); if (f) return f; } return null; })();
      if (info) this.toast('💠 ' + info.name + ' 획득: ' + info.desc, 'gold');
      NH.FX.beam(NH.Hero.pos.clone(), '#ffd166', { height: 12, life: 0.9 });
      this.closeModal();
    } else if (act === 'toggle'){
      const k = b.dataset.k;
      const s = NH.Progress.state;
      s[k] = !s[k];
      NH.Progress.applySettings();
      if (b.classList && b.classList.contains('n11-toggle')){
        b.classList.toggle('on', !!s[k]);
        const lab = b.querySelector('.tg-state');
        if (lab) lab.textContent = s[k] ? 'ON' : 'OFF';
        b.setAttribute('aria-checked', s[k] ? 'true' : 'false');
      } else {
        b.textContent = (k === 'muted' ? (s.muted ? 'OFF' : 'ON') : (s[k] ? 'ON' : 'OFF'));
      }
      this.syncSound();
      NH.Progress.flush('settings');
    } else if (act === 'importSave'){
      const el = document.getElementById('loadCode');
      const code = el ? el.value : '';
      if (code && code.trim()){
        if (NH.Progress.importCode(code)){ this.toast('✅ 불러왔습니다', 'good'); setTimeout(() => location.reload(), 600); }
        else this.toast('❌ 코드가 올바르지 않습니다', 'warn');
      }
    } else if (act === 'wup'){
      NH.Progress.upgradeWeapon(b.dataset.uid);
      this.showWeapon(b.dataset.uid);
    } else if (act === 'wdown'){
      NH.Progress.downgradeWeapon(b.dataset.uid);
      this.showWeapon(b.dataset.uid);
    } else if (act === 'wdis'){
      NH.Progress.disenchantWeapon(b.dataset.uid);
      this.closeModal();
    } else if (act === 'wequip'){
      NH.Progress.equipWeapon(b.dataset.uid);
      this.closeModal();
    } else if (act === 'wunequip'){
      NH.Progress.unequipSlot(parseInt(b.dataset.slot, 10));
      this.closeModal();
    } else if (act === 'goto'){
      this.closeModal();
      this.openSheet(b.dataset.p);
    } else if (act === 'reviveNow'){
      NH.Hero.deadAt = NH.Game.elapsed - 5;
      this.closeModal();
    } else if (act === 'gotoCamp'){
      NH.Game.debug.teleport(0, 2.6);
      NH.UI.toast('🏕 마을로 귀환', 'good');
    } else if (act === 'landMake'){
      const r = NH.Land && NH.Land.make(b.dataset.v);
      if (r != null) this.showLand(b.dataset.v);
    }
    NH.UI.updateAll();
  },

  /* ================= 프레임 갱신 ================= */
  tick(dt){
    this.updateBars();
    this.updateBag();
    this.updateZone();
    /* 9-9차: 신단 버프 배지 */
    this.updateBuffBadges();
    /* 패널/모달이 열리면 수동 공격 입력을 놓는다 */
    if (this.sheetOpen || this.modalOpen) NH.Input.attackHeld = false;
    /* 미니맵 (약 8fps) */
    this.minimapTimer -= dt;
    if (this.minimapTimer <= 0){
      this.minimapTimer = 0.12;
      if (this.mmCtx) NH.World.drawMinimap(this.mmCtx, NH.Hero, NH.Enemies.list, NH.Enemies.boss, 120);
      this.updateBossTimer();
      this.updateNavDots();
    }
    /* 11차 C: 마을·외곽으로 돌아오면 보스 HP바 100% 숨김 */
    if (this.bossRef){
      try {
        const zid = NH.World.zoneAt(NH.Hero.pos.x, NH.Hero.pos.z);
        if (zid <= 0) this.hideBoss();
      } catch (e){}
    }
    this.updateArrows();
    this.updateHpBars();
    if (NH.Labels && NH.Labels.update) NH.Labels.update();
  },

  /* ================= 몬스터 머리 위 HP바 + Lv 이름표 ================= */
  /* 9-11차: 좌측 HUD(상단바·구역/가방 줄·좌측 스택)가 차지하는 화면 영역 */
  _hudBox(W){
    const now = NH.Game ? NH.Game.elapsed : 0;
    if (this._hudBoxCache && now - this._hudBoxAt < 0.4 && this._hudBoxCache.w === W) return this._hudBoxCache;
    let top = 92, right = 0, bottom = 92;
    try {
      const t = document.querySelector('.hud-top');
      const sub = document.querySelector('.hud-sub');
      const left = document.getElementById('hudLeft');
      const tr = t ? t.getBoundingClientRect() : null;
      const sr = sub ? sub.getBoundingClientRect() : null;
      const lr = left ? left.getBoundingClientRect() : null;
      top = Math.max(tr ? tr.bottom : 0, sr ? sr.bottom : 0) + 6;
      if (lr) { bottom = lr.bottom + 6; right = lr.right + 8; }
    } catch (e){}
    this._hudBoxCache = { top, right, bottom, w: W };
    this._hudBoxAt = now;
    return this._hudBoxCache;
  },

  updateHpBars(){
    const layer = this.el.hpBars;
    if (!layer) return;
    const cam = NH.World.camera;
    const W = layer.clientWidth || 390, H = layer.clientHeight || 844;
    const v = this._hpV || (this._hpV = new THREE.Vector3());
    const seen = new Set();
    const pl = NH.Progress.state.level;
    /* 9-5차: 가까운 순 최대 14개 — 살아있는 모든 몬스터에 Lv.XX 이름표 */
    const list = this._hpList || (this._hpList = []);
    list.length = 0;
    const hx = NH.Hero.pos.x, hz = NH.Hero.pos.z;
    for (const e of NH.Enemies.list){
      if (!e.alive) continue;
      const dx = e.pos.x - hx, dz = e.pos.z - hz;
      const d2 = dx * dx + dz * dz;
      if (d2 > 576) continue;                 /* 24m 이내 */
      list.push({ e, d2 });
    }
    list.sort((a, b) => a.d2 - b.d2);
    const MAXP = 8;
    for (let i = 0; i < list.length && i < MAXP; i++){
      const e = list[i].e;
      v.copy(e.pos);
      v.y = (e.topY || 1.6) + 0.4;
      v.project(cam);
      if (v.z > 1) continue;
      const x = (v.x * 0.5 + 0.5) * W;
      const y = (-v.y * 0.5 + 0.5) * H;
      /* 화면 가장자리에서 이름표가 반쯤 잘리지 않게 안쪽 여백 확보 */
      const MARGIN = (e.isElite || e.isSig || e.isBoss) ? 54 : 32;
      /* 9-11차: 상단 HUD·좌측 HUD 스택 영역을 침범하면 이름표를 숨긴다 */
      const hb = this._hudBox(W);
      if (x < MARGIN || x > W - MARGIN || y > H - 150 || y < hb.top) continue;
      if (x < hb.right && y < hb.bottom) continue;
      let rec = this.hpMap.get(e);
      if (!rec){
        const d = document.createElement('div');
        d.innerHTML = '<b></b><i></i><em class="nm"></em>';
        layer.appendChild(d);
        rec = { el: d, ghost: 1, i: d.querySelector('i'), b: d.querySelector('b'), nm: d.querySelector('.nm'), cls: '' };
        this.hpMap.set(e, rec);
      }
      const bal = NH_DATA.balance(pl, e.lv);
      const cls = 'hpb' + (e.isElite ? ' elite' : '') + (e.isSig ? ' sig' : '') + (e.isBoss ? ' boss' : '') +
        (e.hp < e.maxHp - 0.01 ? ' hurt' : '') + ' st-' + bal.state;
      if (rec.cls !== cls){ rec.el.className = cls; rec.cls = cls; }
      const nm = e.name || (e.def && e.def.name) || '몬스터';
      const lab = 'Lv.' + e.lv + ' ' + nm;
      if (rec.nm.textContent !== lab) rec.nm.textContent = lab;
      const ratio = Math.max(0, e.hp / e.maxHp);
      rec.i.style.width = (ratio * 100).toFixed(1) + '%';
      if (rec.ghost < ratio) rec.ghost = ratio;
      else rec.ghost += (ratio - rec.ghost) * 0.06;
      rec.b.style.width = (Math.max(ratio, rec.ghost) * 100).toFixed(1) + '%';
      rec.el.style.left = x.toFixed(0) + 'px';
      rec.el.style.top = y.toFixed(0) + 'px';
      seen.add(e);
    }
    for (const [k, rec] of this.hpMap){
      if (!seen.has(k) || !k.alive){ rec.el.remove(); this.hpMap.delete(k); }
    }
  },

  updateArrows(){
    const targets = [];
    const hero = NH.Hero;
    const cam = NH.World.camera;
    /* 가방 가득 → 상점 납품소 */
    if (NH.Loot.isFull()){
      const st = NH.World.town && NH.World.town.delivery ? NH.World.town.delivery : { x: -8.8, z: -7.2 };
      targets.push({ pos: new THREE.Vector3(st.x, 1, st.z), label: '상점 납품소', color: '#5ff0c6', cam: true });
    }
    /* 보스 */
    if (NH.Enemies.boss && NH.Enemies.boss.alive) targets.push({ pos: NH.Enemies.boss.pos.clone().setY(2), label: '보스', color: '#ff5d78' });
    /* 퀘스트 대상 (노란색 유도 화살표) */
    const q = NH.Progress.quest();
    if (q){
      if (q.type === 'wood' || q.type === 'ore'){
        const woodQ = q.type === 'wood';
        let best = null, bd = 1e9;
        for (const n of NH.World.nodes){
          if (!n.alive) continue;
          if (woodQ ? !NH.World.isTreeKind(n.kind) : n.kind !== 'ore') continue;
          const d = Math.hypot(n.x - hero.pos.x, n.z - hero.pos.z);
          if (d < bd){ bd = d; best = n; }
        }
        if (best) targets.push({ pos: new THREE.Vector3(best.x, 1.5, best.z), label: woodQ ? '나무' : '광석', color: '#ffd166' });
      } else if (q.type === 'kill'){
        let best = null, bd = 1e9;
        for (const e of NH.Enemies.list){
          if (!e.alive) continue;
          const d = Math.hypot(e.pos.x - hero.pos.x, e.pos.z - hero.pos.z);
          if (d < bd){ bd = d; best = e; }
        }
        if (best) targets.push({ pos: best.pos.clone().setY(1.6), label: '몬스터', color: '#ffd166' });
      } else if (q.type === 'supply'){
        if (NH.Progress.state.wood >= 1 && NH.World.town){
          targets.push({ pos: new THREE.Vector3(NH.World.town.forge.x, 1.8, NH.World.town.forge.z), label: '대장간 부지', color: '#ffd166', cam: true });
        } else {
          this._questWoodArrow = true;
        }
      } else if (q.type === 'build'){
        const need = q.target === 1 ? 'forge' : q.target === 2 ? 'warehouse' : 'altar';
        const b = NH.World.buildings[need];
        if (b) targets.push({ pos: new THREE.Vector3(b.x, 2.2, b.z), label: '건설', color: '#ffd166', cam: true });
      } else if (q.type === 'boss' && NH.Progress.state.zoneMax >= q.target){
        const bz = NH_DATA.ZONES[q.target - 1].boss;
        const gate = new THREE.Vector3(bz.x, 1.5, bz.z);
        targets.push({ pos: gate, label: '보스', color: '#ffd166' });
      }
    }
    const W = this.el.arrows.clientWidth || 390, H = this.el.arrows.clientHeight || 844;
    const visible = [];
    for (const t of targets){
      const v = t.pos.clone().project(cam);
      const onScreen = v.z < 1 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.85;
      if (onScreen && !t.cam) continue;
      if (onScreen && t.cam && NH.Loot.isFull()) continue;
      const dx = v.x, dy = -v.y;
      visible.push({ t, dx, dy, dist: Math.round(Math.hypot(t.pos.x - hero.pos.x, t.pos.z - hero.pos.z)) });
    }
    visible.sort((a, b) => a.dist - b.dist);
    const html = [];
    for (const item of visible.slice(0, 3)){
      const ang = Math.atan2(item.dy, item.dx);
      const rx = W / 2 - 70, ry = H / 2 - 130;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const tt = Math.min(Math.abs(rx / (ca || 1e-4)), Math.abs(ry / (sa || 1e-4)));
      let cx = W / 2 + ca * tt, cy = H * 0.5 + sa * tt;
      /* 9-9차: 우즈 버튼 열·힌트·구역 배지를 피하는 안전 밴드 */
      cy = Math.max(232, Math.min(cy, H - 330));
      cx = Math.max(76, Math.min(cx, W - 104));
      /* 9-10차: 중앙 시야를 가리지 않게 좌/우 가장자리 밴드로 밀어낸다 */
      if (cx > W * 0.34 && cx < W * 0.66){
        cx = (cx < W / 2) ? W * 0.28 : W * 0.72;
      }
      if (cy > H * 0.42 && cy < H * 0.62 && cx > W * 0.2 && cx < W * 0.8){
        cy = H * 0.40;
      }
      const dock = !!item.t.cam;
      const deg = Math.round((ang * 180 / Math.PI) / 15) * 15;
      html.push('<div class="oarrow' + (dock ? ' dock' : '') + '" style="' + (dock ? '' : 'left:' + cx.toFixed(0) + 'px;top:' + cy.toFixed(0) + 'px;') + 'border-color:' + item.t.color + '">' +
        '<svg class="oa-dir" viewBox="0 0 12 12" style="transform:rotate(' + deg + 'deg)"><path d="M2.4 1.4L10.4 6 2.4 10.6z" fill="currentColor"/></svg>' +
        '<span style="color:' + item.t.color + '">' + item.t.label + ' ' + item.dist + 'm</span></div>');
    }
    const h = html.join('');
    if (this.el.arrows.innerHTML !== h) this.el.arrows.innerHTML = h;
  }
};
