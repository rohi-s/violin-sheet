#!/usr/bin/env bash
# Build and deploy the app + sync hub to the always-on home server (orbit-hub).
# The server runs it as the systemd *user* service `violin-sheet` (lingering
# user, so it starts at boot); data lives in ~/ViolinSheet there.
# The SSH target comes from VIOLIN_DEPLOY_HOST or `deploy` in hub.config.json (not committed),
# e.g. { "remote": "http://192.168.1.50:5173", "key": "…", "deploy": "me@192.168.1.50" }.
set -euo pipefail
cd "$(dirname "$0")/.."
cfg() { node -e 'try { process.stdout.write(String(JSON.parse(require("fs").readFileSync("hub.config.json", "utf8"))[process.argv[1]] || "")) } catch {}' "$1"; }
HOST="${VIOLIN_DEPLOY_HOST:-$(cfg deploy)}"
[ -n "$HOST" ] || { echo "No deploy target: set VIOLIN_DEPLOY_HOST or \"deploy\" in hub.config.json" >&2; exit 1; }
npm run build
ssh "$HOST" 'mkdir -p ~/violin-sheet/server ~/violin-sheet/src/sheet/lib'
rsync -a --delete dist/ "$HOST:violin-sheet/dist/"
rsync -a server/hub.mjs server/serve.mjs "$HOST:violin-sheet/server/"
rsync -a src/sheet/lib/progressSync.js "$HOST:violin-sheet/src/sheet/lib/"
printf '{ "name": "violin-sheet-hub", "private": true, "type": "module" }\n' | ssh "$HOST" 'cat > ~/violin-sheet/package.json'
ssh "$HOST" 'systemctl --user restart violin-sheet && sleep 1.5 && systemctl --user is-active violin-sheet'
echo "Deployed: $(cfg remote || true)"
