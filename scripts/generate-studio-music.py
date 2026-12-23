#!/usr/bin/env python3
"""Regenerate the original RecordNow Studio music beds; no third-party samples."""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 24000
TAU = math.tau
OUT = Path(__file__).resolve().parents[1] / "public" / "studio-music"
SCORES = (
    ("soft-focus", 84, [(48, 55, 62, 64), (45, 52, 59, 60), (41, 48, 55, 57), (43, 50, 57, 59)], 0),
    ("signal-bloom", 108, [(45, 57, 60, 64), (41, 53, 57, 60), (48, 55, 60, 67), (43, 55, 59, 62)], 1),
    ("after-hours", 92, [(50, 57, 60, 65), (43, 53, 57, 62), (48, 55, 59, 64), (45, 55, 59, 62)], 2),
)

def render(name, bpm, chords, style):
    beat = 60 / bpm
    length = beat * 32
    samples = [0.0] * round(RATE * length)
    rng = random.Random(64 + style)

    def mix(start, duration, voice):
        offset = round(start * RATE)
        for i in range(min(round(duration * RATE), len(samples) - offset)):
            samples[offset + i] += voice(i / RATE)

    def tone(at, note, duration, gain, attack, decay, overtones):
        freq = 440 * 2 ** ((note - 69) / 12)
        def voice(t):
            env = min(1, t / attack, (duration - t) / 0.095) * math.exp(-t * decay)
            phase = TAU * freq * t
            return gain * env * sum(amount * math.sin(phase * harmonic) for harmonic, amount in overtones)
        mix(at, duration, voice)

    for bar in range(8):
        chord = chords[bar % 4]
        t0 = 4 * bar * beat
        for n in chord[1:]:
            tone(t0, n, beat * 3.95, 0.047, 0.25, 0.27, ((1, 1), (2, 0.12)))
        for b in (0, 2.5):
            tone(t0 + b * beat, chord[0] - 12, beat * 1.24, 0.16, 0.014, 1.35, ((1, 1), (2, 0.2)))
        patterns = ((0.5, 1.25, 2.0, 3.0), (0, 0.5, 1.25, 1.75, 2.5, 3.25, 3.75), (0.25, 1.5, 2.75, 3.5))
        for j, b in enumerate(patterns[style]):
            tone(t0 + b * beat, chord[1 + (j + bar) % 3] + (12 if style == 1 else 0), beat * 0.7,
                 0.091 if style == 0 else 0.105, 0.018, 4.1, ((1, 1), (2, 0.26), (3, 0.075)))
        for b in ((0, 2.5) if style == 0 else (0, 1.5, 2.5, 3.5)):
            mix(t0 + b * beat, 0.18, lambda t: 0.22 * math.exp(-27*t) * math.sin(TAU*(50*t + 1.8*(1-math.exp(-45*t)))))
        if style != 0:
            for b in (0.5, 1, 1.5, 2.5, 3, 3.5):
                mix(t0 + b * beat, 0.069, lambda t: 0.041 * math.exp(-73*t) * rng.uniform(-1, 1))

    for i, sample in enumerate(samples):
        t = i / RATE
        samples[i] = sample * min(1, t / 0.06, (length-t) / 0.33)
    peak = max(map(abs, samples))
    with wave.open(str(OUT / (name + ".wav")), "wb") as file:
        file.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        file.writeframes(struct.pack(f"<{len(samples)}h", *(int(s / peak * 25231) for s in samples)))

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for score in SCORES:
        render(*score)

