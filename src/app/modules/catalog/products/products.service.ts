import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '@shared/api/api-url';
import { Paged } from '@shared/api/paged';
import { Product, ProductInput, ProductQuery } from './product.models';

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);

  list(query: ProductQuery = {}): Observable<Paged<Product>> {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      // Los filtros vacíos (o "Con stock" desmarcado) no se envían.
      if (value !== null && value !== undefined && value !== '' && value !== false) {
        params = params.set(key, value);
      }
    });
    return this.http.get<Paged<Product>>(apiUrl('products'), { params });
  }

  get(id: number): Observable<Product> {
    return this.http.get<Product>(apiUrl(`products/${id}`));
  }

  create(input: ProductInput): Observable<Product> {
    return this.http.post<Product>(apiUrl('products'), input);
  }

  update(id: number, input: ProductInput): Observable<Product> {
    return this.http.put<Product>(apiUrl(`products/${id}`), input);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`products/${id}`));
  }
}
