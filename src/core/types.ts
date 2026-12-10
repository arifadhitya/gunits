/**
 * Kategori besaran satuan yang dipakai pada Modul Kalibrasi.
 * Nilai tambahan bebas didaftarkan modul lain lewat `registerUnits()`,
 * sehingga union ini tetap bersifat terbuka (lihat `(string & {})`).
 */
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
  | 'LENGTH'
  | 'ANGLE'
  | 'DIMENSIONLESS'
  | (string & {});

/** Definisi satu satuan pada kamus statis `gunits`. */
export interface UnitDef {
  /** Pengenal kanonik permanen (mis. "MILLILITER", "MG_PER_L"). Dipakai sebagai `unit_id`. */
  code: string;
  /** Simbol resmi SI/ISO untuk tampilan (mis. "mL", "°C"). */
  symbol: string;
  /** Nama panjang satuan (mis. "Milliliter"). */
  name: string;
  /** Kategori besaran. */
  category: UnitCategory;
  /**
   * Seluruh variasi penulisan yang sah. `aliases` adalah SATU-SATUNYA penentu
   * kesetaraan (`isEquivalent`) — dilarang men-hardcode grup kesetaraan di kode lain.
   */
  aliases: string[];
  /**
   * Bila `true`, simbol menempel langsung di belakang angka tanpa spasi
   * (mis. `90°`, `50%`, `30′`, `15″`).
   */
  attachDirect?: boolean;
}

/** Satu pasangan angka + satuan hasil `gunits-json`. */
export interface GUnitsToken {
  /** Teks tampilan, mis. "100.52 mg/L". */
  raw: string;
  /** Nilai numerik (koma desimal sudah dinormalisasi ke titik). */
  value: number;
  /** Kode kanonik satuan, mis. "MG_PER_L". */
  unit_id: string;
  /** Simbol resmi satuan, mis. "mg/L". */
  symbol: string;
}
