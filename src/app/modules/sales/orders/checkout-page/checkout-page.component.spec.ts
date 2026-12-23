import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { dsTestProviders } from '@shared/design-system/core/testing';
import { DsNotifyService } from '@shared/design-system/services/ds-notify.service';
import { Cart, CartItem } from '../../cart/cart.models';
import { CartService } from '../../cart/cart.service';
import { Order } from '../order.models';
import { OrdersService } from '../orders.service';
import { CheckoutPageComponent } from './checkout-page.component';

describe('CheckoutPageComponent', () => {
  const cartWith = (...items: Partial<CartItem>[]) => ({ items }) as Cart;

  let cart: jasmine.SpyObj<CartService>;
  let orders: jasmine.SpyObj<OrdersService>;
  let notify: jasmine.SpyObj<DsNotifyService>;
  let navigate: jasmine.Spy;
  let navigateByUrl: jasmine.Spy;
  let response: Subject<Order>;

  const create = () => TestBed.createComponent(CheckoutPageComponent).componentInstance;
  const lastError = () => notify.error.calls.mostRecent().args[0];
  const lastAction = () => notify.error.calls.mostRecent().args[1]?.action;
  const fail = (status: number, error: object = {}) => response.error(new HttpErrorResponse({ status, error }));

  beforeEach(() => {
    response = new Subject();
    cart = jasmine.createSpyObj<CartService>('CartService', ['load']);
    cart.load.and.returnValue(of(cartWith({ productId: 1, hasEnoughStock: true })));
    orders = jasmine.createSpyObj<OrdersService>('OrdersService', ['create']);
    orders.create.and.returnValue(response);
    notify = jasmine.createSpyObj<DsNotifyService>('DsNotifyService', ['error', 'success']);
    TestBed.configureTestingModule({
      providers: [
        ...dsTestProviders(),
        provideRouter([]),
        { provide: CartService, useValue: cart },
        { provide: OrdersService, useValue: orders },
        { provide: DsNotifyService, useValue: notify }
      ]
    });
    const router = TestBed.inject(Router);
    navigate = spyOn(router, 'navigate').and.resolveTo(true);
    navigateByUrl = spyOn(router, 'navigateByUrl').and.resolveTo(true);
  });

  it('con el carrito vacío o sin stock suficiente vuelve a Mi carrito', () => {
    for (const current of [cartWith(), cartWith({ hasEnoughStock: false })]) {
      navigateByUrl.calls.reset();
      cart.load.and.returnValue(of(current));
      expect(create().cart()).toBeNull();
      expect(navigateByUrl).toHaveBeenCalledWith('/app/cart', { replaceUrl: true });
    }
  });

  it('si no carga el carrito permite reintentar', () => {
    cart.load.and.returnValue(throwError(() => new Error()));
    const component = create();
    expect(component.failed()).toBeTrue();

    cart.load.and.returnValue(of(cartWith({ hasEnoughStock: true })));
    component.load();
    expect(component.failed()).toBeFalse();
    expect(component.cart()).not.toBeNull();
  });

  it('compra una sola vez y abre el detalle como recién hecha', () => {
    const component = create();
    component.confirm();
    component.confirm();
    response.next({ id: 15 } as Order);

    expect(orders.create).toHaveBeenCalledTimes(1);
    expect(component.processing()).toBeTrue();
    expect(navigate).toHaveBeenCalledWith(['/app/orders', 15], { state: { justPurchased: true }, replaceUrl: true });
  });

  it('con 409 muestra las líneas sin stock y ya no deja confirmar', () => {
    const component = create();
    component.confirm();
    fail(409, {
      stockIssues: [
        { productId: 1, name: 'Mouse', requested: 2, available: 1 },
        { productId: 2, name: 'Cable', requested: 3, available: 0 }
      ]
    });
    component.confirm();

    expect(component.conflict()).toBe('InsufficientStockOneLeft|Mouse|2|1 InsufficientStockManyLeft|Cable|3|0 CartUnchanged');
    expect(orders.create).toHaveBeenCalledTimes(1);
  });

  it('con 409 sin líneas muestra el detalle', () => {
    const component = create();
    component.confirm();
    fail(409, { detail: 'Un producto de tu carrito ya no está disponible.' });

    expect(component.conflict()).toBe('Un producto de tu carrito ya no está disponible.');
  });

  it('con 400 (ya comprado) avisa y lleva a Mis compras', () => {
    const component = create();
    component.confirm();
    fail(400, { detail: 'Tu carrito está vacío.' });

    expect(lastError()).toBe('PurchaseMaybeRegistered');
    expect(navigateByUrl).toHaveBeenCalledOnceWith('/app/orders', { replaceUrl: true });
  });

  it('sin respuesta y con el carrito vacío lleva a Mis compras: la orden pudo crearse', () => {
    for (const status of [0, 502]) {
      navigateByUrl.calls.reset();
      response = new Subject();
      orders.create.and.returnValue(response);
      cart.load.and.returnValue(of(cartWith({ hasEnoughStock: true })));
      const component = create();
      component.confirm();
      cart.load.and.returnValue(of(cartWith()));
      fail(status);

      expect(lastError()).toBe('PurchaseMaybeRegistered');
      expect(navigateByUrl).toHaveBeenCalledOnceWith('/app/orders', { replaceUrl: true });
    }
  });

  it('con un error y el carrito intacto avisa y deja reintentar', () => {
    const component = create();
    component.confirm();
    fail(500);

    expect(notify.error).toHaveBeenCalledOnceWith('UnexpectedError', { title: undefined });
    expect(component.processing()).toBeFalse();
    expect(component.conflict()).toBe('');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('si tampoco se puede consultar el carrito pide revisar Mis compras', () => {
    const component = create();
    component.confirm();
    cart.load.and.returnValue(throwError(() => new Error()));
    fail(0);

    expect(lastError()).toBe('PurchaseUnknown');
    expect(component.processing()).toBeFalse();
    lastAction()!.run();
    expect(navigateByUrl).toHaveBeenCalledOnceWith('/app/orders');
  });

  describe('si el usuario salió mientras se procesaba', () => {
    beforeEach(() => {
      const fixture = TestBed.createComponent(CheckoutPageComponent);
      fixture.componentInstance.confirm();
      fixture.destroy();
    });

    it('avisa que la compra se hizo, sin moverlo', () => {
      response.next({ id: 15 } as Order);
      expect(notify.success).toHaveBeenCalledOnceWith('PurchaseCompleted');
      expect(navigate).not.toHaveBeenCalled();
    });

    it('avisa que falló, con enlace al carrito', () => {
      fail(409, { stockIssues: [{ productId: 1, name: 'Mouse', requested: 2, available: 1 }] });
      expect(lastError()).toBe('InsufficientStockOneLeft|Mouse|2|1 CartUnchanged');
      expect(notify.error.calls.mostRecent().args[1]?.title).toBe('PurchaseFailed');
      expect(lastAction()?.label).toBe('ViewCart');
      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('sin respuesta no da la compra por fallida aunque haya productos en el carrito', () => {
      fail(0);
      expect(lastError()).toBe('PurchaseUnknown');
      expect(lastAction()?.label).toBe('MyOrders');
    });

    it('con el carrito ya vacío avisa sin moverlo', () => {
      fail(400);
      expect(lastError()).toBe('PurchaseMaybeRegistered');
      expect(navigateByUrl).not.toHaveBeenCalled();
    });
  });
});
