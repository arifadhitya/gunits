# gunits-satuan

Library satuan **universal & framework-agnostic** berbasis Web Component **`<g-units>`**: penandaan satuan (`@satuan`) di belakang angka, `unit_id` kanonik berbasis string `code`, dan uji kesetaraan (`isEquivalent`). **Tanpa database** — kamus statis `units.json` menjadi satu-satunya sumber kebenaran (TypeScript & PHP).

Bisa dipakai di HTML polos, Laravel Blade, React/Inertia, Vue, Svelte, atau framework apa pun.

## Instalasi

```bash
npm install git+ssh://git@github.com/organisasi-anda/gunits-satuan.git#v1.0.0
```

`dist/` (ESM) dan `dist/gunits.global.js` (IIFE) dibangun otomatis saat instalasi.

## Quick start

**HTML polos** (tanpa bundler):

```html
<script src="node_modules/gunits-satuan/dist/gunits.global.js"></script>

<g-units mode="gunits-json-badge" limit="gunits-multi"></g-units>

<script>
  document.querySelector('g-units').addEventListener('gunits-change', (e) => {
    console.log(e.detail.text, e.detail.json);
  });
</script>
```

**React / Inertia** (opsional):

```tsx
import { GUnits } from 'gunits-satuan/react';

<GUnits mode="json" badge single onChange={(v) => setData('nilai_standar', v)} />
```

**ESM / core**:

```ts
import 'gunits-satuan';
import { isEquivalent } from 'gunits-satuan';
```

## Fitur singkat

- 4 varian mode: `gunits-text` / `gunits-json` (× `-badge`), bisa juga `mode="…"`.
- `gunits-multi` (default) atau `gunits-single`, bisa juga `limit="…"`.
- Pemicu `@satuan` cerdas, atomic delete, dan badge simbol ilmiah.
- 43 satuan, 18 kategori, alias Indonesia; `isEquivalent` dari `aliases`.
- Filter kategori (`gunit-categories`) dan ekstensi `registerUnits()`.

## Dokumentasi

Panduan lengkap (atribut, bentuk JSON, API core, ekstensi, mirror PHP): **[docs/USAGE.md](docs/USAGE.md)**.
Demo interaktif: `examples/index.html` (jalankan `npm install && npm run build`).

## Pengembangan

```bash
npm install
npm run build   # ESM + IIFE
npm test
```

## Lisensi

MIT
