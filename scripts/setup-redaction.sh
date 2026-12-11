#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m venv .venv-redaction
.venv-redaction/bin/python -m pip install -r scripts/redaction/requirements.txt
command -v ffmpeg >/dev/null
command -v ffprobe >/dev/null
