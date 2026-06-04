import { describe, expect, it } from 'vitest';

import {
  buildSearchErrorMessages,
  shouldClearSearch,
} from './use-pos-state.search';
import { POS_TEMPORARY_DEFAULT_CAJA_ID } from './use-pos-state.utils';

describe('use-pos-state search helpers', () => {
  it('marca query vacía o whitespace para limpiar resultados', () => {
    expect(shouldClearSearch('')).toBe(true);
    expect(shouldClearSearch('   ')).toBe(true);
    expect(shouldClearSearch('f')).toBe(false);
  });

  it('expone hasta 2 mensajes de validación para feedback inline', () => {
    expect(buildSearchErrorMessages(['a', 'b', 'c'])).toEqual(['a', 'b']);
    expect(buildSearchErrorMessages([])).toEqual([]);
  });

  it('centraliza el caja_id temporal real para checkout POS', () => {
    expect(POS_TEMPORARY_DEFAULT_CAJA_ID).toBe('798db609-ef72-482a-9fa7-ca7c5693cb87');
  });
});
