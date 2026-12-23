import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { dsTestProviders } from '@shared/design-system/core/testing';
import { DsConfirmService } from '@shared/design-system/services/ds-confirm.service';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { Cart, CartItem } from '../cart.models';
import { CartService } from '../cart.service';
import { CartPageComponent } from './cart-page.component';

describe('CartPageComponent', () => {
  const item = (productId: number, over: Partial<CartItem> = {}) =>
    ({ productId, quantity: 2, availableStock: 5, hasEnoughStock: true, ...over }) as CartItem;

  let cart: jasmine.SpyObj<CartService>;
  let notify: jasmine.SpyObj<DsNotifyService>;
  let confirm: jasmine.SpyObj<DsConfirmService>;
  let pending: Subject<Cart>[];

  const create = () => TestBed.createComponent(CartPageComponent).componentInstance;
  const request = () => {
    const subject = new Subject<Cart>();
    pending.push(subject);
    return subject;
  };

  beforeEach(() => {
    pending = [];
    cart = jasmine.createSpyObj<CartService>('CartService', ['load', 'update', 'remove', 'clear'], { cart: signal(null) });
    cart.load.and.returnValue(of({} as Cart));
    cart.update.and.callFake(request);
    cart.remove.and.callFake(request);
    cart.clear.and.returnValue(of(undefined));
    notify = jasmine.createSpyObj<DsNotifyService>('DsNotifyService', ['error']);
    confirm = jasmine.createSpyObj<DsConfirmService>('DsConfirmService', ['confirm']);
    TestBed.configureTestingModule({
      providers: [
        ...dsTestProviders(),
        provideRouter([]),
        { provide: CartService, useValue: cart },
        { provide: DsNotifyService, useValue: notify },
        { provide: DsConfirmService, useValue: confirm }
      ]
    });
  });

  it('carga y, si falla, permite reintentar', () => {
    cart.load.and.returnValue(throwError(() => new Error()));
    const component = create();
    expect(component.failed()).toBeTrue();

    cart.load.and.returnValue(of({} as Cart));
    component.load();
    expect(component.failed()).toBeFalse();
    expect(component.loading()).toBeFalse();
  });

  it('bloquea sólo la línea que se está guardando', () => {
    const component = create();
    component.change(item(1), 3);
    component.change(item(1), 4);
    component.remove(item(1));
    component.change(item(2), 3);

    expect(cart.update.calls.allArgs()).toEqual([[1, 3], [2, 3]]);
    expect(cart.remove).not.toHaveBeenCalled();

    pending[0].complete();
    expect(component.saving().has(1)).toBeFalse();
    expect(component.saving().has(2)).toBeTrue();
  });

  it('si falla un cambio avisa y vuelve a pedir el carrito', () => {
    const component = create();
    cart.load.calls.reset();
    component.change(item(1), 9);
    pending[0].error(new HttpErrorResponse({ status: 409, error: { title: 'Stock insuficiente', detail: 'Quedan 5.' } }));

    expect(notify.error).toHaveBeenCalledWith('Quedan 5.', { title: 'Stock insuficiente' });
    expect(cart.load).toHaveBeenCalled();
    expect(component.saving().size).toBe(0);
  });

  it('en el tope de stock muestra el aviso sin llamar a la API', () => {
    const component = create();
    component.atLimit.set(1);

    expect(component.lineMessage(item(1))).toBe('OnlyUnitsAvailable|5');
    expect(component.lineMessage(item(1, { availableStock: 1 }))).toBe('OnlyOneUnitAvailable|1');
    expect(component.lineMessage(item(2))).toBe('');
    expect(cart.update).not.toHaveBeenCalled();
  });

  it('marca las líneas sin stock suficiente', () => {
    const component = create();
    const short = (availableStock: number) => component.lineMessage(item(1, { availableStock, hasEnoughStock: false }));

    expect(short(0)).toBe('LineStockNone');
    expect(short(1)).toBe('LineStockOneLeft|1');
    expect(short(2)).toBe('LineStockManyLeft|2');
  });

  it('vacía el carrito sólo si se confirma', async () => {
    const component = create();
    confirm.confirm.and.resolveTo(false);
    await component.clear();
    expect(cart.clear).not.toHaveBeenCalled();

    confirm.confirm.and.resolveTo(true);
    await component.clear();
    expect(cart.clear).toHaveBeenCalled();
  });
});
