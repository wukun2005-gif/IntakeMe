#!/usr/bin/env bash
# One-time setup for the local, offline TTS stack used by `npm run tts`:
#   tts/.local/venv      python + kokoro-onnx (MIT)
#   tts/.local/models/   Kokoro-82M v1.0 model + voices (Apache-2.0)
# Same stack and voice as the mailAutopilotForFS demo narration.
# If you already have that project checked out next to this one, tts/generate.sh
# reuses ../mailAutopilotForFS/tts/.local and this step is not needed.
# Usage: bash scripts/setup-local-tts.sh
set -euo pipefail
cd "$(dirname "$0")/.."
LOCAL=tts/.local
VENV="$LOCAL/venv"
MODELS="$LOCAL/models"
mkdir -p "$MODELS"

if [ ! -x "$VENV/bin/python" ]; then
  if command -v uv >/dev/null 2>&1; then
    uv venv --python 3.11 "$VENV"
    uv pip install --python "$VENV/bin/python" "onnxruntime==1.19.2" "numpy==2.0.2" soundfile
    uv pip install --python "$VENV/bin/python" --no-deps kokoro-onnx==0.3.9
  elif command -v python3.11 >/dev/null 2>&1; then
    python3.11 -m venv "$VENV"
    "$VENV/bin/pip" install -q "onnxruntime==1.19.2" "numpy==2.0.2" soundfile
    "$VENV/bin/pip" install -q --no-deps kokoro-onnx==0.3.9
  else
    echo "need uv or python3.11 to build the local TTS venv" >&2
    exit 1
  fi
  # kokoro-onnx feeds the input named "tokens"; the published models call it
  # "input_ids", so the one line that builds the feed dict is rewritten here.
  sed -i '' 's/tokens=tokens, style=voice/input_ids=tokens, style=voice/' \
    "$VENV"/lib/python*/site-packages/kokoro_onnx/__init__.py 2>/dev/null || \
    sed -i 's/tokens=tokens, style=voice/input_ids=tokens, style=voice/' \
    "$VENV"/lib/python*/site-packages/kokoro_onnx/__init__.py
fi

fetch() { # <url> <dest>
  if [ ! -s "$2" ]; then
    echo "fetch $(basename "$2")"
    curl -fL --retry 3 --max-time 900 -o "$2" "$1"
  fi
}
KOKORO=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1
fetch "$KOKORO/kokoro-v1.0.onnx" "$MODELS/kokoro-v1.0.onnx"
fetch "$KOKORO/voices-v1.0.bin"  "$MODELS/voices-v1.0.bin"

echo "local TTS ready: Kokoro-82M (Apache-2.0), offline"
