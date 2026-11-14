// npm run check [-- <assignment-id> ...] [--no-python]
//
// 1. Validates every assignment folder (meta.json, starter file, tests).
// 2. Runs each assignment's tests in Pyodide, with the same runner.py the browser uses:
//    - against the starter code: the tests must at least load (no import/syntax errors);
//    - against solutions/<id>/ if it exists: every test must pass.
// solutions/ is git-ignored, so reference solutions never reach the public site.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { readAssignments, readFolder, ROOT, SOLUTIONS_DIR } from './read-assignments.mjs';
import { filesForTests } from '../src/lib/schema.js';

const args = process.argv.slice(2);
const noPython = args.includes('--no-python');
const only = args.filter((a) => !a.startsWith('--'));

const green = (s) => `\x1b[32m${s}\x1b[0m`;
const red = (s) => `\x1b[31m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;
const indent = (s, n = 6) => s.trimEnd().split('\n').map((l) => ' '.repeat(n) + l).join('\n');

let assignments = readAssignments();
if (only.length) {
  const unknown = only.filter((id) => !assignments.some((a) => a.id === id));
  if (unknown.length) {
    console.error(red(`Unknown assignment(s): ${unknown.join(', ')}`));
    process.exit(1);
  }
  assignments = assignments.filter((a) => only.includes(a.id));
}
if (!assignments.length) {
  console.log('No assignments found in assignments/.');
  process.exit(0);
}

let failures = 0;
const fail = (message) => {
  failures += 1;
  console.log(`    ${red('✗')} ${message}`);
};

let python;
async function startPython() {
  const { loadPyodide } = await import('pyodide');
  const pyodide = await loadPyodide();
  pyodide.setStdout({ batched: () => {} });
  pyodide.setStderr({ batched: () => {} });
  await pyodide.loadPackage('pytest', { messageCallback: () => {} });
  const namespace = pyodide.globals.get('dict')();
  pyodide.runPython(readFileSync(join(ROOT, 'src/python/runner.py'), 'utf8'), { globals: namespace });
  return { pyodide, runTests: namespace.get('run_tests') };
}

async function runTests(assignment, files) {
  for (const [name, source] of Object.entries(files)) {
    if (name.endsWith('.py')) await python.pyodide.loadPackagesFromImports(source, { messageCallback: () => {} });
  }
  return JSON.parse(python.runTests(JSON.stringify(files), JSON.stringify(assignment.tests)));
}

const score = (r) => {
  const passed = r.tests.filter((t) => t.outcome === 'passed');
  const pts = (list) => list.reduce((s, t) => s + t.points, 0);
  return `${passed.length}/${r.tests.length} tests, ${pts(passed)}/${pts(r.tests)} points`;
};

for (const assignment of assignments) {
  const tags = [assignment.type, assignment.draft && 'draft'].filter(Boolean).join(', ');
  console.log(`\n${assignment.id} ${dim(`(${tags})`)}`);
  for (const problem of assignment.problems) fail(problem);
  if (assignment.problems.length || noPython) continue;

  python ??= await startPython();

  const starter = await runTests(assignment, filesForTests(assignment, assignment.starter));
  if (starter.errors.length) {
    fail('Tests fail to load with the starter code (students would see this error):');
    for (const e of starter.errors) console.log(indent(e.message));
  } else if (!starter.tests.length) {
    fail('pytest collected no tests.');
  } else {
    console.log(`    ${green('✓')} starter code: ${score(starter)}`);
  }

  const solutionDir = join(SOLUTIONS_DIR, assignment.id);
  if (!existsSync(solutionDir)) {
    console.log(`    ${dim(`- no solutions/${assignment.id}/, so the tests were not checked against a solution`)}`);
    continue;
  }
  const solution = readFolder(solutionDir);
  const code = solution[assignment.submissionFile];
  if (code === undefined) {
    fail(`solutions/${assignment.id}/ has no ${assignment.submissionFile}.`);
    continue;
  }
  const files = { ...filesForTests(assignment, code), ...solution };
  const result = await runTests(assignment, files);
  const bad = result.tests.filter((t) => t.outcome !== 'passed');
  if (result.errors.length || bad.length || !result.tests.length) {
    fail(`reference solution: ${score(result)}`);
    for (const e of result.errors) console.log(indent(e.message));
    for (const t of bad) console.log(indent(`${t.outcome}: ${t.name}\n${indent(t.message, 2)}`));
  } else {
    console.log(`    ${green('✓')} reference solution: ${score(result)}`);
  }
}

console.log(failures ? red(`\n${failures} problem(s) found.`) : green('\nAll assignments OK.'));
process.exit(failures ? 1 : 0);
