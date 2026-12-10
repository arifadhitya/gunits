import { createElement, useEffect, useRef } from 'react';
import '../index';
import type { GUnitsToken, UnitCategory } from '../core/types';

export interface GUnitsProps {
  /** Format keluaran: `json` (default) atau `text`. */
  mode?: 'text' | 'json';
  /** Tampilkan `highlight badge` (default `true`). */
  badge?: boolean;
  /** Batasi maksimal satu satuan (default `false` = multi). */
  single?: boolean;
  /** Batasi satuan yang ditawarkan berdasarkan kategori. */
  categories?: UnitCategory[];
  placeholder?: string;
  /** Bila diisi, komponen merender hidden input untuk form HTML tradisional. */
  name?: string;
  /** Dipanggil setiap perubahan dengan nilai yang sudah siap untuk `useForm`. */
  onChange?: (value: string | GUnitsToken | GUnitsToken[] | null) => void;
}

/**
 * Wrapper tipis `<g-units>` untuk React/Inertia.
 * Menjembatani custom event `gunits-change` ke prop `onChange` sehingga
 * langsung nyaman dipakai bersama `setData()` milik `@inertiajs/react`.
 */
export function GUnits({
  mode = 'json',
  badge = true,
  single = false,
  categories,
  placeholder,
  name,
  onChange,
}: GUnitsProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !onChange) return;

    const handler = (event: Event) => {
      onChange((event as CustomEvent).detail.value);
    };

    el.addEventListener('gunits-change', handler);
    return () => el.removeEventListener('gunits-change', handler);
  }, [onChange]);

  const modeAttr =
    mode === 'json'
      ? badge
        ? { 'gunits-json-badge': '' }
        : { 'gunits-json': '' }
      : badge
        ? { 'gunits-text-badge': '' }
        : { 'gunits-text': '' };

  const props: Record<string, unknown> = {
    ref,
    ...modeAttr,
    ...(single ? { 'gunits-single': '' } : {}),
    ...(categories && categories.length
      ? { 'gunit-categories': categories.join(',') }
      : {}),
  };
  if (placeholder) props.placeholder = placeholder;
  if (name) props.name = name;

  // `g-units` adalah elemen kustom, sehingga `createElement` dipakai agar tidak
  // memerlukan augmentasi JSX.IntrinsicElements.
  return createElement('g-units', props as any);
}
