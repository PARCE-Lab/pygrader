# PyGrader

Python assignments that run entirely in the browser, in the style of MATLAB Grader. Students open a link,
write their code, run it, check it with the assignment's pytest tests, and download a `.py` file to hand in
on the university platform (Canvas, etc.). Nothing to install, and no server: it is a static site on GitHub Pages.

Python runs through [Pyodide](https://pyodide.org) (CPython compiled to WebAssembly). NumPy, Matplotlib,
pandas, SciPy and the rest of the [Pyodide packages](https://pyodide.org/en/stable/usage/packages-in-pyodide.html)
load automatically when the code imports them. PyTorch is not available.

## Setup

Node.js 20 or newer.

```
npm install
npm run dev        # http://localhost:5173/ (shows drafts and assignment problems)
npm run check      # validate assignments and run their tests in Node
npm run build      # production build in dist/
npm run preview    # serve dist/ at http://localhost:4173/
```

## What students see

- **Catalog** (`#/`): assignments grouped by course, with type, due date, and their own progress.
- **Assignment** (`#/a/<id>`): instructions, editor, **Run** (Ctrl+Enter), **Run tests** (Ctrl+Shift+Enter),
  **Stop**, a *Program input* box for `input()`, an output console with Matplotlib figures, and test results.
- **Submit**: name + VCU ID, then **Download** saves the file with a comment header:

  ```python
  # ===== PyGrader submission =====
  # Assignment: Strings and Input (strings-quiz)
  # Course: EGMN 405
  # Student: Ada Lovelace
  # VCU ID: V01234567
  # Downloaded: 11/13/2026, 8:14:33 PM (America/New_York)
  # Tests: 5 of 6 passed, 6 of 8 points (in-browser check, not a grade)
  # ===== end of PyGrader header =====
  ```

  The header is only comments, so the file still imports normally under your own tests. **Open file**
  loads a downloaded file back into the editor (removing the header), e.g. to continue on another computer.

Code is autosaved in the browser (localStorage), per assignment.

## Creating an assignment

```
npm run new -- my-assignment quiz      # type: exercise | quiz | exam
```

This creates `assignments/my-assignment/` (published) and `solutions/my-assignment/` (private, git-ignored),
marked as a draft. An assignment folder contains:

| File | Purpose |
|---|---|
| `meta.json` | Title, type, and settings (below). |
| `instructions.md` | Markdown shown to students. Images in the folder can be referenced as `![alt](figure.png)`. |
| `submission.py` | Starter code; the file students edit and download (name set by `submissionFile`). |
| `test_*.py` | pytest tests. They import the student's module, e.g. `from submission import add`. |
| anything else | Support files (CSV data, helper modules) copied next to the student's code; students can view them. |

`meta.json`:

| Field | Default | Meaning |
|---|---|---|
| `title` | required | Shown in the catalog and on the page. |
| `type` | `"exercise"` | `exercise`, `quiz`, or `exam`. Sets the defaults for `showTests` and `feedback`. |
| `course`, `summary` | `""` | Catalog grouping and one-line description. |
| `due` | none | Shown to students, e.g. `"2026-12-04T23:59"`. Not enforced: the platform you collect files on enforces deadlines. |
| `order` | `0` | Sort order within a course. |
| `draft` | `false` | Drafts appear only on `npm run dev`, never on the published site. |
| `submissionFile` | `"submission.py"` | The student's file. Tests import it by this name. |
| `showTests` | exercise: `true`, quiz/exam: `false` | Whether students can open the test files. |
| `feedback` | exercise/quiz: `"full"`, exam: `"names"` | `full`: names + failure messages; `names`: pass/fail per test; `score`: total only. |
| `timeLimit` | `30` | Seconds before a run or test run is stopped (infinite loops). |

In tests, `@pytest.mark.points(3)` sets a test's points (default 1), and the first line of the docstring is
the name students see. Parametrized tests count each case separately.

Put a reference solution in `solutions/<id>/` (same file name as `submissionFile`) and run
`npm run check -- <id>`: it confirms the tests load against the starter code and that the solution passes all
of them. Then remove `"draft": true` and push.

### Important: tests are not secret

Everything in `assignments/` is shipped to the browser, so a determined student can read the test code even when
`showTests` is false, and the score in the downloaded header is reported by the student's browser. Treat the
in-browser tests as feedback. For grading, run your own (possibly additional, private) tests on the files students
submit.

## Deployment

`.github/workflows/deploy.yml` runs `npm run check` and `npm run build` and deploys `dist/` on every push to
`main`. In the repository settings, set **Pages → Source** to **GitHub Actions**. The site is then at
`https://<owner>.github.io/<repo>/` (for example `https://parce-lab.github.io/pygrader/`).

The build uses relative paths and hash URLs, so it works under any path. To link from the lab website, point at
the catalog or straight at an assignment: `https://parce-lab.github.io/pygrader/#/a/strings-quiz`.

Branding (title, organization, link back to the lab website, student-ID label and format) is in `src/config.js`.
