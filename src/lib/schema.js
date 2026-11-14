// Turns an assignment folder ({ relative path: text }) into the object the app uses.
// Shared by the browser (src/lib/assignments.js) and Node (scripts/check.mjs), so the
// rules an instructor sees in `npm run check` are exactly the ones the site applies.

// Per-type defaults. Any of these can be overridden in meta.json.
//   showTests: students can open the test files.
//   feedback:  'full'  test names, pass/fail, and failure messages
//              'names' test names and pass/fail only
//              'score' only the total
export const ASSIGNMENT_TYPES = {
  exercise: { label: 'Exercise', showTests: true, feedback: 'full' },
  quiz: { label: 'Quiz', showTests: false, feedback: 'full' },
  exam: { label: 'Exam', showTests: false, feedback: 'names' },
};

export const FEEDBACK_LEVELS = ['full', 'names', 'score'];

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const TEST_FILE = /^test_.*\.py$|^.*_test\.py$/;
const RESERVED = new Set(['meta.json', 'instructions.md']);

export function buildAssignment(id, files) {
  const problems = [];
  let meta = {};
  if (!ID_PATTERN.test(id)) problems.push(`Folder name "${id}" must use lowercase letters, digits, and hyphens.`);
  if (files['meta.json'] === undefined) {
    problems.push('Missing meta.json.');
  } else {
    try {
      meta = JSON.parse(files['meta.json']);
    } catch (error) {
      problems.push(`meta.json is not valid JSON: ${error.message}`);
    }
  }

  const type = meta.type ?? 'exercise';
  const defaults = ASSIGNMENT_TYPES[type];
  if (!defaults) problems.push(`meta.json "type" must be one of: ${Object.keys(ASSIGNMENT_TYPES).join(', ')}.`);
  if (!meta.title) problems.push('meta.json needs a "title".');

  const submissionFile = meta.submissionFile ?? 'submission.py';
  if (!submissionFile.endsWith('.py') || submissionFile.includes('/')) {
    problems.push('"submissionFile" must be a .py file name without folders.');
  }
  if (files[submissionFile] === undefined) problems.push(`Missing the starter file ${submissionFile}.`);

  const tests = Object.keys(files).filter((name) => !name.includes('/') && TEST_FILE.test(name)).sort();
  if (!tests.length) problems.push('No test files (test_*.py).');

  const feedback = meta.feedback ?? defaults?.feedback ?? 'full';
  if (!FEEDBACK_LEVELS.includes(feedback)) problems.push(`"feedback" must be one of: ${FEEDBACK_LEVELS.join(', ')}.`);

  let due = null;
  if (meta.due) {
    due = new Date(meta.due);
    if (Number.isNaN(due.getTime())) {
      problems.push(`"due" is not a valid date: ${meta.due} (use 2026-11-20T23:59).`);
      due = null;
    }
  }

  const timeLimit = Number(meta.timeLimit ?? 30);
  if (!(timeLimit > 0)) problems.push('"timeLimit" must be a positive number of seconds.');

  // Everything else in the folder is a support file (data, helper modules) copied next to the code.
  const supportFiles = Object.keys(files)
    .filter((name) => !RESERVED.has(name) && name !== submissionFile && !tests.includes(name))
    .sort();

  return {
    id,
    title: meta.title ?? id,
    type: defaults ? type : 'exercise',
    typeLabel: (defaults ?? ASSIGNMENT_TYPES.exercise).label,
    course: meta.course ?? '',
    summary: meta.summary ?? '',
    due,
    order: Number(meta.order ?? 0),
    draft: Boolean(meta.draft),
    submissionFile,
    starter: files[submissionFile] ?? '',
    instructions: files['instructions.md'] ?? '',
    tests,
    supportFiles,
    showTests: meta.showTests ?? defaults?.showTests ?? true,
    feedback,
    timeLimit: timeLimit > 0 ? timeLimit : 30,
    files,
    problems,
  };
}

// Files Python sees: support files plus the student's code (never the tests, for a plain run).
export function filesForRun(assignment, code) {
  const files = {};
  for (const name of assignment.supportFiles) files[name] = assignment.files[name];
  files[assignment.submissionFile] = code;
  return files;
}

export function filesForTests(assignment, code) {
  const files = filesForRun(assignment, code);
  for (const name of assignment.tests) files[name] = assignment.files[name];
  return files;
}

export function sortAssignments(list) {
  return [...list].sort(
    (a, b) => a.course.localeCompare(b.course) || a.order - b.order || a.title.localeCompare(b.title),
  );
}
