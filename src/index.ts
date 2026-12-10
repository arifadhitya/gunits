import { GUnitsElement } from './element/g-units-element';

if (
  typeof window !== 'undefined' &&
  typeof customElements !== 'undefined' &&
  !customElements.get('g-units')
) {
  customElements.define('g-units', GUnitsElement);
}

export * from './core/types';
export * from './core/registry';
export * from './core/convert';
export { GUnitsElement };
