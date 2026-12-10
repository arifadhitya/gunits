import { resolveUnit } from './registry';
import type { UnitDef } from './types';

export interface ConvertOptions {
  /**
   * Faktor konversi TDS↔EC yang disuntikkan dari sertifikat/CoA pabrikan.
   * Rumus: `EC = TDS / conversionFactor` dan `TDS = EC × conversionFactor`.
   * Contoh: CRM CPAchem 100 ppm → 100.52 mg/L dengan faktor 0.481 → 208.98 µS/cm.
   */
  conversionFactor?: number;
}

/**
 * Faktor linear menuju satuan basis per kategori.
 * `nilai_basis = nilai_unit × factor[unit]`, sehingga
 * `hasil = (nilai × factor[from]) / factor[to]`.
 */
const LINEAR_FACTORS: Record<string, Record<string, number>> = {
  // basis: gram
  MASS: {
    MILLIGRAM: 0.001,
    GRAM: 1,
    KILOGRAM: 1000,
  },
  // basis: liter
  VOLUME: {
    MICROLITER: 0.000001,
    MILLILITER: 0.001,
    LITER: 1,
  },
  // basis: detik
  TIME: {
    SECOND: 1,
    MINUTE: 60,
    HOUR: 3600,
  },
  // basis: mikroSiemens/cm
  CONDUCTIVITY: {
    MICRO_SIEMENS_PER_CM: 1,
    MILLI_SIEMENS_PER_CM: 1000,
  },
  // basis: bar
  PRESSURE: {
    BAR: 1,
    MILLIBAR: 0.001,
    PSI: 0.06894757293168,
    PASCAL: 0.00001,
    KILOPASCAL: 0.01,
    MEGAPASCAL: 10,
    KGF_PER_CM2: 0.980665,
    MMHG: 0.00133322387415,
  },
  // basis: meter
  LENGTH: {
    METER: 1,
    CENTIMETER: 0.01,
    MILLIMETER: 0.001,
    MICROMETER: 0.000001,
  },
  // basis: derajat
  ANGLE: {
    DEGREE: 1,
    ARCMINUTE: 1 / 60,
    ARCSECOND: 1 / 3600,
    RADIAN: 180 / Math.PI,
  },
};

function warn(message: string): void {
  if (typeof console !== 'undefined' && typeof console.warn === 'function') {
    console.warn(`[gunits] ${message}`);
  }
}

function toCelsius(value: number, code: string): number | null {
  switch (code) {
    case 'CELSIUS':
      return value;
    case 'KELVIN':
      return value - 273.15;
    case 'FAHRENHEIT':
      return ((value - 32) * 5) / 9;
    default:
      return null;
  }
}

function fromCelsius(celsius: number, code: string): number | null {
  switch (code) {
    case 'CELSIUS':
      return celsius;
    case 'KELVIN':
      return celsius + 273.15;
    case 'FAHRENHEIT':
      return (celsius * 9) / 5 + 32;
    default:
      return null;
  }
}

function convertTemperature(value: number, fromCode: string, toCode: string): number | null {
  const celsius = toCelsius(value, fromCode);
  if (celsius === null) return null;
  return fromCelsius(celsius, toCode);
}

function tdsToMgPerL(value: number, unit: UnitDef): number | null {
  // Hanya mg/L (≡ ppm) yang tersedia pada kategori MASS_CONCENTRATION.
  return unit.code === 'MG_PER_L' ? value : null;
}

function ecToMicroSiemens(value: number, unit: UnitDef): number | null {
  switch (unit.code) {
    case 'MICRO_SIEMENS_PER_CM':
      return value;
    case 'MILLI_SIEMENS_PER_CM':
      return value * 1000;
    default:
      return null;
  }
}

function microSiemensToEc(value: number, unit: UnitDef): number | null {
  switch (unit.code) {
    case 'MICRO_SIEMENS_PER_CM':
      return value;
    case 'MILLI_SIEMENS_PER_CM':
      return value / 1000;
    default:
      return null;
  }
}

function convertTdsEc(
  value: number,
  from: UnitDef,
  to: UnitDef,
  factor: number,
  tdsToEc: boolean
): number | null {
  if (tdsToEc) {
    const mgL = tdsToMgPerL(value, from);
    if (mgL === null) {
      warn(`convert: satuan TDS ${from.code} tidak didukung untuk konversi ke EC`);
      return null;
    }
    const microSiemens = mgL / factor;
    const result = microSiemensToEc(microSiemens, to);
    if (result === null) {
      warn(`convert: satuan EC ${to.code} tidak didukung untuk konversi dari TDS`);
    }
    return result;
  }

  const microSiemens = ecToMicroSiemens(value, from);
  if (microSiemens === null) {
    warn(`convert: satuan EC ${from.code} tidak didukung untuk konversi ke TDS`);
    return null;
  }
  return tdsToMgPerL(microSiemens * factor, to);
}

/**
 * Mengonversi nilai antar-satuan (v2). Mengembalikan `null` (disertai
 * peringatan log) bila satuan tidak dikenali atau kategori tidak kompatibel —
 * dilarang mengembalikan nilai asal secara diam-diam.
 *
 * Cakupan:
 * - Intra-besaran: MASS, VOLUME, TIME, CONDUCTIVITY, dan PRESSURE (via `bar`).
 * - TEMPERATURE: °C ↔ K ↔ °F (afin, bukan linear).
 * - Lintas-besaran TDS ↔ EC memakai `options.conversionFactor`.
 */
export function convert(
  value: number,
  fromUnit: string,
  toUnit: string,
  options: ConvertOptions = {}
): number | null {
  if (!Number.isFinite(value)) {
    warn(`convert: nilai bukan angka terhingga (${value})`);
    return null;
  }

  const from = resolveUnit(fromUnit);
  const to = resolveUnit(toUnit);
  if (!from || !to) {
    warn(`convert: satuan tidak dikenali (${fromUnit} -> ${toUnit})`);
    return null;
  }

  if (from.code === to.code) return value;

  if (from.category === 'TEMPERATURE' && to.category === 'TEMPERATURE') {
    const result = convertTemperature(value, from.code, to.code);
    if (result === null) {
      warn(`convert: suhu ${from.code} -> ${to.code} tidak didukung`);
    }
    return result;
  }

  if (from.category === to.category) {
    const table = LINEAR_FACTORS[from.category as string];
    const fromFactor = table?.[from.code];
    const toFactor = table?.[to.code];
    if (fromFactor != null && toFactor != null) {
      return (value * fromFactor) / toFactor;
    }
    warn(`convert: kategori ${from.category} belum mendukung ${from.code} -> ${to.code}`);
    return null;
  }

  const tdsToEc = from.category === 'MASS_CONCENTRATION' && to.category === 'CONDUCTIVITY';
  const ecToTds = from.category === 'CONDUCTIVITY' && to.category === 'MASS_CONCENTRATION';
  if (tdsToEc || ecToTds) {
    const factor = options.conversionFactor;
    if (!factor || factor <= 0) {
      warn('convert: konversi TDS↔EC membutuhkan options.conversionFactor > 0');
      return null;
    }
    return convertTdsEc(value, from, to, factor, tdsToEc);
  }

  warn(`convert: kategori tidak kompatibel (${from.category} -> ${to.category})`);
  return null;
}
