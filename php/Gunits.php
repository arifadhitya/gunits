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

}
