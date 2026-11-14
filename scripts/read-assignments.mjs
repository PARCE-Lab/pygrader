// Reads assignments/<id>/ from disk the same way src/lib/assignments.js does in the browser.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAssignment, sortAssignments } from '../src/lib/schema.js';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const ASSIGNMENTS_DIR = join(ROOT, 'assignments');
export const SOLUTIONS_DIR = join(ROOT, 'solutions');

const SKIP = /\.(png|jpe?g|gif|svg|webp)$|(^|\/)\.gitkeep$/i;

export function readFolder(dir) {
  const files = {};
  const walk = (current) => {
    for (const entry of readdirSync(current)) {
      const path = join(current, entry);
      if (statSync(path).isDirectory()) walk(path);
      else {
        const name = relative(dir, path).split(sep).join('/');
        if (!SKIP.test(name)) files[name] = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
      }
    }
  };
  if (existsSync(dir)) walk(dir);
  return files;
}

export function readAssignments() {
  if (!existsSync(ASSIGNMENTS_DIR)) return [];
  const ids = readdirSync(ASSIGNMENTS_DIR).filter((id) => statSync(join(ASSIGNMENTS_DIR, id)).isDirectory());
  return sortAssignments(ids.map((id) => buildAssignment(id, readFolder(join(ASSIGNMENTS_DIR, id)))));
}
