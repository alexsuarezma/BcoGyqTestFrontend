import { Routes } from '@angular/router';

export const SALES_ROUTES: Routes = [
  {
    path: 'cart',
    loadComponent: () => import('./cart/cart-page/cart-page.component').then((m) => m.CartPageComponent)
  },
  {
    path: 'checkout',
    loadComponent: () => import('./orders/checkout-page/checkout-page.component').then((m) => m.CheckoutPageComponent)
  },
  {
    path: 'orders',
    loadComponent: () => import('./orders/order-list/order-list.component').then((m) => m.OrderListComponent)
  },
  {
    path: 'orders/:id',
    loadComponent: () => import('./orders/order-detail/order-detail.component').then((m) => m.OrderDetailComponent)
  }
];
