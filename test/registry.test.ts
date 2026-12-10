import { describe, expect, it } from 'vitest';
import {
  getUnitByCode,
  isEquivalent,
  normalizeSymbol,
  registerUnits,
  resolveUnit,
  searchUnits,
} from '../src/core/registry';
import type { UnitDef } from '../src/core/types';
import defaultUnits from '../src/data/units.json';

describe('normalizeSymbol', () => {
  it('merapatkan spasi, menukar µ→u, menghapus °, dan mengecilkan huruf', () => {
    expect(normalizeSymbol('  µS/cm ')).toBe('us/cm');
    expect(normalizeSymbol('°C')).toBe('c');
    expect(normalizeSymbol('MG/L')).toBe('mg/l');
    expect(normalizeSymbol('kgf/cm²')).toBe('kgf/cm²');
  });
});

describe('resolveUnit', () => {
  it('meresolusi simbol, alias, dan code ke unit_id kanonik', () => {
    expect(resolveUnit('mL')?.code).toBe('MILLILITER');
    expect(resolveUnit('ml')?.code).toBe('MILLILITER');
    expect(resolveUnit('uS/cm')?.code).toBe('MICRO_SIEMENS_PER_CM');
    expect(resolveUnit('ppm')?.code).toBe('MG_PER_L');
    expect(resolveUnit('FNU')?.code).toBe('NTU');
    expect(resolveUnit('deg')?.code).toBe('DEGREE');
    expect(resolveUnit('mm')?.code).toBe('MILLIMETER');
    expect(resolveUnit('µm')?.code).toBe('MICROMETER');
    expect(resolveUnit('ug')?.code).toBe('MICROGRAM');
    expect(resolveUnit('V')?.code).toBe('VOLT');
    expect(resolveUnit('mohm')?.code).toBe('MEGAOHM');
    expect(resolveUnit('rad')?.code).toBe('RADIAN');
    expect(resolveUnit('arcmin')?.code).toBe('ARCMINUTE');
    expect(resolveUnit('cc')?.code).toBe('MILLILITER');
    expect(resolveUnit('tds')?.code).toBe('MG_PER_L');
    expect(resolveUnit('torr')?.code).toBe('MMHG');
    expect(resolveUnit('sudut')?.code).toBe('DEGREE');
    expect(resolveUnit('tidak-ada')).toBeNull();
  });

  it('mengembalikan null untuk input kosong', () => {
    expect(resolveUnit('   ')).toBeNull();
  });
});

describe('isEquivalent', () => {
  it('menganggap alias setara (mg/L ≡ ppm, µS/cm ≡ uS/cm, NTU ≡ FNU ≡ FTU)', () => {
    expect(isEquivalent('mg/L', 'ppm')).toBe(true);
    expect(isEquivalent('µS/cm', 'uS/cm')).toBe(true);
    expect(isEquivalent('NTU', 'FNU')).toBe(true);
    expect(isEquivalent('NTU', 'FTU')).toBe(true);
  });

  it('menolak satuan beda kategori', () => {
    expect(isEquivalent('mg/L', 'µS/cm')).toBe(false);
    expect(isEquivalent('CELSIUS', 'BAR')).toBe(false);
  });
});

describe('kamus statis units.json', () => {
  it('setiap alias ternormalisasi hanya dimiliki tepat satu unit_id', () => {
    const owners = new Map<string, Set<string>>();

    for (const unit of defaultUnits as UnitDef[]) {
      const keys = [unit.symbol, ...unit.aliases];
      for (const raw of keys) {
        const key = normalizeSymbol(raw);
        if (!key) continue; // alias seperti "°" menjadi kosong setelah normalisasi
        if (!owners.has(key)) owners.set(key, new Set());
        owners.get(key)!.add(unit.code);
      }
    }

    const duplicates = [...owners.entries()]
      .filter(([, codes]) => codes.size > 1)
      .map(([key, codes]) => `${key} => ${[...codes].join(', ')}`);

    expect(duplicates).toEqual([]);
  });

  it('setiap code unik dan getUnitByCode bekerja', () => {
    const codes = (defaultUnits as UnitDef[]).map((u) => u.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(getUnitByCode('CELSIUS')?.symbol).toBe('°C');
    expect(getUnitByCode('NOPE')).toBeNull();
  });
});

describe('registerUnits', () => {
  it('menambahkan satuan domain baru lewat ekstensi runtime', () => {
    const ppmSuspended: UnitDef = {
      code: 'FAKE_TEST_UNIT',
      symbol: 'ftu-test',
      name: 'Fake Test Unit',
      category: 'CUSTOM_CATEGORY',
      aliases: ['ftu-test'],
      attachDirect: false,
    };
    registerUnits([ppmSuspended]);
    expect(resolveUnit('ftu-test')?.code).toBe('FAKE_TEST_UNIT');
    expect(searchUnits('ftu-test')[0]?.code).toBe('FAKE_TEST_UNIT');
  });
});

describe('kamus yang diperkaya (dari prototipe v2)', () => {
  it('memuat 43 satuan dengan kategori LENGTH & ANGLE', () => {
    expect((defaultUnits as UnitDef[]).length).toBe(43);
    const codes = new Set((defaultUnits as UnitDef[]).map((u) => u.code));
    for (const code of [
      'METER',
      'CENTIMETER',
      'MILLIMETER',
      'MICROMETER',
      'MICROGRAM',
      'VOLT',
      'MEGAOHM',
      'RADIAN',
      'ARCMINUTE',
      'ARCSECOND',
    ]) {
      expect(codes.has(code)).toBe(true);
    }
    expect(getUnitByCode('DEGREE')?.category).toBe('ANGLE');
    expect(getUnitByCode('PERCENT')?.attachDirect).toBe(true);
  });

  it('menganggap tds setara mg/L (ppm tidak dipecah)', () => {
    expect(isEquivalent('tds', 'mg/L')).toBe(true);
    expect(isEquivalent('ppm', 'mg/L')).toBe(true);
    expect(resolveUnit('ppm')?.code).toBe('MG_PER_L');
  });
});
