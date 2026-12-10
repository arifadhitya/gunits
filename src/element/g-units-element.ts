import { searchUnits } from '../core/registry';
import type { GUnitsToken, UnitCategory, UnitDef } from '../core/types';

type TextSegment = { type: 'text'; text: string };
type TokenSegment = { type: 'token'; token: GUnitsToken; attachDirect: boolean };
type Segment = TextSegment | TokenSegment;

/**
 * Delimiter (awal string / spasi / kurung buka) + angka opsional-negatif
 * (titik atau koma) + spasi opsional + `@` + kueri tanpa spasi di akhir baris.
 * Tanda `-` hanya sah sebagai minus bila berada di awal atau setelah delimiter,
 * sehingga `20-25 @c` tidak terbaca sebagai angka negatif kedua.
 */
const TRIGGER_REGEX = /(^|[\s(])(-?\d+(?:[.,]\d+)?)\s*@([^\s@]*)$/;

const MATH_FONT = '"STIX Two Text", "Cambria Math", "Georgia", serif';

/** Basis HTMLElement yang aman untuk SSR (import tanpa DOM tidak melempar error). */
const HTMLElementBase: typeof HTMLElement =
  typeof HTMLElement !== 'undefined'
    ? HTMLElement
    : (class {} as unknown as typeof HTMLElement);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class GUnitsElement extends HTMLElementBase {
  private segments: Segment[] = [{ type: 'text', text: '' }];
  private suggestions: UnitDef[] = [];
  private activeNumber = '';
  private activeTriggerIndex = -1;
  private activeSegmentIndex = -1;
  private highlightedIndex = 0;
  private shadow!: ShadowRoot;
  private hiddenInput: HTMLInputElement | null = null;

  static get observedAttributes(): string[] {
    return [
      'gunits-text',
      'gunits-text-badge',
      'gunits-json',
      'gunits-json-badge',
      'gunits-single',
      'gunits-multi',
      'gunit-categories',
      'placeholder',
      'name',
    ];
  }

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    this.ensureHiddenInput();
    this.render();
  }

  attributeChangedCallback(): void {
    if (this.isConnected) {
      this.ensureHiddenInput();
      this.render();
    }
  }

  // ---- Mode & konfigurasi -------------------------------------------------

  private get isJsonMode(): boolean {
    return this.hasAttribute('gunits-json') || this.hasAttribute('gunits-json-badge');
  }

  private get useBadge(): boolean {
    return this.hasAttribute('gunits-text-badge') || this.hasAttribute('gunits-json-badge');
  }

  private get isSingle(): boolean {
    return this.hasAttribute('gunits-single');
  }

  private get categories(): UnitCategory[] | undefined {
    const raw = this.getAttribute('gunit-categories');
    if (!raw) return undefined;
    const list = raw.split(',').map((s) => s.trim()).filter(Boolean) as UnitCategory[];
    return list.length ? list : undefined;
  }

  /** Teks utuh yang terlihat (token dirender memakai simbol resmi). */
  public get textValue(): string {
    return this.segments
      .map((seg) => (seg.type === 'text' ? seg.text : seg.token.raw))
      .join('');
  }

  /** Keluaran terstruktur: array (multi) atau objek/null (single). */
  public get jsonValue(): GUnitsToken | GUnitsToken[] | null {
    const tokens = this.segments
      .filter((seg): seg is TokenSegment => seg.type === 'token')
      .map((seg) => seg.token);
    if (this.isSingle) return tokens[0] ?? null;
    return tokens;
  }

  private emitChange(): void {
    const value = this.isJsonMode ? this.jsonValue : this.textValue;
    this.syncHiddenInput(value);
    this.dispatchEvent(
      new CustomEvent('gunits-change', {
        bubbles: true,
        composed: true,
        detail: { text: this.textValue, json: this.jsonValue, value },
      })
    );
  }

  private ensureHiddenInput(): void {
    const name = this.getAttribute('name');
    if (!name) return;
    if (!this.hiddenInput) {
      this.hiddenInput = document.createElement('input');
      this.hiddenInput.type = 'hidden';
      this.hiddenInput.setAttribute('data-gunits-hidden', '');
      this.appendChild(this.hiddenInput);
    }
    this.hiddenInput.name = name;
  }

  private syncHiddenInput(value: unknown): void {
    if (!this.hiddenInput) return;
    if (value === null) this.hiddenInput.value = '';
    else if (typeof value === 'string') this.hiddenInput.value = value;
    else this.hiddenInput.value = JSON.stringify(value);
  }

  // ---- Interaksi ----------------------------------------------------------

  private tokenCount(): number {
    return this.segments.reduce((n, seg) => n + (seg.type === 'token' ? 1 : 0), 0);
  }

  private handleTextInput(segIndex: number, value: string, inputEl: HTMLInputElement): void {
    this.segments[segIndex] = { type: 'text', text: value };

    // Mode single: begitu satu satuan aktif, pemicu `@` dinonaktifkan (jadi teks biasa).
    if (this.isSingle && this.tokenCount() >= 1) {
      this.closeSuggestions();
      this.emitChange();
      return;
    }

    const match = value.match(TRIGGER_REGEX);
    if (match) {
      const delimiter = match[1];
      const number = match[2];
      const query = match[3] ?? '';
      const numberStart = (match.index ?? 0) + delimiter.length;

      this.activeNumber = number;
      this.activeTriggerIndex = numberStart;
      this.activeSegmentIndex = segIndex;
      this.highlightedIndex = 0;
      this.suggestions = searchUnits(query, this.categories);

      this.clearTriggerHighlight();
      inputEl.classList.add('trigger-active');
      this.renderDropdown();
    } else {
      this.closeSuggestions();
    }

    this.emitChange();
  }

  private handleKeyDown(e: KeyboardEvent, idx: number, input: HTMLInputElement): void {
    const hasSuggestions = this.suggestions.length > 0;

    if ((e.key === 'Enter' || e.key === 'Tab') && hasSuggestions) {
      e.preventDefault();
      this.commitUnit(this.suggestions[this.highlightedIndex] ?? this.suggestions[0]);
      return;
    }
    if (e.key === 'Escape' && hasSuggestions) {
      this.closeSuggestions();
      return;
    }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hasSuggestions) {
      e.preventDefault();
      this.moveHighlight(e.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (e.key === 'Backspace' && input.selectionStart === 0 && input.selectionEnd === 0) {
      const prev = this.segments[idx - 1];
      if (prev && prev.type === 'token') {
        e.preventDefault();
        this.removeTokenAt(idx - 1);
      }
    }
  }

  private moveHighlight(delta: number): void {
    const n = this.suggestions.length;
    if (!n) return;
    this.highlightedIndex = (this.highlightedIndex + delta + n) % n;
    this.renderDropdown();
  }

  private commitUnit(unit: UnitDef): void {
    if (this.activeSegmentIndex < 0 || this.activeTriggerIndex < 0) return;
    if (this.isSingle && this.tokenCount() >= 1) {
      this.closeSuggestions();
      return;
    }

    const seg = this.segments[this.activeSegmentIndex];
    if (!seg || seg.type !== 'text') return;

    const before = seg.text.slice(0, this.activeTriggerIndex);
    const normalizedNum = this.activeNumber.replace(',', '.');
    const numeric = Number(normalizedNum);
    const space = unit.attachDirect ? '' : ' ';
    const raw = `${normalizedNum}${space}${unit.symbol}`;

    const tokenSeg: TokenSegment = {
      type: 'token',
      attachDirect: Boolean(unit.attachDirect),
      token: { raw, value: numeric, unit_id: unit.code, symbol: unit.symbol },
    };

    const nextSegments: Segment[] = [...this.segments.slice(0, this.activeSegmentIndex)];
    if (before) nextSegments.push({ type: 'text', text: before });
    // Pastikan ada pemisah bila token baru berdampingan langsung dengan token sebelumnya.
    const lastSeg = nextSegments[nextSegments.length - 1];
    if (lastSeg && lastSeg.type === 'token') {
      nextSegments.push({ type: 'text', text: ' ' });
    }
    nextSegments.push(tokenSeg);
    nextSegments.push({ type: 'text', text: '' });
    nextSegments.push(...this.segments.slice(this.activeSegmentIndex + 1));

    this.segments = this.normalizeSegments(nextSegments);
    this.closeSuggestions();
    this.render();
    this.focusLastInput();
    this.emitChange();
  }

  private removeTokenAt(segIndex: number): void {
    const target = this.segments[segIndex];
    if (!target || target.type !== 'token') return;

    const next = this.segments[segIndex + 1];
    const removeCount =
      next && next.type === 'text' && (next.text === '' || next.text === ' ') ? 2 : 1;
    this.segments.splice(segIndex, removeCount);
    this.segments = this.normalizeSegments(this.segments);

    this.closeSuggestions();
    this.render();
    this.focusLastInput();
    this.emitChange();
  }

  private normalizeSegments(segs: Segment[]): Segment[] {
    const merged: Segment[] = [];
    for (const seg of segs) {
      const prev = merged[merged.length - 1];
      if (seg.type === 'text' && prev && prev.type === 'text') {
        prev.text += seg.text;
      } else if (seg.type === 'text') {
        merged.push({ type: 'text', text: seg.text });
      } else {
        merged.push(seg);
      }
    }
    const last = merged[merged.length - 1];
    if (!last || last.type !== 'text') {
      merged.push({ type: 'text', text: '' });
    }
    return merged;
  }

  // ---- Dropdown & fokus ---------------------------------------------------

  private closeSuggestions(): void {
    this.suggestions = [];
    this.activeNumber = '';
    this.activeTriggerIndex = -1;
    this.activeSegmentIndex = -1;
    this.highlightedIndex = 0;
    this.clearTriggerHighlight();
    const dropdown = this.shadow.querySelector('.dropdown');
    if (dropdown) {
      dropdown.innerHTML = '';
      dropdown.classList.remove('open');
    }
  }

  private clearTriggerHighlight(): void {
    this.shadow
      .querySelectorAll('.trigger-active')
      .forEach((el) => el.classList.remove('trigger-active'));
  }

  private renderDropdown(): void {
    const dropdown = this.shadow.querySelector('.dropdown');
    if (!dropdown) return;

    if (!this.suggestions.length) {
      dropdown.innerHTML = '';
      dropdown.classList.remove('open');
      return;
    }

    dropdown.classList.add('open');
    const num = this.activeNumber.replace(',', '.');
    dropdown.innerHTML = this.suggestions
      .map((u, idx) => {
        const space = u.attachDirect ? '' : ' ';
        const preview = `${num}${space}${u.symbol}`;
        const cls = idx === this.highlightedIndex ? 'opt active' : 'opt';
        return `<button type="button" class="${cls}" data-idx="${idx}">
          <span class="math-font">[${escapeHtml(preview)}]</span>
          <span class="unit-name">${escapeHtml(u.name)}</span>
        </button>`;
      })
      .join('');

    dropdown.querySelectorAll<HTMLButtonElement>('button.opt').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const i = Number(btn.dataset.idx);
        const chosen = this.suggestions[i];
        if (chosen) this.commitUnit(chosen);
      });
    });
  }

  private focusLastInput(): void {
    const inputs = this.shadow.querySelectorAll<HTMLInputElement>('input.seg-input');
    const last = inputs[inputs.length - 1];
    if (last) {
      last.focus();
      const len = last.value.length;
      last.setSelectionRange(len, len);
    }
  }

  // ---- Render -------------------------------------------------------------

  private styles(): string {
    return `
      :host { display: block; position: relative; font-family: system-ui, sans-serif; }
      .box {
        display: flex; flex-wrap: wrap; align-items: center; gap: 4px;
        padding: 6px 10px; border: 1px solid #cbd5e1; border-radius: 6px;
        background: #fff; min-height: 38px; box-sizing: border-box;
      }
      .box:focus-within { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.15); }
      .math-font {
        font-family: ${MATH_FONT};
        font-variant-numeric: lining-nums;
      }
      .badge {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 2px 8px; border-radius: 999px;
        background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a;
        font-size: 14px; font-weight: 600; user-select: none;
      }
      .plain-token {
        font-size: 14px; color: #0f172a; user-select: none; white-space: pre;
      }
      .seg-input {
        border: none; outline: none; flex: 1 1 60px; min-width: 60px;
        font-size: 14px; padding: 0; background: transparent;
        border-radius: 3px; box-sizing: border-box;
      }
      .seg-input.trigger-active {
        background: rgba(59,130,246,0.14);
        box-shadow: inset 0 -2px 0 #3b82f6;
      }
      .dropdown {
        position: absolute; left: 0; right: 0; top: 100%; z-index: 50;
        margin-top: 4px; background: #fff; border: 1px solid #cbd5e1;
        border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.08);
        display: none; flex-direction: column; max-height: 240px; overflow-y: auto;
      }
      .dropdown.open { display: flex; }
      .opt {
        display: flex; justify-content: space-between; align-items: center;
        gap: 12px; padding: 8px 12px; border: none; background: transparent;
        cursor: pointer; text-align: left; font-size: 14px; width: 100%;
      }
      .opt.active, .opt:hover { background: #f1f5f9; }
      .unit-name { font-size: 12px; color: #64748b; }
    `;
  }

  private render(): void {
    const placeholder = this.getAttribute('placeholder') ?? 'Ketik angka lalu @satuan...';

    this.shadow.innerHTML = `
      <style>${this.styles()}</style>
      <div class="box" part="box"></div>
      <div class="dropdown" part="dropdown"></div>
    `;

    const box = this.shadow.querySelector('.box');
    if (!box) return;

    this.segments.forEach((seg, idx) => {
      if (seg.type === 'token') {
        const span = document.createElement('span');
        span.className = this.useBadge ? 'badge math-font' : 'plain-token math-font';
        span.setAttribute('part', 'token');
        span.setAttribute('data-token', seg.token.unit_id);
        span.textContent = seg.token.raw;
        box.appendChild(span);
      } else {
        const input = document.createElement('input');
        input.className = 'seg-input';
        input.type = 'text';
        input.value = seg.text;
        input.dataset.index = String(idx);
        if (idx === this.segments.length - 1) input.placeholder = placeholder;
        input.addEventListener('input', () => this.handleTextInput(idx, input.value, input));
        input.addEventListener('keydown', (e) => this.handleKeyDown(e, idx, input));
        box.appendChild(input);
      }
    });
  }
}
