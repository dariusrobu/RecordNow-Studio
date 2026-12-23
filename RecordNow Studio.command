#!/bin/zsh
set -eu
cd "${0:A:h}"
export OPENSCREEN_FFMPEG_PATH=/opt/homebrew/bin/ffmpeg
export RECORDNOW_MODELS="$PWD/.cache/stt-models"
export DO_NOT_TRACK=1
exec ./node_modules/electron/dist/Electron.app/Contents/MacOS/Electron .
