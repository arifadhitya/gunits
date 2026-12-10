<?php

declare(strict_types=1);

namespace Gunits;

/**
 * Cermin (mirror) Core Layer `gunits` untuk sisi backend PHP/Laravel.
 *
 * Kelas ini membaca kamus yang SAMA dengan frontend (`src/data/units.json`),
 * sehingga validasi `unit_id` dan uji kesetaraan di backend identik dengan
 * hasil TypeScript tanpa menduplikasi daftar satuan dan tanpa kueri database.
 *
 * Contoh di controller Laravel:
 *
 *     use Gunits\Gunits;
 *
 *     $units = new Gunits(); // otomatis membaca <package>/src/data/units.json
 *     $request->validate([
 *         'nilai_standar.unit_id' => ['nullable', 'string', 'in:' . implode(',', $units->codes())],
 *     ]);
 */
final class Gunits
{
    /** @var array<int, array<string, mixed>> */
    private array $units;

    /** @var array<string, string> Peta alias/symbol/code ternormalisasi => code kanonik. */
    private array $index = [];

    public function __construct(?string $unitsJsonPath = null)
    {
        $path = $unitsJsonPath ?? dirname(__DIR__) . '/src/data/units.json';
        $raw = @file_get_contents($path);
        $decoded = $raw !== false ? json_decode($raw, true) : null;
        $this->units = is_array($decoded) ? $decoded : [];
        $this->buildIndex();
    }

    /**
     * Normalisasi identik dengan TypeScript `normalizeSymbol()`:
     * rapikan spasi, tukar `µ`→`u`, hapus `°`, dan kecilkan huruf (Unicode).
     */
    public static function normalize(string $input): string
    {
        $value = trim($input);
        $value = preg_replace('/\s+/u', ' ', $value) ?? $value;
        $value = str_replace(['µ', '°'], ['u', ''], $value);

        return function_exists('mb_strtolower')
            ? mb_strtolower($value, 'UTF-8')
            : strtolower($value);
    }

    private function buildIndex(): void
    {
        foreach ($this->units as $unit) {
            $code = (string) ($unit['code'] ?? '');
            if ($code === '') {
                continue;
            }

            $candidates = array_merge(
                [(string) ($unit['symbol'] ?? '')],
                array_map('strval', is_array($unit['aliases'] ?? null) ? $unit['aliases'] : []),
                [$code]
            );

            foreach ($candidates as $candidate) {
                $key = self::normalize($candidate);
                if ($key === '' || isset($this->index[$key])) {
                    continue;
                }
                $this->index[$key] = $code;
            }
        }
    }

    /** @return array<int, string> Seluruh `unit_id` kanonik. */
    public function codes(): array
    {
        return array_values(array_map(
            static fn (array $unit): string => (string) ($unit['code'] ?? ''),
            $this->units
        ));
    }

    /** @return array<int, array<string, mixed>> Seluruh entri kamus. */
    public function all(): array
    {
        return $this->units;
    }

    /** @return array<string, mixed>|null Entri kamus untuk simbol/alias/code. */
    public function resolve(string $input): ?array
    {
        $key = self::normalize($input);
        if ($key === '' || !isset($this->index[$key])) {
            return null;
        }

        $code = $this->index[$key];
        foreach ($this->units as $unit) {
            if (($unit['code'] ?? null) === $code) {
                return $unit;
            }
        }

        return null;
    }

    /** Uji kesetaraan; benar bila keduanya memetakan ke `code` yang sama. */
    public function isEquivalent(string $unitA, string $unitB): bool
    {
        $a = $this->resolve($unitA);
        $b = $this->resolve($unitB);

        return $a !== null && $b !== null && $a['code'] === $b['code'];
    }

    /** Faktor linear menuju satuan basis per kategori (paritas dengan TS). */
    private const LINEAR_FACTORS = [
        // basis: gram
        'MASS' => ['MILLIGRAM' => 0.001, 'GRAM' => 1.0, 'KILOGRAM' => 1000.0],
        // basis: liter
        'VOLUME' => ['MICROLITER' => 0.000001, 'MILLILITER' => 0.001, 'LITER' => 1.0],
        // basis: detik
        'TIME' => ['SECOND' => 1.0, 'MINUTE' => 60.0, 'HOUR' => 3600.0],
        // basis: mikroSiemens/cm
        'CONDUCTIVITY' => ['MICRO_SIEMENS_PER_CM' => 1.0, 'MILLI_SIEMENS_PER_CM' => 1000.0],
        // basis: bar
        'PRESSURE' => [
            'BAR' => 1.0,
            'MILLIBAR' => 0.001,
            'PSI' => 0.06894757293168,
            'PASCAL' => 0.00001,
            'KILOPASCAL' => 0.01,
            'MEGAPASCAL' => 10.0,
            'KGF_PER_CM2' => 0.980665,
            'MMHG' => 0.00133322387415,
        ],
        // basis: meter
        'LENGTH' => [
            'METER' => 1.0,
            'CENTIMETER' => 0.01,
            'MILLIMETER' => 0.001,
            'MICROMETER' => 0.000001,
        ],
        // basis: derajat
        'ANGLE' => [
            'DEGREE' => 1.0,
            'ARCMINUTE' => 1 / 60,
            'ARCSECOND' => 1 / 3600,
            'RADIAN' => 180.0 / M_PI,
        ],
    ];

    /**
     * Konversi nilai antar-satuan (v2), paritas dengan `convert()` TypeScript.
     * Mengembalikan `null` + peringatan log bila satuan tak dikenal atau
     * kategori tidak kompatibel.
     */
    public function convert(
        float $value,
        string $fromUnit,
        string $toUnit,
        float $conversionFactor = 0.0
    ): ?float {
        if (!is_finite($value)) {
            $this->warn('nilai bukan angka terhingga');
            return null;
        }

        $from = $this->resolve($fromUnit);
        $to = $this->resolve($toUnit);
        if ($from === null || $to === null) {
            $this->warn("satuan tidak dikenali ({$fromUnit} -> {$toUnit})");
            return null;
        }

        $fromCode = (string) $from['code'];
        $toCode = (string) $to['code'];
        if ($fromCode === $toCode) {
            return $value;
        }

        $fromCat = (string) ($from['category'] ?? '');
        $toCat = (string) ($to['category'] ?? '');

        if ($fromCat === 'TEMPERATURE' && $toCat === 'TEMPERATURE') {
            return $this->convertTemperature($value, $fromCode, $toCode);
        }

        if ($fromCat === $toCat) {
            $fromFactor = self::LINEAR_FACTORS[$fromCat][$fromCode] ?? null;
            $toFactor = self::LINEAR_FACTORS[$toCat][$toCode] ?? null;
            if ($fromFactor !== null && $toFactor !== null) {
                return ($value * $fromFactor) / $toFactor;
            }
            $this->warn("kategori {$fromCat} belum mendukung {$fromCode} -> {$toCode}");
            return null;
        }

        $tdsToEc = $fromCat === 'MASS_CONCENTRATION' && $toCat === 'CONDUCTIVITY';
        $ecToTds = $fromCat === 'CONDUCTIVITY' && $toCat === 'MASS_CONCENTRATION';
        if ($tdsToEc || $ecToTds) {
            if ($conversionFactor <= 0.0) {
                $this->warn('konversi TDS<->EC membutuhkan conversionFactor > 0');
                return null;
            }
            return $this->convertTdsEc($value, $from, $to, $conversionFactor, $tdsToEc);
        }

        $this->warn("kategori tidak kompatibel ({$fromCat} -> {$toCat})");
        return null;
    }

    private function convertTemperature(float $value, string $fromCode, string $toCode): ?float
    {
        $celsius = $this->toCelsius($value, $fromCode);

        return $celsius === null ? null : $this->fromCelsius($celsius, $toCode);
    }

    private function toCelsius(float $value, string $code): ?float
    {
        switch ($code) {
            case 'CELSIUS':
                return $value;
            case 'KELVIN':
                return $value - 273.15;
            case 'FAHRENHEIT':
                return ($value - 32) * 5 / 9;
            default:
                return null;
        }
    }

    private function fromCelsius(float $celsius, string $code): ?float
    {
        switch ($code) {
            case 'CELSIUS':
                return $celsius;
            case 'KELVIN':
                return $celsius + 273.15;
            case 'FAHRENHEIT':
                return $celsius * 9 / 5 + 32;
            default:
                return null;
        }
    }

    /**
     * @param array<string, mixed> $from
     * @param array<string, mixed> $to
     */
    private function convertTdsEc(
        float $value,
        array $from,
        array $to,
        float $factor,
        bool $tdsToEc
    ): ?float {
        if ($tdsToEc) {
            $mgL = $this->tdsToMgPerL($value, $from);
            if ($mgL === null) {
                $this->warn('satuan TDS tidak didukung untuk konversi ke EC');
                return null;
            }

            return $this->microSiemensToEc($mgL / $factor, $to);
        }

        $microSiemens = $this->ecToMicroSiemens($value, $from);
        if ($microSiemens === null) {
            $this->warn('satuan EC tidak didukung untuk konversi ke TDS');
            return null;
        }

        return $this->tdsToMgPerL($microSiemens * $factor, $to);
    }

    /** @param array<string, mixed> $unit */
    private function tdsToMgPerL(float $value, array $unit): ?float
    {
        return ($unit['code'] ?? null) === 'MG_PER_L' ? $value : null;
    }

    /** @param array<string, mixed> $unit */
    private function ecToMicroSiemens(float $value, array $unit): ?float
    {
        switch ($unit['code'] ?? null) {
            case 'MICRO_SIEMENS_PER_CM':
                return $value;
            case 'MILLI_SIEMENS_PER_CM':
                return $value * 1000;
            default:
                return null;
        }
    }

    /** @param array<string, mixed> $unit */
    private function microSiemensToEc(float $value, array $unit): ?float
    {
        switch ($unit['code'] ?? null) {
            case 'MICRO_SIEMENS_PER_CM':
                return $value;
            case 'MILLI_SIEMENS_PER_CM':
                return $value / 1000;
            default:
                return null;
        }
    }

    private function warn(string $message): void
    {
        if (function_exists('error_log')) {
            error_log('[gunits] ' . $message);
        }
    }
}
