import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { apiUrl } from '@shared/api/api-url';
import { Cart } from './cart.models';

const EMPTY_CART: Cart = { items: [], totalQuantity: 0, subtotal: 0, discountRate: 0, discount: 0, total: 0 };

/** El carrito es el que devuelve la API: aquí no se calcula nada. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<Cart | null>(null);

  /** `null` mientras no se haya cargado. */
  readonly cart = this.state.asReadonly();
  readonly totalQuantity = computed(() => this.state()?.totalQuantity ?? 0);

  load(): Observable<Cart> {
    return this.keep(this.http.get<Cart>(apiUrl('cart')));
  }

  add(productId: number, quantity = 1): Observable<Cart> {
    return this.keep(this.http.post<Cart>(apiUrl('cart/items'), { productId, quantity }));
  }

  /** `quantity` es la cantidad final. */
  update(productId: number, quantity: number): Observable<Cart> {
    return this.keep(this.http.put<Cart>(apiUrl(`cart/items/${productId}`), { quantity }));
  }

  remove(productId: number): Observable<Cart> {
    return this.keep(this.http.delete<Cart>(apiUrl(`cart/items/${productId}`)));
  }

  clear(): Observable<void> {
    return this.http.delete<void>(apiUrl('cart')).pipe(tap(() => this.reset()));
  }

  /** Deja el carrito vacío sin llamar a la API (la compra ya lo vació). */
  reset(): void {
    this.state.set(EMPTY_CART);
  }

  private keep(request: Observable<Cart>): Observable<Cart> {
    return request.pipe(tap((cart) => this.state.set(cart)));
  }
}
