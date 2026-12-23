import { AppConsts } from '@shared/AppConsts';

/** URL de una ruta del contrato (`apiUrl('products')` → `{base}/api/products`). */
export function apiUrl(path: string): string {
  return `${AppConsts.remoteServiceBaseUrl}/api/${path}`;
}
