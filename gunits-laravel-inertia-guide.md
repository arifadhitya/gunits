# Panduan & Kerangka Repositori `gunits` untuk Laravel + Inertia

Dokumen ini berisi kerangka siap pakai untuk membangun repositori Git mandiri **`gunits`** agar dapat di-install ke proyek **Laravel + Inertia (React)** melalui `npm install` langsung dari Git, lengkap dengan kamus statis `units.json`, Core Layer, Web Component `<g-units>`, *wrapper* React `gunits/react`, dan contoh integrasi di form Inertia serta backend Laravel.

---

## 1. Struktur Direktori Repositori `gunits`

Buat satu repositori Git terpisah (misalnya `gunits`) dengan struktur berikut agar mendukung impor utama (`import 'gunits'`), *subpath* React (`import { GUnits } from 'gunits/react'`), dan kamus JSON netral (`units.json`):

```text
gunits/
├── package.json
├── tsconfig.json
├── src/
│   ├── data/
│   │   └── units.json
│   ├── core/
│   │   ├── types.ts
│   │   └── registry.ts
│   ├── element/
│   │   └── g-units-element.ts
│   ├── react/
│   │   └── GUnits.tsx
│   └── index.ts
└── dist/                  # Dihasilkan oleh `npm run build`
```

---

## 2. Konfigurasi Paket (`package.json` & `tsconfig.json`)

Agar `npm install git+...` langsung menghasilkan folder `dist/` yang siap di-bundle oleh Vite di proyek Laravel, tambahkan skrip `prepare` pada `package.json`:

```json
{
  "name": "gunits",
  "version": "1.0.0",
  "description": "Universal framework-agnostic unit tagging library with <g-units> Web Component",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    },
    "./react": {
      "types": "./dist/react/GUnits.d.ts",
      "import": "./dist/react/GUnits.js"
    },
    "./units.json": "./src/data/units.json"
  },
  "files": [
    "dist",
    "src/data/units.json"
  ],
  "scripts": {
    "build": "tsc",
    "prepare": "npm run build"
  },
  "peerDependencies": {
    "react": ">=18.0.0"
  },
  "peerDependenciesMeta": {
    "react": {
      "optional": true
    }
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "@types/react": "^18.3.0"
  }
}
```

Konfigurasi `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "declaration": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "strict": true,
    "jsx": "react-jsx",
    "skipLibCheck": true
  },
  "include": ["src/**/*"]
}
```

---

## 3. Kamus Statis Netral (`src/data/units.json`)

File `units.json` menjadi satu-satunya sumber kebenaran bagi TypeScript (frontend) maupun PHP (backend Laravel). Seluruh `code` berfungsi sebagai `unit_id` kanonik yang permanen, dan `aliases` menjadi satu-satunya penentu kesetaraan (`isEquivalent`).

```json
[
  {
    "code": "MILLIGRAM",
    "symbol": "mg",
    "name": "Milligram",
    "category": "MASS",
    "aliases": ["mg", "milligram"],
    "attachDirect": false
  },
  {
    "code": "GRAM",
    "symbol": "g",
    "name": "Gram",
    "category": "MASS",
    "aliases": ["g", "gr", "gram"],
    "attachDirect": false
  },
  {
    "code": "KILOGRAM",
    "symbol": "kg",
    "name": "Kilogram",
    "category": "MASS",
    "aliases": ["kg", "kilogram"],
    "attachDirect": false
  },
  {
    "code": "MICROLITER",
    "symbol": "µL",
    "name": "Microliter",
    "category": "VOLUME",
    "aliases": ["µL", "uL", "ul", "microliter"],
    "attachDirect": false
  },
  {
    "code": "MILLILITER",
    "symbol": "mL",
    "name": "Milliliter",
    "category": "VOLUME",
    "aliases": ["mL", "ml", "milliliter"],
    "attachDirect": false
  },
  {
    "code": "LITER",
    "symbol": "L",
    "name": "Liter",
    "category": "VOLUME",
    "aliases": ["L", "l", "liter"],
    "attachDirect": false
  },
  {
    "code": "CELSIUS",
    "symbol": "°C",
    "name": "Degree Celsius",
    "category": "TEMPERATURE",
    "aliases": ["°C", "C", "celcius", "celsius"],
    "attachDirect": false
  },
  {
    "code": "KELVIN",
    "symbol": "K",
    "name": "Kelvin",
    "category": "TEMPERATURE",
    "aliases": ["K", "kelvin"],
    "attachDirect": false
  },
  {
    "code": "FAHRENHEIT",
    "symbol": "°F",
    "name": "Degree Fahrenheit",
    "category": "TEMPERATURE",
    "aliases": ["°F", "F", "fahrenheit"],
    "attachDirect": false
  },
  {
    "code": "MG_PER_L",
    "symbol": "mg/L",
    "name": "Milligram per Liter",
    "category": "MASS_CONCENTRATION",
    "aliases": ["mg/L", "mg/l", "mgl", "ppm"],
    "attachDirect": false
  },
  {
    "code": "MICRO_SIEMENS_PER_CM",
    "symbol": "µS/cm",
    "name": "Microsiemens per Centimeter",
    "category": "CONDUCTIVITY",
    "aliases": ["µS/cm", "uS/cm", "us/cm", "microsiemens/cm"],
    "attachDirect": false
  },
  {
    "code": "MILLI_SIEMENS_PER_CM",
    "symbol": "mS/cm",
    "name": "Millisiemens per Centimeter",
    "category": "CONDUCTIVITY",
    "aliases": ["mS/cm", "ms/cm"],
    "attachDirect": false
  },
  {
    "code": "BAR",
    "symbol": "bar",
    "name": "Bar",
    "category": "PRESSURE",
    "aliases": ["bar"],
    "attachDirect": false
  },
  {
    "code": "MILLIBAR",
    "symbol": "mbar",
    "name": "Millibar",
    "category": "PRESSURE",
    "aliases": ["mbar", "millibar"],
    "attachDirect": false
  },
  {
    "code": "PSI",
    "symbol": "psi",
    "name": "Pound per Square Inch",
    "category": "PRESSURE",
    "aliases": ["psi"],
    "attachDirect": false
  },
  {
    "code": "PASCAL",
    "symbol": "Pa",
    "name": "Pascal",
    "category": "PRESSURE",
    "aliases": ["Pa", "pa", "pascal"],
    "attachDirect": false
  },
  {
    "code": "KILOPASCAL",
    "symbol": "kPa",
    "name": "Kilopascal",
    "category": "PRESSURE",
    "aliases": ["kPa", "kpa", "kilopascal"],
    "attachDirect": false
  },
  {
    "code": "MEGAPASCAL",
    "symbol": "MPa",
    "name": "Megapascal",
    "category": "PRESSURE",
    "aliases": ["MPa", "mpa", "megapascal"],
    "attachDirect": false
  },
  {
    "code": "KGF_PER_CM2",
    "symbol": "kgf/cm²",
    "name": "Kilogram-force per Square Centimeter",
    "category": "PRESSURE",
    "aliases": ["kgf/cm²", "kgf/cm2", "kg/cm2"],
    "attachDirect": false
  },
  {
    "code": "MMHG",
    "symbol": "mmHg",
    "name": "Millimeter of Mercury",
    "category": "PRESSURE",
    "aliases": ["mmHg", "mmhg"],
    "attachDirect": false
  },
  {
    "code": "NTU",
    "symbol": "NTU",
    "name": "Nephelometric Turbidity Unit",
    "category": "TURBIDITY",
    "aliases": ["NTU", "ntu", "FNU", "fnu", "FTU", "ftu"],
    "attachDirect": false
  },
  {
    "code": "NANOMETER",
    "symbol": "nm",
    "name": "Nanometer",
    "category": "WAVELENGTH",
    "aliases": ["nm", "nanometer"],
    "attachDirect": false
  },
  {
    "code": "ABSORBANCE",
    "symbol": "Abs",
    "name": "Absorbance",
    "category": "OPTICAL_DENSITY",
    "aliases": ["Abs", "abs", "OD", "od"],
    "attachDirect": false
  },
  {
    "code": "MILLIVOLT",
    "symbol": "mV",
    "name": "Millivolt",
    "category": "ELECTRIC_POTENTIAL",
    "aliases": ["mV", "mv", "millivolt"],
    "attachDirect": false
  },
  {
    "code": "OHM",
    "symbol": "Ω",
    "name": "Ohm",
    "category": "ELECTRIC_RESISTANCE",
    "aliases": ["Ω", "ohm", "Ohm"],
    "attachDirect": false
  },
  {
    "code": "RPM",
    "symbol": "rpm",
    "name": "Revolutions per Minute",
    "category": "ROTATIONAL_SPEED",
    "aliases": ["rpm", "RPM"],
    "attachDirect": false
  },
  {
    "code": "SECOND",
    "symbol": "s",
    "name": "Second",
    "category": "TIME",
    "aliases": ["s", "sec", "detik"],
    "attachDirect": false
  },
  {
    "code": "MINUTE",
    "symbol": "min",
    "name": "Minute",
    "category": "TIME",
    "aliases": ["min", "menit"],
    "attachDirect": false
  },
  {
    "code": "HOUR",
    "symbol": "h",
    "name": "Hour",
    "category": "TIME",
    "aliases": ["h", "hr", "jam"],
    "attachDirect": false
  },
  {
    "code": "PERCENT_RH",
    "symbol": "%RH",
    "name": "Percent Relative Humidity",
    "category": "HUMIDITY",
    "aliases": ["%RH", "rh", "%rh"],
    "attachDirect": false
  },
  {
    "code": "PERCENT",
    "symbol": "%",
    "name": "Percent",
    "category": "PERCENTAGE",
    "aliases": ["%", "persen", "percent"],
    "attachDirect": true
  },
  {
    "code": "DEGREE",
    "symbol": "°",
    "name": "Degree",
    "category": "DIMENSIONLESS",
    "aliases": ["°", "deg", "degree", "derajat"],
    "attachDirect": true
  },
  {
    "code": "PH",
    "symbol": "pH",
    "name": "pH",
    "category": "DIMENSIONLESS",
    "aliases": ["pH", "ph"],
    "attachDirect": false
  }
]
```

---

## 4. Core Layer (`src/core/types.ts` & `src/core/registry.ts`)

### `src/core/types.ts`

```typescript
export type UnitCategory =
  | 'MASS'
  | 'TEMPERATURE'
  | 'VOLUME'
  | 'MASS_CONCENTRATION'
  | 'CONDUCTIVITY'
  | 'PRESSURE'
  | 'TURBIDITY'
  | 'WAVELENGTH'
  | 'OPTICAL_DENSITY'
  | 'ELECTRIC_POTENTIAL'
  | 'ELECTRIC_RESISTANCE'
  | 'ROTATIONAL_SPEED'
  | 'TIME'
  | 'HUMIDITY'
  | 'PERCENTAGE'
  | 'DIMENSIONLESS'
  | (string & {});

export interface UnitDef {
  code: string;
  symbol: string;
  name: string;
  category: UnitCategory;
  aliases: string[];
  attachDirect?: boolean;
}

export interface GUnitsToken {
  raw: string;
  value: number;
  unit_id: string;
  symbol: string;
}
```

### `src/core/registry.ts`

```typescript
import defaultUnits from '../data/units.json';
import type { UnitCategory, UnitDef } from './types';

const registry: UnitDef[] = [...(defaultUnits as UnitDef[])];

export function registerUnits(customUnits: UnitDef[]): void {
  for (const unit of customUnits) {
    const idx = registry.findIndex((u) => u.code === unit.code);
    if (idx >= 0) {
      registry[idx] = unit;
    } else {
      registry.push(unit);
    }
  }
}

export function normalizeSymbol(input: string): string {
  return input
    .trim()
    .replace(/µ/g, 'u')
    .replace(/°/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function resolveUnit(input: string): UnitDef | null {
  const norm = normalizeSymbol(input);
  if (!norm) return null;

  return (
    registry.find(
      (u) =>
        normalizeSymbol(u.symbol) === norm ||
        u.code.toLowerCase() === norm ||
        u.aliases.some((alias) => normalizeSymbol(alias) === norm)
    ) ?? null
  );
}

export function isEquivalent(unitA: string, unitB: string): boolean {
  const ua = resolveUnit(unitA);
  const ub = resolveUnit(unitB);
  if (!ua || !ub) return false;
  return ua.code === ub.code;
}

export function searchUnits(query: string, categories?: UnitCategory[]): UnitDef[] {
  const q = normalizeSymbol(query);
  const pool = categories?.length
    ? registry.filter((u) => categories.includes(u.category))
    : registry;

  if (!q) return pool.slice(0, 8);

  const scored = pool
    .map((unit) => {
      const sym = normalizeSymbol(unit.symbol);
      const aliasList = unit.aliases.map(normalizeSymbol);

      if (sym === q || aliasList.includes(q)) return { unit, score: 3 };
      if (sym.startsWith(q) || aliasList.some((a) => a.startsWith(q))) {
        return { unit, score: 2 };
      }
      if (
        sym.includes(q) ||
        unit.name.toLowerCase().includes(q) ||
        aliasList.some((a) => a.includes(q))
      ) {
        return { unit, score: 1 };
      }
      return { unit, score: 0 };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.unit.symbol.length - b.unit.symbol.length);

  return scored.slice(0, 8).map((item) => item.unit);
}
```

---

## 5. Web Component `<g-units>` (`src/element/g-units-element.ts`)

Komponen ini mengimplementasikan:
1. Empat atribut mode: `gunits-text`, `gunits-text-badge`, `gunits-json`, `gunits-json-badge`.
2. Batas jumlah: bawaan `gunits-multi`, atau `gunits-single` (di mana `@` kedua otomatis menjadi teks biasa).
3. Wajib angka di depan `@` (bulat, minus di awal/setelah spasi, desimal `.` atau `,` yang dinormalisasi ke `.`), tanpa parsing rentang `20-25`.
4. Tampilan *badge* hanya menampilkan angka + simbol ilmiah dengan font fisika serif (`STIX Two Text`, `Cambria Math`, `Georgia`) — tanpa pernah menampilkan `unit_id`.
5. *Immutable atomic token* dengan *atomic delete* (`Backspace` menghapus seluruh `[10 mL]`) dan sinkronisasi JSON *real-time* lewat event `gunits-change`.

```typescript
import { searchUnits } from '../core/registry';
import type { GUnitsToken, UnitCategory, UnitDef } from '../core/types';

type Segment =
  | { type: 'text'; text: string }
  | { type: 'token'; token: GUnitsToken; attachDirect: boolean };

const TRIGGER_REGEX = /(?:^|[\s(])(-?\d+(?:[.,]\d+)?)\s*@([a-zA-Z0-9/%µ°]*)$/;

export class GUnitsElement extends HTMLElement {
  private segments: Segment[] = [{ type: 'text', text: '' }];
  private suggestions: UnitDef[] = [];
  private activeNumber = '';
  private activeTriggerIndex = -1;
  private activeSegmentIndex = -1;
  private shadow: ShadowRoot;

  static get observedAttributes() {
    return [
      'gunits-text',
      'gunits-text-badge',
      'gunits-json',
      'gunits-json-badge',
      'gunits-single',
      'gunits-multi',
      'gunit-categories',
      'placeholder',
    ];
  }

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.render();
  }

  private get isJsonMode(): boolean {
    return this.hasAttribute('gunits-json') || this.hasAttribute('gunits-json-badge');
  }

  private get useBadge(): boolean {
    return (
      this.hasAttribute('gunits-text-badge') ||
      this.hasAttribute('gunits-json-badge')
    );
  }

  private get isSingle(): boolean {
    return this.hasAttribute('gunits-single');
  }

  private get categories(): UnitCategory[] | undefined {
    const raw = this.getAttribute('gunit-categories');
    if (!raw) return undefined;
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean) as UnitCategory[];
  }

  public get textValue(): string {
    return this.segments
      .map((seg) => (seg.type === 'text' ? seg.text : seg.token.raw))
      .join('');
  }

  public get jsonValue(): GUnitsToken | GUnitsToken[] | null {
    const tokens = this.segments
      .filter((seg): seg is Extract<Segment, { type: 'token' }> => seg.type === 'token')
      .map((seg) => seg.token);

    if (this.isSingle) {
      return tokens[0] ?? null;
    }
    return tokens;
  }

  private emitChange() {
    this.dispatchEvent(
      new CustomEvent('gunits-change', {
        bubbles: true,
        composed: true,
        detail: {
          text: this.textValue,
          json: this.jsonValue,
          value: this.isJsonMode ? this.jsonValue : this.textValue,
        },
      })
    );
  }

  private tokenCount(): number {
    return this.segments.filter((s) => s.type === 'token').length;
  }

  private handleTextInput(segIndex: number, value: string) {
    this.segments[segIndex] = { type: 'text', text: value };

    // Jika gunits-single dan sudah ada 1 token, matikan pemicu @
    if (this.isSingle && this.tokenCount() >= 1) {
      this.closeSuggestions();
      this.emitChange();
      return;
    }

    const match = value.match(TRIGGER_REGEX);
    if (match) {
      const numRaw = match[1];
      const query = match[2] ?? '';
      const triggerStart = value.lastIndexOf(numRaw);
      this.activeNumber = numRaw;
      this.activeTriggerIndex = triggerStart;
      this.activeSegmentIndex = segIndex;
      this.suggestions = searchUnits(query, this.categories);
      this.renderDropdown();
    } else {
      this.closeSuggestions();
    }

    this.emitChange();
  }

  private commitUnit(unit: UnitDef) {
    if (this.activeSegmentIndex < 0) return;
    const seg = this.segments[this.activeSegmentIndex];
    if (!seg || seg.type !== 'text') return;

    const before = seg.text.slice(0, this.activeTriggerIndex);
    const normalizedNum = Number(this.activeNumber.replace(',', '.'));
    const space = unit.attachDirect ? '' : ' ';
    const raw = `${this.activeNumber.replace(',', '.')}${space}${unit.symbol}`;

    const newTokenSeg: Segment = {
      type: 'token',
      attachDirect: Boolean(unit.attachDirect),
      token: {
        raw,
        value: normalizedNum,
        unit_id: unit.code,
        symbol: unit.symbol,
      },
    };

    const nextSegments: Segment[] = [
      ...this.segments.slice(0, this.activeSegmentIndex),
      ...(before ? [{ type: 'text' as const, text: before }] : []),
      newTokenSeg,
      { type: 'text' as const, text: ' ' },
      ...this.segments.slice(this.activeSegmentIndex + 1),
    ];

    this.segments = this.normalizeSegments(nextSegments);
    this.closeSuggestions();
    this.render();
    this.focusLastInput();
    this.emitChange();
  }

  private removeTokenAt(segIndex: number) {
    this.segments.splice(segIndex, 1);
    this.segments = this.normalizeSegments(this.segments);
    this.closeSuggestions();
    this.render();
    this.focusLastInput();
    this.emitChange();
  }

  private normalizeSegments(segs: Segment[]): Segment[] {
    const merged: Segment[] = [];
    for (const seg of segs) {
      const prev = merged[merged.length - 1];
      if (seg.type === 'text' && prev?.type === 'text') {
        prev.text += seg.text;
      } else {
        merged.push(seg);
      }
    }
    if (merged.length === 0 || merged[merged.length - 1].type !== 'text') {
      merged.push({ type: 'text', text: '' });
    }
    return merged;
  }

  private closeSuggestions() {
    this.suggestions = [];
    this.activeNumber = '';
    this.activeTriggerIndex = -1;
    this.activeSegmentIndex = -1;
    const dropdown = this.shadow.querySelector('.dropdown');
    if (dropdown) dropdown.innerHTML = '';
  }

  private focusLastInput() {
    const inputs = this.shadow.querySelectorAll<HTMLInputElement>('input.seg-input');
    const last = inputs[inputs.length - 1];
    if (last) {
      last.focus();
      const len = last.value.length;
      last.setSelectionRange(len, len);
    }
  }

  private renderDropdown() {
    const dropdown = this.shadow.querySelector('.dropdown');
    if (!dropdown) return;
    if (this.suggestions.length === 0) {
      dropdown.innerHTML = '';
      return;
    }

    dropdown.innerHTML = this.suggestions
      .map((u, idx) => {
        const space = u.attachDirect ? '' : ' ';
        const preview = `${this.activeNumber.replace(',', '.')}${space}${u.symbol}`;
        return `<button type="button" class="opt ${idx === 0 ? 'top' : ''}" data-code="${u.code}">
          <span class="math-font">[${preview}]</span>
          <span class="unit-name">${u.name}</span>
        </button>`;
      })
      .join('');

    dropdown.querySelectorAll<HTMLButtonElement>('button.opt').forEach((btn, idx) => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const chosen = this.suggestions[idx];
        if (chosen) this.commitUnit(chosen);
      });
    });
  }

  private render() {
    const placeholder = this.getAttribute('placeholder') ?? 'Ketik angka lalu @satuan...';

    this.shadow.innerHTML = `
      <style>
        :host { display: block; position: relative; font-family: system-ui, sans-serif; }
        .box {
          display: flex; flex-wrap: wrap; align-items: center; gap: 4px;
          padding: 6px 10px; border: 1px solid #cbd5e1; border-radius: 6px;
          background: #fff; min-height: 38px;
        }
        .math-font {
          font-family: "STIX Two Text", "Cambria Math", "Georgia", serif;
          font-variant-numeric: lining-nums;
        }
        .badge {
          display: inline-flex; align-items: center; gap: 4px;
          padding: 2px 8px; border-radius: 999px;
          background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a;
          font-size: 14px; font-weight: 600; user-select: none;
        }
        .plain-token {
          font-size: 14px; color: #0f172a; user-select: none;
        }
        .seg-input {
          border: none; outline: none; flex: 1; min-width: 60px; font-size: 14px;
        }
        .dropdown {
          position: absolute; left: 0; right: 0; top: 100%; z-index: 50;
          margin-top: 4px; background: #fff; border: 1px solid #cbd5e1;
          border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.08);
          display: flex; flex-direction: column;
        }
        .opt {
          display: flex; justify-content: space-between; align-items: center;
          padding: 8px 12px; border: none; background: transparent; cursor: pointer;
          text-align: left; font-size: 14px;
        }
        .opt.top, .opt:hover { background: #f1f5f9; }
        .unit-name { font-size: 12px; color: #64748b; }
      </style>
      <div class="box"></div>
      <div class="dropdown"></div>
    `;

    const box = this.shadow.querySelector('.box')!;
    this.segments.forEach((seg, idx) => {
      if (seg.type === 'token') {
        const span = document.createElement('span');
        span.className = this.useBadge ? 'badge math-font' : 'plain-token math-font';
        span.textContent = seg.token.raw;
        box.appendChild(span);
      } else {
        const input = document.createElement('input');
        input.className = 'seg-input';
        input.value = seg.text;
        if (idx === 0 && this.segments.length === 1) input.placeholder = placeholder;

        input.addEventListener('input', () => this.handleTextInput(idx, input.value));
        input.addEventListener('keydown', (e) => {
          if ((e.key === 'Enter' || e.key === 'Tab') && this.suggestions.length > 0) {
            e.preventDefault();
            this.commitUnit(this.suggestions[0]);
          } else if (e.key === 'Backspace' && input.selectionStart === 0 && input.selectionEnd === 0) {
            const prev = this.segments[idx - 1];
            if (prev?.type === 'token') {
              e.preventDefault();
              this.removeTokenAt(idx - 1);
            }
          }
        });
        box.appendChild(input);
      }
    });
  }
}
```

### `src/index.ts`

```typescript
import { GUnitsElement } from './element/g-units-element';

if (typeof window !== 'undefined' && !customElements.get('g-units')) {
  customElements.define('g-units', GUnitsElement);
}

export * from './core/types';
export * from './core/registry';
export { GUnitsElement };
```

---

## 6. Wrapper React untuk Inertia `useForm` (`src/react/GUnits.tsx`)

Karena React versi 18 tidak otomatis mengikat *custom event* Web Component ke prop `onChange` standar, sediakan komponen *wrapper* tipis berikut agar langsung nyaman dipakai bersama `useForm` milik `@inertiajs/react`:

```tsx
import { useEffect, useRef } from 'react';
import '../index';
import type { GUnitsToken, UnitCategory } from '../core/types';

export interface GUnitsProps {
  mode?: 'text' | 'json';
  badge?: boolean;
  single?: boolean;
  categories?: UnitCategory[];
  placeholder?: string;
  onChange?: (value: string | GUnitsToken | GUnitsToken[] | null) => void;
}

export function GUnits({
  mode = 'json',
  badge = true,
  single = false,
  categories,
  placeholder,
  onChange,
}: GUnitsProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !onChange) return;

    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      onChange(detail.value);
    };

    el.addEventListener('gunits-change', handler);
    return () => el.removeEventListener('gunits-change', handler);
  }, [onChange]);

  const modeAttr =
    mode === 'json'
      ? badge
        ? { 'gunits-json-badge': '' }
        : { 'gunits-json': '' }
      : badge
        ? { 'gunits-text-badge': '' }
        : { 'gunits-text': '' };

  return (
    <g-units
      ref={ref}
      {...modeAttr}
      {...(single ? { 'gunits-single': '' } : {})}
      {...(categories?.length ? { 'gunit-categories': categories.join(',') } : {})}
      placeholder={placeholder}
    />
  );
}
```

---

## 7. Instalasi & Integrasi di Proyek Laravel + Inertia

### 7.1 Instalasi dari Git via `npm`

Di root proyek Laravel Anda:

```bash
# Menggunakan repository Git privat via SSH (disarankan kunci ke tag versi)
npm install git+ssh://git@github.com/organisasi-anda/gunits.git#v1.0.0

# Atau selama pengembangan lokal di sebelah folder Laravel:
npm install ../gunits
```

### 7.2 Pemakaian di Form Inertia React (`useForm`)

Daftarkan `import 'gunits';` satu kali di `resources/js/app.tsx`, lalu pakai `<GUnits />` di halaman form kalibrasi:

```tsx
import { useForm } from '@inertiajs/react';
import { GUnits } from 'gunits/react';

export default function StandardForm() {
  const { data, setData, post } = useForm({
    nilai_standar: null as any,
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

### 7.3 Validasi Ringan di Backend Laravel (Tanpa Tabel DB)

Di sisi Laravel, controller menerima payload `{ raw, value, unit_id, symbol }` secara langsung dan dapat memvalidasi `unit_id` terhadap `units.json` yang sama:

```php
$validUnitIds = collect(
    json_decode(file_get_contents(base_path('node_modules/gunits/src/data/units.json')), true)
)->pluck('code')->all();

$validated = $request->validate([
    'nilai_standar' => ['nullable', 'array'],
    'nilai_standar.value' => ['required_with:nilai_standar', 'numeric'],
    'nilai_standar.unit_id' => ['required_with:nilai_standar', Rule::in($validUnitIds)],
    'range_capacity' => ['nullable', 'string', 'max:255'],
]);
```
