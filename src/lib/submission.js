// The downloaded file is the student's code with a comment header on top. Comments keep it a
// valid Python module, so instructors can run their own tests on it as-is.
import { config } from '../config.js';
import { formatPoints as fmt } from './format.js';

const BEGIN = '# ===== PyGrader submission =====';
const END = '# ===== end of PyGrader header =====';

const oneLine = (text) => String(text ?? '').replace(/[\r\n]+/g, ' ').trim();

export function summarize(result) {
  if (!result?.tests?.length) return null;
  const passed = result.tests.filter((t) => t.outcome === 'passed');
  const points = (list) => list.reduce((sum, t) => sum + t.points, 0);
  return {
    passed: passed.length,
    total: result.tests.length,
    points: points(passed),
    maxPoints: points(result.tests),
  };
}

export function buildSubmission({ assignment, student, code, lastTest }) {
  const now = new Date();
  const stamp = `${now.toLocaleString()} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`;
  let tests = 'not run on this version of the code';
  if (lastTest && lastTest.code === code) {
    const s = summarize(lastTest.result);
    tests = s
      ? `${s.passed} of ${s.total} passed, ${fmt(s.points)} of ${fmt(s.maxPoints)} points (in-browser check, not a grade)`
      : 'could not run (see the error in PyGrader)';
  }
  const lines = [
    BEGIN,
    `# Assignment: ${oneLine(assignment.title)} (${assignment.id})`,
    assignment.course && `# Course: ${oneLine(assignment.course)}`,
    `# Student: ${oneLine(student.name)}`,
    student.studentId && `# ${config.studentIdLabel}: ${oneLine(student.studentId)}`,
    `# Downloaded: ${stamp}`,
    `# Tests: ${tests}`,
    END,
  ].filter(Boolean);
  return `${lines.join('\n')}\n\n${stripHeader(code).replace(/^\n+/, '')}`;
}

// Opening a previously downloaded file shouldn't stack headers.
export function stripHeader(code) {
  if (!code.startsWith(BEGIN)) return code;
  const end = code.indexOf(END);
  return end === -1 ? code : code.slice(end + END.length).replace(/^\r?\n+/, '');
}

export function downloadText(filename, text, type = 'text/x-python') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

