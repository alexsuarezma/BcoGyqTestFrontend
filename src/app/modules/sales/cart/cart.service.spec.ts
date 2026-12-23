import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppConsts } from '@shared/AppConsts';
import { Cart } from './cart.models';
import { CartService } from './cart.service';

describe('CartService', () => {
  const url = 'https://api.test/api/cart';
  const cart = (totalQuantity: number) => ({ totalQuantity }) as Cart;
  let service: CartService;
  let http: HttpTestingController;

  beforeEach(() => {
    AppConsts.remoteServiceBaseUrl = 'https://api.test';
    TestBed.configureTestingModule({
      providers: [provideExperimentalZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CartService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const respond = (method: string, path: string, body: unknown, response: Cart) => {
    const request = http.expectOne(url + path);
    expect(request.request.method).toBe(method);
    expect(request.request.body).toEqual(body);
    request.flush(response);
  };

  it('guarda el carrito que devuelve cada operación', () => {
    expect(service.cart()).toBeNull();

    service.load().subscribe();
    respond('GET', '', null, cart(1));
    expect(service.totalQuantity()).toBe(1);

    service.add(7).subscribe();
    respond('POST', '/items', { productId: 7, quantity: 1 }, cart(2));
    expect(service.totalQuantity()).toBe(2);

    service.update(7, 5).subscribe();
    respond('PUT', '/items/7', { quantity: 5 }, cart(5));
    expect(service.totalQuantity()).toBe(5);

    service.remove(7).subscribe();
    respond('DELETE', '/items/7', null, cart(0));
    expect(service.totalQuantity()).toBe(0);
  });

  it('queda vacío al vaciarlo', () => {
    service.load().subscribe();
    http.expectOne(url).flush(cart(3));

    service.clear().subscribe();
    http.expectOne(url).flush(null, { status: 204, statusText: 'No Content' });

    expect(service.cart()?.items).toEqual([]);
    expect(service.totalQuantity()).toBe(0);
  });

  it('envía una petición a la vez, para que una respuesta atrasada no pise a otra', () => {
    service.update(1, 2).subscribe({ error: () => undefined });
    service.update(2, 3).subscribe();
    service.load().subscribe();

    http.expectNone(`${url}/items/2`);
    http.expectNone(url);
    http.expectOne(`${url}/items/1`).flush(null, { status: 409, statusText: 'Conflict' });

    http.expectNone(url);
    respond('PUT', '/items/2', { quantity: 3 }, cart(3));
    respond('GET', '', null, cart(3));

    expect(service.totalQuantity()).toBe(3);
  });

  it('cancelar una petición que espera no adelanta a la siguiente', () => {
    service.update(1, 2).subscribe();
    service.load().subscribe().unsubscribe();
    service.update(2, 3).subscribe();

    http.expectNone(`${url}/items/2`);
    respond('PUT', '/items/1', { quantity: 2 }, cart(2));
    respond('PUT', '/items/2', { quantity: 3 }, cart(3));
  });
});
