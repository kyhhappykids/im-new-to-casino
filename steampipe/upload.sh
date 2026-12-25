#!/usr/bin/env bash
# Uploads both depots (Windows + Linux/SteamOS) to Steam. Run on Linux or in WSL, so the Linux
# executable keeps its +x bit. steamcmd asks for your password and Steam Guard code itself.
#   ./steampipe/upload.sh <steam_login>
set -euo pipefail
cd "$(dirname "$0")"
[ -n "${1:-}" ] || { echo "usage: $0 <steam_login>"; exit 1; }
[ -x ../dist/steam/ImNewToCasino-linux-x64/ImNewToCasino ] || { echo "Build first: npm run release:all"; exit 1; }
STEAMCMD=${STEAMCMD:-steamcmd}
"$STEAMCMD" +login "$1" +run_app_build "$(pwd)/app_build_5970560.vdf" +quit
echo "Done. The build is in Steamworks > SteamPipe > Builds (not live until you set a branch)."
