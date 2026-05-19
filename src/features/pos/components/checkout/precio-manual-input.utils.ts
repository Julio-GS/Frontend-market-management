const CATEGORIAS_PRECIO_MANUAL = ['F', 'V', 'P', 'C'];

export function requiresPrecioManual(categoria: string | null): boolean {
  if (!categoria) return false;
  return CATEGORIAS_PRECIO_MANUAL.includes(categoria.toUpperCase());
}
