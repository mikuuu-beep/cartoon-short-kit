#!/usr/bin/env python3
"""
build_somerton_audio.py — Edge TTS + ffprobe pipeline for the Somerton documentary.

What it does
------------
1. Reads the narration script from  src/somerton/script.json  (single source of truth, shared with story.ts).
2. Generates one MP3 per segment in  public/somerton/audio/seg_XX.mp3  with edge-tts.
3. Measures every MP3 with ffprobe (falls back to bundled ffmpeg / pure-python MP3 frame parser if ffprobe is absent).
4. Applies the dramatic silences (silenceBeforeSec / silenceAfterSec) and writes exact 30 fps frame timings to
   src/somerton/timings.json.  story.ts imports that file, so the Remotion timeline updates without touching TS code.
5. Estimate mode (--estimate): no TTS, durations estimated at ~138 wpm so stills can be rendered immediately.

Usage
-----
    python scripts/build_somerton_audio.py                  # generate all segments (TTS) + timings.json
    python scripts/build_somerton_audio.py --estimate       # fallback timings (~138 wpm), no audio generated
    python scripts/build_somerton_audio.py --reuse          # measure existing MP3s, do not call TTS
    python scripts/build_somerton_audio.py --only seg_01,seg_02 --force

Environment variables
---------------------
    SOMERTON_VOICE   default es-ES-AlvaroNeural   (e.g. es-MX-JorgeNeural)
    SOMERTON_RATE    default +35%                 (use -8% for a slower, more paused read)
    SOMERTON_PITCH   default -4Hz
    SOMERTON_WPM     default 138                  (estimate mode only)
    FFPROBE / FFMPEG optional explicit binary paths
    SOMERTON_AUDIO_DIR optional output folder (default public/somerton/audio)

Note on rate: the script has 1,699 words. Measured with Edge TTS, rate=-8% speaks at ~123-127 wpm, i.e. ~14 min
with silences. The 9:20-10:00 target therefore uses +35% by default; override with SOMERTON_RATE=-8% if a slower
read matters more than the total duration. The final duration is always computed from the real measured MP3s.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT_JSON = ROOT / "src" / "somerton" / "script.json"
TIMINGS_JSON = ROOT / "src" / "somerton" / "timings.json"
PUBLIC_DIR = ROOT / "public"
DEFAULT_AUDIO_DIR = PUBLIC_DIR / "somerton" / "audio"
AMBIENCE_DIR = PUBLIC_DIR / "somerton" / "ambience"

DEFAULT_VOICE = "es-ES-AlvaroNeural"
DEFAULT_RATE = "+35%"
DEFAULT_PITCH = "-4Hz"
DEFAULT_EST_WPM = 138.0
TARGET_MIN_SEC = 9 * 60 + 20      # 9:20
TARGET_MAX_SEC = 10 * 60          # 10:00

WORD_RE = re.compile(r"[\wÁÉÍÓÚÜÑáéíóúüñ]+", re.UNICODE)
AUDIO_EXTS = (".mp3", ".wav", ".ogg", ".m4a")

try:  # Windows consoles may default to cp1252
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass


# ---------------------------------------------------------------------------------------------------- helpers
def words_in(text: str) -> int:
    return len(WORD_RE.findall(text))


def estimate_duration_sec(text: str, wpm: float) -> float:
    """Fallback estimate: words / wpm, identical to estimateDurationSec() in story.ts."""
    return words_in(text) / wpm * 60.0


def fmt_mmss(sec: float) -> str:
    m = int(sec // 60)
    s = sec - m * 60
    return f"{m}:{s:05.2f}"


def rel_posix(path: Path, base: Path) -> str:
    return path.resolve().relative_to(base.resolve()).as_posix()


def find_binary(name: str) -> str | None:
    """Locate ffprobe/ffmpeg: explicit env var -> PATH -> Remotion's bundled compositor binaries -> imageio-ffmpeg."""
    env_key = name.upper()
    explicit = os.environ.get(env_key)
    if explicit and Path(explicit).exists():
        return explicit
    on_path = shutil.which(name)
    if on_path:
        return on_path
    patterns = [
        ROOT / "node_modules" / "@remotion" / f"compositor-*" / f"{name}.exe",
        ROOT / "node_modules" / "@remotion" / f"compositor-*" / name,
    ]
    for pat in patterns:
        for cand in ROOT.glob(str(pat.relative_to(ROOT))):
            if cand.exists():
                return str(cand)
    try:  # optional: imageio-ffmpeg ships an ffmpeg binary inside site-packages
        if name == "ffmpeg":
            import imageio_ffmpeg  # type: ignore

            return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    return None


def mp3_duration_pure_python(path: Path) -> float:
    """Last-resort duration for MPEG audio files (parses frame headers; no external tools)."""
    data = path.read_bytes()
    i = 0
    if data[:3] == b"ID3":
        size = ((data[6] & 0x7F) << 21) | ((data[7] & 0x7F) << 14) | ((data[8] & 0x7F) << 7) | (data[9] & 0x7F)
        i = 10 + size
    bitrate_v1_l3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
    bitrate_v2_l3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
    sr_table = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}
    total = 0.0
    n = len(data)
    while i + 4 <= n:
        if data[i] != 0xFF or (data[i + 1] & 0xE0) != 0xE0:
            i += 1
            continue
        b1, b2, b3 = data[i + 1], data[i + 2], data[i + 3]
        ver = (b1 >> 3) & 0x03
        layer = (b1 >> 1) & 0x03
        br_idx = (b2 >> 4) & 0x0F
        sr_idx = (b2 >> 2) & 0x03
        pad = (b2 >> 1) & 0x01
        if ver == 1 or layer != 1 or br_idx in (0, 15) or sr_idx == 3:
            i += 1
            continue
        bitrate = (bitrate_v1_l3 if ver == 3 else bitrate_v2_l3)[br_idx] * 1000
        samplerate = sr_table[ver][sr_idx]
        if ver == 3:
            samples = 1152
            frame_len = (144 * bitrate) // samplerate + pad
        else:
            samples = 576
            frame_len = (72 * bitrate) // samplerate + pad
        if frame_len <= 4:
            i += 1
            continue
        total += samples / samplerate
        i += frame_len
    return total


def measure_duration(path: Path, ffprobe: str | None, ffmpeg: str | None) -> tuple[float, str]:
    """Exact duration in seconds: ffprobe -> ffmpeg -> pure-python MP3 parser."""
    if ffprobe:
        try:
            res = subprocess.run(
                [ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
                capture_output=True, text=True, timeout=60,
            )
            val = res.stdout.strip().splitlines()[-1].strip() if res.stdout.strip() else ""
            if res.returncode == 0 and val and val != "N/A":
                dur = float(val)
                if dur > 0:
                    return dur, "ffprobe"
        except Exception:
            pass
    if ffmpeg:
        try:
            res = subprocess.run([ffmpeg, "-hide_banner", "-i", str(path)], capture_output=True, text=True, timeout=60)
            m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", res.stderr or "")
            if m:
                dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
                if dur > 0:
                    return dur, "ffmpeg"
        except Exception:
            pass
    dur = mp3_duration_pure_python(path)
    if dur > 0:
        return dur, "mp3-parser"
    raise RuntimeError(f"No se pudo medir la duración de {path}")


async def synth_one(text: str, out_path: Path, voice: str, rate: str, pitch: str, retries: int = 4) -> None:
    """Synthesize one segment with edge-tts, with retries; writes atomically."""
    try:
        import edge_tts  # type: ignore
    except ImportError as exc:  # pragma: no cover
        raise SystemExit(
            "Falta el paquete Python 'edge-tts'. Instálalo con:  pip install edge-tts\n"
            "Mientras tanto puedes previsualizar con:  python scripts/build_somerton_audio.py --estimate"
        ) from exc

    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        tmp = out_path.with_suffix(".part.mp3")
        try:
            comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
            await comm.save(str(tmp))
            if tmp.stat().st_size < 1500:
                raise RuntimeError("archivo de audio demasiado pequeño")
            tmp.replace(out_path)
            return
        except Exception as exc:  # network hiccups / throttling
            last_err = exc
            try:
                tmp.unlink(missing_ok=True)
            except Exception:
                pass
            if attempt < retries:
                await asyncio.sleep(1.5 * attempt + 0.5)
    raise RuntimeError(f"edge-tts falló para {out_path.name}: {last_err}")


# ---------------------------------------------------------------------------------------------------- timeline
def round_frames(sec: float, fps: int) -> int:
    return int(round(sec * fps))


def build_timings(script: dict, measured: dict[str, dict], meta: dict) -> dict:
    """
    Single timeline algorithm (mirrored in story.ts as a fallback):
      slot[seg]    = [startFrame, startFrame + durationInFrames)
      voiceStart   = startFrame + round(silenceBefore * fps)
      audioFrames  = round(audioDurationSec * fps)
      duration     = round(silenceBefore*fps) + audioFrames + round(silenceAfter*fps)
    Segments are contiguous, so chapters are contiguous and the total is their exact sum.
    """
    fps = int(script.get("fps", 30))
    out_segments: dict[str, dict] = {}
    cursor = 0
    for seg in script["segments"]:
        sid = seg["id"]
        m = measured.get(sid)
        pre = round_frames(float(seg.get("silenceBeforeSec", 0)), fps)
        post = round_frames(float(seg.get("silenceAfterSec", 0)), fps)
        audio_sec = float(m["durationSec"]) if m and m.get("durationSec") is not None else None
        audio_frames = round_frames(audio_sec, fps) if audio_sec is not None else 0
        start = cursor
        voice_start = start + pre
        duration = pre + audio_frames + post
        cursor = start + duration
        out_segments[sid] = {
            "id": sid,
            "chapter": seg["chapter"],
            "audioFile": (m or {}).get("audioFile"),
            "audioDurationSec": round(audio_sec, 4) if audio_sec is not None else None,
            "audioFrames": audio_frames,
            "measured": bool(m and m.get("audioAvailable")),
            "estimated": bool(m and not m.get("audioAvailable")),
            "silenceBeforeSec": float(seg.get("silenceBeforeSec", 0)),
            "silenceAfterSec": float(seg.get("silenceAfterSec", 0)),
            "startFrame": start,
            "voiceStartFrame": voice_start,
            "durationInFrames": duration,
            "startSec": round(start / fps, 4),
            "endSec": round((start + duration) / fps, 4),
        }

    out_chapters: dict[str, dict] = {}
    for ch in script["chapters"]:
        cid = ch["id"]
        segs = [out_segments[s["id"]] for s in script["segments"] if s["chapter"] == cid]
        if not segs:
            continue
        start = segs[0]["startFrame"]
        end = segs[-1]["startFrame"] + segs[-1]["durationInFrames"]
        out_chapters[cid] = {
            "id": cid,
            "number": ch["number"],
            "startFrame": start,
            "durationInFrames": end - start,
            "startSec": round(start / fps, 4),
            "endSec": round(end / fps, 4),
            "durationSec": round((end - start) / fps, 4),
            "segmentIds": [s["id"] for s in segs],
        }

    all_measured = all(out_segments[s["id"]]["measured"] for s in script["segments"])
    timings = {
        "version": 1,
        "generatedBy": "scripts/build_somerton_audio.py",
        "mode": meta.get("mode", "estimate"),
        "fps": fps,
        "voice": meta.get("voice"),
        "rate": meta.get("rate"),
        "pitch": meta.get("pitch"),
        "estimateWpm": meta.get("wpm", DEFAULT_EST_WPM),
        "measuredWith": meta.get("measuredWith"),
        "audioAvailable": bool(all_measured),
        "ambienceFile": meta.get("ambienceFile"),
        "totalFrames": cursor,
        "totalSec": round(cursor / fps, 4),
        "chapters": out_chapters,
        "segments": out_segments,
    }
    return timings


def find_ambience() -> str | None:
    """Optional ambience: only if a real asset already exists under public/somerton/ambience/."""
    if not AMBIENCE_DIR.is_dir():
        return None
    for p in sorted(AMBIENCE_DIR.iterdir()):
        if p.is_file() and p.suffix.lower() in AUDIO_EXTS:
            return rel_posix(p, PUBLIC_DIR)
    return None


def print_summary(timings: dict, script: dict) -> None:
    fps = timings["fps"]
    print("\nCapitulo   Inicio    Fin       Duracion   Objetivo   Segmentos")
    for ch in script["chapters"]:
        c = timings["chapters"].get(ch["id"])
        if not c:
            continue
        target = ch.get("targetEndSec", 0) - ch.get("targetStartSec", 0)
        print(
            f"{ch['id']:>8}  {fmt_mmss(c['startSec']):>8}  {fmt_mmss(c['endSec']):>8}  "
            f"{fmt_mmss(c['durationSec']):>8}   {target:>6.0f}s   {len(c['segmentIds'])}"
        )
    total = timings["totalSec"]
    print(f"\nTOTAL: {fmt_mmss(total)} ({total:.2f} s, {timings['totalFrames']} frames @ {fps} fps) | modo: {timings['mode']} | audio: {'SI' if timings['audioAvailable'] else 'NO (estimado)'}")
    if timings["audioAvailable"]:
        if total < TARGET_MIN_SEC:
            print(f"AVISO: la duración real ({fmt_mmss(total)}) queda por debajo del objetivo 9:20-10:00. Sube las pausas o baja el rate (p. ej. SOMERTON_RATE=+30%).")
        elif total > TARGET_MAX_SEC:
            print(f"AVISO: la duración real ({fmt_mmss(total)}) supera el objetivo 9:20-10:00. Sube el rate (p. ej. SOMERTON_RATE=+38%) o reduce pausas opcionales.")
        else:
            print("OK: duración real dentro del objetivo 9:20-10:00.")
    else:
        print("Modo estimado (~138 palabras/min): sirve para previsualizar; vuelve a ejecutar sin --estimate para generar los MP3 reales.")


# ---------------------------------------------------------------------------------------------------- main
def main() -> int:
    ap = argparse.ArgumentParser(description="Genera audio Edge TTS por segmento y timings.json para Somerton.")
    ap.add_argument("--estimate", action="store_true", help="No llama a edge-tts: duraciones estimadas (~138 wpm).")
    ap.add_argument("--reuse", action="store_true", help="No regenera MP3: mide los existentes (estima los que falten).")
    ap.add_argument("--force", action="store_true", help="Regenera todos los MP3 aunque existan.")
    ap.add_argument("--only", default="", help="Lista separada por comas de seg_XX a regenerar (los demás se miden/estiman).")
    ap.add_argument("--voice", default=os.environ.get("SOMERTON_VOICE", DEFAULT_VOICE))
    ap.add_argument("--rate", default=os.environ.get("SOMERTON_RATE", DEFAULT_RATE))
    ap.add_argument("--pitch", default=os.environ.get("SOMERTON_PITCH", DEFAULT_PITCH))
    ap.add_argument("--wpm", type=float, default=float(os.environ.get("SOMERTON_WPM", DEFAULT_EST_WPM)))
    ap.add_argument("--out-dir", default=os.environ.get("SOMERTON_AUDIO_DIR", str(DEFAULT_AUDIO_DIR)))
    ap.add_argument("--timings", default=str(TIMINGS_JSON))
    ap.add_argument("--script", default=str(SCRIPT_JSON))
    args = ap.parse_args()

    script_path = Path(args.script).resolve()
    script = json.loads(script_path.read_text(encoding="utf-8"))
    fps = int(script.get("fps", 30))
    out_dir = Path(args.out_dir).resolve()
    timings_path = Path(args.timings).resolve()
    ffprobe, ffmpeg = find_binary("ffprobe"), find_binary("ffmpeg")

    print(f"Guion: {script['title']} | {len(script['segments'])} segmentos | {sum(words_in(s['text']) for s in script['segments'])} palabras")
    print(f"ffprobe: {ffprobe or 'NO ENCONTRADO'} | ffmpeg: {ffmpeg or 'NO ENCONTRADO'}")
    print(f"Voz: {args.voice} | rate: {args.rate} | pitch: {args.pitch} | estimacion: {args.wpm:g} wpm")

    measured: dict[str, dict] = {}
    tools_used: set[str] = set()
    ambience = find_ambience()

    if args.estimate:
        for seg in script["segments"]:
            measured[seg["id"]] = {"durationSec": estimate_duration_sec(seg["text"], args.wpm), "audioAvailable": False, "audioFile": None}
        meta = {"mode": "estimate", "voice": args.voice, "rate": args.rate, "pitch": args.pitch, "wpm": args.wpm, "measuredWith": "estimate", "ambienceFile": ambience}
    else:
        out_dir.mkdir(parents=True, exist_ok=True)
        only = {s.strip() for s in args.only.split(",") if s.strip()}
        missing_edge = False
        try:
            import edge_tts  # noqa: F401  # type: ignore
        except ImportError:
            missing_edge = True

        async def run_tts() -> None:
            for idx, seg in enumerate(script["segments"], 1):
                sid = seg["id"]
                mp3 = out_dir / f"{sid}.mp3"
                want = (not args.reuse) and (args.force or sid in only or not mp3.exists())
                if only and sid not in only:
                    want = False
                if want:
                    if missing_edge:
                        raise SystemExit("Falta edge-tts (pip install edge-tts). Usa --estimate o --reuse, o instala el paquete.")
                    t0 = time.time()
                    await synth_one(seg["text"], mp3, args.voice, args.rate, args.pitch)
                    print(f"[{idx:02d}/{len(script['segments'])}] {sid}.mp3 generado en {time.time() - t0:.1f}s")

        asyncio.run(run_tts())

        for seg in script["segments"]:
            sid = seg["id"]
            mp3 = out_dir / f"{sid}.mp3"
            if mp3.exists() and mp3.stat().st_size > 1500:
                try:
                    dur, tool = measure_duration(mp3, ffprobe, ffmpeg)
                    tools_used.add(tool)
                    measured[sid] = {
                        "durationSec": dur,
                        "audioAvailable": True,
                        "audioFile": rel_posix(mp3, PUBLIC_DIR),
                    }
                    continue
                except Exception as exc:
                    print(f"AVISO: no se pudo medir {mp3.name}: {exc}", file=sys.stderr)
            measured[sid] = {"durationSec": estimate_duration_sec(seg["text"], args.wpm), "audioAvailable": False, "audioFile": None}

        mode = "edge-tts" if all(m["audioAvailable"] for m in measured.values()) else "mixed"
        meta = {"mode": mode, "voice": args.voice, "rate": args.rate, "pitch": args.pitch, "wpm": args.wpm, "measuredWith": ", ".join(sorted(tools_used)) or "estimate", "ambienceFile": ambience}

    timings = build_timings(script, measured, meta)
    timings_path.parent.mkdir(parents=True, exist_ok=True)
    timings_path.write_text(json.dumps(timings, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\ntimings.json escrito en {timings_path}")
    if ambience:
        print(f"Ambiente opcional detectado: public/{ambience}")
    else:
        print("Ambiente: no hay assets en public/somerton/ambience/ (no se inventa ninguna pista).")
    print_summary(timings, script)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
