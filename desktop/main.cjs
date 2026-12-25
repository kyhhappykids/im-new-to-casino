// Desktop shell for Steam: one window, the game served from an app:// origin, saves as files.
'use strict';
const { app, BrowserWindow, Menu, ipcMain, protocol, net, screen, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// A fixed save folder name, without the apostrophe and punctuation of the product name, so the
// Steam Cloud path is predictable: %APPDATA%/ImNewToCasino on Windows, ~/.config/ImNewToCasino on Linux.
app.setName('ImNewToCasino');
app.setPath('userData', path.join(app.getPath('appData'), 'ImNewToCasino'));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Steam Deck: Steam sets SteamDeck=1 for games it starts there (native Linux and Proton alike).
const STEAM_DECK = process.env.SteamDeck === '1';
// Linux under Steam runs inside the Steam Linux Runtime container, where Chromium's setuid/namespace sandbox
// is not available and the app would exit with "No usable sandbox". The game loads only its own local files
// (app://game, navigation to anything else is refused below), so the OS sandbox is switched off there.
if (process.platform === 'linux') app.commandLine.appendSwitch('no-sandbox');

const GAME_DIR = path.join(__dirname, 'game');
const SAVE_DIR = path.join(app.getPath('userData'), 'save');
const WINDOW_FILE = path.join(app.getPath('userData'), 'window.json');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

if (!app.requestSingleInstanceLock()) app.quit();

// ---- saves: one JSON file per key, written atomically ----
const KEY_OK = /^[A-Za-z0-9._-]{1,80}$/;
const cache = new Map();
const fileFor = (key) => path.join(SAVE_DIR, `${key}.json`);

ipcMain.on('store:get', (e, key) => {
  if (typeof key !== 'string' || !KEY_OK.test(key)) { e.returnValue = null; return; }
  if (!cache.has(key)) {
    try { cache.set(key, fs.readFileSync(fileFor(key), 'utf8')); } catch { cache.set(key, null); }
  }
  e.returnValue = cache.get(key);
});
ipcMain.on('store:set', (e, key, value) => {
  if (typeof key !== 'string' || !KEY_OK.test(key) || typeof value !== 'string' || value.length > 8_000_000) { e.returnValue = false; return; }
  try {
    fs.mkdirSync(SAVE_DIR, { recursive: true });
    const tmp = fileFor(key) + '.tmp';
    fs.writeFileSync(tmp, value, 'utf8');
    fs.renameSync(tmp, fileFor(key));
    cache.set(key, value);
    e.returnValue = true;
  } catch { e.returnValue = false; }
});
ipcMain.on('store:remove', (e, key) => {
  if (typeof key === 'string' && KEY_OK.test(key)) {
    try { fs.rmSync(fileFor(key), { force: true }); } catch { /* already gone */ }
    cache.set(key, null);
  }
  e.returnValue = true;
});

// The page asks whether it runs on a Steam Deck (sandboxed preloads cannot read the environment).
ipcMain.on('app:deck', (e) => { e.returnValue = STEAM_DECK; });

// ---- window ----
function loadWindowState() {
  try {
    const s = JSON.parse(fs.readFileSync(WINDOW_FILE, 'utf8'));
    const area = screen.getDisplayMatching(s).workArea;
    const visible = s.x < area.x + area.width && s.y < area.y + area.height && s.x + s.width > area.x && s.y + s.height > area.y;
    return visible ? s : null;
  } catch { return null; }
}
function saveWindowState(win) {
  try {
    const b = win.getNormalBounds();
    fs.mkdirSync(path.dirname(WINDOW_FILE), { recursive: true });
    fs.writeFileSync(WINDOW_FILE, JSON.stringify({ ...b, fullscreen: win.isFullScreen(), maximized: win.isMaximized() }));
  } catch { /* not important */ }
}
function defaultSize() {
  // The largest 16:9 window that fits in 85% of the work area, starting from the stage size.
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const w = Math.max(1280, Math.min(Math.floor(width * 0.85), Math.floor(height * 0.85 * 16 / 9)));
  return { width: Math.min(w, width), height: Math.min(Math.round(w * 9 / 16), height) };
}

function createWindow() {
  const state = STEAM_DECK ? null : loadWindowState();
  const win = new BrowserWindow({
    ...(state ? { x: state.x, y: state.y, width: state.width, height: state.height } : defaultSize()),
    useContentSize: true,
    minWidth: 960,
    minHeight: 540,
    backgroundColor: '#0b0a0d',
    title: "I'm New to the Casino!",
    icon: path.join(__dirname, 'icon.png'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });
  if (STEAM_DECK) win.setFullScreen(true); // the Deck's screen is the whole game, always
  else {
    if (state?.maximized) win.maximize();
    if (state?.fullscreen) win.setFullScreen(true);
  }
  win.once('ready-to-show', () => win.show());
  win.on('close', () => saveWindowState(win));
  win.on('page-title-updated', (e) => e.preventDefault());

  // F11 and Alt+Enter toggle fullscreen; Esc leaves it. (The game's own menu also has a fullscreen button.)
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  // Nothing leaves the game: external links open in the system browser, other navigation is refused.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://game/')) e.preventDefault(); });

  win.loadURL('app://game/index.html');
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', (req) => {
    const { host, pathname } = new URL(req.url);
    const rel = decodeURIComponent(pathname).replace(/^\/+/, '');
    const file = path.normalize(path.join(GAME_DIR, rel));
    if (host !== 'game' || !file.startsWith(GAME_DIR + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
});

app.on('second-instance', () => {
  const [win] = BrowserWindow.getAllWindows();
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});
app.on('window-all-closed', () => app.quit());
