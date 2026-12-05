// Copies the web game into www/, the folder Capacitor packs into the iOS and Android apps (capacitor.config.json: webDir).
// The website itself needs no build step and is served from the project folder as it is; only the apps use this copy.
//   npm run app:sync   copy, then update both native projects (npx cap sync)
import { cp, rm, mkdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url), www = new URL('www/', root);
const KEEP = ['index.html', 'manifest.webmanifest', 'src', 'assets', 'fonts', 'icons'];
await rm(www, { recursive: true, force: true }); await mkdir(www);
for (const f of KEEP) await cp(new URL(f, root), new URL(f, www), { recursive: true });
console.log(`copied ${KEEP.join(', ')} into www/`);
