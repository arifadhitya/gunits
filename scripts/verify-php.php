<?php

declare(strict_types=1);

/**
 * Verifikasi paritas mirror PHP terhadap hasil yang diharapkan pada TS.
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

$close = static function (?float $actual, float $expected, float $epsilon = 1e-6): bool {
    return $actual !== null && abs($actual - $expected) < $epsilon;
};

$assert('MASS 1kg->g = 1000', $close($units->convert(1, 'kg', 'g'), 1000));
$assert('VOLUME 1L->mL = 1000', $close($units->convert(1, 'L', 'ml'), 1000));
$assert('TIME 1h->s = 3600', $close($units->convert(1, 'h', 's'), 3600));
$assert('COND 1mS/cm->uS/cm = 1000', $close($units->convert(1, 'mS/cm', 'uS/cm'), 1000));
$assert('PRESSURE 1bar->kPa = 100', $close($units->convert(1, 'bar', 'kPa'), 100));
$assert('PRESSURE 1bar->psi ~ 14.5038', $close($units->convert(1, 'bar', 'psi'), 14.5038, 1e-3));
$assert('PRESSURE 1kgf/cm2->bar = 0.980665', $close($units->convert(1, 'kgf/cm2', 'bar'), 0.980665));
$assert('TEMP 25C->K = 298.15', $close($units->convert(25, '°C', 'K'), 298.15));
$assert('TEMP 212F->C = 100', $close($units->convert(212, '°F', '°C'), 100));
$assert('TDS 100.52mg/L->uS/cm ~ 208.98', $close($units->convert(100.52, 'mg/L', 'µS/cm', 0.481), 208.98, 1e-2));
$assert('EC 1420uS/cm->mg/L ~ 1381.944', $close($units->convert(1420, 'µS/cm', 'mg/L', 0.9732), 1381.944, 1e-3));
$assert('same 5 bar->BAR = 5', $close($units->convert(5, 'bar', 'BAR'), 5));
$assert('unknown -> null', $units->convert(1, 'foo', 'bar') === null);
$assert('incompatible BAR->KILOGRAM -> null', $units->convert(1, 'BAR', 'KILOGRAM') === null);
$assert('missing factor -> null', $units->convert(1, 'mg/L', 'µS/cm') === null);
$assert('isEquivalent mg/L = ppm', $units->isEquivalent('mg/L', 'ppm') === true);
$assert('isEquivalent NTU = FNU', $units->isEquivalent('NTU', 'FNU') === true);
$assert('isEquivalent mg/L != uS/cm', $units->isEquivalent('mg/L', 'µS/cm') === false);
$assert('LENGTH 1m->cm = 100', $close($units->convert(1, 'm', 'cm'), 100));
$assert('LENGTH 1m->mm = 1000', $close($units->convert(1, 'm', 'mm'), 1000));
$assert('LENGTH 1000000um->m = 1', $close($units->convert(1000000, 'µm', 'm'), 1));
$assert('ANGLE 180deg->rad ~ pi', $close($units->convert(180, 'deg', 'rad'), M_PI, 1e-6));
$assert('ANGLE 1deg->arcmin = 60', $close($units->convert(1, 'deg', 'arcmin'), 60));
$assert('ANGLE 1arcmin->arcsec = 60', $close($units->convert(1, 'arcmin', 'arcsec'), 60));
$assert('catalog has 43 units', count($units->codes()) === 43);
$assert('resolve mm -> MILLIMETER', ($units->resolve('mm')['code'] ?? null) === 'MILLIMETER');
$assert('resolve mohm -> MEGAOHM', ($units->resolve('mohm')['code'] ?? null) === 'MEGAOHM');
$assert('isEquivalent tds = mg/L', $units->isEquivalent('tds', 'mg/L') === true);

echo PHP_EOL;
echo $failures === 0 ? 'ALL PHP CHECKS PASSED' . PHP_EOL : $failures . ' CHECK(S) FAILED' . PHP_EOL;
exit($failures === 0 ? 0 : 1);
