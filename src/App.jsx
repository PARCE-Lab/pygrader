import { lazy, Suspense, useSyncExternalStore } from 'react';
import Header from './components/Header.jsx';
import Catalog from './pages/Catalog.jsx';
import { getAssignment } from './lib/assignments.js';

// The editor (CodeMirror) is large, so it loads only when an assignment is opened.
const AssignmentPage = lazy(() => import('./pages/AssignmentPage.jsx'));

// Hash routes (#/ and #/a/<id>) work on GitHub Pages at any path without server rewrites,
// and the lab website can link straight to an assignment.
const subscribe = (callback) => {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
};
const getHash = () => window.location.hash;

export default function App() {
  const hash = useSyncExternalStore(subscribe, getHash);
  const match = hash.match(/^#\/a\/([^/?#]+)/);
  const id = match ? decodeURIComponent(match[1]) : null;
  const assignment = id && getAssignment(id);

  let page;
  if (!id) page = <Catalog />;
  else if (assignment) page = <AssignmentPage key={id} assignment={assignment} />;
  else
    page = (
      <main className="catalog">
        <h1>Assignment not found</h1>
        <p>
          There is no assignment called <code>{id}</code>. <a href="#/">See all assignments</a>.
        </p>
      </main>
    );

  if (!id && document.title !== 'PyGrader') document.title = 'PyGrader';

  return (
    <>
      <Header />
      <Suspense fallback={<p className="placeholder">Loading…</p>}>{page}</Suspense>
    </>
  );
}
