import { useState } from 'react';
import { config } from '../config.js';
import { buildSubmission, downloadText, summarize } from '../lib/submission.js';
import { load, save } from '../lib/storage.js';
import { formatPoints as fmt } from '../lib/format.js';

export default function SubmitCard({ assignment, code, lastTest }) {
  const [student, setStudent] = useState(() => load('student', { name: '', studentId: '' }));
  const [touched, setTouched] = useState(false);

  const update = (field) => (event) => {
    const next = { ...student, [field]: event.target.value };
    setStudent(next);
    save('student', next);
  };

  const name = student.name.trim();
  const studentId = student.studentId.trim().toUpperCase();
  const nameError = !name ? 'Enter your name.' : '';
  let idError = '';
  if (config.requireStudentId && !studentId) idError = `Enter your ${config.studentIdLabel}.`;
  else if (studentId && config.studentIdPattern && !config.studentIdPattern.test(studentId)) idError = config.studentIdHint;
  const valid = !nameError && !idError;

  const fresh = lastTest && lastTest.code === code;
  const summary = fresh ? summarize(lastTest.result) : null;

  const download = () => {
    setTouched(true);
    if (!valid) return;
    downloadText(assignment.submissionFile, buildSubmission({ assignment, student: { name, studentId }, code, lastTest }));
  };

  return (
    <section className="card submit-card" aria-labelledby="submit-title">
      <h2 id="submit-title">Submit</h2>
      <p className="small">
        Download <code>{assignment.submissionFile}</code> and upload it where your instructor asks
        (for example, Canvas). Your name and {config.studentIdLabel} are added at the top of the file as comments.
      </p>
      <div className="fields">
        <label>
          <span>Full name</span>
          <input type="text" autoComplete="name" value={student.name} onChange={update('name')} aria-invalid={touched && !!nameError} />
          {touched && nameError && <span className="field-error">{nameError}</span>}
        </label>
        <label>
          <span>{config.studentIdLabel}</span>
          <input
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder={config.studentIdHint.replace(/^.*e\.g\. /, '')}
            value={student.studentId}
            onChange={update('studentId')}
            aria-invalid={touched && !!idError}
          />
          {touched && idError && <span className="field-error">{idError}</span>}
        </label>
      </div>
      <p className="small test-status">
        {summary
          ? `Last test run: ${summary.passed} of ${summary.total} tests passed, ${fmt(summary.points)} of ${fmt(summary.maxPoints)} points.`
          : fresh
            ? 'The last test run could not check your code.'
            : 'Run the tests before downloading, so the result is recorded in the file.'}
      </p>
      <button type="button" className="button button-primary button-wide" onClick={download}>
        Download {assignment.submissionFile}
      </button>
    </section>
  );
}
