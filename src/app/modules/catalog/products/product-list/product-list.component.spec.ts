import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';
import { CartService } from '@app/modules/sales/cart/cart.service';
import { Paged } from '@shared/api/paged';
import { dsTestProviders } from '@shared/design-system/core/testing';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { CategoriesService } from '../../categories/categories.service';
import { Product, ProductQuery } from '../product.models';
import { ProductsService } from '../products.service';
import { ProductListComponent } from './product-list.component';

describe('ProductListComponent', () => {
  const product = { id: 7, name: 'Mouse', code: 'PER-002', price: 18.5, stock: 3, category: { id: 1, name: 'Audio' } } as Product;
  const paged = (items: Product[], totalCount = items.length): Paged<Product> => ({ items, totalCount, page: 1, pageSize: 12 });

  let requests: { query: ProductQuery; response: Subject<Paged<Product>> }[];
  let cart: jasmine.SpyObj<CartService>;
  let notify: jasmine.SpyObj<DsNotifyService>;
  let added: Subject<unknown>;
  let categories: jasmine.Spy;
  let harness: RouterTestingHarness;
  let component: ProductListComponent;

  const last = () => requests[requests.length - 1];
  const url = () => TestBed.inject(Router).url;
  const open = async (path = '/app/products') => {
    component = await harness.navigateByUrl(path, ProductListComponent);
  };
  const settle = () => harness.fixture.whenStable();

  beforeEach(async () => {
    requests = [];
    added = new Subject();
    categories = jasmine.createSpy().and.returnValue(of([{ id: 1, name: 'Audio' }]));
    cart = jasmine.createSpyObj<CartService>('CartService', ['add']);
    cart.add.and.callFake(() => (added = new Subject()) as never);
    notify = jasmine.createSpyObj<DsNotifyService>('DsNotifyService', ['success', 'error']);
    TestBed.configureTestingModule({
      providers: [
        ...dsTestProviders(),
        provideRouter([{ path: 'app/products', component: ProductListComponent }]),
        {
          provide: ProductsService,
          useValue: {
            list: (query: ProductQuery) => {
              const response = new Subject<Paged<Product>>();
              requests.push({ query, response });
              return response;
            }
          }
        },
        { provide: CategoriesService, useValue: { list: categories } },
        { provide: CartService, useValue: cart },
        { provide: DsNotifyService, useValue: notify }
      ]
    });
    harness = await RouterTestingHarness.create();
  });

  it('toma los filtros y la página de la URL', async () => {
    await open('/app/products?search=mouse&categoryId=1&minPrice=5&inStock=true&page=2');

    expect(last().query).toEqual({
      search: 'mouse', categoryId: 1, minPrice: 5, maxPrice: null, inStock: true, page: 2, pageSize: 12
    });
    expect(component.form.getRawValue().search).toBe('mouse');
    expect(component.filtersOpen()).toBeTrue();
  });

  it('ignora lo que no se puede leer de la URL', async () => {
    await open('/app/products?categoryId=abc&minPrice=50&maxPrice=10&page=-3');

    expect(last().query).toEqual({
      search: '', categoryId: null, minPrice: null, maxPrice: null, inStock: false, page: 1, pageSize: 12
    });
  });

  it('al buscar escribe la URL y vuelve a la página 1', async () => {
    await open('/app/products?page=2');
    component.form.patchValue({ search: ' audio ', maxPrice: 20 });
    component.search();
    await settle();

    expect(url()).toBe('/app/products?search=audio&maxPrice=20');
    expect(last().query.page).toBe(1);
  });

  it('al paginar conserva los filtros y "Limpiar" los quita', async () => {
    await open('/app/products?search=a');
    component.goTo(2);
    await settle();
    expect(url()).toBe('/app/products?search=a&page=2');

    component.clear();
    await settle();
    expect(url()).toBe('/app/products');
    expect(component.form.getRawValue().search).toBe('');
  });

  it('no busca si el mínimo supera al máximo', async () => {
    await open();
    component.form.patchValue({ minPrice: 30, maxPrice: 20 });
    component.search();

    expect(component.form.controls.maxPrice.errors).toEqual({ server: 'MinPriceGreaterThanMax' });
    expect(requests.length).toBe(1);

    component.form.patchValue({ minPrice: 10 });
    component.search();
    await settle();
    expect(url()).toBe('/app/products?minPrice=10&maxPrice=20');
  });

  it('una respuesta vieja no pisa a la nueva', async () => {
    await open();
    const old = last().response;
    component.form.patchValue({ search: 'mouse' });
    component.search();
    await settle();

    last().response.next(paged([product]));
    old.next(paged([]));

    expect(component.items()).toEqual([product]);
    expect(old.observed).toBeFalse();
  });

  it('tras un error, "Reintentar" vuelve a pedir lo mismo', async () => {
    await open('/app/products?search=a');
    last().response.error(new Error());
    expect(component.failed()).toBeTrue();

    component.retry();
    expect(component.loading()).toBeTrue();
    last().response.next(paged([product]));
    expect(component.failed()).toBeFalse();
    expect(component.items()).toEqual([product]);
  });

  it('si sólo fallan las categorías lo dice en el filtro y deja reintentar', async () => {
    categories.and.returnValue(throwError(() => new Error()));
    await open();
    last().response.next(paged([product]));
    await settle();
    const retry = () => harness.routeNativeElement!.querySelector<HTMLButtonElement>('.ds-retry-categories');
    expect(component.items()).toEqual([product]);

    categories.and.returnValue(of([{ id: 1, name: 'Audio' }]));
    retry()!.click();
    await settle();
    expect(retry()).toBeNull();
    expect(component.categories()).toEqual([{ value: 1, label: 'Audio' }]);
  });

  it('mientras se agrega, el botón no repite el pedido ni se deshabilita: perdería el foco', async () => {
    await open();
    last().response.next(paged([product]));
    await settle();
    const button = harness.routeNativeElement!.querySelector<HTMLButtonElement>('ds-product-card button')!;
    button.click();
    await settle();
    button.click();
    expect(cart.add).toHaveBeenCalledTimes(1);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.disabled).toBeFalse();
  });

  it('una página que ya no existe lleva a la última', async () => {
    await open('/app/products?page=9');
    last().response.next(paged([], 24));
    await settle();

    expect(url()).toBe('/app/products?page=2');
  });

  it('bloquea sólo el producto que se agrega y avisa al terminar', async () => {
    await open();
    component.add(product);
    component.add(product);

    expect(cart.add).toHaveBeenCalledTimes(1);
    expect(component.adding().has(7)).toBeTrue();
    expect(component.adding().has(8)).toBeFalse();

    added.next({});
    added.complete();
    expect(component.adding().size).toBe(0);
    expect(notify.success).toHaveBeenCalledWith('ProductAddedToCart|Mouse');
  });

  it('con 409 muestra el detalle y el enlace al carrito', async () => {
    await open();
    component.add(product);
    added.error(new HttpErrorResponse({ status: 409, error: { title: 'Stock insuficiente', detail: 'Quedan 0.' } }));

    const [message, options] = notify.error.calls.mostRecent().args;
    expect(message).toBe('Quedan 0.');
    expect(options?.title).toBe('Stock insuficiente');
    expect(options?.action?.label).toBe('ViewCart');
    expect(component.adding().size).toBe(0);
  });

  it('con otro error sólo avisa', async () => {
    await open();
    component.add(product);
    added.error(new HttpErrorResponse({ status: 500 }));

    expect(notify.error).toHaveBeenCalledWith('UnexpectedError');
  });
});
