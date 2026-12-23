import { ParamMap, Params } from '@angular/router';

export const PAGE_SIZE = 12;

/** Filtros de la pantalla; viven en la URL. */
export interface ProductFilters {
  search: string;
  categoryId: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
}

export const NO_FILTERS: ProductFilters = { search: '', categoryId: null, minPrice: null, maxPrice: null, inStock: false };

/** Lo que no se puede leer de la URL (escrita a mano) se ignora. */
export function readFilters(params: ParamMap): ProductFilters & { page: number } {
  const number = (key: string) => {
    const value = params.get(key)?.trim();
    return value && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  };
  const whole = (key: string) => {
    const value = number(key);
    return value && Number.isInteger(value) ? value : null;
  };
  let minPrice = number('minPrice');
  let maxPrice = number('maxPrice');
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    minPrice = maxPrice = null;
  }

  return {
    search: params.get('search') ?? '',
    categoryId: whole('categoryId'),
    minPrice,
    maxPrice,
    inStock: params.get('inStock') === 'true',
    page: whole('page') ?? 1
  };
}

/** Sólo los filtros con valor, para que la URL quede limpia. */
export function toQueryParams(filters: ProductFilters, page = 1): Params {
  const search = filters.search.trim();
  return {
    ...(search && { search }),
    ...(filters.categoryId !== null && { categoryId: String(filters.categoryId) }),
    ...(filters.minPrice !== null && { minPrice: String(filters.minPrice) }),
    ...(filters.maxPrice !== null && { maxPrice: String(filters.maxPrice) }),
    ...(filters.inStock && { inStock: 'true' }),
    ...(page > 1 && { page: String(page) })
  };
}
