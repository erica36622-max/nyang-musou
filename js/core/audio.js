/* ============================================================
 * 냥냥 히어로 · Web Audio SFX (10차 · ?v=31)
 *  - 외부 mp3 없이 순수 Web Audio API 합성
 *  - 첫 사용자 입력(터치/클릭/키)에 AudioContext 자동 unlock + resume
 *  - 상단 🔊/🔇 토글과 100% 연동 (음소거 시 진동까지 일관 정지)
 *  - 5종+ 효과음: 타격(무기/치명타 구분) · 채집/벌목 · 코인/전리품 ·
 *                레벨업/강화 성공 팡파르 · UI 클릭
 *  - 동시 재생 상한(8채널) + 종류별 최소 간격 쿨다운 + 리미터(컴프레서)
 * ============================================================ */
window.NH = window.NH || {};

NH.Audio = {
  ctx: null,
  master: null,
  limiter: null,
  muted: false,
  volume: 0.55,
  unlocked: false,
  lastAt: {},
  voices: 0,
  MAX_VOICES: 8,
  MIN_GAP: 0.06,
  /* 10차: 종류별 최소 재생 간격 (초) — 연타 시 기계음 방지 */
  GAP: {
    hit: 0.045, crit: 0.06, chop: 0.07, loot: 0.045, ui: 0.04,
    fanfare: 0.3, coin: 0.05, swing: 0.06, smash: 0.09
  },
  counts: {},   /* 10차: 종류별 재생 횟수(검증용) */
  blocked: 0,   /* 게이트에 막힌 횟수 */

  init(){
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      /* 10차: 여러 효과음이 겹쳐도 찢어지지 않게 리미터 한 단 */
      try {
        this.limiter = this.ctx.createDynamicsCompressor();
        this.limiter.threshold.value = -14;
        this.limiter.knee.value = 24;
        this.limiter.ratio.value = 6;
        this.limiter.attack.value = 0.004;
        this.limiter.release.value = 0.18;
        this.master.connect(this.limiter);
        this.limiter.connect(this.ctx.destination);
      } catch (e) {
        this.master.connect(this.ctx.destination);
      }
    } catch (e) { this.ctx = null; }
  },
  resume(){
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state !== 'running'){
      try { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }
    if (this.ctx.state === 'running') this.unlocked = true;
    return this.unlocked;
  },
  /* 10차: 첫 사용자 입력 1회로 오디오 잠금 해제 (iOS/사파리 정책 대응) */
  bindUnlock(){
    if (this._unlockBound) return;
    this._unlockBound = true;
    const fire = () => {
      this.resume();
      /* 무음 1샘플 재생으로 iOS 오디오 세션을 깨운다 */
      try {
        if (this.ctx && this.ctx.state === 'running'){
          const o = this.ctx.createOscillator(), g = this.ctx.createGain();
          g.gain.value = 0.0001;
          o.connect(g); g.connect(this.master);
          o.start(); o.stop(this.ctx.currentTime + 0.01);
        }
      } catch (e) {}
      if (this.unlocked && this._unlockBound && !this._unlockDone){
        this._unlockDone = true;
        this._unlockBound = false;
        ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click'].forEach(ev =>
          document.removeEventListener(ev, fire, true));
      }
    };
    ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click'].forEach(ev =>
      document.addEventListener(ev, fire, { capture: true, passive: true }));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.ctx && this.ctx.state === 'suspended' && !this.muted) this.resume();
    });
  },
  setMuted(m){
    this.muted = !!m;
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
    if (this.muted){ this.lastAt = {}; this.voices = 0; }
    /* 음소거 = 소리·진동 함께 정지 (일관 동작) */
    try { if (this.muted && navigator.vibrate) navigator.vibrate(0); } catch (e) {}
    return this.muted;
  },
  toggleMuted(){ return this.setMuted(!this.muted); },
  setVolume(v){
    this.volume = NH.Util.clamp(Number(v) || 0, 0, 1);
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
    return this.volume;
  },
  status(){
    return {
      ready: !!this.ctx, state: this.ctx ? this.ctx.state : 'none',
      unlocked: !!this.unlocked, muted: !!this.muted, volume: this.volume,
      voices: this.voices, maxVoices: this.MAX_VOICES,
      counts: Object.assign({}, this.counts), blocked: this.blocked,
      kinds: ['impact', 'chop', 'loot', 'fanfare', 'ui']
    };
  },
  /* 공통 게이트: 간격 + 채널 제한 */
  _gate(name){
    if (this.muted || !this.ctx) return false;
    if (this.ctx.state !== 'running'){ this.blocked++; return false; }
    const t = this.ctx.currentTime;
    const gap = this.GAP[name] != null ? this.GAP[name] : this.MIN_GAP;
    if (this.lastAt[name] && t - this.lastAt[name] < gap){ this.blocked++; return false; }
    if (this.voices >= this.MAX_VOICES){ this.blocked++; return false; }
    this.lastAt[name] = t;
    this.counts[name] = (this.counts[name] || 0) + 1;
    return true;
  },
  _voice(node, dur){
    this.voices++;
    setTimeout(() => { this.voices = Math.max(0, this.voices - 1); }, dur * 1000 + 60);
    try { node.stop(this.ctx.currentTime + dur + 0.02); } catch (e) {}
  },
  tone(freq, dur, type, gain, when, slideTo){
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain == null ? 0.18 : gain), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); this._voice(o, dur + (when || 0));
  },
  noise(dur, filterFreq, gain, type, when, q){
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = type || 'highpass'; f.frequency.value = filterFreq || 1200; f.Q.value = q || 1;
    const g = this.ctx.createGain(); g.gain.value = gain == null ? 0.15 : gain;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t0);
    this.voices++;
    setTimeout(() => { this.voices = Math.max(0, this.voices - 1); }, dur * 1000 + 40);
  },

  /* ================= 5종+ 효과음 (10차) ================= */

  /* 1) 타격음 — 무기 종류·치명타 구분
   *    kind: 'slash' | 'blunt' | 'pierce' | 'ranged' | 'magic' | 'crit' | 'hit'
   *    opts: { heavy:bool, boss:bool } */
  impact(kind, opts){
    opts = opts || {};
    const k = kind || 'slash';
    const name = (k === 'crit' || opts.crit) ? 'crit' : 'hit';
    if (!this._gate(name)) return false;
    const heavy = !!opts.heavy || k === 'blunt';
    const boss = !!opts.boss;
    if (k === 'crit' || opts.crit){
      /* 치명타: 날카로운 금속 파열 + 높은 ping 두 겹 */
      this.noise(0.075, boss ? 1400 : 2100, boss ? 0.16 : 0.13, 'bandpass', 0, 1.8);
      this.tone(boss ? 620 : 880, 0.09, 'square', 0.085, 0, boss ? 260 : 340);
      this.tone(boss ? 1240 : 1620, 0.12, 'triangle', 0.05, 0.028, boss ? 620 : 780);
      this.noise(0.14, 320, boss ? 0.12 : 0.07, 'lowpass', 0.01, 0.9);
    } else if (k === 'blunt'){
      /* 둔기/대검: 낮게 깔리는 thud + 흙먼지 */
      this.noise(0.13, 420, 0.15, 'lowpass', 0, 0.9);
      this.tone(132, 0.16, 'square', 0.09, 0, 58);
      this.tone(210, 0.07, 'triangle', 0.05, 0.01, 120);
    } else if (k === 'pierce'){
      /* 창/단검 찌르기: 짧고 마른 틱 */
      this.noise(0.045, 3000, 0.1, 'highpass', 0, 1.4);
      this.tone(760, 0.05, 'square', 0.05, 0, 380);
    } else if (k === 'ranged'){
      /* 원거리 명중: 나무 탄착 + 작은 튕김 */
      this.noise(0.06, 1100, 0.09, 'bandpass', 0, 1.6);
      this.tone(380, 0.06, 'triangle', 0.05, 0, 210);
    } else {
      /* 기본 베기 타격 */
      this.noise(0.07, 950, 0.10, 'bandpass', 0, 1.4);
      this.tone(200, 0.07, 'square', 0.05, 0, 110);
      if (heavy) this.tone(96, 0.1, 'sine', 0.05, 0, 60);
    }
    if (boss) this.tone(72, 0.16, 'sine', 0.06, 0.01, 44);
    return true;
  },

  /* 2) 채집/벌목 — 'wood' | 'ore' | 'herb' | 'stone' | 'chest' */
  chop(kind){
    if (!this._gate('chop')) return false;
    const k = kind || 'wood';
    if (k === 'ore' || k === 'stone'){
      this.noise(0.09, 2500, 0.12, 'bandpass', 0, 2.1);
      this.tone(1180, 0.07, 'square', 0.05, 0, 520);
      this.tone(180, 0.08, 'triangle', 0.05, 0.01, 96);
    } else if (k === 'herb'){
      this.noise(0.06, 4200, 0.07, 'highpass', 0, 0.8);
      this.tone(660, 0.06, 'sine', 0.04, 0, 940);
    } else if (k === 'chest'){
      this.noise(0.1, 800, 0.12, 'bandpass', 0, 1.1);
      this.tone(300, 0.09, 'square', 0.06, 0, 150);
      this.tone(520, 0.08, 'triangle', 0.04, 0.04, 700);
    } else {
      /* 나무: 나이프가 파고드는 둔탁한 울림 */
      this.noise(0.09, 700, 0.15, 'lowpass', 0, 1.2);
      this.tone(180, 0.08, 'triangle', 0.07, 0, 90);
      this.tone(340, 0.05, 'sine', 0.03, 0.02, 210);
    }
    return true;
  },

  /* 3) 코인/전리품 획득 — 'coin' | 'gem' | 'mat' | 'gear' | 'xp' */
  loot(kind, pitch){
    if (!this._gate('loot')) return false;
    const k = kind || 'mat';
    /* 10차: 호출부 실수(NaN·객체)가 오디오 그래프를 깨지 않게 방어 */
    const pn = (typeof pitch === 'number' && isFinite(pitch)) ? pitch : 1;
    let p = NH.Util.clamp(pn, 0.85, 2.2);
    if (k === 'coin'){
      this.tone(880 * p, 0.075, 'sine', 0.09, 0, 1320 * p);
      this.tone(1320 * p, 0.09, 'sine', 0.05, 0.02, 1760 * p);
    } else if (k === 'gem'){
      this.tone(1046 * p, 0.1, 'triangle', 0.08, 0, 1568 * p);
      this.tone(1568 * p, 0.12, 'sine', 0.05, 0.03, 2093 * p);
      this.tone(2093 * p, 0.14, 'sine', 0.03, 0.06, 2637 * p);
    } else if (k === 'gear'){
      this.tone(392 * p, 0.12, 'triangle', 0.09, 0);
      this.tone(587 * p, 0.14, 'triangle', 0.07, 0.035);
      this.tone(784 * p, 0.18, 'sine', 0.05, 0.07);
    } else if (k === 'xp'){
      this.tone(720 * p, 0.07, 'triangle', 0.055, 0, 1020 * p);
    } else {
      this.tone(560 * p, 0.06, 'triangle', 0.06, 0, 980 * p);
      this.tone(1120 * p, 0.05, 'sine', 0.025, 0.015, 1400 * p);
    }
    return true;
  },

  /* 4) 레벨업/강화 성공 팡파르 — 'levelup' | 'forge' | 'build' | 'quest' */
  fanfare(kind){
    if (!this._gate('fanfare')) return false;
    const k = kind || 'levelup';
    if (k === 'forge'){
      /* 강화 성공: 금속이 울리는 상승 3음 + 반짝임 */
      const base = 523;
      [0, 4, 7, 12].forEach((st, i) => {
        const f = base * Math.pow(2, st / 12);
        this.tone(f, 0.2, 'triangle', 0.09 - i * 0.012, i * 0.055);
      });
      this.tone(1046, 0.5, 'sine', 0.05, 0.2, 1568);
      this.noise(0.28, 2600, 0.05, 'highpass', 0.05);
    } else if (k === 'build'){
      this.tone(392, 0.16, 'square', 0.06, 0, 523);
      this.tone(523, 0.2, 'triangle', 0.07, 0.1, 659);
      this.noise(0.12, 500, 0.07, 'lowpass', 0);
    } else if (k === 'quest'){
      [659, 784, 988].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.07, i * 0.06));
    } else {
      /* 레벨업: 기존 팡파르 계열(도·미·솔·도·미) */
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.10, i * 0.075));
      this.tone(261, 0.5, 'sine', 0.07, 0);
    }
    return true;
  },

  /* 5) UI 클릭 — 'tap' | 'open' | 'close' | 'select' | 'error' */
  ui(kind){
    if (!this._gate('ui')) return false;
    const k = kind || 'tap';
    if (k === 'open'){
      this.tone(520, 0.06, 'triangle', 0.05, 0, 780);
      this.tone(780, 0.07, 'sine', 0.035, 0.03, 1040);
    } else if (k === 'close'){
      this.tone(620, 0.06, 'triangle', 0.045, 0, 420);
    } else if (k === 'select'){
      this.tone(740, 0.05, 'sine', 0.05, 0, 990);
    } else if (k === 'error'){
      this.tone(200, 0.11, 'square', 0.06, 0, 150);
    } else {
      this.tone(660, 0.05, 'triangle', 0.05, 0, 880);
    }
    return true;
  },

  /* ---------- 기존 효과음 (9차 이하) ---------- */
  swing(pitch){
    if (!this._gate('swing')) return;
    const p = pitch || 1;
    this.noise(0.085, 1500 * p, 0.09, 'highpass', 0, 1.2);
    this.tone(520 * p, 0.07, 'triangle', 0.04, 0, 260 * p);
  },
  smash(){
    if (!this._gate('smash')) return;
    this.noise(0.12, 500, 0.14, 'lowpass', 0, 1);
    this.tone(150, 0.13, 'square', 0.08, 0, 70);
  },
  shot(){
    if (!this._gate('shot')) return;
    this.tone(920, 0.09, 'square', 0.06, 0, 420);
    this.noise(0.05, 2600, 0.05, 'highpass');
  },
  hit(){
    if (!this._gate('hit')) return;
    this.noise(0.07, 900, 0.10, 'bandpass', 0, 1.4);
    this.tone(200, 0.07, 'square', 0.05, 0, 110);
  },
  crit(){
    if (!this._gate('crit')) return;
    this.noise(0.1, 1800, 0.13, 'bandpass', 0, 1.6);
    this.tone(880, 0.1, 'square', 0.09, 0, 320);
    this.tone(1320, 0.12, 'triangle', 0.05, 0.03, 660);
  },
  coin(pitch){
    if (!this._gate('coin')) return;
    const pn = (typeof pitch === 'number' && isFinite(pitch)) ? pitch : 1;
    const p = NH.Util.clamp(pn, 0.9, 2.2);
    this.tone(880 * p, 0.075, 'sine', 0.09, 0, 1320 * p);
    this.tone(1320 * p, 0.09, 'sine', 0.05, 0.02, 1760 * p);
  },
  pickup(pitch){
    if (!this._gate('loot')) return;
    const pn = (typeof pitch === 'number' && isFinite(pitch)) ? pitch : 1;
    const p = NH.Util.clamp(pn, 0.9, 2.4);
    this.tone(560 * p, 0.06, 'triangle', 0.06, 0, 980 * p);
  },
  /* 쇽쇽쇽 콤보 팝 — 440 * 1.059463^(combo%14) */
  playPop(combo){
    if (this.muted || !this.ctx) return;
    if (this.voices >= this.MAX_VOICES) return;
    const p = 440 * Math.pow(1.059463, ((combo || 0) % 14));
    this.tone(p, 0.075, 'triangle', 0.055, 0, p * 1.7);
    this.tone(p * 2, 0.05, 'sine', 0.022, 0.01, p * 2.4);
  },
  wood(){ return this.chop('wood'); },
  ore(){ return this.chop('ore'); },
  levelUp(){ return this.fanfare('levelup'); },
  bagFull(){
    if (!this._gate('bagfull')) return;
    this.tone(240, 0.1, 'square', 0.07, 0, 180);
    this.tone(180, 0.12, 'square', 0.06, 0.11, 140);
  },
  settle(){
    if (!this._gate('settle')) return;
    const notes = [523, 659, 784, 1046, 1318, 1568];
    notes.forEach((f, i) => this.tone(f, 0.3, 'sine', 0.075, i * 0.05));
  },
  bossRoar(){
    if (!this._gate('roar')) return;
    this.tone(95, 0.55, 'sawtooth', 0.12, 0, 48);
    this.noise(0.5, 300, 0.09, 'lowpass');
    this.tone(140, 0.4, 'square', 0.05, 0.05, 70);
  },
  hurt(){
    if (!this._gate('hurt')) return;
    this.tone(160, 0.12, 'square', 0.09, 0, 80);
    this.noise(0.1, 600, 0.07, 'lowpass');
  },
  dash(){
    if (!this._gate('dash')) return;
    this.noise(0.18, 900, 0.09, 'bandpass', 0, 0.8);
    this.tone(300, 0.14, 'sine', 0.04, 0, 620);
  },
  buy(){
    if (!this._gate('buy')) return;
    this.tone(520, 0.08, 'triangle', 0.07, 0, 780);
    this.tone(1040, 0.1, 'sine', 0.05, 0.05, 1300);
  },
  error(){ return this.ui('error'); },
  gachaRise(){
    if (!this._gate('gacharise')) return;
    for (let i = 0; i < 8; i++) this.tone(300 * Math.pow(1.12, i), 0.14, 'sine', 0.05, i * 0.055);
  },
  gachaReveal(rarityIdx){
    if (!this._gate('gachareveal')) return;
    const base = [392, 440, 523, 659, 784][NH.Util.clamp(rarityIdx || 0, 0, 4)];
    this.tone(base, 0.35, 'triangle', 0.10, 0);
    this.tone(base * 1.5, 0.4, 'sine', 0.07, 0.06);
    this.tone(base * 2, 0.45, 'sine', 0.05, 0.12);
  },
  heal(){
    if (!this._gate('heal')) return;
    this.tone(740, 0.18, 'sine', 0.07, 0, 1100);
  },
  teleport(){
    if (!this._gate('tp')) return;
    for (let i = 0; i < 5; i++) this.tone(400 * Math.pow(1.25, i), 0.18, 'triangle', 0.05, i * 0.04);
  },
  /* 9-9차: 버프 신단 발동 — 낮게 올라타는 종소리 + 룬 웅음 */
  shrine(kind){
    if (!this._gate('shrine')) return;
    const base = kind === 'atk' ? 392 : kind === 'move' ? 523 : kind === 'crit' ? 659 : 440;
    this.tone(base * 0.5, 0.6, 'sine', 0.06, 0);
    const notes = [1, 1.5, 2, 3];
    notes.forEach((m, i) => this.tone(base * m, 0.42, 'triangle', 0.055 - i * 0.008, i * 0.07));
    this.noise(0.5, 900, 0.05, 'bandpass', 0.02, 2.2);
    this.tone(base * 4, 0.5, 'sine', 0.02, 0.16);
  },
  /* 9-9차: 가속(speed) / 회복(heal) 패드 */
  pad(kind){
    if (kind === 'heal'){
      if (!this._gate('padheal')) return;
      this.tone(620, 0.16, 'sine', 0.06, 0, 940);
      this.tone(940, 0.2, 'sine', 0.04, 0.05, 1240);
    } else {
      if (!this._gate('padspeed')) return;
      this.noise(0.16, 1400, 0.07, 'bandpass', 0, 0.9);
      this.tone(300, 0.14, 'sine', 0.05, 0, 720);
      this.tone(720, 0.1, 'triangle', 0.03, 0.06, 980);
    }
  }
};
