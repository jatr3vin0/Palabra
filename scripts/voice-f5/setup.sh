#!/usr/bin/env bash
# Creates .venv-f5 (once) with everything the F5 voice pipeline needs. Safe to re-run.
set -e
cd "$(dirname "$0")/../.."
if [ ! -x .venv-f5/bin/python ]; then
  if command -v uv >/dev/null; then uv venv --python 3.11 .venv-f5; else python3 -m venv .venv-f5; fi
fi
if command -v uv >/dev/null; then uv pip install --python .venv-f5/bin/python torch torchaudio soundfile f5-tts transformers "setuptools<81"
else .venv-f5/bin/pip install -q torch torchaudio soundfile f5-tts transformers "setuptools<81"; fi
command -v ffmpeg >/dev/null || { echo "ffmpeg is required"; exit 1; }
echo "F5 environment ready: .venv-f5"
