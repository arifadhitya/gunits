<?php

declare(strict_types=1);

/**
 * Verifikasi mirror PHP untuk cakupan v1: resolusi unit_id & kesetaraan.
 * Jalankan: php scripts/verify-php.php
 */

require __DIR__ . '/../php/Gunits.php';

use Gunits\Gunits;

$units = new Gunits();
$failures = 0;

$assert = function (string $label, bool $ok) use (&$failures): void {
    echo ($ok ? 'PASS  ' : 'FAIL  ') . $label . PHP_EOL;
    if (!$ok) {
        $failures++;
    }
};

$code = static function (Gunits $g, string $input): ?string {
    $unit = $g->resolve($input);

    return is_array($unit) ? ($unit['code'] ?? null) : null;
};

$assert('catalog has 43 units', count($units->codes()) === 43);
$assert('resolve ml -> MILLILITER', $code($units, 'ml') === 'MILLILITER');
$assert('resolve uS/cm -> MICRO_SIEMENS_PER_CM', $code($units, 'µS/cm') === 'MICRO_SIEMENS_PER_CM');
$assert('resolve mm -> MILLIMETER', $code($units, 'mm') === 'MILLIMETER');
$assert('resolve mohm -> MEGAOHM', $code($units, 'mohm') === 'MEGAOHM');
$assert('resolve tds -> MG_PER_L', $code($units, 'tds') === 'MG_PER_L');
$assert('resolve unknown -> null', $code($units, 'tidak-ada') === null);
$assert('isEquivalent mg/L = ppm', $units->isEquivalent('mg/L', 'ppm') === true);
$assert('isEquivalent tds = mg/L', $units->isEquivalent('tds', 'mg/L') === true);
$assert('isEquivalent uS/cm = µS/cm', $units->isEquivalent('µS/cm', 'uS/cm') === true);
$assert('isEquivalent NTU = FNU', $units->isEquivalent('NTU', 'FNU') === true);
$assert('isEquivalent mg/L != uS/cm', $units->isEquivalent('mg/L', 'µS/cm') === false);

echo PHP_EOL;
echo $failures === 0 ? 'ALL PHP CHECKS PASSED' . PHP_EOL : $failures . ' CHECK(S) FAILED' . PHP_EOL;
exit($failures === 0 ? 0 : 1);
