// Copy only the playable files into dist/ for Firebase Hosting.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });

for (const file of ['index.html', 'styles.css']) {
  cpSync(join(root, file), join(out, file));
}
for (const dir of ['src', 'assets/factions', 'assets/sprites', 'assets/portraits']) {
  cpSync(join(root, dir), join(out, dir), { recursive: true });
}
for (const file of ['logo.png', 'logo-256.png']) {
  cpSync(join(root, 'assets', file), join(out, 'assets', file));
}

console.log('Public files copied to dist/.');
