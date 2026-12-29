#!/usr/bin/env python3
"""gen_soft_sfx.py — Plushie Atelier 따뜻한 ASMR 효과음 생성기 (44.1 kHz · 16-bit mono WAV).

교체 이유: 기존 gen_sfx.py 소리는 피크가 1.0 을 넘나들며 찢어지고 "퍽퍽거리는" 이물감이 있었다.
원칙:
  · 모든 WAV 피크 <= 0.55 (-5.2 dBFS) — 소프트 리미터(tanh) 후 정규화, 클리핑 샘플 0
  · 5~15 ms 코사인/한 공격 + 부드러운 지수 릴리즈 (클릭·팝 없음)
  · 저역통과 2차 버터워스: 나무·클릭 <= 3.0 kHz, 차임·뮤직박스 <= 4.5 kHz
  · 유기적 재질감: 부드러운 나무 톡, 잔잔한 유리 딩, 뭉근한 실 싹둑, 뮤직박스 화음, 봉제인형 톡톡/그르릉
결과: assets/sfx/*.wav 22종.
"""
import os
import wave

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "assets", "sfx")
SR = 44100
PEAK_MAX = 0.55
RNG = np.random.default_rng(20261230)


# ───────────────────────── 기본 도구 ─────────────────────────
def n_of(ms):
    return int(SR * ms / 1000.0)


def hann_attack(n, att_ms=10.0):
    """앞부분을 한(코사인) 램프로 부드럽게 올린다."""
    a = np.ones(n, np.float32)
    an = min(n, n_of(att_ms))
    if an > 1:
        ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, an, dtype=np.float32))
        a[:an] = ramp
    return a


def exp_release(n, att_ms, tau_ms):
    """공격 뒤 지수 감쇠 포락선."""
    idx = np.arange(n, dtype=np.float32) / SR
    t0 = att_ms / 1000.0
    e = np.where(idx < t0, 1.0, np.exp(-(idx - t0) / (tau_ms / 1000.0)))
    return e.astype(np.float32)


def env(n, att_ms=10.0, tau_ms=120.0, tail_ms=12.0):
    e = hann_attack(n, att_ms) * exp_release(n, att_ms, tau_ms)
    tn = min(n, n_of(tail_ms))
    if tn > 1:
        e[-tn:] *= np.linspace(1.0, 0.0, tn, dtype=np.float32) ** 2
    return e


def sine(f, n, phase=0.0, glide_to=None):
    t = np.arange(n, dtype=np.float32) / SR
    if glide_to is None:
        freq = np.full(n, float(f), np.float32)
    else:
        u = np.clip(t / max(1e-4, t[-1]), 0, 1)
        freq = f * (glide_to / float(f)) ** u
    ph = 2 * np.pi * np.cumsum(freq) / SR + phase
    return np.sin(ph).astype(np.float32)


def noise(n):
    return RNG.standard_normal(n).astype(np.float32)


def lp(x, fc, order=2):
    fc = min(fc, SR * 0.45)
    sos = signal.butter(order, fc, "lowpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x).astype(np.float32)


def bp(x, f1, f2, order=2):
    sos = signal.butter(order, [f1, min(f2, SR * 0.45)], "bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x).astype(np.float32)


def hp(x, fc, order=2):
    sos = signal.butter(order, fc, "highpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x).astype(np.float32)


def mix(n, parts):
    """parts: [(start_ms, array)] → 길이 n 버퍼로 합산."""
    out = np.zeros(n, np.float32)
    for start_ms, w in parts:
        s = n_of(start_ms)
        e = min(n, s + len(w))
        if e > s:
            out[s:e] += w[: e - s]
    return out


def finish(x, peak=0.45, dc=True):
    """DC 제거 → 소프트 리미터(tanh) → 피크 정규화 → 끝 3ms 페이드."""
    x = x.astype(np.float32)
    if dc:
        x = x - float(x.mean())
    x = x / (np.max(np.abs(x)) + 1e-9)
    x = np.tanh(x * 1.25) / np.tanh(1.25)
    x = x / (np.max(np.abs(x)) + 1e-9) * min(peak, PEAK_MAX)
    tn = min(len(x), n_of(3.0))
    x[-tn:] *= np.linspace(1.0, 0.0, tn, dtype=np.float32)
    return x


def partial(n, f, att_ms, tau_ms, amp=1.0, glide_to=None, detune=0.0):
    w = sine(f * (1.0 + detune), n, glide_to=glide_to) * env(n, att_ms, tau_ms)
    return w * amp


# ───────────────────────── 효과음 레시피 ─────────────────────────
def _tok(f0, ms=58.0, tau=14.0, noise_amt=0.08, noise_band=(1800.0, 4200.0), att_ms=2.5, h2=0.22, h3=0.05, peak=0.42, glide_to=None, ms2=None, amp2=0.0):
    """2026-12-30 새 '톡' 레시피 — 앤틱 오르골/얇은 도자기·나무 톡.
    · 짧고 또렷(40~85ms) · 깨끗한 기본음(900~1400Hz) + 은은한 2·3배음 · 저역 먼지(먹먹한 쿵) 제거
    · 아주 짧은 공기감 노이즈(8~12ms)만 살짝 · 피크 <= 0.45"""
    n = n_of(ms)
    x = partial(n, f0, att_ms, tau, 1.0, glide_to=glide_to)
    x += partial(n, f0 * 2.0, att_ms, tau * 0.55, h2)
    x += partial(n, f0 * 3.0, att_ms, tau * 0.32, h3)
    if amp2 > 0.0 and ms2 is not None:
        n2 = min(n, n_of(ms2))
        x[:n2] += partial(n2, f0 * 1.5, att_ms, tau * 0.5, amp2)
    if noise_amt > 0.0:
        x += bp(noise(n) * env(n, 1.5, 5.0), noise_band[0], noise_band[1]) * noise_amt
    x = hp(lp(x, 5200.0), 560.0)      # 560Hz 아래 먹먹함 제거, 5.2kHz 위 날카로움 제거
    return finish(x, peak)


def s_click():
    # 주 버튼 '톡' — 또렷하지만 따뜻한 도자기·오르골 톡 (약 1046Hz + 2배음)
    return _tok(1046.0, ms=56.0, tau=13.0, noise_amt=0.08, peak=0.42)


def s_tap():
    # 가벼운 탭 — 조금 더 높고 짧게 (탭 전환·작은 버튼)
    return _tok(1244.0, ms=44.0, tau=10.0, noise_amt=0.06, peak=0.36, h2=0.24)


def s_btn():
    # 나무 결 버튼 — 살짝 낮고 두툼한데 먹먹하지 않게 (932Hz)
    return _tok(932.0, ms=64.0, tau=16.0, noise_amt=0.07, peak=0.42, h2=0.18)


def s_ui():
    # 얇은 유리·자기 소리 틱 (1397Hz)
    return _tok(1397.0, ms=48.0, tau=11.0, noise_amt=0.05, peak=0.34, h2=0.26)


def s_pluck():
    # 단추 뽑기 — 오르골 실 톡: 988Hz → 880Hz 로 살짝 처지며 '톡-팅'
    x = _tok(988.0, ms=84.0, tau=19.0, noise_amt=0.10, peak=0.45, glide_to=880.0, h2=0.24, ms2=84.0, amp2=0.18)
    return x


def s_pop():
    # 반짝 올라가는 팝 (880→1100Hz)
    return _tok(880.0, ms=70.0, tau=15.0, noise_amt=0.05, peak=0.40, glide_to=1100.0, h2=0.20)


def s_clack():
    # 상자에 단추 꽂히는 '찰칵' — 1108Hz + 2배음 (먹먹한 소리 없이)
    return _tok(1108.0, ms=62.0, tau=13.0, noise_amt=0.12, noise_band=(2200.0, 4600.0), peak=0.44, h2=0.28)


def s_clack2():
    # 임시 구멍에 꽂히는 더 가벼운 '착' — 1318Hz
    return _tok(1318.0, ms=52.0, tau=11.0, noise_amt=0.10, noise_band=(2400.0, 4800.0), peak=0.40, h2=0.24)


def s_box_close():
    n = n_of(300)
    x = partial(n, 132, 12, 90, 1.0, glide_to=96)
    x += lp(noise(n) * env(n, 10, 55), 900) * 0.65
    x += lp(noise(n) * env(n, 3, 8), 2400) * 0.2
    return finish(lp(x, 1800), 0.50)


def s_slide():
    n = n_of(320)
    t = np.arange(n, dtype=np.float32) / SR
    sway = 0.55 + 0.45 * np.sin(np.pi * np.clip(t / (n / SR), 0, 1)) ** 0.8
    x = bp(noise(n), 500, 2100) * sway * env(n, 45, 220, 30)
    return finish(lp(x, 3200), 0.24)


def s_ting():
    n = n_of(620)
    x = partial(n, 1175, 6, 240, 0.8) + partial(n, 1570, 6, 180, 0.45) + partial(n, 2349, 5, 110, 0.22)
    x += bp(noise(n) * env(n, 4, 8), 1200, 3000) * 0.25
    return finish(lp(x, 4500), 0.40)


def s_snip():
    n = n_of(190)
    b1 = bp(noise(n), 1700, 3300) * env(n, 6, 14)
    b2 = np.zeros(n, np.float32)
    s = n_of(55)
    b2[s:] = bp(noise(n - s), 1300, 3000) * env(n - s, 5, 18) * 0.7
    x = b1 + b2
    x += partial(n, 900, 5, 20, 0.16, glide_to=1250)
    return finish(lp(x, 4200), 0.33)


def s_wobble():
    n = n_of(280)
    x = partial(n, 175, 14, 120, 0.9, glide_to=155)
    t = np.arange(n, dtype=np.float32) / SR
    x *= 0.8 + 0.2 * np.sin(2 * np.pi * 11.0 * t)
    x += lp(noise(n) * env(n, 10, 60), 900) * 0.35
    return finish(lp(x, 2200), 0.26)


def s_fall():
    n = n_of(460)
    x = partial(n, 380, 20, 200, 0.7, glide_to=130)
    x += bp(noise(n), 300, 1600) * env(n, 30, 180, 40) * 0.55
    return finish(lp(x, 2500), 0.30)


def s_thud():
    n = n_of(440)
    x = partial(n, 74, 12, 150, 1.0, glide_to=52)
    x += lp(noise(n) * env(n, 8, 80), 520) * 0.8
    x += bp(noise(n) * env(n, 4, 20), 300, 1500) * 0.25
    return finish(lp(x, 1700), 0.50)


def music_box(notes, total_ms, att=8, tau=260, peak=0.42, lpf=4500, vol=0.5):
    n = n_of(total_ms)
    parts = []
    for i, (f, start_ms, amp) in enumerate(notes):
        nn = n_of(min(total_ms - start_ms, tau * 3.2))
        w = partial(nn, f, att, tau, amp) + partial(nn, f * 2.0, att, tau * 0.55, amp * 0.22)
        w += partial(nn, f * 3.01, att, tau * 0.3, amp * 0.06)
        parts.append((start_ms, w))
    x = lp(lp(mix(n, parts), min(lpf, 4200.0), 2), min(lpf, 4600.0), 2)
    return finish(x, peak)


def s_fever():
    return music_box([(1047, 0, 0.5), (1319, 70, 0.5), (1568, 140, 0.55), (1976, 210, 0.55), (1976, 320, 0.42)], 900, tau=230, peak=0.40, lpf=3600)


def s_key():
    return music_box([(1319, 0, 0.55), (1976, 110, 0.5)], 640, tau=240, peak=0.40)


def s_unbox():
    return music_box([(523, 0, 0.45), (659, 110, 0.45), (784, 220, 0.45), (1047, 330, 0.5), (1319, 460, 0.55), (1568, 600, 0.4)], 1500, tau=320, peak=0.44)


def s_clear():
    notes = [(523, 0, 0.45), (659, 140, 0.45), (784, 280, 0.45), (1047, 420, 0.5), (1319, 580, 0.45), (1568, 760, 0.5), (2093, 940, 0.38)]
    n = n_of(1900)
    x = music_box(notes, 1900, tau=360, peak=0.40)
    # 따뜻한 패드
    pad = np.zeros(n, np.float32)
    for f in (261.6, 392.0, 523.3):
        pad += sine(f, n) * 0.2
    pad *= env(n, 280, 900, 120) * 0.35
    y = np.zeros(n, np.float32)
    y[: len(x)] = x / (np.max(np.abs(x)) + 1e-9) * 0.44
    y += lp(pad, 1800)
    return finish(y, 0.46)


def s_fail():
    return music_box([(659, 0, 0.5), (587, 170, 0.4), (523, 340, 0.45)], 1000, tau=300, peak=0.34)


def s_buy():
    n = n_of(420)
    x = partial(n, 988, 6, 110, 0.6) + partial(n, 1482, 6, 80, 0.3)
    x += bp(noise(n) * env(n, 4, 10), 900, 2800) * 0.25
    x += partial(n, 1976, 8, 160, 0.25) * 0.5
    return finish(lp(lp(x, 3600, 2), 4600, 2), 0.38)


def s_pat():
    n = n_of(180)
    x = lp(noise(n) * env(n, 12, 40), 850) * 0.9
    x += partial(n, 160, 12, 45, 0.6)
    return finish(lp(x, 1400), 0.30)


def s_purr():
    n = n_of(760)
    t = np.arange(n, dtype=np.float32) / SR
    am = 0.5 + 0.5 * np.sin(2 * np.pi * 23.0 * t)
    x = lp(noise(n), 480) * am * 0.7
    x += sine(92.0, n) * am * 0.35
    x *= env(n, 60, 420, 60)
    return finish(lp(x, 900), 0.26)


def s_brush():
    n = n_of(560)
    x = np.zeros(n, np.float32)
    for s_ms in (0, 170, 340):
        m = n_of(150)
        seg = bp(noise(m), 900, 2400) * env(m, 30, 55, 20)
        s = n_of(s_ms)
        x[s: s + m] += seg[: n - s]
    return finish(lp(x, 3200), 0.22)


def s_coin():
    n = n_of(260)
    x = partial(n, 880, 5, 70, 0.7) + partial(n, 1320, 5, 50, 0.4) + partial(n, 1760, 5, 30, 0.2)
    x += bp(noise(n) * env(n, 4, 8), 800, 2600) * 0.3
    return finish(lp(x, 4200), 0.36)


def s_page():
    n = n_of(260)
    x = bp(noise(n), 1100, 2500) * env(n, 30, 90, 30)
    return finish(lp(x, 3400), 0.20)


def s_chime():
    return music_box([(1319, 0, 0.45), (1568, 90, 0.38)], 700, tau=280, peak=0.34, lpf=4000)


SOUNDS = {
    "click": s_click, "tap": s_tap, "btn": s_btn, "ui": s_ui,
    "pluck": s_pluck, "pop": s_pop, "clack": s_clack, "clack2": s_clack2,
    "box_close": s_box_close, "slide": s_slide, "ting": s_ting, "snip": s_snip, "wobble": s_wobble,
    "fall": s_fall, "thud": s_thud, "fever": s_fever, "key": s_key, "unbox": s_unbox,
    "clear": s_clear, "fail": s_fail, "buy": s_buy, "pat": s_pat, "purr": s_purr,
    "brush": s_brush, "coin": s_coin, "page": s_page, "chime": s_chime,
}


# ───────────────────────── 저장 + 검증 ─────────────────────────
def write_wav(name, x):
    os.makedirs(OUT, exist_ok=True)
    pcm = np.clip(np.round(x * 32767.0), -32768, 32767).astype("<i2")
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    return path


def verify(path):
    with wave.open(path, "rb") as w:
        sr = w.getframerate()
        n = w.getnframes()
        raw = w.readframes(n)
    a = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    peak = float(np.max(np.abs(a)))
    clipped = int(np.sum(np.abs(a) >= 0.999))
    dc = float(abs(a.mean()))
    dur = n / sr
    # 스펙트럴 상단 에너지: 5kHz 이상 비율(날카로움 지표)
    spec = np.abs(np.fft.rfft(a * np.hanning(len(a))))
    fr = np.fft.rfftfreq(len(a), 1.0 / sr)
    hi_ratio = float(spec[fr > 5200].sum() / (spec.sum() + 1e-9))
    return {"peak": peak, "clipped": clipped, "dc": dc, "dur": dur, "sr": sr, "hi": hi_ratio}


def main():
    bad = []
    rows = []
    for name, fn in SOUNDS.items():
        x = fn()
        path = write_wav(name, x)
        st = verify(path)
        rows.append((name, st))
        ok = st["peak"] <= 0.60 and st["clipped"] == 0 and st["dc"] < 0.01 and 0.03 <= st["dur"] <= 3.0 and st["hi"] < 0.06
        if not ok:
            bad.append((name, st))
    for name, st in rows:
        print("%-10s peak=%.3f clipped=%d dc=%.5f dur=%.2fs hi5k=%.4f" % (name, st["peak"], st["clipped"], st["dc"], st["dur"], st["hi"]))
    if bad:
        raise SystemExit("SFX verification FAILED: %s" % bad)
    print("SFX OK — %d sounds, max peak %.3f" % (len(rows), max(s["peak"] for _, s in rows)))


if __name__ == "__main__":
    main()
