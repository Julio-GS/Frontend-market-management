import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { PosSearchResultsList } from './pos-search-results-list';

describe('PosSearchResultsList', () => {
  it('renderiza productos devueltos por API en el combobox desktop', () => {
    const onSelect = vi.fn();

    const markup = renderToStaticMarkup(
      <PosSearchResultsList
        listboxId="pos-search-results"
        query="F"
        highlightedIndex={0}
        products={[
          {
            id: 'prod-fiambreria',
            codigo: 'F',
            codigo_barras: 'F',
            detalle: 'FIAMBRERÍA (precio manual)',
            categoria_id: null,
            precio_venta: 0,
            stock: 1,
            stock_minimo: 0,
            activo: true,
            es_codigo_especial: true,
            requiere_precio_manual: true,
          },
        ]}
        onSelect={onSelect}
      />
    );

    expect(markup).toContain('role="listbox"');
    expect(markup).toContain('role="option"');
    expect(markup).toContain('FIAMBRERÍA (precio manual)');
    expect(markup).toContain('Precio manual');
    expect(markup).toContain('F · Código');
    expect(markup).not.toContain('$0');
  });

  it('renderiza productos API de precio fijo con precio final en resultados desktop', () => {
    const markup = renderToStaticMarkup(
      <PosSearchResultsList
        listboxId="pos-search-results"
        query="yer"
        highlightedIndex={-1}
        products={[
          {
            id: 'prod-yerba',
            codigo: 'Y1',
            codigo_barras: null,
            detalle: 'Yerba',
            categoria_id: null,
            precio_venta: 1200,
            stock: 5,
            stock_minimo: 1,
            activo: true,
          },
        ]}
        onSelect={vi.fn()}
      />
    );

    expect(markup).toContain('Yerba');
    expect(markup).toContain('Y1 · Nombre');
    expect(markup).toContain('$');
    expect(markup).toContain('1.200');
    expect(markup).not.toContain('Precio manual');
  });

  it('deshabilita resultados con stock cero cuando el producto maneja stock', () => {
    const markup = renderToStaticMarkup(
      <PosSearchResultsList
        listboxId="pos-search-results"
        query="sin stock"
        highlightedIndex={0}
        products={[
          {
            id: 'prod-managed-empty',
            codigo: 'M0',
            codigo_barras: null,
            detalle: 'Producto sin stock',
            categoria_id: null,
            precio_venta: 100,
            stock: 0,
            stock_minimo: 0,
            maneja_stock: true,
            activo: true,
          },
        ]}
        onSelect={vi.fn()}
      />
    );

    expect(markup).toContain('disabled=""');
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).toContain('Sin stock');
  });
});
