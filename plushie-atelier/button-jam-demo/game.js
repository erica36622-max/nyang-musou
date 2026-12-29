/* ══════════════════════════════════════════════════════════════════════════
   Button Jam: Stitched — 실사 보석 단추 × 실(Tension & Snip) × Matter.js 물리 추락 퍼즐
   - 판(plate)은 Matter.js 강체. 판 위 단추 하나하나가 '핀(Constraint)'.
   - 핀이 0개가 된 판은 진짜 중력으로 빙글 돌며 화면 아래로 추락.
   - 실(thread)은 두 단추를 팽팽한 베지어로 묶음: 한쪽을 뽑으면 팅~ 끊어지고
     반대쪽 판에 물리 토크가 가해짐. 황금 가위로 실을 싹둑 자르면 양끝 단추가 함께 뽑힘.
   - 인형(STITCHED NO.0)은 게임판에 0% 노출. 봉인 열쇠 3/3 → ??? 봉인 상자 언박싱에서만!
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const M = window.Matter;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const nowMs = () => performance.now();
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const fmtTime = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ════════════════ constants ════════════════ */
const PW = 360, PH = 480, R = 24, HITR = 32;
const SAVE_KEY = 'plushie_button_jam_v1';
const TEMP_BASE = 5, TEMP_MAX = 8, VIS_BOXES = 3;
const GRAV = 0.0023;                     // force/mass unit: Matter applies force*delta^2 (delta~16.66) -> ~0.64 px/step^2
const STAGES = window.BJ_STAGES || [];
const COLORS = ['red', 'blue', 'green', 'amber', 'purple', 'pink'];
const COLOR = {
  red:    { ko: '루비',     en: 'RUBY',        c: '#b3182b', cL: '#e2455a', cD: '#4a0810', glow: '#ff5a6a' },
  blue:   { ko: '사파이어', en: 'SAPPHIRE',    c: '#1f45b0', cL: '#4a78e8', cD: '#0a1740', glow: '#5b8cff' },
  green:  { ko: '에메랄드', en: 'EMERALD',     c: '#127a4c', cL: '#35b980', cD: '#06301c', glow: '#3fe89a' },
  amber:  { ko: '토파즈',   en: 'TOPAZ',       c: '#d08610', cL: '#ffc14a', cD: '#5a3206', glow: '#ffcc55' },
  purple: { ko: '자수정',   en: 'AMETHYST',    c: '#6a2fa8', cL: '#a468e8', cD: '#2a0e4a', glow: '#b57bff' },
  pink:   { ko: '로즈쿼츠', en: 'ROSE QUARTZ', c: '#d8809a', cL: '#ffb8cc', cD: '#6a2a3e', glow: '#ffb0c8' }
};
const THREAD_COLOR = { gold: '#eab94e', teal: '#3ec7b2', rose: '#e2668e' };
const ITEM_COST = { scissors: 60, hole: 40, undo: 35 };
const BTNURL = {}; COLORS.forEach(c => BTNURL[c] = 'assets/buttons/btn_' + c + '.png');

/* ════════════════ i18n ════════════════ */
const I18N = {
  ko: {
    how1: '단추를 탭해 뽑아요', how1s: '같은 색 상자 3칸을 채우면 탁! 닫히고 새 상자 등장',
    how2: '실은 팅~, 판은 우르르~ 쿵!', how2s: '마지막 단추가 뽑히면 판이 떨어져 아래 단추가 드러나요',
    how3: '황금 가위로 실을 싹둑!', how3s: '실을 자르면 양끝 단추가 함께 뽑혀 연쇄 추락',
    btn_codex: '봉인 상자 도감', btn_continue: '계속하기', btn_retry: '다시 하기', btn_menu: '스테이지 선택', btn_close: '닫기',
    btn_undo_use: '되돌리기 사용 (−1)', start_stage: 'STAGE {n} 시작',
    dock_sc: '황금 가위', dock_hole: '구멍 +1', dock_undo: '되돌리기', dock_codex: '봉인 상자',
    temp_lab: '임시 구멍', box_done: '완료',
    stage_sub: 'STAGE {n} · {name}',
    t_covered: '위 판에 가려진 단추예요', t_thread: '실은 황금 가위로만 끊을 수 있어요',
    t_sc_on: '팽팽한 실을 탭하거나 스와이프 → 싹둑!',
    t_temp_warn: '임시 구멍이 거의 꽉 찼어요!',
    t_no_undo: '지금은 되돌릴 수 없어요', t_undo_done: '한 단계 되돌렸어요',
    t_hole_add: '임시 구멍 +1칸', t_hole_max: '임시 구멍은 8칸까지예요',
    t_need_coins: '금화가 부족해요', t_bought: '{item} 구매 완료!', t_ad: '금화 +30 받았어요',
    t_fever: '콤보 피버! 보너스 흡입', t_vortex: '보너스 흡입!', t_locked: '아직 잠긴 스테이지예요',
    combo_fever: '보너스 흡입', combo_txt: 'COMBO ×{n}',
    f_tak: '탁!', f_ting: '팅~', f_snip: '싹둑!', f_clack: '찰칵!', f_crash: '쿵!',
    st_score: '점수', st_boxes: '완성 상자', st_time: '시간', st_stage: '스테이지',
    clear_title: 'STAGE CLEAR', clear_keys: '봉인 열쇠 {n}/3', clear_go_box: '봉인 상자 열기', clear_go_next: '다음 스테이지', clear_go_menu: '스테이지 선택',
    fail_title: '임시 구멍이 가득 찼어요!', fail_sub: '실이 엉켜 버렸어요',
    shop_title: '아틀리에 상점', shop_wallet: '보유 금화',
    shop_sc_n: '황금 가위', shop_sc_d: '실을 싹둑! 양끝 단추가 함께 뽑혀요', shop_hole_n: '임시 구멍 +1', shop_hole_d: '이번 판 임시 구멍 1칸 추가 (최대 8칸)',
    shop_undo_n: '되돌리기', shop_undo_d: '직전에 뽑은 단추를 되돌려요', shop_ad_n: '광고 보고 금화 받기', shop_ad_d: '짧은 광고 체험 후 금화 +30',
    shop_own: '보유 {n}', shop_buy: '구매', shop_watch: '보기',
    codex_title: '봉인 상자', codex_sub: '열쇠 3개를 모으면 인형이 깨어나요', codex_keys: '봉인 열쇠 {n}/3', codex_locked_t: '??? — 열쇠 3개를 모아 봉인을 풀면 깨어나요.', codex_got_t: '{name} · {tag}',
    unbox_title: '??? 봉인 상자', unbox_reg: 'STITCHED NO.0 — 도감 등록!', unbox_s1: '상자가 흔들리고 있어요…', unbox_s2: '봉인이 풀렸어요!', unbox_new: '새 인형!', unbox_dupe: '이미 만난 인형 — 다시 만났어요!',
    intro_keys: '봉인 열쇠 <b>{k}/3</b> · 봉인 상자 <b>{c}/11</b>'
  },
  en: {
    how1: 'Tap a gem button to pluck it', how1s: 'Fill a matching box 3/3 — CLACK! the lid shuts, a new box slides in',
    how2: 'Threads twang~, plates CRASH down!', how2s: 'Pull the last button on a plate and it falls, revealing what was hidden',
    how3: 'Golden scissors — snip the thread!', how3s: 'Both tied buttons pop out at once and plates chain-fall',
    btn_codex: 'Seal Box Codex', btn_continue: 'Continue', btn_retry: 'Retry', btn_menu: 'Stage Select', btn_close: 'Close',
    btn_undo_use: 'Use Undo (−1)', start_stage: 'Start Stage {n}',
    dock_sc: 'Scissors', dock_hole: 'Hole +1', dock_undo: 'Undo', dock_codex: 'Seal Box',
    temp_lab: 'Spare', box_done: 'DONE',
    stage_sub: 'STAGE {n} · {name}',
    t_covered: 'Hidden under a plate', t_thread: 'Only golden scissors can cut a thread',
    t_sc_on: 'Tap or swipe a taut thread to snip!',
    t_temp_warn: 'Spare holes almost full!',
    t_no_undo: "Can't undo right now", t_undo_done: 'One step undone',
    t_hole_add: 'Spare hole +1', t_hole_max: 'Max 8 spare holes',
    t_need_coins: 'Not enough coins', t_bought: '{item} purchased!', t_ad: '+30 coins received',
    t_fever: 'Combo Fever! Bonus suction', t_vortex: 'Bonus suction!', t_locked: 'Still a locked stage',
    combo_fever: 'Bonus Suction', combo_txt: 'COMBO ×{n}',
    f_tak: 'CLACK!', f_ting: 'TWANG~', f_snip: 'SNIP!', f_clack: 'CLICK!', f_crash: 'THUD!',
    st_score: 'SCORE', st_boxes: 'BOXES', st_time: 'TIME', st_stage: 'STAGE',
    clear_title: 'STAGE CLEAR', clear_keys: 'Seal Key {n}/3', clear_go_box: 'Open Seal Box', clear_go_next: 'Next Stage', clear_go_menu: 'Stage Select',
    fail_title: 'Spare holes are full!', fail_sub: 'The thread got tangled',
    shop_title: 'Atelier Shop', shop_wallet: 'Coins',
    shop_sc_n: 'Golden Scissors', shop_sc_d: 'Snip a thread — both tied buttons pop out', shop_hole_n: 'Spare Hole +1', shop_hole_d: 'Add 1 spare hole this run (max 8)',
    shop_undo_n: 'Undo', shop_undo_d: 'Take back the last plucked button', shop_ad_n: 'Watch Ad for Coins', shop_ad_d: 'Short ad trial, then +30 coins',
    shop_own: 'Own {n}', shop_buy: 'Buy', shop_watch: 'Watch',
    codex_title: 'Seal Box', codex_sub: 'Collect 3 keys to wake a plushie', codex_keys: 'Seal Key {n}/3', codex_locked_t: '??? — collect 3 keys to break the seal.', codex_got_t: '{name} · {tag}',
    unbox_title: '??? Sealed Box', unbox_reg: 'STITCHED NO.0 — registered!', unbox_s1: 'The box is shaking…', unbox_s2: 'The seal is broken!', unbox_new: 'New plushie!', unbox_dupe: 'A plushie you already met — reunited!',
    intro_keys: 'Seal Keys <b>{k}/3</b> · Seal Box <b>{c}/11</b>'
  }
};

/* ════════════════ save ════════════════ */
function defaultSave() { return { v: 1, lang: 'ko', muted: false, coins: 40, items: { scissors: 2, hole: 1, undo: 2 }, keys: 0, plushies: [], unlocked: 1, cleared: {}, best: {}, lastStage: 0 }; }
let save = defaultSave();
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) { const p = JSON.parse(raw); const d = defaultSave(); save = Object.assign(d, p, { items: Object.assign(d.items, p.items || {}) }); }
} catch (e) { /* ignore */ }
let saveT = 0;
function saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
function saveSoon() { if (saveT) return; saveT = setTimeout(() => { saveT = 0; saveNow(); }, 300); }
function t(key, vars) {
  let s = (I18N[save.lang] && I18N[save.lang][key]) || I18N.ko[key] || key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}
const stName = (st) => save.lang === 'en' ? st.en : st.ko;
function applyI18n() {
  document.documentElement.lang = save.lang === 'ko' ? 'ko' : 'en';
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  $('#tempLab').textContent = t('temp_lab');
}

/* ════════════════ audio (Web Audio ASMR) ════════════════ */
const sfx = (function () {
  let ac = null, master = null;
  function ctxOn() {
    if (!ac) { try { const AC = window.AudioContext || window.webkitAudioContext; ac = new AC(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); } catch (e) { ac = null; } }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function ok() { if (save.muted) return null; return ctxOn(); }
  function tone(o) {
    if (!ok()) return;
    const t0 = ac.currentTime + (o.delay || 0), dur = o.dur || 0.15, a = o.att || 0.005, v = o.vol || 0.25;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + a + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + dur);
    osc.connect(g); g.connect(master); osc.start(t0); osc.stop(t0 + a + dur + 0.03);
  }
  function noise(o) {
    if (!ok()) return;
    const t0 = ac.currentTime + (o.delay || 0), dur = o.dur || 0.08;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const flt = ac.createBiquadFilter(); flt.type = o.type || 'bandpass';
    flt.frequency.setValueAtTime(o.freq || 1200, t0);
    if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    flt.Q.value = o.q || 1;
    const g = ac.createGain(); g.gain.setValueAtTime(o.vol || 0.25, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(master); src.start(t0);
  }
  return {
    unlock() { ctxOn(); },
    pluck(k) { const v = k || 1; tone({ f: 540, f2: 180, type: 'sine', dur: 0.09, vol: 0.26 * v }); tone({ f: 1080, f2: 420, type: 'triangle', dur: 0.05, vol: 0.09 * v }); noise({ freq: 2600, q: 1.2, dur: 0.025, vol: 0.10 * v }); },
    clack() { tone({ f: 1500, f2: 760, type: 'square', dur: 0.028, vol: 0.085 }); tone({ f: 210, f2: 120, type: 'sine', dur: 0.07, vol: 0.22 }); noise({ freq: 2300, q: 2.2, dur: 0.03, vol: 0.26 }); },
    clack2() { tone({ f: 900, f2: 520, type: 'triangle', dur: 0.03, vol: 0.08 }); noise({ freq: 1400, q: 1.5, dur: 0.03, vol: 0.13 }); },
    boxClose() { tone({ f: 130, f2: 62, type: 'sine', dur: 0.11, vol: 0.4 }); noise({ type: 'lowpass', freq: 700, q: 0.8, dur: 0.06, vol: 0.28 }); },
    slide() { noise({ freq: 500, to: 900, q: 0.9, dur: 0.2, vol: 0.12 }); },
    ting() { tone({ f: 1320, f2: 1290, type: 'triangle', dur: 0.36, vol: 0.15 }); tone({ f: 2650, f2: 2580, type: 'sine', dur: 0.2, vol: 0.055 }); tone({ f: 1760, f2: 1730, type: 'sine', dur: 0.28, vol: 0.07, delay: 0.012 }); noise({ type: 'highpass', freq: 5000, dur: 0.012, vol: 0.1 }); },
    snip() { noise({ type: 'highpass', freq: 4200, q: 1, dur: 0.03, vol: 0.3 }); noise({ freq: 1900, q: 1.4, dur: 0.05, vol: 0.26, delay: 0.045 }); tone({ f: 2400, f2: 1200, type: 'sine', dur: 0.02, vol: 0.06 }); },
    wobble() { tone({ f: 160, f2: 120, type: 'sine', dur: 0.06, vol: 0.1 }); noise({ type: 'lowpass', freq: 500, dur: 0.05, vol: 0.08 }); },
    fall() { noise({ type: 'lowpass', freq: 420, to: 80, q: 0.7, dur: 0.42, vol: 0.34 }); tone({ f: 96, f2: 52, type: 'sine', dur: 0.1, vol: 0.3, delay: 0.05 }); tone({ f: 82, f2: 46, type: 'sine', dur: 0.1, vol: 0.32, delay: 0.15 }); tone({ f: 74, f2: 42, type: 'sine', dur: 0.12, vol: 0.34, delay: 0.25 }); },
    thud() { tone({ f: 88, f2: 38, type: 'sine', dur: 0.2, vol: 0.5 }); noise({ type: 'lowpass', freq: 280, q: 0.7, dur: 0.09, vol: 0.3 }); },
    fever() { [523, 659, 880].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.16, vol: 0.12, delay: i * 0.06 })); },
    key() { [659, 784, 988, 1319].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.2, vol: 0.14, delay: i * 0.085 })); },
    unbox() { [392, 523, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.24, vol: 0.14, delay: i * 0.07 })); },
    fanfare() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.25, vol: 0.12, delay: i * 0.06 })); },
    fail() { [330, 262, 196].forEach((f, i) => tone({ f, type: 'sawtooth', f2: f * 0.8, dur: 0.28, vol: 0.09, delay: i * 0.14 })); },
    click() { noise({ freq: 1800, q: 1, dur: 0.02, vol: 0.1 }); tone({ f: 700, f2: 900, type: 'sine', dur: 0.03, vol: 0.06 }); },
    buy() { tone({ f: 1568, type: 'triangle', dur: 0.12, vol: 0.12 }); tone({ f: 2093, type: 'triangle', dur: 0.2, vol: 0.1, delay: 0.07 }); }
  };
})();

/* ════════════════ images ════════════════ */
const BTN = {};           // color -> {img, side}
let CHARS = [];
let ready = false;
function makeSide(img) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, 128, 128);
  g.globalCompositeOperation = 'source-in';
  const gr = g.createLinearGradient(0, 0, 128, 128);
  gr.addColorStop(0, '#a37a34'); gr.addColorStop(0.45, '#6b4a1c'); gr.addColorStop(1, '#2a1a08');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
}
function loadAll() {
  const ps = COLORS.map(c => new Promise(res => {
    const img = new Image(); img.src = BTNURL[c];
    img.onload = () => { BTN[c] = { img, side: makeSide(img) }; res(); };
    img.onerror = () => res();
  }));
  const pc = fetch('assets/chars/chars_meta.json').then(r => r.json()).then(j => { CHARS = j; }).catch(() => {});
  return Promise.all(ps.concat([pc, document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve()])).then(() => { ready = true; });
}

/* ════════════════ view / layout ════════════════ */
const canvas = $('#game'), ctx = canvas.getContext('2d');
const view = { s: 1, ox: 0, oy: 0, left: 0, top: 0, w: 0, h: 0, dpr: 1 };
function layout() {
  const h = $('#playHost').getBoundingClientRect();
  view.left = h.left; view.top = h.top; view.w = h.width; view.h = h.height;
  view.s = Math.min(h.width / PW, h.height / PH);
  view.ox = (h.width - PW * view.s) / 2; view.oy = (h.height - PH * view.s) / 2;
  view.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const cw = Math.round(window.innerWidth * view.dpr), ch = Math.round(window.innerHeight * view.dpr);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  canvas.style.width = window.innerWidth + 'px'; canvas.style.height = window.innerHeight + 'px';
}
function d2c(x, y) { return { x: view.left + view.ox + x * view.s, y: view.top + view.oy + y * view.s }; }
function c2d(cx, cy) { return { x: (cx - view.left - view.ox) / view.s, y: (cy - view.top - view.oy) / view.s }; }
function elCenterDesign(el) { const r = el.getBoundingClientRect(); return c2d(r.left + r.width / 2, r.top + r.height / 2); }
function spriteQ() { return clamp(view.dpr * view.s * 1.12, 1.3, 2.4); }

/* ════════════════ run state ════════════════ */
let run = null, engine = null, world = null;
const ptr = { down: false, x: 0, y: 0, x0: 0, y0: 0, mode: null, swipe: [], inside: false };
let modalBack = null;
let introSel = 0;
let unboxChar = null, unboxNew = false;

/* ════════════════ dom refs ════════════════ */
const boxRowEl = $('#boxRow'), tempHostEl = $('#tempHost'), tempRowEl = $('#tempRow'), overlay = $('#overlay');
const boxEl = (i) => boxRowEl.children[i];
const boxSlotEl = (i, k) => { const e = boxRowEl.children[i]; return e ? e.querySelectorAll('.bs')[k] : null; };
const tempEl = (k) => tempHostEl.children[k];

/* ════════════════ toasts ════════════════ */
let lastToastKey = '', lastToastAt = 0;
function toast(msg, big) {
  const host = $('#toastHost'); const d = document.createElement('div');
  d.className = 'toast' + (big ? ' big' : ''); d.textContent = msg; host.appendChild(d);
  setTimeout(() => d.remove(), big ? 2900 : 2400);
  while (host.children.length > 3) host.firstChild.remove();
}
function toastOnce(key, msg, gap) { const n = nowMs(); if (key === lastToastKey && n - lastToastAt < (gap || 1400)) return; lastToastKey = key; lastToastAt = n; toast(msg); }

/* ════════════════ physics (Matter.js) ════════════════ */
function addPin(btn) {
  const bd = btn.board;
  const con = M.Constraint.create({ bodyA: bd.body, pointA: { x: btn.lx, y: btn.ly }, pointB: { x: btn.x, y: btn.y }, stiffness: 1, damping: 0.06, length: 0, render: { visible: false } });
  M.Composite.add(world, con);
  bd.pins.set(btn.id, con);
  btn.con = con;
}
function removePin(btn) {
  const bd = btn.board, con = bd.pins.get(btn.id);
  if (con) { M.Composite.remove(world, con); bd.pins.delete(btn.id); }
  btn.con = null;
  if (bd.state === 'alive' && bd.pins.size === 0) startFall(bd);
}
function preUpdate(r) {
  if (r !== run) return;
  for (const bd of r.boards) {
    if (bd.state === 'alive') {
      if (bd.pins.size) {
        const a = bd.body.angle, c = Math.cos(a), s = Math.sin(a);
        for (const [id, con] of bd.pins) { const bt = r.btnById[id]; con.pointA.x = bt.lx * c - bt.ly * s; con.pointA.y = bt.lx * s + bt.ly * c; }
      }
    } else if (bd.state === 'falling') {
      M.Body.applyForce(bd.body, bd.body.position, { x: 0, y: bd.body.mass * GRAV });
    }
  }
}
function btnWorld(btn) {
  if (btn.anim) return { x: btn.anim.cur.x, y: btn.anim.cur.y };
  if (btn.state === 'on') {
    const bd = btn.board;
    if (bd.state !== 'fallen') {
      const p = bd.body.position, a = bd.body.angle, c = Math.cos(a), s = Math.sin(a);
      return { x: p.x + btn.lx * c - btn.ly * s, y: p.y + btn.lx * s + btn.ly * c };
    }
  }
  return btn.lastPos ? { x: btn.lastPos.x, y: btn.lastPos.y } : { x: btn.x, y: btn.y };
}
function pointInBoard(bd, x, y, m) {
  const p = bd.body.position, a = bd.body.angle, c = Math.cos(a), s = Math.sin(a);
  const dx = x - p.x, dy = y - p.y;
  const lx = dx * c + dy * s, ly = -dx * s + dy * c;
  return Math.abs(lx) <= bd.w / 2 - m && Math.abs(ly) <= bd.h / 2 - m;
}
function isCovered(btn) {
  if (!btn || btn.state !== 'on') return false;
  const bd = btn.board; if (bd.state !== 'alive') return false;
  const p = btnWorld(btn);
  for (const ob of run.boards) { if (ob === bd || ob.state !== 'alive' || ob.layer >= bd.layer) continue; if (pointInBoard(ob, p.x, p.y, 2)) return true; }
  return false;
}
function startFall(bd) {
  if (bd.state !== 'alive') return;
  bd.state = 'falling'; bd.thud = false;
  const body = bd.body;
  M.Body.setAngularVelocity(body, (body.angularVelocity || 0) + (Math.random() < 0.5 ? -1 : 1) * rnd(0.055, 0.11));
  M.Body.setVelocity(body, { x: rnd(-1.4, 1.4), y: 0.5 });
  bd.fallSound = true;
  sfx.fall(); shake(6, 320);
  spawnDust(body.position.x, body.position.y, 7, '#b08f6c');
}

/* ════════════════ stage build ════════════════ */
function clearTimers() {
  if (!run) return;
  run.timers.forEach(id => clearTimeout(id)); run.timers = [];
}
function after(ms, fn) {
  const r = run; if (!r) return;
  const id = setTimeout(() => { r.timers = r.timers.filter(x => x !== id); if (run !== r) return; try { fn(); } catch (e) { console.error(e); } }, ms);
  r.timers.push(id);
}
function buildStage(idx) {
  clearTimers();
  const st = STAGES[idx];
  engine = M.Engine.create({ enableSleeping: false, positionIterations: 10, velocityIterations: 8, constraintIterations: 4 });
  engine.gravity.x = 0; engine.gravity.y = 0; engine.gravity.scale = 0.001;
  world = engine.world;
  const r = {
    idx, stage: st, boards: [], buttons: [], threads: [], btnById: {}, boardById: {},
    queue: st.queue.slice(), cursor: 0, boxes: [], temp: new Array(TEMP_BASE).fill(null), tempCap: TEMP_BASE,
    vortex: {}, anims: [], fx: [], timers: [], score: 0, combo: 0, comboUntil: 0, feverT: 0, boxesDone: 0,
    scissors: false, scissorsT: 0, status: 'play', undoStack: [], t0: nowMs(), elapsed: 0,
    shake: { amp: 0, t0: 0, dur: 1 }
  };
  run = r;
  for (const bd of st.boards) {
    const body = M.Bodies.rectangle(bd.x, bd.y, bd.w, bd.h, { angle: 0, frictionAir: 0.09, friction: 0, frictionStatic: 0, restitution: 0, density: 0.001, collisionFilter: { group: -1, category: 1, mask: 0 } });
    M.Composite.add(world, body);
    r.boards.push({ id: bd.id, layer: bd.layer, mat: bd.mat, w: bd.w, h: bd.h, x0: bd.x, y0: bd.y, body, pins: new Map(), state: 'alive', sprite: null, q: 0, thud: false, joltT: -1e9 });
  }
  r.boards.forEach(b => r.boardById[b.id] = b);
  for (const bt of st.buttons) {
    const bd = r.boardById[bt.b];
    const btn = { id: bt.id, board: bd, c: bt.c, x: bt.x, y: bt.y, lx: bt.x - bd.x0, ly: bt.y - bd.y0, state: 'on', anim: null, con: null, lastPos: null };
    r.btnById[btn.id] = btn; r.buttons.push(btn);
    addPin(btn);
  }
  for (const th of st.threads) r.threads.push({ a: r.btnById[th[0]], b: r.btnById[th[1]], color: th[2] || 'gold', alive: true, vib: 0, seed: Math.random() * 10, cut: false });
  for (let i = 0; i < VIS_BOXES; i++) { const c = r.cursor < r.queue.length ? r.queue[r.cursor++] : null; r.boxes.push({ color: c, filled: [], state: c ? 'active' : 'empty' }); }
  const q = spriteQ();
  for (const bd of r.boards) { bd.sprite = makeBoardSprite(bd, q); bd.q = q; }
  M.Events.on(engine, 'beforeUpdate', () => preUpdate(r));
  renderBoxesFull(); renderTemp(); updateHud(); updateDock(); updateCombo();
  canvas.style.cursor = 'default';
}
function startStage(idx) {
  idx = clamp(idx, 0, STAGES.length - 1);
  hideOverlay();
  buildStage(idx);
  save.lastStage = idx; saveNow();
  const st = run.stage;
  toast(t('stage_sub', { n: st.id, name: stName(st) }), true);
  sfx.slide();
}

/* ════════════════ fx ════════════════ */
function spawnSparks(x, y, n, color, speed) { if (!run) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = (0.5 + Math.random() * 1.5) * (speed || 1); run.fx.push({ t: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.4, g: 0.045, life: 380 + Math.random() * 320, t0: nowMs(), color: color || '#ffe2a0', size: 1.3 + Math.random() * 2 }); } }
function spawnRing(x, y, color, maxR, life) { if (!run) return; run.fx.push({ t: 'ring', x, y, color: color || '#ffd98c', maxR: maxR || 40, life: life || 420, t0: nowMs() }); }
function spawnText(x, y, str, o) { if (!run) return; o = o || {}; run.fx.push({ t: 'text', x, y, str, size: o.size || 18, color: o.color || '#ffe6b0', life: o.life || 720, rise: o.rise || 30, t0: nowMs() }); }
function spawnSlash(x, y, ang, len) { if (!run) return; run.fx.push({ t: 'slash', x, y, ang, len: len || 70, life: 330, t0: nowMs() }); }
function spawnDust(x, y, n, color) { if (!run) return; for (let i = 0; i < n; i++) run.fx.push({ t: 'dust', x: x + rnd(-30, 30), y: y + rnd(-8, 8), vx: rnd(-1.1, 1.1), vy: rnd(-1.3, -0.25), life: 380 + Math.random() * 240, t0: nowMs(), size: 3 + Math.random() * 5, color: color || '#8a7660' }); }
function shake(amp, dur) { if (!run) return; const cur = run.shake; const left = cur.t0 + cur.dur > nowMs() ? cur.amp * (1 - (nowMs() - cur.t0) / cur.dur) : 0; run.shake = { amp: Math.max(left, amp), t0: nowMs(), dur: dur || 250 }; }
function updateFx(dt) {
  const k = dt / 16.667;
  for (const f of run.fx) {
    if (f.t === 'spark') { f.x += f.vx * k; f.y += f.vy * k; f.vy += f.g * k; f.vx *= 0.985; }
    else if (f.t === 'dust') { f.x += f.vx * k; f.y += f.vy * k; f.vy *= 0.985; }
  }
  const n = nowMs();
  run.fx = run.fx.filter(f => n - f.t0 < f.life);
}
function drawFx(ctx, ts) {
  for (const f of run.fx) {
    const p = (ts - f.t0) / f.life; if (p < 0 || p > 1) continue;
    if (f.t === 'spark') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - p; ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(f.x, f.y, f.size * (1 - p * 0.6), 0, TAU); ctx.fill(); ctx.restore(); }
    else if (f.t === 'dust') { ctx.save(); ctx.globalAlpha = (1 - p) * 0.34; ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(f.x, f.y, f.size * (0.6 + p), 0, TAU); ctx.fill(); ctx.restore(); }
    else if (f.t === 'ring') { ctx.save(); ctx.globalAlpha = Math.pow(1 - p, 1.5); ctx.strokeStyle = f.color; ctx.lineWidth = 3 * (1 - p) + 0.6; ctx.beginPath(); ctx.arc(f.x, f.y, lerp(5, f.maxR, 1 - Math.pow(1 - p, 2)), 0, TAU); ctx.stroke(); ctx.restore(); }
    else if (f.t === 'text') {
      ctx.save();
      ctx.globalAlpha = p < 0.14 ? p / 0.14 : 1 - Math.pow(Math.max(0, (p - 0.55) / 0.45), 2);
      ctx.font = '700 ' + f.size + 'px "Cinzel Decorative","MaruBuri",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const y = f.y - f.rise * (1 - Math.pow(1 - p, 2));
      ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(22,9,4,.88)'; ctx.strokeText(f.str, f.x, y);
      ctx.fillStyle = f.color; ctx.fillText(f.str, f.x, y); ctx.restore();
    } else if (f.t === 'slash') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - p; ctx.translate(f.x, f.y); ctx.rotate(f.ang);
      const L = f.len * Math.min(1, p * 4), grd = ctx.createLinearGradient(-L / 2, 0, L / 2, 0); grd.addColorStop(0, 'rgba(255,240,190,0)'); grd.addColorStop(0.5, 'rgba(255,244,205,.95)'); grd.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(0, -3.2 * (1 - p) - 0.8); ctx.lineTo(L / 2, 0); ctx.lineTo(0, 3.2 * (1 - p) + 0.8); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
}

/* ════════════════ sprite painting (plates) ════════════════ */
function hashSeed(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
let VELVET_SRC = null;
function velvetPattern(g) {
  if (!VELVET_SRC) {
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); const rn = mulberry(1234);
    for (let i = 0; i < 1500; i++) { x.fillStyle = rn() < 0.5 ? 'rgba(0,0,0,.45)' : 'rgba(255,190,190,.26)'; x.fillRect(rn() * 96, rn() * 96, 1 + rn() * 1.5, 1 + rn() * 1.5); }
    VELVET_SRC = c;
  }
  return g.createPattern(VELVET_SRC, 'repeat');
}
function sideFill(g, w, h, mat, f) {
  const gr = g.createLinearGradient(0, 0, w, h);
  if (mat === 'oak') { gr.addColorStop(0, '#3c2211'); gr.addColorStop(1, '#190c05'); }
  else if (mat === 'velvet') { gr.addColorStop(0, '#3f0d18'); gr.addColorStop(1, '#170407'); }
  else if (mat === 'frame') { gr.addColorStop(0, '#c9a254'); gr.addColorStop(0.5, '#8a6528'); gr.addColorStop(1, '#46300f'); }
  else { gr.addColorStop(0, 'rgba(160,195,215,.66)'); gr.addColorStop(0.5, 'rgba(110,140,160,.6)'); gr.addColorStop(1, 'rgba(50,75,92,.62)'); }
  return gr;
}
function paintOak(g, w, h, rn) {
  const gr = g.createLinearGradient(0, 0, w * 0.3, h); gr.addColorStop(0, '#5c381f'); gr.addColorStop(0.45, '#442813'); gr.addColorStop(1, '#2b170b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const n = Math.round((w + h) / 13);
  for (let i = 0; i < n; i++) {
    const y0 = rn() * h, wob = (rn() - 0.5) * 20;
    g.beginPath(); g.moveTo(-6, y0); g.bezierCurveTo(w * 0.33, y0 + wob, w * 0.66, y0 - wob, w + 6, y0 + (rn() - 0.5) * 14);
    g.lineWidth = 0.7 + rn() * 2.2; g.strokeStyle = rn() < 0.55 ? 'rgba(14,7,3,.34)' : 'rgba(170,116,64,.14)'; g.stroke();
  }
  for (let i = 0; i < 2; i++) {
    const kx = w * (0.18 + rn() * 0.64), ky = h * (0.2 + rn() * 0.6);
    for (let r = 13; r > 0; r -= 3) { g.beginPath(); g.ellipse(kx, ky, r, r * 0.58, 0.15, 0, TAU); g.strokeStyle = 'rgba(12,6,2,.20)'; g.lineWidth = 1.2; g.stroke(); }
  }
  const sh = g.createLinearGradient(0, 0, w * 0.55, h * 0.42); sh.addColorStop(0, 'rgba(255,208,145,.20)'); sh.addColorStop(1, 'rgba(255,208,145,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 1.4; rr(g, 6.5, 6.5, w - 13, h - 13, 9); g.stroke();
  g.strokeStyle = 'rgba(255,205,140,.09)'; g.lineWidth = 1; rr(g, 8, 8, w - 16, h - 16, 8); g.stroke();
  if (w > 90 && h > 80) for (const [sx, sy] of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) {
    const sg = g.createRadialGradient(sx - 1.3, sy - 1.3, 0.3, sx, sy, 4.2); sg.addColorStop(0, '#ffe9b6'); sg.addColorStop(0.5, '#b98d44'); sg.addColorStop(1, '#4b3312');
    g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, 3.6, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.8; g.stroke();
  }
}
function paintVelvet(g, w, h, rn) {
  const rg = g.createRadialGradient(w * 0.42, h * 0.34, 3, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
  rg.addColorStop(0, '#7f2033'); rg.addColorStop(0.5, '#531422'); rg.addColorStop(1, '#2a0810'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
  g.save(); g.globalAlpha = 0.34; g.fillStyle = velvetPattern(g); g.fillRect(0, 0, w, h); g.restore();
  g.save(); g.lineWidth = 14; g.strokeStyle = 'rgba(0,0,0,.18)'; rr(g, 7, 7, w - 14, h - 14, 10); g.stroke(); g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.16)'; rr(g, 2.5, 2.5, w - 5, h - 5, 12); g.stroke(); g.restore();
  g.save(); g.setLineDash([6, 4.5]); g.lineWidth = 1.6; g.strokeStyle = 'rgba(240,206,140,.82)'; rr(g, 9.5, 9.5, w - 19, h - 19, 8); g.stroke(); g.restore();
  const sh = g.createLinearGradient(0, 0, w * 0.5, h * 0.4); sh.addColorStop(0, 'rgba(255,220,210,.16)'); sh.addColorStop(1, 'rgba(255,220,210,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
}
function paintFrame(g, w, h, rn) {
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#f6dfa0'); bg.addColorStop(0.2, '#c1944a'); bg.addColorStop(0.42, '#7c5624'); bg.addColorStop(0.62, '#d4ae62'); bg.addColorStop(0.82, '#8a6329'); bg.addColorStop(1, '#4a3212');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const B = 13;
  g.save(); g.strokeStyle = 'rgba(50,30,8,.5)'; g.lineWidth = 1.2; g.setLineDash([2, 4]); rr(g, B * 0.52, B * 0.52, w - B * 1.04, h - B * 1.04, 10); g.stroke(); g.restore();
  for (const [cx, cy] of [[B * 0.98, B * 0.98], [w - B * 0.98, B * 0.98], [B * 0.98, h - B * 0.98], [w - B * 0.98, h - B * 0.98]]) {
    const rg = g.createRadialGradient(cx - 1.4, cy - 1.4, 0.4, cx, cy, 7); rg.addColorStop(0, '#fff0c4'); rg.addColorStop(0.55, '#c79a4c'); rg.addColorStop(1, '#5a3d16');
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 4.8, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,24,6,.55)'; g.lineWidth = 1; g.stroke();
  }
  rr(g, B, B, w - 2 * B, h - 2 * B, 8);
  const pg = g.createLinearGradient(0, B, w, h - B); pg.addColorStop(0, '#401a26'); pg.addColorStop(0.5, '#28101c'); pg.addColorStop(1, '#12070d'); g.fillStyle = pg; g.fill();
  g.save(); g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 3; rr(g, B, B, w - 2 * B, h - 2 * B, 8); g.stroke(); g.restore();
  g.save(); g.strokeStyle = 'rgba(232,194,122,.32)'; g.lineWidth = 1; rr(g, B + 3.5, B + 3.5, w - 2 * B - 7, h - 2 * B - 7, 6); g.stroke(); g.restore();
  const sh = g.createLinearGradient(0, B, w * 0.6, h * 0.7); sh.addColorStop(0, 'rgba(255,225,200,.16)'); sh.addColorStop(1, 'rgba(255,225,200,0)'); rr(g, B, B, w - 2 * B, h - 2 * B, 8); g.fillStyle = sh; g.fill();
}
function paintAcrylic(g, w, h, rn) {
  g.fillStyle = 'rgba(165,200,222,.16)'; g.fillRect(0, 0, w, h);
  const lg = g.createLinearGradient(0, 0, w * 0.65, h * 0.85); lg.addColorStop(0, 'rgba(255,255,255,.30)'); lg.addColorStop(0.3, 'rgba(255,255,255,.05)'); lg.addColorStop(0.58, 'rgba(185,220,242,.16)'); lg.addColorStop(1, 'rgba(110,150,175,.05)'); g.fillStyle = lg; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h / 2); g.rotate(-0.6);
  for (const [ox, wd, a] of [[-w * 0.42, w * 0.12, 0.14], [-w * 0.16, w * 0.05, 0.22], [w * 0.16, w * 0.2, 0.09], [w * 0.42, w * 0.04, 0.16]]) {
    const sg = g.createLinearGradient(ox, 0, ox + wd, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,' + a + ')'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(ox, -h * 1.3, wd, h * 2.6);
  }
  g.restore();
  g.save(); g.lineWidth = 6; g.strokeStyle = 'rgba(230,245,255,.16)'; rr(g, 3, 3, w - 6, h - 6, 11); g.stroke(); g.restore();
  for (const [cx, cy] of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) {
    const sg = g.createRadialGradient(cx - 1, cy - 1, 0.3, cx, cy, 3.6); sg.addColorStop(0, '#fff2cf'); sg.addColorStop(0.5, '#b08e52'); sg.addColorStop(1, '#3e2c10');
    g.fillStyle = sg; g.beginPath(); g.arc(cx, cy, 3.1, 0, TAU); g.fill();
  }
}
function paintBoard(g, w, h, mat, rn) {
  const TH = { oak: 12, velvet: 10, frame: 14, acrylic: 9 }[mat] || 10;
  const RR = 13;
  // baked soft drop shadow (stacked rings) — offset toward bottom-right light
  for (let k = 14; k >= 1; k--) { const e = k * 0.85; rr(g, 7 - e, 12 - e, w + 2 * e, h + 2 * e, RR + e * 0.5); g.fillStyle = 'rgba(0,0,0,.034)'; g.fill(); }
  // extruded slab side (thickness)
  for (let i = TH; i >= 1; i--) { rr(g, i * 0.5, i * 0.68, w, h, RR); g.fillStyle = sideFill(g, w, h, mat, i / TH); g.fill(); }
  // top face
  g.save(); rr(g, 0, 0, w, h, RR); g.clip();
  if (mat === 'oak') paintOak(g, w, h, rn); else if (mat === 'velvet') paintVelvet(g, w, h, rn); else if (mat === 'frame') paintFrame(g, w, h, rn); else paintAcrylic(g, w, h, rn);
  g.restore();
  // bevel edge highlight
  rr(g, 1.2, 1.2, w - 2.4, h - 2.4, RR - 1);
  const bg = g.createLinearGradient(0, 0, w, h);
  if (mat === 'acrylic') { bg.addColorStop(0, 'rgba(255,255,255,.85)'); bg.addColorStop(0.4, 'rgba(190,225,245,.25)'); bg.addColorStop(1, 'rgba(90,130,160,.55)'); }
  else { bg.addColorStop(0, 'rgba(255,238,200,.55)'); bg.addColorStop(0.35, 'rgba(255,220,170,.06)'); bg.addColorStop(1, 'rgba(0,0,0,.5)'); }
  g.strokeStyle = bg; g.lineWidth = 2.6; g.stroke();
}
function makeBoardSprite(bd, q) {
  const PAD = 38;
  const c = document.createElement('canvas'); c.width = Math.ceil((bd.w + 2 * PAD) * q); c.height = Math.ceil((bd.h + 2 * PAD) * q);
  const g = c.getContext('2d'); g.scale(q, q); g.translate(PAD, PAD);
  paintBoard(g, bd.w, bd.h, bd.mat, mulberry(hashSeed(bd.id + bd.mat + bd.layer)));
  return { canvas: c, pad: PAD };
}

/* ════════════════ button rendering (3D thickness / rotateY / drop shadow) ════════════════ */
function drawButton(ctx, col, x, y, r, o) {
  const sp = BTN[col]; if (!sp || !sp.img) return;
  o = o || {};
  const alpha = o.alpha == null ? 1 : o.alpha;
  ctx.save(); ctx.globalAlpha = alpha;
  if (o.shadow !== false) {
    const lf = o.lift || 0;
    ctx.save(); ctx.translate(x + 2 + lf * 12, y + 4 + lf * 16); ctx.scale(1, 0.92);
    const gr = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.24);
    gr.addColorStop(0, 'rgba(0,0,0,' + (0.55 * (1 - 0.25 * lf)).toFixed(3) + ')'); gr.addColorStop(0.62, 'rgba(0,0,0,' + (0.34 * (1 - 0.25 * lf)).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r * 1.24, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.translate(x, y); ctx.rotate(o.rot || 0);
  const sc = o.scale == null ? 1 : o.scale;
  ctx.scale(sc, sc);
  const phi = o.phi || 0;
  const cosP = Math.max(0.16, Math.abs(Math.cos(phi)));
  const sinP = Math.sin(phi);
  const thick = o.thick != null ? o.thick : r * 0.12;
  const thickY = o.thickY != null ? o.thickY : 2.4;
  ctx.transform(cosP, 0, -sinP * 0.08, 1, 0, 0);
  const K = 7, size = r * 2;
  for (let i = K; i >= 1; i--) { const f = i / K; ctx.drawImage(sp.side, -r + sinP * thick * f, -r + thickY * f, size, size); }
  ctx.drawImage(sp.img, -r, -r, size, size);
  const gl = o.glow || 0;
  if (gl > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const g2 = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, -r * 0.1, -r * 0.1, r * 0.96);
    g2.addColorStop(0, 'rgba(255,240,210,' + (0.4 * gl).toFixed(3) + ')'); g2.addColorStop(1, 'rgba(255,240,210,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function drawBoard(ctx, bd) {
  const sp = bd.sprite; if (!sp) return;
  const p = bd.body.position;
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(bd.body.angle);
  ctx.drawImage(sp.canvas, -(bd.w / 2 + sp.pad), -(bd.h / 2 + sp.pad), bd.w + 2 * sp.pad, bd.h + 2 * sp.pad);
  ctx.restore();
}

/* ════════════════ threads ════════════════ */
function threadCtrl(pa, pb, th, ts) {
  const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2;
  const dx = pb.x - pa.x, dy = pb.y - pa.y, len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len, ny = dx / len; if (ny < 0) { nx = -nx; ny = -ny; }
  const sag = clamp(len * 0.07, 3, 13) + Math.sin((ts || nowMs()) * 0.02 + th.seed * 6.3) * th.vib;
  return { cx: mx + nx * sag, cy: my + ny * sag };
}
function threadVisible(th) {
  if (!th.alive) return false;
  const a = th.a, b = th.b;
  if (a.board.state !== 'alive' || b.board.state !== 'alive') return false;
  if (a.state !== 'on' || b.state !== 'on') return false;
  if (isCovered(a) || isCovered(b)) return false;
  return true;
}
function threadPoint(th, u, ts) {
  const pa = btnWorld(th.a), pb = btnWorld(th.b), c = threadCtrl(pa, pb, th, ts);
  const m = 1 - u;
  return { x: m * m * pa.x + 2 * m * u * c.cx + u * u * pb.x, y: m * m * pa.y + 2 * m * u * c.cy + u * u * pb.y };
}
function threadPoly(th, ts) { const pts = []; for (let i = 0; i <= 16; i++) pts.push(threadPoint(th, i / 16, ts)); return pts; }
function drawThread(ctx, th, ts) {
  const pa = btnWorld(th.a), pb = btnWorld(th.b), c = threadCtrl(pa, pb, th, ts);
  const col = THREAD_COLOR[th.color] || '#eab94e';
  ctx.save(); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.quadraticCurveTo(c.cx, c.cy, pb.x, pb.y);
  ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 5.4; ctx.stroke();
  if (run.scissors) { ctx.shadowColor = col; ctx.shadowBlur = 14 + Math.sin(ts * 0.01) * 5; }
  ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.quadraticCurveTo(c.cx, c.cy, pb.x, pb.y);
  ctx.strokeStyle = col; ctx.lineWidth = run.scissors ? 3.2 : 2.5; ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.quadraticCurveTo(c.cx, c.cy, pb.x, pb.y);
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.restore();
}

/* ════════════════ scoring / combo ════════════════ */
function addScore(n, x, y, txt) {
  if (!run) return;
  run.score += n;
  if (x != null) spawnText(x, y, txt || ('+' + n), { size: 13, color: '#ffe8b8', life: 640, rise: 22 });
}
function addCoins(n) { save.coins += n; saveSoon(); updateHud(); }
function updateCombo() {
  const cb = $('#comboBadge'), tx = $('#comboTxt');
  if (!run || run.status !== 'play') { cb.classList.add('hidden'); return; }
  if (run.feverT > 0) { cb.classList.remove('hidden'); cb.classList.add('fever'); tx.textContent = (run.combo >= 2 ? 'FEVER ×' + run.combo + ' · ' : 'FEVER! · ') + t('combo_fever'); }
  else if (run.combo >= 2) { cb.classList.remove('hidden'); cb.classList.remove('fever'); tx.textContent = t('combo_txt', { n: run.combo }); }
  else { cb.classList.add('hidden'); }
}

/* ════════════════ pluck / fly / arrive ════════════════ */
function vortexRoom(c) { const rem = run.queue.slice(run.cursor).filter(x => x === c).length; const used = (run.vortex[c] || []).length; return rem - used > 0; }
function slotDesign(i, k) { const el = boxSlotEl(i, k); return el ? elCenterDesign(el) : d2c(PW / 2, -30); }
function holeDesign(k) { const el = tempEl(k); return el ? elCenterDesign(el) : d2c(PW / 2, -20); }
function boxCenterDesign(i) { const el = boxEl(i); return el ? elCenterDesign(el) : d2c(PW / 2, -40); }

function pushUndo() {
  if (!run) return;
  const can = run.anims.length === 0 && !run.boxes.some(b => b.state === 'closing') && run.timers.length === 0;
  if (!can) { run.undoStack.push(null); return; }
  run.undoStack.push({
    btnStates: run.buttons.map(b => b.state),
    boxes: run.boxes.map(b => ({ color: b.color, filled: b.filled.slice(), state: b.state })),
    cursor: run.cursor, temp: run.temp.slice(), tempCap: run.tempCap,
    vortex: JSON.parse(JSON.stringify(run.vortex)),
    score: run.score, combo: run.combo, comboUntil: run.comboUntil, feverT: run.feverT, boxesDone: run.boxesDone,
    boardStates: run.boards.map(b => b.state),
    boardPose: run.boards.map(b => ({ x: b.body.position.x, y: b.body.position.y, ang: b.body.angle }))
  });
  while (run.undoStack.length > 60) run.undoStack.shift();
}
function startFly(btn, from, to, target, dur) {
  const box = target.type === 'box';
  const ctrl = box || target.type === 'temp'
    ? { x: (from.x + to.x) / 2 + (from.x < to.x ? -26 : 26), y: Math.min(from.y, to.y) - (box ? 78 : 54) }
    : { x: from.x + (to.x - from.x) * 0.25, y: from.y - 50 };
  const an = {
    btn, target, t0: nowMs(), dur: dur || 420, from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, ctrl,
    cur: { x: from.x, y: from.y }, spin: (Math.random() < 0.5 ? -1 : 1) * rnd(1.3, 2.0) * Math.PI, dir: Math.random() < 0.5 ? -1 : 1,
    turns: 1.4, scale1: box ? 0.60 : 0.64, rot0: 0
  };
  btn.anim = an; btn.state = 'fly';
  run.anims.push(an);
  return an;
}
function tryPluck(btn, opts) {
  opts = opts || {};
  if (!run || run.status !== 'play') return false;
  if (!btn || btn.state !== 'on' || btn.board.state !== 'alive') return false;
  if (!opts.force && isCovered(btn)) return false;
  let target = null;
  for (let i = 0; i < run.boxes.length; i++) { const bx = run.boxes[i]; if (bx.state === 'active' && bx.color === btn.c && bx.filled.length < 3) { target = { type: 'box', i, slot: bx.filled.length }; break; } }
  if (!target && run.feverT > 0 && vortexRoom(btn.c)) target = { type: 'vortex' };
  if (!target) { const k = run.temp.indexOf(null); if (k >= 0) target = { type: 'temp', slot: k }; }
  if (!target) { failGame(); return false; }
  pushUndo();
  const from = btnWorld(btn);
  removePin(btn);
  for (const th of run.threads) if (th.alive && (th.a === btn || th.b === btn)) snapThread(th, btn, from);
  let to;
  if (target.type === 'box') { run.boxes[target.i].filled.push(btn.id); to = slotDesign(target.i, target.slot); }
  else if (target.type === 'temp') { run.temp[target.slot] = btn.id; to = holeDesign(target.slot); updateTempUI(); }
  else { (run.vortex[btn.c] = run.vortex[btn.c] || []).push(btn.id); to = { x: PW / 2 + rnd(-46, 46), y: -28 }; }
  startFly(btn, from, to, target, opts.dur);
  sfx.pluck(); spawnSparks(from.x, from.y, 6, COLOR[btn.c].glow, 1.1);
  updateDock();
  return true;
}
function snapThread(th, pulled, from) {
  if (!th.alive) return;
  const other = th.a === pulled ? th.b : th.a;
  const pa = btnWorld(th.a), pb = btnWorld(th.b);
  const mid = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 };
  th.alive = false;
  sfx.ting();
  spawnRing(mid.x, mid.y, THREAD_COLOR[th.color] || '#eab94e', 44, 480);
  spawnText(mid.x, mid.y - 10, t('f_ting'), { size: 18, color: '#ffe0a0', life: 700 });
  if (other && other.board && other.board.state === 'alive') joltBoard(other.board, from || pb);
}
function joltBoard(bd, pt) {
  if (!bd || bd.state !== 'alive') return;
  const p = bd.body.position;
  const mag = (bd.pins.size <= 1 ? 0.017 : 0.05) * (Math.random() < 0.5 ? -1 : 1);
  M.Body.setAngularVelocity(bd.body, (bd.body.angularVelocity || 0) + mag);
  M.Body.setVelocity(bd.body, { x: bd.body.velocity.x + rnd(-0.5, 0.5), y: bd.body.velocity.y + rnd(-0.5, 0.5) });
  bd.joltT = nowMs();
  sfx.wobble();
}
function arrive(an) {
  if (!run || run.anims.indexOf(an) < 0) return;
  run.anims = run.anims.filter(a => a !== an);
  const btn = an.btn, tg = an.target;
  btn.anim = null; btn.lastPos = { x: an.to.x, y: an.to.y };
  if (tg.type === 'box') {
    btn.state = 'box';
    const sl = boxSlotEl(tg.i, tg.slot);
    if (sl) { sl.style.backgroundImage = 'url(' + BTNURL[btn.c] + ')'; sl.classList.remove('on'); void sl.offsetWidth; sl.classList.add('on'); }
    sfx.clack(); spawnRing(an.to.x, an.to.y, COLOR[btn.c].glow, 18, 320); spawnSparks(an.to.x, an.to.y, 5, '#ffe2a0', 0.6);
    addScore(run.feverT > 0 ? 15 : 10);
    addCoins(1);
    checkBoxComplete(tg.i);
  } else if (tg.type === 'temp') {
    btn.state = 'temp'; btn.tempSlot = tg.slot;
    const h = tempEl(tg.slot); if (h) { h.style.backgroundImage = 'url(' + BTNURL[btn.c] + ')'; h.classList.add('on'); }
    sfx.clack2(); spawnRing(an.to.x, an.to.y, '#c9a86a', 14, 260);
    addScore(2);
    updateTempUI();
  } else {
    btn.state = 'vortex';
    spawnSparks(an.to.x, an.to.y + 26, 12, '#ffd76a', 1.3); spawnRing(PW / 2, 16, '#ffd76a', 36, 420);
    spawnText(PW / 2, 40, t('t_vortex'), { size: 15, color: '#ffe2a0', life: 820 });
    sfx.fever(); addScore(25, PW / 2, 26); addCoins(1);
  }
  updateHud(); saveSoon();
  checkStageEnd();
}
function checkBoxComplete(i) {
  const bx = run.boxes[i];
  if (!bx || bx.state !== 'active' || bx.color == null) return;
  if (bx.filled.length === 3 && bx.filled.every(id => { const b = run.btnById[id]; return b && b.state === 'box'; })) completeBox(i);
}
function completeBox(i) {
  const bx = run.boxes[i]; bx.state = 'closing';
  const el = boxEl(i); if (el) el.classList.add('closing');
  sfx.boxClose(); shake(3.5, 170);
  const c = boxCenterDesign(i);
  spawnText(c.x, c.y, t('f_tak'), { size: 20, color: '#ffe2a0', life: 640, rise: 24 });
  spawnRing(c.x, c.y, '#ffd98c', 46, 400);
  run.score += 25 + Math.min(run.combo, 8) * 5; run.boxesDone++; run.combo++; run.comboUntil = nowMs() + 4200; run.feverT = 5.0;
  addCoins(3); updateCombo(); updateHud();
  if (run.combo >= 2) { sfx.fever(); toast(t('t_fever')); } else { sfx.key(); }
  after(330, () => { if (el) { el.classList.remove('closing'); el.classList.add('out'); } sfx.slide(); });
  after(540, () => {
    const next = run.cursor < run.queue.length ? run.queue[run.cursor++] : null;
    run.boxes[i] = { color: next, filled: [], state: next ? 'active' : 'empty' };
    renderBoxDom(i);
    if (next && el) { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); after(280, () => el.classList.remove('in')); }
    after(next ? 170 : 30, () => drainColor(i));
    after(next ? 440 : 120, () => checkStageEnd());
  });
}
function drainColor(i) {
  if (!run) return;
  const bx = run.boxes[i]; if (!bx || bx.state !== 'active' || !bx.color) return;
  const c = bx.color;
  const vx = run.vortex[c] || [];
  while (vx.length && bx.filled.length < 3) {
    const id = vx.shift(); const btn = run.btnById[id];
    if (!btn || btn.state !== 'vortex') continue;
    flyToBox(btn, i, { x: PW / 2, y: 0 });
  }
  if (vx.length === 0) delete run.vortex[c];
  for (let k = 0; k < run.temp.length; k++) {
    if (bx.filled.length >= 3) break;
    const id = run.temp[k]; if (!id) continue;
    const btn = run.btnById[id]; if (!btn || btn.c !== c || btn.state !== 'temp') continue;
    const from = btn.lastPos ? { x: btn.lastPos.x, y: btn.lastPos.y } : holeDesign(k);
    run.temp[k] = null; updateTempUI();
    flyToBox(btn, i, from);
  }
}
function flyToBox(btn, i, from) {
  const bx = run.boxes[i];
  if (bx.filled.length >= 3) return;
  const slot = bx.filled.length; bx.filled.push(btn.id);
  startFly(btn, from, slotDesign(i, slot), { type: 'box', i, slot }, 360);
  sfx.pluck(0.7);
}

/* ════════════════ scissors ════════════════ */
function toggleScissors(force) {
  if (!run || run.status !== 'play') return;
  const on = force != null ? force : !run.scissors;
  if (on) {
    if (save.items.scissors <= 0) { openShop(); return; }
    run.scissors = true; run.scissorsT = nowMs() + 9000; toast(t('t_sc_on')); sfx.click();
  } else run.scissors = false;
  updateDock();
}
function snipThread(th, pt) {
  if (!run || !run.scissors || run.status !== 'play') return false;
  if (!th.alive || !threadVisible(th)) return false;
  if (save.items.scissors <= 0) { toggleScissors(false); return false; }
  save.items.scissors--;
  th.alive = false; th.cut = true;
  sfx.snip(); shake(4, 130);
  spawnSlash(pt.x, pt.y, -0.7 + rnd(-0.2, 0.2), 74); spawnSparks(pt.x, pt.y, 12, '#ffe08a', 1.5);
  spawnText(pt.x, pt.y - 16, t('f_snip'), { size: 19, color: '#ffe6a8', life: 720 });
  if (save.items.scissors <= 0) toggleScissors(false); else { updateDock(); saveSoon(); }
  const a = th.a, b = th.b;
  joltBoard(a.board, pt); joltBoard(b.board, pt);
  tryPluck(a, { force: true }); tryPluck(b, { force: true });
  return true;
}

/* ════════════════ undo ════════════════ */
function doUndo() {
  if (!run) return false;
  if (run.anims.length || run.boxes.some(b => b.state === 'closing') || run.timers.length) { toast(t('t_no_undo')); return false; }
  let idx = run.undoStack.length - 1; while (idx >= 0 && !run.undoStack[idx]) idx--;
  if (idx < 0) { toast(t('t_no_undo')); return false; }
  const s = run.undoStack[idx];
  run.undoStack.length = idx;
  // clear every pin, then put plates (even fallen ones) back exactly where the snapshot had them
  for (const bd of run.boards) { for (const [, con] of bd.pins) M.Composite.remove(world, con); bd.pins.clear(); }
  run.buttons.forEach(b => { b.con = null; });
  run.boards.forEach((bd, i) => {
    const bs = s.boardStates[i], bp = s.boardPose[i];
    if (bs === 'alive' || bs === 'falling') {
      if (bd.state === 'fallen') M.Composite.add(world, bd.body);
      bd.state = bs; bd.thud = false;
      M.Body.setPosition(bd.body, { x: bp.x, y: bp.y }); M.Body.setAngle(bd.body, bp.ang);
      M.Body.setVelocity(bd.body, { x: 0, y: 0 }); M.Body.setAngularVelocity(bd.body, 0);
    }
  });
  run.buttons.forEach((b, i) => {
    const prev = s.btnStates[i];
    b.anim = null; b.state = prev;
    if (prev === 'on') { b.lastPos = null; if (b.board.state === 'alive') addPin(b); }
  });
  run.boxes = s.boxes.map(b => ({ color: b.color, filled: b.filled.slice(), state: b.state }));
  run.cursor = s.cursor; run.temp = s.temp.slice(); run.tempCap = s.tempCap;
  run.vortex = JSON.parse(JSON.stringify(s.vortex));
  run.score = s.score; run.combo = s.combo; run.comboUntil = s.comboUntil; run.feverT = s.feverT; run.boxesDone = s.boxesDone;
  renderBoxesFull(); renderTemp(); updateHud(); updateCombo();
  if (run.status === 'fail') { run.status = 'play'; hideOverlay(); }
  updateDock(); sfx.click();
  return true;
}
function useUndo() { if (save.items.undo <= 0) { openShop(); return; } if (doUndo()) { save.items.undo--; toast(t('t_undo_done')); updateDock(); saveNow(); } }

/* ════════════════ fail / clear / unbox ════════════════ */
function failGame() {
  if (!run || run.status !== 'play') return;
  run.status = 'fail'; run.scissors = false; updateDock(); updateCombo();
  sfx.fail(); shake(7, 320); toast(t('t_temp_full'));
  after(700, () => {
    if (!run) return;
    $('#failScore').textContent = fmt(run.score); $('#failBoxes').textContent = run.boxesDone; $('#failStage').textContent = run.stage.id;
    const fu = $('#failUndo'); const can = save.items.undo > 0 && run.undoStack.some(Boolean);
    fu.style.display = can ? '' : 'none';
    openModal('mFail');
  });
}
function checkStageEnd() {
  if (!run || run.status !== 'play') return;
  if (run.anims.length) return;
  if (run.boxes.some(b => b.state === 'closing')) return;
  if (!run.boards.every(b => b.state === 'fallen')) return;
  if (!run.buttons.every(b => b.state === 'box')) return;
  if (!run.temp.every(x => x === null)) return;
  stageClear();
}
function stageClear() {
  run.status = 'clear'; run.scissors = false; updateCombo(); updateDock();
  shake(5, 260);
  after(820, () => { if (run) showClearModal(); });
}
function showClearModal() {
  const st = run.stage, id = st.id;
  save.cleared[id] = true; save.best[id] = Math.max(save.best[id] || 0, run.score);
  save.unlocked = Math.max(save.unlocked, Math.min(STAGES.length, run.idx + 2)); save.lastStage = run.idx;
  save.keys = Math.min(3, save.keys + 1); saveNow();
  $('#clearTitle').textContent = t('clear_title');
  $('#clearStage').textContent = 'STAGE ' + id;
  $('#clearSub').textContent = stName(st);
  $('#clearScore').textContent = fmt(run.score); $('#clearBoxes').textContent = run.boxesDone; $('#clearTime').textContent = fmtTime(run.elapsed);
  const kc = $('#clearKeys'); kc.innerHTML = '';
  for (let i = 0; i < 3; i++) { const p = document.createElement('div'); p.className = 'keyPip' + (i < save.keys ? ' on' : '') + (i === save.keys - 1 ? ' new' : ''); p.innerHTML = '<svg><use href="#i-key"/></svg>'; kc.appendChild(p); }
  const tx = document.createElement('span'); tx.className = 'keyTxt'; tx.textContent = t('clear_keys', { n: save.keys }); kc.appendChild(tx);
  const go = $('#clearGo');
  if (save.keys >= 3) { go.textContent = t('clear_go_box'); go.dataset.act = 'unbox'; }
  else if (run.idx < STAGES.length - 1) { go.textContent = t('clear_go_next'); go.dataset.act = 'next'; }
  else { go.textContent = t('clear_go_menu'); go.dataset.act = 'menu'; }
  updateHud();
  openModal('mClear'); sfx.key();
}
function startUnbox() {
  const pool0 = CHARS.filter(c => save.plushies.indexOf(c.id) < 0);
  const pool = pool0.length ? pool0 : CHARS;
  unboxChar = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  unboxNew = !!unboxChar && save.plushies.indexOf(unboxChar.id) < 0;
  save.keys = 0; saveNow(); updateHud();
  const m = $('#mUnbox'); m.dataset.phase = 'sealed';
  $('#boxWrap').classList.remove('shake'); $('#unboxConfetti').innerHTML = ''; $('#ubImg').removeAttribute('src'); $('#ubName').textContent = ''; $('#ubEn').textContent = ''; $('#ubTag').textContent = '';
  $('#unboxTitle') && ($('#unboxTitle').textContent = t('unbox_title'));
  $('#ubStatus').textContent = t('unbox_s1');
  const btn = $('#ubBtn'); btn.disabled = true; btn.textContent = t('btn_continue');
  openModal('mUnbox');
  if (!unboxChar) { $('#ubStatus').textContent = t('unbox_s2'); btn.disabled = false; return; }
  after(700, () => { $('#boxWrap').classList.add('shake'); sfx.wobble(); });
  after(1850, () => {
    $('#mUnbox').dataset.phase = 'reveal';
    $('#ubImg').src = unboxChar.file;
    $('#ubName').textContent = save.lang === 'en' ? unboxChar.en : unboxChar.ko;
    $('#ubEn').textContent = unboxChar.en;
    $('#ubTag').textContent = save.lang === 'en' ? (unboxChar.tag.en || unboxChar.tag.ko) : unboxChar.tag.ko;
    $('#ubStatus').textContent = unboxNew ? t('unbox_s2') + ' ' + t('unbox_new') : t('unbox_dupe');
    if (unboxNew) save.plushies.push(unboxChar.id);
    saveNow(); updateHud();
    sfx.fanfare(); spawnConfetti();
    $('#ubBtn').disabled = false;
  });
}
function spawnConfetti() {
  const host = $('#unboxConfetti'); if (!host) return;
  const cols = ['#e8c27a', '#d4536b', '#7fd0c0', '#f4e1bb', '#b06fd8', '#ffb14a'];
  for (let i = 0; i < 26; i++) { const s = document.createElement('span'); s.className = 'cf'; s.style.left = rnd(4, 96) + '%'; s.style.background = cols[i % cols.length]; s.style.animationDelay = rnd(0, 0.5) + 's'; s.style.animationDuration = rnd(1.5, 2.3) + 's'; host.appendChild(s); }
  setTimeout(() => { host.innerHTML = ''; }, 2900);
}

/* ════════════════ DOM: boxes / holes / hud / dock ════════════════ */
function renderBoxesFull() { if (!run) return; for (let i = 0; i < VIS_BOXES; i++) renderBoxDom(i); }
function renderBoxDom(i) {
  const bx = run.boxes[i]; let el = boxRowEl.children[i];
  if (!el) { el = document.createElement('div'); boxRowEl.appendChild(el); }
  el.className = 'box'; el.removeAttribute('style');
  if (!bx || bx.state === 'empty' || !bx.color) {
    el.classList.add('empty');
    el.innerHTML = '<div class="boxInner"><div class="boxTag">' + t('box_done') + '</div><div class="boxSlots"><span class="bs"></span><span class="bs"></span><span class="bs"></span></div></div><div class="boxLid"></div>';
    return;
  }
  const cc = COLOR[bx.color];
  el.style.setProperty('--c', cc.c); el.style.setProperty('--cL', cc.cL); el.style.setProperty('--cD', cc.cD);
  const nm = save.lang === 'en' ? cc.en : cc.ko;
  el.innerHTML = '<div class="boxInner"><div class="boxTag">' + nm + '</div><div class="boxSlots"><span class="bs"></span><span class="bs"></span><span class="bs"></span></div></div><div class="boxLid"></div>';
  const slots = el.querySelectorAll('.bs');
  bx.filled.forEach((id, k) => { const b = run.btnById[id]; if (b && b.state === 'box' && slots[k]) { slots[k].style.backgroundImage = 'url(' + BTNURL[b.c] + ')'; slots[k].classList.add('on'); slots[k].style.animation = 'none'; } });
}
function renderTemp() {
  const cap = run ? run.tempCap : TEMP_BASE, temp = run ? run.temp : [];
  tempHostEl.innerHTML = '';
  for (let k = 0; k < cap; k++) {
    const h = document.createElement('div'); h.className = 'hole';
    const id = temp[k]; const b = id && run ? run.btnById[id] : null;
    if (b && b.state === 'temp') { h.classList.add('on'); h.style.backgroundImage = 'url(' + BTNURL[b.c] + ')'; }
    tempHostEl.appendChild(h);
  }
  updateTempUI();
}
function updateTempUI() {
  if (!run) return;
  const n = run.temp.filter(Boolean).length;
  $('#tempCount').textContent = n + '/' + run.tempCap;
  tempRowEl.classList.toggle('warn', n >= run.tempCap - 1 && n > 0);
  for (let k = 0; k < tempHostEl.children.length; k++) {
    const h = tempHostEl.children[k]; const id = run.temp[k]; const b = id ? run.btnById[id] : null;
    if (b && b.state === 'temp') { h.classList.add('on'); h.style.backgroundImage = 'url(' + BTNURL[b.c] + ')'; }
    else if (!id) { h.classList.remove('on'); h.style.backgroundImage = ''; }
  }
}
function updateHud() {
  $('#keyVal').textContent = save.keys + '/3';
  $('#coinVal').textContent = fmt(save.coins);
  $('#keyPill').classList.toggle('warn', save.keys >= 2);
  $('#stageLabel').textContent = run ? t('stage_sub', { n: run.stage.id, name: stName(run.stage) }) : 'STITCHED';
  $('#langBtn').textContent = save.lang === 'ko' ? 'KO' : 'EN';
  $('#sndIco').innerHTML = '<use href="#' + (save.muted ? 'i-mute' : 'i-sound') + '"/>';
  $('#codexCount').textContent = save.plushies.length + '/' + (CHARS.length || 11);
}
function updateDock() {
  if (!run) return;
  $('#scCount').textContent = save.items.scissors; $('#holeCount').textContent = save.items.hole; $('#undoCount').textContent = save.items.undo;
  $('#scBtn').classList.toggle('active', !!run.scissors);
  $('#scBtn').classList.toggle('zero', save.items.scissors <= 0);
  $('#holeBtn').classList.toggle('zero', save.items.hole <= 0);
  $('#undoBtn').classList.toggle('zero', save.items.undo <= 0);
  canvas.style.cursor = run.scissors ? 'crosshair' : 'default';
}

/* ════════════════ modals ════════════════ */
function openModal(id) { overlay.classList.remove('hidden'); $$('.modal').forEach(m => m.classList.toggle('show', m.id === id)); }
function hideOverlay() { overlay.classList.add('hidden'); $$('.modal').forEach(m => m.classList.remove('show')); }
function openIntro(sel) { introSel = clamp(sel != null ? sel : Math.min(save.unlocked - 1, STAGES.length - 1), 0, STAGES.length - 1); renderIntro(); openModal('mIntro'); }
function renderIntro() {
  const sel = $('#stageSelect'); sel.innerHTML = '';
  STAGES.forEach((st, i) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'stgChip' + (i >= save.unlocked ? ' locked' : '') + (i === introSel ? ' sel' : '');
    b.innerHTML = '<b>' + (i + 1) + '</b><span>' + (save.lang === 'en' ? st.enS : st.koS) + '</span>';
    b.onclick = () => { if (i >= save.unlocked) { toast(t('t_locked')); return; } introSel = i; sfx.click(); renderIntro(); };
    sel.appendChild(b);
  });
  $('#introKeys').innerHTML = t('intro_keys', { k: save.keys, c: save.plushies.length });
  $('#introStart').textContent = t('start_stage', { n: introSel + 1 });
  applyI18n();
  updateHud();
}
function renderCodex() {
  const chip = $('#codexChip'); chip.textContent = save.plushies.length + ' / ' + (CHARS.length || 11);
  const kc = $('#codexKeys'); kc.innerHTML = '';
  for (let i = 0; i < 3; i++) { const p = document.createElement('div'); p.className = 'keyPip' + (i < save.keys ? ' on' : ''); p.innerHTML = '<svg><use href="#i-key"/></svg>'; kc.appendChild(p); }
  const tx = document.createElement('span'); tx.className = 'keyTxt'; tx.textContent = t('codex_keys', { n: save.keys }); kc.appendChild(tx);
  const grid = $('#cxGrid'); grid.innerHTML = ''; const detail = $('#cxDetail');
  CHARS.forEach((c, i) => {
    const got = save.plushies.indexOf(c.id) >= 0;
    const cell = document.createElement('button'); cell.type = 'button'; cell.className = 'cx-cell ' + (got ? 'got' : 'locked');
    cell.innerHTML = '<div class="cx-art"><img class="' + (got ? '' : 'sil') + '" src="' + c.file + '" alt=""></div><div class="cx-name">' + (got ? (save.lang === 'en' ? c.en : c.ko) : '???') + '</div>';
    cell.onclick = () => { detail.innerHTML = got ? t('codex_got_t', { name: (save.lang === 'en' ? c.en : c.ko), tag: save.lang === 'en' ? (c.tag.en || c.tag.ko) : c.tag.ko }) : t('codex_locked_t'); sfx.click(); };
    grid.appendChild(cell);
    if (i === 0) detail.innerHTML = got ? t('codex_got_t', { name: (save.lang === 'en' ? c.en : c.ko), tag: save.lang === 'en' ? (c.tag.en || c.tag.ko) : c.tag.ko }) : t('codex_locked_t');
  });
}
function renderShop() {
  $('#shopCoins').textContent = fmt(save.coins);
  const list = $('#shopList'); list.innerHTML = '';
  const rows = [
    { k: 'scissors', cls: 'sc', glyph: '✂', n: t('shop_sc_n'), d: t('shop_sc_d'), cost: ITEM_COST.scissors },
    { k: 'hole', cls: '', glyph: '+', n: t('shop_hole_n'), d: t('shop_hole_d'), cost: ITEM_COST.hole },
    { k: 'undo', cls: '', glyph: '↺', n: t('shop_undo_n'), d: t('shop_undo_d'), cost: ITEM_COST.undo }
  ];
  rows.forEach(r => {
    const card = document.createElement('div'); card.className = 'shopCard ' + r.cls;
    const afford = save.coins >= r.cost;
    card.innerHTML = '<div class="scGlyph">' + r.glyph + '</div><div class="scBody"><div class="scName">' + r.n + ' <span style="color:#c6ae88;font-weight:400;font-size:10px">' + t('shop_own', { n: '' }) + save.items[r.k] + '</span></div><div class="scDesc">' + r.d + '</div></div><div class="scRight"><div class="scCost"><svg class="ico"><use href="#i-coin"/></svg>' + r.cost + '</div><button class="scBtn' + (afford ? '' : ' dis') + '">' + t('shop_buy') + '</button></div>';
    card.querySelector('.scBtn').onclick = () => buyItem(r.k, r.cost, r.n);
    list.appendChild(card);
  });
  const ad = document.createElement('div'); ad.className = 'shopCard ad';
  ad.innerHTML = '<div class="scGlyph">AD</div><div class="scBody"><div class="scName">' + t('shop_ad_n') + '</div><div class="scDesc">' + t('shop_ad_d') + '</div></div><div class="scRight"><div class="scCost">+30</div><button class="scBtn">' + t('shop_watch') + '</button></div>';
  ad.querySelector('.scBtn').onclick = () => { save.coins += 30; sfx.buy(); toast(t('t_ad')); saveNow(); renderShop(); updateHud(); };
  list.appendChild(ad);
}
function buyItem(k, cost, nm) {
  if (save.coins < cost) { toast(t('t_need_coins')); return; }
  save.coins -= cost; save.items[k]++; sfx.buy(); toast(t('t_bought', { item: nm })); saveNow();
  renderShop(); updateHud(); if (run) updateDock();
}
function openShop() { modalBack = null; renderShop(); openModal('mShop'); }
function openCodex(fromIntro) { modalBack = fromIntro ? 'mIntro' : null; renderCodex(); openModal('mCodex'); }

/* ════════════════ input ════════════════ */
function nearestThread(p, maxD) {
  let best = null, bd = maxD;
  for (const th of run.threads) { if (!threadVisible(th)) continue; const pts = threadPoly(th, nowMs()); for (let i = 0; i < pts.length - 1; i++) { const d = distSeg(p, pts[i], pts[i + 1]); if (d.d < bd) { bd = d.d; best = { th, pt: d.pt }; } } }
  return best;
}
function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
  const u = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1);
  const q = { x: a.x + dx * u, y: a.y + dy * u };
  return { d: Math.hypot(p.x - q.x, p.y - q.y), pt: q };
}
function segIntersect(a, b, c, d) {
  const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y };
  const den = r.x * s.y - r.y * s.x; if (Math.abs(den) < 1e-6) return null;
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den; const u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { x: a.x + r.x * t, y: a.y + r.y * t };
  return null;
}
function pickButtonAt(p) {
  // top layer first
  const layers = Array.from(new Set(run.boards.filter(b => b.state === 'alive').map(b => b.layer))).sort((a, b) => a - b);
  for (const L of layers) {
    for (const bt of run.buttons) {
      if (bt.state !== 'on' || bt.board.state !== 'alive' || bt.board.layer !== L) continue;
      if (isCovered(bt)) continue;
      const w = btnWorld(bt); if (Math.hypot(p.x - w.x, p.y - w.y) <= HITR) return bt;
    }
  }
  return null;
}
function coveredButtonAt(p) {
  for (const bt of run.buttons) { if (bt.state !== 'on' || bt.board.state !== 'alive') continue; if (!isCovered(bt)) continue; const w = btnWorld(bt); if (Math.hypot(p.x - w.x, p.y - w.y) <= HITR) return bt; }
  return null;
}
function onDown(e) {
  if (!run) return;
  sfx.unlock();
  const p = c2d(e.clientX, e.clientY);
  ptr.down = true; ptr.x = p.x; ptr.y = p.y; ptr.x0 = p.x; ptr.y0 = p.y; ptr.mode = null; ptr.swipe = [];
  if (run.status !== 'play') return;
  if (run.scissors) {
    const hit = nearestThread(p, 22);
    if (hit) { if (snipThread(hit.th, hit.pt)) { ptr.mode = 'snipdone'; return; } }
    ptr.mode = 'swipe'; ptr.swipe.push({ x: p.x, y: p.y });
    return;
  }
  const bt = pickButtonAt(p);
  if (bt) { ptr.mode = 'pluck'; tryPluck(bt); return; }
  const cov = coveredButtonAt(p);
  if (cov) { toastOnce('cov', t('t_covered')); sfx.wobble(); return; }
  const hit = nearestThread(p, 14);
  if (hit) { hit.th.vib = 5; sfx.wobble(); toastOnce('thr', t('t_thread')); return; }
}
function onMove(e) {
  const p = c2d(e.clientX, e.clientY); ptr.x = p.x; ptr.y = p.y; ptr.inside = true;
  if (!ptr.down || !run || run.status !== 'play') return;
  if (ptr.mode === 'swipe' && run.scissors) {
    const last = ptr.swipe[ptr.swipe.length - 1] || { x: ptr.x0, y: ptr.y0 };
    const now = { x: p.x, y: p.y };
    let cut = false;
    for (const th of run.threads) {
      if (!threadVisible(th)) continue;
      const pts = threadPoly(th, nowMs());
      for (let i = 0; i < pts.length - 1; i++) { const ix = segIntersect(last, now, pts[i], pts[i + 1]); if (ix) { if (snipThread(th, ix)) { cut = true; } break; } }
      if (cut) break;
    }
    ptr.swipe.push(now); if (ptr.swipe.length > 24) ptr.swipe.shift();
    if (cut) { ptr.mode = 'snipdone'; ptr.swipe = []; }
  }
}
function onUp() { ptr.down = false; ptr.mode = null; ptr.swipe = []; }

/* ════════════════ render ════════════════ */
function drawScissorsCursor(ctx, x, y, ts) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 + Math.sin(ts * 0.004) * 0.08);
  ctx.font = '26px "MaruBuri",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,8,3,.85)'; ctx.strokeText('✂', 2, 2); ctx.fillStyle = '#ffe3a0'; ctx.fillText('✂', 2, 2);
  ctx.restore();
}
function render(ts) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!run) return;
  const k = view.dpr * view.s;
  ctx.setTransform(k, 0, 0, k, view.dpr * (view.left + view.ox), view.dpr * (view.top + view.oy));
  ctx.save();
  const sc = run.shake;
  if (sc.t0 + sc.dur > ts) { const p = 1 - (ts - sc.t0) / sc.dur; const a = sc.amp * p; ctx.translate(rnd(-a, a), rnd(-a, a)); }

  const boards = run.boards.filter(b => b.state !== 'fallen').sort((a, b) => b.layer - a.layer);
  const q = spriteQ();
  for (const bd of boards) {
    if (Math.abs(bd.q - q) > 0.35) { bd.sprite = makeBoardSprite(bd, q); bd.q = q; }
    drawBoard(ctx, bd);
    if (bd.state === 'alive') {
      const jl = Math.max(0, 1 - (ts - bd.joltT) / 280);
      for (const bt of run.buttons) {
        if (bt.board !== bd || bt.state !== 'on') continue;
        const w = btnWorld(bt);
        drawButton(ctx, bt.c, w.x, w.y, R, { rot: bd.body.angle, lift: 0.12, thickX: 2.6, thickY: 2.2, glow: 0.10 + jl * 0.55 });
      }
    }
  }
  if (run.scissors) { ctx.save(); ctx.fillStyle = 'rgba(10,4,3,.32)'; ctx.fillRect(-80, -80, PW + 160, PH + 200); ctx.restore(); }
  for (const th of run.threads) if (threadVisible(th)) drawThread(ctx, th, ts);
  for (const an of run.anims) {
    const p = clamp((ts - an.t0) / an.dur, 0, 1);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const m = 1 - e;
    an.cur.x = m * m * an.from.x + 2 * m * e * an.ctrl.x + e * e * an.to.x;
    an.cur.y = m * m * an.from.y + 2 * m * e * an.ctrl.y + e * e * an.to.y;
    const sc2 = lerp(1.16, an.scale1, e);
    const phi = e * an.turns * TAU * an.dir;
    const rot = e * an.spin;
    drawButton(ctx, an.btn.c, an.cur.x, an.cur.y, R, { phi, rot, scale: sc2, lift: 1 - e * 0.6, thick: R * 0.36, thickY: 2.4, glow: 0.85 });
  }
  drawFx(ctx, ts);
  if (run.scissors && ptr.inside && !ptr.down) drawScissorsCursor(ctx, ptr.x, ptr.y, ts);
  ctx.restore();
}

/* ════════════════ main loop ════════════════ */
let lastTs = 0, acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  const dt = Math.min(50, ts - lastTs); lastTs = ts;
  if (run) {
    if (run.status === 'play') run.elapsed += dt;
    if (run.feverT > 0) { run.feverT = Math.max(0, run.feverT - dt / 1000); if (run.feverT === 0) updateCombo(); }
    if (run.combo > 0 && run.feverT <= 0 && nowMs() > run.comboUntil) { run.combo = 0; updateCombo(); }
    if (run.scissors && nowMs() > run.scissorsT) toggleScissors(false);
    acc += dt; let n = 0;
    while (acc >= 16.66 && n < 3) { M.Engine.update(engine, 16.66); acc -= 16.66; n++; }
    if (n >= 3) acc = 0;
    for (const bd of run.boards) {
      if (bd.state !== 'falling') continue;
      const p = bd.body.position;
      if (!bd.thud && p.y > PH * 0.82) { bd.thud = true; sfx.thud(); shake(9, 300); spawnDust(p.x, PH - 4, 12, '#b99a76'); const c = d2c(p.x, PH - 20); spawnText(c2d(c.x, c.y).x, PH - 24, t('f_crash'), { size: 21, color: '#f0cf98', life: 760, rise: 22 }); }
      if (p.y - bd.h > PH + 70) { bd.state = 'fallen'; M.Composite.remove(world, bd.body); checkStageEnd(); }
    }
    for (const an of run.anims.slice()) { if ((ts - an.t0) / an.dur >= 1) arrive(an); }
    for (const th of run.threads) if (th.vib > 0.05) th.vib *= 0.93;
    updateFx(dt);
  }
  render(ts);
}

/* ════════════════ wire up ════════════════ */
canvas.addEventListener('pointerdown', onDown);
window.addEventListener('pointermove', onMove);
window.addEventListener('pointerup', onUp);
window.addEventListener('pointercancel', onUp);
canvas.addEventListener('pointerleave', () => { ptr.inside = false; });
canvas.addEventListener('pointerenter', () => { ptr.inside = true; });
window.addEventListener('resize', () => { layout(); });

$('#brandBtn').onclick = () => { if (run) { if (run.status === 'play') { run.status = 'paused'; } } sfx.click(); openIntro(save.lastStage || Math.min(save.unlocked - 1, STAGES.length - 1)); };
$('#langBtn').onclick = () => { save.lang = save.lang === 'ko' ? 'en' : 'ko'; saveNow(); applyI18n(); if (run) { renderBoxesFull(); renderTemp(); updateHud(); updateCombo(); } if ($('#mIntro').classList.contains('show')) renderIntro(); if ($('#mCodex').classList.contains('show')) renderCodex(); if ($('#mShop').classList.contains('show')) renderShop(); if ($('#mFail').classList.contains('show')) { $('#failUndo').textContent = t('btn_undo_use'); } $('#langBtn').textContent = save.lang === 'ko' ? 'KO' : 'EN'; sfx.click(); };
$('#sndBtn').onclick = () => { save.muted = !save.muted; saveNow(); if (!save.muted) sfx.unlock(); updateHud(); };
$('#coinPill').onclick = () => { sfx.click(); openShop(); };
$('#scBtn').onclick = () => { sfx.unlock(); toggleScissors(); };
$('#holeBtn').onclick = () => {
  if (!run || run.status !== 'play') return; sfx.unlock();
  if (save.items.hole <= 0) { openShop(); return; }
  if (run.tempCap >= TEMP_MAX) { toast(t('t_hole_max')); return; }
  save.items.hole--; run.tempCap++; run.temp.push(null);
  for (const s of run.undoStack) if (s) { s.tempCap++; s.temp.push(null); }
  renderTemp(); updateDock(); saveNow(); sfx.key(); toast(t('t_hole_add'));
};
$('#undoBtn').onclick = () => { sfx.unlock(); useUndo(); };
$('#codexBtn').onclick = () => { sfx.unlock(); sfx.click(); openCodex(false); };
$('#introStart').onclick = () => { sfx.unlock(); sfx.click(); hideOverlay(); startStage(introSel); };
$('#introCodex').onclick = () => { sfx.click(); openCodex(true); };
$('#clearGo').onclick = () => { sfx.click(); const act = $('#clearGo').dataset.act; hideOverlay(); if (act === 'unbox') startUnbox(); else if (act === 'next') startStage(run.idx + 1); else openIntro(); };
$('#clearRetry').onclick = () => { sfx.click(); hideOverlay(); startStage(run.idx); };
$('#clearMenu').onclick = () => { sfx.click(); openIntro(Math.min(save.unlocked - 1, STAGES.length - 1)); };
$('#failUndo').onclick = () => { if (save.items.undo <= 0) return; if (doUndo()) { save.items.undo--; updateDock(); saveNow(); } };
$('#failRetry').onclick = () => { sfx.click(); hideOverlay(); if (run) startStage(run.idx); };
$('#failMenu').onclick = () => { sfx.click(); openIntro(Math.min(save.unlocked - 1, STAGES.length - 1)); };
$('#ubBtn').onclick = () => { sfx.click(); hideOverlay(); const idx = run ? run.idx : 0; if (idx < STAGES.length - 1) startStage(idx + 1); else openIntro(STAGES.length - 1); };
$$('[data-close]').forEach(b => b.onclick = () => { sfx.click(); if (modalBack) { const b2 = modalBack; modalBack = null; openModal(b2); if (b2 === 'mIntro') renderIntro(); } else hideOverlay(); });
overlay.addEventListener('pointerdown', (e) => { if (e.target !== overlay) return; if (!($('#mShop').classList.contains('show') || $('#mCodex').classList.contains('show'))) return; if (modalBack) { const b2 = modalBack; modalBack = null; openModal(b2); } else hideOverlay(); });

/* ════════════════ debug / verify API ════════════════ */
function stateSnapshot() {
  if (!run) return { run: false, keys: save.keys, coins: save.coins, items: Object.assign({}, save.items), lang: save.lang, plushies: save.plushies.slice(), unlocked: save.unlocked, cleared: Object.assign({}, save.cleared), best: Object.assign({}, save.best) };
  return {
    run: true, stage: run.stage.id, stageIdx: run.idx, status: run.status, score: run.score, combo: run.combo, fever: run.feverT, boxesDone: run.boxesDone, elapsed: run.elapsed,
    scissors: run.scissors, anims: run.anims.length, undoDepth: run.undoStack.length, tempCap: run.tempCap,
    boxes: run.boxes.map(b => ({ color: b.color, filled: b.filled.length, state: b.state, ids: b.filled.slice() })),
    temp: run.temp.slice(), vortex: Object.keys(run.vortex).map(k => [k, run.vortex[k].length]),
    buttons: run.buttons.map(b => { const w = btnWorld(b); const c = d2c(w.x, w.y); return { id: b.id, c: b.c, state: b.state, covered: isCovered(b), board: b.board.id, layer: b.board.layer, boardState: b.board.state, x: w.x, y: w.y, cx: c.x, cy: c.y, lx: b.lx, ly: b.ly }; }),
    boards: run.boards.map(b => ({ id: b.id, layer: b.layer, mat: b.mat, state: b.state, pins: b.pins.size, x: b.body.position.x, y: b.body.position.y, angle: b.body.angle, x0: b.x0, y0: b.y0, w: b.w, h: b.h })),
    threads: run.threads.map(th => { const pa = btnWorld(th.a), pb = btnWorld(th.b), c = threadCtrl(pa, pb, th, nowMs()); const mid = threadPoint(th, 0.5, nowMs()); const ca = d2c(pa.x, pa.y), cb = d2c(pb.x, pb.y), cm = d2c(mid.x, mid.y); return { a: th.a.id, b: th.b.id, color: th.color, alive: th.alive, visible: threadVisible(th), ax: ca.x, ay: ca.y, bx: cb.x, by: cb.y, mx: cm.x, my: cm.y, dx: mid.x, dy: mid.y }; }),
    keys: save.keys, coins: save.coins, items: Object.assign({}, save.items), lang: save.lang, plushies: save.plushies.slice(), unlocked: save.unlocked, cleared: Object.assign({}, save.cleared), best: Object.assign({}, save.best), lastStage: save.lastStage,
    modal: $$('.modal.show').map(m => m.id)[0] || null
  };
}
window.__BJ = {
  version: 1,
  state: stateSnapshot,
  view: () => ({ s: view.s, ox: view.ox, oy: view.oy, left: view.left, top: view.top, PW, PH, R }),
  d2c, c2d,
  startStage: (i) => { hideOverlay(); startStage(i); },
  openIntro: (i) => openIntro(i),
  toggleScissors: () => toggleScissors(),
  useHole: () => $('#holeBtn').onclick(),
  useUndo: () => useUndo(),
  // helpers for verification (still go through real pointer events on canvas)
  threadSamplePoint: (idx, u) => { const th = run && run.threads[idx]; if (!th) return null; const p = threadPoint(th, u == null ? 0.5 : u, nowMs()); return d2c(p.x, p.y); },
  resetSave: () => { save = defaultSave(); saveNow(); }
};

/* ════════════════ init ════════════════ */
layout();
applyI18n();
requestAnimationFrame(frame);
loadAll().then(() => {
  updateHud();
  // first load: always open the title card on stage select (unless a run already started)
  if (!run) openIntro(clamp(Math.min(save.unlocked - 1, STAGES.length - 1), 0, STAGES.length - 1));
  window.__BJ.ready = true;
});
})();
