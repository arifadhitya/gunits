# gunits

Library satuan universal berbasis **Web Component `<g-units>`** yang *framework-agnostic* dan **bebas database**. Memberi penandaan satuan (`@satuan`) di belakang angka, resolusi `unit_id` kanonik berbasis string `code`, serta validasi kesetaraan (`isEquivalent`) untuk frontend (React/Inertia) dan backend (PHP/Laravel) dari **satu sumber kebenaran** `units.json`.

## Fitur

- **Empat varian mode**: `gunits-text`, `gunits-text-badge`, `gunits-json`, `gunits-json-badge`.
- **Multiplisitas**: `multi` (default) atau `single` (maksimal satu satuan; `@` kedua menjadi teks biasa, tanpa error).
- **Pemicu `@` cerdas**: hanya aktif setelah angka sah (bulat/negatif/desimal `.` atau `,`), tanpa parsing rentang otomatis.
- **Atomic token**: Backspace menghapus seluruh `[10 mL]` sekaligus dan menyinkronkan JSON secara *real-time*.
- **Badge ilmiah**: hanya menampilkan angka + simbol resmi (tanpa `unit_id`) dengan font fisika serif.
- **Ekstensi modular**: `registerUnits()` untuk satuan domain khusus; filter per komponen via `gunit-categories`.

## Instalasi

```bash
# Dari repository Git (disarankan kunci ke tag versi)
npm install git+ssh://git@github.com/organisasi-anda/gunits.git#v1.0.0

# Selama pengembangan lokal (folder library di sebelah proyek Laravel)
npm install ../gunits
```

`dist/` dibangun otomatis oleh skrip `prepare` saat instalasi.

## Pemakaian di Laravel + Inertia (React)

Daftarkan sekali di `resources/js/app.tsx`:

```ts
import 'gunits';
```

Lalu pakai wrapper React di halaman form:

```tsx
import { useForm } from '@inertiajs/react';
import { GUnits } from 'gunits/react';

export default function StandardForm() {
  const { data, setData, post } = useForm({
    nilai_standar: null as unknown,
    range_capacity: '',
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); post('/calibration/standards'); }}>
      <label>Nilai Standar (JSON + Badge + Single)</label>
      <GUnits
        mode="json"
        badge
        single
        categories={['MASS_CONCENTRATION', 'CONDUCTIVITY']}
        onChange={(val) => setData('nilai_standar', val)}
      />

      <label>Rentang Kapasitas (Text + Badge + Multi)</label>
      <GUnits
        mode="text"
        badge
        categories={['PRESSURE']}
        onChange={(val) => setData('range_capacity', String(val ?? ''))}
      />

      <button type="submit">Simpan</button>
    </form>
  );
}
```

Tanpa React pun cukup impor `gunits` lalu pakai tag `<g-units gunits-json-badge gunits-single></g-units>`; dengarkan event `gunits-change` (`event.detail.value`).

### Bentuk keluaran JSON

`multi` (array):

```json
[{ "raw": "100.52 mg/L", "value": 100.52, "unit_id": "MG_PER_L", "symbol": "mg/L" }]
```

`single` (objek tunggal, atau `null` bila dihapus):

```json
{ "raw": "100.52 mg/L", "value": 100.52, "unit_id": "MG_PER_L", "symbol": "mg/L" }
```

## API Core Layer

```ts
import {
  resolveUnit,      // "ml" -> UnitDef | null
  isEquivalent,     // ("mg/L", "ppm") -> true
  normalizeSymbol,  // "  µS/cm " -> "us/cm"
  searchUnits,      // (query, categories?) -> UnitDef[]
  registerUnits,    // daftarkan satuan domain tambahan
  getUnits,         // seluruh satuan (opsional per kategori)
  getUnitByCode,    // "CELSIUS" -> UnitDef | null
} from 'gunits';
```

`isEquivalent` **hanya** diturunkan dari properti `aliases` pada `units.json`
(mis. `mg/L` ≡ `ppm`, `µS/cm` ≡ `uS/cm`, `NTU` ≡ `FNU` ≡ `FTU`), sehingga tidak
ada grup kesetaraan yang di-hardcode.

### Ekstensi modular

```ts
import { registerUnits } from 'gunits';

registerUnits([
  {
    code: 'CUSTOM_UNIT',
    symbol: 'cu',
    name: 'Custom Unit',
    category: 'CUSTOM_CATEGORY',
    aliases: ['cu', 'custom'],
    attachDirect: false,
  },
]);
```

## Konversi antar-satuan (v2) — `convert()`

```ts
import { convert } from 'gunits';

// linear intra-besaran
convert(1, 'bar', 'kPa');   // 100
convert(1, 'h', 's');       // 3600
convert(1, 'kg', 'g');      // 1000

// suhu (afin)
convert(25, '°C', 'K');     // 298.15
convert(212, '°F', '°C');   // 100

// lintas-besaran TDS ↔ EC (butuh conversionFactor dari CoA/sertifikat)
convert(100.52, 'mg/L', 'µS/cm', { conversionFactor: 0.481 });  // ≈ 208.98
convert(1420, 'µS/cm', 'mg/L', { conversionFactor: 0.9732 });    // ≈ 1381.944
```

`convert()` mengembalikan `null` (disertai `console.warn`) bila satuan tak dikenal,
kategori tidak kompatibel (mis. `bar` → `kg`), atau `conversionFactor` tidak diberikan
untuk konversi TDS↔EC. Mirror PHP menyediakan perilaku yang sama:
`$units->convert(1, 'bar', 'kPa')`.

## Validasi backend Laravel

Gunakan mirror PHP agar `unit_id` dari payload `gunits-json` tervalidasi terhadap
`units.json` yang sama (tanpa kueri database):

```php
use Gunits\Gunits;
use Illuminate\Validation\Rule;

$units = new Gunits(); // membaca <package>/src/data/units.json
$validUnitIds = $units->codes();

$validated = $request->validate([
    'nilai_standar'            => ['nullable', 'array'],
    'nilai_standar.value'      => ['required_with:nilai_standar', 'numeric'],
    'nilai_standar.unit_id'    => ['required_with:nilai_standar', Rule::in($validUnitIds)],
    'range_capacity'           => ['nullable', 'string', 'max:255'],
]);
```

## Struktur repositori

```text
src/
├── data/units.json          # satu sumber kebenaran (dipakai TS & PHP)
├── core/{types,registry}.ts # Core Layer tanpa DOM
├── element/g-units-element.ts
├── react/GUnits.tsx         # wrapper React untuk Inertia useForm
└── index.ts
php/Gunits.php               # mirror backend untuk validasi & isEquivalent
test/                        # unit test (Vitest + jsdom)
```

## Pengembangan

```bash
npm install
npm run build     # tsc -> dist/
npm test          # vitest run
```

## Rilis

```bash
npm version patch   # atau minor / major
git push --follow-tags
# di proyek konsumen:
npm install git+ssh://git@github.com/organisasi-anda/gunits.git#v1.0.1
```

## Catatan cakupan v1

- Fokus v1: penandaan satuan, resolusi `unit_id`, dan `isEquivalent`.
- Konversi matematis `convert(value, fromUnit, toUnit, options?)` tersedia di Core Layer (v2)
  dan **tidak** dipaksa masuk ke komponen UI `<g-units>`.
- Pemicu `@` pada mode `single` otomatis nonaktif setelah satu satuan terpilih,
  sehingga `@` kedua diperlakukan sebagai teks biasa (tanpa popup/error merah).

