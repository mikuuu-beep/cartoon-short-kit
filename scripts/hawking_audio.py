#!/usr/bin/env python3
"""
hawking_audio.py — voz (Edge TTS es-ES-AlvaroNeural, +6%, recortada), ambiente
espacial grave muy bajo, música con ducking (-10 dB), foley y mezcla final
-14 LUFS para el Short "Hawking: agujero negro artificial y radiación de Hawking".

Criterios (estilo planetx2_audio.py):
  - Voz Edge TTS "es-ES-AlvaroNeural" a +6% (caché en tts_b{1,2,3}.mp3).
  - Recorte de silencios internos y cola a 0.30 s para evitar tiempos muertos.
  - Duraciones de bloque alineadas con src/Root.tsx (BLOCK_FRAMES).
  - Ambiente grave muy bajo (-37 dBFS RMS pre-master).
  - Música con ducking ~10 dB bajo la voz.
  - Al menos 2 silencios reales (corte digital a cero en todas las capas).
  - Master 48 kHz estéreo, -14 LUFS integrados, techo -1 dBTP.

Salidas en audio/hawking/:
  tts_b1.mp3 / tts_b2.mp3 / tts_b3.mp3          (Edge TTS original en caché)
  voice_b1.mp3 / voice_b2.mp3 / voice_b3.mp3    (voz recortada, 48 kHz estéreo MP3)
  stem_voice.wav, stem_ambient.wav, stem_music_ducked.wav, stem_foley.wav
  hawking_mix_master.wav                        (48 kHz estéreo)
  hawking_report.json                           (duraciones, márgenes, sonoridad, silencios)

Uso: python scripts/hawking_audio.py
     (HAWKING_REFRESH_TTS=1 para regenerar el TTS crudo con Edge TTS)
"""
import asyncio
import io
import json
import os
import re
import shutil
import subprocess
import wave

import numpy as np

# ---------------------------------------------------------------------------
# Parámetros del Short (deben coincidir con src/videos/hawking/hawkingParts.tsx y Root.tsx)
# ---------------------------------------------------------------------------
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "audio", "hawking")
os.makedirs(OUT_DIR, exist_ok=True)

SR = 48000
FPS = 30
BLOCK_FRAMES = [244, 378, 344]  # 8.133 s / 12.600 s / 11.467 s -> 966 f = 32.200 s
BLOCK_DUR = [f / FPS for f in BLOCK_FRAMES]
BLOCK_OFFSETS = [0.0, BLOCK_DUR[0], BLOCK_DUR[0] + BLOCK_DUR[1]]
TOTAL = sum(BLOCK_DUR)
N = int(round(TOTAL * SR))

# Recorte de voz
TAIL_KEEP = 0.30              # cola natural tras la última sílaba
LEADING_KEEP = 0.15           # silencio inicial máximo conservado
COMPRESS_INTERNAL = [True, True, True]
PAUSE_MAX = 0.30              # pausas internas > 0.30 s se comprimen...
PAUSE_TARGET = 0.30           # ...a 0.30 s
EDGE_FADE = 0.006             # micro-fade en los extremos de la voz recortada

VOICE = "es-ES-AlvaroNeural"
RATE = "+6%"
TEXTS = [
    "Crearon un agujero negro en un laboratorio. Es la señal más reciente de que Stephen Hawking tenía razón sobre uno de los misterios más grandes del universo.",
    "Obviamente no se traga la Tierra. Usaron un análogo óptico que frena la luz hasta crear un horizonte de eventos artificial. Y justo en ese límite aparecieron pares de partículas: una cae atrapada, y la otra escapa convertida en brillo.",
    "A eso se le llama radiación de Hawking, y significa que ni siquiera los agujeros negros son eternos: se evaporan lentamente. Por primera vez, un fenómeno cósmico extremo pudo probarse... sobre una mesa.",
]

# Ventanas candidatas (locales, en segundos) donde el guion tiene una pausa.
# El script localiza dentro de cada ventana el tramo realmente silencioso de la
# voz recortada y abre ahí un silencio digital real en TODAS las capas.
SILENCE_CANDIDATES_LOCAL = [
    (0, 1.95, 2.55),   # Block 1: pausa tras "...en un laboratorio."
    (1, 5.75, 6.45),   # Block 2: pausa tras "...horizonte de eventos artificial."
    (1, 8.50, 9.20),   # Block 2: pausa tras "...pares de partículas:"
    (2, 6.10, 6.80),   # Block 3: pausa tras "...se evaporan lentamente."
    (2, 9.15, 9.85),   # Block 3: pausa antes de "...sobre una mesa."
]

TARGET_LUFS = -14.0
CEILING_DBTP = -1.0

# Hitos visuales (locales, s) compartidos con las composiciones
PAIR_STARTS_LOCAL = [0.0, 1.2, 2.4, 3.6, 4.8, 6.0, 7.2, 8.4, 9.6, 10.75]
PULSE_FIRST = -0.26
PULSE_PERIOD = 0.76
PULSE_COUNT = 13
DISSOLVE_LOCAL = 9.42
FADE_OUT = 14.0 / FPS


# ---------------------------------------------------------------------------
# Utilidades ffmpeg / wav
# ---------------------------------------------------------------------------
def find_tool(name: str) -> str:
    bundled = os.path.join(
        ROOT, "node_modules", "@remotion", "compositor-win32-x64-msvc", f"{name}.exe"
    )
    if os.path.exists(bundled):
        return bundled
    found = shutil.which(name)
    if found:
        return found
    raise RuntimeError(f"No se encontró {name}")


FFMPEG = find_tool("ffmpeg")
FFPROBE = find_tool("ffprobe")


def probe_duration(path: str) -> float:
    res = subprocess.run(
        [FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        capture_output=True, text=True, check=True,
    )
    return float(res.stdout.strip())


def decode_to_stereo_f32(path: str) -> np.ndarray:
    res = subprocess.run(
        [FFMPEG, "-v", "error", "-i", path, "-f", "wav", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True, check=True,
    )
    with wave.open(io.BytesIO(res.stdout), "rb") as w:
        raw = w.readframes(1 << 30)
        assert w.getnchannels() == 2 and w.getsampwidth() == 2
    x = np.frombuffer(raw, dtype="<i2").reshape(-1, 2).astype(np.float32) / 32768.0
    return x.copy()


def write_wav(path: str, x: np.ndarray) -> None:
    x = np.asarray(x, dtype=np.float64)
    peak = np.max(np.abs(x)) if x.size else 0.0
    if peak > 0.999:
        x = x * (0.999 / peak)
    pcm = np.clip(x * 32767.0, -32768, 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def rms(x: np.ndarray) -> float:
    return float(np.sqrt(np.mean(np.asarray(x, dtype=np.float64) ** 2)))


def normalize_rms(x: np.ndarray, target_db: float, mask: np.ndarray | None = None) -> np.ndarray:
    ref = x if mask is None else x[mask]
    r = rms(ref)
    if r < 1e-9:
        return x
    return x * (10.0 ** (target_db / 20.0) / r)


# ---------------------------------------------------------------------------
# 1) Edge TTS (es-ES, +6%) en caché + recorte de silencios/colas a 0.30 s
# ---------------------------------------------------------------------------
async def synth_tts(refresh: bool = False) -> list[str]:
    import edge_tts

    paths = []
    for i, text in enumerate(TEXTS, start=1):
        out = os.path.join(OUT_DIR, f"tts_b{i}.mp3")
        if os.path.exists(out) and not refresh:
            print(f"  tts_b{i}.mp3 en caché ({probe_duration(out):.3f}s)")
            paths.append(out)
            continue
        comm = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="SentenceBoundary")
        audio = bytearray()
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                audio.extend(chunk["data"])
        if len(audio) < 2000:
            raise RuntimeError(f"Edge TTS devolvió audio vacío para el bloque {i}")
        with open(out, "wb") as f:
            f.write(audio)
        print(f"  tts_b{i}.mp3 sintetizado ({probe_duration(out):.3f}s)")
        paths.append(out)
    return paths


def detect_silences(path: str, noise_db: int = -32, min_dur: float = 0.10) -> list[tuple[float, float]]:
    """Devuelve [(inicio, fin)] de silencios detectados por ffmpeg (en segundos)."""
    res = subprocess.run(
        [FFMPEG, "-hide_banner", "-nostats", "-i", path,
         "-af", f"silencedetect=noise={noise_db}dB:d={min_dur}", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    txt = res.stderr
    starts = [max(0.0, float(x)) for x in re.findall(r"silence_start:\s*(-?[0-9.]+)", txt)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*([0-9.]+)", txt)]
    out = []
    for i, s in enumerate(starts):
        e = ends[i] if i < len(ends) else 1e9
        out.append((s, e))
    return out


def trim_voice(raw: np.ndarray, block_idx: int, silences: list[tuple[float, float]]) -> tuple[np.ndarray, dict]:
    """Recorta silencio inicial, cola final (a TAIL_KEEP) y pausas internas a 0.30 s."""
    total = len(raw) / SR
    sil = []
    for s, e in silences:
        s = min(max(0.0, s), total)
        e = min(e, total)
        if e - s >= 0.02:
            sil.append((s, e))

    parts: list[np.ndarray] = []
    pauses_info: list[dict] = []
    tail_info: dict = {}
    pos = 0.0
    for idx, (s, e) in enumerate(sil):
        if s > pos + 1e-4:
            parts.append(raw[int(round(pos * SR)):int(round(s * SR))])
        dur = e - s
        is_leading = s <= 0.02
        is_trailing = idx == len(sil) - 1 and e >= total - 0.02
        if is_leading:
            keep = min(dur, LEADING_KEEP)
        elif is_trailing:
            keep = min(dur, TAIL_KEEP)
            tail_info = {
                "start_s": round(s, 3),
                "original_s": round(dur, 3),
                "kept_s": round(keep, 3),
            }
        else:
            if COMPRESS_INTERNAL[block_idx] and dur > PAUSE_MAX:
                keep = PAUSE_TARGET
            else:
                keep = dur
            pauses_info.append({
                "start_s": round(s, 3),
                "original_s": round(dur, 3),
                "kept_s": round(keep, 3),
                "compressed": bool(COMPRESS_INTERNAL[block_idx] and dur > PAUSE_MAX),
            })
        parts.append(raw[int(round(s * SR)):int(round((s + keep) * SR))])
        pos = e
    if pos < total - 1e-4:
        parts.append(raw[int(round(pos * SR)):])

    out = np.concatenate(parts, axis=0).astype(np.float32) if parts else raw.copy()
    nf = max(1, int(EDGE_FADE * SR))
    if len(out) > 2 * nf:
        ramp = np.linspace(0.0, 1.0, nf, dtype=np.float32)[:, None]
        out[:nf] *= ramp
        out[-nf:] *= ramp[::-1]
    info = {
        "raw_duration_s": round(total, 3),
        "trimmed_duration_s": round(len(out) / SR, 3),
        "internal_pauses": pauses_info,
        "tail": tail_info,
    }
    return out, info


def encode_mp3(x: np.ndarray, path: str, bitrate: str = "128k") -> None:
    """Escribe la voz recortada como MP3 48 kHz estéreo (libmp3lame)."""
    tmp_wav = os.path.join(OUT_DIR, "_trim_tmp.wav")
    write_wav(tmp_wav, x)
    try:
        subprocess.run(
            [FFMPEG, "-y", "-v", "error", "-i", tmp_wav,
             "-c:a", "libmp3lame", "-b:a", bitrate, "-ar", str(SR), "-ac", "2", path],
            check=True,
        )
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


# ---------------------------------------------------------------------------
# 2) Capa ambiente: drone espacial grave muy bajo + zumbido de laboratorio
# ---------------------------------------------------------------------------
def fft_band_noise(n: int, f_lo: float, f_hi: float, seed: int, order: float = 2.0) -> np.ndarray:
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    lo = 1.0 / (1.0 + (f_lo / np.maximum(freqs, 1e-6)) ** (4.0 * order))
    hi = 1.0 / (1.0 + (freqs / f_hi) ** (4.0 * order))
    y = np.fft.irfft(X * lo * hi, n)
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-12)


def build_ambient(t: np.ndarray) -> np.ndarray:
    out = np.zeros((N, 2), dtype=np.float64)

    # Sub-drone con leve batido estéreo
    lfo1 = 0.78 + 0.22 * np.sin(2 * np.pi * 0.052 * t + 0.3)
    lfo2 = 0.72 + 0.28 * np.sin(2 * np.pi * 0.039 * t + 1.4)
    out[:, 0] += (0.55 * np.sin(2 * np.pi * 55.0 * t) + 0.18 * np.sin(2 * np.pi * 27.5 * t)) * lfo1
    out[:, 1] += (0.55 * np.sin(2 * np.pi * 55.16 * t) + 0.18 * np.sin(2 * np.pi * 27.54 * t)) * lfo1
    out[:, 0] += 0.24 * np.sin(2 * np.pi * 82.5 * t + 0.4) * lfo2
    out[:, 1] += 0.24 * np.sin(2 * np.pi * 82.7 * t + 1.1) * lfo2
    out[:, 0] += 0.1 * np.sin(2 * np.pi * 110.3 * t) * lfo2
    out[:, 1] += 0.1 * np.sin(2 * np.pi * 110.0 * t) * lfo2
    # Zumbido de laboratorio (60 Hz muy tenue)
    hum = 0.07 * np.sin(2 * np.pi * 60.0 * t + 0.2) + 0.03 * np.sin(2 * np.pi * 120.0 * t + 0.7)
    out[:, 0] += hum
    out[:, 1] += hum * 0.94

    # Viento espacial: ruido filtrado 80–380 Hz, estéreo decorrelacionado
    wind_l = fft_band_noise(N, 80, 380, 111, 1.6)
    wind_r = fft_band_noise(N, 80, 380, 222, 1.6)
    wl = 0.55 + 0.45 * np.sin(2 * np.pi * 0.03 * t + 0.7)
    wr = 0.55 + 0.45 * np.sin(2 * np.pi * 0.026 * t + 2.2)
    out[:, 0] += 0.3 * wind_l * wl
    out[:, 1] += 0.3 * wind_r * wr

    # Shimmer lejano muy tenue
    sh_l = fft_band_noise(N, 1100, 2300, 333, 2.0)
    sh_r = fft_band_noise(N, 1100, 2300, 444, 2.0)
    sl = 0.5 + 0.5 * np.sin(2 * np.pi * 0.043 * t + 1.1)
    sr_ = 0.5 + 0.5 * np.sin(2 * np.pi * 0.037 * t + 0.2)
    out[:, 0] += 0.05 * sh_l * sl
    out[:, 1] += 0.05 * sh_r * sr_

    # Envolvente global fade in/out
    env = np.ones(N)
    fi = int(1.0 * SR)
    env[:fi] = np.linspace(0, 1, fi) ** 1.5
    fo0 = int((TOTAL - 1.2) * SR)
    env[fo0:] = np.linspace(1, 0, N - fo0) ** 1.5
    out *= env[:, None]
    return out


# ---------------------------------------------------------------------------
# 3) Capa música: pad espacial + pulso electrónico tenue en Bloques 2 y 3
# ---------------------------------------------------------------------------
def note_hz(midi: float) -> float:
    return 440.0 * 2.0 ** ((midi - 69.0) / 12.0)


def pad_note(freq: float, start: float, dur: float, attack: float, release: float, detune: float):
    i0 = max(0, int(start * SR))
    i1 = min(N, int((start + dur + release) * SR))
    if i1 <= i0:
        return None, None
    tt = np.arange(i1 - i0) / SR
    env = np.minimum(1.0, tt / max(attack, 1e-3)) * np.clip(
        (dur + release - tt) / max(release, 1e-3), 0.0, 1.0
    )
    env = env ** 1.4
    ph = 2 * np.pi * freq * (1.0 + detune) * tt
    sig = (
        np.sin(ph)
        + 0.32 * np.sin(2 * ph + 0.3)
        + 0.14 * np.sin(3 * ph + 0.7)
        + 0.06 * np.sin(4 * ph)
    ) * env
    return i0, sig


def build_music(t: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    out = np.zeros((N, 2), dtype=np.float64)

    # Progresión Dm – Bb – Gm – A (8 compases)
    chords = [
        [50, 53, 57, 62],  # Dm
        [46, 50, 53, 58],  # Bb
        [43, 46, 50, 55],  # Gm
        [45, 49, 52, 57],  # A
        [50, 53, 57, 62],  # Dm
        [41, 45, 48, 53],  # F
        [43, 46, 50, 55],  # Gm
        [45, 49, 52, 57],  # A
    ]
    bar = TOTAL / len(chords)
    for bi, chord in enumerate(chords):
        start = bi * bar
        dur = bar
        for ni, midi in enumerate(chord):
            f = note_hz(midi)
            gain = 0.2 if ni == 0 else 0.12
            for ch, det in ((0, -0.0018), (1, 0.0018)):
                i0, sig = pad_note(f, start, dur, 1.3, 1.5, det)
                if sig is not None:
                    out[i0:i0 + len(sig), ch] += sig * gain * (1.0 if ch == 0 else 0.92)
        f_bass = note_hz(chord[0] - 12)
        i0, sig = pad_note(f_bass, start, dur, 0.9, 1.2, 0.0)
        if sig is not None:
            out[i0:i0 + len(sig), 0] += sig * 0.16
            out[i0:i0 + len(sig), 1] += sig * 0.16

    # Pulso electrónico tenue: pares de partículas (Block 2) y evaporación (Block 3)
    pulse = np.zeros(N, dtype=np.float64)
    notes = [note_hz(69), note_hz(76), note_hz(72), note_hz(76)]
    o2, o3 = BLOCK_OFFSETS[1], BLOCK_OFFSETS[2]

    def add_pulses(p_start: float, p_end: float, step: float, amp_base: float) -> None:
        k = 0
        tp = p_start
        while tp < p_end:
            f = notes[k % len(notes)]
            n_p = int(0.14 * SR)
            tt = np.arange(n_p) / SR
            envp = np.minimum(1.0, tt / 0.006) * np.exp(-tt / 0.035)
            sig = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt)) * envp
            i0 = int(tp * SR)
            if 0 <= i0 and i0 + n_p < N:
                pulse[i0:i0 + n_p] += sig * amp_base
            tp += step
            k += 1

    add_pulses(o2 + 0.35, o2 + BLOCK_DUR[1] - 0.45, 0.38, 0.05)
    add_pulses(o3 + 0.25, o3 + DISSOLVE_LOCAL - 0.1, 0.38, 0.04)
    out[:, 0] += pulse
    out[:, 1] += pulse * 0.92

    # Filtro suave de agudos vía FFT (rolloff por encima de 2.4 kHz)
    freqs = np.fft.rfftfreq(N, 1.0 / SR)
    lp = 1.0 / (1.0 + (freqs / 2400.0) ** 4)
    for ch in range(2):
        out[:, ch] = np.fft.irfft(np.fft.rfft(out[:, ch]) * lp, N)

    # Fade global
    env = np.ones(N)
    fi = int(0.8 * SR)
    env[:fi] = np.linspace(0, 1, fi)
    fo0 = int((TOTAL - 0.8) * SR)
    env[fo0:] = np.linspace(1, 0, N - fo0)
    out *= env[:, None]
    return out, pulse


# ---------------------------------------------------------------------------
# 4) Capa foley: impactos, whooshes, campanillas, pares y chispas
# ---------------------------------------------------------------------------
def add_event(buf: np.ndarray, sig: np.ndarray, start: float, pan: float = 0.0, gain: float = 1.0) -> None:
    i0 = int(round(start * SR))
    if i0 >= N or i0 + len(sig) <= 0:
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    i1 = min(N, i0 + len(sig))
    s = sig[: i1 - i0] * gain
    a = (pan + 1.0) * 0.25 * np.pi
    gl, gr = np.cos(a), np.sin(a)
    buf[i0:i1, 0] += s * gl * 1.4142 * 0.7071
    buf[i0:i1, 1] += s * gr * 1.4142 * 0.7071


def bell(freq: float, dur: float = 1.3, tau: float = 0.32) -> np.ndarray:
    tt = np.arange(int(dur * SR)) / SR
    env = np.minimum(1.0, tt / 0.004) * np.exp(-tt / tau)
    sig = (
        np.sin(2 * np.pi * freq * tt)
        + 0.35 * np.sin(2 * np.pi * freq * 2.01 * tt + 0.4) * np.exp(-tt / (tau * 0.55))
        + 0.16 * np.sin(2 * np.pi * freq * 3.02 * tt) * np.exp(-tt / (tau * 0.3))
    )
    return sig * env


def thump(f0: float, f1: float, dur: float = 0.55, tau: float = 0.18) -> np.ndarray:
    tt = np.arange(int(dur * SR)) / SR
    freq = f1 + (f0 - f1) * np.exp(-tt / 0.12)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.minimum(1.0, tt / 0.006) * np.exp(-tt / tau)
    return np.sin(phase) * env


def noise_whoosh(dur: float, f_lo: float, f_hi: float, seed: int, rise: float = 0.55) -> np.ndarray:
    n = int(dur * SR)
    y = fft_band_noise(n, f_lo, f_hi, seed, 1.5)
    tt = np.linspace(0, 1, n)
    env = np.sin(np.pi * np.clip(tt, 0, 1)) ** 1.5
    if rise < 0.5:
        env = (tt ** (rise * 4)) * ((1 - tt) ** 1.2)
        env /= env.max() + 1e-9
    return y * env


def build_foley() -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float64)
    o1, o2, o3 = BLOCK_OFFSETS

    # --- Block 1 (locales) ---
    add_event(buf, thump(66, 40, 0.65, 0.22), o1 + 0.0, 0.0, 0.55)
    add_event(buf, noise_whoosh(0.8, 220, 1400, 601), o1 + 0.0, 0.0, 0.22)
    add_event(buf, noise_whoosh(3.2, 100, 600, 602, 0.3), o1 + 4.0, -0.22, 0.24)   # dolly-out
    add_event(buf, bell(note_hz(86), 1.2, 0.3), o1 + 4.7, 0.25, 0.09)                # destello ámbar
    add_event(buf, bell(note_hz(93), 1.0, 0.24), o1 + 5.2, 0.3, 0.06)                # etiqueta

    # --- Block 2 (locales) ---
    add_event(buf, bell(note_hz(81), 1.1, 0.28), o2 + 0.06, -0.1, 0.07)
    pair_notes = [76, 81, 83, 88, 86, 91, 88, 93, 91, 95]
    for k, (st, midi) in enumerate(zip(PAIR_STARTS_LOCAL, pair_notes)):
        pan = (-1) ** k * (0.18 + 0.02 * (k % 3))
        add_event(buf, bell(note_hz(midi), 0.85, 0.22), o2 + st + 0.02, pan, 0.055)
        add_event(buf, bell(note_hz(midi + 7), 0.7, 0.18), o2 + st + 0.09, -pan, 0.032)
    add_event(buf, noise_whoosh(1.3, 240, 1500, 603, 0.2), o2 + 8.9, 0.25, 0.2)      # escape ámbar

    # --- Block 3 (locales) ---
    add_event(buf, noise_whoosh(5.8, 90, 700, 604, 0.22), o3 + 0.0, -0.15, 0.24)     # zoom-out
    add_event(buf, thump(62, 42, 0.8, 0.25), o3 + 0.0, 0.0, 0.4)
    for k in range(PULSE_COUNT):
        tp = PULSE_FIRST + k * PULSE_PERIOD
        if tp < 0 or tp > DISSOLVE_LOCAL + 0.2:
            continue
        add_event(buf, thump(66, 52, 0.45, 0.16), o3 + tp, (-1) ** k * 0.2, 0.16)
        add_event(buf, bell(note_hz(88 if k % 2 == 0 else 91), 0.7, 0.2), o3 + tp, (-1) ** k * 0.25, 0.04)
    # Disolución en chispas
    for k, (dt, midi) in enumerate([(0.0, 84), (0.12, 88), (0.26, 91), (0.45, 96), (0.7, 93)]):
        add_event(buf, thump(60, 46, 0.6, 0.2), o3 + DISSOLVE_LOCAL + dt, 0.0, 0.18 if k == 0 else 0.08)
        add_event(buf, bell(note_hz(midi), 1.4, 0.4), o3 + DISSOLVE_LOCAL + dt, (-1) ** k * 0.3, 0.09)
    add_event(buf, noise_whoosh(1.1, 300, 2200, 605, 0.15), o3 + DISSOLVE_LOCAL, 0.0, 0.22)
    add_event(buf, thump(52, 38, 1.2, 0.42), o3 + BLOCK_DUR[2] - 1.35, 0.0, 0.2)

    # Fade final del foley (acompaña el fade-out visual de 14 f)
    fo0 = int((TOTAL - 0.7) * SR)
    buf[fo0:] *= np.linspace(1, 0, N - fo0)[:, None]
    return buf


# ---------------------------------------------------------------------------
# 5) Silencios reales, ducking, mezcla y master -14 LUFS
# ---------------------------------------------------------------------------
def voice_activity_envelope(voice: np.ndarray) -> np.ndarray:
    hop = int(0.02 * SR)
    n_frames = N // hop + 1
    env = np.zeros(n_frames)
    for i in range(n_frames):
        seg = voice[i * hop:(i + 1) * hop]
        if seg.size:
            r = float(np.sqrt(np.mean(seg.astype(np.float64) ** 2)))
            env[i] = 1.0 if r > 0.012 else 0.0
    max_gap = int(0.14 / 0.02)
    i = 0
    while i < n_frames:
        if env[i] == 0:
            j = i
            while j < n_frames and env[j] == 0:
                j += 1
            if i > 0 and j < n_frames and (j - i) < max_gap:
                env[i:j] = 1.0
            i = j
        else:
            i += 1
    a_att = 1 - np.exp(-0.02 / 0.04)
    a_rel = 1 - np.exp(-0.02 / 0.32)
    sm = np.zeros_like(env)
    cur = 0.0
    for i in range(n_frames):
        target = env[i]
        a = a_att if target > cur else a_rel
        cur += (target - cur) * a
        sm[i] = cur
    centres = np.arange(n_frames) * hop
    return np.interp(np.arange(N), centres, sm).astype(np.float32)


def locate_real_silences(voice: np.ndarray) -> list[dict]:
    """Busca el tramo más silencioso dentro de cada ventana candidata y lo devuelve."""
    hop = int(0.01 * SR)
    found: list[dict] = []
    for bi, a_loc, c_loc in SILENCE_CANDIDATES_LOCAL:
        t0 = BLOCK_OFFSETS[bi] + a_loc
        t1 = BLOCK_OFFSETS[bi] + c_loc
        i0 = max(0, int(round(t0 * SR)))
        i1 = min(N, int(round(t1 * SR)))
        if i1 - i0 < int(0.20 * SR):
            continue
        n_hops = (i1 - i0) // hop
        quiet = np.zeros(n_hops, dtype=bool)
        for h in range(n_hops):
            seg = voice[i0 + h * hop:i0 + (h + 1) * hop]
            quiet[h] = float(np.sqrt(np.mean(seg.astype(np.float64) ** 2))) < 0.012
        # racha silenciosa más larga
        best_s, best_len = -1, 0
        cur_s, cur_len = -1, 0
        for h in range(n_hops):
            if quiet[h]:
                if cur_s < 0:
                    cur_s = h
                    cur_len = 1
                else:
                    cur_len += 1
                if cur_len > best_len:
                    best_s, best_len = cur_s, cur_len
            else:
                cur_s, cur_len = -1, 0
        if best_s < 0 or best_len * 0.01 < 0.16:
            continue
        run_start = i0 + best_s * hop
        run_end = run_start + best_len * hop
        carve = min(int(0.18 * SR), run_end - run_start - int(0.04 * SR))
        if carve < int(0.12 * SR):
            continue
        mid = (run_start + run_end) // 2
        s_idx = mid - carve // 2
        e_idx = s_idx + carve
        found.append({
            "block": bi + 1,
            "label": "pausa natural del guion",
            "window_local_s": [a_loc, c_loc],
            "start_s": s_idx / SR,
            "end_s": e_idx / SR,
            "local_start_s": round(s_idx / SR - BLOCK_OFFSETS[bi], 3),
            "local_end_s": round(e_idx / SR - BLOCK_OFFSETS[bi], 3),
        })
    return found


def make_silence_mask(silences: list[dict]) -> np.ndarray:
    mask = np.ones(N, dtype=np.float32)
    ramp = int(0.006 * SR)
    for sil in silences:
        i0 = int(round(sil["start_s"] * SR))
        i1 = int(round(sil["end_s"] * SR))
        pre = max(0, i0 - ramp)
        mask[pre:i0] *= np.linspace(1.0, 0.0, i0 - pre, dtype=np.float32)
        mask[i0:i1] = 0.0
        post = min(N, i1 + ramp)
        mask[i1:post] *= np.linspace(0.0, 1.0, post - i1, dtype=np.float32)
    return mask


def measure_loudness(path: str) -> dict:
    res = subprocess.run(
        [FFMPEG, "-hide_banner", "-nostats", "-i", path,
         "-af", f"loudnorm=I={TARGET_LUFS}:TP={CEILING_DBTP}:LRA=11:print_format=json",
         "-f", "null", "-"],
        capture_output=True, text=True,
    )
    txt = res.stderr
    m = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", txt, flags=re.S)
    if not m:
        raise RuntimeError("No se pudo leer loudnorm:\n" + txt[-1500:])
    data = json.loads(m[-1])
    return {
        "input_i": float(data["input_i"]),
        "input_tp": float(data["input_tp"]),
        "input_lra": float(data["input_lra"]),
        "input_thresh": float(data["input_thresh"]),
    }


def main() -> None:
    print("== Hawking audio ==")
    refresh = os.environ.get("HAWKING_REFRESH_TTS", "") == "1"
    print(
        f"  bloques: {BLOCK_FRAMES} f = {[round(d, 3) for d in BLOCK_DUR]} s | "
        f"total {TOTAL:.3f} s ({sum(BLOCK_FRAMES)} f)"
    )

    # 1) TTS crudo (con caché) + recorte de voz
    print("[1/6] Edge TTS", VOICE, RATE)
    tts_paths = asyncio.run(synth_tts(refresh=refresh))
    raw_durations = [probe_duration(p) for p in tts_paths]

    trimmed_clips: list[np.ndarray] = []
    voice_paths: list[str] = []
    trim_infos: list[dict] = []
    for i, p in enumerate(tts_paths):
        raw = decode_to_stereo_f32(p).astype(np.float32)
        sil = detect_silences(p, noise_db=-32, min_dur=0.10)
        tr, info = trim_voice(raw, i, sil)
        out_mp3 = os.path.join(OUT_DIR, f"voice_b{i+1}.mp3")
        encode_mp3(tr, out_mp3)
        trimmed_clips.append(tr)
        voice_paths.append(out_mp3)
        info["raw_mp3_duration_s"] = round(raw_durations[i], 3)
        info["raw_decoded_duration_s"] = round(len(raw) / SR, 3)
        trim_infos.append(info)

    mp3_durations = [probe_duration(p) for p in voice_paths]
    for i in range(3):
        block_s = BLOCK_DUR[i]
        margin_s = block_s - mp3_durations[i]
        trim_infos[i]["voice_mp3_duration_s"] = round(mp3_durations[i], 3)
        trim_infos[i]["margin_after_voice_s"] = round(margin_s, 3)
        trim_infos[i]["margin_after_voice_frames"] = round(margin_s * FPS, 1)
        print(
            f"  voice_b{i+1}.mp3: {mp3_durations[i]:.3f}s (recortada de {raw_durations[i]:.3f}s) | "
            f"bloque {BLOCK_FRAMES[i]} f = {block_s:.3f}s | margen {margin_s:.3f}s ({margin_s*FPS:.1f} f)"
        )
        if margin_s < 0.20 or margin_s > 0.60:
            print(f"  AVISO: margen del bloque {i+1} fuera de rango (0.20–0.60 s); ajusta BLOCK_FRAMES/duraciones")

    # 2) Voz en la línea de tiempo total (PCM recortado exacto)
    voice = np.zeros((N, 2), dtype=np.float64)
    for i, clip0 in enumerate(trimmed_clips):
        clip = clip0.astype(np.float64)
        active = clip[np.abs(clip).max(axis=1) > 0.01]
        r_active = np.sqrt(np.mean(active ** 2)) if active.size else 1e-6
        clip = clip * (10.0 ** (-17.0 / 20.0) / r_active)
        pk = np.max(np.abs(clip))
        if pk > 0.95:
            clip *= 0.95 / pk
        i0 = int(round(BLOCK_OFFSETS[i] * SR))
        i1 = i0 + len(clip)
        if i1 > N:
            raise RuntimeError(f"La voz del bloque {i+1} se sale del master ({(i1 - N) / SR:.3f}s)")
        voice[i0:i1] += clip

    # 3) Capas
    print("[2/6] Sintetizando capas (ambiente, música, foley)")
    t = np.arange(N) / SR
    ambient = normalize_rms(build_ambient(t), -37.0)

    music_raw, _pulse = build_music(t)
    music_raw = normalize_rms(music_raw, -27.0)
    act = voice_activity_envelope(voice.astype(np.float32))
    duck_gain = 1.0 - (1.0 - 10.0 ** (-10.0 / 20.0)) * act  # -10 dB bajo la voz
    music = music_raw * duck_gain[:, None]

    foley = build_foley()
    pk = np.max(np.abs(foley))
    if pk > 0:
        foley = foley * (10.0 ** (-13.0 / 20.0) / pk)

    # 4) Silencios reales en TODAS las capas + mezcla
    silences = locate_real_silences(voice)
    if len(silences) < 2:
        print(f"  AVISO: solo se localizaron {len(silences)} silencios reales; se recomienda revisar la voz")
    mask = make_silence_mask(silences)
    voice_m = voice * mask[:, None]
    ambient_m = ambient * mask[:, None]
    music_m = music * mask[:, None]
    foley_m = foley * mask[:, None]

    premix = voice_m + ambient_m + music_m + foley_m
    fi = int(0.015 * SR)
    premix[:fi] *= np.linspace(0, 1, fi)[:, None]
    fo0 = int(round((TOTAL - FADE_OUT) * SR))
    premix[fo0:] *= (np.linspace(1, 0, N - fo0) ** 1.2)[:, None]

    premaster_path = os.path.join(OUT_DIR, "_premaster.wav")
    write_wav(premaster_path, premix)

    print("[3/6] Midiendo sonoridad (loudnorm)...")
    meas = measure_loudness(premaster_path)
    gain_db = TARGET_LUFS - meas["input_i"]
    print(
        f"  premaster: I={meas['input_i']:.2f} LUFS, TP={meas['input_tp']:.2f} dBTP "
        f"-> ganancia {gain_db:+.2f} dB"
    )

    # 5) Master con limitador suave si el pico verdadero excede el techo
    ceiling = 10.0 ** (CEILING_DBTP / 20.0)
    out = premix * (10.0 ** (gain_db / 20.0))
    for _it in range(3):
        tp_est = meas["input_tp"] + gain_db
        peak = np.max(np.abs(out))
        if tp_est <= CEILING_DBTP + 0.05 and peak <= ceiling:
            break
        thr = ceiling * 0.72
        over = np.abs(out) > thr
        out = np.where(
            over,
            np.sign(out) * (thr + (ceiling - thr) * np.tanh((np.abs(out) - thr) / (ceiling - thr))),
            out,
        )
        write_wav(premaster_path, out)
        meas2 = measure_loudness(premaster_path)
        gain_db += TARGET_LUFS - meas2["input_i"]
        out = out * (10.0 ** ((TARGET_LUFS - meas2["input_i"]) / 20.0))
        meas = meas2

    master_path = os.path.join(OUT_DIR, "hawking_mix_master.wav")
    write_wav(master_path, out)
    final_meas = measure_loudness(master_path)
    master_dur = probe_duration(master_path)
    print(
        f"[4/6] Master: {final_meas['input_i']:.2f} LUFS, "
        f"TP {final_meas['input_tp']:.2f} dBTP, {master_dur:.3f}s"
    )

    # 6) Stems pre-master (con la misma máscara de silencios)
    write_wav(os.path.join(OUT_DIR, "stem_voice.wav"), voice_m)
    write_wav(os.path.join(OUT_DIR, "stem_ambient.wav"), ambient_m)
    write_wav(os.path.join(OUT_DIR, "stem_music_ducked.wav"), music_m)
    write_wav(os.path.join(OUT_DIR, "stem_foley.wav"), foley_m)

    # Verificación de silencios reales sobre el master
    silence_check = []
    for sil in silences:
        i0 = int(round(sil["start_s"] * SR))
        i1 = int(round(sil["end_s"] * SR))
        pk_window = float(np.max(np.abs(out[i0:i1]))) if i1 > i0 else 0.0
        silence_check.append({
            "block": sil["block"],
            "local_start_s": sil["local_start_s"],
            "local_end_s": sil["local_end_s"],
            "start_s": round(sil["start_s"], 4),
            "end_s": round(sil["end_s"], 4),
            "peak": round(pk_window, 8),
        })

    report = {
        "version": "v1",
        "voice": {
            "engine": "edge-tts",
            "voice": VOICE,
            "rate": RATE,
            "tail_keep_s": TAIL_KEEP,
            "leading_keep_s": LEADING_KEEP,
            "compress_internal": COMPRESS_INTERNAL,
            "pause_max_s": PAUSE_MAX,
            "pause_target_s": PAUSE_TARGET,
            "raw_cache": "tts_b1..3.mp3",
        },
        "blocks": [
            {
                "block": i + 1,
                "frames": BLOCK_FRAMES[i],
                "video_duration_s": round(BLOCK_DUR[i], 3),
                "offset_s": round(BLOCK_OFFSETS[i], 3),
                "raw_tts_duration_s": round(raw_durations[i], 3),
                "voice_trimmed_pcm_duration_s": trim_infos[i]["trimmed_duration_s"],
                "voice_mp3_duration_s": round(mp3_durations[i], 3),
                "margin_after_voice_s": trim_infos[i]["margin_after_voice_s"],
                "margin_after_voice_frames": trim_infos[i]["margin_after_voice_frames"],
                "trim": trim_infos[i],
                "text": TEXTS[i],
            }
            for i in range(3)
        ],
        "total_frames": sum(BLOCK_FRAMES),
        "total_duration_s": round(TOTAL, 4),
        "master": {
            "path": master_path,
            "sample_rate": SR,
            "duration_s": round(master_dur, 3),
            "integrated_lufs": final_meas["input_i"],
            "true_peak_dbtp": final_meas["input_tp"],
            "lra": final_meas["input_lra"],
        },
        "layers": {
            "ambient": "drone espacial grave (sub 55 Hz + zumbido de laboratorio + viento filtrado + shimmer), -37 dBFS RMS pre-master",
            "music": "pad Dm-Bb-Gm-A + bajo; ducking -10 dB bajo la voz; pulso electrónico tenue en Bloques 2 y 3",
            "foley": "impactos, whooshes, campanillas de pares de partículas, pulsos ámbar y chispas de disolución; pico -13 dBFS pre-master",
        },
        "real_silences": silence_check,
        "ducking_db": -10.0,
        "fade_out_s": round(FADE_OUT, 4),
    }
    with open(os.path.join(OUT_DIR, "hawking_report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    os.remove(premaster_path)
    print("[5/6] Reporte:", os.path.join(OUT_DIR, "hawking_report.json"))
    print("[6/6] Silencios reales:", [(s["start_s"], s["end_s"], s["peak"]) for s in silence_check])


if __name__ == "__main__":
    main()
