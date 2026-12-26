// Steam release build, taken from 「포커 처음인데요!」 tools/release.mjs.
//
//   node tools/release.mjs                 Windows x64  → dist/steam/ImNewToCasino-win32-x64
//   node tools/release.mjs win linux       Windows + Linux x64
//   node tools/release.mjs --stage         only dist/steam/stage (test with `npx electron dist/steam/stage`)
//   node tools/release.mjs mobile          Google Play / App Store web bundle → dist/mobile/www (then `cd mobile && npx cap sync`)
//
// mobile: no Quit/Fullscreen, AAC (.m4a) effects instead of Ogg (iOS WebKit), no Electron shell.
//
// 1. Minified bundle (target steam: Quit and Fullscreen on the title screen), no source maps.
// 2. Copies only what the game loads: every art/assets path named in the bundle (the art manifest is
//    bundled, so that is every picture), all of assets/ except notes, and the font licence.
//    Character sheets, prompts, store art and the review board stay out.
// 3. Stops if a path named in the bundle is missing.
// 4. Electron shell (desktop/), no asar; the Windows exe gets icon and version info from resedit.
import * as esbuild from 'esbuild';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let args = process.argv.slice(2);
const target = args[0] === 'mobile' ? 'mobile' : 'steam';
if (args[0] === 'mobile' || args[0] === 'steam') args = args.slice(1);
const dist = join(root, 'dist', target);
const stage = join(dist, target === 'steam' ? 'stage' : 'www');
const game = target === 'steam' ? join(stage, 'game') : stage;
const platforms = args.filter((a) => !a.startsWith('--')).map((a) => (a === 'win' ? 'win32' : a));
if (!platforms.length) platforms.push('win32');
const size = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
const MB = (n) => `${(n / 1048576).toFixed(0)} MB`;

// 1. Bundle.
rmSync(stage, { recursive: true, force: true });
mkdirSync(game, { recursive: true });
await esbuild.build({
  entryPoints: [join(root, 'src/ui/main.ts')],
  bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'none',
  outfile: join(game, 'app.js'), logLevel: 'warning',
  define: { __TARGET__: JSON.stringify(target) },
});
for (const f of ['index.html', 'style.css']) cpSync(join(root, 'src/ui', f), join(game, f));

// 2. Assets.
const bundle = readFileSync(join(game, 'app.js'), 'utf8');
const named = new Set([...bundle.matchAll(/["'`]((?:art|assets)\/[A-Za-z0-9_./-]+\.(?:webp|png|jpg|svg|ogg|m4a|json|woff2))["'`]/g)].map((m) => m[1]));
for (const p of named) if (p.startsWith('art/') && existsSync(join(root, p))) { mkdirSync(dirname(join(game, p)), { recursive: true }); cpSync(join(root, p), join(game, p)); }
const SKIP = target === 'mobile' ? /(^|\/)_docs(\/|$)|\.(txt|md|csv|py|ogg)$/i : /(^|\/)_docs(\/|$)|\.(txt|md|csv|py)$/i;
cpSync(join(root, 'assets'), join(game, 'assets'), { recursive: true, filter: (src) => !SKIP.test(relative(root, src)) });
cpSync(join(root, 'assets/fonts/OFL.txt'), join(game, 'assets/fonts/OFL.txt'));
cpSync(join(root, 'CREDITS.txt'), join(stage, 'CREDITS.txt'));
if (target === 'mobile') transcodeAudio();

// 3. Every path the bundle names must exist.
const missing = [...named].filter((p) => !existsSync(join(game, p)));
if (missing.length) { console.error('Missing assets:', missing); process.exit(1); }

if (target === 'mobile') {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  const bad = walk(game).filter((f) => /\.ogg$/i.test(f));
  if (bad.length) { console.error('Not allowed in the mobile build:', bad.map((f) => relative(game, f))); process.exit(1); }
  console.log(`mobile: ${relative(root, stage)} (${MB(size(stage))}, ${named.size} asset paths checked)`);
  process.exit(0);
}

// 4. Shell.
for (const f of ['main.cjs', 'preload.cjs', 'package.json']) cpSync(join(root, 'desktop', f), join(stage, f));
cpSync(join(root, 'art/store/app_icon.png'), join(stage, 'icon.png'));
console.log(`stage: ${MB(size(stage))}, ${named.size} asset paths checked`);
if (args.includes('--stage')) process.exit(0);

const { packager } = await import('@electron/packager');
const version = JSON.parse(readFileSync(join(root, 'desktop/package.json'), 'utf8')).version;
for (const platform of platforms) {
  const [out] = await packager({
    dir: stage, out: dist, platform, arch: 'x64', overwrite: true, asar: false, prune: false,
    name: 'ImNewToCasino', executableName: 'ImNewToCasino', appVersion: version,
    appCopyright: '© 2028 kyhhappykids', quiet: true,
  });
  if (platform === 'win32') await setWindowsIcon(join(out, 'ImNewToCasino.exe'), version);
  writeFileSync(join(out, 'steam_appid.txt.example'), 'Put your Steam App ID here and rename to steam_appid.txt for local testing only.\n');
  console.log(`${platform}: ${relative(root, out)} (${MB(size(out))})`);
}

/** Every Ogg under assets/ becomes AAC .m4a in the mobile stage (cached in dist/.m4a-cache). */
function transcodeAudio() {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  const ogg = walk(join(root, 'assets')).filter((f) => f.endsWith('.ogg') && !SKIP.test(relative(root, f).replace(/\.ogg$/, '')));
  const cache = join(root, 'dist', '.m4a-cache');
  for (const f of ogg) {
    const rel = relative(join(root, 'assets'), f).replace(/\.ogg$/, '.m4a');
    const cached = join(cache, rel);
    if (!existsSync(cached) || statSync(cached).mtimeMs < statSync(f).mtimeMs) {
      mkdirSync(dirname(cached), { recursive: true });
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-vn', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', cached]);
    }
    const out = join(game, 'assets', rel);
    mkdirSync(dirname(out), { recursive: true });
    cpSync(cached, out);
  }
  console.log(`audio: ${ogg.length} files as .m4a`);
}

async function setWindowsIcon(exe, ver) {
  const ResEdit = await import('resedit');
  const ico = join(dist, 'icon.ico');
  execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(join(root, 'art/store/app_icon.png'))}).convert('RGBA').save(${JSON.stringify(ico)}, sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])`]);
  const exeData = ResEdit.NtExecutable.from(readFileSync(exe), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(exeData);
  const iconFile = ResEdit.Data.IconFile.from(readFileSync(ico));
  for (const g of ResEdit.Resource.IconGroupEntry.fromEntries(res.entries)) {
    ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, iconFile.icons.map((i) => i.data));
  }
  const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
  if (vi) {
    const [a, b, c] = ver.split('.').map(Number);
    vi.setFileVersion(a, b, c, 0, 1033);
    vi.setProductVersion(a, b, c, 0, 1033);
    vi.setStringValues({ lang: 1033, codepage: 1200 }, {
      CompanyName: 'kyhhappykids', FileDescription: "I'm New to the Casino!", ProductName: "I'm New to the Casino!", OriginalFilename: 'ImNewToCasino.exe', InternalName: 'ImNewToCasino',
    });
    vi.outputToResourceEntries(res.entries);
  }
  res.outputResource(exeData);
  writeFileSync(exe, Buffer.from(exeData.generate()));
}
