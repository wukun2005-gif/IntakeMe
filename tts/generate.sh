#!/usr/bin/env bash
# Generate the one-click demo narration clips + transcript.
# Reuses the local offline Kokoro env (same stack as the mailAutopilotForFS
# demo narration): tts/.local/{venv,models} when present, otherwise a sibling
# project's tts/.local (override with INTAKEME_TTS_PYTHON / INTAKEME_TTS_MODELS).
# Usage: bash tts/generate.sh [--force] [--transcript-only]
set -euo pipefail
cd "$(dirname "$0")/.."

LOCAL="tts/.local"
SIBLING="../mailAutopilotForFS/tts/.local"

if [ -n "${INTAKEME_TTS_PYTHON:-}" ]; then
  PY="$INTAKEME_TTS_PYTHON"
elif [ -x "$LOCAL/venv/bin/python" ]; then
  PY="$LOCAL/venv/bin/python"
elif [ -x "$SIBLING/venv/bin/python" ]; then
  PY="$SIBLING/venv/bin/python"
else
  echo "local TTS env not found — run: bash scripts/setup-local-tts.sh" >&2
  exit 1
fi

if [ -n "${INTAKEME_TTS_MODELS:-}" ]; then
  MODELS="$INTAKEME_TTS_MODELS"
elif [ -d "$LOCAL/models" ]; then
  MODELS="$LOCAL/models"
else
  MODELS="$SIBLING/models"
fi

exec "$PY" -u tts/generate.py --models-dir "$MODELS" "$@"
