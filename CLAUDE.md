# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

PyGrader: a static, browser-only Python assignment tool (MATLAB Grader style) for GitHub Pages. Students edit code, run it and its pytest tests in Pyodide, and download a `.py` file to submit on the university platform. There is no backend. React 19 + Vite 8, plain JavaScript/JSX, CodeMirror 6, `marked`. No linter or JS test suite. README.md is the instructor-facing guide (assignment format, meta.json fields).

## Commands

```
npm run dev                      # dev server; also shows drafts and assignments with problems
npm run build                    # production build to dist/
npm run preview                  # serve dist/
npm run check                    # validate all assignments + run their tests in Pyodide (Node)
npm run check -- <id> [<id>...]  # only these assignments; --no-python skips running tests
npm run new -- <id> [exercise|quiz|exam]   # scaffold assignments/<id>/ and solutions/<id>/
```

`npm run check` is the closest thing to a test suite: it exercises `src/python/runner.py` for real. It needs network access the first time a package outside the `pyodide` npm package is imported. On Windows, heredocs with quotes in the Bash tool have failed to parse here; write files with the Write tool instead.

## Architecture

- **Routing**: hash routes in `src/App.jsx` (`#/` catalog, `#/a/<id>` assignment) with `base: './'` in `vite.config.js`, so the build works under any GitHub Pages path and the lab website (separate repo, `PARCE-Lab/webpage`) can deep-link to assignments. Don't switch to path routing without adding a 404 fallback. `AssignmentPage` is lazy-loaded because CodeMirror is large.
- **Assignments** are folders in `/assignments/<id>/`, bundled at build time by `import.meta.glob` in `src/lib/assignments.js` (text as `?raw`, images as `?url`). `src/lib/schema.js` (`buildAssignment`) turns a `{path: text}` map into the assignment object and lists `problems`; it is shared with Node (`scripts/read-assignments.mjs`), so `npm run check` and the site apply the same rules. Type defaults (`showTests`, `feedback`) live in `ASSIGNMENT_TYPES`. Drafts and assignments with problems are hidden in production builds.
- **Python execution**: `src/python/python.worker.js` (module Web Worker) loads Pyodide from jsDelivr at the version pinned in `src/python/version.js`; the `pyodide` devDependency in package.json must match it exactly (used by `check.mjs`). Packages load on demand from each `.py` file's imports. `usePython.js` owns the worker: one job at a time; Stop and the per-assignment `timeLimit` terminate the worker and boot a new one (no SharedArrayBuffer interrupts, since GitHub Pages can't set COOP/COEP headers). `workerReady` tracks the real load state separately from the job state.
- **runner.py** is the single Python entry point for both the browser and `check.mjs`: `run_script(files_json, entry)` and `run_tests(files_json, tests_json)` return JSON. Each call wipes `/home/pyodide/work` and purges modules loaded from it. A pytest plugin (`_Collector`) records per-test outcome, `@pytest.mark.points(n)`, docstring first line as display name, captured output, and collection errors; `_clean_report` strips pytest/importlib frames. Matplotlib is forced to Agg and figures come back as base64 PNGs. Stdin for `input()` comes from the "Program input" box (worker `setStdin`, echoed as `stdin` stream).
- **Files Python sees**: `filesForRun` = support files + student code; `filesForTests` adds the test files (`schema.js`).
- **Submission**: `src/lib/submission.js` builds the downloaded file: a comment header between fixed BEGIN/END marker lines (student name/ID, timestamp, last test summary only if it ran on the exact current code), then the code. `stripHeader` removes it when a file is opened back in. Student name/ID format comes from `src/config.js`.
- **Storage**: localStorage via `src/lib/storage.js` (`pygrader:code:<id>`, `pygrader:test:<id>`, `pygrader:stdin:<id>`, `pygrader:student`), always guarded.
- **Styling**: single `src/styles.css`; colors are tokens on `:root` with a `prefers-color-scheme: dark` override, and the editor theme reads `--code-*` tokens. Workspace layout uses grid areas (`info`, `code`, `submit`), stacking below 900px.

## Constraints

- Everything in `assignments/` is public in the bundle; hidden tests are not secret, and the score in the download header is self-reported. Reference solutions go in `solutions/` (git-ignored), never in `assignments/`.
- Deployment: `.github/workflows/deploy.yml` runs `npm run check` and `npm run build` on push to `main`; Pages source must be "GitHub Actions".
