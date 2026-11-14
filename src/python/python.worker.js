// Runs Python (Pyodide) off the main thread so long or endless student code never
// freezes the page. usePython() stops a run by terminating this worker and starting a new one:
// interrupting Python needs SharedArrayBuffer, which needs COOP/COEP headers GitHub Pages can't set.
import runnerSource from './runner.py?raw';
import { PYODIDE_URL } from './version.js';

const post = (type, data = {}) => self.postMessage({ type, ...data });

// Output is posted in small batches: one message per print() would flood the page.
const decoder = { stdout: new TextDecoder(), stderr: new TextDecoder() };
const pending = { stdout: '', stderr: '' };
let lastFlush = 0;

function flush() {
  for (const stream of ['stdout', 'stderr']) {
    if (pending[stream]) post('output', { stream, text: pending[stream] });
    pending[stream] = '';
  }
  lastFlush = Date.now();
}

function writer(stream) {
  return {
    write(bytes) {
      pending[stream] += decoder[stream].decode(bytes, { stream: true });
      if (Date.now() - lastFlush > 30 || pending[stream].length > 8000) flush();
      return bytes.length;
    },
  };
}

// Lines typed in the "Program input" box, consumed by input(); echoed like a terminal would.
let stdinLines = [];

let runner;

async function start() {
  post('status', { text: 'Starting Python (the first time downloads about 10 MB)…' });
  const { loadPyodide } = await import(/* @vite-ignore */ `${PYODIDE_URL}pyodide.mjs`);
  const pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
  pyodide.setStdout(writer('stdout'));
  pyodide.setStderr(writer('stderr'));
  pyodide.setStdin({
    stdin: () => {
      if (!stdinLines.length) return undefined;
      const line = stdinLines.shift();
      flush();
      post('output', { stream: 'stdin', text: line + '\n' });
      return line;
    },
  });
  const namespace = pyodide.globals.get('dict')();
  pyodide.runPython(runnerSource, { globals: namespace });
  runner = { pyodide, runScript: namespace.get('run_script'), runTests: namespace.get('run_tests') };
  post('ready');
}

// Load only the packages the files import (numpy, matplotlib, …), so plain Python starts fast.
async function loadImports(sources, extra) {
  const messageCallback = (text) => post('status', { text });
  if (extra.length) await runner.pyodide.loadPackage(extra, { messageCallback });
  for (const source of sources) {
    await runner.pyodide.loadPackagesFromImports(source, { messageCallback });
  }
}

const ready = start();
ready.catch((error) => post('failed', { text: String(error?.message ?? error) }));

self.onmessage = async ({ data }) => {
  const { id, kind, files, entry, tests, stdin } = data;
  try {
    await ready;
    const sources = Object.entries(files).filter(([name]) => name.endsWith('.py')).map(([, source]) => source);
    await loadImports(sources, kind === 'test' ? ['pytest'] : []);
    post('status', { text: kind === 'test' ? 'Running tests…' : 'Running…' });
    stdinLines = kind === 'run' && stdin ? stdin.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n') : [];
    flush();
    const json = kind === 'test'
      ? runner.runTests(JSON.stringify(files), JSON.stringify(tests))
      : runner.runScript(JSON.stringify(files), entry);
    flush();
    post('done', { id, result: JSON.parse(json) });
  } catch (error) {
    flush();
    post('output', { stream: 'stderr', text: String(error?.message ?? error) + '\n' });
    post('done', { id, result: { crashed: true } });
  }
};
