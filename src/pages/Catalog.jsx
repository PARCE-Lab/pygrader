import { assignments } from '../lib/assignments.js';
import { load } from '../lib/storage.js';
import { summarize } from '../lib/submission.js';
import { formatDue, isPast } from '../lib/format.js';

function progress(assignment) {
  const code = load(`code:${assignment.id}`, null);
  if (code === null || code === assignment.starter) return null;
  const lastTest = load(`test:${assignment.id}`, null);
  const s = lastTest?.code === code ? summarize(lastTest.result) : null;
  if (s && s.passed === s.total) return { label: 'All tests pass', tone: 'good' };
  if (s) return { label: `${s.passed}/${s.total} tests pass`, tone: 'mid' };
  return { label: 'In progress', tone: 'mid' };
}

export default function Catalog() {
  const courses = Map.groupBy ? Map.groupBy(assignments, (a) => a.course || 'Assignments') : group(assignments);

  return (
    <main className="catalog">
      <section className="intro">
        <h1>Python assignments</h1>
        <p>
          Write and run Python right here in your browser. There is nothing to install, and your code is
          saved in this browser as you type.
        </p>
        <ol className="steps">
          <li><strong>Write</strong> your solution in the editor.</li>
          <li><strong>Run tests</strong> to check it as many times as you like.</li>
          <li><strong>Download</strong> the file and upload it to your course page.</li>
        </ol>
      </section>

      {!assignments.length && <p className="placeholder">No assignments are published yet.</p>}

      {[...courses].map(([course, list]) => (
        <section key={course} className="course">
          <h2>{course}</h2>
          <ul className="assignment-list">
            {list.map((a) => {
              const p = progress(a);
              return (
                <li key={a.id}>
                  <a className="assignment-card" href={`#/a/${a.id}`}>
                    <span className="card-top">
                      <span className={`type type-${a.type}`}>{a.typeLabel}</span>
                      {a.draft && <span className="type type-draft">Draft</span>}
                      {a.problems.length > 0 && <span className="type type-broken">{a.problems.length} problem(s)</span>}
                      {p && <span className={`progress progress-${p.tone}`}>{p.label}</span>}
                    </span>
                    <strong className="card-title">{a.title}</strong>
                    {a.summary && <span className="card-summary">{a.summary}</span>}
                    {a.due && (
                      <span className={`due ${isPast(a.due) ? 'due-past' : ''}`}>
                        {isPast(a.due) ? 'Was due' : 'Due'} {formatDue(a.due)}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}

function group(list) {
  const map = new Map();
  for (const a of list) {
    const key = a.course || 'Assignments';
    map.set(key, [...(map.get(key) ?? []), a]);
  }
  return map;
}
