import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { apiUrl } from '@shared/api/api-url';
import { Paged } from '@shared/api/paged';
import { CartService } from '../cart/cart.service';
import { Order, OrderSummary } from './order.models';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly cart = inject(CartService);

  /** Compra el carrito del usuario. Va en la cola del carrito: compra lo último que se guardó. */
  create(): Observable<Order> {
    return this.cart.inOrder(this.http.post<Order>(apiUrl('orders'), null).pipe(tap(() => this.cart.reset())));
  }

  list(page = 1, pageSize = 12): Observable<Paged<OrderSummary>> {
    return this.http.get<Paged<OrderSummary>>(apiUrl('orders'), { params: { page, pageSize } });
  }

  get(id: number): Observable<Order> {
    return this.http.get<Order>(apiUrl(`orders/${id}`));
  }
}
