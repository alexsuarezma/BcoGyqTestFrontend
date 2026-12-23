import { HttpErrorResponse } from '@angular/common/http';
import { EventEmitter } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BsModalService } from 'ngx-bootstrap/modal';
import { Subject, of, throwError } from 'rxjs';
import { Paged } from '@shared/api/paged';
import { dsTestProviders } from '@shared/design-system/core/testing';
import { DsConfirmService } from '@shared/design-system/services/ds-confirm.service';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { CategoriesService } from '../../categories/categories.service';
import { Product, ProductQuery } from '../product.models';
import { ProductsService } from '../products.service';
import { ProductAdminComponent } from './product-admin.component';

describe('ProductAdminComponent', () => {
  const product = { id: 7, name: 'Mouse', stock: 3 } as Product;
  const paged = (items: Product[], totalCount = items.length): Paged<Product> => ({ items, totalCount, page: 1, pageSize: 12 });
  const notFound = () => throwError(() => new HttpErrorResponse({ status: 404, error: { detail: 'El producto no existe.' } }));

  let requests: { query: ProductQuery; response: Subject<Paged<Product>> }[];
  let products: jasmine.SpyObj<ProductsService>;
  let notify: jasmine.SpyObj<DsNotifyService>;
  let confirm: jasmine.SpyObj<DsConfirmService>;
  let modals: jasmine.SpyObj<BsModalService>;
  let saved: EventEmitter<Product>;
  let harness: RouterTestingHarness;
  let component: ProductAdminComponent;

  const last = () => requests[requests.length - 1];
  const url = () => TestBed.inject(Router).url;
  const open = async (path = '/app/admin/products') => {
    component = await harness.navigateByUrl(path, ProductAdminComponent);
  };
  const settle = () => harness.fixture.whenStable();

  beforeEach(async () => {
    requests = [];
    products = jasmine.createSpyObj<ProductsService>('ProductsService', ['list', 'get', 'delete']);
    products.list.and.callFake((query) => {
      const response = new Subject<Paged<Product>>();
      requests.push({ query: query!, response });
      return response;
    });
    notify = jasmine.createSpyObj<DsNotifyService>('DsNotifyService', ['success', 'error']);
    confirm = jasmine.createSpyObj<DsConfirmService>('DsConfirmService', ['confirm']);
    confirm.confirm.and.resolveTo(true);
    saved = new EventEmitter<Product>();
    modals = jasmine.createSpyObj<BsModalService>('BsModalService', ['show']);
    modals.show.and.returnValue({ content: { saved, missing: new EventEmitter() }, hide: () => undefined } as never);
    TestBed.configureTestingModule({
      providers: [
        ...dsTestProviders(),
        provideRouter([{ path: 'app/admin/products', component: ProductAdminComponent }]),
        { provide: ProductsService, useValue: products },
        { provide: CategoriesService, useValue: { list: () => of([{ id: 1, name: 'Audio' }]) } },
        { provide: DsNotifyService, useValue: notify },
        { provide: DsConfirmService, useValue: confirm },
        { provide: BsModalService, useValue: modals }
      ]
    });
    harness = await RouterTestingHarness.create();
  });

  it('toma búsqueda y página de la URL; buscar vuelve a la página 1', async () => {
    await open('/app/admin/products?search=mouse&page=2');
    expect(last().query).toEqual({ search: 'mouse', page: 2, pageSize: 12 });
    expect(component.searchControl.value).toBe('mouse');

    component.search(' audio ');
    await settle();
    expect(url()).toBe('/app/admin/products?search=audio');

    component.goTo(3);
    await settle();
    expect(url()).toBe('/app/admin/products?search=audio&page=3');
  });

  it('al editar pide el producto y, al guardar, recarga la página y avisa', async () => {
    const fresh = { ...product, stock: 1 };
    products.get.and.returnValue(of(fresh));
    await open('/app/admin/products?page=2');
    component.open(product);

    expect(products.get).toHaveBeenCalledWith(7);
    expect(modals.show.calls.mostRecent().args[1]!.initialState).toEqual({ product: fresh, categories: [{ id: 1, name: 'Audio' }] });

    saved.emit(fresh);
    expect(notify.success).toHaveBeenCalledWith('ProductSaved|Mouse');
    expect(requests.length).toBe(2);
    expect(last().query.page).toBe(2);
  });

  it('si el producto a editar ya no existe avisa y recarga', async () => {
    products.get.and.returnValue(notFound());
    await open();
    component.open(product);

    expect(modals.show).not.toHaveBeenCalled();
    expect(notify.error).toHaveBeenCalledWith('El producto no existe.');
    expect(requests.length).toBe(2);
  });

  it('elimina sólo si se confirma, y al vaciar la página muestra la anterior', async () => {
    products.delete.and.returnValue(of(undefined));
    await open('/app/admin/products?page=2');

    confirm.confirm.and.resolveTo(false);
    await component.remove(product);
    expect(products.delete).not.toHaveBeenCalled();

    confirm.confirm.and.resolveTo(true);
    await component.remove(product);
    expect(notify.success).toHaveBeenCalledWith('ProductDeleted|Mouse');

    last().response.next(paged([], 12));
    await settle();
    expect(url()).toBe('/app/admin/products');
  });

  it('si al eliminar ya no existe avisa y recarga', async () => {
    products.delete.and.returnValue(notFound());
    await open();
    await component.remove(product);

    expect(notify.error).toHaveBeenCalledWith('El producto no existe.');
    expect(requests.length).toBe(2);
  });
});
