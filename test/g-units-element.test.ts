import { beforeEach, describe, expect, it } from 'vitest';
import '../src/index';
import type { GUnitsElement } from '../src/element/g-units-element';
import type { GUnitsToken } from '../src/core/types';

function createEl(attrs: Record<string, string> = {}): GUnitsElement {
  const el = document.createElement('g-units') as GUnitsElement;
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  document.body.appendChild(el);
  return el;
}

function inputs(el: GUnitsElement): HTMLInputElement[] {
  return Array.from(el.shadowRoot!.querySelectorAll<HTMLInputElement>('input.seg-input'));
}

function lastInput(el: GUnitsElement): HTMLInputElement {
  const list = inputs(el);
  return list[list.length - 1];
}

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function press(input: HTMLInputElement, key: string): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
}

describe('<g-units>', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('tidak memicu saran saat @ tidak didahului angka', () => {
    const el = createEl({ 'gunits-json': '' });
    const input = lastInput(el);
    typeInto(input, 'sebesar @ml');
    expect(el.shadowRoot!.querySelector('.dropdown')!.innerHTML).toBe('');
    expect(el.jsonValue).toEqual([]);
  });

  it('tidak memicu saran pada alamat surel', () => {
    const el = createEl({ 'gunits-text-badge': '' });
    const input = lastInput(el);
    typeInto(input, 'lab@domain.com');
    expect(el.shadowRoot!.querySelector('.dropdown')!.innerHTML).toBe('');
  });

  it('menormalisasi koma desimal dan meng-commit item teratas via Enter', () => {
    const el = createEl({ 'gunits-json': '' });
    const input = lastInput(el);
    typeInto(input, '10,5 @ml');
    press(lastInput(el), 'Enter');

    expect(el.jsonValue).toEqual<GUnitsToken[]>([
      { raw: '10.5 mL', value: 10.5, unit_id: 'MILLILITER', symbol: 'mL' },
    ]);
  });

  it('menempelkan simbol derajat tanpa spasi (90@deg → 90°)', () => {
    const el = createEl({ 'gunits-json': '' });
    const input = lastInput(el);
    typeInto(input, '90@deg');
    press(lastInput(el), 'Tab');

    const tokens = el.jsonValue as GUnitsToken[];
    expect(tokens[0].raw).toBe('90°');
    expect(tokens[0].unit_id).toBe('DEGREE');
    expect(tokens[0].value).toBe(90);
  });

  it('mode single: @ kedua menjadi teks biasa dan hanya menyimpan satu objek', () => {
    const el = createEl({ 'gunits-json-badge': '', 'gunits-single': '' });

    typeInto(lastInput(el), '10 @ml');
    press(lastInput(el), 'Enter');
    expect((el.jsonValue as GUnitsToken).unit_id).toBe('MILLILITER');

    // @ kedua saat slot sudah terisi tidak boleh memunculkan saran
    typeInto(lastInput(el), '20 @g');
    expect(el.shadowRoot!.querySelector('.dropdown')!.innerHTML).toBe('');
    press(lastInput(el), 'Enter');

    expect((el.jsonValue as GUnitsToken).unit_id).toBe('MILLILITER');
    expect(el.textValue.startsWith('10 mL')).toBe(true);
  });

  it('atomic delete: Backspace menghapus seluruh token dan JSON real-time', () => {
    const el = createEl({ 'gunits-json': '' });

    typeInto(lastInput(el), '10 @ml');
    press(lastInput(el), 'Enter');
    expect(el.jsonValue).toEqual<GUnitsToken[]>([
      { raw: '10 mL', value: 10, unit_id: 'MILLILITER', symbol: 'mL' },
    ]);

    const trailing = lastInput(el);
    expect(trailing.value).toBe('');
    trailing.setSelectionRange(0, 0);
    press(trailing, 'Backspace');

    expect(el.jsonValue).toEqual([]);
    expect(el.textValue).toBe('');
  });

  it('badge menampilkan simbol resmi, bukan unit_id', () => {
    const el = createEl({ 'gunits-json-badge': '' });
    typeInto(lastInput(el), '25 @c');
    press(lastInput(el), 'Enter');

    const badge = el.shadowRoot!.querySelector('.badge');
    expect(badge?.textContent).toBe('25 °C');
    expect(el.shadowRoot!.textContent).not.toContain('CELSIUS');
  });

  it('mendukung alias atribut mode/limit (gaya prototipe)', () => {
    const el = createEl({ mode: 'gunits-json-badge', limit: 'gunits-single' });
    typeInto(lastInput(el), '10 @ml');
    press(lastInput(el), 'Enter');
    expect(el.shadowRoot!.querySelector('.badge')?.textContent).toBe('10 mL');

    typeInto(lastInput(el), '20 @g');
    expect(el.shadowRoot!.querySelector('.dropdown')!.innerHTML).toBe('');
    expect((el.jsonValue as GUnitsToken).unit_id).toBe('MILLILITER');
  });

  it('setSegments memuat token terstruktur', () => {
    const el = createEl({ 'gunits-json-badge': '' });
    el.setSegments([
      { type: 'text', value: 'Suhu ' },
      { type: 'token', num: '25', unitId: 'CELSIUS' },
    ]);
    expect(el.jsonValue).toEqual<GUnitsToken[]>([
      { raw: '25 °C', value: 25, unit_id: 'CELSIUS', symbol: '°C' },
    ]);
    expect(el.textValue).toBe('Suhu 25 °C');
  });

  it('atomic delete maju (Delete) menghapus token berikutnya', () => {
    const el = createEl({ 'gunits-json': '' });
    el.setSegments([
      { type: 'text', value: 'Nilai ' },
      { type: 'token', num: '10', unitId: 'MILLILITER' },
    ]);
    const first = inputs(el)[0];
    first.setSelectionRange(first.value.length, first.value.length);
    press(first, 'Delete');
    expect(el.jsonValue).toEqual([]);
    expect(el.textValue).toBe('Nilai ');
  });

  it('mendukung satuan baru hasil pengayaan (MΩ)', () => {
    const el = createEl({ 'gunits-json': '' });
    typeInto(lastInput(el), '18 @mohm');
    press(lastInput(el), 'Enter');
    const tokens = el.jsonValue as GUnitsToken[];
    expect(tokens[0].unit_id).toBe('MEGAOHM');
    expect(tokens[0].raw).toBe('18 MΩ');
  });

  it('sorotan pemicu = lasso substring (bukan seluruh input) + dropdown menempel', () => {
    const el = createEl({ 'gunits-json': '' });
    typeInto(lastInput(el), '2 @');

    const lasso = el.shadowRoot!.querySelector('.trigger-lasso');
    expect(lasso?.classList.contains('is-open')).toBe(true);
    // tidak lagi memakai highlight seluruh input lama
    expect(el.shadowRoot!.querySelector('.trigger-active')).toBeNull();

    const dropdown = el.shadowRoot!.querySelector<HTMLElement>('.dropdown');
    expect(dropdown?.classList.contains('open')).toBe(true);
    expect(dropdown?.style.top).not.toBe('');

    press(lastInput(el), 'Enter');
    expect(el.shadowRoot!.querySelector('.trigger-lasso')?.classList.contains('is-open')).toBe(false);
  });
});
