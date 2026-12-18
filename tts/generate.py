#!/usr/bin/env python3
"""Generate one-click demo narration audio + transcript.

Ported from mailAutopilotForFS tts/generate.py: reads the caption text from
src/demo/captions.json and, for every caption key, writes

  public/tts/en/<key>.mp3   narration audio, served by the app at /tts/en/<key>.mp3
  public/tts/manifest.json  caption hash per clip (stale-clip guard in narration.ts)
  tts/transcript.en.md      ordered caption list with clip durations

Audio is synthesised offline by Kokoro (Apache-2.0) through kokoro-onnx (MIT)
— no cloud calls. Setup: bash scripts/setup-local-tts.sh (or point
INTAKEME_TTS_PYTHON / INTAKEME_TTS_MODELS at an existing local TTS env, e.g.
the sibling mailAutopilotForFS project).

Usage:
  bash tts/generate.sh [--force] [--transcript-only]
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HERE = Path(__file__).resolve().parent
CAPTIONS_FILE = ROOT / "src" / "demo" / "captions.json"
VOICE_CALL_CLIPS_FILE = ROOT / "src" / "demo" / "voiceCallClips.json"
AUDIO_DIR = ROOT / "public" / "tts"
MANIFEST = AUDIO_DIR / "manifest.json"
TRANSCRIPT = HERE / "transcript.en.md"
LANG = "en"
CALL_LANG_KEY = "call-en"
VOICE_NAME = "af_heart"
VOICE_SPEED = 0.95
# Voice-call dialogue: the assistant and the patient use distinct voices.
CALL_VOICES = {"ai": "am_michael", "patient": "af_heart"}
CALL_SPEED = {"ai": 0.96, "patient": 1.02}


def fnv1a(text: str) -> str:
    """32-bit FNV-1a over UTF-16-LE bytes — must match the JS copy in
    src/demo/narration.ts, which is what lets the app tell that a caption was
    edited after its audio was generated."""
    h = 0x811C9DC5
    for unit in text.encode("utf-16-le"):
        h ^= unit
        h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, "x")


def load_captions() -> dict[str, str]:
    data = json.loads(CAPTIONS_FILE.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or not data:
        sys.exit("src/demo/captions.json has no captions")
    return data


def read_manifest() -> dict:
    if not MANIFEST.exists():
        return {}
    try:
        return json.loads(MANIFEST.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}


def mp3_duration(path: Path):
    if shutil.which("afinfo"):
        out = subprocess.run(["afinfo", str(path)], capture_output=True, text=True).stdout
        m = re.search(r"estimated duration:\s*([\d.]+)", out)
        if m:
            return float(m.group(1))
    if shutil.which("ffprobe"):
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
            capture_output=True,
            text=True,
        ).stdout
        m = re.search(r"([\d.]+)", out)
        if m:
            return float(m.group(1))
    return None


_kokoro = None
FORCE = False


def kokoro(models_dir: Path):
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro

        _kokoro = Kokoro(str(models_dir / "kokoro-v1.0.onnx"), str(models_dir / "voices-v1.0.bin"))
    return _kokoro


def synth(
    text: str,
    path: Path,
    models_dir: Path,
    voice: str = VOICE_NAME,
    speed: float = VOICE_SPEED,
) -> None:
    import soundfile as sf

    samples, sr = kokoro(models_dir).create(text, voice=voice, speed=speed, lang="en-us")
    # Intermediate wav lives in the OS temp dir (never inside public/), so the
    # build never has to delete files from the workspace.
    wav = Path(tempfile.gettempdir()) / f"intakeme-tts-{path.stem}.wav"
    sf.write(str(wav), samples, sr)
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg not found — it writes the mp3 narration")
    subprocess.run(
        [
            ffmpeg, "-y", "-loglevel", "error", "-i", str(wav),
            "-codec:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(path),
        ],
        check=True,
    )


def load_voice_call_clips() -> dict[str, dict[str, str]]:
    if not VOICE_CALL_CLIPS_FILE.exists():
        return {}
    data = json.loads(VOICE_CALL_CLIPS_FILE.read_text(encoding="utf-8"))
    return data if isinstance(data, dict) else {}


def generate_voice_call_clips(manifest: dict, models_dir: Path, failures: list[str]) -> None:
    """Synthesise the voice-call dialogue (AI prompt + patient answer per step).

    Output: public/tts/call/en/<step>.ai.mp3 and <step>.patient.mp3, hashed in
    manifest.json under "call-en" so src/voice.ts can skip stale clips.
    """
    clips = load_voice_call_clips()
    if not clips:
        return
    call_dir = AUDIO_DIR / "call" / "en"
    call_dir.mkdir(parents=True, exist_ok=True)
    existing = manifest.get(CALL_LANG_KEY, {})
    expected: dict[str, str] = {}
    for step, roles in clips.items():
        for role in ("ai", "patient"):
            text = roles.get(role)
            if not isinstance(text, str) or not text:
                continue
            key = f"{step}.{role}"
            digest = fnv1a(text)
            expected[key] = digest
            path = call_dir / f"{key}.mp3"
            if path.exists() and path.stat().st_size > 0 and existing.get(key) == digest and not FORCE:
                continue
            try:
                synth(
                    text,
                    path,
                    models_dir,
                    voice=CALL_VOICES.get(role, VOICE_NAME),
                    speed=CALL_SPEED.get(role, VOICE_SPEED),
                )
                if not (path.exists() and path.stat().st_size > 0):
                    raise RuntimeError("empty output file")
                existing[key] = digest
                print(f"[call] ok   call/en/{key}.mp3")
            except Exception as exc:  # noqa: BLE001
                failures.append(f"call/en/{key}: {exc}")
                print(f"[call] FAIL call/en/{key}: {exc}", file=sys.stderr)
    manifest[CALL_LANG_KEY] = {k: v for k, v in existing.items() if k in expected}


def write_transcript(captions: dict[str, str]) -> None:
    lines = [
        "# One-click demo narration transcript (English)",
        "",
        "Generated by `npm run tts` from `src/demo/captions.json`; voice Kokoro "
        f"`{VOICE_NAME}` (offline). Audio at `public/tts/en/<key>.mp3`.",
        "",
    ]
    for key, text in captions.items():
        path = AUDIO_DIR / LANG / f"{key}.mp3"
        dur = mp3_duration(path) if path.exists() else None
        dur_s = f"{dur:.1f}s" if dur else "missing"
        lines += [f"## {key} · audio {dur_s}", "", text, ""]
    TRANSCRIPT.write_text("\n".join(lines), encoding="utf-8")
    print(f"wrote {TRANSCRIPT.relative_to(ROOT)}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true", help="regenerate existing audio")
    ap.add_argument("--transcript-only", action="store_true", help="skip TTS")
    ap.add_argument("--models-dir", default=str(HERE / ".local" / "models"))
    args = ap.parse_args()
    global FORCE
    FORCE = bool(args.force)
    models_dir = Path(args.models_dir).resolve()

    captions = load_captions()
    manifest = read_manifest()
    lang_dir = AUDIO_DIR / LANG
    lang_dir.mkdir(parents=True, exist_ok=True)

    failures = []
    if not args.transcript_only:
        if not (models_dir / "kokoro-v1.0.onnx").exists() or not (models_dir / "voices-v1.0.bin").exists():
            sys.exit(f"Kokoro models not found in {models_dir} (run scripts/setup-local-tts.sh)")
        for i, (key, text) in enumerate(captions.items(), 1):
            path = lang_dir / f"{key}.mp3"
            digest = fnv1a(text)
            if path.exists() and path.stat().st_size > 0 and not args.force:
                recorded = manifest.get(LANG, {}).get(key)
                if recorded is None:
                    # Legacy clip with no manifest entry: leave the hash unknown
                    # so the app plays it unchecked instead of trusting it.
                    continue
                if recorded == digest:
                    continue
                # Caption changed since this clip was made → re-synthesise it.
                print(f"[{i}/{len(captions)}] update {LANG}/{key}.mp3 (caption changed)")
            try:
                synth(text, path, models_dir)
                if not (path.exists() and path.stat().st_size > 0):
                    raise RuntimeError("empty output file")
                manifest.setdefault(LANG, {})[key] = digest
                print(f"[{i}/{len(captions)}] ok   {LANG}/{key}.mp3")
            except Exception as exc:  # noqa: BLE001
                failures.append(f"{LANG}/{key}: {exc}")
                print(f"[{i}/{len(captions)}] FAIL {LANG}/{key}: {exc}", file=sys.stderr)

        # Keep only keys that still exist in captions.json.
        manifest[LANG] = {k: v for k, v in manifest.get(LANG, {}).items() if k in captions}
        generate_voice_call_clips(manifest, models_dir, failures)
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")

    write_transcript(captions)
    if failures:
        print(f"\n{len(failures)} audio generation failure(s)", file=sys.stderr)
        sys.exit(1)
    print(f"done · {len(captions)} captions · voice Kokoro {VOICE_NAME}")


if __name__ == "__main__":
    main()
