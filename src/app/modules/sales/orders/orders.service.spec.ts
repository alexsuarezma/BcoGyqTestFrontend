import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppConsts } from '@shared/AppConsts';
import { CartService } from '../cart/cart.service';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const url = 'https://api.test/api/orders';
  let service: OrdersService;
  let http: HttpTestingController;
  let reset: jasmine.Spy;

  beforeEach(() => {
    AppConsts.remoteServiceBaseUrl = 'https://api.test';
    TestBed.configureTestingModule({
      providers: [provideExperimentalZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(OrdersService);
    http = TestBed.inject(HttpTestingController);
    reset = spyOn(TestBed.inject(CartService), 'reset');
  });

  afterEach(() => http.verify());

  it('vacía el carrito tras comprar', () => {
    service.create().subscribe();
    const request = http.expectOne(url);
    expect(request.request.method).toBe('POST');
    request.flush({});
    expect(reset).toHaveBeenCalled();
  });

  it('compra cuando ya se guardaron los cambios del carrito', () => {
    TestBed.inject(CartService).update(1, 2).subscribe();
    service.create().subscribe();

    http.expectNone(url);
    http.expectOne('https://api.test/api/cart/items/1').flush({});
    http.expectOne(url).flush({});
  });

  it('conserva el carrito si la compra falla', () => {
    service.create().subscribe({ error: () => undefined });
    http.expectOne(url).flush(null, { status: 409, statusText: 'Conflict' });
    expect(reset).not.toHaveBeenCalled();
  });

  it('pide el historial paginado y el detalle', () => {
    service.list(2, 10).subscribe();
    service.get(15).subscribe();
    http.expectOne(`${url}?page=2&pageSize=10`).flush({});
    http.expectOne(`${url}/15`).flush({});
  });
});
