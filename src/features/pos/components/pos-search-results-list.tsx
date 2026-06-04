import type { Producto } from '../../../lib/api/productos-api';

import { formatARS } from '../utils/format-currency';
import {
  buildSearchResultViewModel,
  normalizeProductData,
} from '../hooks/use-pos-state.utils';

interface PosSearchResultsListProps {
  listboxId: string;
  query: string;
  highlightedIndex: number;
  products: Producto[];
  onSelect: (product: Producto) => void;
}

export function PosSearchResultsList({
  listboxId,
  query,
  highlightedIndex,
  products,
  onSelect,
}: PosSearchResultsListProps) {
  return (
    <div id={listboxId} role="listbox" className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-border bg-card shadow-md">
      {products.map((product, index) => {
        const normalized = normalizeProductData(product);
        const resultView = buildSearchResultViewModel(product, query);

        return (
          <button
            key={product.id}
            id={`pos-search-option-${index}`}
            role="option"
            aria-selected={highlightedIndex === index}
            aria-disabled={!resultView.selectable}
            disabled={!resultView.selectable}
            className={`flex w-full items-center justify-between px-4 py-2 text-left hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent ${highlightedIndex === index ? 'bg-muted' : ''}`}
            onClick={() => onSelect(product)}
          >
            <div className="flex flex-col">
              <span className="text-sm font-medium text-card-foreground">
                {normalized.name}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {resultView.secondaryLabel} · {resultView.matchLabel}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {resultView.requiresManualPrice && (
                <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                  Precio manual
                </span>
              )}
              {!resultView.selectable && (
                <span className="rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                  Sin stock
                </span>
              )}
              <span className="font-mono text-sm font-semibold text-card-foreground">
                {resultView.requiresManualPrice ? resultView.priceLabel : formatARS(normalized.unitPrice)}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
