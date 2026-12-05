#!/usr/bin/env python3
"""Render Spindle's original tine bank as native 44.1 kHz signed 16-bit LE mono."""
from math import exp, sin, tau
from pathlib import Path
from struct import pack

RATE = 44100
SAMPLES = round(0.85 * RATE)
PITCHES = (55, 60, 62, 64, 65, 67, 68, 69, 71, 72, 74, 75, 76, 77, 79, 81, 83, 84)
PARTIALS = ((1.0, .73, .36), (2.01, .15, .20), (3.99, .085, .095), (6.12, .035, .042))
OUTPUT = Path(__file__).resolve().parents[1] / 'src/resources/sounds'


def pluck(midi):
    frequency = 440 * 2 ** ((midi - 69) / 12)
    pcm = bytearray()
    for i in range(SAMPLES):
        t = i / RATE
        tone = sum(gain * sin(tau * frequency * multiple * t) * exp(-t / decay)
                   for multiple, gain, decay in PARTIALS)
        attack = 1 - exp(-t / .0028)
        release = min(1, (SAMPLES - i) / (.025 * RATE))
        pcm.extend(pack('<h', round(32767 * .78 * tone * attack * release)))
    return pcm


if __name__ == '__main__':
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for pitch in PITCHES:
        (OUTPUT / f'tine-{pitch}.snd').write_bytes(pluck(pitch))
