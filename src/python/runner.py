"""Runs inside Pyodide (browser worker and scripts/check.mjs).

Two entry points, both taking JSON strings and returning a JSON string:
  run_script(files_json, entry)   execute one file as __main__
  run_tests(files_json, tests_json)   run pytest on the given test files

Every call starts from a clean working directory, so files and imported
modules from a previous run never leak into the next one.
"""

import base64
import contextlib
import importlib
import io
import json
import os
import runpy
import shutil
import sys
import time
import traceback

WORK = "/home/pyodide/work"
os.environ["MPLBACKEND"] = "Agg"
sys.dont_write_bytecode = True


def _rel(text):
    """Show paths relative to the working directory, as students know them."""
    return str(text).replace(WORK + "/", "")


def _clean_report(text):
    """Drop pytest/importlib frames (paths outside the working directory) from a pytest report."""
    kept, skipping = [], False
    for line in _rel(text).splitlines():
        if line and not line[0].isspace() and not line.startswith("E "):
            skipping = line.startswith(("/", "<frozen"))
        if not skipping:
            kept.append(line)
    return "\n".join(kept)


def _prepare(files):
    for name, module in list(sys.modules.items()):
        path = getattr(module, "__file__", None) or ""
        if path.startswith(WORK + "/"):
            del sys.modules[name]
    os.chdir("/")
    shutil.rmtree(WORK, ignore_errors=True)
    os.makedirs(WORK)
    for name, content in files.items():
        path = os.path.normpath(os.path.join(WORK, name))
        if not path.startswith(WORK + "/"):
            continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(content)
    os.chdir(WORK)
    while WORK in sys.path:
        sys.path.remove(WORK)
    sys.path.insert(0, WORK)
    importlib.invalidate_caches()


def _setup_matplotlib(files):
    """Use the Agg backend and make plt.show() a no-op; figures are collected afterwards."""
    if not any("matplotlib" in source for name, source in files.items() if name.endswith(".py")):
        return
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        plt.close("all")
        plt.show = lambda *args, **kwargs: None
    except ImportError:
        pass


def _figures():
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None:
        return []
    images = []
    for number in plt.get_fignums():
        buffer = io.BytesIO()
        plt.figure(number).savefig(buffer, format="png", dpi=100, bbox_inches="tight")
        images.append(base64.b64encode(buffer.getvalue()).decode("ascii"))
    plt.close("all")
    return images


def _student_traceback(error):
    """A traceback with only the frames from the student's files."""
    frames = [f for f in traceback.extract_tb(error.__traceback__) if f.filename.startswith(WORK + "/")]
    lines = []
    if frames:
        lines.append("Traceback (most recent call last):\n")
        lines.extend(traceback.format_list(frames))
    lines.extend(traceback.format_exception_only(type(error), error))
    text = _rel("".join(lines))
    if isinstance(error, EOFError):
        text += (
            "\nHint: the program called input() but there was no more input. "
            "Type the values it needs, one per line, in the Program input box.\n"
        )
    return text


def run_script(files_json, entry):
    files = json.loads(files_json)
    _prepare(files)
    _setup_matplotlib(files)
    ok = True
    started = time.perf_counter()
    try:
        runpy.run_path(os.path.join(WORK, entry), run_name="__main__")
    except SystemExit as exit_:
        if exit_.code not in (None, 0):
            ok = False
            sys.stderr.write(f"SystemExit: {exit_.code}\n")
    except BaseException as error:  # noqa: BLE001 - report anything the student's code raises
        ok = False
        sys.stdout.flush()
        sys.stderr.write(_student_traceback(error))
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
    return json.dumps({"ok": ok, "seconds": time.perf_counter() - started, "figures": _figures()})


class _Collector:
    """pytest plugin that records one entry per test, with points and a readable name."""

    def __init__(self):
        self.tests = []
        self.errors = []
        self._by_id = {}

    def pytest_configure(self, config):
        config.addinivalue_line("markers", "points(n): points awarded when the test passes (default 1)")

    def pytest_collectreport(self, report):
        if report.failed:
            self.errors.append({"where": _rel(report.nodeid), "message": _clean_report(report.longreprtext)})

    def pytest_collection_modifyitems(self, items):
        for item in items:
            marker = item.get_closest_marker("points")
            points = float(marker.args[0]) if marker and marker.args else 1.0
            function = getattr(item, "function", None)
            doc = (getattr(function, "__doc__", None) or "").strip()
            name = doc.splitlines()[0].strip() if doc else item.originalname.removeprefix("test_").replace("_", " ")
            callspec = getattr(item, "callspec", None)
            if callspec is not None:
                name += f" [{callspec.id}]"
            entry = {
                "id": item.nodeid,
                "name": name,
                "points": points,
                "outcome": "not run",
                "message": "",
                "output": "",
                "seconds": 0.0,
            }
            self._by_id[item.nodeid] = entry
            self.tests.append(entry)

    def pytest_runtest_logreport(self, report):
        entry = self._by_id.get(report.nodeid)
        if entry is None:
            return
        entry["seconds"] += report.duration
        if report.when == "call":
            entry["output"] = _rel(report.capstdout + report.capstderr)
        if report.failed:
            entry["outcome"] = "failed" if report.when == "call" else "error"
            entry["message"] = _clean_report(report.longreprtext)
        elif report.skipped:
            entry["outcome"] = "skipped"
            entry["message"] = _rel(report.longrepr[2]) if isinstance(report.longrepr, tuple) else ""
        elif report.when == "call" and entry["outcome"] == "not run":
            entry["outcome"] = "passed"


def run_tests(files_json, tests_json):
    import pytest

    files = json.loads(files_json)
    tests = json.loads(tests_json)
    _prepare(files)
    _setup_matplotlib(files)
    collector = _Collector()
    log = io.StringIO()
    started = time.perf_counter()
    args = ["-q", "-p", "no:cacheprovider", "-p", "no:faulthandler", "--capture=sys", "--tb=short", "-rN", *tests]
    with contextlib.redirect_stdout(log), contextlib.redirect_stderr(log):
        exit_code = pytest.main(args, plugins=[collector])
    _figures()  # close figures the tests created
    return json.dumps(
        {
            "exitCode": int(exit_code),
            "seconds": time.perf_counter() - started,
            "tests": collector.tests,
            "errors": collector.errors,
            "log": _rel(log.getvalue()),
        }
    )
