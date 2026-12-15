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
    /* 11차 H(?v=39): 10,000 미만은 콤마 전체 표기 · 이상만 K/M 축약 */
    if (n < 10000) {
      const v = (n % 1 === 0) ? String(Math.floor(n)) : String(parseFloat(n.toFixed(1)));
      const parts = v.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (neg ? '-' : '') + parts.join('.');
    }
    const units = ['K','M','B','T','Qa','Qi','Sx','Sp'];
    let i = -1;
    while (n >= 1000 && i < units.length - 1){ n /= 1000; i++; }
    /* #92: 5.00K → 5K 처럼 소수점 자리 낭비 제거 */
    return (neg ? '-' : '') + String(parseFloat(n < 10 ? n.toFixed(1) : n < 100 ? n.toFixed(1) : String(Math.floor(n)))) + units[i];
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
    /* 10차: 상단 🔊/🔇 토글과 일관 — 음소거면 진동도 멈춘다 */
    try {
      if (window.NH && NH.Audio && NH.Audio.muted) return;
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  },
  now(){ return performance.now() / 1000; }
};

/* ============================================================
 * 저장소 — mini-app localStorage (10차 · ?v=31)
 *  - 5초 주기 자동 저장 + 중요 이벤트 즉시 flush (progress.save)
 *  - 저장 타임스탬프 / 세션 토큰 비교로 다중 탭(사파리 중복 탭) 덮어쓰기 방어
 * ============================================================ */
NH.Save = {
  KEY: 'nyangHero.save.v2',
  META: 'nyangHero.save.meta.v1',
  LOCK: 'nyangHero.tab.lock.v1',
  STALE_MS: 8000,        /* 이 시간 넘게 heartbeat 없으면 다른 탭은 죽은 것으로 본다 */
  BEAT_MS: 2000,

  SID: null,
  _seq: 0,
  _lastWrite: 0,         /* 이 탭이 마지막으로 쓴(또는 읽은) 저장 시각 */
  _secondary: false,     /* true면 다른 탭이 주인 → 이 탭은 저장하지 않는다 */
  _owner: '',
  _foreign: 0,           /* 다른 탭이 더 새로운 세이브를 쓴 시각 */
  _warned: false,
  _booted: false,
  _reason: '',
  _stats: { writes: 0, skips: 0, reads: 0, takes: 0, clears: 0 },

  /* ---------- 초기화: 세션 토큰 발급 + 탭 소유권 판정 ---------- */
  init(){
    if (this._booted) return this;
    this._booted = true;
    this.SID = 'tab_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    const m = this.readMeta();
    this._lastWrite = (m && m.t) ? m.t : 0;
    const lock = this.readLock();
    const now = Date.now();
    this._secondary = !!(lock && lock.sid && lock.sid !== this.SID && (now - (lock.beat || 0)) < this.STALE_MS);
    this._owner = this._secondary ? lock.sid : this.SID;
    if (!this._secondary) this.claimLock();
    this.bindEvents();
    this.startBeat();
    return this;
  },
  readLock(){
    try { const raw = localStorage.getItem(this.LOCK); return raw ? JSON.parse(raw) : null; } catch (e){ return null; }
  },
  claimLock(){
    try { localStorage.setItem(this.LOCK, JSON.stringify({ sid: this.SID, beat: Date.now(), v: 31 })); return true; } catch (e){ return false; }
  },
  startBeat(){
    if (this._beatTimer) return;
    this._beatTimer = setInterval(() => this.beat(), this.BEAT_MS);
    try { if (this._beatTimer.unref) this._beatTimer.unref(); } catch (e) {}
  },
  /* 한 번의 소유권 점검 — 사파리 중복 탭·백그라운드 탭에서 서로 덮어쓰지 않게 */
  beat(){
    const lock = this.readLock();
    const now = Date.now();
    const freshOther = !!(lock && lock.sid && lock.sid !== this.SID && (now - (lock.beat || 0)) < this.STALE_MS);
    if (freshOther){
      if (!this._secondary){
        this._secondary = true;
        this._owner = lock.sid;
        this._stats.skips = this._stats.skips || 0;
        this.yielded();
      }
      return;
    }
    if (this._secondary){
      /* 다른 탭이 사라졌다 → 이 탭이 저장을 이어받는다 */
      this._secondary = false;
      this._owner = this.SID;
      this._stats.takes++;
      try { if (NH.UI && NH.UI.toast) NH.UI.toast('다른 탭이 닫혀 이 탭이 저장을 이어받았어요', 'good'); } catch (e) {}
    }
    this.claimLock();
  },
  yielded(){
    if (this._yieldedOnce) return;
    this._yieldedOnce = true;
    try { if (NH.UI && NH.UI.toast) NH.UI.toast('다른 탭에서 플레이 중 — 이 탭은 자동 저장을 멈췄어요', 'warn'); } catch (e) {}
  },
  /* 탭이 다시 보일 때 소유권 재확인 */
  recheck(){ this.beat(); return this._secondary; },
  bindEvents(){
    if (this._bound) return;
    this._bound = true;
    /* 다른 탭이 저장을 갈아치우면 감지 */
    window.addEventListener('storage', (e) => {
      if (e.key === this.KEY && e.newValue){
        try {
          const o = JSON.parse(e.newValue);
          const meta = o && o._meta;
          if (meta && meta.sid && meta.sid !== this.SID) this._foreign = Math.max(this._foreign, meta.t || 0);
        } catch (err) {}
      }
    });
  },
  isSecondary(){ return this._secondary; },
  meta(){ return { t: this._lastWrite, sid: this.SID, seq: this._seq, v: 31, reason: this._reason }; },
  readMeta(){
    try { const raw = localStorage.getItem(this.META); if (!raw) return null; const o = JSON.parse(raw); return (o && typeof o === 'object') ? o : null; } catch (e){ return null; }
  },
  writeMeta(m){
    try { localStorage.setItem(this.META, JSON.stringify(m)); } catch (e) {}
  },

  /* ---------- 쓰기 (세션 토큰·타임스탐프 비교 후에만) ---------- */
  write(obj, reason){
    if (!obj) return false;
    this._reason = reason || 'auto';
    if (this._secondary){
      this._stats.skips++;
      return false;
    }
    /* 다른 탭이 "지금도 살아 있는가"(beat 신선도) + 그 탭이 더 새로운 세이브를 썼는가 */
    const lock = this.readLock();
    const now = Date.now();
    const otherAlive = !!(lock && lock.sid && lock.sid !== this.SID && (now - (lock.beat || 0)) < this.STALE_MS);
    const m = this.readMeta();
    if (otherAlive && m && m.sid && m.sid !== this.SID && (m.t || 0) > this._lastWrite){
      this._foreign = Math.max(this._foreign, m.t || 0);
      this._secondary = true;
      this._owner = m.sid;
      this._stats.skips++;
      this.yielded();
      return false;
    }
    const t = Date.now();
    this._seq++;
    const meta = { t, sid: this.SID, seq: this._seq, v: 31, reason: this._reason };
    obj._meta = meta;
    let ok = false;
    try { localStorage.setItem(this.KEY, JSON.stringify(obj)); ok = true; } catch (e){ ok = false; }
    if (ok){
      this._lastWrite = t;
      this.writeMeta(meta);
      this._stats.writes++;
    }
    return ok;
  },
  read(){
    this._stats.reads++;
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      return o;
    } catch (e){ return null; }
  },
  clear(){
    this._stats.clears++;
    try { localStorage.removeItem(this.KEY); localStorage.removeItem(this.META); } catch (e) {}
  },
  /* 세이브 상태: ok | none | bad */
  status(){
    let raw = null;
    try { raw = localStorage.getItem(this.KEY); } catch (e) { return 'none'; }
    if (!raw) return 'none';
    try { const o = JSON.parse(raw); return o && typeof o === 'object' ? 'ok' : 'bad'; } catch (e) { return 'bad'; }
  },
  has(){ return this.status() === 'ok'; },
  status_all(){
    return {
      sid: this.SID, secondary: this._secondary, owner: this._owner,
      lastWrite: this._lastWrite, foreign: this._foreign, seq: this._seq,
      stats: Object.assign({}, this._stats), meta: this.readMeta()
    };
  }
};
NH.Save.init();
