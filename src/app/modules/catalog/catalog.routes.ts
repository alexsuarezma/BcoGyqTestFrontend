import { Routes } from '@angular/router';

export const CATALOG_ROUTES: Routes = [
  {
    path: 'products',
    loadComponent: () => import('./products/product-list/product-list.component').then((m) => m.ProductListComponent)
  },
  {
    path: 'admin/products',
    loadComponent: () => import('./products/product-admin/product-admin.component').then((m) => m.ProductAdminComponent),
    data: { permission: 'Pages.Catalog.Products' }
  }
];
