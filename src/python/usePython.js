// Owns the Python worker. One job at a time; stop() (or the time limit) terminates the
// worker and starts a fresh one, since a running Python loop can't be interrupted otherwise.
import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_OUTPUT = 200_000; // characters kept in the console

function createWorker() {
  return new Worker(new URL('./python.worker.js', import.meta.url), { type: 'module' });
}

export function usePython() {
  const [phase, setPhase] = useState('loading'); // loading | ready | running | failed
  const [status, setStatus] = useState('Starting Python…');
  const [output, setOutput] = useState([]); // [{ stream, text }]
  const [truncated, setTruncated] = useState(false);

  const worker = useRef(null);
  const workerReady = useRef(false); // the current worker has finished loading Pyodide
  const job = useRef(null); // { id, resolve, timer }
  const buffer = useRef([]);
  const size = useRef(0);
  const frame = useRef(0);

  const flushOutput = useCallback(() => {
    frame.current = 0;
    const chunks = buffer.current;
    buffer.current = [];
    if (!chunks.length) return;
    setOutput((previous) => {
      const next = [...previous];
      for (const chunk of chunks) {
        const last = next[next.length - 1];
        if (last && last.stream === chunk.stream) next[next.length - 1] = { ...last, text: last.text + chunk.text };
        else next.push(chunk);
      }
      return next;
    });
  }, []);

  const append = useCallback(
    (stream, text) => {
      if (size.current >= MAX_OUTPUT) return;
      if (size.current + text.length > MAX_OUTPUT) {
        text = text.slice(0, MAX_OUTPUT - size.current);
        setTruncated(true);
      }
      size.current += text.length;
      buffer.current.push({ stream, text });
      frame.current ||= requestAnimationFrame(flushOutput);
    },
    [flushOutput],
  );

  const finish = useCallback(
    (result) => {
      const current = job.current;
      if (!current) return;
      clearTimeout(current.timer);
      job.current = null;
      flushOutput();
      setPhase(workerReady.current ? 'ready' : 'loading');
      setStatus(workerReady.current ? 'Ready' : 'Restarting Python…');
      current.resolve(result);
    },
    [flushOutput],
  );

  const boot = useCallback(() => {
    const w = createWorker();
    worker.current = w;
    workerReady.current = false;
    w.onmessage = ({ data }) => {
      if (worker.current !== w) return;
      switch (data.type) {
        case 'status':
          setStatus(data.text);
          break;
        case 'ready':
          workerReady.current = true;
          setPhase((p) => (p === 'running' ? p : 'ready'));
          setStatus(job.current ? 'Running…' : 'Ready');
          break;
        case 'failed':
          setPhase('failed');
          setStatus(`Python could not start: ${data.text}`);
          if (job.current) finish({ crashed: true });
          break;
        case 'output':
          append(data.stream, data.text);
          break;
        case 'done':
          if (job.current?.id === data.id) finish(data.result);
          break;
        default:
      }
    };
    w.onerror = (event) => {
      if (worker.current !== w) return;
      event.preventDefault?.();
      setPhase('failed');
      setStatus(`Python could not start: ${event.message || 'the worker failed to load'}`);
      if (job.current) finish({ crashed: true });
    };
  }, [append, finish]);

  useEffect(() => {
    boot();
    return () => {
      worker.current?.terminate();
      worker.current = null;
      cancelAnimationFrame(frame.current);
    };
  }, [boot]);

  const restart = useCallback(
    (message, result) => {
      worker.current?.terminate();
      if (message) append('system', message);
      boot();
      finish(result);
    },
    [append, boot, finish],
  );

  // kind: 'run' | 'test'. Resolves with the runner's result, or { stopped | timedOut | crashed }.
  const execute = useCallback(
    (kind, payload, timeLimitSeconds) =>
      new Promise((resolve) => {
        if (job.current || !worker.current) return resolve({ crashed: true });
        buffer.current = [];
        size.current = 0;
        setOutput([]);
        setTruncated(false);
        setPhase('running');
        setStatus(kind === 'test' ? 'Running tests…' : 'Running…');
        const id = crypto.randomUUID?.() ?? String(Math.random());
        // The limit starts now, so the first Python/package download counts toward it; it is
        // generous for that reason (the default is 30 s, plus 60 s while Python is still loading).
        const limit = (timeLimitSeconds + (workerReady.current ? 0 : 60)) * 1000;
        const timer = setTimeout(
          () =>
            restart(
              `\nStopped: the code ran longer than ${timeLimitSeconds} seconds. Check for an infinite loop.\n`,
              { timedOut: true },
            ),
          limit,
        );
        job.current = { id, resolve, timer };
        worker.current.postMessage({ id, kind, ...payload });
      }),
    [restart],
  );

  const stop = useCallback(() => {
    if (job.current) restart('\nStopped.\n', { stopped: true });
  }, [restart]);

  const clear = useCallback(() => {
    setOutput([]);
    setTruncated(false);
  }, []);

  return { phase, status, output, truncated, execute, stop, clear };
}
