import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base + hash routing: the build works at any path (GitHub Pages project site,
  // a sub-folder of another site, or a local file server) without a 404.html fallback.
  base: './',
  // The Python worker is a module worker that loads Pyodide with import().
  worker: { format: 'es' },
});
