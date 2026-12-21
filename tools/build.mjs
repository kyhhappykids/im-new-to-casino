// Builds the web app into www/: bundles src/ui/main.ts, copies the page and links the art.
// node tools/build.mjs            build once
// node tools/build.mjs --serve    build, then serve www/ on http://localhost:8080 and rebuild on change
// node tools/build.mjs --target=steam|mobile   preview a store build's behaviour (default: web)
// Taken from 「포커 처음인데요!」 tools/build.mjs; the same layout, so the Electron and Capacitor
// wrappers of the last game can be reused as they are.
import * as esbuild from 'esbuild';
import { cpSync, existsSync, mkdirSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const www = join(root, 'www');
mkdirSync(www, { recursive: true });
for (const f of ['index.html', 'style.css']) cpSync(join(root, 'src/ui', f), join(www, f));
// Art stays in one place: www links to it while developing. A release build copies it (later).
for (const d of ['assets', 'rules', 'art']) {
  const link = join(www, d);
  if (!existsSync(link)) symlinkSync(join('..', d), link, 'dir');
}
const target = (process.argv.find((a) => a.startsWith('--target=')) ?? '--target=web').slice(9);
const options = {
  define: { __TARGET__: JSON.stringify(target) },
  entryPoints: [join(root, 'src/ui/main.ts')],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  outfile: join(www, 'app.js'),
  sourcemap: true,
  logLevel: 'info',
};
if (process.argv.includes('--serve')) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: www, port: 8080 });
  console.log(`http://localhost:${port}`);
} else {
  await esbuild.build(options);
}
