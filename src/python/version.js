// Pin the version: a new Pyodide release can change package versions under students mid-semester.
// Keep the `pyodide` devDependency in package.json at the same version (scripts/check.mjs uses it).
export const PYODIDE_VERSION = '314.0.7';
export const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
