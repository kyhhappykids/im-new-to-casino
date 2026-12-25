# Desktop build (Steam)

Electron shell taken from 「포커 처음인데요!」. `tools/release.mjs` builds it.

```
npm run release        # Windows x64  -> dist/steam/ImNewToCasino-win32-x64/
npm run release:all    # Windows + Linux x64
npm run desktop        # build dist/steam/stage and run it locally
```

- The page is served from `app://game/`. One 16:9 window (85 % of the screen on first run), size and
  fullscreen remembered in `window.json`. F11 or Alt+Enter toggles fullscreen. The title screen has
  Fullscreen and Quit (Quit needs a second click).
- Saves: one JSON file per key (`story.json`, `flags.json`, `settings.json`, `slot1.json` …) in
  `%APPDATA%\ImNewToCasino\save\` (Windows) or `~/.config/ImNewToCasino/save/` (Linux).
  Every save goes through `src/platform/storage.ts`, so the desktop app writes files and a browser uses localStorage.
- Steam Cloud (Auto-Cloud): root WinAppDataRoaming, subdirectory `ImNewToCasino/save`, pattern `*.json`,
  Cross-Platform; root override for Linux + SteamOS → LinuxXdgConfigHome.
- Linux runs with `--no-sandbox` (Steam Linux Runtime has no usable Chromium sandbox). Set Linux Runtime to
  Steam Linux Runtime 3.0 (sniper). `SteamDeck=1` opens fullscreen.
- Launch options: `ImNewToCasino.exe` (Windows), `ImNewToCasino` (Linux).
- Steam app 5970560, depots 5970561 (Windows) and 5970562 (Linux + SteamOS). Upload: `steampipe/README.md`.
- Not yet: Steamworks SDK (achievements, overlay).
