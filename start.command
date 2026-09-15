#!/bin/bash
# Double-click this file in Finder to start the SEO Content Intelligence tool.

cd "$(dirname "$0")" || exit 1

echo "═══════════════════════════════════════════"
echo "  SEO Content Intelligence"
echo "═══════════════════════════════════════════"
echo

if ! command -v node > /dev/null 2>&1; then
  echo "Node.js is not installed. Download it from https://nodejs.org (LTS version), then run this again."
  echo
  read -r -p "Press Enter to close…"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "First run — installing dependencies. This takes a minute…"
  npm install || { echo "Install failed."; read -r -p "Press Enter to close…"; exit 1; }
  echo
fi

# Free the port if a previous instance is still running.
if lsof -ti tcp:3000 > /dev/null 2>&1; then
  echo "Port 3000 is busy — stopping the previous instance…"
  lsof -ti tcp:3000 | xargs kill -9 2>/dev/null
  sleep 1
fi

echo "Starting the server…"
npm run dev &
SERVER_PID=$!

# Wait for the server to answer before opening the browser.
for _ in $(seq 1 40); do
  if curl -s -o /dev/null http://localhost:3000/api/health; then break; fi
  sleep 1
done

echo
echo "═══════════════════════════════════════════"
echo "  Open:  http://localhost:3000"
echo "  Stop:  press Ctrl+C, or just close this window"
echo "═══════════════════════════════════════════"
echo

open http://localhost:3000
wait $SERVER_PID
