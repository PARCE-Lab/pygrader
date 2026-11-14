import { summarize } from '../lib/submission.js';
import { formatPoints as fmt } from '../lib/format.js';

const ICON = { passed: '✓', failed: '✗', error: '!', skipped: '–', 'not run': '·' };
const LABEL = { passed: 'Passed', failed: 'Failed', error: 'Error', skipped: 'Skipped', 'not run': 'Not run' };

export default function TestResults({ result, feedback, stale }) {
  if (!result) return <p className="placeholder">Press <strong>Run tests</strong> to check your code.</p>;
  if (result.timedOut) return <p className="notice notice-bad">The tests were stopped because they took too long. Look for an infinite loop.</p>;
  if (result.stopped) return <p className="notice">Tests stopped.</p>;
  if (result.crashed) return <p className="notice notice-bad">The tests could not run. See the Output tab for details.</p>;

  const summary = summarize(result);
  const loadErrors = result.errors ?? [];

  return (
    <div className="results">
      {stale && <p className="notice">You changed the code after these results. Run the tests again to update them.</p>}

      {loadErrors.length > 0 && (
        <div className="notice notice-bad">
          <strong>The tests could not load your code.</strong> This usually means a syntax error or a
          missing function. Fix the error below and run the tests again.
          {loadErrors.map((e, i) => (
            <pre key={i} className="failure">{e.message}</pre>
          ))}
        </div>
      )}

      {summary && (
        <div className={`score ${summary.passed === summary.total ? 'score-full' : ''}`}>
          <div className="score-numbers">
            <span className="score-big">
              {fmt(summary.points)}
              <span className="score-of"> / {fmt(summary.maxPoints)} points</span>
            </span>
            <span>
              {summary.passed} of {summary.total} tests passed
            </span>
          </div>
          <div
            className="meter"
            role="meter"
            aria-label="Points earned"
            aria-valuemin={0}
            aria-valuemax={summary.maxPoints}
            aria-valuenow={summary.points}
          >
            <span style={{ width: `${summary.maxPoints ? (100 * summary.points) / summary.maxPoints : 0}%` }} />
          </div>
        </div>
      )}

      {feedback !== 'score' && result.tests?.length > 0 && (
        <ul className="test-list">
          {result.tests.map((test) => {
            const details = feedback === 'full' && (test.message || test.output);
            const row = (
              <>
                <span className={`badge-icon outcome-${test.outcome.replace(' ', '-')}`} aria-label={LABEL[test.outcome]}>
                  {ICON[test.outcome]}
                </span>
                <span className="test-name">{test.name}</span>
                <span className="test-points">
                  {test.outcome === 'passed' ? fmt(test.points) : 0}/{fmt(test.points)}
                </span>
              </>
            );
            return (
              <li key={test.id} className={`test outcome-row-${test.outcome.replace(' ', '-')}`}>
                {details ? (
                  <details open={test.outcome !== 'passed' && test.outcome !== 'skipped'}>
                    <summary>{row}</summary>
                    {test.message && <pre className="failure">{test.message}</pre>}
                    {test.output && (
                      <>
                        <p className="small">Printed during this test:</p>
                        <pre className="failure">{test.output}</pre>
                      </>
                    )}
                  </details>
                ) : (
                  <div className="test-row">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="small muted">
        This is an in-browser check to help you. Your instructor grades the file you submit.
      </p>
    </div>
  );
}
