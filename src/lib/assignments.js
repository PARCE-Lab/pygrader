// Every assignment is a folder in /assignments, bundled at build time.
// Text files are imported raw; images are imported as URLs so instructions.md can show them.
import { buildAssignment, sortAssignments } from './schema.js';

const IMAGE = /\.(png|jpe?g|gif|svg|webp)$/i;

const textFiles = import.meta.glob(
  ['/assignments/*/**/*', '!/assignments/**/*.{png,jpg,jpeg,gif,svg,webp,PNG,JPG,JPEG}', '!/assignments/**/.gitkeep'],
  { query: '?raw', import: 'default', eager: true },
);
const imageFiles = import.meta.glob('/assignments/*/**/*.{png,jpg,jpeg,gif,svg,webp,PNG,JPG,JPEG}', {
  query: '?url',
  import: 'default',
  eager: true,
});

function split(path) {
  const [, , id, ...rest] = path.split('/');
  return [id, rest.join('/')];
}

const folders = {};
for (const [path, text] of Object.entries(textFiles)) {
  const [id, name] = split(path);
  (folders[id] ??= { files: {}, images: {} }).files[name] = text;
}
for (const [path, url] of Object.entries(imageFiles)) {
  const [id, name] = split(path);
  (folders[id] ??= { files: {}, images: {} }).images[name] = url;
}

const all = sortAssignments(
  Object.entries(folders).map(([id, { files, images }]) => ({ ...buildAssignment(id, files), images })),
);

if (import.meta.env.DEV) {
  for (const a of all) {
    if (a.problems.length) console.warn(`[pygrader] assignments/${a.id}:\n  ${a.problems.join('\n  ')}`);
  }
}

// Drafts appear only on the dev server; broken assignments are hidden from the published site.
export const assignments = all.filter((a) => import.meta.env.DEV || (!a.draft && !a.problems.length));

export const getAssignment = (id) => assignments.find((a) => a.id === id);
