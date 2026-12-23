import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppConsts } from '@shared/AppConsts';
import { ProductInput } from './product.models';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  const url = 'https://api.test/api/products';
  let service: ProductsService;
  let http: HttpTestingController;

  beforeEach(() => {
    AppConsts.remoteServiceBaseUrl = 'https://api.test';
    TestBed.configureTestingModule({
      providers: [provideExperimentalZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ProductsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía sólo los filtros con valor', () => {
    service.list({ search: '', categoryId: null, minPrice: 0, inStock: false, page: 2, pageSize: 12 }).subscribe();
    const request = http.expectOne((r) => r.url === url);
    expect(request.request.params.keys()).toEqual(['minPrice', 'page', 'pageSize']);
    request.flush({});
  });

  it('usa los verbos y rutas del contrato', () => {
    const input = {} as ProductInput;
    service.get(7).subscribe();
    service.create(input).subscribe();
    service.update(7, input).subscribe();
    service.delete(7).subscribe();

    expect(http.expectOne((r) => r.method === 'GET').request.url).toBe(`${url}/7`);
    expect(http.expectOne((r) => r.method === 'POST').request.url).toBe(url);
    expect(http.expectOne((r) => r.method === 'PUT').request.url).toBe(`${url}/7`);
    expect(http.expectOne((r) => r.method === 'DELETE').request.url).toBe(`${url}/7`);
  });
});
