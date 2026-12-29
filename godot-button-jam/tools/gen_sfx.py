#!/usr/bin/env python3
"""gen_sfx.py — Button Jam: Stitched 효과음 사전 합성 (44.1 kHz · 16-bit mono WAV).

데모(game.js)의 Web Audio 합성 정의(tone/noise)를 그대로 포팅해
assets/sfx/*.wav 를 만든다. 결과: pluck pop clack clack2 box_close slide ting snip wobble
fall thud fever key unbox clear fail click buy (18종).
"""
import math
import os
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "assets", "sfx")
SR = 44100


def _env_exp(n, attack, dur):
    """0.0001 -> 1 (attack) -> 0.0001 (exp decay over dur)"""
    t = np.arange(n, dtype=np.float32) / SR
    e = np.zeros(n, np.float32)
    a_n = max(1, int(attack * SR))
    idx = np.arange(n)
    # attack: exponential 0.0001 -> 1
    att = np.where(idx < a_n, 0.0001 * (10000.0 ** (idx / float(a_n))), 1.0)
    # decay over dur after attack
    dec_t = np.clip((idx - a_n) / float(SR), 0, None)
    dec = 0.0001 * (10000.0 ** (-dec_t / max(1e-4, dur)))
    e = np.where(idx < a_n, att, dec)
    return e.astype(np.float32)


def _osc(kind, freq_t, n):
    ph = 2 * np.pi * np.cumsum(freq_t) / SR
    if kind == "sine":
        return np.sin(ph)
    if kind == "triangle":
        return 2.0 * np.abs(2.0 * ((ph / (2 * np.pi)) % 1.0) - 1.0) - 1.0
    if kind == "square":
        return np.sign(np.sin(ph))
    if kind == "sawtooth":
        return 2.0 * ((ph / (2 * np.pi)) % 1.0) - 1.0
    return np.sin(ph)


class Buf:
    def __init__(self):
        self.a = np.zeros(1, np.float32)

    def add(self, start, w):
        end = start + len(w)
        if end > len(self.a):
            self.a = np.concatenate([self.a, np.zeros(end - len(self.a), np.float32)])
        self.a[start:end] += w


def tone(buf, f, f2=None, kind="sine", dur=0.15, vol=0.25, delay=0.0, att=0.005):
    n = int((att + dur + 0.03) * SR)
    t = np.arange(n, dtype=np.float32) / SR
    if f2 is not None:
        ramp_len = att + dur
        u = np.clip(t / ramp_len, 0, 1)
        freq = f * (max(20.0, f2) / f) ** u
    else:
        freq = np.full(n, float(f), np.float32)
    w = _osc(kind, freq, n) * _env_exp(n, att, dur) * vol
    buf.add(int(delay * SR), w)


def _biquad(x, ftype, f0, q):
    w0 = 2 * math.pi * f0 / SR
    alpha = math.sin(w0) / (2.0 * max(0.05, q))
    cw = math.cos(w0)
    if ftype == "lowpass":
        b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2
    elif ftype == "highpass":
        b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2
    else:  # bandpass
        b0 = alpha; b1 = 0.0; b2 = -alpha
    a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(len(x)):
        v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2 = x1; x1 = x[i]; y2 = y1; y1 = v
        y[i] = v
    return y


def noise(buf, ftype="bandpass", freq=1200.0, to=None, q=1.0, dur=0.08, vol=0.25, delay=0.0):
    n = max(1, int(dur * SR))
    rng = np.random.default_rng(12345 + int(freq) + int(dur * 1000))
    x = rng.uniform(-1.0, 1.0, n).astype(np.float32)
    # decay envelope (1 - i/len)
    x *= (1.0 - np.arange(n, dtype=np.float32) / n)
    if to is not None and abs(to - freq) > 1:
        # time-varying: 12 blocks with geometric-interpolated center freq
        blocks = 12
        out = np.zeros(n, np.float32)
        bs = n // blocks + 1
        for b in range(blocks):
            a = b * bs
            e = min(n, a + bs)
            if a >= n:
                break
            f0 = freq * (to / freq) ** ((b + 0.5) / blocks)
            seg = x[max(0, a - 64):e] if b > 0 else x[a:e]
            y = _biquad(seg, ftype, f0, q)
            y = y[-max(1, e - a):]
            out[a:e] = y
        x = out
    else:
        x = _biquad(x, ftype, freq, q)
    x = x * vol
    buf.add(int(delay * SR), x)


def write_wav(name, buf):
    buf = buf.a if isinstance(buf, Buf) else buf
    peak = float(np.max(np.abs(buf))) if len(buf) else 0.0
    if peak > 0.92:
        buf = buf * (0.92 / peak)
    # tiny fade out to avoid click
    fade = min(len(buf), int(0.004 * SR))
    buf[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
    pcm = np.clip(buf * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print("%-14s %.2fs  %d KB" % (name, len(buf) / SR, os.path.getsize(os.path.join(OUT, name)) // 1024))


def build():
    os.makedirs(OUT, exist_ok=True)

    # pluck (뽕!)
    def pluck(vol_scale=1.0):
        b = Buf(); v = vol_scale
        tone(b, 540, 180, "sine", 0.09, 0.26 * v)
        tone(b, 1080, 420, "triangle", 0.05, 0.09 * v)
        noise(b, "bandpass", 2600, None, 1.2, 0.025, 0.10 * v)
        return b
    write_wav("pluck.wav", pluck(1.0))
    write_wav("pop.wav", pluck(0.7))

    b = Buf()   # clack (찰칵!)
    tone(b, 1500, 760, "square", 0.028, 0.085)
    tone(b, 210, 120, "sine", 0.07, 0.22)
    noise(b, "bandpass", 2300, None, 2.2, 0.03, 0.26)
    write_wav("clack.wav", b)

    b = Buf()   # clack2 (임시 구멍)
    tone(b, 900, 520, "triangle", 0.03, 0.08)
    noise(b, "bandpass", 1400, None, 1.5, 0.03, 0.13)
    write_wav("clack2.wav", b)

    b = Buf()   # box_close (탁!)
    tone(b, 130, 62, "sine", 0.11, 0.4)
    noise(b, "lowpass", 700, None, 0.8, 0.06, 0.28)
    write_wav("box_close.wav", b)

    b = Buf()   # slide
    noise(b, "bandpass", 500, 900, 0.9, 0.2, 0.12)
    write_wav("slide.wav", b)

    b = Buf()   # ting (팅~)
    tone(b, 1320, 1290, "triangle", 0.36, 0.15)
    tone(b, 2650, 2580, "sine", 0.2, 0.055)
    tone(b, 1760, 1730, "sine", 0.28, 0.07, 0.012)
    noise(b, "highpass", 5000, None, 1.0, 0.012, 0.1)
    write_wav("ting.wav", b)

    b = Buf()   # snip (싹둑!)
    noise(b, "highpass", 4200, None, 1.0, 0.03, 0.3)
    noise(b, "bandpass", 1900, None, 1.4, 0.05, 0.26, 0.045)
    tone(b, 2400, 1200, "sine", 0.02, 0.06)
    write_wav("snip.wav", b)

    b = Buf()   # wobble
    tone(b, 160, 120, "sine", 0.06, 0.1)
    noise(b, "lowpass", 500, None, 1.0, 0.05, 0.08)
    write_wav("wobble.wav", b)

    b = Buf()   # fall (우르르~)
    noise(b, "lowpass", 420, 80, 0.7, 0.42, 0.34)
    tone(b, 96, 52, "sine", 0.1, 0.3, 0.05)
    tone(b, 82, 46, "sine", 0.1, 0.32, 0.15)
    tone(b, 74, 42, "sine", 0.12, 0.34, 0.25)
    write_wav("fall.wav", b)

    b = Buf()   # thud (쿵!)
    tone(b, 88, 38, "sine", 0.2, 0.5)
    noise(b, "lowpass", 280, None, 0.7, 0.09, 0.3)
    write_wav("thud.wav", b)

    b = Buf()   # fever
    for i, f in enumerate([523, 659, 880]):
        tone(b, f, None, "triangle", 0.16, 0.12, i * 0.06)
    write_wav("fever.wav", b)

    b = Buf()   # key (열쇠)
    for i, f in enumerate([659, 784, 988, 1319]):
        tone(b, f, None, "triangle", 0.2, 0.14, i * 0.085)
    write_wav("key.wav", b)

    b = Buf()   # unbox
    for i, f in enumerate([392, 523, 659, 784, 1047]):
        tone(b, f, None, "triangle", 0.24, 0.14, i * 0.07)
    write_wav("unbox.wav", b)

    b = Buf()   # clear (팡파르)
    for i, f in enumerate([523, 659, 784, 1047, 1319, 1568]):
        tone(b, f, None, "triangle", 0.25, 0.12, i * 0.06)
    write_wav("clear.wav", b)

    b = Buf()   # fail
    for i, f in enumerate([330, 262, 196]):
        tone(b, f, f * 0.8, "sawtooth", 0.28, 0.09, i * 0.14)
    write_wav("fail.wav", b)

    b = Buf()   # click
    noise(b, "bandpass", 1800, None, 1.0, 0.02, 0.1)
    tone(b, 700, 900, "sine", 0.03, 0.06)
    write_wav("click.wav", b)

    b = Buf()   # buy
    tone(b, 1568, None, "triangle", 0.12, 0.12)
    tone(b, 2093, None, "triangle", 0.2, 0.1, 0.07)
    write_wav("buy.wav", b)


if __name__ == "__main__":
    build()
