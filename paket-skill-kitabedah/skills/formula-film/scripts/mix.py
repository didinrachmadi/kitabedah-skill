import json
import subprocess
import sys
from pathlib import Path

import numpy as np

# Synthesized sound design + music bed + narration, mixed to -14 LUFS / -1.5 dBTP (Reels/TikTok loudness).
#   python3 -I mix.py --project DIR   -> DIR/film/audio.wav and DIR/film/audio-nomusic.wav
# Reads DIR/film/timeline.json: "narration" {file, at}, "sfx" [{t, kind, gain, until?, pitch?}],
# optional "bed" {pad, groove, arp, duck, fadeIn, from, to, dropFrom, dropTo, bpm}. Every sound is numpy-made, so nothing
# needs a licence. Kinds: klik press snap relay whoosh hum buzz boil riser impact arc room powerdown powerup jeglek zap drop
# hiss (steam release, dur) rattle (a pressure weight chattering on its vent, dur, rate) thunk (a metal lid seating)
# engine (a scooter following a revs curve: "curve" [[t, rpm, throttle, km/h, level], ...] and "until").
# formula-film copy of anatomy-film's mix.py: adds rip (a printed label tearing, dur) and peel (a label pulled off its
# tube, dur), and a "chords": "bright" bed (Cmaj7 Am7 Fmaj7 G) next to the kit's default. Everything else is unchanged.
import argparse
_ap = argparse.ArgumentParser()
_ap.add_argument("--project", default=".")
ROOT = Path(_ap.parse_args().project).resolve()
HERE = ROOT / "film"
SR = 48000
T = json.loads((HERE / "timeline.json").read_text())
N = int((T["duration"] + 0.5) * SR)
rng = np.random.default_rng(7)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def place(track, clip, at, gain=1.0):
    start = int(round(at * SR))
    if start < 0:
        clip = clip[-start:]
        start = 0
    end = min(len(track), start + len(clip))
    if end <= start:
        return
    track[start:end] += clip[: end - start] * gain


def env(n, attack, release):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    r = np.clip((n / SR - t) / max(release, 1e-4), 0, 1)
    return a * r


def tone(freq, dur, tau, phase=0.0):
    t = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * freq * t + phase) * np.exp(-t / tau)


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * np.asarray(cutoff) / SR)
    y = np.zeros_like(x)
    prev = 0.0
    a = np.broadcast_to(a, x.shape)
    for i in range(len(x)):
        prev = (1 - a[i]) * x[i] + a[i] * prev
        y[i] = prev
    return y


def bandpass(x, lo, hi):
    return lowpass(x, hi) - lowpass(x, lo)


def room(x, wet=0.22):
    out = x.copy()
    for delay, gain in [(0.011, 0.32), (0.019, 0.22), (0.031, 0.14)]:
        d = int(delay * SR)
        out[d:] += x[:-d] * gain * wet / 0.22
    tail_n = int(0.14 * SR)
    tail = lowpass(rng.standard_normal(tail_n), 2400) * np.exp(-np.arange(tail_n) / SR / 0.045)
    conv = np.convolve(x, tail)[: len(x)] * 0.018 * wet / 0.22
    return out + conv


def klik(pitch=1.0):
    dur = 0.32
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    tick = tone(4100 * pitch, 0.02, 0.0025) * 0.16
    place(out, tick, 0.0)
    at = 0.012
    burst = np.diff(rng.standard_normal(n) * np.exp(-t / 0.0011), prepend=0)
    cavity = bandpass(rng.standard_normal(n), 620 * pitch, 1500 * pitch) * np.exp(-t / 0.02) * 1.6
    body = sum(a * tone(f * pitch, dur, tau) for f, tau, a in [(760, 0.03, 0.5), (1320, 0.02, 0.38), (2450, 0.011, 0.24), (3900, 0.006, 0.12)])
    tt = np.arange(n) / SR
    ping = np.sin(2 * np.pi * 2950 * pitch * tt + 0.8 * np.sin(2 * np.pi * 38 * tt)) * np.exp(-tt / 0.07) * 0.1
    thump = tone(95, dur, 0.04) * 0.65
    # Weight and crunch: a low plastic-and-steel thunk under the snap, and a bright grit on the first few ms.
    thunk = tone(150 * pitch, dur, 0.028) * 0.55 + tone(232 * pitch, dur, 0.02) * 0.38 + tone(61, dur, 0.06) * 0.35
    crunch = (lowpass(rng.standard_normal(n), 7000) - lowpass(rng.standard_normal(n), 2200)) * np.exp(-t / 0.0045) * 0.75
    place(out, burst * 0.9 + cavity + body + ping + thump + thunk + crunch, at)
    stop = bandpass(rng.standard_normal(n), 800, 2200) * np.exp(-t / 0.012) * 0.7 + sum(a * tone(f * pitch, dur, tau) for f, tau, a in [(1050, 0.016, 0.3), (1900, 0.009, 0.2)])
    place(out, stop * 0.6, at + 0.028)
    out = room(out)
    return out / np.max(np.abs(out))


def press():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    slide = bandpass(rng.standard_normal(n), 1400, 3200) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.025) * (t < 0.06) * 0.35
    out = slide.copy()
    latch = klik(0.78)
    place(out, latch * 0.9, 0.055)
    place(out, tone(80, 0.12, 0.05) * 0.5, 0.068)
    return out / np.max(np.abs(out))


def snap():
    """Spring steel letting go: a low thud, a short inharmonic ring and a rattle, under the klik."""
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t / 0.02)) / SR) * np.exp(-t / 0.09)
    ring = sum(a * np.sin(2 * np.pi * f * t + 0.8 * np.sin(2 * np.pi * 6 * t)) * np.exp(-t / tau) for f, tau, a in [(620, 0.16, 0.30), (1170, 0.12, 0.22), (1810, 0.08, 0.16), (2740, 0.05, 0.10)])
    rattle = bandpass(rng.standard_normal(n), 1800, 6000) * np.exp(-t / 0.018) * 0.5
    out = thud * 0.9 + ring + rattle
    out = room(out, wet=0.3)
    return out / np.max(np.abs(out))


def arc(dur=0.35):
    """An electric arc: crackling broadband bursts with a 100 Hz buzz under them, dying out fast."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    crackle = np.zeros(n)
    t_now = 0.0
    while t_now < dur:
        t_now += rng.exponential(0.004)
        d = int(rng.uniform(0.0005, 0.003) * SR)
        start = int(t_now * SR)
        if start + d < n:
            crackle[start:start + d] += rng.standard_normal(d) * rng.uniform(0.3, 1.0)
    crackle = crackle - lowpass(crackle, 900)
    buzzing = (np.sin(2 * np.pi * 100 * t) + 0.5 * np.sign(np.sin(2 * np.pi * 100 * t))) * 0.25
    out = (crackle * 0.9 + buzzing) * np.exp(-t / (dur / 3)) * np.clip(t / 0.002, 0, 1)
    return room(out, wet=0.25)


def buzz(dur):
    """Mains hum through a loaded conductor: 50 Hz family (100 Hz magnetostriction and its harmonics)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    wave = 0.55 * np.sin(2 * np.pi * 100 * t) + 0.3 * np.sin(2 * np.pi * 200 * t) + 0.18 * np.sin(2 * np.pi * 300 * t) + 0.08 * np.sin(2 * np.pi * 400 * t)
    return wave * env(n, 0.5, 0.4)


def jeglek():
    """A breaker tripping: the latch's bright tick, then the toggle slamming to OFF 22 ms later (a low plastic
    clunk with body and a sub thump that phones still feel), and the case rattling."""
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    tick = (lowpass(rng.standard_normal(n), 9000) - lowpass(rng.standard_normal(n), 2500)) * np.exp(-t / 0.0025) * 0.9
    tick = tick + tone(3100, 0.5, 0.006) * 0.35 + tone(4700, 0.5, 0.004) * 0.25
    place(out, tick, 0.0)
    body = sum(a * tone(f, 0.5, tau) for f, tau, a in [(118, 0.07, 0.9), (176, 0.05, 0.6), (262, 0.035, 0.45), (690, 0.02, 0.35), (1150, 0.012, 0.25)])
    knock = bandpass(rng.standard_normal(n), 300, 2400) * np.exp(-t / 0.008) * 1.2
    sub = np.sin(2 * np.pi * np.cumsum(55 + 50 * np.exp(-t / 0.015)) / SR) * np.exp(-t / 0.09) * 0.8
    place(out, body + knock + sub, 0.022)
    place(out, bandpass(rng.standard_normal(n), 1500, 5000) * np.exp(-t / 0.03) * 0.25, 0.032)
    out = room(out, wet=0.28)
    return out / np.max(np.abs(out))


def zap(dur=0.5):
    """A short-circuit zap: a harsh, jittery buzz over crackle and sizzle."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    wander = rng.standard_normal(n).cumsum() / np.sqrt(np.arange(1, n + 1))
    phase = 2 * np.pi * np.cumsum(150 + 40 * np.sin(2 * np.pi * 23 * t) + 25 * wander) / SR
    saw = 2 * ((phase / (2 * np.pi)) % 1) - 1
    crackle = np.diff(rng.standard_normal(n) * (rng.random(n) < 0.08), prepend=0) * 0.8
    sizzle = (lowpass(rng.standard_normal(n), 9000) - lowpass(rng.standard_normal(n), 3500)) * 0.35
    out = (saw * 0.55 + crackle + sizzle) * np.exp(-t / (dur / 2.5)) * np.clip(t / 0.003, 0, 1)
    return room(out, wet=0.2)


def drop(dur=0.6):
    """A sub-bass drop: a sine sweeping down from about 110 to 38 Hz."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(38 + 72 * np.exp(-t / (dur / 3))) / SR) * np.exp(-t / (dur / 2)) * np.clip(t / 0.005, 0, 1)


def powerdown(dur=1.0):
    """The house losing power: mains hum that sags in pitch and fades, like a fan or fridge spinning down."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    phase = 2 * np.pi * np.cumsum(100 * (1 - 0.6 * u ** 0.7)) / SR
    wave = 0.55 * np.sin(phase) + 0.32 * np.sin(2 * phase) + 0.2 * np.sin(3 * phase) + 0.12 * np.sin(4 * phase) + 0.06 * np.sign(np.sin(phase))
    return wave * np.exp(-u * 3.2) * np.clip(t / 0.01, 0, 1)


def powerup(dur=0.7):
    """Power coming back: the hum rising into pitch."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    phase = 2 * np.pi * np.cumsum(100 * (0.55 + 0.45 * u ** 0.5)) / SR
    wave = 0.55 * np.sin(phase) + 0.3 * np.sin(2 * phase) + 0.16 * np.sin(3 * phase) + 0.08 * np.sin(4 * phase)
    return wave * np.clip(u / 0.4, 0, 1) * np.clip((1 - u) / 0.3, 0, 1)


def relay():
    n = int(1.4 * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    place(out, klik(1.6) * 0.35, 0.0)
    chime = (np.sin(2 * np.pi * 1318.5 * t) * 0.6 + np.sin(2 * np.pi * 1975.5 * t) * 0.35 + np.sin(2 * np.pi * 2637 * t) * 0.15) * np.exp(-t / 0.42) * np.clip(t / 0.004, 0, 1)
    place(out, chime * 0.45, 0.03)
    return out


def roomtone(dur):
    n = int(dur * SR)
    hiss = lowpass(rng.standard_normal(n), 700) * 0.05
    return hiss * env(n, 0.4, 1.0)


def whoosh(dur=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    cutoff = 300 + 3200 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return lowpass(rng.standard_normal(n), cutoff) * shape * 1.6


def hum(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    wave = 0.6 * np.sin(2 * np.pi * 100 * t) + 0.3 * np.sin(2 * np.pi * 200 * t) + 0.12 * np.sin(2 * np.pi * 300 * t)
    return wave * env(n, 0.8, 0.5)


def boil(dur):
    n = int(dur * SR)
    out = np.zeros(n)
    t_now = 0.0
    while t_now < dur:
        density = 8 + 40 * min(1.0, t_now / 2.5)
        t_now += rng.exponential(1 / density)
        f0 = rng.uniform(220, 620)
        d = rng.uniform(0.018, 0.05)
        tt = np.arange(int(d * SR)) / SR
        plop = np.sin(2 * np.pi * (f0 * tt + 0.5 * f0 * 1.4 * tt * tt / d)) * np.exp(-tt / (d / 3)) * rng.uniform(0.2, 0.9)
        place(out, plop, t_now)
    sizzle = lowpass(rng.standard_normal(n), 1000) * 0.06
    return (lowpass(out, 2200) * 0.8 + sizzle) * env(n, 0.8, 0.6)


def riser(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    rise = (t / dur) ** 2.2
    freq = 140 + 340 * (t / dur) ** 1.6
    sweep = np.sin(2 * np.pi * np.cumsum(freq) / SR) * 0.35
    air = lowpass(rng.standard_normal(n), 500 + 1100 * t / dur) * 0.5
    return (sweep + air) * rise * env(n, 0.05, 0.03)


def impact():
    n = int(1.2 * SR)
    t = np.arange(n) / SR
    freq = 58 * np.exp(-t / 0.6) + 34
    boom = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t / 0.32)
    dust = lowpass(rng.standard_normal(n), 500) * np.exp(-t / 0.08) * 0.6
    return boom + dust


def hiss(dur=0.8):
    # Steam escaping a valve: bright noise (2-9 kHz) with a hard attack, a flutter and a long tail.
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    air = lowpass(noise - lowpass(noise, 2200), 9000)
    flutter = 1 + 0.18 * np.sin(2 * np.pi * 23 * t) * np.sin(2 * np.pi * 7 * t + 1.1)
    shape = np.clip(t / 0.012, 0, 1) * np.clip((dur - t) / max(0.25, dur * 0.4), 0, 1) ** 1.4
    return air * flutter * shape * 1.4


def rattle(dur=1.2, rate=8.0):
    # A pressure weight chattering on its vent pipe: small metal ticks at about rate per second over a hiss.
    n = int(dur * SR)
    out = np.zeros(n)
    t_now = 0.0
    while t_now < dur:
        t_now += (1 / rate) * rng.uniform(0.7, 1.3)
        f0 = rng.uniform(2600, 4200)
        tt = np.arange(int(0.02 * SR)) / SR
        tick = (np.sin(2 * np.pi * f0 * tt) + 0.5 * np.sin(2 * np.pi * f0 * 1.51 * tt)) * np.exp(-tt / 0.004) * rng.uniform(0.5, 1.0)
        place(out, tick, t_now)
    return out * env(n, 0.05, 0.2) + hiss(dur) * 0.35


def thunk():
    # A metal lid dropping onto its rubber seal: a short low knock with an aluminium ring.
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 165 * t) * np.exp(-t / 0.09)
    ring = (0.35 * np.sin(2 * np.pi * 920 * t) + 0.22 * np.sin(2 * np.pi * 1460 * t + 0.4) + 0.12 * np.sin(2 * np.pi * 2310 * t)) * np.exp(-t / 0.16)
    knock = lowpass(rng.standard_normal(n), 1800) * np.exp(-t / 0.012) * 0.7
    return room(body + ring + knock, 0.3)


def crackle(dur, gap_lo, gap_hi, decay, gains=(0.4, 1.0)):
    """Fibres breaking: tiny damped clicks at random spacing."""
    n = int(dur * SR)
    out = np.zeros(n)
    cn = int(decay * 8 * SR)
    k = np.exp(-np.arange(cn) / SR / decay)
    pos = 0.0
    while pos < dur:
        i = int(pos * SR)
        end = min(n, i + cn)
        out[i:end] += rng.standard_normal(cn)[: end - i] * k[: end - i] * rng.uniform(*gains)
        pos += rng.uniform(gap_lo, gap_hi)
    return out


def rip(dur=0.6):
    """A printed label tearing: a dense crackle inside a band of paper noise, a sharp start, a fluttering middle."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    body = crackle(dur, 0.0003, 0.0022, 0.0005) + rng.standard_normal(n) * 0.3
    body = bandpass(body, 1100, 7500)
    flutter = 0.72 + 0.28 * np.sin(2 * np.pi * 19 * t + 1.3) * np.sin(2 * np.pi * 6.5 * t)
    shape = np.clip(t / 0.012, 0, 1) * np.clip((dur - t) / 0.1, 0, 1) * flutter * (1.15 - 0.3 * t / dur)
    return room(body * shape, wet=0.14)


def peel(dur=1.2):
    """A label pulled off its tube: slower, stickier crackle and a soft paper rustle."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    body = crackle(dur, 0.0018, 0.011, 0.0011, (0.25, 1.0)) + rng.standard_normal(n) * 0.1
    body = bandpass(body, 600, 5200)
    shape = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.25, 0, 1) * (0.85 + 0.15 * np.sin(2 * np.pi * 3.1 * t))
    return room(body * shape, wet=0.18)


def fftconv(x, k):
    n = len(x) + len(k) - 1
    size = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(k, size), size)[: len(x)]


def engine(ev):
    """A single-cylinder four-stroke scooter following a revs curve: ev["curve"] rows are
    [t, rpm, throttle 0..1, km/h, level]. Each firing (every second turn, rpm/120 per second) is an exhaust
    bark: a short burst ringing at the pipe's resonances, louder and brighter under throttle, with a little
    cycle-to-cycle scatter. Under it a harmonic body; over it intake breath and the final drive's whine,
    which rises with road speed."""
    curve = np.array(ev["curve"], dtype=float)
    n = int((ev["until"] - ev["t"]) * SR)
    tt = ev["t"] + np.arange(n) / SR
    rpm = np.interp(tt, curve[:, 0], curve[:, 1])
    load = np.interp(tt, curve[:, 0], curve[:, 2])
    kmh = np.interp(tt, curve[:, 0], curve[:, 3])
    level = np.interp(tt, curve[:, 0], curve[:, 4]) if curve.shape[1] > 4 else np.ones(n)
    f0 = rpm / 120.0
    cycles = np.cumsum(f0) / SR
    fire = np.nonzero(np.diff(np.floor(cycles)) > 0)[0] + 1
    train = np.zeros(n)
    scatter = 1 + 0.14 * rng.standard_normal(len(fire))
    train[fire] = (0.55 + 0.6 * load[fire]) * scatter
    m = int(0.04 * SR)
    tk = np.arange(m) / SR
    bark = (np.sin(2 * np.pi * 165 * tk) * np.exp(-tk / 0.0075) + 0.75 * np.sin(2 * np.pi * 410 * tk + 0.6) * np.exp(-tk / 0.0045)
            + 0.45 * np.sin(2 * np.pi * 930 * tk + 1.1) * np.exp(-tk / 0.0028) + 0.35 * rng.standard_normal(m) * np.exp(-tk / 0.0018))
    barks = fftconv(train, bark)
    barks /= np.max(np.abs(barks)) + 1e-9
    phase = 2 * np.pi * cycles
    body = np.zeros(n)
    for k in range(1, 30):
        fk = k * f0
        body += (1.0 / k) * np.exp(-k / (5 + 18 * load)) * np.clip((7000 - fk) / 1500, 0, 1) * np.sin(k * phase + 0.9 * k)
    body /= np.max(np.abs(body)) + 1e-9
    pulse = 0.5 + 0.5 * np.cos(phase)
    breath = bandpass(rng.standard_normal(n), 250, 2600) * (0.2 + 0.8 * load) * pulse ** 2
    breath /= np.max(np.abs(breath)) + 1e-9
    shaft = (kmh / 3.6) / 0.2588 / (2 * np.pi) * 10.625
    whine = np.sin(2 * np.pi * np.cumsum(shaft * 17) / SR) * np.clip(kmh / 25, 0, 1) * 0.06
    out = barks * 0.8 + body * 0.3 + breath * 0.16 + whine
    # phones play nothing under ~150 Hz: keep the rumble out of the loudness budget
    out = out - lowpass(out, 140)
    return out * level * env(n, 0.04, 0.25)


def groove(start, stop, drop_from, drop_to, bpm=96):
    out = np.zeros(N)
    step = 60 / bpm
    kick_n = int(0.22 * SR)
    kt = np.arange(kick_n) / SR
    kick = np.sin(2 * np.pi * np.cumsum(48 + 70 * np.exp(-kt / 0.03)) / SR) * np.exp(-kt / 0.11)
    hat_n = int(0.05 * SR)
    hat = np.diff(rng.standard_normal(hat_n), prepend=0) * np.exp(-np.arange(hat_n) / SR / 0.01) * 0.25
    t = start
    i = 0
    while t < stop:
        if not (drop_from <= t < drop_to):
            if i % 2 == 0:
                place(out, kick, t, 0.55)
            place(out, hat, t + step / 2, 0.5)
        t += step / 2 if False else step
        i += 1
    return lowpass(out, 5000)


CHORDS = {
    "default": [[110.0, 164.81, 220.0, 277.18], [98.0, 146.83, 196.0, 246.94], [87.31, 130.81, 174.61, 220.0], [98.0, 146.83, 196.0, 246.94]],
    "bright": [[130.81, 164.81, 196.0, 246.94], [110.0, 130.81, 164.81, 196.0], [87.31, 130.81, 164.81, 220.0], [98.0, 146.83, 196.0, 246.94]],
}
CHORD_SET = CHORDS[T.get("bed", {}).get("chords", "default")]


def arp(start, stop, bpm=96):
    """A plucked eighth-note arpeggio over the pad's chords: it keeps the bed audible on phone speakers."""
    out = np.zeros(N)
    step = 60 / bpm / 2
    chords = CHORD_SET
    pattern = [0, 2, 1, 3, 2, 1, 3, 2]
    n = int(0.3 * SR)
    tt = np.arange(n) / SR
    t, i = start, 0
    while t < stop:
        f = chords[int(t // 4.0) % 4][pattern[i % 8]] * 2
        note = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt) + 0.12 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt / 0.1) * np.clip(tt / 0.003, 0, 1)
        place(out, note, t, 0.5 if i % 2 == 0 else 0.38)
        t += step
        i += 1
    return out


def pad():
    t = np.arange(N) / SR
    chords = CHORD_SET
    bar = 4.0
    out = np.zeros(N)
    for i, chord in enumerate(chords * 4):
        start = i * bar
        if start > T["duration"]:
            break
        seg = (t >= start - 0.6) & (t < start + bar + 0.6)
        local = t[seg] - start
        shape = np.clip((local + 0.6) / 1.2, 0, 1) * np.clip((bar + 0.6 - local) / 1.2, 0, 1)
        for j, f in enumerate(chord):
            out[seg] += np.sin(2 * np.pi * f * t[seg] + j) * shape * (0.22 if j == 0 else 0.14) * (1 + 0.15 * np.sin(2 * np.pi * 0.23 * t[seg] + j))
    return lowpass(out, 1400)


voice = np.zeros(N)
if T.get("narration"):
    place(voice, load(ROOT / T["narration"]["file"]), T["narration"]["at"])
else:
    for beat in T["beats"]:
        place(voice, load(ROOT / beat["file"]), beat["at"])
fx = np.zeros(N)
MAKERS = {
    "klik": lambda ev: klik(ev.get("pitch", 1.0)), "press": lambda ev: press(), "snap": lambda ev: snap(), "relay": lambda ev: relay(),
    "whoosh": lambda ev: whoosh(ev.get("dur", 1.0)), "impact": lambda ev: impact(), "arc": lambda ev: arc(ev.get("dur", 0.35)),
    "hum": lambda ev: hum(ev["until"] - ev["t"]), "buzz": lambda ev: buzz(ev["until"] - ev["t"]), "boil": lambda ev: boil(ev["until"] - ev["t"]),
    "riser": lambda ev: riser(ev["until"] - ev["t"]), "room": lambda ev: roomtone(ev["until"] - ev["t"]),
    "powerdown": lambda ev: powerdown(ev.get("dur", 1.0)), "powerup": lambda ev: powerup(ev.get("dur", 0.7)), "jeglek": lambda ev: jeglek(),
    "zap": lambda ev: zap(ev.get("dur", 0.5)), "drop": lambda ev: drop(ev.get("dur", 0.6)),
    "hiss": lambda ev: hiss(ev.get("dur", 0.8)), "rattle": lambda ev: rattle(ev.get("dur", 1.2), ev.get("rate", 8.0)), "thunk": lambda ev: thunk(),
    "engine": engine, "rip": lambda ev: rip(ev.get("dur", 0.6)), "peel": lambda ev: peel(ev.get("dur", 1.2)),
}
for ev in T["sfx"]:
    if ev["kind"] not in MAKERS:
        raise SystemExit(f"unknown sound kind {ev['kind']}; known: {', '.join(MAKERS)}")
    place(fx, MAKERS[ev["kind"]](ev), ev["t"], ev["gain"])

voice_env = np.convolve(np.abs(voice), np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
beds = T["beats"]
B = {"pad": 0.38, "groove": 0.32, "arp": 0.0, "duck": 0.5, "fadeIn": 1.5, "from": beds[min(2, len(beds) - 1)]["at"], "to": T["duration"] - 0.6, "dropFrom": -1, "dropTo": -1, "bpm": 96, **{k: v for k, v in T.get("bed", {}).items() if k != "chords"}}
duck = 1 - B["duck"] * np.clip(voice_env / (np.percentile(voice_env[voice_env > 1e-4], 60) + 1e-9), 0, 1)
bed = pad() * B["pad"] + groove(B["from"], B["to"], B["dropFrom"], B["dropTo"], B["bpm"]) * B["groove"]
if B["arp"]:
    arps = arp(B["from"], B["to"], B["bpm"])
    if B["dropFrom"] >= 0:
        t_axis = np.arange(N) / SR
        arps *= 1 - ((t_axis >= B["dropFrom"]) & (t_axis < B["dropTo"]))
    bed = bed + arps * B["arp"]
bed *= duck
bed *= np.clip(np.arange(N) / SR / max(B["fadeIn"], 1e-3), 0, 1) * np.clip((T["duration"] + 0.3 - np.arange(N) / SR) / 1.2, 0, 1)


def write(name, signal):
    peak = np.max(np.abs(signal)) or 1
    stereo = np.stack([signal, signal], axis=1) / peak * 0.89
    raw = HERE / f"{name}.f32"
    stereo.astype(np.float32).tofile(raw)
    out = HERE / f"{name}.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-ar", str(SR), str(out)], check=True)
    raw.unlink()
    print("wrote", out)


write("audio", voice + fx * 0.55 + bed)
write("audio-nomusic", voice + fx * 0.55)
