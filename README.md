# gunits-satuan

Library satuan **universal & framework-agnostic** berbasis Web Component **`<g-units>`**. Memberi penandaan satuan (`@satuan`) di belakang angka, resolusi `unit_id` kanonik berbasis string `code`, dan uji kesetaraan (`isEquivalent`). **Bebas database** — kamus statis `units.json` menjadi satu-satunya sumber kebenaran untuk frontend (TypeScript) maupun backend (PHP).

Dapat dipakai di **HTML polos, Laravel Blade, React/Inertia, Vue, Svelte**, atau framework apa pun — tanpa adapter wajib. (Adapter React disediakan sebagai kemudahan opsional.)

## Fitur

- **Empat varian mode**: `gunits-text`, `gunits-text-badge`, `gunits-json`, `gunits-json-badge` (juga bisa via `mode="…"`).
- **Multiplisitas**: `multi` (default) atau `single` (maks. satu satuan; `@` kedua menjadi teks biasa) — juga via `limit="…"`.
- **Pemicu `@` cerdas**: hanya aktif setelah angka sah (bulat/negatif/desimal `.` atau `,`), tanpa parsing rentang otomatis.
- **Atomic token**: `Backspace`/`Delete` menghapus seluruh token sekaligus dan menyinkronkan JSON *real-time*.
- **Badge ilmiah**: hanya menampilkan angka + simbol resmi (tanpa `unit_id`) dengan font fisika serif.
- **Kamus diperkaya**: 43 satuan / 18 kategori (SI, metrologi, panjang, sudut, listrik, waktu, dsb.) + alias Indonesia.
- **Ekstensi modular**: `registerUnits()` untuk satuan domain khusus; filter per komponen via `gunit-categories`.

## Instalasi

```bash
# Dari repository Git (disarankan kunci ke tag versi)
npm install git+ssh://git@github.com/organisasi-anda/gunits-satuan.git#v1.0.0

# Selama pengembangan lokal (folder library di sebelah proyek aplikasi)
npm install ../gunits-satuan
```

`dist/` (ESM + `.d.ts`) dan `dist/gunits.global.js` (IIFE) dibangun otomatis oleh skrip `prepare` saat instalasi.

## Pakai universal — HTML polos (tanpa bundler)

Cukup muat build IIFE, lalu pakai tag `<g-units>`:

```html
<script src="node_modules/gunits-satuan/dist/gunits.global.js"></script>
<!-- atau dari CDN: https://unpkg.com/gunits-satuan/dist/gunits.global.js -->

<g-units id="ukur" mode="gunits-json-badge" limit="gunits-multi"></g-units>

<script>
  const el = document.getElementById('ukur');
  el.addEventListener('gunits-change', (e) => {
    console.log('teks:', e.detail.text);
    console.log('json:', e.detail.json);      // array { raw, value, unit_id, symbol }
  });

  // API core tersedia di global `GUnits`
  console.log('setara?', GUnits.isEquivalent('mg/L', 'ppm')); // true
</script>
```

Lihat demo interaktif siap pakai di **`examples/index.html`** (jalankan `npm install && npm run build` lalu buka file tersebut).

## Pakai ESM / bundler

```ts
import 'gunits-satuan';        // mendaftarkan elemen <g-units>
import { isEquivalent, resolveUnit } from 'gunits-satuan';
```

`import 'gunits-satuan'` sekali di entry aplikasi Anda untuk mendaftarkan elemen `<g-units>`, lalu pakai tag-nya langsung di template apa pun (Blade, Vue, dsb.).

## Adapter React (opsional)

Untuk React (termasuk Inertia) tersedia wrapper yang hanya menjembatani event `gunits-change` ke prop `onChange`. Inti library tetap framework-agnostic.

```tsx
import { useForm } from '@inertiajs/react';
import { GUnits } from 'gunits-satuan/react';

const { data, setData } = useForm({ nilai_standar: null as unknown });

<GUnits
  mode="json"
  badge
  single
  categories={['MASS_CONCENTRATION', 'CONDUCTIVITY']}
  onChange={(val) => setData('nilai_standar', val)}
/>
```

## Elemen `<g-units>`

### Atribut mode

| Atribut kanonik | Alias | Output data | Tampilan |
| :--- | :--- | :--- | :--- |
| `gunits-text` | `mode="gunits-text"` | teks | polos |
| `gunits-text-badge` | `mode="gunits-text-badge"` | teks | badge |
| `gunits-json` | `mode="gunits-json"` | JSON | polos |
| `gunits-json-badge` | `mode="gunits-json-badge"` | JSON | badge |

### Multiplisitas

- Default `gunits-multi` (bisa juga `limit="gunits-multi"`): banyak pasangan angka+satuan; JSON berbentuk array.
- `gunits-single` / `limit="gunits-single"`: maks. satu satuan; setelah terisi, `@` berikutnya menjadi teks biasa. JSON berbentuk objek tunggal atau `null`.

### Bentuk keluaran JSON

`multi` (array):

```json
[{ "raw": "100.52 mg/L", "value": 100.52, "unit_id": "MG_PER_L", "symbol": "mg/L" }]
```

`single` (objek tunggal, atau `null` bila dihapus):

```json
{ "raw": "90°", "value": 90, "unit_id": "DEGREE", "symbol": "°" }
```

### API elemen

```js
el.textValue;                 // string lengkap
el.jsonValue;                 // array (multi) | objek/null (single)
el.setSegments([              // isi dari data terstruktur
  { type: 'text', value: 'Suhu ' },
  { type: 'token', num: '25', unitId: 'CELSIUS' },
]);
el.insertTextAtCaret('10 @ml');
el.clear();
```

## API Core

```ts
import {
  resolveUnit,      // "ml" -> UnitDef | null
  isEquivalent,     // ("mg/L","ppm") -> true
  normalizeSymbol,  // "  µS/cm " -> "us/cm"
  searchUnits,      // (query, categories?) -> UnitDef[]
  registerUnits,    // daftarkan satuan domain tambahan
  getUnits,         // seluruh satuan (opsional per kategori)
  getUnitByCode,    // "CELSIUS" -> UnitDef | null
} from 'gunits-satuan';
```

`isEquivalent` **hanya** diturunkan dari `aliases` pada `units.json` (mis. `mg/L` ≡ `ppm`, `tds` ≡ `mg/L`, `µS/cm` ≡ `uS/cm`, `NTU` ≡ `FNU` ≡ `FTU`).

### Ekstensi modular

```ts
import { registerUnits } from 'gunits-satuan';

registerUnits([
  {
    code: 'CUSTOM_UNIT',
    symbol: 'cu',
    name: 'Custom Unit',
    category: 'CUSTOM',
    aliases: ['cu', 'custom'],
    attachDirect: false,
  },
]);
```

## PHP mirror & validasi backend (opsional)

`php/Gunits.php` membaca `units.json` yang sama (satu sumber kebenaran):

```php
use Gunits\Gunits;

$units = new Gunits();   // membaca <package>/src/data/units.json
$valid = $units->codes();
// Laravel: 'unit_id' => ['required', Rule::in($valid)]
// $units->isEquivalent('mg/L', 'ppm');
```

## Demo interaktif

`examples/index.html` — halaman HTML polos yang memakai `dist/gunits.global.js` (bukan reimplementasi).

## Struktur repositori

```text
src/data/units.json          # 43 satuan, satu sumber kebenaran (TS & PHP)
src/core/{types,registry}.ts
src/element/g-units-element.ts
src/react/GUnits.tsx         # adapter React opsional
src/index.ts
php/Gunits.php               # mirror backend
examples/index.html          # demo universal (IIFE)
test/                        # Vitest + jsdom
```

## Pengembangan

```bash
npm install
npm run build     # tsc (ESM + d.ts) + esbuild (IIFE dist/gunits.global.js)
npm test          # vitest run
npm run verify:php
```

## Rilis

```bash
npm version patch
git push --follow-tags
npm install git+ssh://git@github.com/organisasi-anda/gunits-satuan.git#v1.0.1
```

## Catatan cakupan v1

- Fokus v1: penandaan satuan, resolusi `unit_id`, dan `isEquivalent`.
- `convert()` **belum tersedia** di v1 (direncanakan untuk fase v2) dan tidak dipaksa masuk ke `<g-units>`.
- `ppm` sengaja tetap alias `MG_PER_L` (setara) agar bug CRM `mg/L` vs parameter `ppm` tidak berulang.


