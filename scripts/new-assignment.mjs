// npm run new -- <assignment-id> [exercise|quiz|exam]
// Creates assignments/<id>/ (published files) and solutions/<id>/ (private, git-ignored).
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ASSIGNMENTS_DIR, SOLUTIONS_DIR } from './read-assignments.mjs';
import { ASSIGNMENT_TYPES } from '../src/lib/schema.js';

const [id, type = 'exercise'] = process.argv.slice(2);
if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) {
  console.error('Usage: npm run new -- <assignment-id> [exercise|quiz|exam]\n(ids use lowercase letters, digits, and hyphens)');
  process.exit(1);
}
if (!ASSIGNMENT_TYPES[type]) {
  console.error(`Type must be one of: ${Object.keys(ASSIGNMENT_TYPES).join(', ')}`);
  process.exit(1);
}
const dir = join(ASSIGNMENTS_DIR, id);
if (existsSync(dir)) {
  console.error(`assignments/${id} already exists.`);
  process.exit(1);
}

const title = id.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const files = {
  'meta.json': `${JSON.stringify(
    { title, type, course: '', summary: '', due: '', order: 0, draft: true },
    null,
    2,
  )}\n`,
  'instructions.md': 'Write `add(a, b)` so it returns the sum of `a` and `b`.\n',
  'submission.py': 'def add(a, b):\n    # TODO\n    pass\n\n\nif __name__ == "__main__":\n    print(add(2, 3))\n',
  'test_submission.py': [
    'import pytest',
    '',
    'from submission import add',
    '',
    '',
    '@pytest.mark.points(2)',
    'def test_add():',
    '    """add() returns the sum"""',
    '    assert add(2, 3) == 5',
    '',
  ].join('\n'),
};

mkdirSync(dir, { recursive: true });
for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
mkdirSync(join(SOLUTIONS_DIR, id), { recursive: true });
writeFileSync(join(SOLUTIONS_DIR, id, 'submission.py'), 'def add(a, b):\n    return a + b\n');

console.log(`Created assignments/${id}/ (marked "draft": true) and solutions/${id}/submission.py.
Next: edit the files, run "npm run check -- ${id}", then remove "draft" from meta.json to publish.`);
