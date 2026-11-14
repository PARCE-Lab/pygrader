import { useEffect, useMemo, useRef, useState } from 'react';
import CodeEditor from '../components/CodeEditor.jsx';
import Console from '../components/Console.jsx';
import Markdown from '../components/Markdown.jsx';
import SubmitCard from '../components/SubmitCard.jsx';
import TestResults from '../components/TestResults.jsx';
import { usePython } from '../python/usePython.js';
import { filesForRun, filesForTests } from '../lib/schema.js';
import { load, save } from '../lib/storage.js';
import { stripHeader } from '../lib/submission.js';
import { formatDue, isPast } from '../lib/format.js';

export default function AssignmentPage({ assignment }) {
  const { id, submissionFile } = assignment;
  const python = usePython();

  const [code, setCode] = useState(() => load(`code:${id}`, assignment.starter));
  const [docKey, setDocKey] = useState(0);
  const [stdin, setStdin] = useState(() => load(`stdin:${id}`, ''));
  const [lastTest, setLastTest] = useState(() => load(`test:${id}`, null));
  const [figures, setFigures] = useState([]);
  const [tab, setTab] = useState('output');
  const [file, setFile] = useState(submissionFile);
  const fileInput = useRef(null);

  const usesInput = useMemo(() => /\binput\s*\(/.test(code), [code]);

  // Save the code shortly after typing stops.
  useEffect(() => {
    const timer = setTimeout(() => save(`code:${id}`, code), 300);
    return () => clearTimeout(timer);
  }, [id, code]);

  useEffect(() => {
    document.title = `${assignment.title} · PyGrader`;
  }, [assignment.title]);

  const busy = python.phase === 'running';
  const canRun = !busy && python.phase !== 'failed';

  const run = async () => {
    if (!canRun) return;
    setTab('output');
    setFile(submissionFile);
    setFigures([]);
    save(`stdin:${id}`, stdin);
    const result = await python.execute('run', { files: filesForRun(assignment, code), entry: submissionFile, stdin }, assignment.timeLimit);
    setFigures(result?.figures ?? []);
  };

  const test = async () => {
    if (!canRun) return;
    setTab('tests');
    setFigures([]);
    const snapshot = code;
    const result = await python.execute('test', { files: filesForTests(assignment, snapshot), tests: assignment.tests }, assignment.timeLimit);
    const record = { code: snapshot, result, at: Date.now() };
    setLastTest(record);
    if (result?.tests) save(`test:${id}`, record);
  };

  const reset = () => {
    if (!window.confirm('Replace your code with the original starter code? Your changes will be lost.')) return;
    setCode(assignment.starter);
    setDocKey((k) => k + 1);
    setFile(submissionFile);
  };

  const openFile = async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    const text = stripHeader((await picked.text()).replace(/\r\n/g, '\n'));
    if (code.trim() && code !== assignment.starter && !window.confirm(`Replace the code in the editor with ${picked.name}?`)) return;
    setCode(text);
    setDocKey((k) => k + 1);
    setFile(submissionFile);
  };

  const viewable = [submissionFile, ...assignment.supportFiles, ...(assignment.showTests ? assignment.tests : [])];
  const viewing = file === submissionFile ? null : assignment.files[file];
  const statusText = python.phase === 'ready' ? 'Python ready' : python.status;

  return (
    <main className="workspace">
      <section className="panel instructions-panel">
        <a className="back" href="#/">← All assignments</a>
        <div className="title-row">
          <span className={`type type-${assignment.type}`}>{assignment.typeLabel}</span>
          {assignment.course && <span className="muted small">{assignment.course}</span>}
        </div>
        <h1>{assignment.title}</h1>
        {assignment.due && (
          <p className={`due ${isPast(assignment.due) ? 'due-past' : ''}`}>
            {isPast(assignment.due) ? 'Was due' : 'Due'} {formatDue(assignment.due)}
          </p>
        )}
        {import.meta.env.DEV && assignment.problems.length > 0 && (
          <div className="notice notice-bad">
            <strong>Problems with this assignment (shown on the dev server only):</strong>
            <ul>{assignment.problems.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        )}
        <Markdown source={assignment.instructions} images={assignment.images} />
      </section>

      <SubmitCard assignment={assignment} code={code} lastTest={lastTest} />

      <section className="panel code-panel">
        <div className="toolbar">
          <div className="toolbar-group">
            <button type="button" className="button button-primary" onClick={run} disabled={!canRun} title="Ctrl+Enter">
              ▶ Run
            </button>
            <button type="button" className="button button-accent" onClick={test} disabled={!canRun} title="Ctrl+Shift+Enter">
              ✓ Run tests
            </button>
            {busy && (
              <button type="button" className="button button-danger" onClick={python.stop}>
                ■ Stop
              </button>
            )}
          </div>
          <div className="toolbar-group">
            <button type="button" className="button button-quiet" onClick={() => fileInput.current.click()}>
              Open file
            </button>
            <button type="button" className="button button-quiet" onClick={reset}>
              Reset
            </button>
            <input ref={fileInput} type="file" accept=".py,text/x-python,text/plain" hidden onChange={openFile} />
          </div>
        </div>

        <div className="file-tabs" role="tablist" aria-label="Files">
          {viewable.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={file === name}
              className={`file-tab ${file === name ? 'active' : ''}`}
              onClick={() => setFile(name)}
            >
              {name}
              {name !== submissionFile && <span className="muted"> (read-only)</span>}
            </button>
          ))}
        </div>

        <div className="editor-wrap">
          {viewing === null ? (
            <CodeEditor key={`main-${docKey}`} docKey={docKey} value={code} onChange={setCode} onRun={run} onTest={test} label={`Editor for ${submissionFile}`} />
          ) : file.endsWith('.py') ? (
            <CodeEditor key={`view-${file}`} docKey={file} value={viewing} readOnly label={`${file} (read-only)`} />
          ) : (
            <pre className="file-view">{viewing}</pre>
          )}
        </div>

        {(usesInput || stdin) && (
          <label className="stdin">
            <span>
              Program input <span className="muted small">(one line per input() call)</span>
            </span>
            <textarea rows={3} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} />
          </label>
        )}

        <div className="output-panel">
          <div className="output-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'output'} className={tab === 'output' ? 'active' : ''} onClick={() => setTab('output')}>
              Output
            </button>
            <button type="button" role="tab" aria-selected={tab === 'tests'} className={tab === 'tests' ? 'active' : ''} onClick={() => setTab('tests')}>
              Tests
            </button>
            <span className={`status status-${python.phase}`} role="status">
              <span className="dot" aria-hidden="true" />
              {statusText}
            </span>
            {tab === 'output' && python.output.length > 0 && !busy && (
              <button type="button" className="text-button" onClick={python.clear}>
                Clear
              </button>
            )}
          </div>
          <div className="output-body">
            {tab === 'output' ? (
              <Console output={python.output} figures={figures} truncated={python.truncated} empty="Press Run to see what your program prints." />
            ) : (
              <TestResults result={lastTest?.result} feedback={assignment.feedback} stale={lastTest && lastTest.code !== code && !busy} />
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
