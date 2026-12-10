import defaultUnits from '../data/units.json';
import type { UnitCategory, UnitDef } from './types';

/**
 * Registri inti. Dimulai dari kamus statis `units.json` lalu dapat diperluas
 * secara runtime oleh modul domain lain melalui `registerUnits()`.
 */
const registry: UnitDef[] = [...(defaultUnits as UnitDef[])];

/**
 * Mendaftarkan satuan domain tambahan. Bila `code` sudah ada, entri lama
 * digantikan (upsert); bila belum ada, entri baru ditambahkan.
 */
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

/**
 * Menormalisasi penulisan simbol/alias sebelum pencocokan:
 * - memangkas spasi tepi dan merapatkan spasi ganda,
 * - mengganti seluruh `µ` (micro sign U+00B5) menjadi `u`,
 * - menghapus karakter derajat `°`,
 * - mengubah huruf menjadi huruf kecil.
 */
export function normalizeSymbol(input: string): string {
  return input
    .trim()
    .replace(/µ/g, 'u')
    .replace(/°/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/** Mengembalikan seluruh satuan pada registri (opsional difilter kategori). */
export function getUnits(categories?: UnitCategory[]): UnitDef[] {
  if (!categories?.length) return [...registry];
  return registry.filter((u) => categories.includes(u.category));
}

/** Mencari definisi satuan berdasarkan `code` kanonik. */
export function getUnitByCode(code: string): UnitDef | null {
  return registry.find((u) => u.code === code) ?? null;
}

/**
 * Meresolusi teks bebas (simbol, alias, atau `code`) menjadi `UnitDef`.
 * Mengembalikan `null` bila tidak ada kecocokan.
 */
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

/**
 * Menguji kesetaraan dua satuan. Benar bila keduanya terpetakan ke `code`
 * kanonik yang sama (mis. `mg/L` ≡ `ppm`, `NTU` ≡ `FNU` ≡ `FTU`).
 */
export function isEquivalent(unitA: string, unitB: string): boolean {
  const ua = resolveUnit(unitA);
  const ub = resolveUnit(unitB);
  if (!ua || !ub) return false;
  return ua.code === ub.code;
}

/**
 * Mencari satuan untuk daftar saran `@satuan`.
 * Skor: kecocokan persis (3) > awalan (2) > substring/nama (1).
 * Hasil dibatasi maksimal 8 item, terurut dari skor tertinggi.
 */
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
      const name = unit.name.toLowerCase();

      if (sym === q || aliasList.includes(q)) return { unit, score: 3 };
      if (sym.startsWith(q) || aliasList.some((a) => a.startsWith(q))) {
        return { unit, score: 2 };
      }
      if (sym.includes(q) || name.includes(q) || aliasList.some((a) => a.includes(q))) {
        return { unit, score: 1 };
      }
      return { unit, score: 0 };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.unit.symbol.length - b.unit.symbol.length);

  return scored.slice(0, 8).map((item) => item.unit);
}
