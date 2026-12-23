import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject } from 'rxjs';
import { dsTestProviders } from '@shared/design-system/core/testing';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { Order } from '../order.models';
import { OrdersService } from '../orders.service';
import { OrderDetailComponent } from './order-detail.component';

describe('OrderDetailComponent', () => {
  const order = { id: 15, number: 'ORD-000015', totalQuantity: 4, items: [], discountRate: 0, discount: 0 } as unknown as Order;

  let requests: { id: number; response: Subject<Order> }[];
  let harness: RouterTestingHarness;

  const last = () => requests[requests.length - 1];
  const open = (path = '/app/orders/15') => harness.navigateByUrl(path, OrderDetailComponent);

  beforeEach(async () => {
    requests = [];
    TestBed.configureTestingModule({
      providers: [
        ...dsTestProviders(),
        LayoutStoreService,
        provideRouter([{ path: 'app/orders/:id', component: OrderDetailComponent }]),
        {
          provide: OrdersService,
          useValue: {
            get: (id: number) => {
              const response = new Subject<Order>();
              requests.push({ id, response });
              return response;
            }
          }
        }
      ]
    });
    harness = await RouterTestingHarness.create();
  });

  it('carga la compra y pone su número como título', async () => {
    const component = await open();
    last().response.next(order);

    expect(last().id).toBe(15);
    expect(component.state()).toBe('ready');
    expect(TestBed.inject(LayoutStoreService).pageTitle()).toBe('OrderTitle|ORD-000015');
    expect(component.justPurchased()).toBeFalse();
  });

  it('avisa de la compra sólo si se llega desde la confirmación', async () => {
    await TestBed.inject(Router).navigateByUrl('/app/orders/15', { state: { justPurchased: true } });
    harness.detectChanges();
    const component = harness.routeDebugElement!.componentInstance as OrderDetailComponent;

    expect(component.justPurchased()).toBeTrue();
  });

  it('un 404 es "no encontrada"; otro error permite reintentar', async () => {
    const component = await open();
    last().response.error(new HttpErrorResponse({ status: 404 }));
    expect(component.state()).toBe('notFound');

    component.retry();
    last().response.error(new HttpErrorResponse({ status: 500 }));
    expect(component.state()).toBe('failed');

    component.retry();
    last().response.next(order);
    expect(component.state()).toBe('ready');
  });

  it('un id que no es un número no llega a la API', async () => {
    for (const id of ['abc', '1.5', '99999999999']) {
      const component = await open(`/app/orders/${id}`);
      expect(component.state()).toBe('notFound');
    }
    expect(requests.length).toBe(0);
  });
});
