import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject } from 'rxjs';
import { Paged } from '@shared/api/paged';
import { dsTestProviders } from '@shared/design-system/core/testing';
import { OrderSummary } from '../order.models';
import { OrdersService } from '../orders.service';
import { OrderListComponent } from './order-list.component';

describe('OrderListComponent', () => {
  const order = { id: 15, number: 'ORD-000015', totalQuantity: 1 } as OrderSummary;
  const paged = (items: OrderSummary[], totalCount = items.length): Paged<OrderSummary> => ({ items, totalCount, page: 1, pageSize: 12 });

  let requests: { page: number; response: Subject<Paged<OrderSummary>> }[];
  let harness: RouterTestingHarness;
  let component: OrderListComponent;

  const last = () => requests[requests.length - 1];
  const open = async (path = '/app/orders') => {
    component = await harness.navigateByUrl(path, OrderListComponent);
  };
  const settle = () => harness.fixture.whenStable();

  beforeEach(async () => {
    requests = [];
    TestBed.configureTestingModule({
      providers: [
        ...dsTestProviders(),
        provideRouter([{ path: 'app/orders', component: OrderListComponent }]),
        {
          provide: OrdersService,
          useValue: {
            list: (page: number) => {
              const response = new Subject<Paged<OrderSummary>>();
              requests.push({ page, response });
              return response;
            }
          }
        }
      ]
    });
    harness = await RouterTestingHarness.create();
  });

  it('toma la página de la URL y paginar la cambia', async () => {
    await open('/app/orders?page=2');
    expect(last().page).toBe(2);

    component.goTo(1);
    await settle();
    expect(TestBed.inject(Router).url).toBe('/app/orders');
    expect(last().page).toBe(1);
  });

  it('una página que no se entiende es la primera', async () => {
    await open('/app/orders?page=abc');
    expect(last().page).toBe(1);
  });

  it('una página que ya no existe lleva a la última', async () => {
    await open('/app/orders?page=9');
    last().response.next(paged([], 13));
    await settle();

    expect(TestBed.inject(Router).url).toBe('/app/orders?page=2');
  });

  it('tras un error permite reintentar', async () => {
    await open();
    last().response.error(new Error());
    expect(component.failed()).toBeTrue();

    component.retry();
    last().response.next(paged([order]));
    expect(component.failed()).toBeFalse();
    expect(component.items()).toEqual([order]);
  });

  it('cuenta unidades y compras en singular y plural', async () => {
    await open();
    last().response.next(paged([order]));

    expect(component.units(order)).toBe('OneUnit|1');
    expect(component.units({ ...order, totalQuantity: 4 })).toBe('UnitsCount|4');
    expect(component.countLabel()).toBe('OneOrder|1');
  });
});
