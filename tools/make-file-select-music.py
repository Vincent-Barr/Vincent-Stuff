"""Writes assets/music/file-select.ogg, the file select and character creator theme.
Needs numpy and ffmpeg. Run from anywhere: python3 tools/make-file-select-music.py"""
import os
import subprocess
import numpy as np

RATE = 44100
BEAT = 60 / 104          # seconds per beat
BARS = 32
TOTAL = int(round(BARS * 4 * BEAT * RATE))
mix = np.zeros(TOTAL)
NOTES = {"C": 0, "C#": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}


def hz(name):
    return 440 * 2 ** ((NOTES[name[:-1]] + 12 * (int(name[-1]) + 1) - 69) / 12)


def add(start_beat, samples):
    # notes that ring past the end wrap to the start, so the loop has no seam
    at = int(round(start_beat * BEAT * RATE))
    np.add.at(mix, (np.arange(len(samples)) + at) % TOTAL, samples)


def tone(name, beats, volume, wave="pulse", duty=0.25, decay=2.0, vibrato=0.0):
    n = int(beats * BEAT * RATE)
    t = np.arange(n) / RATE
    wobble = vibrato * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.18) * 5, 0, 1)
    phase = (hz(name) * t + wobble) % 1
    if wave == "triangle":
        out = np.round((2 * np.abs(2 * phase - 1) - 1) * 7.5) / 7.5   # stepped, like the NES
    else:
        out = np.where(phase < duty, 1.0, -1.0) - (2 * duty - 1)
    envelope = np.minimum(1, t / 0.006) * np.exp(-decay * t) * np.minimum(1, (n / RATE - t) / 0.02)
    return out * envelope * volume


# one chord a bar: bass root, then the three notes the arpeggio walks
CHORDS = {
    "F": ("F2", ["F4", "A4", "C5"]), "Am": ("A2", ["E4", "A4", "C5"]),
    "Bb": ("Bb2", ["F4", "Bb4", "D5"]), "C": ("C3", ["E4", "G4", "C5"]),
    "Dm": ("D3", ["F4", "A4", "D5"]), "Gm": ("G2", ["D4", "G4", "Bb4"]),
    "Bbm": ("Bb2", ["F4", "Bb4", "C#5"]),
}
A = "F Am Bb C F Dm Gm C".split()
B = "Bb C Am Dm Gm C F C".split()
END = "Bb Bbm Am Dm Gm C F C".split()


def phrase(text):
    """'A4:1 -:.5 C5:1.5' as (note, beats) pairs."""
    return [(p.split(":")[0], float(p.split(":")[1])) for p in text.split()]


TUNE_A = phrase("C5:1.5 A4:.5 F4:1 A4:1  C5:1 E5:1 C5:2  D5:1.5 C5:.5 Bb4:1 D5:1  C5:3 -:1 "
                "A4:.5 C5:.5 F5:1 E5:1 C5:1  D5:1.5 A4:.5 F4:2  G4:1 Bb4:1 D5:1 C5:.5 Bb4:.5  C5:3 -:1")
TUNE_B = phrase("D5:1 F5:1 D5:1 Bb4:1  E5:1.5 D5:.5 C5:2  C5:1 E5:1 A5:1.5 G5:.5  F5:3 -:1 "
                "Bb4:1 D5:1 G5:1 F5:1  E5:1 D5:1 C5:1 G4:1  A4:1.5 C5:.5 F5:2  E5:1 D5:.5 C5:.5 G4:2")
TUNE_END = phrase("D5:2 F5:2  C#5:2 F5:2  E5:1.5 C5:.5 A4:2  F5:1 E5:1 D5:2 "
                  "Bb4:1 D5:1 G5:2  E5:1 C5:1 G4:2  A4:1 C5:1 F5:2  -:2 G4:1 Bb4:1")

SECTIONS = [(A, TUNE_A), (B, TUNE_B), (A, TUNE_A), (END, TUNE_END)]
for section, (chords, tune) in enumerate(SECTIONS):
    first = section * 32
    for bar, chord in enumerate(chords):
        root, arp = CHORDS[chord]
        at = first + bar * 4
        add(at, tone(root, 1.5, 0.30, "triangle", decay=0.8))
        add(at + 2, tone(root, 1.0, 0.24, "triangle", decay=1.2))
        add(at + 3, tone(arp[0].replace("4", "3").replace("5", "4"), 0.9, 0.18, "triangle"))
        for step, index in enumerate([0, 1, 2, 1, 0, 1, 2, 1]):
            add(at + step / 2, tone(arp[index], 0.5, 0.055, duty=0.125, decay=7))
    beat = first
    for note, length in tune:
        if note != "-":
            lead = tone(note, length, 0.13, duty=0.5 if section == 2 else 0.25, decay=1.1, vibrato=0.012)
            add(beat, lead)
            add(beat + 0.75, lead * 0.22)   # echo
        beat += length
    assert beat == first + 32, (section, beat - first)

# soft brushed beat, leaving the first section bare
noise = np.random.default_rng(7).uniform(-1, 1, RATE)
for beat in range(32, BARS * 4):
    length = int(0.06 * RATE)
    fade = np.exp(-np.arange(length) / RATE * 70)
    add(beat + 0.5, noise[:length] * fade * 0.035)
    if beat % 2 == 1:
        add(beat, noise[1000:1000 + length] * fade * 0.06)

mix *= 0.8 / np.abs(mix).max()
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
target = os.path.join(root, "assets", "music", "file-select.ogg")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
                "-c:a", "libvorbis", "-q:a", "4", target],
               input=(mix * 32767).astype("<i2").tobytes(), check=True)
print(target, round(TOTAL / RATE, 1), "seconds")
