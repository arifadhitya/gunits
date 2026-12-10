import { describe, expect, it } from 'vitest';
import { convert } from '../src/core/convert';

describe('convert — intra-besaran', () => {
  it('MASS (mg ↔ g ↔ kg)', () => {
    expect(convert(1, 'kg', 'g')).toBe(1000);
    expect(convert(500, 'mg', 'g')).toBe(0.5);
    expect(convert(2, 'g', 'mg')).toBe(2000);
  });

  it('VOLUME (µL ↔ mL ↔ L)', () => {
    expect(convert(1, 'L', 'ml')).toBe(1000);
    expect(convert(250, 'µL', 'mL')).toBe(0.25);
    expect(convert(0.5, 'L', 'uL')).toBe(500000);
  });

  it('TIME (s ↔ min ↔ h)', () => {
    expect(convert(1, 'h', 's')).toBe(3600);
    expect(convert(90, 'min', 'h')).toBe(1.5);
    expect(convert(30, 's', 'min')).toBe(0.5);
  });

  it('CONDUCTIVITY (µS/cm ↔ mS/cm)', () => {
    expect(convert(1, 'mS/cm', 'µS/cm')).toBe(1000);
    expect(convert(500, 'uS/cm', 'mS/cm')).toBe(0.5);
  });

  it('PRESSURE (melalui bar)', () => {
    expect(convert(1, 'bar', 'kPa')).toBeCloseTo(100, 6);
    expect(convert(1, 'bar', 'psi')).toBeCloseTo(14.5038, 3);
    expect(convert(1, 'kgf/cm²', 'bar')).toBeCloseTo(0.980665, 6);
    expect(convert(1, 'MPa', 'bar')).toBeCloseTo(10, 6);
    expect(convert(760, 'mmHg', 'bar')).toBeCloseTo(1.01325, 4);
    expect(convert(101.325, 'kPa', 'mmHg')).toBeCloseTo(760, 1);
  });
});

describe('convert — suhu (afin)', () => {
  it('°C ↔ K ↔ °F', () => {
    expect(convert(25, '°C', 'K')).toBeCloseTo(298.15, 6);
    expect(convert(25, '°C', '°F')).toBeCloseTo(77, 6);
    expect(convert(212, '°F', '°C')).toBeCloseTo(100, 6);
    expect(convert(0, 'K', '°C')).toBeCloseTo(-273.15, 6);
    expect(convert(300, 'K', '°F')).toBeCloseTo(80.33, 2);
  });
});

describe('convert — TDS ↔ EC (butuh conversionFactor)', () => {
  it('mg/L → µS/cm memakai faktor CoA (100.52 / 0.481 ≈ 208.98)', () => {
    expect(convert(100.52, 'mg/L', 'µS/cm', { conversionFactor: 0.481 })).toBeCloseTo(208.98, 2);
  });

  it('µS/cm → mg/L memakai faktor CoA (1420 × 0.9732 ≈ 1382.00)', () => {
    expect(convert(1420, 'µS/cm', 'mg/L', { conversionFactor: 0.9732 })).toBeCloseTo(1381.944, 3);
  });

  it('mendukung EC dalam mS/cm', () => {
    expect(convert(0.20898, 'mS/cm', 'mg/L', { conversionFactor: 0.481 })).toBeCloseTo(100.52, 2);
  });

  it('mengembalikan null bila conversionFactor tidak diberikan', () => {
    expect(convert(100, 'mg/L', 'µS/cm')).toBeNull();
    expect(convert(100, 'mg/L', 'µS/cm', { conversionFactor: 0 })).toBeNull();
  });
});

describe('convert — guard & edge case', () => {
  it('mengembalikan nilai asal bila satuan sama', () => {
    expect(convert(5, 'bar', 'BAR')).toBe(5);
    expect(convert(12, 'ppm', 'mg/L')).toBe(12);
  });

  it('mengembalikan null untuk satuan tak dikenal', () => {
    expect(convert(1, 'foo', 'bar')).toBeNull();
  });

  it('mengembalikan null untuk kategori tak kompatibel (BAR → KILOGRAM)', () => {
    expect(convert(1, 'BAR', 'KILOGRAM')).toBeNull();
  });

  it('mengembalikan null untuk nilai bukan angka', () => {
    expect(convert(Number.NaN, 'bar', 'kPa')).toBeNull();
  });
});

describe('convert — LENGTH & ANGLE (satuan baru)', () => {
  it('LENGTH (m ↔ cm ↔ mm ↔ µm)', () => {
    expect(convert(1, 'm', 'cm')).toBeCloseTo(100, 6);
    expect(convert(1, 'm', 'mm')).toBeCloseTo(1000, 6);
    expect(convert(1000000, 'µm', 'm')).toBeCloseTo(1, 6);
  });

  it('ANGLE (deg ↔ rad ↔ arcmin ↔ arcsec)', () => {
    expect(convert(180, 'deg', 'rad')).toBeCloseTo(Math.PI, 6);
    expect(convert(1, 'deg', 'arcmin')).toBeCloseTo(60, 6);
    expect(convert(1, 'arcmin', 'arcsec')).toBeCloseTo(60, 6);
    expect(convert(1, 'rad', 'deg')).toBeCloseTo(57.2957795, 4);
  });
});
