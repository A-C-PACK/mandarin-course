#!/usr/bin/env bash
# Keep the progress dashboard and a draft preview fresh, and serve both on localhost:
#   http://localhost:8820/status/   dashboard (web root = repo, so docs and images are linkable)
#   http://localhost:8823/          draft preview of every unit (preview/, rebuilt every 10 min)
# Start:  nohup tools/status_loop.sh > /dev/null 2>&1 &   (echo $! to note its PID)
# Stop:   kill <that PID>   (the trap stops both servers; never pkill -f a pattern)
# Ports differ from the Spanish course's 8810/8813 so both can run at once.
cd "$(dirname "$0")/.." || exit 1
export PATH="$HOME/tools/node/bin:$PATH"
python3 -m http.server 8820 --bind 127.0.0.1 >/dev/null 2>&1 &
SERVE_DIR=preview node tools/serve.mjs 8823 >/dev/null 2>&1 &
trap 'kill $(jobs -p) 2>/dev/null' EXIT
i=0
while true; do
  # OUT set: the draft build never rewrites audio/manifest.json
  if (( i % 10 == 0 )); then OUT=preview node build/build.mjs --draft >/dev/null 2>&1; fi
  python3 tools/status.py
  i=$((i + 1))
  sleep 60
done
