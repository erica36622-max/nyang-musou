/* ============================================================
 * 냥냥 히어로 · 공용 유틸
 * ============================================================ */
window.NH = window.NH || {};

NH.Util = {
  clamp(v, a, b){ return v < a ? a : (v > b ? b : v); },
  /* 9-9차: 받침에 맞는 한국어 조사 — "화석 원목이 / 베리가" */
  josa(word, pair){
    const w = String(word == null ? '' : word).trim();
    const p = pair || '이가';
    if (!w) return p.charAt(0);
    const code = w.charCodeAt(w.length - 1);
    if (code < 0xAC00 || code > 0xD7A3){
      const digMap = { '0': 1, '1': 1, '2': 0, '3': 1, '4': 0, '5': 0, '6': 1, '7': 1, '8': 1, '9': 0 };
      const last = w[w.length - 1];
      if (digMap[last] != null) return p.charAt(digMap[last]);
      return p.charAt(0);
    }
    const jong = (code - 0xAC00) % 28;
    return p.charAt(jong === 0 ? 1 : 0);
  },
  lerp(a, b, t){ return a + (b - a) * t; },
  /* 프레임 독립 감쇠 (smooth damp) */
  damp(cur, target, smooth, dt){ const k = 1 - Math.exp(-dt / Math.max(0.0001, smooth)); return cur + (target - cur) * k; },
  rand(a, b){ return a + Math.random() * (b - a); },
  randInt(a, b){ return Math.floor(a + Math.random() * (b - a + 1)); },
  pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; },
  /* 가중치 선택: arr[{w}] */
  weighted(arr, rng){
    const r = (rng || Math.random);
    let total = 0;
    for (const it of arr) total += (it.w != null ? it.w : it.weight || 0);
    let x = r() * total;
    for (const it of arr){ x -= (it.w != null ? it.w : it.weight || 0); if (x <= 0) return it; }
    return arr[arr.length - 1];
  },
  uuid(){ return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
  /* BigNumberFormatter: 1,000 이상은 K M B T Qa 단위로 */
  fmt(n){
    n = Number(n) || 0;
    const neg = n < 0; n = Math.abs(n);
    if (n < 1000) return (neg ? '-' : '') + (n < 10 && n % 1 !== 0 ? n.toFixed(1) : Math.floor(n));
    const units = ['K','M','B','T','Qa','Qi','Sx','Sp'];
    let i = -1;
    while (n >= 1000 && i < units.length - 1){ n /= 1000; i++; }
    return (neg ? '-' : '') + (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + units[i];
  },
  fmtTime(sec){
    sec = Math.max(0, Math.ceil(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  },
  angleDiff(a, b){
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  },
  rotateTowards(cur, target, maxStep){
    const d = this.angleDiff(cur, target);
    if (Math.abs(d) <= maxStep) return target;
    return cur + Math.sign(d) * maxStep;
  },
  /* NaN / undefined 세이브 자동 복구 */
  safeNum(v, fallback){
    const n = typeof v === 'number' ? v : parseFloat(v);
    return (isFinite(n) && !isNaN(n)) ? n : fallback;
  },
  safeInt(v, fallback, min, max){
    let n = Math.floor(this.safeNum(v, fallback));
    if (min != null) n = Math.max(min, n);
    if (max != null) n = Math.min(max, n);
    return n;
  },
  vibrate(ms){
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  },
  now(){ return performance.now() / 1000; }
};

/* 저장소 — mini-app localStorage (기기에 저장, 앱 재시작에도 유지) */
NH.Save = {
  KEY: 'nyangHero.save.v2',
  write(obj){
    try { localStorage.setItem(this.KEY, JSON.stringify(obj)); return true; } catch (e){ return false; }
  },
  read(){
    try { const raw = localStorage.getItem(this.KEY); return raw ? JSON.parse(raw) : null; } catch (e){ return null; }
  },
  clear(){ try { localStorage.removeItem(this.KEY); } catch (e) {} },
  /* 세이브 상태: ok | none | bad */
  status(){
    let raw = null;
    try { raw = localStorage.getItem(this.KEY); } catch (e) { return 'none'; }
    if (!raw) return 'none';
    try { const o = JSON.parse(raw); return o && typeof o === 'object' ? 'ok' : 'bad'; } catch (e) { return 'bad'; }
  },
  has(){ return this.status() === 'ok'; }
};
