// Copies the static site into public/, the folder Vercel serves.
// No dependencies: the pages are plain HTML.
import { cpSync, rmSync, mkdirSync } from 'node:fs';

const out = 'public';
const items = ['index.html', 'village3d.js', 'kit3d.js', 'circuit-lab', 'pressure-lab', 'lift-lab'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const item of items) cpSync(item, `${out}/${item}`, { recursive: true });
console.log(`Copied ${items.join(', ')} to ${out}/`);
