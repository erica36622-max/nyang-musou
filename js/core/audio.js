/* ============================================================
 * 냥냥 히어로 · Web Audio SFX
 * 60ms 최소 간격 / 동시 8채널 / 픽업 피치 시프트(1.0→1.8)
 * ============================================================ */
window.NH = window.NH || {};

NH.Audio = {
  ctx: null,
  master: null,
  muted: false,
  lastAt: {},
  voices: 0,
  MAX_VOICES: 8,
  MIN_GAP: 0.06,

  init(){
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  },
  resume(){
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  setMuted(m){
    this.muted = !!m;
    if (this.master) this.master.gain.value = m ? 0 : 0.55;
  },
  /* 공통 게이트: 간격 + 채널 제한 */
  _gate(name){
    if (this.muted || !this.ctx) return false;
    const t = this.ctx.currentTime;
    if (this.lastAt[name] && t - this.lastAt[name] < this.MIN_GAP) return false;
    if (this.voices >= this.MAX_VOICES) return false;
    this.lastAt[name] = t;
    return true;
  },
  _voice(node, dur){
    this.voices++;
    setTimeout(() => { this.voices = Math.max(0, this.voices - 1); }, dur * 1000 + 60);
    try { node.stop(this.ctx.currentTime + dur + 0.02); } catch (e) {}
  },
  tone(freq, dur, type, gain, when, slideTo){
    if (!this.ctx) return;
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
    if (!this.ctx) return;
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

  /* ---------- 효과음 ---------- */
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
    const p = NH.Util.clamp(pitch || 1, 0.9, 2.2);
    this.tone(880 * p, 0.075, 'sine', 0.09, 0, 1320 * p);
    this.tone(1320 * p, 0.09, 'sine', 0.05, 0.02, 1760 * p);
  },
  pickup(pitch){
    if (!this._gate('pickup')) return;
    const p = NH.Util.clamp(pitch || 1, 0.9, 2.4);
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
  wood(){
    if (!this._gate('wood')) return;
    this.noise(0.09, 700, 0.15, 'lowpass', 0, 1.2);
    this.tone(180, 0.08, 'triangle', 0.07, 0, 90);
  },
  ore(){
    if (!this._gate('ore')) return;
    this.noise(0.1, 2400, 0.13, 'bandpass', 0, 2);
    this.tone(1200, 0.07, 'square', 0.05, 0, 500);
  },
  levelUp(){
    if (!this._gate('levelup')) return;
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.10, i * 0.075));
    this.tone(261, 0.5, 'sine', 0.07, 0);
  },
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
  ui(){
    if (!this._gate('ui')) return;
    this.tone(660, 0.05, 'triangle', 0.05, 0, 880);
  },
  buy(){
    if (!this._gate('buy')) return;
    this.tone(520, 0.08, 'triangle', 0.07, 0, 780);
    this.tone(1040, 0.1, 'sine', 0.05, 0.05, 1300);
  },
  error(){
    if (!this._gate('error')) return;
    this.tone(200, 0.11, 'square', 0.06, 0, 150);
  },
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
