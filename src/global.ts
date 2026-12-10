import * as gunits from './index';

/**
 * Entry build IIFE: mengekspos seluruh API ke `globalThis.GUnits`
 * (di browser: `window.GUnits`), sehingga bisa dipakai via `<script src>`
 * tanpa bundler. `import './index'` sekaligus mendaftarkan `<g-units>`.
 */
const api = gunits as unknown as Record<string, unknown>;

if (typeof globalThis !== 'undefined') {
  (globalThis as unknown as Record<string, unknown>).GUnits = api;
}

export {};
