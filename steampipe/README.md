# Uploading builds to Steam (SteamPipe)

App 5970560 · depots 5970561 (Windows, 64-bit) and 5970562 (Linux + SteamOS, 64-bit).
Launch options, install folder `ImNewToCasino`, Steam Linux Runtime 3.0 (sniper) and Steam Cloud are already set and published in Steamworks.

1. Build: `npm ci && npm run release:all` → `dist/steam/ImNewToCasino-win32-x64/` and `dist/steam/ImNewToCasino-linux-x64/`.
2. Install steamcmd (https://developer.valvesoftware.com/wiki/SteamCMD).
3. Upload:
   - Both depots (recommended, from Linux or WSL): `./steampipe/upload.sh <steam_login>`
   - Windows depot only (from Windows): `steampipe\upload_windows.bat <steam_login>`
   steamcmd asks for the password and the Steam Guard code itself; nothing is stored in these files.
4. In Steamworks › SteamPipe › Builds, set the new build live on a branch (default for review, or a beta branch for testing).
5. Test on Steam (and on a Steam Deck, which uses the Linux depot), then submit the build for review.

Why Linux/WSL: a Linux depot uploaded from Windows loses the executable bit on `ImNewToCasino` and won't start.
`SetLive` is empty on purpose, so an upload never changes what players get until you choose.
